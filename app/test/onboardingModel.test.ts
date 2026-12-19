import {
  NAME_SUGGESTIONS,
  PERMISSIONS,
  TAKES,
  VOICES,
  allowedCount,
  allowedLabel,
  cleanName,
  emptyPermissions,
  initialTraining,
  isTrainingComplete,
  isValidName,
  isVoiceId,
  takeStates,
  trainingReducer,
  wakePhrase,
} from '../src/onboarding/model';
import { makeFrame, textTop } from '../src/layout/designFrame';

describe('assistant name', () => {
  it('cleans symbols, extra spaces and caps the length', () => {
    expect(cleanName('  Ja@an!!  Bhai ')).toBe('Jaan Bhai ');
    expect(cleanName('x'.repeat(40))).toHaveLength(16);
    expect(cleanName('جگنو')).toBe('جگنو');
  });

  it('needs at least two letters', () => {
    expect(isValidName('A')).toBe(false);
    expect(isValidName('  ')).toBe(false);
    expect(isValidName('Noor')).toBe(true);
  });

  it('builds the wake phrase, falling back to Awaaz', () => {
    expect(wakePhrase('Jugnu')).toBe('Hey Jugnu');
    expect(wakePhrase('  ')).toBe('Hey Awaaz');
  });

  it('has the design suggestions in order', () => {
    expect(NAME_SUGGESTIONS).toEqual(['Awaaz', 'Saathi', 'Jugnu', 'Noor', 'Sher']);
  });
});

describe('voices', () => {
  it('lists the four design voices with their colours', () => {
    expect(VOICES.map(v => [v.name, v.description, v.color])).toEqual([
      ['Zara', 'Narm aur saaf · aurat', '#FF7A59'],
      ['Hamza', 'Gehri aur thehri · mard', '#0F9D8A'],
      ['Noor', 'Tez aur khush · aurat', '#8B5CF6'],
      ['Rehan', 'Dost jaisi · mard', '#FFB547'],
    ]);
    expect(isVoiceId('noor')).toBe(true);
    expect(isVoiceId('alexa')).toBe(false);
  });
});

describe('permissions list', () => {
  it('has the five rows from screen 05', () => {
    expect(PERMISSIONS.map(p => p.title)).toEqual(['Microphone', 'Contacts', 'Phone aur SMS', 'Accessibility', 'Notifications']);
    expect(PERMISSIONS.find(p => p.key === 'accessibility')?.action).toBe('Kholein');
  });

  it('counts allowed rows', () => {
    const m = { ...emptyPermissions(), microphone: 'granted' as const, contacts: 'granted' as const, phone: 'denied' as const };
    expect(allowedCount(m)).toBe(2);
    expect(allowedLabel(m)).toBe('2 / 5 allowed');
  });
});

describe('wake-word training', () => {
  it('moves through three takes and stops at three', () => {
    let s = initialTraining;
    expect(takeStates(s)).toEqual(['listening', 'waiting', 'waiting']);
    s = trainingReducer(s, { type: 'heard' });
    expect(takeStates(s)).toEqual(['done', 'listening', 'waiting']);
    s = trainingReducer(trainingReducer(s, { type: 'heard' }), { type: 'heard' });
    expect(takeStates(s)).toEqual(['done', 'done', 'done']);
    expect(isTrainingComplete(s)).toBe(true);
    expect(trainingReducer(s, { type: 'heard' }).done).toBe(TAKES);
  });

  it('Dobara starts again', () => {
    const s = trainingReducer(trainingReducer(initialTraining, { type: 'heard' }), { type: 'retry' });
    expect(s).toEqual(initialTraining);
  });
});

describe('design frame', () => {
  it('is 1:1 on a 390×844 phone with design bars', () => {
    const f = makeFrame({ width: 390, height: 844, insets: { top: 44, bottom: 34 } });
    expect(f.kx).toBe(1);
    expect(f.ky).toBe(1);
    expect(f.y(728)).toBe(728);
    expect(f.x(222)).toBe(222);
  });

  it('scales on a smaller phone and keeps round things round', () => {
    const f = makeFrame({ width: 360, height: 740, insets: { top: 24, bottom: 16 } });
    expect(f.y(44)).toBe(24);
    expect(f.k).toBeCloseTo(Math.min(360 / 390, 700 / 766));
  });

  it('converts an SVG baseline to a text top', () => {
    // 30/800 title with 38 line height, baseline 560
    expect(textTop(560, 30, 38)).toBeCloseTo(560 - 0.1 - 31.14, 1);
  });
});
