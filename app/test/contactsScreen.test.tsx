import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ContactsSettings from '../app/settings/contacts';
import { ThemeProvider } from '../src/theme/ThemeProvider';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const wrap = (scheme: 'light' | 'dark' = 'light') =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference={scheme}>
        <ContactsSettings />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
const fake = () => (global as unknown as { __contacts: { granted: boolean; data: unknown[] } }).__contacts;

beforeEach(async () => {
  await AsyncStorage.clear();
  fake().granted = true;
  fake().data = [
    { id: 'a', name: 'Mummy', phoneNumbers: [{ number: '0300 1234567' }] },
    { id: 'b', name: 'Ali Raza', phoneNumbers: [{ number: '0311 7654321' }] },
  ];
});

it.each(['light', 'dark'] as const)('syncs contacts and saves / removes a nickname (%s)', async scheme => {
  await wrap(scheme);
  expect(screen.getByTestId('contacts-screen')).toBeTruthy();
  expect(screen.getByTestId('nick-empty')).toBeTruthy();

  await fireEvent.press(screen.getByTestId('btn-sync'));
  await waitFor(() => expect(screen.getByTestId('sync-status').props.children).toBe('2 contacts sync ho gaye'));

  await fireEvent.changeText(screen.getByTestId('nick-input'), 'Ammi');
  await fireEvent.changeText(screen.getByTestId('contact-search'), 'mum');
  await fireEvent.press(await screen.findByTestId('match-a'));
  await fireEvent.press(screen.getByTestId('btn-save-nick'));
  await waitFor(() => expect(screen.getByTestId('nick-ammi')).toBeTruthy());
  expect(JSON.parse((await AsyncStorage.getItem('awaaz.contacts.nicknames')) ?? '{}')).toEqual({ ammi: 'a' });

  await fireEvent.press(screen.getByTestId('nick-remove-ammi'));
  await waitFor(() => expect(screen.getByTestId('nick-empty')).toBeTruthy());
});

it('says how to fix a denied permission', async () => {
  fake().granted = false;
  await wrap();
  await fireEvent.press(screen.getByTestId('btn-sync'));
  await waitFor(() => expect(String(screen.getByTestId('sync-status').props.children)).toContain('ijazat nahi mili'));
});

it('save stays disabled until a nickname and a contact are chosen', async () => {
  await wrap();
  expect(screen.getByTestId('btn-save-nick').props.accessibilityState.disabled).toBe(true);
});
