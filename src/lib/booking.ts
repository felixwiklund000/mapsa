// Mapsas bokningssystem: regler som delas av webbläsaren och servern.
// Tiderna räknas alltid i svensk tid (Europe/Stockholm).

export const TIME_ZONE = "Europe/Stockholm";
/** Lediga tider ligger var 15:e minut. */
export const SLOT_STEP_MIN = 15;
/** Man kan boka tidigast så här långt fram … */
export const MIN_NOTICE_MIN = 60;
/** … och högst så här många dagar fram. */
export const MAX_DAYS_AHEAD = 60;
/** Högst så här många tidsintervall per veckodag (t.ex. förmiddag och eftermiddag). */
export const MAX_INTERVALS_PER_DAY = 3;

export type BookingStatus = "skickad" | "bekraftad" | "ej_betald" | "avbruten" | "avbokad" | "genomford";

export const STATUS_LABEL: Record<BookingStatus, string> = {
  skickad: "Skickad",
  bekraftad: "Bekräftad",
  ej_betald: "Ej betald",
  avbruten: "Avbruten",
  avbokad: "Avbokad av företaget",
  genomford: "Genomförd",
};

/** 1 = måndag … 7 = söndag (ISO). */
export const WEEKDAYS = [
  { day: 1, short: "Mån", name: "Måndag" },
  { day: 2, short: "Tis", name: "Tisdag" },
  { day: 3, short: "Ons", name: "Onsdag" },
  { day: 4, short: "Tor", name: "Torsdag" },
  { day: 5, short: "Fre", name: "Fredag" },
  { day: 6, short: "Lör", name: "Lördag" },
  { day: 7, short: "Sön", name: "Söndag" },
] as const;

export type OpeningInterval = { day: number; from: string; to: string };

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isTime = (v: string) => TIME_RE.test(v);
export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/**
 * Kontrollerar öppettiderna: giltiga klockslag, stänger efter öppnar, inga
 * överlapp samma dag och högst MAX_INTERVALS_PER_DAY per dag. Fel per veckodag.
 */
export function validateOpeningHours(list: OpeningInterval[]): Record<number, string> {
  const errors: Record<number, string> = {};
  for (const { day } of WEEKDAYS) {
    const rows = list.filter((r) => r.day === day);
    if (rows.length > MAX_INTERVALS_PER_DAY) errors[day] = `Högst ${MAX_INTERVALS_PER_DAY} tider per dag.`;
    else if (rows.some((r) => !isTime(r.from) || !isTime(r.to))) errors[day] = "Skriv tiderna som 09:00.";
    else if (rows.some((r) => toMinutes(r.to) <= toMinutes(r.from))) errors[day] = "Stängningstiden måste vara efter öppningstiden.";
    else {
      const sorted = [...rows].sort((a, b) => toMinutes(a.from) - toMinutes(b.from));
      if (sorted.some((r, i) => i > 0 && toMinutes(r.from) < toMinutes(sorted[i - 1].to))) errors[day] = "Tiderna överlappar varandra.";
    }
  }
  return errors;
}

/** Dagens datum i Sverige som "ÅÅÅÅ-MM-DD". */
export function todayInSweden(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Datum ("ÅÅÅÅ-MM-DD") + n dagar. Räknas på kalenderdatum, så sommartid spelar ingen roll. */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** ISO-veckodag (1 = måndag) för ett datum. */
export function isoWeekday(date: string): number {
  const d = new Date(`${date}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(`${v}T12:00:00Z`).getTime()) && new Date(`${v}T12:00:00Z`).toISOString().startsWith(v);

/** Bokningsbara datum: från idag till MAX_DAYS_AHEAD dagar fram. */
export function bookableDates(today = todayInSweden()): string[] {
  return Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, i) => addDays(today, i));
}

/** "fredag 12 december" */
export function formatDateLong(date: string): string {
  return new Intl.DateTimeFormat("sv-SE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

/** Datum och tid för en tidpunkt, i svensk tid: { date: "fredag 12 december", time: "14:30" }. */
export function formatInSweden(at: Date): { date: string; time: string; iso: string } {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const iso = `${get("year")}-${get("month")}-${get("day")}`;
  return { date: formatDateLong(iso), time: `${get("hour")}:${get("minute")}`, iso };
}

export const formatKr = (n: number) => `${n.toLocaleString("sv-SE")} kr`;

/** Swishnummer som det brukar skrivas: 070-123 45 67 eller 123 456 78 90. */
export function formatSwish(n: string): string {
  if (/^07\d{8}$/.test(n)) return `${n.slice(0, 3)}-${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8)}`;
  if (/^123\d{7}$/.test(n)) return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8)}`;
  return n;
}

export function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Färg på statusmärket (Badge i dashboard-ui). */
export const STATUS_TONE: Record<BookingStatus, "neutral" | "green" | "flame" | "red" | "dark"> = {
  skickad: "flame",
  bekraftad: "green",
  ej_betald: "red",
  avbruten: "neutral",
  avbokad: "red",
  genomford: "dark",
};

/** Måndagen i veckan för ett datum. */
export const weekStart = (date: string) => addDays(date, 1 - isoWeekday(date));

/** ISO-veckonummer. */
export function isoWeek(date: string): number {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

/** Minuter efter midnatt i svensk tid. */
export function minutesInSweden(at: Date): number {
  const { time } = formatInSweden(at);
  return toMinutes(time);
}

/** Förklaring av statusen för kunden (Mina sidor → Bokningar). */
export const KUND_STATUS_TEXT: Record<BookingStatus, string> = {
  skickad: "Företaget bekräftar när betalningen kommit in.",
  bekraftad: "Kontakta företaget om du behöver ändra din bokning.",
  ej_betald: "Företaget har inte fått din betalning, så tiden är inte bokad. Kontakta företaget om du har swishat.",
  avbruten: "Du avbröt bokningen.",
  avbokad: "Företaget har avbokat tiden.",
  genomford: "Tiden har varit.",
};
