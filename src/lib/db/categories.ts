// Egna kategorier (tabellen kategorier, supabase/kategorier.sql).

import { getAdminSql, getSql } from "./client.ts";
import { customSlug, matchCategory } from "../categories.ts";

/** Alla egna kategorier som sparats (slugs). */
export async function listCustomCategories(): Promise<string[]> {
  const sql = getSql();
  const rows = await sql<{ slug: string }[]>`SELECT slug FROM kategorier ORDER BY slug LIMIT 1000`;
  return rows.map((r) => r.slug);
}

/**
 * Kategorin för det någon skrivit in själv. Finns det redan en som stavas
 * likadant eller nästan likadant används den, annars sparas en ny.
 */
export async function resolveCustomCategory(text: string): Promise<string | null> {
  const existing = await listCustomCategories();
  const match = matchCategory(text, existing);
  if (match) return match;
  const slug = customSlug(text);
  if (slug.length < 2) return null;
  const sql = getSql();
  await sql`INSERT INTO kategorier (slug) VALUES (${slug}) ON CONFLICT (slug) DO NOTHING`;
  return slug;
}

export type AdminCategory = { slug: string; skapad: Date; anvands: number };

/** Admin: egna kategorier och hur många företag/anmälningar som har dem. */
export async function listCustomCategoriesForAdmin(): Promise<AdminCategory[]> {
  const sql = getAdminSql();
  if (!sql) return [];
  return sql<AdminCategory[]>`
    SELECT k.slug, k.skapad,
      ((SELECT count(*) FROM practitioners p WHERE p.category = k.slug)
       + (SELECT count(*) FROM ansokningar a WHERE a.kategori = k.slug))::int AS anvands
    FROM kategorier k ORDER BY k.skapad DESC`;
}

/** Admin: ta bort ett förslag. Företag som redan har kategorin behåller den. */
export async function deleteCustomCategory(slug: string): Promise<void> {
  const sql = getAdminSql();
  if (!sql) return;
  await sql`DELETE FROM kategorier WHERE slug = ${slug}`;
}
