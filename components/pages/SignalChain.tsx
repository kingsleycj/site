"use client";

import { useState } from "react";
import { chain } from "@/content/experience";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { cn } from "@/lib/cn";

/**
 * HarmonyKloud's way of working as a signal chain: BUILD → TEST → TEACH → LISTEN, with a return
 * feed from LISTEN back to BUILD. A pulse travels the loop continuously (transforms only).
 * Each node opens its explanation.
 */
export function SignalChain() {
  const [sel, setSel] = useState<(typeof chain.steps)[number]["id"]>("build");
  const step = chain.steps.find((s) => s.id === sel)!;
  return (
    <section aria-labelledby="chain-title" className="chain">
      <div className="flex flex-col gap-3">
        <p className="label text-steel">{chain.plain}</p>
        <h2 id="chain-title" className="display chrome-text text-[clamp(2.25rem,5vw,4.5rem)]">
          {chain.title}
        </h2>
        <p className="max-w-[38rem] text-lg leading-relaxed text-silver">{chain.lead}</p>
      </div>

      <div className="chain-rig">
        <div className="chain-track" aria-hidden="true">
          <span className="chain-wire chain-wire-forward" />
          <span className="chain-wire chain-wire-return" />
          <span className="chain-pulse" />
        </div>
        <ol className="chain-nodes" role="tablist" aria-label={chain.title}>
          {chain.steps.map((s, i) => (
            <li key={s.id} role="presentation">
              <button
                type="button"
                role="tab"
                id={`chain-tab-${s.id}`}
                aria-selected={sel === s.id}
                aria-controls="chain-panel"
                tabIndex={sel === s.id ? 0 : -1}
                onClick={() => setSel(s.id)}
                onKeyDown={(e) => {
                  const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                  if (!d) return;
                  e.preventDefault();
                  const next = chain.steps[(i + d + chain.steps.length) % chain.steps.length];
                  setSel(next.id);
                  document.getElementById(`chain-tab-${next.id}`)?.focus();
                }}
                className={cn("chain-node", sel === s.id && "is-on")}
              >
                <span className="label text-steel">0{i + 1}</span>
                <span className="chain-node-label">{s.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="chain-return label">{chain.returnLabel}</p>
      </div>

      <div id="chain-panel" role="tabpanel" aria-labelledby={`chain-tab-${sel}`} className="chain-panel">
        <p className="label text-ir">{step.label}</p>
        <p className="text-[1.125rem] leading-relaxed text-silver">{step.body}</p>
      </div>

      <div className="flex flex-col gap-2 border-t border-seam pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-silver">
          {chain.website.line}{" "}
          <ExternalLink href={chain.website.href} className="text-chrome underline decoration-seam-strong underline-offset-4 hover:decoration-chrome">
            {chain.website.label}
          </ExternalLink>
        </p>
        <p className="label text-steel">{chain.privacy}</p>
      </div>
    </section>
  );
}
