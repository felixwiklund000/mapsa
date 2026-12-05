"use server";

// Företagens åtgärder. Varje action kollar inloggningen, och databasfrågorna
// kollar att företaget hör till den inloggade adressen. Allt kontrolleras på
// nytt här – formuläret i webbläsaren kan inte litas på.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { isBuiltinSlug } from "@/lib/categories";
import { sniffImage } from "@/lib/image-type";
import { addImage, deleteImage, getOwnedCompany, makeMainImage, updateCompany } from "@/lib/db/konto";
import { COMPANY_ACTIONS, companySetStatus, isCompanyAction } from "@/lib/db/foretag-bokningar";
import { sendBookingMail } from "@/lib/booking-mail";
import { removePassword, savePasswordHash } from "@/lib/db/passwords";
import { hashPassword, PASSWORD_MAX } from "@/lib/password";
import { newPasswordProblem } from "@/lib/password-rules";
import { endKontoSession, requireKonto } from "@/lib/konto-auth";
import { getPlan } from "@/lib/plans";
import { normalizeBooking, normalizeSwish, validateSignup, EMPTY_SIGNUP } from "@/lib/signup";
import { MAX_INTERVALS_PER_DAY, validateOpeningHours, WEEKDAYS, type OpeningInterval } from "@/lib/booking";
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

  // Bokningssätt: egen länk (som tidigare) eller Mapsas bokningssystem.
  const bokningstyp = str(f, "bokningstyp", 20) === "mapsa" ? "mapsa" : "egen_lank";
  const egen = bokningstyp === "egen_lank";

  // Samma kontroller som vid anmälan för de fält som finns där.
  const errors: Record<string, string> = validateSignup(
    {
      ...EMPTY_SIGNUP,
      foretagsnamn: str(f, "name", 100),
      adress: str(f, "address", 200),
      lat: str(f, "lat", 30),
      lng: str(f, "lng", 30),
      bokningstyp: egen ? "egen_lank" : "",
      bokningslank: str(f, "booking_url", 320),
      mejl: str(f, "email", 200),
      telefon: str(f, "phone", 40),
    },
    ["foretagsnamn", "adress", "lat", "lng", ...(egen ? (["bokningstyp"] as const) : []), "mejl", "telefon"],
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

  // Mapsas bokning: Swishnummer och öppettider. Får sparas ofullständigt –
  // bokningen visas först när allt finns (då står det "Bokning ej tillgänglig än").
  let swishnummer = company.swishnummer;
  let oppettider = company.oppettider;
  if (!egen) {
    const swishRaw = str(f, "swishnummer", 40);
    swishnummer = swishRaw ? normalizeSwish(swishRaw) : null;
    if (swishRaw && !swishnummer) errors.swishnummer = "Skriv ett giltigt Swishnummer: mobilnummer (07…) eller företagsnummer (123…), 10 siffror.";
    const days = f.getAll("oh_day").map(String);
    const froms = f.getAll("oh_from").map(String);
    const tos = f.getAll("oh_to").map(String);
    const list: OpeningInterval[] = days.slice(0, 7 * MAX_INTERVALS_PER_DAY).map((d, i) => ({ day: Number(d), from: (froms[i] ?? "").slice(0, 5), to: (tos[i] ?? "").slice(0, 5) }));
    if (list.some((o) => !WEEKDAYS.some((w) => w.day === o.day))) errors.oppettider = "Ogiltig veckodag.";
    for (const [day, msg] of Object.entries(validateOpeningHours(list))) errors[`oh_${day}`] = msg;
    oppettider = list.map((o) => ({ veckodag: o.day, oppnar: o.from, stanger: o.to }));
  }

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
    booking_url: egen ? (normalizeBooking(str(f, "booking_url", 300)) as string) : company.booking_url,
    bokningstyp,
    swishnummer,
    oppettider,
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
  const mime = sniffImage(data);
  if (!mime) return { error: "Bara JPG, PNG eller WebP." };
  const plan = getPlan(company.level);
  const res = await addImage(email, id, mime, data, plan.images);
  if (res === "full") return { error: `Din plan har plats för ${plan.images} ${plan.images === 1 ? "bild" : "bilder"}.` };
  if (res === "nej") return { error: "Hittade inte företaget." };
  refresh(company.slug);
  return { ok: true };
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

import type { PasswordState } from "@/lib/password-rules";

/** Skapa eller byt lösenord. Kräver att man är inloggad (t.ex. via mejllänken). */
export async function setKontoPassword(_prev: PasswordState, f: FormData): Promise<PasswordState> {
  const email = await requireKonto();
  const password = String(f.get("losenord") ?? "").slice(0, PASSWORD_MAX + 1);
  const repeat = String(f.get("upprepa") ?? "");
  const problem = newPasswordProblem(password, repeat);
  if (problem) return problem;
  await savePasswordHash("konto", email, await hashPassword(password));
  revalidatePath("/konto");
  return { ok: true };
}

export async function removeKontoPassword() {
  const email = await requireKonto();
  await removePassword("konto", email);
  revalidatePath("/konto");
}

/**
 * Företaget ändrar en boknings status (godkänn, ej betald, avboka). Ägare och
 * nuvarande status kontrolleras i databasfrågan – går det inte händer inget.
 */
export async function changeBookingStatus(f: FormData): Promise<void> {
  const email = await requireKonto();
  const id = Number(f.get("id"));
  const action = String(f.get("atgard") ?? "");
  if (!Number.isInteger(id) || id <= 0 || !isCompanyAction(action)) return;
  const ok = await companySetStatus(email, id, action);
  if (ok) after(() => sendBookingMail(COMPANY_ACTIONS[action].to, id));
  revalidatePath("/konto/bokningar");
  revalidatePath("/konto/schema");
  if (!ok) redirect(`/konto/bokningar?fel=status${f.get("foretag") ? `&id=${encodeURIComponent(String(f.get("foretag")))}` : ""}`);
}
