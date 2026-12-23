"use client";
import Image from "next/image";
import {useState} from "react";
import { Check, ChevronDown, Search, Globe2, Loader2 } from "lucide-react";
import { DeveloperLogo } from "@/components/developers/brand";
import { sourceActivityItems } from "@/lib/aio/source-activity";
import type { AioSource, AioStreamEvent } from "@/lib/aio/types";

export function AISearchActivity({ sources, active = false }: { sources: AioSource[]; active?: boolean }) {
  const items = sourceActivityItems(sources);
  if (!items.length) return null;
  return <details className="aio-search-activity" open={active ? true : undefined}>
    <summary><Search size={13} aria-hidden="true" /><span>{active ? "Searching Auronix knowledge" : "Sources checked"}</span><ChevronDown size={13} aria-hidden="true" /></summary>
    <ul aria-label="Retrieved website sources">{items.map(item => <li key={item.key}>
      {active ? <span className="aio-search-pulse" aria-hidden="true" /> : <Check size={12} aria-hidden="true" />}
      <span className="aio-search-verb">{active ? "Searching" : "Checked"}</span>
      {item.developer ? <DeveloperLogo /> : <span className="aio-search-page">{item.title}</span>}
    </li>)}</ul>
  </details>;
}

export function WebSiteIcon({url}:{url?:string}){
 const [failed,setFailed]=useState(false);let host='';try{host=new URL(url||'').hostname;}catch{}
 return host&&!failed?<Image unoptimized src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`} width={18} height={18} alt="" referrerPolicy="no-referrer" loading="lazy" onError={()=>setFailed(true)}/>:<Globe2 size={16} aria-hidden="true"/>;
}
export function AIOWebSearchActivity({event,sources}:{event?:Extract<AioStreamEvent,{type:'web_search'}>;sources:AioSource[]}){
 const websites=sources.filter(source=>source.id.startsWith('web:'));
 if(!event&&!websites.length)return null;
 const phase=event?.phase||'complete';
 return <div className="aio-snuze-search" data-phase={phase} role="status">
  <Image unoptimized src="/snuzeiiii/mark.svg" width={24} height={24} alt="Snuzeiiii logo"/>
  <div><strong>{phase==='searching'?'Searching with Snuzeiiii…':phase==='failed'?'Snuzeiiii search unavailable':websites.length?'Snuzeiiii search results retrieved':'Snuzeiiii returned no results'}</strong>{event?.query&&<small>{event.query}</small>}
   {!!websites.length&&<span className="aio-snuze-site-icons" aria-label="Websites found">{websites.slice(0,6).map(source=><span key={source.id} title={source.title}><WebSiteIcon url={source.url}/></span>)}</span>}
  </div>{phase==='searching'&&<Loader2 className="aio-snuze-spin" size={16} aria-hidden="true"/>}
 </div>;
}
