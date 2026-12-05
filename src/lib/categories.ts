// Kategorier: sex fasta (nedan) och egna som företag skriver in i anmälan
// (tabellen kategorier, supabase/kategorier.sql). Fasta kategorier. `slug` är värdet som sparas i databasen och
// används i URL:er (/kategori/massage). `schemaType` är typen i schema.org.
// `tone` används bara när ett foto saknas (kategori-ikon på färgad bakgrund).

export const CATEGORIES = [
  {
    slug: "massage",
    name: "Massage",
    schemaType: "HealthAndBeautyBusiness",
    tone: { bg: "#e3efec", fg: "#3f8577" },
  },
  {
    slug: "pt",
    name: "PT / Träning",
    schemaType: "ExerciseGym",
    tone: { bg: "#e4ebf5", fg: "#4472b0" },
  },
  {
    slug: "frisor",
    name: "Frisör",
    schemaType: "HairSalon",
    tone: { bg: "#f3e5ec", fg: "#a8517e" },
  },
  {
    slug: "kiropraktor",
    name: "Kiropraktor",
    schemaType: "Chiropractic",
    tone: { bg: "#ece8f7", fg: "#7d63c9" },
  },
  {
    slug: "naprapat",
    name: "Naprapat",
    schemaType: "PhysicalTherapy",
    tone: { bg: "#e7efe1", fg: "#5e8f42" },
  },
  {
    slug: "skonhet",
    name: "Skönhet / Hud",
    schemaType: "BeautySalon",
    tone: { bg: "#f5e6e4", fg: "#b3524a" },
  },
] as const;

export type BuiltinCategory = (typeof CATEGORIES)[number];
export type BuiltinSlug = BuiltinCategory["slug"];
/** Fast eller egen kategori, t.ex. "frisor" eller "yoga". */
export type CategorySlug = string;
export type Category = {
  slug: string;
  name: string;
  schemaType: string;
  tone: { bg: string; fg: string };
  custom: boolean;
};

const CUSTOM_TONE = { bg: "#f4f4f5", fg: "#6b6b70" };
const SLUG = /^[a-z0-9åäöéü]+(?:-[a-z0-9åäöéü]+)*$/;

export function isBuiltinSlug(value: string): value is BuiltinSlug {
  return CATEGORIES.some((c) => c.slug === value);
}

/** Giltig kategori: en fast, eller en egen i rätt format. */
export function isCategorySlug(value: string): boolean {
  return isBuiltinSlug(value) || (value.length >= 2 && value.length <= 40 && SLUG.test(value));
}

/** Kategorin för en slug. Egna kategorier får sitt namn ur slugen ("nagel-terapeut" → "Nagel terapeut"). */
export function getCategory(slug: string): Category | undefined {
  const builtin = CATEGORIES.find((c) => c.slug === slug);
  if (builtin) return { ...builtin, custom: false };
  if (!isCategorySlug(slug)) return undefined;
  const name = slug.replace(/-/g, " ");
  return { slug, name: name.charAt(0).toLocaleUpperCase("sv-SE") + name.slice(1), schemaType: "LocalBusiness", tone: CUSTOM_TONE, custom: true };
}

/** Slug för en egen kategori ur det man skrivit: "Yoga & Meditation" → "yoga-meditation". */
export function customSlug(text: string): string {
  return text
    .toLocaleLowerCase("sv-SE")
    .normalize("NFC")
    .replace(/[^a-z0-9åäöéü]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

// ---------- Liknande stavning ----------
// Nyckeln tål små skillnader: inga å/ä/ö, inga mellanslag/tecken och inga
// dubbla bokstäver ("Massssage", "masage" och "Massage" blir samma).
export function categoryKey(text: string): string {
  return text
    .toLocaleLowerCase("sv-SE")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .replace(/(.)\1+/g, "$1");
}

function distance(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

// Hur många bokstäver som får skilja: inget för korta ord, 1 för medel, 2 för långa.
function tolerance(key: string): number {
  return key.length <= 3 ? 0 : key.length <= 6 ? 1 : 2;
}

type Candidate = { slug: string; name: string; keys: string[]; builtin: boolean };

function candidates(customSlugs: string[]): Candidate[] {
  const builtin = CATEGORIES.map((c) => ({
    slug: c.slug as string,
    name: c.name as string,
    // "PT / Träning" ska hittas på både "pt" och "träning".
    keys: [c.slug, c.name, ...c.name.split("/")].map(categoryKey).filter(Boolean),
    builtin: true,
  }));
  const custom = customSlugs
    .filter((s) => !isBuiltinSlug(s))
    .map((s) => ({ slug: s, name: getCategory(s)?.name ?? s, keys: [categoryKey(s)], builtin: false }));
  return [...builtin, ...custom];
}

/** En befintlig kategori som är samma sak som texten (bara stavat lite annorlunda), annars null. */
export function matchCategory(text: string, customSlugs: string[]): string | null {
  const k = categoryKey(text);
  if (k.length < 2) return null;
  let best: { slug: string; d: number } | null = null;
  for (const c of candidates(customSlugs)) {
    for (const ck of c.keys) {
      const d = distance(k, ck);
      if (d <= tolerance(ck) && (!best || d < best.d)) best = { slug: c.slug, d };
    }
  }
  return best?.slug ?? null;
}

/** Förslag medan man skriver: de som börjar likadant eller stavas nästan likadant. */
export function suggestCategories(text: string, customSlugs: string[], limit = 6): { slug: string; name: string }[] {
  const k = categoryKey(text);
  if (k.length < 2) return [];
  const scored: { slug: string; name: string; score: number }[] = [];
  for (const c of candidates(customSlugs)) {
    let score = Infinity;
    for (const ck of c.keys) {
      if (ck.startsWith(k)) score = Math.min(score, 0);
      else if (ck.includes(k)) score = Math.min(score, 1);
      else {
        // Jämför också med början av ordet, så att "masa" hittar "massage" medan man skriver.
        const d = Math.min(distance(k, ck), distance(k, ck.slice(0, k.length)));
        if (d <= tolerance(k)) score = Math.min(score, 1 + d);
      }
    }
    if (score < Infinity) scored.push({ slug: c.slug, name: c.name, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.name.localeCompare(b.name, "sv"))
    .slice(0, limit)
    .map(({ slug, name }) => ({ slug, name }));
}

/** Fasta kategorier först (i sin ordning), sedan egna i bokstavsordning. */
export function sortCategorySlugs(slugs: Iterable<string>): string[] {
  const order = (s: string) => {
    const i = CATEGORIES.findIndex((c) => c.slug === s);
    return i === -1 ? CATEGORIES.length : i;
  };
  return [...new Set(slugs)].sort((a, b) => order(a) - order(b) || a.localeCompare(b, "sv"));
}
