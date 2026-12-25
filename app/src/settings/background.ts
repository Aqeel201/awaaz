/**
 * v0.2.1: what Android lets "Hey Awaaz" do while the app is closed, and the Roman Urdu
 * explanations for the Settings "App band ho tab" section. Pure logic (tests inject fakes).
 */
import type { AwaazActionsApi } from '../../modules/awaaz-actions';
import type { AwaazWakeApi } from '../../modules/awaaz-wake';

export interface BackgroundStatus {
  /** "Display over other apps" allowed; null = this APK cannot tell (older than 0.2.1). */
  overlay: boolean | null;
  /** Awaaz is out of battery optimization. */
  battery: boolean | null;
  /** Awaaz is on in Accessibility. */
  accessibility: boolean | null;
  /** Phone maker, e.g. "Xiaomi", "INFINIX". */
  maker: string;
}

/** Makers whose phones kill apps swiped from recents unless "Autostart" is allowed. */
export const AUTOSTART_MAKERS = ['xiaomi', 'redmi', 'poco', 'oppo', 'realme', 'oneplus', 'vivo', 'iqoo', 'infinix', 'tecno', 'itel', 'huawei', 'honor', 'letv'];

export const needsAutostart = (maker: string) => AUTOSTART_MAKERS.some(m => maker.trim().toLowerCase().includes(m));

/** "INFINIX MOBILITY LIMITED" → "Infinix". */
export function makerLabel(maker: string): string {
  const m = AUTOSTART_MAKERS.find(x => maker.toLowerCase().includes(x));
  if (m === 'iqoo') return 'iQOO';
  if (m === 'oneplus') return 'OnePlus';
  const w = m ?? maker.trim().split(/\s+/)[0] ?? '';
  return w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : 'Phone';
}

export function readBackgroundStatus(wake: AwaazWakeApi | null, actions: AwaazActionsApi | null): BackgroundStatus {
  const safe = <T,>(f: (() => T) | undefined, fallback: T): T => {
    try {
      return f ? f() : fallback;
    } catch {
      return fallback;
    }
  };
  const access = safe(actions?.backgroundAccess ? () => actions.backgroundAccess!() : undefined, null);
  return {
    overlay: access ? access.overlay : null,
    accessibility: access ? access.accessibility : null,
    battery: safe(wake?.isIgnoringBatteryOptimizations ? () => wake.isIgnoringBatteryOptimizations!() : undefined, null),
    maker: safe(wake?.manufacturer ? () => wake.manufacturer!() : undefined, ''),
  };
}

export const onOff = (v: boolean | null, on = 'On', off = 'Off') => (v === null ? 'Naya APK chahiye' : v ? on : off);

export const BG_TEXT = {
  intro: 'App band ho (ya recents se hata di ho) tab bhi "Hey Awaaz" + kaam boliye: torch, volume, alarm, app kholna, search. Jawab Awaaz bol kar degi.',
  overlay:
    '"Display over other apps": is se Awaaz app band hone par bhi call/message ka "Haan / Nahi" card screen par dikha sakti hai aur apps khud khol sakti hai. Off ho to Awaaz notification bhejegi, aap us par tap karein. Hum is se koi aur cheez nahi dikhate.',
  accessibility: 'Accessibility mein Awaaz on ho to bhi Android app band hone par seedha apps kholne deta hai.',
  battery: 'Battery optimization se bahar rakhein, taake phone battery bachane ke liye Awaaz ka sunna band na kare. Battery thori zyada lagti hai.',
  autostart: (maker: string) =>
    `${maker} phones recents se hatai hui apps ko band kar dete hain. "Autostart" mein Awaaz ko on karein, aur recents mein Awaaz ko lock (taala) kar dein.`,
  forceStop:
    'Sach baat: agar aap Settings → Apps → Awaaz → "Force stop" dabayein to Android Awaaz ko poori tarah band kar deta hai. Phir "Hey Awaaz" tab tak kaam nahi karega jab tak aap Awaaz ek dafa khud na kholein. Phone restart ke baad bhi kuch phones (Android 15+) par ek dafa kholna padta hai; Awaaz notification se yaad dilayegi.',
  confirm: 'Call, SMS aur WhatsApp kabhi bina poochhe nahi: app band ho to bhi pehle "Haan / Nahi" aata hai.',
} as const;
