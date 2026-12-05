// Lediga tider för en tjänst en viss dag (bokningen, /boka/…). Bara för
// inloggade kunder. Tjänstens längd hämtas från databasen, inte från anropet.

import { NextResponse } from "next/server";
import { freeSlotsForService } from "@/lib/db/bookings";
import { bookableDates, isDate } from "@/lib/booking";
import { getKundId } from "@/lib/kund-auth";
import { rateLimit, sameOrigin } from "@/lib/request-guard";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!sameOrigin(request) || !rateLimit(request, "lediga-tider", 120, 60_000)) return NextResponse.json({ error: "Försök igen om en stund." }, { status: 429, headers });
  if (!(await getKundId())) return NextResponse.json({ error: "Logga in för att boka." }, { status: 401, headers });
  const url = new URL(request.url);
  const foretag = Number(url.searchParams.get("foretag"));
  const tjanst = Number(url.searchParams.get("tjanst"));
  const datum = url.searchParams.get("datum") ?? "";
  if (!Number.isInteger(foretag) || !Number.isInteger(tjanst) || !isDate(datum) || !bookableDates().includes(datum)) {
    return NextResponse.json({ error: "Ogiltig dag." }, { status: 400, headers });
  }
  const tider = await freeSlotsForService(foretag, tjanst, datum);
  return NextResponse.json({ tider: tider ?? [] }, { headers });
}
