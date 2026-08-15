/**
 * Every remote image on the page goes through our own origin.
 *
 * Publisher CDNs commonly refuse a browser whose Referer is not their own site
 * — the Axios illustration in the 15/08/2026 edition answers 403 to a direct
 * request and 200 to the server-side fetch behind `/api/img`. Routing through
 * the proxy turns "the photo silently became a placeholder" into "the photo
 * loads", and caches the bytes so the archive keeps its pictures later on.
 *
 * Local and inline sources are left alone: nothing to gain, and a data: URI
 * through a query string would be absurd.
 */
export function imageSrc(url: string): string {
  if (!/^https?:\/\//i.test(url)) return url;
  return `/api/img?u=${encodeURIComponent(url)}`;
}
