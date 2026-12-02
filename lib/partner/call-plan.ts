/** Owner-requested availability for December 4–5, 2026, 9am–5pm New York time.
 * Blocks are team-unavailable periods, never invented customer reservations.
 * Database records override this published plan, including cancellations.
 */
export const PUBLISHED_CALL_PLAN = Object.fromEntries([4,5].flatMap(day=>
  Array.from({length:16},(_,index)=>{
    const hour=9+Math.floor(index/2),minute=index%2?30:0;
    const id=`call-2026120${day}-${String(hour).padStart(2,'0')}${String(minute).padStart(2,'0')}`;
    return [id,{id,startsAt:Date.UTC(2026,11,day,hour+5,minute),duration:30,timeZone:'America/New_York',status:[12,15].includes(hour)?'blocked':'open',source:'published-plan'}];
  })
)) as Record<string,{id:string;startsAt:number;duration:number;timeZone:string;status:string;source:string}>;

export function publishedCallSlot(id:string,now=Date.now()) {
  const slot=PUBLISHED_CALL_PLAN[id];return slot&&slot.startsAt>now?{...slot}:null;
}
export function mergePublishedCallPlan(stored:unknown,now=Date.now()):Record<string,any> {
  const current=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};
  const planned=Object.fromEntries(Object.entries(PUBLISHED_CALL_PLAN).filter(([,slot])=>slot.startsAt>now));
  return {...planned,...current};
}
