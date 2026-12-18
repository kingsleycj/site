"use client";

import { useEffect, type ReactNode } from "react";

/**
 * The cut. On every client navigation a one-frame infrared hairline crosses the stage, the page
 * hard-cuts in, and its content settles (8 frames, 8px rise). The first load doesn't animate: the
 * module flag is false on the server and during hydration, so the markup matches.
 */
let navigated = false;

export default function Template({ children }: { children: ReactNode }) {
  const cut = navigated;
  useEffect(() => {
    navigated = true;
  }, []);
  return (
    <div className={cut ? "cut-in" : undefined}>
      {cut ? <span className="cut-line" aria-hidden="true" /> : null}
      {children}
    </div>
  );
}
