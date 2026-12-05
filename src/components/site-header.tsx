import Link from "next/link";
import { MapsaLogo } from "./brand";
import { SiteMenu } from "./site-menu";
import { CONTACT_EMAIL } from "@/lib/contact";

export function Logo() {
  return (
    <Link href="/" aria-label="Mapsa – till startsidan" className="-mx-2 inline-flex h-11 items-center rounded-ui px-2 text-ink">
      <MapsaLogo className="h-[22px] w-auto" />
    </Link>
  );
}

const NAV = [
  { href: "/karta", label: "Kartan" },
  { href: "/topplista", label: "Topplistan" },
  { href: "/foretag", label: "För företag" },
  { href: "/#fragor", label: "Frågor" },
];

// Sidhuvudet för alla publika sidor: logga, menyn i en grå "pill" i mitten
// och en svart knapp till höger. På mobil: logga, knapp och menyknapp.
export function SiteHeader({ cta = "karta", className = "" }: { cta?: "karta" | "anmal"; className?: string }) {
  const button = cta === "anmal" ? { href: "/foretag#anmal", label: "Anmäl ditt företag" } : { href: "/karta", label: "Öppna kartan" };
  return (
    <header className={`relative z-30 bg-canvas pt-[env(safe-area-inset-top)] ${className}`}>
      <div className="page-container flex h-[72px] items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Huvudmeny" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full bg-fill p-1 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-full px-4 py-2 text-sm font-medium text-ink/80 transition-colors hover:bg-canvas hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/logga-in" className="inline-flex h-10 items-center rounded-ui px-3 text-sm font-medium text-ink/80 hover:bg-fill hover:text-ink max-md:hidden">
            Logga in
          </Link>
          <Link href={button.href} className="btn-primary btn-sm max-md:hidden">
            {button.label}
          </Link>
          <SiteMenu className="md:hidden" />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line pb-[env(safe-area-inset-bottom)]">
      <div className="page-container flex flex-col gap-6 py-10 text-sm md:flex-row md:items-center md:justify-between">
        <div>
          <Logo />
          <p className="mt-2 text-muted">Mapsa UF är ett UF-företag från Karlskrona.</p>
        </div>
        <nav aria-label="Sidfot" className="flex flex-wrap gap-x-6 gap-y-2 text-muted">
          {/* Kontaktmejlen visas när den är ifylld i src/lib/contact.ts */}
          {CONTACT_EMAIL && (
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-ink">
              {CONTACT_EMAIL}
            </a>
          )}
          <Link href="/foretag" className="hover:text-ink">
            För företag
          </Link>
          <Link href="/logga-in" className="hover:text-ink">
            Logga in
          </Link>
          <Link href="/integritet" className="hover:text-ink">
            Integritetspolicy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
