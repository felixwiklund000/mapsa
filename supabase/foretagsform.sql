-- Företagsform i anmälan (/foretag#anmal): AB, enskild firma eller UF-företag,
-- med uppgifterna som hör till respektive form. Sparas på anmälan; det
-- godkända företaget når dem via ansokningar.practitioner_id.
-- Alla kolumner är tomma för anmälningar som kom in före ändringen.
-- Kör efter setup.sql. Går att köra flera gånger.

ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS foretagsform     text CHECK (foretagsform IN ('ab', 'enskild', 'uf'));
-- AB och enskild firma
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS orgnr            text CHECK (orgnr ~ '^\d{6}-\d{4}$');
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS registrerat_namn text;
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS f_skatt          boolean;
-- UF-företag
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS uf_namn          text;
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS skola_ort        text;
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS delagare         text[];
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS larare_namn      text;
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS larare_mejl      text;
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS lasar            text CHECK (lasar ~ '^\d{4}/\d{4}$');
