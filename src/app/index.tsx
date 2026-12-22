import React, { useState } from 'react';
import { View, Pressable, ScrollView, useWindowDimensions, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { FadeIn } from '../components/motion';
import { Action, Dot, Hand, Icon, IconButton, Numeral } from '../components/ink';
import { charcoal, dateKey, inks, monthDays, paper, parseDate, today, words } from '../lib/journal';
import { useJournal } from '../lib/store';
import { exportJournal } from '../lib/export';

type Period = 'd'|'m'|'y';
export default function Home() {
  const {entries,ready} = useJournal();
  const [selected,setSelected] = useState(today);
  const [period,setPeriod] = useState<Period>('m');
  const {width} = useWindowDimensions();
  const date=parseDate(selected), year=date.getFullYear();
  const prefix=period==='y'?selected.slice(0,4):period==='m'?selected.slice(0,7):selected;
  const visible=entries.filter(e=>e.dateISO.startsWith(prefix));
  const dayCount=new Set(visible.map(e=>e.dateISO)).size;
  const wordCount=visible.reduce((n,e)=>n+words(e.body),0);
  const {offset,days}=monthDays(date);
  const current=today();
  const step=(n:number)=>{
    const next=new Date(date);
    if(period==='d') next.setDate(next.getDate()+n);
    else if(period==='m') {next.setDate(1);next.setMonth(next.getMonth()+n);}
    else {next.setDate(1);next.setMonth(0);next.setFullYear(next.getFullYear()+n);}
    if(dateKey(next)<=current) setSelected(dateKey(next));
  };
  const canNext=period==='d'?selected<current:period==='m'?selected.slice(0,7)<current.slice(0,7):selected.slice(0,4)<current.slice(0,4);
  const open=(day:string)=> {
    const found=entries.find(e=>e.dateISO===day);
    router.push({pathname:'/compose',params:{date:day,...(found?{entryId:found.id}:{})}});
  };
  const menu=()=>Alert.alert('Journal','Choose an action',[
    {text:'Cancel',style:'cancel'},
    {text:'Export JSON',onPress:()=>void exportJournal(entries,'json').catch(()=>Alert.alert('Export failed','Please try again.'))},
    {text:'Export Markdown',onPress:()=>void exportJournal(entries,'md').catch(()=>Alert.alert('Export failed','Please try again.'))},
    {text:'Year recap',onPress:()=>router.push({pathname:'/year',params:{year:String(year)}})},
  ]);
  const label=period==='y'?String(year):period==='m'?selected.slice(0,7).replace('-','/'):selected.replaceAll('-','/');
  const cell=(width-80)/7;
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={['top','bottom']}>
    <View style={{flex:1,paddingHorizontal:20}}>
      <View style={{height:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <IconButton name="bento" label="Year recap" onPress={()=>router.push({pathname:'/year',params:{year:String(year)}})}/>
        <View style={{flexDirection:'row',gap:4}}><IconButton name="search" label="Search journal" onPress={()=>router.push('/search')}/><IconButton name="more" label="More options" onPress={menu}/></View>
      </View>
      <ScrollView style={{flex:1}} contentContainerStyle={{paddingTop:Math.min(40,width*.10),paddingBottom:16}} keyboardShouldPersistTaps="handled">
        <View style={{alignItems:'center'}}>
          <View style={{flexDirection:'row',alignItems:'flex-end',gap:12}}>
            <Numeral value={dayCount} height={78}/>
            <Hand style={{fontSize:26,color:'#9D9D9D',marginBottom:1}}>{dayCount===1?'day':'days'}</Hand>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',gap:20,marginTop:22}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:5}}><Icon name="hash" size={16} color={inks.vermilion.color}/><Hand>{visible.length} {visible.length===1?'entry':'entries'}</Hand></View>
            <View style={{flexDirection:'row',alignItems:'center',gap:5}}><Icon name="feather" size={16} color={inks.vermilion.color}/><Hand>{wordCount.toLocaleString('en-US')} words</Hand></View>
          </View>
        </View>
        {period==='m' && <FadeIn key={prefix}><View style={{marginTop:34,alignItems:'center'}}>
          <View style={{width:cell*7,flexDirection:'row'}}>{['S','M','T','W','T','F','S'].map((s,i)=><View key={i} style={{width:cell,alignItems:'center'}}><Hand style={{color:'#9D9D9D',fontSize:17}}>{s}</Hand></View>)}</View>
          <View style={{width:cell*7,flexDirection:'row',flexWrap:'wrap',marginTop:12}}>
            {Array.from({length:offset},(_,i)=><View key={'blank'+i} style={{width:cell,height:cell*1.13}}/>)}
            {days.map(day=>{
              const entry=entries.find(e=>e.dateISO===day);
              const color=entry?inks[entry.moodInk].color:day>current?'#DCDCDC':'#CFCFCF';
              return <Pressable key={day} accessibilityRole="button" accessibilityLabel={day+(entry?', journal entry':'')} disabled={day>current} onPress={()=>open(day)} style={{width:cell,height:cell*1.13,alignItems:'center',justifyContent:'center'}}><Dot color={color} size={entry?12:10} ring={day===current}/></Pressable>;
            })}
          </View>
        </View></FadeIn>}
        {period==='y' && <View style={{marginTop:32,gap:12}}>{Array.from({length:12},(_,i)=>{
          const key=`${year}-${String(i+1).padStart(2,'0')}`;
          return <Pressable key={key} disabled={key>current.slice(0,7)} onPress={()=>{setSelected(key+'-01');setPeriod('m')}} style={{flexDirection:'row',justifyContent:'space-between',paddingHorizontal:12,paddingVertical:5}}>
            <Hand>{new Date(year,i,1).toLocaleDateString('en-US',{month:'long'})}</Hand><Hand style={{color:'#707070'}}>{new Set(entries.filter(e=>e.dateISO.startsWith(key)).map(e=>e.dateISO)).size} days</Hand>
          </Pressable>;
        })}</View>}
        {period==='d' && <View style={{marginTop:32,gap:12}}>{visible.length ? visible.map(e=><Pressable key={e.id} onPress={()=>router.push({pathname:'/compose',params:{date:e.dateISO,entryId:e.id}})} style={{padding:12}}><Hand style={{color:inks[e.moodInk].color,fontSize:23}}>{e.title||'Untitled entry'}</Hand><Hand style={{color:'#707070',fontSize:16}} numberOfLines={2}>{e.body}</Hand></Pressable>) : <Hand style={{textAlign:'center',color:'#707070'}}>A quiet page. Write when you’re ready.</Hand>}</View>}
      </ScrollView>
      <View style={{alignItems:'center',paddingTop:8,paddingBottom:12,gap:12}}>
        <View style={{flexDirection:'row',gap:27}}>{(['d','m','y'] as const).map(p=><Pressable key={p} accessibilityRole="button" accessibilityLabel={{d:'Day',m:'Month',y:'Year'}[p]} onPress={()=>setPeriod(p)} style={{minWidth:24,alignItems:'center'}}><Hand style={{fontSize:period===p?23:21,color:period===p?charcoal:'#9D9D9D'}}>{p}</Hand></Pressable>)}</View>
        <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
          <IconButton name="back" label="Previous period" onPress={()=>step(-1)} size={19}/>
          <Icon name="calendar" color={inks.vermilion.color} size={17}/><Hand>{label}</Hand>
          <IconButton name="next" label="Next period" onPress={()=>canNext&&step(1)} color={canNext?charcoal:'#D6D6D6'} size={19}/>
        </View>
        <Action label="Write today" onPress={()=>open(current)} disabled={!ready}/>
      </View>
    </View>
  </SafeAreaView>;
}
