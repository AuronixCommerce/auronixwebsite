export type PublicRelease = { id:string;version:string;title:string;summary:string;releaseDate:number;features:string[];fixes:string[];improvements:string[] };

export const PUBLIC_RELEASES:PublicRelease[]=[{
  id:'autoplay-scenes-2026-12-07',version:'December 2026 · Motion update',releaseDate:Date.UTC(2026,11,7),
  title:'Business scenes, now in motion.',
  summary:'Automatic, clearer movement explains the task behind each scene.',
  features:['Parcels travel from source toward the marketplace, and AIO API request packets move between application, infrastructure and response.','Appointment scenes animate their clock hands and calendar selection; document scenes show information being reviewed.'],
  fixes:['Removed scene play/pause controls and the saved pause setting that could stop every illustration.','Typing in a form no longer freezes page illustrations.','A lightweight animated diagram remains available while the full scene loads.'],
  improvements:['Larger scene drawings on smaller screens.','Page motion starts automatically and resumes when you return to the page.'],
},{
  id:'auronix-spatial-2026-12-05',version:'December 2026 · Experience update',releaseDate:Date.UTC(2026,11,5),
  title:'A scene for every task.',
  summary:'Purpose-built business illustrations bring the right context to each part of Auronix, alongside a more comfortable AIO workspace.',
  features:['Explore sourcing, catalog, appointment and developer scenes designed around the page you are using.','AIO One combines more preparation with focused, concise final replies.','Page-specific motion starts automatically, with lighter movement for reduced-motion settings.'],
  fixes:['Scene drawings stay inside their sections while scrolling.','Repeated logo objects and blanket text-blur entrance effects have been removed.','Hidden upload fields no longer widen supplier forms.'],
  improvements:['Business artwork uses sharp vector projection on phones and browsers without WebGL.','AIO One displays its concise answer at normal speed after preparation.','Public developer API examples use auronixcommerce.com directly.'],
},{
  id:"auronix-experience-2026-12",version:"December 2026",releaseDate:Date.UTC(2026,11,2),
  title:"A clearer way to work with Auronix.",
  summary:"More space for your questions, easier ways to find your next step, and a refreshed experience wherever you visit us.",
  features:["AIO 3 is coming soon. Explore the announcement and request consideration for limited early access.","Report website issues by selecting a page, area and exact element for the team to review.","A refreshed AIO popup and full-page workspace, with model selection and reply preferences.","A redesigned website search with page, service, answer and policy filters.","A more comfortable dark appearance, with clearer text and refined surfaces."],
  fixes:["AIO follow-up questions stay together in one conversation. Refresh starts fresh, with previous chats and AI-generated topic names in History.","Supplier and support forms give clearer guidance when a required detail is missing.","Mobile navigation and search work together without interrupting your page.","Chat controls and transcript requests fit smaller screens more comfortably."],
  improvements:["Find your next step in a simpler footer, with clear links for commerce, AIO and support.","Explore supplier tutorials, account help and AIO videos in the guide library.","Keep conversations together with account-synced history, search and pinned answers.","Receive clearer Auronix emails with the signature O, readable layouts and formatted transcripts."],
}];
const text=(v:unknown,n:number)=>typeof v === "string"?v.trim().slice(0,n):"";
const lines=(v:unknown)=>Array.isArray(v)?v.filter((x):x is string=>typeof x === "string").map(x=>x.trim().slice(0,500)).filter(Boolean).slice(0,20):[];

/** Public release notes require an explicit audience decision. Never serialize internal metadata. */
export function publicReleaseNotes(value:unknown,now=Date.now()):PublicRelease[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([id,entry])=>{
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const r=entry as Record<string,unknown>;
    if (r.audience !== "public" || r.published !== true) return [];
    const title=text(r.title,180),summary=text(r.summary,1200),date=Number(r.releaseDate);
    if (!title || !summary || !Number.isFinite(date) || date<=0 || date>now) return [];
    return [{id,version:text(r.version,60),title,summary,releaseDate:date,features:lines(r.features),fixes:lines(r.fixes),improvements:lines(r.improvements)}];
  }).sort((a,b)=>b.releaseDate-a.releaseDate).slice(0,40);
}
export function mergePublicReleases(value:unknown) {
  const entries=publicReleaseNotes(value),ids=new Set(PUBLIC_RELEASES.map(r=>r.id));
  return [...PUBLIC_RELEASES,...entries.filter(r=>!ids.has(r.id))].sort((a,b)=>b.releaseDate-a.releaseDate);
}
