import { mayMake, readUpTo, visitorOf, whatIsLeft } from "@/lib/limit";
import { lawphilUrl } from "@/lib/link";
import { makeDigest } from "@/lib/pipeline";
import { EXTRAS, type Mark } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

const MARKS = new Set(["facts", "issue", "ruling", "skip", null]);
/** The reader's own Gemini key, when they chose to use one. It lives for this request only. */
const OWN_KEY = "x-lawlite-gemini-key";

/** Sends one JSON object per line, as each step really finishes. */
export async function POST(req: Request): Promise<Response> {
  const raw = await readUpTo(req, 100_000).catch(() => null);
  let body: Record<string, unknown> = {};
  try {
    const got: unknown = JSON.parse(new TextDecoder().decode(raw ?? undefined));
    if (typeof got === "object" && got) body = got as Record<string, unknown>;
  } catch {}
  const url = typeof body.url === "string" ? lawphilUrl(body.url) : null;
  const marks = body.marks;
  if (!url || (marks !== undefined && !(Array.isArray(marks) && marks.length < 5000 && marks.every((m) => MARKS.has(m))))) {
    return Response.json({ type: "problem", kind: "link" }, { status: 400 });
  }
  const key = req.headers.get(OWN_KEY) ?? undefined;
  if (key !== undefined && !/^[\w-]{20,120}$/.test(key)) return Response.json({ type: "problem", kind: "key" }, { status: 400 });
  // A site without a key can make nothing, so do not count this one.
  if (!key && !process.env.GEMINI_API_KEY) return Response.json({ type: "problem", kind: "setup" }, { status: 503 });
  const visitor = visitorOf(req);
  if (!mayMake(visitor, Date.now(), !!key)) {
    console.warn("[security] digest limit reached");
    return Response.json({ type: "problem", kind: "limit", wait: whatIsLeft(visitor, Date.now(), !!key).wait }, { status: 429 });
  }

  const stop = new AbortController();
  req.signal.addEventListener("abort", () => stop.abort());
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      await makeDigest(
        {
          url,
          direction: body.direction === "backward" ? "backward" : "forward",
          length: body.length === "short" ? "short" : "full",
          extras: EXTRAS.filter((e) => Array.isArray(body.extras) && body.extras.includes(e)),
          marks: marks as (Mark | null)[] | undefined,
          expect: typeof body.expect === "string" && /^\d{4,7}$/.test(body.expect) ? body.expect : undefined,
          key,
        },
        (event) => {
          if (!stop.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        },
        stop.signal
      );
      if (!stop.signal.aborted) controller.close();
    },
    cancel() {
      stop.abort();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
