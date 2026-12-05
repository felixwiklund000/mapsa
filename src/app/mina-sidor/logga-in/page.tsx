import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { KundLoginForm } from "@/components/kund/auth-forms";
import { loginKund } from "../actions";
import { currentKund, safeBack } from "@/lib/kund-auth";

export const metadata: Metadata = { title: "Logga in" };

export default function KundLoginPage({ searchParams }: PageProps<"/mina-sidor/logga-in">) {
  return (
    <>
      <SiteHeader />
      <main className="page-container flex flex-col items-center pt-6 pb-20 md:pt-14">
        <Suspense fallback={null}>
          <Login searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Login({ searchParams }: { searchParams: PageProps<"/mina-sidor/logga-in">["searchParams"] }) {
  const sp = await searchParams;
  const back = safeBack(sp.tillbaka);
  if (await currentKund()) redirect(back);
  const notice = sp.raderat === "1" ? "Ditt konto är raderat." : back.startsWith("/boka/") ? "Logga in eller skapa ett konto för att boka." : undefined;
  return <KundLoginForm action={loginKund} back={back} notice={notice} />;
}
