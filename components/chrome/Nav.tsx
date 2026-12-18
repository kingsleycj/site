"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav, ui } from "@/content/ui";
import { cn } from "@/lib/cn";

export function isCurrent(href: string, pathname: string | null) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

/** The page list. The current page carries an infrared tally bar at its left edge. */
export function Nav({ large = false, onNavigate }: { large?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return <NavList pathname={pathname} large={large} onNavigate={onNavigate} />;
}

export function NavList({ pathname, large, onNavigate }: { pathname: string | null; large?: boolean; onNavigate?: () => void }) {
  return (
    <ul className={cn(large ? "flex flex-col gap-1" : "flex flex-col")} aria-label={ui.rail.navLabel}>
      {nav.map((item) => {
        const current = isCurrent(item.href, pathname);
        return (
          <li key={item.id}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={current ? "page" : undefined}
              className={cn(
                "group relative flex items-baseline justify-between gap-3 transition-colors duration-[var(--f4)]",
                large ? "py-2 pl-5 pr-1" : "py-[5px] pl-4 pr-1",
                current ? "text-chrome" : "text-steel hover:text-chrome",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-0 top-1/2 w-[3px] -translate-y-1/2 transition-[height,background-color] duration-[var(--f4)]",
                  current ? "h-[calc(100%-6px)] bg-ir" : "h-0 bg-steel group-hover:h-[8px]",
                )}
              />
              <span className={large ? "display text-[clamp(2rem,9vw,3.5rem)] leading-[0.95]" : "label-lg"}>{item.label}</span>
              <span className={cn("label", current ? "text-steel" : "text-steel/0 group-hover:text-steel")} aria-hidden="true">
                {item.cue}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
