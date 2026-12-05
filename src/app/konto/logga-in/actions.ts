"use server";

import type { LoginState } from "@/components/login-form";
import { redirect } from "next/navigation";
import { kontoExists } from "@/lib/db/konto";
import { createKontoLoginToken, startKontoSessionFor } from "@/lib/konto-auth";
import { checkPasswordLogin, LOGIN_FAIL, LOGIN_LOCKED, readLoginForm, type PasswordLoginState } from "@/lib/password-login";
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

/** Logga in med mejl och lösenord. Samma svar oavsett om adressen finns. */
export async function loginWithPassword(_prev: PasswordLoginState, formData: FormData): Promise<PasswordLoginState> {
  const { email, password, valid } = readLoginForm(formData);
  if (!valid) return { email, error: LOGIN_FAIL };
  const result = await checkPasswordLogin("konto", email, password);
  if (result === "last") return { email, error: LOGIN_LOCKED };
  if (result === "fel") return { email, error: LOGIN_FAIL };
  if (!(await startKontoSessionFor(email))) return { email, error: "Inloggningen är inte inställd just nu." };
  redirect("/konto");
}
