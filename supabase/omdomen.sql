-- Mapsa: stjärnbetyg (1–5) på utövare. Körd i Supabase som migration "omdomen".
-- Går att köra flera gånger.
--
-- Skydd mot falska betyg (kunder har ingen inloggning):
--   * Ett betyg räknas först när det bekräftats via en länk på mejl.
--   * Ett betyg per mejladress och utövare (ett nytt ersätter det gamla).
--   * Mejl och IP sparas bara som HMAC-hashar – aldrig i klartext.
--   * Högst 5 betyg per IP och timme, 10 per mejl och dygn (i omdome_spara).
--   * Snittet visas först vid minst 3 bekräftade betyg; admin kan ta bort betyg.

CREATE TABLE IF NOT EXISTS omdomen (
  id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  practitioner_id  integer     NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  betyg            smallint    NOT NULL CHECK (betyg BETWEEN 1 AND 5),
  mejl_hash        text        NOT NULL,
  ip_hash          text        NOT NULL,
  skapad           timestamptz NOT NULL DEFAULT now(),
  bekraftad        timestamptz,
  UNIQUE (practitioner_id, mejl_hash)
);
CREATE INDEX IF NOT EXISTS idx_omdomen_practitioner ON omdomen (practitioner_id) WHERE bekraftad IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_omdomen_ip ON omdomen (ip_hash, skapad);
ALTER TABLE omdomen ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE omdomen FROM anon, authenticated;

-- Spara (eller ersätta) ett obekräftat betyg. Returnerar id, eller NULL om
-- spärren slog till. Appens roll får inte skriva i tabellen direkt.
CREATE OR REPLACE FUNCTION public.omdome_spara(p_practitioner integer, p_betyg integer, p_mejl_hash text, p_ip_hash text)
RETURNS integer
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id integer;
BEGIN
  IF p_betyg NOT BETWEEN 1 AND 5 THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM practitioners WHERE id = p_practitioner AND status = 'publicerad') THEN RETURN NULL; END IF;
  IF (SELECT count(*) FROM omdomen WHERE ip_hash = p_ip_hash AND skapad > now() - interval '1 hour') >= 5 THEN RETURN NULL; END IF;
  IF (SELECT count(*) FROM omdomen WHERE mejl_hash = p_mejl_hash AND skapad > now() - interval '24 hours') >= 10 THEN RETURN NULL; END IF;
  INSERT INTO omdomen (practitioner_id, betyg, mejl_hash, ip_hash)
  VALUES (p_practitioner, p_betyg, p_mejl_hash, p_ip_hash)
  ON CONFLICT (practitioner_id, mejl_hash)
  DO UPDATE SET betyg = EXCLUDED.betyg, ip_hash = EXCLUDED.ip_hash, skapad = now(), bekraftad = NULL
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- Bekräfta via länken i mejlet. Betyget måste stämma (ett nyare betyg gör
-- en gammal länk ogiltig). Returnerar utövarens slug, eller NULL.
CREATE OR REPLACE FUNCTION public.omdome_bekrafta(p_id integer, p_betyg integer)
RETURNS text
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH u AS (
    UPDATE omdomen SET bekraftad = coalesce(bekraftad, now())
    WHERE id = p_id AND betyg = p_betyg
    RETURNING practitioner_id
  )
  SELECT p.slug FROM practitioners p JOIN u ON u.practitioner_id = p.id;
$$;

REVOKE ALL ON FUNCTION public.omdome_spara(integer, integer, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.omdome_bekrafta(integer, integer) FROM PUBLIC, anon, authenticated;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_app') THEN
    GRANT EXECUTE ON FUNCTION public.omdome_spara(integer, integer, text, text) TO mapsa_app;
    GRANT EXECUTE ON FUNCTION public.omdome_bekrafta(integer, integer) TO mapsa_app;
    -- Appen får bara läsa bekräftade betyg, och aldrig hasharna.
    GRANT SELECT (practitioner_id, betyg, bekraftad) ON omdomen TO mapsa_app;
    DROP POLICY IF EXISTS mapsa_app_read ON omdomen;
    CREATE POLICY mapsa_app_read ON omdomen FOR SELECT TO mapsa_app USING (bekraftad IS NOT NULL);
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_admin') THEN
    GRANT SELECT, DELETE ON TABLE omdomen TO mapsa_admin;
    DROP POLICY IF EXISTS mapsa_admin_all ON omdomen;
    CREATE POLICY mapsa_admin_all ON omdomen FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
  END IF;
END $$;
