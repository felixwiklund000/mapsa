"use client";

// Ortväljaren: en ruta med kartutsnitt och ortnamn. Visar att orten går att
// byta; fler orter läggs till i lib/places.ts ("Snart" tills de är igång).

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { Place } from "@/lib/places";

type P = Pick<Place, "slug" | "name" | "region" | "active">;

export function PlacePicker({ places, current, thumb, variant = "chip" }: { places: P[]; current: string; thumb?: string; variant?: "chip" | "text" }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const place = places.find((p) => p.slug === current) ?? places[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const regions = [...new Set(places.map((p) => p.region))];

  return (
    <span ref={root} className="relative inline-block">
      {variant === "chip" ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={`Ort: ${place.name}. Byt ort`}
          className="flex h-12 items-center gap-3 border border-black/10 bg-[#ecebe6] pr-1.5 pl-4 font-mono text-sm text-ink transition-colors hover:bg-white"
        >
          {place.name}
          {thumb ? (
            <span className="size-9 bg-cover bg-center grayscale-[30%]" style={{ backgroundImage: `url(${thumb})` }} />
          ) : (
            <ChevronDown className="size-4" aria-hidden />
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={`Ort: ${place.name}. Byt ort`}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.18em] text-[#6b675f] uppercase hover:text-ink"
        >
          {place.name}
          <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
      )}
      {open && (
        <span
          role="listbox"
          aria-label="Välj ort"
          className={`absolute top-[calc(100%+8px)] z-50 block w-[240px] border border-black/10 bg-white p-1.5 text-left font-mono text-sm text-ink shadow-[0_16px_40px_-20px_rgb(0_0_0/0.35)] ${
            variant === "text" ? "left-1/2 -translate-x-1/2" : "left-0"
          }`}
        >
          {regions.map((r) => (
            <span key={r} className="block">
              <span className="block px-3 pt-2 pb-1 text-[11px] tracking-[0.12em] text-[#6b675f] uppercase">{r}</span>
              {places
                .filter((p) => p.region === r)
                .map((p) => (
                  <span
                    key={p.slug}
                    role="option"
                    aria-selected={p.slug === place.slug}
                    aria-disabled={!p.active}
                    onClick={() => p.active && setOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 ${p.active ? "cursor-pointer hover:bg-[#ecebe6]" : "text-[#9a968d]"}`}
                  >
                    <span className="flex-1">{p.name}</span>
                    {p.slug === place.slug ? <Check className="size-4" strokeWidth={2.5} aria-hidden /> : !p.active && <span className="text-[11px] tracking-[0.12em] uppercase">Snart</span>}
                  </span>
                ))}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
