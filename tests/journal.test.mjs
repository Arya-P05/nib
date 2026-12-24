import test from 'node:test';
import assert from 'node:assert/strict';
import { adjacentWrittenDate, collectQuotes, dateKey, extractMatchSnippet, extractSentences, formatDurationMs, inks, inkWash, monthDays, newEntry, resolveHighlightRange, searchJournalEntries, updateHighlightOnBodyEdit, yearMetrics, words } from '../src/lib/journal.ts';

test('calendar aligns Sunday-first and handles leap years', () => {
  const feb = monthDays(new Date(2024, 1, 12, 12));
  assert.equal(feb.offset, 4);
  assert.equal(feb.days.length, 29);
  assert.equal(feb.days.at(-1), '2024-02-29');
  assert.equal(dateKey(new Date(2026, 0, 2, 12)), '2026-01-02');
});

test('year metrics count unique dates and consecutive days', () => {
  const make = (day, body, moodInk, tags) => ({
    ...newEntry(day), body, moodInk, tags, createdAt: day + 'T12:00:00',
  });
  const entries = [
    make('2026-01-01','one two','cobalt',['books']),
    make('2026-01-02','three','cobalt',['books']),
    make('2026-01-02','four five six','emerald',['travel']),
    make('2026-01-03','seven','cobalt',[]),
    make('2025-12-31','outside','violet',[]),
  ];
  const m = yearMetrics(entries, 2026);
  assert.equal(m.list.length, 4);
  assert.equal(m.days, 3);
  assert.equal(m.streak, 3);
  assert.equal(m.average, 2);
  assert.equal(m.dominant, 'calm');
  assert.deepEqual(m.themes, ['books','travel']);
  assert.equal(words('  hello  world '), 2);
});

test('empty years have zero metrics', () => {
  const m=yearMetrics([],2026);
  assert.equal(m.days,0);
  assert.equal(m.streak,0);
  assert.equal(m.favourite,'—');
});

test('collectQuotes trims and deduplicates highlighted and body lines', () => {
  const e1 = {
    ...newEntry('2026-12-10'),
    highlightQuote: '  Quiet evening walk. ',
    body: 'Quiet evening walk.\n\nRead two chapters.\nRead two chapters.',
  };
  assert.deepEqual(collectQuotes([e1]), ['Quiet evening walk.', 'Read two chapters.']);
  assert.equal(inks.marigold.soft, '#B58716');
});

test('extractSentences preserves paragraph indices and exact character offsets', () => {
  const body = 'Packed almost everything. Walked down to the corner!\n\nFunny how the last night slows down on its own. Spent twenty quiet minutes sketching.';
  const spans = extractSentences(body);
  assert.equal(spans.length, 4);
  assert.equal(spans[0].paragraphIndex, 0);
  assert.equal(spans[2].paragraphIndex, 1);
  assert.equal(body.slice(spans[2].start, spans[2].end), 'Funny how the last night slows down on its own.');
  assert.equal(inkWash('cobalt', 0.14), 'rgba(75, 124, 240, 0.14)');
});

test('resolveHighlightRange and updateHighlightOnBodyEdit track edits and clear on deletion', () => {
  const body = 'First line. Funny how the night slows down. Third line.';
  const range = { start: 12, end: 43 };
  const resolved = resolveHighlightRange({ body, highlightRange: range });
  assert.equal(resolved?.quote, 'Funny how the night slows down.');

  // Edit before highlight shifts range
  const shifted = updateHighlightOnBodyEdit(body, 'Very first line. Funny how the night slows down. Third line.', range);
  assert.equal(shifted.highlightQuote, 'Funny how the night slows down.');
  assert.deepEqual(shifted.highlightRange, { start: 17, end: 48 });

  // Edit inside highlight updates quote
  const edited = updateHighlightOnBodyEdit(body, 'First line. Funny how the last night slows down. Third line.', range);
  assert.equal(edited.highlightQuote, 'Funny how the last night slows down.');

  // Deleting highlighted sentence clears silently
  const cleared = updateHighlightOnBodyEdit(body, 'First line.  Third line.', range);
  assert.equal(cleared.highlightQuote, undefined);
  assert.equal(cleared.highlightRange, undefined);
});

test('adjacentWrittenDate skips blank days within the active month', () => {
  const entries = [
    newEntry('2026-11-30'),
    newEntry('2026-12-03'),
    newEntry('2026-12-10'),
    newEntry('2026-12-22'),
  ];
  assert.equal(adjacentWrittenDate(entries, '2026-12', '2026-12-10', -1), '2026-12-03');
  assert.equal(adjacentWrittenDate(entries, '2026-12', '2026-12-10', 1), '2026-12-22');
  assert.equal(adjacentWrittenDate(entries, '2026-12', '2026-12-03', -1), null);
  assert.equal(adjacentWrittenDate(entries, '2026-12', '2026-12-22', 1), null);
});

test('searchJournalEntries indexes spoken voice memo transcripts alongside written entries', () => {
  const written = {
    ...newEntry('2026-12-20'),
    moodInk: 'emerald',
    title: 'Rain on the train',
    body: 'Left the office just after seven and took a rainy walk to the Caltrain station.',
  };
  const spoken = {
    ...newEntry('2026-12-22'),
    moodInk: 'cobalt',
    title: 'Late coffee before the flight',
    body: 'Packed almost everything except the book I want to read.',
    voiceMemos: [
      {
        id: 'vm-1',
        uri: 'data:audio/webm;base64,AA==',
        durationMs: 42000,
        waveform: Array(22).fill(0.5),
        caption: 'Voice memo · "note to self for Jan"',
        transcript: 'Took a rainy walk down 24th after packing. Remember to leave the first week of January completely unscheduled.',
        transcriptStatus: 'ready',
      },
    ],
  };

  const hits = searchJournalEntries([written, spoken], 'rainy walk');
  assert.equal(hits.length, 2);
  assert.equal(hits[0].kind, 'written');
  assert.equal(hits[0].snippet.slice(hits[0].matchStart, hits[0].matchEnd).toLowerCase(), 'rainy walk');
  assert.equal(hits[1].kind, 'voice');
  assert.equal(hits[1].voiceMemo?.id, 'vm-1');
  assert.equal(hits[1].snippet.slice(hits[1].matchStart, hits[1].matchEnd).toLowerCase(), 'rainy walk');
  assert.equal(formatDurationMs(42000), '0:42');
  assert.equal(extractMatchSnippet('Nothing matches here.', 'rainy walk'), null);
});

