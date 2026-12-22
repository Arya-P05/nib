import React, { useState } from 'react';
import { View, TextInput, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Hand, IconButton } from '../components/ink';
import { charcoal, inks, paper } from '../lib/journal';
import { useJournal } from '../lib/store';

export default function Search() {
  const [query,setQuery]=useState('');
  const {entries}=useJournal();
  const matches=entries.filter(e=>[e.title,e.body,...e.tags,...e.voiceMemos.map(v=>v.transcript??'')].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <SafeAreaView style={{flex:1,backgroundColor:paper,paddingHorizontal:20}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}><IconButton name="back" label="Back" onPress={()=>router.back()}/><Hand style={{fontSize:24}}>Search</Hand></View>
    <TextInput autoFocus placeholder="Find a word or tag…" placeholderTextColor="#9D9D9D" value={query} onChangeText={setQuery} style={{fontFamily:'Schoolbell',fontSize:22,color:charcoal,padding:12,borderBottomWidth:1,borderColor:'#D6D6D6'}}/>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingVertical:16,gap:16}}>
      {matches.map(e=><Pressable key={e.id} onPress={()=>router.push({pathname:'/compose',params:{date:e.dateISO,entryId:e.id}})}>
        <Hand style={{fontSize:22,color:inks[e.moodInk].color}}>{e.title||'Untitled entry'}</Hand><Hand style={{fontSize:15,color:'#707070'}}>{e.dateISO}</Hand>
      </Pressable>)}
      {!matches.length&&<Hand style={{color:'#707070'}}>No entries found.</Hand>}
    </ScrollView>
  </SafeAreaView>;
}
