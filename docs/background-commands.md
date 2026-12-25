# Background commands (v0.2.1)

"Hey Awaaz" + a command now works while Awaaz is in the background or swiped away from recents,
without opening the app. (Settings → Behaviour → **Hey <name> se jagayein** must be on.)

## How it works
- **Microphone foreground service** (`app/modules/awaaz-wake`, `AwaazWakeService`) now extends React
  Native's `HeadlessJsTaskService` and runs a long headless JS task, **`AwaazAgent`**
  (`app/src/background/agent.ts`, registered in `app/src/background/register.ts`, imported first by
  `app/index.js`). The headless task keeps the JS runtime and its timers alive with no screen.
- **Agent:** while the app is on screen (`AppState` active) it rests and the app's own listener
  (`WakeHost`) opens Listening as before. In the background it runs the same `WakeListener` with
  `settleMs` so a command said in the same breath comes along ("Hey Awaaz torch on karo"), otherwise
  it says "Ji?" and listens once more. Then the app's own code: `parseIntent` (offline rules → Gemini
  proxy) → `runAction` (`backgroundDeps`) → spoken reply (`speakReply`, the chosen voice's pitch/rate,
  hi → en → ur → default). Each command is added to Chat history.
- **Opening screens from the background** (`BackgroundLauncher.kt`): Android 10+ blocks it. It is
  allowed when Awaaz is on in Accessibility, or "Display over other apps" is granted (Android 15+:
  a 1-px overlay is shown for a moment). Otherwise a heads-up notification "<X>: kholne ke liye tap
  karein" is posted and the result says so (`notified`, never "done"). Torch and volume need no screen.
- **Call / SMS / WhatsApp:** never run in the background. `showConfirm` posts a heads-up notification
  with **Nahi / Haan** and, with "Display over other apps", an on-screen card. Haan only opens the
  dialer / SMS app / WhatsApp with things filled in (same as the in-app Confirm); the user still sends.
- **Staying alive:** `stopWithTask="false"`, `START_STICKY`, a restart alarm in `onTaskRemoved`,
  `WakeRestartReceiver` on `BOOT_COMPLETED` / `MY_PACKAGE_REPLACED` (only while the switch is on,
  mirrored natively in `WakePrefs`). The JS hook no longer stops the service when the screen goes away,
  only when the switch is turned off. If Android refuses to start a microphone service from the
  background (Android 14/15 rules), a "Hey Awaaz ruk gaya: tap karein" notification opens the app.
- **Settings → "APP BAND HO TAB"** (Roman Urdu): Display over other apps (status + opens the setting,
  with why), Accessibility status, battery-optimization exemption, the phone maker's Autostart screen
  (Xiaomi/Redmi/Poco, Oppo/Realme/OnePlus, Vivo/iQOO, Infinix/Tecno/itel, Huawei/Honor), and the honest
  Force-stop note.

## New permissions
`SYSTEM_ALERT_WINDOW` (only used when the user turns it on), `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED`,
`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` — all install-time or user-granted; no new runtime prompt.

## Honest limits
- **Force stop** (Settings → Apps → Awaaz) kills everything until the user opens Awaaz again.
- After a reboot, Android 15+ may not let a microphone service start; the user taps the notice once.
- Some makers kill swiped apps unless Autostart is allowed / the app is locked in recents.
- Speech-recognition keyword spotting (not a tiny model): more battery; some phones beep.
- Not yet tested on the user's phone.
