import React, { createContext, useCallback, useContext, useState } from 'react';
import { type Entry } from './journal';

const STORAGE_KEY = 'nib.entries.v1';

type Store = {
  entries: Entry[];
  save: (e: Entry) => Promise<void>;
  remove: (id: string) => Promise<void>;
  ready: boolean;
};

const Context = createContext<Store | null>(null);

function readStoredEntries(): Entry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Entry[]).sort((a, b) => b.dateISO.localeCompare(a.dateISO)) : [];
  } catch {
    return [];
  }
}

function writeStoredEntries(entries: Entry[]) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

export function JournalProvider({ children }: React.PropsWithChildren) {
  const [entries, setEntries] = useState<Entry[]>(() => readStoredEntries());
  const ready = true;

  const save = useCallback(async (entry: Entry) => {
    const updated = { ...entry, updatedAt: new Date().toISOString() };
    setEntries((old) => {
      const next = [updated, ...old.filter((e) => e.id !== updated.id)].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
      writeStoredEntries(next);
      return next;
    });
  }, []);

  const remove = useCallback(async (entryId: string) => {
    setEntries((old) => {
      const next = old.filter((e) => e.id !== entryId);
      writeStoredEntries(next);
      return next;
    });
  }, []);

  return <Context.Provider value={{ entries, save, remove, ready }}>{children}</Context.Provider>;
}

export function useJournal() {
  const value = useContext(Context);
  if (!value) throw new Error('JournalProvider missing');
  return value;
}

