import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Button } from '../src/components/Button';
import { Chip } from '../src/components/Chip';
import { TabBar } from '../src/components/TabBar';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { lightColors } from '../src/theme/tokens';

const wrap = (ui: React.ReactElement) =>
  render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <ThemeProvider initialPreference="light">{ui}</ThemeProvider>
    </SafeAreaProvider>,
  );

describe('Button', () => {
  it.each([
    ['secondary', lightColors.surface],
    ['tonal', lightColors.primarySoft],
    ['danger', lightColors.dangerSoft],
  ] as const)('%s variant uses the design background', async (variant, bg) => {
    await wrap(<Button variant={variant} label="X" testID="b" />);
    expect(screen.getByTestId('b')).toHaveStyle({ backgroundColor: bg, height: 54, borderRadius: 18 });
  });

  it('presses, and not when disabled', async () => {
    const onPress = jest.fn();
    const { rerender } = await wrap(<Button label="Haan, bhej do" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Haan, bhej do' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await rerender(
      <SafeAreaProvider>
        <ThemeProvider initialPreference="light">
          <Button label="Haan, bhej do" onPress={onPress} disabled />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Haan, bhej do' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('Chip', () => {
  it('selected chip is teal', async () => {
    await wrap(<Chip label="Roman Urdu" selected testID="c" />);
    expect(screen.getByTestId('c')).toHaveStyle({ backgroundColor: lightColors.primary });
    expect(screen.getByTestId('c')).toBeSelected();
  });
});

describe('TabBar', () => {
  it('shows Chat · Awaaz · Routines and reports taps', async () => {
    const onTabPress = jest.fn();
    const onMicPress = jest.fn();
    await wrap(<TabBar active="awaaz" onTabPress={onTabPress} onMicPress={onMicPress} />);
    expect(screen.getByTestId('tab-awaaz')).toBeSelected();
    await fireEvent.press(screen.getByTestId('tab-chat'));
    await fireEvent.press(screen.getByTestId('tab-routines'));
    await fireEvent.press(screen.getByTestId('tab-awaaz'));
    expect(onTabPress.mock.calls).toEqual([['chat'], ['routines']]);
    expect(onMicPress).toHaveBeenCalledTimes(1);
  });
});
