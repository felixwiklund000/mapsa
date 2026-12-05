import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { KundSignupForm } from "@/components/kund/auth-forms";
import { createKundAccount } from "../actions";
import { currentKund, safeBack } from "@/lib/kund-auth";

export const metadata: Metadata = { title: "Skapa konto" };

export default function KundSignupPage({ searchParams }: PageProps<"/mina-sidor/skapa-konto">) {
  return (
    <>
      <SiteHeader />
      <main className="page-container flex flex-col items-center pt-6 pb-20 md:pt-14">
        <Suspense fallback={null}>
          <Signup searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Signup({ searchParams }: { searchParams: PageProps<"/mina-sidor/skapa-konto">["searchParams"] }) {
  const back = safeBack((await searchParams).tillbaka);
  if (await currentKund()) redirect(back);
  return <KundSignupForm action={createKundAccount} back={back} />;
}
