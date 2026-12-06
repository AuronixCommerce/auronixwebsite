/** Deterministic, repeatable demonstration sequences; no live business state is represented. */
export const clampMotion=(value:number)=>Math.max(0,Math.min(1,value));
export function easeMotion(value:number){const t=clampMotion(value);return t*t*(3-2*t);}
export function sceneCycle(seconds:number,period=8,offset=0){return ((seconds/period+offset)%1+1)%1;}
export function motionWindow(progress:number,start:number,end:number,ramp=.08){return easeMotion((progress-start)/ramp)*easeMotion((end-progress)/ramp);}
export function shipmentFrame(seconds:number){
 const p=sceneCycle(seconds,10),travel=easeMotion((p-.18)/.61);
 return {x:-1.5+travel*3,z:.68,scale:motionWindow(p,.13,.86,.06),sourceDoor:motionWindow(p,.01,.39,.09),marketDoor:motionWindow(p,.65,.98,.08)};
}
export function packetFrame(seconds:number,index=0){const p=sceneCycle(seconds,4.8,index*.32);return {x:-1.65+p*3.3,z:.72,scale:motionWindow(p,.01,.99,.09)};}
