"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { brief as copy, type TopicId } from "@/content/brief";
import { site } from "@/content/site";
import { ui } from "@/content/ui";
import {
  ACCEPT_ATTR,
  LIMITS,
  detailFields,
  emptyBrief,
  fileErrors,
  subject,
  summary,
  topicLabel,
  validateAll,
  validateStep,
  type BriefData,
  type Errors,
  type StepId,
} from "@/lib/brief";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { EASE_CSS, FRAME } from "@/lib/motion";
import { depthOn } from "@/lib/theme";

const KEY = "talkback-brief";
type Status = "editing" | "sending" | "done" | "fallback" | "error";

/**
 * 3D prototype: the steps sit on a shallow carousel, and a change of step turns it by one card
 * (the section swings in about an axis behind it, from the side it's coming from). Visual only:
 * the DOM, the focus order and the live region are the same as without it.
 */
function turn(el: Element | null | undefined, dir: number) {
  if (!el || !dir || !depthOn() || !matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)").matches) return;
  el.animate([{ transform: `rotateY(${dir * 34}deg)`, opacity: 0.15 }, { transform: "none", opacity: 1 }], { duration: 12 * FRAME, easing: EASE_CSS.dolly });
}

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/**
 * Talkback: five steps from "why are you reaching out" to a sent brief. Each step validates before
 * the next; the draft (not the files) survives a refresh in session storage; focus moves to each
 * step's heading and a polite live region says where you are.
 */
export function BriefForm() {
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [data, setData] = useState<BriefData>(emptyBrief);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("editing");
  const [serverError, setServerError] = useState<"server" | "rate" | null>(null);
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const started = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const shown = useRef({ step: 0, status: "editing" as Status });
  const stepId = copy.steps[step].id as StepId;

  // Restore a draft, read ?topic=, and detect the visitor's time zone.
  useEffect(() => {
    started.current = Date.now();
    const raf = requestAnimationFrame(() => {
      let saved: Partial<BriefData> = {};
      try {
        saved = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
      } catch {}
      const q = new URLSearchParams(location.search).get("topic");
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
      setData((d) => ({
        ...d,
        ...saved,
        details: { ...d.details, ...(saved.details ?? {}) },
        topic: (saved.topic || (copy.topic.options.some((o) => o.id === q) ? (q as TopicId) : d.topic)) as TopicId | "",
        zone: saved.zone || zone,
      }));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(data));
    } catch {}
  }, [data]);

  // Only on a real change of step or outcome (dev mode runs effects twice; this stays idempotent).
  useEffect(() => {
    if (shown.current.step === step && shown.current.status === status) return;
    const dir = Math.sign(step - shown.current.step);
    shown.current = { step, status };
    heading.current?.focus({ preventScroll: true });
    turn(heading.current?.closest("section"), dir);
    heading.current?.closest("section")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [step, status]);

  const clearError = (key: string) =>
    setErrors((e) => {
      if (!e[key]) return e;
      const rest = { ...e };
      delete rest[key];
      return rest;
    });
  const set = (k: keyof BriefData, v: string) => {
    setData((d) => ({ ...d, [k]: v }));
    clearError(k);
  };
  const setDetail = (k: string, v: string) => {
    setData((d) => ({ ...d, details: { ...d.details, [k]: v } }));
    clearError(`details.${k}`);
  };

  const goTo = useCallback((i: number) => {
    setErrors({});
    setStep(i);
    setReached((r) => Math.max(r, i));
  }, []);

  const focusFirstError = (e: Errors) => {
    const first = Object.keys(e)[0];
    requestAnimationFrame(() => document.getElementById(`f-${first}`)?.focus());
  };

  const next = () => {
    const e = validateStep(stepId, data, files);
    setErrors(e);
    if (Object.keys(e).length) return focusFirstError(e);
    goTo(step + 1);
  };

  const addFiles = (list: FileList | File[]) => {
    const merged = [...files, ...Array.from(list)].filter((f, i, all) => all.findIndex((g) => g.name === f.name && g.size === f.size) === i);
    const err = fileErrors(merged);
    if (err) {
      setErrors((e) => ({ ...e, files: err }));
      return;
    }
    clearError("files");
    setFiles(merged);
  };

  const send = async () => {
    const e = validateAll(data, files);
    if (Object.keys(e).length) {
      const at = copy.steps.findIndex((s) => Object.keys(validateStep(s.id as StepId, data, files)).length);
      setErrors(e);
      setStep(at);
      return;
    }
    setStatus("sending");
    setServerError(null);
    const fd = new FormData();
    fd.set("topic", data.topic);
    for (const [k] of detailFields(data.topic)) fd.set(`details.${k}`, data.details[k] ?? "");
    for (const k of ["message", "link", "name", "email", "company", "zone", "contactBy", "phone"] as const) fd.set(k, data[k]);
    fd.set("started", String(started.current));
    fd.set("website", (document.getElementById("f-website") as HTMLInputElement | null)?.value ?? "");
    files.forEach((f) => fd.append("files", f));
    try {
      const res = await fetch("/api/brief", { method: "POST", body: fd });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setStatus("done");
        try {
          sessionStorage.removeItem(KEY);
        } catch {}
        return;
      }
      if (body.fallback) return setStatus("fallback");
      if (body.errors) {
        setErrors(body.errors);
        setStatus("editing");
        return;
      }
      setServerError(res.status === 429 ? "rate" : "server");
      setStatus("editing");
    } catch {
      setServerError("server");
      setStatus("editing");
    }
  };

  const text = summary(data, files.map((f) => f.name));
  const mailto = `mailto:${site.contact.email}?subject=${encodeURIComponent(subject(data))}&body=${encodeURIComponent(text.length > 1800 ? `${text.slice(0, 1800)}…` : text)}`;

  if (status === "done" || status === "fallback") {
    const done = status === "done";
    return (
      <section className="brief-panel" aria-labelledby="brief-final">
        <p className="label flex items-center gap-2 text-ir">
          <span className="status-dot" data-kind="live" aria-hidden="true" />
          {done ? copy.steps[4].cue : copy.steps[4].label}
        </p>
        <h2 id="brief-final" ref={heading} tabIndex={-1} className="display chrome-text is-swept text-[clamp(2.5rem,6vw,4.5rem)] outline-none">
          {done ? copy.done.title : copy.fallback.title}
        </h2>
        <p className="max-w-[36rem] text-lg leading-relaxed text-silver">{done ? copy.done.line.replace("{email}", data.email.trim()) : copy.fallback.line}</p>
        {done ? (
          <div className="flex flex-wrap gap-3">
            <Link href="/work" className="brief-btn brief-btn-primary">
              {copy.done.back}
              <Icon name="arrow-e" size={14} />
            </Link>
            <button
              type="button"
              className="brief-btn"
              onClick={() => {
                setData({ ...emptyBrief(), zone: data.zone });
                setFiles([]);
                setStep(0);
                setReached(0);
                setStatus("editing");
              }}
            >
              {copy.done.again}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <a href={mailto} className="brief-btn brief-btn-primary">
              {copy.fallback.open}
              <Icon name="arrow-ne" size={14} />
            </a>
            <button
              type="button"
              className="brief-btn"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                } catch {}
              }}
            >
              <Icon name={copied ? "check" : "copy"} size={14} />
              <span aria-live="polite">{copied ? copy.fallback.copied : copy.fallback.copy}</span>
            </button>
          </div>
        )}
      </section>
    );
  }

  const err = (k: string) => (errors[k] ? copy.errors[errors[k]] : null);
  const hs = copy.details.humstage;
  const hsNote = hs.note && hs.noteLink ? hs.note.split(hs.noteLink) : null;

  return (
    <div className="brief">
      <nav className="brief-steps" aria-label={copy.title}>
        <ol>
          {copy.steps.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className="brief-step"
                data-state={i === step ? "current" : i < step || i <= reached ? "done" : "next"}
                aria-current={i === step ? "step" : undefined}
                disabled={i > reached}
                onClick={() => goTo(i)}
              >
                <span className="brief-light" aria-hidden="true" />
                <span className="label text-steel">{s.cue}</span>
                <span className="label-lg">{s.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="label mt-6 text-steel">
          {copy.direct}{" "}
          <a href={`mailto:${site.contact.email}?subject=${encodeURIComponent(copy.mail.fallbackSubject)}`} className="text-chrome underline decoration-seam-strong underline-offset-4 hover:decoration-chrome">
            {copy.directLink}
          </a>
        </p>
      </nav>

      <form
        className="brief-panel"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (stepId === "review") void send();
          else next();
        }}
      >
        <p className="sr-only" aria-live="polite">
          {copy.steps[step].cue} {copy.steps[step].label}
        </p>
        <span aria-hidden="true" className="brief-ghost" data-side="prev">
          {step > 0 ? (
            <>
              <span className="label">{copy.steps[step - 1].cue}</span>
              <span className="label-lg text-silver">{copy.steps[step - 1].label}</span>
            </>
          ) : null}
        </span>
        <span aria-hidden="true" className="brief-ghost" data-side="next">
          {step < copy.steps.length - 1 ? (
            <>
              <span className="label">{copy.steps[step + 1].cue}</span>
              <span className="label-lg text-silver">{copy.steps[step + 1].label}</span>
            </>
          ) : null}
        </span>
        {/* A field people never see. Bots fill it in. */}
        <div aria-hidden="true" className="brief-hp">
          <label htmlFor="f-website">Website</label>
          <input id="f-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </div>

        <section aria-labelledby="brief-q" className="flex flex-col gap-7">
          <p className="label text-steel">
            {copy.steps[step].cue} · {copy.steps[step].label}
          </p>
          <h2 id="brief-q" ref={heading} tabIndex={-1} className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-[800] uppercase leading-[0.95] text-chrome outline-none [font-stretch:118%]">
            {stepId === "topic" && copy.topic.question}
            {stepId === "details" && (data.topic ? copy.details[data.topic].question : copy.topic.question)}
            {stepId === "brief" && copy.brief.question}
            {stepId === "you" && copy.you.question}
            {stepId === "review" && copy.review.question}
          </h2>

          {stepId === "topic" ? (
            <fieldset aria-describedby={err("topic") ? "e-topic" : undefined}>
              <legend className="sr-only">{copy.topic.question}</legend>
              <div className="brief-cards" id="f-topic" tabIndex={-1}>
                {copy.topic.options.map((o) => (
                  <label key={o.id} className="brief-card">
                    <input type="radio" name="topic" value={o.id} checked={data.topic === o.id} onChange={() => set("topic", o.id)} className="sr-only" />
                    <span className="font-display text-[1.25rem] font-[780] uppercase leading-none text-chrome [font-stretch:115%]">{o.label}</span>
                    <span className="text-[0.9375rem] leading-snug text-silver">{o.line}</span>
                  </label>
                ))}
              </div>
              <ErrorText id="e-topic" text={err("topic")} />
            </fieldset>
          ) : null}

          {stepId === "details" && data.topic ? (
            <div className="flex flex-col gap-6">
              {data.topic === "humstage" && hsNote ? (
                <p className="text-silver">
                  {hsNote[0]}
                  <a href={site.humstage.href} target="_blank" rel="noopener" className="text-chrome underline decoration-seam-strong underline-offset-4">
                    {copy.details.humstage.noteLink} ↗<span className="sr-only"> ({ui.external})</span>
                  </a>
                  {hsNote[1]}
                </p>
              ) : null}
              {detailFields(data.topic).map(([k, spec]) =>
                spec.options ? (
                  <Chips key={k} id={`f-details.${k}`} label={spec.label} options={spec.options} value={data.details[k] ?? ""} onChange={(v) => setDetail(k, v)} error={err(`details.${k}`)} />
                ) : (
                  <Field
                    key={k}
                    id={`f-details.${k}`}
                    label={spec.label}
                    optional={spec.optional}
                    error={err(`details.${k}`)}
                    input={
                      <input
                        id={`f-details.${k}`}
                        type={k === "link" ? "url" : "text"}
                        inputMode={k === "link" ? "url" : undefined}
                        value={data.details[k] ?? ""}
                        placeholder={spec.placeholder}
                        maxLength={LIMITS.field + 20}
                        onChange={(e) => setDetail(k, e.target.value)}
                        className="brief-input"
                        aria-invalid={!!err(`details.${k}`)}
                        aria-describedby={err(`details.${k}`) ? `e-details.${k}` : undefined}
                      />
                    }
                  />
                ),
              )}
            </div>
          ) : null}

          {stepId === "brief" ? (
            <div className="flex flex-col gap-6">
              <Field
                id="f-message"
                label={copy.brief.message.label}
                hint={`${copy.brief.message.hint} ${data.message.trim().length}/${LIMITS.message.max}`}
                error={err("message")}
                input={
                  <textarea
                    id="f-message"
                    value={data.message}
                    placeholder={copy.brief.message.placeholder}
                    rows={7}
                    maxLength={LIMITS.message.max + 200}
                    onChange={(e) => set("message", e.target.value)}
                    className="brief-input brief-textarea"
                    aria-invalid={!!err("message")}
                    aria-describedby={`h-message${err("message") ? " e-message" : ""}`}
                  />
                }
              />
              <div className="flex flex-col gap-2">
                <span className="label text-steel" id="l-files">
                  {copy.brief.files.label} <span className="text-steel">({copy.nav.optional})</span>
                </span>
                <div
                  className={cn("brief-drop", dragging && "is-over")}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
                  }}
                >
                  <input
                    ref={fileInput}
                    id="f-files"
                    type="file"
                    multiple
                    accept={ACCEPT_ATTR}
                    className="sr-only"
                    aria-labelledby="l-files"
                    aria-describedby={`h-files${err("files") ? " e-files" : ""}`}
                    onChange={(e) => {
                      if (e.target.files) addFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <button type="button" className="brief-btn" onClick={() => fileInput.current?.click()}>
                    <Icon name="plus" size={14} />
                    {copy.brief.files.choose}
                  </button>
                  <span className="label text-steel">{copy.brief.files.drop}</span>
                </div>
                <p id="h-files" className="text-[0.875rem] text-steel">
                  {copy.brief.files.hint}
                </p>
                {files.length ? (
                  <ul className="flex flex-col gap-1">
                    {files.map((f) => (
                      <li key={f.name + f.size} className="flex items-center justify-between gap-3 border border-seam bg-carbon px-3 py-2">
                        <span className="min-w-0 truncate text-[0.9375rem] text-chrome">{f.name}</span>
                        <span className="flex shrink-0 items-center gap-3">
                          <span className="label text-steel">{kb(f.size)}</span>
                          <button type="button" className="label text-steel hover:text-ir" onClick={() => setFiles((all) => all.filter((x) => x !== f))} aria-label={`${copy.brief.files.remove} ${f.name}`}>
                            <Icon name="close" size={12} />
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <ErrorText id="e-files" text={err("files")} />
              </div>
              <Field
                id="f-link"
                label={copy.brief.link.label}
                optional
                error={err("link")}
                input={
                  <input
                    id="f-link"
                    type="url"
                    inputMode="url"
                    value={data.link}
                    placeholder={copy.brief.link.placeholder}
                    onChange={(e) => set("link", e.target.value)}
                    className="brief-input"
                    aria-invalid={!!err("link")}
                    aria-describedby={err("link") ? "e-link" : undefined}
                  />
                }
              />
            </div>
          ) : null}

          {stepId === "you" ? (
            <div className="grid gap-6 md:grid-cols-2">
              <Field id="f-name" label={copy.you.name.label} error={err("name")} input={<input id="f-name" autoComplete="name" value={data.name} placeholder={copy.you.name.placeholder} onChange={(e) => set("name", e.target.value)} className="brief-input" aria-invalid={!!err("name")} aria-describedby={err("name") ? "e-name" : undefined} />} />
              <Field id="f-email" label={copy.you.email.label} error={err("email")} input={<input id="f-email" type="email" autoComplete="email" inputMode="email" value={data.email} placeholder={copy.you.email.placeholder} onChange={(e) => set("email", e.target.value)} className="brief-input" aria-invalid={!!err("email")} aria-describedby={err("email") ? "e-email" : undefined} />} />
              <Field id="f-company" label={copy.you.company.label} optional input={<input id="f-company" autoComplete="organization" value={data.company} onChange={(e) => set("company", e.target.value)} className="brief-input" />} />
              <Field id="f-zone" label={copy.you.zone.label} hint={copy.you.zone.hint} input={<input id="f-zone" value={data.zone} onChange={(e) => set("zone", e.target.value)} className="brief-input" aria-describedby="h-zone" />} />
              <div className="md:col-span-2">
                <Chips id="f-contactBy" label={copy.you.contactBy.label} options={copy.you.contactBy.options} value={data.contactBy} onChange={(v) => set("contactBy", v)} />
              </div>
              {data.contactBy === copy.you.contactBy.options[2] ? (
                <Field id="f-phone" label={copy.you.phone.label} optional input={<input id="f-phone" type="tel" autoComplete="tel" value={data.phone} placeholder={copy.you.phone.placeholder} onChange={(e) => set("phone", e.target.value)} className="brief-input" />} />
              ) : null}
            </div>
          ) : null}

          {stepId === "review" ? (
            <dl className="brief-review">
              <Row label={copy.steps[0].label} onEdit={() => goTo(0)}>
                {topicLabel(data.topic)}
              </Row>
              <Row label={copy.steps[1].label} onEdit={() => goTo(1)}>
                {detailFields(data.topic)
                  .filter(([k]) => (data.details[k] ?? "").trim())
                  .map(([k, spec]) => (
                    <span key={k} className="block">
                      <span className="text-steel">{spec.label}:</span> {data.details[k]}
                    </span>
                  ))}
              </Row>
              <Row label={copy.steps[2].label} onEdit={() => goTo(2)}>
                <span className="block whitespace-pre-wrap">{data.message.trim()}</span>
                <span className="label mt-2 block text-steel">{files.length ? files.map((f) => f.name).join(", ") : copy.review.none}</span>
                {data.link.trim() ? <span className="mt-1 block break-all text-chrome">{data.link.trim()}</span> : null}
              </Row>
              <Row label={copy.steps[3].label} onEdit={() => goTo(3)}>
                <span className="block">
                  {data.name.trim()} · {data.email.trim()}
                  {data.company.trim() ? ` · ${data.company.trim()}` : ""}
                </span>
                <span className="label mt-1 block text-steel">
                  {data.zone} · {data.contactBy}
                  {data.phone.trim() ? ` · ${data.phone.trim()}` : ""}
                </span>
              </Row>
            </dl>
          ) : null}
        </section>

        {serverError ? (
          <p role="alert" className="border-l-2 border-ir bg-carbon px-4 py-3 text-silver">
            {copy.errors[serverError]}{" "}
            <a href={mailto} className="text-chrome underline underline-offset-4">
              {copy.fallback.open}
            </a>
          </p>
        ) : null}

        <div className="brief-actions">
          {step > 0 ? (
            <button type="button" className="brief-btn" onClick={() => goTo(step - 1)}>
              <Icon name="arrow-w" size={14} />
              {copy.nav.back}
            </button>
          ) : (
            <span />
          )}
          <button type="submit" className="brief-btn brief-btn-primary" disabled={status === "sending"}>
            {stepId === "review" ? (status === "sending" ? copy.review.sending : copy.review.send) : copy.nav.next}
            <Icon name="arrow-e" size={14} />
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ id, label, optional, hint, error, input }: { id: string; label: string; optional?: boolean; hint?: string; error?: string | null; input: ReactNode }) {
  const key = id.replace(/^f-/, "");
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="label text-steel">
        {label} {optional ? <span className="text-steel">({copy.nav.optional})</span> : null}
      </label>
      {input}
      {hint ? (
        <p id={`h-${key}`} className="text-[0.875rem] text-steel">
          {hint}
        </p>
      ) : null}
      <ErrorText id={`e-${key}`} text={error} />
    </div>
  );
}

function Chips({ id, label, options, value, onChange, error }: { id: string; label: string; options: string[]; value: string; onChange: (v: string) => void; error?: string | null }) {
  const key = id.replace(/^f-/, "");
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? `e-${key}` : undefined}>
      <legend className="label mb-2 text-steel">{label}</legend>
      <div className="flex flex-wrap gap-2" id={id} tabIndex={-1}>
        {options.map((o) => (
          <label key={o} className="brief-chip">
            <input type="radio" name={id} value={o} checked={value === o} onChange={() => onChange(o)} className="sr-only" />
            <span>{o}</span>
          </label>
        ))}
      </div>
      <ErrorText id={`e-${key}`} text={error} />
    </fieldset>
  );
}

function ErrorText({ id, text }: { id: string; text?: string | null }) {
  if (!text) return null;
  return (
    <p id={id} className="label flex items-center gap-2 text-ir">
      <span aria-hidden="true">●</span>
      {text}
    </p>
  );
}

function Row({ label, onEdit, children }: { label: string; onEdit: () => void; children: ReactNode }) {
  return (
    <div className="brief-review-row">
      <dt className="label text-steel">{label}</dt>
      <dd className="min-w-0 text-[1rem] leading-relaxed text-silver">{children}</dd>
      <dd>
        <button type="button" className="label text-chrome underline decoration-seam-strong underline-offset-4 hover:decoration-chrome" onClick={onEdit}>
          {copy.review.edit}
          <span className="sr-only"> {label}</span>
        </button>
      </dd>
    </div>
  );
}
