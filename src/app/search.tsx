import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Hand, IconButton } from '../components/ink';
import { MiniWave } from '../components/media';
import {
  charcoal,
  displayDate,
  formatDurationMs,
  inks,
  inkWash,
  searchJournalEntries,
  writingPaper,
  type Ink,
} from '../lib/journal';
import { useJournal } from '../lib/store';

const webNoOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as Record<string, unknown>) : undefined;

function HighlightedSnippet({
  snippet,
  matchStart,
  matchEnd,
  ink,
  quoted = false,
}: {
  snippet: string;
  matchStart: number;
  matchEnd: number;
  ink: Ink;
  quoted?: boolean;
}) {
  const open = quoted ? '“' : '';
  const close = quoted ? '”' : '';
  if (matchStart < 0 || matchEnd <= matchStart || matchEnd > snippet.length) {
    return (
      <Text numberOfLines={3} style={{ fontFamily: 'MonaSans', fontSize: 13.5, lineHeight: 20.5, color: '#707070' }}>
        {open}
        {snippet}
        {close}
      </Text>
    );
  }
  return (
    <Text numberOfLines={3} style={{ fontFamily: 'MonaSans', fontSize: 13.5, lineHeight: 20.5, color: '#707070' }}>
      {open}
      {snippet.slice(0, matchStart)}
      <Text
        style={{
          backgroundColor: inkWash(ink, 0.14),
          color: charcoal,
          borderRadius: 4,
        }}
      >
        {snippet.slice(matchStart, matchEnd)}
      </Text>
      {snippet.slice(matchEnd)}
      {close}
    </Text>
  );
}

export default function Search() {
  const [query, setQuery] = useState('');
  const { entries } = useJournal();
  const hits = searchJournalEntries(entries, query);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: writingPaper }} edges={['top', 'bottom']}>
      <View style={{ flex: 1, paddingHorizontal: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 48 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <Hand style={{ fontSize: 24 }}>Search</Hand>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#E6E6E6' }}>
          <TextInput
            autoFocus
            placeholder="Find a word, tag, or voice note…"
            placeholderTextColor="#9D9D9D"
            value={query}
            onChangeText={setQuery}
            style={[{ flex: 1, fontFamily: 'MonaSans', fontSize: 16, color: charcoal, paddingVertical: 11, paddingHorizontal: 2 }, webNoOutline]}
          />
          {query.length > 0 && <IconButton name="close" label="Clear search" size={18} color="#707070" onPress={() => setQuery('')} />}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: 10 }}>
          {hits.map((hit, idx) => {
            const e = hit.entry;
            const inkColor = inks[e.moodInk].color;
            const isVoice = hit.kind === 'voice' && Boolean(hit.voiceMemo);
            return (
              <Pressable
                key={hit.key}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/compose',
                    params: {
                      date: e.dateISO,
                      entryId: e.id,
                      ...(isVoice && hit.voiceMemo
                        ? { memoId: hit.voiceMemo.id, highlightQuery: query.trim() }
                        : {}),
                    },
                  })
                }
                style={{
                  paddingVertical: 14,
                  gap: 6,
                  borderBottomWidth: idx < hits.length - 1 ? 1 : 0,
                  borderBottomColor: '#E6E6E6',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 7.5, height: 7.5, borderRadius: 4, backgroundColor: inkColor }} />
                    <Hand numberOfLines={1} style={{ flex: 1, fontSize: 19, color: inkColor }}>
                      {e.title || 'Untitled entry'}
                    </Hand>
                  </View>
                  <Hand style={{ fontSize: 13, color: '#9D9D9D' }}>{displayDate(e.dateISO)}</Hand>
                </View>

                {isVoice && hit.voiceMemo && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -2 }}>
                    <MiniWave color={inkColor} />
                    <Hand style={{ fontSize: 12.5, color: inkColor }}>{formatDurationMs(hit.voiceMemo.durationMs)}</Hand>
                    <Hand style={{ fontSize: 12.5, color: '#9D9D9D' }}>· voice memo</Hand>
                  </View>
                )}

                {hit.snippet.length > 0 && (
                  <HighlightedSnippet
                    snippet={hit.snippet}
                    matchStart={hit.matchStart}
                    matchEnd={hit.matchEnd}
                    ink={e.moodInk}
                    quoted={isVoice}
                  />
                )}
              </Pressable>
            );
          })}
          {!hits.length && <Hand style={{ color: '#707070', marginTop: 14 }}>No entries found.</Hand>}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
