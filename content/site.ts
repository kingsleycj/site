/** Who, where, how to reach him, and the metadata. UK spelling throughout. */

export const site = {
  name: "Kingsley Nweke",
  wordmark: "Kingsley Nweke",
  first: "Kingsley",
  last: "Nweke",
  role: "Software engineer",
  roleLine: "Software engineer · Lagos",
  url: "https://kingsleynweke.vercel.app",
  buildingSince: 2022,
  /** Constant on purpose: pages are prerendered. */
  year: 2026,
  identity:
    "Software engineer in Lagos. I build whole products, from the screen people use to the systems behind it, for teams in the US, the UK and Nigeria, and for HumStage, which I co-founded.",
  /** Plain-language line for the first five seconds, under the name on small screens. */
  short: "Whole products, end to end: interfaces, servers, payments and AI.",
  location: {
    city: "Lagos",
    country: "Nigeria",
    tz: "Africa/Lagos",
    zone: "WAT",
    offset: "UTC+1",
  },
  /** The wall of clocks: Lagos first, then where current clients sit. */
  clocks: [
    { id: "lagos", label: "Lagos", short: "LAG", tz: "Africa/Lagos", zone: "WAT" },
    { id: "london", label: "London", short: "LDN", tz: "Europe/London" },
    { id: "texas", label: "Texas", short: "TX", tz: "America/Chicago" },
  ],
  humstage: {
    name: "HumStage",
    href: "https://humstage.app",
    download: "https://humstage.app/download",
    line: "Sign-ups, live Q&A, polls and the big screen, for every kind of event.",
  },
  photo: {
    src: "/images/kingsley-dark.png",
    poster: "/images/projection/poster.webp",
    thumb: "/images/projection/thumb.webp",
    alt: "Kingsley Nweke in glasses and a black shirt, looking straight at the camera, drawn in silver dots.",
    /** The light theme shows the colour photograph instead of the projection. */
    light: "/images/projection/portrait-light.webp",
    altLight: "Kingsley Nweke in glasses and a black shirt, looking straight at the camera.",
    width: 896,
    height: 1200,
  },
  contact: {
    email: "primekings.kc@gmail.com",
    whatsapp: { label: "WhatsApp", value: "+234 814 542 4408", href: "https://wa.me/2348145424408" },
    /** Hidden until the owner confirms the number stays public. */
    phone: { label: "Phone", value: "+234 814 542 4408", href: "tel:+2348145424408", public: false },
    socials: [
      { id: "github", label: "GitHub", handle: "kingsleycj", href: "https://github.com/kingsleycj" },
      { id: "linkedin", label: "LinkedIn", handle: "kingsleycj", href: "https://linkedin.com/in/kingsleycj" },
      { id: "x", label: "X", handle: "kingsleycj8", href: "https://x.com/kingsleycj8" },
      { id: "instagram", label: "Instagram", handle: "kingsleycj_", href: "https://instagram.com/kingsleycj_" },
    ],
    resume: { label: "Résumé, PDF", href: "/resume/kingsley-resume.pdf" },
  },
  meta: {
    title: "Kingsley Nweke · Software engineer in Lagos",
    template: "%s · Kingsley Nweke",
    description:
      "Software engineer in Lagos. I build whole products, from the interface to the servers, payments and AI behind it, for teams in the US, the UK and Nigeria. Co-founder of HumStage.",
    ogAlt: "Kingsley Nweke, software engineer in Lagos. Whole products, end to end.",
    /** The share image's bottom line. */
    ogLine: "Whole products, end to end",
    keywords: [
      "Kingsley Nweke",
      "Software engineer",
      "Full-stack engineer",
      "Product engineer",
      "HumStage",
      "Node.js",
      "TypeScript",
      "React",
      "Next.js",
      "PostgreSQL",
      "Solana",
      "Lagos",
      "Remote",
    ],
  },
} as const;
