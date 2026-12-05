// Mejl vid ny anmälan, skickade från Mapsas Gmail-konto (SMTP):
//   1. bekräftelse till företaget ("Tack för din anmälan") – HTML + text
//   2. notis till oss med alla uppgifter
// Körs efter att anmälan sparats och får aldrig stoppa den: fel loggas bara.
//
// Miljövariabler (Vercel → Settings → Environment Variables):
//   GMAIL_USER          – Gmail-adressen mejlen skickas från, t.ex. mapsa.uf@gmail.com
//   GMAIL_APP_PASSWORD  – ett app-lösenord för kontot (Google-konto → Säkerhet →
//                         Tvåstegsverifiering → Applösenord). Aldrig det vanliga lösenordet.
//   NOTIFY_EMAIL        – valfri: vart notisen ska (annars GMAIL_USER)
//   SITE_URL            – valfri: sidans adress i mejlen (annars mapsa-eight.vercel.app)
//
// Allt som företaget skrivit escapas innan det hamnar i HTML:en.

import nodemailer from "nodemailer";
import { getCategory } from "./categories.ts";
import type { BookingDetails, NewApplication } from "./db/applications.ts";

/** Bokningen på en rad: länken/telefonnumret, eller Mapsas bokningssystem och dess status. */
function bookingText(b: BookingDetails, withPayment = false): string {
  if (b.bokningstyp === "egen_lank") return oneLine(b.bokningslank);
  if (b.status === "ej_uppsatt") return "Mapsas bokningssystem (sätts upp senare)";
  const payment = b.betalningsmetod === "swish" ? `Swish ${b.swishnummer ?? ""}`.trim() : b.betalningsmetod;
  return withPayment ? `Mapsas bokningssystem (${payment})` : "Mapsas bokningssystem";
}

const SITE = (process.env.SITE_URL || "https://mapsa-eight.vercel.app").replace(/\/$/, "");

/** Får bekräftelsen skickas? (Spärr mot att formuläret används för att spamma andra.) */
export type SendPolicy = { confirmation: boolean };

/** Gmail-anslutningen, eller null om uppgifterna saknas. */
export function gmail(): { transport: ReturnType<typeof nodemailer.createTransport>; user: string } | null {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    console.warn("Mejl skickas inte: GMAIL_USER eller GMAIL_APP_PASSWORD saknas.");
    return null;
  }
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass: pass.replace(/\s/g, "") },
    connectionTimeout: 8000,
    socketTimeout: 8000,
  });
  return { transport, user };
}

/** Inloggningslänk (adminpanelen eller företagens sida). False om mejlet inte gick iväg. */
export async function sendLoginLink(to: string, url: string, kind: "admin" | "konto"): Promise<boolean> {
  const g = gmail();
  if (!g) return false;
  const admin = kind === "admin";
  const label = admin ? "MAPSA ADMIN" : "MITT FÖRETAG PÅ MAPSA";
  const button = admin ? "Logga in på Mapsa admin" : "Logga in på Mapsa";
  const subject = admin ? "Din inloggningslänk till Mapsa admin" : "Din inloggningslänk till Mapsa";
  const what = admin ? "adminpanelen" : "sidan för ditt företag – där ser du din status och kan ändra din profil";
  const html = shell(`
<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#6f695e;">${label}</p>
<h1 style="margin:0 0 12px;font-size:24px;">Logga in</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.55;color:#4a4640;">Tryck på knappen för att logga in på ${escapeHtml(what)}. Länken gäller i 15 minuter.</p>
${button_(url, button)}
<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#6f695e;">Bad du inte om det här? Då kan du strunta i mejlet – ingen kommer in utan länken.</p>`);
  try {
    await g.transport.sendMail({
      from: { name: "Mapsa UF", address: g.user },
      to,
      subject,
      text: `Logga in på ${what} (länken gäller i 15 minuter):\n\n${url}\n\nBad du inte om det här? Strunta i mejlet.`,
      html,
    });
    return true;
  } catch (err) {
    console.error("Inloggningslänken kunde inte skickas", err);
    return false;
  }
}

/** "Glömt lösenord" för kunder (/mina-sidor). False om mejlet inte gick iväg. */
export async function sendKundResetLink(to: string, url: string): Promise<boolean> {
  const g = gmail();
  if (!g) return false;
  const html = shell(`
<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#6f695e;">MINA SIDOR PÅ MAPSA</p>
<h1 style="margin:0 0 12px;font-size:24px;">Välj ett nytt lösenord</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.55;color:#4a4640;">Tryck på knappen för att välja ett nytt lösenord till ditt konto på Mapsa. Länken gäller i 30 minuter.</p>
${button_(url, "Välj nytt lösenord")}
<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#6f695e;">Bad du inte om det här? Då kan du strunta i mejlet – ditt lösenord ändras inte.</p>`);
  try {
    await g.transport.sendMail({
      from: { name: "Mapsa UF", address: g.user },
      to,
      subject: "Välj ett nytt lösenord till Mapsa",
      text: `Välj ett nytt lösenord till ditt konto på Mapsa (länken gäller i 30 minuter):\n\n${url}\n\nBad du inte om det här? Strunta i mejlet.`,
      html,
    });
    return true;
  } catch (err) {
    console.error("Länken för nytt lösenord kunde inte skickas", err);
    return false;
  }
}

/** Mejlet när en anmälan godkänts: företaget ligger på kartan + länk till /konto. */
export async function sendApprovalMail(a: { to: string; name: string; contact: string; loginUrl: string; profileUrl: string }): Promise<void> {
  const g = gmail();
  if (!g) return;
  const first = oneLine(a.contact).split(" ")[0] || "hej";
  const html = shell(`
<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#6f695e;">MAPSA</p>
<h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.15;">Grattis, ${escapeHtml(first)}! Du är på kartan.</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#4a4640;"><strong style="color:#141312;">${escapeHtml(oneLine(a.name))}</strong> är godkänt och syns nu på Mapsa. Kunderna ser ditt pris och bokar direkt hos dig.</p>
<p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#4a4640;">På din egen sida kan du ändra namn, bokningslänk, bilder och priser, och se vad som ingår i de olika planerna.</p>
${button_(a.loginUrl, "Logga in på ditt företag")}
<p style="margin:16px 0 0;font-size:14px;"><a href="${escapeHtml(a.profileUrl)}" style="color:#141312;">Se din profil på Mapsa</a></p>
<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#6f695e;">Inloggningslänken gäller i 7 dagar. Efter det loggar du in med din mejladress på ${escapeHtml(SITE.replace(/^https?:\/\//, ""))}/konto.</p>`);
  try {
    await g.transport.sendMail({
      from: { name: "Mapsa UF", address: g.user },
      to: a.to,
      replyTo: process.env.NOTIFY_EMAIL || g.user,
      subject: `${oneLine(a.name)} är nu på Mapsa`,
      text: `Grattis, ${first}! ${oneLine(a.name)} är godkänt och syns nu på Mapsa.\n\nLogga in på ditt företag (länken gäller i 7 dagar):\n${a.loginUrl}\n\nSe din profil: ${a.profileUrl}\n\nHälsningar,\nMapsa UF`,
      html,
    });
  } catch (err) {
    console.error("Godkännandemejlet kunde inte skickas", err);
  }
}

/** Bekräftelselänk för ett stjärnbetyg. False om mejlet inte gick iväg. */
export async function sendRatingConfirmation(to: string, a: { name: string; stars: number; url: string }): Promise<boolean> {
  const g = gmail();
  if (!g) return false;
  const stars = "★".repeat(a.stars) + "☆".repeat(5 - a.stars);
  const html = shell(`
<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#6b6b70;">MAPSA</p>
<h1 style="margin:0 0 12px;font-size:24px;">Bekräfta ditt betyg</h1>
<p style="margin:0 0 8px;font-size:15px;line-height:1.55;color:#4a4a4f;">Du gav <strong style="color:#111111;">${escapeHtml(oneLine(a.name))}</strong></p>
<p style="margin:0 0 24px;font-size:26px;letter-spacing:2px;color:#ff5a1f;">${stars}</p>
${button_(a.url, "Bekräfta betyget")}
<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#6b6b70;">Betyget räknas först när du bekräftat det. Länken gäller i 7 dagar. Var det inte du? Strunta i mejlet.</p>`);
  try {
    await g.transport.sendMail({
      from: { name: "Mapsa UF", address: g.user },
      to,
      subject: `Bekräfta ditt betyg på ${oneLine(a.name)}`,
      text: `Du gav ${oneLine(a.name)} ${a.stars} av 5 stjärnor på Mapsa.\n\nBekräfta betyget (länken gäller i 7 dagar):\n${a.url}\n\nVar det inte du? Strunta i mejlet.`,
      html,
    });
    return true;
  } catch (err) {
    console.error("Bekräftelsen för betyget kunde inte skickas", err);
    return false;
  }
}

export function button_(url: string, text: string): string {
  return `<a href="${escapeHtml(url)}" style="display:inline-block;background:#141312;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:13px 22px;border-radius:999px;">${escapeHtml(text)}</a>`;
}

export function shell(inner: string): string {
  return `<!doctype html><html lang="sv"><body style="margin:0;background:#ede6d9;font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#141312;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:500px;background:#ffffff;border-radius:20px;">
<tr><td style="padding:32px 28px;">${inner}</td></tr></table></td></tr></table></body></html>`;
}

export async function sendSignupMails(id: number, a: NewApplication, policy: SendPolicy): Promise<void> {
  const g = gmail();
  if (!g) return;
  const { transport, user } = g;
  const from = { name: "Mapsa UF", address: user };
  const team = process.env.NOTIFY_EMAIL || user;

  const jobs: Promise<unknown>[] = [
    transport.sendMail({
      from,
      to: team,
      replyTo: a.mejl,
      subject: `Ny anmälan: ${oneLine(a.foretagsnamn)}`,
      text: teamText(id, a),
    }),
  ];
  if (policy.confirmation) {
    const mail = confirmationMail(a);
    jobs.push(transport.sendMail({ from, to: a.mejl, replyTo: team, subject: mail.subject, text: mail.text, html: mail.html }));
  }
  const results = await Promise.allSettled(jobs);
  for (const r of results) if (r.status === "rejected") console.error("Mejlet kunde inte skickas", r.reason);
}

// ---------------------------------------------------------------------------
// Bekräftelsen till företaget

export function confirmationMail(a: NewApplication): { subject: string; text: string; html: string } {
  const category = getCategory(a.kategori)?.name ?? "";
  const price = `${a.pris.toLocaleString("sv-SE")} kr`;
  const firstName = oneLine(a.kontaktnamn).split(" ")[0] || "hej";
  const subject = `Tack för din anmälan, ${oneLine(a.foretagsnamn)}!`;

  const text = [
    `Hej ${firstName}!`,
    "",
    `Tack! Vi har fått din anmälan till Mapsa. Så här kommer ${oneLine(a.foretagsnamn)} att synas på kartan:`,
    "",
    `  ${oneLine(a.foretagsnamn)}`,
    `  ${category} · ${oneLine(a.adress)}`,
    `  ${oneLine(a.tjanst)} – fr. ${price}`,
    `  Boka: ${bookingText(a.booking)}`,
    "",
    "Vad händer nu?",
    "1. Vi granskar uppgifterna – inom 48 timmar.",
    "2. Behöver något ändras hör vi av oss.",
    "3. Din prislapp läggs upp på kartan, och kunderna bokar direkt hos dig.",
    "",
    "Gratis första månaden. Inget betalkort.",
    "",
    "Har du frågor? Svara bara på det här mejlet.",
    "",
    "Hälsningar,",
    "Mapsa UF",
    "",
    `Du får det här mejlet för att någon anmälde ${oneLine(a.foretagsnamn)} på ${SITE.replace(/^https?:\/\//, "")}. Var det inte du? Svara på mejlet så tar vi bort uppgifterna.`,
    `Integritetspolicy: ${SITE}/integritet`,
  ].join("\n");

  const e = (s: string) => escapeHtml(oneLine(s));
  const html = `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${e(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#ede6d9;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Vi granskar din prislapp och hör av oss inom 48 timmar.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ede6d9;">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#141312;">
      <tr><td style="padding:0 4px 20px;">
        <img src="${SITE}/apple-icon.png" width="40" height="40" alt="Mapsa" style="display:inline-block;vertical-align:middle;border-radius:10px;border:0;">
        <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:20px;font-weight:700;letter-spacing:-0.02em;">Mapsa</span>
      </td></tr>
      <tr><td style="background:#ffffff;border-radius:20px;padding:32px 28px;">
        <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:30px;line-height:1.15;letter-spacing:-0.01em;">Tack, ${e(firstName)}!</h1>
        <p style="margin:0 0 24px;font-size:16px;line-height:1.55;color:#4a4640;">Vi har fått din anmälan till Mapsa. Så här kommer <strong style="color:#141312;">${e(a.foretagsnamn)}</strong> att synas på kartan:</p>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f6f1e8;border-radius:16px;">
          <tr><td style="padding:20px;">
            <span style="display:inline-block;background:#ff5a1f;color:#ffffff;font-size:14px;font-weight:700;line-height:1;padding:7px 12px;border-radius:999px;">fr. ${e(price)}</span>
            <p style="margin:14px 0 2px;font-size:18px;font-weight:700;">${e(a.foretagsnamn)}</p>
            <p style="margin:0 0 12px;font-size:14px;color:#6f695e;">${e(category)} · ${e(a.adress)}</p>
            <p style="margin:0;font-size:14px;line-height:1.5;color:#4a4640;">${e(a.tjanst)} – fr. ${e(price)}<br>Boka: <span style="color:#141312;word-break:break-all;">${e(bookingText(a.booking))}</span></p>
          </td></tr>
        </table>

        <h2 style="margin:28px 0 12px;font-size:16px;font-weight:700;">Vad händer nu?</h2>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:15px;line-height:1.5;color:#4a4640;">
          ${step(1, "Vi granskar uppgifterna – inom 48 timmar.")}
          ${step(2, "Behöver något ändras hör vi av oss.")}
          ${step(3, "Din prislapp läggs upp på kartan, och kunderna bokar direkt hos dig.")}
        </table>

        <p style="margin:24px 0 0;padding:14px 16px;background:#fff4ef;border-radius:12px;font-size:14px;font-weight:600;color:#141312;">Gratis första månaden. Inget betalkort.</p>
        <p style="margin:24px 0 0;font-size:15px;line-height:1.55;color:#4a4640;">Har du frågor? Svara bara på det här mejlet.</p>
        <p style="margin:16px 0 0;font-size:15px;line-height:1.55;">Hälsningar,<br><strong>Mapsa UF</strong></p>
        <p style="margin:24px 0 0;"><a href="${SITE}/karta" style="display:inline-block;background:#141312;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:12px 20px;border-radius:999px;">Se kartan</a></p>
      </td></tr>
      <tr><td style="padding:20px 8px 0;font-size:12px;line-height:1.5;color:#6f695e;">
        Du får det här mejlet för att någon anmälde ${e(a.foretagsnamn)} på Mapsa. Var det inte du? Svara på mejlet så tar vi bort uppgifterna.<br>
        Mapsa UF · Blekinge · <a href="${SITE}/integritet" style="color:#6f695e;">Integritetspolicy</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}

function step(n: number, text: string): string {
  return `<tr>
            <td width="34" valign="top" style="padding:0 0 10px;"><span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:999px;background:#141312;color:#ffffff;font-size:12px;font-weight:700;">${n}</span></td>
            <td valign="top" style="padding:2px 0 10px;">${escapeHtml(text)}</td>
          </tr>`;
}

// ---------------------------------------------------------------------------
// Notisen till oss

function teamText(id: number, a: NewApplication): string {
  return [
    `Ny anmälan #${id} på Mapsa`,
    "",
    `Företag: ${oneLine(a.foretagsnamn)} (${getCategory(a.kategori)?.name ?? a.kategori})`,
    `Adress: ${oneLine(a.adress)}`,
    `Billigaste tjänst: ${oneLine(a.tjanst)}, ${a.pris} kr`,
    `Bokning: ${bookingText(a.booking, true)}`,
    `Kontakt: ${oneLine(a.kontaktnamn)}, ${a.mejl}${a.telefon ? `, ${oneLine(a.telefon)}` : ""}`,
    a.kalla ? `Källa: ${oneLine(a.kalla)}` : "",
    "",
    `Granska i adminpanelen: ${SITE}/admin/anmalningar`,
  ]
    .filter((l, i, arr) => l !== "" || arr[i - 1] !== "")
    .join("\n");
}

// ---------------------------------------------------------------------------

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** En rad, utan radbrytningar (ämnesrader och text får aldrig delas upp). */
export function oneLine(s: string): string {
  return s.replace(/[\r\n\t]+/g, " ").trim();
}
