import Svg, { Path, Rect } from 'react-native-svg';

/** Icon set from the design (24px grid, 1.8 stroke, round caps). Only the ones used so far. */
export type IconName = 'mic' | 'chat' | 'routines' | 'send' | 'edit' | 'volume' | 'phone' | 'globe' | 'check' | 'wifioff';

interface Props {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 24, color, strokeWidth = 1.8 }: Props) {
  const common = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" testID={`icon-${name}`}>
      {name === 'mic' && (
        <>
          <Rect x={9} y={2.5} width={6} height={11.5} rx={3} {...common} />
          <Path d="M5 11a7 7 0 0 0 14 0" {...common} />
          <Path d="M12 18v3.5" {...common} />
        </>
      )}
      {name === 'chat' && (
        <Path d="M4 6.5a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6.5v7.5a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5v-3.5h0A2.5 2.5 0 0 1 4 14z" {...common} />
      )}
      {name === 'routines' && (
        <>
          <Rect x={3.5} y={3.5} width={7} height={7} rx={2} {...common} />
          <Rect x={13.5} y={3.5} width={7} height={7} rx={3.5} {...common} />
          <Rect x={3.5} y={13.5} width={7} height={7} rx={3.5} {...common} />
          <Rect x={13.5} y={13.5} width={7} height={7} rx={2} {...common} />
        </>
      )}
      {name === 'send' && <Path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" {...common} />}
      {name === 'edit' && <Path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4" {...common} />}
      {name === 'volume' && <Path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" {...common} />}
      {name === 'phone' && (
        <Path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" {...common} />
      )}
      {name === 'globe' && <Path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9z" {...common} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7" {...common} />}
      {name === 'wifioff' && (
        <Path d="M3 3l18 18M8.6 16.4a5 5 0 0 1 6.5-.3M5.2 12.9a10 10 0 0 1 4.6-2.6M18.8 12.9a10 10 0 0 0-2.4-1.7M2 8.8a15 15 0 0 1 4-2.6M22 8.8a15 15 0 0 0-11.5-3.9M12 20h.01" {...common} />
      )}
    </Svg>
  );
}
