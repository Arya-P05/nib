import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Image, PanResponder, Pressable, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  charcoal,
  displayDate,
  formatDurationMs,
  inks,
  writingPaper,
  type Entry,
} from '../lib/journal';
import { Action, Frame, Hand } from './ink';
import { MiniWave } from './media';
import { inkEase, useReducedMotion } from './motion';

export function CalendarPeekCard({
  entry,
  direction = 0,
  onOpen,
  onDismiss,
  onStep,
}: {
  entry: Entry;
  direction?: -1 | 0 | 1;
  onOpen: () => void;
  onDismiss: () => void;
  onStep: (dir: -1 | 1) => void;
}) {
  const reduced = useReducedMotion();
  const [enterAnim] = useState(() => new Animated.Value(0));
  const [contentFade] = useState(() => new Animated.Value(1));
  const [contentNudge] = useState(() => new Animated.Value(0));
  const [dragY] = useState(() => new Animated.Value(0));
  const [dragX] = useState(() => new Animated.Value(0));



  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: reduced ? 120 : 210,
      easing: inkEase,
      useNativeDriver: true,
    }).start();
  }, [enterAnim, reduced]);

  // Crossfade + 6px lateral nudge when switching between written days
  useEffect(() => {
    if (reduced) return;
    contentFade.setValue(0.35);
    contentNudge.setValue(direction === 0 ? 0 : direction * 6);
    Animated.parallel([
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 160,
        easing: inkEase,
        useNativeDriver: true,
      }),
      Animated.timing(contentNudge, {
        toValue: 0,
        duration: 160,
        easing: inkEase,
        useNativeDriver: true,
      }),
    ]).start();
  }, [entry.id, direction, reduced, contentFade, contentNudge]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 || Math.abs(g.dy) > 10,
        onPanResponderMove: (_, g) => {
          if (Math.abs(g.dy) > Math.abs(g.dx) && g.dy > 0) {
            dragY.setValue(g.dy);
          } else if (Math.abs(g.dx) > Math.abs(g.dy)) {
            dragX.setValue(g.dx * 0.25);
          }
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > 48 || g.vy > 0.11) {
            Animated.timing(dragY, {
              toValue: 160,
              duration: 150,
              easing: inkEase,
              useNativeDriver: true,
            }).start(() => onDismiss());
            return;
          }
          if (g.dx < -40) {
            onStep(1);
          } else if (g.dx > 40) {
            onStep(-1);
          }
          Animated.parallel([
            Animated.spring(dragY, { toValue: 0, useNativeDriver: true, tension: 180, friction: 20 }),
            Animated.spring(dragX, { toValue: 0, useNativeDriver: true, tension: 180, friction: 20 }),
          ]).start();
        },
      }),
    [dragX, dragY, onDismiss, onStep]
  );

  const ink = inks[entry.moodInk];
  const firstPhoto = entry.attachments[0];
  const firstMemo = entry.voiceMemos[0];
  const excerpt = entry.body.trim();

  const slideUp = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [reduced ? 0 : 28, 0],
  });

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        top: 0,
        justifyContent: 'flex-end',
      }}
    >
      {/* Gentle bottom-only gradient scrim — calendar dots above stay 100% readable & tappable */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 240 }}>
        <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="peekScrim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#282828" stopOpacity="0" />
              <Stop offset="1" stopColor="#282828" stopOpacity="0.095" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#peekScrim)" />
        </Svg>
      </View>

      <Animated.View
        {...panResponder.panHandlers}
        style={{
          marginHorizontal: 16,
          marginBottom: 14,
          opacity: enterAnim,
          transform: [{ translateY: Animated.add(slideUp, dragY) }, { translateX: dragX }],
        }}
      >
        <View
          style={{
            backgroundColor: writingPaper,
            borderRadius: 18,
            shadowColor: '#282828',
            shadowOpacity: 0.085,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 8 },
            elevation: 6,
          }}
        >
          <Frame color={ink.color} seed={entry.dateISO.charCodeAt(entry.dateISO.length - 1)} style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 13 }}>
            {/* Top centered swipe handle */}
            <View
              style={{
                width: 34,
                height: 3.5,
                borderRadius: 999,
                backgroundColor: '#D6D6D6',
                alignSelf: 'center',
                marginBottom: 11,
              }}
            />

            <Animated.View style={{ opacity: contentFade, transform: [{ translateX: contentNudge }] }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Open journal entry" onPress={onOpen}>
                {/* Meta row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                  <Hand style={{ fontSize: 13.5, color: '#707070', lineHeight: 17 }}>{displayDate(entry.dateISO)}</Hand>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: ink.color }} />
                  <Hand style={{ fontSize: 13.5, color: ink.color, lineHeight: 17 }}>{ink.label}</Hand>
                </View>

                {/* Main row: Title + 2-line excerpt + optional mini taped polaroid */}
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Hand numberOfLines={1} style={{ fontSize: 20.5, lineHeight: 25, color: charcoal }}>
                      {entry.title || 'Untitled entry'}
                    </Hand>
                    {excerpt.length > 0 && (
                      <Text
                        numberOfLines={2}
                        style={{
                          fontFamily: 'MonaSans',
                          fontSize: 13,
                          lineHeight: 19,
                          color: '#707070',
                          marginTop: 4,
                        }}
                      >
                        {excerpt}
                      </Text>
                    )}
                  </View>

                  {firstPhoto && (
                    <View
                      style={{
                        width: 66,
                        backgroundColor: '#FAF9F6',
                        padding: 4,
                        paddingBottom: 9,
                        borderWidth: 1,
                        borderColor: 'rgba(40,40,40,0.12)',
                        borderRadius: 2,
                        transform: [{ rotate: '2deg' }],
                        shadowColor: '#282828',
                        shadowOpacity: 0.08,
                        shadowRadius: 4,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: 2,
                      }}
                    >
                      <View style={{ width: '100%', aspectRatio: 1.15, overflow: 'hidden', backgroundColor: '#EAE8E3' }}>
                        <Image source={{ uri: firstPhoto.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                      </View>
                      <View
                        style={{
                          position: 'absolute',
                          top: -4,
                          alignSelf: 'center',
                          width: 24,
                          height: 7,
                          backgroundColor: 'rgba(214,214,214,0.78)',
                        }}
                      />
                    </View>
                  )}
                </View>
              </Pressable>

              {/* Hairline + footer row */}
              <View
                style={{
                  borderTopWidth: 1,
                  borderColor: '#E6E6E6',
                  marginTop: 12,
                  paddingTop: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                {firstMemo ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <MiniWave color={ink.color} />
                    <Hand style={{ fontSize: 13.5, color: ink.color }}>{formatDurationMs(firstMemo.durationMs)}</Hand>
                  </View>
                ) : (
                  <View />
                )}
                <Action small label="Open page" onPress={onOpen} />
              </View>
            </Animated.View>
          </Frame>
        </View>
      </Animated.View>
    </View>
  );
}
