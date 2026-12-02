'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {AnnouncementDialog} from './announcement-card';
import type {AnnouncementData} from '@/lib/announcement';
const STORAGE_KEY='auronix-popup-shown';
export function SiteAnnouncementPopup(){
 const path=usePathname();
 const [data,setData]=useState<AnnouncementData|null>(null),[visible,setVisible]=useState(false);
 useEffect(()=>{
  setVisible(false);
  if(['/admin','/seller','/partner','/api','/aio/chat','/reset-password','/forgot-password'].some(p=>path===p||path.startsWith(p+'/')))return;
  const controller=new AbortController();let timer:ReturnType<typeof setTimeout>;
  fetch('/api/public/popup',{cache:'no-store',signal:controller.signal}).then(r=>r.ok?r.json():null).then((popup:AnnouncementData|null)=>{
   if(!popup||popup.enabled!==true||controller.signal.aborted)return;
   const signature=JSON.stringify([popup.title,popup.message,popup.buttonHref]);
   if(popup.showOncePerSession){try{const seen=sessionStorage.getItem(STORAGE_KEY);if(seen==='1'||seen===signature)return;}catch{}}
   setData(popup);
   const n=Number(popup.delay ?? 700),delay=Number.isFinite(n)?Math.max(0,Math.min(10000,n)):700;
   timer=setTimeout(()=>{
    if(controller.signal.aborted||document.querySelector('[data-page-announcement]'))return;
    setVisible(true);
    if(popup.showOncePerSession){try{sessionStorage.setItem(STORAGE_KEY,signature);}catch{}}
   },delay);
  }).catch(()=>{});
  return()=>{controller.abort();clearTimeout(timer);};
 },[path]);
 return data?<AnnouncementDialog data={data} open={visible} onOpenChange={setVisible}/>:null;
}
