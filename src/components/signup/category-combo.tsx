"use client";

// Egen kategori i anmälan. Medan man skriver visas kategorier som redan finns
// och som liknar det man skrivit – väljer man en hamnar man i samma kategori.
// Skriver man något helt nytt sparas det som en ny kategori när anmälan skickas.

import { useEffect, useId, useState } from "react";
import { isBuiltinSlug } from "@/lib/categories";

type Suggestion = { slug: string; name: string };

const input =
  "mt-2 block h-14 w-full rounded-ui border border-line bg-white px-4 text-base text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none aria-invalid:border-accent";

export function CategoryCombo({
  value,
  onChange,
  onPickBuiltin,
  invalid,
  describedBy,
}: {
  value: string;
  onChange: (v: string) => void;
  onPickBuiltin: (slug: string) => void;
  invalid: boolean;
  describedBy?: string;
}) {
  const listId = useId();
  const [result, setResult] = useState<{ q: string; list: Suggestion[] }>({ q: "", list: [] });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const q = value.trim();

  // Hämta förslag en kort stund efter att man slutat skriva.
  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/kategorier?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { forslag: [] }))
        .then((d: { forslag: Suggestion[] }) => setResult({ q, list: d.forslag ?? [] }))
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const list = q.length >= 2 && result.q === q ? result.list : [];
  // Dölj förslaget om man redan skrivit exakt det.
  const shown = list.filter((s) => s.name.toLocaleLowerCase("sv-SE") !== q.toLocaleLowerCase("sv-SE"));
  const expanded = open && shown.length > 0;

  function pick(s: Suggestion) {
    if (isBuiltinSlug(s.slug)) onPickBuiltin(s.slug);
    else onChange(s.name);
    setOpen(false);
    setActive(-1);
  }

  return (
    <div className="relative mt-4">
      <label htmlFor="egenKategori" className="block text-sm font-medium text-ink">
        Vilken kategori?
      </label>
      <input
        id="egenKategori"
        name="egenKategori"
        className={input}
        value={value}
        autoFocus
        autoComplete="off"
        maxLength={40}
        placeholder="t.ex. Yoga, Nagelterapeut, Fotvård"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!expanded) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const d = e.key === "ArrowDown" ? 1 : -1;
            setActive((a) => (a + d + shown.length) % shown.length);
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            pick(shown[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {expanded && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-ui border border-line bg-canvas shadow-float">
          <p className="px-4 pt-3 pb-1 text-sm text-muted">Finns redan – välj så hamnar du i samma kategori</p>
          <ul id={listId} role="listbox" aria-label="Kategorier som finns" className="pb-1.5">
            {shown.map((s, i) => (
              <li
                key={s.slug}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
                className={`flex h-11 cursor-pointer items-center px-4 text-base ${i === active ? "bg-fill" : "hover:bg-fill"}`}
              >
                {s.name}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-2 text-sm text-muted">Finns den inte skapar vi den när du skickar anmälan.</p>
    </div>
  );
}
