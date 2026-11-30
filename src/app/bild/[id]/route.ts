// Bilder som företagen laddat upp själva (/konto). Sparas i databasen och
// ändras aldrig (en ny bild får ett nytt id), så de kan cachas länge.

import { connection } from "next/server";
import { getSql } from "@/lib/db/client";

const ALLOWED = new Set(["image/webp", "image/jpeg", "image/png"]);

export async function GET(_request: Request, ctx: RouteContext<"/bild/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return new Response("Finns inte", { status: 404 });
  const sql = getSql();
  const [img] = await sql<{ data: Buffer | null; mime: string | null }[]>`SELECT data, mime FROM images WHERE id = ${n}`;
  if (!img?.data || !img.mime || !ALLOWED.has(img.mime)) return new Response("Finns inte", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
