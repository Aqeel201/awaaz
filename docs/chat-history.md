# Chat history and memory (Day 10)
- Storage: `app/src/chat/db.ts` (expo-sqlite, `awaaz.db`): `messages(id, at, role, json)` and `kv(k, v)`.
- Migration: first load moves the legacy AsyncStorage list (`awaaz.chat.v1`, minus the demo seed) into SQLite, sets `chat.migrated.v1`, removes the old key.
- Memory: `app/src/brain/memory.ts`. `parseWithMemory` = follow-up rules ("wahi dobara", "usko ...") then the normal parser; stores the last intent (never the phone number); expires after 6 h. Used by the thinking screen and the background agent.
- Not done: the LLM does not get previous turns yet.
