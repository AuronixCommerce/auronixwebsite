"use client";

import {useId,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {Check,ChevronDown,ChevronRight,RotateCcw,Sparkles,X,Zap} from 'lucide-react';
import {AuronixMark} from './auronix-mark';
import type {AioModelId} from '@/lib/aio/models';
import type {ReplyLength} from '@/lib/aio/preferences';

const DEPTHS = [
  {value:'brief',label:'Brief',description:'Short answers, with the essentials.'},
  {value:'adaptive',label:'Balanced',description:'Let AIO choose the right amount of detail.'},
  {value:'detailed',label:'Detailed',description:'Fuller explanations, examples and supporting detail.'},
] as const;

export function AioModelPicker({model,models,depth,usingDefaults,disabled,dark,onModel,onDepth,onReset}:{
  model:AioModelId;
  models:ReadonlyArray<{id:AioModelId;name:string;label:string}>;
  depth:ReplyLength;
  usingDefaults:boolean;
  disabled:boolean;
  dark:boolean;
  onModel:(model:AioModelId)=>void;
  onDepth:(depth:ReplyLength)=>void;
  onReset:()=>void;
}){
  const [open,setOpen]=useState(false),[chooseModel,setChooseModel]=useState(false);
  const depthId=useId(),selected=models.find(item=>item.id===model);
  const position=Math.max(0,DEPTHS.findIndex(item=>item.value===depth));
  const current=DEPTHS[position];
  return <Dialog.Root open={open} onOpenChange={value=>{setOpen(value);if(!value)setChooseModel(false);}}>
    <Dialog.Trigger asChild><button type="button" className="aio-model-composer-trigger" disabled={disabled} aria-label={`Choose model and response detail, current ${selected?.name || 'AIO'}`}><Sparkles size={13}/>{selected?.name || 'AIO'}<ChevronDown size={12}/></button></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="aio-model-panel-overlay"/>
      <Dialog.Content className={`aio-model-panel ${dark?'aio-chat-menu-dark':''}`} data-aio-model-panel aria-describedby={`${depthId}-description`}>
        <Dialog.Title className="sr-only">Model and response detail</Dialog.Title>
        <Dialog.Description id={`${depthId}-description`} className="sr-only">Choose an available AIO model and the detail of its next answer.</Dialog.Description>
        <div className="aio-model-panel-heading">
          <Zap size={23} aria-hidden="true"/>
          <div><label htmlFor={depthId}>{usingDefaults?'Default':current.label}</label><button type="button" className="aio-model-panel-selected" aria-expanded={chooseModel} onClick={()=>setChooseModel(value=>!value)}>{selected?.name || 'AIO'}<ChevronRight size={17}/></button></div>
          <button type="button" aria-label="Restore default response detail" onClick={onReset}><RotateCcw size={23}/></button>
        </div>
        {chooseModel&&<fieldset className="aio-model-panel-choices"><legend className="sr-only">AIO model</legend>{models.map(item=><label key={item.id}><input type="radio" name={`${depthId}-model`} value={item.id} checked={model===item.id} onChange={()=>{onModel(item.id);setChooseModel(false);}}/><AuronixMark/><span><strong>{item.name}</strong><small>{item.label}</small></span>{model===item.id&&<Check size={18} aria-hidden="true"/>}</label>)}</fieldset>}
        <input id={depthId} className="aio-depth-slider" type="range" min={0} max={2} step={1} value={position} aria-label="Response detail" aria-valuetext={usingDefaults?'Default reply settings':current.label} onChange={event=>onDepth(DEPTHS[Number(event.target.value)].value)} style={{background:`linear-gradient(to right,#0aaff2 0%,#0aaff2 ${position*50}%,#4c555a ${position*50}%,#4c555a 100%)`}}/>
        <div className="aio-depth-stops" aria-hidden="true">{DEPTHS.map(item=><span key={item.value}>{item.label}</span>)}</div>
        <p className="aio-model-depth-description" aria-live="polite">{usingDefaults?'Uses Auronix reply settings. Move the slider to choose your own detail.':current.description}</p>
        <Dialog.Close className="aio-model-panel-done">Done</Dialog.Close>
        <Dialog.Close className="aio-model-panel-close" aria-label="Close model selection"><X size={17}/></Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
