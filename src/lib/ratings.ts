// Stjärnbetyg: regler och hjälpfunktioner (se supabase/omdomen.sql).
//
// Ranking: listan sorteras efter ett viktat snitt (bayesianskt snitt), så att
// en utövare med ett enda 5-betyg inte hamnar före en med 20 betyg på 4,8.
// Vilken plan utövaren betalar för påverkar inte rankingen.

import { createHmac } from "node:crypto";

/** Så många bekräftade betyg krävs innan snittet visas och utövaren kan rankas. */
export const MIN_RATINGS = 3;
/** Hur mycket det viktade snittet dras mot medel när det finns få betyg. */
const PRIOR_WEIGHT = 3;
const PRIOR_MEAN = 3.5;

export type RatingSummary = { avg: number; count: number };

/** Viktat snitt för rankingen. */
export function rankScore(r: RatingSummary): number {
  return (PRIOR_WEIGHT * PRIOR_MEAN + r.avg * r.count) / (PRIOR_WEIGHT + r.count);
}

export function formatRating(avg: number): string {
  return avg.toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function key(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== "production") return "endast-lokal-utveckling-inte-hemlig-0000";
  throw new Error("ADMIN_SESSION_SECRET saknas");
}

/** Mejl och IP sparas bara som HMAC – går inte att läsa tillbaka. */
export function hashValue(kind: "mejl" | "ip", value: string): string {
  return createHmac("sha256", key()).update(`${kind}:${value.trim().toLowerCase()}`).digest("base64url");
}
