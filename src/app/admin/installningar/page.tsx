import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell, Badge, ComingSoon, Panel } from "@/components/admin/admin-shell";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { adminEmails, requireAdmin } from "@/lib/admin-auth";
import { adminStats } from "@/lib/db/admin";
import { listCustomCategoriesForAdmin } from "@/lib/db/categories";
import { getCategory } from "@/lib/categories";
import { ActionButton } from "@/components/admin/action-button";
import { removeAdminPassword, removeCategory, setAdminPassword } from "../actions";
import { hasPassword } from "@/lib/db/passwords";
import { PasswordPanel } from "@/components/password-panel";

export const metadata: Metadata = { title: "Inställningar" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  const email = await requireAdmin();
  const [stats, categories, passwordSet] = await Promise.all([adminStats(), listCustomCategoriesForAdmin(), hasPassword("admin", email)]);
  const mailReady = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

  return (
    <AdminShell current="installningar" email={email} newCount={stats.nya} title="Inställningar">
      <div className="mb-6">
        <PasswordPanel
          email={email}
          hasPassword={passwordSet}
          setAction={setAdminPassword}
          removeAction={removeAdminPassword}
          intro="Skapa ett lösenord så loggar du in direkt, utan att vänta på en länk på mejlen."
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Admin-konton" description="Kan logga in här. Ändras i Vercel (ADMIN_EMAILS).">
          <ul className="divide-y divide-line text-sm">
            {adminEmails().map((e) => (
              <li key={e} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="truncate">{e}</span>
                {e === email && <Badge tone="dark">Du</Badge>}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Mejl" description="Bekräftelser, notiser och inloggningslänkar.">
          <dl className="divide-y divide-line text-sm">
            <div className="flex justify-between gap-4 px-5 py-3">
              <dt className="text-muted">Gmail</dt>
              <dd>{mailReady ? <Badge tone="green">Kopplat</Badge> : <Badge tone="red">Inte kopplat</Badge>}</dd>
            </div>
            <div className="flex justify-between gap-4 px-5 py-3">
              <dt className="text-muted">Avsändare</dt>
              <dd className="truncate font-medium">{process.env.GMAIL_USER ?? "—"}</dd>
            </div>
          </dl>
        </Panel>

        <Panel
          title="Egna kategorier"
          description="Kategorier som företag skrivit in själva. De föreslås för nästa som skriver något liknande. Tar du bort en försvinner förslaget – företag som redan har den behåller den."
        >
          {categories.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">Inga egna kategorier än.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {categories.map((c) => (
                <li key={c.slug} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{getCategory(c.slug)?.name ?? c.slug}</span>
                    <span className="text-muted">{c.anvands === 1 ? "1 företag" : `${c.anvands} företag`}</span>
                  </span>
                  <form action={removeCategory}>
                    <input type="hidden" name="slug" value={c.slug} />
                    <ActionButton variant="danger" confirm="Ta bort förslaget?">
                      Ta bort
                    </ActionButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Export">
          <div className="px-5 py-4 text-sm">
            <p className="text-muted">Alla anmälningar och företag som Excel-fil, alltid aktuell.</p>
            <a href="/admin/anmalningar.xlsx" className="btn-primary btn-sm mt-3">
              Ladda ner Excel
            </a>
          </div>
        </Panel>

        <Panel title="Säkerhet">
          <div className="space-y-2 px-5 py-4 text-sm text-muted">
            <p>Inloggningen gäller i 30 dagar på den här enheten.</p>
            <p>Logga ut överallt: byt ADMIN_SESSION_SECRET i Vercel och gör en ny deploy.</p>
          </div>
        </Panel>

        <Panel title="Företagens inloggning" description="Godkända företag får en länk och kan ändra namn, länk, bild och pris." action={<ComingSoon />}>
          <p className="px-5 py-6 text-sm text-muted">Byggs i nästa steg.</p>
        </Panel>

        <Panel title="Mejlmallar" action={<ComingSoon />}>
          <p className="px-5 py-6 text-sm text-muted">Redigera texterna i bekräftelse- och godkännandemejlen.</p>
        </Panel>
      </div>
    </AdminShell>
  );
}
