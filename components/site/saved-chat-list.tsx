"use client";
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {onAuthStateChanged} from 'firebase/auth';
import {auth} from '@/lib/firebase';
import {userFacingError} from '@/lib/user-facing-error';
import {BROWSER_HISTORY_EVENT,readBrowserConversations,updateBrowserConversationTitle} from '@/lib/aio/browser-history';
import {Search,RefreshCw,Pencil,MessageSquare} from 'lucide-react';
export type SavedConversationSelection={id:string;messages:any[];title?:string;titleSource?:'ai'|'manual'|'pending';titleTurns?:number};
export function SavedChatList({onOpen}:{onOpen:(chat:SavedConversationSelection)=>void}){
 const [signedIn,setSignedIn]=useState(false),[ready,setReady]=useState(false),[query,setQuery]=useState(''),[chats,setChats]=useState<any[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[renaming,setRenaming]=useState(''),[title,setTitle]=useState(''),[active,setActive]=useState('');
 const owner=useRef(''),sequence=useRef(0),titleAttempts=useRef(new Set<string>()),titleControllers=useRef(new Set<AbortController>());
 async function api(path='',init?:RequestInit){const user=auth.currentUser;if(!user)throw Error('Sign in to sync history.');const token=await user.getIdToken();const r=await fetch(`/api/aio/conversations${path}`,{...init,headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},cache:'no-store'});const d=await r.json();if(!r.ok)throw Object.assign(Error(d.error||'Unable to load your conversations.'),{status:r.status});return d;}
 async function refresh(){
  if(!owner.current)return;
  const version=++sequence.current,currentOwner=owner.current;
  const local=readBrowserConversations(window.localStorage,currentOwner).filter(c=>!query||`${c.title} ${c.messages.map(m=>m.content).join(' ')}`.toLowerCase().includes(query.toLowerCase().slice(0,200))).map(c=>({...c,remote:false,pinnedCount:c.messages.filter(m=>m.pinned).length}));
  setChats(local);
  if(!auth.currentUser){setError('');return;}
  try{
   const d=await api(`?q=${encodeURIComponent(query)}`);if(version!==sequence.current||owner.current!==currentOwner)return;
   const merged=new Map<string,any>(local.map(c=>[c.id,c]));
   for(const c of Array.isArray(d.conversations)?d.conversations:[]){
    const cached=merged.get(c.id);const keepLocalTitle=cached?.titleSource==='manual'&&c.titleSource!=='manual';
    merged.set(c.id,{...cached,...c,remote:true,...(keepLocalTitle?{title:cached.title,titleSource:'manual'}:{})});
    if(['ai','manual'].includes(c.titleSource))updateBrowserConversationTitle(window.localStorage,currentOwner,c.id,c.title,c.titleSource,c.titleTurns);
   }
   setChats(Array.from(merged.values()).sort((a,b)=>b.lastMessageAt-a.lastMessageAt).slice(0,50));setError('');
  }catch(e){if(version===sequence.current&&owner.current===currentOwner)setError(userFacingError(e,'Account history could not be loaded. Browser-saved conversations are still available.'));}
 }
 useEffect(()=>onAuthStateChanged(auth,user=>{sequence.current++;titleControllers.current.forEach(c=>c.abort());titleControllers.current.clear();titleAttempts.current.clear();owner.current=user?.uid||'guest';setSignedIn(!!user);setReady(true);setChats([]);setActive('');setError('');void refresh();}),[]);
 useEffect(()=>{if(!ready)return;const timer=setTimeout(()=>void refresh(),250);return()=>clearTimeout(timer);},[query,ready]);
 useEffect(()=>{const update=()=>void refresh(),reset=()=>setActive('');window.addEventListener('aio-workspace-updated',update);window.addEventListener(BROWSER_HISTORY_EVENT,update);window.addEventListener('aio-workspace-new',reset);return()=>{window.removeEventListener('aio-workspace-updated',update);window.removeEventListener(BROWSER_HISTORY_EVENT,update);window.removeEventListener('aio-workspace-new',reset);};},[query]);
 useEffect(()=>{if(!signedIn||!chats.some(c=>c.remote&&c.titleStatus==='pending'))return;const timer=setTimeout(()=>void refresh(),3000);return()=>clearTimeout(timer);},[chats,signedIn]);
 useEffect(()=>{
  const currentOwner=owner.current;if(!ready||!currentOwner)return;
  const pending=chats.filter(c=>!c.remote&&c.titleSource==='pending'&&c.messages?.some((m:any)=>m.role==='assistant')&&!titleAttempts.current.has(currentOwner+':'+c.id)).slice(0,Math.max(0,3-titleAttempts.current.size));
  for(const c of pending){const controller=new AbortController();titleControllers.current.add(controller);titleAttempts.current.add(currentOwner+':'+c.id);void fetch('/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({conversationId:c.id,messages:c.messages.filter((m:any)=>['user','assistant'].includes(m.role)).slice(-8).map((m:any)=>({role:m.role,content:m.content.slice(0,6000)})),preferences:{saveHistory:true,generateTitle:true,titleOnly:true}}),signal:controller.signal}).then(async r=>{if(!r.ok)return;const d=await r.json();if(typeof d.title==='string'&&!controller.signal.aborted&&owner.current===currentOwner){updateBrowserConversationTitle(window.localStorage,currentOwner,c.id,d.title,'ai',c.messages.filter((m:any)=>m.role==='user').length);window.dispatchEvent(new Event(BROWSER_HISTORY_EVENT));}}).catch(()=>{}).finally(()=>titleControllers.current.delete(controller));}
 },[chats,ready]);
 useEffect(()=>()=>{titleControllers.current.forEach(c=>c.abort());},[]);
 async function open(id:string){
  setBusy(true);const currentOwner=owner.current;
  try{
   const cached=readBrowserConversations(window.localStorage,currentOwner).find(c=>c.id===id);let selected:SavedConversationSelection|undefined=cached;
   if(chats.find(c=>c.id===id)?.remote){try{const d=await api(`?id=${encodeURIComponent(id)}`);if(!cached||d.conversation.messages.length>=cached.messages.length)selected=d.conversation;}catch(e){if(!cached)throw e;}}
   if(cached?.titleSource==='manual'&&selected)selected={...selected,title:cached.title,titleSource:'manual'};if(currentOwner!==owner.current)return;if(!selected)throw Error('Conversation not found.');onOpen(selected);setActive(id);setError('');
  }catch(e){setError(userFacingError(e,'Unable to open this conversation. Please retry.'));}finally{setBusy(false);}
 }
 async function rename(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);try{
  if(chats.find(c=>c.id===renaming)?.remote)await api('',{method:'PATCH',body:JSON.stringify({id:renaming,title})});
  updateBrowserConversationTitle(window.localStorage,owner.current,renaming,title,'manual');window.dispatchEvent(new Event(BROWSER_HISTORY_EVENT));setRenaming('');await refresh();
 }catch(e){setError(userFacingError(e,'Unable to rename this conversation. Please retry.'));}finally{setBusy(false);}}
 return <section className="aio-saved-chats" aria-label="Saved conversations"><div className="flex justify-between items-center"><strong>Conversation history</strong><button type="button" onClick={()=>void refresh()} aria-label="Refresh saved chats"><RefreshCw size={16}/></button></div>
  <label className="aio-saved-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search chats and answers…" aria-label="Search saved conversations"/></label>
  <p className="aio-history-storage-note">{signedIn?'Synced to your account when chat history is on.':'Saved in this browser when chat history is on.'}</p>
  <div className="aio-saved-list">{!chats.length&&<p className="text-sm text-foreground-muted">{!ready?'Loading your history…':query?'No matching conversations.':'Your previous conversations will appear here.'}</p>}{chats.map(c=><div key={c.id} className="aio-saved-row" data-active={active===c.id}><button type="button" disabled={busy} onClick={()=>void open(c.id)}><MessageSquare size={15}/><span>{c.title}{c.titleStatus==='pending'&&c.remote&&<small>AIO is naming this conversation…</small>}{c.pinnedCount>0&&<small>★ {c.pinnedCount} pinned</small>}</span></button><button type="button" disabled={busy} onClick={()=>{setRenaming(c.id);setTitle(c.title);}} aria-label={`Rename ${c.title}`}><Pencil size={14}/></button></div>)}</div>
  {renaming&&<form onSubmit={rename} className="aio-history-rename"><label>Conversation name<input aria-label="Conversation name" required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label><div><button className="ac-button" disabled={busy} type="submit">Save name</button><button type="button" onClick={()=>setRenaming('')}>Cancel</button></div></form>}
  {!signedIn&&<p className="aio-saved-signin"><Link href="/seller/login">Sign in</Link> to sync conversations across devices.</p>}{error&&<p role="alert" className="text-sm">{error}</p>}
 </section>;
}
