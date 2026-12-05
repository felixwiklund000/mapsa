// Databasfrågor för företagens egen sida (/konto). Varje fråga är bunden till
// den inloggade mejladressen: ett företag räknas som ditt om dess mejl är din
// adress, eller om det skapades från en anmälan som du skickade in. Körs med
// adminrollen (DATABASE_ADMIN_URL), därför sker ägarkontrollen i varje fråga.

import { getAdminSql } from "./client.ts";
import { nearestArea } from "./admin.ts";

function db() {
  const sql = getAdminSql();
  if (!sql) throw new Error("DATABASE_ADMIN_URL saknas i Vercel.");
  return sql;
}

const norm = (email: string) => email.trim().toLowerCase();

export type KontoApplication = {
  id: number;
  skapad: Date;
  status: "ny" | "godkand" | "nekad";
  foretagsnamn: string;
  kategori: string;
  adress: string;
  tjanst: string;
  pris: number;
  practitioner_id: number | null;
};

export type KontoService = { id: number; name: string; price_sek: number; duration_min: number | null };
export type KontoImage = { id: number; path: string };

export type KontoCompany = {
  id: number;
  slug: string;
  name: string;
  category: string;
  area: string;
  address: string | null;
  lat: number;
  lng: number;
  opening_hours: string | null;
  description: string | null;
  booking_url: string;
  email: string;
  phone: string | null;
  campaign: string | null;
  video_url: string | null;
  level: "grundlistning" | "bas" | "mellan" | "vip";
  status: "vantar_granskning" | "publicerad" | "inaktiv";
  booking_clicks: number;
  registered_at: Date;
  services: KontoService[];
  images: KontoImage[];
};

/** Finns det något företag eller någon anmälan med den här adressen? */
export async function kontoExists(email: string): Promise<boolean> {
  const e = norm(email);
  const [row] = await db()<{ finns: boolean }[]>`
    SELECT EXISTS (SELECT 1 FROM practitioners WHERE lower(email) = ${e})
        OR EXISTS (SELECT 1 FROM ansokningar WHERE lower(mejl) = ${e}) AS finns`;
  return Boolean(row?.finns);
}

/** Villkor: företaget p hör till adressen e. */
function owns(sql: ReturnType<typeof db>, e: string) {
  return sql`(lower(p.email) = ${e} OR EXISTS (
    SELECT 1 FROM ansokningar a WHERE a.practitioner_id = p.id AND lower(a.mejl) = ${e}))`;
}

export async function kontoOverview(email: string): Promise<{ applications: KontoApplication[]; companies: KontoCompany[] }> {
  const sql = db();
  const e = norm(email);
  const [applications, rows] = await Promise.all([
    sql<KontoApplication[]>`
      SELECT id, skapad, status, foretagsnamn, kategori, adress, tjanst, pris, practitioner_id
        FROM ansokningar WHERE lower(mejl) = ${e} ORDER BY skapad DESC`,
    sql<Omit<KontoCompany, "services" | "images">[]>`
      SELECT p.id, p.slug, p.name, p.category, p.area, p.address, p.lat, p.lng, p.opening_hours,
             p.description, p.booking_url, p.email, p.phone, p.campaign, p.video_url, p.level,
             p.status, p.booking_clicks, p.registered_at
        FROM practitioners p WHERE ${owns(sql, e)} ORDER BY p.registered_at DESC`,
  ]);
  if (rows.length === 0) return { applications, companies: [] };
  const ids = rows.map((r) => r.id);
  const [services, images] = await Promise.all([
    sql<(KontoService & { practitioner_id: number })[]>`
      SELECT id, practitioner_id, name, price_sek, duration_min FROM services
       WHERE practitioner_id IN ${sql(ids)} ORDER BY sort_order, id`,
    sql<(KontoImage & { practitioner_id: number })[]>`
      SELECT id, practitioner_id, path FROM images WHERE practitioner_id IN ${sql(ids)} ORDER BY sort_order, id`,
  ]);
  const companies = rows.map((r) => ({
    ...r,
    services: services.filter((s) => s.practitioner_id === r.id),
    images: images.filter((i) => i.practitioner_id === r.id),
  }));
  return { applications, companies };
}

export async function getOwnedCompany(email: string, id: number): Promise<KontoCompany | null> {
  const { companies } = await kontoOverview(email);
  return companies.find((c) => c.id === id) ?? null;
}

export type CompanyUpdate = {
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  booking_url: string;
  email: string;
  phone: string | null;
  opening_hours: string | null;
  description: string | null;
  campaign: string | null;
  video_url: string | null;
  services: { name: string; price_sek: number; duration_min: number | null }[];
};

/** Spara ändringarna (bara om företaget är ditt). Tjänsterna ersätts. */
export async function updateCompany(email: string, id: number, u: CompanyUpdate): Promise<boolean> {
  const e = norm(email);
  return db().begin(async (tx) => {
    const [p] = await tx<{ id: number }[]>`
      UPDATE practitioners p SET
        name = ${u.name}, category = ${u.category}, address = ${u.address}, lat = ${u.lat}, lng = ${u.lng},
        area = ${nearestArea(u.lat, u.lng)}, booking_url = ${u.booking_url}, email = ${u.email},
        phone = ${u.phone}, opening_hours = ${u.opening_hours}, description = ${u.description},
        campaign = ${u.campaign}, video_url = ${u.video_url}, updated_at = now()
      WHERE p.id = ${id} AND ${owns(tx as never, e)}
      RETURNING p.id`;
    if (!p) return false;
    await tx`DELETE FROM services WHERE practitioner_id = ${id}`;
    for (const [i, s] of u.services.entries()) {
      await tx`INSERT INTO services (practitioner_id, name, price_sek, duration_min, sort_order)
               VALUES (${id}, ${s.name}, ${s.price_sek}, ${s.duration_min}, ${i})`;
    }
    return true;
  });
}

/** Lägg till en bild (bara om företaget är ditt och planen tillåter fler). */
export async function addImage(email: string, id: number, mime: string, data: Buffer, maxImages: number): Promise<"ok" | "full" | "nej"> {
  const e = norm(email);
  return db().begin(async (tx) => {
    const [p] = await tx<{ id: number; n: number }[]>`
      SELECT p.id, (SELECT count(*)::int FROM images i WHERE i.practitioner_id = p.id) AS n
        FROM practitioners p WHERE p.id = ${id} AND ${owns(tx as never, e)} FOR UPDATE`;
    if (!p) return "nej";
    if (p.n >= maxImages) return "full";
    const [img] = await tx<{ id: number }[]>`
      INSERT INTO images (practitioner_id, path, sort_order, data, mime)
      VALUES (${id}, '', ${p.n}, ${data}, ${mime}) RETURNING id`;
    await tx`UPDATE images SET path = ${`/bild/${img.id}`} WHERE id = ${img.id}`;
    return "ok";
  });
}

export async function deleteImage(email: string, imageId: number): Promise<void> {
  const e = norm(email);
  const sql = db();
  await sql`DELETE FROM images i USING practitioners p
             WHERE i.id = ${imageId} AND p.id = i.practitioner_id AND ${owns(sql, e)}`;
}

/** Gör en bild till huvudbild (först i ordningen). */
export async function makeMainImage(email: string, imageId: number): Promise<void> {
  const e = norm(email);
  await db().begin(async (tx) => {
    const [img] = await tx<{ practitioner_id: number }[]>`
      SELECT i.practitioner_id FROM images i JOIN practitioners p ON p.id = i.practitioner_id
       WHERE i.id = ${imageId} AND ${owns(tx as never, e)}`;
    if (!img) return;
    await tx`UPDATE images SET sort_order = sort_order + 1 WHERE practitioner_id = ${img.practitioner_id}`;
    await tx`UPDATE images SET sort_order = 0 WHERE id = ${imageId}`;
  });
}

// ---------- Lösenord (supabase/losenord.sql) ----------

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

export async function hasPassword(email: string): Promise<boolean> {
  const [row] = await db()<{ finns: boolean }[]>`SELECT EXISTS (SELECT 1 FROM konto_losenord WHERE mejl = ${norm(email)}) AS finns`;
  return Boolean(row?.finns);
}

/** Sparar (eller byter) lösenordet. Hashen räknas fram av anroparen. */
export async function savePasswordHash(email: string, hash: string): Promise<void> {
  await db()`
    INSERT INTO konto_losenord (mejl, hash) VALUES (${norm(email)}, ${hash})
    ON CONFLICT (mejl) DO UPDATE SET hash = EXCLUDED.hash, misslyckade = 0, last_till = NULL, andrad = now()`;
}

/** Tar bort lösenordet – då loggar man in med mejllänk igen. */
export async function removePassword(email: string): Promise<void> {
  await db()`DELETE FROM konto_losenord WHERE mejl = ${norm(email)}`;
}

/** Hashen och om inloggningen med lösenord är låst just nu. */
export async function passwordRecord(email: string): Promise<{ hash: string; locked: boolean } | null> {
  const [row] = await db()<{ hash: string; locked: boolean }[]>`
    SELECT hash, coalesce(last_till > now(), false) AS locked FROM konto_losenord WHERE mejl = ${norm(email)}`;
  return row ?? null;
}

/** Ett fel till. Efter MAX_FAILS i rad låses det i LOCK_MINUTES. */
export async function recordPasswordFailure(email: string): Promise<void> {
  await db()`
    UPDATE konto_losenord SET
      misslyckade = CASE WHEN misslyckade + 1 >= ${MAX_FAILS} THEN 0 ELSE misslyckade + 1 END,
      last_till   = CASE WHEN misslyckade + 1 >= ${MAX_FAILS} THEN now() + make_interval(mins => ${LOCK_MINUTES}) ELSE last_till END
    WHERE mejl = ${norm(email)}`;
}

export async function recordPasswordSuccess(email: string): Promise<void> {
  await db()`UPDATE konto_losenord SET misslyckade = 0, last_till = NULL WHERE mejl = ${norm(email)} AND (misslyckade > 0 OR last_till IS NOT NULL)`;
}
