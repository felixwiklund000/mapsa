"use server";

import { headers } from "next/headers";
import { createLoginToken, isAdminEmail } from "@/lib/admin-auth";
import { sendLoginLink } from "@/lib/mail";

export type LoginState = { sent: boolean; email: string; devLink?: string; error?: string } | null;

// Enkel spärr: högst 5 länkar per adress och kvart (per serverinstans).
const recent = new Map<string, number[]>();

export async function requestLoginLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("mejl") ?? "").trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, email, error: "Skriv en giltig mejladress." };

  const now = Date.now();
  const times = (recent.get(email) ?? []).filter((t) => t > now - 15 * 60_000);
  if (times.length >= 5) return { sent: true, email }; // säg inget mer
  recent.set(email, [...times, now]);

  // Samma svar oavsett om adressen är admin – så går det inte att lista ut.
  if (!isAdminEmail(email)) {
    await new Promise((r) => setTimeout(r, 600));
    return { sent: true, email };
  }

  const token = createLoginToken(email);
  if (!token) return { sent: false, email, error: "Inloggningen är inte inställd (ADMIN_SESSION_SECRET saknas)." };
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "mapsa-eight.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/admin/logga-in/verifiera?t=${encodeURIComponent(token)}`;

  const ok = await sendLoginLink(email, url);
  // Bara under utveckling, när inget mejl kan skickas: visa länken direkt.
  if (!ok && process.env.NODE_ENV !== "production") return { sent: true, email, devLink: url };
  if (!ok) return { sent: false, email, error: "Mejlet kunde inte skickas just nu. Försök igen om en stund." };
  return { sent: true, email };
}
