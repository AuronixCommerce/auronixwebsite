'use client';
import {RouteArtwork} from '@/components/site/route-artwork';
import Link from 'next/link';
import { useEffect,useState } from 'react';
import { BookOpen,Check,MessageSquare,Search } from 'lucide-react';
import { SiteLayout } from '@/components/site/site-layout';
import { AuronixMark } from '@/components/site/auronix-mark';
import { PUBLIC_RELEASES,type PublicRelease } from '@/lib/public-updates';

export default function WhatsNewPage(){
  const [releases,setReleases]=useState<PublicRelease[]>(PUBLIC_RELEASES);
  useEffect(()=>{const controller=new AbortController();fetch('/api/public/changelog',{signal:controller.signal}).then(r=>r.ok?r.json():null).then(data=>{if(Array.isArray(data)&&data.length)setReleases(data);}).catch(()=>{});return()=>controller.abort();},[]);
  return <SiteLayout>
    <section className="updates-hero"><div className="ax-wrap">
      <div className="updates-kicker"><span/>THE AURONIX JOURNAL</div>
      <h1>Small details.<br/><em>Better days.</em></h1><RouteArtwork/>
      <p>New ways to connect, find answers, and move your business forward. Here’s what’s new for you at Auronix.</p>
      <div className="updates-shortcuts">
        <Link href="/aio/chat"><MessageSquare size={19}/><span>Meet your new AIO workspace</span></Link>
        <Link href="/help"><Search size={19}/><span>Find an answer</span></Link>
        <Link href="/guides"><BookOpen size={19}/><span>Explore the guides</span></Link>
      </div>
    </div></section>
    <section className="updates-feed ax-wrap" aria-label="Public product updates">
      {releases.map((release,index)=><article className="updates-release" key={release.id}>
        <div className="updates-release-meta"><time dateTime={new Date(release.releaseDate).toISOString()}>{new Date(release.releaseDate).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'})}</time>{index===0&&<span>Latest update</span>}<small>{release.version}</small></div>
        <div className="updates-release-content"><AuronixMark/><h2>{release.title}</h2><p>{release.summary}</p>
          <div className="updates-details">{[{title:'New for you',items:release.features},{title:'A smoother experience',items:release.fixes},{title:'Worth exploring',items:release.improvements}].filter(g=>g.items.length).map(group=><section key={group.title}><h3>{group.title}</h3><ul>{group.items.map((item,i)=><li key={i}><Check size={15} aria-hidden="true"/><span>{item}</span></li>)}</ul></section>)}</div>
        </div>
      </article>)}
    </section>
    <section className="updates-follow ax-wrap"><div><span>YOUR NEXT STEP</span><h2>Something you’d like to see?</h2><p>Tell us what would make your Auronix experience better.</p></div><Link className="ac-button" href="/contact">Share your feedback</Link></section>
  </SiteLayout>;
}
