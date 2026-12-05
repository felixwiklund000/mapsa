// Kundernas inloggning (/mina-sidor). Samma signerade token som admin och
// företag (auth-token.ts) men egen cookie (mapsa_kund) och egna syften, så att
// en kundinloggning aldrig kan användas som företag eller admin – och tvärtom.
//
// Token bär kundens id (inte mejladressen), så att inloggningen håller även
// om kunden byter adress. Raderas kontot slutar inloggningen gälla direkt,
// eftersom kunden inte längre finns i databasen.
//
// Cookien gäller hela sajten (path "/"), eftersom bokningen (/boka/…) också
// behöver veta vem som är inloggad.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { signToken, verifyToken } from "./auth-token.ts";
import { getKund, type Kund } from "./db/kunder.ts";

export const KUND_COOKIE = "mapsa_kund";
const SESSION_TTL_MS = 30 * 24 * 60 * 60_000;
const RESET_TTL_MS = 30 * 60_000;

/** Logga in kunden (efter rätt lösenord eller nytt konto). Bara i server actions. */
export async function startKundSession(id: number): Promise<boolean> {
  const session = signToken(String(id), "kund-session", SESSION_TTL_MS);
  if (!session) return false;
  const store = await cookies();
  store.set(KUND_COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return true;
}

export async function endKundSession(): Promise<void> {
  const store = await cookies();
  store.delete({ name: KUND_COOKIE, path: "/" });
}

export async function getKundId(): Promise<number | null> {
  await connection();
  const store = await cookies();
  const v = verifyToken(store.get(KUND_COOKIE)?.value, "kund-session");
  const id = Number(v);
  return v && Number.isInteger(id) && id > 0 ? id : null;
}

/** Den inloggade kunden, eller null (inte inloggad, eller kontot raderat). */
export async function currentKund(): Promise<Kund | null> {
  const id = await getKundId();
  return id ? getKund(id) : null;
}

/** Kräver inloggning. Annars till inloggningen, och tillbaka hit efteråt. */
export async function requireKund(back = "/mina-sidor"): Promise<Kund> {
  const kund = await currentKund();
  if (!kund) redirect(`/mina-sidor/logga-in?tillbaka=${encodeURIComponent(safeBack(back))}`);
  return kund;
}

/** Bara interna adresser godtas som "tillbaka" – annars Mina sidor. */
export function safeBack(value: unknown): string {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\") || v.length > 300 || /[\u0000-\u001f]/.test(v)) return "/mina-sidor";
  return v;
}

// ---------- Glömt lösenord ----------
// Länken bär kundens id och en bit av den nuvarande lösenordshashen. När
// lösenordet bytts slutar länken därför att fungera.

const fingerprint = (hash: string) => hash.slice(-12).toLowerCase();

export function createKundResetToken(id: number, hash: string): string | null {
  return signToken(`${id}.${fingerprint(hash)}`, "kund-reset", RESET_TTL_MS);
}

/** Kundens id om länken är äkta, inte gått ut och lösenordet inte bytts sedan dess. */
export function verifyKundResetToken(token: string | null | undefined, currentHash: (id: number) => Promise<string | null>): Promise<number | null> {
  const v = verifyToken(token, "kund-reset");
  const [idPart, fp] = v?.split(".") ?? [];
  const id = Number(idPart);
  if (!fp || !Number.isInteger(id) || id <= 0) return Promise.resolve(null);
  return currentHash(id).then((hash) => (hash && fingerprint(hash) === fp ? id : null));
}
