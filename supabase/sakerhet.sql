-- Mapsa: säkerhet (körd i Supabase som migration "sakerhet_export_och_spamskydd").
-- Går att köra flera gånger. Lösenordet för mapsa_export sätts separat
-- (ALTER ROLE ... PASSWORD med en SCRAM-hash) och finns bara i Vercel som
-- DATABASE_ADMIN_URL – aldrig i koden.

-- 1. Appen använder inte Supabase Data API (PostgREST). Ta bort rättigheterna
--    för anon/authenticated helt, så att tabellerna inte går att nå därifrån
--    ens om RLS skulle slås av av misstag.
REVOKE ALL ON TABLE practitioners, services, images, ansokningar FROM anon, authenticated;

-- 2. Spärr mot spam: hur många anmälningar har kommit nyss? Appens roll får
--    inte läsa mejladresserna, så räkningen görs här (SECURITY DEFINER).
CREATE OR REPLACE FUNCTION public.ansokningar_kontroll(p_mejl text)
RETURNS TABLE (samma_mejl integer, senaste_timmen integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    (SELECT count(*)::int FROM public.ansokningar WHERE mejl = lower(trim(p_mejl)) AND skapad > now() - interval '24 hours'),
    (SELECT count(*)::int FROM public.ansokningar WHERE skapad > now() - interval '1 hour');
$$;
REVOKE ALL ON FUNCTION public.ansokningar_kontroll(text) FROM PUBLIC, anon, authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_app') THEN
    GRANT EXECUTE ON FUNCTION public.ansokningar_kontroll(text) TO mapsa_app;
  END IF;
END $$;

-- 3. Läsroll för Excel-exporten (/admin/anmalningar.xlsx): får bara läsa.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_export') THEN
    CREATE ROLE mapsa_export LOGIN NOINHERIT;
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO mapsa_export;
GRANT SELECT ON TABLE ansokningar, practitioners, services TO mapsa_export;
DROP POLICY IF EXISTS mapsa_export_read ON ansokningar;
CREATE POLICY mapsa_export_read ON ansokningar FOR SELECT TO mapsa_export USING (true);
DROP POLICY IF EXISTS mapsa_export_read ON practitioners;
CREATE POLICY mapsa_export_read ON practitioners FOR SELECT TO mapsa_export USING (true);
DROP POLICY IF EXISTS mapsa_export_read ON services;
CREATE POLICY mapsa_export_read ON services FOR SELECT TO mapsa_export USING (true);

-- 4. Adminpanelen (/admin): rollen mapsa_admin ersätter mapsa_export. Den får
--    läsa allt, godkänna/neka/ta bort anmälningar och lägga upp, dölja och ta
--    bort företag – inget mer (inga schemaändringar, inga andra tabeller).
--    Lösenordet sätts separat och finns bara i Vercel (DATABASE_ADMIN_URL).
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS practitioner_id integer
  REFERENCES practitioners (id) ON DELETE SET NULL;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_admin') THEN
    CREATE ROLE mapsa_admin LOGIN NOINHERIT;
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO mapsa_admin;
GRANT SELECT, UPDATE, DELETE ON TABLE ansokningar TO mapsa_admin;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE practitioners, services, images TO mapsa_admin;
DROP POLICY IF EXISTS mapsa_admin_all ON ansokningar;
CREATE POLICY mapsa_admin_all ON ansokningar FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS mapsa_admin_all ON practitioners;
CREATE POLICY mapsa_admin_all ON practitioners FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS mapsa_admin_all ON services;
CREATE POLICY mapsa_admin_all ON services FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS mapsa_admin_all ON images;
CREATE POLICY mapsa_admin_all ON images FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);

-- Läsrollen för exporten behövs inte längre.
DROP POLICY IF EXISTS mapsa_export_read ON ansokningar;
DROP POLICY IF EXISTS mapsa_export_read ON practitioners;
DROP POLICY IF EXISTS mapsa_export_read ON services;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_export') THEN
    REVOKE ALL ON TABLE ansokningar, practitioners, services FROM mapsa_export;
    REVOKE USAGE ON SCHEMA public FROM mapsa_export;
    DROP ROLE mapsa_export;
  END IF;
END $$;

-- 5. Företagens egna bilder (/konto): sparas i databasen (komprimerade i
--    webbläsaren, max ~400 kB) och visas via /bild/<id>. images.path pekar dit.
ALTER TABLE images ADD COLUMN IF NOT EXISTS data bytea;
ALTER TABLE images ADD COLUMN IF NOT EXISTS mime text;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_app') THEN
    GRANT SELECT (data, mime) ON images TO mapsa_app;
  END IF;
END $$;
