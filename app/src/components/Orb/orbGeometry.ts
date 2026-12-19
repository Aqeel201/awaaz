/**
 * Pure geometry + palette helpers for the Awaaz Orb. No React, no Skia, so it is
 * easy to unit-test and safe to call from Reanimated worklets.
 *
 * All measurements are relative to the orb body radius R, read off the design
 * (design-system.svg: body r=36, ring r=43.9, idle halo r=55.8, listening halo r=63,
 * think arcs r=47.5 / 57.5, think dots at ~69.5, badge r=15.1).
 */
import { modes, stateOrbPalettes, type ModeName, type OrbPalette } from '../../theme/tokens';

export type OrbState = 'idle' | 'listening' | 'thinking' | 'done' | 'offline';

export const ORB_STATES: OrbState[] = ['idle', 'listening', 'thinking', 'done', 'offline'];

export const ORB_RATIOS = {
  ring: 43.9 / 36,
  haloIdle: 55.8 / 36,
  haloListening: 63 / 36,
  thinkArc1: 47.5 / 36,
  thinkArc2: 57.5 / 36,
  thinkDots: 69.5 / 36,
  barsInner: 46.8 / 36,
  barsMaxLength: 14 / 36,
  badge: 15.1 / 36,
  shine: 0.76,
  dotSphere: 0.88,
  /** Canvas half-size / R: room for the furthest element (thinking dots). */
  canvas: 2.05,
} as const;

/** Orb palette for a state + mode. Done and Offline have their own fixed palettes. */
export function orbPalette(state: OrbState, mode: ModeName): OrbPalette {
  if (state === 'done') return stateOrbPalettes.done;
  if (state === 'offline') return stateOrbPalettes.offline;
  return modes[mode].orb;
}

/** Body radius for a given canvas size (size = full width of the Orb view). */
export function bodyRadius(size: number): number {
  return size / (2 * ORB_RATIOS.canvas);
}

export interface SpherePoint {
  x: number;
  y: number;
  z: number;
}

/** Evenly spread unit-sphere points (Fibonacci lattice). */
export function fibonacciSphere(count: number): SpherePoint[] {
  const pts: SpherePoint[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    pts.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }
  return pts;
}

export interface ProjectedDot {
  x: number;
  y: number;
  r: number;
  opacity: number;
}

/**
 * Rotates the sphere around the Y axis by `angle` (radians), tilts it slightly
 * toward the viewer and returns the front-facing dots in canvas space.
 * Dot size 0.33..0.9 and opacity 0.22..0.8 (at R=36) as in the design.
 */
export function projectDots(points: SpherePoint[], angle: number, cx: number, cy: number, R: number): ProjectedDot[] {
  'worklet';
  const out: ProjectedDot[] = [];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const tilt = 0.35;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const scale = R / 36;
  const sphereR = R * ORB_RATIOS.dotSphere;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const x1 = p.x * cos + p.z * sin;
    const z1 = -p.x * sin + p.z * cos;
    const y2 = p.y * ct - z1 * st;
    const z2 = p.y * st + z1 * ct;
    if (z2 <= 0) continue;
    out.push({
      x: cx + x1 * sphereR,
      y: cy + y2 * sphereR,
      r: (0.33 + 0.57 * z2) * scale,
      opacity: 0.22 + 0.58 * z2,
    });
  }
  return out;
}

export interface Bar {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Radial voice bars for the Listening state (80 bars around the ring).
 * `phase` animates the bar lengths; `level` (0..1) scales them with the mic volume.
 */
export function voiceBars(count: number, cx: number, cy: number, R: number, phase: number, level: number): Bar[] {
  'worklet';
  const bars: Bar[] = [];
  const inner = R * ORB_RATIOS.barsInner;
  const maxLen = R * ORB_RATIOS.barsMaxLength;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const wave = 0.5 + 0.5 * Math.sin(a * 3 + phase) * Math.cos(a * 5 - phase * 1.3);
    const len = maxLen * (0.12 + 0.88 * wave * (0.35 + 0.65 * level));
    const c = Math.cos(a);
    const s = Math.sin(a);
    bars.push({ x1: cx + c * inner, y1: cy + s * inner, x2: cx + c * (inner + len), y2: cy + s * (inner + len) });
  }
  return bars;
}

/** The three trailing "thinking" dots (angles in degrees, measured like the design). */
export const THINK_DOTS = [
  { angle: -60, r: 4 / 36, color: 'light' as const, opacity: 1 },
  { angle: -38, r: 3 / 36, color: 'mid' as const, opacity: 0.75 },
  { angle: -16, r: 2 / 36, color: 'mid' as const, opacity: 0.5 },
];

/** Accessible label for each state, in Roman Urdu. */
export const ORB_LABELS: Record<OrbState, string> = {
  idle: 'Awaaz tayyar hai',
  listening: 'Sun raha hai',
  thinking: 'Soch raha hai',
  done: 'Ho gaya',
  offline: 'Internet nahi hai',
};
