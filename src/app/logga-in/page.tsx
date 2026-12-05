import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { LoginChooser } from "@/components/login-chooser";
import { loginWithPassword, requestKontoLink } from "@/app/konto/logga-in/actions";
import { loginAdminWithPassword, requestLoginLink } from "@/app/admin/logga-in/actions";
import { loginKund } from "@/app/mina-sidor/actions";

export const metadata: Metadata = { title: "Logga in" };

// En gemensam inloggning: välj Kund, Företag eller Admin. Man hamnar direkt
// på /mina-sidor, /konto respektive /admin.
export default function LoginPage() {
  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <SiteHeader />
      <main className="page-container flex flex-col items-center pt-6 pb-20 md:pt-14">
        <Suspense fallback={null}>
          <LoginChooser kontoAction={requestKontoLink} kontoPasswordAction={loginWithPassword} adminAction={requestLoginLink}
            adminPasswordAction={loginAdminWithPassword} kundAction={loginKund}
          />
        </Suspense>
        <p className="mt-6 text-sm text-muted">
          Inte med än?{" "}
          <Link href="/foretag#anmal" className="font-medium text-ink underline underline-offset-4">
            Anmäl ditt företag
          </Link>
        </p>
        {/* Inloggningen sparas bara under /konto och /admin, så sidan kan inte se den – länka dit direkt. */}
        <p className="mt-2 text-sm text-muted">
          Redan inloggad?{" "}
          <Link href="/mina-sidor" className="font-medium text-ink underline underline-offset-4">
            Mina sidor
          </Link>{" "}
          ·{" "}
          <Link href="/konto" className="font-medium text-ink underline underline-offset-4">
            Mitt företag
          </Link>{" "}
          ·{" "}
          <Link href="/admin" className="font-medium text-ink underline underline-offset-4">
            Admin
          </Link>
        </p>
      </main>
    </div>
  );
}
