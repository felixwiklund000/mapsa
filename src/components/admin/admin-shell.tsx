import { FileSpreadsheet } from "lucide-react";
import { AppHeader, AppMain } from "../app-header";
import { logout } from "@/app/admin/actions";

// Ramen runt alla adminsidor: samma sidhuvud som företagens sida.

export type AdminPage = "oversikt" | "anmalningar" | "foretag" | "prenumerationer" | "statistik" | "omdomen" | "installningar";

const NAV: { key: AdminPage; href: string; label: string }[] = [
  { key: "oversikt", href: "/admin", label: "Översikt" },
  { key: "anmalningar", href: "/admin/anmalningar", label: "Anmälningar" },
  { key: "foretag", href: "/admin/foretag", label: "Företag" },
  { key: "prenumerationer", href: "/admin/prenumerationer", label: "Prenumerationer" },
  { key: "statistik", href: "/admin/statistik", label: "Statistik" },
  { key: "omdomen", href: "/admin/omdomen", label: "Omdömen" },
  { key: "installningar", href: "/admin/installningar", label: "Inställningar" },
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
    <>
      <AppHeader
        home="/admin"
        label="Admin"
        email={email}
        logout={logout}
        nav={NAV.map((n) => ({ href: n.href, label: n.label, active: n.key === current, count: n.key === "anmalningar" ? newCount : undefined }))}
        extra={
          <a href="/admin/anmalningar.xlsx" className="btn-secondary btn-sm max-2xl:hidden">
            <FileSpreadsheet className="size-4" strokeWidth={2} aria-hidden />
            Excel
          </a>
        }
      />
      <AppMain title={title} actions={actions}>
        {children}
      </AppMain>
    </>
  );
}

export { Badge, ComingSoon, Panel, Stat } from "../dashboard-ui";
