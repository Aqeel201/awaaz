/**
 * v0.2.1 background agent: "Hey Awaaz" + a command works while Awaaz is in the background or swiped
 * away from recents.
 *
 * It runs as a long React Native headless JS task inside the microphone foreground service
 * (modules/awaaz-wake, AwaazWakeService), so the JS runtime and its timers keep going with no screen.
 * It reuses the app's own code: the wake listener, the command parser (offline rules → Gemini proxy),
 * the real actions (src/actions/execute.ts) and TTS. Nothing is recorded or stored.
 *
 *  - App on screen (AppState "active"): the agent rests; the app's own listener (WakeHost) handles
 *    "Hey Awaaz" with the Listening screen.
 *  - App in the background / swiped away: the agent listens. After the wake phrase it takes the
 *    command from the same sentence, or says "Ji?" and listens once more, then runs it and speaks
 *    the result.
 *  - Call / SMS / WhatsApp: never run here. A confirm card (over other apps, when allowed) and a
 *    heads-up notification with Haan / Nahi; only Haan opens the dialer / SMS app / WhatsApp.
 */
import type { ConfirmStatus } from '../../modules/awaaz-actions';
import type { Intent } from '../brain/intents';
import { intentToAction } from '../brain/toAction';
import type { ActionResult } from '../actions/execute';
import { dialUrl, smsUrl, whatsappUrls } from '../actions/urls';
import type { ChatMessage } from '../chat/store';
import { STT_LANGS, takeOptions, type SttEngine, type Subscription } from '../voice/stt';
import { commandAfterWake } from '../voice/wakeMatch';
import { WakeListener } from '../wake/WakeListener';

export interface AgentSettings {
  /** Settings switch "Hey Awaaz se jagayein" (and onboarding finished). */
  enabled: boolean;
  name: string;
}

export interface AppStateSource {
  current(): string;
  subscribe(cb: (state: string) => void): Subscription;
}

export interface AgentDeps {
  engine: SttEngine;
  appState: AppStateSource;
  loadSettings(): Promise<AgentSettings>;
  parse(text: string): Promise<Intent>;
  run(intent: Intent): Promise<ActionResult>;
  /** Fills in the contact's real name and number (Day 8); optional. */
  resolve?(intent: Intent): Promise<Intent>;
  /** Native confirm card / notification; null when this APK has none. */
  confirm(title: string, body: string, yesLabel: string, urls: string[]): ConfirmStatus | null;
  weather(day: 'aaj' | 'kal'): Promise<string>;
  /** Namaz timings / headlines (Day 12); optional so older callers keep working. */
  info?(intent: Intent): Promise<string>;
  speak(text: string): Promise<unknown>;
  /** Adds what happened to the Chat history (seen when the app is opened). */
  record(...m: ChatMessage[]): void;
  /** The switch is off: stop the microphone service too. */
  stopNative(): void;
  now?: () => number;
}

/** After the wake phrase, wait this long without new words before taking the sentence. */
export const SETTLE_MS = 1200;
/** Longest wait for a command after "Ji?". */
export const COMMAND_TIMEOUT_MS = 9000;
/** After the app leaves the screen, wait before listening (its own listener is still letting go). */
export const RESUME_DELAY_MS = 600;

/** Roman Urdu lines the agent speaks. */
export const SAY = {
  ask: 'Ji?',
  nothing: 'Kuch sunai nahi diya. Dobara Hey Awaaz kahein.',
  unknown: 'Samajh nahi aaya. Dobara boliye, ya app khol kar koshish karein.',
  confirmOverlay: (q: string) => `${q} Screen par Haan dabayein.`,
  confirmNotification: (q: string) => `${q} Notification mein Haan dabayein.`,
  noConfirm: 'Call aur message ke liye Awaaz kholein. Aap ke Haan ke baghair main kuch nahi bhejti.',
  error: 'Kuch gadbad ho gayi. App khol kar dobara koshish karein.',
} as const;

const MESSAGING = new Set(['call', 'sms', 'whatsapp']);

/** Links the confirm's "Haan" opens, best first. Same as the app's Confirm screen. */
export function confirmUrls(i: Intent): string[] {
  const msg = i.message ? i.message.charAt(0).toUpperCase() + i.message.slice(1) : undefined;
  if (i.type === 'call') return [dialUrl(i.number)];
  if (i.type === 'sms') return [smsUrl(msg, i.number)];
  return whatsappUrls(msg, i.number);
}

/** Confirm card text: who, what, and what Haan will do. */
export function confirmText(i: Intent): { title: string; body: string } {
  const name = i.contact ?? 'Contact';
  const msg = i.message ? i.message.charAt(0).toUpperCase() + i.message.slice(1) : undefined;
  if (i.type === 'call') return { title: `Call · ${name}`, body: `${name} ko call karna hai? Haan dabane par dialer khulega; number aap chunenge.` };
  const app = i.type === 'whatsapp' ? 'WhatsApp' : 'SMS app';
  return {
    title: `${i.type === 'whatsapp' ? 'WhatsApp' : 'SMS'} · ${name}`,
    body: `${msg ? `“${msg}”` : 'Message abhi khaali hai.'} Haan dabane par ${app} khulegi, message likha hoga; ${i.type === 'whatsapp' && i.number ? 'Accessibility on ho to Send Awaaz dabayegi, warna aap.' : 'Send aap dabayenge.'}`,
  };
}

/** What to say after a direct action: the result, plus why when it did not happen. */
export function spokenResult(r: ActionResult): string {
  return r.ok ? r.title : `${r.title}. ${r.sub}`;
}

let seq = 0;
const id = () => `bg${Date.now().toString(36)}${(seq++).toString(36)}`;

export class BackgroundAgent {
  private settings: AgentSettings = { enabled: false, name: 'Awaaz' };
  private listener: WakeListener | null = null;
  private appSub: Subscription | null = null;
  private resumeTimer?: ReturnType<typeof setTimeout>;
  private busy = false;
  private stopped = false;
  private finish: () => void = () => undefined;

  constructor(private deps: AgentDeps) {}

  get isListening() {
    return !!this.listener;
  }

  get isBusy() {
    return this.busy;
  }

  /** Runs until stop(). Resolves at once when the switch is off. */
  async run(): Promise<void> {
    try {
      this.settings = await this.deps.loadSettings();
    } catch {
      this.settings = { enabled: false, name: 'Awaaz' };
    }
    if (!this.settings.enabled) {
      this.deps.stopNative();
      return;
    }
    if (this.stopped) return;
    await new Promise<void>(resolve => {
      this.finish = resolve;
      this.appSub = this.deps.appState.subscribe(s => this.onAppState(s));
      this.onAppState(this.deps.appState.current(), true);
    });
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    if (this.resumeTimer) clearTimeout(this.resumeTimer);
    this.appSub?.remove();
    this.appSub = null;
    this.pause();
    this.finish();
  }

  private onAppState(state: string, first = false) {
    if (this.stopped) return;
    if (this.resumeTimer) clearTimeout(this.resumeTimer);
    if (state === 'active') {
      this.pause();
      return;
    }
    if (first) this.resume();
    else this.resumeTimer = setTimeout(() => this.resume(), RESUME_DELAY_MS);
  }

  private pause() {
    this.listener?.stop();
    this.listener = null;
  }

  private resume() {
    if (this.listener || this.stopped || this.busy) return;
    if (this.deps.appState.current() === 'active') return;
    const listener = new WakeListener({ name: this.settings.name, engine: this.deps.engine, settleMs: SETTLE_MS, onWake: t => void this.onWake(t) });
    this.listener = listener;
    listener.start().then(state => {
      // Mic permission gone / no recogniser: nothing to do in the background.
      if (state === 'blocked' && this.listener === listener) this.listener = null;
    });
  }

  /** Wake phrase heard: get the command, run it, speak, listen again. */
  async onWake(transcript: string): Promise<void> {
    if (this.busy || this.stopped) return;
    this.busy = true;
    this.pause();
    try {
      let command = commandAfterWake(transcript, this.settings.name);
      if (!/\p{L}{2,}/u.test(command)) {
        await this.deps.speak(SAY.ask);
        command = await this.hear();
      }
      if (!command) await this.deps.speak(SAY.nothing);
      else await this.handle(command);
    } catch {
      await Promise.resolve(this.deps.speak(SAY.error)).catch(() => undefined);
    } finally {
      this.busy = false;
      if (!this.stopped && this.deps.appState.current() !== 'active') this.resume();
    }
  }

  /** One short take for the command after "Ji?". '' when nothing was heard. */
  hear(): Promise<string> {
    const engine = this.deps.engine;
    const tryLang = (langIdx: number): Promise<string | 'retry'> =>
      new Promise(resolve => {
        let best = '';
        let started = false;
        let done = false;
        const subs: Subscription[] = [];
        const end = (v: string | 'retry') => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          subs.forEach(s => s.remove());
          try {
            engine.abort();
          } catch {
            /* already stopped */
          }
          resolve(v);
        };
        subs.push(
          engine.addListener('start', () => {
            started = true;
          }),
          engine.addListener('result', e => {
            const t = e.results?.[0]?.transcript;
            if (t) best = t;
            if (e.isFinal) end(best.trim());
          }),
          engine.addListener('error', e => {
            if (e.error === 'language-not-supported' && langIdx + 1 < STT_LANGS.length) return end('retry');
            if (e.error === 'aborted' && !started) return; // the wake take letting go
            end(best.trim());
          }),
          engine.addListener('end', () => {
            if (started) end(best.trim()); // ignore the wake take's late "end"
          }),
        );
        const timer = setTimeout(() => end(best.trim()), COMMAND_TIMEOUT_MS);
        try {
          engine.start(takeOptions(STT_LANGS[langIdx], ['torch', 'alarm', 'WhatsApp', 'YouTube', 'volume']));
        } catch {
          end('');
        }
      });
    const loop = async (i: number): Promise<string> => {
      const r = await tryLang(i);
      return r === 'retry' ? loop(i + 1) : r;
    };
    return loop(0);
  }

  /** Parse and run one command; speak and record the outcome. */
  async handle(command: string): Promise<void> {
    const at = (this.deps.now ?? Date.now)();
    this.deps.record({ id: id(), at, role: 'user', text: command });
    let intent = await this.deps.parse(command);

    if (intent.type === 'weather') {
      const reply = await this.deps.weather(intent.query === 'kal' ? 'kal' : 'aaj');
      this.deps.record({ id: id(), at, role: 'assistant', text: reply });
      await this.deps.speak(reply);
      return;
    }
    if ((intent.type === 'prayer' || intent.type === 'news') && this.deps.info) {
      const reply = await this.deps.info(intent);
      this.deps.record({ id: id(), at, role: 'assistant', text: reply });
      await this.deps.speak(reply);
      return;
    }
    if (intent.type === 'routine') {
      this.deps.record({ id: id(), at, role: 'assistant', text: 'Routine app kholkar chalti hai (app band thi).' });
      await this.deps.speak('Routine ke liye Awaaz app kholein, phir wahi bolein.');
      return;
    }
    if (intent.type === 'unknown') {
      this.deps.record({ id: id(), at, role: 'assistant', text: 'Samajh nahi aaya (app band thi).' });
      await this.deps.speak(SAY.unknown);
      return;
    }

    if (MESSAGING.has(intent.type) && this.deps.resolve) {
      try {
        intent = await this.deps.resolve(intent);
      } catch {
        // keep the spoken name; the user picks the contact
      }
    }
    const action = intentToAction(intent, command);
    const card = action.chat;

    if (MESSAGING.has(intent.type)) {
      // Never call or message from here: ask first, the user's Haan opens the app.
      const { title, body } = confirmText(intent);
      const yes = action.confirm?.sendLabel ?? 'Haan';
      const question = action.confirm?.question ?? 'Kar doon?';
      let status: ConfirmStatus | null = null;
      try {
        status = this.deps.confirm(title, body, yes, confirmUrls(intent));
      } catch {
        status = null;
      }
      const asked = status === 'overlay' || status === 'notification';
      if (card) this.deps.record({ id: id(), at, role: 'action', title: card.cardTitle, body: card.cardBody, status: asked ? 'Aap ke Haan ka intezar' : 'Nahi hua: app kholein', tileIcon: card.tileIcon, tile: card.tile });
      await this.deps.speak(status === 'overlay' ? SAY.confirmOverlay(question) : status === 'notification' ? SAY.confirmNotification(question) : SAY.noConfirm);
      return;
    }

    const result = await this.deps.run(intent);
    if (card) this.deps.record({ id: id(), at, role: 'action', title: card.cardTitle, body: result.line, status: result.status, tileIcon: card.tileIcon, tile: card.tile });
    await this.deps.speak(spokenResult(result));
  }
}

// ---------------------------------------------------------------- the one running agent

let current: BackgroundAgent | null = null;

/** The headless task body. A second start while one runs returns at once. */
export async function runAgentTask(makeDeps: () => AgentDeps): Promise<void> {
  if (current) return;
  const agent = new BackgroundAgent(makeDeps());
  current = agent;
  try {
    await agent.run();
  } finally {
    if (current === agent) current = null;
  }
}

/** Settings switch turned off: end the agent (the service is stopped by the caller). */
export function stopBackgroundAgent() {
  current?.stop();
  current = null;
}

export const backgroundAgentRunning = () => current !== null;
