/**
 * Hand-drawn icons: 1.5px stroke, square caps and mitred corners, on a 16px grid
 * (drawn at 20px where `size` asks for it). No icon pack.
 */
const paths = {
  "arrow-ne": "M5 11 11 5M6 5h5v5",
  "arrow-e": "M3 8h10M9 4l4 4-4 4",
  "arrow-w": "M13 8H3M7 4 3 8l4 4",
  "arrow-n": "M8 13V3M4 7l4-4 4 4",
  "arrow-s": "M8 3v10M4 9l4 4 4-4",
  close: "M4 4l8 8M12 4l-8 8",
  return: "M13 4v4H4M7 5 4 8l3 3",
  menu: "M2.5 5h11M2.5 8h11M2.5 11h11",
  plus: "M8 3v10M3 8h10",
  minus: "M3 8h10",
  fit: "M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3",
  list: "M5 4.5h8.5M5 8h8.5M5 11.5h8.5M2.5 4.5h.5M2.5 8h.5M2.5 11.5h.5",
  grid: "M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z",
  info: "M8 7v5M8 4.5v.5M2.5 8a5.5 5.5 0 1 0 11 0 5.5 5.5 0 1 0-11 0",
  copy: "M5.5 5.5h7v7h-7zM3.5 10.5v-7h7",
  check: "M3 8.5 6.5 12 13 4.5",
  pause: "M5.5 3.5v9M10.5 3.5v9",
  play: "M5 3.5v9l7-4.5z",
  "chev-l": "M10 3 5 8l5 5",
  "chev-r": "M6 3l5 5-5 5",
  "chev-u": "M3 10l5-5 5 5",
  "chev-d": "M3 6l5 5 5-5",
  keys: "M2.5 4.5h11v7h-11zM5 7h.5M7.75 7h.5M10.5 7h.5M5.5 9.5h5",
} as const;

export type IconName = keyof typeof paths;

export function Icon({
  name,
  size = 16,
  className,
  title,
}: {
  name: IconName;
  size?: 16 | 20 | 12 | 14;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={size >= 20 ? 1.2 : 1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path d={paths[name]} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
