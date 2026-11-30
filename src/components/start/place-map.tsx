"use client";

// Kartbilden över orten på startsidan: en bred "horisont" (rundad överkant)
// med prislapparna där utövarna finns och, på dator, bubblor som pekar på dem.
// Hela bilden är en länk: ett tryck zoomar in i bilden och tonar över till
// kartsidan, som i sin tur zoomar in på alla utövare.
// Bilden byts per ort (lib/places.ts).

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Map as MapIcon, Search } from "lucide-react";

export type MapPin = { key: string; label: string; x: number; y: number; cluster?: number };
export type MapChip = { text: string; x: number; y: number; to: { x: number; y: number }; side: "left" | "right" };

export function PlaceMap({
  placeName,
  desktop,
  mobile,
  pinsDesktop,
  pinsMobile,
  chips,
  count,
}: {
  placeName: string;
  desktop: string;
  mobile: string;
  pinsDesktop: MapPin[];
  pinsMobile: MapPin[];
  chips: MapChip[];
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
        className="group relative block aspect-[4/5] overflow-hidden rounded-b-[28px] bg-[#cddce1] [border-top-left-radius:50%_9%] [border-top-right-radius:50%_9%] sm:aspect-[16/10] sm:[border-top-left-radius:50%_16%] sm:[border-top-right-radius:50%_16%]"
      >
        <div
          className={`absolute inset-0 transition-transform duration-[700ms] ease-[cubic-bezier(.6,0,.4,1)] ${
            zooming ? "scale-[2.6]" : "group-hover:scale-[1.025]"
          }`}
        >
          <picture>
            <source media="(min-width: 640px)" srcSet={desktop} />
            <img src={mobile} alt={`Karta över ${placeName}`} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
          </picture>
          {/* Mjuk övergång mot sidan i över- och nederkant */}
          <div aria-hidden className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-sand/70 to-transparent" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-sand/80 to-transparent" />

          {/* Bubblor som pekar på prislappar (dator) */}
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 hidden h-full w-full sm:block">
            {chips.map((c, i) => (
              <line
                key={i}
                x1={c.x * 100}
                y1={c.y * 100}
                x2={c.to.x * 100}
                y2={c.to.y * 100}
                stroke="#141312"
                strokeOpacity="0.35"
                strokeWidth="1"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          <Pins pins={pinsMobile} className="sm:hidden" />
          <Pins pins={pinsDesktop} className="hidden sm:block" />
          <div aria-hidden className="absolute inset-0 hidden sm:block">
            {chips.map((c, i) => (
              <span
                key={i}
                className={`chip-float absolute flex -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-canvas/95 py-2 pr-4 pl-2 text-sm font-medium text-ink shadow-[0_8px_24px_-10px_rgb(20_19_18/0.35)] ring-1 ring-black/5 backdrop-blur ${
                  c.side === "right" ? "-translate-x-full" : ""
                }`}
                style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%`, animationDelay: `${i * -1.3}s` }}
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-ink text-canvas">
                  <Search className="size-3.5" strokeWidth={2.5} />
                </span>
                {c.text}
              </span>
            ))}
          </div>
        </div>

        {/* Tydligt att man ska trycka: list nertill med knapp (täcker inga prislappar) */}
        <span
          className={`absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-[20px] bg-canvas/92 py-2 pr-2 pl-4 shadow-[0_10px_30px_-12px_rgb(20_19_18/0.35)] backdrop-blur transition-opacity sm:inset-x-auto sm:bottom-5 sm:left-1/2 sm:w-[min(560px,90%)] sm:-translate-x-1/2 sm:pl-5 ${
            zooming ? "opacity-0" : ""
          }`}
        >
          <span className="min-w-0 text-sm">
            <span className="block truncate font-semibold text-ink sm:inline">{placeName}</span>
            {count !== null && (
              <span className="block text-muted sm:inline">
                <span className="hidden sm:inline"> · </span>
                {count} utövare<span className="hidden sm:inline"> på kartan</span>
              </span>
            )}
          </span>
          <span className="relative shrink-0">
            <span className="absolute inset-0 animate-ping rounded-full bg-ink/25 motion-reduce:hidden" aria-hidden />
            <span className="relative flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-canvas transition-transform group-hover:scale-105">
              <MapIcon className="size-5" strokeWidth={2.25} aria-hidden />
              Öppna kartan
              <ArrowUpRight className="hidden size-4 sm:block" strokeWidth={2.5} aria-hidden />
            </span>
          </span>
        </span>
      </Link>

      {/* På väg in i kartan: tona till kartans laddvy (samma ton) */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 z-50 bg-[#f3eee4] transition-opacity delay-300 duration-300 ${zooming ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}

function Pins({ pins, className }: { pins: MapPin[]; className: string }) {
  return (
    <div aria-hidden className={`absolute inset-0 ${className}`}>
      {pins.map((p, i) =>
        p.cluster ? (
          <span key={p.key} className="mapsa-marker is-cluster absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>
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
