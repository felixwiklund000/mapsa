-- Hur kunder ska boka (steg 5 i anmälan, /foretag#anmal): egen bokningslänk
-- eller Mapsas bokningssystem. Sparas på anmälan; det godkända företaget når
-- uppgifterna via ansokningar.practitioner_id. Själva bokningsflödet för
-- kunder finns inte än.
-- Alla nya kolumner är tomma för anmälningar som kom in före ändringen.
-- Kör efter setup.sql. Går att köra flera gånger.

-- Länken saknas när man valt Mapsas bokningssystem.
ALTER TABLE ansokningar ALTER COLUMN bokningslank DROP NOT NULL;

ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS bokningstyp          text CHECK (bokningstyp IN ('egen_lank', 'mapsa'));
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS mapsa_bokning_status text CHECK (mapsa_bokning_status IN ('ej_uppsatt', 'uppsatt'));
-- Betalningsmetoderna styrs av PAYMENT_METHODS i src/lib/signup.ts – ingen fast lista här,
-- så att t.ex. banköverföring kan läggas till utan migrering.
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS betalningsmetod      text CHECK (betalningsmetod ~ '^[a-z_]{2,30}$');
ALTER TABLE ansokningar ADD COLUMN IF NOT EXISTS swishnummer          text CHECK (swishnummer ~ '^(07\d{8}|123\d{7})$');
