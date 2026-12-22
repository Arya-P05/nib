import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

export function useReducedMotion() {
  const [reduced,setReduced]=useState(false);
  useEffect(()=>{
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const subscription=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduced);
    return ()=>subscription.remove();
  },[]);
  return reduced;
}
export const inkEase=Easing.bezier(.23,1,.32,1);
export function FadeIn({children}:{children:React.ReactNode}) {
  const [opacity]=useState(()=>new Animated.Value(0));
  const reduced=useReducedMotion();
  useEffect(()=>{
    opacity.setValue(0);
    const animation=Animated.timing(opacity,{toValue:1,duration:reduced?150:220,easing:inkEase,useNativeDriver:true});
    animation.start();return ()=>animation.stop();
  },[opacity,reduced]);
  return <Animated.View style={{opacity}}>{children}</Animated.View>;
}
