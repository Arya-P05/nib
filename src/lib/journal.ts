export const inks = {
  vermilion: { color: '#D55D1C', soft: '#E1AD91', label: 'energized' },
  cobalt: { color: '#4B7CF0', soft: '#8DA5E0', label: 'calm' },
  emerald: { color: '#1C926D', soft: '#7EB9A7', label: 'grounded' },
  magenta: { color: '#E521A8', soft: '#E391CD', label: 'joyful' },
  marigold: { color: '#E7B429', soft: '#B58716', label: 'warm' },
  violet: { color: '#9367F1', soft: '#B097E5', label: 'reflective' },
} as const;
export type Ink = keyof typeof inks;
export const inkKeys = Object.keys(inks) as Ink[];
export type TranscriptStatus = 'pending' | 'ready' | 'empty';
export type VoiceMemo = {
  id: string;
  uri: string;
  durationMs: number;
  waveform: number[];
  caption: string;
  transcript?: string;
  transcriptStatus?: TranscriptStatus;
};
export type PhotoAttachment = { id: string; uri: string; note: string; tags: string[] };
export type HighlightRange = { start: number; end: number };
export type Entry = {
  id: string; dateISO: string; createdAt: string; updatedAt: string; moodInk: Ink;
  title: string; body: string; tags: string[]; locationLabel?: string;
  voiceMemos: VoiceMemo[]; attachments: PhotoAttachment[];
  highlightQuote?: string;
  highlightRange?: HighlightRange;
};
export const paper = '#F2F2F2';
export const writingPaper = '#FDFDFD';
export const charcoal = '#282828';
export const muted = '#9D9D9D';
export const words = (s: string) => s.trim() ? s.trim().split(/\s+/).length : 0;
export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const parseDate = (s: string) => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d, 12); };
export const today = () => dateKey(new Date());
export const id = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;
export function newEntry(dateISO: string): Entry {
  const now = new Date().toISOString();
  return { id: id(), dateISO, createdAt: now, updatedAt: now, moodInk: 'cobalt', title: '', body: '', tags: [], voiceMemos: [], attachments: [] };
}
export function displayDate(s: string) {
  return parseDate(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
export function formatDurationMs(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
}
export function inkWash(ink: Ink, alpha = 0.14): string {
  const hex = inks[ink].color.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
export type SentenceSpan = {
  text: string;
  start: number;
  end: number;
  paragraphIndex: number;
};
export function extractSentences(body: string): SentenceSpan[] {
  if (!body) return [];
  const spans: SentenceSpan[] = [];
  let paragraphIndex = 0;
  let pos = 0;
  const paragraphs = body.split(/\n\n+/);
  for (let p = 0; p < paragraphs.length; p++) {
    const para = paragraphs[p];
    const paraStart = body.indexOf(para, pos);
    pos = paraStart + para.length;
    if (!para.trim()) continue;
    const regex = /[^.!?\n]+(?:[.!?]+["”’')\]]*)?|[^\n]+/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(para)) !== null) {
      const raw = match[0];
      const leading = raw.length - raw.trimStart().length;
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const start = paraStart + match.index + leading;
      const end = start + trimmed.length;
      spans.push({ text: trimmed, start, end, paragraphIndex });
    }
    paragraphIndex++;
  }
  return spans;
}
export function resolveHighlightRange(
  entry: Pick<Entry, 'body' | 'highlightQuote' | 'highlightRange'>
): { start: number; end: number; quote: string } | null {
  const { body, highlightRange, highlightQuote } = entry;
  if (!body) return null;
  const q = highlightQuote?.trim();
  if (
    highlightRange &&
    highlightRange.start >= 0 &&
    highlightRange.end > highlightRange.start &&
    highlightRange.end <= body.length
  ) {
    const sliced = body.slice(highlightRange.start, highlightRange.end).trim();
    if (sliced && (!q || sliced === q)) {
      return { start: highlightRange.start, end: highlightRange.end, quote: sliced };
    }
  }
  if (q) {
    const idx = body.indexOf(q);
    if (idx >= 0) return { start: idx, end: idx + q.length, quote: q };
  }
  return null;
}
export function updateHighlightOnBodyEdit(
  prevBody: string,
  nextBody: string,
  prevRange?: HighlightRange
): { highlightQuote?: string; highlightRange?: HighlightRange } {
  if (!prevRange || prevRange.start < 0 || prevRange.end <= prevRange.start) {
    return { highlightQuote: undefined, highlightRange: undefined };
  }
  if (!nextBody.trim()) {
    return { highlightQuote: undefined, highlightRange: undefined };
  }
  // Find common prefix and suffix between prevBody and nextBody
  let prefix = 0;
  const minLen = Math.min(prevBody.length, nextBody.length);
  while (prefix < minLen && prevBody[prefix] === nextBody[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    prevBody[prevBody.length - 1 - suffix] === nextBody[nextBody.length - 1 - suffix]
  ) {
    suffix++;
  }
  const prevEditEnd = prevBody.length - suffix;
  const nextEditEnd = nextBody.length - suffix;
  const delta = nextBody.length - prevBody.length;

  let start = prevRange.start;
  let end = prevRange.end;

  if (prevEditEnd <= start) {
    // Edit strictly before highlight
    start += delta;
    end += delta;
  } else if (prefix >= end) {
    // Edit strictly after highlight — unchanged
  } else if (prefix <= start && prevEditEnd >= end) {
    // Entire highlighted range was replaced or deleted
    const replacement = nextBody.slice(prefix, nextEditEnd).trim();
    if (!replacement) return { highlightQuote: undefined, highlightRange: undefined };
    const lead = nextBody.slice(prefix, nextEditEnd).length - nextBody.slice(prefix, nextEditEnd).trimStart().length;
    start = prefix + lead;
    end = start + replacement.length;
  } else {
    // Partial overlap inside highlight — track updated boundaries
    if (prefix < start) start = prefix;
    end = Math.max(start, end + delta);
  }

  start = Math.max(0, Math.min(start, nextBody.length));
  end = Math.max(start, Math.min(end, nextBody.length));
  const rawSlice = nextBody.slice(start, end);
  const trimmed = rawSlice.trim();
  if (!trimmed) return { highlightQuote: undefined, highlightRange: undefined };
  const leadTrim = rawSlice.length - rawSlice.trimStart().length;
  const nextRange = { start: start + leadTrim, end: start + leadTrim + trimmed.length };
  return { highlightQuote: trimmed, highlightRange: nextRange };
}
export function adjacentWrittenDate(
  entries: Pick<Entry, 'dateISO'>[],
  monthPrefix: string,
  currentDateISO: string,
  direction: -1 | 1
): string | null {
  const dates = [...new Set(entries.filter((e) => e.dateISO.startsWith(monthPrefix)).map((e) => e.dateISO))].sort();
  const idx = dates.indexOf(currentDateISO);
  if (idx < 0) return null;
  const next = idx + direction;
  return next >= 0 && next < dates.length ? dates[next] : null;
}
export function monthDays(d: Date) {
  const first = new Date(d.getFullYear(), d.getMonth(), 1, 12);
  const count = new Date(d.getFullYear(), d.getMonth()+1, 0).getDate();
  return { offset: first.getDay(), days: Array.from({length: count}, (_,i) => dateKey(new Date(d.getFullYear(),d.getMonth(),i+1,12))) };
}
export type SearchHit = {
  key: string;
  entry: Entry;
  kind: 'written' | 'voice';
  voiceMemo?: VoiceMemo;
  snippet: string;
  matchStart: number;
  matchEnd: number;
};
export function extractMatchSnippet(
  text: string,
  query: string,
  maxLen = 132
): { snippet: string; matchStart: number; matchEnd: number } | null {
  const clean = text.replace(/\s+/g, ' ').trim();
  const q = query.trim().toLowerCase();
  if (!clean || !q) return null;
  const idx = clean.toLowerCase().indexOf(q);
  if (idx < 0) return null;
  if (clean.length <= maxLen) {
    return { snippet: clean, matchStart: idx, matchEnd: idx + q.length };
  }
  const before = Math.floor((maxLen - q.length) * 0.35);
  let start = Math.max(0, idx - before);
  if (start > 0) {
    const space = clean.indexOf(' ', start);
    if (space > start && space < idx) start = space + 1;
  }
  let end = Math.min(clean.length, start + maxLen);
  if (end < clean.length) {
    const lastSpace = clean.lastIndexOf(' ', end);
    if (lastSpace > idx + q.length) end = lastSpace;
  }
  const prefix = start > 0 ? '…' : '';
  const suffix = end < clean.length ? '…' : '';
  const snippet = prefix + clean.slice(start, end) + suffix;
  const matchStart = prefix.length + (idx - start);
  return { snippet, matchStart, matchEnd: matchStart + q.length };
}
export function searchJournalEntries(entries: Entry[], query: string): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return entries.map((entry) => ({
      key: `${entry.id}:written`,
      entry,
      kind: 'written',
      snippet: entry.body.replace(/\s+/g, ' ').trim().slice(0, 140),
      matchStart: -1,
      matchEnd: -1,
    }));
  }
  const hits: SearchHit[] = [];
  for (const entry of entries) {
    const writtenText = [entry.title, entry.body, entry.locationLabel ?? '', ...entry.tags].join(' ').toLowerCase();
    const writtenMatched = writtenText.includes(q);
    if (writtenMatched) {
      const bodyMatch = extractMatchSnippet(entry.body, q);
      hits.push({
        key: `${entry.id}:written`,
        entry,
        kind: 'written',
        snippet: bodyMatch ? bodyMatch.snippet : entry.body.replace(/\s+/g, ' ').trim().slice(0, 140),
        matchStart: bodyMatch ? bodyMatch.matchStart : -1,
        matchEnd: bodyMatch ? bodyMatch.matchEnd : -1,
      });
    }
    for (const memo of entry.voiceMemos) {
      if (!memo.transcript) continue;
      const voiceMatch = extractMatchSnippet(memo.transcript, q);
      if (voiceMatch) {
        hits.push({
          key: `${entry.id}:voice:${memo.id}`,
          entry,
          kind: 'voice',
          voiceMemo: memo,
          snippet: voiceMatch.snippet,
          matchStart: voiceMatch.matchStart,
          matchEnd: voiceMatch.matchEnd,
        });
      }
    }
  }
  return hits;
}
export function collectQuotes(list: Entry[]): string[] {
  const raw = list.flatMap((e) => [e.highlightQuote ?? '', ...e.body.split(/\n+/)]);
  return [...new Set(raw.map((s) => s.trim()).filter(Boolean))];
}
export function yearMetrics(entries: Entry[], year: number) {
  const list = entries.filter(e => e.dateISO.startsWith(String(year)));
  const dates = [...new Set(list.map(e => e.dateISO))].sort();
  let streak = 0, run = 0, prev = '';
  for (const day of dates) {
    const next = prev ? parseDate(prev) : null;
    if (next) next.setDate(next.getDate()+1);
    run = next && dateKey(next) === day ? run+1 : 1;
    streak = Math.max(streak, run); prev = day;
  }
  const months = Array.from({length:12}, (_,i) => list.filter(e => parseDate(e.dateISO).getMonth() === i).length);
  const weekdays = Array.from({length:7}, (_,i) => list.filter(e => parseDate(e.dateISO).getDay() === i).length);
  const moods = inkKeys.map(k => list.filter(e => e.moodInk === k).length);
  const tags = new Map<string,number>();
  list.forEach(e => e.tags.forEach(t => tags.set(t,(tags.get(t) ?? 0)+1)));
  const themes = [...tags].sort((a,b) => b[1]-a[1]).map(([t]) => t);
  const lengths = list.map(e => words(e.body));
  const longest = [...list].sort((a,b) => words(b.body)-words(a.body))[0];
  const hours = list.map(e => new Date(e.createdAt).getHours());
  const periods = [0,0,0,0];
  hours.forEach(h => periods[Math.floor(((h+3)%24)/6)]++);
  const maxIndex = (a: number[]) => a.indexOf(Math.max(...a));
  return { list, days: dates.length, months, weekdays, moods, themes, streak, longest,
    average: lengths.length ? Math.round(lengths.reduce((a,b)=>a+b,0)/lengths.length) : 0,
    favourite: list.length ? ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][maxIndex(weekdays)] : '—',
    dominant: list.length ? inks[inkKeys[maxIndex(moods)]].label : '—',
    when: list.length ? ['Late nights','Mornings','Afternoons','Evenings'][maxIndex(periods)] : '—', hours };
}
