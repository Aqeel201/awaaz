# Awaaz proxy (Vercel Hobby, free)
`POST /api/intent {"text": "..."}` → `{provider, intent}`. Keys only as Vercel env vars: `GEMINI_API_KEY`, optional `GROQ_API_KEY`.
Deploy: `vercel --prod` inside `proxy/`. The app reads the URL from `app.json` → `expo.extra.awaazProxyUrl`.
