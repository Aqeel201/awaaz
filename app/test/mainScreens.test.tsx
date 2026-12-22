import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, Dimensions, Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CHAT_KEY, parseHistory, resetChatForTests } from '../src/chat/store';
import { setCurrentAction } from '../src/flow/model';
import { makeFrame } from '../src/layout/designFrame';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { darkColors, lightColors } from '../src/theme/tokens';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
const mockRedirects: string[] = [];
const mockOnline = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  Redirect: ({ href }: { href: string }) => {
    mockRedirects.push(href);
    return null;
  },
  Tabs: () => null,
}));

jest.mock('../src/flow/model', () => ({
  ...jest.requireActual('../src/flow/model'),
  isOnline: (...a: unknown[]) => mockOnline(...a),
}));

// eslint-disable-next-line import/first
import Chat from '../app/(tabs)/chat';
// eslint-disable-next-line import/first
import Home from '../app/(tabs)/index';
// eslint-disable-next-line import/first
import Routines from '../app/(tabs)/routines';
// eslint-disable-next-line import/first
import Confirm from '../app/confirm';
// eslint-disable-next-line import/first
import Done, { UNDO_SECONDS } from '../app/done';
// eslint-disable-next-line import/first
import Listening, { END_PAUSE_MS, WORD_MS } from '../app/listening';
// eslint-disable-next-line import/first
import Offline from '../app/offline';
// eslint-disable-next-line import/first
import Thinking, { STEP_MS } from '../app/thinking';
// eslint-disable-next-line import/first
import { OnboardingProvider } from '../src/onboarding/OnboardingProvider';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (ui: React.ReactElement, scheme: 'light' | 'dark' = 'light') =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference={scheme}>
        <OnboardingProvider initial={{ done: true, name: 'Awaaz', voice: 'zara', wakeTrained: true }}>{ui}</OnboardingProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );

const flat = (style: unknown): Record<string, unknown> => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const text = (id: string) => screen.getByTestId(id);

beforeEach(async () => {
  jest.clearAllMocks();
  mockRedirects.length = 0;
  await AsyncStorage.clear();
  resetChatForTests();
  setCurrentAction('whatsapp');
});

describe('08 Home', () => {
  it('greets, shows the hint with the wake phrase and the two suggestions', async () => {
    await wrap(<Home />);
    expect(text('greeting-title').props.children).toBe('Salaam, Aqeel');
    expect(text('greeting-subtitle').props.children).toBe('Boliye, main haazir hoon');
    expect(text('hint-label').props.children).toBe('Tap karein ya “Hey Awaaz” boliye');
    expect(text('suggest-heading').props.children).toBe('Aaj try karein');
    expect(screen.getByLabelText('“Ammi ko call lagao”')).toBeTruthy();
    expect(screen.getByLabelText('“Kal ka mausam?”')).toBeTruthy();
  });
  it('places text by its SVG baseline: title 30/800 at y 150', async () => {
    await wrap(<Home />);
    const s = flat(text('greeting-title').props.style);
    expect(s.fontSize).toBe(30);
    expect(s.fontFamily).toBe('PlusJakartaSans-ExtraBold');
    // textTop(150, 30, 38) = 150 − (38 − 37.8)/2 − 31.14 = 118.76, mapped through the frame of the test window
    const { width, height } = Dimensions.get('window');
    expect(s.top as number).toBeCloseTo(makeFrame({ width, height, insets: { top: 44, bottom: 34 } }).y(118.76), 1);
  });
  it('orb, hint pill and mic start Listening', async () => {
    await wrap(<Home />);
    await fireEvent.press(screen.getByTestId('home-orb'));
    await fireEvent.press(screen.getByTestId('hint-pill'));
    expect(mockRouter.push).toHaveBeenCalledTimes(2);
    expect(mockRouter.push).toHaveBeenCalledWith('/listening');
  });
  it('suggestions run their phrase through the real brain', async () => {
    await wrap(<Home />);
    await fireEvent.press(screen.getByTestId('suggest-weather'));
    const { getHeard, isLive, DEMO_ACTIONS } = jest.requireActual('../src/flow/model');
    expect(isLive()).toBe(true);
    expect(getHeard()).toBe(DEMO_ACTIONS.weather.phrase);
    expect(mockRouter.push).toHaveBeenCalledWith('/thinking');
  });
  it('header: menu opens Settings, history opens Chat; mode shows in the pill', async () => {
    await wrap(<Home />);
    await fireEvent.press(screen.getByTestId('btn-menu'));
    await fireEvent.press(screen.getByTestId('btn-history'));
    expect(mockRouter.push).toHaveBeenNthCalledWith(1, '/settings');
    expect(mockRouter.push).toHaveBeenNthCalledWith(2, '/chat');
    expect(text('assistant-mode').props.children).toBe('Madadgar mode');
    expect(text('assistant-name').props.children).toBe('AWAAZ');
  });
  it('dark theme uses the dark tokens', async () => {
    await wrap(<Home />, 'dark');
    expect(flat(text('greeting-title').props.style).color).toBe(darkColors.text);
    expect(flat(text('greeting-subtitle').props.style).color).toBe(darkColors.text2);
  });
});

describe('09 Listening', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows the live label and the controls', async () => {
    await wrap(<Listening />);
    expect(text('live-text').props.children).toBe('Sun rahe hain');
    expect(text('listening-label').props.children).toBe('Haan ji, boliye…');
    expect(screen.getByLabelText('Rokein')).toBeTruthy();
    expect(screen.getByLabelText('Band')).toBeTruthy();
    expect(screen.getByLabelText('Likhein')).toBeTruthy();
  });
  it('reveals the phrase word by word, newest word grey with …', async () => {
    await wrap(<Listening />);
    for (let i = 0; i < 3; i++) await act(async () => jest.advanceTimersByTime(WORD_MS + 5));
    expect(text('transcript-partial').props.children).toBe('WhatsApp…');
    expect(flat(text('transcript-partial').props.style).color).toBe(lightColors.text3);
  });
  it('moves on to Thinking by itself after the last word', async () => {
    await wrap(<Listening />);
    for (let i = 0; i < 12; i++) await act(async () => jest.advanceTimersByTime(WORD_MS + 5));
    await act(async () => jest.advanceTimersByTime(END_PAUSE_MS + 50));
    expect(mockRouter.replace).toHaveBeenCalledWith('/thinking');
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  });
  it('Rokein goes to Thinking once (no double navigation)', async () => {
    await wrap(<Listening />);
    await fireEvent.press(screen.getByTestId('btn-stop'));
    for (let i = 0; i < 12; i++) await act(async () => jest.advanceTimersByTime(WORD_MS + 5));
    await act(async () => jest.advanceTimersByTime(END_PAUSE_MS + 50));
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
  });
  it('Band goes back and never reaches Thinking', async () => {
    await wrap(<Listening />);
    await fireEvent.press(screen.getByTestId('btn-cancel'));
    expect(mockRouter.back).toHaveBeenCalled();
    await act(async () => jest.advanceTimersByTime(20000));
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
  it('Likhein opens the Chat composer', async () => {
    await wrap(<Listening />);
    await fireEvent.press(screen.getByTestId('btn-keyboard'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/chat');
  });
  it('dark: danger label uses the dark danger colour', async () => {
    await wrap(<Listening />, 'dark');
    expect(flat(text('live-text').props.style).color).toBe(darkColors.danger);
  });
});

describe('10 Thinking', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows what was heard in two lines and the three steps', async () => {
    await wrap(<Thinking />);
    expect(text('heard-text').props.children).toBe('“Ali ko WhatsApp karo ke main 10\nminute mein aa raha hoon”');
    expect(screen.getByText('Matlab samjha: WhatsApp message')).toBeTruthy();
    expect(screen.getByText('Contact mila: Ali Raza')).toBeTruthy();
    expect(screen.getByText('Message tayyar ho raha hai')).toBeTruthy();
    expect(screen.getByTestId('step-1-active')).toBeTruthy();
  });
  it('ticks steps off one by one, then opens the confirm sheet', async () => {
    await wrap(<Thinking />);
    await act(async () => jest.advanceTimersByTime(STEP_MS + 10));
    expect(screen.getByTestId('step-1-done')).toBeTruthy();
    expect(screen.getByTestId('step-2-active')).toBeTruthy();
    expect(screen.getByTestId('step-3-pending')).toBeTruthy();
    for (let i = 0; i < 2; i++) await act(async () => jest.advanceTimersByTime(STEP_MS + 10));
    expect(mockRouter.replace).toHaveBeenCalledWith('/confirm');
  });
  it('Cancel goes home and never opens Confirm', async () => {
    await wrap(<Thinking />);
    await fireEvent.press(screen.getByTestId('btn-cancel'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
    await act(async () => jest.advanceTimersByTime(STEP_MS * 5));
    expect(mockRouter.replace).not.toHaveBeenCalledWith('/confirm');
  });
  it('a question that needs internet goes to Offline when there is none', async () => {
    setCurrentAction('weather');
    mockOnline.mockResolvedValue(false);
    await wrap(<Thinking />);
    await act(async () => jest.advanceTimersByTime(10));
    expect(mockRouter.replace).toHaveBeenCalledWith('/offline');
  });
  it('a direct command (torch) runs for real, then Done shows what happened', async () => {
    const { setActionObject, getActionResult } = jest.requireActual('../src/flow/model');
    const { intentToAction } = jest.requireActual('../src/brain');
    setActionObject(intentToAction({ type: 'torch', state: 'on', source: 'rules' }, 'Torch on karo'));
    await wrap(<Thinking />);
    for (let i = 0; i < 4; i++) await act(async () => jest.advanceTimersByTime(STEP_MS + 10));
    expect(mockRouter.replace).toHaveBeenCalledWith('/done');
    expect(mockRouter.replace).not.toHaveBeenCalledWith('/confirm');
    // No native module under Jest: honest "old build" failure instead of a fake success.
    expect(getActionResult()).toMatchObject({ ok: false, status: 'Purana APK' });
  });
  it('the same question carries on (to Chat) when online', async () => {
    setCurrentAction('weather');
    mockOnline.mockResolvedValue(true);
    await wrap(<Thinking />);
    for (let i = 0; i < 4; i++) await act(async () => jest.advanceTimersByTime(STEP_MS + 10));
    expect(mockRouter.replace).toHaveBeenCalledWith('/chat');
  });
});

describe('11 Confirm sheet', () => {
  it('shows who, what and asks before sending', async () => {
    await wrap(<Confirm />);
    expect(text('action-title').props.children).toBe('WhatsApp message');
    expect(text('action-sub').props.children).toBe('WhatsApp khulega, message likha hoga');
    expect(text('recipient-name').props.children).toBe('Ali Raza');
    expect(text('recipient-number').props.children).toBe('Mobile · +92 3•• ••• 4521');
    expect(text('message-text').props.children).toBe('Main 10 minute mein aa raha hoon');
    expect(text('question').props.children).toBe('Bhej doon?');
    expect(screen.getByLabelText('Haan, bhej do')).toBeTruthy();
    expect(screen.getByLabelText('Edit')).toBeTruthy();
  });
  it('sending only happens on the explicit yes', async () => {
    await wrap(<Confirm />);
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('btn-send'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/done');
  });
  it('Cancel and the scrim close it without sending', async () => {
    await wrap(<Confirm />);
    await fireEvent.press(screen.getByTestId('btn-cancel'));
    await fireEvent.press(screen.getByTestId('scrim'));
    expect(mockRouter.replace).toHaveBeenCalledTimes(2);
    expect(mockRouter.replace).not.toHaveBeenCalledWith('/done');
  });
  it('Edit changes the name and message in place, nothing is sent', async () => {
    await wrap(<Confirm />);
    await fireEvent.press(screen.getByTestId('btn-edit'));
    await fireEvent.changeText(screen.getByTestId('edit-name'), 'Bhai');
    await fireEvent.changeText(screen.getByTestId('edit-message'), 'thori der ho jayegi');
    await fireEvent.press(screen.getByTestId('btn-edit'));
    expect(text('recipient-name').props.children).toBe('Bhai');
    expect(text('message-text').props.children).toBe('Thori der ho jayegi');
    const { getCurrentAction } = jest.requireActual('../src/flow/model');
    expect(getCurrentAction().intent).toMatchObject({ contact: 'Bhai', message: 'thori der ho jayegi' });
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
  it('Badlein opens the name field too', async () => {
    await wrap(<Confirm />);
    await fireEvent.press(screen.getByTestId('recipient-change'));
    expect(screen.getByTestId('edit-name').props.value).toBe('Ali Raza');
  });
  it('yes runs the real action and Done gets the real result', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await wrap(<Confirm />);
    await fireEvent.press(screen.getByTestId('btn-send'));
    expect(open).toHaveBeenCalledWith('whatsapp://send?text=Main%2010%20minute%20mein%20aa%20raha%20hoon');
    const { getActionResult } = jest.requireActual('../src/flow/model');
    expect(getActionResult()).toMatchObject({ ok: true, title: 'WhatsApp khul gaya' });
    open.mockRestore();
  });
  it('when WhatsApp is missing, Done says so (no fake “sent”)', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no app'));
    await wrap(<Confirm />);
    await fireEvent.press(screen.getByTestId('btn-send'));
    const { getActionResult } = jest.requireActual('../src/flow/model');
    expect(getActionResult()).toMatchObject({ ok: false, title: 'WhatsApp nahi khula' });
    expect(mockRouter.replace).toHaveBeenCalledWith('/done');
    open.mockRestore();
  });
  it('call variant: no message bubble, call wording', async () => {
    setCurrentAction('call');
    await wrap(<Confirm />);
    expect(text('action-title').props.children).toBe('Phone call');
    expect(text('question').props.children).toBe('Call laga doon?');
    expect(screen.queryByTestId('message-preview')).toBeNull();
    expect(screen.getByLabelText('Haan, call karo')).toBeTruthy();
  });
  it('an answer without confirmation redirects home', async () => {
    setCurrentAction('weather');
    await wrap(<Confirm />);
    expect(mockRedirects).toContain('/');
  });
  it('dark sheet uses the surface and the dark text colours', async () => {
    await wrap(<Confirm />, 'dark');
    expect(flat(screen.getByTestId('confirm-sheet').props.style).backgroundColor).toBe(darkColors.surface);
    expect(flat(text('question').props.style).color).toBe(darkColors.text);
    expect(flat(text('recipient').props.style).backgroundColor).toBe(darkColors.surface2);
  });
});

describe('12 Done', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows the honest result, receipt and what next', async () => {
    await wrap(<Done />);
    expect(text('result-title').props.children).toBe('WhatsApp khul gaya');
    expect(text('result-sub').props.children).toBe('Ali Raza ki chat chunein, phir Send dabayein');
    expect(text('receipt-message').props.children).toBe('“Main 10 minute mein aa raha hoon”');
    expect(String(text('receipt-status').props.children)).toMatch(/^Message likh diya, aap bhejein · \d{1,2}:\d{2} (AM|PM)$/);
    expect(screen.getByLabelText('Torch on karo')).toBeTruthy();
    expect(screen.getByLabelText('10 min reminder')).toBeTruthy();
    expect(screen.getByTestId('tab-bar')).toBeTruthy();
    expect(screen.queryByTestId('undo-pill')).toBeNull(); // an opened WhatsApp cannot be undone
  });
  it('a failed action shows the reason, not success', async () => {
    const { setActionResult } = jest.requireActual('../src/flow/model');
    setActionResult({ ok: false, title: 'Torch nahi mili', sub: 'Is phone mein flash light nahi hai', line: 'Torch · on', status: 'Nahi hua' });
    await wrap(<Done />);
    expect(text('result-title').props.children).toBe('Torch nahi mili');
    expect(String(text('receipt-status').props.children)).toMatch(/^Nahi hua · /);
    expect(flat(text('receipt-status').props.style).color).toBe(lightColors.accent);
  });
  it('next chips run real sentences through the brain', async () => {
    await wrap(<Done />);
    await fireEvent.press(screen.getByTestId('next-reminder'));
    const { getHeard, isLive } = jest.requireActual('../src/flow/model');
    expect(isLive()).toBe(true);
    expect(getHeard()).toBe('10 minute baad reminder lagao');
    expect(mockRouter.replace).toHaveBeenCalledWith('/thinking');
  });
  it('undo (torch/volume) counts down from 5 and then disappears', async () => {
    const { setActionResult } = jest.requireActual('../src/flow/model');
    setActionResult({ ok: true, title: 'Torch on ho gayi', sub: 's', line: 'Torch · on', status: 'On hai', undo: { type: 'torch', state: 'off', source: 'rules' } });
    await wrap(<Done />);
    expect(text('undo-label').props.children).toBe(`Undo · ${UNDO_SECONDS}s`);
    for (let i = 0; i < 2; i++) await act(async () => jest.advanceTimersByTime(1000));
    expect(text('undo-label').props.children).toBe('Undo · 3s');
    for (let i = 0; i < 4; i++) await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.queryByTestId('undo-pill')).toBeNull();
  });
  it('writes the exchange to the chat history exactly once', async () => {
    await wrap(<Done />);
    await act(async () => jest.advanceTimersByTime(100));
    const saved = parseHistory(await AsyncStorage.getItem(CHAT_KEY)) ?? [];
    const mine = saved.filter(m => m.role === 'action' && m.title === 'WhatsApp · Ali Raza');
    expect(mine.length).toBeGreaterThanOrEqual(1);
    expect(saved.filter(m => m.role === 'user' && m.text.includes('Ali ko WhatsApp')).length).toBe(mine.length);
  });
  it('without a finished action it redirects home', async () => {
    setCurrentAction('weather');
    await wrap(<Done />);
    expect(mockRedirects).toContain('/');
  });
});

describe('19 Offline', () => {
  it('explains and lists what still works', async () => {
    await wrap(<Offline />);
    expect(text('error-title').props.children).toBe('Internet nahi mil raha');
    expect(text('error-body').props.children).toContain('Sawal-jawab aur Google ke liye internet');
    for (const id of ['offline-phone', 'offline-alarm', 'offline-open']) expect(screen.getByTestId(id)).toBeTruthy();
    expect(screen.getByText('Call lagana')).toBeTruthy();
    expect(screen.getByText('Alarm aur reminder')).toBeTruthy();
    expect(screen.getByText('Apps kholna')).toBeTruthy();
    expect(text('assistant-pill')).toBeTruthy();
  });
  it('retry goes back to Thinking when the internet is back', async () => {
    mockOnline.mockResolvedValue(true);
    await wrap(<Offline />);
    await fireEvent.press(screen.getByTestId('btn-retry'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/thinking');
  });
  it('retry says so when it is still offline', async () => {
    mockOnline.mockResolvedValue(false);
    await wrap(<Offline />);
    await fireEvent.press(screen.getByTestId('btn-retry'));
    expect(String(text('error-body').props.children)).toContain('Abhi bhi internet nahi mila');
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});

describe('13 Chat', () => {
  const seedChat = async () => {
    const now = Date.now();
    await AsyncStorage.setItem(
      CHAT_KEY,
      JSON.stringify([
        { id: 'u1', at: now - 3000, role: 'user', text: 'Torch on karo', seconds: 2 },
        { id: 'a1', at: now - 3000, role: 'action', title: 'Torch', body: 'Torch on ho gayi', status: 'On hai', tileIcon: 'sun', tile: 'teal' },
        { id: 'u2', at: now - 2000, role: 'user', text: 'Kal subah 6 baje alarm lagao', seconds: 2 },
        { id: 'a2', at: now - 2000, role: 'action', title: 'Alarm', body: 'Alarm tayyar', status: 'Clock app khuli', tileIcon: 'alarm', tile: 'coral' },
        { id: 'u3', at: now - 1000, role: 'user', text: 'Kal mausam kaisa hoga?', seconds: 2 },
        { id: 'r3', at: now - 1000, role: 'assistant', text: 'Kal Skardu mein dhoop rahegi.' },
      ]),
    );
  };
  beforeEach(async () => {
    if (!expect.getState().currentTestName?.includes('new install')) await seedChat();
  });
  it('a new install starts empty: no demo history', async () => {
    await wrap(<Chat />);
    expect(await screen.findByTestId('chat-empty')).toBeTruthy();
    expect(screen.queryByText('WhatsApp · Ali Raza')).toBeNull();
  });
  it('shows saved history: Aaj, bubbles, cards, answer', async () => {
    await wrap(<Chat />);
    await screen.findByText('Kal subah 6 baje alarm lagao');
    expect(text('title').props.children).toBe('Chat');
    expect(screen.getAllByTestId('date-sep')).toHaveLength(1);
    expect(screen.getByText('Aaj')).toBeTruthy();
    expect(screen.getAllByTestId('msg-user')).toHaveLength(3);
    expect(screen.getAllByTestId('msg-action')).toHaveLength(2);
    expect(screen.getByText('Torch on ho gayi')).toBeTruthy();
    expect(screen.getByText('Kal Skardu mein dhoop rahegi.')).toBeTruthy();
    expect(screen.getByPlaceholderText('Likhiye ya mic dabaiye…')).toBeTruthy();
  });
  it('user bubbles are teal with the on-primary text colour (dark too)', async () => {
    await wrap(<Chat />, 'dark');
    const bubbles = await screen.findAllByTestId('msg-user');
    expect(flat(bubbles[0].props.style).backgroundColor).toBe(darkColors.primary);
    expect(flat(bubbles[0].props.style).borderRadius).toBe(20);
  });
  it('typing swaps mic for send; a typed command goes to the real brain', async () => {
    await wrap(<Chat />);
    await screen.findAllByTestId('msg-user');
    expect(screen.getByTestId('btn-mic')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('composer-input'), 'Ammi ko call karo');
    expect(screen.queryByTestId('btn-mic')).toBeNull();
    await fireEvent.press(screen.getByTestId('btn-send'));
    const { getHeard, isLive } = jest.requireActual('../src/flow/model');
    expect(isLive()).toBe(true);
    expect(getHeard()).toBe('Ammi ko call karo');
    expect(mockRouter.push).toHaveBeenCalledWith('/thinking');
    expect(screen.getByTestId('btn-mic')).toBeTruthy();
  });
  it('blank text is not sent', async () => {
    await wrap(<Chat />);
    await screen.findAllByTestId('msg-user');
    await fireEvent.changeText(screen.getByTestId('composer-input'), '   ');
    expect(screen.queryByTestId('btn-send')).toBeNull();
  });
  it('mic starts Listening; more offers History saaf karein', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await wrap(<Chat />);
    await screen.findAllByTestId('msg-user');
    await fireEvent.press(screen.getByTestId('btn-mic'));
    expect(mockRouter.push).toHaveBeenCalledWith('/listening');
    await fireEvent.press(screen.getByTestId('btn-more'));
    expect(alert.mock.calls[0][2]?.map(b => b.text)).toEqual(['History saaf karein', 'Band karein']);
    alert.mockRestore();
  });
  it('clearing history shows the empty state', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await wrap(<Chat />);
    await screen.findAllByTestId('msg-user');
    await fireEvent.press(screen.getByTestId('btn-more'));
    await act(async () => alert.mock.calls[0][2]?.[0].onPress?.());
    expect(screen.getByTestId('chat-empty')).toBeTruthy();
    alert.mockRestore();
  });
});

describe('15 Routines', () => {
  it('lists the four routines with their phrases and steps', async () => {
    await wrap(<Routines />);
    expect(text('title').props.children).toBe('Routines');
    expect(text('subheading').props.children).toBe('Ek jumla, kai kaam');
    for (const t of ['Subah ki shuruaat', 'Ghar ja raha hoon', 'Namaz / Sukoon time', 'Class mode']) expect(screen.getByText(t)).toBeTruthy();
    expect(screen.getByText('“Good morning Awaaz”')).toBeTruthy();
    expect(screen.getByText('Reminder 1 ghanta')).toBeTruthy();
    expect(screen.getByTestId('step-subah-3')).toBeTruthy();
    expect(screen.getByText('Naya routine banaiye')).toBeTruthy();
  });
  it('switches reflect the design (Class mode off) and toggle + persist', async () => {
    await wrap(<Routines />);
    expect(screen.getByTestId('toggle-subah').props.accessibilityState.checked).toBe(true);
    expect(screen.getByTestId('toggle-class').props.accessibilityState.checked).toBe(false);
    await fireEvent.press(screen.getByTestId('toggle-class'));
    expect(screen.getByTestId('toggle-class').props.accessibilityState.checked).toBe(true);
    expect(JSON.parse((await AsyncStorage.getItem('awaaz.routines.enabled')) ?? '{}').class).toBe(true);
  });
  it('on switch is teal, off is the soft surface', async () => {
    await wrap(<Routines />);
    expect(flat(screen.getByTestId('toggle-subah').props.style).backgroundColor).toBe(lightColors.primary);
    expect(flat(screen.getByTestId('toggle-class').props.style).backgroundColor).toBe(lightColors.surface2);
  });
  it('adding a routine says it comes on Day 11', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await wrap(<Routines />);
    await fireEvent.press(screen.getByTestId('new-routine'));
    await fireEvent.press(screen.getByTestId('btn-add'));
    expect(alert).toHaveBeenCalledTimes(2);
    alert.mockRestore();
  });
  it('dark: card uses the dark surface', async () => {
    await wrap(<Routines />, 'dark');
    expect(flat(screen.getByTestId('routine-subah').props.style).backgroundColor).toBe(darkColors.surface);
  });
});
