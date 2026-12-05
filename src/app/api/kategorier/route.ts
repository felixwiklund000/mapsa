import { connection, NextResponse } from "next/server";
import { suggestCategories } from "@/lib/categories";
import { listCustomCategories } from "@/lib/db/categories";

// Förslag på kategori medan man skriver i anmälan: GET /api/kategorier?q=yog
export async function GET(request: Request) {
  await connection();
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 40);
  let custom: string[] = [];
  try {
    custom = await listCustomCategories();
  } catch (err) {
    console.error("Kategorier kunde inte hämtas", err);
  }
  return NextResponse.json({ forslag: suggestCategories(q, custom) }, { headers: { "Cache-Control": "no-store" } });
}
