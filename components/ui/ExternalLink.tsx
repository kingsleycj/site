import type { ReactNode } from "react";
import { ui } from "@/content/ui";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

/** Every external link: new tab, rel="noopener", the ↗ glyph and a spoken hint. */
export function ExternalLink({
  href,
  children,
  className,
  arrow = true,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  arrow?: boolean;
}) {
  return (
    <a href={href} target="_blank" rel="noopener" className={cn("group/ext inline-flex items-baseline gap-1", className)} data-cursor="newtab">
      {children}
      {arrow ? (
        <Icon
          name="arrow-ne"
          size={12}
          className="relative top-[1px] shrink-0 self-center transition-transform duration-[var(--f4)] group-hover/ext:translate-x-[1px] group-hover/ext:-translate-y-[1px]"
        />
      ) : null}
      <span className="sr-only"> ({ui.external})</span>
    </a>
  );
}
