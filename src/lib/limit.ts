// A digest costs money and works both Lawphil and Google, so each visitor and the whole site have a limit.
// The counts live in memory. On a host that runs several copies of the site, each copy counts on its own.
const MINUTE = 60_000;
const EACH = Number(process.env.DIGESTS_PER_VISITOR) || 12; // every 10 minutes
const ALL = Number(process.env.DIGESTS_PER_HOUR) || 120;
const seen = new Map<string, number[]>();

function allow(key: string, max: number, span: number, now: number) {
  const times = (seen.get(key) ?? []).filter((t) => now - t < span);
  if (times.length < max) times.push(now);
  else return false;
  seen.set(key, times);
  return true;
}

export function mayMake(visitor: string, now = Date.now()): boolean {
  if (seen.size > 5000) for (const [key, times] of seen) if (now - times[times.length - 1] > 60 * MINUTE) seen.delete(key);
  return allow(`v:${visitor}`, EACH, 10 * MINUTE, now) && allow("all", ALL, 60 * MINUTE, now);
}

/** Reads a body, but stops as soon as it is larger than it should be. null means too large. */
export async function readUpTo(source: Request | Response, max: number): Promise<Uint8Array | null> {
  if (!source.body) return new Uint8Array();
  const reader = source.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  return all;
}
