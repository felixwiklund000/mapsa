// Länken i inloggningsmejlet: byt en giltig länk mot en inloggning (cookie).

import { connection } from "next/server";
import { startSession } from "@/lib/admin-auth";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const ok = await startSession(url.searchParams.get("t"));
  const to = new URL(ok ? "/admin" : "/logga-in?som=admin&fel=lank", url);
  return new Response(null, { status: 303, headers: { Location: to.pathname + to.search, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
