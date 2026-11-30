import { Sparkles } from "lucide-react";

// "Utvald" – företag med planen Mellan eller VIP.
export function FeaturedBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fff1ea] px-2 py-0.5 text-xs font-semibold text-[#c2410c] ${className}`}>
      <Sparkles className="size-3" strokeWidth={2.5} aria-hidden />
      Utvald
    </span>
  );
}
