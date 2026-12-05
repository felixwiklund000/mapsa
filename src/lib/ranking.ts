// Topplista per kategori: utövare med minst MIN_RATINGS bekräftade betyg,
// sorterade efter viktat snittbetyg. Plan/betalning påverkar inte ordningen.

import type { Practitioner } from "./db/practitioners.ts";
import { MIN_RATINGS, rankScore, type RatingSummary } from "./ratings.ts";
import type { CategorySlug } from "./categories.ts";

export type Ranked = { practitioner: Practitioner; rating: RatingSummary };

export function rankByCategory(all: Practitioner[], ratings: Map<number, RatingSummary>): Map<CategorySlug, Ranked[]> {
  const out = new Map<CategorySlug, Ranked[]>();
  for (const p of all) {
    const rating = ratings.get(p.id);
    if (!rating || rating.count < MIN_RATINGS) continue;
    const list = out.get(p.category) ?? [];
    list.push({ practitioner: p, rating });
    out.set(p.category, list);
  }
  for (const list of out.values()) list.sort((a, b) => compare(a.rating, a.practitioner.name, b.rating, b.practitioner.name));
  return out;
}

// Högst viktat snitt först, sedan flest betyg, sedan namn.
function compare(a: RatingSummary, aName: string, b: RatingSummary, bName: string): number {
  return rankScore(b) - rankScore(a) || b.count - a.count || aName.localeCompare(bName, "sv");
}

/** Är utövaren etta i sin kategori? Räknas fram bara ur betygen (ingen extra fråga). */
export function isFavorite(id: number, ratings: Map<number, RatingSummary & { category: string; name: string }>): boolean {
  const me = ratings.get(id);
  if (!me || me.count < MIN_RATINGS) return false;
  for (const [otherId, r] of ratings) {
    if (otherId === id || r.category !== me.category || r.count < MIN_RATINGS) continue;
    if (compare(r, r.name, me, me.name) < 0) return false;
  }
  return true;
}
