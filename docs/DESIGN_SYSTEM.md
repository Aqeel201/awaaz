# Design system in code

Source of truth: the Figma file "Awaaz – Voice Assistant UI v2" → exports in [`design/`](../design)
(`design-system.png`, `svg/design-system.svg`, one SVG/PNG per screen at 390×844 with named layer ids).
Code: [`app/src/theme/tokens.ts`](../app/src/theme/tokens.ts). Values are copied 1:1; when the design changes, update both.

![Design system](../design/design-system.png)

## Colours
| Token | Light | Dark |
|---|---|---|
| primary (Teal) | `#0F9D8A` | `#2CC4AE` |
| primaryPressed (button gradient end) | `#0B8173` | `#22A893` |
| onPrimary | `#FFFFFF` | `#062521` |
| primarySoft / onPrimarySoft (tonal button) | `#DDF3EF` / `#0A6B5F` | `#133A35`* / `#2CC4AE` |
| accent (Coral) | `#FF7A59` | `#FF8C6E` |
| accentSoft | `#FFE7DF` | `#3A2019` |
| amber | `#FFB547` | `#FFC56B` |
| success / successSoft | `#1FA463` / `#DDF5E8` | `#3CCB85` / `#123526` |
| danger / dangerSoft | `#E5484D` / `#FDE4E4` | `#FF6B6F` / `#3A1C1E`* |
| bg | `#FAF7F2` | `#0C1312` |
| surface | `#FFFFFF` | `#16211F` |
| surface2 | `#F2EDE5` | `#1E2B29` |
| border | `#E8E1D6` | `#263431` |
| text / text2 / text3 | `#14201F` / `#5B6866` / `#98A29F` | `#F1F5F4` / `#A7B4B1` / `#6B7976` |

\* not on the board (no dark tonal/danger button drawn); derived as ~16% of the colour over the dark surface.

## Modes (orb palettes: light · mid · deep)
| Mode | Palette | Switch dot |
|---|---|---|
| Madadgar | `#FFC56B · #FF7A59 · #12B3A0` | teal |
| Dost | `#FFD9B8 · #FF5C8A · #FF9A62` | `#FF5C8A` |
| Sukoon | `#D6F8F0 · #5CC8E0 · #2F7BD8` | `#5CC8E0` |
| Josh | `#FFE066 · #FF8A00 · #E5383B` | `#FF8A00` |

State palettes override the mode: **Done** `#E8FFF2 · #5BD69A · #12B3A0`, **Offline** `#E9ECEB · #B9C1BF · #8A9592`.

## Type (Plus Jakarta Sans)
| Variant | Size / line · weight | Example |
|---|---|---|
| display | 32/45 · 800 | Salaam, Aqeel |
| h1 | 26/36 · 800 | Kuch ijazatein chahiye |
| h2 | 20/28 · 700 | Awaaz chuniye |
| title | 17/24 · 700 | Rishte aur nicknames |
| body | 15/21 · 500 | Boliye, main haazir hoon |
| bodySmall | 13/18 · 500 | Har ijazat sirf usi kaam ke liye |
| caption | 12/17 · 600 | Bhej diya · 10:17 PM |
| overline | 12/17 · 800, +1 tracking | ASSISTANT |

Fonts are bundled as static files (`app/assets/fonts/PlusJakartaSans-{Medium,SemiBold,Bold,ExtraBold}.ttf`)
cut from the variable font, because Android can't choose weights inside one variable font. Each weight is its own `fontFamily`.

## Spacing & radii
4-pt grid: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40. Radii: 8 · 12 · 16 · 20 · pill.
Components: button 54 high / radius 18 / label 16·700; chip 36 high / pill / 13.5·600;
mode switch 46 high, segments 38; tab bar 90 high, centre mic r28 in a r34 ring. Tap targets ≥ 44.

## Theme
`ThemeProvider` (`app/src/theme/ThemeProvider.tsx`) gives `useTheme()` → `{ colors, scheme, preference, mode, typography, spacing, radii, components, setPreference, setMode }`.
`preference` is `system | light | dark` (system follows the phone). Preference and assistant mode are saved in AsyncStorage.

## Orb
`app/src/components/Orb` — Skia + Reanimated. Measurements are relative to body radius R (design: R = 36):
halo 1.55R (listening 1.75R), ring 1.22R, think arcs 1.32R / 1.6R, think dots 1.93R, badge 0.42R.
States: `idle` (slow spin + breathing), `listening` (80 radial voice bars, follows `level`), `thinking`
(two counter-rotating dashed arcs + trailing dots), `done` (green + check badge), `offline` (grey + wifi-off badge, still).
Body = two-point conical gradient (focus at 0.4/0.36), 160-dot Fibonacci sphere, white shine and rim.
Preview every state on the `/dev` screen.
