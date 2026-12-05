import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell, Badge, Panel } from "@/components/admin/admin-shell";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { ActionButton } from "@/components/admin/action-button";
import { requireAdmin } from "@/lib/admin-auth";
import { adminStats } from "@/lib/db/admin";
import { listRatingsForAdmin } from "@/lib/db/ratings";
import { removeRating } from "../actions";

export const metadata: Metadata = { title: "Omdömen" };

export default function RatingsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Ratings />
    </Suspense>
  );
}

// Alla stjärnbetyg, senaste först. "IP" är början på en hash: samma värde på
// många betyg för samma företag tyder på att någon röstar på sig själv.
async function Ratings() {
  const email = await requireAdmin();
  const [stats, rows] = await Promise.all([
    adminStats(),
    listRatingsForAdmin(),
  ]);
  return (
    <AdminShell
      current="omdomen"
      email={email}
      newCount={stats.nya}
      title="Omdömen"
    >
      <Panel
        title="Stjärnbetyg"
        description="Ett betyg räknas när kunden bekräftat det via mejl. Snittet visas från 3 bekräftade betyg. Samma IP-kod på många betyg för samma företag är värt att titta på."
      >
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-muted">Inga betyg ännu.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li
                key={r.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-3 sm:flex"
              >
                <span
                  className="text-accent sm:w-24 sm:shrink-0 max-sm:col-span-2"
                  aria-label={`${r.betyg} av 5`}
                >
                  {"★".repeat(r.betyg)}
                  <span className="text-line">{"★".repeat(5 - r.betyg)}</span>
                </span>
                <span className="min-w-0 sm:flex-1">
                  <Link
                    href={`/utovare/${r.slug}`}
                    className="block truncate font-medium hover:underline"
                  >
                    {r.namn}
                  </Link>
                  <span className="text-sm text-muted">
                    {r.skapad.toLocaleDateString("sv-SE")} · IP {r.ip}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {r.bekraftad ? (
                    <Badge tone="green">Bekräftad</Badge>
                  ) : (
                    <Badge>Väntar på mejl</Badge>
                  )}
                  <form action={removeRating}>
                    <input type="hidden" name="id" value={r.id} />
                    <ActionButton variant="danger" confirm="Ta bort betyget?">
                      Ta bort
                    </ActionButton>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </AdminShell>
  );
}
