import Link from "next/link";
import { LogOut } from "lucide-react";
import { MapsaLogo } from "./brand";

// Sidhuvud för de inloggade delarna (/admin och /konto): logga med etikett,
// menyn i en grå "pill" och logga ut till höger – samma stil som resten av sajten.

export type AppNavItem = { href: string; label: string; active: boolean; count?: number };

export function AppHeader({
  home,
  label,
  nav,
  email,
  logout,
  extra,
}: {
  home: string;
  label: string;
  nav: AppNavItem[];
  email: string;
  logout: () => Promise<void>;
  extra?: React.ReactNode;
}) {
  const links = nav.map((n) => (
    <Link
      key={n.href}
      href={n.href}
      aria-current={n.active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
        n.active ? "bg-canvas text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-ink/70 hover:text-ink"
      }`}
    >
      {n.label}
      {n.count ? <span className="rounded-full bg-accent px-1.5 text-sm leading-5 text-white">{n.count}</span> : null}
    </Link>
  ));
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="page-container flex h-[72px] items-center justify-between gap-4">
        <Link href={home} className="flex items-center gap-2.5" aria-label={`${label} – översikt`}>
          <MapsaLogo className="h-[20px]" />
          <span className="rounded-full border border-line px-2.5 py-0.5 text-sm font-medium text-muted">{label}</span>
        </Link>
        <nav aria-label={label} className="hidden items-center gap-1 rounded-full bg-fill p-1 xl:flex">
          {links}
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden max-w-[200px] truncate text-sm text-muted 2xl:inline" title={email}>
            {email}
          </span>
          {extra}
          <form action={logout}>
            <button type="submit" className="btn-secondary btn-sm" aria-label="Logga ut">
              <LogOut className="size-4" strokeWidth={2} aria-hidden />
              <span className="max-sm:hidden">Logga ut</span>
            </button>
          </form>
        </div>
      </div>
      <div className="page-container pb-3 xl:hidden">
        <nav aria-label={`${label} (mobil)`} className="scrollbar-none flex gap-1 overflow-x-auto rounded-full bg-fill p-1">
          {links}
        </nav>
      </div>
    </header>
  );
}

/** Sidrubrik och innehåll under sidhuvudet. */
export function AppMain({ title, intro, actions, children }: { title: string; intro?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="page-container pt-8 pb-20 md:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium">{title}</h1>
          {intro && <div className="mt-2 max-w-[65ch] text-base text-muted">{intro}</div>}
        </div>
        {actions}
      </div>
      <div className="mt-8">{children}</div>
    </main>
  );
}
