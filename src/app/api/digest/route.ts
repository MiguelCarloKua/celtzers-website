import { lawphilUrl } from "@/lib/link";
import { makeDigest } from "@/lib/pipeline";
import type { Mark } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

const MARKS = new Set(["facts", "issue", "ruling", "skip", null]);

/** Sends one JSON object per line, as each step really finishes. */
export async function POST(req: Request): Promise<Response> {
  const body = await req.json().catch(() => null);
  const url = typeof body?.url === "string" ? lawphilUrl(body.url) : null;
  const marks: unknown = body?.marks;
  if (!url || (marks !== undefined && !(Array.isArray(marks) && marks.length < 5000 && marks.every((m) => MARKS.has(m))))) {
    return Response.json({ type: "problem", kind: "link" }, { status: 400 });
  }

  const stop = new AbortController();
  req.signal.addEventListener("abort", () => stop.abort());
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      await makeDigest(
        { url, direction: body.direction === "backward" ? "backward" : "forward", marks: marks as (Mark | null)[] | undefined },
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
