import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyBrief, type BriefData } from "../lib/brief.ts";
import { canAutoReply, firstName, ownerMail, sender, visitorMail } from "../lib/mail.ts";
import { site } from "../content/site.ts";

const hostile = (): BriefData => ({
  ...emptyBrief(),
  topic: "project",
  details: { company: "<b>Acme</b>", stage: "An idea", timeline: "Flexible", budget: "<img src=x onerror=alert(1)>" },
  message: "We need a booking product.\nPayments too. <script>alert(1)</script> Visit http://spam.example now.",
  link: "https://drive.example/doc?a=1&b=<2>",
  name: "Ada Lovelace",
  email: "ada@example.com",
  company: "Acme & Co",
  zone: "Europe/London",
  contactBy: "WhatsApp",
  phone: "+44 7700 900123",
});
const at = new Date("2026-12-18T18:06:00Z");

test("the brief escapes everything a visitor typed", () => {
  const { html, subject } = ownerMail(hostile(), [{ name: "brief<1>.pdf", size: 120_000 }], at);
  assert.ok(!html.includes("<script>"), "raw script tag");
  assert.ok(!html.includes("<img src=x"), "raw img tag");
  assert.ok(!html.includes("<b>Acme</b>"), "raw markup in details");
  assert.ok(html.includes("&lt;script&gt;"), "script shown as text");
  assert.ok(html.includes("We need a booking product.<br>Payments too."), "line breaks kept");
  assert.ok(html.includes("mailto:ada@example.com"), "reply button");
  assert.ok(html.includes("https://wa.me/447700900123"), "WhatsApp button when asked for");
  assert.ok(!/[\r\n]/.test(subject), "subject is one line");
});

test("the auto-reply never repeats what the visitor wrote", () => {
  const d = hostile();
  const { html, text } = visitorMail(d, at);
  for (const s of ["booking product", "spam.example", "drive.example", "Acme", "7700", "alert"]) {
    assert.ok(!html.includes(s) && !text.includes(s), `echoed "${s}"`);
  }
  assert.ok(html.includes("Thanks, Ada."), "greets a plain first name");
  assert.ok(html.includes("a project to build"), "names the topic they picked");
  const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  for (const l of links) assert.ok(l.startsWith(site.url), `unexpected link ${l}`);
});

test("a name that isn't a name is left out of the auto-reply", () => {
  for (const name of ["Buy http://x.example", "www.spam.example", "12345", "<b>Hi</b>", "Free-money-now-click-here-today-ok"]) {
    assert.equal(firstName(name), null, name);
    const { html } = visitorMail({ ...hostile(), name }, at);
    assert.ok(html.includes(">Thanks.<"), `greeting for "${name}"`);
  }
  assert.equal(firstName("Chiamaka Obi"), "Chiamaka");
  assert.equal(firstName("Zoë"), "Zoë");
  assert.equal(firstName("Jean-Luc Picard"), "Jean-Luc");
});

test("both emails use only what mail clients render", () => {
  for (const { html, text } of [ownerMail(hostile(), [], at), visitorMail(hostile(), at)]) {
    assert.ok(Buffer.byteLength(html) < 60 * 1024, "well under Gmail's 102 KB clip");
    assert.ok(text.length > 40, "plain-text twin");
    for (const bad of ["var(--", "display:flex", "display:grid", "position:absolute", "position:fixed", "<svg", "<img", "background-image"]) {
      assert.ok(!html.includes(bad), `uses ${bad}`);
    }
    assert.ok(html.includes('name="color-scheme"'), "declares its colour scheme");
    assert.ok(html.includes("<!--[if mso]>"), "pins fonts for Outlook");
  }
});

test("senders: display names are set in code, and Resend's test sender never auto-replies", () => {
  assert.equal(sender("hello@mail.example.com", "Talkback"), "Talkback <hello@mail.example.com>");
  assert.equal(sender("Someone <hello@mail.example.com>", "Kingsley Nweke"), "Kingsley Nweke <hello@mail.example.com>");
  assert.equal(canAutoReply(undefined), false);
  assert.equal(canAutoReply("onboarding@resend.dev"), false);
  assert.equal(canAutoReply("Portfolio <onboarding@resend.dev>"), false);
  assert.equal(canAutoReply("hello@mail.example.com"), true);
});
