import { incrementBookingClicks } from "@/lib/db/practitioners";
import { rateLimit, sameOrigin } from "@/lib/request-guard";

// Tar emot ett "klick till bokning" från profilsidans bokningsknapp.
// Best-effort: knappen väntar aldrig på svaret, så ett fel här stoppar
// aldrig själva bokningslänken.

// Räknas bara från vår egen sida, och högst ett klick per besökare och
// utövare var tionde minut – så att siffran inte kan blåsas upp.
export async function POST(request: Request, ctx: RouteContext<"/api/bokningsklick/[slug]">) {
  const { slug } = await ctx.params;
  if (!sameOrigin(request) || slug.length > 120) return new Response(null, { status: 204 });
  if (!rateLimit(request, `klick:${slug}`, 1, 10 * 60_000)) return new Response(null, { status: 204 });
  try {
    await incrementBookingClicks(slug);
  } catch (err) {
    console.error("Kunde inte räkna bokningsklick", err);
  }
  return new Response(null, { status: 204 });
}
