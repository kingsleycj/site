/**
 * The brief, shared by the form (client) and the route that sends it (server): limits, accepted
 * files, validation and the plain-text summary. No secrets and no network here.
 */
import { brief, type TopicId } from "../content/brief.ts";

export const LIMITS = {
  files: 3,
  /** Vercel caps a request body at 4.5 MB; this leaves room for the text fields. */
  totalBytes: 4 * 1024 * 1024,
  message: { min: 40, max: 6000 },
  field: 200,
} as const;

/** Extension → accepted MIME types. Browsers sometimes send "" or octet-stream; the extension decides. */
export const ACCEPT: Record<string, string[]> = {
  pdf: ["application/pdf"],
  doc: ["application/msword"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  ppt: ["application/vnd.ms-powerpoint"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  xls: ["application/vnd.ms-excel"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  csv: ["text/csv"],
  txt: ["text/plain"],
  md: ["text/markdown", "text/plain"],
  rtf: ["application/rtf", "text/rtf"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  webp: ["image/webp"],
};
export const ACCEPT_ATTR = Object.keys(ACCEPT)
  .map((e) => `.${e}`)
  .join(",");

export type StepId = (typeof brief.steps)[number]["id"];

export interface BriefData {
  topic: TopicId | "";
  details: Record<string, string>;
  message: string;
  link: string;
  name: string;
  email: string;
  company: string;
  zone: string;
  contactBy: string;
  phone: string;
}

export const emptyBrief = (): BriefData => ({
  topic: "",
  details: {},
  message: "",
  link: "",
  name: "",
  email: "",
  company: "",
  zone: "",
  contactBy: brief.you.contactBy.options[0],
  phone: "",
});

export interface FileLike {
  name: string;
  size: number;
  type: string;
}

export type ErrorKey = keyof typeof brief.errors;
export type Errors = Record<string, ErrorKey>;

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim()) && s.length <= 254;
export const isUrl = (s: string) => {
  try {
    const u = new URL(s.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

const ext = (name: string) => name.toLowerCase().split(".").pop() ?? "";

export function fileErrors(files: FileLike[]): ErrorKey | null {
  if (files.length > LIMITS.files) return "fileCount";
  if (files.some((f) => !(ext(f.name) in ACCEPT))) return "fileType";
  if (files.some((f) => f.type && f.type !== "application/octet-stream" && !ACCEPT[ext(f.name)].includes(f.type))) return "fileType";
  if (files.reduce((n, f) => n + f.size, 0) > LIMITS.totalBytes) return "fileSize";
  return null;
}

type FieldSpec = { label: string; optional?: boolean; options?: string[]; placeholder?: string };

/** The detail fields for a topic, in order. */
export function detailFields(topic: TopicId | ""): [string, FieldSpec][] {
  if (!topic) return [];
  return Object.entries(brief.details[topic].fields) as [string, FieldSpec][];
}

/** Errors for one step; an empty object means the step is complete. */
export function validateStep(step: StepId, d: BriefData, files: FileLike[] = []): Errors {
  const e: Errors = {};
  const tooLong = (k: string, v: string) => v.length > LIMITS.field && (e[k] = "long");
  if (step === "topic") {
    if (!d.topic) e.topic = "required";
  }
  if (step === "details") {
    for (const [k, spec] of detailFields(d.topic)) {
      const v = (d.details[k] ?? "").trim();
      if (!spec.optional && !v) e[`details.${k}`] = "required";
      else if (k === "link" && v && !isUrl(v)) e[`details.${k}`] = "url";
      else tooLong(`details.${k}`, v);
    }
  }
  if (step === "brief") {
    const m = d.message.trim();
    if (!m) e.message = "required";
    else if (m.length < LIMITS.message.min) e.message = "short";
    else if (m.length > LIMITS.message.max) e.message = "long";
    if (d.link.trim() && !isUrl(d.link)) e.link = "url";
    const f = fileErrors(files);
    if (f) e.files = f;
  }
  if (step === "you") {
    if (!d.name.trim()) e.name = "required";
    else tooLong("name", d.name);
    if (!d.email.trim()) e.email = "required";
    else if (!isEmail(d.email)) e.email = "email";
    tooLong("company", d.company);
    tooLong("phone", d.phone);
  }
  return e;
}

export function validateAll(d: BriefData, files: FileLike[] = []): Errors {
  return Object.assign({}, ...brief.steps.map((s) => validateStep(s.id, d, files)));
}

export function topicLabel(t: TopicId | "") {
  return brief.topic.options.find((o) => o.id === t)?.label ?? "";
}

/** The brief as plain text: the email body, the mailto body and what "Copy the brief" copies. */
export function summary(d: BriefData, fileNames: string[] = []): string {
  const lines: string[] = [];
  lines.push(`${brief.steps[0].label}: ${topicLabel(d.topic)}`);
  for (const [k, spec] of detailFields(d.topic)) {
    const v = (d.details[k] ?? "").trim();
    if (v) lines.push(`${spec.label}: ${v}`);
  }
  lines.push("", d.message.trim(), "");
  if (d.link.trim()) lines.push(`${brief.brief.link.label}: ${d.link.trim()}`);
  if (fileNames.length) lines.push(`${brief.brief.files.label}: ${fileNames.join(", ")}`);
  lines.push("", `${brief.you.name.label}: ${d.name.trim()}`, `${brief.you.email.label}: ${d.email.trim()}`);
  if (d.company.trim()) lines.push(`${brief.you.company.label}: ${d.company.trim()}`);
  if (d.zone) lines.push(`${brief.you.zone.label}: ${d.zone}`);
  lines.push(`${brief.you.contactBy.label}: ${d.contactBy}${d.phone.trim() ? ` (${d.phone.trim()})` : ""}`);
  return lines.join("\n");
}

export function subject(d: BriefData): string {
  return brief.mail.subject.replace("{topic}", topicLabel(d.topic) || "A brief").replace("{name}", d.name.trim() || "the site");
}

/** Parses the brief out of a submitted form (server). Unknown keys are ignored. */
export function parseBrief(form: FormData): BriefData {
  const s = (k: string) => String(form.get(k) ?? "").slice(0, LIMITS.message.max + 10);
  const topic = s("topic");
  const d = emptyBrief();
  d.topic = brief.topic.options.some((o) => o.id === topic) ? (topic as TopicId) : "";
  for (const [k] of detailFields(d.topic)) d.details[k] = s(`details.${k}`);
  d.message = s("message");
  d.link = s("link");
  d.name = s("name");
  d.email = s("email");
  d.company = s("company");
  d.zone = s("zone").slice(0, 64);
  const by = s("contactBy");
  d.contactBy = brief.you.contactBy.options.includes(by) ? by : brief.you.contactBy.options[0];
  d.phone = s("phone");
  return d;
}
