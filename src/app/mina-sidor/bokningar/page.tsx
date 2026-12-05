import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge, Panel } from "@/components/dashboard-ui";
import { KundShell } from "@/components/kund/kund-shell";
import { KontoSkeleton } from "@/components/konto/konto-shell";
import { listKundBookings, type KundBooking } from "@/lib/db/bookings";
import { formatInSweden, formatKr, formatSwish, STATUS_LABEL, STATUS_TONE } from "@/lib/booking";
import { requireKund } from "@/lib/kund-auth";

export const metadata: Metadata = { title: "Mina bokningar" };

export default function KundBookingsPage() {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Bookings />
    </Suspense>
  );
}

async function Bookings() {
  const kund = await requireKund("/mina-sidor/bokningar");
  const bookings = await listKundBookings(kund.id);
  const upcoming = bookings.filter((b) => b.kommande);
  const past = bookings.filter((b) => !b.kommande);

  return (
    <KundShell current="bokningar" email={kund.mejl} title="Bokningar" intro="Tryck på en bokning för att se allt om den.">
      {bookings.length === 0 ? (
        <Panel>
          <div className="px-5 py-10 text-center">
            <p className="text-muted">Du har inga bokningar än.</p>
            <Link href="/karta" className="btn-primary mt-4">
              Hitta något att boka
            </Link>
          </div>
        </Panel>
      ) : (
        <div className="max-w-2xl space-y-8">
          {upcoming.length > 0 && <Group title="Kommande" list={upcoming} />}
          {past.length > 0 && <Group title="Tidigare" list={past} />}
        </div>
      )}
    </KundShell>
  );
}

function Group({ title, list }: { title: string; list: KundBooking[] }) {
  return (
    <section aria-labelledby={`grupp-${title}`}>
      <h2 id={`grupp-${title}`} className="mb-3 text-sm font-medium text-muted">
        {title}
      </h2>
      <ul className="space-y-3">
        {list.map((b) => (
          <li key={b.id}>
            <BookingRow b={b} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function BookingRow({ b }: { b: KundBooking }) {
  const at = formatInSweden(b.start);
  const end = formatInSweden(b.slut);
  const date = at.date.charAt(0).toUpperCase() + at.date.slice(1);
  return (
    <Link href={`/mina-sidor/bokningar/${b.id}`} className="card pressable flex items-center gap-3 px-5 py-4 hover:ring-ink/30">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <h3 className="min-w-0 truncate font-medium">{b.foretag}</h3>
          <Badge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
        </div>
        <p className="mt-0.5 text-sm text-muted">{b.tjanst}</p>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
          <Item label="Datum">{date}</Item>
          <Item label="Tid">
            {at.time}–{end.time}
          </Item>
          <Item label="Pris">{formatKr(b.pris_sek)}</Item>
          <Item label="Swishnummer">{formatSwish(b.swishnummer)}</Item>
        </dl>
      </div>
      <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
    </Link>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
