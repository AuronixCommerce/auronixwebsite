'use client';
import {useEffect,useState} from 'react';
import {useReducedMotion} from 'framer-motion';

export function useChatMotion(){
  const systemReduced=useReducedMotion();
  const [siteReduced,setSiteReduced]=useState(false);
  useEffect(()=>{
    const root=document.documentElement;
    const update=()=>setSiteReduced(root.dataset.acReduceMotion==='true');
    update();
    const observer=new MutationObserver(update);
    observer.observe(root,{attributes:true,attributeFilter:['data-ac-reduce-motion']});
    return()=>observer.disconnect();
  },[]);
  return Boolean(systemReduced||siteReduced);
}
