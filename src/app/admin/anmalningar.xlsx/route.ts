// Excel med alla anmälningar (och utövarna på kartan), skapad direkt ur
// databasen varje gång – alltid aktuell, inget som kan gå ur synk.
//
//   https://mapsa-eight.vercel.app/admin/anmalningar.xlsx
//
// Inloggad i adminpanelen (/admin) laddar man ner direkt. Utan inloggning:
// HTTP Basic Auth (webbläsaren frågar) med användarnamn "mapsa" och lösenordet
// i ADMIN_PASSWORD – saknas det går det bara inloggad. Läser via adminrollen
// (DATABASE_ADMIN_URL).

import { createHash, timingSafeEqual } from "node:crypto";
import ExcelJS from "exceljs";
import { connection } from "next/server";
import { getCategory } from "@/lib/categories";
import { getAdminSql } from "@/lib/db/client";
import { sessionFromCookieHeader } from "@/lib/admin-auth";


const USER = "mapsa";
const MAX_FAILS = 10; // per adress och kvart (per serverinstans)
const fails = new Map<string, { count: number; until: number }>();

const STATUS: Record<string, string> = { ny: "Ny", godkand: "Godkänd", nekad: "Nekad" };

export async function GET(request: Request): Promise<Response> {
  await connection(); // körs vid varje anrop – aldrig byggd i förväg
  // ADMIN_PASSWORD behövs bara för nedladdning utan inloggning (t.ex. i Excel direkt).
  const password = process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 12 ? process.env.ADMIN_PASSWORD : null;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "okänd";
  const now = Date.now();
  const f = fails.get(ip);
  if (f && f.until > now && f.count >= MAX_FAILS) {
    return new Response("För många försök. Vänta en stund.", { status: 429, headers: { "Retry-After": "900" } });
  }

  // Inloggad i adminpanelen räcker; annars lösenord (Basic Auth).
  const loggedIn = sessionFromCookieHeader(request.headers.get("cookie")) !== null;
  if (!loggedIn && (!password || !authorized(request.headers.get("authorization"), password))) {
    const next = f && f.until > now ? { count: f.count + 1, until: f.until } : { count: 1, until: now + 15 * 60_000 };
    fails.set(ip, next);
    await new Promise((r) => setTimeout(r, 400)); // gör gissningar långsamma
    return new Response("Logga in med användarnamn och lösenord.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Mapsa admin", charset="UTF-8"', "Cache-Control": "no-store" },
    });
  }
  fails.delete(ip);

  const sql = getAdminSql();
  if (!sql) return new Response("DATABASE_ADMIN_URL saknas.", { status: 503 });

  const [applications, practitioners] = await Promise.all([
    sql<
      {
        id: number;
        skapad: Date;
        status: string;
        foretagsnamn: string;
        kategori: string;
        adress: string;
        tjanst: string;
        pris: number;
        bokningslank: string | null;
        kontaktnamn: string;
        mejl: string;
        telefon: string | null;
        kalla: string | null;
      }[]
    >`SELECT id, skapad, status, foretagsnamn, kategori, adress, tjanst, pris, bokningslank,
             kontaktnamn, mejl, telefon, kalla
        FROM ansokningar ORDER BY skapad DESC`,
    sql<
      {
        name: string;
        category: string;
        area: string;
        address: string | null;
        status: string;
        level: string;
        from_price: number | null;
        booking_clicks: number;
        email: string;
        phone: string | null;
        registered_at: Date;
        is_test_data: boolean;
      }[]
    >`SELECT p.name, p.category, p.area, p.address, p.status, p.level,
             (SELECT min(s.price_sek) FROM services s WHERE s.practitioner_id = p.id) AS from_price,
             p.booking_clicks, p.email, p.phone, p.registered_at, p.is_test_data
        FROM practitioners p
       WHERE NOT p.is_test_data
       ORDER BY p.status, lower(p.name)`,
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Mapsa";
  wb.created = new Date();

  const a = sheet(wb, "Anmälningar", [
    { header: "Nr", key: "id", width: 7 },
    { header: "Inkommen", key: "skapad", width: 18, numFmt: "yyyy-mm-dd hh:mm" },
    { header: "Status", key: "status", width: 11 },
    { header: "Företag", key: "foretagsnamn", width: 28 },
    { header: "Kategori", key: "kategori", width: 13 },
    { header: "Adress", key: "adress", width: 34 },
    { header: "Billigaste tjänst", key: "tjanst", width: 26 },
    { header: "Pris (kr)", key: "pris", width: 10, numFmt: "#,##0" },
    { header: "Bokningslänk", key: "bokningslank", width: 38 },
    { header: "Kontaktperson", key: "kontaktnamn", width: 22 },
    { header: "Mejl", key: "mejl", width: 30 },
    { header: "Telefon", key: "telefon", width: 16 },
    { header: "Källa", key: "kalla", width: 14 },
  ]);
  for (const r of applications) {
    const row = a.addRow({
      ...r,
      skapad: stockholm(r.skapad),
      status: STATUS[r.status] ?? r.status,
      kategori: getCategory(r.kategori)?.name ?? r.kategori,
      telefon: r.telefon ?? "",
      kalla: r.kalla ?? "",
    });
    if (r.bokningslank) link(row.getCell("bokningslank"), r.bokningslank);
    link(row.getCell("mejl"), `mailto:${r.mejl}`, r.mejl);
  }

  const p = sheet(wb, "På kartan", [
    { header: "Namn", key: "name", width: 30 },
    { header: "Kategori", key: "category", width: 13 },
    { header: "Område", key: "area", width: 14 },
    { header: "Adress", key: "address", width: 30 },
    { header: "Status", key: "status", width: 18 },
    { header: "Nivå", key: "level", width: 14 },
    { header: "Från (kr)", key: "from_price", width: 10, numFmt: "#,##0" },
    { header: "Bokningsklick", key: "booking_clicks", width: 14 },
    { header: "Mejl", key: "email", width: 30 },
    { header: "Telefon", key: "phone", width: 16 },
    { header: "Registrerad", key: "registered_at", width: 14, numFmt: "yyyy-mm-dd" },
  ]);
  for (const r of practitioners) {
    p.addRow({
      ...r,
      category: getCategory(r.category)?.name ?? r.category,
      address: r.address ?? "",
      phone: r.phone ?? "",
      registered_at: stockholm(r.registered_at),
    });
  }

  zebra(a);
  zebra(p);
  const body = await wb.xlsx.writeBuffer();
  const date = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="mapsa-anmalningar-${date}.xlsx"`,
      "Cache-Control": "no-store, private",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

/** Kollar Basic Auth i konstant tid (jämför hashar, så längden inte läcker). */
function authorized(header: string | null, password: string): boolean {
  if (!header?.startsWith("Basic ")) return false;
  let decoded = "";
  try {
    decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  } catch {
    return false;
  }
  const i = decoded.indexOf(":");
  if (i < 0) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  const userOk = timingSafeEqual(h(decoded.slice(0, i)), h(USER));
  const passOk = timingSafeEqual(h(decoded.slice(i + 1)), h(password));
  return userOk && passOk;
}

type Col = { header: string; key: string; width: number; numFmt?: string };

/** Ett snyggt blad: mörk rubrikrad som står kvar och filter. */
function sheet(wb: ExcelJS.Workbook, name: string, cols: Col[]): ExcelJS.Worksheet {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = cols.map((c) => ({ header: c.header, key: c.key, width: c.width, style: c.numFmt ? { numFmt: c.numFmt } : {} }));
  const head = ws.getRow(1);
  head.height = 22;
  head.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF141312" } };
    cell.alignment = { vertical: "middle" };
  });
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  return ws;
}

/** Varannan rad i sidans ljusa ton – lättare att läsa. */
function zebra(ws: ExcelJS.Worksheet) {
  ws.eachRow((row, n) => {
    if (n === 1 || n % 2 === 0) return;
    for (let c = 1; c <= ws.columnCount; c++) {
      row.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF6F1E8" } };
    }
  });
}

/** Klickbar länk – bara för vanliga webb- och mejladresser. */
function link(cell: ExcelJS.Cell, href: string, text = href) {
  if (!/^(https?:\/\/|mailto:)/i.test(href)) return;
  cell.value = { text, hyperlink: href };
  cell.font = { color: { argb: "FF1F5FBF" }, underline: true };
}

/** Excel har inga tidszoner: skriv svensk lokaltid (databasen sparar UTC). */
function stockholm(d: Date): Date {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Europe/Stockholm",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second));
}
