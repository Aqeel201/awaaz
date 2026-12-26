/**
 * Day 5: every intent does the real thing on the phone, and reports exactly what happened.
 * Nothing here says "done" unless Android accepted the action; failures say why, in short Roman Urdu.
 *
 * Call / SMS / WhatsApp only open the app with things filled in (the user presses Call / Send);
 * they run only after the confirm sheet's "Haan".
 */
import { Linking } from 'react-native';

import { AwaazActions, type AwaazActionsApi, type NativeStatus } from '../../modules/awaaz-actions';
import type { Intent } from '../brain/intents';
import { lookupContact, withContact, type ContactDeps, defaultContactDeps } from '../contacts/resolve';
import type { AutoSendApi } from '../../modules/awaaz-accessibility';
import { resolveApp } from './apps';
import { defaultAutoSend, withAutoSend } from './autosend';
import { dialUrl, googleSearchUrl, playStoreUrls, smsUrl, whatsappUrls, youtubeSearchUrl } from './urls';

export interface ActionResult {
  /** Android really did it (opened / set / switched). */
  ok: boolean;
  /** Done screen title, e.g. "Torch on ho gayi". */
  title: string;
  /** One line under the title: what to do next or why it failed. */
  sub: string;
  /** Receipt / chat card line, e.g. "Alarm · 6:00 AM". */
  line: string;
  /** Short status for the receipt and chat card, e.g. "Clock app khuli". */
  status: string;
  /** A command that puts things back (torch, volume); shown as "Undo". */
  undo?: Intent;
}

export interface ActionDeps {
  native: AwaazActionsApi | null;
  openURL: (url: string) => Promise<unknown>;
  /** Phone contacts + nicknames (Day 8). Absent in tests that do not need them. */
  contacts?: ContactDeps;
  /** Day 9: presses WhatsApp's Send after the confirm. Absent / null = never auto-sends. */
  autoSend?: AutoSendApi | null;
  sleep?: (ms: number) => Promise<unknown>;
}

export const defaultDeps = (): ActionDeps => ({ native: AwaazActions, openURL: url => Linking.openURL(url), contacts: defaultContactDeps, autoSend: defaultAutoSend });

/**
 * v0.2.1: deps for the background agent (app closed). Links go through the native launcher, which
 * knows what Android allows from the background; resolves "ok" / "notified", rejects otherwise.
 */
export const backgroundDeps = (native: AwaazActionsApi | null = AwaazActions): ActionDeps => ({
  native,
  contacts: defaultContactDeps,
  autoSend: defaultAutoSend,
  openURL: async url => {
    if (!native?.openUrl) throw new Error('old_apk');
    const s = native.openUrl(url);
    if (s === 'ok' || s === 'notified') return s;
    throw new Error(String(s));
  },
});

/** "18:30" → "6:30 PM". */
export const hhmm12 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

/** 600 → "10 minute", 5400 → "1 ghanta 30 minute", 45 → "45 second". */
export function fmtDuration(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (h) parts.push(`${h} ghanta`);
  if (m) parts.push(`${m} minute`);
  if (sec) parts.push(`${sec} second`);
  return parts.join(' ') || '0 second';
}

const fail = (title: string, sub: string, line: string, status = 'Nahi hua'): ActionResult => ({ ok: false, title, sub, line, status });
const OLD_BUILD = (line: string) => fail('Is APK mein ye nahi', 'Naya Awaaz APK (0.1.3) install karein', line, 'Purana APK');

/**
 * v0.2.1: with the app closed, Android may not let Awaaz open a screen itself; then the native side
 * posts a tap-to-open notification and answers "notified". Said honestly, never as "done".
 */
export const NOTIFIED_SUB = 'App band thi, is liye Android ne khud kholne nahi diya. Notification par tap karein (ya Settings mein "Display over other apps" on karein).';
const notified = (label: string, line: string): ActionResult => ({ ok: false, title: `${label}: notification par tap karein`, sub: NOTIFIED_SUB, line, status: 'Notification bheji' });

/** Opens the first link that works. "notified" = a tap-to-open notification is waiting. */
async function openFirst(deps: ActionDeps, urls: string[]): Promise<'ok' | 'notified' | false> {
  for (const u of urls) {
    try {
      const r = await deps.openURL(u);
      return r === 'notified' ? 'notified' : 'ok';
    } catch {
      /* next */
    }
  }
  return false;
}

const why = (s: NativeStatus, noApp: string): string =>
  s === 'no_app' || s === 'not_installed' ? noApp : s === 'no_notify' ? 'App band thi aur notifications off hain, is liye nahi khul saka. Awaaz kholein' : s === 'denied' ? 'Phone ne ijazat nahi di' : s === 'busy' ? 'Camera abhi kisi aur app mein chal raha hai' : 'Phone ne mana kar diya, dobara koshish karein';

async function alarmOrReminder(i: Intent, deps: ActionDeps): Promise<ActionResult> {
  const reminder = i.type === 'reminder';
  const what = i.message?.trim();
  const label = reminder ? `Reminder${what ? `: ${what}` : ''}` : 'Awaaz alarm';
  const n = deps.native;
  if (i.seconds) {
    const dur = fmtDuration(i.seconds);
    const line = `${reminder ? 'Reminder' : 'Timer'} · ${dur}${what ? ` · ${what}` : ''}`;
    if (!n) return OLD_BUILD(line);
    const s = n.setTimer(i.seconds, label, false);
    if (s === 'notified') return notified('Timer', line);
    if (s !== 'ok') return fail('Timer nahi laga', why(s, 'Phone par Clock app nahi mili'), line);
    return { ok: true, title: 'Timer lag gaya', sub: `${dur} baad Clock app bajegi${what ? `: ${what}` : ''}`, line, status: 'Clock app mein laga' };
  }
  if (i.time) {
    const [h, m] = i.time.split(':').map(Number);
    const t12 = hhmm12(i.time);
    const line = `${reminder ? 'Reminder' : 'Alarm'} · ${t12}${what ? ` · ${what}` : ''}`;
    if (!n) return OLD_BUILD(line);
    const s = n.setAlarm(h, m, label, false);
    if (s === 'notified') return notified('Alarm', line);
    if (s !== 'ok') return fail('Alarm nahi laga', why(s, 'Phone par Clock app nahi mili'), line);
    return { ok: true, title: reminder ? 'Reminder alarm tayyar' : 'Alarm tayyar', sub: `Clock app mein ${t12} bhar diya. Save maange to dabayein`, line, status: 'Clock app khuli' };
  }
  if (reminder) return fail('Kab yaad dilaun?', 'Waqt bhi boliye, jaise “10 minute baad” ya “5 baje”', `Reminder${what ? ` · ${what}` : ''}`, 'Waqt nahi mila');
  if (!n) return OLD_BUILD('Alarm');
  const s = n.openSystem('alarms');
  if (s === 'notified') return notified('Clock', 'Alarm');
  if (s !== 'ok') return fail('Alarm nahi laga', why(s, 'Phone par Clock app nahi mili'), 'Alarm');
  return { ok: true, title: 'Clock app khul gayi', sub: 'Waqt samajh nahi aaya, yahan khud alarm lagayein', line: 'Alarm · waqt nahi bataya', status: 'Clock app khuli' };
}

async function openApp(i: Intent, deps: ActionDeps): Promise<ActionResult> {
  const spoken = i.app?.trim() ?? '';
  if (!spoken) return fail('Kaunsi app?', 'App ka naam boliye, jaise “YouTube kholo”', 'App kholna', 'Naam nahi mila');
  const n = deps.native;
  let installed: ReturnType<AwaazActionsApi['listApps']> = [];
  try {
    installed = n ? n.listApps() : [];
  } catch {
    installed = [];
  }
  const target = resolveApp(spoken, installed);
  const opened = (label: string): ActionResult => ({ ok: true, title: `${label} khul gaya`, sub: 'Aur kuch? Mic dabaiye', line: `App · ${label}`, status: 'Khul gaya' });

  if (target.kind === 'system' || target.kind === 'package') {
    if (!n) return OLD_BUILD(`App · ${target.label}`);
    if (target.kind === 'system') {
      const s = n.openSystem(target.screen);
      if (s === 'ok') return opened(target.label);
      if (s === 'notified') return notified(target.label, `App · ${target.label}`);
    }
    for (const pkg of target.packages) {
      const s = n.launchApp(pkg);
      if (s === 'ok') return opened(target.label);
      if (s === 'notified') return notified(target.label, `App · ${target.label}`);
    }
  }
  const query = target.kind === 'store' ? target.query : target.label;
  const store = await openFirst(deps, playStoreUrls(query));
  if (store === 'notified') return { ...notified('Play Store', `App · ${target.label}`), title: `${target.label} phone par nahi mili`, sub: `Play Store mein dhoondne ke liye notification par tap karein` };
  if (store) {
    return { ok: false, title: `${target.label} nahi mili`, sub: 'Phone par nahi hai, Play Store mein dhoond di', line: `App · ${target.label}`, status: 'Play Store khula' };
  }
  return fail(`${target.label} nahi mili`, 'Ye app phone par nahi hai', `App · ${target.label}`);
}

async function search(i: Intent, deps: ActionDeps): Promise<ActionResult> {
  const yt = i.type === 'search_youtube';
  const name = yt ? 'YouTube' : 'Google';
  const q = i.query?.trim();
  const line = `${name} · ${q ?? 'search'}`;
  const ok = await openFirst(deps, [yt ? youtubeSearchUrl(q) : googleSearchUrl(q)]);
  if (ok === 'notified') return notified(name, line);
  if (!ok) return fail(`${name} nahi khula`, yt ? 'YouTube ya browser nahi mila' : 'Browser nahi mila', line);
  return q
    ? { ok: true, title: `${name} par dhoond diya`, sub: `“${q}” ke nateeje khul gaye`, line, status: 'Search khula' }
    : { ok: true, title: `${name} khul gaya`, sub: 'Kya dhoondna hai, wahan likhein ya boliye', line, status: 'Khul gaya' };
}

function torch(i: Intent, deps: ActionDeps): ActionResult {
  const on = i.state !== 'off';
  const line = `Torch · ${on ? 'on' : 'band'}`;
  const n = deps.native;
  if (!n) return OLD_BUILD(line);
  const s = n.setTorch(on);
  if (s === 'no_flash') return fail('Torch nahi mili', 'Is phone mein flash light nahi hai', line);
  if (s !== 'ok') return fail(`Torch ${on ? 'on' : 'band'} nahi hui`, why(s, 'Flash light nahi mili'), line);
  return { ok: true, title: on ? 'Torch on ho gayi' : 'Torch band ho gayi', sub: on ? 'Band karne ke liye “torch band karo” boliye' : 'Torch ab band hai', line, status: on ? 'On hai' : 'Band hai', undo: { type: 'torch', state: on ? 'off' : 'on', source: 'rules' } };
}

function volume(i: Intent, deps: ActionDeps): ActionResult {
  const n = deps.native;
  const line0 = 'Volume';
  if (!n) return OLD_BUILD(line0);
  let before: ReturnType<AwaazActionsApi['getVolume']> | null = null;
  try {
    before = n.getVolume();
  } catch {
    before = null;
  }
  const state = i.state ?? 'up';
  const v =
    state === 'set' && i.level !== undefined
      ? n.setVolumePercent(i.level)
      : n.adjustVolume(state === 'down' ? 'down' : state === 'mute' || state === 'off' ? 'mute' : state === 'max' ? 'max' : state === 'on' ? 'unmute' : 'up', 2);
  if (v.status !== 'ok') return fail('Volume nahi badla', v.status === 'denied' ? '“Do not disturb” ki wajah se phone ne roka' : 'Phone ne volume badalne nahi diya', line0);
  const pct = v.max ? Math.round((v.level / v.max) * 100) : 0;
  const muted = v.muted || v.level === 0;
  const undo: Intent | undefined = before && before.max ? { type: 'volume', state: 'set', level: before.muted ? 0 : Math.round((before.level / before.max) * 100), source: 'rules' } : undefined;
  const title = muted ? 'Volume mute ho gaya' : state === 'down' ? 'Volume kam kar diya' : state === 'set' ? 'Volume set ho gaya' : state === 'on' ? 'Volume wapas on' : 'Volume barha diya';
  return { ok: true, title, sub: muted ? 'Media ki awaaz band hai' : `Media volume ab ${pct}% hai (${v.level}/${v.max})`, line: `Volume · ${muted ? 'mute' : `${pct}%`}`, status: muted ? 'Mute' : `${pct}%`, undo };
}

function radioSettings(i: Intent, deps: ActionDeps): ActionResult {
  const wifi = i.type === 'wifi';
  const name = wifi ? 'Wi-Fi' : 'Bluetooth';
  const on = i.state !== 'off';
  const line = `${name} · ${on ? 'on' : 'band'} karna`;
  const n = deps.native;
  if (!n) return OLD_BUILD(line);
  const s = n.openSystem(wifi ? 'wifi' : 'bluetooth');
  if (s === 'notified') return notified(`${name} settings`, line);
  if (s !== 'ok') return fail(`${name} settings nahi khuli`, why(s, 'Settings nahi mili'), line);
  return { ok: true, title: `${name} settings khul gayi`, sub: `Android apps ko ${name} khud ${on ? 'on' : 'band'} nahi karne deta. Yahan se ${on ? 'on' : 'band'} karein`, line, status: 'Settings khuli' };
}

async function message(i0: Intent, deps: ActionDeps): Promise<ActionResult> {
  let i = i0;
  let note = '';
  if (deps.contacts && i.contact && !i.number) {
    const { resolution, readable } = await lookupContact(i.contact, deps.contacts);
    if (resolution.status === 'found') i = await withContact(i, deps.contacts);
    else if (resolution.status === 'ambiguous') note = `Kai “${i.contact}” mile (${resolution.candidates.slice(0, 3).map(c => c.name).join(', ')}): aap khud chunein, ya Settings mein nickname set karein`;
    else note = readable ? `“${i.contact}” contacts mein nahi mila: aap khud chunein` : 'Contacts nahi parhe (Settings mein Contacts sync karein): aap khud chunein';
  }
  const name = i.contact ?? 'Contact';
  const num = i.number;
  const text = i.message ? i.message.charAt(0).toUpperCase() + i.message.slice(1) : undefined;
  const pickSub = (app: string) => (note ? `${note}. ${app} mein chun kar aage barhein` : `${name} chunein, phir Send dabayein`);
  if (i.type === 'call') {
    const ok = await openFirst(deps, [dialUrl(num)]);
    if (ok === 'notified') return notified('Dialer', `Call · ${name}`);
    if (!ok) return fail('Dialer nahi khula', 'Phone app nahi mili', `Call · ${name}`);
    return {
      ok: true,
      title: 'Dialer khul gaya',
      sub: num ? `${name} ka number likha hai, Call dabayein` : note ? `${note}. Dialer mein number chun kar Call dabayein` : `${name} ka number chun kar Call dabayein`,
      line: `Call · ${name}`,
      status: num ? 'Number likh diya, aap call karein' : 'Dialer khula',
    };
  }
  const wa = i.type === 'whatsapp';
  const line = text ? `“${text}”` : `${wa ? 'WhatsApp' : 'SMS'} · ${name}`;
  // Auto-send only for WhatsApp with a known number and a message: the chat is then already the right one.
  const canAuto = wa && !!num && !!text;
  const { opened: ok, outcome } = canAuto
    ? await withAutoSend(deps.autoSend, () => openFirst(deps, whatsappUrls(text, num)), deps.sleep)
    : { opened: await openFirst(deps, wa ? whatsappUrls(text, num) : [smsUrl(text, num)]), outcome: 'off' as const };
  if (ok === 'notified') return notified(wa ? 'WhatsApp' : 'SMS', line);
  if (!ok) return fail(wa ? 'WhatsApp nahi khula' : 'SMS app nahi khuli', wa ? 'WhatsApp phone par nahi mili' : 'Messages app nahi mili', line);
  if (outcome === 'sent') return { ok: true, title: 'WhatsApp message bhej diya', sub: `${name} ki chat mein Send dabaya gaya`, line, status: 'Bhej diya' };
  const sub = outcome === 'timeout' ? `${name} ki chat khul gayi, auto-send nahi hua: Send khud dabayein` : num ? `${name} ki chat khul gayi, Send dabayein` : pickSub(wa ? 'WhatsApp' : 'SMS app').replace(/\s+/g, ' ');
  return { ok: true, title: wa ? 'WhatsApp khul gaya' : 'SMS app khul gayi', sub: `${sub}`.replace(/\s+/g, ' '), line, status: outcome === 'timeout' ? 'Chat khuli, auto-send nahi hua' : num ? (text ? 'Chat khuli, message likha hai: aap bhejein' : 'Chat khuli') : text ? 'Message likh diya, aap bhejein' : 'Khul gaya' };
}

/** Runs the intent for real. Never throws: unexpected errors come back as a failed result. */
export async function runAction(i: Intent, deps: ActionDeps = defaultDeps()): Promise<ActionResult> {
  try {
    switch (i.type) {
      case 'alarm':
      case 'reminder':
        return await alarmOrReminder(i, deps);
      case 'open_app':
        return await openApp(i, deps);
      case 'search_google':
      case 'search_youtube':
        return await search(i, deps);
      case 'torch':
        return torch(i, deps);
      case 'volume':
        return volume(i, deps);
      case 'wifi':
      case 'bluetooth':
        return radioSettings(i, deps);
      case 'call':
      case 'sms':
      case 'whatsapp':
        return await message(i, deps);
      default:
        return fail('Ye kaam abhi nahi hota', 'Dobara boliye, ya “torch on karo” jaisa kuch kahein', i.type, 'Koi kaam nahi hua');
    }
  } catch {
    return fail('Kuch galat ho gaya', 'Phone ne action nahi chalne diya, dobara koshish karein', i.type);
  }
}
