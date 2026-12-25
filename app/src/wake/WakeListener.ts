/**
 * "Hey Awaaz" listener. Android's SpeechRecognizer runs in short continuous takes; every transcript is
 * compared with the assistant's name (src/voice/wakeMatch.ts). When it matches, `onWake` fires once.
 * Nothing is recorded or stored; no audio leaves the phone except through the phone's own recogniser.
 *
 * Honest limits: this is speech-recognition keyword spotting, not a tiny on-device wake-word model.
 * It uses a little more battery and some phones beep when a take restarts. A real openWakeWord
 * model for "Hey Awaaz" needs a custom-trained model (not available yet).
 */
import { MATCH_THRESHOLD, matchWakePhrase } from '../voice/wakeMatch';
import { STT_LANGS, defaultEngine, ensureMicPermission, recognitionAvailable, type SttEngine, type Subscription } from '../voice/stt';

export type WakeState = 'idle' | 'listening' | 'blocked';

/** Without a spoken "Hey", the name alone must be this close to count (lowers false alarms). */
export const NAME_ONLY_THRESHOLD = Math.max(0.8, MATCH_THRESHOLD);
/** Pause between takes, and the longest pause after repeated errors. */
export const RESTART_MS = 350;
export const MAX_BACKOFF_MS = 4000;
/** After a wake the listener rests this long so the command take can use the microphone. */
export const COOLDOWN_MS = 2500;

const FATAL = new Set(['not-allowed', 'service-not-allowed']);

export interface WakeOptions {
  name: string;
  onWake: (transcript: string) => void;
  onState?: (state: WakeState, reason?: string) => void;
  engine?: SttEngine;
  /**
   * v0.2.1 (background agent): after the wake phrase is heard in a partial result, keep listening
   * until the sentence settles (final result, or this long without new words) so a command said in
   * the same breath ("Hey Awaaz torch on karo") comes along. 0 = wake at once (the app's behaviour).
   */
  settleMs?: number;
}

/** With settleMs, the longest wait for the sentence to finish after the wake phrase. */
export const MAX_SETTLE_MS = 4000;

export function isWake(transcript: string, name: string): boolean {
  const m = matchWakePhrase(transcript, name);
  return m.matched && (m.heardHey || m.score >= NAME_ONLY_THRESHOLD);
}

export class WakeListener {
  private engine: SttEngine;
  private subs: Subscription[] = [];
  private timer?: ReturnType<typeof setTimeout>;
  private running = false;
  private langIdx = 0;
  private errors = 0;
  private fired = false;
  private pending: string | null = null;
  private settleTimer?: ReturnType<typeof setTimeout>;
  private maxTimer?: ReturnType<typeof setTimeout>;

  constructor(private opts: WakeOptions) {
    this.engine = opts.engine ?? defaultEngine;
  }

  get isRunning() {
    return this.running;
  }

  setName(name: string) {
    this.opts.name = name;
  }

  async start(): Promise<WakeState> {
    if (this.running) return 'listening';
    if (!recognitionAvailable(this.engine)) return this.block('service-not-allowed');
    const perm = await ensureMicPermission(this.engine);
    if (perm !== 'granted') return this.block('not-allowed');
    this.running = true;
    this.fired = false;
    this.errors = 0;
    this.subs.push(
      this.engine.addListener('result', e => {
        if (!this.running || this.fired) return;
        if (this.pending !== null) {
          const top = e.results?.[0]?.transcript;
          if (top && (isWake(top, this.opts.name) || top.length > this.pending.length)) this.pending = top;
          if (e.isFinal) return this.wake(this.pending);
          return this.armSettle();
        }
        for (const r of e.results ?? []) {
          if (r?.transcript && isWake(r.transcript, this.opts.name)) {
            if (!this.opts.settleMs || e.isFinal) return this.wake(r.transcript);
            this.pending = r.transcript;
            this.maxTimer = setTimeout(() => this.pending !== null && this.wake(this.pending), MAX_SETTLE_MS);
            return this.armSettle();
          }
        }
        this.errors = 0;
      }),
      this.engine.addListener('error', e => {
        if (!this.running) return;
        if (this.pending !== null && !this.fired) return this.wake(this.pending);
        if (FATAL.has(e.error)) {
          this.stop();
          this.block(e.error);
          return;
        }
        if (e.error === 'language-not-supported') this.langIdx = (this.langIdx + 1) % STT_LANGS.length;
        this.errors += 1;
        this.schedule();
      }),
      this.engine.addListener('end', () => {
        if (this.running && !this.fired && this.pending !== null) return this.wake(this.pending);
        if (this.running && !this.fired) this.schedule();
      }),
    );
    this.opts.onState?.('listening');
    this.take();
    return 'listening';
  }

  stop() {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    this.clearSettle();
    this.subs.forEach(s => s.remove());
    this.subs = [];
    try {
      this.engine.abort();
    } catch {
      /* already stopped */
    }
    this.opts.onState?.('idle');
  }

  private block(reason: string): WakeState {
    this.opts.onState?.('blocked', reason);
    return 'blocked';
  }

  private armSettle() {
    if (this.settleTimer) clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => this.pending !== null && this.wake(this.pending), this.opts.settleMs ?? 0);
  }

  private clearSettle() {
    if (this.settleTimer) clearTimeout(this.settleTimer);
    if (this.maxTimer) clearTimeout(this.maxTimer);
    this.settleTimer = undefined;
    this.maxTimer = undefined;
    this.pending = null;
  }

  private wake(transcript: string) {
    if (this.fired) return;
    this.clearSettle();
    this.fired = true;
    try {
      this.engine.abort();
    } catch {
      /* ignore */
    }
    this.opts.onWake(transcript);
    // Rest, then listen again (the host normally stops us while the command screens are open).
    this.timer = setTimeout(() => {
      this.fired = false;
      if (this.running) this.take();
    }, COOLDOWN_MS);
  }

  private take() {
    if (!this.running) return;
    try {
      this.engine.start({
        lang: STT_LANGS[this.langIdx],
        interimResults: true,
        continuous: true,
        maxAlternatives: 3,
        requiresOnDeviceRecognition: false,
        addsPunctuation: false,
        contextualStrings: [this.opts.name, `Hey ${this.opts.name}`],
      });
    } catch {
      this.errors += 1;
      this.schedule();
    }
  }

  private schedule() {
    if (!this.running || this.fired) return;
    if (this.timer) clearTimeout(this.timer);
    const wait = Math.min(MAX_BACKOFF_MS, RESTART_MS * 2 ** Math.min(this.errors, 4));
    this.timer = setTimeout(() => this.take(), wait);
  }
}
