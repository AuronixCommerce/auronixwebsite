"use client";

import {useEffect,useId,useRef,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {AnimatePresence,motion} from 'framer-motion';
import {Check,ChevronDown,ChevronRight,RotateCcw,SlidersHorizontal,X,Zap} from 'lucide-react';
import {AuronixMark} from './auronix-mark';
import {useChatMotion} from './use-chat-motion';
import type {AioModelId} from '@/lib/aio/models';
import type {ReplyLength} from '@/lib/aio/preferences';

const DEPTHS = [
  {value:'brief',label:'Brief',description:'A focused answer with the essentials.'},
  {value:'adaptive',label:'Balanced',description:'The right amount of detail for your question.'},
  {value:'detailed',label:'Detailed',description:'Fuller explanations, examples and supporting detail.'},
] as const;

export function AioModelPicker({model,models,depth,usingDefaults=false,disabled,dark=false,onModel,onDepth,onReset}:{
  model:AioModelId;
  models:ReadonlyArray<{id:AioModelId;name:string;label:string}>;
  depth:ReplyLength;
  usingDefaults?:boolean;
  disabled:boolean;
  dark?:boolean;
  onModel:(model:AioModelId)=>void;
  onDepth:(depth:ReplyLength)=>void;
  onReset:()=>void;
}){
  const [open,setOpen]=useState(false),[chooseModel,setChooseModel]=useState(false);
  const id=useId(),reduced=useChatMotion();
  const selected=models.find(item=>item.id===model);
  const lastStandard=useRef<AioModelId>(models.find(item=>item.id!=='aio-2-fast')?.id||model);
  useEffect(()=>{if(model!=='aio-2-fast')lastStandard.current=model;},[model]);
  const position=Math.max(0,DEPTHS.findIndex(item=>item.value===depth));
  const current=DEPTHS[position],fast=model==='aio-2-fast';
  const spring=reduced?{duration:0}:{type:'spring' as const,stiffness:390,damping:31};
  function select(value:AioModelId){onModel(value);if(value==='aio-2-fast')onDepth('brief');}
  function toggleFast(){
    if(fast){onModel(models.some(item=>item.id===lastStandard.current)?lastStandard.current:models[0].id);onDepth('adaptive');}
    else select('aio-2-fast');
  }
  return <Dialog.Root open={open} onOpenChange={value=>{setOpen(value);if(!value)setChooseModel(false);}}>
    <div className="aio-model-dock" aria-label="Model and response controls" data-fast={fast}>
      <fieldset className="aio-model-segments" disabled={disabled}>
        <legend className="sr-only">Choose AIO model</legend>
        {models.map(item=><label key={item.id} title={`${item.name} · ${item.label}`} data-selected={model===item.id}>
          <input type="radio" name={`${id}-dock-model`} value={item.id} checked={model===item.id} aria-label={item.name} onChange={()=>select(item.id)}/>
          {model===item.id&&<motion.span className="aio-model-active-surface" layoutId={`${id}-active-model`} transition={spring} aria-hidden="true"/>}
          <span className="aio-model-segment-label">{item.id==='aio-2-fast'&&<Zap size={13} aria-hidden="true"/>}{item.id==='aio-2-fast'?'Fast':item.name}</span>
        </label>)}
      </fieldset>
      <Dialog.Trigger asChild><motion.button type="button" className="aio-detail-trigger" disabled={disabled} whileTap={reduced?undefined:{scale:.94}} aria-label={`Change response detail, current ${usingDefaults?'default':current.label}`}><SlidersHorizontal size={14}/><span>{usingDefaults?'Detail':current.label}</span><ChevronDown size={12}/></motion.button></Dialog.Trigger>
      <span className="sr-only" role="status">{selected?.name} selected. {usingDefaults?'Default':current.label} responses.</span>
    </div>
    <AnimatePresence>
      {open&&<Dialog.Portal forceMount>
        <Dialog.Overlay forceMount asChild><motion.div className="aio-model-panel-overlay" initial={reduced?false:{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduced?0:.18}}/></Dialog.Overlay>
        <Dialog.Content forceMount asChild aria-describedby={`${id}-description`}>
          <motion.section className={`aio-model-panel ${dark?'aio-chat-menu-dark':''}`} data-aio-model-panel style={{x:'-50%'}} initial={reduced?false:{opacity:0,y:28,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:18,scale:.98}} transition={spring}>
            <Dialog.Title className="sr-only">Model and response detail</Dialog.Title>
            <Dialog.Description id={`${id}-description`} className="sr-only">Choose an available model and adjust the detail of its next answer.</Dialog.Description>
            <div className="aio-model-panel-heading">
              {models.some(item=>item.id==='aio-2-fast')?<motion.button type="button" className="aio-fast-switch" aria-label="Fast mode" title="Fast mode uses AIO 2 Fast" aria-pressed={fast} onClick={toggleFast} whileTap={reduced?undefined:{scale:.88}}><Zap size={22}/><span>Fast</span></motion.button>:<span/>}
              <div><motion.label key={usingDefaults?'default':current.value} htmlFor={`${id}-depth`} initial={reduced?false:{opacity:0,y:5}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.16}}>{usingDefaults?'Default':current.label}</motion.label><button type="button" className="aio-model-panel-selected" aria-expanded={chooseModel} onClick={()=>setChooseModel(value=>!value)}>{selected?.name || 'AIO'}<ChevronRight size={17}/></button></div>
              <motion.button type="button" aria-label="Restore default response detail" title="Restore default detail" onClick={onReset} whileTap={reduced?undefined:{rotate:-50,scale:.9}}><RotateCcw size={22}/></motion.button>
            </div>
            <AnimatePresence initial={false}>
              {chooseModel&&<motion.fieldset className="aio-model-panel-choices" initial={reduced?false:{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={{duration:reduced?0:.2}}><legend className="sr-only">AIO model</legend>{models.map(item=><label key={item.id}><input type="radio" name={`${id}-panel-model`} value={item.id} checked={model===item.id} onChange={()=>{select(item.id);setChooseModel(false);}}/><AuronixMark/><span><strong>{item.name}</strong><small>{item.label}</small></span>{model===item.id&&<Check size={18} aria-hidden="true"/>}</label>)}</motion.fieldset>}
            </AnimatePresence>
            <div className="aio-depth-track">
              <motion.span className="aio-depth-fill" aria-hidden="true" animate={{width:`${16+position*42}%`}} transition={spring}/>
              <span className="aio-depth-markers" aria-hidden="true"><i/><i/><i/></span>
              <motion.span className="aio-depth-knob" aria-hidden="true" animate={{left:`calc(${position*50}% + ${10-position*30}px)`}} transition={spring}/>
              <input id={`${id}-depth`} className="aio-depth-slider" type="range" min={0} max={2} step={1} value={position} aria-label="Response detail" aria-valuetext={usingDefaults?'Default reply settings':current.label} onChange={event=>onDepth(DEPTHS[Number(event.target.value)].value)}/>
            </div>
            <div className="aio-depth-stops" aria-hidden="true">{DEPTHS.map(item=><span key={item.value} data-selected={!usingDefaults&&item.value===depth}>{item.label}</span>)}</div>
            <p className="aio-model-depth-description" aria-live="polite">{usingDefaults?'Use Auronix defaults, or move the slider to choose your detail.':current.description}{fast&&<small>Fast mode · AIO 2 Fast</small>}</p>
            <Dialog.Close asChild><motion.button type="button" className="aio-model-panel-done" whileTap={reduced?undefined:{scale:.98}}>Done</motion.button></Dialog.Close>
            <Dialog.Close className="aio-model-panel-close" aria-label="Close model selection"><X size={17}/></Dialog.Close>
          </motion.section>
        </Dialog.Content>
      </Dialog.Portal>}
    </AnimatePresence>
  </Dialog.Root>;
}
