"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { ui } from "@/content/ui";
import { Icon } from "@/components/ui/Icon";
import { StatusDot } from "@/components/ui/Status";
import { CueList } from "./CueList";
import { NavList } from "./Nav";
import { Timecode } from "./Timecode";
import { Toggles } from "./Toggles";

/**
 * Below 1200px the rail becomes a top bar (wordmark, timecode, tally, menu) plus a bottom bar
 * (run of show, write to me). The menu and the drawer are native <dialog>s: focus is trapped,
 * Esc closes, and the page behind is inert.
 */
export function TopBar() {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    menu.current?.close();
    drawer.current?.close();
  }, [pathname]);

  const openMenu = () => {
    menu.current?.showModal();
    setMenuOpen(true);
  };
  const closeAll = () => {
    menu.current?.close();
    drawer.current?.close();
  };

  return (
    <>
      <header className="sticky top-0 z-40 flex h-[var(--topbar)] items-center justify-between gap-3 border-b border-seam bg-satin/90 px-4 backdrop-blur-md rail:hidden">
        <Link href="/" className="min-w-0">
          <span className="block truncate font-display text-[0.875rem] font-[720] uppercase leading-none text-chrome [font-stretch:125%]">
            {site.wordmark}
          </span>
          <span className="label mt-1 block truncate text-steel">{site.roleLine}</span>
        </Link>
        <div className="flex items-center gap-4">
          <Timecode compact className="hidden sm:block" />
          <a href={site.humstage.href} target="_blank" rel="noopener" className="topbar-onair label hidden items-center gap-2 text-silver md:inline-flex">
            <StatusDot kind="live" />
            {site.humstage.name}
            <span className="sr-only"> ({ui.external})</span>
          </a>
          <button
            type="button"
            onClick={openMenu}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            className="label-lg flex h-9 items-center gap-2 border border-seam-strong bg-carbon px-3 text-chrome"
          >
            <Icon name="menu" />
            {ui.menu.open}
          </button>
        </div>
      </header>

      <div className="fixed inset-x-0 bottom-0 z-40 flex border-t border-seam bg-satin/95 backdrop-blur-md rail:hidden">
        <button
          type="button"
          onClick={() => {
            setDrawerOpen(true);
            drawer.current?.showModal();
          }}
          aria-haspopup="dialog"
          className="label-lg flex flex-1 items-center justify-between gap-2 px-4 py-3 text-silver"
        >
          <span>{ui.rail.drawer}</span>
          <Icon name="chev-u" />
        </button>
        <Link href="/contact/brief" className="label-lg flex items-center gap-2 border-l border-seam bg-carbon px-4 py-3 text-chrome">
          {ui.rail.writeToMe}
          <Icon name="arrow-e" className="text-ir" />
        </Link>
      </div>

      <dialog
        ref={menu}
        aria-label={ui.menu.label}
        onClose={() => setMenuOpen(false)}
        onClick={(e) => e.target === menu.current && closeAll()}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-void p-0 text-silver backdrop:bg-void/80 open:flex open:flex-col"
      >
        {menuOpen ? (
          <>
        <div className="flex h-[var(--topbar)] shrink-0 items-center justify-between border-b border-seam px-4">
          <Timecode compact />
          <button type="button" onClick={closeAll} className="label-lg flex h-9 items-center gap-2 border border-seam-strong px-3 text-chrome" autoFocus>
            <Icon name="close" />
            {ui.menu.close}
          </button>
        </div>
        <nav aria-label={ui.rail.navLabel} className="flex-1 overflow-y-auto px-3 py-6">
          <NavList pathname={pathname} large onNavigate={closeAll} />
        </nav>
        <div className="grid gap-4 border-t border-seam px-5 pb-6 pt-4 sm:grid-cols-2">
          <p className="label inline-flex items-center gap-2 text-steel">
            <StatusDot kind="live" />
            {ui.rail.onAir}:
            <a href={site.humstage.href} target="_blank" rel="noopener" className="text-chrome">
              {site.humstage.name} ↗<span className="sr-only"> ({ui.external})</span>
            </a>
          </p>
          <Toggles />
        </div>
          </>
        ) : null}
      </dialog>

      <dialog
        ref={drawer}
        aria-labelledby="drawer-title"
        onClose={() => setDrawerOpen(false)}
        onClick={(e) => e.target === drawer.current && closeAll()}
        className="mx-0 mb-0 mt-auto max-h-[80dvh] w-screen max-w-none border-t border-seam-strong bg-satin p-0 text-silver backdrop:bg-void/70"
      >
        {drawerOpen ? (
          <>
        <div className="flex items-center justify-between border-b border-seam px-5 py-3">
          <h2 id="drawer-title" className="label text-steel">
            {ui.rail.runOfShow} · {ui.rail.runOfShowPlain}
          </h2>
          <button type="button" onClick={closeAll} className="label flex items-center gap-1.5 text-chrome" autoFocus>
            <Icon name="close" size={14} />
            {ui.menu.close}
          </button>
        </div>
        <div className="overflow-y-auto px-5 pb-6">
          <CueList onNavigate={closeAll} />
        </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}
