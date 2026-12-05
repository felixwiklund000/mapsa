import { Suspense } from "react";
import type { Metadata } from "next";
import { KundShell } from "@/components/kund/kund-shell";
import { KontoSkeleton } from "@/components/konto/konto-shell";
import { ChangePasswordForm, DeleteAccountForm, PictureForm, ProfileForm } from "@/components/kund/settings-forms";
import { logoutKund } from "../actions";
import { requireKund } from "@/lib/kund-auth";

export const metadata: Metadata = { title: "Inställningar" };

export default function KundSettings() {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  const kund = await requireKund("/mina-sidor/installningar");
  return (
    <KundShell current="installningar" email={kund.mejl} title="Inställningar">
      <div className="max-w-2xl space-y-4">
        <PictureForm kund={kund} />
        <ProfileForm kund={kund} />
        <ChangePasswordForm email={kund.mejl} />
        <section className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4" aria-label="Logga ut">
          <div>
            <h2 className="font-medium">Logga ut</h2>
            <p className="mt-0.5 text-sm text-muted">Inloggad som {kund.mejl}</p>
          </div>
          <form action={logoutKund}>
            <button type="submit" className="btn-secondary btn-sm">
              Logga ut
            </button>
          </form>
        </section>
        <DeleteAccountForm />
      </div>
    </KundShell>
  );
}
