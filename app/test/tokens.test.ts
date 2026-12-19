import { MODE_ORDER, colors, components, darkColors, lightColors, modes, radii, spacing, stateOrbPalettes, typography } from '../src/theme/tokens';

const HEX = /^#[0-9A-F]{6}$/;

describe('design tokens', () => {
  it('has the exact brand colours from the design system', () => {
    expect(lightColors.primary).toBe('#0F9D8A');
    expect(darkColors.primary).toBe('#2CC4AE');
    expect(lightColors.accent).toBe('#FF7A59');
    expect(darkColors.accent).toBe('#FF8C6E');
    expect(lightColors.amber).toBe('#FFB547');
    expect(lightColors.bg).toBe('#FAF7F2');
    expect(darkColors.bg).toBe('#0C1312');
    expect(lightColors.surface).toBe('#FFFFFF');
    expect(darkColors.surface).toBe('#16211F');
    expect(lightColors.text).toBe('#14201F');
    expect(darkColors.text).toBe('#F1F5F4');
    expect(lightColors.success).toBe('#1FA463');
    expect(lightColors.danger).toBe('#E5484D');
    expect(darkColors.danger).toBe('#FF6B6F');
  });

  it('light and dark palettes have the same keys and only 6-digit hex values', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
    for (const scheme of ['light', 'dark'] as const) {
      for (const [k, v] of Object.entries(colors[scheme])) {
        expect([k, HEX.test(v)]).toEqual([k, true]);
      }
    }
  });

  it('has 4 modes in design order with their orb palettes', () => {
    expect(MODE_ORDER).toEqual(['madadgar', 'dost', 'sukoon', 'josh']);
    expect(modes.madadgar.orb).toEqual({ light: '#FFC56B', mid: '#FF7A59', deep: '#12B3A0' });
    expect(modes.dost.orb).toEqual({ light: '#FFD9B8', mid: '#FF5C8A', deep: '#FF9A62' });
    expect(modes.sukoon.orb).toEqual({ light: '#D6F8F0', mid: '#5CC8E0', deep: '#2F7BD8' });
    expect(modes.josh.orb).toEqual({ light: '#FFE066', mid: '#FF8A00', deep: '#E5383B' });
    expect(stateOrbPalettes.done.mid).toBe('#5BD69A');
    expect(stateOrbPalettes.offline.mid).toBe('#B9C1BF');
  });

  it('type scale matches the board (size/line-height · weight)', () => {
    expect(typography.display).toMatchObject({ fontSize: 32, lineHeight: 45, fontWeight: '800' });
    expect(typography.h1).toMatchObject({ fontSize: 26, lineHeight: 36, fontWeight: '800' });
    expect(typography.h2).toMatchObject({ fontSize: 20, lineHeight: 28, fontWeight: '700' });
    expect(typography.title).toMatchObject({ fontSize: 17, lineHeight: 24, fontWeight: '700' });
    expect(typography.body).toMatchObject({ fontSize: 15, lineHeight: 21, fontWeight: '500' });
    expect(typography.bodySmall).toMatchObject({ fontSize: 13, lineHeight: 18, fontWeight: '500' });
    expect(typography.caption).toMatchObject({ fontSize: 12, lineHeight: 17, fontWeight: '600' });
    expect(typography.overline).toMatchObject({ fontSize: 12, lineHeight: 17, fontWeight: '800' });
    expect(typography.display.fontFamily).toBe('PlusJakartaSans-ExtraBold');
    expect(typography.body.fontFamily).toBe('PlusJakartaSans-Medium');
  });

  it('uses the 4-pt grid and the design radii', () => {
    for (const v of Object.values(spacing)) expect(v % 4).toBe(0);
    expect(Object.values(spacing)).toEqual([4, 8, 12, 16, 20, 24, 32, 40]);
    expect(radii).toEqual({ sm: 8, md: 12, lg: 16, xl: 20, pill: 999 });
    expect(components.minTapTarget).toBeGreaterThanOrEqual(44);
    expect(components.button.height).toBe(54);
  });
});
