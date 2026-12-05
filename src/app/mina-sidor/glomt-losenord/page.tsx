import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { ResetRequestForm } from "@/components/kund/auth-forms";
import { requestKundReset } from "../actions";

export const metadata: Metadata = { title: "Glömt lösenord" };

export default function ForgotPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-container flex flex-col items-center pt-6 pb-20 md:pt-14">
        <ResetRequestForm action={requestKundReset} />
      </main>
    </>
  );
}
