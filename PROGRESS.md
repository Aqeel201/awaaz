# Awaaz — Progress (live)

_Last update: 2026-12-20 · branch `feat/2026-12-20-onboarding` → `main`_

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
