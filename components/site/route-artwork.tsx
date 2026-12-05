'use client';
import {usePathname} from 'next/navigation';
import {pageScene} from '@/lib/spatial/blueprints';
import {SpatialStage} from './spatial-stage';
export function RouteArtwork({centered=false}:{centered?:boolean}){return <div className={`route-scene-inset${centered?' route-scene-centered':''}`}><SpatialStage controls/></div>;}
export function WorkspaceArtwork(){const brief=pageScene(usePathname()||'/');return <div className="route-scene-workspace"><div><p>{brief.title}</p><small>{brief.caption}</small></div><SpatialStage size="mini" controls/></div>;}
