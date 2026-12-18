import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, emptyBrief, fileErrors, parseBrief, summary, validateAll, validateStep, type BriefData } from "../lib/brief.ts";

const good = (): BriefData => ({
  ...emptyBrief(),
  topic: "project",
  details: { stage: "An idea", timeline: "Flexible" },
  message: "We need a backend for a booking product, with payments and a small admin.",
  name: "Ada Obi",
  email: "ada@example.com",
  zone: "Europe/London",
});

test("a complete brief passes every step", () => {
  assert.deepEqual(validateAll(good()), {});
});

test("each step catches what it owns", () => {
  assert.equal(validateStep("topic", { ...good(), topic: "" }).topic, "required");
  assert.equal(validateStep("details", { ...good(), details: {} })["details.stage"], "required");
  assert.equal(validateStep("details", { ...good(), topic: "role", details: { company: "X", title: "Y", arrangement: "Contract", location: "Remote", link: "not a link" } })["details.link"], "url");
  assert.equal(validateStep("brief", { ...good(), message: "Hi" }).message, "short");
  assert.equal(validateStep("brief", { ...good(), message: "x".repeat(LIMITS.message.max + 1) }).message, "long");
  assert.equal(validateStep("brief", { ...good(), link: "ftp://example.com" }).link, "url");
  assert.equal(validateStep("you", { ...good(), email: "ada@" }).email, "email");
  assert.equal(validateStep("you", { ...good(), name: " " }).name, "required");
});

test("files: count, type and total size are enforced", () => {
  const f = (name: string, size = 1000, type = "") => ({ name, size, type });
  assert.equal(fileErrors([f("brief.pdf", 1000, "application/pdf")]), null);
  assert.equal(fileErrors([f("a.pdf"), f("b.pdf"), f("c.pdf"), f("d.pdf")]), "fileCount");
  assert.equal(fileErrors([f("run.exe")]), "fileType");
  assert.equal(fileErrors([f("fake.pdf", 1000, "application/x-msdownload")]), "fileType");
  assert.equal(fileErrors([f("big.pdf", LIMITS.totalBytes + 1)]), "fileSize");
});

test("the server parses only known fields and topics", () => {
  const form = new FormData();
  form.set("topic", "hack");
  form.set("message", "hello");
  form.set("contactBy", "Carrier pigeon");
  form.set("evil", "x");
  const d = parseBrief(form);
  assert.equal(d.topic, "");
  assert.equal(d.contactBy, "Email");
  assert.ok(!("evil" in d));
});

test("the summary carries what was asked", () => {
  const text = summary(good(), ["deck.pdf"]);
  for (const s of ["A project to build", "An idea", "booking product", "deck.pdf", "Ada Obi", "ada@example.com", "Europe/London"]) {
    assert.ok(text.includes(s), s);
  }
});
