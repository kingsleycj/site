/**
 * The Bayer 8×8 ordered-dither matrix, shared by scripts/poster.mjs (the static poster) and the
 * WebGL projection, so the shader's dots land exactly where the poster's do.
 */
export const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];

/** Dither cells across and down the portrait, and the dot radius as a fraction of a cell. */
export const PROJECTION = { cellsX: 224, cellsY: 300, dot: 0.34 } as const;
