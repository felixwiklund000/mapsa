// Kundkonton (tabellen kunder, supabase/kunder.sql). Körs med adminrollen
// (samma som /konto); appens roll når inte tabellen. Varje fråga tar kundens
// id från inloggningen – aldrig från formuläret.

import { getAdminSql } from "./client.ts";

function db() {
  const sql = getAdminSql();
  if (!sql) throw new Error("DATABASE_ADMIN_URL saknas i Vercel.");
  return sql;
}
const norm = (email: string) => email.trim().toLowerCase();

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

export type Kund = {
  id: number;
  mejl: string;
  namn: string;
  telefon: string;
  /** Ändras när bilden byts – används i bildens adress så att den inte cachas fel. */
  bild_version: number | null;
};

const KUND_COLUMNS = (sql: ReturnType<typeof db>) =>
  sql`id, mejl, namn, telefon, CASE WHEN bild IS NULL THEN NULL ELSE floor(extract(epoch FROM bild_andrad))::bigint END::float8 AS bild_version`;

export async function getKund(id: number): Promise<Kund | null> {
  const sql = db();
  const [row] = await sql<Kund[]>`SELECT ${KUND_COLUMNS(sql)} FROM kunder WHERE id = ${id}`;
  return row ?? null;
}

/** Nytt konto. "finns" om adressen redan har ett konto. */
export async function createKund(k: { mejl: string; namn: string; telefon: string; hash: string }): Promise<number | "finns"> {
  const sql = db();
  const [row] = await sql<{ id: number }[]>`
    INSERT INTO kunder (mejl, namn, telefon, hash) VALUES (${norm(k.mejl)}, ${k.namn}, ${k.telefon}, ${k.hash})
    ON CONFLICT (mejl) DO NOTHING RETURNING id`;
  return row?.id ?? "finns";
}

/** För inloggningen: id, hash och om inloggningen är låst just nu. */
export async function kundLoginRecord(email: string): Promise<{ id: number; hash: string; locked: boolean } | null> {
  const [row] = await db()<{ id: number; hash: string; locked: boolean }[]>`
    SELECT id, hash, coalesce(last_till > now(), false) AS locked FROM kunder WHERE mejl = ${norm(email)}`;
  return row ?? null;
}

export async function recordKundFailure(id: number): Promise<void> {
  await db()`
    UPDATE kunder SET
      misslyckade = CASE WHEN misslyckade + 1 >= ${MAX_FAILS} THEN 0 ELSE misslyckade + 1 END,
      last_till   = CASE WHEN misslyckade + 1 >= ${MAX_FAILS} THEN now() + make_interval(mins => ${LOCK_MINUTES}) ELSE last_till END
    WHERE id = ${id}`;
}

export async function recordKundSuccess(id: number): Promise<void> {
  await db()`UPDATE kunder SET misslyckade = 0, last_till = NULL WHERE id = ${id} AND (misslyckade > 0 OR last_till IS NOT NULL)`;
}

export async function kundHash(id: number): Promise<string | null> {
  const [row] = await db()<{ hash: string }[]>`SELECT hash FROM kunder WHERE id = ${id}`;
  return row?.hash ?? null;
}

export async function kundIdByEmail(email: string): Promise<{ id: number; hash: string } | null> {
  const [row] = await db()<{ id: number; hash: string }[]>`SELECT id, hash FROM kunder WHERE mejl = ${norm(email)}`;
  return row ?? null;
}

/** Ändra namn, telefon och mejl. "finns" om den nya adressen redan har ett konto. */
export async function updateKund(id: number, u: { mejl: string; namn: string; telefon: string }): Promise<"ok" | "finns"> {
  try {
    await db()`UPDATE kunder SET mejl = ${norm(u.mejl)}, namn = ${u.namn}, telefon = ${u.telefon}, andrad = now() WHERE id = ${id}`;
    return "ok";
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return "finns"; // unik mejl
    throw e;
  }
}

export async function setKundHash(id: number, hash: string): Promise<void> {
  await db()`UPDATE kunder SET hash = ${hash}, misslyckade = 0, last_till = NULL, andrad = now() WHERE id = ${id}`;
}

export async function setKundBild(id: number, mime: string, data: Buffer): Promise<void> {
  await db()`UPDATE kunder SET bild = ${data}, bild_mime = ${mime}, bild_andrad = clock_timestamp() WHERE id = ${id}`;
}

export async function removeKundBild(id: number): Promise<void> {
  await db()`UPDATE kunder SET bild = NULL, bild_mime = NULL, bild_andrad = NULL WHERE id = ${id}`;
}

export async function kundBild(id: number): Promise<{ data: Buffer; mime: string } | null> {
  const [row] = await db()<{ data: Buffer | null; mime: string | null }[]>`SELECT bild AS data, bild_mime AS mime FROM kunder WHERE id = ${id}`;
  return row?.data && row.mime ? { data: row.data, mime: row.mime } : null;
}

/**
 * Raderar kontot och profilbilden. Bokningar som väntar på företaget avbryts.
 * Bekräftade bokningar som inte har varit än ligger kvar hos företaget med
 * namn och telefon, så att de vet vem som kommer. Övriga avidentifieras.
 */
export async function deleteKund(id: number): Promise<void> {
  await db().begin(async (tx) => {
    await tx`UPDATE bokningar SET status = 'avbruten' WHERE kund_id = ${id} AND status = 'skickad'`;
    await tx`UPDATE bokningar SET kund_namn = 'Raderad kund', kund_telefon = NULL, kund_mejl = NULL
              WHERE kund_id = ${id} AND NOT (status = 'bekraftad' AND slut > now())`;
    await tx`DELETE FROM kunder WHERE id = ${id}`;
  });
}
