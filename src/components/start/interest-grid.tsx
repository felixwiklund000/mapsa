import Link from "next/link";
import { Activity, ArrowUpRight, Bone, Droplet, Dumbbell, Eye, Gem, Hand, Scissors, Waves, type LucideIcon } from "lucide-react";
import { INTERESTS, interestHref, type Interest } from "@/lib/interests";

// "Jag letar efter …": raka rutor med en tunn ikon och etikett i versaler.
// Svartvitt; rutan blir vit när man pekar på den.

export const INTEREST_ICONS: Record<Interest["icon"], LucideIcon> = {
  scissors: Scissors,
  dumbbell: Dumbbell,
  waves: Waves,
  hand: Hand,
  gem: Gem,
  eye: Eye,
  droplet: Droplet,
  activity: Activity,
  bone: Bone,
};

export function InterestGrid({ counts }: { counts?: Record<string, number> }) {
  return (
    <ul className="grid grid-cols-2 gap-px border border-black/10 bg-black/10 sm:grid-cols-3 lg:grid-cols-5">
      {INTERESTS.map((i, idx) => {
        const Icon = INTEREST_ICONS[i.icon];
        const n = counts?.[i.key];
        return (
          <li key={i.key}>
            <Link
              href={interestHref(i)}
              className="group relative flex aspect-[4/3] h-full flex-col justify-between bg-[#f3f2ee] p-4 transition-colors duration-200 hover:bg-white sm:aspect-square sm:p-5"
            >
              <span className="flex items-start justify-between">
                <span className="font-mono text-[11px] text-[#9a968d]">{String(idx + 1).padStart(2, "0")}</span>
                <ArrowUpRight className="size-4 text-ink opacity-0 transition-opacity group-hover:opacity-100" strokeWidth={2} aria-hidden />
              </span>
              <Icon className="size-8 text-ink transition-transform duration-300 group-hover:-translate-y-0.5" strokeWidth={1.25} aria-hidden />
              <span>
                <span className="block font-mono text-[13px] tracking-[0.12em] text-ink uppercase">{i.label}</span>
                {n !== undefined && <span className="mt-1 block font-mono text-[11px] text-[#6b675f]">{n > 0 ? `${n} på kartan` : "Snart fler"}</span>}
              </span>
            </Link>
          </li>
        );
      })}
      {/* Fyller ut sista raden (9 rutor i 2 eller 5 kolumner) */}
      <li aria-hidden className="bg-[#f3f2ee] sm:hidden lg:block" />
    </ul>
  );
}
