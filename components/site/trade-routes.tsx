import Link from 'next/link';
import { ArrowUpRight, Layers3, Store } from 'lucide-react';

// Normalized lengths keep the two travelling highlights in sync at any size.
const tracks = [
  'M-40 145 Q40 -55 148 98 C305 270 590 333 850 115 Q957 -48 1050 159',
  'M-30 26 Q65 6 148 98 C300 297 640 306 850 115 Q920 28 1030 54'
];

export function TradeRoutes({ compact = false, scene = 0 }: {compact?:boolean;scene?:number}) {
  return <div className={compact ? 'trade-routes trade-inset' : 'trade-routes'}>
    <svg key={scene} aria-hidden="true" viewBox="0 0 1000 300" preserveAspectRatio="none" fill="none" stroke="currentColor">
      {tracks.map((d,i)=><g key={d}>
        <path d={d} className="trade-line" vectorEffect="non-scaling-stroke"/>
        <path d={d} pathLength="100" strokeLinecap="round" className="trade-glint" vectorEffect="non-scaling-stroke"/>
      </g>)}
    </svg>
    {!compact && <>
      <Link href="/partner-portal" className="trade-pin trade-west">
        <Layers3 size={16} aria-hidden="true"/> Partner portal <ArrowUpRight size={14} aria-hidden="true"/>
      </Link>
      <Link href="/amazon-store" className="trade-pin trade-east">
        <Store size={16} aria-hidden="true"/> AuronixDirect <ArrowUpRight size={14} aria-hidden="true"/>
      </Link>
    </>}
    <i className="trade-node trade-west" aria-hidden="true"/>
    <i className="trade-node trade-east" aria-hidden="true"/>
  </div>
}
