# Voice: TTS, speech recognition, Accessibility service

## Text-to-speech (voice chooser, screen 06)
- `app/src/voice/tts.ts`, library **expo-speech** (Android `TextToSpeech`, free, offline when the voice is installed).
- Language preference: `ur-PK → ur-IN → hi-IN → en-IN → en-*`. Local voices before network voices.
- Each Awaaz voice has its own pitch/rate (`VOICES` in `onboarding/model.ts`) and, when the phone has several
  voices in the best language, a different installed voice (round-robin): Zara, Hamza, Noor and Rehan sound different.
- Sample line per voice in the script the TTS voice reads best: Urdu script (ur), Devanagari (hi) or Roman Urdu (en).
- No TTS engine / speech error / no start within 4 s → message "Phone mein Text-to-Speech engine nahi mila…" with a
  button that opens Android's TTS settings.

## Speech recognition (wake-word training, screen 07)
- `app/src/voice/stt.ts`, `useWakeTraining.ts`, library **expo-speech-recognition** (Android `SpeechRecognizer`, free, no key;
  on-device where the offline model is installed). Nothing is recorded or saved by Awaaz.
- Languages: `ur-PK`, falls back to `hi-IN`, then `en-IN` on `language-not-supported`.
- Live transcript in the hint box. A take counts when `matchWakePhrase()` (`wakeMatch.ts`) finds the assistant's name:
  Urdu/Devanagari are transliterated to Latin and compared by consonant skeleton + edit distance; "Hey" is optional.
- Mic permission is asked if missing; refused → message, orb tap opens app settings.
- After a counted take it listens for the next one by itself; after a miss it waits for an orb tap.
- The always-on, on-device wake word (openWakeWord) is still planned for Day 7.

## Accessibility service
- Config plugin `app/plugins/withAwaazAccessibility.js` generates `com.aqeel.awaaz.accessibility.AwaazAccessibilityService`
  (Kotlin, no-op for now), `res/xml/awaaz_accessibility_service.xml` (description in Roman Urdu + English, events only from
  WhatsApp, no window content) and the manifest `<service>` protected by `android.permission.BIND_ACCESSIBILITY_SERVICE`.
  So **Awaaz** appears under Settings → Accessibility → Installed apps / Downloaded apps.
- Local Expo module `app/modules/awaaz-accessibility` (`isAwaazServiceEnabled()`) reads
  `Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES`; the permissions screen shows "Allowed" when it is on and re-checks when
  you come back from Android settings.
- Android 13+ "Restricted setting": for APKs installed outside Play Store, Android may grey out the switch. Fix: Settings → Apps →
  Awaaz → ⋮ (top right) → "Allow restricted settings", then turn Awaaz on in Accessibility.
