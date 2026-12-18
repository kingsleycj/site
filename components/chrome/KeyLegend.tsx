"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ui } from "@/content/ui";
import { Icon } from "@/components/ui/Icon";
import { tone } from "@/lib/sound";
import { BARS } from "@/lib/bars";

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/**
 * Hidden things for the curious. `?` opens a key legend styled like a mixer's; `T` plays bars and
 * tone (sound only when the monitor is on); `G` then `W` goes to the work. All optional; none of
 * them block content, and none fire while typing or inside a dialog that owns the keyboard.
 */
export function KeyLegend() {
  const legend = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [bars, setBars] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);

  useEffect(() => {
    let g = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (document.querySelector("[data-keys-owner]")) return; // the board has the keyboard
      if (bars) {
        setBars(false);
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setLegendOpen(true);
        legend.current?.showModal();
      } else if (e.key === "t" || e.key === "T") {
        if (legend.current?.open) return;
        setBars(true);
        tone();
      } else if (e.key === "g" || e.key === "G") {
        g = performance.now();
      } else if ((e.key === "w" || e.key === "W") && performance.now() - g < 800) {
        router.push("/work");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bars, router]);

  useEffect(() => {
    if (!bars) return;
    const t = window.setTimeout(() => setBars(false), 2400);
    return () => clearTimeout(t);
  }, [bars]);

  return (
    <>
      <dialog
        ref={legend}
        aria-labelledby="keys-title"
        onClose={() => setLegendOpen(false)}
        onClick={(e) => e.target === legend.current && legend.current?.close()}
        className="m-auto w-[min(640px,calc(100vw-32px))] max-w-none border border-seam-strong bg-carbon p-0 text-silver backdrop:bg-void/75"
      >
        {legendOpen ? (
        <>
        <div className="flex items-center justify-between border-b border-seam px-5 py-3">
          <h2 id="keys-title" className="label text-chrome">
            {ui.keys.title}
          </h2>
          <button type="button" onClick={() => legend.current?.close()} aria-label={ui.keys.close} className="text-steel hover:text-chrome" autoFocus>
            <Icon name="close" />
          </button>
        </div>
        <p className="px-5 pt-4 text-sm text-steel">{ui.keys.lead}</p>
        <div className="grid gap-6 p-5 sm:grid-cols-3">
          {ui.keys.groups.map((g) => (
            <section key={g.title}>
              <h3 className="label mb-3 border-b border-seam pb-2 text-steel">{g.title}</h3>
              <dl className="flex flex-col gap-2.5">
                {g.keys.map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-1">
                    <dt>
                      <kbd className="label inline-block min-w-7 rounded-xs border border-seam-strong border-b-2 bg-graphite px-1.5 py-0.5 text-center text-chrome">
                        {k}
                      </kbd>
                    </dt>
                    <dd className="text-[0.8125rem] leading-snug text-silver">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        </>
        ) : null}
      </dialog>
      {bars ? (
        <div className="fixed inset-0 z-[90] flex flex-col bg-void" aria-hidden="true" onClick={() => setBars(false)}>
          <div className="flex flex-1">
            {BARS.map((c) => (
              <span key={c} className="flex-1" style={{ background: c }} />
            ))}
            <span className="flex-1 bg-ir" />
            <span className="flex-1 bg-uv" />
          </div>
          <div className="label flex items-center justify-between bg-void px-6 py-4 text-silver">
            <span className="text-chrome">{ui.bars.title} · 1 kHz</span>
            <span>{ui.bars.line}</span>
          </div>
        </div>
      ) : null}
    </>
  );
}
