'use client';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {AuronixMark} from './auronix-mark';
import {AioLaunchExperience,useAioLaunchState} from './aio-launch';
import {AIO_LAUNCH_LABEL} from '@/lib/aio/launch';
export function AioNextPreview({compact=false}:{compact?:boolean}){
 const launched=useAioLaunchState();
 return <aside className={`aio-next-preview${compact?' is-compact':''}`} data-feedback-label="AIO 3 announcement"><div className="aio-next-symbol"><AuronixMark/><span>3</span></div><div><span className="aio-next-status"><i/>{launched?'NOW AVAILABLE IN WEBSITE CHAT':'COMING SOON · '+AIO_LAUNCH_LABEL}</span><h2>{launched?'Hello, AIO 3.':'The next chapter. AIO 3.'}</h2><p>{launched?'Explore the new considered chat mode.':'AIO One is saying goodbye. Join the countdown to what comes next.'}</p><Link className="ax-text-link" href="/aio/one/goodbye">The AIO One farewell <ArrowUpRight size={14}/></Link></div><Link href="/aio/3">Explore AIO 3 <ArrowUpRight size={17}/></Link></aside>;
}
export function AioNextHero(){return <AioLaunchExperience kind="welcome"/>;}
