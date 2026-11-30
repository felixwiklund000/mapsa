import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AdminShell, Panel, Stat } from "@/components/admin/admin-shell";
import { ActionButton } from "@/components/admin/action-button";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { requireAdmin } from "@/lib/admin-auth";
import { getCategory } from "@/lib/categories";
import { adminStats, categoryCounts, listApplications } from "@/lib/db/admin";
import { approve } from "./actions";

export default function AdminHome() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const email = await requireAdmin();
  const [stats, categories, pending] = await Promise.all([adminStats(), categoryCounts(), listApplications("ny", 5)]);
  const max = Math.max(1, ...categories.map((c) => c.n));

  return (
    <AdminShell current="oversikt" email={email} newCount={stats.nya} title="Översikt">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Företag på kartan" value={stats.publicerade} hint={stats.dolda ? `+ ${stats.dolda} dolda` : undefined} href="/admin/foretag" />
        <Stat label="Väntar på granskning" value={stats.nya} tone={stats.nya ? "flame" : "plain"} href="/admin/anmalningar" />
        <Stat label="Anmälningar, 7 dagar" value={stats.senaste_veckan} hint={`${stats.godkanda} godkända · ${stats.nekade} nekade totalt`} />
        <Stat label="Klick till bokning" value={stats.klick.toLocaleString("sv-SE")} hint="Totalt, alla företag" href="/admin/statistik" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel
          title="Att granska"
          description="Nya anmälningar från /foretag"
          action={
            <Link href="/admin/anmalningar" className="flex items-center gap-1 text-sm font-semibold hover:underline">
              Alla <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        >
          {pending.length === 0 ? (
            <p className="px-5 py-8 text-center text-muted">Inga nya anmälningar just nu.</p>
          ) : (
            <ul className="divide-y divide-line">
              {pending.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{a.foretagsnamn}</p>
                    <p className="truncate text-sm text-muted">
                      {getCategory(a.kategori)?.name} · {a.adress} · fr. {a.pris} kr
                    </p>
                  </div>
                  <form action={approve}>
                    <input type="hidden" name="id" value={a.id} />
                    <ActionButton variant="primary" confirm={`Godkänn ${a.foretagsnamn} och lägg upp företaget på kartan?`}>
                      Godkänn
                    </ActionButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="På kartan per kategori">
          {categories.length === 0 ? (
            <p className="px-5 py-8 text-center text-muted">Inga företag ännu.</p>
          ) : (
            <ul className="space-y-3 px-5 py-5">
              {categories.map((c) => (
                <li key={c.category}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{getCategory(c.category)?.name ?? c.category}</span>
                    <span className="text-muted">{c.n}</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-fill">
                    <div className="h-2 rounded-full bg-ink" style={{ width: `${(c.n / max) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </AdminShell>
  );
}
