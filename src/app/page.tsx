import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, LayoutGrid, Map as MapIcon, Search, User } from "lucide-react";
import { MapsaMark } from "@/components/brand";
import { PricePill } from "@/components/price-pill";
import { formatPrice, lowestPrice } from "@/components/practitioner-row";
import { SearchBarPreview } from "@/components/search-bar";
import { SelectedCard } from "@/components/selected-card";
import { SiteMenu } from "@/components/site-menu";
import { INTEREST_ICONS, InterestGrid } from "@/components/start/interest-grid";
import { PlaceMap, type MapPin as Pin } from "@/components/start/place-map";
import { PlacePicker } from "@/components/start/place-picker";
import { Reveal } from "@/components/start/reveal";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { listPublishedPractitioners, type Practitioner } from "@/lib/db/practitioners";
import { INTERESTS, interestHref } from "@/lib/interests";
import { DEFAULT_PLACE, PLACES, projectOnImage, type Place, type PlaceImage } from "@/lib/places";
import { toShellItem } from "@/lib/practitioner-item";
import { filterPractitioners } from "@/lib/search";
import { brandFonts } from "./foretag/fonts";

// Startsidan "Mapsa <ort>" – teknisk, lugn stil: prickrutnät, raka hörn,
// tunna linjer och etiketter i monospace. Överst en "panel": kartbilden över
// orten i mitten (tryck → kartan), siffror och ort till vänster, kategorier
// till höger och en prisskala nertill. Sedan kategorier, så funkar det, om
// Mapsa och företag. Alla siffror och priser är riktiga. Orten styrs av
// lib/places.ts.

const place = DEFAULT_PLACE;
const PLACE_LIST = PLACES.map(({ slug, name, region, active }) => ({ slug, name, region, active }));

export const metadata: Metadata = {
  title: `Mapsa ${place.name} – se vad det kostar innan du bokar`,
  description: `Frisörer, massörer, PT och fler i ${place.name} på en karta, med priset. Du bokar direkt hos utövaren.`,
};

const getAll = cache(async () => {
  await connection();
  return listPublishedPractitioners();
});

// Stilen samlad här
const label = "font-mono text-[11px] tracking-[0.14em] text-[#6b675f] uppercase";
const panel = "border border-black/10 bg-white";
const square = "flex size-12 shrink-0 items-center justify-center border border-black/10 bg-white text-ink transition-colors hover:bg-[#ecebe6]";
const frame = "mx-auto w-full max-w-[1320px] px-4 sm:px-8";
const dots = "bg-[radial-gradient(#cfccc4_1px,transparent_1px)] [background-size:22px_22px]";

export default function StartPage() {
  return (
    <div className={`${brandFonts} flex min-h-dvh flex-col bg-[#f3f2ee] text-ink ${dots}`}>
      <Header />
      <main className="flex-1">
        <Suspense fallback={<Dashboard data={null} />}>
          <DashboardWithData />
        </Suspense>

        {/* ---------- Kategorier ---------- */}
        <Reveal as="section" className={`${frame} pt-24 sm:pt-32`}>
          <SectionHead index="01" kicker="Kategorier" title="Jag letar efter …" id="kategorier" />
          <div className="mt-8">
            <Suspense fallback={<InterestGrid />}>
              <InterestsWithCounts />
            </Suspense>
          </div>
        </Reveal>

        {/* ---------- Så funkar det ---------- */}
        <section className={`${frame} pt-24 sm:pt-32`}>
          <Reveal>
            <SectionHead index="02" kicker="Så funkar det" title="Från sökning till bokning" id="sa-funkar-det" />
          </Reveal>
          <Suspense fallback={<Steps card={null} pills={[]} />}>
            <StepsWithData />
          </Suspense>
        </section>

        {/* ---------- Om Mapsa ---------- */}
        <section className="mt-24 bg-[#262523] text-white sm:mt-32">
          <Reveal className={`${frame} py-20 sm:py-28`}>
            <p className={`${label} text-white/50`}>03 — Om Mapsa</p>
            <p className="mt-8 max-w-[22ch] text-[clamp(2rem,1.3rem+3vw,3.75rem)] leading-[1.05] font-light tracking-[-0.03em]">
              Alla frisörer, massörer och PT i {place.name} på en karta – <span className="text-white/35">med priset synligt, så att du kan jämföra och boka direkt hos dem.</span>
            </p>
            <Suspense fallback={<Stats data={null} />}>
              <StatsWithData />
            </Suspense>
          </Reveal>
        </section>

        {/* ---------- För företag ---------- */}
        <Reveal as="section" className={`${frame} py-24 sm:py-32`}>
          <div className={`${panel} grid lg:grid-cols-[minmax(0,1fr)_420px]`}>
            <div className="p-6 sm:p-10">
              <p className={label}>04 — För företag</p>
              <h2 className="mt-6 max-w-[16ch] text-[clamp(1.875rem,1.3rem+2.2vw,3rem)] leading-[1.05] font-normal tracking-[-0.03em]">
                Driver du ett företag i {place.name}?
              </h2>
              <p className="mt-4 max-w-[46ch] text-[#6b675f]">
                Syns på kartan med dina priser och låt kunderna boka direkt i systemet du redan har. Första månaden gratis.
              </p>
            </div>
            <div className="flex flex-col border-t border-black/10 lg:border-t-0 lg:border-l">
              <Link href="/foretag#anmal" className="group flex flex-1 items-center justify-between gap-4 bg-[#262523] px-6 py-8 font-mono text-sm tracking-[0.14em] text-white uppercase sm:px-10">
                Lägg upp ditt företag
                <ArrowUpRight className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
              </Link>
              <Link href="/konto/logga-in" className="group flex items-center justify-between gap-4 px-6 py-6 font-mono text-sm tracking-[0.14em] uppercase transition-colors hover:bg-[#ecebe6] sm:px-10">
                Logga in på ditt företag
                <ArrowUpRight className="size-5" aria-hidden />
              </Link>
            </div>
          </div>
        </Reveal>
      </main>
      <Footer />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sidhuvud

function Header() {
  return (
    <header className={`${frame} grid grid-cols-[1fr_auto_1fr] items-center gap-3 pt-[max(16px,env(safe-area-inset-top))] sm:pt-6`}>
      <div className="flex items-center gap-2">
        <Link href="/" aria-label="Mapsa – startsidan" className="flex size-12 shrink-0 items-center justify-center bg-ink text-white">
          <MapsaMark className="w-6" />
        </Link>
        <Link href="/karta" aria-label="Kartan" className={`${square} max-sm:hidden`}>
          <MapIcon className="size-5" strokeWidth={1.5} aria-hidden />
        </Link>
        <Link href="#kategorier" aria-label="Kategorier" className={`${square} max-sm:hidden`}>
          <LayoutGrid className="size-5" strokeWidth={1.5} aria-hidden />
        </Link>
        <span className="max-lg:hidden">
          <PlacePicker places={PLACE_LIST} current={place.slug} thumb={place.images?.mobile.src} />
        </span>
      </div>

      <h1 className="flex flex-col items-center text-center">
        <span className="flex items-center gap-2.5 font-mono text-xl tracking-[0.32em] text-ink sm:text-2xl">
          <MapsaMark className="w-6 sm:w-7" />
          <span className="-mr-[0.32em]">MAPSA</span>
        </span>
        <span className="mt-1">
          <PlacePicker places={PLACE_LIST} current={place.slug} variant="text" />
        </span>
      </h1>

      <div className="flex items-center justify-end gap-2">
        <form action="/karta" method="get" role="search" className="flex h-12 items-center border border-black/10 bg-white max-md:hidden">
          <label className="flex h-full items-center gap-2 px-4">
            <span className="sr-only">Sök på tjänst, namn eller område</span>
            <input name="q" type="search" placeholder="Sök tjänst eller namn" className="w-44 bg-transparent font-mono text-sm outline-none placeholder:text-[#8f8b82] xl:w-56" />
          </label>
          <button type="submit" aria-label="Sök" className="flex h-full w-12 items-center justify-center border-l border-black/10 hover:bg-[#ecebe6]">
            <Search className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
        </form>
        <Link href="/konto/logga-in" aria-label="Logga in (företag)" className={`${square} max-sm:hidden`}>
          <User className="size-5" strokeWidth={1.5} aria-hidden />
        </Link>
        <SiteMenu current="/" className="sm:hidden" variant="square" />
      </div>
    </header>
  );
}

function SectionHead({ index, kicker, title, id }: { index: string; kicker: string; title: string; id: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-6">
      <div>
        <p className={label}>
          {index} — {kicker}
        </p>
        <h2 id={id} className="mt-4 scroll-mt-24 text-[clamp(2rem,1.4rem+2.4vw,3.25rem)] leading-none font-normal tracking-[-0.03em]">
          {title}
        </h2>
      </div>
      <Link href="/karta" className="group inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.14em] uppercase">
        Se allt på kartan <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
      </Link>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-black/10 bg-[#f3f2ee]">
      <div className={`${frame} flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between`}>
        <p className={label}>
          Mapsa UF · {place.name} · {place.region}
        </p>
        <nav aria-label="Sidfot" className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs tracking-[0.12em] uppercase">
          <Link href="/karta" className="hover:underline">Kartan</Link>
          <Link href="/foretag" className="hover:underline">För företag</Link>
          <Link href="/konto/logga-in" className="hover:underline">Logga in</Link>
          <Link href="/integritet" className="hover:underline">Integritet</Link>
        </nav>
      </div>
    </footer>
  );
}

// ---------------------------------------------------------------------------
// Panelen överst

type PinData = { key: string; lng: number; lat: number; price: number; category: string };
type DashData = {
  pins: PinData[];
  count: number;
  categories: number;
  byCategory: Record<string, number>;
  interestCounts: Record<string, number>;
  newest: { name: string; slug: string } | null;
};

async function DashboardWithData() {
  const all = await getAll();
  const pins = all
    .map((p) => ({ key: p.slug, lng: p.lng, lat: p.lat, price: lowestPrice(p), category: p.category as string }))
    .filter((p): p is PinData => p.price !== null);
  const byCategory: Record<string, number> = {};
  for (const p of all) byCategory[p.category] = (byCategory[p.category] ?? 0) + 1;
  const newest = [...all].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))[0];
  return (
    <Dashboard
      data={{
        pins,
        count: all.length,
        categories: Object.keys(byCategory).length,
        byCategory,
        interestCounts: countInterests(all),
        newest: newest ? { name: newest.name, slug: newest.slug } : null,
      }}
    />
  );
}

function Dashboard({ data }: { data: DashData | null }) {
  const img = place.images!;
  const prices = data?.pins.map((p) => p.price) ?? [];
  return (
    <section aria-label={`Mapsa ${place.name}`} className={`${frame} pt-6 sm:pt-10`}>
      <div className="grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)_320px] lg:grid-rows-[minmax(560px,1fr)_auto] lg:gap-x-6 lg:gap-y-4">
        {/* Kartan i mitten */}
        <div className="relative aspect-[4/5] sm:aspect-[16/11] lg:order-2 lg:aspect-auto">
          <PlaceMap
            placeName={place.name}
            desktop={img.desktop.src}
            mobile={img.mobile.src}
            pinsDesktop={data ? layoutPins(place, img.desktop, data.pins, 0.06, 0.04) : []}
            pinsMobile={data ? layoutPins(place, img.mobile, data.pins, 0.2, 0.06) : []}
          />
        </div>

        {/* Vänster: siffror och ort */}
        <div className="grid gap-3 sm:grid-cols-2 lg:order-1 lg:flex lg:flex-col lg:justify-center">
          <div className="bg-[#262523] p-6 text-white sm:p-7">
            <p className={`${label} text-white/55`}>Utövare på kartan</p>
            <p className="mt-3 flex items-baseline gap-1 leading-none font-light tracking-[-0.04em]">
              <span className="text-[88px]">{data ? data.count : "–"}</span>
              <span className="text-3xl text-white/70">st</span>
            </p>
            <p className="mt-3 font-mono text-[13px] text-white/60">
              {data ? `${data.categories} av ${CATEGORIES.length} kategorier` : " "} · {place.name.toLowerCase()}
            </p>
            <DotMatrix lit={data?.count ?? 0} />
          </div>
          <div className={`${panel} relative overflow-hidden p-6 max-sm:hidden sm:p-7`}>
            <p className={label}>Ort</p>
            <p className="mt-2 font-mono text-xl tracking-[0.16em] uppercase">{place.name}</p>
            <p className="mt-1 font-mono text-xs text-[#8f8b82]">
              {place.region} · {place.center!.lat.toFixed(2)}°N {place.center!.lng.toFixed(2)}°E
            </p>
            <MapsaMark className="pointer-events-none absolute top-5 right-5 w-10 text-black/10" />
          </div>
        </div>

        {/* Höger: kategorier och prisspann */}
        <div className="lg:order-3 lg:flex lg:flex-col lg:justify-center">
          <div className={`${panel} p-5 sm:p-6`}>
            <div className="flex items-center justify-between">
              <p className="text-[15px]">Kategori</p>
              <span className="size-3 rounded-full bg-flame" aria-hidden />
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2">
              {INTERESTS.slice(0, 4).map((i, idx) => {
                const Icon = INTEREST_ICONS[i.icon];
                const active = idx === 0;
                const n = data?.interestCounts[i.key];
                return (
                  <li key={i.key}>
                    <Link
                      href={interestHref(i)}
                      className={`flex aspect-square flex-col items-center justify-center gap-3 transition-colors ${
                        active ? "bg-ink text-white" : "bg-[#f3f2ee] text-ink hover:bg-[#e8e6e0]"
                      }`}
                    >
                      <Icon className="size-7" strokeWidth={1.25} aria-hidden />
                      <span className="font-mono text-[11px] tracking-[0.14em] uppercase">{i.label}</span>
                      {data && n !== undefined && <span className={`-mt-2 font-mono text-[10px] ${active ? "text-white/60" : "text-[#8f8b82]"}`}>{n} st</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 border-t border-black/10 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-[15px]">Prisspann</p>
                <p className="font-mono text-sm">{prices.length ? `${Math.min(...prices)}–${Math.max(...prices)} kr` : "–"}</p>
              </div>
              <RangeBar prices={prices} />
            </div>
          </div>
        </div>

        {/* Nertill: rubrik, prisskala och knapp */}
        <div className="flex flex-col justify-end gap-3 lg:order-4">
          <Link href="/karta" className="group inline-flex items-center gap-2 text-[26px] leading-tight tracking-[-0.02em] sm:text-[28px]">
            Se vad det kostar
            <ArrowUpRight className="size-6 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.75} aria-hidden />
          </Link>
          <div className="flex h-14 items-center justify-between gap-3 border border-black/15 bg-[#f3f2ee] px-5">
            <span className="min-w-0 truncate font-mono text-sm">{data?.newest ? data.newest.name : "Senast på kartan"}</span>
            <span className="shrink-0 font-mono text-[11px] tracking-[0.12em] text-flame uppercase">Ny</span>
          </div>
        </div>
        <div className="max-lg:hidden lg:order-5">
          <PriceRuler prices={prices} />
        </div>
        <Link
          href="/karta"
          className="group flex h-[72px] items-center justify-center gap-3 self-end bg-[#262523] font-mono text-[15px] tracking-[0.14em] text-white uppercase transition-colors hover:bg-ink lg:order-6"
        >
          Öppna kartan
          <ArrowUpRight className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

/** Punktmatris: en tänd prick per utövare på kartan. */
function DotMatrix({ lit }: { lit: number }) {
  const cols = 18;
  const rows = 4;
  return (
    <div aria-hidden className="mt-8 grid gap-[9px]" style={{ gridTemplateColumns: `repeat(${cols}, 4px)` }}>
      {Array.from({ length: cols * rows }, (_, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const order = col * rows + (rows - 1 - row); // fylls kolumn för kolumn nerifrån
        return <span key={i} className={`size-1 rounded-full ${order < lit ? "bg-white" : "bg-white/20"}`} />;
      })}
    </div>
  );
}

/** Stapel för prisspannet (0 → högsta pris avrundat uppåt). */
function RangeBar({ prices }: { prices: number[] }) {
  if (!prices.length) return <div className="mt-3 h-2 bg-[#ecebe6]" />;
  const top = Math.ceil(Math.max(...prices) / 100) * 100 || 100;
  const from = (Math.min(...prices) / top) * 100;
  const to = (Math.max(...prices) / top) * 100;
  return (
    <div className="relative mt-3 h-2 bg-[#ecebe6]" aria-hidden>
      <div className="absolute inset-y-0 bg-ink" style={{ left: `${from}%`, width: `${Math.max(2, to - from)}%` }} />
      <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 border-2 border-ink bg-white" style={{ left: `${from}%` }} />
      <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 border-2 border-ink bg-white" style={{ left: `${to}%` }} />
    </div>
  );
}

/** Prisskala med streck: ett orange streck för varje utövares lägsta pris. */
function PriceRuler({ prices }: { prices: number[] }) {
  const top = prices.length ? Math.ceil(Math.max(...prices) / 100) * 100 : 1000;
  const ticks = 60;
  const marks = new Set(prices.map((p) => Math.round((p / top) * ticks)));
  const min = prices.length ? Math.min(...prices) : null;
  return (
    <div className="flex h-full flex-col justify-end pb-1" role="img" aria-label={min !== null ? `Priser från ${min} kr till ${Math.max(...prices)} kr` : "Prisskala"}>
      <div className="flex h-10 items-end justify-between">
        {Array.from({ length: ticks + 1 }, (_, i) => (
          <span
            key={i}
            className={`w-px ${marks.has(i) ? "h-8 bg-flame" : i % 10 === 0 ? "h-5 bg-ink/60" : i % 5 === 0 ? "h-3.5 bg-ink/35" : "h-2.5 bg-ink/20"}`}
          />
        ))}
      </div>
      <div className="mt-3 flex justify-between font-mono text-sm text-[#6b675f]">
        <span>0 kr</span>
        <span className="text-ink">{min !== null ? `fr. ${min} kr` : ""}</span>
        <span>{top} kr</span>
      </div>
    </div>
  );
}

/**
 * Prislapparnas lägen på kartbilden. Lappar som skulle hamna på varandra
 * slås ihop till en lapp med antal (som klustren på kartan).
 */
function layoutPins(p: Place, img: PlaceImage, pins: PinData[], dx: number, dy: number): Pin[] {
  const out: { pin: Pin; n: number }[] = [];
  for (const d of [...pins].sort((a, b) => a.price - b.price)) {
    const at = projectOnImage(p, img, d.lng, d.lat);
    if (at.x < 0.18 || at.x > 0.82 || at.y < 0.16 || at.y > 0.8) continue; // bara inom sökarhörnen
    const near = out.find((o) => Math.abs(o.pin.x - at.x) < dx && Math.abs(o.pin.y - at.y) < dy);
    if (near) near.pin.cluster = ++near.n;
    else out.push({ pin: { key: d.key, label: formatPrice(d.price), x: at.x, y: at.y }, n: 1 });
  }
  return out.map((o) => o.pin);
}

// ---------------------------------------------------------------------------
// Kategorier, siffror och "Så funkar det"

function countInterests(all: Practitioner[]): Record<string, number> {
  return Object.fromEntries(
    INTERESTS.map((i) => [i.key, filterPractitioners(all, "category" in i ? { q: "", categories: [i.category] } : { q: i.q, categories: [] }).length]),
  );
}

async function InterestsWithCounts() {
  return <InterestGrid counts={countInterests(await getAll())} />;
}

async function StatsWithData() {
  const all = await getAll();
  return <Stats data={{ count: all.length, categories: new Set(all.map((p) => p.category)).size }} />;
}

function Stats({ data }: { data: { count: number; categories: number } | null }) {
  const items = [
    { k: "Utövare på kartan", v: data ? String(data.count) : "–" },
    { k: "Kategorier med utövare", v: data ? `${data.categories}/${CATEGORIES.length}` : "–" },
    { k: "Kostnad för dig som kund", v: "0 kr" },
  ];
  return (
    <dl className="mt-16 grid border-t border-white/15 sm:grid-cols-3">
      {items.map((s, i) => (
        <div key={s.k} className={`flex flex-col py-6 sm:px-6 ${i > 0 ? "border-t border-white/15 sm:border-t-0 sm:border-l" : "sm:pl-0"}`}>
          <dt className={`${label} order-2 mt-3 text-white/50`}>{s.k}</dt>
          <dd className="order-1 text-[clamp(3rem,2.2rem+2.4vw,4.5rem)] leading-none font-light tracking-[-0.04em]">{s.v}</dd>
        </div>
      ))}
    </dl>
  );
}

async function StepsWithData() {
  const all = await getAll();
  const priced = all.filter((p) => lowestPrice(p) !== null).sort((a, b) => lowestPrice(a)! - lowestPrice(b)!);
  return <Steps card={priced[0] ? cardFor(priced[0]) : null} pills={priced.slice(0, 4).map((p) => formatPrice(lowestPrice(p)!))} />;
}

function cardFor(p: Practitioner) {
  const i = toShellItem(p);
  return { slug: i.slug, name: i.name, href: i.href, image: i.image, category: i.category, categoryName: getCategory(p.category)?.name ?? "", area: i.area, priceText: i.priceText, booking: i.booking, featured: i.featured };
}

function Steps({ card, pills }: { card: ReturnType<typeof cardFor> | null; pills: string[] }) {
  return (
    <ol className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-px border border-black/10 bg-black/10 lg:grid-cols-3">
      <Step n="01" kicker="Sök" title="Sök eller välj kategori" text="Skriv vad du letar efter, eller tryck på en kategori.">
        <SearchBarPreview text="frisör" />
      </Step>
      <Step n="02" kicker="Jämför" title="Jämför priserna på kartan" text="Varje prislapp visar vad det kostar – innan du bokar.">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {(pills.length ? pills : ["250 kr", "300 kr", "600 kr"]).map((p, i) => (
            <PricePill key={i} label={p} active={i === 0} />
          ))}
        </div>
      </Step>
      <Step n="03" kicker="Boka" title="Boka direkt hos dem" text="Du går vidare till deras egen bokning. Mapsa tar ingen avgift.">
        {card && (
          <div inert className="w-full bg-white p-4 shadow-[0_12px_30px_-20px_rgb(0_0_0/0.35)]">
            <SelectedCard item={card} />
          </div>
        )}
      </Step>
    </ol>
  );
}

function Step({ n, kicker, title, text, children }: { n: string; kicker: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <Reveal as="li" delay={Number(n) * 100} className="flex min-w-0 flex-col bg-[#f3f2ee]">
      <div className={`flex min-h-[200px] min-w-0 items-center justify-center overflow-hidden border-b border-black/10 p-6 ${dots}`}>{children}</div>
      <div className="p-6">
        <p className={label}>
          {n} — {kicker}
        </p>
        <h3 className="mt-3 text-xl tracking-[-0.02em]">{title}</h3>
        <p className="mt-1.5 text-sm text-[#6b675f]">{text}</p>
      </div>
    </Reveal>
  );
}
