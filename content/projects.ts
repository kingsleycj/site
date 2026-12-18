import type { Project } from "./types.ts";

/**
 * The reel, in order: HumStage leads, then products with real website screens, then the
 * ones that live in a chat window, a block explorer or a desktop, then the early work.
 * Status notes are the honest state on 2026-12-18.
 */
export const projects: Project[] = [
  {
    slug: "humstage",
    name: "HumStage",
    sector: "Events",
    line: "An all-in-one platform for events. Sign-ups and tickets, live Q&A and polls, the big screen, and a desktop app for the venue’s computer.",
    period: "02/2026 — Present",
    year: "2026",
    role: "Co-founder. I build the product.",
    status: {
      kind: "live",
      label: "Live · Pilot",
      note: "Live, with new events joining through the pilot. The desktop app runs on Windows, Mac and Linux; its installers aren’t signed yet.",
    },
    stack: [
      "TypeScript",
      "Node.js 22",
      "Fastify 5",
      "Socket.IO",
      "PostgreSQL",
      "Redis",
      "React 19",
      "Vite",
      "Tailwind v4",
      "Electron",
      "NDI",
      "Cloudflare R2",
      "Paystack",
      "Docker",
      "Render",
      "Groq",
      "MCP",
    ],
    links: [
      { label: "humstage.app", href: "https://humstage.app", kind: "live" },
      { label: "Desktop downloads", href: "https://humstage.app/download", kind: "download" },
    ],
    story: {
      problem: [
        "An event has a lot of moving parts and usually a different tool for each: a form for sign-ups, a payment link, a spreadsheet at the door, a microphone passed along the rows, slides on a laptop nobody wants to touch.",
        "HumStage puts them in one place. Guests sign up and get a QR ticket. In the room they join from any phone with a code, no app and no account, then ask, vote and answer polls. The big screen shows what the room is doing.",
      ],
      hardPart: [
        "Hundreds of phones acting at once. A vote has to reach every screen in the room before the person who cast it looks up.",
        "Anonymous has to mean anonymous. When someone asks without a name, no name is stored, so there is nothing to leak later.",
        "The venue’s screen. Production teams want a clean feed into their vision mixer, not a browser window someone has to watch over.",
      ],
      built: [
        "All of it: the view guests use on their phones, the host’s dashboard, the big screen, and the server that keeps every one of them in step.",
        "Sign-up pages with up to twelve kinds of ticket, QR check-in at the door, payments, polls and quick quizzes.",
        "AI where it helps. It can polish a question, simplify it, read it aloud or translate it into Igbo, Hausa, Yoruba, French and more. For the team it groups similar questions, screens them and writes a recap afterwards. You can even set up an event by chatting with Claude or ChatGPT.",
        "HumStage Desktop, an app for the venue’s computer. It puts the big screen on the projector and sends up to eight feeds, such as the screen and a name caption, to the production team’s video mixer.",
      ],
      standing: [
        "Live, with new events coming in through the pilot.",
        "In a load test with a simulated 500-person event, every phone saw each vote within 255 ms, about a quarter of a second.",
        "Desktop 0.2.0 came out on 10 Dec 2026 for Windows, Mac and Linux. The installers aren’t signed yet, so computers show a warning when you install it, and the download page says so.",
      ],
    },
  },
  {
    slug: "deteck",
    name: "DETECK",
    sector: "Health",
    line: "Medicine verification for Nigeria. Check a pack’s serial number against what its manufacturer recorded: its journey, any recall and, in the beta, how the pack should look.",
    period: "10/2026 — Present",
    year: "2026",
    role: "CTO and product engineer. I built it on my own.",
    status: {
      kind: "live",
      label: "Live · Photo check in beta",
      note: "Live and free to check. The packaging check is in beta and reporting a suspected fake is switched off for now. It checks records and packaging; it can’t test what is inside a pack.",
    },
    stack: [
      "SvelteKit",
      "Svelte 5",
      "TypeScript",
      "Node.js 24",
      "PostgreSQL 18",
      "Drizzle",
      "Better Auth",
      "pg-boss",
      "Cloudflare R2",
      "Resend",
      "Claude",
      "Vitest",
      "Playwright",
      "axe",
      "pnpm workspaces",
    ],
    links: [
      { label: "deteck.ng", href: "https://deteck.ng", kind: "live" },
      { label: "Source", href: "https://github.com/kingsleycj/deteck", kind: "source" },
    ],
    story: {
      problem: [
        "A pack of medicine in Nigeria can pass through many hands before it reaches a patient. The person holding it has no easy way to know it is what the box says.",
        "DETECK lets anyone check. Type or scan the serial number and see what the manufacturer recorded about that pack: where it has been, and whether it has been recalled. No account and no fee, in English, Pidgin, Hausa, Yorùbá and Igbo.",
      ],
      hardPart: [
        "The records are only as good as the people keeping them. Manufacturers, distributors and pharmacies each hold a piece, and the DETECK team reviews and corrects what comes in.",
        "Saying exactly what a check proves. A matching record and matching packaging are evidence, not a lab test, and the site says so plainly.",
      ],
      built: [
        "The whole product, on my own: the free public check, and accounts where manufacturers, distributors and pharmacies keep their records.",
        "A second sign-in step for those accounts, photo uploads, and the emails the service sends.",
        "The beta packaging check, which uses AI to compare photos of a pack with the manufacturer’s own packaging.",
        "Tested in a real browser the way people use it, including with a keyboard and a screen reader.",
      ],
      standing: [
        "Live at deteck.ng and free to check. The packaging check is in beta; reporting a suspected fake is switched off for now.",
        "Being built with partners across Nigeria’s medicine supply chain.",
      ],
    },
  },
  {
    slug: "mktpulz",
    name: "MktPulz",
    sector: "Markets",
    line: "Markets research, trading education and paid membership in one place, built for Nigeria first. I built the whole application, from the members’ pages to the staff tools behind them.",
    period: "11/2026 — Present",
    year: "2026",
    role: "I built the whole application",
    status: {
      kind: "building",
      label: "Building · Not launched",
      note: "Not launched and not deployed yet. Most of the first paid release is built. These screens come from a test copy with sample notes and calendar entries, not live research or prices.",
    },
    stack: [
      "TypeScript",
      "Node.js 26",
      "Next.js 16",
      "React 19",
      "NestJS",
      "Fastify",
      "PostgreSQL 18",
      "Drizzle",
      "Valkey",
      "BullMQ",
      "Paystack",
      "Docker Compose",
      "Terraform",
      "Sentry",
      "Vitest",
      "Playwright",
      "Stryker",
      "pnpm workspaces",
    ],
    links: [],
    story: {
      problem: [
        "MktPulz puts markets research, an economic calendar, courses, live sessions and one-to-one time with trainers behind one membership, priced in naira and built for Nigeria first.",
        "Every note says whether it is education, analysis or opinion, and none of it is a tip.",
      ],
      hardPart: [
        "Money that has to add up. Memberships, renewals, refunds and invoices run through Paystack, and every payment has to count exactly once, even when a message about it arrives twice or a server restarts halfway.",
        "Saying only what is true. There is no licensed price feed yet, so the site shows no prices of its own and each market says where a price would be; the calendar has no forecast column for the same reason.",
      ],
      built: [
        "The whole application: the site members use, a separate app for the staff who run it, and everything behind both.",
        "For members: research notes and market updates, an economic calendar, markets and watchlists, videos, live sessions, courses and one-to-one booking with trainers.",
        "For staff: publishing with an editor’s review, members and billing, refunds and invoices, support, analytics and privacy requests.",
        "Sign-in with a second step or a passkey, payments through Paystack, and the servers it will run on, set up and waiting for launch.",
      ],
      standing: [
        "Building toward its first paid release. It isn’t live yet, so there is no link to follow.",
        "The screens here come from a test copy with sample content: every note and calendar entry in them is marked as a sample.",
      ],
    },
  },
  {
    slug: "vibecraft",
    name: "VibeCraft",
    sector: "AI",
    line: "An AI creative suite that builds websites, books, games and art from a conversation. I built its backend, and now its interface is mine too.",
    period: "04/2026 — Present",
    year: "2026",
    role: "Backend and interface, TekAIDA Consulting",
    status: {
      kind: "live",
      label: "Live",
      note: "Live at vibecraft.today. The backend is mine from its design to its server, and now the look of the front end is too.",
    },
    stack: [
      "TypeScript",
      "Node.js",
      "Express",
      "PostgreSQL on Supabase",
      "Python",
      "FastAPI",
      "Docker Compose",
      "SSE",
      "Groq",
      "Anthropic",
      "OpenAI",
      "Whisper",
    ],
    links: [{ label: "vibecraft.today", href: "https://vibecraft.today", kind: "live" }],
    story: {
      problem: [
        "You describe a bakery’s website, a children’s book or a small browser game, and VibeCraft makes it while you watch, then tells you what it did.",
        "Behind that sit several AI services for text, speech and images, and long jobs that have to keep you updated while they run.",
      ],
      hardPart: [
        "Using several AI companies at once, for text, speech and images, behind one door, so changing provider is a setting rather than a rewrite.",
        "Working out when running AI models on our own machines costs less than paying per use, and doing the sums either way.",
      ],
      built: [
        "The backend: the part that takes a conversation, sends it to the right AI model and streams the result back while you watch.",
        "The layer that picks between AI providers, and a written guide the front-end team builds against.",
        "Now the look of the front end as well: the studio where people describe what they want and watch it being made.",
      ],
      standing: [
        "Live. When speech-to-text moved to a cheaper provider, nothing else had to change.",
        "It now produces finished work: illustrated books that export as PDFs, and builds that change when you ask for a change in the chat.",
      ],
    },
  },
  {
    slug: "imago-dynamics-media",
    name: "Imago Dynamics Media",
    sector: "Agency",
    line: "A website for a brand, video and marketing agency in Lagos. I wrote it, designed it, built it and set up everything it runs on.",
    period: "08/2026 — 09/2026",
    year: "2026",
    role: "Copy, design, build, SEO and deployment",
    status: {
      kind: "shipped",
      label: "Shipped",
      note: "Finished client work, live at imagodynamicsmedia.com. Google’s speed test scores it 95/100 on phones and 100/100 on desktop.",
    },
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Resend", "Zoho Mail", "DNS"],
    links: [{ label: "imagodynamicsmedia.com", href: "https://imagodynamicsmedia.com", kind: "live" }],
    story: {
      problem: [
        "An agency that sells brand and video work needs a site that shows that work, and nothing its team has to maintain or configure afterwards.",
      ],
      hardPart: [
        "Everything around the code: the words and how the content is organised, being found on Google, the domain and the mailboxes, and a speed target with a number on it.",
      ],
      built: [
        "The copy and the content structure first, then the design and the build.",
        "Search: set up so Google finds and lists every page.",
        "The domain, the hosting, the business mailboxes, and the emails the site sends.",
      ],
      standing: ["Live. Google’s speed test scores it 95/100 on phones and 100/100 on desktop."],
    },
  },
  {
    slug: "harmonykloud-website",
    name: "HarmonyKloud website",
    sector: "Healthcare",
    line: "I revamped the HarmonyKloud website, the public face of the practice-management platform I work on as a backend developer.",
    period: "While at HarmonyKloud",
    year: "2026",
    role: "Website revamp, alongside my backend role",
    status: {
      kind: "shipped",
      label: "Shipped",
      note: "Live at harmonykloud.com. The claim stays general on purpose: I revamped the website, and what is on it is HarmonyKloud’s.",
    },
    stack: [],
    links: [{ label: "harmonykloud.com", href: "https://harmonykloud.com", kind: "live" }],
    story: {
      problem: [
        "HarmonyKloud is a US practice-management platform for ABA and behavioural health teams, used by 500+ people. Its public website is where a practice decides whether to book a demo.",
      ],
      hardPart: [
        "Knowing the audience. I train clients on the product and join their calls, so I knew what a practice wants to see first.",
      ],
      built: ["I revamped the HarmonyKloud website."],
      standing: ["Live at harmonykloud.com."],
    },
  },
  {
    slug: "simbi-ai-bot",
    section: "open-source",
    name: "SIMBI-AI Bot",
    sector: "Education",
    line: "A Telegram bot that answers students’ study questions. Identity and rewards live on a smart contract, so it knows you without an account.",
    period: "04/2025 — Present",
    year: "2025",
    role: "Smart contracts and bot backend",
    status: {
      kind: "live",
      label: "Live on Telegram",
      note: "Live on Telegram. During its demo run at Learnable it answered 300+ questions.",
    },
    stack: ["Telegram Bot API", "Solidity", "Smart contracts", "NFTs"],
    links: [
      { label: "Open in Telegram", href: "https://t.me/simbi_ai_bot", kind: "telegram" },
      { label: "Source", href: "https://github.com/kingsleycj/simbi-bot", kind: "source" },
    ],
    story: {
      problem: [
        "Students study late, on their phones, inside Telegram. They don’t want another app or another sign-up.",
        "SIMBI answers study questions in the chat they already use.",
      ],
      hardPart: [
        "Identity without accounts. Verification, usage tracking, tokens and NFT rewards had to live on chain and still feel instant inside a chat.",
      ],
      built: [
        "The smart contracts for identity verification, usage tracking, tokens and NFT rewards, and the bot backend that talks to them.",
      ],
      standing: ["Live on Telegram. 300+ questions answered during the Learnable demo run."],
    },
  },
  {
    slug: "gngn-token",
    section: "open-source",
    name: "gNGN Token",
    sector: "Web3",
    line: "A tokenised naira written to central-bank-style rules: mint, burn, pause and multi-signature approval. On a testnet.",
    period: "05/2025 — 06/2025",
    year: "2025",
    role: "Contracts and tests, Genesys Tech Hub",
    status: {
      kind: "testnet",
      label: "Testnet · Base Sepolia",
      note: "Deployed to Base Sepolia, a testnet. It has never handled real money and wasn’t built to.",
    },
    stack: ["Solidity", "Hardhat", "ERC-20", "Multi-signature"],
    links: [
      {
        label: "Contract on Basescan",
        href: "https://sepolia.basescan.org/address/0x0aF4e2C83B26A42e8a9348Cb9681BCFFa767f378",
        kind: "contract",
      },
      { label: "Source", href: "https://github.com/kingsleycj/gnaira-token", kind: "source" },
    ],
    story: {
      problem: [
        "If a digital naira followed Central Bank of Nigeria–style rules, no one person could create, freeze or destroy money alone. What would the contracts look like?",
      ],
      hardPart: [
        "Multi-signature approval on every operation that matters, with tests written from the rules rather than from the code, so they caught what I had assumed.",
      ],
      built: [
        "ERC-20 contracts in Solidity and Hardhat for minting, burning and pausing, with multi-signature approval flows modelled on CBN-style requirements, and the simulations run against them.",
      ],
      standing: ["Deployed to Base Sepolia, a testnet. No real money, by design."],
    },
  },
  {
    slug: "search-beam",
    section: "open-source",
    name: "Search Beam",
    sector: "Desktop",
    line: "A Spotlight-style search popup for GNOME Shell 50. One shortcut opens GNOME’s own search in a box in the middle of the screen.",
    period: "11/2026",
    year: "2026",
    role: "Wrote it and published it",
    status: {
      kind: "shipped",
      label: "Shipped · on extensions.gnome.org",
      note: "Published on extensions.gnome.org for GNOME 50. Open source.",
    },
    stack: ["JavaScript", "GNOME Shell"],
    links: [
      { label: "extensions.gnome.org", href: "https://extensions.gnome.org/extension/11602/search-beam/", kind: "extension" },
      { label: "Source", href: "https://github.com/kingsleycj/search-beam", kind: "source" },
    ],
    story: {
      problem: [
        "The launcher extension I relied on, Search Light, stopped loading on GNOME 50. So I wrote a replacement.",
      ],
      hardPart: [
        "Starting from scratch against the current GNOME Shell APIs instead of patching the old code, and keeping it entirely keyboard-driven: Enter opens the top result, arrows and Tab move, Esc puts you back in the window you came from.",
      ],
      built: [
        "One shortcut opens GNOME’s own search (apps, settings, files and every search provider) in a centred box. It closes when you open a result, click outside or switch windows.",
        "Settings for colours, transparency, corner radius, border, font sizes and a blurred-wallpaper background. It works across multiple monitors.",
        "Optional online answers, off by default: Wiktionary definitions and Wikipedia summaries, readable inside the popup.",
      ],
      standing: ["Shipped. Published on extensions.gnome.org for GNOME 50, with the source on GitHub."],
    },
  },
  {
    slug: "early-reel",
    name: "Early reel",
    sector: "Archive",
    line: "Four early projects: civic identity on chain, a learning platform, a campus media app and digital health records.",
    year: "Early",
    status: {
      kind: "shipped",
      label: "Shipped · early work",
      note: "Early work, kept for the record. Source is linked where it is public.",
    },
    /** The record doesn't say what each was built with, so no stack is claimed. */
    stack: [],
    links: [],
    story: {
      problem: [],
      hardPart: [],
      built: [],
      standing: ["Early work, kept for the record."],
    },
    early: [
      {
        name: "CivicLink",
        line: "Decentralised civic identity. I wrote the contract functions for creating an identity and controlling access to it. The prototype ran through a full demo week.",
        href: "https://github.com/kingsleycj/civic-IdentityW3",
      },
      {
        name: "Tutera",
        line: "A multi-tenant learning platform for institutions and creators. I was on the backend team at Genesys Tech Hub.",
      },
      {
        name: "eBuzz",
        line: "A campus media app. I built the backend for sign-up, login and posting, and 50+ students used it in its launch week.",
        href: "https://github.com/esutBuzz/ebuzz-backend",
      },
      {
        name: "Medbloc",
        line: "Digital health records: API endpoints for patient data, hospital registration and scheduling, with validation and role-based access.",
        href: "https://github.com/learnable-2022/DPR-4-BE",
      },
    ],
  },
];

/** The reel and the board: everything not in the open-source section. */
export const reelProjects = projects.filter((p) => p.section !== "open-source");
/** Published for anyone to use or build on; listed on /work under "Public access". */
export const openSource = projects.filter((p) => p.section === "open-source");

/** A reel project with a case page. Open-source entries don't have one. */
export function getProject(slug: string): Project | undefined {
  return reelProjects.find((p) => p.slug === slug);
}

/** Slugs with a /work/<slug> page. */
export const projectSlugs = reelProjects.map((p) => p.slug);
export const openSourceSlugs = openSource.map((p) => p.slug);

/** Where a project lives: its case page, or its entry in the open-source section. */
export function projectHref(slug: string): string {
  return projectSlugs.includes(slug) ? `/work/${slug}` : `/work#${slug}`;
}
