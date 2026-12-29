# Awaaz — Progress (live)

_Last update: 2026-12-26 · branch `feat/2026-12-26-contact-nicknames` → `main` · v0.3.0 (versionCode 8)_

## ✅ Din 12 (2026-12-30, OTA update): Namaz timings + khabrein

- **Namaz ke auqaat:** "agli namaz kab hai" (kitni der baad), "fajr kitne baje", "namaz ke timings batao". Skardu ke liye, Karachi method + Hanafi Asr. Waqt hisaab se nikalte hain, masjid ki azan se 1-2 minute farq ho sakta hai.
- **Khabrein:** "khabrein sunao" / "news" par Dawn ki top 3 sarkhiyan Chat mein aur bol kar.
- **Subah routine:** ab mausam ke saath agli namaz aur 2 sarkhiyan bhi.
- **Background mein bhi:** "Hey Awaaz" ke baad bhi yehi jawab bolte hain.
- **Imandari:** internet na ho ya source down ho to saaf likhti hai, andaza nahi.
- **Tests:** 418 se 439 ✅, typecheck ✅. Sirf JS, isliye OTA (naya APK nahi).

### 📘 Seekho: Free API + RSS
- **File:** `app/src/brain/info.ts`
- **Concept:** `fetch` ko parameter bana dein to test mein nakli jawab de sakte hain. RSS sirf XML hai: `<item><title>` nikalna kaafi hai, CDATA aur `&amp;` decode karna na bhoolein. Waqt hamesha Pakistan zone mein gino (UTC + 5), phone zone par bharosa nahi.

⏭️ **Agla (Din 13):** Lock-screen bubble / floating mic.

## ✅ Din 11 (2026-12-29, OTA update): Routines

- **Routines ab chalti hain:** "Good morning Awaaz", "Ghar ja raha hoon", "Class shuru", "Namaz ka waqt" bolein, Awaaz steps chala kar Chat mein ✓/✗ summary likhti hai.
- **Subah:** Clock app khulti hai, aaj ka mausam, khabrein Din 12 mein. **Ghar:** Maps khulta hai; Ammi ko WhatsApp aap alag se bolte hain (Haan ke baad). **Class / Namaz:** volume mute + 1 ghante / 20 minute ka reminder.
- **Safety:** routine khud call/SMS/WhatsApp nahi karti. Routines tab mein band routine kuch nahi chalati.
- **Tests:** 406 se 418 ✅, typecheck ✅. Sirf JS, isliye OTA (naya APK nahi).

### 📘 Seekho: Routine = chhote commands ki list
- **File:** `app/src/routines/run.ts`
- **Concept:** har step wohi `runAction` hai jo aam command chalata hai, is liye safety rules ek jaise rehte hain; dependencies (`deps`) pass karne se test mein asli phone ki zaroorat nahi.

⏭️ **Agla (Din 12):** Mausam, namaz timings, khabrein.

## ✅ Din 10 (2026-12-28, v0.5.0 APK): Chat history (SQLite) + "pichli baat yaad rakho"

- **Chat history ab SQLite mein:** app band karke kholein, purani baatein wahin milti hain. Purani (AsyncStorage) history ek baar khud naye database mein chali jati hai, kuch delete nahi hota.
- **Pichli baat yaad:** "torch on karo" ke baad "wahi dobara karo" / "phir se" wohi kaam karta hai. "Ammi ko call lagao" ke baad "usko WhatsApp karo ke main late hoon" mein wohi contact use hota hai.
- **Hudood:** yaad sirf phone par, 6 ghante tak; number kabhi save nahi hota; samajh na aaye to andaza nahi lagati. Call/SMS/WhatsApp ab bhi Haan ke baad.
- **Background mein bhi:** "Hey Awaaz" wala agent bhi yehi yaad istemal karta hai.
- **Tests:** 396 se 406 ✅, typecheck ✅. Naya native module (expo-sqlite), isliye naya APK (0.5.0, versionCode 10).
- **Note:** LLM (Gemini) ko abhi pichli baat nahi bheji jati, sirf offline rules follow-up samajhte hain.

### 📘 Seekho: SQLite
- **File:** `app/src/chat/db.ts`
- **Concept:** `openDatabaseAsync` se database, `CREATE TABLE IF NOT EXISTS` har baar safe, `INSERT OR REPLACE` se duplicate nahi banta. Migration ke liye `kv` table mein "migrated" flag, taake purana data sirf ek baar jaye.
```ts
await d.runAsync('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', [key, value]);
```

⏭️ **Agla (Din 11):** SCHEDULE.md dekhein.

## ✅ Din 9 (2026-12-27, v0.4.0 APK): WhatsApp auto-send

- **Haan ke baad Send bhi khud:** Awaaz chat kholti hai, message likha hota hai, aur Accessibility service Send dabati hai. "Bhej diya" tabhi likha jata hai jab service ne sach mein Send dabaya.
- **Safety:** service sirf WhatsApp mein, sirf Haan ke baad 15 second ki window mein, sirf aik click; kuch parhti/save nahi karti. SMS, call aur anjaan contact par kabhi auto-send nahi.
- **Fallback:** na ho paye to "auto-send nahi hua: Send khud dabayein". Settings → Behaviour → "WhatsApp message khud bhejein" switch (Accessibility on honi chahiye).
- **Tests:** 385 se 396 ✅, typecheck ✅. Native service badli, isliye naya APK (0.4.0, versionCode 9).
- **Note:** asli phone par WhatsApp ke Send button ka test baqi hai (WhatsApp UI badalta rehta hai).

### 📘 Seekho: AccessibilityService
- **File:** `app/plugins/withAwaazAccessibility.js`
- **Concept:** service ko `canRetrieveWindowContent` aur `flagReportViewIds` chahiye taake `rootInActiveWindow` mein button (id/send) mil sake; `performAction(ACTION_CLICK)` click karta hai. App aur service SharedPreferences se baat karte hain ("armed" flag).

⏭️ **Agla (Din 10):** Chat history (SQLite) + "pichli baat yaad rakho".

## ✅ Din 8 (2026-12-26, v0.3.0 APK): Contact nicknames + contacts sync

- **"Ammi ko call lagao" ab sahi number ke saath:** Awaaz phone ke contacts parhti hai aur naam se number dhoondti hai. Dialer mein number likha hota hai, WhatsApp seedha usi ki chat kholta hai (message likha hua), SMS bhi usi number par.
- **Nicknames:** Settings → "Contacts aur nicknames" mein "Contacts sync karein" dabayein, phir nickname (jaise Ammi, Boss) ke saath contact chunein. Bina nickname ke bhi Ammi = Mummy / Mom / Amma, Abbu = Papa / Dad, Bhai = Brother wagera pehchane jate hain.
- **Imandari:** do "Ali" hon to Awaaz andaza nahi lagati; number nahi likhti aur batati hai "Kai Ali mile, aap chunein". Nahi mila to bhi saaf bolti hai. Call / message ab bhi sirf aap ke Haan ke baad, aur Send / Call aap hi dabate hain.
- **Background mein bhi:** "Hey Awaaz" wali confirm card / notification mein asli naam aur number nazar aata hai.
- **Tests:** 357 se 385 ✅, typecheck ✅. Native plugin (expo-contacts) badla, isliye naya APK (0.3.0, versionCode 8).
- **Note:** Pakistani local numbers (03xx…) ko +92 samjha jata hai (andaza: user Pakistan mein hai). Is screen ka Figma design nahi tha, isliye Settings ke card style mein banai.

### 📘 Seekho: Contact matching
- **File:** `app/src/contacts/match.ts`
- **Concept:** Pehle user ka nickname, phir poora naam, phir "alias" (Ammi ↔ Mummy). Har tier mein agar ek se zyada nateeje hon to `ambiguous` wapas aata hai, kabhi chup chap guess nahi.
```ts
resolveContactName('Ammi', contacts, { ammi: '42' }) // → { status: 'found', via: 'nickname' }
```
- **Sabaq:** background mein permission kabhi nahi poochhte (`getPermissionsAsync` sirf dekhta hai); na mile to pichhli sync ki copy use hoti hai.

⏭️ **Agla (Din 9):** WhatsApp auto-send (Accessibility service, confirm ke baad).

## ✅ 0.2.1 (2026-12-25): app band ho tab bhi "Hey Awaaz" kaam kare

- **Ab app kholni nahi padti:** app background mein ho ya recents se hata di ho, "Hey Awaaz torch on karo" kahein: Awaaz kaam kar ke bol kar jawab deti hai. Sirf "Hey Awaaz" kahein to "Ji?" bolti hai, phir kaam sunti hai.
- **Kaise:** mic wali foreground service ke andar ek headless JS task (`AwaazAgent`) chalta hai jo app wala hi parser, actions aur TTS use karta hai. App screen par ho to purana tareeqa (Listening screen).
- **Call / SMS / WhatsApp:** kabhi bina poochhe nahi. Notification mein "Nahi / Haan", aur "Display over other apps" on ho to screen par card. Haan sirf dialer / SMS / WhatsApp kholta hai, bhejte aap khud hain.
- **Apps kholna background se:** Android rokta hai. Accessibility mein Awaaz on ho ya "Display over other apps" on ho to seedha khulti hain, warna notification aati hai "tap karein" (jhoota "ho gaya" nahi).
- **Zinda rehna:** recents se hatane par service chalti rehti hai (stopWithTask=false, START_STICKY, restart alarm), phone restart / update ke baad khud shuru (switch on ho to).
- **Settings → "APP BAND HO TAB":** Display over other apps, battery optimization, Autostart (Xiaomi/Oppo/Vivo/Infinix...), aur Force stop ki sachi baat.
- **Tests:** 315 se 357 ✅, typecheck ✅. Native badla, is liye naya APK (0.2.1, versionCode 7).

### 📘 Seekho: Headless JS task
- **File:** `app/src/background/agent.ts`, `app/modules/awaaz-wake/.../AwaazWakeService.kt`
- **Concept:** React Native screen ke baghair bhi JS chala sakta hai: `AppRegistry.registerHeadlessTask('AwaazAgent', ...)` aur native `HeadlessJsTaskService.startTask(...)`. Task chalta rahe to JS timers bhi background mein chalte hain.
```ts
AppRegistry.registerHeadlessTask('AwaazAgent', () => agentTask);
```

## ✅ Din 7 (2026-12-25, v0.2.0 APK): "Hey Awaaz" jagana

- **Settings → Behaviour → "Hey Awaaz se jagayein"** (pehle se off). On karein to Awaaz background mein sunti rehti hai.
- **Notification "Awaaz sun rahi hai"** nazar aati hai (Android ka qaida), band karna ho to switch off karein.
- **Wake par:** Listening screen khul jati hai; command ke dauran wake-listener mic chhor deta hai.
- **Imandari se:** yeh chhota on-device model nahi, phone ki speech recognition se naam pehchanta hai (battery zyada, kuch phones par beep). "Hey Awaaz" ka asli openWakeWord model custom train karna padta hai, abhi nahi.
- **Tests:** 295 se 315 ✅, typecheck ✅. Naya native module + permissions, isliye naya APK (0.2.0, versionCode 6).

### 📘 Seekho: foreground service
- **File:** `app/modules/awaaz-wake/`
- **Concept:** Android background mein mic aur process band kar deta hai, jab tak app ek foreground service (type microphone) na chalaye jis ki notification dikhti ho. Service khud kuch record nahi karti, sirf process zinda rakhti hai; sunne ka kaam JS ka speech listener karta hai.
- **Sabaq:** pehle `if (!native)` check hai taake purane APK par crash na ho.

## ✅ Din 6 (2026-12-24, v0.1.0 MVP release): Test pass + pehla asli release

- **MVP smoke test:** 17 jumle (Roman Urdu + English: alarm, reminder, app kholo, search, torch, volume, Wi-Fi, Bluetooth, call, WhatsApp, SMS) phrase se intent tak, aur torch/app/volume/alarm/search "asli kaam" tak, sab pass.
- **Purane APK ka haal:** native module na ho to Awaaz jhoot nahi bolti, kehti hai "naya APK install karein".
- **Maestro flows:** `e2e/maestro/` mein phone par chalane ke liye (sandbox mein emulator nahi, isliye wahan nahi chale).
- **Release:** GitHub par `v0.1.0` (MVP), APK app version 0.1.4 / versionCode 5.
- **Abhi baqi:** GitHub Actions signing secrets (browser se) aur aap ke phone par asli test.

### 📘 Seekho: smoke test kya hota hai
- **File:** `app/test/mvpSmoke.test.ts`
- **Concept:** har feature ka alag test hota hai, smoke test poori zanjeer (bolna → samajhna → karna) ek saath dekhta hai. `it.each` ek table se kai tests banata hai.
```ts
it.each(cases)('"%s" is understood as %s', async (text, type) => {
  expect((await parseIntent(text, noLlm)).type).toBe(type);
});
```
- **Sabaq:** mera apna test pehle fail hua kyunke "google par mausam search karo" ko Awaaz mausam ka sawal samajhti hai (sahi bhi hai); test ka jumla badla, code nahi.

## ✅ Din 5 (2026-12-22, v0.1.3 APK): Asli kaam, koi jhoota "ho gaya" nahi

- **Alarm:** "subah 6 baje alarm lagao" → phone ki Clock app 6:00 AM bhar kar khulti hai. Waqt na bataya to Clock app khulti hai aur saaf likha aata hai "waqt samajh nahi aaya".
- **Reminder / timer:** "10 minute baad chai ka reminder" → Clock app mein 10 minute ka timer ("Reminder: Chai"). "5 baje dawai ka reminder" → 5:00 PM ka alarm us naam se. Waqt na ho to Awaaz poochti hai "Kab yaad dilaun?".
- **App kholo:** "YouTube kholo", "WhatsApp kholo", camera, settings, gallery, calculator, JazzCash, Easypaisa, Daraz… (45 naam + Urdu/Hindi likhai + phone par installed apps ke naam). App na ho to Play Store mein dhoond deti hai aur saaf kehti hai "nahi mili".
- **Google / YouTube search:** "google par urdu shayari search karo", "youtube par naat chalao".
- **Torch:** on / band, asli flash light (koi permission nahi chahiye). "Undo" se wapas.
- **Volume:** barhao / kam / mute / unmute / full / "volume 50%" / "awaaz aadhi". System ka volume bar dikhta hai, Done par asal % aata hai. "Undo" se purana volume.
- **Wi-Fi / Bluetooth:** settings panel khulta hai. Imandari se: Android naye phones par apps ko Wi-Fi/Bluetooth khud on/off nahi karne deta, isliye Awaaz settings khol deti hai.
- **Call / SMS / WhatsApp:** confirm sheet ke baad hi dialer / SMS / WhatsApp (message likha hua) khulta hai; Call/Send aap dabate hain. Confirm sheet par **Edit / Badlein** ab kaam karte hain (naam aur message wahin badlein).
- **Done screen:** sirf wahi likhta hai jo sach mein hua ("Torch on ho gayi", "Clock app khuli") ya wajah ke saath "nahi hua" (jaise "Is phone mein flash light nahi hai").
- **Chat:** demo baatein (Ali Raza waghera) hata di. Naye install par chat khaali. Purane install mein sirf woh demo lines hatti hain jo bilkul waisi hi thi; aap ki asal baatein mehfooz.
- **Permissions:** in kaamon ke liye koi naya runtime permission nahi (alarm = install-time `SET_ALARM`, torch/volume ko permission nahi chahiye). Contacts / notifications abhi nahi maange; jab maangenge (Din 8) to pehle Roman Urdu mein wajah.
- **Tests:** 230 se 275 ✅, typecheck ✅. Native code naya hai, isliye naya APK (0.1.3, versionCode 4, runtime 0.1.3).

### 📘 Seekho: apna chhota native module (Kotlin)
- **Files:** `app/modules/awaaz-actions/` (Kotlin + `index.ts`), `app/src/actions/execute.ts`
- **Concept:** Expo local module `modules/` folder se khud link hota hai. Kotlin function status code lautata hai ("ok", "no_app", "busy"), JS us ko Roman Urdu jumle mein badalta hai. Purane APK mein module nahi hota to `requireOptionalNativeModule` `null` deta hai aur Awaaz kehti hai "naya APK install karein" — crash nahi.
```kotlin
Function("setTorch") { on: Boolean -> setTorch(on) }   // CameraManager.setTorchMode
```

### 📘 Seekho: Android 11+ "package visibility"
- **File:** `app/modules/awaaz-actions/android/src/main/AndroidManifest.xml`
- **Concept:** Android 11 se apps doosri apps ki list nahi dekh saktin jab tak manifest mein `<queries>` na ho. `MAIN/LAUNCHER` query se Awaaz sirf launcher wali apps dekhti hai (QUERY_ALL_PACKAGES ki zaroorat nahi, Play Store bhi khush).

## ✅ Din 4 (2026-12-22, OTA #4): Awaaz ab sunti hai

- **Asli awaaz:** Home par orb dabayein → Android speech recognition (pehle Urdu, phir Hindi, phir English). Jo bolte hain live likha aata hai. Chips (Ammi ko call, Kal ka mausam) abhi bhi demo hain.
- **Samajhne wala dimagh (`src/brain`):** pehle offline rules (internet ke bina, foran): call, SMS, WhatsApp, alarm, reminder, app kholo, Google/YouTube search, torch, volume, Wi-Fi, Bluetooth, mausam. Roman Urdu, Urdu likhai aur English teeno.
- **Gemini (proxy):** jo jumla rules na samjhein woh Vercel proxy ke zariye Gemini (backup Groq) ko jata hai. Key sirf Vercel mein, app ya repo mein nahi.
- **Samajh nahi aaya:** saaf screen "Dobara boliye". Mic permission / recognizer na ho to Roman Urdu mein wajah.
- **Abhi demo:** alarm/search/torch wagaira ka asal kaam Din 5 mein; call/SMS/WhatsApp par confirm sheet aati hai (contact number Din 8).

### 📘 Seekho: pehle sasta, phir mehnga
- **File:** `app/src/brain/index.ts`
- **Concept:** `parseIntent` pehle regex rules chalata hai (free, offline), LLM sirf tab jab rules fail hon. Is se quota bachta hai, jawab tez aata hai aur privacy behtar rehti hai.
```ts
const local = parseRules(text);
if (local) return local;
const remote = await llm(text).catch(() => null);
return remote ?? { type: 'unknown', source: 'rules' };
```

### 📘 Seekho: LLM ka jawab kabhi seedha mat maano
- **File:** `app/src/brain/intents.ts` (`sanitizeIntent`)
- **Concept:** proxy se aaya JSON phir bhi "untrusted" hai: type list mein hona chahiye, waqt `HH:MM`, text 300 harf tak. Warna `null` aur offline rules wala raasta.

## ✅ Din 3 mukammal: Main screens (2026-12-21, OTA #3)

- **Home (08):** "Salaam, Aqeel", orb (tap = sunna shuru), hint pill, "Aaj try karein" suggestions, mode switch. Light + dark.
- **Listening (09) → Thinking (10) → Confirm (11) → Done (12):** live transcript (naya lafz grey), 3 steps ek ek kar ke tick, confirm sheet ("Bhej doon?" — bina "Haan" ke kuch nahi bhejta), Done mein receipt + "Undo · 5s" + "Aur kuch?".
- **Chat (13):** din ka separator, aap ki baat (waveform ke saath), Awaaz ke action cards, composer (likhein ya mic). Har mukammal kaam chat history mein likha jata hai.
- **Routines (15):** 4 routines on/off switch (phone mein save). **Offline (19):** internet na ho to "kya ab bhi ho sakta hai" + Dobara koshish + Wi-Fi settings.
- **Demo hai (asli awaaz Din 4):** phrase abhi demo (Ali ko WhatsApp / Ammi ko call / kal ka mausam). Edit, Search, Naya routine par saaf message ke kis din aayega.
- **Tests:** 131 se 196 ✅, typecheck ✅. Sirf JS, naya APK nahi: OTA (runtime 0.1.2).

### 📘 Seekho: SVG baseline se text lagana
- **File:** `app/src/components/main.tsx` (`DText`)
- **Concept:** design mein text `y` = baseline deta hai, React Native top maangta hai. `textTop(baseline, size, lineHeight)` font ke ascent/descent se top nikalta hai, phir `f.y()` phone ke size par scale karta hai. Isi liye 390×844 par design se 1:1 milta hai.
```tsx
<DText f={f} x={195} y={150} size={30} weight={800} color={colors.text} align="center">Salaam, Aqeel</DText>
```

### 📘 Seekho: demo flow ko asli se badalna aasan rakhna
- **File:** `app/src/flow/model.ts`
- **Concept:** screens sirf `DemoAction` padhti hain (phrase, steps, confirm, done). Din 4 mein STT/intent parser isi shape ko bharega, screens badalni nahi paregi.

## 🔊 OTA update #2: awaaz ke sample ka fix (2026-12-20)

- **Masla:** Infinix/Tecno (XOS) phone par har play button "Text-to-Speech engine nahi mila" dikhata tha aur awaaz nahi aati thi.
- **Wajah:** sample sirf aik dafa aik khaas voice + `ur-PK` zabaan se bola jata tha. Android par expo-speech sirf `ur` jaisa chhota code samajhta hai (`ur-PK` phone ki default zabaan ban jati thi), aur Urdu voice na ho ya network voice download na ho to engine error de deta tha.
- **Hal:** ab bolne ki kai koshishein: (1) chuni hui voice, (2) sirf zabaan `ur` → `hi` → `en`, (3) phone ki default awaaz Roman Urdu line ke saath. Har koshish 2.5 second tak shuru hone ka intezar karti hai. Laal error sirf tab jab koi koshish kamyab na ho; English/default awaaz mein bole to halka sa grey note aur TTS settings ka link. Voices ki list ~2 second mein 3 dafa padhte hain (Android engine dheere jagta hai).
- **Tests:** 121 se 131 ✅, typecheck ✅. Sirf JS: naya APK nahi chahiye, OTA se aayega (runtime 0.1.2). Update id `01a291ba-cbf6-7d40-9925-c3069373bff0` (channel production). 0.1.2 APK wali app 2 dafa kholein (ya Settings → Check for updates): Settings ke neeche "(OTA update #2 ✓)" aur yahi Update ID.

### 📘 Seekho: Fallback chain (aik ke baad doosri koshish)
```ts
for (const a of attempts) {            // voice → ur → hi → en → default
  const r = await runAttempt(a);       // onStart / isSpeaking = kamyab, onError / 2.5s = agli
  if (r.started) return r;
  await Speech.stop();                 // queue saaf, phir agli koshish
}
```

## 🛠️ Din 2 fixes: aap ke phone test ke baad (2026-12-20, v0.1.2)

- **Accessibility mein Awaaz nazar nahi aata tha:** ab app mein asal Android Accessibility service hai (config plugin + Kotlin class + `BIND_ACCESSIBILITY_SERVICE`). Settings → Accessibility → Installed/Downloaded apps mein **Awaaz** milega. Ijazatein wali screen ab batati hai ke service on hai ya nahi ("Allowed"). Android 13+ par switch grey ho to: Settings → Apps → Awaaz → ⋮ → "Allow restricted settings".
- **Awaaz ka sample nahi bajta tha:** ab play dabane par phone ka Text-to-Speech asal mein bolta hai. Har awaaz ki apni pitch/raftaar aur jahan mumkin ho alag installed voice (Urdu → Hindi → English-India). TTS engine na ho to saaf message aur TTS settings ka button.
- **Bolne par kuch sunai nahi deta tha:** wake-word training ab asal speech recognition se (Android SpeechRecognizer, ur-PK → hi-IN → en-IN). Jo bolte hain woh live likha aata hai; take tab ginti hoti hai jab naam ("Hey Jugnu") taqreeban sun liya jaye. Urdu, Hindi aur English likhai teeno samajhta hai.
- **Naya: Settings screen** (design 17, light + dark): naam, awaaz, wake phrase, behaviour switches, theme, aur **Check for updates** (OTA): "dhoond raha hai / naya update mil gaya / app up to date hai / error". Version, versionCode, runtime, channel aur update id bhi dikhte hain. "Naya APK (GitHub Releases)" link. Home par ⚙️ button.
- **Version 0.1.2** (versionCode 3). **Tests:** 70 se 121 ✅, typecheck ✅, GitHub CI green (PR #4, #5).
- **Release:** [Awaaz 0.1.2 (Day 2 fixes)](https://github.com/Aqeel201/awaaz/releases/tag/day2-fix-2026-12-20), APK: [Awaaz-0.1.2-day2-fix.apk](https://github.com/Aqeel201/awaaz/releases/download/day2-fix-2026-12-20/Awaaz-0.1.2-day2-fix.apk) (signature ✅ A0:D4:32:1F…87:1B).
- **Pehla OTA update** (channel production): update id `01a29032-07e1-78b5-a355-708512947ace`. 0.1.2 APK install kar ke app 2 dafa kholein (ya Settings → Check for updates): Settings ke neeche "(OTA update #1 ✓)" nazar aayega aur Update ID yahi hoga.

### 📘 Seekho: Accessibility service config plugin se
- **Files:** `app/plugins/withAwaazAccessibility.js`, `app/modules/awaaz-accessibility/`
- **Concept:** `android/` folder repo mein nahi (Expo prebuild har build par banata hai), is liye native cheezein config plugin likhta hai: Kotlin class, `res/xml` config aur manifest ka `<service>`. Android sirf woh apps Accessibility list mein dikhata hai jin ka service `BIND_ACCESSIBILITY_SERVICE` se protected ho aur `android.accessibilityservice` meta-data ho.
```xml
<service android:name="com.aqeel.awaaz.accessibility.AwaazAccessibilityService"
         android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE" android:exported="true">
  <intent-filter><action android:name="android.accessibilityservice.AccessibilityService"/></intent-filter>
  <meta-data android:name="android.accessibilityservice" android:resource="@xml/awaaz_accessibility_service"/>
</service>
```

### 📘 Seekho: Urdu, Hindi, English likhai ko milana (wake phrase)
- **File:** `app/src/voice/wakeMatch.ts`
- **Concept:** ur-PK recognizer "ہے جگنو" likhta hai, hi-IN "हे जुगनू", en-IN "hey jugnu". Pehle sab ko Latin banate hain, phir vowels aur w/v/y/h hata kar "skeleton" milate hain (Urdu mein zer-zabar likhe nahi jate): "Jugnu" → `jgn`, "جگنو" → `jgn`. Saath mein edit distance.

### 📘 Seekho: OTA update vs naya APK
- **Files:** `app/src/updates/updates.ts`, `docs/updates.md`
- **Concept:** `runtimeVersion` = app version. JS/UI ki tabdeeli `eas update --channel production` se seedha phone tak (APK dobara nahi). Native tabdeeli (naya library, permission, service) par version barhao aur naya APK release karo.

## ✅ Din 2 mukammal: Onboarding screens (2026-12-20)

- **Splash (01):** orb + do awaaz arcs, "awaaz", tagline, chalta loader, neeche zubanen. Light + dark.
- **Intro (02–04):** 3 pages swipe ya "Aage" se: "Bas boliye, kaam ho jayega", "Apni zubaan mein baat karein" (sunta hua orb + language chips), "Aapka phone, aapka control" (shield). Skip har page par.
- **Ijazatein (05):** asli Android permissions: Microphone, Contacts, Phone aur SMS, Notifications. Har aik ki wajah Roman Urdu mein. Accessibility par Android settings khulti hai. "2 / 5 allowed" ginti, "Sab allow karein" aik dafa sab maangta hai phir "Aage" ban jata hai (user kabhi phansta nahi).
- **Naam + awaaz (06):** naam likhein ya chip (Awaaz, Saathi, Jugnu, Noor, Sher) chunein, "Wake phrase: Hey Jugnu" foran badalta hai; 4 awaazein (Zara, Hamza, Noor, Rehan), play par waveform chalti hai.
- **Wake-word training (07):** "Teen baar boliye", 3 takes (Ho gaya → Sun rahe hain → Baaqi), Dobara, Aage. Abhi orb tap = aik take; asal sunna Din 7.
- **Save:** naam, awaaz, training aur "onboarding ho gaya" phone mein save. Pehli dafa app kholo to onboarding, phir seedha Home. Home par "Dev: onboarding dobara dekhein" link.
- **Version 0.1.1** (versionCode 2).
- **Tests:** 31 se barh kar 70 ✅, typecheck ✅.

### 📘 Seekho: Design ke coordinates ko phone par lana
- **Masla:** design 390×844 ka hai, phone har size ka. SVG mein text ka `y` uski baseline hai, React Native top se rakhta hai.
- **Files:** `app/src/layout/designFrame.ts`, `useDesignFrame.ts`
- **Concept:** `y(v)` design ki position ko phone par map karta hai (status bar ke neeche se, proportional). 390×844 phone par bilkul 1:1. `textTop()` font ke metrics (ascent 1.038, kul 1.26) se baseline ko top banata hai.
```ts
const f = useDesignFrame();
<Text style={{ position: 'absolute', top: f.y(textTop(560, 30, 38)), fontSize: 30, lineHeight: 38 }}>…</Text>
<Button style={{ position: 'absolute', top: f.y(722) }} … />
```

### 📘 Seekho: Android runtime permissions
- **Files:** `app/src/onboarding/permissions.ts`, `app/app.json` (`android.permissions`)
- **Concept:** permission pehle `app.json` mein likhte hain (APK ke manifest mein jati hai), phir app chalte hue `PermissionsAndroid.request` se user se poochte hain. "Don't ask again" ho jaye to result `never_ask_again` aata hai: phir sirf app ki settings se on hoti hai. Android 13 se pehle notifications ki ijazat hoti hi nahi, is liye wahan "allowed" maante hain.
```ts
const res = await PermissionsAndroid.requestMultiple([P.CALL_PHONE, P.SEND_SMS]);
if (Object.values(res).some(v => v === 'never_ask_again')) openAppSettings();
```

### 📘 Seekho: Context + AsyncStorage se "pehli dafa" yaad rakhna
- **File:** `app/src/onboarding/OnboardingProvider.tsx`, `app/app/(tabs)/_layout.tsx`
- **Concept:** app khulte hi provider storage parhta hai (`ready`). Jab tak `done` nahi, tabs layout `<Redirect href="/splash" />` karta hai. Aakhri step par `complete()` `awaaz.onboarding.done = "1"` save karta hai.

## ✅ EAS Build: pehla APK Expo par (2026-12-19)

- GitHub Actions billing ki wajah se band hai, is liye APK ab **Expo EAS Build** (free plan) par banta hai. Naya EAS project `@skarduride-team/awaaz` (SkarduRide projects ko haath nahi lagaya).
- `app/eas.json`: `preview` aur `production` dono profile **APK** banate hain; signing wahi Awaaz release key (local `credentials.json`, repo mein nahi). `expo-updates` bhi laga diya (channel `production`, runtimeVersion = app version). Tafseel: `docs/EAS_BUILD.md`.
- **Pehla APK ban gaya** (0.1.0, versionCode 1, ~75 MB), signature release key se match ✅. Free Expo machine par Skia ki C++ build memory khatam kar rahi thi, is liye Gradle ko 2 workers tak mehdood kiya.

## ✅ Din 1 mukammal: buniyad (repo, CI, signing key, design system, Orb)

- **Naya repo** `Aqeel201/awaaz` (public). Har feature apni branch par, CI green ho to `main` mein merge.
- **Expo SDK 58 app** (`app/`): naam "Awaaz", package `com.aqeel.awaaz`, version 0.1.0 / versionCode 1, TypeScript strict, expo-router, sirf Android. Versions SkarduRide jaisi (expo 58.1, RN 0.88, React 19.3, TS 6.0).
- **Icon + splash** design se: rounded icon, Android adaptive icon (foreground/background/monochrome), splash light (ivory) aur dark (gehra teal).
- **Design system code mein:** `tokens.ts` mein saare rang (light + dark), 4 modes ke orb rang (Madadgar, Dost, Sukoon, Josh), type scale, spacing (4-pt), radii. `ThemeProvider`: System / Light / Dark + mode yaad rehta hai.
- **Font:** Plus Jakarta Sans app ke andar (Medium, SemiBold, Bold, ExtraBold).
- **Awaaz Orb** (Skia + Reanimated): 5 haalat — Idle (aahista ghoomta, saans leta), Listening (80 awaaz bars), Thinking (do ulti ghoomti arcs + dots), Done (hara + ✓), Offline (grey + wifi-off). Har mode ke rang ke sath.
- **Components:** Button (primary / secondary / tonal / danger), Chip, ModeSwitch, TabBar (Chat · Awaaz · Routines, beech mein gradient mic).
- **/dev screen:** saari orb states, 4 mode orbs, buttons, chips, fonts aik jagah (Home par "Dev: orb states →").
- **CI:** har push/PR par typecheck + tests. Tag `v*` par signed APK ban kar GitHub Release mein lagta hai (notes `release-notes/<tag>.md` se).
- **Signing key:** aik release key bani (RSA 2048, 10,000 din). Backup: Hark vault + Google Drive (private folder). Repo mein key ya password nahi.
- **Tests:** 31 ✅ (tokens, ThemeProvider, ModeSwitch, Orb har state, Button/Chip/TabBar). Typecheck (tsc) ✅.

**Design reference:** `design/` mein har screen ki PNG/SVG, `design-system.png`, `overview.png`.

### 📘 Seekho: Design tokens
- **Kya bana:** design ke saare rang/size aik file mein, taake har screen wahi value use kare.
- **File:** `app/src/theme/tokens.ts`
- **Concept:** "token" = design ka aik naam wala faisla (e.g. `primary = #0F9D8A`). Screen kabhi hex khud nahi likhti, `colors.primary` leti hai. Design badle to sirf aik jagah badlo. Light aur dark ki keys bilkul same hain (test is ko check karta hai).
```ts
export const lightColors: Palette = { primary: '#0F9D8A', bg: '#FAF7F2', text: '#14201F', /* ... */ };
export const darkColors: Palette  = { primary: '#2CC4AE', bg: '#0C1312', text: '#F1F5F4', /* ... */ };
const { colors } = useTheme();   // screen mein
<View style={{ backgroundColor: colors.bg }} />
```

### 📘 Seekho: Skia + Reanimated se Orb
- **Kya bana:** 60fps chalta orb jo JS thread ko block nahi karta.
- **Files:** `app/src/components/Orb/Orb.tsx`, `orbGeometry.ts`
- **Concept:** Skia aik drawing engine hai (Chrome wala). Reanimated ki `useSharedValue` UI thread par chalti hai; `withRepeat(withTiming(...))` animation banata hai. `useDerivedValue` har frame par naya path banata hai (dots ka sphere ghoomta hai). Har cheez orb ke radius `R` ke hisaab se hai, is liye kisi bhi size par design jaisa lagta hai.
```ts
const spin = useSharedValue(0);
spin.value = withRepeat(withTiming(Math.PI * 2, { duration: 16000, easing: Easing.linear }), -1);
const dots = useDerivedValue(() => {           // har frame UI thread par
  const p = Skia.PathBuilder.Make();
  for (const d of projectDots(SPHERE, spin.value, c, c, R)) p.addCircle(d.x, d.y, d.r);
  return p.detach();
});
<Path path={dots} color="white" />
```
3D sphere: Fibonacci tareeqe se 160 points, Y-axis par ghumao, jo samne (z > 0) hain sirf woh dikhao; jitna samne, utna bara aur roshan dot.

### 📘 Seekho: Variable font Android par
- **Masla:** aik variable font (`PlusJakartaSans[wght].ttf`) se Android `fontWeight: '700'` sahi nahi uthata.
- **Hal:** `fonttools varLib.instancer` se har weight ki alag file banayi aur har aik ka apna `fontFamily` naam rakha. `typography.h1.fontFamily = 'PlusJakartaSans-ExtraBold'`.
```bash
fonttools varLib.instancer "PlusJakartaSans[wght].ttf" wght=700 -o PlusJakartaSans-Bold.ttf
```

### 📘 Seekho: Release signing aur GitHub secrets
- **Kya bana:** aik hi key se har APK sign, taake update purani app ke upar install ho.
- **Files:** `app/plugins/withReleaseSigning.js`, `.github/workflows/android-apk.yml`, `docs/SIGNING.md`
- **Concept:** key repo mein nahi jati. CI secret `KEYSTORE_BASE64` ko wapas file banata hai aur Gradle ko `AWAAZ_STORE_FILE` waghera deta hai. Tag build bina secret ke ruk jata hai (debug key se release kabhi na bane).
```bash
echo "$KEYSTORE_BASE64" | base64 -d > "$RUNNER_TEMP/awaaz-release.jks"
echo "AWAAZ_STORE_FILE=$RUNNER_TEMP/awaaz-release.jks" >> ~/.gradle/gradle.properties
```

## ⏭️ Agla (Din 3, 21 Dec)
Main screens: Awaaz home, Chat, Routines, Listening, Thinking, Confirm sheet, Done, Offline, Settings (light + dark), navigation.
