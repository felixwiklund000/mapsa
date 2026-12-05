// Företagets bokningar (/konto/bokningar och /konto/schema). Körs med
// adminrollen; varje fråga kräver att företaget hör till den inloggade
// adressen (owns i konto.ts), så ett företag ser och ändrar bara sina egna.

import { getAdminSql } from "./client.ts";
import { owns } from "./konto.ts";
import type { BookingStatus } from "../booking.ts";

function db() {
  const sql = getAdminSql();
  if (!sql) throw new Error("DATABASE_ADMIN_URL saknas i Vercel.");
  return sql;
}
const norm = (email: string) => email.trim().toLowerCase();

export type CompanyBooking = {
  id: number;
  practitioner_id: number;
  status: BookingStatus;
  tjanst: string;
  pris_sek: number;
  minuter: number;
  start: Date;
  slut: Date;
  kund_namn: string;
  kund_telefon: string | null;
  kund_mejl: string | null;
  skapad: Date;
};

const COLUMNS = (sql: ReturnType<typeof db>) =>
  sql`b.id, b.practitioner_id, b.status, b.tjanst, b.pris_sek, b.minuter, b.start, b.slut,
      b.kund_namn, b.kund_telefon, b.kund_mejl, b.skapad`;

/** Bekräftade bokningar vars tid har passerat blir Genomförda (körs när listorna läses in). */
async function markCompleted(sql: ReturnType<typeof db>, practitionerId: number): Promise<void> {
  await sql`UPDATE bokningar SET status = 'genomford'
             WHERE practitioner_id = ${practitionerId} AND status = 'bekraftad' AND slut < now()`;
}

/** Alla bokningar till företaget: Skickade först, sedan nyaste först. */
export async function listCompanyBookings(email: string, practitionerId: number): Promise<CompanyBooking[]> {
  const sql = db();
  const e = norm(email);
  const [p] = await sql<{ id: number }[]>`SELECT p.id FROM practitioners p WHERE p.id = ${practitionerId} AND ${owns(sql, e)}`;
  if (!p) return [];
  await markCompleted(sql, p.id);
  return sql<CompanyBooking[]>`
    SELECT ${COLUMNS(sql)} FROM bokningar b
     WHERE b.practitioner_id = ${p.id}
     ORDER BY (b.status = 'skickad') DESC, b.skapad DESC
     LIMIT 500`;
}

/** Skickade och bekräftade bokningar som börjar mellan from och to (för schemat). */
export async function scheduleBookings(email: string, practitionerId: number, from: Date, to: Date): Promise<CompanyBooking[]> {
  const sql = db();
  const e = norm(email);
  const [p] = await sql<{ id: number }[]>`SELECT p.id FROM practitioners p WHERE p.id = ${practitionerId} AND ${owns(sql, e)}`;
  if (!p) return [];
  await markCompleted(sql, p.id);
  return sql<CompanyBooking[]>`
    SELECT ${COLUMNS(sql)} FROM bokningar b
     WHERE b.practitioner_id = ${p.id} AND b.status IN ('skickad', 'bekraftad')
       AND b.start < ${to} AND b.slut > ${from}
     ORDER BY b.start`;
}

/** Vad företaget får göra, och från vilka statusar. */
export const COMPANY_ACTIONS = {
  godkann: { to: "bekraftad", from: ["skickad"] },
  ej_betald: { to: "ej_betald", from: ["skickad"] },
  avboka: { to: "avbokad", from: ["skickad", "bekraftad"] },
} as const;
export type CompanyAction = keyof typeof COMPANY_ACTIONS;
export const isCompanyAction = (v: string): v is CompanyAction => Object.hasOwn(COMPANY_ACTIONS, v);

/**
 * Ändrar status – bara om bokningen hör till ett av företagets företag och
 * har en status som tillåter ändringen. Annars false (inget ändras).
 * Databasens trigger kontrollerar ordningen en gång till.
 */
export async function companySetStatus(email: string, bookingId: number, action: CompanyAction): Promise<boolean> {
  const sql = db();
  const e = norm(email);
  const a = COMPANY_ACTIONS[action];
  const rows = await sql`
    UPDATE bokningar b SET status = ${a.to}
     WHERE b.id = ${bookingId} AND b.status IN ${sql([...a.from])}
       AND (${action} <> 'avboka' OR b.status <> 'bekraftad' OR b.slut > now())
       AND EXISTS (SELECT 1 FROM practitioners p WHERE p.id = b.practitioner_id AND ${owns(sql, e)})
     RETURNING b.id`;
  return rows.length > 0;
}
