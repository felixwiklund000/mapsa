import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, CircleAlert, Phone, X } from "lucide-react";
import { Badge } from "@/components/dashboard-ui";
import { ConfirmButton } from "@/components/confirm-button";
import { KundShell } from "@/components/kund/kund-shell";
import { KontoSkeleton } from "@/components/konto/konto-shell";
import { cancelBookingAction } from "../../actions";
import { getKundBooking } from "@/lib/db/bookings";
import { formatDuration, formatInSweden, formatKr, formatSwish, KUND_STATUS_TEXT, STATUS_LABEL, STATUS_TONE } from "@/lib/booking";
import { requireKund } from "@/lib/kund-auth";

export const metadata: Metadata = { title: "Bokning", robots: { index: false, follow: false } };

export default function KundBookingPage(props: PageProps<"/mina-sidor/bokningar/[id]">) {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Booking params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Booking({ params, searchParams }: { params: PageProps<"/mina-sidor/bokningar/[id]">["params"]; searchParams: PageProps<"/mina-sidor/bokningar/[id]">["searchParams"] }) {
  const { id } = await params;
  const sp = await searchParams;
  const kund = await requireKund(`/mina-sidor/bokningar/${id}`);
  const n = Number(id);
  // Bara kundens egen bokning – annars finns sidan inte.
  const b = Number.isInteger(n) && n > 0 ? await getKundBooking(n, kund.id) : null;
  if (!b) notFound();

  const at = formatInSweden(b.start);
  const end = formatInSweden(b.slut);
  const canCancel = b.status === "skickad" || b.status === "ej_betald";
  const rows: [string, React.ReactNode][] = [
    ["Företag", <Link key="f" href={`/utovare/${b.foretag_slug}`} className="underline underline-offset-2">{b.foretag}</Link>],
    ...(b.foretag_adress ? ([["Adress", b.foretag_adress]] as [string, string][]) : []),
    ["Tjänst", b.tjanst],
    ["Datum", at.date.charAt(0).toUpperCase() + at.date.slice(1)],
    ["Tid", `${at.time}–${end.time} (${formatDuration(b.minuter)})`],
    ["Pris", formatKr(b.pris_sek)],
    ["Swishnummer", formatSwish(b.swishnummer)],
    ["Namn på bokningen", b.kund_namn],
    ["Bokningsnummer", String(b.id)],
  ];

  return (
    <KundShell current="bokningar" email={kund.mejl} title={b.foretag}>
      <div className="max-w-2xl">
        <Link href="/mina-sidor/bokningar" className="-mt-2 mb-4 inline-flex h-10 items-center gap-1 text-sm font-medium text-muted hover:text-ink">
          <ChevronLeft className="size-4" aria-hidden /> Alla bokningar
        </Link>

        {sp.avbruten === "1" && b.status === "avbruten" && (
          <p role="status" className="mb-4 rounded-ui bg-success-soft px-4 py-3 text-sm font-medium text-success">
            Bokningen är avbruten och tiden är ledig igen.
          </p>
        )}
        {sp.fel === "status" && (
          <p role="alert" className="mb-4 flex items-start gap-2 rounded-ui bg-danger-soft px-4 py-3 text-sm text-danger">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> Bokningen kunde inte avbrytas. Företaget kan redan ha ändrat den – statusen nedan är uppdaterad.
          </p>
        )}

        <section className="card">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
            <div>
              <p className="text-sm text-muted">Status</p>
              <div className="mt-1">
                <Badge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
              </div>
            </div>
          </div>
          <p className="px-5 pt-3 text-sm">{KUND_STATUS_TEXT[b.status]}</p>
          {b.status === "skickad" && (
            <p className="mx-5 mt-3 rounded-ui bg-fill px-4 py-3 text-sm">
              Har du inte swishat än? Swisha {formatKr(b.pris_sek)} till {formatSwish(b.swishnummer)}. Skriv ditt namn som meddelande.
            </p>
          )}
          <dl className="mt-4 divide-y divide-line border-t border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 px-5 py-3.5">
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="min-w-0 text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          {canCancel && (
            <ConfirmButton
              label={
                <>
                  <X className="size-4" aria-hidden /> Avbryt bokning
                </>
              }
              title="Är du säker på att du vill avbryta bokningen?"
              message="Det går inte att ångra."
              confirmLabel="Avbryt bokning"
              cancelLabel="Behåll"
              action={cancelBookingAction}
              fields={{ id: String(b.id) }}
              className="btn-secondary text-danger"
            />
          )}
          {b.foretag_telefon && (
            <a href={`tel:${b.foretag_telefon.replace(/[^\d+]/g, "")}`} className="btn-secondary">
              <Phone className="size-4" aria-hidden /> Ring {b.foretag}
            </a>
          )}
        </div>
      </div>
    </KundShell>
  );
}
