# Maestro flows (run on a real phone / emulator)

Install Maestro (https://maestro.mobile.dev), connect a phone with the Awaaz APK, then:

    maestro test e2e/maestro/

Flows cover the MVP: first launch → onboarding → home, orb tap, typed chat command,
settings → check for updates. They cannot run in Hark's sandbox (no emulator), so
Jest `app/test/mvpSmoke.test.ts` covers phrase → intent → action there.
