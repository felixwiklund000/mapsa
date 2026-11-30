// "Jag letar efter …" på startsidan: rutor som öppnar kartan filtrerad.
// Antingen en kategori (?kategori=) eller en tjänst som söks i fritext (?q=),
// t.ex. naglar eller hål i öronen – sökningen förstår vanliga synonymer
// (se SYNONYMS i search.ts).

import type { CategorySlug } from "./categories.ts";

export type Interest = {
  key: string;
  label: string;
  /** Ikonens namn (se interest-grid.tsx) och färg. */
  icon: "scissors" | "dumbbell" | "waves" | "hand" | "gem" | "eye" | "droplet" | "activity" | "bone";
  tone: { bg: string; fg: string };
} & ({ category: CategorySlug } | { q: string });

export const INTERESTS: Interest[] = [
  { key: "frisor", label: "Frisör", icon: "scissors", category: "frisor", tone: { bg: "#f3e5ec", fg: "#a8517e" } },
  { key: "pt", label: "PT", icon: "dumbbell", category: "pt", tone: { bg: "#e4ebf5", fg: "#4472b0" } },
  { key: "massage", label: "Massage", icon: "waves", category: "massage", tone: { bg: "#e3efec", fg: "#3f8577" } },
  { key: "naglar", label: "Naglar", icon: "hand", q: "naglar", tone: { bg: "#fbe8e1", fg: "#c2410c" } },
  { key: "hal", label: "Hål i öronen", icon: "gem", q: "hål i öronen", tone: { bg: "#f1e9f7", fg: "#8a55b5" } },
  { key: "fransar", label: "Fransar & bryn", icon: "eye", q: "fransar", tone: { bg: "#efe9e1", fg: "#7a5c3e" } },
  { key: "hud", label: "Hudvård", icon: "droplet", category: "skonhet", tone: { bg: "#f5e6e4", fg: "#b3524a" } },
  { key: "naprapat", label: "Naprapat", icon: "activity", category: "naprapat", tone: { bg: "#e7efe1", fg: "#5e8f42" } },
  { key: "kiropraktor", label: "Kiropraktor", icon: "bone", category: "kiropraktor", tone: { bg: "#ece8f7", fg: "#7d63c9" } },
];

export function interestHref(i: Interest): string {
  return "category" in i ? `/karta?kategori=${i.category}` : `/karta?q=${encodeURIComponent(i.q)}`;
}
