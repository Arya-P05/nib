import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { FadeIn } from '../components/motion';
import { Action, Dot, Hand, Icon, IconButton, Numeral } from '../components/ink';
import { MemoCard } from '../components/media';
import { CalendarPeekCard } from '../components/peek';
import { PaperSheet } from '../components/sheet';
import { adjacentWrittenDate, charcoal, dateKey, inks, inkWash, monthDays, paper, parseDate, today, words } from '../lib/journal';
import { useJournal } from '../lib/store';
import { exportJournal } from '../lib/export';

type Period = 'd' | 'm' | 'y';

export default function Home() {
  const { entries, ready } = useJournal();
  const [selected, setSelected] = useState(today);
  const [period, setPeriod] = useState<Period>('m');
  const [menuOpen, setMenuOpen] = useState(false);
  const [peekDate, setPeekDate] = useState<string | null>(null);
  const [peekDir, setPeekDir] = useState<-1 | 0 | 1>(0);
  const { width } = useWindowDimensions();

  const date = parseDate(selected);
  const year = date.getFullYear();
  const prefix = period === 'y' ? selected.slice(0, 4) : period === 'm' ? selected.slice(0, 7) : selected;
  const visible = entries.filter((e) => e.dateISO.startsWith(prefix));
  const dayCount = new Set(visible.map((e) => e.dateISO)).size;
  const wordCount = visible.reduce((n, e) => n + words(e.body), 0);
  const { offset, days } = monthDays(date);
  const current = today();
  const hasTodayEntry = entries.some((e) => e.dateISO === current);

  const step = (n: number) => {
    const next = new Date(date);
    if (period === 'd') next.setDate(next.getDate() + n);
    else if (period === 'm') {
      next.setDate(1);
      next.setMonth(next.getMonth() + n);
    } else {
      next.setDate(1);
      next.setMonth(0);
      next.setFullYear(next.getFullYear() + n);
    }
    if (dateKey(next) <= current) setSelected(dateKey(next));
  };

  const canNext =
    period === 'd'
      ? selected < current
      : period === 'm'
        ? selected.slice(0, 7) < current.slice(0, 7)
        : selected.slice(0, 4) < current.slice(0, 4);

  const open = (day: string) => {
    const found = entries.find((e) => e.dateISO === day);
    setPeekDate(null);
    router.push({ pathname: '/compose', params: { date: day, ...(found ? { entryId: found.id } : {}) } });
  };

  const monthPrefix = selected.slice(0, 7);
  const peekEntry = period === 'm' && peekDate && peekDate.startsWith(monthPrefix) ? entries.find((e) => e.dateISO === peekDate) ?? null : null;

  const handleDotPress = (day: string, hasEntry: boolean) => {
    if (hasEntry) {
      if (peekDate && peekDate !== day) {
        setPeekDir(day > peekDate ? 1 : -1);
      } else {
        setPeekDir(0);
      }
      setPeekDate(day);
    } else {
      setPeekDate(null);
      open(day);
    }
  };

  const stepPeek = (dir: -1 | 1) => {
    if (!peekDate) return;
    const next = adjacentWrittenDate(entries, monthPrefix, peekDate, dir);
    if (next) {
      setPeekDir(dir);
      setPeekDate(next);
    }
  };

  const runExport = async (format: 'json' | 'md') => {
    setMenuOpen(false);
    try {
      await exportJournal(entries, format);
    } catch {
      Alert.alert('Export failed', 'Please try again.');
    }
  };

  const label = period === 'y' ? String(year) : period === 'm' ? selected.slice(0, 7).replace('-', '/') : selected.replaceAll('-', '/');
  const cell = (width - 80) / 7;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'bottom']}>
      <View style={{ flex: 1, paddingHorizontal: 20 }}>
        <View style={{ height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton name="bento" label="Year recap" onPress={() => router.push({ pathname: '/year', params: { year: String(year) } })} />
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <IconButton name="search" label="Search journal" onPress={() => router.push('/search')} />
            <IconButton name="more" label="More options" onPress={() => setMenuOpen(true)} />
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: period === 'y' ? 12 : Math.min(34, width * 0.085), paddingBottom: peekEntry ? 210 : 20 }}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={() => peekEntry && setPeekDate(null)} style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
              <Numeral value={dayCount} height={78} />
              <Hand style={{ fontSize: 26, color: '#9D9D9D', marginBottom: 1 }}>{dayCount === 1 ? 'day' : 'days'}</Hand>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 20 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Icon name="hash" size={16} color={inks.vermilion.color} />
                <Hand>
                  {visible.length} {visible.length === 1 ? 'entry' : 'entries'}
                </Hand>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Icon name="feather" size={16} color={inks.vermilion.color} />
                <Hand>{wordCount.toLocaleString('en-US')} words</Hand>
              </View>
            </View>
          </Pressable>

          {period === 'm' && (
            <FadeIn key={prefix}>
              <View style={{ marginTop: 32, alignItems: 'center' }}>
                <View style={{ width: cell * 7, flexDirection: 'row' }}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((s, i) => (
                    <View key={i} style={{ width: cell, alignItems: 'center' }}>
                      <Hand style={{ color: '#9D9D9D', fontSize: 17 }}>{s}</Hand>
                    </View>
                  ))}
                </View>
                <View style={{ width: cell * 7, flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
                  {Array.from({ length: offset }, (_, i) => (
                    <View key={'blank' + i} style={{ width: cell, height: cell * 1.13 }} />
                  ))}
                  {days.map((day) => {
                    const entry = entries.find((e) => e.dateISO === day);
                    const color = entry ? inks[entry.moodInk].color : day > current ? '#DCDCDC' : '#CFCFCF';
                    const isPeeking = Boolean(peekEntry && peekEntry.dateISO === day);
                    return (
                      <Pressable
                        key={day}
                        accessibilityRole="button"
                        accessibilityLabel={day + (entry ? ', journal entry' : '')}
                        disabled={day > current}
                        onPress={() => handleDotPress(day, Boolean(entry))}
                        style={{ width: cell, height: cell * 1.13, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Dot
                          color={color}
                          size={entry ? 11 : 9}
                          ring={day === current && !isPeeking}
                          selectedColor={isPeeking && entry ? inks[entry.moodInk].color : undefined}
                          selectedHalo={isPeeking && entry ? inkWash(entry.moodInk, 0.12) : undefined}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </FadeIn>
          )}

          {period === 'y' && (
            <View style={{ marginTop: 14, gap: 1 }}>
              {Array.from({ length: 12 }, (_, i) => {
                const key = `${year}-${String(i + 1).padStart(2, '0')}`;
                const isFuture = key > current.slice(0, 7);
                const monthEntries = entries.filter((e) => e.dateISO.startsWith(key));
                const count = new Set(monthEntries.map((e) => e.dateISO)).size;
                const dimmed = count === 0 || isFuture;
                const moodDots = monthEntries.slice(0, 4).map((e) => inks[e.moodInk].color);
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    disabled={isFuture}
                    onPress={() => {
                      setSelected(key + '-01');
                      setPeriod('m');
                    }}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingHorizontal: 12,
                      paddingVertical: 2,
                      minHeight: 30,
                      opacity: dimmed ? 0.42 : 1,
                    }}
                  >
                    <Hand style={{ fontSize: 17 }}>{new Date(year, i, 1).toLocaleDateString('en-US', { month: 'long' })}</Hand>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      {moodDots.length > 0 && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          {moodDots.map((c, idx) => (
                            <View key={idx} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c }} />
                          ))}
                        </View>
                      )}
                      <Hand style={{ color: '#707070', fontSize: 16 }}>
                        {count === 1 ? '1 day' : `${count} days`}
                      </Hand>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {period === 'd' && (
            <View style={{ marginTop: 28, gap: 16 }}>
              {visible.length ? (
                visible.map((e) => (
                  <View key={e.id} style={{ padding: 12, gap: 10 }}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: '/compose', params: { date: e.dateISO, entryId: e.id } })}
                      style={{ gap: 6 }}
                    >
                      <Hand style={{ color: inks[e.moodInk].color, fontSize: 23 }}>{e.title || 'Untitled entry'}</Hand>
                      {e.body.trim().length > 0 && (
                        <Text style={{ fontFamily: 'MonaSans', color: '#707070', fontSize: 15, lineHeight: 22 }} numberOfLines={3}>
                          {e.body.trim()}
                        </Text>
                      )}
                    </Pressable>
                    {e.voiceMemos.length > 0 && (
                      <View style={{ gap: 10, marginTop: 2 }}>
                        {e.voiceMemos.map((v) => (
                          <MemoCard key={v.id} memo={v} ink={e.moodInk} readOnly />
                        ))}
                      </View>
                    )}
                    {e.attachments.length > 0 && (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push({ pathname: '/compose', params: { date: e.dateISO, entryId: e.id } })}
                        style={{ gap: 12, marginTop: 2 }}
                      >
                        {e.attachments.map((a) => (
                          <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <View
                              style={{
                                width: '48%',
                                backgroundColor: '#FAF9F6',
                                padding: 6,
                                paddingBottom: 12,
                                borderWidth: 1,
                                borderColor: 'rgba(40,40,40,0.12)',
                                borderRadius: 3,
                                transform: [{ rotate: '-1.5deg' }],
                                shadowColor: '#282828',
                                shadowOpacity: 0.08,
                                shadowRadius: 6,
                                shadowOffset: { width: 0, height: 2 },
                                elevation: 2,
                              }}
                            >
                              <View style={{ width: '100%', aspectRatio: 1.2, borderRadius: 1, overflow: 'hidden', backgroundColor: '#EAE8E3' }}>
                                <Image source={{ uri: a.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                              </View>
                              <View style={{ position: 'absolute', top: -5, alignSelf: 'center', width: 38, height: 11, backgroundColor: 'rgba(214,214,214,0.72)' }} />
                            </View>
                            {a.note.trim().length > 0 && (
                              <Hand style={{ flex: 1, fontSize: 15, color: '#707070' }}>{a.note.trim()}</Hand>
                            )}
                          </View>
                        ))}
                      </Pressable>
                    )}
                    {e.tags.length > 0 && (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push({ pathname: '/compose', params: { date: e.dateISO, entryId: e.id } })}
                        style={{ alignSelf: 'flex-start' }}
                      >
                        <Hand style={{ color: inks.emerald.color, fontSize: 14 }}>{e.tags.map((t) => '#' + t).join('  ')}</Hand>
                      </Pressable>
                    )}
                  </View>
                ))
              ) : (
                <Hand style={{ textAlign: 'center', color: '#707070' }}>A quiet page. Write when you’re ready.</Hand>
              )}
            </View>
          )}
        </ScrollView>

        {!peekEntry && (
          <View
            style={{
              alignItems: 'center',
              paddingTop: 10,
              paddingBottom: 10,
              gap: 8,
              borderTopWidth: 1,
              borderTopColor: 'rgba(40,40,40,0.08)',
            }}
          >
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {(['d', 'm', 'y'] as const).map((p) => (
                <Pressable
                  key={p}
                  accessibilityRole="button"
                  accessibilityLabel={{ d: 'Day', m: 'Month', y: 'Year' }[p]}
                  accessibilityState={{ selected: period === p }}
                  onPress={() => {
                    setPeekDate(null);
                    setPeriod(p);
                  }}
                  style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Hand style={{ fontSize: period === p ? 23 : 21, color: period === p ? charcoal : '#9D9D9D' }}>{p}</Hand>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <IconButton name="back" label="Previous period" onPress={() => step(-1)} size={19} />
              <Icon name="calendar" color={inks.vermilion.color} size={17} />
              <Hand>{label}</Hand>
              <IconButton name="next" label="Next period" onPress={() => canNext && step(1)} color={canNext ? charcoal : '#D6D6D6'} size={19} />
            </View>
            <Action label={hasTodayEntry ? 'Continue writing' : 'Write today'} onPress={() => open(current)} disabled={!ready} />
          </View>
        )}
      </View>

      {peekEntry && (
        <CalendarPeekCard
          entry={peekEntry}
          direction={peekDir}
          onOpen={() => open(peekEntry.dateISO)}
          onDismiss={() => setPeekDate(null)}
          onStep={stepPeek}
        />
      )}

      <PaperSheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
        <Hand style={{ fontSize: 23, marginBottom: 2 }}>Journal</Hand>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMenuOpen(false);
            router.push({ pathname: '/year', params: { year: String(year) } });
          }}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 46,
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(40,40,40,0.07)',
          }}
        >
          <Hand style={{ fontSize: 18 }}>Year recap ({year})</Hand>
          <Icon name="spark" size={16} color={inks.violet.color} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMenuOpen(false);
            router.push({ pathname: '/share', params: { year: String(year) } });
          }}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 46,
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(40,40,40,0.07)',
          }}
        >
          <Hand style={{ fontSize: 18 }}>Share keepsake card</Hand>
          <Icon name="next" size={16} color={inks.cobalt.color} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void runExport('json')}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 46,
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(40,40,40,0.07)',
          }}
        >
          <Hand style={{ fontSize: 18 }}>Export entries (json)</Hand>
          <Icon name="download" size={16} color="#707070" />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void runExport('md')}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 46,
          }}
        >
          <Hand style={{ fontSize: 18 }}>Export entries (markdown)</Hand>
          <Icon name="download" size={16} color="#707070" />
        </Pressable>
        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <Action small label="Close" onPress={() => setMenuOpen(false)} />
        </View>
      </PaperSheet>
    </SafeAreaView>
  );
}

