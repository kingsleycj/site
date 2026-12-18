/**
 * Labels, hints, cursor words, the crawl, the preloader, the 404 and every other small piece
 * of interface copy. Plain words first; the broadcast metaphor sits next to them, never instead.
 */

/** The routes. `label` is the nav word and the accessible name; `title` is the on-page metaphor. */
export const nav = [
  { id: "home", href: "/", label: "Home", title: "The stage", cue: "Q0" },
  { id: "work", href: "/work", label: "Work", title: "The reel", cue: "Q1" },
  { id: "experience", href: "/experience", label: "Experience", title: "Run of show", cue: "Q2" },
  { id: "about", href: "/about", label: "About", title: "Backstage", cue: "Q3" },
  { id: "toolkit", href: "/toolkit", label: "Toolkit", title: "Tech rider", cue: "Q4" },
  { id: "now", href: "/now", label: "Now", title: "On deck", cue: "Q5" },
  { id: "contact", href: "/contact", label: "Contact", title: "Call sheet", cue: "Q6" },
] as const;

export type NavId = (typeof nav)[number]["id"];

export const ui = {
  skip: "Skip to content",
  menu: { open: "Menu", close: "Close", label: "Site" },
  rail: {
    label: "Kingsley Nweke",
    navLabel: "Pages",
    onAir: "On air",
    runOfShow: "Run of show",
    runOfShowPlain: "Experience",
    writeToMe: "Write to me",
    present: "now",
    drawer: "Run of show",
    open: "Open the rail",
    tuck: "Tuck the rail away",
    pin: "Pin the rail open",
    handle: "Rail",
    hint: "Pull here to open the rail, or press \\",
    write: "Write to me",
  },
  toggles: {
    lights: { label: "House lights", down: "Down", up: "Up", hint: "Switch between the dark and light theme" },
    monitor: { label: "Monitor", muted: "Muted", on: "On", hint: "Interface sounds, off by default" },
  },
  clock: {
    frames: "frames since you arrived",
    placeholder: "--:--:--:--",
  },
  cursor: { drag: "Drag", open: "Open", close: "Close", newTab: "New tab" },
  external: "opens in a new tab",
  crawl: {
    label: "Status of every project",
    pause: "Pause the crawl",
    play: "Play the crawl",
    lead: "Status",
  },
  preloader: { start: "Program start" },
  cut: "Page changed",
  keys: {
    title: "Key legend",
    lead: "Every shortcut on the site. Press ? to open this, Esc to close it.",
    close: "Close the key legend",
    groups: [
      {
        title: "Anywhere",
        keys: [
          ["?", "Open this legend"],
          ["T", "Bars and tone (sound only if the monitor is on)"],
          ["\\", "Open or tuck the rail"],
          ["G then W", "Go to the work"],
        ],
      },
      {
        title: "The reel",
        keys: [
          ["↑ ↓", "Previous or next project"],
          ["1–9", "Jump to a project"],
          ["Enter", "Open the board"],
        ],
      },
      {
        title: "The board",
        keys: [
          ["Drag, arrows", "Look around"],
          ["+ −", "Zoom in or out"],
          ["0", "Fit everything"],
          ["[ ]", "Previous or next project"],
          ["I", "Project info"],
          ["L", "List view"],
          ["Esc", "Close"],
        ],
      },
    ],
  },
  bars: { title: "Bars and tone", line: "Test signal. Press any key to return." },
  next: { label: "Next cue" },
  status: {
    live: "Live",
    beta: "Beta",
    devnet: "Devnet",
    testnet: "Testnet",
    building: "Building",
    shipped: "Shipped",
  },
};

/** Extra words after a project's status in the crawl. */
export const crawlExtra = {
  humstage: "Desktop 0.2.0, unsigned",
  "gngn-token": "No real money",
} as const;

export const home = {
  title: "The stage",
  onAir: "On air",
  tallyTitle: "HumStage",
  tallyLine: "An all-in-one platform for events. Sign-ups, live Q&A, polls and the big screen.",
  scrollHint: "Scroll for the work",
  /** The portrait's colour control: the only switch under reduced motion, and a hold for everyone else. */
  colour: {
    label: "Colour",
    hint: "Shows the portrait as the colour photograph. Press again to go back to the projection.",
  },
  contactCue: {
    kicker: "Next cue",
    title: "Have a brief?",
    line: "I work with teams in the US, the UK and Nigeria. Send in your brief, let's take a look.",
    action: "Write to me",
  },
};

export const work = {
  title: "The reel",
  plain: "Work",
  lead: "The products, the client sites and the early work, one reel each. Every reel opens onto a board of its real screens.",
  hint: "Scroll to cue the next one. Enter to open.",
  hintTouch: "Swipe to cue the next one. Tap to open.",
  index: "Index",
  counterOf: "/",
  source: "Src",
  openBoard: "Open the board",
  open: "Open",
  links: {
    live: "Live site",
    source: "Source",
    download: "Downloads",
    contract: "Contract",
    telegram: "On Telegram",
    extension: "On extensions.gnome.org",
  },
  role: "Role",
  year: "Year",
  status: "Status",
  noScreens: "No website of its own. What exists is a repository and a contract.",
  /** Three ways to look at the same projects. Plain words; each with a one-line hint. */
  views: {
    label: "View",
    also: "Also as",
    reel: {
      label: "Reel",
      hint: "Scroll to cue the next one. Enter to open.",
      hintTouch: "Swipe to cue the next one. Tap to open.",
    },
    flat: {
      label: "Flat",
      hint: "Every project as a card. Its arrows show more screens.",
      hintTouch: "Every project as a card. Swipe a card for more screens.",
    },
    volumetric: {
      label: "Volumetric",
      hint: "Scroll to move through the set. Enter to open.",
      hintTouch: "Swipe to move through the set. Tap a screen to open.",
    },
  },
  flat: {
    screens: "screens",
    slide: "Slide",
    of: "of",
    prev: "Previous screen",
    next: "Next screen",
    loop: "A silent scroll-through of the live site",
  },
  volume: {
    strip: "Projects in the set",
    every: "Every project, as a list",
    now: "Now showing",
  },
  openSource: {
    plain: "Open source",
    title: "Public access",
    lead: "Things I’ve published for anyone to use, read or build on.",
    stack: "Built with",
  },
};

export const board = {
  label: "Board of every project",
  program: "Program",
  hint: "Drag to look around. Esc to close.",
  hintTouch: "Drag to look around. Tap ✕ to close.",
  zoom: "Zoom",
  info: "Project info",
  closeInfo: "Close project info",
  close: "Close the board",
  list: "List view",
  board: "Board view",
  fit: "Fit everything",
  minimap: "Map of every project. Drag the frame to move.",
  prev: "Previous project",
  next: "Next project",
  allScreens: "Every screen, as a list",
  announce: "Now showing",
  liveSite: "Live page",
  loading: "Loading screens",
};

export const story = {
  sections: {
    problem: "The problem",
    hardPart: "The hard part",
    built: "What I built",
    standing: "Where it stands",
    stack: "Stack",
    links: "Links",
    early: "On the early reel",
    related: "More from the reel",
  },
  period: "Period",
  role: "Role",
  status: "Status",
  back: "Back to the reel",
  openBoard: "Open the board",
};

export const contact = {
  title: "Call sheet",
  plain: "Contact",
  lead: "Based in Lagos. Working remotely with teams in the US and the UK.",
  callTime: "Call time",
  location: "Location",
  locationValue: "Lagos, Nigeria · WAT, UTC+1",
  locationNote: "Works remotely with teams abroad.",
  yourTime: "Your time",
  lagosTime: "Lagos",
  lagosIs: "Lagos is",
  ahead: "ahead of you",
  behind: "behind you",
  same: "Same time as you",
  hours: "hours",
  hour: "hour",
  email: "Email",
  copy: "Copy",
  copied: "Copied",
  copyHint: "Copy the email address",
  write: "Write to me",
  channels: "Channels",
  resume: "Résumé",
};

export const callSheet = {
  sheet: "Call sheet",
  production: "Production",
  productionValue: "Kingsley Nweke, software engineer",
  unit: "Unit",
  unitValue: "Remote · Lagos base",
  scramble: "Email address",
  mailSubject: "A brief for Kingsley",
};

export const notFound = {
  title: "Dead air",
  line: "Nothing is scheduled at this address.",
  home: "Back to the stage",
  work: "See the work",
  frozen: "Signal lost",
};
