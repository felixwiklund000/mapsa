import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { TopListRow } from "../top-list-row";
import { getCategory, sortCategorySlugs } from "@/lib/categories";
import { getTopList } from "@/lib/db/top-list";

// Startsidan: favoriten (etta på topplistan) i varje kategori. Visas inte alls
// förrän någon utövare har tillräckligt många betyg.
export async function Favorites() {
  await connection();
  const ranked = await getTopList();
  const top = sortCategorySlugs(ranked.keys()).map((slug) => ({ c: getCategory(slug) ?? { slug, name: slug }, first: ranked.get(slug)?.[0] })).filter((x) => x.first);
  if (top.length === 0) return null;
  return (
    <section id="favoriter" className="page-container scroll-mt-20 pb-20 md:pb-28">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-medium">Favoriterna</h2>
          <p className="mt-2 text-base text-muted">Bäst betyg i varje kategori – rankat av kunderna, inte av vem som betalar.</p>
        </div>
        <Link href="/topplista" className="btn-secondary btn-sm">
          Hela topplistan
          <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden />
        </Link>
      </div>
      <ul className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {top.map(({ c, first }) => (
          <li key={c.slug} className="card p-3">
            <p className="px-2 pt-1 pb-2 text-sm text-muted">{c.name}</p>
            <TopListRow entry={first!} rank={1} />
          </li>
        ))}
      </ul>
    </section>
  );
}
