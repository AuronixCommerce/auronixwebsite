'use client';
import {useEffect} from 'react';
/** Clear stale document flags from older releases; page scenes now always autoplay. */
export function SpatialWorld(){useEffect(()=>{delete document.documentElement.dataset.spatialPaused;},[]);return null;}
