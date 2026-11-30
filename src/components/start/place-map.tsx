"use client";

// Kartbilden över orten på startsidan, med prislapparna där utövarna finns.
// Hela bilden är en länk till kartan: ett tryck zoomar in i bilden och tonar
// över till kartsidan, som i sin tur zoomar in på alla utövare.
// Bilden byts per ort (lib/places.ts).

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Map as MapIcon } from "lucide-react";

export type MapPin = { key: string; label: string; x: number; y: number; cluster?: number };

export function PlaceMap({
  placeName,
  desktop,
  mobile,
  pinsDesktop,
  pinsMobile,
  count,
}: {
  placeName: string;
  desktop: string;
  mobile: string;
  pinsDesktop: MapPin[];
  pinsMobile: MapPin[];
  count: number | null;
}) {
  const router = useRouter();
  const [zooming, setZooming] = useState(false);

  useEffect(() => {
    router.prefetch("/karta");
  }, [router]);

  function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    setZooming(true);
    window.setTimeout(() => router.push("/karta"), 650);
  }

  return (
    <>
      <Link
        href="/karta"
        onClick={onClick}
        aria-label={`Öppna kartan över ${placeName}`}
        className="group relative block aspect-[4/5] overflow-hidden rounded-[28px] bg-[#d9e6ee] ring-1 ring-black/5 sm:aspect-[16/10]"
      >
        <div
          className={`absolute inset-0 transition-transform duration-[700ms] ease-[cubic-bezier(.6,0,.4,1)] ${
            zooming ? "scale-[2.6]" : "group-hover:scale-[1.03]"
          }`}
        >
          <picture>
            <source media="(min-width: 640px)" srcSet={desktop} />
            <img src={mobile} alt={`Karta över ${placeName}`} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
          </picture>
          <Pins pins={pinsMobile} className="sm:hidden" />
          <Pins pins={pinsDesktop} className="hidden sm:block" />
        </div>

        {/* Tydligt att man ska trycka: list nertill med knapp (täcker inga prislappar) */}
        <span
          className={`absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl bg-canvas/92 py-2 pr-2 pl-4 backdrop-blur transition-opacity sm:inset-x-4 sm:bottom-4 sm:pl-5 ${zooming ? "opacity-0" : ""}`}
        >
          <span className="min-w-0 text-sm">
            <span className="block truncate font-semibold text-ink sm:inline">{placeName}</span>
            {count !== null && <span className="block text-muted sm:inline"><span className="hidden sm:inline"> · </span>{count} utövare<span className="hidden sm:inline"> på kartan</span></span>}
          </span>
          <span className="relative shrink-0">
            <span className="absolute inset-0 animate-ping rounded-full bg-ink/25 motion-reduce:hidden" aria-hidden />
            <span className="relative flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-canvas transition-transform group-hover:scale-105 sm:h-[52px] sm:px-6 sm:text-base">
              <MapIcon className="size-5" strokeWidth={2.25} aria-hidden />
              Öppna kartan
            </span>
          </span>
        </span>
      </Link>

      {/* På väg in i kartan: tona till kartans laddvy (samma ton) */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 z-50 bg-[#f6f4ef] transition-opacity delay-300 duration-300 ${zooming ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}

function Pins({ pins, className }: { pins: MapPin[]; className: string }) {
  return (
    <div aria-hidden className={`absolute inset-0 ${className}`}>
      {pins.map((p, i) =>
        p.cluster ? (
          <span
            key={p.key}
            className="mapsa-marker is-cluster absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
          >
            <span className="mapsa-pin" style={{ animationDelay: `${300 + i * 90}ms` }}>
              {p.cluster}
            </span>
          </span>
        ) : (
          <span
            key={p.key}
            className="mapsa-pin absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, animationDelay: `${300 + i * 90}ms` }}
          >
            {p.label}
          </span>
        ),
      )}
    </div>
  );
}
