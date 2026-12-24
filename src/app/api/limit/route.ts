import { visitorOf, whatIsLeft } from "@/lib/limit";

export const dynamic = "force-dynamic";

/** How many digests this visitor can still make, and whether the site has a key of its own. */
export function GET(req: Request): Response {
  const own = req.headers.get("x-lawlite-own") === "1";
  return Response.json({ ...whatIsLeft(visitorOf(req), Date.now(), own), ready: !!process.env.GEMINI_API_KEY }, { headers: { "Cache-Control": "no-store" } });
}
