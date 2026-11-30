// Inloggning till adminpanelen (/admin) med en länk på mejl ("magic link").
//
// 1. Man skriver sin mejladress på /admin/logga-in. Finns den i ADMIN_EMAILS
//    skickas en länk som gäller i 15 minuter (svaret är detsamma oavsett, så
//    ingen kan ta reda på vilka adresser som är admin).
// 2. Länken (/admin/logga-in/verifiera) ger en inloggning som gäller i 30 dagar:
//    en signerad cookie (HMAC-SHA256), httpOnly, secure, bara för /admin.
//
// Miljövariabler (Vercel):
//   ADMIN_EMAILS          – vilka som får logga in, kommaseparerat
//   ADMIN_SESSION_SECRET  – hemlig nyckel för signaturerna (minst 32 tecken).
//                           Byt den för att logga ut alla direkt.
//
// Samma upplägg kan användas för företagens egen inloggning senare.

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";

export const ADMIN_COOKIE = "mapsa_admin";
const LINK_TTL_MS = 15 * 60_000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60_000;

type Payload = { e: string; x: number; p: "login" | "session" };

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  // Bara under utveckling: en fast nyckel så att det går att testa lokalt.
  return process.env.NODE_ENV !== "production" ? "endast-lokal-utveckling-inte-hemlig-0000" : null;
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  return adminEmails().includes(email.trim().toLowerCase());
}

function sign(p: Payload): string | null {
  const key = secret();
  if (!key) return null;
  const body = Buffer.from(JSON.stringify(p)).toString("base64url");
  const mac = createHmac("sha256", key).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function verify(token: string | undefined, purpose: Payload["p"]): Payload | null {
  const key = secret();
  if (!key || !token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Payload;
    if (p.p !== purpose || typeof p.e !== "string" || typeof p.x !== "number" || p.x < Date.now()) return null;
    // Fortfarande admin? (tas någon bort ur ADMIN_EMAILS slutar inloggningen gälla)
    return isAdminEmail(p.e) ? p : null;
  } catch {
    return null;
  }
}

/** Länk-token för inloggningsmejlet (15 min). */
export function createLoginToken(email: string): string | null {
  return sign({ e: email.trim().toLowerCase(), x: Date.now() + LINK_TTL_MS, p: "login" });
}

/** Byt en giltig länk mot en inloggning (cookie). Bara i route handlers/server actions. */
export async function startSession(loginToken: string | null): Promise<boolean> {
  const p = verify(loginToken ?? undefined, "login");
  if (!p) return false;
  const session = sign({ e: p.e, x: Date.now() + SESSION_TTL_MS, p: "session" });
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
  return verify(store.get(ADMIN_COOKIE)?.value, "session")?.e ?? null;
}

/** Används överst i varje adminsida och server action. */
export async function requireAdmin(): Promise<string> {
  const email = await getAdmin();
  if (!email) redirect("/admin/logga-in");
  return email;
}

/** Samma koll för route handlers (där redirect inte passar). */
export function sessionFromCookieHeader(header: string | null): string | null {
  const value = header
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${ADMIN_COOKIE}=`))
    ?.slice(ADMIN_COOKIE.length + 1);
  return verify(value ? decodeURIComponent(value) : undefined, "session")?.e ?? null;
}
