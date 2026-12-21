# Voice → intent (Day 4)

Flow: orb tap → `useLiveSpeech` (Android SpeechRecognizer, `ur-PK` → `hi-IN` → `en-IN`) → `parseIntent(text)` → `intentToAction()` → Thinking → Confirm / Done → Chat.

- **Offline first:** `src/brain/rules.ts` knows the 13 MVP commands in Roman Urdu, Urdu script, Hindi and English. No internet, no key, instant.
- **LLM second:** only for a sentence the rules cannot place. `src/brain/llm.ts` posts `{text}` to `<awazProxyUrl>/api/intent` (6 s timeout). The proxy (`proxy/`, Vercel Hobby) asks Gemini 2.5 Flash-Lite, then Groq. Output is validated by `sanitizeIntent`. No proxy URL in `app.json` → rules only.
- **Privacy:** no audio is stored or sent by Awaaz; only the recognised sentence goes to the proxy, and only when the rules fail. The proxy stores nothing.
- **Day 5:** actions are real; until then the Done card says "Asal action Din 5 mein judega" for alarm, search, torch etc.; call / SMS / WhatsApp show the confirm sheet (contact number lookup comes with contacts sync, Day 8).
- **Intent JSON:** `{type, contact?, message?, time?(HH:MM), app?, query?, state?}`.
