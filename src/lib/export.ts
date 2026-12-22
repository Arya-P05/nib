import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { type Entry, today } from './journal';

export async function exportJournal(entries: Entry[], format: 'json' | 'md') {
  const filename = `nib-${today()}.${format}`;
  const content =
    format === 'json'
      ? JSON.stringify(entries, null, 2)
      : entries
          .map((e) => `# ${e.title || 'Untitled'}\n\n${e.dateISO} · ${e.moodInk}\n\n${e.body}\n\n${e.tags.map((t) => '#' + t).join(' ')}`)
          .join('\n\n---\n\n');
  const mimeType = format === 'json' ? 'application/json' : 'text/markdown';

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(content);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType });
  } else {
    throw new Error('Sharing unavailable');
  }
}

