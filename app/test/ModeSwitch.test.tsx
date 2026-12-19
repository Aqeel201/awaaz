import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ModeSwitch } from '../src/components/ModeSwitch';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';

function CurrentMode() {
  return <Text testID="current">{useTheme().mode}</Text>;
}

describe('ModeSwitch', () => {
  beforeEach(() => AsyncStorage.clear());

  it('shows the 4 modes with Madadgar selected by default', async () => {
    await render(
      <ThemeProvider>
        <ModeSwitch />
      </ThemeProvider>,
    );
    for (const label of ['Madadgar', 'Dost', 'Sukoon', 'Josh']) expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByTestId('mode-madadgar')).toBeSelected();
    expect(screen.getByTestId('mode-dost')).not.toBeSelected();
  });

  it('updates the theme mode when tapped (uncontrolled)', async () => {
    await render(
      <ThemeProvider>
        <ModeSwitch />
        <CurrentMode />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByTestId('mode-sukoon'));
    expect(screen.getByTestId('current')).toHaveTextContent('sukoon');
    expect(screen.getByTestId('mode-sukoon')).toBeSelected();
    expect(screen.getByTestId('mode-madadgar')).not.toBeSelected();
  });

  it('calls onChange and follows value when controlled', async () => {
    const onChange = jest.fn();
    await render(
      <ThemeProvider>
        <ModeSwitch value="josh" onChange={onChange} />
        <CurrentMode />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('mode-josh')).toBeSelected();
    await fireEvent.press(screen.getByTestId('mode-dost'));
    expect(onChange).toHaveBeenCalledWith('dost');
    expect(screen.getByTestId('current')).toHaveTextContent('madadgar');
  });
});
