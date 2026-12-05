// Utövare → det kartan, listan och kortet behöver (pris, bokning, kategori).

import type { ShellItem } from "@/components/home-shell";
import { formatPrice, lowestPrice } from "@/components/practitioner-row";
import { getCategory } from "./categories";
import { getPlan } from "./plans";
import type { Practitioner } from "./db/practitioners";
import { isExternalUrl, isValidBookingUrl } from "./urls";

export function toShellItem(p: Practitioner): ShellItem {
  const price = lowestPrice(p);
  const categoryName = getCategory(p.category)?.name ?? "";
  return {
    slug: p.slug,
    name: p.name,
    label: price === null ? categoryName || p.name : formatPrice(price),
    lat: p.lat,
    lng: p.lng,
    href: `/utovare/${p.slug}`,
    image: p.images[0]?.path ?? null,
    category: p.category,
    categoryName,
    area: p.area,
    priceText: price === null ? null : `fr. ${formatPrice(price)}`,
    // Vad de erbjuder: de tre billigaste tjänsterna.
    offer:
      [...p.services]
        .sort((a, b) => a.priceSek - b.priceSek)
        .slice(0, 3)
        .map((s) => s.name)
        .join(" · ") || null,
    ...bookingTarget(p),
    featured: getPlan(p.level).featured,
  };
}

export const BOOKING_NOT_READY = "Bokning ej tillgänglig än";

/**
 * Vart Boka leder: egen bokningslänk (som tidigare), Mapsas bokning (/boka/…)
 * när den är uppsatt – annars ingen knapp, och för Mapsa-företag texten
 * "Bokning ej tillgänglig än".
 */
export function bookingTarget(p: Pick<Practitioner, "slug" | "bookingUrl" | "bookingMode" | "bookingReady">): {
  booking: { href: string; external: boolean } | null;
  bookingNote: string | null;
} {
  if (p.bookingMode === "mapsa") {
    return p.bookingReady ? { booking: { href: `/boka/${p.slug}`, external: false }, bookingNote: null } : { booking: null, bookingNote: BOOKING_NOT_READY };
  }
  return { booking: isValidBookingUrl(p.bookingUrl) ? { href: p.bookingUrl, external: isExternalUrl(p.bookingUrl) } : null, bookingNote: null };
}
