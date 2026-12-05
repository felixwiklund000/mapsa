import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Länken gäller inte | Mapsa", robots: { index: false } };

// Hit kommer man om bekräftelselänken för ett betyg är gammal eller ersatt.
export default function OmdomeOgiltigt() {
  return (
    <main className="flex-1">
      <SiteHeader />
      <div className="page-container flex flex-col items-center pt-16 pb-24 text-center md:pt-28">
        <h1 className="text-hero font-medium text-balance">Länken gäller inte längre</h1>
        <p className="mt-4 max-w-xl text-base text-muted">
          Den kan ha gått ut (efter 7 dagar) eller ersatts av ett nyare betyg. Du kan betygsätta igen på utövarens profil.
        </p>
        <Link href="/karta" className="btn-primary mt-8 max-sm:w-full">
          Öppna kartan
        </Link>
      </div>
    </main>
  );
}
