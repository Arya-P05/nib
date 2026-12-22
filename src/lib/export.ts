import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { type Entry, today } from './journal';

export async function exportJournal(entries: Entry[], format: 'json'|'md') {
  const json = new File(Paths.cache,`nib-${today()}.json`);
  const md = new File(Paths.cache,`nib-${today()}.md`);
  json.create({overwrite:true});
  await json.write(JSON.stringify(entries,null,2));
  md.create({overwrite:true});
  await md.write(entries.map(e=>`# ${e.title||'Untitled'}\n\n${e.dateISO} · ${e.moodInk}\n\n${e.body}\n\n${e.tags.map(t=>'#'+t).join(' ')}`).join('\n\n---\n\n'));
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(format==='json'?json.uri:md.uri,{mimeType:format==='json'?'application/json':'text/markdown'});
  else throw new Error('Sharing unavailable');
}
