"use client";

// Företagets schema: en kolumn per dag (vecka) eller en enda (dag), med
// skickade och bekräftade bokningar färgade efter status. Klick på en
// bokning visar detaljerna i en ruta.

import { useRef, useState } from "react";
import Link from "next/link";
import { Mail, Phone, X } from "lucide-react";
import { formatDateLong, formatKr, STATUS_LABEL, WEEKDAYS, isoWeekday } from "@/lib/booking";

export type ScheduleEvent = {
  id: number;
  date: string;
  startMin: number;
  endMin: number;
  status: "skickad" | "bekraftad";
  tjanst: string;
  kund: string;
  telefon: string | null;
  mejl: string | null;
  pris: number;
  time: string;
};

const PX_PER_MIN = 1.5;

export function ScheduleView({ days, events, hourFrom, hourTo, today, bookingsHref }: { days: string[]; events: ScheduleEvent[]; hourFrom: number; hourTo: number; today: string; bookingsHref: string }) {
  const [open, setOpen] = useState<ScheduleEvent | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const height = (hourTo - hourFrom) * 60 * PX_PER_MIN;
  const hours = Array.from({ length: hourTo - hourFrom + 1 }, (_, i) => hourFrom + i);
  const week = days.length > 1;

  function show(e: ScheduleEvent) {
    setOpen(e);
    dialog.current?.showModal();
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap gap-4 text-sm" aria-hidden>
        <span className="flex items-center gap-2"><span className="size-3 rounded-sm border-l-4 border-accent bg-accent-soft" /> Skickad – väntar på dig</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded-sm border-l-4 border-success bg-success-soft" /> Bekräftad</span>
      </div>
      <div className={`card overflow-x-auto ${week ? "" : ""}`}>
        <div className={week ? "min-w-[760px]" : ""}>
          {/* Dagarnas rubriker */}
          <div className="sticky top-0 z-10 grid border-b border-line bg-canvas" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
            <span />
            {days.map((d) => (
              <div key={d} className={`px-2 py-2.5 text-center text-sm ${d === today ? "font-medium text-accent-ink" : "text-muted"}`}>
                {week ? (
                  <>
                    {WEEKDAYS[isoWeekday(d) - 1].short} <span className="font-medium text-ink">{Number(d.slice(8))}</span>
                  </>
                ) : (
                  <span className="font-medium text-ink">{formatDateLong(d)}</span>
                )}
              </div>
            ))}
          </div>
          {/* Tidsrutnät */}
          <div className="grid" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
            <div className="relative" style={{ height }}>
              {hours.slice(0, -1).map((h) => (
                <span key={h} className="absolute right-2 -translate-y-1/2 text-xs text-muted tabular-nums" style={{ top: (h - hourFrom) * 60 * PX_PER_MIN }}>
                  {h > hourFrom ? `${String(h).padStart(2, "0")}:00` : ""}
                </span>
              ))}
            </div>
            {days.map((d) => (
              <div key={d} className={`relative border-l border-line ${d === today ? "bg-accent-soft/30" : ""}`} style={{ height }}>
                {hours.slice(1, -1).map((h) => (
                  <span key={h} className="absolute inset-x-0 border-t border-line/70" style={{ top: (h - hourFrom) * 60 * PX_PER_MIN }} aria-hidden />
                ))}
                {events
                  .filter((e) => e.date === d)
                  .map((e) => {
                    const top = Math.max(0, (e.startMin - hourFrom * 60) * PX_PER_MIN);
                    const h = Math.max(30, (e.endMin - e.startMin) * PX_PER_MIN - 2);
                    const [from, to] = e.time.split("–");
                    const tone = e.status === "skickad" ? "border-accent bg-accent-soft" : "border-success bg-success-soft";
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => show(e)}
                        style={{ top, height: h }}
                        aria-label={`${e.time}, ${e.kund}, ${e.tjanst}, ${STATUS_LABEL[e.status]}`}
                        className={`absolute inset-x-1 flex flex-col justify-start overflow-hidden rounded-md border-l-4 px-2 py-0.5 text-left text-xs leading-tight hover:brightness-95 focus-visible:outline-2 focus-visible:outline-ink ${tone}`}
                      >
                        <span className="block font-medium whitespace-nowrap tabular-nums">
                          {from}
                          <span className={week ? "hidden xl:inline" : ""}>–{to}</span>
                        </span>
                        <span className="block truncate">{e.kund}</span>
                        {h > 60 && <span className="block truncate text-muted">{e.tjanst}</span>}
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      </div>
      {events.length === 0 && <p className="mt-3 text-sm text-muted">Inga skickade eller bekräftade bokningar {week ? "den här veckan" : "den här dagen"}.</p>}

      <dialog
        ref={dialog}
        aria-labelledby="bokning-detalj-rubrik"
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        className="m-auto w-[calc(100%-32px)] max-w-md rounded-panel bg-canvas p-0 text-ink shadow-xl backdrop:bg-ink/40"
      >
        {open && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="bokning-detalj-rubrik" className="text-lg font-medium">
                  {open.kund}
                </h2>
                <p className="text-sm text-muted">{STATUS_LABEL[open.status]}</p>
              </div>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Stäng" className="flex size-10 items-center justify-center rounded-ui hover:bg-fill">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <dl className="mt-4 divide-y divide-line text-sm">
              {[
                ["Tjänst", open.tjanst],
                ["Datum", formatDateLong(open.date)],
                ["Tid", open.time],
                ["Pris", formatKr(open.pris)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">Telefon</dt>
                <dd className="text-right font-medium">
                  {open.telefon ? (
                    <a href={`tel:${open.telefon.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 underline underline-offset-2">
                      <Phone className="size-3.5" aria-hidden /> {open.telefon}
                    </a>
                  ) : (
                    "–"
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">E-post</dt>
                <dd className="min-w-0 text-right font-medium">
                  {open.mejl ? (
                    <a href={`mailto:${open.mejl}`} className="inline-flex items-center gap-1.5 break-all underline underline-offset-2">
                      <Mail className="size-3.5 shrink-0" aria-hidden /> {open.mejl}
                    </a>
                  ) : (
                    "–"
                  )}
                </dd>
              </div>
            </dl>
            <Link href={bookingsHref} className="btn-secondary btn-sm mt-5 w-full">
              {open.status === "skickad" ? "Godkänn eller avboka under Bokningar" : "Till Bokningar"}
            </Link>
          </div>
        )}
      </dialog>
    </>
  );
}
