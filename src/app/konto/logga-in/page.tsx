import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { requestKontoLink } from "./actions";

export const metadata: Metadata = { title: "Logga in" };

export default function KontoLoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-12">
      <LoginForm
        action={requestKontoLink}
        badge="MITT FÖRETAG"
        intro="Skriv mejladressen du anmälde företaget med, så skickar vi en inloggningslänk."
        placeholder="din@mejl.se"
      />
      <p className="text-sm text-muted">
        Inte med än?{" "}
        <Link href="/foretag#anmal" className="font-semibold text-ink underline underline-offset-4">
          Lägg upp ditt företag
        </Link>
      </p>
    </main>
  );
}
