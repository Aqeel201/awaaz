import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DESIGN, makeFrame, type Frame } from './designFrame';

/** Design frame for the current window (see designFrame.ts). */
export function useDesignFrame(): Frame {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Edge-to-edge Android: when no inset is reported, assume the design's bars.
  const top = insets.top || DESIGN.statusBar;
  const bottom = insets.bottom || DESIGN.gestureBar;
  return makeFrame({ width: width || DESIGN.width, height: height || DESIGN.height, insets: { top, bottom } });
}
