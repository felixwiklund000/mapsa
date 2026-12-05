import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { Photo } from "@/components/photo";
import { BookingFlow } from "@/components/boka/booking-flow";
import { getBookableCompany } from "@/lib/db/bookings";
import { todayInSweden } from "@/lib/booking";
import { getCategory } from "@/lib/categories";
import { requireKund } from "@/lib/kund-auth";
import { BOOKING_NOT_READY } from "@/lib/practitioner-item";

export const metadata: Metadata = { title: "Boka", robots: { index: false, follow: false } };

// Bokning hos ett företag med Mapsas bokningssystem. Kräver inloggning:
// utan den skickas man till inloggningen och tillbaka hit efteråt.
export default function BookingPage({ params }: PageProps<"/boka/[slug]">) {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto w-full max-w-xl px-4 pt-6 pb-20 md:pt-12">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-ui bg-fill" aria-busy="true" aria-label="Hämtar" />}>
          <Booking params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Booking({ params }: { params: PageProps<"/boka/[slug]">["params"] }) {
  const { slug } = await params;
  const kund = await requireKund(`/boka/${slug}`);
  const company = await getBookableCompany(slug);
  if (!company) notFound();

  const header = (
    <div className="flex items-center gap-4">
      <Photo src={company.image} alt={company.name} category={company.category} className="size-14 shrink-0 rounded-ui" />
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-medium">Boka hos {company.name}</h1>
        <p className="truncate text-sm text-muted">
          {getCategory(company.category)?.name} · {company.address ?? company.area}
        </p>
      </div>
    </div>
  );

  if (!company.ready || !company.swishnummer) {
    return (
      <>
        {header}
        <p className="mt-8 rounded-ui bg-fill px-5 py-4 font-medium">{BOOKING_NOT_READY}</p>
        <Link href={`/utovare/${company.slug}`} className="btn-secondary mt-6">
          Tillbaka till profilen
        </Link>
      </>
    );
  }

  return (
    <>
      {header}
      <div className="mt-8">
        <BookingFlow
          company={{ id: company.id, slug: company.slug, name: company.name, swishnummer: company.swishnummer, services: company.services, openDays: company.openDays }}
          today={todayInSweden()}
          kundNamn={kund.namn}
        />
      </div>
    </>
  );
}
