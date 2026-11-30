import Link from "next/link";
import { Activity, Bone, Droplet, Dumbbell, Eye, Gem, Hand, Scissors, Waves, type LucideIcon } from "lucide-react";
import { INTERESTS, interestHref, type Interest } from "@/lib/interests";

// "Jag letar efter …": rutor med ikon som öppnar kartan filtrerad.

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
    <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3 lg:grid-cols-9">
      {INTERESTS.map((i) => {
        const Icon = ICONS[i.icon];
        const n = counts?.[i.key];
        return (
          <li key={i.key}>
            <Link
              href={interestHref(i)}
              className="pressable flex aspect-square flex-col justify-between rounded-[22px] bg-white p-3 ring-1 ring-black/5 transition-shadow hover:shadow-[0_8px_24px_-12px_rgb(0_0_0/0.25)] sm:p-4"
            >
              <span className="flex size-11 items-center justify-center rounded-2xl sm:size-12" style={{ background: i.tone.bg, color: i.tone.fg }}>
                <Icon className="size-6" strokeWidth={1.9} aria-hidden />
              </span>
              <span>
                <span className="block text-[15px] leading-tight font-semibold text-panel">{i.label}</span>
                {n !== undefined && <span className="mt-0.5 block text-xs text-stone">{n > 0 ? `${n} st` : "Snart fler"}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
