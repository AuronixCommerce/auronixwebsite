"use client";
import { useCallback,useEffect,useRef,useState } from "react";
import { onAuthStateChanged,type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { AdminTicketView } from "@/lib/support/ticket-access";

function useFeed<T>(view:"list"|"count",initial:T,decode:(data:any)=>T){
  const [data,setData]=useState<T>(initial);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const refreshRef=useRef<()=>Promise<void>>(async()=>{});
  const refresh=useCallback(()=>refreshRef.current(),[]);
  useEffect(()=>{
    let live=true,generation=0,controller:AbortController|null=null,interval:ReturnType<typeof setInterval>|null=null;
    const stop=()=>{
      generation++;
      controller?.abort();
      controller=null;
      if(interval)clearInterval(interval);
      interval=null;
      refreshRef.current=async()=>{};
    };
    async function load(user:User,version:number){
      if(!live||generation!==version)return;
      controller?.abort();
      const request=new AbortController();
      controller=request;
      const current=()=>live&&generation===version&&!request.signal.aborted&&auth.currentUser?.uid===user.uid;
      try{
        const token=await user.getIdToken();
        if(!current())return;
        const res=await fetch("/api/admin/tickets?view="+view,{headers:{Authorization:"Bearer "+token},cache:"no-store",credentials:"same-origin",signal:request.signal});
        const result=await res.json().catch(()=>null);
        if(!res.ok||!result)throw Error(typeof result?.error==="string"?result.error:"Unable to load support tickets.");
        if(current()){setData(decode(result));setError("");}
      }catch(e){
        if(current()){setData(initial);setError(e instanceof Error?e.message:"Unable to load support tickets.");}
      }finally{
        if(current())setLoading(false);
        if(controller===request)controller=null;
      }
    }
    const off=onAuthStateChanged(auth,user=>{
      if(!live)return;
      stop();setData(initial);setError("");setLoading(Boolean(user));
      if(!user)return;
      const version=generation;
      refreshRef.current=()=>load(user,version);
      void refreshRef.current();
      interval=setInterval(()=>{if(!document.hidden&&!controller)void refreshRef.current();},30000);
    });
    const visible=()=>{if(!document.hidden&&!controller)void refreshRef.current();};
    document.addEventListener("visibilitychange",visible);
    return()=>{live=false;off();stop();document.removeEventListener("visibilitychange",visible);};
  },[view,initial,decode]);
  return {data,loading,error,refresh};
}
const emptyTickets:AdminTicketView[]=[];
const decodeTickets=(data:any):AdminTicketView[]=>Array.isArray(data.tickets)?data.tickets:[];
const decodeCount=(data:any)=>typeof data.count==="number"&&Number.isSafeInteger(data.count)&&data.count>=0?data.count:0;
export function useAdminTickets(){return useFeed("list",emptyTickets,decodeTickets);}
export function useAdminTicketCount(){return useFeed("count",0,decodeCount);}
