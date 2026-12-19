import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Icon set from the design (24px grid, 1.8 stroke, round caps). Only the ones used so far. */
export type IconName =
  | 'mic'
  | 'chat'
  | 'routines'
  | 'send'
  | 'edit'
  | 'volume'
  | 'phone'
  | 'globe'
  | 'check'
  | 'wifioff'
  | 'alarm'
  | 'shield'
  | 'lock'
  | 'back'
  | 'contacts'
  | 'access'
  | 'bell'
  | 'sparkle'
  | 'info'
  | 'refresh'
  | 'chevron'
  | 'history'
  | 'palette'
  | 'bubble'
  | 'download'
  | 'settings';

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
        <Path d="M21 16.4v2.9a1.9 1.9 0 0 1-2.1 1.9 18.8 18.8 0 0 1-8.2-2.9 18.5 18.5 0 0 1-5.7-5.7A18.8 18.8 0 0 1 2.1 4.3 1.9 1.9 0 0 1 4 2.2h2.9a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.8.7 2.7a1.9 1.9 0 0 1-.4 2L7.9 9.7a15.2 15.2 0 0 0 5.7 5.7l1.2-1.2a1.9 1.9 0 0 1 2-.4c.9.3 1.8.6 2.7.7a1.9 1.9 0 0 1 1.5 1.9z" {...common} />
      )}
      {name === 'globe' && <Path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9z" {...common} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7" {...common} />}
      {name === 'alarm' && (
        <>
          <Circle cx={12} cy={13} r={7.5} {...common} />
          <Path d="M12 9.5V13l2.5 2M4.5 4.5L2.5 6.5M19.5 4.5l2 2" {...common} />
        </>
      )}
      {name === 'shield' && <Path d="M12 21.5s7.5-3.6 7.5-9.5V5.5L12 2.5l-7.5 3V12c0 5.9 7.5 9.5 7.5 9.5zM8.8 12l2.2 2.2 4.2-4.4" {...common} />}
      {name === 'lock' && (
        <>
          <Rect x={5} y={11} width={14} height={10} rx={2.5} {...common} />
          <Path d="M8 11V7.5a4 4 0 0 1 8 0V11" {...common} />
        </>
      )}
      {name === 'back' && <Path d="M15 5l-7 7 7 7" {...common} />}
      {name === 'contacts' && (
        <>
          <Rect x={4.5} y={2.5} width={15} height={19} rx={2.5} {...common} />
          <Circle cx={12} cy={10} r={2.8} {...common} />
          <Path d="M8 17a4 4 0 0 1 8 0M2.5 7h2M2.5 12h2M2.5 17h2" {...common} />
        </>
      )}
      {name === 'access' && (
        <>
          <Circle cx={12} cy={4.5} r={1.8} {...common} />
          <Path d="M4.5 8.5l7.5 1.5 7.5-1.5M12 10v4.5l-3 6.5M12 14.5l3 6.5" {...common} />
        </>
      )}
      {name === 'bell' && <Path d="M18 9a6 6 0 0 0-12 0c0 6.5-2.5 8.5-2.5 8.5h17S18 15.5 18 9M10.3 20.5a2 2 0 0 0 3.4 0" {...common} />}
      {name === 'sparkle' && (
        <Path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" {...common} />
      )}
      {name === 'info' && (
        <>
          <Circle cx={12} cy={12} r={9} {...common} />
          <Path d="M12 11v5.5M12 7.7v.3" {...common} />
        </>
      )}
      {name === 'refresh' && <Path d="M20.5 12a8.5 8.5 0 1 1-2.5-6M20.5 3.5V8H16" {...common} />}
      {name === 'chevron' && <Path d="M9 5l7 7-7 7" {...common} />}
      {name === 'history' && <Path d="M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 3.5V8H8M12 7.5V12l3 2" {...common} />}
      {name === 'palette' && (
        <>
          <Path d="M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.1-1.6-1.1-2.7 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" {...common} />
          <Circle cx={7.5} cy={11} r={1.2} {...common} />
          <Circle cx={10} cy={7} r={1.2} {...common} />
          <Circle cx={15} cy={7.5} r={1.2} {...common} />
        </>
      )}
      {name === 'bubble' && (
        <>
          <Circle cx={12} cy={12} r={9} {...common} />
          <Circle cx={12} cy={12} r={4} {...common} />
        </>
      )}
      {name === 'download' && <Path d="M12 3.5v11.5M7 10.5l5 5 5-5M4.5 20.5h15" {...common} />}
      {name === 'settings' && (
        <>
          <Circle cx={12} cy={12} r={3} {...common} />
          <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" {...common} />
        </>
      )}
      {name === 'wifioff' && (
        <Path d="M3 3l18 18M8.6 16.4a5 5 0 0 1 6.5-.3M5.2 12.9a10 10 0 0 1 4.6-2.6M18.8 12.9a10 10 0 0 0-2.4-1.7M2 8.8a15 15 0 0 1 4-2.6M22 8.8a15 15 0 0 0-11.5-3.9M12 20h.01" {...common} />
      )}
    </Svg>
  );
}
