import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, ArrowUpRight, Map as MapIcon, MapPin } from "lucide-react";
import { MapsaMark } from "@/components/brand";
import { PricePill } from "@/components/price-pill";
import { formatPrice, lowestPrice } from "@/components/practitioner-row";
import { SearchBar, SearchBarPreview } from "@/components/search-bar";
import { SelectedCard } from "@/components/selected-card";
import { Logo } from "@/components/site-header";
import { SiteMenu } from "@/components/site-menu";
import { InterestGrid } from "@/components/start/interest-grid";
import { PlaceMap, type MapChip, type MapPin as Pin } from "@/components/start/place-map";
import { PlacePicker } from "@/components/start/place-picker";
import { Reveal } from "@/components/start/reveal";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { listPublishedPractitioners, type Practitioner } from "@/lib/db/practitioners";
import { INTERESTS } from "@/lib/interests";
import { DEFAULT_PLACE, PLACES, projectOnImage, type Place, type PlaceImage } from "@/lib/places";
import { toShellItem } from "@/lib/practitioner-item";
import { filterPractitioners } from "@/lib/search";
import { brandFonts } from "./foretag/fonts";

// Startsidan "Mapsa <ort>": meny, rubrik med ortväljare och sök, kartbilden
// över orten (tryck → kartan), "Jag letar efter …", ett mörkt block med vad
// Mapsa är och siffror, "Så funkar det", företag och sidfot.
// Orten styrs av lib/places.ts. Alla siffror och priser är riktiga.

const place = DEFAULT_PLACE;

export const metadata: Metadata = {
  title: `Mapsa ${place.name} – se vad det kostar innan du bokar`,
  description: `Frisörer, massörer, PT och fler i ${place.name} på en karta, med priset. Du bokar direkt hos utövaren.`,
};

const getAll = cache(async () => {
  await connection();
  return listPublishedPractitioners();
});

const container = "mx-auto w-full max-w-[1200px] px-4 sm:px-8";

export default function StartPage() {
  return (
    <div className={`${brandFonts} flex min-h-dvh flex-col bg-sand text-panel`}>
      <Header />

      <main className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className={`${container} pt-10 text-center sm:pt-16`}>
          <p className="inline-flex items-center gap-2 rounded-full bg-canvas/70 px-3.5 py-1.5 text-sm font-medium text-stone ring-1 ring-black/5">
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-flame/60 motion-reduce:hidden" />
              <span className="relative size-2 rounded-full bg-flame" />
            </span>
            Nu i {place.name} · fler orter snart
          </p>
          <h1 className="mt-6 font-serif text-[clamp(3.5rem,2rem+7vw,7.5rem)] leading-[0.9] tracking-[-0.03em]">
            <span className="block">Mapsa</span>
            <PlacePicker places={PLACES.map(({ slug, name, region, active }) => ({ slug, name, region, active }))} current={place.slug} />
          </h1>
          <p className="mx-auto mt-5 max-w-[40ch] text-lg text-stone sm:text-[19px]">
            Se vad det kostar innan du bokar. Frisörer, massörer, PT och fler – på en karta, med priset.
          </p>
          <div className="mx-auto mt-8 max-w-[560px]">
            <SearchBar />
          </div>
        </section>

        {/* ---------- Kartbilden ---------- */}
        <section aria-label={`Karta över ${place.name}`} className="mx-auto mt-10 w-full max-w-[1440px] px-2 sm:mt-14 sm:px-4">
          <Suspense fallback={<OverviewMap data={null} />}>
            <OverviewWithPins />
          </Suspense>
        </section>

        {/* ---------- Jag letar efter ---------- */}
        <Reveal as="section" className={`${container} pt-20 sm:pt-28`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Kategorier</Eyebrow>
              <h2 id="letar" className="mt-4 font-serif text-[clamp(2.25rem,1.5rem+3vw,3.75rem)] leading-[0.95] tracking-[-0.02em]">
                Jag letar efter …
              </h2>
            </div>
            <Link href="/karta" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-panel">
              Se allt på kartan
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <div className="mt-8">
            <Suspense fallback={<InterestGrid />}>
              <InterestsWithCounts />
            </Suspense>
          </div>
        </Reveal>

        {/* ---------- Mörkt block: vad Mapsa är + siffror ---------- */}
        <section className="mt-24 bg-panel text-white sm:mt-32">
          <Reveal className={`${container} py-20 text-center sm:py-28`}>
            <Eyebrow dark>Om Mapsa</Eyebrow>
            <p className="mx-auto mt-8 max-w-[24ch] font-serif text-[clamp(2rem,1.2rem+3.4vw,4rem)] leading-[1.02] tracking-[-0.015em] text-balance">
              Alla frisörer, massörer och PT i {place.name} på en karta – <span className="text-white/40">med priset synligt, så att du kan jämföra och boka direkt hos dem.</span>
            </p>
            <Suspense fallback={<Stats data={null} />}>
              <StatsWithData />
            </Suspense>
          </Reveal>
        </section>

        {/* ---------- Så funkar det ---------- */}
        <section id="sa-funkar-det" className={`${container} scroll-mt-24 pt-24 sm:pt-32`}>
          <Reveal className="text-center">
            <Eyebrow>Så funkar det</Eyebrow>
            <h2 className="mx-auto mt-4 max-w-[18ch] font-serif text-[clamp(2.25rem,1.5rem+3vw,3.75rem)] leading-[0.95] tracking-[-0.02em]">
              Från sökning till bokning på några sekunder
            </h2>
          </Reveal>
          <Suspense fallback={<Steps card={null} pills={[]} />}>
            <StepsWithData />
          </Suspense>
        </section>

        {/* ---------- För företag ---------- */}
        <Reveal as="section" className={`${container} py-24 sm:py-32`}>
          <div className="relative overflow-hidden rounded-[32px] bg-canvas p-6 ring-1 ring-black/5 sm:p-12">
            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div>
                <Eyebrow>För företag</Eyebrow>
                <h2 className="mt-4 font-serif text-[clamp(2rem,1.4rem+2.6vw,3.5rem)] leading-[0.98] tracking-[-0.02em]">
                  Driver du ett företag i {place.name}?
                </h2>
                <p className="mt-4 max-w-[46ch] text-lg text-stone">
                  Syns på kartan med dina priser, och låt kunderna boka direkt i systemet du redan har. Första månaden gratis.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/foretag#anmal" className="pressable inline-flex h-12 items-center gap-2 rounded-full bg-panel px-6 font-semibold text-white">
                    Lägg upp ditt företag <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link href="/konto/logga-in" className="pressable inline-flex h-12 items-center rounded-full bg-sand px-6 font-semibold text-panel ring-1 ring-black/5">
                    Logga in
                  </Link>
                </div>
              </div>
              <div aria-hidden className="relative mx-auto w-full max-w-[380px]">
                <div className="absolute -inset-6 rounded-[40px] bg-[radial-gradient(60%_60%_at_50%_40%,#ffd7c4_0%,transparent_70%)] opacity-70" />
                <div className="relative rotate-[-2deg] rounded-3xl bg-white p-5 shadow-[0_24px_60px_-28px_rgb(20_19_18/0.45)] ring-1 ring-black/5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f3e5ec] text-[#a8517e]">
                      <MapsaMark className="w-6" />
                    </span>
                    <div>
                      <p className="font-semibold">Ditt företag</p>
                      <p className="text-sm text-muted">Din kategori · {place.name}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-2xl bg-sand-light px-4 py-3">
                    <span className="text-sm text-stone">Din prislapp på kartan</span>
                    <PricePill label="fr. 250 kr" />
                  </div>
                  <div className="mt-3 flex h-11 items-center justify-center rounded-xl bg-ink text-sm font-semibold text-canvas">Boka ↗</div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </main>

      <Footer />
    </div>
  );
}

// ---------------------------------------------------------------------------

function Header() {
  return (
    <header className="sticky top-0 z-40 px-2 pt-[max(8px,env(safe-area-inset-top))] sm:px-4 sm:pt-4">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 rounded-full bg-canvas/80 pr-2 pl-5 shadow-[0_8px_30px_-18px_rgb(20_19_18/0.35)] ring-1 ring-black/5 backdrop-blur-xl sm:h-16 sm:pl-6">
        <Logo />
        <nav aria-label="Huvudmeny" className="hidden items-center gap-1 md:flex">
          {[
            { href: "/karta", label: "Kartan" },
            { href: "#sa-funkar-det", label: "Så funkar det" },
            { href: "/foretag", label: "För företag" },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3.5 py-2 text-sm font-medium text-stone transition-colors hover:bg-sand-light hover:text-panel">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <Link href="/konto/logga-in" className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-stone transition-colors hover:text-panel lg:inline-flex">
            Logga in
          </Link>
          <Link href="/karta" className="pressable hidden h-11 items-center gap-2 rounded-full bg-panel px-5 text-sm font-semibold text-white sm:inline-flex">
            <MapIcon className="size-4" strokeWidth={2.25} aria-hidden /> Öppna kartan
          </Link>
          <SiteMenu current="/" className="md:hidden" />
        </div>
      </div>
    </header>
  );
}

function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs tracking-[0.08em] uppercase ${
        dark ? "bg-white/10 text-white/80 ring-1 ring-white/10" : "bg-canvas text-stone ring-1 ring-black/5"
      }`}
    >
      <MapsaMark className={`w-3 ${dark ? "text-flame" : "text-flame"}`} />
      {children}
    </span>
  );
}

function Footer() {
  return (
    <footer className="border-t border-sand-deep">
      <div className={`${container} flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-sm text-stone">UF-företag · {place.name}</span>
        </div>
        <nav aria-label="Sidfot" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone">
          <Link href="/karta" className="hover:text-panel">Kartan</Link>
          <Link href="/foretag" className="hover:text-panel">För företag</Link>
          <Link href="/konto/logga-in" className="hover:text-panel">Logga in</Link>
          <Link href="/integritet" className="hover:text-panel">Integritetspolicy</Link>
        </nav>
      </div>
    </footer>
  );
}

// ---------------------------------------------------------------------------
// Kartbilden

type PinData = { key: string; lng: number; lat: number; price: number; category: string };

async function OverviewWithPins() {
  const all = await getAll();
  const pins = all
    .map((p) => ({ key: p.slug, lng: p.lng, lat: p.lat, price: lowestPrice(p), category: p.category as string }))
    .filter((p): p is PinData => p.price !== null);
  return <OverviewMap data={pins} />;
}

function OverviewMap({ data }: { data: PinData[] | null }) {
  const img = place.images!;
  const desktop = data ? layoutPins(place, img.desktop, data, 0.06, 0.04) : [];
  return (
    <PlaceMap
      placeName={place.name}
      desktop={img.desktop.src}
      mobile={img.mobile.src}
      pinsDesktop={desktop.map((d) => d.pin)}
      pinsMobile={data ? layoutPins(place, img.mobile, data, 0.2, 0.06).map((d) => d.pin) : []}
      chips={data ? chipsFor(desktop) : []}
      count={data ? data.length : null}
    />
  );
}

/**
 * Prislapparnas lägen på kartbilden. Lappar som skulle hamna på varandra
 * slås ihop till en lapp med antal (som klustren på kartan).
 */
function layoutPins(p: Place, img: PlaceImage, pins: PinData[], dx: number, dy: number) {
  const out: { pin: Pin; members: PinData[] }[] = [];
  for (const d of [...pins].sort((a, b) => a.price - b.price)) {
    const at = projectOnImage(p, img, d.lng, d.lat);
    if (at.x < 0.06 || at.x > 0.94 || at.y < 0.12 || at.y > 0.8) continue; // utanför bilden eller under listen nertill
    const near = out.find((o) => Math.abs(o.pin.x - at.x) < dx && Math.abs(o.pin.y - at.y) < dy);
    if (near) {
      near.members.push(d);
      near.pin.cluster = near.members.length;
    } else {
      out.push({ pin: { key: d.key, label: formatPrice(d.price), x: at.x, y: at.y }, members: [d] });
    }
  }
  return out;
}

/** Bubblor på dator: "Frisör · fr. 250 kr" som pekar på var de finns. */
function chipsFor(groups: { pin: Pin; members: PinData[] }[]): MapChip[] {
  const seen = new Set<string>();
  const items: { text: string; to: { x: number; y: number } }[] = [];
  for (const g of groups) {
    for (const m of g.members) {
      if (seen.has(m.category)) continue;
      seen.add(m.category);
      items.push({ text: `${getCategory(m.category)?.name ?? ""} · fr. ${formatPrice(m.price)}`, to: { x: g.pin.x, y: g.pin.y } });
    }
  }
  const slots: { x: number; y: number; side: "left" | "right" }[] = [
    { x: 0.08, y: 0.3, side: "left" },
    { x: 0.92, y: 0.36, side: "right" },
    { x: 0.1, y: 0.62, side: "left" },
    { x: 0.9, y: 0.66, side: "right" },
  ];
  return items.slice(0, slots.length).map((it, i) => ({ ...it, ...slots[i] }));
}

// ---------------------------------------------------------------------------
// Kategorier, siffror och "Så funkar det"

async function InterestsWithCounts() {
  const all = await getAll();
  const counts = Object.fromEntries(
    INTERESTS.map((i) => [i.key, filterPractitioners(all, "category" in i ? { q: "", categories: [i.category] } : { q: i.q, categories: [] }).length]),
  );
  return <InterestGrid counts={counts} />;
}

async function StatsWithData() {
  const all = await getAll();
  return <Stats data={{ count: all.length, categories: new Set(all.map((p) => p.category)).size }} />;
}

function Stats({ data }: { data: { count: number; categories: number } | null }) {
  const items = [
    { value: data ? String(data.count) : "–", label: `Utövare på kartan i ${place.name}` },
    { value: data ? `${data.categories} av ${CATEGORIES.length}` : "–", label: "Kategorier med utövare" },
    { value: "0 kr", label: "För dig som kund – du bokar direkt hos dem" },
  ];
  return (
    <dl className="mx-auto mt-16 grid max-w-[960px] gap-8 sm:grid-cols-3 sm:gap-0">
      {items.map((s, i) => (
        <div key={s.label} className={`flex flex-col items-center px-6 ${i > 0 ? "sm:border-l sm:border-white/15" : ""}`}>
          <dt className="order-2 mt-2 max-w-[24ch] text-sm text-white/60">{s.label}</dt>
          <dd className="order-1 font-serif text-[clamp(3rem,2.2rem+2.4vw,4.25rem)] leading-none tracking-[-0.02em]">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function StepsWithData() {
  const all = await getAll();
  const priced = all.filter((p) => lowestPrice(p) !== null).sort((a, b) => lowestPrice(a)! - lowestPrice(b)!);
  const first = priced[0];
  return <Steps card={first ? cardFor(first) : null} pills={priced.slice(0, 4).map((p) => formatPrice(lowestPrice(p)!))} />;
}

function cardFor(p: Practitioner) {
  const i = toShellItem(p);
  return { slug: i.slug, name: i.name, href: i.href, image: i.image, category: i.category, categoryName: i.categoryName, area: i.area, priceText: i.priceText, booking: i.booking, featured: i.featured };
}

function Steps({ card, pills }: { card: ReturnType<typeof cardFor> | null; pills: string[] }) {
  return (
    <ol className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
      <Step n={1} title="Sök eller välj kategori" text="Skriv vad du letar efter, eller tryck på en kategori.">
        <SearchBarPreview text="frisör" />
      </Step>
      <Step n={2} title="Jämför priserna på kartan" text="Varje prislapp visar vad det kostar – innan du bokar.">
        <div className="relative h-full min-h-[132px] overflow-hidden rounded-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element -- liten utsnitt av ortens kartbild */}
          <img src={place.images!.mobile.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-150 object-cover object-[50%_62%]" />
          <div className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-2 p-4">
            {(pills.length ? pills : ["250 kr", "300 kr", "600 kr"]).map((p, i) => (
              <PricePill key={i} label={p} active={i === 0} />
            ))}
          </div>
        </div>
      </Step>
      <Step n={3} title="Boka direkt hos dem" text="Du går vidare till deras egen bokning. Mapsa tar ingen avgift.">
        {card ? (
          <div inert className="rounded-2xl bg-canvas p-4 ring-1 ring-black/5">
            <SelectedCard item={card} />
          </div>
        ) : (
          <div className="flex h-[132px] items-center justify-center rounded-2xl bg-canvas text-sm text-muted ring-1 ring-black/5">
            <MapPin className="mr-2 size-4" aria-hidden /> Kortet med Boka
          </div>
        )}
      </Step>
    </ol>
  );
}

function Step({ n, title, text, children }: { n: number; title: string; text: string; children: React.ReactNode }) {
  return (
    <Reveal as="li" delay={(n - 1) * 120} className="flex min-w-0 flex-col rounded-[28px] bg-sand-light p-3 ring-1 ring-black/5">
      <div className="flex min-h-[172px] min-w-0 flex-1 flex-col justify-center overflow-hidden rounded-[22px] bg-sand p-4">{children}</div>
      <div className="flex items-start gap-3 px-3 pt-5 pb-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-panel font-mono text-xs text-white">{n}</span>
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-stone">{text}</p>
        </div>
        <ArrowUpRight className="ml-auto hidden size-4 shrink-0 text-stone/50" aria-hidden />
      </div>
    </Reveal>
  );
}
