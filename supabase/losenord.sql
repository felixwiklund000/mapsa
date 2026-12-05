-- Lösenord för företagens konto (/konto) och för admin (/admin). Valfritt: utan lösenord loggar man
-- in med länk på mejl som förut. Lösenordet sparas aldrig, bara en scrypt-hash
-- med eget salt (src/lib/password.ts). Efter 5 fel i rad låses inloggningen
-- med lösenord i 15 minuter (mejllänken fungerar alltid).
-- Kör efter setup.sql. Går att köra flera gånger.

CREATE TABLE IF NOT EXISTS konto_losenord (
  mejl        text        PRIMARY KEY CHECK (mejl = lower(mejl)),
  hash        text        NOT NULL,
  misslyckade integer     NOT NULL DEFAULT 0,
  last_till   timestamptz,
  andrad      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE konto_losenord ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE konto_losenord FROM anon, authenticated;

-- Admin: samma upplägg. Adressen måste dessutom stå i ADMIN_EMAILS för att släppas in.
CREATE TABLE IF NOT EXISTS admin_losenord (
  mejl        text        PRIMARY KEY CHECK (mejl = lower(mejl)),
  hash        text        NOT NULL,
  misslyckade integer     NOT NULL DEFAULT 0,
  last_till   timestamptz,
  andrad      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE admin_losenord ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE admin_losenord FROM anon, authenticated;

-- Bara adminrollen (som /konto redan använder) når tabellen. Appens roll gör det inte.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mapsa_admin') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE konto_losenord TO mapsa_admin;
    DROP POLICY IF EXISTS mapsa_admin_all ON konto_losenord;
    CREATE POLICY mapsa_admin_all ON konto_losenord FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE admin_losenord TO mapsa_admin;
    DROP POLICY IF EXISTS mapsa_admin_all ON admin_losenord;
    CREATE POLICY mapsa_admin_all ON admin_losenord FOR ALL TO mapsa_admin USING (true) WITH CHECK (true);
  END IF;
END $$;
