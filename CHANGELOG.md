# Changelog

All notable changes to Awaaz. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## Unreleased (OTA, Day 12)
- Namaz timings ("agli namaz kab hai", "fajr kitne baje", "namaz ke timings") from Aladhan (free, no key, Karachi method, Hanafi Asr) for Skardu, and headlines ("khabrein sunao") from Dawn RSS. Works in the app and with "Hey Awaaz" in the background. The "Subah" routine now adds the next namaz and two headlines (see docs/info.md).

## Unreleased (OTA, Day 11)
- Routines run from voice: subah, ghar, class, namaz (see docs/routines.md).

## 0.5.0 (2026-12-28)
- Chat history moved to SQLite (expo-sqlite), old AsyncStorage history migrated once. "Pichli baat yaad rakho": Awaaz remembers the last command ("wahi dobara karo", "usko WhatsApp karo"). Memory is on-device only.

## 0.4.0 (2026-12-27)
- WhatsApp auto-send after confirm via the Accessibility service (only when armed, only in WhatsApp); honest fallback. Settings switch.

## [0.3.0] - 2026-12-26 (Day 8: contact nicknames + contacts sync)
### Added
- `src/contacts/`: contact matching (`match.ts`: nicknames, saved names, Ammi/Mummy/Mom style alias groups, ambiguity detection, Pakistani number cleanup to +92), phone sync via `expo-contacts` (`phone.ts`), nickname + contact cache in AsyncStorage (`store.ts`), lookup helpers (`resolve.ts`).
- Settings -> "Contacts aur nicknames" screen: sync button, add / remove nicknames (`app/settings/contacts.tsx`).
- Call / SMS / WhatsApp now open the dialer, SMS app or the exact WhatsApp chat with the contact's number filled in; still only after the confirm "Haan", and the user presses Call / Send.
- The Confirm screen and the background confirm card show the real contact name and number.
### Changed
- Several matches (two "Ali"s) or no match never guesses: the app opens without a number and says why.
- `expo-contacts` config plugin (native change): version 0.3.0, versionCode 8, runtime 0.3.0 (0.2.x OTAs do not apply).
- Tests: 385 passing.

## [0.2.1] - 2026-12-25 (background commands)
### Added
- "Hey Awaaz" + a command runs while Awaaz is in the background or swiped away: headless JS agent `AwaazAgent` (`src/background/`) inside the microphone service, reusing the app's parser, actions and TTS; spoken replies; commands added to Chat history.
- Call / SMS / WhatsApp from the background ask first: heads-up notification with Nahi / Haan and, with "Display over other apps", an on-screen card. Haan only opens the app with things filled in.
- `BackgroundLauncher` (Kotlin): opens screens from the background when Android allows it (Accessibility on, or Display over other apps), otherwise a tap-to-open notification reported honestly as `notified`.
- Service survives swipe-away: `stopWithTask=false`, `START_STICKY`, restart alarm in `onTaskRemoved`, boot / app-update receiver (switch on only), "tap to resume" notice when Android refuses.
- Settings section "APP BAND HO TAB" (Roman Urdu): Display over other apps, Accessibility status, battery-optimization exemption, maker Autostart screen, honest Force-stop note.
- Tests for the agent, settle-on-wake, `commandAfterWake`, background actions, settings and the native manifests.
### Changed
- The wake hook stops the service only when the switch is turned off (not when the screen goes away); the in-app listener runs only while the app is on screen.
- App entry is `index.js` (registers the headless task, then `expo-router/entry`).
- Version 0.2.1, versionCode 7, runtime 0.2.1 (native changes; 0.2.0 OTAs do not apply).

## [0.2.0] - 2026-12-25 (Day 7: "Hey Awaaz" wake word)
### Added
- Settings switch "Hey <name> se jagayein" (off by default): background listening with a microphone foreground service (`modules/awaaz-wake`) and a continuous speech-recognition listener matched against the assistant name.
- `WakeHost` in the root layout opens Listening on a wake; the mic is freed while command screens run.
- Tests: wake listener, host hook, settings toggle (315 total).
### Changed
- Version 0.2.0, versionCode 6 (new native module and permissions, so runtime 0.2.0).

## [0.1.4] - 2026-12-24 (Day 6: MVP test pass, v0.1.0 release)
### Added
- `app/test/mvpSmoke.test.ts`: 17 spoken phrases (Roman Urdu + English) from the MVP list go parseIntent → intent type, and device actions are checked to report real success / honest failure (old APK without native module says "naya APK").
- `e2e/maestro/`: Maestro flows to run on a real phone.
### Changed
- Version 0.1.4, versionCode 5 (release build of the MVP, published as GitHub release v0.1.0).

## [0.1.3] - 2026-12-22 (Day 5: real actions)
### Added
- **Native module `modules/awaaz-actions` (Kotlin):** alarm / timer via the Clock app (`AlarmClock.ACTION_SET_ALARM` / `ACTION_SET_TIMER`, prefilled, `SKIP_UI=false`), launcher app list + launch by package, system screens (camera, settings, Wi-Fi panel, Bluetooth settings, dialer, alarm list), torch (`CameraManager.setTorchMode`), media volume up / down / mute / unmute / max / percent with the system volume bar. Manifest adds only `SET_ALARM` (normal permission) and `<queries>` for launcher apps.
- **`src/actions/`:** `execute.ts` runs every intent for real and returns an honest result (Roman Urdu title, reason, receipt, optional undo); `apps.ts` maps 45 spoken app names (Roman Urdu / Urdu / Hindi / misspellings) to packages, then installed app labels, then Play Store; `urls.ts` builds Google / YouTube / Play Store / WhatsApp / dialer / SMS links.
- Rules: durations ("10 minute baad", "aadhe ghante", "das minute") → timers, reminder text after "yaad dilana ke …", volume levels ("50%", "aadhi", "7"), unmute, "youtube par … chalao" as a search. Intent fields `seconds` and `level` (also asked from the LLM proxy; the app fills them from the sentence if the LLM leaves them out).
- Confirm sheet: Edit / Badlein edit the name and message in place.
### Changed
- Thinking runs direct commands (alarm, reminder, open app, search, torch, volume, Wi-Fi, Bluetooth) right away; call / SMS / WhatsApp still always go through the confirm sheet.
- Done shows the real result (or the failure reason); Undo only for torch / volume. "Aur kuch?" chips run real sentences.
- Chat history no longer seeds the design's demo conversation; an untouched old demo seed is removed on load, real messages are kept.
- Version 0.1.3, versionCode 4, runtime 0.1.3 (new native code → new APK; OTAs for 0.1.2 do not apply to it).
- Tests: 230 → 275.

## Unreleased (OTA #4, Day 4, runtime 0.1.2)
### Added
- **Real voice commands:** tap the orb → Android speech recognition (Urdu → Hindi → English-India, tried in that order) → intent → Thinking / Confirm / Done. Suggestion chips still play the demo.
- `src/brain/`: intent schema, offline rules parser (Roman Urdu, Urdu script, English; call, SMS, WhatsApp, alarm, reminder, open app, Google / YouTube search, torch, volume, Wi-Fi, Bluetooth, weather), LLM client, Intent → screen data.
- `proxy/api/intent.js`: Vercel function (Gemini 2.5 Flash-Lite, Groq backup). Keys only in Vercel env vars; the app sends just the sentence. Used only when the offline rules cannot place a sentence.
- Tests: 196 → 225.

## Unreleased (OTA #3, Day 3, runtime 0.1.2)
### Added
- Screens 08–13, 15, 19 (light + dark): Home, Listening, Thinking, Confirm sheet, Done, Chat history, Routines, Offline.
- Chat history store, routines on/off (saved on phone), internet check, demo voice flow.
- Icons: menu, keyboard, stop, x, search, more, plus, wa, sun, home, moon, book, cloud, undo, open.
### Changed
- send / edit icons now match the design.

## [Unreleased]
### Fixed
- **Voice samples on phones where TTS "wasn't found" (OTA update #2 `01a291ba-cbf6-7d40-9925-c3069373bff0`, JS only, runtime 0.1.2):** every play button on the voice chooser showed "Phone mein Text-to-Speech engine nahi mila" on some phones (seen on Infinix/Tecno, XOS). Cause: the sample was spoken once with a planned voice id and an `ur-PK` language; expo-speech on Android only accepts a bare language code (`ur-PK` silently became the phone default), and a network/undownloaded voice or a missing Urdu voice made the engine error, so the screen showed the error. `src/voice/tts.ts` now speaks through a fallback chain: planned voice + language → language only (`ur` → `hi` → `en`, those the engine has voices for) → engine default with the Roman Urdu line. An attempt moves on when it errors or does not start within 2.5 s (`onStart` or `isSpeakingAsync`). The red error shows only when every attempt fails; speaking in English / the default voice shows a soft grey note with a TTS settings link. The voice list is read up to 3 times over ~2 s because Android binds the TTS engine lazily. Settings → Awaaz (voice) opens the same screen, so it gets the fix too.
- Tests: 121 → 131 (fallback chain, start timeout, isSpeaking as start, user stop, voice-list retries, screen note vs error).
### Changed
- Settings about line shows "(OTA update #2 ✓)".
- Test OTA #1 (JS only, update `01a29032-07e1-78b5-a355-708512947ace` on channel `production`, runtime 0.1.2): Settings about line shows "(OTA update #1 ✓)".

## [0.1.2] - 2026-12-20 (Day 2 fixes)
### Fixed
- **Accessibility:** Awaaz now declares a real Android AccessibilityService (config plugin `withAwaazAccessibility`, Kotlin service, `BIND_ACCESSIBILITY_SERVICE`, config XML with Roman Urdu + English description), so it is listed under Settings → Accessibility. The permissions screen shows whether it is turned on (local module `modules/awaaz-accessibility`).
- **Voice samples:** play buttons on the voice chooser speak a real sample with Android TTS (expo-speech): Urdu/Hindi/Roman Urdu line per voice, own pitch/rate and a different installed voice where available (ur-PK → hi-IN → en-IN). Clear message + TTS settings link when the phone has no TTS engine.
- **Wake-word training:** takes now use real speech recognition (expo-speech-recognition, Android SpeechRecognizer; ur-PK → hi-IN → en-IN) with a live transcript; a take counts only when the name is roughly heard (Urdu/Devanagari/Latin fuzzy match). Mic permission handled.
### Added
- **Settings screen** (design 17, light + dark): assistant name/voice/wake phrase, behaviour switches, theme, plus an App section with **Check for updates** (expo-updates: check → fetch → reload, Roman Urdu states), version, versionCode, runtime version, channel, update id and a link to GitHub Releases for a full new APK. Gear button on Home opens it.
- `docs/updates.md` (OTA vs new APK), `docs/VOICE.md`. Icons: chevron, history, palette, bubble, download, settings.
- Tests: 70 → 120 (wake matching, TTS planning, update flow, settings screen, accessibility plugin, permissions).
### Changed
- Version 0.1.2 / versionCode 3 (runtime version 0.1.2). Dependencies: expo-speech, expo-speech-recognition, expo-application.

## [0.1.1] - 2026-12-20 (Day 2 build)
### Added
- First-run onboarding from design screens 01–07, light + dark: splash, 3 swipeable intro pages, permissions, name & voice (Step 1/2), wake-word training UI (Step 2/2). See `docs/ONBOARDING.md`.
- `OnboardingProvider`: saves onboarding done, assistant name, voice and wake-training flag (AsyncStorage); Home redirects to onboarding on first run.
- Real Android runtime permissions (RECORD_AUDIO, READ_CONTACTS, CALL_PHONE, SEND_SMS, POST_NOTIFICATIONS) with Roman Urdu reasons; Accessibility opens system settings; blocked permissions open app settings.
- Design-frame layout helpers (`useDesignFrame`, `textTop`) for 1:1 placement on 390×844 and proportional scaling elsewhere.
- Icons: alarm, shield, lock, back, contacts, accessibility, bell, sparkle, info, refresh. `Orb` gets `halo` prop.
- Tokens: `screenTint` (light from design, dark derived) and `cardShadow`.
- 4 new test files (onboarding model, provider, permissions, screens).
### Changed
- Phone icon now uses the design's path. Version 0.1.1 / versionCode 2.

## [0.1.0-day1] - 2026-12-19
### Added
- Expo SDK 58 app (`com.aqeel.awaaz`, "Awaaz" 0.1.0 / versionCode 1), TypeScript strict, expo-router, Android only.
- App icon + adaptive icon (with monochrome) and light/dark splash from the design.
- Design tokens (`app/src/theme/tokens.ts`): light/dark colours, 4 mode palettes, type scale, spacing, radii.
- `ThemeProvider` with System / Light / Dark and saved assistant mode; Plus Jakarta Sans bundled (500–800).
- Awaaz Orb (Skia + Reanimated) with idle, listening, thinking, done and offline states for all 4 modes.
- Components: Button (primary/secondary/tonal/danger), Chip, ModeSwitch, TabBar (Chat · Awaaz · Routines with centre mic), Text, Icon.
- `/dev` screen showing every orb state, mode palette and component.
- Tests (Jest + React Native Testing Library) for tokens, ThemeProvider, ModeSwitch, Orb and components.
- CI: typecheck + tests on push/PR; tag `v*` builds a signed APK and publishes a GitHub Release.
- Release signing via config plugin; docs for design system and signing.
