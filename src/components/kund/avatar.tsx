// Kundens profilbild, eller initialer om ingen bild finns. Bilden hämtas från
// /mina-sidor/bild, som bara visar den inloggade kundens egen bild.

import type { Kund } from "@/lib/db/kunder";

export function KundAvatar({ kund, size = 64 }: { kund: Pick<Kund, "namn" | "bild_version">; size?: number }) {
  const initials = kund.namn
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  const style = { width: size, height: size };
  if (kund.bild_version) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- privat bild bakom inloggning, ska inte via bildoptimeringen
      <img src={`/mina-sidor/bild?v=${kund.bild_version}`} alt="" width={size} height={size} style={style} className="shrink-0 rounded-full object-cover ring-1 ring-line" />
    );
  }
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.38 }} className="flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-medium text-accent-ink">
      {initials || "?"}
    </span>
  );
}
