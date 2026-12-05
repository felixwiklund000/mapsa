// Anmälan (/foretag, "Lägg upp ditt företag"): fälten, stegen och reglerna.
// Samma regler används i formuläret (direkt när man trycker "Nästa") och på
// servern (actions.ts) – servern litar aldrig på webbläsaren.

import blekinge from "./blekinge-geo.json";
import { customSlug, isBuiltinSlug } from "./categories.ts";

export type Foretagsform = "ab" | "enskild" | "uf";

export const FORETAGSFORMER: { id: Foretagsform; name: string; hint: string }[] = [
  { id: "ab", name: "Aktiebolag (AB)", hint: "Organisationsnummer och F-skatt" },
  { id: "enskild", name: "Enskild firma", hint: "Organisationsnummer och F-skatt" },
  { id: "uf", name: "UF-företag", hint: "Skola, delägare och kontaktlärare" },
];

export const DEFAULT_LASAR = "2026/2027";

// ---------- Bokning (steg 5) ----------

export type Bokningstyp = "egen_lank" | "mapsa";

/**
 * Betalningsmetoder för Mapsas bokningssystem. En ny metod (t.ex. banköverföring)
 * läggs till som en rad här: id, namn, fältet som ska fyllas i och hur det kontrolleras.
 */
export const PAYMENT_METHODS = [
  {
    id: "swish",
    name: "Swish",
    field: "swishnummer",
    label: "Swishnummer",
    placeholder: "070-123 45 67 eller 123 456 78 90",
    inputMode: "tel",
    normalize: normalizeSwish,
    error: "Skriv ett giltigt Swishnummer: mobilnummer (07…) eller företagsnummer (123…), 10 siffror.",
  },
] as const satisfies readonly {
  id: string;
  name: string;
  field: keyof SignupFields;
  label: string;
  placeholder: string;
  inputMode: "tel" | "numeric" | "text";
  normalize: (value: string) => string | null;
  error: string;
}[];

export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];

export function getPaymentMethod(id: string) {
  return PAYMENT_METHODS.find((m) => m.id === id);
}

/** Swishnummer utan mellanslag/bindestreck: mobil "07XXXXXXXX" eller företag "123XXXXXXX", annars null. */
export function normalizeSwish(value: string): string | null {
  const digits = value.replace(/[\s-]/g, "");
  return /^(07\d{8}|123\d{7})$/.test(digits) ? digits : null;
}

export type SignupFields = {
  foretagsform: Foretagsform | "";
  // AB och enskild firma
  orgnr: string;
  registreratNamn: string;
  fSkatt: "" | "ja" | "nej"; // valfritt
  // UF-företag
  ufNamn: string;
  skolaOrt: string;
  delagare: string; // ett namn per rad
  lararNamn: string;
  lararMejl: string;
  lasar: string;
  // Fälten som fanns innan
  foretagsnamn: string;
  kategori: string; // en fast kategori, eller "egen" (då gäller egenKategori)
  egenKategori: string;
  adress: string;
  lat: string; // text i formuläret, tal på servern
  lng: string;
  tjanst: string;
  pris: string;
  bokningstyp: Bokningstyp | "";
  bokningslank: string; // vid egen länk
  mapsaNar: "" | "nu" | "senare"; // vid Mapsas bokningssystem
  betalningsmetod: PaymentMethodId | ""; // vid "Gör det nu"
  swishnummer: string;
  kontaktnamn: string;
  mejl: string;
  telefon: string;
};

export const EMPTY_SIGNUP: SignupFields = {
  foretagsform: "",
  orgnr: "",
  registreratNamn: "",
  fSkatt: "",
  ufNamn: "",
  skolaOrt: "",
  delagare: "",
  lararNamn: "",
  lararMejl: "",
  lasar: DEFAULT_LASAR,
  foretagsnamn: "",
  kategori: "",
  egenKategori: "",
  adress: "",
  lat: "",
  lng: "",
  tjanst: "",
  pris: "",
  bokningstyp: "",
  bokningslank: "",
  mapsaNar: "",
  betalningsmetod: "",
  swishnummer: "",
  kontaktnamn: "",
  mejl: "",
  telefon: "",
};

export type SignupErrors = Partial<Record<keyof SignupFields | "samtycke" | "form", string>>;

/** Stegen i formuläret och vilka fält som hör till vart och ett. */
export const SIGNUP_STEPS: { title: string; fields: (keyof SignupFields)[] }[] = [
  {
    title: "Företagsform",
    fields: ["foretagsform", "orgnr", "registreratNamn", "fSkatt", "ufNamn", "skolaOrt", "delagare", "lararNamn", "lararMejl", "lasar"],
  },
  { title: "Företaget", fields: ["foretagsnamn", "kategori", "egenKategori"] },
  { title: "Adress", fields: ["adress", "lat", "lng"] },
  { title: "Pris", fields: ["tjanst", "pris"] },
  { title: "Bokning", fields: ["bokningstyp", "bokningslank", "mapsaNar", "betalningsmetod", "swishnummer"] },
  { title: "Kontakt", fields: ["kontaktnamn", "mejl", "telefon"] },
];

const [minLng, minLat, maxLng, maxLat] = blekinge.bounds as [number, number, number, number];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9 ()-]{6,20}$/;

/** Bokningslänk: en webbadress (http/https) eller ett telefonnummer. */
export function normalizeBooking(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (PHONE.test(v)) return v;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Organisationsnummer med eller utan bindestreck → "NNNNNN-NNNN", eller null om
 * det inte är giltigt (fel längd eller fel kontrollsiffra enligt Luhn).
 * För enskild firma är numret personnumret – då godtas även 12 siffror (ÅÅÅÅ…).
 */
export function normalizeOrgnr(value: string): string | null {
  let digits = value.replace(/[\s-]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 12 && /^(16|18|19|20)/.test(digits)) digits = digits.slice(2);
  if (digits.length !== 10) return null;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    let d = Number(digits[i]) * (i % 2 === 0 ? 2 : 1);
    if (d > 9) d -= 9;
    sum += d;
  }
  if (sum % 10 !== 0) return null;
  return `${digits.slice(0, 6)}-${digits.slice(6)}`;
}

/** Delägarna som lista (en per rad, tomma rader bort). */
export function parseDelagare(value: string): string[] {
  return value
    .split("\n")
    .map((n) => n.trim())
    .filter(Boolean);
}

const LASAR = /^(\d{4})\/(\d{4})$/;

/** Kontrollerar de fält som anges (eller alla). Returnerar fel per fält. */
export function validateSignup(f: SignupFields, only?: (keyof SignupFields)[]): SignupErrors {
  const e: SignupErrors = {};
  const check = (k: keyof SignupFields) => !only || only.includes(k);
  const len = (s: string) => s.trim().length;

  // Företagsform och fälten som hör till den. Fält för en form man inte valt kontrolleras inte.
  if (check("foretagsform")) {
    if (f.foretagsform === "ab" || f.foretagsform === "enskild") {
      if (!f.orgnr.trim()) e.orgnr = "Skriv organisationsnumret.";
      else if (!normalizeOrgnr(f.orgnr)) e.orgnr = "Organisationsnumret stämmer inte. Kontrollera siffrorna (10 siffror, t.ex. 556677-8899).";
      if (len(f.registreratNamn) < 2 || len(f.registreratNamn) > 120) e.registreratNamn = "Skriv det registrerade företagsnamnet.";
      if (f.fSkatt !== "" && f.fSkatt !== "ja" && f.fSkatt !== "nej") e.fSkatt = "Välj ja eller nej.";
    } else if (f.foretagsform === "uf") {
      if (len(f.ufNamn) < 2 || len(f.ufNamn) > 120) e.ufNamn = "Skriv UF-företagets namn.";
      if (len(f.skolaOrt) < 2 || len(f.skolaOrt) > 160) e.skolaOrt = "Skriv skola och ort.";
      const owners = parseDelagare(f.delagare);
      if (owners.length === 0) e.delagare = "Lägg till minst en delägare.";
      else if (owners.length > 20 || owners.some((n) => n.length < 2 || n.length > 80)) e.delagare = "Skriv delägarnas namn (2–80 tecken var, högst 20).";
      if (len(f.lararNamn) < 2 || len(f.lararNamn) > 80) e.lararNamn = "Skriv kontaktlärarens namn.";
      if (!EMAIL.test(f.lararMejl.trim()) || len(f.lararMejl) > 160) e.lararMejl = "Skriv kontaktlärarens mejladress.";
      const m = LASAR.exec(f.lasar.trim());
      if (!m || Number(m[2]) !== Number(m[1]) + 1) e.lasar = "Skriv läsåret som t.ex. 2026/2027.";
    } else {
      e.foretagsform = "Välj företagsform.";
    }
  }

  if (check("foretagsnamn") && (len(f.foretagsnamn) < 2 || len(f.foretagsnamn) > 80))
    e.foretagsnamn = "Skriv företagets namn.";
  if (check("kategori")) {
    if (f.kategori === "egen") {
      const t = f.egenKategori.trim();
      if (t.length < 2 || t.length > 40 || customSlug(t).length < 2) e.egenKategori = "Skriv vilken kategori du är (2–40 tecken).";
    } else if (!isBuiltinSlug(f.kategori)) e.kategori = "Välj en kategori.";
  }
  if (check("adress") || check("lat") || check("lng")) {
    const lat = Number(f.lat);
    const lng = Number(f.lng);
    const placed = f.lat !== "" && f.lng !== "" && Number.isFinite(lat) && Number.isFinite(lng);
    if (len(f.adress) < 2 || len(f.adress) > 160 || !placed) e.adress = "Välj adressen i listan som dyker upp.";
    else if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) e.adress = "Mapsa finns bara i Blekinge än så länge.";
  }
  if (check("tjanst") && (len(f.tjanst) < 2 || len(f.tjanst) > 80)) e.tjanst = "Skriv vad tjänsten heter.";
  if (check("pris")) {
    const n = Number(f.pris.replace(/\s/g, ""));
    if (!/^\d{1,6}$/.test(f.pris.replace(/\s/g, "")) || n < 1 || n > 100000) e.pris = "Skriv priset i hela kronor.";
  }
  // Bokning: egen länk (samma kontroll som tidigare) eller Mapsas bokningssystem.
  if (check("bokningstyp")) {
    if (f.bokningstyp === "egen_lank") {
      if (!normalizeBooking(f.bokningslank) || len(f.bokningslank) > 300)
        e.bokningslank = "Klistra in länken till din bokning, eller skriv ett telefonnummer.";
    } else if (f.bokningstyp === "mapsa") {
      if (f.mapsaNar === "nu") {
        const method = getPaymentMethod(f.betalningsmetod);
        if (!method) e.betalningsmetod = "Välj hur kunderna ska betala.";
        else if (!method.normalize(f[method.field])) e[method.field] = method.error;
      } else if (f.mapsaNar !== "senare") {
        e.mapsaNar = "Välj om du vill sätta upp bokningen nu eller senare.";
      }
    } else {
      e.bokningstyp = "Välj hur kunderna ska boka.";
    }
  }
  if (check("kontaktnamn") && (len(f.kontaktnamn) < 2 || len(f.kontaktnamn) > 80)) e.kontaktnamn = "Skriv ditt namn.";
  if (check("mejl") && (!EMAIL.test(f.mejl.trim()) || len(f.mejl) > 160)) e.mejl = "Skriv en mejladress vi kan nå dig på.";
  if (check("telefon") && f.telefon.trim() && !PHONE.test(f.telefon.trim())) e.telefon = "Kontrollera telefonnumret.";
  return e;
}

/** Varifrån besökaren kom (?ref=julmarknad). Bara enkla ord, max 40 tecken. */
export function cleanRef(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase().slice(0, 40);
  return /^[a-z0-9_-]+$/.test(v) ? v : null;
}
