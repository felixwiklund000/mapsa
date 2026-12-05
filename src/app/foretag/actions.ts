"use server";

// Server action för anmälan ("Lägg upp ditt företag"). Kontrollerar allt på
// nytt (webbläsaren kan inte litas på), stoppar enkel spam och sparar i
// tabellen ansokningar. Mejlen (bekräftelse till företaget, notis till oss)
// skickas efter svaret (after), så att formuläret aldrig väntar på dem.

import { redirect, unstable_rethrow } from "next/navigation";
import { after } from "next/server";
import { insertApplication, recentApplications, type NewApplication } from "@/lib/db/applications";
import { sendSignupMails } from "@/lib/mail";
import { cleanRef, EMPTY_SIGNUP, getPaymentMethod, normalizeBooking, normalizeOrgnr, normalizeSwish, parseDelagare, validateSignup, type SignupErrors, type SignupFields } from "@/lib/signup";
import type { BookingDetails, CompanyFormDetails } from "@/lib/db/applications";
import { resolveCustomCategory } from "@/lib/db/categories";

export type SignupState = { errors: SignupErrors } | null;

const MIN_FILL_MS = 3000; // snabbare än så är en robot
// Spärrar mot spam (räknas i databasen):
const MAX_PER_HOUR = 60; // fler anmälningar än så på en timme tas inte emot
const MAX_SAME_EMAIL_PER_DAY = 3; // samma mejladress – fler sparas inte
const MAX_CONFIRMATIONS_PER_HOUR = 20; // bekräftelsemejl ut per timme

export async function submitSignup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  // Honeypot: ett dolt fält som bara robotar fyller i. Låtsas att allt gick bra.
  if (String(formData.get("webbplats") ?? "").trim() !== "") redirect("/foretag/tack");
  const started = Number(formData.get("startad"));
  if (Number.isFinite(started) && started > 0 && Date.now() - started < MIN_FILL_MS) redirect("/foretag/tack");

  const fields = { ...EMPTY_SIGNUP } as SignupFields;
  for (const key of Object.keys(EMPTY_SIGNUP) as (keyof SignupFields)[]) {
    const v = formData.get(key);
    (fields as Record<string, string>)[key] = typeof v === "string" ? v.slice(0, key === "delagare" ? 2000 : 400) : "";
  }

  const errors = validateSignup(fields);
  if (formData.get("samtycke") !== "ja") errors.samtycke = "Du behöver godkänna att vi sparar uppgifterna.";
  if (Object.keys(errors).length > 0) return { errors };

  // Egen kategori: samma som en befintlig om den stavas nästan likadant, annars en ny.
  let kategori = fields.kategori;
  if (kategori === "egen") {
    try {
      const resolved = await resolveCustomCategory(fields.egenKategori);
      if (!resolved) return { errors: { egenKategori: "Skriv vilken kategori du är (2–40 tecken)." } };
      kategori = resolved;
    } catch (err) {
      console.error("Kategorin kunde inte sparas", err);
      return { errors: { form: "Något gick fel när vi skulle spara. Försök igen om en stund – inget av det du skrivit har försvunnit." } };
    }
  }

  // Bara uppgifterna för den valda företagsformen sparas.
  const form: CompanyFormDetails =
    fields.foretagsform === "uf"
      ? {
          foretagsform: "uf",
          uf_namn: fields.ufNamn.trim(),
          skola_ort: fields.skolaOrt.trim(),
          delagare: parseDelagare(fields.delagare),
          larare_namn: fields.lararNamn.trim(),
          larare_mejl: fields.lararMejl.trim().toLowerCase(),
          lasar: fields.lasar.trim(),
        }
      : {
          foretagsform: fields.foretagsform as "ab" | "enskild",
          orgnr: normalizeOrgnr(fields.orgnr) as string,
          registrerat_namn: fields.registreratNamn.trim(),
          f_skatt: fields.fSkatt === "ja" ? true : fields.fSkatt === "nej" ? false : null,
        };

  // Bara uppgifterna för det valda bokningssättet sparas.
  const payment = getPaymentMethod(fields.betalningsmetod);
  const booking: BookingDetails =
    fields.bokningstyp === "egen_lank"
      ? { bokningstyp: "egen_lank", bokningslank: normalizeBooking(fields.bokningslank) as string }
      : fields.mapsaNar === "senare" || !payment
        ? { bokningstyp: "mapsa", status: "ej_uppsatt" }
        : {
            bokningstyp: "mapsa",
            status: "uppsatt",
            betalningsmetod: payment.id,
            swishnummer: payment.id === "swish" ? normalizeSwish(fields.swishnummer) : null,
          };

  const application: NewApplication = {
    form,
    foretagsnamn: fields.foretagsnamn.trim(),
    kategori,
    adress: fields.adress.trim(),
    lat: Number(fields.lat),
    lng: Number(fields.lng),
    tjanst: fields.tjanst.trim(),
    pris: Number(fields.pris.replace(/\s/g, "")),
    booking,
    kontaktnamn: fields.kontaktnamn.trim(),
    mejl: fields.mejl.trim().toLowerCase(),
    telefon: fields.telefon.trim() || null,
    kalla: cleanRef(formData.get("kalla")),
  };

  let id: number;
  let confirmation = false;
  try {
    const recent = await recentApplications(application.mejl);
    if (recent.lastHour >= MAX_PER_HOUR) {
      return { errors: { form: "Vi får väldigt många anmälningar just nu. Försök igen om en stund – inget av det du skrivit har försvunnit." } };
    }
    // Samma adress många gånger: spara inte fler (troligen dubbelklick eller spam).
    if (recent.sameMejl >= MAX_SAME_EMAIL_PER_DAY) redirect("/foretag/tack");
    // Bekräftelsen skickas en gång per adress och dygn, och aldrig i stora mängder –
    // så kan formuläret inte användas för att skicka mejl till andra.
    confirmation = recent.sameMejl === 0 && recent.lastHour < MAX_CONFIRMATIONS_PER_HOUR;
    id = await insertApplication(application);
  } catch (err) {
    unstable_rethrow(err); // redirect() ovan ska inte fångas här
    console.error("Anmälan kunde inte sparas", err);
    return { errors: { form: "Något gick fel när vi skulle spara. Försök igen om en stund – inget av det du skrivit har försvunnit." } };
  }

  after(() => sendSignupMails(id, application, { confirmation }));
  redirect("/foretag/tack");
}

