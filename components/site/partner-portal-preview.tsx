"use client";
import {useState} from "react";
import {ArrowUpRight, FileText, Package, ShieldCheck} from "lucide-react";
import Link from "next/link";
const examples={
 seller:[
  {tab:"Product drafts",heading:"Product workspace",cols:["SKU","Category","Status"],rows:[["HOME-001","Home & safety","Draft"],["ELEC-002","Electronics","Review"],["AUTO-003","Automotive","Draft"]]},
  {tab:"Catalogs",heading:"Catalog library",cols:["File","Type","Status"],rows:[["catalog.csv","Product catalog","Uploaded"],["supplier-sheet.pdf","Documentation","Pending"]]},
  {tab:"Support",heading:"Support tickets",cols:["Topic","Priority","Status"],rows:[["Listing question","Normal","Open"],["Catalog help","Normal","Resolved"]]},
 ],
 supplier:[
  {tab:"Application",heading:"Application tracking",cols:["Milestone","Owner","Status"],rows:[["Business details","Partner","Submitted"],["Document review","Auronix","In review"],["Decision","Auronix","Pending"]]},
  {tab:"Documents",heading:"Catalog & documents",cols:["File","Type","Status"],rows:[["wholesale-list.csv","Catalog","Received"],["authorization.pdf","Authorization","Review"]]},
  {tab:"Next steps",heading:"Partnership workflow",cols:["Step","Action","Status"],rows:[["1","Submit profile","Complete"],["2","Provide catalog","Complete"],["3","Team review","Pending"]]},
 ]
};
export function PartnerPortalPreview({mode}:{mode:"seller"|"supplier"}){
 const [selected,setSelected]=useState(0);const items=examples[mode],current=items[selected]||items[0];
 return <section className="mb-9 overflow-hidden rounded-[26px] border border-border bg-card shadow-sm" aria-label={mode==="seller"?"Seller workspace preview":"Supplier workspace preview"}>
  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-6 sm:p-8"><div><span className="text-xs font-semibold uppercase tracking-[.16em] text-foreground-muted">WORKSPACE PREVIEW</span><h2 className="mt-2 text-2xl font-semibold tracking-tight">{mode==="seller"?"Explore the seller dashboard.":"See how supplier onboarding works."}</h2><p className="mt-2 text-sm leading-6 text-foreground-muted">Illustrative example records only · No live partner information or guaranteed review times</p></div><span className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs text-foreground-muted"><ShieldCheck size={14}/> Secure account access</span></div>
  <div className="grid md:grid-cols-[210px_1fr]"><div className="flex flex-wrap content-start gap-2 border-b border-border bg-background-subtle p-4 md:flex-col md:border-b-0 md:border-r">{items.map((item,i)=><button type="button" key={item.tab} onClick={()=>setSelected(i)} aria-pressed={selected===i} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-left text-sm transition ${selected===i?"bg-card font-semibold shadow-sm ring-1 ring-border":"text-foreground-muted hover:bg-card/70"}`}>{i===0?<Package size={16}/>:i===1?<FileText size={16}/>:<ShieldCheck size={16}/>} {item.tab}</button>)}</div>
  <div className="min-w-0 p-5 sm:p-7"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><span className="text-xs text-foreground-muted">Workspace / {current.tab}</span><h3 className="mt-1 text-lg font-semibold">{current.heading}</h3></div><span className="rounded-full border border-border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">DEMO DATA</span></div>
  <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[420px] text-left text-sm"><thead className="bg-background-subtle text-xs text-foreground-muted"><tr>{current.cols.map(c=><th key={c} className="px-4 py-3 font-medium">{c}</th>)}</tr></thead><tbody>{current.rows.map((r,i)=><tr key={i} className="border-t border-border">{r.map((v,j)=><td key={j} className="px-4 py-4">{j===r.length-1?<span className="rounded-full bg-background-subtle px-3 py-1 text-xs">{v}</span>:v}</td>)}</tr>)}</tbody></table></div>
  <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-foreground-muted">Interactive feature preview, not a real account or order.</p><Link href={mode==="seller"?"/seller/login":"/supplier/track"} className="inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4">Open {mode==="seller"?"seller login":"application tracking"} <ArrowUpRight size={15}/></Link></div>
  </div></div></section>;
}
