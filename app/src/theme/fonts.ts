/**
 * Plus Jakarta Sans, bundled with the app (static instances cut from the
 * variable font in design/fonts with fonttools: 500/600/700/800).
 * Android cannot pick weights out of one variable font, so every weight is its own family name.
 */
export const fontAssets = {
  'PlusJakartaSans-Medium': require('../../assets/fonts/PlusJakartaSans-Medium.ttf'),
  'PlusJakartaSans-SemiBold': require('../../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
  'PlusJakartaSans-Bold': require('../../assets/fonts/PlusJakartaSans-Bold.ttf'),
  'PlusJakartaSans-ExtraBold': require('../../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
} as const;
