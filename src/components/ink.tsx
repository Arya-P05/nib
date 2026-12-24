import React from 'react';
import { Animated, Platform, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { charcoal, inkKeys, inks } from '../lib/journal';
import { inkEase, useReducedMotion } from './motion';

export function Hand({ children, style, ...props }: React.ComponentProps<typeof Text>) {
  return (
    <Text {...props} style={[{ fontFamily: 'Schoolbell', color: charcoal, fontSize: 18 }, style]}>
      {children}
    </Text>
  );
}

const paths = {
  search: 'M 10.5 4.5 Q 16 4.2 16.5 10.2 Q 16.8 16 10.8 16.5 Q 5 16.8 4.6 10.6 Q 4.3 4.8 10.5 4.5 Z M 15.2 15.3 L 19.6 19.8',
  more: 'M 5.5 12 L 5.6 12 M 12 12 L 12.1 12 M 18.5 12 L 18.6 12',
  close: 'M 6 6 Q 12 12.4 18 18 M 18 6 Q 11.6 12 6 18',
  back: 'M 14.5 5.5 Q 10.8 9 7.8 12 Q 11 15.2 14.5 18.5',
  next: 'M 9 5.5 Q 13 9 16 12 Q 12 16 9 18.5',
  calendar: 'M 4 7 Q 12 6.5 20 7 L 19.5 19 Q 12 19.6 4.5 19 Z M 4.5 11 L 19.5 11 M 8 4 L 8 7.5 M 16 4 L 16 7.5',
  hash: 'M 9 5 L 7 19 M 16 5 L 14 19 M 4.5 9.5 L 19.5 9.5 M 4 14.5 L 19 14.5',
  feather: 'M 18 5 L 20 7 L 10 17 L 6 18 L 7 14 Z M 6 19.5 Q 12 20 18.5 19.2',
  photo: 'M 4.5 6 Q 12 5.4 19.5 6 Q 20 12 19.5 18.2 Q 12 18.8 4.5 18.2 Q 4 12 4.5 6 Z M 5.5 16.5 L 10.5 12.5 L 13.8 15 L 16.2 12.8 L 19 16 M 8 9 L 8.3 9',
  mic: 'M 9.2 7 Q 12 4.8 14.8 7 L 14.6 12.5 Q 12 14.6 9.4 12.5 Z M 6.5 11.5 Q 6.8 17 12 17 Q 17.2 17 17.5 11.5 M 12 17 L 12 20 M 9 20 L 15 20',
  spark: 'M 12 4.5 L 12 19.5 M 4.8 12 L 19.2 12 M 7.2 7.2 L 16.8 16.8 M 16.8 7.2 L 7.2 16.8',
  underlinePen: 'M 16.2 4.5 L 19.5 7.8 L 10.6 16.7 L 6.8 17.5 L 7.6 13.7 Z M 13.8 6.9 L 17.1 10.2 M 5.2 20.6 Q 11.8 19.6 18.8 20.4',
  play: 'M 7.5 5.5 L 18.5 12 L 7.5 18.5 Z',
  stop: 'M 6 6 L 18 6 L 18 18 L 6 18 Z',
  copy: 'M 9 9 L 19 9 L 19 19 L 9 19 Z M 5 15 L 5 5 L 15 5',
  download: 'M 12 4 L 12 15 M 8 11 L 12 15 L 16 11 M 5 19 Q 12 19.6 19 19',
  instagram: 'M 5 7 Q 12 5.8 19 7 Q 20 12 19 18 Q 12 19.2 5 18 Q 4 12 5 7 Z M 15 12 Q 15 15 12 15 Q 9 15 9 12 Q 9 9 12 9 Q 15 9 15 12 Z',
} as const;

export type IconName = keyof typeof paths | 'bento' | 'nib';

export function Icon({ name, size = 24, color = charcoal }: { name: IconName; size?: number; color?: string }) {
  if (name === 'bento') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <Rect
            key={n}
            x={2.5 + (n % 3) * 7}
            y={2.5 + Math.floor(n / 3) * 7}
            width={5}
            height={5}
            rx={1.1}
            fill="none"
            stroke={inks[inkKeys[[2, 3, 0, 1, 5, 4, 3, 5, 1][n]]].color}
            strokeWidth={1.75}
          />
        ))}
      </Svg>
    );
  }
  if (name === 'nib') {
    return (
      <Svg width={size} height={size} viewBox="0 0 28 28">
        <Path
          d="M 19 4 L 24 9 L 11 22 L 5 23 L 6 17 Z M 15 8 L 20 13 M 5 23 Q 11 25.5 19 23.5"
          fill="none"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={22.5} cy={22.5} r={2} fill={inks.marigold.color} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={paths[name]} fill="none" stroke={color} strokeWidth={name === 'more' ? 3.1 : 1.75} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function IconButton({
  name,
  onPress,
  label,
  color,
  size = 24,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  color?: string;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={name} color={color} size={size} />
    </Pressable>
  );
}

export function Action({
  label,
  onPress,
  small = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  small?: boolean;
  disabled?: boolean;
}) {
  const h = small ? 24 : 34;
  const w = small ? 9 : 12;
  const color = disabled ? '#B8B8B8' : charcoal;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        minWidth: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: small ? 6 : 10,
        paddingHorizontal: 8,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <Svg width={w} height={h}>
        <Path d={`M ${w - 2} 2 Q 0 ${h * 0.48} ${w - 2} ${h - 2}`} stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
      <Hand style={{ fontSize: small ? 18 : 23, color }}>{label}</Hand>
      <Svg width={w} height={h}>
        <Path d={`M 2 2 Q ${w} ${h * 0.52} 2 ${h - 2}`} stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}

const WebSafePath = React.forwardRef<Path, React.ComponentProps<typeof Path>>(function WebSafePath(
  props,
  ref,
) {
  const { collapsable: _collapsable, ...rest } = props as React.ComponentProps<typeof Path> & {
    collapsable?: boolean;
  };
  return <Path ref={ref} {...rest} />;
});

const AnimatedPath = Animated.createAnimatedComponent(Platform.OS === 'web' ? WebSafePath : Path);
const digits: Record<string, string> = {
  '0': 'M 18 4 L 30 10 L 34 32 L 28 54 L 16 60 L 5 52 L 3 28 L 8 10 Z',
  '1': 'M 7 15 L 19 4 L 18 59',
  '2': 'M 6 16 L 16 5 L 29 8 L 33 21 L 21 37 L 6 58 L 34 58',
  '3': 'M 7 8 L 23 5 L 33 14 L 27 28 L 15 31 L 31 38 L 33 52 L 20 60 L 6 54',
  '4': 'M 26 4 L 5 38 L 35 38 M 27 20 L 26 60',
  '5': 'M 32 5 L 8 6 L 6 28 L 22 26 L 33 36 L 30 52 L 18 60 L 4 53',
  '6': 'M 28 5 L 12 10 L 4 30 L 6 52 L 19 60 L 33 52 L 34 36 L 20 29 L 6 36',
  '7': 'M 5 6 L 34 6 L 23 32 L 15 60',
  '8': 'M 18 30 L 7 21 L 9 9 L 20 4 L 31 10 L 30 22 L 18 30 L 32 39 L 30 54 L 18 60 L 6 53 L 7 39 Z',
  '9': 'M 32 24 L 22 33 L 8 28 L 4 14 L 16 4 L 31 10 L 34 26 L 22 60',
};

export function Numeral({
  value,
  height = 72,
  colors = [inks.vermilion.color, inks.emerald.color],
}: {
  value: number;
  height?: number;
  colors?: string[];
}) {
  const [progress] = React.useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  React.useEffect(() => {
    progress.setValue(reduced ? 1 : 0);
    const animation = Animated.timing(progress, { toValue: 1, duration: reduced ? 0 : 650, easing: inkEase, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [value, progress, reduced]);

  const offset = progress.interpolate({ inputRange: [0, 1], outputRange: [220, 0] });
  const chars = String(value).split('');
  const width = 2 + chars.reduce((n, c) => n + (c === '1' ? 24 : 38) + 6, 0);
  const parts = chars.map((c, i) => {
    const left = 2 + chars.slice(0, i).reduce((n, d) => n + (d === '1' ? 24 : 38) + 6, 0);
    return (
      <G key={i} x={left}>
        <AnimatedPath
          d={digits[c]}
          strokeDasharray={[220, 220]}
          strokeDashoffset={offset}
          fill="none"
          stroke={colors[i % colors.length]}
          strokeWidth={4.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    );
  });
  return (
    <Svg width={(width * height) / 64} height={height} viewBox={`0 0 ${width} 64`}>
      {parts}
    </Svg>
  );
}

export function Dot({
  color,
  size = 10,
  ring = false,
  selectedColor,
  selectedHalo,
}: {
  color: string;
  size?: number;
  ring?: boolean;
  selectedColor?: string;
  selectedHalo?: string;
}) {
  return (
    <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
      {selectedColor ? (
        <Svg width={28} height={28} viewBox="0 0 28 28" style={{ position: 'absolute' }}>
          {selectedHalo && <Circle cx={14} cy={14} r={12} fill={selectedHalo} />}
          <Path
            d="M 14 2.1 Q 25.1 1.8 25.8 13.7 Q 26.2 25.2 14.4 25.8 Q 2.6 26.1 2.2 14.1 Q 1.9 2.7 14 2.1 Z"
            stroke={selectedColor}
            strokeWidth={1.85}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : ring ? (
        <Svg width={22} height={22} viewBox="0 0 22 22" style={{ position: 'absolute' }}>
          <Path d="M 11 1.8 Q 19.8 1.5 20.3 10.8 Q 20.8 19.8 11.4 20.3 Q 2.1 20.6 1.8 11.1 Q 1.6 2.2 11 1.8 Z" stroke={charcoal} strokeWidth={1.45} fill="none" />
        </Svg>
      ) : null}
      <Svg width={size} height={size} viewBox="0 0 12 12">
        <Path d="M 6 0.6 Q 11.5 0.6 11.6 5.8 Q 11.6 11.2 6.2 11.5 Q 0.4 11.6 0.5 6 Q 0.5 1.1 6 0.6 Z" fill={color} />
      </Svg>
    </View>
  );
}

export function Frame({
  children,
  color,
  seed = 1,
  style,
}: {
  children: React.ReactNode;
  color: string;
  seed?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [dim, setDim] = React.useState({ width: 0, height: 0 });
  const { width: w, height: h } = dim;
  const r = Math.min(16, Math.min(w, h) * 0.14);
  const j = (n: number) => Math.sin(seed * 17 + n * 13) * 1.15;
  const d = `M ${r + j(1)} 2 Q ${w / 2} ${2 + j(2)} ${w - r} 2 Q ${w - 2} 2 ${w - 2} ${r} Q ${w - 2 + j(3)} ${h / 2} ${w - 2} ${h - r} Q ${w - 2} ${h - 2} ${w - r} ${h - 2} Q ${w / 2} ${h - 2 + j(4)} ${r} ${h - 2} Q 2 ${h - 2} 2 ${h - r} Q ${2 + j(5)} ${h / 2} 2 ${r} Q 2 2 ${r + j(1)} 2 Z`;
  return (
    <View style={style} onLayout={(e) => setDim(e.nativeEvent.layout)}>
      {w > 0 && h > 0 && (
        <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Path d={d} stroke={color} strokeWidth={1.75} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      )}
      {children}
    </View>
  );
}

