import Link from "next/link";
import { Photo } from "./photo";
import { RatingBadge } from "./rating/stars";
import { formatPrice, lowestPrice } from "./practitioner-row";
import type { Ranked } from "@/lib/ranking";

/** En rad i topplistan: placering, bild, namn, betyg och pris. */
export function TopListRow({ entry, rank }: { entry: Ranked; rank: number }) {
  const p = entry.practitioner;
  const price = lowestPrice(p);
  return (
    <Link href={`/utovare/${p.slug}`} className="flex items-center gap-4 rounded-ui p-2 transition-colors hover:bg-fill">
      <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-medium ${rank === 1 ? "bg-accent text-white" : "bg-fill text-ink"}`}>{rank}</span>
      <Photo src={p.images[0]?.path ?? null} alt={p.name} category={p.category} className="size-12 shrink-0 rounded-ui" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-medium">{p.name}</span>
        <RatingBadge rating={entry.rating} />
      </span>
      {price !== null && <span className="shrink-0 text-sm text-muted">fr. {formatPrice(price)}</span>}
    </Link>
  );
}
