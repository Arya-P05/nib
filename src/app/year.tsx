import React from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Action, Hand, IconButton } from '../components/ink';
import { paper, today, yearMetrics } from '../lib/journal';
import { useJournal } from '../lib/store';
import { BentoGrid } from '../components/bento';

export default function Year() {
  const { year: raw } = useLocalSearchParams<{ year?: string }>();
  const year = Number(raw) || new Date().getFullYear();
  const { entries } = useJournal();
  const m = yearMetrics(entries, year);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'bottom']}>
      <View style={{ alignItems: 'flex-end', paddingHorizontal: 16 }}>
        <IconButton name="close" label="Close recap" onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}>
        <Hand style={{ fontSize: 30, textAlign: 'center', marginBottom: 18 }}>Your {year}, collected.</Hand>
        <BentoGrid m={m} />
      </ScrollView>
      <View style={{ alignItems: 'center', paddingVertical: 12 }}>
        {m.list.length > 0 ? (
          <Action label="Share recap" onPress={() => router.push({ pathname: '/share', params: { year: String(year) } })} />
        ) : (
          <Action label="Write your first entry" onPress={() => router.push({ pathname: '/compose', params: { date: today() } })} />
        )}
      </View>
    </SafeAreaView>
  );
}

