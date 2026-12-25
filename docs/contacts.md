# Contacts and nicknames (Day 8, v0.3.0)

Spoken names ("Ammi", "Ali") are matched to phone contacts so Call / SMS / WhatsApp open with the right number.

## Flow
1. Intent parsed (rules or AI) -> `contact` is the spoken name. AI answers can never set `number` (`sanitizeIntent` ignores it).
2. `withContact()` (Thinking screen, and the background agent before its confirm card) looks the name up and, when exactly one contact matches, sets `contact` (saved name) and `number`.
3. Confirm "Haan" -> `runAction`: `tel:<number>`, `sms:<number>?body=`, `whatsapp://send?phone=<digits>&text=`. The user still presses Call / Send.

## Matching order (`src/contacts/match.ts`)
1. Nickname the user set (Settings -> Contacts aur nicknames).
2. Saved name: exact, then all words present.
3. Alias group (Ammi / Mummy / Mom / Amma ..., Abbu / Papa / Dad, Bhai / Brother, ...).
Several matches in a tier -> `ambiguous`; none -> `none`. In both cases the app opens without a number and the Done screen says why.

## Data
- `awaaz.contacts.nicknames`: `{ "ammi": "<contact id>" }` in AsyncStorage (on the phone only).
- `awaaz.contacts.cache`: name + numbers copy from the last sync, used when the permission is not granted (background never prompts).
- Contacts are never sent to the Vercel proxy or any AI.

## Numbers
`cleanNumber`: 03xx... (11 digits) -> +92 (assumes Pakistan), 00xx -> +xx, +xx kept. A mobile number is preferred when a contact has several.

## Native
`expo-contacts` config plugin; `READ_CONTACTS` was already declared. New APK required (runtime 0.3.0).

## Design note
No Figma screen exists for the nickname screen; it reuses the Settings card, row and token styles (light + dark).
