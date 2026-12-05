"use server";

import type { LoginState } from "@/components/login-form";
import { redirect } from "next/navigation";
import { kontoExists, passwordRecord, recordPasswordFailure, recordPasswordSuccess } from "@/lib/db/konto";
import { createKontoLoginToken, startKontoSessionFor } from "@/lib/konto-auth";
import { burnPasswordTime, PASSWORD_MAX, verifyPassword } from "@/lib/password";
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

export type PasswordLoginState = { email: string; error: string } | null;

const LOGIN_FAIL = "Fel mejladress eller lösenord.";

/** Logga in med mejl och lösenord. Samma svar oavsett om adressen finns. */
export async function loginWithPassword(_prev: PasswordLoginState, formData: FormData): Promise<PasswordLoginState> {
  const email = String(formData.get("mejl") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(formData.get("losenord") ?? "").slice(0, PASSWORD_MAX);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) return { email, error: LOGIN_FAIL };

  const record = await passwordRecord(email);
  if (!record) {
    await burnPasswordTime(password);
    return { email, error: LOGIN_FAIL };
  }
  if (record.locked) return { email, error: "För många försök. Vänta 15 minuter, eller logga in med länk på mejlen." };
  if (!(await verifyPassword(password, record.hash))) {
    await recordPasswordFailure(email);
    return { email, error: LOGIN_FAIL };
  }
  await recordPasswordSuccess(email);
  if (!(await startKontoSessionFor(email))) return { email, error: "Inloggningen är inte inställd just nu." };
  redirect("/konto");
}
