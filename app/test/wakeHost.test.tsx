import { act, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useWakeWord, wakeActiveOn, wakeBlockedText, type WakeHostOptions } from '../src/wake/useWakeWord';

const stt = (global as unknown as { __stt: any }).__stt;

function Probe(props: WakeHostOptions) {
  const s = useWakeWord(props);
  return <Text testID="state">{s.state}</Text>;
}
const fakeNative = () => ({ startListening: jest.fn(() => 'ok'), stopListening: jest.fn(() => 'ok'), isRunning: jest.fn(() => true), bringToFront: jest.fn(() => 'ok') });

beforeEach(() => {
  stt.start.mockClear();
  stt.abort.mockClear();
});

it('does nothing while the setting is off', async () => {
  const native = fakeNative();
  const { getByTestId } = await render(<Probe enabled={false} active name="Awaaz" onWake={jest.fn()} engine={stt} native={native} />);
  expect(getByTestId('state')).toHaveTextContent('idle');
  expect(stt.start).not.toHaveBeenCalled();
  expect(native.startListening).not.toHaveBeenCalled();
});

it('starts the service and the listener when on, wakes, and stops with the switch', async () => {
  const native = fakeNative();
  const onWake = jest.fn();
  const { getByTestId, rerender } = await render(<Probe enabled active name="Awaaz" onWake={onWake} engine={stt} native={native} />);
  await act(async () => {});
  expect(native.startListening).toHaveBeenCalledTimes(1);
  expect(stt.start).toHaveBeenCalled();
  expect(getByTestId('state')).toHaveTextContent('listening');
  await act(async () => stt.emit('result', { isFinal: false, results: [{ transcript: 'hey awaaz' }] }));
  expect(onWake).toHaveBeenCalledTimes(1);
  await rerender(<Probe enabled={false} active name="Awaaz" onWake={onWake} engine={stt} native={native} />);
  expect(native.stopListening).toHaveBeenCalled();
  expect(stt.abort).toHaveBeenCalled();
});

it('frees the microphone while a command screen is open', async () => {
  const native = fakeNative();
  const { rerender, getByTestId } = await render(<Probe enabled active name="Awaaz" onWake={jest.fn()} engine={stt} native={native} />);
  await act(async () => {});
  stt.abort.mockClear();
  await rerender(<Probe enabled active={false} name="Awaaz" onWake={jest.fn()} engine={stt} native={native} />);
  expect(stt.abort).toHaveBeenCalled();
  expect(getByTestId('state')).toHaveTextContent('idle');
  expect(native.stopListening).not.toHaveBeenCalled();
});

it('works without the native module (old APK, tests)', async () => {
  await render(<Probe enabled active name="Awaaz" onWake={jest.fn()} engine={stt} native={null} />);
  await act(async () => {});
  expect(stt.start).toHaveBeenCalled();
});

it('listens only on the home-style screens', () => {
  for (const p of ['/', '/chat', '/routines', '/settings']) expect(wakeActiveOn(p)).toBe(true);
  for (const p of ['/listening', '/thinking', '/confirm', '/done', '/wake-training', '/name-voice']) expect(wakeActiveOn(p)).toBe(false);
});

it('explains a blocked listener in Roman Urdu', () => {
  expect(wakeBlockedText('not-allowed')).toMatch(/Microphone/);
  expect(wakeBlockedText('service-not-allowed')).toMatch(/Google/);
  expect(wakeBlockedText(undefined)).toMatch(/nahi/);
});
