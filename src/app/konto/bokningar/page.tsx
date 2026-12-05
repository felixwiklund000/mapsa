import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { Badge, Panel } from "@/components/dashboard-ui";
import { KontoShell, KontoSkeleton } from "@/components/konto/konto-shell";
import { CompanyPicker } from "@/components/konto/company-picker";
import { BookingActions } from "@/components/konto/booking-actions";
import { kontoOverview } from "@/lib/db/konto";
import { listCompanyBookings, type CompanyBooking } from "@/lib/db/foretag-bokningar";
import { formatDuration, formatInSweden, formatKr, STATUS_LABEL, STATUS_TONE, type BookingStatus } from "@/lib/booking";
import { requireKonto } from "@/lib/konto-auth";

export const metadata: Metadata = { title: "Bokningar" };

const FILTERS: (BookingStatus | "alla")[] = ["alla", "skickad", "bekraftad", "ej_betald", "avbruten", "avbokad", "genomford"];

export default function BookingsPage(props: PageProps<"/konto/bokningar">) {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Bookings searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Bookings({ searchParams }: { searchParams: PageProps<"/konto/bokningar">["searchParams"] }) {
  const email = await requireKonto();
  const params = await searchParams;
  const { companies } = await kontoOverview(email);
  const company = companies.find((c) => String(c.id) === params.id) ?? companies[0];

  if (!company) {
    return (
      <KontoShell current="bokningar" email={email} title="Bokningar">
        <Panel>
          <p className="px-5 py-10 text-center text-muted">
            Bokningarna syns här när anmälan är godkänd. <Link href="/konto" className="font-medium text-ink underline">Se status</Link>
          </p>
        </Panel>
      </KontoShell>
    );
  }

  const all = await listCompanyBookings(email, company.id);
  const filter = FILTERS.includes(params.status as BookingStatus) ? (params.status as BookingStatus) : "alla";
  const shown = filter === "alla" ? all : all.filter((b) => b.status === filter);
  const count = (s: BookingStatus | "alla") => (s === "alla" ? all.length : all.filter((b) => b.status === s).length);
  const waiting = count("skickad");
  const href = (q: { id?: number; status?: string }) => {
    const sp = new URLSearchParams();
    if (companies.length > 1) sp.set("id", String(q.id ?? company.id));
    if (q.status && q.status !== "alla") sp.set("status", q.status);
    const s = sp.toString();
    return `/konto/bokningar${s ? `?${s}` : ""}`;
  };

  return (
    <KontoShell
      current="bokningar"
      email={email}
      title="Bokningar"
      intro={waiting > 0 ? `${waiting} ${waiting === 1 ? "bokning väntar" : "bokningar väntar"} på att du kollar betalningen.` : "Bokningar som kunder gör via Mapsa."}
    >
      <CompanyPicker companies={companies} current={company.id} href={(id) => href({ id })} />

      {params.fel === "status" && (
        <p className="mb-4 rounded-ui bg-danger-soft px-4 py-3 text-sm font-medium text-danger" role="alert">
          Bokningen kunde inte ändras. Den kan redan ha ändrats – listan är uppdaterad.
        </p>
      )}

      {company.bokningstyp !== "mapsa" && all.length === 0 ? (
        <Panel>
          <div className="px-5 py-8 text-center">
            <p className="font-medium">Du använder egen bokningslänk.</p>
            <p className="mt-1 text-muted">Välj Mapsas bokningssystem under Redigera profil för att ta emot bokningar här.</p>
            <Link href={`/konto/redigera?id=${company.id}`} className="btn-secondary btn-sm mt-4">
              Redigera profil
            </Link>
          </div>
        </Panel>
      ) : (
        <>
          <nav aria-label="Filtrera på status" className="scrollbar-none -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {FILTERS.map((s) => (
              <Link
                key={s}
                href={href({ status: s })}
                aria-current={filter === s ? "page" : undefined}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium ${filter === s ? "bg-ink text-canvas" : "bg-canvas ring-1 ring-line hover:ring-ink/40"}`}
              >
                {s === "alla" ? "Alla" : STATUS_LABEL[s]}
                <span className={`rounded-full px-1.5 text-xs leading-5 ${s === "skickad" && count(s) > 0 ? "bg-accent text-white" : filter === s ? "bg-canvas/20" : "bg-fill"}`}>{count(s)}</span>
              </Link>
            ))}
          </nav>

          {shown.length === 0 ? (
            <Panel>
              <p className="px-5 py-10 text-center text-muted">{filter === "alla" ? "Inga bokningar än." : `Inga bokningar med status ${STATUS_LABEL[filter].toLowerCase()}.`}</p>
            </Panel>
          ) : (
            <ul className="space-y-3">
              {shown.map((b) => (
                <li key={b.id}>
                  <BookingCard b={b} companyId={company.id} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </KontoShell>
  );
}

function BookingCard({ b, companyId }: { b: CompanyBooking; companyId: number }) {
  const at = formatInSweden(b.start);
  const end = formatInSweden(b.slut);
  const date = at.date.charAt(0).toUpperCase() + at.date.slice(1);
  const waiting = b.status === "skickad";
  return (
    <article className={`card ${waiting ? "ring-2 ring-accent" : ""}`} aria-label={`Bokning ${b.kund_namn} ${date} ${at.time}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-medium">{b.kund_namn}</h2>
          <p className="text-sm text-muted">
            {b.tjanst} · {formatDuration(b.minuter)}
          </p>
        </div>
        <Badge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-5 py-4 text-sm sm:grid-cols-4">
        <Item label="Datum">{date}</Item>
        <Item label="Tid">
          {at.time}–{end.time}
        </Item>
        <Item label="Pris">{formatKr(b.pris_sek)}</Item>
        <Item label="Telefon">
          {b.kund_telefon ? (
            <a href={`tel:${b.kund_telefon.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 underline underline-offset-2">
              <Phone className="size-3.5" aria-hidden /> {b.kund_telefon}
            </a>
          ) : (
            "–"
          )}
        </Item>
        <div className="col-span-2 sm:col-span-4">
          <Item label="E-post">
            {b.kund_mejl ? (
              <a href={`mailto:${b.kund_mejl}`} className="inline-flex items-center gap-1.5 break-all underline underline-offset-2">
                <Mail className="size-3.5 shrink-0" aria-hidden /> {b.kund_mejl}
              </a>
            ) : (
              "–"
            )}
          </Item>
        </div>
      </dl>
      {(b.status === "skickad" || b.status === "bekraftad") && (
        <div className="border-t border-line px-5 py-3">
          {waiting && <p className="mb-2 text-sm text-muted">Kolla att {formatKr(b.pris_sek)} kommit in på Swish med kundens namn som meddelande.</p>}
          <BookingActions id={b.id} status={b.status} companyId={companyId} summary={`${b.kund_namn} · ${b.tjanst} · ${date} kl. ${at.time}`} />
        </div>
      )}
    </article>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}
