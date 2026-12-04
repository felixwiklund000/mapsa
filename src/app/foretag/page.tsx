import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { StickyCta } from "@/components/landing/sticky-cta";
import { SignupSection } from "@/components/signup/signup-section";
import { PLANS } from "@/lib/plans";

// /foretag – för företagare (docs/hemsida-brief.md, avsnitt 5):
//   Hero, kundens väg i tre scener, anmälan, pris och frågor.
// En enda primär knapp: "Anmäl ditt företag". Hitta inte på nytt innehåll här.

export const metadata: Metadata = {
  title: "Mapsa för företag – syns på kartan i Karlskrona",
  description:
    "Mapsa visar utövare i Karlskrona på en karta, med priset, så kunden ser direkt vad det kostar och bokar hos dig. Gratis att komma igång.",
};

const PAID = PLANS.slice(1);

const FAQ = [
  {
    q: "Är Mapsa ett bokningssystem?",
    a: "Nej. Vi länkar vidare till bokningen du redan har – Bokadirekt, Fresha, egen hemsida, telefon eller Instagram. Vi tar ingen provision.",
  },
  {
    q: "Vad kostar det?",
    a: `Det är gratis att komma igång. Vill du synas mer finns ${PAID.map((p) => `${p.name} (${p.priceSek} kr/mån)`).join(", ")}.`,
  },
  {
    q: "Hur tar jag bort min profil?",
    a: "Hör av dig till oss, så tar vi bort profilen och dina uppgifter. Läs mer i integritetspolicyn.",
  },
  {
    q: "Vilka kan vara med?",
    a: "Frisörer, massörer, PT:er, naprapater, kiropraktorer och skönhet/hud i Karlskrona.",
  },
];

export default function ForetagPage() {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <SiteHeader cta="anmal" />

      <main>
        {/* ---------- Hero ---------- */}
        <section className="page-container pt-10 text-center md:pt-20">
          <span className="eyebrow">För företag</span>
          <h1 className="mx-auto mt-6 max-w-3xl text-hero font-medium text-balance">Din nästa kund letar efter dig just nu.</h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted">
            Mapsa visar utövare i Karlskrona på en karta, med priset, så kunden ser direkt vad det kostar och bokar hos dig.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3">
            <a id="akt-1-knapp" href="#anmal" className="btn-primary max-sm:w-full max-sm:max-w-sm">
              Anmäl ditt företag
              <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden />
            </a>
            <span className="text-sm text-muted">Gratis att komma igång. Det tar två minuter.</span>
          </div>
        </section>

        {/* ---------- Kundens väg, tre scener ---------- */}
        <section id="sa-funkar-det" className="page-container scroll-mt-20 pt-16 md:pt-24">
          <ol className="grid gap-3 lg:grid-cols-3">
            <Scene n={1} text="Hon söker ”frisör” i Karlskrona.">
              <SceneSearch />
            </Scene>
            <Scene n={2} text="Hon ser alla frisörer, med priserna.">
              <SceneMap />
            </Scene>
            <Scene n={3} text="Hon bokar hos dig, i systemet du redan har." sub="Bokadirekt, Fresha, egen hemsida, telefon eller Instagram. 0 % provision.">
              <SceneBook />
            </Scene>
          </ol>
        </section>

        {/* ---------- Anmälan ---------- */}
        <section id="anmal" className="page-container scroll-mt-20 py-20 md:py-28">
          <div className="text-center">
            <span className="eyebrow">Anmälan</span>
            <h2 className="mt-6 text-2xl font-medium">Anmäl ditt företag.</h2>
            <p className="mt-2 text-base text-muted">Det tar två minuter. Vi granskar och hör av oss inom 48 timmar.</p>
          </div>
          <div className="mt-10 md:mt-14">
            <SignupSection />
          </div>
        </section>

        {/* ---------- Frågor ---------- */}
        <section id="fragor" className="page-container grid scroll-mt-20 gap-8 pb-20 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:pb-28">
          <h2 className="text-2xl font-medium">Frågor</h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="max-w-xl pb-5 text-base text-muted">
                  {f.a}
                  {f.q.startsWith("Hur tar jag bort") && (
                    <>
                      {" "}
                      <Link href="/integritet" className="font-medium text-ink underline underline-offset-4">
                        Integritetspolicy
                      </Link>
                    </>
                  )}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <div className="pb-[88px] lg:pb-0">
        <SiteFooter />
      </div>
      <StickyCta />
    </div>
  );
}

// ---------- Akt 2: scenerna ----------

function Scene({ n, text, sub, children }: { n: number; text: string; sub?: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col rounded-panel bg-fill p-3">
      <div className="relative h-56 overflow-hidden rounded-ui bg-canvas sm:h-64" aria-hidden="true">
        {children}
      </div>
      <div className="p-4 pt-5">
        <span className="flex size-7 items-center justify-center rounded-full bg-ink text-sm font-medium text-white">{n}</span>
        <p className="mt-4 text-base font-medium">{text}</p>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
    </li>
  );
}

function SceneSearch() {
  return (
    <div className="absolute inset-0 flex items-center justify-center px-6">
      <div className="flex h-14 w-full max-w-xs items-center gap-3 rounded-ui bg-canvas px-5 shadow-float">
        <Search className="size-5 shrink-0" strokeWidth={2} />
        <span className="text-base">
          frisör
          <span className="scene-caret ml-0.5 inline-block h-5 w-[2px] translate-y-[3px] bg-ink" />
        </span>
      </div>
    </div>
  );
}

// Samma prislappar som på kartan (.mapsa-pin). Priserna är exempel.
function SceneMap() {
  const pills = [
    { left: "22%", top: "30%", label: "300 kr" },
    { left: "56%", top: "52%", label: "250 kr", active: true },
    { left: "78%", top: "24%", label: "400 kr" },
    { left: "34%", top: "76%", label: "600 kr" },
  ];
  return (
    <div className="absolute inset-0 bg-fill">
      <div className="absolute top-0 -right-10 h-full w-[28%] -skew-x-12 bg-line" />
      <div className="absolute top-[42%] left-0 h-3 w-full bg-canvas" />
      <div className="absolute top-0 left-[44%] h-full w-3 bg-canvas" />
      {pills.map((p) => (
        <span
          key={p.label}
          className={`mapsa-pin absolute -translate-x-1/2 -translate-y-1/2 ${p.active ? "is-active" : ""}`}
          style={{ left: p.left, top: p.top }}
        >
          {p.label}
        </span>
      ))}
    </div>
  );
}

function SceneBook() {
  return (
    <div className="absolute inset-0 flex items-center justify-center px-6">
      <div className="card w-full max-w-xs p-5 shadow-float">
        <p className="text-sm text-muted">Frisör · Trossö</p>
        <p className="mt-1 text-base font-medium">Din salong</p>
        <p className="text-sm text-muted">fr. 250 kr · Klippning</p>
        <span className="btn-primary mt-4 w-full">Boka</span>
      </div>
    </div>
  );
}
