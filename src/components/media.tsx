import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { File, Paths } from 'expo-file-system';
import Svg, { Path } from 'react-native-svg';
import {
  charcoal,
  formatDurationMs,
  id,
  inks,
  inkWash,
  writingPaper,
  type Ink,
  type VoiceMemo,
} from '../lib/journal';
import { Action, Frame, Hand, Icon } from './ink';
import { inkEase, useReducedMotion } from './motion';

const webNoOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as Record<string, unknown>) : undefined;

type WebSpeechRec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ isFinal?: boolean; 0?: { transcript?: string } }> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

async function blobUriToDataUrl(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read media blob'));
    };
    reader.onerror = () => reject(new Error('Could not read media blob'));
    reader.readAsDataURL(blob);
  });
}

async function persistWebPhoto(uri: string): Promise<string> {
  if (!uri.startsWith('blob:')) return uri;
  if (typeof window === 'undefined' || typeof document === 'undefined') return uri;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = uri;
    });
    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 600) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, width, height);
      return canvas.toDataURL('image/jpeg', 0.82);
    }
  } catch {
    // Fall back to direct blob data URL conversion below
  }
  try {
    return await blobUriToDataUrl(uri);
  } catch {
    return uri;
  }
}

async function persistWebAudio(uri: string): Promise<string> {
  if (Platform.OS !== 'web' || !uri.startsWith('blob:')) return uri;
  try {
    return await blobUriToDataUrl(uri);
  } catch {
    return uri;
  }
}

export function MiniWave({ color, width = 34, height = 14 }: { color: string; width?: number; height?: number }) {
  const bars = [0.35, 0.72, 0.48, 0.96, 0.62, 0.85, 0.42, 0.68, 0.3];
  return (
    <Svg width={width} height={height} viewBox="0 0 34 14">
      {bars.map((v, i) => {
        const x = 2.5 + i * 3.6;
        const h = 2.5 + v * 9.5;
        return (
          <Path
            key={i}
            d={`M ${x} ${(7 - h / 2).toFixed(1)} Q ${(x + 0.5).toFixed(1)} 7 ${x} ${(7 + h / 2).toFixed(1)}`}
            stroke={color}
            strokeWidth={1.65}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
    </Svg>
  );
}

export function Wave({ values, color }: { values: number[]; color: string }) {
  return (
    <Svg width="100%" height={28} viewBox="0 0 220 28" preserveAspectRatio="none">
      {values.map((v, i) => {
        const x = 4 + i * 10;
        const h = 3 + Math.min(1, Math.max(0, v)) * 20;
        return (
          <Path
            key={i}
            d={`M ${x} ${14 - h / 2} Q ${x + 1.2} 14 ${x} ${14 + h / 2}`}
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
    </Svg>
  );
}

export function Recorder({ onAdd, onCancel }: { onAdd: (v: VoiceMemo) => void; onCancel: () => void }) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, directory: 'document', isMeteringEnabled: true });
  const state = useAudioRecorderState(recorder, 100);
  const samples = useRef<number[]>([]);
  const startedAtRef = useRef<number | null>(null);
  const webSpeechRef = useRef<WebSpeechRec | null>(null);
  const webTranscriptRef = useRef<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (state.isRecording && state.metering !== undefined) {
      samples.current.push(Math.max(0, Math.min(1, (state.metering + 60) / 60)));
    }
  }, [state]);

  useEffect(() => {
    return () => {
      try {
        webSpeechRef.current?.stop();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  function startWebSpeech() {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const w = window as unknown as {
        SpeechRecognition?: new () => WebSpeechRec;
        webkitSpeechRecognition?: new () => WebSpeechRec;
      };
      const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!Ctor) return;
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.continuous = true;
      rec.interimResults = false;
      webTranscriptRef.current = [];
      rec.onresult = (e) => {
        const parts: string[] = [];
        for (let i = 0; i < e.results.length; i++) {
          const t = e.results[i]?.[0]?.transcript?.trim();
          if (t) parts.push(t);
        }
        webTranscriptRef.current = parts;
      };
      rec.onerror = () => {};
      rec.start();
      webSpeechRef.current = rec;
    } catch {
      // Graceful fallback when browser speech recognition is unavailable
    }
  }

  async function start() {
    setError('');
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError('Enable microphone access to record a voice memo.');
        Alert.alert('Microphone access needed', 'Enable microphone access to record a voice memo.');
        return;
      }
      try {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      } catch {
        // Non-fatal on web or environments without audio session mode
      }
      samples.current = [];
      await recorder.prepareToRecordAsync();
      startedAtRef.current = Date.now();
      recorder.record();
      startWebSpeech();
    } catch {
      setError('Recording unavailable. Check microphone permissions and try again.');
      Alert.alert('Recording unavailable', 'Please try again.');
    }
  }

  async function stop() {
    setBusy(true);
    setError('');
    try {
      try {
        webSpeechRef.current?.stop();
      } catch {
        // ignore stop error
      }
      const statusBeforeStop = recorder.getStatus?.();
      const elapsedMs = startedAtRef.current ? Math.max(0, Date.now() - startedAtRef.current) : 0;
      const durationMs = Math.max(state.durationMillis || 0, statusBeforeStop?.durationMillis || 0, elapsedMs);
      await recorder.stop();
      startedAtRef.current = null;
      const rawUri = recorder.uri || recorder.getStatus?.().url || statusBeforeStop?.url;
      try {
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      } catch {
        // Non-fatal; never discard a valid recording
      }
      if (!rawUri) throw new Error('No recording');
      const uri = await persistWebAudio(rawUri);
      const a = samples.current;
      const waveform = Array.from({ length: 22 }, (_, i) => {
        const chunk = a.slice(Math.floor((i * a.length) / 22), Math.max(Math.floor(((i + 1) * a.length) / 22), Math.floor((i * a.length) / 22) + 1));
        return chunk.length ? chunk.reduce((s, v) => s + v, 0) / chunk.length : 0.12;
      });
      const capturedWebText = webTranscriptRef.current.join(' ').trim();
      const nativeCanTranscribe =
        Platform.OS !== 'web' &&
        typeof ExpoSpeechRecognitionModule?.supportsOnDeviceRecognition === 'function' &&
        ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
      onAdd({
        id: id(),
        uri,
        durationMs,
        waveform,
        caption: '',
        transcript: capturedWebText || undefined,
        transcriptStatus: capturedWebText ? 'ready' : nativeCanTranscribe ? 'pending' : 'empty',
      });
    } catch {
      setError('Recording could not be saved. Please try again.');
      Alert.alert('Recording could not be saved');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ alignItems: 'center', gap: 14, padding: 18 }}>
      <Hand style={{ fontSize: 23 }}>{state.isRecording ? 'Recording…' : 'Voice memo'}</Hand>
      <Hand style={{ color: '#707070' }}>{formatDurationMs(state.durationMillis)}</Hand>
      {error.length > 0 && <Hand style={{ fontSize: 14, color: inks.vermilion.color, textAlign: 'center' }}>{error}</Hand>}
      <Action small label={state.isRecording ? 'Stop & attach' : 'Start recording'} disabled={busy} onPress={() => void (state.isRecording ? stop() : start())} />
      {!state.isRecording && (
        <Pressable accessibilityRole="button" onPress={onCancel} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
          <Hand style={{ color: '#707070' }}>Cancel</Hand>
        </Pressable>
      )}
    </View>
  );
}

function TranscriptText({
  text,
  ink,
  highlightQuery,
  washActive,
}: {
  text: string;
  ink: Ink;
  highlightQuery?: string;
  washActive: boolean;
}) {
  const quoted = `“${text}”`;
  const q = highlightQuery?.trim();
  if (!q || !washActive) {
    return (
      <Text style={{ fontFamily: 'MonaSans', fontSize: 13, lineHeight: 21, color: '#707070' }}>
        {quoted}
      </Text>
    );
  }
  const idx = quoted.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) {
    return (
      <Text style={{ fontFamily: 'MonaSans', fontSize: 13, lineHeight: 21, color: '#707070' }}>
        {quoted}
      </Text>
    );
  }
  return (
    <Text style={{ fontFamily: 'MonaSans', fontSize: 13, lineHeight: 21, color: '#707070' }}>
      {quoted.slice(0, idx)}
      <Text style={{ backgroundColor: inkWash(ink, 0.14), color: charcoal, borderRadius: 4 }}>
        {quoted.slice(idx, idx + q.length)}
      </Text>
      {quoted.slice(idx + q.length)}
    </Text>
  );
}

export function MemoCard({
  memo,
  ink,
  onChange,
  onRemove,
  readOnly = false,
  initialExpanded = false,
  highlightQuery,
}: {
  memo: VoiceMemo;
  ink: Ink;
  onChange?: (v: VoiceMemo) => void;
  onRemove?: () => void;
  readOnly?: boolean;
  initialExpanded?: boolean;
  highlightQuery?: string;
}) {
  const player = useAudioPlayer(memo.uri);
  const status = useAudioPlayerStatus(player);
  const reduced = useReducedMotion();
  const transcribing = useRef(false);
  const startedAutoRef = useRef(false);
  const [expanded, setExpanded] = useState(initialExpanded);
  const [washActive, setWashActive] = useState(Boolean(highlightQuery));
  const [revealAnim] = useState(() => new Animated.Value(initialExpanded ? 1 : 0));

  useEffect(() => {
    if (!highlightQuery) return;
    const t = setTimeout(() => setWashActive(false), 600);
    return () => clearTimeout(t);
  }, [highlightQuery]);

  // Silent on-device transcription on native when a newly recorded memo is pending
  useEffect(() => {
    if (readOnly || !onChange || Platform.OS === 'web') return;
    if (memo.transcriptStatus !== 'pending' || memo.transcript || startedAutoRef.current) return;
    startedAutoRef.current = true;
    void (async () => {
      try {
        if (!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) {
          onChange({ ...memo, transcriptStatus: 'empty' });
          return;
        }
        const p = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!p.granted) {
          onChange({ ...memo, transcriptStatus: 'empty' });
          return;
        }
        transcribing.current = true;
        ExpoSpeechRecognitionModule.start({
          lang: 'en-US',
          requiresOnDeviceRecognition: true,
          continuous: false,
          audioSource: { uri: memo.uri },
        });
      } catch {
        transcribing.current = false;
        onChange({ ...memo, transcriptStatus: 'empty' });
      }
    })();
  }, [memo, onChange, readOnly]);

  useSpeechRecognitionEvent('result', (e) => {
    if (!readOnly && onChange && transcribing.current && e.isFinal) {
      const transcript = e.results[0]?.transcript?.trim();
      if (transcript) {
        const merged = [memo.transcript, transcript].filter(Boolean).join(' ').trim();
        onChange({ ...memo, transcript: merged, transcriptStatus: 'ready' });
      }
    }
  });
  useSpeechRecognitionEvent('end', () => {
    if (transcribing.current) {
      transcribing.current = false;
      if (!readOnly && onChange && !memo.transcript?.trim()) {
        onChange({ ...memo, transcriptStatus: 'empty' });
      }
    }
  });
  useSpeechRecognitionEvent('error', () => {
    if (transcribing.current) {
      transcribing.current = false;
      if (!readOnly && onChange && !memo.transcript?.trim()) {
        onChange({ ...memo, transcriptStatus: 'empty' });
      }
    }
  });

  const toggleTranscript = () => {
    if (expanded) {
      Animated.timing(revealAnim, {
        toValue: 0,
        duration: reduced ? 100 : 160,
        easing: inkEase,
        useNativeDriver: true,
      }).start(() => setExpanded(false));
    } else {
      setExpanded(true);
      revealAnim.setValue(0);
      Animated.timing(revealAnim, {
        toValue: 1,
        duration: reduced ? 120 : 220,
        easing: inkEase,
        useNativeDriver: true,
      }).start();
    }
  };

  const color = inks[ink].color;
  const softColor = inks[ink].soft;
  const hasWords = Boolean(memo.transcript?.trim());

  return (
    <View>
      <View style={{ backgroundColor: writingPaper, borderRadius: 14 }}>
        <Frame color={color} style={{ paddingHorizontal: 14, paddingVertical: readOnly ? 10 : 11, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={status.playing ? 'Pause memo' : 'Play memo'}
              hitSlop={10}
              onPress={() => {
                if (status.playing) player.pause();
                else {
                  if (status.didJustFinish) void player.seekTo(0);
                  player.play();
                }
              }}
            >
              <Icon name={status.playing ? 'stop' : 'play'} size={20} color={color} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={expanded ? 'Hide voice memo transcript' : 'Show voice memo transcript'}
              onPress={toggleTranscript}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View style={{ flex: 1 }}>
                <Wave values={memo.waveform} color={color} />
              </View>
              <Hand style={{ color, fontSize: 15 }}>{formatDurationMs(memo.durationMs)}</Hand>
            </Pressable>
            {!readOnly && onRemove && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove voice memo"
                hitSlop={12}
                onPress={onRemove}
                style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center', opacity: 0.55 }}
              >
                <Icon name="close" size={14} color="#707070" />
              </Pressable>
            )}
          </View>
          {!readOnly && onChange ? (
            <TextInput
              value={memo.caption}
              onChangeText={(caption) => onChange({ ...memo, caption })}
              placeholder="Voice memo · add a caption"
              placeholderTextColor={softColor}
              style={[{ fontFamily: 'Schoolbell', fontSize: 13.5, color: softColor, padding: 0, paddingLeft: 30 }, webNoOutline]}
            />
          ) : memo.caption.trim().length > 0 ? (
            <Pressable onPress={toggleTranscript}>
              <Hand style={{ fontSize: 13.5, color: softColor, paddingLeft: 30 }}>{memo.caption.trim()}</Hand>
            </Pressable>
          ) : null}
        </Frame>
      </View>

      {/* Quiet indented margin transcript directly beneath the squiggle */}
      {expanded && (
        <Animated.View
          style={{
            marginTop: 10,
            marginLeft: 12,
            paddingLeft: 14,
            borderLeftWidth: 1.5,
            borderLeftColor: softColor,
            opacity: revealAnim,
            transform: reduced
              ? []
              : [
                  {
                    translateY: revealAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-6, 0],
                    }),
                  },
                ],
          }}
        >
          {hasWords ? (
            <TranscriptText
              text={memo.transcript!.trim()}
              ink={ink}
              highlightQuery={highlightQuery}
              washActive={washActive}
            />
          ) : memo.transcriptStatus === 'pending' ? (
            <Hand style={{ fontSize: 12.5, color: '#9D9D9D' }}>Listening to your words…</Hand>
          ) : (
            <Hand style={{ fontSize: 12.5, color: '#9D9D9D' }}>No spoken words detected.</Hand>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hide words"
            hitSlop={8}
            onPress={toggleTranscript}
            style={{ alignSelf: 'flex-start', marginTop: 8, paddingVertical: 2 }}
          >
            <Hand style={{ fontSize: 13, color: '#9D9D9D' }}>( Hide words )</Hand>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

export async function keepPhoto(uri: string) {
  if (Platform.OS === 'web') return persistWebPhoto(uri);
  try {
    const source = new File(uri);
    const rawExt = source.extension || '.jpg';
    const ext = rawExt.startsWith('.') ? rawExt : '.' + rawExt;
    const dest = new File(Paths.document, `photo-${id()}${ext}`);
    await source.copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}
