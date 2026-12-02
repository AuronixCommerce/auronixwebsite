export type CallSlot={id:string;startsAt:number;duration:number;timeZone:string;status:'open'};
export function callTimeZone(value:unknown,fallback='UTC') {
  if(typeof value!=='string'||value.length>100)return fallback;
  try {new Intl.DateTimeFormat('en',{timeZone:value}).format();return value;} catch{return fallback;}
}
export function publicCallSlots(value:unknown,now=Date.now()):CallSlot[] {
  if(!value||typeof value!=='object'||Array.isArray(value))return [];
  return Object.entries(value).flatMap(([id,raw])=>{
    if(!raw||typeof raw!=='object')return [];
    const s=raw as Record<string,unknown>,startsAt=Number(s.startsAt),duration=Number(s.duration);
    if(s.status!=='open'||!Number.isFinite(startsAt)||startsAt<=now||startsAt>8640000000000000||![15,30,45,60].includes(duration))return [];
    return [{id,startsAt,duration,timeZone:callTimeZone(s.timeZone),status:'open' as const}];
  }).sort((a,b)=>a.startsAt-b.startsAt||a.id.localeCompare(b.id)).slice(0,100);
}
export function missingCallIndex(error:unknown) {
  const message=error instanceof Error?error.message:String(error);
  return /index.*(?:not defined|not found|missing)|(?:requires?|needs?).*index|\.indexOn/i.test(message);
}
export function callDate(startsAt:number,timeZone:string) {
  return new Intl.DateTimeFormat('en',{dateStyle:'full',timeStyle:'short',timeZone:callTimeZone(timeZone)}).format(startsAt);
}
export function callCalendarFile(booking:{id:string;startsAt:number;duration:number},now=Date.now()) {
  const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z/,'Z');
  const id=booking.id.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,220);
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Auronix Commerce//Partnership Calls//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${id}@auronixcommerce.com`,`DTSTAMP:${stamp(now)}`,`DTSTART:${stamp(booking.startsAt)}`,`DTEND:${stamp(booking.startsAt+booking.duration*60000)}`,'SUMMARY:Auronix partnership call','DESCRIPTION:Open your Auronix supplier workspace for connection details.','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
