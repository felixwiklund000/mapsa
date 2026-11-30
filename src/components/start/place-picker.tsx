"use client";

// "Karlskrona ⌄" under Mapsa-namnet: visar att orten går att byta. Fler orter
// läggs till i lib/places.ts; de som inte är igång än står som "Snart".

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";
import type { Place } from "@/lib/places";

export function PlacePicker({ places, current }: { places: Pick<Place, "slug" | "name" | "region" | "active">[]; current: string }) {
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
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Ort: ${place.name}. Byt ort`}
        className="group inline-flex items-center gap-2 rounded-full text-left text-stone transition-colors hover:text-panel"
      >
        <span>{place.name}</span>
        <span className="flex size-9 items-center justify-center rounded-full bg-white/70 ring-1 ring-black/5 transition-colors group-hover:bg-white sm:size-11">
          <ChevronDown className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={2.25} aria-hidden />
        </span>
      </button>
      {open && (
        <span
          role="listbox"
          aria-label="Välj ort"
          className="absolute top-[calc(100%+10px)] left-0 z-40 block w-[260px] rounded-2xl border border-line bg-canvas p-2 font-sans text-base text-ink shadow-[0_8px_28px_rgb(0_0_0/0.16)]"
        >
          {regions.map((r) => (
            <span key={r} className="block">
              <span className="block px-3 pt-2 pb-1 text-xs font-semibold text-muted">{r}</span>
              {places
                .filter((p) => p.region === r)
                .map((p) => (
                  <span
                    key={p.slug}
                    role="option"
                    aria-selected={p.slug === place.slug}
                    aria-disabled={!p.active}
                    onClick={() => p.active && setOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] ${p.active ? "cursor-pointer font-semibold hover:bg-fill" : "text-muted"}`}
                  >
                    <MapPin className="size-4 shrink-0" strokeWidth={2} aria-hidden />
                    <span className="flex-1">{p.name}</span>
                    {p.slug === place.slug ? (
                      <Check className="size-4" strokeWidth={2.5} aria-hidden />
                    ) : (
                      !p.active && <span className="rounded-full bg-fill px-2 py-0.5 text-xs font-semibold">Snart</span>
                    )}
                  </span>
                ))}
            </span>
          ))}
          <span className="mt-1 block border-t border-line px-3 pt-2.5 pb-1.5 text-xs text-muted">Fler orter kommer.</span>
        </span>
      )}
    </span>
  );
}
