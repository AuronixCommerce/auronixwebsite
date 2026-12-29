"use client";
import Image from "next/image";
import {memo} from "react";
import { Check, ChevronDown, Search, ArrowUpRight, AlertCircle } from "lucide-react";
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

type SearchEvent = Extract<AioStreamEvent,{type:"web_search"}>;

function destination(source:AioSource) {
  if (!source.id.startsWith("web:") || !source.url) return [];
  try {
    const url=new URL(source.url);
    if (!["https:","http:"].includes(url.protocol) || url.username || url.password) return [];
    return [{ id:source.id, href:url.href, title:source.title, host:url.hostname.replace(/^www\./,"") }];
  } catch { return []; }
}

export const AIOWebSearchActivity = memo(function AIOWebSearchActivity({
  event,sources,pending=false,
}:{event?:SearchEvent;sources:AioSource[];pending?:boolean}) {
  // Completion can precede individual source events on the SSE stream.
  const results=(event?.sources?.length ? event.sources : sources).flatMap(destination);
  if(!event && !results.length)return null;
  // A restored or interrupted turn may have missed its final web_search event.
  // Only show a spinner while the current stream is awaiting search results.
  const phase=event?.phase==="searching" && !pending
    ? (results.length ? "complete" : "interrupted")
    : event?.phase || "complete";
  const loading=phase==="searching";
  const failed=phase==="failed" || phase==="interrupted";
  const label=loading?"Searching with Scout":phase==="interrupted"?"Search interrupted":failed?"Scout unavailable":
    results.length?"Scout":"No web results";
  const hosts=Array.from(new Set(results.map(item=>item.host)));
  return <section className="snz-search" data-phase={phase} aria-label="Scout web search">
    <div className="snz-title" role="status" aria-atomic="true">
      <span className="snz-orbit" aria-hidden="true">
        <Image unoptimized src="/snuzeiiii/mark.svg" width={26} height={26} alt=""/>
        <i/><i/>
      </span>
      <div className="snz-copy">
        <strong>{label}</strong>
        {event?.query && <span dir="auto" title={event.query}>{event.query}</span>}
      </div>
      {loading ? <span className="snz-wave" aria-hidden="true">{[0,1,2,3,4].map(i=><i key={i}/>)}</span> :
        failed ? <AlertCircle size={17} aria-hidden="true"/> :
        results.length>0 && <span className="snz-total">{results.length} {results.length===1?"result":"results"}</span>}
    </div>
    {loading && <span className="snz-track" aria-hidden="true"><i/></span>}
    {phase==="complete" && results.length>0 && <details className="snz-evidence">
      <summary>
        <span className="snz-stack" aria-hidden="true">{hosts.slice(0,3).map(host=>
          <i key={host}>{host[0].toUpperCase()}</i>)}</span>
        <span>View sources</span><ChevronDown size={15} aria-hidden="true"/>
      </summary>
      <ol>{results.map(item=><li key={item.id}>
        <a href={item.href} target="_blank" rel="noopener noreferrer">
          <span><b dir="auto">{item.title||item.host}</b><small>{item.host}</small></span>
          <ArrowUpRight size={16} aria-hidden="true"/>
        </a>
      </li>)}</ol>
    </details>}
  </section>;
});
