import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Panel } from "@/components/dashboard-ui";
import { KontoShell, KontoSkeleton } from "@/components/konto/konto-shell";
import { CompanyPicker } from "@/components/konto/company-picker";
import { ScheduleView, type ScheduleEvent } from "@/components/konto/schedule-view";
import { kontoOverview } from "@/lib/db/konto";
import { scheduleBookings } from "@/lib/db/foretag-bokningar";
import { addDays, formatDateLong, formatInSweden, isDate, isoWeek, minutesInSweden, todayInSweden, toMinutes, weekStart } from "@/lib/booking";
import { requireKonto } from "@/lib/konto-auth";

export const metadata: Metadata = { title: "Schema" };

export default function SchedulePage(props: PageProps<"/konto/schema">) {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Schedule searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Schedule({ searchParams }: { searchParams: PageProps<"/konto/schema">["searchParams"] }) {
  const email = await requireKonto();
  const params = await searchParams;
  const { companies } = await kontoOverview(email);
  const company = companies.find((c) => String(c.id) === params.id) ?? companies[0];

  if (!company) {
    return (
      <KontoShell current="schema" email={email} title="Schema">
        <Panel>
          <p className="px-5 py-10 text-center text-muted">
            Schemat syns här när anmälan är godkänd. <Link href="/konto" className="font-medium text-ink underline">Se status</Link>
          </p>
        </Panel>
      </KontoShell>
    );
  }

  const today = todayInSweden();
  const view = params.vy === "dag" ? "dag" : "vecka";
  const date = typeof params.datum === "string" && isDate(params.datum) ? params.datum : today;
  const days = view === "vecka" ? Array.from({ length: 7 }, (_, i) => addDays(weekStart(date), i)) : [date];

  // Hämta med marginal (tidszon) och sortera sedan på svenskt datum.
  const from = new Date(Date.parse(`${days[0]}T00:00:00Z`) - 3 * 3_600_000);
  const to = new Date(Date.parse(`${days.at(-1)}T00:00:00Z`) + 27 * 3_600_000);
  const rows = await scheduleBookings(email, company.id, from, to);
  const events: ScheduleEvent[] = rows
    .map((b) => {
      const at = formatInSweden(b.start);
      const end = formatInSweden(b.slut);
      return {
        id: b.id,
        date: at.iso,
        startMin: minutesInSweden(b.start),
        endMin: end.iso === at.iso ? minutesInSweden(b.slut) : 24 * 60,
        status: b.status as "skickad" | "bekraftad",
        tjanst: b.tjanst,
        kund: b.kund_namn,
        telefon: b.kund_telefon,
        mejl: b.kund_mejl,
        pris: b.pris_sek,
        time: `${at.time}–${end.time}`,
      };
    })
    .filter((e) => days.includes(e.date));

  // Visa timmarna från första öppning till sista stängning (och alla bokningar), annars 8–18.
  const opens = company.oppettider.map((o) => toMinutes(o.oppnar));
  const closes = company.oppettider.map((o) => toMinutes(o.stanger));
  const minMin = Math.min(...opens, ...events.map((e) => e.startMin), 8 * 60);
  const maxMin = Math.max(...closes, ...events.map((e) => e.endMin), 18 * 60);
  const hourFrom = Math.max(0, Math.floor(minMin / 60));
  const hourTo = Math.min(24, Math.ceil(maxMin / 60));

  const q = (over: Record<string, string>) => {
    const sp = new URLSearchParams();
    if (companies.length > 1) sp.set("id", String(company.id));
    const merged = { vy: view, datum: date, ...over };
    if (merged.vy === "dag") sp.set("vy", "dag");
    if (merged.datum !== today) sp.set("datum", merged.datum);
    const s = sp.toString();
    return `/konto/schema${s ? `?${s}` : ""}`;
  };
  const step = view === "vecka" ? 7 : 1;
  const title =
    view === "vecka"
      ? `Vecka ${isoWeek(days[0])} · ${Number(days[0].slice(8))} ${new Date(`${days[0]}T12:00:00Z`).toLocaleDateString("sv-SE", { month: "long", timeZone: "UTC" })} – ${Number(days[6].slice(8))} ${new Date(`${days[6]}T12:00:00Z`).toLocaleDateString("sv-SE", { month: "long", timeZone: "UTC" })}`
      : formatDateLong(date).replace(/^./, (c) => c.toUpperCase());
  const tab = (on: boolean) => `h-9 rounded-full px-4 text-sm leading-9 font-medium ${on ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"}`;

  return (
    <KontoShell current="schema" email={email} title="Schema" intro="Skickade och bekräftade bokningar. Tryck på en bokning för detaljer.">
      <CompanyPicker companies={companies} current={company.id} href={(id) => `/konto/schema?id=${id}`} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={q({ datum: addDays(date, -step) })} aria-label={view === "vecka" ? "Föregående vecka" : "Föregående dag"} className="btn-secondary btn-sm size-10 px-0">
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
          <Link href={q({ datum: addDays(date, step) })} aria-label={view === "vecka" ? "Nästa vecka" : "Nästa dag"} className="btn-secondary btn-sm size-10 px-0">
            <ChevronRight className="size-4" aria-hidden />
          </Link>
          <Link href={q({ datum: today })} className="btn-secondary btn-sm">
            Idag
          </Link>
          <h2 className="ml-1 font-medium">{title}</h2>
        </div>
        <nav aria-label="Visa" className="flex gap-1 rounded-full bg-fill p-1">
          <Link href={q({ vy: "vecka" })} aria-current={view === "vecka" ? "page" : undefined} className={tab(view === "vecka")}>
            Vecka
          </Link>
          <Link href={q({ vy: "dag" })} aria-current={view === "dag" ? "page" : undefined} className={tab(view === "dag")}>
            Dag
          </Link>
        </nav>
      </div>
      <ScheduleView
        key={`${view}-${days[0]}`}
        days={days}
        events={events}
        hourFrom={hourFrom}
        hourTo={hourTo}
        today={today}
        bookingsHref={`/konto/bokningar${companies.length > 1 ? `?id=${company.id}` : ""}`}
      />
    </KontoShell>
  );
}
