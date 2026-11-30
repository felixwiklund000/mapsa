import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell, ComingSoon, Panel, Stat } from "@/components/admin/admin-shell";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { requireAdmin } from "@/lib/admin-auth";
import { getCategory } from "@/lib/categories";
import { adminStats, listCompanies } from "@/lib/db/admin";

export const metadata: Metadata = { title: "Statistik" };

export default function StatsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Stats />
    </Suspense>
  );
}

async function Stats() {
  const email = await requireAdmin();
  const [stats, companies] = await Promise.all([adminStats(), listCompanies()]);
  const top = companies.filter((c) => !c.is_test_data).sort((a, b) => b.booking_clicks - a.booking_clicks);
  const max = Math.max(1, ...top.map((c) => c.booking_clicks));

  return (
    <AdminShell current="statistik" email={email} newCount={stats.nya} title="Statistik">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Klick till bokning" value={stats.klick.toLocaleString("sv-SE")} hint="Totalt" />
        <Stat label="Företag på kartan" value={stats.publicerade} />
        <Stat label="Anmälningar, 7 dagar" value={stats.senaste_veckan} />
        <Stat label="Besök på sidan" value="—" hint="Kommer snart" />
      </div>

      <Panel title="Klick till bokning per företag" description="Hur många som tryckt på Boka hos varje företag." className="mt-6">
        {top.length === 0 ? (
          <p className="px-5 py-10 text-center text-muted">Inga företag ännu.</p>
        ) : (
          <ul className="space-y-4 px-5 py-5">
            {top.map((c) => (
              <li key={c.id}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="truncate font-medium">
                    {c.name} <span className="font-normal text-muted">· {getCategory(c.category)?.name}</span>
                  </span>
                  <span className="shrink-0 font-semibold">{c.booking_clicks}</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-fill">
                  <div className="h-2 rounded-full bg-flame" style={{ width: `${(c.booking_clicks / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Besök, sökningar och populära kategorier" action={<ComingSoon />} className="mt-6">
        <p className="px-5 py-10 text-center text-sm text-muted">Här visas hur många som besöker kartan, vad de söker på och vilka kategorier som är populärast.</p>
      </Panel>
    </AdminShell>
  );
}
