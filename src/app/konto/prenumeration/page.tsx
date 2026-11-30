import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Info, Minus } from "lucide-react";
import { Badge, Panel } from "@/components/dashboard-ui";
import { KontoShell, KontoSkeleton } from "@/components/konto/konto-shell";
import { kontoOverview } from "@/lib/db/konto";
import { requireKonto } from "@/lib/konto-auth";
import { getPlan, PLANS, priceLabel, type Plan } from "@/lib/plans";

// Företagets plan och vad de andra planerna ger. Byte av plan och betalning
// är inte byggt än – knapparna är avstängda tills dess.

export const metadata: Metadata = { title: "Prenumeration" };

const ROWS: { label: string; value: (p: Plan) => string | boolean }[] = [
  { label: "Prislapp på kartan och egen profil", value: () => true },
  { label: "Bilder", value: (p) => `${p.images}` },
  { label: "Beskrivning", value: (p) => `${p.description} tecken` },
  { label: "Kampanjfält", value: (p) => p.campaign },
  { label: "Topplacering i kategorin", value: (p) => p.featured },
  { label: "Utvald-märke", value: (p) => p.featured },
  { label: "Klickstatistik", value: (p) => p.stats },
  { label: "Video på profilen", value: (p) => p.video },
];

export default function SubscriptionPage(props: PageProps<"/konto/prenumeration">) {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Subscription searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Subscription({ searchParams }: { searchParams: PageProps<"/konto/prenumeration">["searchParams"] }) {
  const email = await requireKonto();
  const params = await searchParams;
  const { companies } = await kontoOverview(email);
  const company = companies.find((c) => String(c.id) === params.id) ?? companies[0];
  const current = getPlan(company?.level ?? "grundlistning");
  const currentIndex = PLANS.findIndex((p) => p.level === current.level);

  return (
    <KontoShell
      current="prenumeration"
      email={email}
      title="Prenumeration"
      intro={company ? <>Plan för <strong className="text-ink">{company.name}</strong>.</> : "Du kan välja plan när anmälan är godkänd."}
    >
      <div>
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="text-sm text-muted">Din plan</p>
              <p className="mt-1 text-2xl font-bold">
                {current.name} <span className="text-base font-medium text-muted">· {priceLabel(current)}</span>
              </p>
              <p className="mt-1 text-sm text-muted">{current.pitch}</p>
            </div>
            <Badge tone="green">Aktiv</Badge>
          </div>
        </Panel>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-[#fff1ea] px-4 py-3 text-sm text-[#7c2d12]">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Byte av plan och betalning öppnar snart. Vill du uppgradera redan nu? Svara på något av våra mejl så hjälper vi dig.
      </p>

      {/* Planerna */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p, i) => {
          const isCurrent = p.level === current.level;
          const better = i > currentIndex;
          return (
            <div
              key={p.level}
              className={`flex flex-col rounded-2xl border bg-canvas p-5 ${isCurrent ? "border-ink ring-1 ring-ink" : "border-line"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{p.name}</p>
                {isCurrent && <Badge tone="dark">Din plan</Badge>}
                {p.level === "mellan" && !isCurrent && <Badge tone="flame">Populärast</Badge>}
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight">
                {p.priceSek} kr<span className="text-sm font-medium text-muted">{p.priceSek ? "/mån" : ""}</span>
              </p>
              <p className="mt-2 text-sm text-muted">{p.pitch}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              {better && (
                <div className="mt-4 rounded-xl bg-fill px-3 py-2.5 text-xs">
                  <p className="font-semibold">Det här får du extra:</p>
                  <p className="mt-0.5 text-muted">{extras(current, p).join(" · ")}</p>
                </div>
              )}
              <button
                type="button"
                disabled
                className="mt-4 h-10 rounded-full bg-fill text-sm font-semibold text-muted"
                title="Kommer snart"
              >
                {isCurrent ? "Nuvarande plan" : "Kommer snart"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Jämförelse */}
      <Panel title="Jämför planerna" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="px-5 py-3 font-medium text-muted">Ingår</th>
                {PLANS.map((p) => (
                  <th key={p.level} className={`px-3 py-3 text-center font-semibold ${p.level === current.level ? "bg-fill" : ""}`}>
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ROWS.map((r) => (
                <tr key={r.label}>
                  <td className="px-5 py-3">{r.label}</td>
                  {PLANS.map((p) => {
                    const v = r.value(p);
                    return (
                      <td key={p.level} className={`px-3 py-3 text-center ${p.level === current.level ? "bg-fill" : ""}`}>
                        {v === true ? (
                          <Check className="mx-auto size-4" aria-label="Ingår" />
                        ) : v === false ? (
                          <Minus className="mx-auto size-4 text-muted" aria-label="Ingår inte" />
                        ) : (
                          v
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <p className="mt-6 text-sm text-muted">
        Frågor om planerna? <Link href="/foretag#fragor" className="font-semibold text-ink underline underline-offset-4">Vanliga frågor</Link>
      </p>
    </KontoShell>
  );
}

/** Vad en bättre plan ger jämfört med den nuvarande. */
function extras(from: Plan, to: Plan): string[] {
  const out: string[] = [];
  if (to.images > from.images) out.push(`${to.images} bilder i stället för ${from.images}`);
  if (to.description > from.description) out.push("längre beskrivning");
  if (to.campaign && !from.campaign) out.push("kampanjfält");
  if (to.featured && !from.featured) out.push("topplacering och Utvald-märke");
  if (to.stats && !from.stats) out.push("klickstatistik");
  if (to.video && !from.video) out.push("video på profilen");
  return out;
}
