import React, { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { inkKeys, inks, type Ink } from '../lib/journal';
import { Hand } from './ink';
import { inkEase, useReducedMotion } from './motion';

function Choice({ ink, selected, onPress }: { ink: Ink; selected: boolean; onPress: () => void }) {
  const [motion] = useState(() => new Animated.Value(selected ? 1 : 0));
  const reduced = useReducedMotion();
  useEffect(() => {
    const a = Animated.timing(motion, {
      toValue: selected ? 1 : 0,
      duration: reduced ? 0 : 180,
      easing: inkEase,
      useNativeDriver: Platform.OS !== 'web',
    });
    a.start();
    return () => a.stop();
  }, [motion, selected, reduced]);

  return (
    <Pressable
      accessibilityLabel={inks[ink].label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={4}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minWidth: 44, minHeight: 44 }}
    >
      {selected && (
        <Animated.View style={{ opacity: motion, transform: [{ scale: motion.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}>
          <Hand style={{ fontSize: 27 }}>(</Hand>
        </Animated.View>
      )}
      <View style={{ width: 12, height: 12, borderRadius: 7, backgroundColor: inks[ink].color, marginHorizontal: 5 }} />
      {selected && (
        <Animated.View style={{ opacity: motion, transform: [{ scale: motion.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}>
          <Hand style={{ fontSize: 27 }}>)</Hand>
        </Animated.View>
      )}
    </Pressable>
  );
}

export function MoodSelector({ value, onChange }: { value: Ink; onChange: (ink: Ink) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 0, marginVertical: 14, flexWrap: 'wrap' }}>
      {inkKeys.map((k) => (
        <Choice key={k} ink={k} selected={value === k} onPress={() => onChange(k)} />
      ))}
      <Hand style={{ fontSize: 15, color: inks[value].soft, marginLeft: 4 }}>{inks[value].label}</Hand>
    </View>
  );
}

