import { mail } from "@/content/mail";
import { site } from "@/content/site";
import { LIMITS, parseBrief, validateAll } from "@/lib/brief";
import { canAutoReply, ownerMail, sender, visitorMail } from "@/lib/mail";

/**
 * Receives a brief from /contact/brief and sends two emails through Resend's REST API (no SDK):
 * the brief to Kingsley, files attached, and then a short auto-reply to the visitor. The markup
 * is in lib/mail.ts. Setup, step by step: docs/resend-setup.md.
 *
 * - RESEND_API_KEY: without it the form falls back to the visitor's mail app.
 * - BRIEF_TO: where briefs arrive, and where replies to the auto-reply go. Defaults to the
 *   contact email in content/site.ts.
 * - BRIEF_FROM: the sender on a domain verified in Resend, e.g. "hello@mail.example.com".
 *   Without it, Resend's test sender is used, which only delivers to the Resend account's own
 *   address, so no auto-reply goes out.
 * - BRIEF_AUTOREPLY=off turns the auto-reply off.
 *
 * Nothing is stored. Files go straight into the email and are dropped.
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
/** Best effort: per server instance, which is enough to blunt a script. */
const hits = new Map<string, number[]>();
/** One auto-reply per address per half hour, so the form can't be used to flood someone's inbox. */
const REPLY_GAP_MS = 30 * 60 * 1000;
const replied = new Map<string, number>();

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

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
  const from = process.env.BRIEF_FROM?.trim() || "onboarding@resend.dev";
  const inbox = process.env.BRIEF_TO?.trim() || site.contact.email;
  const at = new Date();

  const owner = ownerMail(data, files.map((f) => ({ name: safeName(f.name), size: f.size })), at);
  const res = await send(key, {
    from: sender(from, mail.owner.fromName),
    to: [inbox],
    reply_to: data.email.trim(),
    subject: owner.subject,
    text: owner.text,
    html: owner.html,
    attachments,
  });
  if (!res?.ok) {
    console.error("brief: send failed", res?.status ?? "network");
    return json({ ok: false, error: "server" }, 502);
  }

  // The auto-reply. Its failure never fails the brief, which has already arrived.
  const to = data.email.trim().toLowerCase();
  const last = replied.get(to) ?? 0;
  if (canAutoReply(process.env.BRIEF_FROM) && process.env.BRIEF_AUTOREPLY !== "off" && now - last > REPLY_GAP_MS) {
    replied.set(to, now);
    if (replied.size > 5000) replied.clear();
    const visitor = visitorMail(data, at);
    const auto = await send(key, {
      from: sender(from, mail.visitor.fromName),
      to: [data.email.trim()],
      reply_to: inbox,
      subject: visitor.subject,
      text: visitor.text,
      html: visitor.html,
      headers: { "Auto-Submitted": "auto-generated", "X-Auto-Response-Suppress": "All" },
    });
    if (!auto?.ok) console.error("brief: auto-reply failed", auto?.status ?? "network");
  }
  return json({ ok: true });
}

/** One email through Resend's REST API, with a timeout so a slow call can't hang the form. */
function send(key: string, body: Record<string, unknown>) {
  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
}
