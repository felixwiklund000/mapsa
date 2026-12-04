import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ClearDraft } from "@/components/signup/clear-draft";

export const metadata: Metadata = {
  title: "Tack! – Mapsa",
  robots: { index: false },
};

export default function TackPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <ClearDraft />
      <SiteHeader />
      <main className="page-container flex flex-1 flex-col items-center justify-center pb-24 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-ink text-white" aria-hidden>
          <Check className="size-7" strokeWidth={2.5} />
        </span>
        <h1 className="mt-8 text-hero font-medium">Tack!</h1>
        <p className="mt-4 text-base text-muted">Vi hör av oss inom 48 timmar. Under tiden kan du titta på kartan.</p>
        <Link href="/karta" className="btn-primary mt-8">
          Öppna kartan
        </Link>
      </main>
    </div>
  );
}
