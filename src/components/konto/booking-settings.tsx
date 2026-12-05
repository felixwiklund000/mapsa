"use client";

// Bokningssätt i företagets profil (/konto/redigera): egen bokningslänk som
// tidigare, eller Mapsas bokningssystem med Swishnummer och öppettider.
// Ligger i samma formulär som resten av profilen och sparas med den.

import { useState } from "react";
import { Check, Circle, Plus, X } from "lucide-react";
import { MAX_INTERVALS_PER_DAY, WEEKDAYS } from "@/lib/booking";
import { normalizeSwish } from "@/lib/signup";

type Interval = { day: number; from: string; to: string };

export type BookingSettingsValue = {
  bokningstyp: "egen_lank" | "mapsa";
  booking_url: string;
  swishnummer: string;
  oppettider: Interval[];
};

const CHOICES = [
  { id: "egen_lank", name: "Egen bokningslänk", hint: "Bokadirekt, Fresha, egen sida eller telefon" },
  { id: "mapsa", name: "Mapsas bokningssystem", hint: "Kunderna bokar här och swishar till dig" },
] as const;

const card = (on: boolean) =>
  `pressable relative flex min-h-[72px] flex-col items-start justify-center rounded-ui px-4 py-3 pr-11 text-left transition-colors ${
    on ? "bg-accent/5 text-ink ring-2 ring-accent" : "bg-canvas text-ink ring-1 ring-line hover:ring-ink/40"
  }`;

export function BookingSettings({
  initial,
  errors,
  input,
  hasTimedService,
}: {
  initial: BookingSettingsValue;
  errors: Record<string, string>;
  input: string;
  /** Finns minst en tjänst med pris och minuter i formuläret just nu? */
  hasTimedService: boolean;
}) {
  const [type, setType] = useState(initial.bokningstyp);
  const [swish, setSwish] = useState(initial.swishnummer);
  const [hours, setHours] = useState<Interval[]>(initial.oppettider);

  const ready = {
    swish: Boolean(normalizeSwish(swish)),
    hours: hours.length > 0,
    services: hasTimedService,
  };
  const allReady = ready.swish && ready.hours && ready.services;

  function setDay(day: number, rows: Interval[]) {
    setHours([...hours.filter((h) => h.day !== day), ...rows].sort((a, b) => a.day - b.day || a.from.localeCompare(b.from)));
  }

  return (
    <>
      <input type="hidden" name="bokningstyp" value={type} />
      <div role="radiogroup" aria-labelledby="bokningssatt-rubrik">
        <p id="bokningssatt-rubrik" className="mb-1.5 block text-sm font-medium">
          Hur ska kunderna boka?
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {CHOICES.map((c) => {
            const on = type === c.id;
            return (
              <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => setType(c.id)} className={card(on)}>
                <span className="text-base font-medium">{c.name}</span>
                <span className="mt-0.5 text-sm text-muted">{c.hint}</span>
                {on && (
                  <span className="absolute top-3 right-3 flex size-6 items-center justify-center rounded-full bg-accent text-white">
                    <Check className="size-4" strokeWidth={2.5} aria-hidden />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {type === "egen_lank" ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Bokningslänk</span>
          <input name="booking_url" defaultValue={initial.booking_url} maxLength={300} className={input} inputMode="url" aria-invalid={Boolean(errors.booking_url)} />
          {errors.booking_url ? (
            <span className="mt-1 block text-sm text-danger">{errors.booking_url}</span>
          ) : (
            <span className="mt-1 block text-sm text-muted">Länk till din bokning (t.ex. Bokadirekt) eller ett telefonnummer.</span>
          )}
        </label>
      ) : (
        <>
          <div className={`rounded-ui px-4 py-3 text-sm ${allReady ? "bg-success-soft" : "bg-fill"}`} role="status">
            <p className="font-medium">{allReady ? "Bokningen är uppsatt – kunderna kan boka när du sparat." : "Det här behövs innan kunderna kan boka:"}</p>
            {!allReady && (
              <ul className="mt-2 space-y-1">
                <Req ok={ready.swish}>Swishnummer</Req>
                <Req ok={ready.hours}>Öppettider för bokning</Req>
                <Req ok={ready.services}>Minst en tjänst med pris och minuter (under Tjänster och priser)</Req>
              </ul>
            )}
            {!allReady && <p className="mt-2 text-muted">Tills dess står det ”Bokning ej tillgänglig än” på kartan och din profil.</p>}
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Swishnummer</span>
            <input
              name="swishnummer"
              value={swish}
              onChange={(e) => setSwish(e.target.value)}
              maxLength={20}
              className={input}
              inputMode="tel"
              autoComplete="off"
              placeholder="070-123 45 67 eller 123 456 78 90"
              aria-invalid={Boolean(errors.swishnummer)}
            />
            {errors.swishnummer ? (
              <span className="mt-1 block text-sm text-danger">{errors.swishnummer}</span>
            ) : (
              <span className="mt-1 block text-sm text-muted">Kunderna swishar direkt till dig. Mapsa tar aldrig emot pengar.</span>
            )}
          </label>

          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium">Öppettider för bokning</legend>
            <p className="mb-3 text-sm text-muted">Lediga tider räknas ut från de här tiderna och hur lång tjänsten är.</p>
            {errors.oppettider && <p className="mb-2 text-sm text-danger">{errors.oppettider}</p>}
            <ul className="divide-y divide-line rounded-ui border border-line">
              {WEEKDAYS.map((w) => (
                <DayRow
                  key={w.day}
                  day={w.day}
                  name={w.name}
                  rows={hours.filter((h) => h.day === w.day)}
                  onChange={(rows) => setDay(w.day, rows)}
                  error={errors[`oh_${w.day}`]}
                />
              ))}
            </ul>
          </fieldset>
        </>
      )}
    </>
  );
}

function Req({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      {ok ? <Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={2.5} aria-hidden /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted" strokeWidth={2} aria-hidden />}
      <span className={ok ? "text-muted line-through" : ""}>
        {children}
        <span className="sr-only">{ok ? " – klart" : " – saknas"}</span>
      </span>
    </li>
  );
}

const timeInput = "h-11 w-full min-w-0 rounded-ui border border-line bg-canvas px-2.5 sm:w-[128px] text-base outline-none focus:border-ink aria-[invalid=true]:border-danger";

function DayRow({ day, name, rows, onChange, error }: { day: number; name: string; rows: Interval[]; onChange: (rows: Interval[]) => void; error?: string }) {
  const open = rows.length > 0;
  const update = (i: number, patch: Partial<Interval>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <li className="px-4 py-3">
      <div className="flex flex-col gap-x-4 gap-y-1 sm:flex-row sm:items-start">
        <label className="flex h-11 shrink-0 items-center gap-2.5 text-sm font-medium sm:w-32">
          <input
            type="checkbox"
            checked={open}
            onChange={(e) => onChange(e.target.checked ? [{ day, from: "09:00", to: "17:00" }] : [])}
            className="size-5 accent-[var(--ink)]"
          />
          {name}
        </label>
        {open ? (
          <div className="min-w-0 flex-1 space-y-2">
            {rows.map((r, i) => (
              <div key={i} className={`grid items-center gap-2 sm:flex ${rows.length > 1 ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_44px]" : "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"}`}>
                <input type="hidden" name="oh_day" value={day} />
                <input type="time" name="oh_from" value={r.from} step={900} onChange={(e) => update(i, { from: e.target.value })} aria-label={`${name}, öppnar`} aria-invalid={Boolean(error)} className={timeInput} />
                <span className="text-muted" aria-hidden>
                  –
                </span>
                <input type="time" name="oh_to" value={r.to} step={900} onChange={(e) => update(i, { to: e.target.value })} aria-label={`${name}, stänger`} aria-invalid={Boolean(error)} className={timeInput} />
                {rows.length > 1 ? (
                  <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label={`Ta bort tiden ${r.from}–${r.to} på ${name.toLowerCase()}`} className="flex size-11 items-center justify-center rounded-ui text-muted hover:bg-fill hover:text-ink">
                    <X className="size-4" aria-hidden />
                  </button>
                ) : null}
              </div>
            ))}
            {rows.length < MAX_INTERVALS_PER_DAY && (
              <button
                type="button"
                onClick={() => onChange([...rows, { day, from: rows.at(-1)?.to ?? "13:00", to: "18:00" }])}
                className="inline-flex h-9 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
              >
                <Plus className="size-4" aria-hidden /> Lägg till tid, t.ex. efter lunch
              </button>
            )}
          </div>
        ) : (
          <span className="flex items-center text-sm text-muted sm:h-11">Stängt</span>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </li>
  );
}
