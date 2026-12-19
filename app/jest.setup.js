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
