// Bokningar i Mapsas bokningssystem (supabase/bokningar.sql). Körs med
// adminrollen. Kundens id och företagets ägare tas alltid från inloggningen
// av anroparen – varje fråga som läser eller ändrar en bokning är bunden till dem.
//
// Lediga tider räknas ut i databasen, i svensk tid: öppettiderna för dagen,
// var 15:e minut, hela tjänsten ska rymmas före stängning, tidigast 1 timme
// fram och inte krocka med en bokning som är skickad eller bekräftad.
// Regeln bokningar_ingen_dubbelbokning stoppar två samtidiga bokningar.

import { getAdminSql } from "./client.ts";
import { MIN_NOTICE_MIN, SLOT_STEP_MIN, TIME_ZONE, type BookingStatus } from "../booking.ts";

function db() {
  const sql = getAdminSql();
  if (!sql) throw new Error("DATABASE_ADMIN_URL saknas i Vercel.");
  return sql;
}
type Sql = ReturnType<typeof db>;

/** SQL-villkor: företaget p har Mapsas bokning uppsatt (Swish, öppettider och tjänst med längd). */
export function bookingReadySql(sql: Sql, alias = "p") {
  const p = sql(alias);
  return sql`(${p}.bokningstyp = 'mapsa' AND ${p}.swishnummer IS NOT NULL
    AND EXISTS (SELECT 1 FROM oppettider o WHERE o.practitioner_id = ${p}.id)
    AND EXISTS (SELECT 1 FROM services s WHERE s.practitioner_id = ${p}.id AND s.duration_min IS NOT NULL))`;
}

export type BookableService = { id: number; name: string; price_sek: number; duration_min: number };

export type BookableCompany = {
  id: number;
  slug: string;
  name: string;
  category: string;
  area: string;
  address: string | null;
  image: string | null;
  swishnummer: string | null;
  ready: boolean;
  services: BookableService[];
  /** Veckodagar (1 = måndag) med öppettider. */
  openDays: number[];
};

/** Ett publicerat företag med Mapsas bokningssystem, eller null. */
export async function getBookableCompany(slug: string): Promise<BookableCompany | null> {
  const sql = db();
  const [p] = await sql<Omit<BookableCompany, "services" | "openDays">[]>`
    SELECT p.id, p.slug, p.name, p.category, p.area, p.address, p.swishnummer,
           (SELECT i.path FROM images i WHERE i.practitioner_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image,
           ${bookingReadySql(sql)} AS ready
      FROM practitioners p
     WHERE p.slug = ${slug} AND p.status = 'publicerad' AND p.bokningstyp = 'mapsa'`;
  if (!p) return null;
  const [services, days] = await Promise.all([
    sql<BookableService[]>`
      SELECT id, name, price_sek, duration_min FROM services
       WHERE practitioner_id = ${p.id} AND duration_min IS NOT NULL ORDER BY sort_order, id`,
    sql<{ veckodag: number }[]>`SELECT DISTINCT veckodag FROM oppettider WHERE practitioner_id = ${p.id} ORDER BY veckodag`,
  ]);
  return { ...p, services, openDays: days.map((d) => d.veckodag) };
}

/** Lediga starttider ("HH:MM", svensk tid) för en tjänst med `minutes` minuter en viss dag. */
export async function freeSlots(practitionerId: number, date: string, minutes: number, sql: Sql = db()): Promise<string[]> {
  const rows = await sql<{ tid: string }[]>`
    WITH intervall AS (
      SELECT (${date}::date + o.oppnar)  AT TIME ZONE ${TIME_ZONE} AS fran,
             (${date}::date + o.stanger) AT TIME ZONE ${TIME_ZONE} AS till
        FROM oppettider o
       WHERE o.practitioner_id = ${practitionerId} AND o.veckodag = extract(isodow FROM ${date}::date)
    )
    SELECT DISTINCT to_char(g AT TIME ZONE ${TIME_ZONE}, 'HH24:MI') AS tid, g
      FROM intervall,
           generate_series(intervall.fran, intervall.till - make_interval(mins => ${minutes}), make_interval(mins => ${SLOT_STEP_MIN})) AS g
     WHERE g >= now() + make_interval(mins => ${MIN_NOTICE_MIN})
       AND NOT EXISTS (
         SELECT 1 FROM bokningar b
          WHERE b.practitioner_id = ${practitionerId} AND b.status IN ('skickad', 'bekraftad')
            AND tstzrange(b.start, b.slut) && tstzrange(g, g + make_interval(mins => ${minutes})))
     ORDER BY g`;
  return rows.map((r) => r.tid);
}

/** Lediga tider för en tjänst hos ett publicerat företag med uppsatt Mapsa-bokning. Null om tjänsten inte går att boka. */
export async function freeSlotsForService(practitionerId: number, serviceId: number, date: string): Promise<string[] | null> {
  const sql = db();
  const [s] = await sql<{ minuter: number }[]>`
    SELECT s.duration_min AS minuter FROM services s JOIN practitioners p ON p.id = s.practitioner_id
     WHERE s.id = ${serviceId} AND p.id = ${practitionerId} AND p.status = 'publicerad' AND s.duration_min IS NOT NULL
       AND ${bookingReadySql(sql)}`;
  return s ? freeSlots(practitionerId, date, s.minuter, sql) : null;
}

export type NewBooking = {
  practitionerId: number;
  serviceId: number;
  date: string;
  time: string;
  kund: { id: number; namn: string; telefon: string; mejl: string };
};

/**
 * Skapar bokningen med status Skickad. Tjänst, pris och Swishnummer hämtas
 * från databasen (inte från formuläret) och tiden måste vara ledig just nu.
 */
export async function createBooking(b: NewBooking): Promise<{ id: number } | "upptagen" | "ogiltig"> {
  const sql = db();
  try {
    return await sql.begin(async (tx) => {
      const [c] = await tx<{ swishnummer: string; ready: boolean; tjanst: string; pris_sek: number; minuter: number }[]>`
        SELECT p.swishnummer, ${bookingReadySql(tx as never)} AS ready, s.name AS tjanst, s.price_sek AS pris_sek, s.duration_min AS minuter
          FROM practitioners p JOIN services s ON s.practitioner_id = p.id
         WHERE p.id = ${b.practitionerId} AND p.status = 'publicerad' AND s.id = ${b.serviceId} AND s.duration_min IS NOT NULL`;
      if (!c?.ready) return "ogiltig" as const;
      const free = await freeSlots(b.practitionerId, b.date, c.minuter, tx as never);
      if (!free.includes(b.time)) return "upptagen" as const;
      const [row] = await tx<{ id: number }[]>`
        INSERT INTO bokningar (practitioner_id, kund_id, tjanst, pris_sek, minuter, start, slut,
                               kund_namn, kund_telefon, kund_mejl, swishnummer)
        VALUES (${b.practitionerId}, ${b.kund.id}, ${c.tjanst}, ${c.pris_sek}, ${c.minuter},
                (${b.date}::date + ${b.time}::time) AT TIME ZONE ${TIME_ZONE},
                (${b.date}::date + ${b.time}::time) AT TIME ZONE ${TIME_ZONE} + make_interval(mins => ${c.minuter}),
                ${b.kund.namn}, ${b.kund.telefon}, ${b.kund.mejl}, ${c.swishnummer})
        RETURNING id`;
      return { id: row.id };
    });
  } catch (e) {
    // 23P01 = regeln mot dubbelbokning: någon annan hann boka samma tid.
    if ((e as { code?: string }).code === "23P01") return "upptagen";
    throw e;
  }
}

export type KundBooking = {
  id: number;
  status: BookingStatus;
  tjanst: string;
  pris_sek: number;
  minuter: number;
  start: Date;
  slut: Date;
  swishnummer: string;
  kund_namn: string;
  skapad: Date;
  foretag: string;
  foretag_slug: string;
  foretag_adress: string | null;
  foretag_telefon: string | null;
  /** Har tiden inte passerat än? */
  kommande: boolean;
};

const KUND_BOOKING_COLUMNS = (sql: ReturnType<typeof db>) => sql`
  b.id, b.status, b.tjanst, b.pris_sek, b.minuter, b.start, b.slut, b.swishnummer, b.kund_namn, b.skapad,
  p.name AS foretag, p.slug AS foretag_slug, coalesce(p.address, p.area) AS foretag_adress, nullif(p.phone, '') AS foretag_telefon, b.slut >= now() AS kommande`;

/** Bekräftade bokningar vars tid har passerat blir genomförda. */
async function markKundCompleted(sql: ReturnType<typeof db>, kundId: number): Promise<void> {
  await sql`UPDATE bokningar SET status = 'genomford' WHERE kund_id = ${kundId} AND status = 'bekraftad' AND slut < now()`;
}

/** Kundens egen bokning, annars null. */
export async function getKundBooking(id: number, kundId: number): Promise<KundBooking | null> {
  const sql = db();
  await markKundCompleted(sql, kundId);
  const [row] = await sql<KundBooking[]>`
    SELECT ${KUND_BOOKING_COLUMNS(sql)}
      FROM bokningar b JOIN practitioners p ON p.id = b.practitioner_id
     WHERE b.id = ${id} AND b.kund_id = ${kundId}`;
  return row ?? null;
}

/** Alla kundens bokningar: kommande först (närmast först), sedan tidigare (senaste först). */
export async function listKundBookings(kundId: number): Promise<KundBooking[]> {
  const sql = db();
  await markKundCompleted(sql, kundId);
  return sql<KundBooking[]>`
    SELECT ${KUND_BOOKING_COLUMNS(sql)}
      FROM bokningar b JOIN practitioners p ON p.id = b.practitioner_id
     WHERE b.kund_id = ${kundId}
     ORDER BY (b.slut >= now()) DESC,
              CASE WHEN b.slut >= now() THEN b.start END ASC,
              b.start DESC
     LIMIT 300`;
}

/** Kunden avbryter sin bokning. Bara den egna och bara när den är skickad eller ej betald. */
export async function cancelKundBooking(id: number, kundId: number): Promise<boolean> {
  const rows = await db()`
    UPDATE bokningar SET status = 'avbruten'
     WHERE id = ${id} AND kund_id = ${kundId} AND status IN ('skickad', 'ej_betald')
     RETURNING id`;
  return rows.length === 1;
}

/** Allt som behövs till mejlen om en bokning: bokningen, kunden och företaget. */
export type BookingMailData = {
  id: number;
  status: BookingStatus;
  tjanst: string;
  pris_sek: number;
  minuter: number;
  start: Date;
  slut: Date;
  swishnummer: string;
  kund_namn: string;
  kund_telefon: string | null;
  kund_mejl: string | null;
  foretag: string;
  foretag_mejl: string | null;
  foretag_telefon: string | null;
  foretag_adress: string | null;
};

export async function bookingMailData(id: number): Promise<BookingMailData | null> {
  const [row] = await db()<BookingMailData[]>`
    SELECT b.id, b.status, b.tjanst, b.pris_sek, b.minuter, b.start, b.slut, b.swishnummer,
           b.kund_namn, b.kund_telefon, coalesce(k.mejl, b.kund_mejl) AS kund_mejl,
           p.name AS foretag, nullif(p.phone, '') AS foretag_telefon, coalesce(p.address, p.area) AS foretag_adress,
           coalesce(nullif(p.email, ''),
             (SELECT a.mejl FROM ansokningar a WHERE a.practitioner_id = p.id ORDER BY a.skapad DESC LIMIT 1)) AS foretag_mejl
      FROM bokningar b
      JOIN practitioners p ON p.id = b.practitioner_id
      LEFT JOIN kunder k ON k.id = b.kund_id
     WHERE b.id = ${id}`;
  return row ?? null;
}
