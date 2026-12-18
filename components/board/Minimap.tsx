"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import { board as copy } from "@/content/ui";
import type { World } from "@/lib/board/layout";

export interface MinimapHandle {
  update(cam: { x: number; y: number; z: number }, vw: number, vh: number): void;
}

const W = 168;

/**
 * Every cluster at a glance, with the viewport as a frame. Drag the frame (or anywhere) to move;
 * click a cluster to fly there. The world wraps, so the frame wraps too.
 */
export const Minimap = forwardRef<MinimapHandle, { world: World; current: string; onMove: (x: number, y: number) => void; onPick: (slug: string) => void }>(
  function Minimap({ world, current, onMove, onPick }, ref) {
    const svg = useRef<SVGSVGElement>(null);
    const rects = useRef<(SVGRectElement | null)[]>([]);
    const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
    const H = Math.round((W * world.h) / world.w);

    useImperativeHandle(ref, () => ({
      update(cam, vw, vh) {
        const w = vw / cam.z;
        const h = vh / cam.z;
        const x = cam.x - w / 2;
        const y = cam.y - h / 2;
        const offs = [
          [0, 0],
          [world.w, 0],
          [-world.w, 0],
          [0, world.h],
          [0, -world.h],
        ];
        offs.forEach(([ox, oy], i) => {
          const r = rects.current[i];
          if (!r) return;
          r.setAttribute("x", String(x + ox));
          r.setAttribute("y", String(y + oy));
          r.setAttribute("width", String(Math.min(w, world.w)));
          r.setAttribute("height", String(Math.min(h, world.h)));
        });
      },
    }));

    const toWorld = (e: React.PointerEvent) => {
      const r = svg.current!.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * world.w, y: ((e.clientY - r.top) / r.height) * world.h };
    };

    return (
      <svg
        ref={svg}
        width={W}
        height={H}
        viewBox={`0 0 ${world.w} ${world.h}`}
        className="board-minimap"
        role="img"
        aria-label={copy.minimap}
        onPointerDown={(e) => {
          e.stopPropagation();
          (e.target as Element).setPointerCapture?.(e.pointerId);
          const p = toWorld(e);
          drag.current = { ...p, moved: 0 };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const p = toWorld(e);
          d.moved += Math.abs(p.x - d.x) + Math.abs(p.y - d.y);
          d.x = p.x;
          d.y = p.y;
          if (d.moved > world.w * 0.01) onMove(p.x, p.y);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d || d.moved > world.w * 0.01) return;
          const p = toWorld(e);
          const hit = world.clusters.find((c) => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h);
          if (hit) onPick(hit.slug);
          else onMove(p.x, p.y);
        }}
      >
        <rect x={0} y={0} width={world.w} height={world.h} className="board-minimap-bg" />
        {world.clusters.map((c) => (
          <rect key={c.slug} x={c.x} y={c.y} width={c.w} height={c.h} className="board-minimap-cluster" data-current={c.slug === current || undefined} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} ref={(el) => void (rects.current[i] = el)} className="board-minimap-view" />
        ))}
      </svg>
    );
  },
);
