import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { type Entry } from '../lib/journal';

const marks=[
  'M 3 16 Q 11 2 21 15','M 7 4 Q 21 4 20 13 Q 17 23 7 19 Q 4 13 7 4 Z',
  'M 12 3 Q 7 14 15 21 Q 4 16 12 3','M 12 2 L 14 9 L 22 12 L 14 14 L 10 22 L 9 15 L 2 12 L 9 9 Z',
  'M 12 3 L 12 21 M 3 12 L 21 12','M 5 20 Q 6 7 12 3 Q 17 7 20 18',
  'M 4 20 L 10 4 L 20 19 M 7 14 L 16 12','M 5 5 L 19 5 L 19 19 L 6 19 Z M 8 10 L 16 9',
  'M 4 7 Q 12 16 20 7 M 4 19 Q 12 11 20 19','M 3 15 Q 12 3 21 10 Q 15 21 3 15 Z',
  'M 5 7 L 17 7 L 16 18 Q 11 21 6 18 Z M 17 9 Q 24 8 20 14 L 17 15',
  'M 4 8 Q 12 16 20 8 M 4 20 Q 12 12 20 20',
  'M 2 15 Q 7 7 12 14 Q 18 21 22 11','M 4 20 L 19 5 M 12 5 L 19 5 L 19 12',
  'M 5 19 L 8 7 L 14 14 L 19 4','M 3 12 Q 12 4 21 12 Q 12 20 3 12 Z',
  'M 3 16 Q 9 9 13 15 Q 18 20 22 10','M 5 14 Q 12 22 20 16 M 9 9 L 9 7 M 16 10 L 17 8',
  'M 4 20 L 19 4 M 12 4 L 19 4 L 19 11','M 5 14 Q 12 23 20 17 M 9 9 L 10 7 M 17 11 L 18 8',
  'M 3 18 L 10 8 L 14 16 L 22 7','M 5 8 Q 17 3 20 12 Q 19 22 9 20 Q 2 15 8 11 Q 14 9 16 15',
  'M 3 14 Q 8 5 13 13 Q 18 20 22 12','M 4 6 L 21 10 M 4 12 L 18 15 M 3 18 L 14 20',
];
export function Tapestry({entries,mode,progress=1}:{entries:Entry[];mode:'multi'|'dark'|'light';progress?:number}) {
  const palette=['#F0D52E','#F318B2','#26BB6E','#4B7CF0'];
  const hash=(s:string)=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
  return <Svg width="100%" height="100%" viewBox="0 0 240 240">
    {Array.from({length:36},(_,i)=>{
      const e=entries[i%Math.max(1,entries.length)];
      const n=hash(e?.id??String(i+7))+i*13;
      const color=mode==='dark'?'#282828':mode==='light'?'#F7F5F0':palette[i%7===3?1:i%11===8?2:i%13===2?3:0];
      return i<Math.ceil(36*progress)?<Path key={i} d={marks[n%marks.length]} transform={`translate(${(i%6)*40+8} ${Math.floor(i/6)*40+8})`} fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"/>:null;
    })}
  </Svg>;
}
