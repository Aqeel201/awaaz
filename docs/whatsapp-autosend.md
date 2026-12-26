# WhatsApp auto-send (Day 9, v0.4.0)

After the user says "Haan" on the confirm sheet, Awaaz opens the WhatsApp chat of the resolved contact with the text prefilled, and the Accessibility service presses **Send** once.

- JS (`src/actions/autosend.ts`): `withAutoSend` arms the service (15 s window), opens the chat, polls the result for up to 9 s, always disarms. "Bhej diya" is shown only when the service reports `sent`; otherwise the old "Send khud dabayein" text with "auto-send nahi hua".
- Native: `AwaazAccessibilityModule` (`armAutoSend`, `autoSendResult`, `cancelAutoSend`) shares SharedPreferences `awaaz_autosend` with the generated `AwaazAccessibilityService` (plugin `withAwaazAccessibility.js`).
- Service safety: only reacts in `com.whatsapp` / `com.whatsapp.w4b`, only while armed, clicks the Send button (`id/send` or content description "Send") once, stores and sends nothing.
- Only WhatsApp with a known number and text. SMS, calls and unknown contacts are never auto-sent.
- Settings → Behaviour → "WhatsApp message khud bhejein" (default on; needs Accessibility on).
- Old APKs (< 0.4.0) have no native functions: behaviour unchanged.
