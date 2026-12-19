/**
 * Design frame helpers. Every screen in the design is a 390×844 frame with a
 * 44 dp status bar on top and a 34 dp gesture bar at the bottom. These helpers
 * map a design coordinate to the device so that on a 390×844 phone the layout
 * is 1:1 with the design, and on other phones it scales proportionally.
 */
export const DESIGN = { width: 390, height: 844, statusBar: 44, gestureBar: 34 } as const;

/** Plus Jakarta Sans vertical metrics (hhea, units per em = 1000). */
const ASCENT = 1.038;
const CONTENT = 1.26; // ascent + descent

/**
 * The design gives text by its baseline (SVG `y`). React Native positions a text
 * box by its top. Android centres the font box inside the line height, so:
 * top = baseline − (lineHeight − 1.26·size)/2 − 1.038·size.
 */
export function textTop(baseline: number, fontSize: number, lineHeight: number): number {
  return baseline - (lineHeight - CONTENT * fontSize) / 2 - ASCENT * fontSize;
}

export interface FrameInput {
  width: number;
  height: number;
  insets: { top: number; bottom: number };
}

export interface Frame {
  /** Horizontal scale (device width / 390). */
  kx: number;
  /** Vertical scale for the area between status bar and gesture bar. */
  ky: number;
  /** Scale for illustrations that must stay round (min of kx, ky, capped at 1.15). */
  k: number;
  /** Map a design x to device x. */
  x: (v: number) => number;
  /** Map a design y (measured from the top of the 844 frame) to device y. */
  y: (v: number) => number;
}

export function makeFrame({ width, height, insets }: FrameInput): Frame {
  const kx = width / DESIGN.width;
  const usable = height - insets.top - insets.bottom;
  const ky = usable / (DESIGN.height - DESIGN.statusBar - DESIGN.gestureBar);
  const k = Math.min(kx, ky, 1.15);
  return {
    kx,
    ky,
    k,
    x: v => v * kx,
    y: v => insets.top + (v - DESIGN.statusBar) * ky,
  };
}
