import { Sparkles } from "lucide-react";

// "Utvald" – företag med planen Mellan eller VIP.
export function FeaturedBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-sm font-medium text-accent-ink ${className}`}>
      <Sparkles className="size-3" strokeWidth={2.5} aria-hidden />
      Utvald
    </span>
  );
}
