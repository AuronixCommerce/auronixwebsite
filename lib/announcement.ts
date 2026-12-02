export type AnnouncementData={enabled?:boolean;eyebrow?:string;title?:string;message?:string;buttonText?:string;buttonHref?:string;secondaryText?:string;secondaryHref?:string;showOncePerSession?:boolean;delay?:number};
export function announcementHref(value:unknown){
  if(typeof value!=='string')return '';
  const s=value.trim();
  if(!s || /[\s\\]/.test(s))return '';
  if(s.startsWith('/')&&!s.startsWith('//'))return s;
  try{const url=new URL(s);return ['https:','http:','mailto:'].includes(url.protocol)?url.href:'';}catch{return '';}
}
