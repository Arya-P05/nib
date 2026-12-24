import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputContentSizeChangeEvent,
  type TextInputSelectionChangeEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Action, Hand, Icon, IconButton, type IconName } from '../components/ink';
import { MoodSelector } from '../components/mood';
import { keepPhoto, MemoCard, Recorder } from '../components/media';
import { PaperSheet, useKeyboardHeight } from '../components/sheet';
import { UnderlineProse } from '../components/underline';
import {
  charcoal,
  displayDate,
  id,
  inks,
  newEntry,
  resolveHighlightRange,
  today,
  updateHighlightOnBodyEdit,
  writingPaper,
  type Entry,
  type SentenceSpan,
} from '../lib/journal';
import { useJournal } from '../lib/store';

const webNoOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as Record<string, unknown>) : undefined;

function entryHasContent(e: Entry) {
  return Boolean(
    e.title.trim() ||
      e.body.trim() ||
      e.voiceMemos.length ||
      e.attachments.length ||
      e.tags.length ||
      (e.locationLabel?.trim() ?? '') ||
      (e.highlightQuote?.trim() ?? '')
  );
}

function entrySnapshot(e: Entry) {
  return JSON.stringify({
    moodInk: e.moodInk,
    title: e.title,
    body: e.body,
    tags: e.tags,
    locationLabel: e.locationLabel ?? '',
    highlightQuote: e.highlightQuote ?? '',
    highlightRange: e.highlightRange ?? null,
    voiceMemos: e.voiceMemos,
    attachments: e.attachments,
  });
}

export default function ComposeRoute() {
  const params = useLocalSearchParams<{ date?: string; entryId?: string; memoId?: string; highlightQuery?: string }>();
  const { entries, ready } = useJournal();
  if (!ready) return null;
  const existing = entries.find((e) => e.id === params.entryId);
  const initial = existing ?? newEntry(/^\d{4}-\d{2}-\d{2}$/.test(params.date ?? '') ? params.date! : today());
  return (
    <Composer
      key={params.entryId ?? params.date ?? 'today'}
      initial={initial}
      initiallyPersisted={Boolean(existing)}
      initialMemoId={params.memoId}
      initialHighlightQuery={params.highlightQuery}
    />
  );
}

type Panel = 'record' | 'tags' | 'location' | 'menu' | 'confirmDelete' | null;

function Composer({
  initial,
  initiallyPersisted,
  initialMemoId,
  initialHighlightQuery,
}: {
  initial: Entry;
  initiallyPersisted: boolean;
  initialMemoId?: string;
  initialHighlightQuery?: string;
}) {
  const { save, remove } = useJournal();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();

  const [entry, setEntry] = useState(initial);
  const [panel, setPanel] = useState<Panel>(null);
  const [field, setField] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [bodyHeight, setBodyHeight] = useState(140);
  const [underlineMode, setUnderlineMode] = useState(false);
  const [popoverVisible, setPopoverVisible] = useState(false);
  const [editingBody, setEditingBody] = useState(!initial.highlightQuote);

  const persistedRef = useRef(initiallyPersisted);
  const lastSavedSnapRef = useRef(entrySnapshot(initial));
  const entryRef = useRef(entry);
  const panelRef = useRef(panel);
  useEffect(() => {
    entryRef.current = entry;
  }, [entry]);
  useEffect(() => {
    panelRef.current = panel;
  }, [panel]);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const bodyInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const bodyTopYRef = useRef(180);
  const scrollYRef = useRef(0);
  const scrollViewHeightRef = useRef(500);
  const bodyWidthRef = useRef(345);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ink = inks[entry.moodInk];
  const patch = (value: Partial<Entry>) => setEntry((e) => ({ ...e, ...value }));

  const resolvedHighlight = useMemo(() => resolveHighlightRange(entry), [entry]);
  const showUnderlineCanvas = !editingBody && entry.body.trim().length > 0 && (underlineMode || Boolean(resolvedHighlight));

  const persistIfNeeded = useCallback(
    async (target: Entry) => {
      const snap = entrySnapshot(target);
      if (snap === lastSavedSnapRef.current) return;
      if (entryHasContent(target)) {
        await save(target);
        persistedRef.current = true;
        lastSavedSnapRef.current = snap;
        setSavedNotice(true);
        if (savedHideTimerRef.current) clearTimeout(savedHideTimerRef.current);
        savedHideTimerRef.current = setTimeout(() => setSavedNotice(false), 2400);
      } else if (persistedRef.current) {
        await remove(target.id);
        persistedRef.current = false;
        lastSavedSnapRef.current = snap;
      }
    },
    [save, remove]
  );

  // 600ms debounced autosave
  useEffect(() => {
    const snap = entrySnapshot(entry);
    if (snap === lastSavedSnapRef.current) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void persistIfNeeded(entryRef.current).catch(() => {});
    }, 600);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [entry, persistIfNeeded]);

  // Flush on AppState background/inactive
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        void persistIfNeeded(entryRef.current).catch(() => {});
      }
    });
    return () => {
      sub.remove();
      if (savedHideTimerRef.current) clearTimeout(savedHideTimerRef.current);
    };
  }, [persistIfNeeded]);

  const finish = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    try {
      const current = entryRef.current;
      if (entryHasContent(current)) {
        if (entrySnapshot(current) !== lastSavedSnapRef.current || !persistedRef.current) {
          await save(current);
          persistedRef.current = true;
          lastSavedSnapRef.current = entrySnapshot(current);
        }
      } else if (persistedRef.current) {
        await remove(current.id);
        persistedRef.current = false;
      }
      router.back();
    } catch {
      Alert.alert('Could not save', 'Your page is still open. Please try again.');
      setSaving(false);
    }
  }, [saving, save, remove]);

  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  // Register hardware back listener once
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (panelRef.current) {
        setPanel(null);
        return true;
      }
      void finishRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const scrollCaretIntoView = useCallback((caretOffsetY: number) => {
    const visibleHeight = scrollViewHeightRef.current;
    if (!visibleHeight) return;
    const caretAbsY = bodyTopYRef.current + caretOffsetY;
    const clearance = 48;
    const bottomEdge = scrollYRef.current + visibleHeight - clearance;
    if (caretAbsY > bottomEdge) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, caretAbsY - visibleHeight + clearance + 24),
        animated: true,
      });
    } else if (caretAbsY < scrollYRef.current + 24) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, caretAbsY - 32),
        animated: true,
      });
    }
  }, []);

  const handleBodyContentSizeChange = useCallback((e: TextInputContentSizeChangeEvent) => {
    const nextH = Math.max(140, Math.ceil(e.nativeEvent.contentSize.height) + 12);
    setBodyHeight((prev) => (Math.abs(prev - nextH) > 2 ? nextH : prev));
  }, []);

  const handleBodySelectionChange = useCallback(
    (e: TextInputSelectionChangeEvent) => {
      const pos = e.nativeEvent.selection.end;
      const before = entryRef.current.body.slice(0, pos);
      const charsPerLine = Math.max(24, Math.floor(bodyWidthRef.current / 7.8));
      const visualLines = before.split('\n').reduce((sum, seg) => sum + Math.max(1, Math.ceil((seg.length || 1) / charsPerLine)), 0);
      const caretOffsetY = visualLines * 24;
      scrollCaretIntoView(caretOffsetY);
    },
    [scrollCaretIntoView]
  );

  // Web auto-grow sync when body text changes programmatically or via typing
  useEffect(() => {
    if (Platform.OS !== 'web' || showUnderlineCanvas) return;
    const node = bodyInputRef.current as unknown as HTMLTextAreaElement | null;
    if (node && typeof node.scrollHeight === 'number') {
      node.style.height = 'auto';
      const nextH = Math.max(140, node.scrollHeight + 8);
      node.style.height = `${nextH}px`;
      setBodyHeight(nextH);
    }
  }, [entry.body, showUnderlineCanvas]);

  const handleBodyChange = (nextBody: string) => {
    setEntry((prev) => {
      const currentRange = resolveHighlightRange(prev);
      if (!currentRange) return { ...prev, body: nextBody };
      const tracked = updateHighlightOnBodyEdit(prev.body, nextBody, {
        start: currentRange.start,
        end: currentRange.end,
      });
      return {
        ...prev,
        body: nextBody,
        highlightQuote: tracked.highlightQuote,
        highlightRange: tracked.highlightRange,
      };
    });
  };

  const handleSelectSentence = (span: SentenceSpan) => {
    patch({
      highlightQuote: span.text,
      highlightRange: { start: span.start, end: span.end },
    });
    setPopoverVisible(true);
    setUnderlineMode(false);
    setEditingBody(false);
  };

  const handleClearHighlight = () => {
    patch({ highlightQuote: undefined, highlightRange: undefined });
    setPopoverVisible(false);
    setUnderlineMode(false);
  };

  const handleRequestEdit = () => {
    setPopoverVisible(false);
    setUnderlineMode(false);
    setEditingBody(true);
    requestAnimationFrame(() => bodyInputRef.current?.focus());
  };

  function openPanel(p: Panel) {
    setField(p === 'tags' ? entry.tags.join(', ') : p === 'location' ? entry.locationLabel ?? '' : '');
    setPanel(p);
  }

  const scrollToMedia = useCallback(() => {
    requestAnimationFrame(() => {
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 120);
    });
  }, []);

  useEffect(() => {
    if (initialMemoId) {
      scrollToMedia();
    }
  }, [initialMemoId, scrollToMedia]);

  async function photo() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) return;
      const uri = await keepPhoto(asset.uri);
      setEntry((e) => ({ ...e, attachments: [...e.attachments, { id: id(), uri, note: '', tags: [] }] }));
      scrollToMedia();
    } catch {
      Alert.alert('Photo could not be added', 'Please try again.');
    }
  }

  function applyField() {
    if (panel === 'tags') {
      patch({
        tags: [
          ...new Set(
            field
              .split(/[,\s]+/)
              .map((t) => t.replace(/^#/, '').trim())
              .filter(Boolean)
          ),
        ],
      });
    }
    if (panel === 'location') patch({ locationLabel: field.trim() });
    setPanel(null);
  }

  async function confirmDelete() {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    try {
      if (persistedRef.current) {
        await remove(entry.id);
        persistedRef.current = false;
      }
      setPanel(null);
      router.back();
    } catch {
      Alert.alert('Could not delete', 'Please try again.');
    }
  }

  const previewTags =
    panel === 'tags'
      ? [
          ...new Set(
            field
              .split(/[,\s]+/)
              .map((t) => t.replace(/^#/, '').trim())
              .filter(Boolean)
          ),
        ]
      : [];

  const runTool = (name: IconName) => {
    if (name === 'photo') void photo();
    else if (name === 'mic') openPanel('record');
    else if (name === 'hash') openPanel('tags');
    else if (name === 'underlinePen') {
      if (!entry.body.trim()) return;
      bodyInputRef.current?.blur();
      setEditingBody(false);
      setUnderlineMode((prev) => {
        const next = !prev;
        if (!next) setPopoverVisible(false);
        return next;
      });
    }
  };
  const tools: { name: IconName; label: string }[] = [
    { name: 'photo', label: 'Add photo' },
    { name: 'mic', label: 'Record voice memo' },
    { name: 'hash', label: 'Edit tags' },
    { name: 'underlinePen', label: 'Underline keepsake line' },
  ];

  const underlineActive = underlineMode || Boolean(resolvedHighlight);
  const keyboardOpen = keyboardHeight > 0;
  const webKeyboardLift = Platform.OS === 'web' ? keyboardHeight : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: writingPaper }} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1, paddingBottom: webKeyboardLift }}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={{ height: 52, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton name="back" label="Back and save" onPress={() => void finish()} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 72, right: 112, alignItems: 'center' }}>
            <Hand style={{ fontSize: 20 }}>{displayDate(entry.dateISO)}</Hand>
            {savedNotice && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: -2 }}>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: inks.emerald.color }} />
                <Hand style={{ fontSize: 11, color: inks.emerald.color }}>saved</Hand>
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <IconButton name="more" label="Entry options" size={20} onPress={() => setPanel('menu')} />
            <Action small label="Done" disabled={saving} onPress={() => void finish()} />
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={(e) => {
            scrollYRef.current = e.nativeEvent.contentOffset.y;
          }}
          onLayout={(e) => {
            scrollViewHeightRef.current = e.nativeEvent.layout.height;
          }}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: keyboardOpen ? 96 : 48 }}
        >
          <View>
            <MoodSelector value={entry.moodInk} onChange={(moodInk) => patch({ moodInk })} />
            <TextInput
              multiline
              submitBehavior="blurAndSubmit"
              returnKeyType="next"
              onSubmitEditing={() => {
                setEditingBody(true);
                requestAnimationFrame(() => bodyInputRef.current?.focus());
              }}
              value={entry.title}
              onChangeText={(title) => patch({ title: title.replace(/\n/g, ' ') })}
              placeholder="A title for today"
              placeholderTextColor="#9D9D9D"
              style={[
                {
                  fontFamily: 'Schoolbell',
                  fontSize: 28,
                  lineHeight: 34,
                  color: charcoal,
                  padding: 0,
                  marginTop: 6,
                },
                webNoOutline,
              ]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit location"
              onPress={() => openPanel('location')}
              style={{ alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 12 }}
            >
              <Hand style={{ fontSize: 14, color: '#9D9D9D' }}>
                {new Date(entry.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}
                {entry.locationLabel ? '  ·  ' + entry.locationLabel : '  ·  add location'}
              </Hand>
            </Pressable>

            <View
              onLayout={(e) => {
                bodyTopYRef.current = e.nativeEvent.layout.y;
                bodyWidthRef.current = e.nativeEvent.layout.width;
              }}
            >
              {showUnderlineCanvas ? (
                <UnderlineProse
                  body={entry.body}
                  ink={entry.moodInk}
                  highlightRange={resolvedHighlight ? { start: resolvedHighlight.start, end: resolvedHighlight.end } : null}
                  underlineMode={underlineMode}
                  popoverVisible={popoverVisible}
                  onSelectSentence={handleSelectSentence}
                  onClearHighlight={handleClearHighlight}
                  onTogglePopover={() => setPopoverVisible((v) => !v)}
                  onDismissPopover={() => setPopoverVisible(false)}
                  onRequestEdit={handleRequestEdit}
                />
              ) : (
                <TextInput
                  ref={bodyInputRef}
                  multiline
                  scrollEnabled={false}
                  value={entry.body}
                  onChangeText={handleBodyChange}
                  onBlur={() => {
                    if (resolvedHighlight) setEditingBody(false);
                  }}
                  onContentSizeChange={handleBodyContentSizeChange}
                  onSelectionChange={handleBodySelectionChange}
                  placeholder="Begin anywhere…"
                  placeholderTextColor="#9D9D9D"
                  textAlignVertical="top"
                  style={[
                    {
                      fontFamily: 'MonaSans',
                      fontSize: 14.5,
                      lineHeight: 24,
                      color: charcoal,
                      minHeight: Math.max(140, bodyHeight),
                      padding: 0,
                    },
                    webNoOutline,
                  ]}
                />
              )}
            </View>

            <View style={{ gap: 16, marginTop: 18 }}>
              {entry.voiceMemos.map((v) => (
                <MemoCard
                  key={v.id}
                  memo={v}
                  ink={entry.moodInk}
                  initialExpanded={v.id === initialMemoId}
                  highlightQuery={v.id === initialMemoId ? initialHighlightQuery : undefined}
                  onChange={(next) => setEntry((e) => ({ ...e, voiceMemos: e.voiceMemos.map((m) => (m.id === v.id ? next : m)) }))}
                  onRemove={() => setEntry((e) => ({ ...e, voiceMemos: e.voiceMemos.filter((m) => m.id !== v.id) }))}
                />
              ))}
              {entry.attachments.map((a) => (
                <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <View
                    style={{
                      width: '54%',
                      backgroundColor: '#FAF9F6',
                      padding: 8,
                      paddingBottom: 14,
                      borderWidth: 1,
                      borderColor: 'rgba(40,40,40,0.12)',
                      borderRadius: 3,
                      transform: [{ rotate: '-1.5deg' }],
                      shadowColor: '#282828',
                      shadowOpacity: 0.1,
                      shadowRadius: 8,
                      shadowOffset: { width: 0, height: 3 },
                      elevation: 3,
                    }}
                  >
                    <View style={{ width: '100%', aspectRatio: 1.2, borderRadius: 1, overflow: 'hidden', backgroundColor: '#EAE8E3' }}>
                      <Image source={{ uri: a.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                    </View>
                    <View style={{ position: 'absolute', top: -6, alignSelf: 'center', width: 46, height: 13, backgroundColor: 'rgba(214,214,214,0.72)' }} />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove photo"
                      hitSlop={12}
                      onPress={() => setEntry((e) => ({ ...e, attachments: e.attachments.filter((x) => x.id !== a.id) }))}
                      style={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: 'rgba(250,249,246,0.88)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name="close" size={12} color="#707070" />
                    </Pressable>
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextInput
                      multiline
                      value={a.note}
                      placeholder="Margin note"
                      placeholderTextColor="#9D9D9D"
                      onChangeText={(note) => setEntry((e) => ({ ...e, attachments: e.attachments.map((x) => (x.id === a.id ? { ...x, note } : x)) }))}
                      style={[{ fontFamily: 'Schoolbell', fontSize: 16, color: '#707070' }, webNoOutline]}
                    />
                  </View>
                </View>
              ))}
              {!!entry.tags.length && (
                <Pressable accessibilityRole="button" onPress={() => openPanel('tags')} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
                  <Hand style={{ color: inks.emerald.color, fontSize: 16 }}>{entry.tags.map((t) => '#' + t).join('  ')}</Hand>
                </Pressable>
              )}
            </View>
          </View>
        </ScrollView>

        <View
          style={{
            borderTopWidth: 1,
            borderColor: 'rgba(40,40,40,0.08)',
            backgroundColor: writingPaper,
            flexDirection: 'row',
            justifyContent: 'space-around',
            paddingTop: 4,
            paddingBottom: keyboardOpen ? 4 : Math.max(insets.bottom, 6),
          }}
        >
          {tools.map((t) => {
            const isMicActive = t.name === 'mic' && entry.voiceMemos.length > 0;
            const isUnderlineActive = t.name === 'underlinePen' && underlineActive;
            const iconColor = isUnderlineActive ? ink.color : charcoal;
            return (
              <View key={t.name} style={{ alignItems: 'center', justifyContent: 'center' }}>
                <IconButton name={t.name} label={t.label} onPress={() => runTool(t.name)} color={iconColor} />
                {(isMicActive || isUnderlineActive) && (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      bottom: 4,
                      width: 4.5,
                      height: 4.5,
                      borderRadius: 3,
                      backgroundColor: ink.color,
                    }}
                  />
                )}
              </View>
            );
          })}
        </View>
      </KeyboardAvoidingView>

      <PaperSheet visible={panel !== null} dismissible={panel !== 'record'} onClose={() => setPanel(null)}>
        {panel === 'record' ? (
          <Recorder
            onCancel={() => setPanel(null)}
            onAdd={(v) => {
              setEntry((e) => ({ ...e, voiceMemos: [...e.voiceMemos, v] }));
              setPanel(null);
              scrollToMedia();
            }}
          />
        ) : panel === 'menu' ? (
          <View style={{ gap: 6 }}>
            <Hand style={{ fontSize: 22, marginBottom: 4 }}>Entry</Hand>
            <Pressable
              accessibilityRole="button"
              onPress={() => openPanel('location')}
              style={{ minHeight: 44, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(40,40,40,0.07)' }}
            >
              <Hand style={{ fontSize: 18 }}>{entry.locationLabel ? 'Edit location' : 'Add location'}</Hand>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => openPanel('tags')}
              style={{ minHeight: 44, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(40,40,40,0.07)' }}
            >
              <Hand style={{ fontSize: 18 }}>Edit tags</Hand>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPanel('confirmDelete')}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <Hand style={{ fontSize: 18, color: inks.vermilion.color }}>Delete entry</Hand>
            </Pressable>
            <View style={{ alignItems: 'center', marginTop: 4 }}>
              <Action small label="Close" onPress={() => setPanel(null)} />
            </View>
          </View>
        ) : panel === 'confirmDelete' ? (
          <View style={{ gap: 10 }}>
            <Hand style={{ fontSize: 23 }}>Delete this entry?</Hand>
            <Text style={{ fontFamily: 'MonaSans', fontSize: 14, color: '#707070', lineHeight: 20 }}>
              This removes the page from your journal and cannot be undone.
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <Pressable accessibilityRole="button" onPress={() => setPanel(null)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
                <Hand style={{ color: '#707070' }}>Cancel</Hand>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void confirmDelete()}
                style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 }}
              >
                <Hand style={{ fontSize: 20, color: inks.vermilion.color }}>( Delete )</Hand>
              </Pressable>
            </View>
          </View>
        ) : (
          <>
            <Hand style={{ fontSize: 24 }}>{panel === 'tags' ? 'Tags' : 'Location'}</Hand>
            <TextInput
              autoFocus
              value={field}
              onChangeText={setField}
              placeholder={panel === 'tags' ? 'design, evening, walk' : 'City or place'}
              placeholderTextColor="#9D9D9D"
              style={[
                {
                  fontFamily: 'MonaSans',
                  fontSize: 16,
                  color: charcoal,
                  borderWidth: 1,
                  borderColor: 'rgba(40,40,40,0.18)',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  backgroundColor: '#FFFFFF',
                },
                webNoOutline,
              ]}
            />
            {panel === 'tags' && previewTags.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {previewTags.map((t) => (
                  <View
                    key={t}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 12,
                      backgroundColor: 'rgba(28, 146, 109, 0.10)',
                    }}
                  >
                    <Hand style={{ fontSize: 14, color: inks.emerald.color }}>#{t}</Hand>
                  </View>
                ))}
              </View>
            )}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <Pressable accessibilityRole="button" onPress={() => setPanel(null)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 }}>
                <Hand style={{ color: '#707070' }}>Cancel</Hand>
              </Pressable>
              <Action small label="Done" onPress={applyField} />
            </View>
          </>
        )}
      </PaperSheet>
    </SafeAreaView>
  );
}
