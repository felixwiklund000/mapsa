// Företagens inloggning till /konto, med länk på mejl – samma upplägg som
// adminpanelen (auth-token.ts) men egen cookie (mapsa_konto, bara /konto) och
// egna syften, så att inloggningarna aldrig kan blandas ihop.
//
// Man loggar in med mejladressen företaget anmälde sig med – med länk på mejl,
// eller med ett lösenord om man skapat ett (supabase/losenord.sql). Den som är
// inloggad ser och ändrar bara företag och anmälningar med just den adressen.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { signToken, verifyToken } from "./auth-token.ts";

export const KONTO_COOKIE = "mapsa_konto";
const LINK_TTL_MS = 15 * 60_000;
/** Länken i godkännandemejlet: gäller längre, mejlet kan läsas senare. */
const WELCOME_TTL_MS = 7 * 24 * 60 * 60_000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60_000;

export function createKontoLoginToken(email: string, welcome = false): string | null {
  return signToken(email, "konto-login", welcome ? WELCOME_TTL_MS : LINK_TTL_MS);
}

export async function startKontoSession(loginToken: string | null): Promise<boolean> {
  const email = verifyToken(loginToken, "konto-login");
  if (!email) return false;
  return startKontoSessionFor(email);
}

/** Inloggning efter rätt lösenord (kontrollerat av anroparen). Bara i server actions. */
export async function startKontoSessionFor(email: string): Promise<boolean> {
  const session = signToken(email, "konto-session", SESSION_TTL_MS);
  if (!session) return false;
  const store = await cookies();
  store.set(KONTO_COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/konto",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return true;
}

export async function endKontoSession(): Promise<void> {
  const store = await cookies();
  store.delete({ name: KONTO_COOKIE, path: "/konto" });
}

export async function getKontoEmail(): Promise<string | null> {
  await connection();
  const store = await cookies();
  return verifyToken(store.get(KONTO_COOKIE)?.value, "konto-session");
}

export async function requireKonto(): Promise<string> {
  const email = await getKontoEmail();
  if (!email) redirect("/logga-in");
  return email;
}
