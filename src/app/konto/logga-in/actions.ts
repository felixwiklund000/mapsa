"use server";

import type { LoginState } from "@/components/login-form";
import { kontoExists } from "@/lib/db/konto";
import { createKontoLoginToken } from "@/lib/konto-auth";
import { sendLoginLink } from "@/lib/mail";
import { siteUrl } from "@/lib/site-url";

// Enkel spärr: högst 5 länkar per adress och kvart (per serverinstans).
const recent = new Map<string, number[]>();

export async function requestKontoLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("mejl") ?? "").trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, email, error: "Skriv en giltig mejladress." };

  const now = Date.now();
  const times = (recent.get(email) ?? []).filter((t) => t > now - 15 * 60_000);
  if (times.length >= 5) return { sent: true, email };
  recent.set(email, [...times, now]);

  // Samma svar oavsett om adressen finns – så går det inte att lista ut vilka som är kunder.
  if (!(await kontoExists(email))) {
    await new Promise((r) => setTimeout(r, 600));
    return { sent: true, email };
  }
  const token = createKontoLoginToken(email);
  if (!token) return { sent: false, email, error: "Inloggningen är inte inställd just nu." };
  const url = `${await siteUrl()}/konto/logga-in/verifiera?t=${encodeURIComponent(token)}`;
  const ok = await sendLoginLink(email, url, "konto");
  if (!ok && process.env.NODE_ENV !== "production") return { sent: true, email, devLink: url };
  if (!ok) return { sent: false, email, error: "Mejlet kunde inte skickas just nu. Försök igen om en stund." };
  return { sent: true, email };
}
