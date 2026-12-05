import { Star } from "lucide-react";
import { formatRating, MIN_RATINGS, type RatingSummary } from "@/lib/ratings";

/** "★ 4,6 · 12 betyg" – visas bara när det finns tillräckligt många betyg. */
export function RatingBadge({ rating, className = "" }: { rating?: RatingSummary; className?: string }) {
  if (!rating || rating.count < MIN_RATINGS) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-sm ${className}`} aria-label={`Snittbetyg ${formatRating(rating.avg)} av 5, ${rating.count} betyg`}>
      <Star className="size-4 fill-accent text-accent" strokeWidth={1.5} aria-hidden />
      <span className="font-medium">{formatRating(rating.avg)}</span>
      <span className="text-muted">· {rating.count} betyg</span>
    </span>
  );
}
