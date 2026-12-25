/* global jest */
// Test environment setup: native modules that cannot run under Node are mocked here.

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// Skia draws with native code. In tests every Skia component becomes a plain host
// element (so we can assert what the Orb draws) and Skia.PathBuilder is a recorder.
jest.mock('@shopify/react-native-skia', () => {
  const React = require('react');
  const host = name => {
    const C = ({ children, ...props }) => React.createElement(`Skia${name}`, props, children);
    C.displayName = `Skia${name}`;
    return C;
  };
  const makeBuilder = () => {
    const ops = [];
    const b = {
      moveTo: (...a) => (ops.push(['M', ...a]), b),
      lineTo: (...a) => (ops.push(['L', ...a]), b),
      addCircle: (...a) => (ops.push(['C', ...a]), b),
      build: () => ({ ops: ops.slice() }),
      detach: () => ({ ops: ops.splice(0) }),
    };
    return b;
  };
  return {
    Canvas: host('Canvas'),
    Circle: host('Circle'),
    Group: host('Group'),
    Path: host('Path'),
    DashPathEffect: host('DashPathEffect'),
    LinearGradient: host('LinearGradient'),
    RadialGradient: host('RadialGradient'),
    TwoPointConicalGradient: host('TwoPointConicalGradient'),
    vec: (x = 0, y = 0) => ({ x, y }),
    Skia: { PathBuilder: { Make: makeBuilder } },
  };
});

// Android SpeechRecognizer (expo-speech-recognition): a fake engine tests can drive with
// global.__stt.emit('result', {...}). start/stop/abort are jest.fn()s.
jest.mock('expo-speech-recognition', () => {
  const listeners = {};
  const engine = {
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    isRecognitionAvailable: jest.fn(() => true),
    getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
    requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
    addListener: jest.fn((name, cb) => {
      (listeners[name] = listeners[name] || new Set()).add(cb);
      return { remove: () => listeners[name].delete(cb) };
    }),
    emit: (name, payload) => [...(listeners[name] || [])].forEach(cb => cb(payload)),
    listenerCount: name => (listeners[name] ? listeners[name].size : 0),
  };
  global.__stt = engine;
  return { ExpoSpeechRecognitionModule: engine, useSpeechRecognitionEvent: jest.fn() };
});

// Android TTS (expo-speech).
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(async () => undefined),
  getAvailableVoicesAsync: jest.fn(async () => []),
  isSpeakingAsync: jest.fn(async () => false),
}));

// expo-contacts: a fake phone book tests can set with global.__contacts = { granted, data }.
jest.mock('expo-contacts', () => {
  const state = (global.__contacts = { granted: true, data: [] });
  return {
    Fields: { PhoneNumbers: 'phoneNumbers', Name: 'name' },
    getPermissionsAsync: jest.fn(async () => ({ granted: state.granted })),
    requestPermissionsAsync: jest.fn(async () => ({ granted: state.granted })),
    getContactsAsync: jest.fn(async () => ({ data: state.data })),
  };
});
