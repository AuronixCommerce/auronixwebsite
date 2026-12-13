'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Compass, Home, Search, Sparkles, LifeBuoy } from 'lucide-react';
import { AuronixMark } from '@/components/site/auronix-mark';
import { openSearch } from '@/components/design/search-trigger';
import { openAio } from '@/lib/aio-selection';

export default function NotFound() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const admin = pathname === '/admin' || pathname.startsWith('/admin/');
  const home = admin ? '/admin' : '/';
  function goBack() {
    try {
      if (document.referrer && new URL(document.referrer).origin === window.location.origin) {
        router.back(); return;
      }
    } catch {}
    router.push(home);
  }
  return (
    <main className="ax404" aria-labelledby="ax404-heading">
      <div className="ax404-shell">
        <div className="ax404-top">
          <Link href={home} className="ax404-brand"><AuronixMark className="ax404-logo" /><span>AURONIX<span className="ax404-brand-sub">COMMERCE</span></span></Link>
          <span className="ax404-code"><span className="ax404-dot" /> HTTP 404</span>
        </div>
        <div className="ax404-main">
          <div className="ax404-copy">
            <p className="ax404-label"><Compass size={15} /> OFF THE MAP</p>
            <h1 id="ax404-heading">This page is<br/><em>out of reach.</em></h1>
            <p className="ax404-description">The address you opened may have changed, or the page may no longer be available. Your next destination is just one click away.</p>
            <div className="ax404-actions">
              <Link href={home} className="ax404-button ax404-primary"><Home size={17} /> {admin ? 'Admin dashboard' : 'Back to home'} <ArrowUpRight size={17}/></Link>
              <button type="button" className="ax404-button ax404-secondary" onClick={goBack}><ArrowLeft size={17}/> Previous page</button>
            </div>
          </div>
          <div className="ax404-art" aria-hidden="true">
            <div className="ax404-grid"/>
            <div className="ax404-orbit ax404-orbit-one"/>
            <div className="ax404-orbit ax404-orbit-two"/>
            <div className="ax404-orbit ax404-orbit-three"/>
            <div className="ax404-number"><span>4</span><span className="ax404-zero"/><span>4</span></div>
            <span className="ax404-coordinate ax404-coordinate-top">AX / 404</span>
            <span className="ax404-coordinate ax404-coordinate-bottom">DESTINATION NOT FOUND</span>
          </div>
        </div>
        {!admin && <div className="ax404-links">
          <button type="button" onClick={()=>openSearch()}><span className="ax404-icon"><Search size={20}/></span><span><strong>Find a page</strong><small>Search the Auronix website</small></span><ArrowUpRight size={16}/></button>
          <button type="button" onClick={()=>openAio('Help me find the right page on Auronix Commerce.')}><span className="ax404-icon"><Sparkles size={20}/></span><span><strong>Ask AIO</strong><small>Get help finding your destination</small></span><ArrowUpRight size={16}/></button>
          <Link href="/support"><span className="ax404-icon"><LifeBuoy size={20}/></span><span><strong>Contact support</strong><small>We're here to help</small></span><ArrowUpRight size={16}/></Link>
        </div>}
        <div className="ax404-bottom"><span>Auronix Commerce LLC</span><span>Navigation recovery / 01</span></div>
      </div>
      <style jsx>{`
        .ax404{--ink:#14233b;--muted:#64748b;--line:#dce4ee;--panel:#ffffff;--soft:#f4f7fb;--accent:#245dca;--glow:#7da9fa;position:relative;isolation:isolate;color:var(--ink);padding:clamp(24px,5vw,76px) 20px;min-height:70vh;display:flex;align-items:center;justify-content:center}
        :global(.dark) .ax404{--ink:#edf3ff;--muted:#a6b6cc;--line:#293952;--panel:#101b2c;--soft:#142238;--accent:#91b7ff;--glow:#517ce0}
        .ax404-shell{width:min(1120px,100%);border:1px solid var(--line);border-radius:28px;background:var(--panel);box-shadow:0 24px 80px rgba(18,37,75,.09);overflow:hidden}
        .ax404-top,.ax404-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:20px clamp(20px,4vw,48px)}
        .ax404-top{border-bottom:1px solid var(--line)}
        .ax404-brand{display:flex;align-items:center;gap:10px;font-weight:750;letter-spacing:.13em;font-size:12px;text-decoration:none;color:var(--ink);line-height:1.2}
        .ax404-brand :global(.ax404-logo){width:34px;height:34px;display:inline-flex;flex-shrink:0}
        .ax404-brand-sub{display:block;font-size:8px;letter-spacing:.22em;margin-top:3px}
        .ax404-code{display:flex;align-items:center;gap:8px;color:var(--muted);font:11px ui-monospace,monospace;letter-spacing:.08em}
        .ax404-dot{width:7px;height:7px;border-radius:50%;background:#df9258;box-shadow:0 0 0 4px rgba(223,146,88,.13)}
        .ax404-main{display:grid;grid-template-columns:1.02fr 1fr;min-height:390px}
        .ax404-copy{padding:clamp(28px,5vw,58px) clamp(20px,4vw,48px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
        .ax404-label{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:650;letter-spacing:.16em;color:var(--accent);margin-bottom:20px}
        .ax404-copy h1{font-size:clamp(39px,5vw,68px);font-weight:650;line-height:1.04;letter-spacing:-.06em;margin:0;color:var(--ink)}
        .ax404-copy h1 em{font-style:normal;color:var(--accent)}
        .ax404-description{margin:22px 0 28px;color:var(--muted);font-size:15px;line-height:1.75;max-width:390px}
        .ax404-actions{display:flex;flex-wrap:wrap;gap:10px}
        .ax404-button{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:46px;padding:10px 15px;border-radius:12px;font-size:13px;font-weight:600;text-decoration:none;transition:transform .18s,background .18s}
        .ax404-primary{background:#245dca;color:#fff;border:1px solid #245dca}
        .ax404-secondary{background:var(--soft);border:1px solid var(--line);color:var(--ink)}
        .ax404-button:hover{transform:translateY(-2px)}
        .ax404-primary:hover{background:#184ba9}
        .ax404-art{position:relative;min-height:310px;margin:18px;border-radius:20px;overflow:hidden;isolation:isolate;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 45%,#294d89 0%,#101f3c 46%,#0a1427 90%);color:#e8f1ff}
        .ax404-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(141,176,242,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(141,176,242,.09) 1px,transparent 1px);background-size:35px 35px;mask-image:radial-gradient(ellipse,#000 20%,transparent 85%)}
        .ax404-orbit{position:absolute;width:72%;aspect-ratio:1;border:1px solid rgba(135,174,248,.24);border-radius:50%;animation:ax404-orbit 16s linear infinite}
        .ax404-orbit:after{content:'';position:absolute;top:50%;left:-3px;width:7px;height:7px;background:#a6c8ff;border-radius:50%;box-shadow:0 0 16px #91b7ff}
        .ax404-orbit-two{width:57%;animation-duration:12s;animation-direction:reverse;transform:rotate(45deg)}
        .ax404-orbit-three{width:88%;animation-duration:24s;opacity:.5}
        .ax404-number{position:relative;display:flex;align-items:center;justify-content:center;gap:clamp(3px,1vw,12px);font-size:clamp(78px,11vw,155px);font-weight:650;line-height:1;letter-spacing:-.1em;text-shadow:0 0 45px rgba(133,176,255,.25)}
        .ax404-zero{display:block;width:.64em;height:.72em;border-radius:50%;border:.075em solid #a4c7ff;box-shadow:0 0 24px #739fff77,inset 0 0 22px #739fff55;margin:0 .04em 0 .1em;transform:rotate(-18deg);animation:ax404-pulse 4s ease-in-out infinite}
        .ax404-coordinate{position:absolute;font:10px ui-monospace,monospace;letter-spacing:.13em;color:#aabedc}
        .ax404-coordinate-top{top:20px;left:20px}.ax404-coordinate-bottom{bottom:20px;right:20px}
        .ax404-links{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line)}
        .ax404-links>button,.ax404-links>:global(a){display:flex;align-items:center;gap:12px;text-align:left;padding:22px;color:var(--ink);text-decoration:none;background:transparent;min-width:0;border-right:1px solid var(--line)}
        .ax404-links>:last-child{border-right:0}
        .ax404-links>button:hover,.ax404-links>:global(a:hover){background:var(--soft)}
        .ax404-icon{display:grid;place-items:center;flex-shrink:0;width:40px;height:40px;border-radius:12px;background:var(--soft);color:var(--accent)}
        .ax404-links strong,.ax404-links small{display:block}.ax404-links strong{font-size:14px;font-weight:650}.ax404-links small{font-size:11px;color:var(--muted);margin-top:4px;line-height:1.4}
        .ax404-links>button>:global(svg:last-child),.ax404-links>:global(a)>:global(svg:last-child){margin-left:auto;flex-shrink:0;color:var(--muted)}
        .ax404-bottom{border-top:1px solid var(--line);color:var(--muted);font-size:11px}
        .ax404 :global(a:focus-visible),.ax404 button:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
        @keyframes ax404-orbit{to{transform:rotate(360deg)}}@keyframes ax404-pulse{50%{box-shadow:0 0 42px #739fff99,inset 0 0 30px #739fff66}}
        @media(max-width:760px){.ax404-main{grid-template-columns:1fr}.ax404-art{min-height:245px;margin:0 16px 16px}.ax404-links{grid-template-columns:1fr}.ax404-links>button,.ax404-links>:global(a){border-right:0;border-bottom:1px solid var(--line);padding:16px 20px}.ax404-links>:last-child{border-bottom:0}.ax404-number{font-size:105px}.ax404-shell{border-radius:20px}}
        @media(max-width:380px){.ax404{padding:18px 10px}.ax404-actions{width:100%}.ax404-button{width:100%}.ax404-bottom{font-size:9px}}
        @media(prefers-reduced-motion:reduce){.ax404-orbit,.ax404-zero{animation:none}.ax404-button{transition:none}}
      `}</style>
    </main>
  );
}
