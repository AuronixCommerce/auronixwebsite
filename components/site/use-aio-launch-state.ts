'use client';
import {useEffect,useState} from 'react';
import {AIO_LAUNCH_AT,aioThreeLaunched} from '@/lib/aio/launch';

export function useAioLaunchState(){
  const [launched,setLaunched]=useState(false);
  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout>;
    const refresh=()=>{clearTimeout(timer);const now=Date.now();setLaunched(aioThreeLaunched(now));if(now<AIO_LAUNCH_AT)timer=setTimeout(refresh,Math.min(AIO_LAUNCH_AT-now+25,2147483647));};
    refresh();document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);
    return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh);};
  },[]);
  return launched;
}
