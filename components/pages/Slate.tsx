"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { clap } from "@/lib/sound";
import { depthOn } from "@/lib/theme";
import { cn } from "@/lib/cn";

/**
 * The one action as a production slate (3D prototype): a striped clapper stick hinged over the
 * board snaps shut on press, with a clap when the monitor is on. The stick is decorative and
 * hidden without the depth flag; the link is an ordinary link either way.
 */
export function Slate({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const [shut, setShut] = useState(false);
  const timer = useRef(0);
  const fire = () => {
    if (!depthOn()) return;
    setShut(true);
    clap();
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShut(false), 700);
  };
  return (
    <Link href={href} className={cn("slate", className)} data-clap={shut || undefined} onPointerDown={fire} onKeyDown={(e) => e.key === "Enter" && fire()}>
      <span aria-hidden="true" className="slate-board" />
      <span aria-hidden="true" className="slate-stick" />
      {children}
    </Link>
  );
}
