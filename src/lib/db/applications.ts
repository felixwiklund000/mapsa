// Anmälningar (tabellen ansokningar). Skrivs bara från servern.

import { getSql } from "./client.ts";
import type { CategorySlug } from "../categories.ts";

/** Uppgifterna som hör till företagsformen (supabase/foretagsform.sql). */
export type CompanyFormDetails =
  | { foretagsform: "ab" | "enskild"; orgnr: string; registrerat_namn: string; f_skatt: boolean | null }
  | { foretagsform: "uf"; uf_namn: string; skola_ort: string; delagare: string[]; larare_namn: string; larare_mejl: string; lasar: string };

export type NewApplication = {
  form: CompanyFormDetails;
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
  const f = a.form;
  const company = f.foretagsform === "uf" ? null : f;
  const uf = f.foretagsform === "uf" ? f : null;
  const [row] = await sql<{ id: number }[]>`
    INSERT INTO ansokningar
      (foretagsnamn, kategori, adress, lat, lng, tjanst, pris, bokningslank,
       kontaktnamn, mejl, telefon, kalla, samtycke_at,
       foretagsform, orgnr, registrerat_namn, f_skatt,
       uf_namn, skola_ort, delagare, larare_namn, larare_mejl, lasar)
    VALUES
      (${a.foretagsnamn}, ${a.kategori}, ${a.adress}, ${a.lat}, ${a.lng}, ${a.tjanst}, ${a.pris},
       ${a.bokningslank}, ${a.kontaktnamn}, ${a.mejl}, ${a.telefon}, ${a.kalla}, now(),
       ${f.foretagsform}, ${company?.orgnr ?? null}, ${company?.registrerat_namn ?? null}, ${company?.f_skatt ?? null},
       ${uf?.uf_namn ?? null}, ${uf?.skola_ort ?? null}, ${uf ? uf.delagare : null},
       ${uf?.larare_namn ?? null}, ${uf?.larare_mejl ?? null}, ${uf?.lasar ?? null})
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
