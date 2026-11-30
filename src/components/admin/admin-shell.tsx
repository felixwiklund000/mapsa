import Link from "next/link";
import {
  BarChart3,
  CreditCard,
  FileSpreadsheet,
  Inbox,
  LayoutDashboard,
  LogOut,
  Settings,
  Store,
  type LucideIcon,
} from "lucide-react";
import { MapsaLogo } from "../brand";
import { logout } from "@/app/admin/actions";

// Ramen runt alla adminsidor: meny till vänster (dator) eller överst (mobil).

export type AdminPage = "oversikt" | "anmalningar" | "foretag" | "prenumerationer" | "statistik" | "installningar";

const NAV: { key: AdminPage; href: string; label: string; icon: LucideIcon }[] = [
  { key: "oversikt", href: "/admin", label: "Översikt", icon: LayoutDashboard },
  { key: "anmalningar", href: "/admin/anmalningar", label: "Anmälningar", icon: Inbox },
  { key: "foretag", href: "/admin/foretag", label: "Företag", icon: Store },
  { key: "prenumerationer", href: "/admin/prenumerationer", label: "Prenumerationer", icon: CreditCard },
  { key: "statistik", href: "/admin/statistik", label: "Statistik", icon: BarChart3 },
  { key: "installningar", href: "/admin/installningar", label: "Inställningar", icon: Settings },
];

export function AdminShell({
  current,
  email,
  newCount = 0,
  title,
  actions,
  children,
}: {
  current: AdminPage;
  email: string;
  newCount?: number;
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* Meny */}
      <aside className="sticky top-0 z-30 border-b border-line bg-canvas lg:h-dvh lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3 lg:px-5 lg:pt-6 lg:pb-6">
          <Link href="/admin" className="flex items-center gap-2" aria-label="Mapsa admin – översikt">
            <MapsaLogo className="h-[20px]" />
            <span className="rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-canvas">ADMIN</span>
          </Link>
          <form action={logout} className="lg:hidden">
            <button type="submit" className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-fill" aria-label="Logga ut">
              <LogOut className="size-5" strokeWidth={2} aria-hidden />
            </button>
          </form>
        </div>
        <nav aria-label="Admin" className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-0">
          {NAV.map((item) => {
            const active = item.key === current;
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? "bg-ink text-canvas" : "text-ink hover:bg-fill"
                }`}
              >
                <Icon className="size-[18px]" strokeWidth={2} aria-hidden />
                {item.label}
                {item.key === "anmalningar" && newCount > 0 && (
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-xs font-semibold ${active ? "bg-canvas text-ink" : "bg-flame text-white"}`}
                  >
                    {newCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="absolute inset-x-0 bottom-0 hidden border-t border-line p-4 lg:block">
          <a
            href="/admin/anmalningar.xlsx"
            className="mb-3 flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium text-ink hover:bg-fill"
          >
            <FileSpreadsheet className="size-[18px]" strokeWidth={2} aria-hidden />
            Ladda ner Excel
          </a>
          <p className="truncate px-2 text-xs text-muted" title={email}>
            {email}
          </p>
          <form action={logout}>
            <button type="submit" className="mt-1 flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium text-muted hover:bg-fill hover:text-ink">
              <LogOut className="size-4" strokeWidth={2} aria-hidden />
              Logga ut
            </button>
          </form>
        </div>
      </aside>

      {/* Innehåll */}
      <main className="min-w-0 px-4 pt-6 pb-16 sm:px-8 lg:px-10 lg:pt-8">
        <div className="mx-auto max-w-[1120px]">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight lg:text-4xl">{title}</h1>
            {actions}
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}

/** Vit ruta för innehåll. */
export function Panel({ title, description, action, children, className = "" }: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-canvas ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Siffra med rubrik (översikten). */
export function Stat({ label, value, hint, href, tone = "plain" }: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  tone?: "plain" | "flame";
}) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 text-4xl font-bold tracking-tight ${tone === "flame" ? "text-flame" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  const cls = "block rounded-2xl border border-line bg-canvas p-5";
  return href ? (
    <Link href={href} className={`${cls} transition-shadow hover:shadow-float`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "green" | "flame" | "red" | "dark" }) {
  const tones = {
    neutral: "bg-fill text-ink",
    green: "bg-[#e7efe1] text-[#3f6b2a]",
    flame: "bg-[#fff1ea] text-[#c2410c]",
    red: "bg-[#fbe9e7] text-[#b3261e]",
    dark: "bg-ink text-canvas",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function ComingSoon({ children = "Kommer snart" }: { children?: React.ReactNode }) {
  return <Badge tone="flame">{children}</Badge>;
}
