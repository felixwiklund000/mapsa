import Link from "next/link";
import { LogOut } from "lucide-react";
import { MapsaLogo } from "../brand";
import { logoutKonto } from "@/app/konto/actions";

// Ramen runt företagens sidor: logga, flikar och logga ut.

export type KontoPage = "oversikt" | "redigera" | "prenumeration";

const NAV: { key: KontoPage; href: string; label: string }[] = [
  { key: "oversikt", href: "/konto", label: "Översikt" },
  { key: "redigera", href: "/konto/redigera", label: "Redigera profil" },
  { key: "prenumeration", href: "/konto/prenumeration", label: "Prenumeration" },
];

export function KontoShell({
  current,
  email,
  title,
  intro,
  children,
}: {
  current: KontoPage;
  email: string;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/konto" className="flex items-center gap-2" aria-label="Mitt företag – översikt">
            <MapsaLogo className="h-[20px]" />
            <span className="hidden rounded-md bg-fill px-1.5 py-0.5 text-[11px] font-semibold tracking-wide sm:inline">MITT FÖRETAG</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden max-w-[220px] truncate text-sm text-muted md:inline" title={email}>
              {email}
            </span>
            <form action={logoutKonto}>
              <button type="submit" className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted hover:bg-fill hover:text-ink">
                <LogOut className="size-4" strokeWidth={2} aria-hidden />
                Logga ut
              </button>
            </form>
          </div>
        </div>
        <nav aria-label="Mitt företag" className="scrollbar-none mx-auto flex max-w-[1040px] gap-1 overflow-x-auto px-3 pb-2 sm:px-5">
          {NAV.map((n) => (
            <Link
              key={n.key}
              href={n.href}
              aria-current={n.key === current ? "page" : undefined}
              className={`flex h-9 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${
                n.key === current ? "bg-ink text-canvas" : "text-ink hover:bg-fill"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-[1040px] px-4 pt-6 pb-16 sm:px-6 lg:pt-10">
        <h1 className="text-2xl font-bold tracking-tight lg:text-4xl">{title}</h1>
        {intro && <div className="mt-2 max-w-[65ch] text-muted">{intro}</div>}
        <div className="mt-6">{children}</div>
      </main>
    </>
  );
}

export function KontoSkeleton() {
  return (
    <div aria-busy="true" aria-label="Hämtar">
      <div className="h-[104px] border-b border-line bg-canvas" />
      <div className="mx-auto max-w-[1040px] px-4 pt-10 sm:px-6">
        <div className="h-9 w-64 animate-pulse rounded-lg bg-line" />
        <div className="mt-6 h-56 animate-pulse rounded-2xl bg-canvas" />
      </div>
    </div>
  );
}
