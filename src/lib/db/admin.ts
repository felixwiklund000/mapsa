// Databasfrågor för adminpanelen. Körs med adminrollen (DATABASE_ADMIN_URL,
// rollen mapsa_admin – se supabase/sakerhet.sql) och bara från sidor och
// server actions som först kollat inloggningen (requireAdmin).

import { AREAS } from "../areas.ts";
import { getAdminSql } from "./client.ts";

function db() {
  const sql = getAdminSql();
  if (!sql) throw new Error("DATABASE_ADMIN_URL saknas i Vercel.");
  return sql;
}

export type AppStatus = "ny" | "godkand" | "nekad";

export type AdminApplication = {
  id: number;
  skapad: Date;
  status: AppStatus;
  foretagsnamn: string;
  kategori: string;
  adress: string;
  tjanst: string;
  pris: number;
  bokningslank: string | null; // tom vid Mapsas bokningssystem
  kontaktnamn: string;
  mejl: string;
  telefon: string | null;
  kalla: string | null;
  // Bokning (supabase/bokning.sql) – tomt för äldre anmälningar.
  bokningstyp: "egen_lank" | "mapsa" | null;
  mapsa_bokning_status: "ej_uppsatt" | "uppsatt" | null;
  betalningsmetod: string | null;
  swishnummer: string | null;
  practitioner_id: number | null;
  practitioner_slug: string | null;
  // Företagsform (supabase/foretagsform.sql) – tomt för äldre anmälningar.
  foretagsform: "ab" | "enskild" | "uf" | null;
  orgnr: string | null;
  registrerat_namn: string | null;
  f_skatt: boolean | null;
  uf_namn: string | null;
  skola_ort: string | null;
  delagare: string[] | null;
  larare_namn: string | null;
  larare_mejl: string | null;
  lasar: string | null;
};

export type AdminCompany = {
  id: number;
  slug: string;
  name: string;
  category: string;
  area: string;
  status: "vantar_granskning" | "publicerad" | "inaktiv";
  level: "grundlistning" | "bas" | "mellan" | "vip";
  email: string;
  phone: string | null;
  booking_clicks: number;
  registered_at: Date;
  is_test_data: boolean;
  from_price: number | null;
};

export async function adminStats() {
  const [row] = await db()<
    {
      publicerade: number;
      dolda: number;
      nya: number;
      godkanda: number;
      nekade: number;
      klick: number;
      senaste_veckan: number;
    }[]
  >`
    SELECT
      (SELECT count(*)::int FROM practitioners WHERE status = 'publicerad' AND NOT is_test_data) AS publicerade,
      (SELECT count(*)::int FROM practitioners WHERE status <> 'publicerad' AND NOT is_test_data) AS dolda,
      (SELECT count(*)::int FROM ansokningar WHERE status = 'ny') AS nya,
      (SELECT count(*)::int FROM ansokningar WHERE status = 'godkand') AS godkanda,
      (SELECT count(*)::int FROM ansokningar WHERE status = 'nekad') AS nekade,
      (SELECT coalesce(sum(booking_clicks), 0)::int FROM practitioners WHERE NOT is_test_data) AS klick,
      (SELECT count(*)::int FROM ansokningar WHERE skapad > now() - interval '7 days') AS senaste_veckan`;
  return row;
}

export async function categoryCounts(): Promise<{ category: string; n: number }[]> {
  return db()<{ category: string; n: number }[]>`
    SELECT category, count(*)::int AS n FROM practitioners
    WHERE status = 'publicerad' AND NOT is_test_data GROUP BY category ORDER BY n DESC`;
}

export async function listApplications(status?: AppStatus, limit = 200): Promise<AdminApplication[]> {
  const sql = db();
  return sql<AdminApplication[]>`
    SELECT a.id, a.skapad, a.status, a.foretagsnamn, a.kategori, a.adress, a.tjanst, a.pris,
           a.bokningslank, a.kontaktnamn, a.mejl, a.telefon, a.kalla, a.practitioner_id,
           p.slug AS practitioner_slug,
           a.foretagsform, a.orgnr, a.registrerat_namn, a.f_skatt,
           a.uf_namn, a.skola_ort, a.delagare, a.larare_namn, a.larare_mejl, a.lasar,
           a.bokningstyp, a.mapsa_bokning_status, a.betalningsmetod, a.swishnummer
      FROM ansokningar a
      LEFT JOIN practitioners p ON p.id = a.practitioner_id
     ${status ? sql`WHERE a.status = ${status}` : sql``}
     ORDER BY a.skapad DESC
     LIMIT ${limit}`;
}

export async function listCompanies(): Promise<AdminCompany[]> {
  return db()<AdminCompany[]>`
    SELECT p.id, p.slug, p.name, p.category, p.area, p.status, p.level, p.email, p.phone,
           p.booking_clicks, p.registered_at, p.is_test_data,
           (SELECT min(s.price_sek) FROM services s WHERE s.practitioner_id = p.id) AS from_price
      FROM practitioners p
     ORDER BY p.is_test_data, CASE p.status WHEN 'publicerad' THEN 0 WHEN 'vantar_granskning' THEN 1 ELSE 2 END, lower(p.name)`;
}

/** Svensk text → adressdel: "Salong Trossö & Co" → "salong-trosso-co". */
export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[åä]/g, "a")
      .replace(/ö/g, "o")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "utovare"
  );
}

/** Närmaste kända område (för "Frisör · Trossö"). */
export function nearestArea(lat: number, lng: number): string {
  let best = AREAS[0];
  let bestD = Infinity;
  for (const a of AREAS) {
    const d = (a.lat - lat) ** 2 + ((a.lng - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return best.name;
}

/**
 * Godkänn en anmälan: företaget läggs upp på kartan (publicerat) med sin
 * billigaste tjänst, och anmälan markeras godkänd. Allt i en transaktion.
 * Returnerar företagets slug.
 */
export type Approved = { slug: string; mejl: string; foretagsnamn: string; kontaktnamn: string; nytt: boolean };

export async function approveApplication(id: number): Promise<Approved> {
  return db().begin(async (tx) => {
    const [a] = await tx<
      {
        foretagsnamn: string;
        kategori: string;
        adress: string;
        lat: number;
        lng: number;
        tjanst: string;
        pris: number;
        bokningslank: string | null;
        bokningstyp: "egen_lank" | "mapsa" | null;
        swishnummer: string | null;
        kontaktnamn: string;
        mejl: string;
        telefon: string | null;
        samtycke_at: Date;
        status: AppStatus;
        practitioner_id: number | null;
      }[]
    >`SELECT foretagsnamn, kategori, adress, lat, lng, tjanst, pris, bokningslank, bokningstyp, swishnummer, kontaktnamn, mejl, telefon,
             samtycke_at, status, practitioner_id
        FROM ansokningar WHERE id = ${id} FOR UPDATE`;
    if (!a) throw new Error("Anmälan finns inte.");
    if (a.practitioner_id) {
      const [p] = await tx<{ slug: string }[]>`SELECT slug FROM practitioners WHERE id = ${a.practitioner_id}`;
      if (p) return { slug: p.slug, mejl: a.mejl, foretagsnamn: a.foretagsnamn, kontaktnamn: a.kontaktnamn, nytt: false }; // redan godkänd
    }

    const base = slugify(a.foretagsnamn);
    const taken = new Set(
      (await tx<{ slug: string }[]>`SELECT slug FROM practitioners WHERE slug = ${base} OR slug LIKE ${base + "-%"}`).map((r) => r.slug),
    );
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;

    const [p] = await tx<{ id: number }[]>`
      INSERT INTO practitioners
        (slug, name, category, area, address, lat, lng, booking_url, bokningstyp, swishnummer, email, phone,
         level, status, consent_at, registered_at)
      VALUES
        (${slug}, ${a.foretagsnamn}, ${a.kategori}, ${nearestArea(a.lat, a.lng)}, ${a.adress}, ${a.lat}, ${a.lng},
         ${a.bokningslank ?? ""}, ${a.bokningstyp === "mapsa" ? "mapsa" : "egen_lank"}, ${a.bokningstyp === "mapsa" ? a.swishnummer : null}, ${a.mejl}, ${a.telefon}, 'grundlistning', 'publicerad', ${a.samtycke_at}, now())
      RETURNING id`;
    await tx`INSERT INTO services (practitioner_id, name, price_sek, sort_order) VALUES (${p.id}, ${a.tjanst}, ${a.pris}, 0)`;
    await tx`UPDATE ansokningar SET status = 'godkand', practitioner_id = ${p.id} WHERE id = ${id}`;
    return { slug, mejl: a.mejl, foretagsnamn: a.foretagsnamn, kontaktnamn: a.kontaktnamn, nytt: true };
  });
}

export async function setApplicationStatus(id: number, status: "ny" | "nekad"): Promise<void> {
  await db()`UPDATE ansokningar SET status = ${status} WHERE id = ${id} AND practitioner_id IS NULL`;
}

/** Ta bort en anmälan helt (t.ex. spam eller när någon vill bli borttagen). */
export async function deleteApplication(id: number): Promise<void> {
  await db()`DELETE FROM ansokningar WHERE id = ${id}`;
}

export async function setCompanyLevel(id: number, level: "grundlistning" | "bas" | "mellan" | "vip"): Promise<void> {
  await db()`UPDATE practitioners SET level = ${level}, updated_at = now() WHERE id = ${id}`;
}

export async function setCompanyStatus(id: number, status: "publicerad" | "inaktiv"): Promise<void> {
  await db()`UPDATE practitioners SET status = ${status}, updated_at = now() WHERE id = ${id}`;
}

/** Ta bort ett företag från Mapsa (tjänster och bilder följer med). */
export async function deleteCompany(id: number): Promise<void> {
  await db()`DELETE FROM practitioners WHERE id = ${id}`;
}
