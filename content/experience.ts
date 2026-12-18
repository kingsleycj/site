import type { ChainStep, Role } from "./types.ts";

/**
 * Run of show. Newest first; cues are numbered by start date (Q1 is the first job).
 * Titles are the real ones and stay exactly as written.
 */
export const roles: Role[] = [
  {
    id: "tekaida",
    cue: "Q5",
    title: "Backend Developer",
    org: "TekAIDA Consulting",
    place: "Bedford, England · remote",
    period: "04/2026 — Present",
    start: "2026-04",
    end: null,
    current: true,
    note: "VibeCraft, an AI creative suite: I built its backend, and now its interface is mine too.",
    details: [
      "On VibeCraft, TekAIDA’s AI creative suite, I built the backend from its design to its server. Now the look of the front end is mine as well.",
      "Node, Express and TypeScript over PostgreSQL on Supabase, in Docker Compose on a VPS.",
      "I wrote the API reference the front-end team builds against: auth, projects, conversations, streaming and pagination.",
      "Costed running open models on our own GPUs against paying per token.",
    ],
    project: "vibecraft",
  },
  {
    id: "humstage",
    cue: "Q4",
    title: "Co-founder",
    org: "HumStage",
    orgHref: "https://humstage.app",
    place: "Lagos",
    period: "02/2026 — Present",
    start: "2026-02",
    end: null,
    current: true,
    note: "Building an all-in-one platform for events.",
    details: [
      "I co-founded HumStage and build the product: the server, the web apps and the desktop app.",
      "633 tests run against the server. In a load test, a simulated 500-person event against a production build got every vote to every phone within 255 ms.",
      "Live, with new events joining through the pilot. Desktop 0.2.0 is out for Windows, Mac and Linux, unsigned for now.",
    ],
    project: "humstage",
  },
  {
    id: "harmonykloud",
    cue: "Q3",
    title: "Backend Developer",
    org: "HarmonyKloud",
    orgHref: "https://harmonykloud.com",
    place: "Texas, United States · remote",
    period: "06/2025 — Present",
    start: "2025-06",
    end: null,
    current: true,
    note: "Backend, testing and client training for a US practice-management platform used by 500+ people.",
    details: [
      "Backend work on a practice-management platform for ABA and behavioural health teams in the US, used by 500+ people.",
      "APIs for patient data and appointments, and the integrations with Waystar and Office Ally that keep them in step.",
      "Reliability work: deployment, notifications and error handling.",
      "I test each feature before release, train clients on it afterwards, and join their calls when something goes wrong.",
      "I revamped the HarmonyKloud website.",
    ],
    project: "harmonykloud-website",
  },
  {
    id: "genesys-web3",
    cue: "Q2",
    title: "Web3 Developer",
    org: "Genesys Tech Hub",
    place: "Enugu, Nigeria · hybrid",
    period: "12/2024 — 12/2025",
    start: "2024-12",
    end: "2025-12",
    current: false,
    note: "Smart contracts across three-plus projects, and the Nikolai Tesla Award.",
    details: [
      "Smart contracts in Solidity and Hardhat across three-plus projects.",
      "gNGN, a tokenised naira on central-bank-style rules: mint, burn, pause and multi-signature approval.",
      "Contract work for a civic identity system and an AI Telegram bot during Learnable collaborations.",
      "On the backend team for Tutera, a multi-tenant learning platform.",
    ],
    award: {
      title: "Nikolai Tesla Award",
      detail: "Web3 Student of the Year, Genesys Tech Hub",
      date: "12/2025",
    },
    project: "gngn-token",
  },
  {
    id: "genesys-backend",
    cue: "Q1",
    title: "Backend Engineer",
    org: "Genesys Tech Hub",
    place: "Enugu, Nigeria",
    period: "03/2022 — 07/2023",
    start: "2022-03",
    end: "2023-07",
    current: false,
    note: "First engineering job: backends for client web apps.",
    details: [
      "My first engineering job. I led the backend on client web apps and learned what a deadline costs.",
      "Agile and Scrum, code review, and testing a change before calling it finished.",
    ],
  },
];

/** The 2022 → now scale for the span bars on the rail. */
export const scale = { start: "2022-01", end: "2026-12" };

/** HarmonyKloud's way of working, drawn as a signal chain with a return feed. */
export const chain = {
  title: "Signal chain",
  plain: "How I work at HarmonyKloud",
  lead: "At HarmonyKloud a feature doesn’t leave my hands when the code merges. It goes round this loop.",
  steps: [
    {
      id: "build",
      label: "Build",
      body: "APIs for patient data and appointments, the Waystar and Office Ally integrations, notifications, deployment and error handling.",
    },
    {
      id: "test",
      label: "Test",
      body: "Every feature passes through me before release. I find what breaks, and when the flow or the logic could be better, I propose the change.",
    },
    {
      id: "teach",
      label: "Teach",
      body: "After release I train the clients on it: role-based training, onboarding, go-live readiness and follow-up working sessions.",
    },
    {
      id: "listen",
      label: "Listen",
      body: "I work directly with national and international clients and troubleshoot with them live on calls. What they tell me becomes the next fix.",
    },
  ] satisfies ChainStep[],
  returnLabel: "Return feed: what clients say goes back into the build.",
  website: { line: "I also revamped the HarmonyKloud website.", href: "https://harmonykloud.com", label: "harmonykloud.com" },
  privacy: "No client names and no screens of the real app here, on purpose.",
};

export const credits = {
  title: "Credits",
  education: {
    degree: "B.Eng Computer Engineering",
    school: "Enugu State University of Science and Technology",
    period: "2018 — 2023",
    grade: "Second Class (Upper)",
  },
  award: {
    title: "Nikolai Tesla Award",
    detail: "Web3 Student of the Year",
    issuer: "Genesys Tech Hub",
    date: "12/2025",
  },
  certificates: [
    { title: "Backend Developer", issuer: "Genesys Tech Hub" },
    { title: "Web3 Developer", issuer: "Genesys Tech Hub" },
  ],
};

export const experiencePage = {
  lead: "Five cues since 2022. Three are running now: a UK consultancy’s AI product, a US healthcare platform, and HumStage.",
  columns: { cue: "Cue", time: "Time", role: "Role", where: "Where", notes: "Notes" },
  open: "Show the details",
  close: "Hide the details",
  standby: "Standby",
  go: "Go",
  current: "Running",
  project: "See the work",
  award: "Award",
  creditsLead: "End credits",
  creditLabels: { education: "Education", award: "Award", certificates: "Certificates", grade: "Grade" },
};
