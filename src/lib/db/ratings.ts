// Databasfrågor för stjärnbetyg. Appens roll läser bara bekräftade betyg
// (aldrig hasharna) och skriver bara via funktionerna i supabase/omdomen.sql.

import { getAdminSql, getSql } from "./client.ts";
import type { RatingSummary } from "../ratings.ts";

/** Snitt och antal bekräftade betyg per utövare. */
export async function ratingSummaries(): Promise<Map<number, RatingSummary>> {
  const sql = getSql();
  const rows = await sql<{ practitioner_id: number; avg: string; count: number }[]>`
    SELECT practitioner_id, avg(betyg)::numeric(4,2) AS avg, count(*)::int AS count
    FROM omdomen WHERE bekraftad IS NOT NULL GROUP BY practitioner_id`;
  return new Map(rows.map((r) => [r.practitioner_id, { avg: Number(r.avg), count: r.count }]));
}

/** Sparar ett obekräftat betyg. Id, eller null om spärren slog till. */
export async function saveRating(practitionerId: number, betyg: number, mejlHash: string, ipHash: string): Promise<number | null> {
  const sql = getSql();
  const [row] = await sql<{ id: number | null }[]>`SELECT omdome_spara(${practitionerId}, ${betyg}, ${mejlHash}, ${ipHash}) AS id`;
  return row?.id ?? null;
}

/** Bekräftar ett betyg. Utövarens slug, eller null om länken inte gäller. */
export async function confirmRating(id: number, betyg: number): Promise<string | null> {
  const sql = getSql();
  const [row] = await sql<{ slug: string | null }[]>`SELECT omdome_bekrafta(${id}, ${betyg}) AS slug`;
  return row?.slug ?? null;
}

export type AdminRating = { id: number; betyg: number; skapad: Date; bekraftad: Date | null; ip: string; namn: string; slug: string };

/** Admin: senaste betygen (alla, även obekräftade). */
export async function listRatingsForAdmin(): Promise<AdminRating[]> {
  const sql = getAdminSql();
  if (!sql) return [];
  return sql<AdminRating[]>`
    SELECT o.id, o.betyg, o.skapad, o.bekraftad, left(o.ip_hash, 8) AS ip, p.name AS namn, p.slug
    FROM omdomen o JOIN practitioners p ON p.id = o.practitioner_id
    ORDER BY o.skapad DESC LIMIT 300`;
}

export async function deleteRating(id: number): Promise<void> {
  const sql = getAdminSql();
  if (!sql) throw new Error("DATABASE_ADMIN_URL saknas");
  await sql`DELETE FROM omdomen WHERE id = ${id}`;
}
