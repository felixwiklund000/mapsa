-- Egna kategorier. Utöver de sex fasta (src/lib/categories.ts) kan ett företag
-- skriva in en egen kategori i anmälan. Den sparas här och föreslås för nästa
-- som skriver något liknande. Slugen är kategorins namn i små bokstäver med
-- bindestreck ("yoga", "nagelterapeut"); namnet som visas räknas fram ur den.
-- Kör efter setup.sql. Går att köra flera gånger.

-- Fritt val av kategori: byt listan med sex värden mot en formatkontroll.
ALTER TABLE practitioners DROP CONSTRAINT IF EXISTS practitioners_category_check;
ALTER TABLE practitioners ADD CONSTRAINT practitioners_category_check
  CHECK (length(category) BETWEEN 2 AND 40 AND category ~ '^[a-z0-9åäöéü]+(-[a-z0-9åäöéü]+)*$');
ALTER TABLE ansokningar DROP CONSTRAINT IF EXISTS ansokningar_kategori_check;
ALTER TABLE ansokningar ADD CONSTRAINT ansokningar_kategori_check
  CHECK (length(kategori) BETWEEN 2 AND 40 AND kategori ~ '^[a-z0-9åäöéü]+(-[a-z0-9åäöéü]+)*$');

CREATE TABLE IF NOT EXISTS kategorier (
  slug   text        PRIMARY KEY CHECK (length(slug) BETWEEN 2 AND 40 AND slug ~ '^[a-z0-9åäöéü]+(-[a-z0-9åäöéü]+)*$'),
  skapad timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE kategorier ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE kategorier FROM anon, authenticated;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_app') THEN
    GRANT SELECT, INSERT ON TABLE kategorier TO mapsa_app;
    DROP POLICY IF EXISTS mapsa_app_read ON kategorier;
    CREATE POLICY mapsa_app_read ON kategorier FOR SELECT TO mapsa_app USING (true);
    DROP POLICY IF EXISTS mapsa_app_insert ON kategorier;
    CREATE POLICY mapsa_app_insert ON kategorier FOR INSERT TO mapsa_app WITH CHECK (true);
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_admin') THEN
    GRANT SELECT, DELETE ON TABLE kategorier TO mapsa_admin;
    DROP POLICY IF EXISTS mapsa_admin_all ON kategorier;
    CREATE POLICY mapsa_admin_all ON kategorier FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
  END IF;
END $$;
