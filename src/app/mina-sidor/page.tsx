import { Suspense } from "react";
import Link from "next/link";
import { Mail, Pencil, Phone } from "lucide-react";
import { KundAvatar } from "@/components/kund/avatar";
import { KundShell } from "@/components/kund/kund-shell";
import { KontoSkeleton } from "@/components/konto/konto-shell";
import { requireKund } from "@/lib/kund-auth";

export default function KundHome() {
  return (
    <Suspense fallback={<KontoSkeleton />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const kund = await requireKund("/mina-sidor");
  return (
    <KundShell current="profil" email={kund.mejl} title="Mina sidor">
      <section className="card max-w-xl" aria-label="Din profil">
        <div className="flex items-center gap-4 px-5 py-5">
          <KundAvatar kund={kund} size={72} />
          <div className="min-w-0">
            <h2 className="truncate text-lg font-medium">{kund.namn}</h2>
            <p className="text-sm text-muted">Kund på Mapsa</p>
          </div>
        </div>
        <dl className="divide-y divide-line border-t border-line text-sm">
          <div className="flex items-center gap-3 px-5 py-3.5">
            <Phone className="size-4 shrink-0 text-muted" strokeWidth={2} aria-hidden />
            <dt className="sr-only">Telefon</dt>
            <dd className="min-w-0 truncate">{kund.telefon}</dd>
          </div>
          <div className="flex items-center gap-3 px-5 py-3.5">
            <Mail className="size-4 shrink-0 text-muted" strokeWidth={2} aria-hidden />
            <dt className="sr-only">Mejl</dt>
            <dd className="min-w-0 truncate">{kund.mejl}</dd>
          </div>
        </dl>
        <div className="border-t border-line px-5 py-4">
          <Link href="/mina-sidor/installningar" className="btn-secondary btn-sm">
            <Pencil className="size-4" strokeWidth={2} aria-hidden />
            Ändra uppgifter
          </Link>
        </div>
      </section>
    </KundShell>
  );
}
