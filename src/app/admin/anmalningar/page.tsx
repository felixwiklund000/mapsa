import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { AdminShell, Badge, Panel } from "@/components/admin/admin-shell";
import { ActionButton } from "@/components/admin/action-button";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { requireAdmin } from "@/lib/admin-auth";
import { getCategory } from "@/lib/categories";
import { adminStats, listApplications, type AdminApplication, type AppStatus } from "@/lib/db/admin";
import { approve, reject, removeApplication, reopen } from "../actions";

export const metadata: Metadata = { title: "Anmälningar" };

const TABS: { key: AppStatus | "alla"; label: string }[] = [
  { key: "ny", label: "Nya" },
  { key: "godkand", label: "Godkända" },
  { key: "nekad", label: "Nekade" },
  { key: "alla", label: "Alla" },
];

export default function ApplicationsPage(props: PageProps<"/admin/anmalningar">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Applications searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Applications({ searchParams }: { searchParams: PageProps<"/admin/anmalningar">["searchParams"] }) {
  const email = await requireAdmin();
  const params = await searchParams;
  const tab = TABS.find((t) => t.key === params.visa)?.key ?? "ny";
  const [stats, rows] = await Promise.all([adminStats(), listApplications(tab === "alla" ? undefined : tab)]);
  const counts: Record<string, number> = { ny: stats.nya, godkand: stats.godkanda, nekad: stats.nekade, alla: stats.nya + stats.godkanda + stats.nekade };

  return (
    <AdminShell current="anmalningar" email={email} newCount={stats.nya} title="Anmälningar">
      <nav aria-label="Filtrera" className="scrollbar-none -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "ny" ? "/admin/anmalningar" : `/admin/anmalningar?visa=${t.key}`}
            aria-current={t.key === tab ? "page" : undefined}
            className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium ${
              t.key === tab ? "bg-ink text-canvas" : "bg-canvas text-ink ring-1 ring-line hover:bg-fill"
            }`}
          >
            {t.label}
            <span className={t.key === tab ? "text-canvas/70" : "text-muted"}>{counts[t.key]}</span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <Panel>
          <p className="px-5 py-12 text-center text-muted">{tab === "ny" ? "Inga nya anmälningar att granska." : "Inga anmälningar här."}</p>
        </Panel>
      ) : (
        <ul className="space-y-3">
          {rows.map((a) => (
            <li key={a.id} className="rounded-ui border border-line bg-canvas p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-medium">{a.foretagsnamn}</h2>
                    {a.status === "ny" && <Badge tone="flame">Ny</Badge>}
                    {a.status === "godkand" && <Badge tone="green">Godkänd</Badge>}
                    {a.status === "nekad" && <Badge tone="red">Nekad</Badge>}
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    #{a.id} · {getCategory(a.kategori)?.name} · inkom {a.skapad.toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "medium", timeStyle: "short" })}
                    {a.kalla ? ` · via ${a.kalla}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-accent px-3 py-1 text-sm font-medium text-white">fr. {a.pris.toLocaleString("sv-SE")} kr</span>
              </div>

              <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <CompanyFormRows a={a} />
                <Row icon={<MapPin className="size-4" aria-hidden />} label="Adress">{a.adress}</Row>
                <Row label="Billigaste tjänst">{a.tjanst}</Row>
                <BookingRows a={a} />
                <Row icon={<Mail className="size-4" aria-hidden />} label="Kontakt">
                  {a.kontaktnamn} ·{" "}
                  <a href={`mailto:${a.mejl}`} className="underline underline-offset-2">
                    {a.mejl}
                  </a>
                </Row>
                {a.telefon && (
                  <Row icon={<Phone className="size-4" aria-hidden />} label="Telefon">
                    <a href={`tel:${a.telefon.replace(/[^\d+]/g, "")}`} className="underline underline-offset-2">
                      {a.telefon}
                    </a>
                  </Row>
                )}
              </dl>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                {a.status !== "godkand" && (
                  <form action={approve}>
                    <input type="hidden" name="id" value={a.id} />
                    <ActionButton variant="primary" confirm={`Godkänn ${a.foretagsnamn} och lägg upp företaget på kartan?`}>
                      Godkänn och lägg upp
                    </ActionButton>
                  </form>
                )}
                {a.status === "ny" && (
                  <form action={reject}>
                    <input type="hidden" name="id" value={a.id} />
                    <ActionButton>Neka</ActionButton>
                  </form>
                )}
                {a.status === "nekad" && (
                  <form action={reopen}>
                    <input type="hidden" name="id" value={a.id} />
                    <ActionButton>Ångra nekande</ActionButton>
                  </form>
                )}
                {a.practitioner_slug && (
                  <Link href={`/utovare/${a.practitioner_slug}`} className="btn-secondary btn-sm">
                    Visa profilen
                  </Link>
                )}
                <form action={removeApplication} className="ml-auto">
                  <input type="hidden" name="id" value={a.id} />
                  <ActionButton
                    variant="danger"
                    confirm={`Ta bort anmälan från ${a.foretagsnamn} för alltid?${a.practitioner_id ? " (Företaget ligger kvar på kartan – ta bort det under Företag.)" : ""}`}
                  >
                    Ta bort anmälan
                  </ActionButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}

const FORM_NAMES = { ab: "Aktiebolag (AB)", enskild: "Enskild firma", uf: "UF-företag" } as const;

// Företagsformen och uppgifterna som hör till den (saknas på äldre anmälningar).
function CompanyFormRows({ a }: { a: AdminApplication }) {
  if (!a.foretagsform) return null;
  if (a.foretagsform === "uf") {
    return (
      <>
        <Row label="Företagsform">{FORM_NAMES.uf}</Row>
        <Row label="UF-företag">{a.uf_namn}</Row>
        <Row label="Skola och ort">{a.skola_ort}</Row>
        <Row label="Läsår">{a.lasar}</Row>
        <Row label="Delägare">{a.delagare?.join(", ")}</Row>
        <Row label="Kontaktlärare">
          {a.larare_namn}
          {a.larare_mejl && (
            <>
              {" · "}
              <a href={`mailto:${a.larare_mejl}`} className="underline underline-offset-2">
                {a.larare_mejl}
              </a>
            </>
          )}
        </Row>
      </>
    );
  }
  return (
    <>
      <Row label="Företagsform">{FORM_NAMES[a.foretagsform]}</Row>
      <Row label="Org.nr">{a.orgnr}</Row>
      <Row label="Registrerat namn">{a.registrerat_namn}</Row>
      <Row label="F-skatt">{a.f_skatt === null ? "Inte angett" : a.f_skatt ? "Ja" : "Nej"}</Row>
    </>
  );
}

// Bokning: egen länk/telefon, eller Mapsas bokningssystem med status och betalning.
function BookingRows({ a }: { a: AdminApplication }) {
  if (a.bokningstyp === "mapsa") {
    return (
      <>
        <Row icon={<ExternalLink className="size-4" aria-hidden />} label="Bokning">
          Mapsas bokningssystem · {a.mapsa_bokning_status === "uppsatt" ? "sätts upp nu" : "sätts upp senare"}
        </Row>
        {a.betalningsmetod && (
          <Row label="Betalning">
            {a.betalningsmetod === "swish" ? "Swish" : a.betalningsmetod}
            {a.swishnummer ? ` · ${a.swishnummer}` : ""}
          </Row>
        )}
      </>
    );
  }
  const link = a.bokningslank ?? "";
  return (
    <Row icon={<ExternalLink className="size-4" aria-hidden />} label="Bokning">
      {/^https?:\/\//i.test(link) ? (
        <a href={link} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-2">
          {link}
        </a>
      ) : (
        <span className="break-all">{link || "–"}</span>
      )}
    </Row>
  );
}

function Row({ icon, label, children }: { icon?: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 gap-2">
      <dt className="flex shrink-0 items-center gap-1.5 text-muted">
        {icon}
        <span className={icon ? "sr-only" : ""}>{label}:</span>
      </dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
