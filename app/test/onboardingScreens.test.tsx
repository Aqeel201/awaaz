import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OnboardingProvider, useOnboarding, type Onboarding } from '../src/onboarding/OnboardingProvider';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { darkColors, lightColors } from '../src/theme/tokens';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useRouter: () => mockRouter,
    useFocusEffect: (cb: () => void | (() => void)) => React.useEffect(cb, [cb]),
    Redirect: () => null,
    Stack: () => null,
  };
});

const mockPerms = {
  checkAll: jest.fn(),
  requestAllRuntime: jest.fn(),
  requestPermission: jest.fn(),
  openAppSettings: jest.fn(),
};
jest.mock('../src/onboarding/permissions', () => ({
  ANDROID_PERMISSIONS: {},
  checkAll: (...a: unknown[]) => mockPerms.checkAll(...a),
  requestAllRuntime: (...a: unknown[]) => mockPerms.requestAllRuntime(...a),
  requestPermission: (...a: unknown[]) => mockPerms.requestPermission(...a),
  openAppSettings: (...a: unknown[]) => mockPerms.openAppSettings(...a),
}));

// eslint-disable-next-line import/first
import Intro from '../app/(onboarding)/intro';
import NameVoice from '../app/(onboarding)/name-voice';
import Permissions from '../app/(onboarding)/permissions';
import Splash, { SPLASH_MS } from '../app/(onboarding)/splash';
import WakeTraining from '../app/(onboarding)/wake-training';

let ob: Onboarding;
function Spy() {
  ob = useOnboarding();
  return null;
}

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement, scheme: 'light' | 'dark' = 'light', initial: Partial<Onboarding> = {}) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference={scheme}>
        <OnboardingProvider initial={{ done: false, name: 'Awaaz', voice: 'zara', wakeTrained: false, ...initial }}>
          <Spy />
          {ui}
        </OnboardingProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );

const empty = { microphone: 'unknown', contacts: 'unknown', phone: 'unknown', accessibility: 'unknown', notifications: 'unknown' };

beforeEach(() => {
  jest.clearAllMocks();
  mockPerms.checkAll.mockResolvedValue({ ...empty, microphone: 'granted', contacts: 'granted', phone: 'denied', notifications: 'denied' });
});

describe('Splash (01)', () => {
  it('shows the wordmark and moves to the intro', async () => {
    jest.useFakeTimers();
    await wrap(<Splash />);
    expect(screen.getByText('awaaz')).toBeTruthy();
    expect(screen.getByText('Bas boliye. Baqi hum par.')).toBeTruthy();
    expect(screen.getByText('Urdu · Roman Urdu · Hindi')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(SPLASH_MS);
    });
    expect(mockRouter.replace).toHaveBeenCalledWith('/intro');
    jest.useRealTimers();
  });
});

describe('Intro (02–04)', () => {
  it('has the three design pages and Skip goes to permissions', async () => {
    await wrap(<Intro />);
    expect(screen.getByText('Bas boliye, kaam ho jayega')).toBeTruthy();
    expect(screen.getByText('Apni zubaan mein baat karein')).toBeTruthy();
    expect(screen.getByText('Aapka phone, aapka control')).toBeTruthy();
    expect(screen.getByText('“Ammi ko call lagao”')).toBeTruthy();
    expect(screen.getByText('Bhejne se pehle poochein')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('btn-skip'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/permissions');
  });

  it('Aage walks the pager and the last button is Shuru karein', async () => {
    await wrap(<Intro />);
    expect(screen.getByTestId('page-dot-1')).toHaveStyle({ width: 26, backgroundColor: lightColors.primary });
    await fireEvent.press(screen.getByTestId('btn-next'));
    expect(screen.getByTestId('page-dot-2')).toHaveStyle({ width: 26 });
    await fireEvent.press(screen.getByTestId('btn-next'));
    expect(screen.getByRole('button', { name: 'Shuru karein' })).toBeTruthy();
    await fireEvent.press(screen.getByTestId('btn-next'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/permissions');
  });

  it('uses dark colours in dark mode', async () => {
    await wrap(<Intro />, 'dark');
    expect(screen.getByTestId('screen-bg')).toHaveStyle({ backgroundColor: darkColors.bg });
    expect(screen.getByTestId('page-dot-1')).toHaveStyle({ backgroundColor: darkColors.primary });
    expect(screen.getByTestId('float-chip-call')).toHaveStyle({ backgroundColor: darkColors.surface });
  });
});

describe('Permissions (05)', () => {
  it('shows status from the phone and the allowed count', async () => {
    await wrap(<Permissions />);
    await waitFor(() => expect(screen.getByTestId('perm-progress')).toHaveTextContent('2 / 5 allowed'));
    expect(screen.getByTestId('perm-microphone-allowed')).toBeTruthy();
    expect(screen.getByTestId('perm-phone-btn')).toHaveTextContent('Allow');
    expect(screen.getByTestId('perm-accessibility-btn')).toHaveTextContent('Kholein');
    expect(screen.getByText('Aapki awaaz sunne ke liye')).toBeTruthy();
  });

  it('one row Allow asks only for that permission', async () => {
    mockPerms.requestPermission.mockResolvedValue('granted');
    await wrap(<Permissions />);
    await waitFor(() => expect(screen.getByTestId('perm-phone-btn')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('perm-phone-btn'));
    expect(mockPerms.requestPermission).toHaveBeenCalledWith('phone');
    await waitFor(() => expect(screen.getByTestId('perm-progress')).toHaveTextContent('3 / 5 allowed'));
  });

  it('Sab allow karein asks once, then becomes Aage', async () => {
    mockPerms.requestAllRuntime.mockResolvedValue({ ...empty, microphone: 'granted', contacts: 'granted', phone: 'granted', notifications: 'denied' });
    await wrap(<Permissions />);
    await waitFor(() => expect(screen.getByTestId('perm-progress')).toHaveTextContent('2 / 5 allowed'));
    await fireEvent.press(screen.getByRole('button', { name: 'Sab allow karein' }));
    expect(mockPerms.requestAllRuntime).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Aage' })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Aage' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/name-voice');
  });

  it('back goes back', async () => {
    await wrap(<Permissions />);
    await fireEvent.press(screen.getByTestId('btn-back'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});

describe('Name & voice (06)', () => {
  it('updates the wake phrase while typing and saves on Aage', async () => {
    await wrap(<NameVoice />);
    expect(screen.getByTestId('wake-value')).toHaveTextContent('“Hey Awaaz”');
    await fireEvent.changeText(screen.getByTestId('name-input'), 'Jugnu');
    expect(screen.getByTestId('wake-value')).toHaveTextContent('“Hey Jugnu”');
    expect(screen.getByTestId('suggest-Jugnu')).toHaveStyle({ backgroundColor: lightColors.primary });
    await fireEvent.press(screen.getByTestId('btn-continue'));
    expect(ob.name).toBe('Jugnu');
    expect(mockRouter.push).toHaveBeenCalledWith('/wake-training');
  });

  it('a suggestion chip fills the name', async () => {
    await wrap(<NameVoice />);
    await fireEvent.press(screen.getByTestId('suggest-Saathi'));
    expect(screen.getByTestId('name-input')).toHaveProp('value', 'Saathi');
  });

  it('blocks a too-short name', async () => {
    await wrap(<NameVoice />);
    await fireEvent.changeText(screen.getByTestId('name-input'), 'A');
    expect(screen.getByTestId('name-error')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('btn-continue'));
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('selects a voice and previews it', async () => {
    jest.useFakeTimers();
    await wrap(<NameVoice />);
    expect(screen.getByTestId('voice-zara')).toHaveStyle({ borderColor: lightColors.primary, borderWidth: 2 });
    await fireEvent.press(screen.getByTestId('voice-hamza'));
    expect(ob.voice).toBe('hamza');
    expect(screen.getByTestId('voice-hamza')).toHaveStyle({ borderColor: lightColors.primary });
    expect(screen.getByTestId('voice-zara')).toHaveStyle({ borderColor: lightColors.border, borderWidth: 1 });
    await fireEvent.press(screen.getByTestId('voice-noor-play'));
    expect(ob.voice).toBe('noor');
    jest.useRealTimers();
  });

  describe('voice samples (TTS fallback chain)', () => {
    const Speech = require('expo-speech');
    afterEach(() => {
      Speech.speak.mockReset();
      Speech.getAvailableVoicesAsync.mockResolvedValue([]);
      require('../src/voice/tts').__resetVoiceCache();
    });
    const speakWhen = (ok: (o: { language?: string; voice?: string }) => boolean) =>
      Speech.speak.mockImplementation((_t: string, o: { language?: string; voice?: string; onStart: () => void; onDone: () => void; onError: (e: Error) => void }) => {
        if (ok(o)) {
          o.onStart();
          o.onDone();
        } else o.onError(new Error('not supported'));
      });

    it('plays the sample with Android TTS (Noor: own pitch/rate, Urdu line)', async () => {
      speakWhen(() => true);
      await wrap(<NameVoice />);
      await fireEvent.press(screen.getByTestId('voice-noor-play'));
      await waitFor(() => expect(Speech.speak).toHaveBeenCalled(), { timeout: 5000 });
      const [text, opts] = Speech.speak.mock.calls[0];
      expect(text).toMatch(/نور/); // no voices listed → Urdu first, Urdu line
      expect(opts).toMatchObject({ language: 'ur', pitch: 1.2, rate: 1.08 });
      expect(screen.queryByTestId('tts-error')).toBeNull();
      expect(screen.queryByTestId('tts-note')).toBeNull();
    });

    it('falls back to English with a soft note instead of the error', async () => {
      Speech.getAvailableVoicesAsync.mockResolvedValue([{ identifier: 'ur-pk-x-cfn-network', name: 'ur-pk-x-cfn-network', language: 'ur-PK' }, { identifier: 'en-us-x-sfg-local', name: 'en-us-x-sfg-local', language: 'en-US' }]);
      speakWhen(o => o.language === 'en');
      await wrap(<NameVoice />);
      await fireEvent.press(screen.getByTestId('voice-rehan-play'));
      await waitFor(() => expect(screen.getByTestId('tts-note')).toHaveTextContent(/Urdu\/Hindi awaaz phone mein nahi mili/), { timeout: 5000 });
      expect(Speech.speak.mock.calls.map((c: [string, { language?: string }]) => c[1].language)).toEqual(['ur', 'ur', 'en']);
      expect(Speech.speak.mock.calls[2][0]).toBe('Kya haal hai dost? Main Rehan hoon. Bolo, kya karna hai?');
      expect(screen.queryByTestId('tts-error')).toBeNull();
    });

    it('explains when the phone has no TTS engine (every attempt failed)', async () => {
      speakWhen(() => false);
      await wrap(<NameVoice />);
      await fireEvent.press(screen.getByTestId('voice-rehan-play'));
      await waitFor(() => expect(screen.getByTestId('tts-error')).toHaveTextContent(/Text-to-Speech engine nahi mila/), { timeout: 5000 });
      expect(Speech.speak).toHaveBeenCalledTimes(4); // ur, hi, en, engine default
    });
  });
});

type FakeStt = {
  start: jest.Mock;
  abort: jest.Mock;
  stop: jest.Mock;
  getPermissionsAsync: jest.Mock;
  requestPermissionsAsync: jest.Mock;
  emit: (name: string, payload?: unknown) => void;
};
const stt = (global as unknown as { __stt: FakeStt }).__stt;
/** One recognition session: start → final transcript → end. */
const say = async (text: string) =>
  act(async () => {
    stt.emit('start');
    stt.emit('result', { isFinal: true, results: [{ transcript: text }] });
    stt.emit('end');
  });

describe('Wake-word training (07)', () => {
  it('listens on open (ur-PK) and counts takes only when the name is heard', async () => {
    await wrap(<WakeTraining />, 'light', { name: 'Jugnu' });
    expect(screen.getByTestId('wake-phrase')).toHaveTextContent('“Hey Jugnu”');
    await waitFor(() => expect(stt.start).toHaveBeenCalledTimes(1));
    expect(stt.start.mock.calls[0][0]).toMatchObject({ lang: 'ur-PK', interimResults: true, contextualStrings: ['Hey Jugnu', 'Jugnu'] });
    expect(screen.getByLabelText('Take 1: Sun rahe hain')).toBeTruthy();

    await say('aaj mausam kaisa hai');
    expect(screen.getByLabelText('Take 1: Sun rahe hain')).toBeTruthy();
    expect(screen.getByTestId('live-transcript')).toHaveTextContent('“aaj mausam kaisa hai”');

    await say('hey jugnu');
    await say('ہے جگنو'); // Urdu script from the ur-PK recogniser
    await say('हे जुगनू'); // Devanagari from hi-IN
    expect(screen.getByLabelText('Take 3: Ho gaya')).toBeTruthy();
    expect(screen.getByText('Shabaash! Ab aap ki awaaz pehchan li gayi')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('btn-continue'));
    expect(ob.done).toBe(true);
    expect(ob.wakeTrained).toBe(true);
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('shows the live (partial) transcript', async () => {
    await wrap(<WakeTraining />, 'light', { name: 'Noor' });
    await waitFor(() => expect(stt.start).toHaveBeenCalled());
    await act(async () => {
      stt.emit('start');
      stt.emit('result', { isFinal: false, results: [{ transcript: 'hey' }] });
    });
    expect(screen.getByTestId('live-transcript')).toHaveTextContent('“hey”');
  });

  it('falls back to hi-IN when Urdu is not supported', async () => {
    await wrap(<WakeTraining />);
    await waitFor(() => expect(stt.start).toHaveBeenCalledTimes(1));
    await act(async () => stt.emit('error', { error: 'language-not-supported' }));
    expect(stt.start).toHaveBeenCalledTimes(2);
    expect(stt.start.mock.calls[1][0]).toMatchObject({ lang: 'hi-IN' });
  });

  it('asks for the mic and explains when it is refused', async () => {
    stt.getPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: true });
    stt.requestPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: false });
    await wrap(<WakeTraining />);
    await waitFor(() => expect(screen.getByTestId('live-transcript')).toHaveTextContent(/Mic ki ijazat chahiye/));
    expect(stt.start).not.toHaveBeenCalled();
  });

  it('a tap on the orb listens again after nothing was heard', async () => {
    await wrap(<WakeTraining />);
    await waitFor(() => expect(stt.start).toHaveBeenCalledTimes(1));
    await act(async () => {
      stt.emit('start');
      stt.emit('error', { error: 'no-speech' });
      stt.emit('end');
    });
    expect(screen.getByTestId('live-transcript')).toHaveTextContent(/Kuch sunai nahi diya/);
    await fireEvent.press(screen.getByTestId('training-orb'));
    await waitFor(() => expect(stt.start).toHaveBeenCalledTimes(2));
  });

  it('Dobara resets the takes', async () => {
    await wrap(<WakeTraining />);
    await waitFor(() => expect(stt.start).toHaveBeenCalled());
    await say('Hey Awaaz');
    expect(screen.getByLabelText('Take 1: Ho gaya')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('btn-retry'));
    expect(screen.getByLabelText('Take 1: Sun rahe hain')).toBeTruthy();
    expect(screen.getByLabelText('Take 3: Baaqi')).toBeTruthy();
  });

  it('Aage without training still finishes but is not marked trained', async () => {
    await wrap(<WakeTraining />, 'dark');
    await fireEvent.press(screen.getByTestId('btn-continue'));
    expect(ob.done).toBe(true);
    expect(ob.wakeTrained).toBe(false);
  });
});
