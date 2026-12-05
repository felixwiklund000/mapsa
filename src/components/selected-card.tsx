"use client";

// Kortet som visas när man väljer en utövare (tryck på prislapp eller rad).
// Prislapp → Boka = 2 tryck. Ersätter listan medan det är öppet.

import Link from "next/link";
import { X } from "lucide-react";
import { BookingButton } from "./booking-button";
import { Photo } from "./photo";
import { FeaturedBadge } from "./featured-badge";

export type CardItem = {
  slug: string;
  name: string;
  href: string;
  image: string | null;
  category: string;
  categoryName: string;
  area: string;
  priceText: string | null;
  /** Vad de erbjuder (tjänster), t.ex. "Klippning · Färg". */
  offer?: string | null;
  booking: { href: string; external: boolean } | null;
  /** Visas i stället för Boka, t.ex. "Bokning ej tillgänglig än". */
  bookingNote?: string | null;
  /** Mellan/VIP: Utvald-märke. */
  featured?: boolean;
};

/** onClose saknas = visningsexempel: ingen stängknapp. */
export function SelectedCard({ item, onClose }: { item: CardItem; onClose?: () => void }) {
  return (
    <article aria-label={item.name} className="relative">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Stäng"
          className="pressable absolute -top-1 -right-2 flex size-11 items-center justify-center rounded-full text-ink hover:bg-fill"
        >
          <X className="size-5" strokeWidth={2.25} aria-hidden />
        </button>
      )}

      <div className={`flex items-center gap-4 ${onClose ? "pr-10" : ""}`}>
        <Photo src={item.image} alt={item.name} category={item.category} className="size-16 shrink-0 rounded-ui" />
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-base font-medium">{item.name}</h2>
            {item.featured && <FeaturedBadge />}
          </div>
          <p className="truncate text-sm text-muted">
            {item.categoryName} · {item.area}
          </p>
          {item.priceText && <p className="mt-0.5 text-base font-medium">{item.priceText}</p>}
        </div>
      </div>
      {item.offer && <p className="mt-3 text-sm">{item.offer}</p>}
      {!item.booking && item.bookingNote && <p className="mt-3 text-sm font-medium text-muted">{item.bookingNote}</p>}

      <div className="mt-4 flex items-center gap-2">
        {item.booking ? (
          <>
            <BookingButton
              slug={item.slug}
              href={item.booking.href}
              external={item.booking.external}
              label="Boka"
              className="tap-guard flex-1"
            />
            <Link href={item.href} className="btn-secondary shrink-0">
              Mer info
            </Link>
          </>
        ) : (
          <Link href={item.href} className="btn-primary tap-guard flex-1">
            Mer info
          </Link>
        )}
      </div>
    </article>
  );
}
