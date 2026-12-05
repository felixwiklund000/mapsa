-- Kundkonton (/mina-sidor): kunder som bokar hos företag med Mapsas
-- bokningssystem. Helt skilda från företagens konton (/konto): egen tabell,
-- egen cookie och eget syfte på inloggningen. Samma mejladress får finnas
-- både här och som företag.
-- Lösenordet sparas aldrig, bara en scrypt-hash (src/lib/password.ts). Efter
-- 5 fel i rad låses inloggningen i 15 minuter. Profilbilden sparas här och
-- visas bara för kunden själv.
-- Kör efter setup.sql. Går att köra flera gånger.

CREATE TABLE IF NOT EXISTS kunder (
  id          integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  mejl        text        NOT NULL UNIQUE CHECK (mejl = lower(mejl) AND mejl ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  namn        text        NOT NULL CHECK (length(namn) BETWEEN 1 AND 80),
  telefon     text        NOT NULL CHECK (length(telefon) BETWEEN 6 AND 20),
  hash        text        NOT NULL,
  misslyckade integer     NOT NULL DEFAULT 0,
  last_till   timestamptz,
  bild        bytea,
  bild_mime   text        CHECK (bild_mime IN ('image/jpeg', 'image/png', 'image/webp')),
  bild_andrad timestamptz,
  skapad      timestamptz NOT NULL DEFAULT now(),
  andrad      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE kunder ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE kunder FROM anon, authenticated;

-- Bara adminrollen (som /konto och /mina-sidor använder) når tabellen. Appens roll gör det inte.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_admin') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE kunder TO mapsa_admin;
    DROP POLICY IF EXISTS mapsa_admin_all ON kunder;
    CREATE POLICY mapsa_admin_all ON kunder FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
  END IF;
END $$;
