import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Logo } from "@/components/site-header";
import { HeroScene } from "@/components/start/hero-scene";
import { PLANS } from "@/lib/plans";
import { CONTACT_EMAIL } from "@/lib/contact";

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
    <div className="min-h-dvh bg-m-bg text-m-ink">
      <header className="pt-[env(safe-area-inset-top)]">
        <div className="wrap flex h-16 items-center justify-between">
          <Logo />
          <nav aria-label="Huvudmeny" className="flex items-center gap-1 text-sm font-medium">
            <Link href="/karta" className="hidden rounded-ui px-3 py-2 hover:bg-m-surface sm:block">
              Kartan
            </Link>
            <a href="#foretag" className="rounded-ui px-3 py-2 hover:bg-m-surface">
              För företag
            </a>
          </nav>
        </div>
      </header>

      <main>
        {/* ---------- Hero ---------- */}
        <section className="wrap grid items-center gap-6 pt-6 pb-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-10 md:pt-10 md:pb-12">
          <div>
            <h1 className="text-hero font-semibold text-balance">Se priset innan du bokar.</h1>
            <p className="mt-4 max-w-md text-base text-m-muted md:mt-6">
              Frisörer, massörer, PT och fler i Karlskrona på en karta, med priset. Tryck på en prislapp och boka direkt hos
              dem.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row md:mt-8">
              <Link href="/karta" className="btn-main">
                Öppna kartan
                <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden />
              </Link>
              <Link href={SIGNUP} className="btn-alt">
                Anmäl ditt företag
              </Link>
            </div>
          </div>
          <div className="aspect-[4/3] w-full md:aspect-square">
            <HeroScene />
          </div>
        </section>

        {/* ---------- Så funkar det ---------- */}
        <section id="sa-funkar-det" className="wrap scroll-mt-8 pt-6 pb-16 md:pt-8 md:pb-24">
          <h2 className="text-2xl font-semibold">Så funkar det</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Step key={s.title} n={i + 1} {...s} />
            ))}
          </ol>
        </section>

        {/* ---------- För företag ---------- */}
        <section id="foretag" className="scroll-mt-8 bg-m-ink py-16 text-white md:py-24">
          <div className="wrap grid gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <h2 className="text-2xl font-semibold">Har du ett företag?</h2>
              <p className="mt-4 max-w-md text-base text-white/70">
                Syns på kartan med ditt pris, så att kunderna i Karlskrona hittar dig och bokar i den bokning du redan har.
              </p>
              <ul className="mt-8 grid gap-3 text-base">
                {[...FREE.features.slice(0, 3), "Ingen provision"].map((f) => (
                  <li key={f} className="flex items-center gap-3">
                    <span className="size-1.5 shrink-0 rounded-full bg-m-accent" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-base">
                <span className="font-semibold">Gratis att komma igång.</span>{" "}
                <span className="text-white/70">Vill du synas mer: {PAID.map((p) => `${p.name} ${p.priceSek} kr/mån`).join(" · ")}.</span>
              </p>
            </div>
            <div>
              <ol className="grid gap-3">
                {COMPANY_STEPS.map((s, i) => (
                  <li key={s.title} className="flex gap-4 rounded-ui border border-white/15 p-5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-m-ink">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-base font-semibold">{s.title}</span>
                      <span className="mt-1 block text-sm text-white/70">{s.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <Link href={SIGNUP} className="btn-main mt-6 w-full bg-m-accent sm:w-auto">
                Anmäl ditt företag
                <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- Frågor ---------- */}
        <section id="fragor" className="wrap grid scroll-mt-8 gap-8 py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:py-24">
          <h2 className="text-2xl font-semibold">Frågor</h2>
          <div className="divide-y divide-m-line border-y border-m-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-m-muted transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="max-w-xl pb-5 text-base text-m-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-m-line pb-[env(safe-area-inset-bottom)]">
        <div className="wrap flex flex-col gap-6 py-10 text-sm md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-2 text-m-muted">Mapsa UF är ett UF-företag från Karlskrona.</p>
          </div>
          <nav aria-label="Sidfot" className="flex flex-wrap gap-x-6 gap-y-2 text-m-muted">
            {CONTACT_EMAIL ? (
              <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-m-ink">
                {CONTACT_EMAIL}
              </a>
            ) : (
              <span>[kontaktmejl]</span>
            )}
            <Link href="/foretag" className="hover:text-m-ink">
              För företag
            </Link>
            <Link href="/konto" className="hover:text-m-ink">
              Logga in
            </Link>
            <Link href="/integritet" className="hover:text-m-ink">
              Integritetspolicy
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <li className="card p-6">
      <span className="flex size-7 items-center justify-center rounded-full bg-m-ink text-sm font-semibold text-white">{n}</span>
      <p className="mt-5 text-base font-semibold">{title}</p>
      <p className="mt-1 text-sm text-m-muted">{text}</p>
    </li>
  );
}
