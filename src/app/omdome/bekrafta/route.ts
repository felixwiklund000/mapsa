// Länken i bekräftelsemejlet för ett stjärnbetyg: /omdome/bekrafta?t=<token>.
// Bekräftar betyget och skickar tillbaka kunden till profilen.

import { NextResponse } from "next/server";
import { connection } from "next/server";
import { verifyToken } from "@/lib/auth-token";
import { confirmRating } from "@/lib/db/ratings";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const payload = verifyToken(url.searchParams.get("t"), "omdome");
  const [kind, id, stars] = payload?.split(":") ?? [];
  const slug = kind === "omdome" ? await confirmRating(Number(id), Number(stars)) : null;
  const to = slug ? `/utovare/${encodeURIComponent(slug)}?betyg=tack#betyg` : "/omdome";
  return NextResponse.redirect(new URL(to, url), 303);
}
