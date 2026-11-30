// Anmälningar (tabellen ansokningar). Skrivs bara från servern.

import { getSql } from "./client.ts";
import type { CategorySlug } from "../categories.ts";

export type NewApplication = {
  foretagsnamn: string;
  kategori: CategorySlug;
  adress: string;
  lat: number;
  lng: number;
  tjanst: string;
  pris: number;
  bokningslank: string;
  kontaktnamn: string;
  mejl: string;
  telefon: string | null;
  kalla: string | null;
};

export async function insertApplication(a: NewApplication): Promise<number> {
  const sql = getSql();
  const [row] = await sql<{ id: number }[]>`
    INSERT INTO ansokningar
      (foretagsnamn, kategori, adress, lat, lng, tjanst, pris, bokningslank,
       kontaktnamn, mejl, telefon, kalla, samtycke_at)
    VALUES
      (${a.foretagsnamn}, ${a.kategori}, ${a.adress}, ${a.lat}, ${a.lng}, ${a.tjanst}, ${a.pris},
       ${a.bokningslank}, ${a.kontaktnamn}, ${a.mejl}, ${a.telefon}, ${a.kalla}, now())
    RETURNING id`;
  return row.id;
}

/**
 * Hur många anmälningar har kommit nyss? Används som spärr mot spam och mot
 * att formuläret används för att skicka mejl till andra. Räknas i databasen
 * (funktionen ansokningar_kontroll) – appens roll får inte läsa mejladresserna.
 */
export async function recentApplications(mejl: string): Promise<{ sameMejl: number; lastHour: number }> {
  const sql = getSql();
  const [row] = await sql<{ samma_mejl: number; senaste_timmen: number }[]>`
    SELECT samma_mejl, senaste_timmen FROM ansokningar_kontroll(${mejl})`;
  return { sameMejl: Number(row?.samma_mejl ?? 0), lastHour: Number(row?.senaste_timmen ?? 0) };
}

export type ApplicationRow = NewApplication & { id: number; skapad: Date; status: "ny" | "godkand" | "nekad" };
