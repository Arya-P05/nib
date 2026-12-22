import React, { useEffect, useState } from 'react';
import { Alert, BackHandler, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Action, Hand, IconButton, type IconName } from '../components/ink';
import { MoodSelector } from '../components/mood';
import { keepPhoto, MemoCard, Recorder } from '../components/media';
import { charcoal, displayDate, id, inkKeys, inks, newEntry, paper, today, type Entry, type Ink } from '../lib/journal';
import { useJournal } from '../lib/store';

const prompts=['What small moment would you like to remember?','What surprised you today?','What are you carrying into tomorrow?','Where did you feel most at ease?'];
export default function ComposeRoute() {
  const params=useLocalSearchParams<{date?:string;entryId?:string}>();
  const {entries,ready}=useJournal();
  if(!ready) return null;
  const existing=entries.find(e=>e.id===params.entryId);
  return <Composer key={params.entryId??params.date??'today'} initial={existing??newEntry(/^\d{4}-\d{2}-\d{2}$/.test(params.date??'')?params.date!:today())}/>;
}
type Panel = 'record'|'tags'|'quote'|'location'|null;
function Composer({initial}:{initial:Entry}) {
  const {save,remove}=useJournal();
  const [entry,setEntry]=useState(initial);
  const [panel,setPanel]=useState<Panel>(null);
  const [field,setField]=useState('');
  const [saving,setSaving]=useState(false);
  const [promptIndex,setPromptIndex]=useState(0);
  const ink=inks[entry.moodInk];
  const patch=(value:Partial<Entry>)=>setEntry(e=>({...e,...value}));
  const hasContent=!!(entry.title.trim()||entry.body.trim()||entry.voiceMemos.length||entry.attachments.length||entry.tags.length);
  async function finish() {
    if(saving) return;
    setSaving(true);
    try {if(hasContent) await save(entry); else if(initial.title||initial.body||initial.voiceMemos.length||initial.attachments.length) await remove(initial.id); router.back();}
    catch {Alert.alert('Could not save','Your page is still open. Please try again.');setSaving(false);}
  }
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(panel){setPanel(null);return true;}void finish();return true;});return()=>sub.remove();});
  function openPanel(p:Panel) {
    setField(p==='tags'?entry.tags.join(', '):p==='quote'?entry.highlightQuote??'':p==='location'?entry.locationLabel??'':'');
    setPanel(p);
  }
  async function photo() {
    try {
      const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.85});
      if(result.canceled) return;
      const asset=result.assets[0];
      if(!asset) return;
      const uri=await keepPhoto(asset.uri);
      setEntry(e=>({...e,attachments:[...e.attachments,{id:id(),uri,note:'',tags:[]}]}));
    } catch {Alert.alert('Photo could not be added','Please try again.');}
  }
  function applyField() {
    if(panel==='tags') patch({tags:[...new Set(field.split(/[,\s]+/).map(t=>t.replace(/^#/,'').trim()).filter(Boolean))]});
    if(panel==='quote') patch({highlightQuote:field.trim()});
    if(panel==='location') patch({locationLabel:field.trim()});
    setPanel(null);
  }
  const tools: {name:IconName;label:string;run:()=>void}[]=[
    {name:'photo',label:'Add photo',run:()=>void photo()},
    {name:'mic',label:'Record voice memo',run:()=>openPanel('record')},
    {name:'inkdrop',label:'Choose mood ink',run:()=>Alert.alert('Mood ink','Choose a mood',[
      ...inkKeys.map(k=>({text:inks[k].label,onPress:()=>patch({moodInk:k as Ink})})),{text:'Cancel',style:'cancel'}
    ])},
    {name:'hash',label:'Edit tags',run:()=>openPanel('tags')},
    {name:'spark',label:'Insert reflection prompt',run:()=>{const p=prompts[promptIndex%prompts.length];setPromptIndex(i=>i+1);patch({body:entry.body+(entry.body?'\n\n':'')+p+'\n'});}},
  ];
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={['top','bottom']}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      <View style={{height:50,paddingHorizontal:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <IconButton name="back" label="Back and save" onPress={()=>void finish()}/>
        <View pointerEvents="none" style={{position:'absolute',left:70,right:70,alignItems:'center'}}><Hand style={{fontSize:20}}>{displayDate(entry.dateISO)}</Hand></View>
        <Action small label="Done" disabled={saving} onPress={()=>void finish()}/>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:24,paddingBottom:28}}>
        <MoodSelector value={entry.moodInk} onChange={moodInk=>patch({moodInk})}/>
        <TextInput value={entry.title} onChangeText={title=>patch({title})} placeholder="A title for today" placeholderTextColor="#9D9D9D" style={{fontFamily:'Schoolbell',fontSize:28,color:charcoal,padding:0,marginTop:6}}/>
        <Hand onPress={()=>openPanel('location')} style={{fontSize:14,color:'#9D9D9D',marginTop:8,marginBottom:20}}>{new Date(entry.createdAt).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).toLowerCase()}{entry.locationLabel?'  ·  '+entry.locationLabel:'  ·  add location'}</Hand>
        <TextInput multiline value={entry.body} onChangeText={body=>patch({body})} placeholder="Begin anywhere…" placeholderTextColor="#9D9D9D" textAlignVertical="top" style={{fontFamily:'MonaSans',fontSize:14.5,lineHeight:24,color:charcoal,minHeight:130,padding:0}}/>
        <View style={{gap:16,marginTop:12}}>
          {entry.voiceMemos.map(v=><MemoCard key={v.id} memo={v} ink={entry.moodInk} onChange={next=>setEntry(e=>({...e,voiceMemos:e.voiceMemos.map(m=>m.id===v.id?next:m)}))} onRemove={()=>patch({voiceMemos:entry.voiceMemos.filter(m=>m.id!==v.id)})}/>)}
          {entry.attachments.map(a=><View key={a.id} style={{flexDirection:'row',alignItems:'center',gap:12}}>
            <View style={{width:'53%',backgroundColor:'#FAFAFA',padding:7,borderWidth:1,borderColor:'#D6D6D6',transform:[{rotate:'-1.4deg'}]}}>
              <Image source={{uri:a.uri}} style={{width:'100%',aspectRatio:1.2}} resizeMode="cover"/>
              <View style={{position:'absolute',top:-5,alignSelf:'center',width:44,height:12,backgroundColor:'#D6D6D6AA'}}/>
            </View>
            <View style={{flex:1,gap:4}}>
              <TextInput multiline value={a.note} placeholder="Margin note" onChangeText={note=>patch({attachments:entry.attachments.map(x=>x.id===a.id?{...x,note}:x)})} style={{fontFamily:'Schoolbell',color:'#707070'}}/>
              <Hand style={{fontSize:14,color:'#707070'}} onPress={()=>patch({attachments:entry.attachments.filter(x=>x.id!==a.id)})}>Remove photo</Hand>
            </View>
          </View>)}
          {!!entry.tags.length&&<Hand style={{color:inks.emerald.color,fontSize:16}} onPress={()=>openPanel('tags')}>{entry.tags.map(t=>'#'+t).join('  ')}</Hand>}
          <Hand style={{fontSize:15,color:'#707070'}} onPress={()=>openPanel('quote')}>{entry.highlightQuote?'Edit highlighted line':'Choose a line for your recap'}</Hand>
        </View>
      </ScrollView>
      <View style={{borderTopWidth:1,borderColor:'#28282810',flexDirection:'row',justifyContent:'space-around',paddingVertical:4}}>
        {tools.map(t=><IconButton key={t.name} name={t.name} label={t.label} onPress={t.run} color={t.name==='mic'&&entry.voiceMemos.length?ink.color:charcoal}/>)}
      </View>
    </KeyboardAvoidingView>
    <Modal visible={panel!==null} transparent animationType="slide" onRequestClose={()=>setPanel(null)}>
      <View style={{flex:1,justifyContent:'flex-end',backgroundColor:'#00000038'}}>
        <Pressable style={{flex:1}} onPress={()=>{if(panel!=='record')setPanel(null);}}/>
        <View style={{backgroundColor:'#FAFAFA',borderTopLeftRadius:28,borderTopRightRadius:28,padding:22,paddingBottom:38,gap:12}}>
          <View style={{width:36,height:4,borderRadius:4,backgroundColor:'#C8C8C8',alignSelf:'center'}}/>
          {panel==='record'?<Recorder onCancel={()=>setPanel(null)} onAdd={v=>{setEntry(e=>({...e,voiceMemos:[...e.voiceMemos,v]}));setPanel(null);}}/>:<>
            <Hand style={{fontSize:24}}>{panel==='tags'?'Tags':panel==='quote'?'Highlighted line':'Location'}</Hand>
            <TextInput multiline={panel==='quote'} value={field} onChangeText={setField} placeholder={panel==='tags'?'travel, books':panel==='quote'?'A line from your entry…':'City or place'} style={{fontFamily:'MonaSans',fontSize:16,color:charcoal,borderBottomWidth:1,borderColor:'#D6D6D6',paddingVertical:8}}/>
            <View style={{flexDirection:'row',justifyContent:'space-between'}}><Hand onPress={()=>setPanel(null)}>Cancel</Hand><Action small label="Done" onPress={applyField}/></View>
          </>}
        </View>
      </View>
    </Modal>
  </SafeAreaView>;
}
