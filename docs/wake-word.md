# "Hey Awaaz" wake word (Day 7, v0.2.0)

Settings → Behaviour → **Hey <name> se jagayein** (off by default).

- **Listener** (`app/src/wake/WakeListener.ts`): Android SpeechRecognizer in continuous takes (ur-PK → hi-IN → en-IN), every transcript matched against the assistant name with `voice/wakeMatch.ts`. "Hey" + name, or the name alone with similarity ≥ 0.8, counts. Restarts with back-off; stops on missing mic permission.
- **Foreground service** (`app/modules/awaaz-wake`, Kotlin): visible notification "Awaaz sun rahi hai", `foregroundServiceType=microphone`, keeps the process alive in the background. Needs install-time `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_MICROPHONE`.
- **Host** (`WakeHost`): mounted in the root layout. Listens only on Home/Chat/Routines/Settings; the mic is released while Listening/Thinking/Confirm/Done run. On a wake it opens Listening (and asks Android to bring the app to front if it was in the background).
- **Privacy:** nothing is recorded or stored by Awaaz; audio goes only through the phone's own recogniser.

## Honest limits
- Not a tiny on-device model: openWakeWord has no "Hey Awaaz" model and needs custom training. This uses speech recognition (more battery; some phones beep on restart; needs the Google speech service).
- Since v0.2.1 the app no longer needs to be opened: see [background-commands.md](background-commands.md).
- Not yet tested on the user's phone.
