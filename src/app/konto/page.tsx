import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Lock, Pencil, Sparkles } from "lucide-react";
import { Badge, Panel } from "@/components/dashboard-ui";
import { KontoShell, KontoSkeleton } from "@/components/konto/konto-shell";
import { Photo } from "@/components/photo";
import { PricePill } from "@/components/price-pill";
import { getCategory } from "@/lib/categories";
import { kontoOverview } from "@/lib/db/konto";
import { requireKonto } from "@/lib/konto-auth";
import { getPlan } from "@/lib/plans";

export default function KontoHome() {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const email = await requireKonto();
  const { applications, companies } = await kontoOverview(email);
  const pending = applications.filter((a) => a.status !== "godkand");

  return (
    <KontoShell current="oversikt" email={email} title="Ditt företag på Mapsa">
      <div className="space-y-4">
        {/* Anmälningar som inte är godkända än */}
        {pending.map((a) => (
          <Panel key={a.id}>
            <div className="flex flex-wrap items-start justify-between gap-3 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{a.foretagsnamn}</h2>
                  {a.status === "ny" ? <Badge tone="flame">Under granskning</Badge> : <Badge tone="red">Inte godkänd</Badge>}
                </div>
                <p className="mt-0.5 text-sm text-muted">
                  {getCategory(a.kategori)?.name} · {a.adress} · skickad {a.skapad.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" })}
                </p>
              </div>
              <PricePill label={`${a.pris.toLocaleString("sv-SE")} kr`} />
            </div>
            <p className="border-t border-line px-5 py-4 text-sm text-muted">
              {a.status === "ny"
                ? "Vi granskar din anmälan och hör av oss inom 48 timmar. När den är godkänd syns du på kartan och kan ändra allt här."
                : "Vi kunde inte godkänna anmälan. Svara på vårt mejl eller hör av dig om du har frågor."}
            </p>
          </Panel>
        ))}

        {/* Godkända företag */}
        {companies.map((c) => {
          const plan = getPlan(c.level);
          const live = c.status === "publicerad";
          const from = c.services.length ? Math.min(...c.services.map((s) => s.price_sek)) : null;
          return (
            <Panel key={c.id}>
              <div className="flex flex-wrap items-center gap-4 p-5">
                <Photo src={c.images[0]?.path} alt={c.name} category={c.category} className="size-16 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">{c.name}</h2>
                    {live ? <Badge tone="green">Syns på kartan</Badge> : <Badge>Dold just nu</Badge>}
                    <Badge tone={c.level === "grundlistning" ? "neutral" : "dark"}>{plan.name}</Badge>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    {getCategory(c.category)?.name} · {c.area}
                  </p>
                </div>
                {from !== null && <PricePill label={`${from.toLocaleString("sv-SE")} kr`} />}
              </div>

              <div className="grid gap-px border-t border-line bg-line sm:grid-cols-3">
                <div className="bg-canvas p-5">
                  <p className="text-sm text-muted">Klick till din bokning</p>
                  {plan.stats ? (
                    <p className="mt-1 text-2xl font-bold">{c.booking_clicks.toLocaleString("sv-SE")}</p>
                  ) : (
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm">
                      <Lock className="size-4 text-muted" aria-hidden /> Ingår i Mellan och VIP
                    </p>
                  )}
                </div>
                <div className="bg-canvas p-5">
                  <p className="text-sm text-muted">Tjänster</p>
                  <p className="mt-1 text-2xl font-bold">{c.services.length}</p>
                </div>
                <div className="bg-canvas p-5">
                  <p className="text-sm text-muted">Bilder</p>
                  <p className="mt-1 text-2xl font-bold">
                    {c.images.length} <span className="text-base font-medium text-muted">av {plan.images}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-line p-4">
                <Link href={`/konto/redigera?id=${c.id}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-canvas">
                  <Pencil className="size-4" aria-hidden /> Redigera profil
                </Link>
                <Link href={`/utovare/${c.slug}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-fill px-4 text-sm font-semibold hover:bg-line">
                  Se din profil <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href={`/konto/prenumeration?id=${c.id}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-fill px-4 text-sm font-semibold hover:bg-line">
                  <Sparkles className="size-4" aria-hidden /> {c.level === "grundlistning" ? "Uppgradera" : "Din plan"}
                </Link>
              </div>
            </Panel>
          );
        })}

        {applications.length === 0 && companies.length === 0 && (
          <Panel>
            <div className="px-5 py-10 text-center">
              <p className="font-semibold">Inget företag kopplat till {email} än.</p>
              <p className="mt-1 text-sm text-muted">Anmälde du med en annan mejladress? Logga ut och logga in med den.</p>
              <Link href="/foretag#anmal" className="btn-primary mt-5 inline-flex px-6">
                Lägg upp ditt företag
              </Link>
            </div>
          </Panel>
        )}

        {companies.some((c) => getPlan(c.level).stats) && (
          <p className="flex items-center gap-2 text-sm text-muted">
            <BarChart3 className="size-4" aria-hidden /> Klicken räknas när någon trycker på Boka hos dig på Mapsa.
          </p>
        )}
      </div>
    </KontoShell>
  );
}
