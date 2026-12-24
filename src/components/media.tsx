import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, TextInput, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { File, Paths } from 'expo-file-system';
import Svg, { Path } from 'react-native-svg';
import { id, inks, type Ink, type VoiceMemo } from '../lib/journal';
import { Action, Frame, Hand, Icon } from './ink';

const webNoOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as Record<string, unknown>) : undefined;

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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (state.isRecording && state.metering !== undefined) {
      samples.current.push(Math.max(0, Math.min(1, (state.metering + 60) / 60)));
    }
  }, [state]);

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
    } catch {
      setError('Recording unavailable. Check microphone permissions and try again.');
      Alert.alert('Recording unavailable', 'Please try again.');
    }
  }

  async function stop() {
    setBusy(true);
    setError('');
    try {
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
      onAdd({ id: id(), uri, durationMs, waveform, caption: '' });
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
      <Hand style={{ color: '#707070' }}>
        {Math.floor(state.durationMillis / 60000)}:{String(Math.floor(state.durationMillis / 1000) % 60).padStart(2, '0')}
      </Hand>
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

export function MemoCard({
  memo,
  ink,
  onChange,
  onRemove,
  readOnly = false,
}: {
  memo: VoiceMemo;
  ink: Ink;
  onChange?: (v: VoiceMemo) => void;
  onRemove?: () => void;
  readOnly?: boolean;
}) {
  const player = useAudioPlayer(memo.uri);
  const status = useAudioPlayerStatus(player);
  const transcribing = useRef(false);
  const [working, setWorking] = useState(false);

  useSpeechRecognitionEvent('result', (e) => {
    if (!readOnly && onChange && transcribing.current && e.isFinal) {
      const transcript = e.results[0]?.transcript;
      if (transcript) onChange({ ...memo, transcript: [memo.transcript, transcript].filter(Boolean).join(' ') });
    }
  });
  useSpeechRecognitionEvent('end', () => {
    if (transcribing.current) {
      transcribing.current = false;
      setWorking(false);
    }
  });
  useSpeechRecognitionEvent('error', () => {
    if (transcribing.current) {
      transcribing.current = false;
      setWorking(false);
      Alert.alert('Transcription unavailable', 'On-device speech recognition may be unavailable for this language.');
    }
  });

  async function transcribe() {
    if (working) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }
    try {
      if (!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) {
        Alert.alert('On-device transcription unavailable');
        return;
      }
      const p = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!p.granted) return;
      transcribing.current = true;
      setWorking(true);
      ExpoSpeechRecognitionModule.start({ lang: 'en-US', requiresOnDeviceRecognition: true, continuous: false, audioSource: { uri: memo.uri } });
    } catch {
      transcribing.current = false;
      setWorking(false);
      Alert.alert('Transcription unavailable');
    }
  }

  const color = inks[ink].color;
  return (
    <Frame color={color} style={{ padding: readOnly ? 10 : 12, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={status.playing ? 'Pause memo' : 'Play memo'}
          hitSlop={10}
          onPress={(e) => {
            e.stopPropagation?.();
            if (status.playing) player.pause();
            else {
              if (status.didJustFinish) void player.seekTo(0);
              player.play();
            }
          }}
        >
          <Icon name={status.playing ? 'stop' : 'play'} color={color} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Wave values={memo.waveform} color={color} />
        </View>
        <Hand style={{ color, fontSize: 16 }}>
          {Math.floor(memo.durationMs / 60000)}:{String(Math.floor(memo.durationMs / 1000) % 60).padStart(2, '0')}
        </Hand>
        {!readOnly && onRemove && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove voice memo"
            hitSlop={12}
            onPress={onRemove}
            style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center', opacity: 0.55 }}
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
          placeholderTextColor={inks[ink].soft}
          style={[{ fontFamily: 'Schoolbell', fontSize: 16, color }, webNoOutline]}
        />
      ) : memo.caption.trim().length > 0 ? (
        <Hand style={{ fontSize: 15, color }}>{memo.caption.trim()}</Hand>
      ) : null}
      {memo.transcript && <Hand style={{ fontSize: 15, color: '#707070' }}>{memo.transcript}</Hand>}
      {!readOnly && (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => void transcribe()}>
            <Hand style={{ fontSize: 14, color }}>{working ? 'Stop transcription' : 'Transcribe'}</Hand>
          </Pressable>
        </View>
      )}
    </Frame>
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

