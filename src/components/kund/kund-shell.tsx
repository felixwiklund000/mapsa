import { AppHeader, AppMain } from "../app-header";
import { logoutKund } from "@/app/mina-sidor/actions";

// Ramen runt kundens sidor (/mina-sidor): samma sidhuvud som företagens sida.

export type KundPage = "profil" | "bokningar" | "installningar";

const NAV: { key: KundPage; href: string; label: string }[] = [
  { key: "profil", href: "/mina-sidor", label: "Profil" },
  { key: "bokningar", href: "/mina-sidor/bokningar", label: "Bokningar" },
  { key: "installningar", href: "/mina-sidor/installningar", label: "Inställningar" },
];

export function KundShell({ current, email, title, intro, children }: { current: KundPage; email: string; title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <AppHeader home="/mina-sidor" label="Mina sidor" email={email} logout={logoutKund} nav={NAV.map((n) => ({ href: n.href, label: n.label, active: n.key === current }))} />
      <AppMain title={title} intro={intro}>
        {children}
      </AppMain>
    </>
  );
}
