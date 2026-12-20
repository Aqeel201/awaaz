# Voice: TTS, speech recognition, Accessibility service

## Text-to-speech (voice chooser, screen 06)
- `app/src/voice/tts.ts`, library **expo-speech** (Android `TextToSpeech`, free, offline when the voice is installed).
- Language preference: `ur-PK → ur-IN → hi-IN → en-IN → en-*`. Local voices before network voices.
- Each Awaaz voice has its own pitch/rate (`VOICES` in `onboarding/model.ts`) and, when the phone has several
  voices in the best language, a different installed voice (round-robin): Zara, Hamza, Noor and Rehan sound different.
- Sample line per voice in the script the TTS voice reads best: Urdu script (ur), Devanagari (hi) or Roman Urdu (en / engine default).

### Fallback chain (`playSample` → `buildAttempts` + `speakWithFallback`)
Some phones (seen on Infinix/Tecno with XOS) have no Urdu voice, only network voices that are not downloaded, or a
non-Google engine. Speaking once with one voice + language then failed on every play button. Now:

1. **Planned voice + its language** (only when an installed voice was found).
2. **Language only, no voice id:** `ur` → `hi` → `en`, only languages with an installed voice (all three when the voice list is empty).
   expo-speech on Android passes the language to `Locale.Builder.setLanguage`, which accepts only a bare code: `ur-PK`
   is rejected and silently becomes the phone's default locale. So the chain `ur-PK → ur-IN → hi-IN → en-IN → en-US` is sent as `ur → hi → en`.
3. **Engine default** (no language, no voice) with the Roman Urdu line.

An attempt succeeds when `onStart` fires or `Speech.isSpeakingAsync()` is true (polled every 400 ms). It moves on when
`onError` fires, it finishes without starting, or nothing starts within **2.5 s** (`Speech.stop()` clears the queue before
the next one). After a start the attempt counts as done after 30 s at most if the engine never reports the end.
A new tap or `stopSpeaking()` cancels the chain.

- `getAvailableVoicesAsync()` is read up to **3 times over ~2 s** (empty list or error → retry), because Android binds the TTS engine lazily. A non-empty list is cached.
- UI (screen 06, also opened from Settings → Awaaz (voice)): the red message "Phone mein Text-to-Speech engine nahi mila…" + TTS settings
  button only when **every** attempt failed. Spoken in English / the engine default → soft grey note
  "Urdu/Hindi awaaz phone mein nahi mili, is liye doosri awaaz mein suna rahe hain…" with the same settings link.
- Better voices: Settings → Text-to-speech → "Speech Services by Google" as engine, then install the Urdu or Hindi voice data.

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
