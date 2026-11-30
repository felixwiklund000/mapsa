"use server";

// Adminpanelens åtgärder. Varje action kollar inloggningen först – en server
// action är en vanlig POST-adress och får aldrig lita på att sidan var skyddad.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, requireAdmin } from "@/lib/admin-auth";
import {
  approveApplication,
  deleteApplication,
  deleteCompany,
  setApplicationStatus,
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

export async function approve(formData: FormData) {
  await requireAdmin();
  await approveApplication(idFrom(formData));
  refresh();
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

export async function removeCompany(formData: FormData) {
  await requireAdmin();
  await deleteCompany(idFrom(formData));
  refresh();
}

export async function logout() {
  await endSession();
  redirect("/admin/logga-in");
}
