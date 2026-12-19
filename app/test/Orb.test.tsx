import { render, screen } from '@testing-library/react-native';

import { Orb } from '../src/components/Orb';
import {
  ORB_LABELS,
  ORB_STATES,
  bodyRadius,
  type OrbState,
  fibonacciSphere,
  orbPalette,
  projectDots,
  voiceBars,
} from '../src/components/Orb/orbGeometry';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { MODE_ORDER, modes, stateOrbPalettes } from '../src/theme/tokens';

type Node = { type: string; props: Record<string, unknown>; children: (Node | string)[] | null };
/** Walks the rendered JSON tree and returns every host node of the given type. */
function findAll(tree: unknown, type: string): Node[] {
  const out: Node[] = [];
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(walk);
    const node = n as Node;
    if (node.type === type) out.push(node);
    (node.children ?? []).forEach(walk);
  };
  walk(tree);
  return out;
}

const renderOrb = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Orb', () => {
  it.each(ORB_STATES)('renders the %s state with its label', async state => {
    await renderOrb(<Orb state={state} size={200} animated={false} />);
    const orb = screen.getByTestId('orb');
    expect(orb.props.accessibilityLabel).toBe(ORB_LABELS[state]);
    expect(orb).toHaveStyle({ width: 200, height: 200 });
  });

  it('draws voice bars only while listening', async () => {
    const { toJSON, rerender } = await renderOrb(<Orb state="listening" animated={false} />);
    const bars = () => findAll(toJSON(), 'SkiaPath').filter(p => p.props.strokeCap === 'round' && p.props.opacity === 0.9);
    expect(bars()).toHaveLength(1);
    await rerender(
      <ThemeProvider>
        <Orb state="idle" animated={false} />
      </ThemeProvider>,
    );
    expect(bars()).toHaveLength(0);
  });

  it('draws the thinking arcs + dots, and badges for done/offline', async () => {
    const count = async (state: OrbState, type: string) => {
      const r = await renderOrb(<Orb state={state} animated={false} />);
      const n = findAll(r.toJSON(), type).length;
      await r.unmount();
      return n;
    };
    expect(await count('thinking', 'SkiaDashPathEffect')).toBe(2);
    expect(await count('idle', 'SkiaDashPathEffect')).toBe(0);
    const idleCircles = await count('idle', 'SkiaCircle');
    // badge = one extra white circle + the icon path
    expect(await count('done', 'SkiaCircle')).toBe(idleCircles + 1);
    expect(await count('offline', 'SkiaCircle')).toBe(idleCircles + 1);
  });

  it('uses the mode palette given by prop', async () => {
    const { toJSON } = await renderOrb(<Orb mode="sukoon" animated={false} />);
    const body = findAll(toJSON(), 'SkiaTwoPointConicalGradient')[0];
    expect((body.props.colors as string[]).slice(0, 3)).toEqual([modes.sukoon.orb.light, modes.sukoon.orb.mid, modes.sukoon.orb.deep]);
  });
});

describe('orb geometry', () => {
  it('picks palettes per state and mode', async () => {
    for (const m of MODE_ORDER) {
      expect(orbPalette('idle', m)).toBe(modes[m].orb);
      expect(orbPalette('listening', m)).toBe(modes[m].orb);
      expect(orbPalette('done', m)).toBe(stateOrbPalettes.done);
      expect(orbPalette('offline', m)).toBe(stateOrbPalettes.offline);
    }
  });

  it('keeps the dot sphere inside the body', async () => {
    const R = bodyRadius(205);
    expect(R).toBeCloseTo(50, 5);
    const dots = projectDots(fibonacciSphere(160), 0.7, 100, 100, R);
    expect(dots.length).toBeGreaterThan(60);
    for (const d of dots) {
      expect(Math.hypot(d.x - 100, d.y - 100) + d.r).toBeLessThanOrEqual(R);
      expect(d.opacity).toBeGreaterThanOrEqual(0.22);
      expect(d.opacity).toBeLessThanOrEqual(0.8);
    }
  });

  it('voice bars start outside the ring and grow with the mic level', async () => {
    const R = 36;
    const len = (lvl: number) => voiceBars(80, 0, 0, R, 1, lvl).reduce((s, b) => s + Math.hypot(b.x2 - b.x1, b.y2 - b.y1), 0);
    const bars = voiceBars(80, 0, 0, R, 0, 1);
    expect(bars).toHaveLength(80);
    for (const b of bars) expect(Math.hypot(b.x1, b.y1)).toBeGreaterThan(43.9);
    expect(len(1)).toBeGreaterThan(len(0));
  });
});
