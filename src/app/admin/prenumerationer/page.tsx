import { Suspense } from "react";
import type { Metadata } from "next";
import { Check, CreditCard, Info } from "lucide-react";
import { AdminShell, Badge, ComingSoon, Panel, Stat } from "@/components/admin/admin-shell";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { requireAdmin } from "@/lib/admin-auth";
import { getCategory } from "@/lib/categories";
import { adminStats, listCompanies } from "@/lib/db/admin";

// Prenumerationer: bara utseendet än så länge. Inga betalningar är kopplade,
// alla knappar är avstängda. Nivåerna (grundlistning/bas/mellan/vip) finns
// redan i databasen och visas som de är.

export const metadata: Metadata = { title: "Prenumerationer" };

const PLANS = [
  { level: "grundlistning", name: "Gratis", price: "0 kr", features: ["Prislapp på kartan", "Egen profilsida", "Länk till egen bokning"] },
  { level: "bas", name: "Bas", price: "— kr/mån", features: ["Allt i Gratis", "Erbjudande på profilen"] },
  { level: "mellan", name: "Mellan", price: "— kr/mån", features: ["Allt i Bas", "Högre upp i listan"] },
  { level: "vip", name: "VIP", price: "— kr/mån", features: ["Allt i Mellan", "Video på profilen"] },
] as const;

export default function SubscriptionsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Subscriptions />
    </Suspense>
  );
}

async function Subscriptions() {
  const email = await requireAdmin();
  const [stats, companies] = await Promise.all([adminStats(), listCompanies()]);
  const real = companies.filter((c) => !c.is_test_data);
  const perLevel = (level: string) => real.filter((c) => c.level === level).length;

  return (
    <AdminShell current="prenumerationer" email={email} newCount={stats.nya} title="Prenumerationer" actions={<ComingSoon />}>
      <p className="mb-6 flex items-start gap-3 rounded-2xl bg-[#fff1ea] px-5 py-4 text-sm text-[#7c2d12]">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Förhandsvisning – inga betalningar är kopplade än och inget här tar betalt. Knapparna slås på när vi bygger prenumerationerna.
      </p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Intäkt per månad" value="— kr" hint="MRR" />
        <Stat label="Betalande företag" value={0} hint={`${perLevel("grundlistning")} på gratisnivån`} />
        <Stat label="I provperiod" value="—" hint="Första månaden gratis" />
        <Stat label="Uppsägningar, 30 dagar" value="—" />
      </div>

      {/* Planer */}
      <h2 className="mt-8 mb-3 text-lg font-semibold">Planer</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => (
          <div key={p.level} className="flex flex-col rounded-2xl border border-line bg-canvas p-5">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{p.name}</p>
              <span className="text-xs text-muted">{perLevel(p.level)} företag</span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight">{p.price}</p>
            <ul className="mt-4 flex-1 space-y-2 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <button type="button" disabled className="mt-5 h-9 rounded-full bg-fill text-sm font-semibold text-muted">
              Redigera plan
            </button>
          </div>
        ))}
      </div>

      {/* Prenumeranter */}
      <Panel title="Företag och planer" description="Vilken plan varje företag har." className="mt-8">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="px-5 py-3 font-medium">Företag</th>
                <th className="px-3 py-3 font-medium">Plan</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Nästa betalning</th>
                <th className="px-5 py-3 text-right font-medium">Åtgärd</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {real.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted">
                    Inga företag ännu.
                  </td>
                </tr>
              ) : (
                real.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted">{getCategory(c.category)?.name}</p>
                    </td>
                    <td className="px-3 py-3">{PLANS.find((p) => p.level === c.level)?.name ?? c.level}</td>
                    <td className="px-3 py-3">
                      <Badge>{c.level === "grundlistning" ? "Gratis" : "Ingen betalning kopplad"}</Badge>
                    </td>
                    <td className="px-3 py-3 text-muted">—</td>
                    <td className="px-5 py-3 text-right">
                      <button type="button" disabled className="h-8 rounded-full bg-fill px-3 text-xs font-semibold text-muted">
                        Byt plan
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Betalningar */}
        <Panel title="Betalningar och fakturor" action={<ComingSoon />}>
          <div className="px-5 py-10 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-fill">
              <CreditCard className="size-5" aria-hidden />
            </span>
            <p className="mt-3 font-semibold">Inga betalningar ännu</p>
            <p className="mt-1 text-sm text-muted">Här listas betalningar, fakturor och återbetalningar.</p>
          </div>
        </Panel>

        {/* Inställningar */}
        <Panel title="Inställningar för betalning" action={<ComingSoon />}>
          <dl className="divide-y divide-line text-sm">
            <Setting label="Betalleverantör" value="Inte kopplad" />
            <Setting label="Provperiod" value="Första månaden gratis" />
            <Setting label="Faktureringsperiod" value="Månadsvis" />
            <Setting label="Moms" value="—" />
          </dl>
          <div className="border-t border-line px-5 py-4">
            <button type="button" disabled className="h-9 rounded-full bg-fill px-4 text-sm font-semibold text-muted">
              Koppla betalningar
            </button>
          </div>
        </Panel>
      </div>
    </AdminShell>
  );
}

function Setting({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-5 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
