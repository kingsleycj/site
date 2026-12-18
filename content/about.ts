/** Backstage: the About page. The teleprompter reads one line at a time. */
export const about = {
  title: "Backstage",
  plain: "About",
  /** Paragraphs of short lines; each line passes through the reading band on its own. */
  prompter: [
    [
      "I build whole products.",
      "The screen someone taps, the server that answers, the payment that has to add up, and the release that puts it all live.",
      "When it works, people only notice the product. That is the job.",
    ],
    [
      "I started in 2022, on client backends at Genesys Tech Hub in Enugu, and later spent a year there on smart contracts.",
      "Since then I have worked on a US healthcare platform from Lagos, taken a UK consultancy’s AI product from its server to its interface, built other products end to end, from medicine checks to markets research, and co-founded HumStage.",
    ],
    [
      "The work doesn’t stop at the code.",
      "At HarmonyKloud I test what ships, train the clients who use it, and stay on the call when something breaks.",
    ],
    [
      "I work on Lagos time with teams in Texas and Bedford.",
      "Send a brief from anywhere and I can carry it end to end: design, build, deployment, and documentation for whoever takes it next.",
    ],
    [
      "I say exactly where things stand.",
      "Devnet is devnet. Unsigned is unsigned. If it isn’t live, I won’t call it live.",
    ],
    [
      "When a tool I depend on breaks, I would rather fix it than wait. That is how Search Beam started.",
      "I studied computer engineering in Enugu, and I still learn in public, one repository at a time.",
    ],
  ],
  facts: [
    { label: "Based in", value: "Lagos, Nigeria · WAT, UTC+1" },
    { label: "Building since", value: "2022" },
    { label: "Studied", value: "Computer engineering, Enugu" },
    { label: "Working with", value: "Teams in the US, the UK and Nigeria" },
  ] as { label: string; value: string; href?: string }[],
  notesTitle: "Stage manager’s notes",
  notesPlain: "How I work",
  notes: [
    "Keyboard first. Anything I use every day gets a shortcut.",
    "I write the reference before anyone builds against it.",
    "Not done until I have tested it the way a user would.",
    "Status is stated exactly: live, beta, devnet, unsigned.",
    "Remote with teams in the US and the UK since 2025.",
    "If the tool is broken, fix the tool.",
  ],
};
