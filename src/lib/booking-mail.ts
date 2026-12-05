// Mejl om bokningar i Mapsas bokningssystem. Skickas från samma Gmail-konto
// som övriga mejl (se mail.ts) och anropas med after() så att knapparna inte
// väntar på mejlet. Ett mejl som inte går iväg loggas bara – bokningen och
// statusändringen gäller ändå.
//
//   skickad   → kunden: "Din bokning är skickad", företaget: "Ny bokning"
//   bekraftad → kunden: "Din bokning är bekräftad"
//   ej_betald → kunden: betalningen har inte kommit in
//   avbokad   → kunden: "Din bokning har avbokats"
//   avbruten  → företaget: "Bokning avbruten"
//
// Allt som kunder och företag skrivit escapas innan det hamnar i HTML:en.

import { mkdir, writeFile } from "node:fs/promises";
import { bookingMailData, type BookingMailData } from "./db/bookings.ts";
import { button_, escapeHtml, gmail, oneLine, shell } from "./mail.ts";
import { formatDuration, formatInSweden, formatKr, formatSwish } from "./booking.ts";

export type BookingMailEvent = "skickad" | "bekraftad" | "ej_betald" | "avbokad" | "avbruten";

const SITE = (process.env.SITE_URL || "https://mapsa-eight.vercel.app").replace(/\/$/, "");

type Mail = { to: string; replyTo?: string; subject: string; text: string; html: string };

const P = "margin:0 0 16px;font-size:15px;line-height:1.55;color:#4a4640;";

function when(b: BookingMailData) {
  const at = formatInSweden(b.start);
  const end = formatInSweden(b.slut);
  const date = at.date.charAt(0).toUpperCase() + at.date.slice(1);
  return { date, time: `${at.time}–${end.time}`, short: `${at.date} ${at.time}` };
}

/** Bokningens uppgifter som tabell (HTML) och rader (text). */
function details(rows: [string, string | null][]): { html: string; text: string } {
  const list = rows.filter((r): r is [string, string] => Boolean(r[1]));
  const html = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:4px 0 24px;background:#f6f1e8;border-radius:16px;">
<tr><td style="padding:8px 18px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:14px;line-height:1.45;">
${list
  .map(
    ([k, v], i) =>
      `<tr><td valign="top" style="padding:9px 12px 9px 0;color:#6f695e;white-space:nowrap;${i ? "border-top:1px solid #e6dfd2;" : ""}">${escapeHtml(k)}</td><td valign="top" align="right" style="padding:9px 0;font-weight:600;color:#141312;word-break:break-word;${i ? "border-top:1px solid #e6dfd2;" : ""}">${escapeHtml(oneLine(v))}</td></tr>`,
  )
  .join("\n")}
</table></td></tr></table>`;
  const text = list.map(([k, v]) => `${k}: ${oneLine(v)}`).join("\n");
  return { html, text };
}

function customerRows(b: BookingMailData): [string, string | null][] {
  const w = when(b);
  return [
    ["Företag", b.foretag],
    ["Adress", b.foretag_adress],
    ["Tjänst", b.tjanst],
    ["Datum", w.date],
    ["Tid", `${w.time} (${formatDuration(b.minuter)})`],
    ["Pris", formatKr(b.pris_sek)],
    ["Swishnummer", formatSwish(b.swishnummer)],
    ["Bokningsnummer", String(b.id)],
  ];
}

function companyRows(b: BookingMailData): [string, string | null][] {
  const w = when(b);
  return [
    ["Kund", b.kund_namn],
    ["Telefon", b.kund_telefon],
    ["E-post", b.kund_mejl],
    ["Tjänst", b.tjanst],
    ["Datum", w.date],
    ["Tid", `${w.time} (${formatDuration(b.minuter)})`],
    ["Pris", formatKr(b.pris_sek)],
    ["Bokningsnummer", String(b.id)],
  ];
}

function compose(o: { label: string; title: string; paragraphs: string[]; rows: [string, string | null][]; button?: [string, string]; footer?: string }): { html: string; text: string } {
  const d = details(o.rows);
  const html = shell(`
<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#6f695e;">${escapeHtml(o.label)}</p>
<h1 style="margin:0 0 14px;font-size:24px;line-height:1.2;">${escapeHtml(o.title)}</h1>
${o.paragraphs.map((p) => `<p style="${P}">${escapeHtml(p)}</p>`).join("\n")}
${d.html}
${o.button ? button_(o.button[0], o.button[1]) : ""}
${o.footer ? `<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#6f695e;">${escapeHtml(o.footer)}</p>` : ""}`);
  const text = [o.title, "", ...o.paragraphs.flatMap((p) => [p, ""]), d.text, "", ...(o.button ? [`${o.button[1]}: ${o.button[0]}`, ""] : []), ...(o.footer ? [o.footer, ""] : []), "Hälsningar,", "Mapsa UF"].join("\n");
  return { html, text };
}

const CUSTOMER_FOOTER = "Mapsa tar aldrig emot pengar – du swishar direkt till företaget. Frågor om tiden eller betalningen? Svara på det här mejlet så når du företaget.";
const COMPANY_FOOTER = "Svara på det här mejlet så når du kunden.";

/** Mejlen för en händelse. Exporteras för test; använd sendBookingMail. */
export function bookingMails(event: BookingMailEvent, b: BookingMailData): Mail[] {
  const w = when(b);
  const name = oneLine(b.foretag);
  const first = oneLine(b.kund_namn).split(" ")[0] || "hej";
  const kundUrl = `${SITE}/mina-sidor/bokningar/${b.id}`;
  const kontoUrl = `${SITE}/konto/bokningar`;
  const contact = b.foretag_telefon ? ` Du når ${name} på ${oneLine(b.foretag_telefon)} eller genom att svara på det här mejlet.` : " Du når företaget genom att svara på det här mejlet.";
  const toCustomer = (subject: string, c: { html: string; text: string }): Mail[] =>
    b.kund_mejl ? [{ to: b.kund_mejl, replyTo: b.foretag_mejl ?? undefined, subject, ...c }] : [];
  const toCompany = (subject: string, c: { html: string; text: string }): Mail[] =>
    b.foretag_mejl ? [{ to: b.foretag_mejl, replyTo: b.kund_mejl ?? undefined, subject, ...c }] : [];

  switch (event) {
    case "skickad":
      return [
        ...toCustomer(
          `Din bokning är skickad – ${name}`,
          compose({
            label: "DIN BOKNING",
            title: "Din bokning är skickad",
            paragraphs: [
              `Hej ${first}! Tack för din bokning hos ${name}. Företaget bekräftar när betalningen kommit in.`,
              `Har du inte swishat än? Swisha ${formatKr(b.pris_sek)} till ${formatSwish(b.swishnummer)} och skriv ditt namn som meddelande.`,
            ],
            rows: customerRows(b),
            button: [kundUrl, "Se din bokning"],
            footer: CUSTOMER_FOOTER,
          }),
        ),
        ...toCompany(
          `Ny bokning: ${oneLine(b.kund_namn)}, ${w.short}`,
          compose({
            label: "NY BOKNING PÅ MAPSA",
            title: "Ny bokning",
            paragraphs: [
              `${oneLine(b.kund_namn)} har bokat ${oneLine(b.tjanst)} hos ${name}.`,
              `Kolla att ${formatKr(b.pris_sek)} kommit in på Swish med kundens namn som meddelande. Godkänn sedan bokningen under Bokningar – eller markera den som ej betald.`,
            ],
            rows: companyRows(b),
            button: [kontoUrl, "Öppna Bokningar"],
            footer: COMPANY_FOOTER,
          }),
        ),
      ];
    case "bekraftad":
      return toCustomer(
        `Din bokning är bekräftad – ${name}`,
        compose({
          label: "DIN BOKNING",
          title: "Din bokning är bekräftad",
          paragraphs: [`Hej ${first}! ${name} har fått din betalning och tiden är din.`, "Kontakta företaget om du behöver ändra din bokning." + contact],
          rows: customerRows(b),
          button: [kundUrl, "Se din bokning"],
          footer: CUSTOMER_FOOTER,
        }),
      );
    case "ej_betald":
      return toCustomer(
        `Betalningen har inte kommit in – ${name}`,
        compose({
          label: "DIN BOKNING",
          title: "Betalningen har inte kommit in",
          paragraphs: [`Hej ${first}! ${name} har inte fått någon betalning för din bokning, så tiden är inte bokad.`, "Har du swishat? Kontakta företaget." + contact],
          rows: customerRows(b),
          button: [kundUrl, "Se din bokning"],
          footer: CUSTOMER_FOOTER,
        }),
      );
    case "avbokad":
      return toCustomer(
        `Din bokning har avbokats – ${name}`,
        compose({
          label: "DIN BOKNING",
          title: "Din bokning har avbokats",
          paragraphs: [`Hej ${first}! ${name} har avbokat din tid.`, "Har du redan swishat? Kontakta företaget om pengarna." + contact],
          rows: customerRows(b),
          button: [kundUrl, "Se din bokning"],
          footer: CUSTOMER_FOOTER,
        }),
      );
    case "avbruten":
      return toCompany(
        `Bokning avbruten: ${oneLine(b.kund_namn)}, ${w.short}`,
        compose({
          label: "BOKNING PÅ MAPSA",
          title: "Bokning avbruten",
          paragraphs: [`${oneLine(b.kund_namn)} har avbrutit sin bokning. Tiden är ledig igen.`],
          rows: companyRows(b),
          button: [kontoUrl, "Öppna Bokningar"],
          footer: COMPANY_FOOTER,
        }),
      );
  }
}

/**
 * Skickar mejlen för en händelse. Kastar aldrig. Lokalt (inte i produktion)
 * kan MAIL_DEV_DIR sättas: då sparas mejlen som filer i stället för att skickas.
 */
export async function sendBookingMail(event: BookingMailEvent, bookingId: number): Promise<void> {
  try {
    const b = await bookingMailData(bookingId);
    if (!b) return;
    const mails = bookingMails(event, b);
    if (mails.length === 0) return;

    const devDir = process.env.NODE_ENV !== "production" ? process.env.MAIL_DEV_DIR : undefined;
    if (devDir) {
      await mkdir(devDir, { recursive: true });
      await Promise.all(mails.map((m, i) => writeFile(`${devDir}/${Date.now()}-${bookingId}-${event}-${i}.json`, JSON.stringify(m, null, 1))));
      return;
    }

    const g = gmail();
    if (!g) return;
    const from = { name: "Mapsa UF", address: g.user };
    const results = await Promise.allSettled(mails.map((m) => g.transport.sendMail({ from, ...m })));
    for (const r of results) if (r.status === "rejected") console.error(`Bokningsmejl (${event}, #${bookingId}) kunde inte skickas`, r.reason);
  } catch (err) {
    console.error(`Bokningsmejl (${event}, #${bookingId}) kunde inte skickas`, err);
  }
}
