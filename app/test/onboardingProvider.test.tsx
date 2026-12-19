import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ONBOARDING_KEYS } from '../src/onboarding/model';
import { OnboardingProvider, useOnboarding, type Onboarding } from '../src/onboarding/OnboardingProvider';

let api: Onboarding;
function Probe() {
  api = useOnboarding();
  return <Text testID="probe">{`${api.ready}|${api.done}|${api.name}|${api.voice}|${api.wakeTrained}`}</Text>;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('starts with defaults when nothing is saved', async () => {
  await render(
    <OnboardingProvider>
      <Probe />
    </OnboardingProvider>,
  );
  await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('true|false|Awaaz|zara|false'));
});

it('reads saved values', async () => {
  await AsyncStorage.multiSet([
    [ONBOARDING_KEYS.done, '1'],
    [ONBOARDING_KEYS.name, 'Jugnu'],
    [ONBOARDING_KEYS.voice, 'hamza'],
    [ONBOARDING_KEYS.wakeTrained, '1'],
  ]);
  await render(
    <OnboardingProvider>
      <Probe />
    </OnboardingProvider>,
  );
  await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('true|true|Jugnu|hamza|true'));
});

it('ignores bad saved values', async () => {
  await AsyncStorage.multiSet([
    [ONBOARDING_KEYS.name, 'x'],
    [ONBOARDING_KEYS.voice, 'robot'],
  ]);
  await render(
    <OnboardingProvider>
      <Probe />
    </OnboardingProvider>,
  );
  await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('true|false|Awaaz|zara|false'));
});

it('saves name, voice, training and completion', async () => {
  await render(
    <OnboardingProvider>
      <Probe />
    </OnboardingProvider>,
  );
  await waitFor(() => expect(api.ready).toBe(true));
  await act(async () => {
    api.setName('Saathi');
    api.setVoice('noor');
    api.setWakeTrained(true);
    api.complete();
  });
  expect(await AsyncStorage.getItem(ONBOARDING_KEYS.name)).toBe('Saathi');
  expect(await AsyncStorage.getItem(ONBOARDING_KEYS.voice)).toBe('noor');
  expect(await AsyncStorage.getItem(ONBOARDING_KEYS.wakeTrained)).toBe('1');
  expect(await AsyncStorage.getItem(ONBOARDING_KEYS.done)).toBe('1');
  expect(screen.getByTestId('probe')).toHaveTextContent('true|true|Saathi|noor|true');
});

it('throws outside the provider', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  await expect(async () => render(<Probe />)).rejects.toThrow(/OnboardingProvider/);
  spy.mockRestore();
});
