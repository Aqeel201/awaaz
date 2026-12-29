# Routines (Day 11)
- Phrases (offline rules, `app/src/brain/rules.ts`): "good morning awaaz" / "subah bakhair" (subah), "ghar ja raha hoon" (ghar), "class shuru" (class), "namaz ka waqt" / "namaz mode" (namaz).
- Runner: `app/src/routines/run.ts`. Each step is a normal command (`runAction`); the summary (✓/✗ per step) is written to Chat by the Thinking screen.
- subah: opens Clock (Android does not let apps dismiss alarms), today's weather (Open-Meteo), next namaz and two Dawn headlines (Day 12).
- ghar: opens Maps; the WhatsApp to Ammi is never sent by the routine, the user says it and confirms with Haan.
- class: volume mute + reminder after 1 hour. namaz: mute + reminder after 20 minutes (no automatic unmute).
- A routine switched off in the Routines tab does nothing and says so. Background agent (app closed) asks to open the app.
- JS only: shipped as OTA, no new APK.
