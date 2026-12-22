import test from 'node:test';
import assert from 'node:assert/strict';
import { collectQuotes, dateKey, inks, monthDays, newEntry, yearMetrics, words } from '../src/lib/journal.ts';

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

