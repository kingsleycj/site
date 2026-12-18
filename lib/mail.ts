/**
 * Talkback's two emails, as HTML that holds up in every mail client: Gmail (web and apps),
 * Outlook (Windows, Mac, web), Apple Mail, Yahoo and the rest.
 *
 * - Tables for layout, inline styles on every element, `bgcolor` beside every background.
 * - No CSS variables, flex, grid, positioning, background images or SVG, and no images at all,
 *   so nothing breaks when a client blocks remote content.
 * - The site's fonts load where a client allows web fonts (Apple Mail, iOS Mail); everywhere else
 *   the stacks fall back to system fonts, and Outlook for Windows is pinned to Arial and Consolas.
 * - Designed dark, like the site. `color-scheme` tells clients the dark is intended, so Apple
 *   Mail and Outlook leave it alone; Gmail's iOS app may still invert it, and it stays readable.
 * - Every value a visitor typed is escaped. Each email has a plain-text twin.
 *
 * Server only: the route imports it. Words come from content/mail.ts.
 */
import { brief } from "../content/brief.ts";
import { mail } from "../content/mail.ts";
import { site } from "../content/site.ts";
import { detailFields, topicLabel, type BriefData } from "./brief.ts";

/** The site's palette, as literal hex (mail clients don't do CSS variables). */
const C = {
  void: "#050506",
  panel: "#0d0e10",
  graphite: "#1a1b1f",
  seam: "#26282d",
  steel: "#8d939b",
  silver: "#c3c8cf",
  chrome: "#e9ebee",
  ir: "#ff4a1c",
  uv: "#8b6bff",
} as const;

const SANS = "'Mona Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const DISPLAY = "'Hubot Sans','Arial Black','Helvetica Neue',Helvetica,Arial,sans-serif";
const MONO = "'Monaspace Neon',ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono','Courier New',monospace";

export const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Escapes, then keeps the visitor's line breaks. */
const paragraphs = (s: string) => escape(s.trim()).replace(/\r?\n/g, "<br>");
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
/** One line, for subjects and headers. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

const host = () => new URL(site.url).host;

/** "Fri 18 Dec 2026, 19:06" in Lagos, or in another zone when it's a real one. */
function when(date: Date, timeZone = site.location.tz): string | null {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
  } catch {
    return null;
  }
}
function clock(date: Date, timeZone: string): string | null {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
  } catch {
    return null;
  }
}

/** The visitor's first name, only when it plainly is one. Anything else (a URL, digits, a slogan) is left out. */
export function firstName(name: string): string | null {
  const full = name.trim();
  // A link, digits, an address or markup anywhere means it isn't a name.
  if (full.length > 60 || full.split(/\s+/).length > 4 || /[\d@<>:/\\]|www\.|\.[a-z]{2,}\b/i.test(full)) return null;
  const first = full.split(/\s+/)[0] ?? "";
  return /^\p{L}[\p{L}'’-]{0,29}$/u.test(first) ? first : null;
}

/* ---------- Building blocks ---------- */

const label = (text: string, color: string = C.steel) =>
  `<span class="mono" style="font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.08em;text-transform:uppercase;color:${color};">${text}</span>`;

/** The broadcast test bars under the header: chrome to void, then infrared and ultraviolet. */
function bars(): string {
  const greys = ["#e9ebee", "#c3c8cf", "#9aa0a8", "#73787f", "#4d5157", "#2b2d32", "#141518"];
  const cells = [...greys, C.ir, C.uv]
    .map((c) => `<td width="11%" height="4" bgcolor="${c}" style="height:4px;line-height:4px;font-size:0;background:${c};">&nbsp;</td>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>`;
}

function header(tally: string): string {
  return `
<tr><td class="px" bgcolor="${C.void}" style="padding:28px 32px 20px;background:${C.void};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td class="stack" valign="top" style="padding:0;">
      <a href="${site.url}" style="text-decoration:none;color:${C.chrome};"><span class="display" style="font-family:${DISPLAY};font-size:17px;line-height:20px;font-weight:800;letter-spacing:0.02em;text-transform:uppercase;font-stretch:125%;color:${C.chrome};">${escape(site.wordmark)}</span></a><br>
      ${label(escape(mail.roleLine))}
    </td>
    <td class="stack hdr-r" valign="top" align="right" style="padding:2px 0 0 16px;white-space:nowrap;text-align:right;">
      ${label(`<span style="color:${C.ir};">&#9679;</span>&nbsp;${escape(tally)}`, C.chrome)}<br>
      ${label(`${escape(brief.cue)} &middot; ${escape(brief.title)}`)}
    </td>
  </tr></table>
</td></tr>
<tr><td bgcolor="${C.void}" style="padding:0 32px;background:${C.void};" class="px">${bars()}</td></tr>`;
}

function footer(text: string): string {
  return `
<tr><td class="px" bgcolor="${C.void}" style="padding:24px 32px 32px;background:${C.void};border-top:1px solid ${C.seam};">
  <p style="margin:0 0 10px;font-family:${SANS};font-size:12px;line-height:18px;color:${C.steel};">${text}</p>
  ${label(`<a href="${site.url}" style="color:${C.steel};text-decoration:underline;">${escape(host())}</a> &middot; ${escape(site.name)}`)}
</td></tr>`;
}

/** A button that renders as a button in Outlook too: the colour sits on the cell, not the link. */
function button(href: string, text: string, kind: "ir" | "ghost" = "ir"): string {
  const bg = kind === "ir" ? C.ir : C.void;
  const fg = kind === "ir" ? C.void : C.chrome;
  const border = kind === "ir" ? C.ir : C.seam;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-table;margin:0 8px 8px 0;"><tr>
<td bgcolor="${bg}" style="background:${bg};border:1px solid ${border};border-radius:2px;mso-padding-alt:12px 18px;">
<a href="${escape(href)}" style="display:inline-block;padding:12px 18px;font-family:${MONO};font-size:12px;line-height:16px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${fg};text-decoration:none;" class="mono">${text}&nbsp;&rarr;</a>
</td></tr></table>`;
}

function section(title: string, inner: string): string {
  return `
<tr><td class="px" bgcolor="${C.panel}" style="padding:0 32px 26px;background:${C.panel};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:14px 0 10px;border-top:1px solid ${C.seam};">${label(escape(title))}</td></tr></table>
  ${inner}
</td></tr>`;
}

/** Label and value rows; the columns stack on narrow screens. */
function rows(items: [string, string][]): string {
  const tr = items
    .map(
      ([k, v]) => `<tr>
<td class="stack" valign="top" width="38%" style="padding:7px 12px 7px 0;border-bottom:1px solid ${C.seam};">${label(escape(k))}</td>
<td class="stack" valign="top" style="padding:7px 0;border-bottom:1px solid ${C.seam};font-family:${SANS};font-size:15px;line-height:22px;color:${C.chrome};word-break:break-word;overflow-wrap:anywhere;">${v}</td>
</tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${tr}</table>`;
}

function shell(title: string, preheader: string, body: string): string {
  const font = (family: string, file: string) =>
    `@font-face{font-family:'${family}';src:url('${site.url}/fonts/${file}') format('woff2');font-weight:100 900;font-stretch:75% 125%;font-display:swap;}`;
  return `<!doctype html>
<html lang="en-GB" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escape(title)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<!--[if mso]><style>table,td,p,a,span,h1{font-family:Arial,Helvetica,sans-serif !important;}.mono{font-family:Consolas,'Courier New',monospace !important;}.display{font-family:'Arial Black',Arial,sans-serif !important;}</style><![endif]-->
<style>
${font("Hubot Sans", "HubotSans-VF.woff2")}
${font("Mona Sans", "MonaSans-VF.woff2")}
${font("Monaspace Neon", "MonaspaceNeon-VF.woff2")}
:root{color-scheme:light dark;supported-color-schemes:light dark;}
body{margin:0 !important;padding:0 !important;width:100% !important;background:${C.void};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;}
table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;}
a{color:${C.chrome};}
a[x-apple-data-detectors]{color:inherit !important;text-decoration:none !important;}
u + .body a{color:inherit;text-decoration:none;}
@media (max-width:620px){
  .px{padding-left:20px !important;padding-right:20px !important;}
  .h1{font-size:30px !important;line-height:32px !important;}
  .stack{display:block !important;width:100% !important;box-sizing:border-box;border-bottom:0 !important;padding-right:0 !important;}
  .hdr-r{text-align:left !important;padding-top:12px !important;padding-left:0 !important;}
}
</style>
</head>
<body class="body" bgcolor="${C.void}" style="margin:0;padding:0;background:${C.void};">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.void};opacity:0;">${escape(preheader)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.void}" style="background:${C.void};">
<tr><td align="center" style="padding:24px 10px;">
<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;border:1px solid ${C.seam};">
${body}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

/* ---------- The brief, for Kingsley ---------- */

export interface FileInfo {
  name: string;
  size: number;
}

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

export function ownerMail(d: BriefData, files: FileInfo[], at = new Date()): { subject: string; html: string; text: string } {
  const m = mail.owner;
  const name = d.name.trim();
  const first = firstName(name) ?? name.split(/\s+/)[0] ?? "";
  const company = d.company.trim();
  const topic = topicLabel(d.topic) || brief.mail.fallbackSubject;
  const subject = oneLine(brief.mail.subject.replace("{topic}", topic).replace("{name}", name || host()));
  const excerpt = oneLine(d.message).slice(0, 110);
  const received = when(at) ?? at.toISOString();
  const theirs = d.zone && d.zone !== site.location.tz ? clock(at, d.zone) : null;

  const mailto = `mailto:${d.email.trim()}?subject=${encodeURIComponent(`Re: ${subject}`)}`;
  const digits = d.phone.replace(/[^\d]/g, "");
  const whatsapp = d.contactBy === "WhatsApp" && digits.length >= 8 ? `https://wa.me/${digits}` : null;

  const rawDetails = detailFields(d.topic)
    .map(([k, spec]) => [spec.label, (d.details[k] ?? "").trim()] as [string, string])
    .filter(([, v]) => v);
  const details = rawDetails.map(([k, v]) => [k, escape(v)] as [string, string]);

  const who: [string, string][] = [
    [m.labels.name, escape(name)],
    [m.labels.email, `<a href="mailto:${escape(d.email.trim())}" style="color:${C.chrome};">${escape(d.email.trim())}</a>`],
  ];
  if (company) who.push([m.labels.company, escape(company)]);
  if (d.zone) who.push([m.labels.zone, escape(d.zone)]);
  who.push([m.labels.contactBy, escape(d.contactBy)]);
  if (d.phone.trim()) who.push([m.labels.phone, escape(d.phone.trim())]);

  const link = d.link.trim();
  const body = `
${header(m.tally)}
<tr><td class="px" bgcolor="${C.panel}" style="padding:30px 32px 22px;background:${C.panel};">
  <h1 class="h1 display" style="margin:0 0 12px;font-family:${DISPLAY};font-size:36px;line-height:38px;font-weight:800;letter-spacing:-0.01em;text-transform:uppercase;font-stretch:118%;color:${C.chrome};">${escape(topic)}</h1>
  <p style="margin:0 0 4px;font-family:${SANS};font-size:16px;line-height:24px;color:${C.chrome};">${escape(fill(m.from, { name, company: company ? `, ${company}` : "" }))}</p>
  <p style="margin:0 0 20px;">${label(escape(fill(m.received, { when: `${received} ${mail.wat}` })))}${
    theirs ? `<br>${label(escape(fill(m.theirTime, { time: theirs, zone: d.zone })))}` : ""
  }</p>
  ${button(mailto, escape(fill(m.reply, { first })))}${whatsapp ? button(whatsapp, escape(fill(m.whatsapp, { first })), "ghost") : ""}
</td></tr>
${details.length ? section(m.sections.details, rows(details)) : ""}
${section(
  m.sections.brief,
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${C.graphite}" style="padding:18px 20px;background:${C.graphite};border-left:2px solid ${C.ir};font-family:${SANS};font-size:15px;line-height:24px;color:${C.silver};word-break:break-word;overflow-wrap:anywhere;">${paragraphs(d.message)}</td></tr></table>`,
)}
${link ? section(m.sections.link, `<p style="margin:0;font-family:${SANS};font-size:15px;line-height:22px;word-break:break-all;"><a href="${escape(link)}" style="color:${C.chrome};">${escape(link)}</a></p>`) : ""}
${files.length ? section(m.sections.files, rows(files.map((f) => [kb(f.size), escape(f.name)] as [string, string]))) : ""}
${section(m.sections.who, rows(who))}
${footer(escape(fill(m.footer, { host: host() })))}`;

  const text = [
    `${m.tally.toUpperCase()} · ${topic}`,
    fill(m.from, { name, company: company ? `, ${company}` : "" }),
    fill(m.received, { when: `${received} ${mail.wat}` }),
    "",
    ...rawDetails.map(([k, v]) => `${k}: ${v}`),
    rawDetails.length ? "" : null,
    d.message.trim(),
    "",
    link ? `${m.sections.link}: ${link}` : null,
    files.length ? `${m.sections.files}: ${files.map((f) => f.name).join(", ")}` : null,
    "",
    `${m.labels.name}: ${name}`,
    `${m.labels.email}: ${d.email.trim()}`,
    company ? `${m.labels.company}: ${company}` : null,
    d.zone ? `${m.labels.zone}: ${d.zone}` : null,
    `${m.labels.contactBy}: ${d.contactBy}${d.phone.trim() ? ` (${d.phone.trim()})` : ""}`,
    "",
    fill(m.footer, { host: host() }),
  ]
    .filter((l): l is string => l !== null)
    .join("\n");

  return { subject, html: shell(subject, fill(m.preheader, { name, company: company ? `, ${company}` : "", excerpt }), body), text };
}

/* ---------- The auto-reply, for the visitor ---------- */

export function visitorMail(d: BriefData, at = new Date()): { subject: string; html: string; text: string } {
  const m = mail.visitor;
  const first = firstName(d.name);
  const label0 = topicLabel(d.topic) || brief.topic.options[brief.topic.options.length - 1].label;
  const topic = label0.charAt(0).toLowerCase() + label0.slice(1);
  const at0 = `${when(at) ?? at.toISOString()} ${mail.wat}`;
  const greeting = first ? fill(m.greeting, { first }) : m.greetingPlain;
  const lines = m.lines.map((l) => fill(l, { topic, when: at0 }));
  const subject = m.subject;

  const body = `
${header(m.tally)}
<tr><td class="px" bgcolor="${C.panel}" style="padding:34px 32px 10px;background:${C.panel};">
  <h1 class="h1 display" style="margin:0 0 22px;font-family:${DISPLAY};font-size:40px;line-height:42px;font-weight:800;letter-spacing:-0.01em;text-transform:uppercase;font-stretch:118%;color:${C.chrome};">${escape(m.title)}</h1>
  <p style="margin:0 0 14px;font-family:${SANS};font-size:17px;line-height:26px;color:${C.chrome};">${escape(greeting)}</p>
  ${lines.map((l) => `<p style="margin:0 0 14px;font-family:${SANS};font-size:16px;line-height:25px;color:${C.silver};">${escape(l)}</p>`).join("\n  ")}
  <p style="margin:22px 0 26px;font-family:${SANS};font-size:16px;line-height:24px;color:${C.chrome};">${escape(m.signoff)}</p>
  ${button(`${site.url}/work`, escape(m.cta))}
  <p style="margin:0;font-size:0;line-height:18px;">&nbsp;</p>
</td></tr>
${footer(escape(fill(m.footer, { host: host() })))}`;

  const text = [m.title, "", greeting, "", ...lines.flatMap((l) => [l, ""]), m.signoff, "", `${m.cta}: ${site.url}/work`, "", fill(m.footer, { host: host() })].join("\n");

  return { subject, html: shell(subject, m.preheader, body), text };
}

/** The display name and address for a sender, from BRIEF_FROM ("Name <a@b>" or "a@b"). */
export function sender(from: string, name: string): string {
  const address = from.match(/<([^>]+)>/)?.[1] ?? from.trim();
  return `${name} <${address}>`;
}

/** Resend's shared test sender only delivers to the account's own address, so no auto-reply from it. */
export function canAutoReply(from: string | undefined): boolean {
  if (!from) return false;
  const address = from.match(/<([^>]+)>/)?.[1] ?? from.trim();
  return /@/.test(address) && !/@resend\.dev$/i.test(address);
}
