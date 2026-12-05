// Lösenord för företagens konto och för admin (supabase/losenord.sql).
// Två tabeller, samma upplägg: bara en scrypt-hash sparas, och efter
// MAX_FAILS fel i rad låses inloggningen med lösenord i LOCK_MINUTES.
// Körs med adminrollen – appens roll når inte tabellerna.

import { getAdminSql } from "./client.ts";

export type PasswordKind = "konto" | "admin";

const TABLE: Record<PasswordKind, string> = { konto: "konto_losenord", admin: "admin_losenord" };
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

function db() {
  const sql = getAdminSql();
  if (!sql) throw new Error("DATABASE_ADMIN_URL saknas i Vercel.");
  return sql;
}
const norm = (email: string) => email.trim().toLowerCase();

export async function hasPassword(kind: PasswordKind, email: string): Promise<boolean> {
  const sql = db();
  const [row] = await sql<{ finns: boolean }[]>`SELECT EXISTS (SELECT 1 FROM ${sql(TABLE[kind])} WHERE mejl = ${norm(email)}) AS finns`;
  return Boolean(row?.finns);
}

/** Sparar (eller byter) lösenordet. Hashen räknas fram av anroparen. */
export async function savePasswordHash(kind: PasswordKind, email: string, hash: string): Promise<void> {
  const sql = db();
  await sql`
    INSERT INTO ${sql(TABLE[kind])} (mejl, hash) VALUES (${norm(email)}, ${hash})
    ON CONFLICT (mejl) DO UPDATE SET hash = EXCLUDED.hash, misslyckade = 0, last_till = NULL, andrad = now()`;
}

/** Tar bort lösenordet – då loggar man in med mejllänk igen. */
export async function removePassword(kind: PasswordKind, email: string): Promise<void> {
  const sql = db();
  await sql`DELETE FROM ${sql(TABLE[kind])} WHERE mejl = ${norm(email)}`;
}

/** Hashen och om inloggningen med lösenord är låst just nu. */
export async function passwordRecord(kind: PasswordKind, email: string): Promise<{ hash: string; locked: boolean } | null> {
  const sql = db();
  const [row] = await sql<{ hash: string; locked: boolean }[]>`
    SELECT hash, coalesce(last_till > now(), false) AS locked FROM ${sql(TABLE[kind])} WHERE mejl = ${norm(email)}`;
  return row ?? null;
}

/** Ett fel till. Efter MAX_FAILS i rad låses det i LOCK_MINUTES. */
export async function recordPasswordFailure(kind: PasswordKind, email: string): Promise<void> {
  const sql = db();
  await sql`
    UPDATE ${sql(TABLE[kind])} SET
      misslyckade = CASE WHEN misslyckade + 1 >= ${MAX_FAILS} THEN 0 ELSE misslyckade + 1 END,
      last_till   = CASE WHEN misslyckade + 1 >= ${MAX_FAILS} THEN now() + make_interval(mins => ${LOCK_MINUTES}) ELSE last_till END
    WHERE mejl = ${norm(email)}`;
}

export async function recordPasswordSuccess(kind: PasswordKind, email: string): Promise<void> {
  const sql = db();
  await sql`UPDATE ${sql(TABLE[kind])} SET misslyckade = 0, last_till = NULL
            WHERE mejl = ${norm(email)} AND (misslyckade > 0 OR last_till IS NOT NULL)`;
}
