import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Panel } from "@/components/dashboard-ui";
import { KontoShell, KontoSkeleton } from "@/components/konto/konto-shell";
import { EditForm } from "@/components/konto/edit-form";
import { ImageManager } from "@/components/konto/image-manager";
import { CATEGORIES, getCategory, isBuiltinSlug } from "@/lib/categories";
import { kontoOverview } from "@/lib/db/konto";
import { requireKonto } from "@/lib/konto-auth";
import { getPlan } from "@/lib/plans";

export const metadata: Metadata = { title: "Redigera profil" };

export default function EditPage(props: PageProps<"/konto/redigera">) {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Edit searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Edit({ searchParams }: { searchParams: PageProps<"/konto/redigera">["searchParams"] }) {
  const email = await requireKonto();
  const params = await searchParams;
  const { companies } = await kontoOverview(email);
  const company = companies.find((c) => String(c.id) === params.id) ?? companies[0];

  if (!company) {
    return (
      <KontoShell current="redigera" email={email} title="Redigera profil">
        <Panel>
          <p className="px-5 py-10 text-center text-muted">
            Du kan ändra din profil när anmälan är godkänd. <Link href="/konto" className="font-medium text-ink underline">Se status</Link>
          </p>
        </Panel>
      </KontoShell>
    );
  }

  const plan = getPlan(company.level);
  return (
    <KontoShell
      current="redigera"
      email={email}
      title="Redigera profil"
      intro={
        <>
          Ändringarna syns direkt på kartan och på{" "}
          <Link href={`/utovare/${company.slug}`} className="font-medium text-ink underline underline-offset-4">
            din profil
          </Link>
          .
        </>
      }
    >
      {companies.length > 1 && (
        <nav aria-label="Välj företag" className="mb-5 flex flex-wrap gap-2">
          {companies.map((c) => (
            <Link
              key={c.id}
              href={`/konto/redigera?id=${c.id}`}
              aria-current={c.id === company.id ? "page" : undefined}
              className={`h-9 rounded-full px-4 text-sm leading-9 font-medium ${c.id === company.id ? "bg-ink text-canvas" : "bg-canvas ring-1 ring-line"}`}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <EditForm
          key={company.id}
          company={{
            id: company.id,
            name: company.name,
            category: company.category,
            address: company.address ?? company.area,
            lat: company.lat,
            lng: company.lng,
            booking_url: company.booking_url,
            booking: {
              bokningstyp: company.bokningstyp,
              booking_url: company.booking_url,
              swishnummer: company.swishnummer ?? "",
              oppettider: company.oppettider.map((o) => ({ day: o.veckodag, from: o.oppnar, to: o.stanger })),
            },
            email: company.email,
            phone: company.phone ?? "",
            opening_hours: company.opening_hours ?? "",
            description: company.description ?? "",
            campaign: company.campaign ?? "",
            video_url: company.video_url ?? "",
            services: company.services.map((s) => ({ name: s.name, price: String(s.price_sek), duration: s.duration_min ? String(s.duration_min) : "" })),
          }}
          categories={[
            ...CATEGORIES.map((c) => ({ slug: c.slug as string, name: c.name as string })),
            // Egen kategori från anmälan finns kvar som val.
            ...(isBuiltinSlug(company.category) ? [] : [{ slug: company.category, name: getCategory(company.category)?.name ?? company.category }]),
          ]}
          plan={{ name: plan.name, description: plan.description, campaign: plan.campaign, video: plan.video }}
        />
        <div className="lg:sticky lg:top-32 lg:self-start">
          <ImageManager
            companyId={company.id}
            name={company.name}
            category={company.category}
            images={company.images}
            max={plan.images}
            planName={plan.name}
          />
        </div>
      </div>
    </KontoShell>
  );
}
