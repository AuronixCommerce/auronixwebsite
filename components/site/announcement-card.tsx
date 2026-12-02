'use client';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { AuronixMark } from './auronix-mark';
import { announcementHref,type AnnouncementData } from '@/lib/announcement';

export function AnnouncementCard({data,onClose,preview=false}:{data:AnnouncementData;onClose:()=>void;preview?:boolean}){
 const primary=announcementHref(data.buttonHref),secondary=announcementHref(data.secondaryHref);
 const action=(href:string,label:string,style:string)=>preview?<span className={style}>{label}</span>:href.startsWith('/')?<Link className={style} href={href} onClick={onClose}>{label}</Link>:<a className={style} href={href} onClick={onClose}>{label}</a>;
 return <article className={`announcement-card${preview?' is-preview':''}`}>
   <header className="announcement-brand"><AuronixMark/><div><strong>AURONIX</strong><small>COMMERCE LLC</small></div><button type="button" disabled={preview} onClick={onClose} aria-label="Close announcement"><X size={20}/></button></header>
   <div className="announcement-copy"><span className="announcement-eyebrow">{data.eyebrow || 'FROM AURONIX'}</span><h2>{data.title || 'A little more possibility.'}</h2><p>{data.message || 'Discover the latest from Auronix Commerce.'}</p></div>
   <footer className="announcement-actions">
     {primary&&data.buttonText&&action(primary,data.buttonText,'announcement-primary')}
     {secondary? action(secondary,data.secondaryText || 'Explore','announcement-secondary'):preview?<span className="announcement-secondary">{data.secondaryText || 'Maybe later'}</span>:<button type="button" className="announcement-secondary" onClick={onClose}>{data.secondaryText || 'Maybe later'}</button>}
   </footer>
 </article>;
}
export function AnnouncementDialog({data,open,onOpenChange,page=false}:{data:AnnouncementData;open:boolean;onOpenChange:(v:boolean)=>void;page?:boolean}){
 return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="announcement-overlay"/><Dialog.Content className="announcement-dialog" data-page-announcement={page || undefined}><Dialog.Title className="sr-only">{data.title || 'Auronix announcement'}</Dialog.Title><Dialog.Description className="sr-only">{data.message || 'An update from Auronix Commerce.'}</Dialog.Description><AnnouncementCard data={data} onClose={()=>onOpenChange(false)}/></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
