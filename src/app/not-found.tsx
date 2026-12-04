import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <main className="flex-1">
      <SiteHeader />
      <div className="page-container flex flex-col items-center pt-16 pb-24 text-center md:pt-28">
        <h1 className="text-hero font-medium text-balance">Sidan finns inte</h1>
        <p className="mt-4 max-w-xl text-base text-muted">
          Länken kan vara gammal, eller så har utövaren tagits bort från Mapsa.
        </p>
        <Link href="/karta" className="btn-primary mt-8 max-sm:w-full">
          Öppna kartan
        </Link>
      </div>
    </main>
  );
}
