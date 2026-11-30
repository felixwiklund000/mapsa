// Hälsokoll: når sajten databasen? Öppna /api/status i webbläsaren.
// Visar bara om det fungerar och en felkod – aldrig server, projekt eller
// felmeddelanden (de syns i Vercels loggar).

import { connection } from "next/server";
import { getSql } from "@/lib/db/client";

export async function GET() {
  await connection();
  const raw = process.env.DATABASE_URL;
  if (!raw) return Response.json({ ok: false, problem: "DATABASE_URL saknas i Vercel" }, { status: 500 });


  try {
    const sql = getSql();
    const [row] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM practitioners WHERE status = 'publicerad'`;
    return Response.json({ ok: true, publicerade: row.n }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const e = err as { code?: string };
    console.error("Statuskollen nådde inte databasen", err);
    return Response.json({ ok: false, felkod: e.code ?? null }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
