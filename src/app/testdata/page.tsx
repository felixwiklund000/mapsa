import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Det här är testdata | Mapsa",
  robots: { index: false },
};

export default function TestdataPage() {
  return (
    <main className="flex-1">
      <SiteHeader />
      <div className="page-container flex flex-col items-center pt-16 pb-24 text-center md:pt-28">
        <h1 className="text-hero font-medium text-balance">Det här är testdata</h1>
        <div className="mt-4 max-w-xl space-y-4 text-base">
          <p>
            Utövaren du klickade på är påhittad. Vi använder exempelprofiler medan vi bygger Mapsa, och de tas
            bort innan vi lanserar.
          </p>
          <p className="text-muted">
            Hos en riktig utövare kommer du i stället vidare till deras egen bokning, till exempel Bokadirekt,
            Fresha eller deras hemsida.
          </p>
        </div>
        <Link href="/karta" className="btn-primary mt-8 max-sm:w-full">
          Tillbaka till kartan
        </Link>
      </div>
    </main>
  );
}
