import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { HeroScene } from "@/components/start/hero-scene";
import { Favorites } from "@/components/start/favorites";
import { PLANS } from "@/lib/plans";

// Startsidan. Mål: förstå Mapsa på 5 sekunder, boka eller anmäla sig på en
// minut. Texterna bygger på docs/hemsida-brief.md och det sajten faktiskt gör –
// lägg inte till funktioner här som inte finns.

export const metadata: Metadata = {
  title: "Mapsa – se priset innan du bokar",
  description:
    "Frisörer, massörer, PT och fler i Karlskrona på en karta, med priset. Tryck på en prislapp och boka direkt hos dem.",
};

const SIGNUP = "/foretag#anmal";

const STEPS = [
  { title: "Sök det du letar efter.", text: "Skriv vad du vill boka, eller välj en kategori." },
  { title: "Se alla priser direkt.", text: "Varje företag står på kartan med sitt lägsta pris." },
  { title: "Boka där de redan tar bokningar.", text: "Tryck på Boka så kommer du till företagets egen bokning." },
];

const COMPANY_STEPS = [
  { title: "Fyll i anmälan.", text: "Namn, adress, pris och bokningslänk. Det tar två minuter." },
  { title: "Vi granskar den.", text: "Vi hör av oss inom 48 timmar." },
  { title: "Du syns på kartan.", text: "Du får en länk där du själv ändrar din profil." },
];

const FREE = PLANS[0];
const PAID = PLANS.slice(1);

const FAQ = [
  {
    q: "Kostar det något att boka via Mapsa?",
    a: "Nej. Du bokar direkt hos företaget, i deras egen bokning, och betalar där som vanligt.",
  },
  {
    q: "Är Mapsa ett bokningssystem?",
    a: "Nej. Vi länkar vidare till bokningen företaget redan har – Bokadirekt, Fresha, egen hemsida, telefon eller Instagram. Vi tar ingen provision.",
  },
  {
    q: "Var finns Mapsa?",
    a: "I Karlskrona. Ronneby, Karlshamn och Sölvesborg kommer snart.",
  },
  {
    q: "Vad kostar det för företag?",
    a: `Det är gratis att komma igång. Vill du synas mer finns ${PAID.map((p) => `${p.name} (${p.priceSek} kr/mån)`).join(", ")}.`,
  },
];

export default function StartPage() {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <SiteHeader />

      <main>
        {/* ---------- Hero ---------- */}
        <section className="page-container pt-10 text-center md:pt-20">
          <span className="eyebrow">Nu i Karlskrona</span>
          <h1 className="mx-auto mt-6 max-w-3xl text-hero font-medium text-balance">Se priset innan du bokar.</h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted">
            Frisörer, massörer, PT och fler på en karta, med priset. Tryck på en prislapp och boka direkt hos dem.
          </p>
          <div className="mx-auto mt-8 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link href="/karta" className="btn-primary">
              Öppna kartan
              <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden />
            </Link>
            <Link href={SIGNUP} className="btn-secondary">
              Anmäl ditt företag
            </Link>
          </div>
        </section>

        <div className="page-container mt-12 md:mt-16">
          <div className="overflow-hidden rounded-panel bg-fill">
            <div className="mx-auto aspect-[4/3] max-w-[780px]">
              <HeroScene />
            </div>
          </div>
        </div>

        {/* ---------- Så funkar det ---------- */}
        <section id="sa-funkar-det" className="page-container scroll-mt-20 py-20 md:py-28">
          <h2 className="text-2xl font-medium">Så funkar det</h2>
          <ol className="mt-10 grid gap-3 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Step key={s.title} n={i + 1} {...s} />
            ))}
          </ol>
        </section>

        {/* ---------- Favoriter (bäst betyg per kategori) ---------- */}
        <Suspense fallback={null}>
          <Favorites />
        </Suspense>

        {/* ---------- För företag ---------- */}
        <section id="foretag" className="page-container scroll-mt-20">
          <div className="grid gap-10 rounded-panel bg-fill p-6 md:grid-cols-2 md:gap-16 md:p-14">
            <div>
              <span className="eyebrow">För företag</span>
              <h2 className="mt-6 text-2xl font-medium">Syns på kartan med ditt pris.</h2>
              <p className="mt-4 max-w-md text-base text-muted">
                Kunderna i Karlskrona hittar dig och bokar i den bokning du redan har.
              </p>
              <ul className="mt-8 grid gap-3 text-base">
                {[...FREE.features.slice(0, 3), "Ingen provision"].map((f) => (
                  <li key={f} className="flex items-center gap-3">
                    <Check className="size-4 shrink-0 text-accent" strokeWidth={2.5} aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-base">
                <span className="font-medium">Gratis att komma igång.</span>{" "}
                <span className="text-muted">Vill du synas mer: {PAID.map((p) => `${p.name} ${p.priceSek} kr/mån`).join(" · ")}.</span>
              </p>
            </div>
            <div className="flex flex-col justify-center">
              <ol className="grid gap-3">
                {COMPANY_STEPS.map((s, i) => (
                  <li key={s.title} className="card flex gap-4 p-5">
                    <Num n={i + 1} />
                    <span>
                      <span className="block text-base font-medium">{s.title}</span>
                      <span className="mt-0.5 block text-sm text-muted">{s.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <Link href={SIGNUP} className="btn-primary mt-6 self-start max-sm:w-full">
                Anmäl ditt företag
                <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- Frågor ---------- */}
        <section id="fragor" className="page-container grid scroll-mt-20 gap-8 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:py-28">
          <h2 className="text-2xl font-medium">Frågor</h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="max-w-xl pb-5 text-base text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function Num({ n }: { n: number }) {
  return <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-medium text-white">{n}</span>;
}

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <li className="rounded-ui bg-fill p-6">
      <Num n={n} />
      <p className="mt-10 text-base font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </li>
  );
}
