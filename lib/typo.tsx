import { Fragment, type ReactNode } from "react";

/**
 * Keeps hyphenated words ("co-founded", "sign-ups") and "255 ms"-style pairs from breaking across
 * lines. The fonts have no non-breaking hyphen glyph, so the word is wrapped in a no-wrap span.
 */
export function nobr(text: string): ReactNode {
  const parts = text.split(/(\S+-\S+)/g);
  if (parts.length === 1) return text;
  return parts.map((p, i) =>
    /\S+-\S+/.test(p) ? (
      <span key={i} className="whitespace-nowrap">
        {p}
      </span>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  );
}
