/**
 * Image fetching for the briefing — one code path, used twice.
 *
 * Why this exists: editions kept shipping photos that never rendered. The
 * edition of 15/08/2026 is the canonical example — the Axios illustration it
 * used answers 403 to anything that is not a browser coming from axios.com,
 * so the page fell back to an SVG and the day lost its lead image.
 *
 * Two failure modes were mixed up in that bug and they need different answers:
 *
 *  1. The host serves the image but refuses *browsers on our origin*
 *     (hotlink protection keyed on Referer, CORS, mixed content). Fetching it
 *     server-side and re-serving it from our own origin fixes this — that is
 *     `GET /api/img`, wired up in server.js.
 *  2. The URL is simply dead or blocked everywhere. No proxy saves that one;
 *     it has to be caught *before* the edition is published — that is
 *     `npm run check-media`, in scripts/check-media.js.
 *
 * Both go through `fetchRemoteImage` below, and that is the point: the checker
 * validates through exactly the fetcher that will later serve the bytes, so
 * "the checker passed" and "the reader sees the photo" cannot drift apart.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

/** Hard ceiling per image. Editorial photos are ~100–500KB; 8MB is generous. */
const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 12_000;
const MAX_REDIRECTS = 4;

/**
 * Retries for 429/5xx and network blips. Not gratuitous: Wikimedia answered a
 * one-off 503 during testing and the page lost its logo for that load, which is
 * the same "the photo didn't show up" symptom this whole file exists to remove.
 * Permanent refusals (403, 404) are not retried — they need a different URL.
 */
const RETRY_DELAYS_MS = [400, 1200];

/**
 * A plain browser User-Agent. Several publisher CDNs answer 403 to anything
 * that looks automated, and we are fetching a single image that the edition
 * already links to as its source — the same request a reader's browser makes.
 */
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/svg+xml',
]);

const EXT_BY_TYPE = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
};

/** Private / link-local / loopback space. This endpoint is public, so it must not become an SSRF hop. */
function isPrivateAddress(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  const ip6 = ip.toLowerCase();
  if (ip6 === '::1' || ip6 === '::') return true;
  if (ip6.startsWith('fc') || ip6.startsWith('fd')) return true; // unique-local
  if (ip6.startsWith('fe80')) return true; // link-local
  if (ip6.startsWith('::ffff:')) return isPrivateAddress(ip6.slice(7));
  return false;
}

async function assertPublicHost(hostname) {
  if (net.isIP(hostname)) {
    if (isPrivateAddress(hostname)) throw new Error('endereço privado não é permitido');
    return;
  }
  let records;
  try {
    records = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error(`não resolveu o DNS de ${hostname}`);
  }
  if (records.some((r) => isPrivateAddress(r.address))) {
    throw new Error('endereço privado não é permitido');
  }
}

/**
 * Fetches one remote image with the guards above.
 *
 * Redirects are followed by hand rather than by `fetch`, because every hop is a
 * fresh host that has to clear `assertPublicHost` — a public URL that redirects
 * to 169.254.169.254 is the classic way to reach a cloud metadata endpoint.
 *
 * @param {string} rawUrl
 * @returns {Promise<{ buffer: Buffer, contentType: string, finalUrl: string }>}
 */
export async function fetchRemoteImage(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('URL inválida');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('só http/https');
  }

  let lastError;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt - 1]));
    try {
      return await attemptFetch(url);
    } catch (err) {
      lastError = err;
      if (!err.retryable) throw err;
    }
  }
  throw lastError;
}

/** One full attempt: redirects followed by hand, every hop re-checked. */
async function attemptFetch(url) {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHost(current.hostname);

    let res;
    try {
      res = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          'User-Agent': UA,
          Accept: 'image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5',
          // Publishers that gate on Referer want to see their own site. This is
          // truthful here: the edition links back to that page as its source.
          Referer: `${current.protocol}//${current.hostname}/`,
        },
      });
    } catch (err) {
      throw Object.assign(new Error(`rede: ${err.message}`), { retryable: true });
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new Error(`redirect ${res.status} sem Location`);
      current = new URL(location, current);
      continue;
    }
    if (!res.ok) {
      throw Object.assign(new Error(`HTTP ${res.status}`), {
        retryable: res.status === 429 || res.status >= 500,
      });
    }

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_TYPES.has(contentType)) {
      throw new Error(`não é imagem (content-type: ${contentType || 'ausente'})`);
    }

    const declared = Number(res.headers.get('content-length') || 0);
    if (declared > MAX_BYTES) throw new Error(`imagem grande demais (${declared} bytes)`);

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.byteLength === 0) throw new Error('resposta vazia');
    if (buffer.byteLength > MAX_BYTES) throw new Error(`imagem grande demais (${buffer.byteLength} bytes)`);

    return { buffer, contentType, finalUrl: current.toString() };
  }
  throw new Error('redirects demais');
}

function cacheDir(dataDir) {
  const dir = path.join(dataDir, 'media');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function cacheKey(url) {
  return crypto.createHash('sha256').update(url).digest('hex').slice(0, 32);
}

/**
 * Same fetch, but the bytes land on disk first and are re-served from there.
 *
 * Beyond saving round trips, this is what makes an old edition keep its
 * pictures: once a photo has been served, the archive stops depending on the
 * publisher's CDN still having that path a year from now.
 *
 * @param {string} dataDir
 * @param {string} url
 * @returns {Promise<{ file: string, contentType: string, cached: boolean }>}
 */
export async function cachedImage(dataDir, url) {
  const dir = cacheDir(dataDir);
  const key = cacheKey(url);
  const metaFile = path.join(dir, `${key}.json`);

  if (fs.existsSync(metaFile)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
      const file = path.join(dir, meta.file);
      if (fs.existsSync(file)) return { file, contentType: meta.contentType, cached: true };
    } catch {
      /* corrupt metadata just means we fetch again */
    }
  }

  const { buffer, contentType } = await fetchRemoteImage(url);
  const name = `${key}${EXT_BY_TYPE[contentType] || '.img'}`;
  fs.writeFileSync(path.join(dir, name), buffer);
  fs.writeFileSync(metaFile, JSON.stringify({ file: name, contentType, url }), 'utf8');
  return { file: path.join(dir, name), contentType, cached: false };
}
