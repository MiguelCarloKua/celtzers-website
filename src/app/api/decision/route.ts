import { mayOpen, readUpTo, visitorOf } from "@/lib/limit";
import { lawphilUrl } from "@/lib/link";
import { Problem, readWhole } from "@/lib/pipeline";

export const runtime = "nodejs";
export const maxDuration = 60;

/** The paragraphs of one decision, without using the AI. */
export async function POST(req: Request): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  const raw = await readUpTo(req, 5_000).catch(() => null);
  let url: string | null = null;
  try {
    const body: unknown = JSON.parse(new TextDecoder().decode(raw ?? undefined));
    if (typeof body === "object" && body && "url" in body && typeof body.url === "string") url = lawphilUrl(body.url);
  } catch {}
  if (!url) return Response.json({ kind: "link" }, { status: 400, headers });
  if (!mayOpen(visitorOf(req))) return Response.json({ kind: "limit" }, { status: 429, headers });
  try {
    return Response.json(await readWhole(url, req.signal), { headers });
  } catch (e) {
    console.error("[decision]", e instanceof Error ? e.message : e);
    return Response.json({ kind: e instanceof Problem ? e.kind : "down" }, { status: 502, headers });
  }
}
