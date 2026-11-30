"use client";

// Kartbilden över orten i mitten av startsidan, med prislapparna där
// utövarna finns. Kanten tonar ut mot bakgrunden; sökarhörn och en rad
// nertill visar att man ska trycka. Ett tryck zoomar in i bilden och tonar
// över till kartsidan. Bilden byts per ort (lib/places.ts).

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

export type MapPin = { key: string; label: string; x: number; y: number; cluster?: number };

export function PlaceMap({
  placeName,
  desktop,
  mobile,
  pinsDesktop,
  pinsMobile,
}: {
  placeName: string;
  desktop: string;
  mobile: string;
  pinsDesktop: MapPin[];
  pinsMobile: MapPin[];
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
      <Link href="/karta" onClick={onClick} aria-label={`Öppna kartan över ${placeName}`} className="group relative block h-full w-full">
        <div className="absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,#000_52%,transparent_74%)]">
          <div
            className={`absolute inset-0 transition-transform duration-[700ms] ease-[cubic-bezier(.6,0,.4,1)] ${
              zooming ? "scale-[2.6]" : "group-hover:scale-[1.03]"
            }`}
          >
            <picture>
              <source media="(min-width: 1024px)" srcSet={desktop} />
              <img src={mobile} alt={`Karta över ${placeName}`} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover grayscale-[35%]" />
            </picture>
            <Pins pins={pinsMobile} className="lg:hidden" />
            <Pins pins={pinsDesktop} className="hidden lg:block" />
          </div>
        </div>

        {/* Sökarhörn */}
        <span aria-hidden className={`pointer-events-none absolute inset-[14%] transition-opacity ${zooming ? "opacity-0" : ""}`}>
          {["top-0 left-0 border-t border-l", "top-0 right-0 border-t border-r", "bottom-0 left-0 border-b border-l", "right-0 bottom-0 border-r border-b"].map((c) => (
            <span key={c} className={`absolute size-5 border-ink/50 ${c}`} />
          ))}
        </span>

        <span
          className={`absolute bottom-[6%] left-1/2 flex -translate-x-1/2 items-center gap-2 bg-ink px-4 py-2.5 font-mono text-xs tracking-[0.12em] whitespace-nowrap text-white uppercase transition-[opacity,transform] group-hover:-translate-y-0.5 ${
            zooming ? "opacity-0" : ""
          }`}
        >
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full bg-flame motion-reduce:hidden" />
            <span className="relative size-2 rounded-full bg-flame" />
          </span>
          Tryck för att öppna kartan
          <ArrowUpRight className="size-3.5" strokeWidth={2.25} aria-hidden />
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
