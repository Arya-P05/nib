import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  Text,
  View,
  type TextLayoutEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  charcoal,
  extractSentences,
  inks,
  inkWash,
  type HighlightRange,
  type Ink,
  type SentenceSpan,
} from '../lib/journal';
import { Hand } from './ink';
import { inkEase, useReducedMotion } from './motion';

type LineRect = { x: number; y: number; width: number; height: number };

function feltTipPath(width: number, seed: number): string {
  const w = Math.max(8, width);
  const steps = Math.max(3, Math.round(w / 46));
  const dx = w / steps;
  let d = `M 0 3.2`;
  for (let i = 0; i < steps; i++) {
    const x1 = i * dx + dx * 0.5;
    const x2 = (i + 1) * dx;
    const yMid = 3.2 + Math.sin(seed * 11.3 + i * 2.1) * 0.85;
    const yEnd = 3.2 + Math.cos(seed * 7.1 + (i + 1) * 1.7) * 0.55;
    d += ` Q ${x1.toFixed(1)} ${yMid.toFixed(1)} ${x2.toFixed(1)} ${yEnd.toFixed(1)}`;
  }
  return d;
}

function FeltTipSegment({
  rect,
  color,
  wash,
  seed,
  delayMs = 0,
}: {
  rect: LineRect;
  color: string;
  wash: string;
  seed: number;
  delayMs?: number;
}) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: reduced ? 150 : 220,
      delay: reduced ? 0 : delayMs,
      easing: inkEase,
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [color, rect.width, seed, reduced, delayMs, progress]);

  const d = useMemo(() => feltTipPath(rect.width, seed), [rect.width, seed]);
  const clipWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, rect.width + 4],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: Math.max(0, rect.x - 1),
        top: rect.y + rect.height - 6,
        width: reduced ? rect.width + 4 : clipWidth,
        height: 11,
        overflow: 'hidden',
        opacity: reduced ? progress : 1,
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 2,
          top: 1,
          height: 6,
          borderRadius: 3,
          backgroundColor: wash,
        }}
      />
      <Svg width={rect.width + 4} height={9} viewBox={`0 0 ${rect.width + 4} 9`}>
        <Path
          d={d}
          stroke={color}
          strokeOpacity={0.92}
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

export function KeepsakePopover({
  ink,
  top,
  left,
  onClear,
}: {
  ink: Ink;
  top: number;
  left: number;
  onClear: () => void;
}) {
  const reduced = useReducedMotion();
  const [anim] = useState(() => new Animated.Value(0));
  const [dim, setDim] = useState({ width: 176, height: 34 });

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: reduced ? 100 : 125,
      easing: inkEase,
      useNativeDriver: true,
    }).start();
  }, [anim, reduced]);

  const color = inks[ink].color;
  const w = Math.max(150, dim.width);
  const h = Math.max(32, dim.height);
  const caretX = Math.min(w - 28, Math.max(24, 30));
  const borderPath = `M 11 1.5 Q ${w / 2} 1 ${w - 11} 1.5 Q ${w - 1.5} 1.8 ${w - 1.5} 11 L ${w - 1.5} ${h - 11} Q ${w - 1.5} ${h - 1.5} ${w - 11} ${h - 1.5} L ${caretX + 6} ${h - 1.5} L ${caretX} ${h + 5.5} L ${caretX - 6} ${h - 1.5} L 11 ${h - 1.5} Q 1.5 ${h - 1.5} 1.5 ${h - 11} L 1.5 11 Q 1.5 1.8 11 1.5 Z`;

  return (
    <Animated.View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.abs(width - dim.width) > 2 || Math.abs(height - dim.height) > 2) {
          setDim({ width, height });
        }
      }}
      style={{
        position: 'absolute',
        top,
        left: Math.max(0, left),
        zIndex: 20,
        opacity: anim,
        transform: reduced
          ? []
          : [
              {
                scale: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.95, 1],
                }),
              },
            ],
      }}
    >
      <View
        style={{
          backgroundColor: '#FAFAFA',
          borderRadius: 10,
          paddingHorizontal: 11,
          paddingVertical: 6,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          shadowColor: '#282828',
          shadowOpacity: 0.06,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 3,
        }}
      >
        <Svg
          pointerEvents="none"
          width={w}
          height={h + 8}
          style={{ position: 'absolute', top: 0, left: 0 }}
        >
          <Path d={borderPath} fill="#FAFAFA" stroke="#D6D6D6" strokeWidth={1.45} strokeLinejoin="round" />
        </Svg>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 6.5, height: 6.5, borderRadius: 4, backgroundColor: color }} />
          <Hand style={{ fontSize: 13.5, color, lineHeight: 16 }}>Keepsake line</Hand>
        </View>
        <Hand style={{ fontSize: 13.5, color: '#9D9D9D', lineHeight: 16 }}>·</Hand>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear keepsake underline"
          hitSlop={8}
          onPress={onClear}
          style={{ paddingVertical: 1, paddingHorizontal: 2 }}
        >
          <Hand style={{ fontSize: 13.5, color: charcoal, lineHeight: 16 }}>( Clear )</Hand>
        </Pressable>
      </View>
    </Animated.View>
  );
}

export function UnderlineProse({
  body,
  ink,
  highlightRange,
  underlineMode,
  popoverVisible,
  onSelectSentence,
  onClearHighlight,
  onTogglePopover,
  onDismissPopover,
  onRequestEdit,
}: {
  body: string;
  ink: Ink;
  highlightRange: HighlightRange | null;
  underlineMode: boolean;
  popoverVisible: boolean;
  onSelectSentence: (span: SentenceSpan) => void;
  onClearHighlight: () => void;
  onTogglePopover: () => void;
  onDismissPopover: () => void;
  onRequestEdit: () => void;
}) {
  const sentences = useMemo(() => extractSentences(body), [body]);
  const paragraphs = useMemo(() => {
    const map = new Map<number, SentenceSpan[]>();
    for (const s of sentences) {
      const list = map.get(s.paragraphIndex) ?? [];
      list.push(s);
      map.set(s.paragraphIndex, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [sentences]);

  const color = inks[ink].color;
  const wash = inkWash(ink, 0.13);
  const lastTapRef = useRef<{ key: string; at: number } | null>(null);

  const isSelected = useCallback(
    (s: SentenceSpan) =>
      Boolean(
        highlightRange &&
          Math.abs(s.start - highlightRange.start) <= 1 &&
          Math.abs(s.end - highlightRange.end) <= 1
      ),
    [highlightRange]
  );

  const handleSentencePress = (s: SentenceSpan) => {
    const key = `${s.start}:${s.end}`;
    const now = Date.now();
    const isDoubleTap = lastTapRef.current?.key === key && now - lastTapRef.current.at < 320;
    lastTapRef.current = { key, at: now };

    if (isSelected(s)) {
      if (isDoubleTap) {
        onClearHighlight();
      } else {
        onTogglePopover();
      }
      return;
    }

    if (underlineMode || isDoubleTap) {
      onSelectSentence(s);
      return;
    }

    if (popoverVisible) {
      onDismissPopover();
      return;
    }

    onRequestEdit();
  };

  return (
    <View style={{ gap: 16 }}>
      {paragraphs.map(([pIdx, paraSentences]) => {
        const activeSentence = paraSentences.find((s) => isSelected(s)) ?? null;
        return (
          <ParagraphBlock
            key={pIdx}
            sentences={paraSentences}
            activeSentence={activeSentence}
            body={body}
            color={color}
            wash={wash}
            ink={ink}
            underlineMode={underlineMode}
            popoverVisible={popoverVisible && Boolean(activeSentence)}
            onPressSentence={handleSentencePress}
            onLongPressSentence={onSelectSentence}
            onClearHighlight={onClearHighlight}
          />
        );
      })}
    </View>
  );
}

function ParagraphBlock({
  sentences,
  activeSentence,
  body,
  color,
  wash,
  ink,
  underlineMode,
  popoverVisible,
  onPressSentence,
  onLongPressSentence,
  onClearHighlight,
}: {
  sentences: SentenceSpan[];
  activeSentence: SentenceSpan | null;
  body: string;
  color: string;
  wash: string;
  ink: Ink;
  underlineMode: boolean;
  popoverVisible: boolean;
  onPressSentence: (s: SentenceSpan) => void;
  onLongPressSentence: (s: SentenceSpan) => void;
  onClearHighlight: () => void;
}) {
  const containerRef = useRef<React.ComponentRef<typeof View>>(null);
  const activeSpanRef = useRef<React.ComponentRef<typeof Text>>(null);
  const [lineRects, setLineRects] = useState<LineRect[]>([]);
  const [layoutTick, setLayoutTick] = useState(0);

  // Web: measure exact wrapped line client rects for the underlined sentence span
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!activeSentence) return;
    const measure = () => {
      const box = containerRef.current as unknown as HTMLElement | null;
      const span = activeSpanRef.current as unknown as HTMLElement | null;
      if (!box || !span) return;
      const boxRect = box.getBoundingClientRect();
      let rawRects: DOMRect[] = [];
      if (typeof document !== 'undefined' && typeof document.createRange === 'function') {
        const range = document.createRange();
        range.selectNodeContents(span);
        rawRects = Array.from(range.getClientRects()).filter((r) => r.width > 2 && r.height > 2);
      } else if (typeof span.getClientRects === 'function') {
        rawRects = Array.from(span.getClientRects()).filter((r) => r.width > 2 && r.height > 2);
      }
      if (!rawRects.length) return;
      const merged: LineRect[] = [];
      for (const r of rawRects) {
        const y = r.top - boxRect.top;
        const x = r.left - boxRect.left;
        const prev = merged[merged.length - 1];
        if (prev && Math.abs(prev.y - y) < 6) {
          const right = Math.max(prev.x + prev.width, x + r.width);
          prev.x = Math.min(prev.x, x);
          prev.width = right - prev.x;
          prev.height = Math.max(prev.height, r.height);
        } else {
          merged.push({ x, y, width: r.width, height: r.height });
        }
      }
      setLineRects(merged);
    };
    const raf = requestAnimationFrame(measure);
    const timer = setTimeout(measure, 80);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [activeSentence, body, layoutTick, popoverVisible]);

  // Native: measure wrapped lines via onTextLayout
  const handleNativeTextLayout = (e: TextLayoutEvent) => {
    if (Platform.OS === 'web' || !activeSentence) return;
    const paraStart = sentences[0]?.start ?? 0;
    const relStart = activeSentence.start - paraStart;
    const relEnd = activeSentence.end - paraStart;
    let cursor = 0;
    const rects: LineRect[] = [];
    for (const line of e.nativeEvent.lines) {
      const len = line.text.length;
      const lineStart = cursor;
      const lineEnd = cursor + len;
      cursor = lineEnd;
      const overlapStart = Math.max(lineStart, relStart);
      const overlapEnd = Math.min(lineEnd, relEnd);
      if (overlapEnd > overlapStart && len > 0) {
        const startRatio = (overlapStart - lineStart) / len;
        const endRatio = (overlapEnd - lineStart) / len;
        rects.push({
          x: line.x + line.width * startRatio,
          y: line.y,
          width: Math.max(12, line.width * (endRatio - startRatio)),
          height: line.height,
        });
      }
    }
    setLineRects(rects);
  };

  const firstRect = lineRects[0];
  const needsPopoverSpace = popoverVisible && Boolean(activeSentence);

  return (
    <View
      ref={containerRef}
      onLayout={() => setLayoutTick((n) => n + 1)}
      style={{
        position: 'relative',
        marginTop: needsPopoverSpace ? 40 : 0,
      }}
    >
      {popoverVisible && activeSentence && (
        <KeepsakePopover
          ink={ink}
          top={(firstRect?.y ?? 0) - 42}
          left={firstRect?.x ?? 2}
          onClear={onClearHighlight}
        />
      )}

      {activeSentence &&
        lineRects.map((rect, idx) => (
          <FeltTipSegment
            key={`${activeSentence.start}-${activeSentence.end}-${idx}`}
            rect={rect}
            color={color}
            wash={wash}
            seed={activeSentence.start + idx * 7 + 3}
            delayMs={idx * 75}
          />
        ))}

      <Text
        onTextLayout={handleNativeTextLayout}
        style={{
          fontFamily: 'MonaSans',
          fontSize: 14.5,
          lineHeight: 24,
          color: charcoal,
        }}
      >
        {sentences.map((s, idx) => {
          const prev = sentences[idx - 1];
          const gap = prev ? body.slice(prev.end, s.start) : '';
          const selected = Boolean(activeSentence && activeSentence.start === s.start && activeSentence.end === s.end);
          return (
            <React.Fragment key={`${s.start}-${s.end}`}>
              {gap ? <Text>{gap}</Text> : null}
              <Text
                ref={selected ? activeSpanRef : undefined}
                testID={selected ? 'keepsake-underlined-sentence' : undefined}
                onPress={() => onPressSentence(s)}
                onLongPress={() => onLongPressSentence(s)}
                style={
                  underlineMode && !selected
                    ? { backgroundColor: 'rgba(40,40,40,0.03)', borderRadius: 3 }
                    : undefined
                }
              >
                {s.text}
              </Text>
            </React.Fragment>
          );
        })}
      </Text>
    </View>
  );
}
