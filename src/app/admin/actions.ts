"use server";

// Adminpanelens åtgärder. Varje action kollar inloggningen först – en server
// action är en vanlig POST-adress och får aldrig lita på att sidan var skyddad.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { endSession, requireAdmin } from "@/lib/admin-auth";
import { createKontoLoginToken } from "@/lib/konto-auth";
import { sendApprovalMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site-url";
import { deleteRating } from "@/lib/db/ratings";
import { deleteCustomCategory } from "@/lib/db/categories";
import { removePassword, savePasswordHash } from "@/lib/db/passwords";
import { hashPassword, PASSWORD_MAX } from "@/lib/password";
import { newPasswordProblem, type PasswordState } from "@/lib/password-rules";
import {
  approveApplication,
  deleteApplication,
  deleteCompany,
  setApplicationStatus,
  setCompanyLevel,
  setCompanyStatus,
} from "@/lib/db/admin";

function idFrom(formData: FormData): number {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) throw new Error("Ogiltigt id");
  return id;
}

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/karta");
  revalidatePath("/");
}

// Godkänn: företaget läggs upp på kartan och får ett mejl med en
// inloggningslänk (7 dagar) till sin egen sida (/konto).
export async function approve(formData: FormData) {
  await requireAdmin();
  const done = await approveApplication(idFrom(formData));
  refresh();
  if (!done.nytt) return;
  const site = await siteUrl();
  const token = createKontoLoginToken(done.mejl, true);
  after(() =>
    sendApprovalMail({
      to: done.mejl,
      name: done.foretagsnamn,
      contact: done.kontaktnamn,
      loginUrl: token ? `${site}/konto/logga-in/verifiera?t=${encodeURIComponent(token)}` : `${site}/konto`,
      profileUrl: `${site}/utovare/${done.slug}`,
    }),
  );
}

export async function reject(formData: FormData) {
  await requireAdmin();
  await setApplicationStatus(idFrom(formData), "nekad");
  refresh();
}

export async function reopen(formData: FormData) {
  await requireAdmin();
  await setApplicationStatus(idFrom(formData), "ny");
  refresh();
}

export async function removeApplication(formData: FormData) {
  await requireAdmin();
  await deleteApplication(idFrom(formData));
  refresh();
}

export async function setVisibility(formData: FormData) {
  await requireAdmin();
  const status = formData.get("status") === "publicerad" ? "publicerad" : "inaktiv";
  await setCompanyStatus(idFrom(formData), status);
  refresh();
}

/** Sätt ett företags plan för hand (tills betalningen är byggd). */
export async function setLevel(formData: FormData) {
  await requireAdmin();
  const level = String(formData.get("level"));
  if (level !== "grundlistning" && level !== "bas" && level !== "mellan" && level !== "vip") throw new Error("Ogiltig plan");
  await setCompanyLevel(idFrom(formData), level);
  refresh();
}

export async function removeCompany(formData: FormData) {
  await requireAdmin();
  await deleteCompany(idFrom(formData));
  refresh();
}

export async function logout() {
  await endSession();
  redirect("/logga-in?som=admin");
}

// Ta bort ett stjärnbetyg (t.ex. ett misstänkt falskt).
export async function removeRating(formData: FormData) {
  await requireAdmin();
  await deleteRating(idFrom(formData));
  refresh();
  revalidatePath("/topplista");
}

export async function removeCategory(formData: FormData) {
  await requireAdmin();
  const slug = String(formData.get("slug") ?? "").slice(0, 40);
  if (slug) await deleteCustomCategory(slug);
  revalidatePath("/admin/installningar");
}

/** Skapa eller byt ditt eget adminlösenord. */
export async function setAdminPassword(_prev: PasswordState, f: FormData): Promise<PasswordState> {
  const email = await requireAdmin();
  const password = String(f.get("losenord") ?? "").slice(0, PASSWORD_MAX + 1);
  const problem = newPasswordProblem(password, String(f.get("upprepa") ?? ""));
  if (problem) return problem;
  await savePasswordHash("admin", email, await hashPassword(password));
  revalidatePath("/admin/installningar");
  return { ok: true };
}

export async function removeAdminPassword() {
  const email = await requireAdmin();
  await removePassword("admin", email);
  revalidatePath("/admin/installningar");
}
