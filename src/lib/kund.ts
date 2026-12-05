// Regler för kundens uppgifter – delas av formulären (webbläsaren) och servern.

export type KundFields = { namn: string; telefon: string; mejl: string };
export type KundErrors = Partial<Record<keyof KundFields, string>>;

export const KUND_LIMITS = { namn: 80, telefon: 20, mejl: 200 } as const;

/** Telefonnummer som det skrivs, utan extra mellanslag. Null om det inte ser ut som ett nummer. */
export function normalizePhone(value: string): string | null {
  const v = value.trim().replace(/\s+/g, " ");
  const digits = v.replace(/\D/g, "");
  if (!/^\+?[\d\s-]+$/.test(v) || digits.length < 7 || digits.length > 15 || v.length > KUND_LIMITS.telefon) return null;
  return v;
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.trim().length <= KUND_LIMITS.mejl;
}

export function validateKund(f: KundFields): KundErrors {
  const e: KundErrors = {};
  const namn = f.namn.trim();
  if (!namn) e.namn = "Skriv ditt namn.";
  else if (namn.length > KUND_LIMITS.namn) e.namn = `Högst ${KUND_LIMITS.namn} tecken.`;
  if (!normalizePhone(f.telefon)) e.telefon = "Skriv ett telefonnummer, t.ex. 070-123 45 67.";
  if (!isEmail(f.mejl)) e.mejl = "Skriv en giltig mejladress.";
  return e;
}

/** Läs uppgifterna ur ett formulär (servern). */
export function readKundForm(f: FormData): KundFields {
  const s = (k: string, max: number) => String(f.get(k) ?? "").slice(0, max + 50);
  return { namn: s("namn", KUND_LIMITS.namn), telefon: s("telefon", KUND_LIMITS.telefon), mejl: s("mejl", KUND_LIMITS.mejl) };
}

/** Rensade värden att spara (bara efter validateKund utan fel). */
export function cleanKund(f: KundFields): KundFields {
  return { namn: f.namn.trim().replace(/\s+/g, " "), telefon: normalizePhone(f.telefon) as string, mejl: f.mejl.trim().toLowerCase() };
}
