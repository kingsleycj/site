/**
 * Talkback: the intake behind every "Write to me". A visitor says why they're reaching out, gives
 * the details, attaches or links a brief, says who they are, reviews it and sends it.
 * Limits live in lib/brief.ts so the form and the server agree.
 */

export type TopicId = "role" | "project" | "humstage" | "other";

interface DetailSpec {
  question: string;
  note?: string;
  noteLink?: string;
  fields: Record<string, { label: string; placeholder?: string; optional?: boolean; options?: string[] }>;
}

export const brief = {
  title: "Talkback",
  plain: "Write to me",
  cue: "Q7",
  stepsLabel: "Five short steps",
  lead: "Five short steps. Tell me what it’s about, attach or link a brief if you have one, and it comes straight to me in Lagos.",
  direct: "Rather write an email?",
  directLink: "Email me directly",

  steps: [
    { id: "topic", cue: "Q1", label: "Topic" },
    { id: "details", cue: "Q2", label: "Details" },
    { id: "brief", cue: "Q3", label: "Brief" },
    { id: "you", cue: "Q4", label: "You" },
    { id: "review", cue: "Q5", label: "Review" },
  ],

  topic: {
    question: "What’s this about?",
    options: [
      { id: "role", label: "A role", line: "Full-time or contract, remote or hybrid." },
      { id: "project", label: "A project to build", line: "A whole product, or one part of it: an app, a backend, a website." },
      { id: "humstage", label: "HumStage", line: "An event, the pilot, a partnership." },
      { id: "other", label: "Something else", line: "A question, an idea, a hello." },
    ] as { id: TopicId; label: string; line: string }[],
  },

  details: {
    role: {
      question: "Tell me about the role.",
      fields: {
        company: { label: "Company", placeholder: "Who’s hiring" },
        title: { label: "Role", placeholder: "e.g. Senior software engineer" },
        arrangement: { label: "Arrangement", options: ["Full-time", "Contract", "Part-time", "Not decided"] },
        location: { label: "Where", placeholder: "Remote, hybrid, a city" },
        link: { label: "Job description link", placeholder: "https://", optional: true },
      },
    },
    project: {
      question: "Tell me about the project.",
      fields: {
        company: { label: "Company or project", placeholder: "Name, if it has one", optional: true },
        stage: { label: "Where it stands", options: ["An idea", "Designs or a spec", "A product that needs work", "Not sure"] },
        timeline: { label: "Timeline", options: ["As soon as possible", "Within a month", "In the next quarter", "Flexible"] },
        budget: { label: "Budget, if you have one", placeholder: "Any currency, a range is fine", optional: true },
      },
    },
    humstage: {
      question: "Tell me about the event.",
      note: "Event organisers can also join the pilot directly on humstage.app.",
      noteLink: "humstage.app",
      fields: {
        kind: { label: "Kind of event", placeholder: "Conference, service, wedding, class…" },
        when: { label: "When", placeholder: "A date or a month", optional: true },
        size: { label: "Roughly how many people", placeholder: "A rough number", optional: true },
      },
    },
    other: {
      question: "Anything I should know first?",
      fields: {
        subject: { label: "Subject", placeholder: "A few words" },
      },
    },
  } as Record<TopicId, DetailSpec>,

  brief: {
    question: "The brief.",
    message: { label: "What do you need?", placeholder: "The problem, what you have so far, what good looks like. A few sentences is enough.", hint: "At least a couple of sentences." },
    files: {
      label: "Attach files",
      hint: "PDF, Word, slides, spreadsheets, text or images. Up to 3 files, 4 MB in total.",
      choose: "Choose files",
      drop: "or drop them here",
      remove: "Remove",
    },
    link: { label: "Or link to it", placeholder: "Google Drive, Notion, Figma, GitHub…", optional: true },
  },

  you: {
    question: "Who should I reply to?",
    name: { label: "Your name", placeholder: "First and last" },
    email: { label: "Email", placeholder: "you@company.com" },
    company: { label: "Company", placeholder: "Optional", optional: true },
    zone: { label: "Your time zone", hint: "Detected from your browser, so I can suggest a call at a sensible hour." },
    contactBy: { label: "Best way to reach you", options: ["Email", "A video call", "WhatsApp"] },
    phone: { label: "WhatsApp number", placeholder: "With country code", optional: true },
  },

  review: {
    question: "Check it over.",
    edit: "Edit",
    none: "Nothing attached",
    send: "Send the brief",
    sending: "Sending…",
  },

  done: {
    title: "It’s in.",
    line: "Thanks. I’ll reply to {email} from Lagos.",
    again: "Send another",
    back: "Back to the work",
  },

  fallback: {
    title: "One more step.",
    line: "Direct sending isn’t switched on yet, so your brief is ready to go from your own mail app. Attachments have to be added there by hand.",
    open: "Open in my mail app",
    copy: "Copy the brief",
    copied: "Copied",
  },

  nav: { back: "Back", next: "Next", optional: "optional" },

  errors: {
    required: "This one’s needed.",
    email: "That doesn’t look like an email address.",
    url: "That doesn’t look like a link. Start it with https://",
    short: "A little more, please. A couple of sentences helps.",
    long: "That’s longer than I can take here. Attach it as a file instead.",
    fileType: "That file type isn’t accepted.",
    fileCount: "Up to 3 files.",
    fileSize: "Files can add up to 4 MB. Link to anything bigger.",
    server: "Something went wrong sending it. Your brief is still here; try again, or use your mail app.",
    rate: "That’s a few in a row. Give it a minute and try again.",
  },

  /** The email that arrives. */
  mail: {
    subject: "Brief: {topic} from {name}",
    fallbackSubject: "A brief for Kingsley",
    heading: "A new brief from the site",
  },
};
