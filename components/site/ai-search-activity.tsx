"use client";
import Image from "next/image";
import {useState} from "react";
import { Check, ChevronDown, Search, Globe2 } from "lucide-react";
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

function WebSiteIcon({url}:{url?:string}){
 const [failed,setFailed]=useState(false);let host='';try{host=new URL(url||'').hostname;}catch{}
 return host&&!failed?<Image unoptimized src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`} width={18} height={18} alt="" referrerPolicy="no-referrer" loading="lazy" onError={()=>setFailed(true)}/>:<Globe2 size={16} aria-hidden="true"/>;
}
export function AIOWebSearchActivity({event,sources}:{event?:Extract<AioStreamEvent,{type:'web_search'}>;sources:AioSource[]}){
 const websites=sources.filter(source=>source.id.startsWith('web:'));
 if(!event&&!websites.length)return null;
 const phase=event?.phase||'complete';
 const host=(url?:string)=>{try{return new URL(url||'').hostname.replace(/^www\./,'');}catch{return 'website';}};
 return <div className="snz-search" data-phase={phase} role="status">
  <div className="snz-head">
   <span className="snz-mark"><Image unoptimized src="/snuzeiiii/mark.svg" width={30} height={30} alt="Snuzeiiii logo"/></span>
   <div><strong>{phase==='searching'?'Searching with Snuzeiiii…':phase==='failed'?'Snuzeiiii search unavailable':websites.length?'Snuzeiiii search results retrieved':'Snuzeiiii returned no results'}</strong>{event?.query&&<small>{event.query}</small>}</div>
   {!!websites.length&&<span className="snz-count">{websites.length} {websites.length===1?'site':'sites'}</span>}
  </div>
  {phase!=='failed'&&<ol className="snz-steps" aria-hidden="true">{['Search','Sources','Answer'].map((label,i)=><li key={label} data-on={i<=(phase==='searching'?0:2)}>{label}</li>)}</ol>}
  {phase==='searching'&&<><span className="snz-skeleton" aria-hidden="true"><i/><i/><i/></span><span className="snz-beam" aria-hidden="true"/></>}
  {!!websites.length&&<ul className="snz-sites" aria-label="Websites found">{websites.slice(0,6).map((source,i)=><li key={source.id} title={source.title} style={{animationDelay:`${i*90}ms`}}><WebSiteIcon url={source.url}/>{host(source.url)}</li>)}</ul>}
 </div>;
}
