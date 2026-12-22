import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, View } from 'react-native';
import type { HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { captureRef } from 'react-native-view-shot';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import Svg, { Rect } from 'react-native-svg';
import { Hand, Icon, IconButton, Numeral } from '../components/ink';
import { Tapestry } from '../components/tapestry';
import { id, paper, yearMetrics } from '../lib/journal';
import { useJournal } from '../lib/store';
import { makeGif } from '../lib/gif';

type InkMode='multi'|'dark'|'light';
type Canvas='obsidian'|'paper'|'photo';
export default function Share() {
  const {year:raw}=useLocalSearchParams<{year?:string}>();
  const year=Number(raw)||new Date().getFullYear();
  const {entries}=useJournal();
  const m=yearMetrics(entries,year);
  const [ink,setInk]=useState<InkMode>('multi');
  const [canvas,setCanvas]=useState<Canvas>('obsidian');
  const [moving,setMoving]=useState(false);
  const [photo,setPhoto]=useState<string>();
  const [quote,setQuote]=useState(m.list.find(e=>e.highlightQuote)?.highlightQuote||'Every small evening worth remembering.');
  const [quotes,setQuotes]=useState(false);
  const [progress,setProgress]=useState(1);
  const [busy,setBusy]=useState(false);
  const [area,setArea]=useState({width:0,height:0});
  useEffect(()=>{
    if(!moving||busy) return;
    let frame=0;
    const timer=setInterval(()=>{frame=(frame+1)%8;setProgress((frame+1)/8);},500);
    return ()=>{clearInterval(timer);};
  },[moving,busy]);
  const card=useRef<HostInstance>(null);
  const w=Math.max(0,Math.min(area.width,area.height*9/16)),h=w*16/9;
  const dark=canvas!=='paper';
  const text=dark?'#F7F5F0':'#282828';
  const scale=w/350;
  async function choosePhoto() {
    try {
      const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:1});
      if(!r.canceled&&r.assets[0]){setPhoto(r.assets[0].uri);setCanvas('photo');}
    } catch {Alert.alert('Photo unavailable');}
  }
  async function shot(base64:boolean,width:number,height:number) {
    if(!card.current)throw new Error('Card unavailable');
    return captureRef(card.current,{format:'png',result:base64?'base64':'tmpfile',width,height,quality:1});
  }
  async function fileExport(animated:boolean) {
    if(!animated) {
      const uri=await shot(false,1179,2096);
      const file=new File(Paths.cache,`nib-${year}-${id()}.png`);
      await new File(uri).copy(file);return file.uri;
    }
    const frames:string[]=[];
    try {
      for(let i=1;i<=8;i++){
        setProgress(i/8);
        await new Promise<void>(resolve=>setTimeout(resolve,130));
        frames.push(await shot(true,360,640));
      }
      return await makeGif(frames);
    } finally {setProgress(1);}
  }
  async function exportCard(action:'copy'|'save'|'story') {
    if(busy)return;
    setBusy(true);
    try {
      if(action==='copy') {
        const data=await shot(true,1179,2096);
        await Clipboard.setImageAsync(data);
        Alert.alert('Copied','The still card is on your clipboard.');
      } else {
        if(action==='save') {
          const permission=await MediaLibrary.requestPermissionsAsync(true);
          if(!permission.granted){Alert.alert('Photo access needed','Allow adding photos to save your card.');return;}
        }
        const uri=await fileExport(moving);
        if(action==='save') {await MediaLibrary.Asset.create(uri);Alert.alert('Saved','Your card is in your photo library.');}
        else if(await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri,{mimeType:moving?'image/gif':'image/png',UTI:moving?'com.compuserve.gif':'public.png',dialogTitle:'Share your 9:16 keepsake'});
        else Alert.alert('Sharing unavailable');
      }
    } catch {Alert.alert('Export failed','Please try again.');}
    finally {setBusy(false);}
  }
  const swatch=(label:string,selected:boolean,child:React.ReactNode,fn:()=>void)=><Pressable key={label} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected}} disabled={busy} onPress={fn} style={{flexDirection:'row',alignItems:'center'}}>
    {selected&&<Hand style={{fontSize:23}}>(</Hand>}{child}{selected&&<Hand style={{fontSize:23}}>)</Hand>}
  </Pressable>;
  const circle=(c:string,square=false)=><View style={{width:20,height:20,borderRadius:square?5:12,backgroundColor:c,borderWidth:1,borderColor:'#C8C8C8',marginHorizontal:3}}/>;
  return <SafeAreaView style={{flex:1,backgroundColor:paper}} edges={['top','bottom']}>
    <View style={{alignItems:'flex-end',paddingHorizontal:16}}><IconButton name="close" label="Close share card" onPress={()=>router.back()}/></View>
    <View style={{flex:1,marginHorizontal:22,alignItems:'center',justifyContent:'center'}} onLayout={e=>setArea(e.nativeEvent.layout)}>
      {w>0&&<View style={{width:w,height:h,borderRadius:24,overflow:'hidden',backgroundColor:canvas==='photo'?'#171717':canvas==='paper'?paper:'#171717'}}>
        <View ref={card} collapsable={false} style={{flex:1,borderRadius:24,overflow:'hidden',backgroundColor:canvas==='photo'?'transparent':canvas==='paper'?paper:'#171717',paddingHorizontal:18*scale,paddingVertical:22*scale,alignItems:'center'}}>
          {canvas==='photo'&&photo&&<><Image source={{uri:photo}} style={{position:'absolute',width:w,height:h}} resizeMode="cover"/><View style={{position:'absolute',width:w,height:h,backgroundColor:'#00000066'}}/></>}
          <View style={{flexDirection:'row',alignItems:'center',gap:3}}><Icon name="nib" color={text} size={20*scale}/><Hand style={{fontSize:18*scale,color:text}}>nib</Hand></View>
          <View style={{flexDirection:'row',alignItems:'flex-end',gap:8*scale,marginTop:18*scale}}>
            <Numeral value={m.days} height={Math.min(72*scale,w*.32)} colors={ink==='multi'?['#4B7CF0','#26BB6E','#F318B2']:ink==='dark'?['#282828']:['#F7F5F0']}/>
            <Hand style={{fontSize:20*scale,color:dark?'#9D9D9D':'#707070'}}>{m.days===1?'day':'days'}</Hand>
          </View>
          <Pressable accessibilityLabel="Choose highlighted line" onPress={()=>setQuotes(true)} style={{marginTop:15*scale,alignItems:'center'}}>
            <Hand numberOfLines={3} style={{fontSize:15*scale,color:text,textAlign:'center'}}>“{quote}”</Hand>
          </Pressable>
          <View style={{flex:1,justifyContent:'center',width:'90%'}}>
            <View style={{aspectRatio:1,width:'100%'}}><Tapestry entries={m.list} mode={ink} progress={progress}/></View>
          </View>
          <Hand style={{fontSize:14*scale,color:dark?'#707070':'#9D9D9D'}}>{year}</Hand>
        </View>
      </View>}
    </View>
    <View style={{paddingHorizontal:20,paddingTop:12,paddingBottom:10,gap:9}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'}}>
        <View style={{flexDirection:'row',alignItems:'center'}}><Hand style={{fontSize:16,color:'#9D9D9D'}}>Ink: </Hand>
          {swatch('Multi ink',ink==='multi',<View style={{width:22,height:22,alignItems:'center',justifyContent:'center',flexDirection:'row',flexWrap:'wrap'}}>{['#D55D1C','#4B7CF0','#1C926D','#E521A8','#E7B429','#9367F1'].map(c=><View key={c} style={{width:6,height:6,borderRadius:4,backgroundColor:c,margin:0.5}}/>)}</View>,()=>setInk('multi'))}
          {swatch('Dark ink',ink==='dark',circle('#282828'),()=>setInk('dark'))}
          {swatch('Light ink',ink==='light',circle('#F2F2F2'),()=>setInk('light'))}
        </View>
        <View style={{flexDirection:'row',alignItems:'center'}}><Hand style={{fontSize:16,color:'#9D9D9D'}}>Canvas: </Hand>
          {swatch('Obsidian canvas',canvas==='obsidian',circle('#171717',true),()=>setCanvas('obsidian'))}
          {swatch('Paper canvas',canvas==='paper',circle('#F2F2F2',true),()=>setCanvas('paper'))}
          {swatch('Photo overlay',canvas==='photo',<Svg width={20} height={20} style={{marginHorizontal:3}}>{Array.from({length:16},(_,i)=><Rect key={i} x={i%4*5} y={Math.floor(i/4)*5} width={5} height={5} fill={(i+Math.floor(i/4))%2?'#D6D6D6':'#FAFAFA'}/>)}</Svg>,()=>void choosePhoto())}
        </View>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <Hand onPress={()=>{setMoving(false);setProgress(1);}} style={{color:moving?'#9D9D9D':'#282828'}}>{moving?'still':'( still )'}</Hand>
          <Hand onPress={()=>setMoving(true)} style={{color:moving?'#282828':'#9D9D9D'}}>{moving?'( moving )':'moving'}</Hand>
        </View>
        <View style={{flexDirection:'row'}}>
          {(['copy','save','story'] as const).map(a=><IconButton key={a} name={a==='save'?'download':a==='story'?'instagram':'copy'} label={a==='story'?'Share story':a} onPress={()=>void exportCard(a)}/>)}
        </View>
      </View>
      {busy&&<Hand style={{fontSize:14,color:'#707070'}}>Preparing your card…</Hand>}
    </View>
    <Modal visible={quotes} transparent animationType="slide" onRequestClose={()=>setQuotes(false)}>
      <View style={{flex:1,justifyContent:'flex-end',backgroundColor:'#00000038'}}>
        <Pressable style={{flex:1}} onPress={()=>setQuotes(false)}/>
        <View style={{backgroundColor:'#FAFAFA',borderTopLeftRadius:28,borderTopRightRadius:28,padding:22,paddingBottom:38}}>
          <Hand style={{fontSize:24}}>Choose a line</Hand>
          <ScrollView style={{maxHeight:280}}>{m.list.flatMap(e=>[e.highlightQuote,...e.body.split(/\n+/).filter(Boolean)]).filter((s):s is string=>!!s).map((s,i)=><Hand key={i} numberOfLines={3} style={{fontSize:17,paddingVertical:8}} onPress={()=>{setQuote(s);setQuotes(false);}}>{s}</Hand>)}</ScrollView>
          <Hand style={{color:'#707070'}} onPress={()=>setQuotes(false)}>Cancel</Hand>
        </View>
      </View>
    </Modal>
  </SafeAreaView>;
}
