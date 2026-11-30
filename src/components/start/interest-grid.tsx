import Link from "next/link";
import { Activity, ArrowUpRight, Bone, Droplet, Dumbbell, Eye, Gem, Hand, Scissors, Waves, type LucideIcon } from "lucide-react";
import { INTERESTS, interestHref, type Interest } from "@/lib/interests";

// "Jag letar efter …": rutor med ikon som öppnar kartan filtrerad.
// Samma ikonstil överallt: tunn linje (1.75) i en rund, färgad ruta.

const ICONS: Record<Interest["icon"], LucideIcon> = {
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
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {INTERESTS.map((i) => {
        const Icon = ICONS[i.icon];
        const n = counts?.[i.key];
        return (
          <li key={i.key}>
            <Link
              href={interestHref(i)}
              className="group relative flex h-full flex-col items-start gap-3 overflow-hidden rounded-3xl bg-canvas p-4 ring-1 ring-black/[0.06] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-20px_rgb(20_19_18/0.35)] sm:flex-row sm:items-center sm:gap-4 sm:p-5"
            >
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 sm:size-14"
                style={{ background: i.tone.bg, color: i.tone.fg }}
              >
                <Icon className="size-6" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-snug font-semibold text-panel sm:truncate sm:text-base">{i.label}</span>
                {n !== undefined && (
                  <span className="mt-0.5 block text-xs text-stone sm:text-sm">{n > 0 ? `${n} på kartan` : "Snart fler"}</span>
                )}
              </span>
              <ArrowUpRight
                className="hidden size-5 shrink-0 text-stone opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 sm:block"
                strokeWidth={2}
                aria-hidden
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
