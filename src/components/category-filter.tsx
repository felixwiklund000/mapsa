import Link from "next/link";
import { CATEGORIES, getCategory, sortCategorySlugs, type CategorySlug } from "@/lib/categories";
import { filtersToHref, toggleCategoryHref, type Filters } from "@/lib/search";

// Filter: bara kategorier (flerval) – kartan visar redan området. Chips 36 px, #F3F3F3, 14/600.
// Vald = svart. Scrollar i sidled på mobil (touch-pan-x låter bottenarket
// dras uppåt/nedåt även med fingret på knapparna).

const chip = "pressable inline-flex h-9 shrink-0 items-center rounded-ui px-3 text-sm font-medium whitespace-nowrap";
const off = "bg-fill text-ink hover:bg-line";
const on = "bg-ink text-canvas";

// available: kategorier som har minst en utövare – bara de visas (plus valda).
export function CategoryFilter({ filters, available }: { filters?: Filters; available?: CategorySlug[] }) {
  const selected = filters?.categories ?? [];
  const allHref = filters ? filtersToHref({ ...filters, categories: [] }) : "/karta";

  return (
    <nav aria-label="Filter">
      <ul className="scrollbar-none -mx-4 flex touch-pan-x gap-2 overflow-x-auto px-4 lg:-mx-8 lg:flex-wrap lg:px-8">
        <li>
          <Link
            href={allHref}
            scroll={false}
            aria-current={selected.length === 0 ? "true" : undefined}
            className={`${chip} ${selected.length === 0 ? on : off}`}
          >
            Alla
          </Link>
        </li>
        {shownCategories(available, selected).map((c) => {
          const active = selected.includes(c.slug);
          return (
            <li key={c.slug}>
              <Link
                href={filters ? toggleCategoryHref(filters, c.slug) : `/karta?kategori=${c.slug}`}
                scroll={false}
                aria-pressed={active}
                className={`${chip} ${active ? on : off}`}
              >
                {c.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// Fasta kategorier (de som har utövare) och egna kategorier som har utövare.
function shownCategories(available: CategorySlug[] | undefined, selected: CategorySlug[]) {
  const slugs = available ? sortCategorySlugs([...available, ...selected]) : CATEGORIES.map((c) => c.slug);
  return slugs.map((s) => getCategory(s)).filter((c) => c !== undefined);
}
