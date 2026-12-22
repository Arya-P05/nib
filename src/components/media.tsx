import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, TextInput, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { File, Paths } from 'expo-file-system';
import Svg, { Path } from 'react-native-svg';
import { id, inks, type Ink, type VoiceMemo } from '../lib/journal';
import { Action, Frame, Hand, Icon } from './ink';

const webNoOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as Record<string, unknown>) : undefined;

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
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (state.isRecording && state.metering !== undefined) {
      samples.current.push(Math.max(0, Math.min(1, (state.metering + 60) / 60)));
    }
  }, [state]);

  async function start() {
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Microphone access needed', 'Enable microphone access to record a voice memo.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      samples.current = [];
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      Alert.alert('Recording unavailable', 'Please try again.');
    }
  }

  async function stop() {
    setBusy(true);
    try {
      const durationMs = state.durationMillis;
      await recorder.stop();
      const uri = recorder.uri;
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (!uri) throw new Error('No recording');
      const a = samples.current;
      const waveform = Array.from({ length: 22 }, (_, i) => {
        const chunk = a.slice(Math.floor((i * a.length) / 22), Math.max(Math.floor(((i + 1) * a.length) / 22), Math.floor((i * a.length) / 22) + 1));
        return chunk.length ? chunk.reduce((s, v) => s + v, 0) / chunk.length : 0.12;
      });
      onAdd({ id: id(), uri, durationMs, waveform, caption: '' });
    } catch {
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
}: {
  memo: VoiceMemo;
  ink: Ink;
  onChange: (v: VoiceMemo) => void;
  onRemove: () => void;
}) {
  const player = useAudioPlayer(memo.uri);
  const status = useAudioPlayerStatus(player);
  const transcribing = useRef(false);
  const [working, setWorking] = useState(false);

  useSpeechRecognitionEvent('result', (e) => {
    if (transcribing.current && e.isFinal) {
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
    <Frame color={color} style={{ padding: 12, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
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
          <Icon name={status.playing ? 'stop' : 'play'} color={color} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Wave values={memo.waveform} color={color} />
        </View>
        <Hand style={{ color, fontSize: 16 }}>
          {Math.floor(memo.durationMs / 60000)}:{String(Math.floor(memo.durationMs / 1000) % 60).padStart(2, '0')}
        </Hand>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove voice memo"
          hitSlop={12}
          onPress={onRemove}
          style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center', opacity: 0.55 }}
        >
          <Icon name="close" size={14} color="#707070" />
        </Pressable>
      </View>
      <TextInput
        value={memo.caption}
        onChangeText={(caption) => onChange({ ...memo, caption })}
        placeholder="Voice memo · add a caption"
        placeholderTextColor={inks[ink].soft}
        style={[{ fontFamily: 'Schoolbell', fontSize: 16, color }, webNoOutline]}
      />
      {memo.transcript && <Hand style={{ fontSize: 15, color: '#707070' }}>{memo.transcript}</Hand>}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => void transcribe()}>
          <Hand style={{ fontSize: 14, color }}>{working ? 'Stop transcription' : 'Transcribe'}</Hand>
        </Pressable>
      </View>
    </Frame>
  );
}

export async function keepPhoto(uri: string) {
  if (Platform.OS === 'web') return uri;
  const source = new File(uri);
  const ext = source.extension || '.jpg';
  const dest = new File(Paths.document, `photo-${id()}${ext}`);
  await source.copy(dest);
  return dest.uri;
}

