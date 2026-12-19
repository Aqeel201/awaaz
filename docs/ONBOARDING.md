# Onboarding (Day 2)

First-run flow, built from design screens 01–07 (`design/svg`, `design/png`).

```
splash ─► intro (3 pages, swipe or Aage) ─► permissions ─► name-voice (Step 1/2) ─► wake-training (Step 2/2) ─► Home
            └──────── Skip ────────────────┘
```

| Screen | Route | File |
|---|---|---|
| 01 Splash | `/splash` | `app/app/(onboarding)/splash.tsx` |
| 02–04 Intro | `/intro` | `app/app/(onboarding)/intro.tsx` |
| 05 Permissions | `/permissions` | `app/app/(onboarding)/permissions.tsx` |
| 06 Name & voice | `/name-voice` | `app/app/(onboarding)/name-voice.tsx` |
| 07 Wake-word training | `/wake-training` | `app/app/(onboarding)/wake-training.tsx` |

## How the app decides to show it
`OnboardingProvider` (`app/src/onboarding/OnboardingProvider.tsx`) reads AsyncStorage on start:

| Key | Value |
|---|---|
| `awaaz.onboarding.done` | `"1"` after "Aage" on the last step |
| `awaaz.assistant.name` | assistant name (wake phrase = `Hey <name>`) |
| `awaaz.assistant.voice` | `zara` · `hamza` · `noor` · `rehan` |
| `awaaz.wake.trained` | `"1"` when all three takes were finished |

`app/(tabs)/_layout.tsx` redirects to `/splash` while `done` is false. Nothing is deleted when onboarding finishes.

## Permissions (screen 05)
`app/src/onboarding/permissions.ts` uses React Native's `PermissionsAndroid` (no extra native module):

| Row | Android permission |
|---|---|
| Microphone | `RECORD_AUDIO` |
| Contacts | `READ_CONTACTS` |
| Phone aur SMS | `CALL_PHONE` + `SEND_SMS` |
| Accessibility | none — "Kholein" opens Android Accessibility settings (service arrives Day 9) |
| Notifications | `POST_NOTIFICATIONS` (Android 13+; older phones = allowed) |

The screen re-checks when it gets focus and when the app comes back from Settings. A permission the user blocked
("Don't ask again") shows **Settings**, which opens the app's settings page. "Sab allow karein" asks for every
missing runtime permission once, then the button becomes **Aage** (the user is never stuck).

The permissions are declared in `app/app.json` → `android.permissions`.

## Pixel-perfect layout
The design frames are 390×844 with a 44 dp status bar and a 34 dp gesture bar. `app/src/layout/designFrame.ts`:
- `useDesignFrame()` → `x(v)`, `y(v)` map design coordinates to the phone (1:1 on a 390×844 phone, proportional elsewhere), `k` scales round art (orbs).
- `textTop(baseline, size, lineHeight)` converts an SVG text baseline to a React Native text top using the
  Plus Jakarta Sans metrics (ascent 1.038 em, content 1.26 em).

Light values come straight from the SVGs. Dark mode uses the dark tokens; the background washes
(`screenTint.dark`) and the per-permission dark tints are derived, because only the splash has a dark design.

## What is UI-only today
- Voice preview plays an animation; the real sample (Android TTS with each voice's pitch/rate from `VOICES`) arrives on Day 4.
- Wake-word training: a tap on the orb counts as one take. The on-device model (openWakeWord) records real takes on Day 7.

## Tests
`test/onboardingModel.test.ts`, `test/onboardingProvider.test.tsx`, `test/permissions.test.ts`, `test/onboardingScreens.test.tsx`.
