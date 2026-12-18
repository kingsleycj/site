import { brief } from "@/content/brief";
import { site } from "@/content/site";
import { LIMITS, parseBrief, subject, summary, validateAll } from "@/lib/brief";

/**
 * Receives a brief from /contact/brief and emails it, files attached, through Resend's REST API
 * (no SDK). Needs RESEND_API_KEY; without it the form falls back to the visitor's mail app.
 * Optional: BRIEF_TO (defaults to the contact email) and BRIEF_FROM (defaults to Resend's
 * onboarding sender, which only delivers to the Resend account's own address).
 * Nothing is stored. Files go straight into the email and are dropped.
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
/** Best effort: per server instance, which is enough to blunt a script. */
const hits = new Map<string, number[]>();

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const safeName = (n: string) => n.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "attachment";

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > LIMITS.totalBytes + 512 * 1024) return json({ ok: false, error: "fileSize" }, 413);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return json({ ok: false, error: "rate" }, 429);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: "server" }, 400);
  }

  // Bots: a filled honeypot or a form finished faster than a person could. Pretend it worked.
  const started = Number(form.get("started") ?? 0);
  if (String(form.get("website") ?? "") !== "" || !started || now - started < 3000) return json({ ok: true });

  const data = parseBrief(form);
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const errors = validateAll(data, files);
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);

  const key = process.env.RESEND_API_KEY;
  if (!key) return json({ ok: false, fallback: true }, 503);

  const attachments = await Promise.all(
    files.map(async (f) => ({ filename: safeName(f.name), content: Buffer.from(await f.arrayBuffer()).toString("base64") })),
  );
  const text = summary(data, files.map((f) => f.name));
  const html = `<div style="font-family:ui-sans-serif,system-ui,sans-serif;color:#111;max-width:640px"><p style="font:600 12px ui-monospace,monospace;letter-spacing:.04em;text-transform:uppercase;color:#666">${escape(brief.mail.heading)}</p><pre style="white-space:pre-wrap;font:15px/1.55 ui-sans-serif,system-ui,sans-serif">${escape(text)}</pre></div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.BRIEF_FROM || "Portfolio brief <onboarding@resend.dev>",
      to: [process.env.BRIEF_TO || site.contact.email],
      reply_to: data.email.trim(),
      subject: subject(data),
      text,
      html,
      attachments,
    }),
  }).catch(() => null);

  if (!res?.ok) {
    console.error("brief: send failed", res?.status ?? "network");
    return json({ ok: false, error: "server" }, 502);
  }
  return json({ ok: true });
}
