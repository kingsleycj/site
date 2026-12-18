import type { Status as StatusT, StatusKind } from "@/content/types";
import { cn } from "@/lib/cn";

/** A status is always a dot plus a word. Colour is never the only signal. */
export function StatusDot({ kind, className }: { kind: StatusKind; className?: string }) {
  return <span className={cn("status-dot", className)} data-kind={kind} aria-hidden="true" />;
}

export function Status({ status, className, short }: { status: StatusT; className?: string; short?: boolean }) {
  return (
    <span className={cn("label inline-flex items-center gap-2", className)}>
      <StatusDot kind={status.kind} />
      <span>{short ? status.label.split(" · ")[0] : status.label}</span>
    </span>
  );
}
