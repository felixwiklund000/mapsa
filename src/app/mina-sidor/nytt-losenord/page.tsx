import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { ResetForm } from "@/components/kund/auth-forms";
import { AuthCard } from "@/components/kund/form-bits";
import { resetKundPassword } from "../actions";
import { kundHash } from "@/lib/db/kunder";
import { verifyKundResetToken } from "@/lib/kund-auth";

export const metadata: Metadata = { title: "Nytt lösenord" };

export default function ResetPage({ searchParams }: PageProps<"/mina-sidor/nytt-losenord">) {
  return (
    <>
      <SiteHeader />
      <main className="page-container flex flex-col items-center pt-6 pb-20 md:pt-14">
        <Suspense fallback={null}>
          <Reset searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Reset({ searchParams }: { searchParams: PageProps<"/mina-sidor/nytt-losenord">["searchParams"] }) {
  const t = (await searchParams).t;
  const token = typeof t === "string" ? t : "";
  if (!(await verifyKundResetToken(token, kundHash))) {
    return (
      <AuthCard title="Länken gäller inte längre" intro="Den kan ha gått ut (efter 30 minuter) eller redan använts.">
        <Link href="/mina-sidor/glomt-losenord" className="btn-primary mt-6 w-full">
          Be om en ny länk
        </Link>
      </AuthCard>
    );
  }
  return <ResetForm action={resetKundPassword} token={token} />;
}
