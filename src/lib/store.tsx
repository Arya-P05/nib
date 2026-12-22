import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { ActivityIndicator, View, Text } from 'react-native';
import { type Entry, paper } from './journal';

async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY NOT NULL, date_iso TEXT NOT NULL, payload TEXT NOT NULL); CREATE INDEX IF NOT EXISTS entries_date ON entries(date_iso);');
}
type Store = { entries: Entry[]; save: (e: Entry) => Promise<void>; remove: (id: string) => Promise<void>; ready: boolean };
const Context = createContext<Store | null>(null);
function JournalStore({children}: React.PropsWithChildren) {
  const db = useSQLiteContext();
  const [entries,setEntries] = useState<Entry[]>([]);
  const [ready,setReady] = useState(false);
  const [error,setError] = useState('');
  useEffect(() => {
    db.getAllAsync<{payload:string}>('SELECT payload FROM entries ORDER BY date_iso DESC').then(rows => {
      setEntries(rows.map(r => JSON.parse(r.payload) as Entry)); setReady(true);
    }).catch(() => setError('Your journal could not be opened. Please restart nib.'));
  }, [db]);
  const save = useCallback(async (entry: Entry) => {
    const updated = {...entry, updatedAt: new Date().toISOString()};
    await db.runAsync('INSERT OR REPLACE INTO entries (id,date_iso,payload) VALUES (?,?,?)', updated.id, updated.dateISO, JSON.stringify(updated));
    setEntries(old => [updated,...old.filter(e=>e.id!==updated.id)].sort((a,b)=>b.dateISO.localeCompare(a.dateISO)));
  }, [db]);
  const remove = useCallback(async (id: string) => {
    await db.runAsync('DELETE FROM entries WHERE id = ?', id);
    setEntries(old=>old.filter(e=>e.id!==id));
  }, [db]);
  if (error) return <View style={{flex:1,backgroundColor:paper,justifyContent:'center',padding:24}}><Text>{error}</Text></View>;
  return <Context.Provider value={{entries,save,remove,ready}}>{children}</Context.Provider>;
}
export function JournalProvider({children}: React.PropsWithChildren) {
  return <React.Suspense fallback={<ActivityIndicator/>}><SQLiteProvider databaseName="nib.db" onInit={migrate}><JournalStore>{children}</JournalStore></SQLiteProvider></React.Suspense>;
}
export function useJournal() { const value = useContext(Context); if (!value) throw new Error('JournalProvider missing'); return value; }
