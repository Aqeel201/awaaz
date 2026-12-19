/**
 * Onboarding data and pure logic (no React): assistant name, voices, the
 * permission list and the wake-word training steps. Copy is from the design.
 */

export const ONBOARDING_KEYS = {
  done: 'awaaz.onboarding.done',
  name: 'awaaz.assistant.name',
  voice: 'awaaz.assistant.voice',
  wakeTrained: 'awaaz.wake.trained',
} as const;

export const DEFAULT_NAME = 'Awaaz';
export const NAME_SUGGESTIONS = ['Awaaz', 'Saathi', 'Jugnu', 'Noor', 'Sher'] as const;
export const NAME_MAX = 16;

/** Keep letters, digits and single spaces; trim; cap length. Empty → ''. */
export function cleanName(input: string): string {
  return input
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .replace(/\s+/g, ' ')
    .trimStart()
    .slice(0, NAME_MAX);
}

/** A name is usable as a wake word when it has at least 2 letters. */
export function isValidName(name: string): boolean {
  return (name.trim().match(/\p{L}/gu) ?? []).length >= 2;
}

export function wakePhrase(name: string): string {
  const n = name.trim() || DEFAULT_NAME;
  return `Hey ${n}`;
}

export type VoiceId = 'zara' | 'hamza' | 'noor' | 'rehan';

export interface Voice {
  id: VoiceId;
  name: string;
  description: string;
  /** Avatar / waveform colour (light design values). */
  color: string;
  gender: 'female' | 'male';
  /** TTS tuning used from Day 4 (expo-speech pitch / rate). */
  pitch: number;
  rate: number;
}

export const VOICES: Voice[] = [
  { id: 'zara', name: 'Zara', description: 'Narm aur saaf · aurat', color: '#FF7A59', gender: 'female', pitch: 1.1, rate: 0.95 },
  { id: 'hamza', name: 'Hamza', description: 'Gehri aur thehri · mard', color: '#0F9D8A', gender: 'male', pitch: 0.85, rate: 0.9 },
  { id: 'noor', name: 'Noor', description: 'Tez aur khush · aurat', color: '#8B5CF6', gender: 'female', pitch: 1.2, rate: 1.08 },
  { id: 'rehan', name: 'Rehan', description: 'Dost jaisi · mard', color: '#FFB547', gender: 'male', pitch: 0.95, rate: 1.0 },
];

export const DEFAULT_VOICE: VoiceId = 'zara';

export const isVoiceId = (v: unknown): v is VoiceId => typeof v === 'string' && VOICES.some(x => x.id === v);

// ── Permissions (screen 05) ──────────────────────────────────────────

export type PermissionKey = 'microphone' | 'contacts' | 'phone' | 'accessibility' | 'notifications';
export type PermissionStatus = 'granted' | 'denied' | 'blocked' | 'unknown';

export interface PermissionItem {
  key: PermissionKey;
  title: string;
  reason: string;
  icon: 'mic' | 'contacts' | 'phone' | 'access' | 'bell';
  /** Icon colour and soft background (light / dark). */
  tint: { light: string; lightSoft: string; dark: string; darkSoft: string };
  /** Button label when not granted. Accessibility opens system settings. */
  action: 'Allow' | 'Kholein';
}

export const PERMISSIONS: PermissionItem[] = [
  {
    key: 'microphone',
    title: 'Microphone',
    reason: 'Aapki awaaz sunne ke liye',
    icon: 'mic',
    tint: { light: '#FF7A59', lightSoft: '#FFE7DF', dark: '#FF8C6E', darkSoft: '#3A2019' },
    action: 'Allow',
  },
  {
    key: 'contacts',
    title: 'Contacts',
    reason: '“Ammi”, “Ali” ko pehchanne ke liye',
    icon: 'contacts',
    tint: { light: '#0F9D8A', lightSoft: '#DDF3EF', dark: '#2CC4AE', darkSoft: '#133A35' },
    action: 'Allow',
  },
  {
    key: 'phone',
    title: 'Phone aur SMS',
    reason: 'Call lagane aur SMS bhejne ke liye',
    icon: 'phone',
    tint: { light: '#3E7BFA', lightSoft: '#E3ECFF', dark: '#6E9BFF', darkSoft: '#17233D' },
    action: 'Allow',
  },
  {
    key: 'accessibility',
    title: 'Accessibility',
    reason: 'WhatsApp mein message type karke bhejne ke liye',
    icon: 'access',
    tint: { light: '#8B5CF6', lightSoft: '#EEE7FF', dark: '#A98BFA', darkSoft: '#251D3D' },
    action: 'Kholein',
  },
  {
    key: 'notifications',
    title: 'Notifications',
    reason: 'Reminders aur alarms batane ke liye',
    icon: 'bell',
    tint: { light: '#FFB547', lightSoft: '#FFF2DC', dark: '#FFC56B', darkSoft: '#3A2E17' },
    action: 'Allow',
  },
];

export type PermissionMap = Record<PermissionKey, PermissionStatus>;

export const emptyPermissions = (): PermissionMap => ({
  microphone: 'unknown',
  contacts: 'unknown',
  phone: 'unknown',
  accessibility: 'unknown',
  notifications: 'unknown',
});

export const allowedCount = (m: PermissionMap) => PERMISSIONS.filter(p => m[p.key] === 'granted').length;

/** "2 / 5 allowed" */
export const allowedLabel = (m: PermissionMap) => `${allowedCount(m)} / ${PERMISSIONS.length} allowed`;

// ── Wake-word training (screen 07) ───────────────────────────────────

export const TAKES = 3;

export type TakeState = 'done' | 'listening' | 'waiting';

/**
 * Day 2 is the training UI. The current take is always "listening"; a take
 * finishes when the wake word is heard (Day 7 wires openWakeWord here; until
 * then a tap on the orb counts as one take).
 */
export interface TrainingState {
  /** Number of finished takes (0..3). */
  done: number;
}

export type TrainingEvent = { type: 'heard' } | { type: 'retry' };

export const initialTraining: TrainingState = { done: 0 };

export function trainingReducer(s: TrainingState, e: TrainingEvent): TrainingState {
  switch (e.type) {
    case 'heard':
      return { done: Math.min(TAKES, s.done + 1) };
    case 'retry':
      return initialTraining;
  }
}

export function takeStates(s: TrainingState): TakeState[] {
  return Array.from({ length: TAKES }, (_, i) => (i < s.done ? 'done' : i === s.done ? 'listening' : 'waiting'));
}

export const TAKE_LABELS: Record<TakeState, string> = { done: 'Ho gaya', listening: 'Sun rahe hain', waiting: 'Baaqi' };

export const isTrainingComplete = (s: TrainingState) => s.done >= TAKES;
