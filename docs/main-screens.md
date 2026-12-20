# Main screens (Day 3, v0.1.2 · OTA #3)

Screens 08–13, 15 and 19 of the design, light and dark. Everything is laid out from the design's SVG
coordinates (`useDesignFrame`: 1:1 on a 390×844 phone, proportional elsewhere; text is placed by its
SVG baseline with `textTop`). Only 08, 09, 11 and 13 have a dark design; the others use the dark tokens
(and `routines` tile tints are derived, see below).

| Screen | Route | File |
|---|---|---|
| 08 Awaaz home | `/` (tab) | `app/(tabs)/index.tsx` |
| 09 Listening | `/listening` | `app/listening.tsx` |
| 10 Thinking | `/thinking` | `app/thinking.tsx` |
| 11 Confirm sheet | `/confirm` | `app/confirm.tsx` |
| 12 Done | `/done` | `app/done.tsx` |
| 13 Chat history | `/chat` (tab) | `app/(tabs)/chat.tsx` |
| 15 Routines | `/routines` (tab) | `app/(tabs)/routines.tsx` |
| 19 Offline | `/offline` | `app/offline.tsx` |

## Flow

```
Home ──tap orb / mic tab / suggestion──▶ Listening ──Rokein or end of phrase──▶ Thinking ──▶ Confirm ──Haan──▶ Done
                                              │ Band                                │ Cancel        │ Cancel
                                              ▼                                     ▼               ▼
                                            back                                  Home            Home
Thinking ──needs internet and none──▶ Offline ──retry (online)──▶ Thinking
```

Nothing is sent or called without the explicit "Haan, bhej do" (rule: confirm before any call/message).

## What is demo on Day 3

The voice is not real yet. `src/flow/model.ts` holds three demo commands (WhatsApp to Ali, call Ammi,
weather question). Listening plays the chosen phrase word by word; Thinking ticks its steps; Confirm / Done
show the matching content. **Day 4** replaces the phrase with speech recognition and the steps with the real
intent parser; **Day 5** makes the actions real. The screens read `DemoAction`, so they stay unchanged.

- The weather suggestion checks the internet (`isOnline`, a 204 ping). Offline → screen 19, online → Chat.
- A finished action is written to the chat history (`src/chat/store.ts`, AsyncStorage; Day 10 moves it to SQLite).
- First run shows the design's sample conversation once so Chat is not empty. More (⋯) → "History saaf karein" clears it for good.
- Typing in Chat adds your line plus an honest reply that typed commands arrive on Day 4.
- "Edit", "Badlein", Search and "Naya routine" say clearly which day they arrive.
- Routines switches are saved on the phone (`awaaz.routines.enabled`); running them is Day 11.
- Greeting uses `OWNER_NAME` ("Aqeel").

## Derived (not in the design)

- Dark Routines tile tints: amber `#3A2F18`, violet `#2A2347` (tone at ~16% over the dark surface), teal/coral use the dark soft tokens.
- Dark states for 10, 12, 15, 19 use dark tokens.
- Offline retry error line (red text) when there is still no internet.
- Thinking: pending step (grey ring) before its turn.

## Tests

`test/mainScreens.test.tsx` (screens, light + dark, flows with fake timers), `test/flowModel.test.ts`
(transcript, clock, demo actions, chat store, routines state).

## OTA

JS only, no native change: pushed with `eas update --channel production` on runtime 0.1.2. On the phone:
Settings → Check for updates.
