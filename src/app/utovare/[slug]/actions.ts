"use server";

// Stjärnbetyg från profilsidan. Betyget sparas obekräftat och räknas först när
// kunden tryckt på länken i mejlet (se supabase/omdomen.sql för spärrarna).

import { headers } from "next/headers";
import { getPublishedPractitionerBySlug } from "@/lib/db/practitioners";
import { saveRating } from "@/lib/db/ratings";
import { signToken } from "@/lib/auth-token";
import { sendRatingConfirmation } from "@/lib/mail";
import { hashValue } from "@/lib/ratings";
import { siteUrl } from "@/lib/site-url";

export type RatingState = { sent?: boolean; email?: string; error?: string; devLink?: string } | null;

const WEEK = 7 * 24 * 60 * 60 * 1000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function submitRating(_prev: RatingState, formData: FormData): Promise<RatingState> {
  // Honeypot: ett dolt fält som bara robotar fyller i.
  if (String(formData.get("webbplats") ?? "") !== "") return { sent: true, email: "" };

  const slug = String(formData.get("slug") ?? "");
  const stars = Number(formData.get("betyg"));
  const email = String(formData.get("mejl") ?? "").trim().toLowerCase().slice(0, 200);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return { error: "Välj hur många stjärnor du vill ge.", email };
  if (!EMAIL.test(email)) return { error: "Skriv en giltig mejladress.", email };

  const p = await getPublishedPractitionerBySlug(slug);
  if (!p) return { error: "Utövaren finns inte längre.", email };
  if (p.email.trim().toLowerCase() === email) return { error: "Du kan inte betygsätta ditt eget företag.", email };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "okänd";
  const id = await saveRating(p.id, stars, hashValue("mejl", email), hashValue("ip", ip));
  if (!id) return { error: "Vi kunde inte ta emot fler betyg just nu. Försök igen senare.", email };

  const token = signToken(`omdome:${id}:${stars}`, "omdome", WEEK);
  if (!token) return { error: "Något gick fel. Försök igen senare.", email };
  const url = `${await siteUrl()}/omdome/bekrafta?t=${encodeURIComponent(token)}`;

  const ok = await sendRatingConfirmation(email, { name: p.name, stars, url });
  if (!ok && process.env.NODE_ENV !== "production") return { sent: true, email, devLink: url };
  if (!ok) return { error: "Mejlet kunde inte skickas. Försök igen om en stund.", email };
  return { sent: true, email };
}
