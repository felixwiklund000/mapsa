// Gemensam kontroll för inloggning med lösenord (företag och admin).
// Samma svar och ungefär samma tid oavsett om adressen har ett lösenord.

import { passwordRecord, recordPasswordFailure, recordPasswordSuccess, type PasswordKind } from "./db/passwords.ts";
import { burnPasswordTime, PASSWORD_MAX, verifyPassword } from "./password.ts";

export type PasswordLoginState = { email: string; error: string } | null;

export const LOGIN_FAIL = "Fel mejladress eller lösenord.";
export const LOGIN_LOCKED = "För många försök. Vänta 15 minuter, eller logga in med länk på mejlen.";

export function readLoginForm(formData: FormData): { email: string; password: string; valid: boolean } {
  const email = String(formData.get("mejl") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(formData.get("losenord") ?? "").slice(0, PASSWORD_MAX);
  return { email, password, valid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && password.length > 0 };
}

/** "ok", "fel" (fel adress eller lösenord) eller "last" (för många fel). allowed=false: räkna som fel. */
export async function checkPasswordLogin(kind: PasswordKind, email: string, password: string, allowed = true): Promise<"ok" | "fel" | "last"> {
  const record = allowed ? await passwordRecord(kind, email) : null;
  if (!record) {
    await burnPasswordTime(password);
    return "fel";
  }
  if (record.locked) return "last";
  if (!(await verifyPassword(password, record.hash))) {
    await recordPasswordFailure(kind, email);
    return "fel";
  }
  await recordPasswordSuccess(kind, email);
  return "ok";
}
