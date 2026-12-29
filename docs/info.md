# Namaz timings and news (Day 12)
- Weather already existed (Day 4, Open-Meteo, Skardu). Day 12 adds `app/src/brain/info.ts`.
- Phrases (offline rules): "agli namaz kab hai" (next prayer + time left), "fajr / zuhr / asr / maghrib / isha ka time", "namaz ke timings" (all five), "khabrein sunao" / "news" / "headlines".
- "namaz ka waqt ho gaya" / "namaz mode" / "namaz time" stay the Day 11 routine; "namaz ka waqt kya hai" is a timing question.
- Prayer times: Aladhan `/v1/timings/DD-MM-YYYY` for Skardu, method 1 (Univ. of Islamic Sciences Karachi), school 1 (Hanafi Asr), zone Asia/Karachi. Calculated, so the mosque azan may differ by a minute or two. "Now" is taken in Pakistan time whatever the phone zone is.
- News: Dawn RSS (https://www.dawn.com/feeds/home), top 3 English headlines (BBC Urdu is Urdu script, which the phone's TTS cannot read: no Urdu voice installed).
- Errors (offline, bad data) give an honest Roman Urdu line, never a made-up answer.
- Background agent speaks the answer and records it in Chat. The Gemini proxy was not changed: these phrases are understood by the offline rules.
- JS only: shipped as OTA.
