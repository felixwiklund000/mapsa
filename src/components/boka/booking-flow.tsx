"use client";

// Bokningen hos ett företag med Mapsas bokningssystem: tjänst → dag och tid →
// sammanfattning med Swish. Lediga tider hämtas från servern för vald dag.
// "Jag har swishat" skickar bokningen (status Skickad); servern kontrollerar allt igen.

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Clock, LoaderCircle } from "lucide-react";
import { bookTime, type BookState } from "@/app/boka/actions";
import { addDays, formatDateLong, formatDuration, formatKr, formatSwish, isoWeekday, MAX_DAYS_AHEAD, WEEKDAYS } from "@/lib/booking";

type Service = { id: number; name: string; price_sek: number; duration_min: number };

export type FlowCompany = { id: number; slug: string; name: string; swishnummer: string; services: Service[]; openDays: number[] };

const STEPS = ["Tjänst", "Dag och tid", "Betala och boka"] as const;

export function BookingFlow({ company, today, kundNamn }: { company: FlowCompany; today: string; kundNamn: string }) {
  const [step, setStep] = useState(0);
  const [service, setService] = useState<Service | null>(company.services.length === 1 ? company.services[0] : null);
  const dates = Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, i) => addDays(today, i));
  const firstOpen = dates.find((d) => company.openDays.includes(isoWeekday(d))) ?? today;
  const [date, setDate] = useState(firstOpen);
  const [time, setTime] = useState<string | null>(null);
  const [state, action, pending] = useActionState<BookState, FormData>(bookTime, null);
  const topRef = useRef<HTMLDivElement>(null);

  // Tiden hann bli bokad: tillbaka till tiderna.
  const [handled, setHandled] = useState<BookState>(null);
  const [round, setRound] = useState(0);
  if (state !== handled) {
    setHandled(state);
    if (state?.step === "tid") {
      setStep(1);
      setTime(null);
      setRound((r) => r + 1); // hämta tiderna på nytt
    }
  }

  function go(n: number) {
    setStep(n);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }

  return (
    <div ref={topRef} className="scroll-mt-24">
      <p className="text-sm font-medium tracking-wide text-muted uppercase">
        Steg {step + 1} av {STEPS.length} · {STEPS[step]}
      </p>
      <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden>
        {STEPS.map((_, i) => (
          <span key={i} className={`h-1.5 rounded-full ${i <= step ? "bg-accent" : "bg-line"}`} />
        ))}
      </div>

      {step === 0 && (
        <section className="mt-6" aria-labelledby="tjanst-rubrik">
          <h2 id="tjanst-rubrik" className="text-xl font-medium">
            Välj tjänst
          </h2>
          <ul className="mt-4 space-y-2" role="radiogroup" aria-labelledby="tjanst-rubrik">
            {company.services.map((s) => {
              const on = service?.id === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => {
                      setService(s);
                      setTime(null);
                      go(1);
                    }}
                    className={`pressable flex w-full items-center justify-between gap-4 rounded-ui px-4 py-4 text-left transition-colors ${
                      on ? "bg-accent/5 ring-2 ring-accent" : "bg-canvas ring-1 ring-line hover:ring-ink/40"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block font-medium">{s.name}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
                        <Clock className="size-3.5" strokeWidth={2} aria-hidden />
                        {formatDuration(s.duration_min)}
                      </span>
                    </span>
                    <span className="shrink-0 font-medium">{formatKr(s.price_sek)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {step === 1 && service && (
        <section className="mt-6" aria-labelledby="tid-rubrik">
          <h2 id="tid-rubrik" className="text-xl font-medium">
            Välj dag och tid
          </h2>
          <p className="mt-1 text-sm text-muted">
            {service.name} · {formatDuration(service.duration_min)} · {formatKr(service.price_sek)}
          </p>
          {state?.step === "tid" && (
            <p className="mt-4 rounded-ui bg-danger-soft px-4 py-3 text-sm font-medium text-danger" role="alert">
              {state.error}
            </p>
          )}
          <DayPicker dates={dates} openDays={company.openDays} value={date} onChange={(d) => { setDate(d); setTime(null); }} />
          <TimePicker key={`${service.id}-${date}-${round}`} companyId={company.id} serviceId={service.id} date={date} value={time} onChange={(t) => { setTime(t); go(2); }} />
          <div className="mt-8">
            <button type="button" onClick={() => go(0)} className="btn-secondary">
              <ArrowLeft className="size-4" aria-hidden /> Tillbaka
            </button>
          </div>
        </section>
      )}

      {step === 2 && service && time && (
        <section className="mt-6" aria-labelledby="sammanfattning-rubrik">
          <h2 id="sammanfattning-rubrik" className="text-xl font-medium">
            Sammanfattning
          </h2>
          <dl className="card mt-4 divide-y divide-line text-base">
            <Row label="Företag">{company.name}</Row>
            <Row label="Tjänst">{service.name}</Row>
            <Row label="Datum">{capitalize(formatDateLong(date))}</Row>
            <Row label="Tid">
              {time} ({formatDuration(service.duration_min)})
            </Row>
            <Row label="Pris">{formatKr(service.price_sek)}</Row>
          </dl>

          <div className="mt-4 rounded-ui bg-accent-soft px-5 py-4">
            <p className="text-base font-medium text-ink">
              Swisha {service.price_sek.toLocaleString("sv-SE")} kr till {formatSwish(company.swishnummer)}. Skriv ditt namn som meddelande.
            </p>
            <p className="mt-1 text-sm text-accent-ink">Ditt namn: {kundNamn}</p>
          </div>

          {state && !state.step && (
            <p className="mt-4 text-sm font-medium text-danger" role="alert">
              {state.error}
            </p>
          )}

          <form action={action} className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
            <input type="hidden" name="foretag" value={company.slug} />
            <input type="hidden" name="tjanst" value={service.id} />
            <input type="hidden" name="datum" value={date} />
            <input type="hidden" name="tid" value={time} />
            <button type="button" onClick={() => go(1)} className="btn-secondary" disabled={pending}>
              <ArrowLeft className="size-4" aria-hidden /> Tillbaka
            </button>
            <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto sm:flex-1">
              {pending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Check className="size-5" strokeWidth={2.25} aria-hidden />}
              {pending ? "Skickar bokningen…" : "Jag har swishat"}
            </button>
          </form>
        </section>
      )}

      {step === 1 && !service && (
        <p className="mt-6">
          <button type="button" onClick={() => go(0)} className="font-medium underline underline-offset-4">
            Välj en tjänst först
          </button>
        </p>
      )}

      <p className="mt-10 text-sm text-muted">
        <Link href={`/utovare/${company.slug}`} className="underline underline-offset-4">
          Tillbaka till profilen
        </Link>
      </p>
    </div>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-5 py-3.5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function DayPicker({ dates, openDays, value, onChange }: { dates: string[]; openDays: number[]; value: string; onChange: (d: string) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  // Vald dag syns i listan.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);
  return (
    <div className="mt-5">
      <p id="dag-rubrik" className="text-sm font-medium">
        Dag
      </p>
      <div ref={listRef} role="radiogroup" aria-labelledby="dag-rubrik" className="scrollbar-none -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {dates.map((d) => {
          const open = openDays.includes(isoWeekday(d));
          const on = d === value;
          const day = new Date(`${d}T12:00:00Z`);
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${capitalize(formatDateLong(d))}${open ? "" : ", stängt"}`}
              disabled={!open}
              onClick={() => onChange(d)}
              className={`flex h-[72px] w-14 shrink-0 flex-col items-center justify-center rounded-ui text-sm transition-colors ${
                on ? "bg-ink text-white" : open ? "bg-canvas ring-1 ring-line hover:ring-ink/40" : "bg-fill text-muted/60"
              }`}
            >
              <span className={on ? "text-white/70" : "text-muted"}>{WEEKDAYS[isoWeekday(d) - 1].short}</span>
              <span className="text-lg font-medium">{day.getUTCDate()}</span>
              <span className={`text-xs ${on ? "text-white/70" : "text-muted"}`}>{day.toLocaleDateString("sv-SE", { month: "short", timeZone: "UTC" }).replace(".", "")}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TimePicker({ companyId, serviceId, date, value, onChange }: { companyId: number; serviceId: number; date: string; value: string | null; onChange: (t: string) => void }) {
  const [times, setTimes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/lediga-tider?foretag=${companyId}&tjanst=${serviceId}&datum=${date}`, { signal: ctrl.signal, cache: "no-store" })
      .then(async (r) => {
        const body = (await r.json()) as { tider?: string[]; error?: string };
        if (!r.ok) throw new Error(body.error ?? "Kunde inte hämta tiderna.");
        setTimes(body.tider ?? []);
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message || "Kunde inte hämta tiderna.");
      });
    return () => ctrl.abort();
  }, [companyId, serviceId, date]);

  return (
    <div className="mt-6">
      <p id="tid-lista" className="text-sm font-medium">
        Lediga tider {formatDateLong(date)}
      </p>
      {error ? (
        <p className="mt-3 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : times === null ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted" role="status">
          <LoaderCircle className="size-4 animate-spin" aria-hidden /> Hämtar lediga tider…
        </p>
      ) : times.length === 0 ? (
        <p className="mt-3 rounded-ui bg-fill px-4 py-3 text-sm text-muted">Inga lediga tider den här dagen. Prova en annan dag.</p>
      ) : (
        <div role="radiogroup" aria-labelledby="tid-lista" className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {times.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={value === t}
              onClick={() => onChange(t)}
              className={`pressable h-11 rounded-ui text-base font-medium transition-colors ${value === t ? "bg-ink text-white" : "bg-canvas ring-1 ring-line hover:ring-ink/40"}`}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
