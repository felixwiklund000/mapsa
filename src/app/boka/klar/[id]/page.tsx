import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { getKundBooking } from "@/lib/db/bookings";
import { formatDuration, formatInSweden, formatKr, formatSwish } from "@/lib/booking";
import { requireKund } from "@/lib/kund-auth";

export const metadata: Metadata = { title: "Bokning", robots: { index: false, follow: false } };

export default function DonePage({ params }: PageProps<"/boka/klar/[id]">) {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto w-full max-w-xl px-4 pt-8 pb-20 md:pt-14">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-ui bg-fill" aria-busy="true" aria-label="Hämtar" />}>
          <Done params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Done({ params }: { params: PageProps<"/boka/klar/[id]">["params"] }) {
  const { id } = await params;
  const kund = await requireKund(`/boka/klar/${id}`);
  const n = Number(id);
  // Bara kundens egen bokning – annars finns sidan inte.
  const b = Number.isInteger(n) && n > 0 ? await getKundBooking(n, kund.id) : null;
  if (!b) notFound();
  const at = formatInSweden(b.start);

  return (
    <>
      <CheckCircle2 className="size-12 text-success" strokeWidth={1.75} aria-hidden />
      <h1 className="mt-4 text-2xl font-medium">Din bokning är skickad!</h1>
      <p className="mt-2 text-muted">Företaget bekräftar när betalningen kommit in.</p>

      <dl className="card mt-8 divide-y divide-line">
        {[
          ["Företag", b.foretag],
          ["Tjänst", b.tjanst],
          ["Datum", at.date.charAt(0).toUpperCase() + at.date.slice(1)],
          ["Tid", `${at.time} (${formatDuration(b.minuter)})`],
          ["Pris", formatKr(b.pris_sek)],
          ["Swishnummer", formatSwish(b.swishnummer)],
        ].map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 px-5 py-3.5">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/karta" className="btn-primary flex-1">
          Till kartan
        </Link>
        <Link href={`/utovare/${b.foretag_slug}`} className="btn-secondary flex-1">
          Till {b.foretag}
        </Link>
      </div>
      <p className="mt-6 text-center text-sm text-muted">
        Du hittar bokningen under{" "}
        <Link href={`/mina-sidor/bokningar/${b.id}`} className="font-medium text-ink underline underline-offset-2">
          Mina sidor → Bokningar
        </Link>
        .
      </p>
    </>
  );
}
