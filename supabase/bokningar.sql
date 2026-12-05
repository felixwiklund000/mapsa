-- Mapsas bokningssystem (fas 2): företag som valt "Mapsas bokningssystem"
-- tar emot bokningar direkt på Mapsa. Kunden swishar till företaget och
-- företaget bekräftar själv – Mapsa tar aldrig emot pengar.
-- Kör efter setup.sql, sakerhet.sql, bokning.sql och kunder.sql.
-- Går att köra flera gånger.

-- Behövs för regeln mot dubbelbokning (heltal + tidsintervall i samma index).
-- I Supabase: CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Företagets bokningssätt. Gamla företag behåller sin bokningslänk.
ALTER TABLE practitioners ADD COLUMN IF NOT EXISTS bokningstyp text NOT NULL DEFAULT 'egen_lank'
  CHECK (bokningstyp IN ('egen_lank', 'mapsa'));
ALTER TABLE practitioners ADD COLUMN IF NOT EXISTS swishnummer text
  CHECK (swishnummer ~ '^(07\d{8}|123\d{7})$');

-- Företag som valde Mapsas bokningssystem i anmälan (supabase/bokning.sql).
UPDATE practitioners p SET bokningstyp = 'mapsa', swishnummer = coalesce(p.swishnummer, a.swishnummer)
  FROM ansokningar a
 WHERE a.practitioner_id = p.id AND a.bokningstyp = 'mapsa' AND p.bokningstyp <> 'mapsa';

-- 2. Öppettider för bokning: ett eller flera intervall per veckodag (1 = måndag … 7 = söndag).
CREATE TABLE IF NOT EXISTS oppettider (
  id              integer  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  practitioner_id integer  NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  veckodag        smallint NOT NULL CHECK (veckodag BETWEEN 1 AND 7),
  oppnar          time     NOT NULL,
  stanger         time     NOT NULL,
  CHECK (stanger > oppnar)
);
CREATE INDEX IF NOT EXISTS idx_oppettider_practitioner ON oppettider (practitioner_id, veckodag);
ALTER TABLE oppettider ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE oppettider FROM anon, authenticated;

-- 3. Bokningar. Tjänst, pris, kundens uppgifter och Swishnumret sparas som de
--    var när bokningen gjordes, så att bokningen inte ändras i efterhand.
CREATE TABLE IF NOT EXISTS bokningar (
  id              integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  practitioner_id integer     NOT NULL REFERENCES practitioners(id) ON DELETE CASCADE,
  kund_id         integer     REFERENCES kunder(id) ON DELETE SET NULL,
  tjanst          text        NOT NULL,
  pris_sek        integer     NOT NULL CHECK (pris_sek >= 0),
  minuter         integer     NOT NULL CHECK (minuter BETWEEN 5 AND 600),
  start           timestamptz NOT NULL,
  slut            timestamptz NOT NULL,
  status          text        NOT NULL DEFAULT 'skickad' CHECK (status IN
                    ('skickad', 'bekraftad', 'ej_betald', 'avbruten', 'avbokad', 'genomford')),
  kund_namn       text        NOT NULL,
  kund_telefon    text,
  kund_mejl       text,
  swishnummer     text        NOT NULL,
  skapad          timestamptz NOT NULL DEFAULT now(),
  andrad          timestamptz NOT NULL DEFAULT now(),
  CHECK (slut > start),
  -- Två bokningar som väntar eller är bekräftade får aldrig överlappa hos samma
  -- företag. Databasen stoppar den som kommer sist, även om två kunder bokar
  -- exakt samtidigt.
  CONSTRAINT bokningar_ingen_dubbelbokning EXCLUDE USING gist (
    practitioner_id WITH =, tstzrange(start, slut) WITH &&
  ) WHERE (status IN ('skickad', 'bekraftad'))
);
CREATE INDEX IF NOT EXISTS idx_bokningar_kund ON bokningar (kund_id, start DESC);
CREATE INDEX IF NOT EXISTS idx_bokningar_practitioner ON bokningar (practitioner_id, start DESC);
ALTER TABLE bokningar ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE bokningar FROM anon, authenticated;

-- 4. Statusar får bara ändras i rätt ordning (vem som får göra vad kontrolleras
--    dessutom i appen). En ny bokning är alltid "skickad". Tid, företag och
--    tjänst går inte att ändra i efterhand.
CREATE OR REPLACE FUNCTION public.bokning_kontroll() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'skickad' THEN
      RAISE EXCEPTION 'En ny bokning måste ha status skickad' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.practitioner_id <> OLD.practitioner_id OR NEW.start <> OLD.start OR NEW.slut <> OLD.slut
     OR NEW.tjanst <> OLD.tjanst OR NEW.pris_sek <> OLD.pris_sek OR NEW.swishnummer <> OLD.swishnummer THEN
    RAISE EXCEPTION 'Bokningens tid, tjänst och pris går inte att ändra' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT ((OLD.status, NEW.status) IN (
         ('skickad', 'bekraftad'), ('skickad', 'ej_betald'), ('skickad', 'avbruten'), ('skickad', 'avbokad'),
         ('bekraftad', 'avbokad'), ('bekraftad', 'genomford'),
         ('ej_betald', 'avbruten'))) THEN
      RAISE EXCEPTION 'Otillåten statusändring: % till %', OLD.status, NEW.status USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.status = 'genomford' AND NEW.slut > now() THEN
      RAISE EXCEPTION 'En bokning blir genomförd först när tiden har passerat' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  NEW.andrad := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS bokning_kontroll ON bokningar;
CREATE TRIGGER bokning_kontroll BEFORE INSERT OR UPDATE ON bokningar
  FOR EACH ROW EXECUTE FUNCTION public.bokning_kontroll();

-- 5. Rättigheter. Kundernas och företagens sidor körs med adminrollen och
--    kontrollerar ägaren i varje fråga. Appens roll får bara läsa öppettiderna
--    (för att visa Boka eller "Bokning ej tillgänglig än" på kartan).
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_admin') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE oppettider TO mapsa_admin;
    DROP POLICY IF EXISTS mapsa_admin_all ON oppettider;
    CREATE POLICY mapsa_admin_all ON oppettider FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE bokningar TO mapsa_admin;
    DROP POLICY IF EXISTS mapsa_admin_all ON bokningar;
    CREATE POLICY mapsa_admin_all ON bokningar FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_app') THEN
    GRANT SELECT ON TABLE oppettider TO mapsa_app;
    DROP POLICY IF EXISTS mapsa_app_read ON oppettider;
    CREATE POLICY mapsa_app_read ON oppettider FOR SELECT TO mapsa_app USING (true);
  END IF;
END $$;
