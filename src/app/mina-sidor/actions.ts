"use server";

// Kundernas åtgärder (/mina-sidor). Varje åtgärd som ändrar något tar kundens
// id från inloggningen (cookien) – aldrig från formuläret. Allt kontrolleras
// här på nytt; formuläret i webbläsaren kan inte litas på.

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  createKund,
  deleteKund,
  kundHash,
  kundIdByEmail,
  kundLoginRecord,
  recordKundFailure,
  recordKundSuccess,
  removeKundBild,
  setKundBild,
  setKundHash,
  updateKund,
} from "@/lib/db/kunder";
import { after } from "next/server";
import { sendBookingMail } from "@/lib/booking-mail";
import { cancelKundBooking } from "@/lib/db/bookings";
import { sniffImage } from "@/lib/image-type";
import { cleanKund, isEmail, readKundForm, validateKund } from "@/lib/kund";
import {
  createKundResetToken,
  endKundSession,
  getKundId,
  safeBack,
  startKundSession,
  verifyKundResetToken,
} from "@/lib/kund-auth";
import { sendKundResetLink } from "@/lib/mail";
import { burnPasswordTime, hashPassword, PASSWORD_MAX, verifyPassword } from "@/lib/password";
import { LOGIN_FAIL } from "@/lib/password-login";
import { newPasswordProblem } from "@/lib/password-rules";
import { rateLimit } from "@/lib/request-guard";
import { siteUrl } from "@/lib/site-url";

export type KundFormState = {
  ok?: boolean;
  error?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  devLink?: string;
} | null;

const NOT_SET_UP = "Inloggningen är inte inställd just nu.";
const password = (f: FormData, key = "losenord") => String(f.get(key) ?? "").slice(0, PASSWORD_MAX + 1);

/** Spärr per besökare (IP), räknad i minnet per serverinstans. */
async function limited(name: string, max: number, windowMs: number): Promise<boolean> {
  return !rateLimit({ headers: await headers() } as Request, name, max, windowMs);
}

// ---------- Skapa konto, logga in, logga ut ----------

export async function createKundAccount(_prev: KundFormState, f: FormData): Promise<KundFormState> {
  const fields = readKundForm(f);
  const values = { ...fields };
  const errors: Record<string, string> = { ...validateKund(fields) };
  const pw = newPasswordProblem(password(f), password(f, "upprepa"));
  if (pw?.field) errors[pw.field] = pw.error as string;
  if (Object.keys(errors).length > 0) return { errors, values };
  if (await limited("kund-skapa", 10, 60 * 60_000)) return { error: "För många försök. Vänta en stund och försök igen.", values };

  const clean = cleanKund(fields);
  const id = await createKund({ ...clean, hash: await hashPassword(password(f)) });
  if (id === "finns") return { errors: { mejl: "Det finns redan ett konto med den mejladressen. Logga in i stället." }, values };
  if (!(await startKundSession(id))) return { error: NOT_SET_UP, values };
  redirect(safeBack(f.get("tillbaka")));
}

/** Samma svar oavsett om adressen har ett konto. */
export async function loginKund(_prev: KundFormState, f: FormData): Promise<KundFormState> {
  const email = String(f.get("mejl") ?? "").trim().toLowerCase().slice(0, 200);
  const pw = password(f);
  const values = { mejl: email };
  if (!isEmail(email) || !pw) return { error: LOGIN_FAIL, values };
  if (await limited("kund-login", 30, 15 * 60_000)) return { error: "För många försök. Vänta en stund och försök igen.", values };

  const record = await kundLoginRecord(email);
  if (!record) {
    await burnPasswordTime(pw);
    return { error: LOGIN_FAIL, values };
  }
  if (record.locked) return { error: "För många försök. Vänta 15 minuter, eller välj ett nytt lösenord via ”Glömt lösenord”.", values };
  if (!(await verifyPassword(pw, record.hash))) {
    await recordKundFailure(record.id);
    return { error: LOGIN_FAIL, values };
  }
  await recordKundSuccess(record.id);
  if (!(await startKundSession(record.id))) return { error: NOT_SET_UP, values };
  redirect(safeBack(f.get("tillbaka")));
}

export async function logoutKund(): Promise<void> {
  await endKundSession();
  redirect("/");
}

// ---------- Glömt lösenord ----------

// Högst 5 länkar per adress och kvart (per serverinstans).
const recentResets = new Map<string, number[]>();

export async function requestKundReset(_prev: KundFormState, f: FormData): Promise<KundFormState> {
  const email = String(f.get("mejl") ?? "").trim().toLowerCase().slice(0, 200);
  if (!isEmail(email)) return { errors: { mejl: "Skriv en giltig mejladress." }, values: { mejl: email } };

  const now = Date.now();
  const times = (recentResets.get(email) ?? []).filter((t) => t > now - 15 * 60_000);
  if (times.length >= 5) return { ok: true, values: { mejl: email } };
  recentResets.set(email, [...times, now]);

  // Samma svar oavsett om adressen har ett konto.
  const kund = await kundIdByEmail(email);
  if (!kund) {
    await new Promise((r) => setTimeout(r, 600));
    return { ok: true, values: { mejl: email } };
  }
  const token = createKundResetToken(kund.id, kund.hash);
  if (!token) return { error: NOT_SET_UP, values: { mejl: email } };
  const url = `${await siteUrl()}/mina-sidor/nytt-losenord?t=${encodeURIComponent(token)}`;
  const sent = await sendKundResetLink(email, url);
  if (!sent && process.env.NODE_ENV !== "production") return { ok: true, values: { mejl: email }, devLink: url };
  if (!sent) return { error: "Mejlet kunde inte skickas just nu. Försök igen om en stund.", values: { mejl: email } };
  return { ok: true, values: { mejl: email } };
}

export async function resetKundPassword(_prev: KundFormState, f: FormData): Promise<KundFormState> {
  const id = await verifyKundResetToken(String(f.get("t") ?? ""), kundHash);
  if (!id) return { error: "Länken gäller inte längre. Be om en ny." };
  const pw = newPasswordProblem(password(f), password(f, "upprepa"));
  if (pw?.field) return { errors: { [pw.field]: pw.error as string } };
  await setKundHash(id, await hashPassword(password(f)));
  if (!(await startKundSession(id))) return { error: NOT_SET_UP };
  redirect("/mina-sidor");
}

// ---------- Inställningar (kräver inloggning) ----------

async function kundId(): Promise<number> {
  const id = await getKundId();
  if (!id) redirect("/mina-sidor/logga-in");
  return id;
}

export async function saveKundProfile(_prev: KundFormState, f: FormData): Promise<KundFormState> {
  const id = await kundId();
  const fields = readKundForm(f);
  const errors = validateKund(fields);
  if (Object.keys(errors).length > 0) return { errors: errors as Record<string, string>, values: { ...fields } };
  const res = await updateKund(id, cleanKund(fields));
  if (res === "finns") return { errors: { mejl: "Det finns redan ett konto med den mejladressen." }, values: { ...fields } };
  revalidatePath("/mina-sidor", "layout");
  return { ok: true };
}

export async function uploadKundBild(_prev: KundFormState, f: FormData): Promise<KundFormState> {
  const id = await kundId();
  const file = f.get("bild");
  if (!(file instanceof File) || file.size === 0) return { error: "Välj en bild." };
  if (file.size > 900_000) return { error: "Bilden är för stor. Prova en mindre." };
  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(data);
  if (!mime) return { error: "Bara JPG, PNG eller WebP." };
  await setKundBild(id, mime, data);
  revalidatePath("/mina-sidor", "layout");
  return { ok: true };
}

export async function removeKundBildAction(): Promise<void> {
  await removeKundBild(await kundId());
  revalidatePath("/mina-sidor", "layout");
}

export async function changeKundPassword(_prev: KundFormState, f: FormData): Promise<KundFormState> {
  const id = await kundId();
  const hash = await kundHash(id);
  if (!hash || !(await verifyPassword(password(f, "nuvarande"), hash))) return { errors: { nuvarande: "Fel lösenord." } };
  const pw = newPasswordProblem(password(f), password(f, "upprepa"));
  if (pw?.field) return { errors: { [pw.field]: pw.error as string } };
  await setKundHash(id, await hashPassword(password(f)));
  return { ok: true };
}

/** Raderar kontot efter att lösenordet skrivits in som bekräftelse. */
export async function deleteKundAccount(_prev: KundFormState, f: FormData): Promise<KundFormState> {
  const id = await kundId();
  const hash = await kundHash(id);
  if (!hash || !(await verifyPassword(password(f, "bekrafta"), hash))) return { errors: { bekrafta: "Fel lösenord." } };
  await deleteKund(id);
  await endKundSession();
  redirect("/mina-sidor/logga-in?raderat=1");
}

/** Kunden avbryter en egen bokning (bara Skickad eller Ej betald). Tiden blir ledig igen. */
export async function cancelBookingAction(f: FormData): Promise<void> {
  const id = Number(f.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const kundId = await getKundId();
  if (!kundId) redirect(`/mina-sidor/logga-in?tillbaka=${encodeURIComponent(`/mina-sidor/bokningar/${id}`)}`);
  const ok = await cancelKundBooking(id, kundId);
  if (ok) after(() => sendBookingMail("avbruten", id));
  revalidatePath("/mina-sidor/bokningar");
  revalidatePath("/konto/bokningar");
  revalidatePath("/konto/schema");
  redirect(`/mina-sidor/bokningar/${id}${ok ? "?avbruten=1" : "?fel=status"}`);
}
