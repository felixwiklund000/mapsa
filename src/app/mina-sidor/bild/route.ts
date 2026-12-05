// Den inloggade kundens egen profilbild. Ingen annan kan hämta den: id:t tas
// från inloggningen, inte från adressen.

import { kundBild } from "@/lib/db/kunder";
import { getKundId } from "@/lib/kund-auth";

export async function GET() {
  const id = await getKundId();
  const img = id ? await kundBild(id) : null;
  if (!img) return new Response("Finns inte", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mime,
      // Adressen har ?v=<när bilden byttes>, så den kan sparas i webbläsaren – men bara där.
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
