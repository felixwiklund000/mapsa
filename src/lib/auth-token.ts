// Signerade tokens för inloggning med länk på mejl (admin och företag).
// Formen är base64url(JSON).base64url(HMAC-SHA256). Nyckeln är
// ADMIN_SESSION_SECRET (minst 32 tecken); varje token har ett syfte (p) så
// att en företagsinloggning aldrig kan användas som admin, och tvärtom.

import { createHmac, timingSafeEqual } from "node:crypto";

export type TokenPayload = { e: string; x: number; p: string };

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  // Bara under utveckling: en fast nyckel så att det går att testa lokalt.
  return process.env.NODE_ENV !== "production" ? "endast-lokal-utveckling-inte-hemlig-0000" : null;
}

export function signToken(email: string, purpose: string, ttlMs: number): string | null {
  const key = secret();
  if (!key) return null;
  const p: TokenPayload = { e: email.trim().toLowerCase(), x: Date.now() + ttlMs, p: purpose };
  const body = Buffer.from(JSON.stringify(p)).toString("base64url");
  const mac = createHmac("sha256", key).update(body).digest("base64url");
  return `${body}.${mac}`;
}

/** Mejladressen om token är äkta, inte gått ut och har rätt syfte – annars null. */
export function verifyToken(token: string | undefined | null, purpose: string): string | null {
  const key = secret();
  if (!key || !token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenPayload;
    if (p.p !== purpose || typeof p.e !== "string" || typeof p.x !== "number" || p.x < Date.now()) return null;
    return p.e;
  } catch {
    return null;
  }
}

/** Värdet på en cookie ur en Cookie-header (för route handlers). */
export function cookieFromHeader(header: string | null, name: string): string | null {
  const v = header
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
  return v ? decodeURIComponent(v) : null;
}
