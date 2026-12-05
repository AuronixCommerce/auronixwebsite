export type SpatialKind = 'commerce' | 'supply' | 'intelligence' | 'developer' | 'marketplace' | 'knowledge' | 'operations';
export const SPATIAL_EVENT = 'auronix-spatial-preference';
export const SPATIAL_STORAGE = 'auronix-spatial-paused';

export function spatialKind(path: string): SpatialKind {
  if (/^\/aio\/developers(?:\/|$)/.test(path)) return 'developer';
  if (/^\/aio(?:\/|$)/.test(path)) return 'intelligence';
  if (/amazon|marketplace/.test(path)) return 'marketplace';
  if (/supplier|seller|partner|sourcing/.test(path)) return 'supply';
  if (/help|guide|blog|legal|privacy|terms|cookie|disclaimer/.test(path)) return 'knowledge';
  if (/admin|support|contact|notification|status|password|auth/.test(path)) return 'operations';
  return 'commerce';
}

/** Stable route variation without random server/client markup. */
export function spatialSeed(path: string) {
  let seed = 17;
  for (const char of path) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0;
  return seed;
}

export function spatialBudget(width: number, height: number, dpr: number, cores = 8) {
  const compact = width < 760 || cores <= 4;
  const area = Math.max(1, width * height);
  return {
    compact,
    fps: compact ? 24 : 36,
    particles: compact ? 36 : 80,
    pixelRatio: Math.min(Math.max(.5, dpr), compact ? 1.15 : 1.5, Math.sqrt(2_800_000 / area)),
  };
}

export type SpatialRect = {left:number; top:number; right:number; bottom:number};
export function intersectSpatialRect(a: SpatialRect, b: SpatialRect): SpatialRect | null {
  const result = {left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)};
  return result.right-result.left > 2 && result.bottom-result.top > 2 ? result : null;
}

export const SPATIAL_CAPTIONS: Record<SpatialKind,string> = {
  commerce:'Every connection creates possibility.', supply:'From the right source to the right opportunity.',
  intelligence:'A clearer perspective. A better next step.', developer:'Ideas, connected to what comes next.',
  marketplace:'Products in motion. Possibilities ahead.', knowledge:'A little clarity goes a long way.',
  operations:'All the moving parts, working together.',
};
