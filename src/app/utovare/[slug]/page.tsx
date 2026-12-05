import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Check, Clock, Mail, MapPin, Phone, Tag, Trophy } from "lucide-react";
import { Photo } from "@/components/photo";
import { CategoryTile } from "@/components/category-icon";
import { RatingBadge } from "@/components/rating/stars";
import { RatingForm } from "@/components/rating/rating-form";
import { ratingSummaries } from "@/lib/db/ratings";
import { isFavorite, rankByCategory } from "@/lib/ranking";
import { FeaturedBadge } from "@/components/featured-badge";
import { getPlan } from "@/lib/plans";
import { formatPrice, lowestPrice } from "@/components/practitioner-row";
import { SiteHeader } from "@/components/site-header";
import { kommunFor } from "@/lib/areas";
import { getCategory } from "@/lib/categories";
import { getPublishedPractitionerBySlug, listPublishedPractitioners, type PractitionerImage } from "@/lib/db/practitioners";
import { isExternalUrl, isValidBookingUrl, toVideoEmbedUrl } from "@/lib/urls";
import { BookingButton } from "@/components/booking-button";

export async function generateMetadata(props: PageProps<"/utovare/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getPublishedPractitionerBySlug(slug);
  if (!p) return { title: "Utövaren hittades inte | Mapsa", robots: { index: false } };
  const category = getCategory(p.category);
  return {
    title: `${p.name} – ${category?.name ?? ""} i ${p.area} | Mapsa`,
    description:
      p.description?.slice(0, 155) ??
      `${p.name} i ${p.area}, ${kommunFor(p.area)}. Se tjänster, priser och boka direkt hos utövaren.`,
    robots: p.isTestData ? { index: false } : undefined,
  };
}

export default function PractitionerPage(props: PageProps<"/utovare/[slug]">) {
  return (
    <main className="flex-1">
      {/* Mobil: ingen header (bakåtknappen ligger överst). Desktop: header med logga. */}
      <SiteHeader className="hidden lg:block" />
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

// En kolumn, i den ordning man behöver: namn, kategori · område, pris och
// Boka högst upp – sedan tjänster, adress, öppettider och resten. Boka ligger
// i flödet (inte fast längst ner), så att den aldrig hamnar där kortets
// "Mer info" låg i vyn innan, och tar inte emot tryck de första 600 ms (tap-guard).
async function Profile({
  params,
  searchParams,
}: {
  params: PageProps<"/utovare/[slug]">["params"];
  searchParams: PageProps<"/utovare/[slug]">["searchParams"];
}) {
  await connection();
  const { slug } = await params;
  const [p, all, ratings, sp] = await Promise.all([getPublishedPractitionerBySlug(slug), listPublishedPractitioners(), ratingSummaries(), searchParams]);
  if (!p) notFound();
  const rating = ratings.get(p.id);
  const favorite = isFavorite(p, rankByCategory(all, ratings));
  const thanks = sp.betyg === "tack";

  const category = getCategory(p.category);
  const booking = isValidBookingUrl(p.bookingUrl)
    ? { href: p.bookingUrl, external: isExternalUrl(p.bookingUrl) }
    : null;
  const note = `Mapsa bokar inte åt dig. Du går vidare till ${genitive(p.name)} egen bokning.`;
  const videoUrl = p.level === "vip" ? p.videoUrl : null;
  const price = lowestPrice(p);

  return (
    <article className={`${CONTAINER} pb-16`}>
      <BackLink />

      <Gallery images={p.images} name={p.name} category={p.category} />

      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-2xl font-medium">{p.name}</h1>
        {getPlan(p.level).featured && <FeaturedBadge />}
      </div>
      <p className="mt-1 text-muted">
        {category?.name} · {p.area}
      </p>
      {(favorite || (rating && rating.count >= 3)) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <RatingBadge rating={rating} />
          {favorite && (
            <Link href="/topplista" className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-sm font-medium text-accent-ink">
              <Trophy className="size-3.5" strokeWidth={2} aria-hidden />
              Favorit inom {category?.name.toLowerCase()}
            </Link>
          )}
        </div>
      )}
      {price !== null && <p className="mt-3 text-base font-medium">fr. {formatPrice(price)}</p>}

      {booking ? (
        <div className="mt-5">
          <BookingButton
            slug={p.slug}
            href={booking.href}
            external={booking.external}
            label="Boka"
            className="tap-guard w-full sm:inline-flex sm:w-auto sm:min-w-64 sm:px-10"
          />
          <p className="mt-2 text-sm text-muted">{note}</p>
        </div>
      ) : (
        <p className="mt-5 text-sm text-muted">Bokningslänk saknas. Kontakta utövaren direkt.</p>
      )}

      <section className="mt-10" aria-labelledby="tjanster">
        <h2 id="tjanster" className="text-base font-medium">
          Tjänster
        </h2>
        {p.services.length === 0 ? (
          <p className="mt-2 text-muted">Inga tjänster upplagda än.</p>
        ) : (
          <ul className="card mt-3 divide-y divide-line px-4">
            {p.services.map((s) => (
              <li key={s.id} className="flex min-h-16 items-center justify-between gap-4 py-2">
                <div className="min-w-0">
                  <p className="font-medium">{s.name}</p>
                  {s.durationMin && <p className="text-sm text-muted">{s.durationMin} min</p>}
                </div>
                <p className="shrink-0 font-medium">{formatPrice(s.priceSek)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ul className="mt-8 border-t border-line pt-2">
        <InfoRow icon={<MapPin className="size-5" aria-hidden />} label="Adress">
          {/* Lägg till kommunen bara om adressen inte redan innehåller den. */}
          {(() => {
            const base = p.address ?? p.area;
            const kommun = kommunFor(p.area);
            return base.toLowerCase().includes(kommun.toLowerCase()) ? base : `${base}, ${kommun}`;
          })()}
        </InfoRow>
        {p.openingHours && (
          <InfoRow icon={<Clock className="size-5" aria-hidden />} label="Öppettider">
            {p.openingHours}
          </InfoRow>
        )}
        {p.phone && (
          <InfoRow icon={<Phone className="size-5" aria-hidden />} label="Telefon">
            <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="underline-offset-4 hover:underline">
              {p.phone}
            </a>
          </InfoRow>
        )}
        {p.email && (
          <InfoRow icon={<Mail className="size-5" aria-hidden />} label="E-post">
            <a href={`mailto:${p.email}`} className="underline-offset-4 hover:underline">
              {p.email}
            </a>
          </InfoRow>
        )}
        {p.campaign && p.level !== "grundlistning" && (
          <InfoRow icon={<Tag className="size-5" aria-hidden />} label="Erbjudande">
            {p.campaign}
          </InfoRow>
        )}
      </ul>

      {p.description && (
        <section className="mt-8" aria-labelledby="om">
          <h2 id="om" className="text-base font-medium">
            Om {p.name}
          </h2>
          <p className="mt-2 max-w-[65ch] whitespace-pre-line">{p.description}</p>
        </section>
      )}

      {videoUrl && (
        <section className="mt-8" aria-labelledby="video">
          <h2 id="video" className="text-base font-medium">
            Video
          </h2>
          {toVideoEmbedUrl(videoUrl) ? (
            <iframe
              src={toVideoEmbedUrl(videoUrl)!}
              title={`Video från ${p.name}`}
              className="mt-4 aspect-video w-full rounded-ui"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          ) : (
            <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block underline">
              Se video från {p.name}
            </a>
          )}
        </section>
      )}
      {/* Stjärnbetyg */}
      <section id="betyg" className="mt-10 scroll-mt-6 rounded-panel bg-fill p-6 sm:p-8" aria-label="Betygsätt">
        {thanks ? (
          <p className="flex items-center gap-3 text-base font-medium" role="status">
            <span className="flex size-8 items-center justify-center rounded-full bg-ink text-white">
              <Check className="size-4" strokeWidth={2.5} aria-hidden />
            </span>
            Tack! Ditt betyg är bekräftat.
          </p>
        ) : (
          <RatingForm slug={p.slug} name={p.name} />
        )}
      </section>
    </article>
  );
}

// Galleri: en stor bild och upp till två små bredvid (dator), resten i en rad
// att svepa i. Utan bilder: kategorins ikon på grå yta – aldrig tomt och vitt.
function Gallery({ images, name, category }: { images: PractitionerImage[]; name: string; category: string }) {
  if (images.length === 0) {
    return <CategoryTile category={category} label={name} className="mt-2 aspect-[16/7] w-full rounded-panel" />;
  }
  const [first, ...rest] = images;
  const side = rest.slice(0, 2);
  const more = rest.slice(2);
  return (
    <div className="mt-2">
      <div className={`grid gap-2 ${side.length ? "sm:grid-cols-3 sm:grid-rows-2" : ""}`}>
        <a href={first.path} target="_blank" rel="noopener" className={`block overflow-hidden rounded-ui ${side.length ? "sm:col-span-2 sm:row-span-2" : ""}`}>
          <Photo src={first.path} alt={name} category={category} eager className="aspect-[4/3] h-full w-full rounded-ui transition-transform hover:scale-[1.02] sm:aspect-auto sm:min-h-[320px]" />
        </a>
        {side.map((img, i) => (
          <a key={img.id} href={img.path} target="_blank" rel="noopener" className="hidden overflow-hidden rounded-ui sm:block">
            <Photo src={img.path} alt={`${name}, bild ${i + 2}`} category={category} className="h-full w-full rounded-ui transition-transform hover:scale-[1.02]" />
          </a>
        ))}
      </div>
      {/* Mobil: alla övriga bilder i en rad. Dator: bara de som inte får plats ovan. */}
      {rest.length > 0 && (
        <ul className={`scrollbar-none -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0 ${more.length ? "" : "sm:hidden"}`} aria-label="Fler bilder">
          {rest.map((img, i) => (
            <li key={img.id} className={`shrink-0 ${i < side.length ? "sm:hidden" : ""}`}>
              <a href={img.path} target="_blank" rel="noopener" className="block">
                <Photo src={img.path} alt={`${name}, bild ${i + 2}`} category={category} className="h-28 w-40 rounded-ui sm:h-32 sm:w-48" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const CONTAINER = "page-container max-w-[752px] pt-[max(12px,env(safe-area-inset-top))] lg:pt-6";

function BackLink() {
  return (
    <Link href="/karta" aria-label="Alla utövare" className="pressable -ml-1.5 flex size-11 items-center justify-center">
      <span className="flex size-10 items-center justify-center rounded-ui border border-line bg-canvas text-ink">
        <ArrowLeft className="size-5" strokeWidth={2} aria-hidden />
      </span>
    </Link>
  );
}

function InfoRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <li className="flex min-h-14 items-center gap-4 py-2">
      <span className="shrink-0">{icon}</span>
      <div className="min-w-0 break-words">
        <span className="sr-only">{label}: </span>
        {children}
      </div>
    </li>
  );
}

// Skelett utan bildruta: bakåtknapp, namn, kategori, pris och knappen.
function ProfileSkeleton() {
  return (
    <div className={CONTAINER} aria-busy="true" aria-label="Hämtar profil">
      <div className="size-11" />
      <div className="mt-3 h-8 w-2/3 animate-pulse rounded-ui bg-fill" />
      <div className="mt-2 h-4 w-1/3 animate-pulse rounded-ui bg-fill" />
      <div className="mt-4 h-5 w-24 animate-pulse rounded-ui bg-fill" />
      <div className="mt-5 h-[52px] w-full animate-pulse rounded-ui bg-fill sm:w-64" />
    </div>
  );
}

/** Svensk genitiv: "Saxen & Spegeln" -> "Saxen & Spegelns", "Glöd Hus" -> "Glöd Hus". */
function genitive(name: string): string {
  return /[sxz]$/i.test(name.trim()) ? name.trim() : `${name.trim()}s`;
}
