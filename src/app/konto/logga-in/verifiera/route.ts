// Länken i inloggningsmejlet (och i godkännandemejlet): byt länken mot en inloggning.

import { connection } from "next/server";
import { startKontoSession } from "@/lib/konto-auth";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const ok = await startKontoSession(url.searchParams.get("t"));
  const to = ok ? "/konto" : "/konto/logga-in?fel=lank";
  return new Response(null, { status: 303, headers: { Location: to, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
