// Mapsas planer (kolumnen practitioners.level). Reglerna här styr vad ett
// företag kan fylla i på /konto och vad som visas på kartan och profilen.
// Betalning och byte av plan är inte byggt än – det kommer senare.

export type PlanLevel = "grundlistning" | "bas" | "mellan" | "vip";

export type Plan = {
  level: PlanLevel;
  name: string;
  priceSek: number;
  pitch: string;
  features: string[];
  /** Max antal bilder. */
  images: number;
  /** Max tecken i beskrivningen. */
  description: number;
  campaign: boolean;
  /** Utvald-märke och topplacering i kategorin. */
  featured: boolean;
  stats: boolean;
  video: boolean;
};

export const PLANS: Plan[] = [
  {
    level: "grundlistning",
    name: "Gratis",
    priceSek: 0,
    pitch: "Synas på kartan med pris och bokningslänk.",
    features: ["Prislapp på kartan", "Egen profilsida", "Länk till egen bokning", "1 bild"],
    images: 1,
    description: 300,
    campaign: false,
    featured: false,
    stats: false,
    video: false,
  },
  {
    level: "bas",
    name: "Bas",
    priceSek: 49,
    pitch: "Fler bilder, kampanjfält och längre beskrivning.",
    features: ["Allt i Gratis", "Upp till 6 bilder", "Kampanjfält", "Längre beskrivning"],
    images: 6,
    description: 1500,
    campaign: true,
    featured: false,
    stats: false,
    video: false,
  },
  {
    level: "mellan",
    name: "Mellan",
    priceSek: 149,
    pitch: "Topplacering i kategorin, klickstatistik och Utvald-märke.",
    features: ["Allt i Bas", "Topplacering i kategorin", "Klickstatistik", "Utvald-märke"],
    images: 6,
    description: 1500,
    campaign: true,
    featured: true,
    stats: true,
    video: false,
  },
  {
    level: "vip",
    name: "VIP",
    priceSek: 349,
    pitch: "Allt i Mellan, plus en video på profilen.",
    features: ["Allt i Mellan", "Video på profilen"],
    images: 6,
    description: 1500,
    campaign: true,
    featured: true,
    stats: true,
    video: true,
  },
];

export function getPlan(level: string): Plan {
  return PLANS.find((p) => p.level === level) ?? PLANS[0];
}

export function priceLabel(p: Plan): string {
  return p.priceSek === 0 ? "0 kr" : `${p.priceSek} kr/mån`;
}
