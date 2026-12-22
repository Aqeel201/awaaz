# Actions (Day 5, v0.1.3)

Every command now does the real thing on the phone, and the Done screen says exactly what happened.
Nothing is reported as "done" unless Android accepted the action.

```
speech / typed text → parseIntent (src/brain) → intentToAction (screen data)
   → Thinking
      ├─ call / sms / whatsapp → Confirm sheet → "Haan" → runAction → Done
      └─ everything else ─────────────────────────────→ runAction → Done
```

- `app/src/actions/execute.ts` – `runAction(intent, deps)` → `ActionResult { ok, title, sub, line, status, undo? }`. Never throws.
- `app/src/actions/apps.ts` – spoken app name → package / system screen / Play Store search.
- `app/src/actions/urls.ts` – Google, YouTube, Play Store, WhatsApp, dialer, SMS links.
- `app/modules/awaaz-actions/` – local Expo module (Kotlin): `setAlarm`, `setTimer`, `listApps`, `launchApp`, `openSystem`, `setTorch`, `getVolume`, `adjustVolume`, `setVolumePercent`. Returns status codes (`ok`, `no_app`, `not_installed`, `busy`, `no_flash`, `denied`, `error`). On an APK older than 0.1.3 the module is missing; the app then says "Naya Awaaz APK (0.1.3) install karein" instead of crashing.

## What each command does

| Command (examples) | What happens | Honest limits |
|---|---|---|
| "subah 6 baje alarm lagao", "set alarm 6:30 pm" | Clock app opens with the time filled in (`ACTION_SET_ALARM`, `SKIP_UI=false`). | Some Clock apps want you to press Save. No time → the alarm list opens and Awaaz says the time wasn't understood. |
| "10 minute baad alarm", "5 minute ka timer" | Clock app timer (`ACTION_SET_TIMER`). | |
| "10 minute baad chai ka reminder", "20 minute baad yaad dilana ke …" | Clock timer labelled "Reminder: …". | Reminders live in the Clock app (no own notification yet). |
| "shaam 5 baje dawai ka reminder" | Clock alarm at 5:00 PM labelled "Reminder: Dawai". | No time → "Kab yaad dilaun?" |
| "YouTube kholo", "camera kholo", "settings kholo", "JazzCash kholo" | Opens the app (45 known names incl. Urdu/Hindi script, then any installed app by its label). | Not installed → Play Store search, Done says "nahi mili". |
| "google par urdu shayari search karo" | Google results in the browser / Google app. | |
| "youtube par naat chalao / search karo" | YouTube results (YouTube app if installed). | |
| "torch on karo", "torch band karo", "ٹارچ بند کرو" | Flash light on/off (`CameraManager.setTorchMode`). Undo puts it back. | Phone without flash, or camera busy in another app → says so. |
| "volume barhao / kam karo / mute / unmute / full", "volume 50%", "awaaz aadhi karo" | Media volume changes, system volume bar shows, Done shows the new %. Undo restores the old level. | Do Not Disturb may block it → says so. |
| "wifi on karo", "bluetooth band karo" | Wi-Fi panel (Android 10+) / Bluetooth settings open. | Android 10+ does not let apps switch Wi-Fi/Bluetooth themselves; Awaaz says this in Roman Urdu. |
| "Ammi ko call lagao" | Confirm sheet → dialer opens. | You pick the number and press Call (contacts lookup: Day 8). |
| "Ammi ko message karo ke …" | Confirm sheet → SMS app with the text. | You pick the contact and press Send. |
| "Ali ko WhatsApp karo ke …" | Confirm sheet → WhatsApp with the text (falls back to wa.me). | You pick the chat and press Send (auto-send: Day 9). |

The confirm sheet's **Edit** / **Badlein** change the name and the message before anything opens.

## Permissions

| Permission | Kind | Why |
|---|---|---|
| `com.android.alarm.permission.SET_ALARM` | normal (install time) | Hand alarms / timers to the Clock app. |
| `<queries>` MAIN/LAUNCHER, SET_ALARM, SET_TIMER, https, whatsapp, market, DIAL, SENDTO sms | package visibility | See which launcher apps exist, without `QUERY_ALL_PACKAGES`. |

Torch and volume need no runtime permission, so Day 5 asks for none. Contacts (Day 8) and notifications will show a Roman Urdu explanation before Android's own dialog.

## Tests

`app/test/actions.test.ts` (parsers, app mapping, links, every `runAction` branch with a fake native module), `app/test/actionsModule.test.ts` (manifest + Kotlin surface), screen tests in `app/test/mainScreens.test.tsx` (Thinking runs direct commands, Confirm edit / real run / failure, Done shows the real result, Chat starts empty).
