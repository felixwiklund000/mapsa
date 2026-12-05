import { AppHeader, AppMain } from "../app-header";
import { logoutKonto } from "@/app/konto/actions";

// Ramen runt företagens sidor: samma sidhuvud som adminpanelen.

export type KontoPage = "oversikt" | "bokningar" | "schema" | "redigera" | "prenumeration";

const NAV: { key: KontoPage; href: string; label: string }[] = [
  { key: "oversikt", href: "/konto", label: "Översikt" },
  { key: "bokningar", href: "/konto/bokningar", label: "Bokningar" },
  { key: "schema", href: "/konto/schema", label: "Schema" },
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
      <AppHeader
        home="/konto"
        label="Mitt företag"
        email={email}
        logout={logoutKonto}
        nav={NAV.map((n) => ({ href: n.href, label: n.label, active: n.key === current }))}
      />
      <AppMain title={title} intro={intro}>
        {children}
      </AppMain>
    </>
  );
}

export function KontoSkeleton() {
  return (
    <div aria-busy="true" aria-label="Hämtar">
      <div className="h-[72px] border-b border-line bg-canvas" />
      <div className="page-container pt-12">
        <div className="h-9 w-64 animate-pulse rounded-ui bg-fill" />
        <div className="mt-6 h-56 animate-pulse rounded-ui bg-fill" />
      </div>
    </div>
  );
}
