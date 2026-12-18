/**
 * The words in Talkback's two emails: the brief as it reaches Kingsley, and the auto-reply the
 * visitor gets. Markup lives in lib/mail.ts. {placeholders} are filled in there, escaped.
 */
export const mail = {
  /** The brief, as it lands in Kingsley's inbox. */
  owner: {
    /** Display name on the sender address, so it's easy to spot in the inbox. */
    fromName: "Talkback",
    tally: "New brief",
    preheader: "{name}{company}: {excerpt}",
    from: "From {name}{company}",
    received: "Received {when} in Lagos",
    theirTime: "{time} where they are ({zone})",
    reply: "Reply to {first}",
    whatsapp: "WhatsApp {first}",
    sections: {
      details: "Details",
      brief: "The brief",
      link: "Their link",
      files: "Attached to this email",
      who: "Who",
    },
    labels: {
      name: "Name",
      email: "Email",
      company: "Company",
      zone: "Time zone",
      contactBy: "Best way to reach them",
      phone: "WhatsApp",
    },
    footer: "Sent from Talkback on {host}. Nothing is stored: the files are attached to this email and nowhere else.",
  },

  /**
   * The auto-reply. It never repeats what the visitor wrote (anyone can type any address into the
   * form, so nothing they typed is sent on to that address), only the topic they picked.
   */
  visitor: {
    fromName: "Kingsley Nweke",
    subject: "Your brief is with me",
    tally: "Received",
    preheader: "I read every brief myself, and I’ll reply to this address.",
    title: "It’s in.",
    greeting: "Thanks, {first}.",
    greetingPlain: "Thanks.",
    lines: [
      "Your brief about {topic} reached me in Lagos on {when}.",
      "I read every brief myself, and I’ll reply to this address.",
      "If you want to add anything, reply to this email. It comes straight to me.",
    ],
    signoff: "Kingsley",
    cta: "See the work",
    footer: "You’re getting this because this address was used to send a brief on {host}. If that wasn’t you, you can ignore this email.",
  },

  /** Shared. */
  roleLine: "Software engineer · Lagos",
  wat: "WAT",
};
