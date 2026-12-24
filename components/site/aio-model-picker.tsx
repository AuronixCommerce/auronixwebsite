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
    <Dialog.Trigger asChild><button type="button" className="aio-model-composer-trigger" disabled={disabled} aria-label={`Choose model and response detail, current ${selected?.name || 'AIO'}`}>{model==='aio-2-fast'?<Zap className="aio-fast-bolt" size={13}/>:<Sparkles size={13}/>}{selected?.name || 'AIO'}<ChevronDown size={12}/></button></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="aio-model-panel-overlay"/>
      <Dialog.Content className={`aio-model-panel ${dark?'aio-chat-menu-dark':''}`} data-aio-model-panel aria-describedby={`${depthId}-description`}>
        <Dialog.Title className="sr-only">Model and response detail</Dialog.Title>
        <Dialog.Description id={`${depthId}-description`} className="sr-only">Choose an available AIO model and the detail of its next answer.</Dialog.Description>
        <div className="aio-model-panel-heading">
          <button type="button" className="aio-fast-toggle" aria-label="Select AIO 2 Fast" aria-pressed={model==='aio-2-fast'} onClick={()=>{onModel('aio-2-fast');setChooseModel(false);}}><Zap size={23} aria-hidden="true" className="aio-fast-bolt"/></button>
          <div><label htmlFor={depthId}>{usingDefaults?'Default':current.label}</label><button type="button" className="aio-model-panel-selected" aria-expanded={chooseModel} onClick={()=>setChooseModel(value=>!value)}>{selected?.name || 'AIO'}<ChevronRight size={17}/></button></div>
          <button type="button" aria-label="Restore default response detail" onClick={onReset}><RotateCcw size={23}/></button>
        </div>
        {chooseModel&&<fieldset className="aio-model-panel-choices"><legend className="sr-only">AIO model</legend>{models.map(item=><label key={item.id}><input type="radio" name={`${depthId}-model`} value={item.id} checked={model===item.id} onChange={()=>{onModel(item.id);setChooseModel(false);}}/>{item.id==='aio-2-fast'?<Zap className="aio-fast-bolt" size={27}/>:<AuronixMark/>}<span><strong>{item.name}</strong><small>{item.label}</small></span>{model===item.id&&<Check size={18} aria-hidden="true"/>}</label>)}</fieldset>}
        <div className="aio-depth-track" data-position={position}>
          <div className="aio-depth-fill" aria-hidden="true"/>
          <div className="aio-depth-knob" aria-hidden="true"/>
          <input id={depthId} className="aio-depth-slider" type="range" min={0} max={2} step={1} value={position} aria-label="Response detail" aria-valuetext={usingDefaults?'Default reply settings':current.label} onChange={event=>onDepth(DEPTHS[Number(event.target.value)].value)}/>
        </div>
        <div className="aio-depth-stops">{DEPTHS.map(item=><button type="button" key={item.value} aria-pressed={!usingDefaults&&depth===item.value} onClick={()=>onDepth(item.value)}>{item.label}</button>)}</div>
        <p className="aio-model-depth-description" aria-live="polite">{usingDefaults?'Uses Auronix reply settings. Move the slider to choose your own detail.':current.description}</p>
        <Dialog.Close className="aio-model-panel-done">Done</Dialog.Close>
        <Dialog.Close className="aio-model-panel-close" aria-label="Close model selection"><X size={17}/></Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
