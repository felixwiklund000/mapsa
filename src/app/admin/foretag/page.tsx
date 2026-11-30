import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell, Badge, Panel, Stat } from "@/components/admin/admin-shell";
import { ActionButton } from "@/components/admin/action-button";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { requireAdmin } from "@/lib/admin-auth";
import { getCategory } from "@/lib/categories";
import { adminStats, listCompanies } from "@/lib/db/admin";
import { removeCompany, setLevel, setVisibility } from "../actions";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Företag" };

const LEVEL: Record<string, string> = { grundlistning: "Gratis", bas: "Bas", mellan: "Mellan", vip: "VIP" };

export default function CompaniesPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Companies />
    </Suspense>
  );
}

async function Companies() {
  const email = await requireAdmin();
  const [stats, companies] = await Promise.all([adminStats(), listCompanies()]);
  const real = companies.filter((c) => !c.is_test_data);

  return (
    <AdminShell current="foretag" email={email} newCount={stats.nya} title="Företag">
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="På kartan" value={stats.publicerade} />
        <Stat label="Dolda" value={stats.dolda} hint="Syns inte på kartan" />
        <Stat label="Väntar på granskning" value={stats.nya} href="/admin/anmalningar" tone={stats.nya ? "flame" : "plain"} />
        <Stat label="Betalande" value="—" hint="Prenumerationer kommer snart" />
      </div>

      <Panel title={`Alla företag (${real.length})`} description="Godkända anmälningar hamnar här och på kartan.">
        {companies.length === 0 ? (
          <p className="px-5 py-12 text-center text-muted">Inga företag ännu.</p>
        ) : (
          <ul className="divide-y divide-line">
            {companies.map((c) => {
              const visible = c.status === "publicerad";
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                  <div className="min-w-0 flex-1 basis-60">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/utovare/${c.slug}`} className="truncate font-semibold hover:underline">
                        {c.name}
                      </Link>
                      {visible ? <Badge tone="green">På kartan</Badge> : <Badge>Dold</Badge>}
                      <Badge tone={c.level === "grundlistning" ? "neutral" : "dark"}>{LEVEL[c.level] ?? c.level}</Badge>
                      {c.is_test_data && <Badge tone="flame">Testdata</Badge>}
                    </div>
                    <p className="mt-0.5 truncate text-sm text-muted">
                      {getCategory(c.category)?.name} · {c.area}
                      {c.from_price !== null ? ` · fr. ${c.from_price.toLocaleString("sv-SE")} kr` : ""} · {c.booking_clicks} klick · {c.email}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={setLevel} className="flex items-center gap-1">
                      <input type="hidden" name="id" value={c.id} />
                      <label className="sr-only" htmlFor={`plan-${c.id}`}>
                        Plan för {c.name}
                      </label>
                      <select
                        id={`plan-${c.id}`}
                        name="level"
                        defaultValue={c.level}
                        className="h-9 rounded-full border border-line bg-canvas px-3 text-sm font-medium"
                      >
                        {PLANS.map((p) => (
                          <option key={p.level} value={p.level}>
                            {p.name} ({p.priceSek} kr)
                          </option>
                        ))}
                      </select>
                      <ActionButton variant="ghost">Spara plan</ActionButton>
                    </form>
                    <form action={setVisibility}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="status" value={visible ? "inaktiv" : "publicerad"} />
                      <ActionButton>{visible ? "Dölj" : "Visa på kartan"}</ActionButton>
                    </form>
                    <form action={removeCompany}>
                      <input type="hidden" name="id" value={c.id} />
                      <ActionButton variant="danger" confirm={`Ta bort ${c.name} från Mapsa för alltid? Profil, tjänster och bilder försvinner.`}>
                        Ta bort
                      </ActionButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </AdminShell>
  );
}
