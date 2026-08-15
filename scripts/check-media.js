#!/usr/bin/env node
/**
 * Pre-flight for every image and video an edition references.
 *
 *   npm run check-media                       # newest edition in seed/briefings
 *   npm run check-media -- seed/briefings/2026-08-15.json
 *   npm run check-media -- --all              # the whole archive
 *
 * This is the gate that stops a broken photo from shipping. It fetches each
 * image through `fetchRemoteImage` — the exact same fetcher `/api/img` uses to
 * serve it — so a green run here means the reader will actually see the picture,
 * not the SVG fallback. A red run means the URL has to be replaced *before* the
 * edition is committed, not diagnosed afterwards from the live site.
 *
 * YouTube ids are checked through oEmbed, which is the cheapest way to tell a
 * real, embeddable video from an id that was guessed or has since gone private.
 *
 * Exit code is 1 when anything failed, so the daily run can branch on it.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchRemoteImage } from '../server/media.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEED = path.join(ROOT, 'seed', 'briefings');

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

function editionFiles(args) {
  const explicit = args.filter((a) => !a.startsWith('-'));
  if (explicit.length) return explicit.map((f) => path.resolve(ROOT, f));

  const all = fs
    .readdirSync(SEED)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => path.join(SEED, f));

  if (args.includes('--all')) return all;
  return all.slice(-1);
}

/** Every media reference in an edition, in either format, with a human-readable location. */
function collectMedia(briefing) {
  const found = [];
  const push = (where, media) => {
    if (!media || typeof media !== 'object') return;
    if (media.kind === 'photo' || media.kind === 'logo') {
      found.push({ where, type: 'image', url: media.src });
    } else if (media.kind === 'video') {
      found.push({ where, type: 'video', url: media.youtubeId });
    }
  };

  if (briefing.formato === 'newsletter') {
    for (const [i, secao] of (briefing.secoes || []).entries()) {
      const label = `seção ${i + 1} (${secao.id})`;
      if (secao.media) push(label, secao.media.media);
      for (const [j, bloco] of (secao.blocos || []).entries()) {
        if (bloco.kind === 'media') push(`${label} · bloco ${j + 1}`, bloco.media);
      }
    }
    return found;
  }

  if (briefing.capa) push('capa', briefing.capa.media);
  for (const [i, materia] of (briefing.materias || []).entries()) {
    for (const bloco of materia.blocks || []) {
      if (bloco.kind === 'editorialImage') {
        found.push({ where: `matéria ${i + 1} (${materia.id})`, type: 'image', url: bloco.src });
      } else if (bloco.kind === 'videoEmbed') {
        found.push({ where: `matéria ${i + 1} (${materia.id})`, type: 'video', url: bloco.youtubeId });
      }
    }
  }
  for (const [i, item] of (briefing.radar || []).entries()) {
    push(`radar ${i + 1}`, item.thumb);
  }
  return found;
}

async function checkVideo(youtubeId) {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${youtubeId}`
  )}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!res.ok) throw new Error(`oEmbed HTTP ${res.status} — vídeo inexistente, privado ou não embutível`);
  const data = await res.json();
  return data.title ? `“${data.title}”` : 'ok';
}

async function checkOne(item) {
  if (item.type === 'video') {
    const detail = await checkVideo(item.url);
    return detail;
  }
  const { buffer, contentType, finalUrl } = await fetchRemoteImage(item.url);
  const kb = Math.round(buffer.byteLength / 1024);
  const moved = finalUrl !== item.url ? ' (via redirect)' : '';
  return `${contentType}, ${kb}KB${moved}`;
}

async function run() {
  const files = editionFiles(process.argv.slice(2));
  let failures = 0;
  let checked = 0;

  for (const file of files) {
    if (!fs.existsSync(file)) {
      console.error(`${RED}✗${RESET} arquivo não encontrado: ${file}`);
      failures++;
      continue;
    }
    const briefing = JSON.parse(fs.readFileSync(file, 'utf8'));
    const media = collectMedia(briefing);
    console.log(`\n${path.basename(file)} — ${media.length} mídia(s)`);

    if (!media.length) {
      console.log(`  ${DIM}nenhuma foto, logo ou vídeo nesta edição${RESET}`);
      continue;
    }

    const results = await Promise.all(
      media.map(async (item) => {
        try {
          return { item, ok: true, detail: await checkOne(item) };
        } catch (err) {
          return { item, ok: false, detail: err.message };
        }
      })
    );

    for (const { item, ok, detail } of results) {
      checked++;
      if (ok) {
        console.log(`  ${GREEN}✓${RESET} ${item.where} ${DIM}${item.url}${RESET}\n      ${detail}`);
      } else {
        failures++;
        console.log(`  ${RED}✗${RESET} ${item.where} ${DIM}${item.url}${RESET}\n      ${RED}${detail}${RESET}`);
      }
    }
  }

  console.log('');
  if (failures) {
    console.log(
      `${RED}${failures} de ${checked} falharam.${RESET} Troque a URL (ou use um bloco visual/SVG) antes de publicar — ` +
        `no site isso vira a ilustração de fallback, não a foto.`
    );
    process.exit(1);
  }
  console.log(`${GREEN}Todas as ${checked} mídias carregam.${RESET}`);
}

run().catch((err) => {
  console.error(`${RED}erro inesperado:${RESET} ${err.stack || err.message}`);
  process.exit(1);
});
