import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { formatPrice, lowestPrice } from "@/components/practitioner-row";
import { SearchBar } from "@/components/search-bar";
import { Logo } from "@/components/site-header";
import { SiteMenu } from "@/components/site-menu";
import { InterestGrid } from "@/components/start/interest-grid";
import { PlaceMap, type MapPin } from "@/components/start/place-map";
import { PlacePicker } from "@/components/start/place-picker";
import { listPublishedPractitioners } from "@/lib/db/practitioners";
import { INTERESTS } from "@/lib/interests";
import { DEFAULT_PLACE, PLACES, projectOnImage, type Place, type PlaceImage } from "@/lib/places";
import { filterPractitioners } from "@/lib/search";
import { brandFonts } from "./foretag/fonts";

// Startsidan: "Mapsa <ort>", sök, kartbilden över orten (tryck → kartan)
// och "Jag letar efter …" med rutor som filtrerar kartan.
// Orten styrs av lib/places.ts – fler orter läggs till där.

const place = DEFAULT_PLACE;

export const metadata: Metadata = {
  title: `Mapsa ${place.name} – se vad det kostar innan du bokar`,
  description: `Frisörer, massörer, PT och fler i ${place.name} på en karta, med priset. Du bokar direkt hos utövaren.`,
};

const getAll = cache(async () => {
  await connection();
  return listPublishedPractitioners();
});

export default function StartPage() {
  return (
    <div className={`${brandFonts} flex min-h-dvh flex-col bg-sand text-panel`}>
      <header className="relative z-30 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-8">
          <Logo />
          <div className="flex items-center gap-1">
            <Link href="/foretag" className="rounded-full px-3 py-2 text-sm font-medium text-stone transition-colors hover:text-panel">
              För företag
            </Link>
            <SiteMenu current="/" />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Mapsa + ort */}
        <section className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-8 sm:pt-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
            <div>
              <h1 className="font-serif text-[clamp(3.25rem,1.8rem+6vw,6.5rem)] leading-[0.92] tracking-[-0.025em]">
                <span className="block">Mapsa</span>
                <PlacePicker places={PLACES.map(({ slug, name, region, active }) => ({ slug, name, region, active }))} current={place.slug} />
              </h1>
              <p className="mt-4 max-w-[34ch] text-lg text-stone">Se vad det kostar innan du bokar – frisörer, massörer, PT och fler, på en karta.</p>
            </div>
            <div className="w-full lg:max-w-[440px] lg:pb-2">
              <SearchBar />
            </div>
          </div>
        </section>

        {/* Kartbilden över orten */}
        <section aria-label={`Karta över ${place.name}`} className="mx-auto mt-6 max-w-[1200px] px-4 sm:mt-8 sm:px-8">
          <Suspense fallback={<OverviewMap pins={null} />}>
            <OverviewWithPins />
          </Suspense>
        </section>

        {/* Jag letar efter … */}
        <section aria-labelledby="letar" className="mx-auto max-w-[1200px] px-4 pt-12 sm:px-8 sm:pt-16">
          <h2 id="letar" className="font-serif text-[clamp(2rem,1.4rem+2.4vw,3rem)] leading-none tracking-[-0.01em]">
            Jag letar efter …
          </h2>
          <div className="mt-6">
            <Suspense fallback={<InterestGrid />}>
              <InterestsWithCounts />
            </Suspense>
          </div>
        </section>

        {/* För företag */}
        <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-8 sm:py-20">
          <Link href="/foretag" className="pressable flex items-center gap-4 rounded-[28px] bg-panel p-6 text-white sm:p-8">
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold sm:text-2xl">Driver du ett företag i {place.name}?</span>
              <span className="mt-1 block text-sm text-white/70 sm:text-base">Syns på kartan med dina priser – första månaden gratis.</span>
            </span>
            <ArrowRight className="size-6 shrink-0" strokeWidth={2.25} aria-hidden />
          </Link>
        </section>
      </main>
    </div>
  );
}

async function OverviewWithPins() {
  const all = await getAll();
  const pins = all
    .map((p) => ({ key: p.slug, lng: p.lng, lat: p.lat, price: lowestPrice(p) }))
    .filter((p): p is { key: string; lng: number; lat: number; price: number } => p.price !== null);
  return <OverviewMap pins={pins} />;
}

function OverviewMap({ pins }: { pins: { key: string; lng: number; lat: number; price: number }[] | null }) {
  const img = place.images!;
  return (
    <PlaceMap
      placeName={place.name}
      desktop={img.desktop.src}
      mobile={img.mobile.src}
      pinsDesktop={pins ? layoutPins(place, img.desktop, pins, 0.06, 0.04) : []}
      pinsMobile={pins ? layoutPins(place, img.mobile, pins, 0.2, 0.06) : []}
      count={pins ? pins.length : null}
    />
  );
}

/**
 * Prislapparnas lägen på kartbilden. Lappar som skulle hamna på varandra
 * slås ihop till en lapp med antal (som klustren på kartan).
 */
function layoutPins(
  p: Place,
  img: PlaceImage,
  pins: { key: string; lng: number; lat: number; price: number }[],
  dx: number,
  dy: number,
): MapPin[] {
  const out: (MapPin & { prices: number[] })[] = [];
  for (const pin of [...pins].sort((a, b) => a.price - b.price)) {
    const at = projectOnImage(p, img, pin.lng, pin.lat);
    if (at.x < 0.06 || at.x > 0.94 || at.y < 0.08 || at.y > 0.82) continue; // utanför bilden (eller under rutan nertill)
    const near = out.find((o) => Math.abs(o.x - at.x) < dx && Math.abs(o.y - at.y) < dy);
    if (near) {
      near.prices.push(pin.price);
      near.cluster = near.prices.length;
    } else {
      out.push({ key: pin.key, label: formatPrice(pin.price), x: at.x, y: at.y, prices: [pin.price] });
    }
  }
  return out.map((o) => ({ key: o.key, label: o.label, x: o.x, y: o.y, cluster: o.cluster }));
}

async function InterestsWithCounts() {
  const all = await getAll();
  const counts = Object.fromEntries(
    INTERESTS.map((i) => [
      i.key,
      filterPractitioners(all, "category" in i ? { q: "", categories: [i.category] } : { q: i.q, categories: [] }).length,
    ]),
  );
  return <InterestGrid counts={counts} />;
}
