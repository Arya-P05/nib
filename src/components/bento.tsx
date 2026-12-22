import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { Frame, Hand } from './ink';
import { inkKeys, inks, yearMetrics } from '../lib/journal';

type Metrics = ReturnType<typeof yearMetrics>;

const WEEKDAY_GLYPHS = [
  'M 5 72 L 5 79 M 5 72 L 9 77 L 12 72 L 12 79',
  'M 18 72 L 25 72 M 22 72 L 22 79',
  'M 31 72 L 34 79 L 37 74 L 40 79 L 43 72',
  'M 44 72 L 51 72 M 48 72 L 48 79',
  'M 62 72 L 56 72 L 56 79 M 56 75 L 61 75',
  'M 74 72 Q 67 70 69 75 Q 76 76 72 79 L 68 78',
  'M 87 72 Q 80 70 82 75 Q 89 76 85 79 L 81 78',
];

const WEEKDAY_NAMES_MON_FIRST = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const AVG_RATIOS = [0.78, 0.92, 0.64, 0.86, 0.72, 0.95, 0.58, 0.80];

export function Viz({ type, m }: { type: number; m: Metrics }) {
  const out: React.ReactNode[] = [];
  const dot = (x: number, y: number, r: number, c: string, key: number | string, stroke?: string) =>
    out.push(<Circle key={key} cx={x} cy={y} r={r} fill={c} stroke={stroke} strokeWidth={stroke ? 1.7 : 0} />);
  const line = (d: string, c: string, key: number | string, w = 2.5) =>
    out.push(<Path key={key} d={d} stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />);
  const max = (a: number[]) => Math.max(1, ...a);

  if (type === 0) {
    const peak = Math.max(...m.months);
    m.months.forEach((v, i) => {
      const x = 8 + i * 7.6;
      if (v === 0) {
        dot(x, 72, 1.5, '#D4D4D4', i);
      } else {
        const h = (v / max(m.months)) * 56;
        const topY = 72 - Math.max(4, h);
        const midY = (72 + topY) / 2;
        line(
          `M ${x} 72 Q ${x + 0.7} ${midY} ${x} ${topY}`,
          v === peak ? inks.marigold.color : inks.vermilion.color,
          i,
          3.7
        );
      }
    });
  }

  if (type === 1) {
    const palette = m.moods.flatMap((v, i) => Array.from({ length: v }, () => inks[inkKeys[i]].color));
    for (let i = 0; i < 30; i++) {
      dot(10 + (i % 6) * 15.7, 12 + Math.floor(i / 6) * 15, 4.3, palette.length ? palette[(i * 7) % palette.length] : '#D6D6D6', i);
    }
  }

  if (type === 2) {
    const pts = [
      [48, 40],
      [25, 25],
      [70, 20],
      [75, 54],
      [28, 61],
      [53, 68],
      [16, 44],
      [81, 35],
      [45, 15],
    ];
    if (m.themes.length) {
      for (let i = 1; i < Math.min(pts.length, m.themes.length + 2); i++) {
        line(
          `M 48 40 Q ${(48 + pts[i][0]) / 2 + 2} ${(40 + pts[i][1]) / 2} ${pts[i][0]} ${pts[i][1]}`,
          '#7EB9A7',
          'l' + i,
          1.4
        );
      }
      pts.slice(0, Math.min(9, m.themes.length + 2)).forEach(([x, y], i) =>
        dot(x, y, i === 0 ? 8 : 4.5, i % 2 ? '#7EB9A7' : inks.emerald.color, i)
      );
    } else {
      dot(48, 40, 3.5, '#D6D6D6', 'empty');
    }
  }

  if (type === 3) {
    m.months.forEach((v, i) => {
      const x = 13 + (i % 4) * 24;
      const y = 15 + Math.floor(i / 4) * 25;
      if (v > 0) {
        out.push(<Ellipse key={i} cx={x} cy={y} rx={2 + (v / max(m.months)) * 6} ry={2 + (v / max(m.months)) * 5.5} fill={inks.magenta.color} />);
      } else {
        dot(x, y, 2, '#D6D6D6', i);
      }
    });
  }

  if (type === 4) {
    [11, 19, 27, 35].forEach((r) => out.push(<Circle key={'r' + r} cx={48} cy={42} r={r} fill="none" stroke="#D6D6D6" strokeWidth={1} />));
    m.hours.slice(0, 50).forEach((h, i) => {
      const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
      const r = 12 + ((i * 7) % 23);
      dot(48 + Math.cos(a) * r, 42 + Math.sin(a) * r, 2.5, inks.marigold.color, i);
    });
  }

  if (type === 5) {
    const counts = [...m.weekdays.slice(1), m.weekdays[0]];
    const peak = Math.max(...counts);
    const winnerIdx = peak > 0 ? WEEKDAY_NAMES_MON_FIRST.indexOf(m.favourite) : -1;
    counts.forEach((v, i) => {
      const count = v ? Math.max(1, Math.round((v / max(counts)) * 7)) : 0;
      const isWinner = i === winnerIdx && v > 0;
      for (let k = 0; k < count; k++) {
        dot(9 + i * 13, 65 - k * 8, 2.7, isWinner ? inks.magenta.color : inks.violet.color, i + '-' + k);
      }
      out.push(
        <Path
          key={'t' + i}
          d={WEEKDAY_GLYPHS[i]}
          stroke={isWinner ? inks.magenta.color : inks.violet.color}
          strokeWidth={1.1}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  }

  if (type === 6) {
    for (let i = 0; i < 24; i++) {
      const filled = i < m.streak;
      const ring = m.streak > 0 && !filled && i < Math.min(24, m.streak + 3);
      dot(
        9 + (i % 6) * 15.5,
        15 + Math.floor(i / 6) * 17,
        3.5,
        filled ? inks.cobalt.color : ring ? 'none' : '#D6D6D6',
        i,
        ring ? inks.cobalt.color : undefined
      );
    }
  }

  if (type === 7) {
    const hasEntries = m.list.length > 0;
    line(
      'M 10 16 Q 28 12 48 19 Q 67 12 86 16 L 84 70 Q 66 66 48 73 Q 29 66 12 71 Z M 48 19 L 48 73',
      hasEntries ? inks.emerald.color : '#D6D6D6',
      'book',
      hasEntries ? 2.3 : 1.8
    );
    if (hasEntries) {
      for (let i = 0; i < 4; i++) {
        line(`M 18 ${28 + i * 10} Q 31 ${26 + i * 10} 40 ${29 + i * 10}`, '#26BB6E', 'a' + i, 1.6);
        line(`M 55 ${28 + i * 10} Q 67 ${30 + i * 10} 78 ${27 + i * 10}`, '#7EB9A7', 'b' + i, 1.6);
      }
    }
  }

  if (type === 8) {
    const hasAvg = m.average > 0;
    for (let i = 0; i < 8; i++) {
      const y = 12 + i * 8.5;
      const baseLen = hasAvg ? Math.round(76 * AVG_RATIOS[i]) : Math.round(52 * AVG_RATIOS[i]);
      const endX = 8 + baseLen;
      const midX = 8 + baseLen / 2;
      const color = hasAvg ? (i === 3 ? inks.marigold.color : inks.violet.color) : '#DCDCDC';
      line(`M 8 ${y} Q ${midX} ${y + 0.8} ${endX} ${y}`, color, i, 3.2);
    }
  }

  return (
    <Svg width="100%" height="100%" viewBox="0 0 96 86">
      {out}
    </Svg>
  );
}

export function BentoGrid({ m }: { m: Metrics }) {
  const { width } = useWindowDimensions();
  const tile = (width - 32 - 16) / 3;
  const labels = ['Entries', 'Moods', 'Top themes', 'Days active', 'When you write', 'Favourite day', 'Longest streak', 'Longest entry', 'Average length'];
  const values = [
    `${m.list.length} ${m.list.length === 1 ? 'entry' : 'entries'}`,
    m.dominant,
    m.themes.slice(0, 2).join(' & ') || '—',
    `${m.days} ${m.days === 1 ? 'day' : 'days'}`,
    m.when,
    m.favourite,
    `${m.streak} ${m.streak === 1 ? 'day' : 'days'}`,
    `${m.longest ? m.longest.body.trim().split(/\s+/).filter(Boolean).length : 0} words`,
    `${m.average} words`,
  ];
  const colors = [0, 1, 2, 3, 4, 5, 1, 2, 5];

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {labels.map((label, i) => {
        const ink = inks[inkKeys[colors[i]]];
        return (
          <Frame key={label} color={ink.color} seed={i + 108} style={{ width: tile, height: tile * 1.38, padding: 9 }}>
            <Hand numberOfLines={1} style={{ fontSize: 11, color: ink.soft }}>
              {label}
            </Hand>
            <Hand numberOfLines={2} style={{ fontSize: 16, color: ink.color, lineHeight: 19 }}>
              {values[i]}
            </Hand>
            <View style={{ flex: 1, marginTop: 5 }}>
              <Viz type={i} m={m} />
            </View>
          </Frame>
        );
      })}
    </View>
  );
}

