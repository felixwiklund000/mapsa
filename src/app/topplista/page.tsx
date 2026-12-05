import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { TopListRow } from "@/components/top-list-row";
import { getCategory, sortCategorySlugs } from "@/lib/categories";
import { getTopList } from "@/lib/db/top-list";
import { MIN_RATINGS } from "@/lib/ratings";

export const metadata: Metadata = {
  title: "Topplistan – favoriterna i varje kategori | Mapsa",
  description: "De utövare i Karlskrona som fått bäst betyg av kunderna, per kategori.",
};

export default function TopListPage() {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <SiteHeader />
      <main className="page-container pt-10 pb-20 md:pt-20 md:pb-28">
        <div className="text-center">
          <span className="eyebrow">Topplistan</span>
          <h1 className="mx-auto mt-6 max-w-3xl text-hero font-medium text-balance">Favoriterna i varje kategori.</h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted">
            Rankat efter kundernas snittbetyg – inte efter vem som betalar. En utövare kommer med när den fått minst {MIN_RATINGS} bekräftade betyg.
          </p>
        </div>
        <Suspense fallback={<div className="mt-14 h-64 animate-pulse rounded-panel bg-fill" />}>
          <Lists />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

async function Lists() {
  await connection();
  const ranked = await getTopList();
  const groups = sortCategorySlugs(ranked.keys()).map((slug) => ({ c: getCategory(slug) ?? { slug, name: slug }, list: ranked.get(slug) ?? [] }));
  if (groups.length === 0) {
    return (
      <div className="mx-auto mt-14 max-w-xl rounded-panel bg-fill p-8 text-center">
        <p className="text-base font-medium">Inga betyg än.</p>
        <p className="mt-1 text-sm text-muted">Har du varit hos någon? Betygsätt dem på deras profil, så fylls listan på.</p>
        <Link href="/karta" className="btn-primary mt-6">
          Öppna kartan
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-14 grid gap-3 md:grid-cols-2">
      {groups.map(({ c, list }) => (
        <section key={c.slug} className="card p-4 sm:p-6" aria-labelledby={`top-${c.slug}`}>
          <h2 id={`top-${c.slug}`} className="px-2 text-base font-medium">
            {c.name}
          </h2>
          <ol className="mt-3 grid gap-1">
            {list.slice(0, 5).map((entry, i) => (
              <li key={entry.practitioner.id}>
                <TopListRow entry={entry} rank={i + 1} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
