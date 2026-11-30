// Anslutning till Postgres (Supabase). Adressen läses från miljövariabeln
// DATABASE_URL. Resten av appen ska bara prata med databasen via filerna i
// den här mappen.
//
// Supabase: använd anslutningssträngen för "Transaction pooler" (port 6543).
// Den poolern stöder inte förberedda frågor, därför `prepare: false`.

import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

// Sparas på globalThis så att utvecklingsservern inte öppnar nya
// anslutningar varje gång en fil laddas om.
const globalForDb = globalThis as unknown as { mapsaSql?: Sql; mapsaAdminSql?: Sql };

function connect(url: string): Sql {
  const host = new URL(url).hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  return postgres(url, {
    prepare: false,
    ssl: isLocal ? false : "require",
    max: 5,
    idle_timeout: 20,
    connect_timeout: 15,
    onnotice: () => {}, // t.ex. "tabellen finns redan" – inget att visa
  });
}

/** Appens anslutning (rollen mapsa_app: läsa utövare, spara anmälningar). */
export function getSql(): Sql {
  if (globalForDb.mapsaSql) return globalForDb.mapsaSql;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL saknas. Lägg in anslutningssträngen från Supabase i .env.local (lokalt) eller som miljövariabel i Vercel.",
    );
  }
  globalForDb.mapsaSql = connect(url);
  return globalForDb.mapsaSql;
}

/**
 * Admin-exportens anslutning (rollen mapsa_export: får bara läsa, men ser
 * anmälningarnas kontaktuppgifter). Hålls skild från appens roll så att
 * resten av sidan aldrig kan läsa dem. Lokalt räcker DATABASE_URL.
 */
export function getAdminSql(): Sql | null {
  if (globalForDb.mapsaAdminSql) return globalForDb.mapsaAdminSql;
  const url = process.env.DATABASE_ADMIN_URL || (process.env.NODE_ENV !== "production" ? process.env.DATABASE_URL : undefined);
  if (!url) return null;
  globalForDb.mapsaAdminSql = connect(url);
  return globalForDb.mapsaAdminSql;
}
