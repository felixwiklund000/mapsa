// Inloggning till adminpanelen (/admin) med en länk på mejl ("magic link").
//
// 1. Man skriver sin mejladress på /admin/logga-in. Finns den i ADMIN_EMAILS
//    skickas en länk som gäller i 15 minuter (svaret är detsamma oavsett, så
//    ingen kan ta reda på vilka adresser som är admin).
// 2. Länken (/admin/logga-in/verifiera) ger en inloggning som gäller i 30 dagar:
//    en signerad cookie (se auth-token.ts), httpOnly, secure, bara för /admin.
//
// Miljövariabler (Vercel):
//   ADMIN_EMAILS          – vilka som får logga in, kommaseparerat
//   ADMIN_SESSION_SECRET  – hemlig nyckel för signaturerna (minst 32 tecken).
//                           Byt den för att logga ut alla direkt.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cookieFromHeader, signToken, verifyToken } from "./auth-token.ts";

export const ADMIN_COOKIE = "mapsa_admin";
const LINK_TTL_MS = 15 * 60_000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60_000;

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  return adminEmails().includes(email.trim().toLowerCase());
}

/** Fortfarande admin? (tas någon bort ur ADMIN_EMAILS slutar inloggningen gälla) */
function verify(token: string | null | undefined, purpose: string): string | null {
  const e = verifyToken(token, purpose);
  return e && isAdminEmail(e) ? e : null;
}

/** Länk-token för inloggningsmejlet (15 min). */
export function createLoginToken(email: string): string | null {
  return signToken(email, "login", LINK_TTL_MS);
}

/** Byt en giltig länk mot en inloggning (cookie). Bara i route handlers/server actions. */
export async function startSession(loginToken: string | null): Promise<boolean> {
  const email = verify(loginToken, "login");
  if (!email) return false;
  return startSessionFor(email);
}

/** Inloggning efter rätt lösenord. Adressen måste fortfarande stå i ADMIN_EMAILS. */
export async function startSessionFor(email: string): Promise<boolean> {
  if (!isAdminEmail(email)) return false;
  const session = signToken(email, "session", SESSION_TTL_MS);
  if (!session) return false;
  const store = await cookies();
  store.set(ADMIN_COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return true;
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete({ name: ADMIN_COOKIE, path: "/admin" });
}

/** Inloggad admin (mejladressen), eller null. */
export async function getAdmin(): Promise<string | null> {
  await connection(); // inloggningen kollas vid varje anrop, aldrig i förväg
  const store = await cookies();
  return verify(store.get(ADMIN_COOKIE)?.value, "session");
}

/** Används överst i varje adminsida och server action. */
export async function requireAdmin(): Promise<string> {
  const email = await getAdmin();
  if (!email) redirect("/logga-in?som=admin");
  return email;
}

/** Samma koll för route handlers (där redirect inte passar). */
export function sessionFromCookieHeader(header: string | null): string | null {
  return verify(cookieFromHeader(header, ADMIN_COOKIE), "session");
}
