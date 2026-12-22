import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Hand, IconButton } from '../components/ink';
import { charcoal, displayDate, inks, paper } from '../lib/journal';
import { useJournal } from '../lib/store';

const webNoOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as Record<string, unknown>) : undefined;

export default function Search() {
  const [query, setQuery] = useState('');
  const { entries } = useJournal();
  const q = query.trim().toLowerCase();
  const matches = entries.filter((e) =>
    [e.title, e.body, e.locationLabel ?? '', ...e.tags, ...e.voiceMemos.map((v) => v.transcript ?? '')]
      .join(' ')
      .toLowerCase()
      .includes(q)
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'bottom']}>
      <View style={{ flex: 1, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 48 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <Hand style={{ fontSize: 24 }}>Search</Hand>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#D6D6D6' }}>
          <TextInput
            autoFocus
            placeholder="Find a word or tag…"
            placeholderTextColor="#9D9D9D"
            value={query}
            onChangeText={setQuery}
            style={[{ flex: 1, fontFamily: 'Schoolbell', fontSize: 22, color: charcoal, paddingVertical: 10, paddingHorizontal: 4 }, webNoOutline]}
          />
          {query.length > 0 && <IconButton name="close" label="Clear search" size={18} color="#707070" onPress={() => setQuery('')} />}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: 16, gap: 18 }}>
          {matches.map((e) => (
            <Pressable
              key={e.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/compose', params: { date: e.dateISO, entryId: e.id } })}
              style={{ gap: 3 }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <Hand numberOfLines={1} style={{ flex: 1, fontSize: 21, color: inks[e.moodInk].color }}>
                  {e.title || 'Untitled entry'}
                </Hand>
                <Hand style={{ fontSize: 14, color: '#8A8A8A' }}>{displayDate(e.dateISO)}</Hand>
              </View>
              {e.body.trim().length > 0 && (
                <Text numberOfLines={2} style={{ fontFamily: 'MonaSans', fontSize: 14, lineHeight: 20, color: '#686868' }}>
                  {e.body.trim()}
                </Text>
              )}
            </Pressable>
          ))}
          {!matches.length && <Hand style={{ color: '#707070', marginTop: 8 }}>No entries found.</Hand>}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

