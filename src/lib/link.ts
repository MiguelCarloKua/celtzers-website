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

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/**
 * Lawphil files a decision by its month, number and year, so "G.R. No. 188372, November 25, 2015" says where
 * it should be. This is only where to look: the server opens the page and checks that the number is the same.
 */
export function fromCitation(input: string): { url: string; number: string } | null {
  const number = input.match(/\bG\.?\s?R\.?\s*(?:Nos?\.?)?\s*(\d{5,6})\b/i)?.[1];
  const date = input.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(?:\d{1,2},?\s+)?((?:19|20)\d\d)\b/i);
  if (!number || !date) return null;
  const month = date[1].toLowerCase();
  return MONTHS.includes(month) ? { number, url: `https://lawphil.net/judjuris/juri${date[2]}/${month}${date[2]}/gr_${number}_${date[2]}.html` } : null;
}
