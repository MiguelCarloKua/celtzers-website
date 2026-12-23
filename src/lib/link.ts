/**
 * Returns a clean https Lawphil address, or null.
 * The server only ever opens addresses that pass this check.
 */
export function lawphilUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.hostname !== "lawphil.net" && url.hostname !== "www.lawphil.net") return null;
  if (url.port || url.username || url.password || url.pathname === "/") return null;
  return `https://${url.hostname}${url.pathname}`;
}
