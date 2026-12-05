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
  for (const list of out.values()) {
    list.sort((a, b) => rankScore(b.rating) - rankScore(a.rating) || b.rating.count - a.rating.count || a.practitioner.name.localeCompare(b.practitioner.name, "sv"));
  }
  return out;
}

/** Är utövaren etta i sin kategori? */
export function isFavorite(p: Practitioner, ranked: Map<CategorySlug, Ranked[]>): boolean {
  return ranked.get(p.category)?.[0]?.practitioner.id === p.id;
}
