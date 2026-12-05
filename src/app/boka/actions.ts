"use server";

// Kunden trycker "Jag har swishat": bokningen skapas med status Skickad.
// Kunden tas från inloggningen; tjänst, pris och Swishnummer från databasen.
// Tiden kontrolleras på nytt här, och databasen stoppar dubbelbokningar.

import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendBookingMail } from "@/lib/booking-mail";
import { createBooking, getBookableCompany } from "@/lib/db/bookings";
import { bookableDates, isDate, isTime } from "@/lib/booking";
import { currentKund } from "@/lib/kund-auth";

export type BookState = { error: string; step?: "tid" } | null;

export async function bookTime(_prev: BookState, f: FormData): Promise<BookState> {
  const slug = String(f.get("foretag") ?? "").slice(0, 120);
  const kund = await currentKund();
  if (!kund) redirect(`/mina-sidor/logga-in?tillbaka=${encodeURIComponent(`/boka/${slug}`)}`);

  const company = await getBookableCompany(slug);
  if (!company?.ready) return { error: "Det går inte att boka hos företaget just nu." };
  const serviceId = Number(f.get("tjanst"));
  const date = String(f.get("datum") ?? "");
  const time = String(f.get("tid") ?? "");
  if (!company.services.some((s) => s.id === serviceId)) return { error: "Välj en tjänst." };
  if (!isDate(date) || !bookableDates().includes(date) || !isTime(time)) return { error: "Välj en dag och en tid.", step: "tid" };

  const res = await createBooking({
    practitionerId: company.id,
    serviceId,
    date,
    time,
    kund: { id: kund.id, namn: kund.namn, telefon: kund.telefon, mejl: kund.mejl },
  });
  if (res === "upptagen") return { error: "Tiden är inte längre ledig – någon kan ha hunnit boka den. Välj en annan tid.", step: "tid" };
  if (res === "ogiltig") return { error: "Det går inte att boka hos företaget just nu." };
  after(() => sendBookingMail("skickad", res.id));
  redirect(`/boka/klar/${res.id}`);
}
