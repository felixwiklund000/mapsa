"use server";

// Företagens åtgärder. Varje action kollar inloggningen, och databasfrågorna
// kollar att företaget hör till den inloggade adressen. Allt kontrolleras på
// nytt här – formuläret i webbläsaren kan inte litas på.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isBuiltinSlug } from "@/lib/categories";
import { addImage, deleteImage, getOwnedCompany, makeMainImage, removePassword, savePasswordHash, updateCompany } from "@/lib/db/konto";
import { hashPassword, passwordProblem, PASSWORD_MAX } from "@/lib/password";
import { endKontoSession, requireKonto } from "@/lib/konto-auth";
import { getPlan } from "@/lib/plans";
import { normalizeBooking, validateSignup, EMPTY_SIGNUP } from "@/lib/signup";
import { toVideoEmbedUrl } from "@/lib/urls";

export type SaveState = { ok?: boolean; errors?: Record<string, string> } | null;

const str = (f: FormData, k: string, max = 400) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};

function refresh(slug?: string) {
  revalidatePath("/konto", "layout");
  revalidatePath("/karta");
  revalidatePath("/");
  if (slug) revalidatePath(`/utovare/${slug}`);
}

export async function saveCompany(_prev: SaveState, f: FormData): Promise<SaveState> {
  const email = await requireKonto();
  const id = Number(f.get("id"));
  const company = Number.isInteger(id) ? await getOwnedCompany(email, id) : null;
  if (!company) return { errors: { form: "Hittade inte företaget." } };
  const plan = getPlan(company.level);

  // Samma kontroller som vid anmälan för de fält som finns där.
  const errors: Record<string, string> = validateSignup(
    {
      ...EMPTY_SIGNUP,
      foretagsnamn: str(f, "name", 100),
      adress: str(f, "address", 200),
      lat: str(f, "lat", 30),
      lng: str(f, "lng", 30),
      bokningslank: str(f, "booking_url", 320),
      mejl: str(f, "email", 200),
      telefon: str(f, "phone", 40),
    },
    ["foretagsnamn", "adress", "lat", "lng", "bokningslank", "mejl", "telefon"],
  ) as Record<string, string>;
  const map: Record<string, string> = { foretagsnamn: "name", kategori: "category", adress: "address", bokningslank: "booking_url", mejl: "email", telefon: "phone" };
  for (const [from, to] of Object.entries(map)) {
    if (!errors[from]) continue;
    errors[to] = errors[from];
    delete errors[from];
  }

  const description = str(f, "description", 4000);
  if (description.length > plan.description) errors.description = `Högst ${plan.description} tecken i din plan.`;
  const opening = str(f, "opening_hours", 300);
  if (opening.length > 200) errors.opening_hours = "Högst 200 tecken.";
  const campaign = plan.campaign ? str(f, "campaign", 300) : company.campaign ?? "";
  if (plan.campaign && campaign.length > 140) errors.campaign = "Högst 140 tecken.";
  const video = plan.video ? str(f, "video_url", 400) : company.video_url ?? "";
  if (plan.video && video && !toVideoEmbedUrl(video)) errors.video_url = "Klistra in en länk till YouTube eller Vimeo.";

  // Tjänster: rader med namn, pris och (valfri) längd.
  const names = f.getAll("service_name").map(String);
  const prices = f.getAll("service_price").map(String);
  const durations = f.getAll("service_duration").map(String);
  const services: { name: string; price_sek: number; duration_min: number | null }[] = [];
  names.slice(0, 12).forEach((n, i) => {
    const name = n.trim().slice(0, 80);
    const priceRaw = (prices[i] ?? "").replace(/\s/g, "");
    const durRaw = (durations[i] ?? "").trim();
    if (!name && !priceRaw) return; // tom rad
    const price = Number(priceRaw);
    const dur = durRaw ? Number(durRaw) : null;
    if (name.length < 2) errors[`service_${i}`] = "Skriv vad tjänsten heter.";
    else if (!/^\d{1,6}$/.test(priceRaw) || price < 1 || price > 100000) errors[`service_${i}`] = "Skriv priset i hela kronor.";
    else if (dur !== null && (!Number.isInteger(dur) || dur < 5 || dur > 600)) errors[`service_${i}`] = "Längd i minuter (5–600), eller lämna tomt.";
    else services.push({ name, price_sek: price, duration_min: dur });
  });
  if (services.length === 0 && !Object.keys(errors).some((k) => k.startsWith("service_"))) errors.services = "Lägg till minst en tjänst med pris.";

  // En fast kategori, eller den egna kategori företaget redan har.
  const category = str(f, "category", 40);
  if (!isBuiltinSlug(category) && category !== company.category) errors.category = "Välj en kategori.";
  if (Object.keys(errors).length > 0) return { errors };

  const ok = await updateCompany(email, id, {
    name: str(f, "name", 80),
    category: str(f, "category", 40),
    address: str(f, "address", 160),
    lat: Number(str(f, "lat", 30)),
    lng: Number(str(f, "lng", 30)),
    booking_url: normalizeBooking(str(f, "booking_url", 300)) as string,
    email: str(f, "email", 160).toLowerCase(),
    phone: str(f, "phone", 40) || null,
    opening_hours: opening || null,
    description: description || null,
    campaign: campaign || null,
    video_url: video || null,
    services,
  });
  if (!ok) return { errors: { form: "Hittade inte företaget." } };
  refresh(company.slug);
  return { ok: true };
}

/** Bild från webbläsaren (redan förminskad där). Kontrolleras på nytt här. */
export async function uploadImage(_prev: { error?: string; ok?: boolean } | null, f: FormData): Promise<{ error?: string; ok?: boolean }> {
  const email = await requireKonto();
  const id = Number(f.get("id"));
  const company = Number.isInteger(id) ? await getOwnedCompany(email, id) : null;
  if (!company) return { error: "Hittade inte företaget." };
  const file = f.get("bild");
  if (!(file instanceof File) || file.size === 0) return { error: "Välj en bild." };
  if (file.size > 900_000) return { error: "Bilden är för stor. Prova en mindre." };
  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniff(data);
  if (!mime) return { error: "Bara JPG, PNG eller WebP." };
  const plan = getPlan(company.level);
  const res = await addImage(email, id, mime, data, plan.images);
  if (res === "full") return { error: `Din plan har plats för ${plan.images} ${plan.images === 1 ? "bild" : "bilder"}.` };
  if (res === "nej") return { error: "Hittade inte företaget." };
  refresh(company.slug);
  return { ok: true };
}

/** Bildtyp från filens första byte (filnamn och uppgiven typ kan vara fel). */
function sniff(b: Buffer): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function removeImage(f: FormData) {
  const email = await requireKonto();
  await deleteImage(email, Number(f.get("bild_id")));
  refresh();
}

export async function setMainImage(f: FormData) {
  const email = await requireKonto();
  await makeMainImage(email, Number(f.get("bild_id")));
  refresh();
}

export async function logoutKonto() {
  await endKontoSession();
  redirect("/logga-in");
}

export type PasswordState = { ok?: boolean; error?: string; field?: "losenord" | "upprepa" } | null;

/** Skapa eller byt lösenord. Kräver att man är inloggad (t.ex. via mejllänken). */
export async function setKontoPassword(_prev: PasswordState, f: FormData): Promise<PasswordState> {
  const email = await requireKonto();
  const password = String(f.get("losenord") ?? "").slice(0, PASSWORD_MAX + 1);
  const repeat = String(f.get("upprepa") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem, field: "losenord" };
  if (password !== repeat) return { error: "Lösenorden är inte likadana.", field: "upprepa" };
  await savePasswordHash(email, await hashPassword(password));
  revalidatePath("/konto");
  return { ok: true };
}

export async function removeKontoPassword() {
  const email = await requireKonto();
  await removePassword(email);
  revalidatePath("/konto");
}
