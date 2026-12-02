"use client";
import { Component, useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Search } from "lucide-react";
import { Dialog,DialogContent,DialogTitle,DialogDescription } from "@/components/ui/dialog";
import Link from "next/link";
const LazyCommand = dynamic(
  () => import("./search").then((m) => m.CommandPalette),
  { ssr: false },
);
export function openSearch(query = "") {
  window.dispatchEvent(new CustomEvent("auronix:search", { detail: { query } }));
}
export function SearchField({
  className = "",
  label = "Search Auronix",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => openSearch()}
      className={`ac-search-field ${className}`}
    >
      <Search size={19} />
      <span>{label}</span>
      <kbd>⌘ K</kbd>
    </button>
  );
}
export const GlobalSearch = SearchField;
class SearchBoundary extends Component<{children:ReactNode;onClose:()=>void},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<Dialog open onOpenChange={v=>{if(!v)this.props.onClose();}}><DialogContent className="ax-search-dialog ax-search-fallback"><DialogTitle>Search is taking a break</DialogTitle><DialogDescription>Your current page is still available. You can explore our guides or try search again.</DialogDescription><Link href="/help" onClick={this.props.onClose}>Open the help center</Link><button type="button" onClick={this.props.onClose}>Close search</button></DialogContent></Dialog>:this.props.children;}
}
export function SearchHost() {
  const [activated,setActivated]=useState(false),[initialQuery,setInitialQuery]=useState('');
  useEffect(()=>{
    const show=(event:Event)=>{const value=(event as CustomEvent).detail?.query;setInitialQuery(typeof value==='string'?value.slice(0,200):'');setActivated(true);};
    const key=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setInitialQuery('');setActivated(value=>!value);}};
    window.addEventListener('auronix:search',show);window.addEventListener('keydown',key);
    return()=>{window.removeEventListener('auronix:search',show);window.removeEventListener('keydown',key);};
  },[]);
  return activated?<SearchBoundary onClose={()=>setActivated(false)}><LazyCommand initialQuery={initialQuery} onClose={()=>setActivated(false)}/></SearchBoundary>:null;
}
