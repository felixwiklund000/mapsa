"use server";

import { redirect } from "next/navigation";
import { createLoginToken, isAdminEmail, startSessionFor } from "@/lib/admin-auth";
import { checkPasswordLogin, LOGIN_FAIL, LOGIN_LOCKED, readLoginForm, type PasswordLoginState } from "@/lib/password-login";
import { sendLoginLink } from "@/lib/mail";
import { siteUrl } from "@/lib/site-url";

import type { LoginState } from "@/components/login-form";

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
  const url = `${await siteUrl()}/admin/logga-in/verifiera?t=${encodeURIComponent(token)}`;

  const ok = await sendLoginLink(email, url, "admin");
  // Bara under utveckling, när inget mejl kan skickas: visa länken direkt.
  if (!ok && process.env.NODE_ENV !== "production") return { sent: true, email, devLink: url };
  if (!ok) return { sent: false, email, error: "Mejlet kunde inte skickas just nu. Försök igen om en stund." };
  return { sent: true, email };
}

/** Admin: logga in med mejl och lösenord. Bara adresser i ADMIN_EMAILS släpps in. */
export async function loginAdminWithPassword(_prev: PasswordLoginState, formData: FormData): Promise<PasswordLoginState> {
  const { email, password, valid } = readLoginForm(formData);
  if (!valid) return { email, error: LOGIN_FAIL };
  const result = await checkPasswordLogin("admin", email, password, isAdminEmail(email));
  if (result === "last") return { email, error: LOGIN_LOCKED };
  if (result === "fel") return { email, error: LOGIN_FAIL };
  if (!(await startSessionFor(email))) return { email, error: "Inloggningen är inte inställd just nu." };
  redirect("/admin");
}
