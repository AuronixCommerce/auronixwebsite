/** Hand-composed scene briefs. Decorative illustrations never represent live account data. */
export type BusinessObject='warehouse'|'parcel'|'catalog'|'store'|'truck'|'document'|'envelope'|'calendar'|'clock'|'monitor'|'server'|'code'|'headset'|'shield'|'key'|'books'|'chart'|'bell'|'people'|'settings'|'browser'|'nodes'|'plane'|'lock'|'receipt'|'scales'|'folder';
export type BusinessMotion='glide'|'lift'|'sway'|'turn'|'pulse'|'still';
export type SceneActor={object:BusinessObject;x:number;y:number;z:number;scale:number;motion:BusinessMotion};
export type PageScene={id:string;title:string;caption:string;labels:readonly string[];floor:'platform'|'route'|'steps'|'desk'|'network';actors:SceneActor[];accent:string};
const actor=(object:BusinessObject,x:number,y:number,z:number,scale=1,motion:BusinessMotion='sway'):SceneActor=>({object,x,y,z,scale,motion});
const scene=(id:string,title:string,caption:string,labels:readonly string[],floor:PageScene['floor'],actors:SceneActor[],accent='#79b8a8'):PageScene=>({id,title,caption,labels,floor,actors,accent});

export const PAGE_SCENES:Record<string,PageScene>={
 '/projects/kesar-lane':scene('kesar-lane-retail','Everyday car essentials','A retail brand by Auronix Commerce LLC.',['Kesar Lane','Practical tools','Pakistan'],'platform',[actor('store',-1,0,.1,1,'still'),actor('parcel',1,0,-.1,.85,'lift')],'#a84b21'),
 '/':scene('commerce-journey','From source to marketplace','The connections behind thoughtful commerce.',['Source','Prepare','Market'],'route',[actor('warehouse',-1.65,0,-.35,.8,'still'),actor('parcel',0,0,.35,.85,'glide'),actor('store',1.6,0,-.2,.9,'still')]),
 '/supplier':scene('supplier-workbench','Your catalog. Its next opportunity.','A dedicated place for products, documents and partnership.',['Products','Catalog','Partnership'],'desk',[actor('parcel',-1.15,0,.4,.9,'lift'),actor('catalog',.55,.1,-.2,1.05,'sway'),actor('folder',1.5,0,.55,.65,'still')]),
 '/supplier/track':scene('supplier-milestones','Follow your next step','Your application and documents, connected along one path.',['Application','Documents','Review'],'route',[actor('document',-1.5,0,-.3,.8,'still'),actor('folder',0,0,.2,.9,'lift'),actor('shield',1.45,.1,-.2,.8,'sway')]),
 '/solutions':scene('commerce-capabilities','The moving parts, connected','Sourcing, catalog preparation and distribution in one composition.',['Source','Organize','Distribute'],'network',[actor('warehouse',-1.55,0,-.45,.7,'still'),actor('catalog',0,.15,.2,.8,'sway'),actor('truck',1.5,0,-.15,.8,'glide')]),
 '/marketplace-expertise':scene('marketplace-shelves','Ready for the marketplace','A storefront, structured product data and considered operations.',['Listings','Catalogs','Channels'],'platform',[actor('store',-.8,0,-.3,1,'still'),actor('catalog',1.15,.05,.35,.8,'lift')],'#d9a75f'),
 '/amazon-store':scene('amazon-storefront','AuronixDirect on Amazon','Browse the storefront and continue to Amazon.',['Discover','Browse','Visit Amazon'],'desk',[actor('store',0,0,-.1,1.25,'still'),actor('parcel',-1.45,0,.5,.65,'lift'),actor('browser',1.45,.15,-.2,.6,'sway')],'#e6a548'),
 '/our-process':scene('partnership-staircase','A considered path forward','Each step builds on the one before it.',['Discover','Evaluate','Connect'],'steps',[actor('parcel',-1.45,0,0,.65,'lift'),actor('catalog',0,.32,0,.75,'sway'),actor('store',1.4,.64,0,.8,'still')]),
 '/partners':scene('partnership-table','Good relationships start here','Two sides, shared information and a practical next step.',['Introduce','Explore','Connect'],'desk',[actor('people',-1.3,0,-.15,.8,'still'),actor('document',0,.1,.4,.75,'lift'),actor('people',1.3,0,-.15,.8,'still')]),
 '/why-work-with-us':scene('shared-foundations','Built around lasting relationships','Clear information and thoughtful operations support the partnership.',['Clarity','Discipline','Partnership'],'steps',[actor('shield',-1.3,0,0,.8,'sway'),actor('warehouse',.3,.32,-.2,.9,'still'),actor('people',1.6,.64,.4,.65,'still')]),
 '/about':scene('company-foundations','A Florida company. A connected outlook.','The company, its people and the commerce they make possible.',['Company','People','Commerce'],'platform',[actor('warehouse',-.7,0,-.3,1.2,'still'),actor('people',1.25,0,.3,.95,'sway')]),
 '/company-verification':scene('company-records','Clear business information','Company records and contact channels, in one place.',['Business','Records','Contact'],'desk',[actor('document',-1,.05,-.2,1.05,'still'),actor('shield',.7,.2,.3,1,'sway'),actor('envelope',1.6,0,-.4,.55,'still')]),
 '/contact':scene('contact-correspondence','A conversation starts with a message','Your inquiry, sent toward the right next step.',['Your message','Our team','Next step'],'route',[actor('envelope',-.9,0,.1,1.15,'lift'),actor('plane',.7,.65,-.2,.8,'glide'),actor('people',1.6,0,.3,.65,'still')]),
 '/support':scene('support-desk','Help, with context','Conversations and useful references meet at the support desk.',['Question','Context','Support'],'desk',[actor('headset',-.8,.15,-.1,1.1,'sway'),actor('document',1.1,0,.3,.85,'lift')]),
 '/support/contact':scene('support-ticket-envelope','The details that help us help','A clear issue and its supporting information travel together.',['Details','Context','Reply'],'desk',[actor('browser',-1.05,.05,-.2,.85,'still'),actor('envelope',.75,0,.35,1,'lift')]),
 '/support/chat':scene('support-conversation','Keep the conversation together','A place for your question and the next useful answer.',['Ask','Explain','Continue'],'network',[actor('headset',-1.1,0,-.2,.75,'still'),actor('document',.65,0,.35,.75,'lift')]),
 '/partnership-call':scene('partnership-calendar','Make room for a conversation','Choose an available appointment and verify the details.',['Choose a time','Verify','Meet'],'desk',[actor('calendar',-.55,0,-.2,1.2,'still'),actor('clock',1.05,.2,.35,.9,'turn')]),
 '/partner-portal':scene('partner-launchpad','Your partnership workspace','Account access connects your catalog, documents and support.',['Account','Catalog','Support'],'network',[actor('lock',-1.35,0,-.15,.7,'still'),actor('browser',0,.1,.2,1,'lift'),actor('catalog',1.45,0,-.15,.7,'sway')]),
 '/seller':scene('seller-portal-entrance','A workspace for your business','Start with your details and build toward a connected account.',['Apply','Review','Workspace'],'route',[actor('document',-1.3,0,.1,.8,'lift'),actor('browser',1,.1,-.2,1.1,'still')]),
 '/seller/apply':scene('seller-application-desk','Introduce your business','Business details and product information, ready for review.',['Company','Products','Documents'],'desk',[actor('document',-.9,0,-.2,1,'sway'),actor('catalog',.95,.1,.3,.95,'lift')]),
 '/seller/application/track':scene('seller-progress-path','Your application journey','Follow the application and its requested information.',['Submission','Information','Decision'],'route',[actor('document',-1.45,0,-.2,.7,'still'),actor('envelope',0,0,.35,.8,'glide'),actor('shield',1.4,.1,-.2,.8,'sway')]),
 '/aio':scene('aio-answer-workspace','From a question to a useful next step','References and context connect to the answer.',['Question','Sources','Answer'],'network',[actor('books',-1.4,0,-.3,.8,'still'),actor('nodes',0,.3,.15,1,'pulse'),actor('document',1.4,.1,-.1,.9,'lift')],'#9994d6'),
 '/aio/chat':scene('aio-conversation-cards','A space for your next question','Context stays with the conversation.',['Question','Context','Answer'],'desk',[actor('document',-.9,.05,-.2,.8,'sway'),actor('document',.8,.2,.3,1,'lift')],'#9994d6'),
 '/aio/3':scene('aio-next-workshop','The next chapter, taking shape','A preview of ideas for the next AIO experience.',['Explore','Develop','Refine'],'platform',[actor('nodes',-.85,.4,0,1.25,'pulse'),actor('code',1.1,.1,.25,.9,'sway')],'#a995d5'),
 '/aio/one/goodbye':scene('aio-one-farewell','A final conversation','AIO One reflections and the transition to the next chapter.',['Reflect','Ask','Continue'],'desk',[actor('books',-.85,0,0,1,'still'),actor('nodes',1,.25,.2,1,'pulse')],'#d9a75f'),
 '/aio/developers':scene('api-request-pipeline','Your app. AIO. A response.','A request passes through the API and returns to your application.',['Your app','AIO API','Response'],'route',[actor('code',-1.55,.05,-.2,.9,'still'),actor('server',0,.1,.15,.85,'pulse'),actor('document',1.55,.05,-.2,.85,'lift')],'#82a7dd'),
 '/aio/developers/console':scene('developer-workbench','The tools behind your integration','Keys, usage and your development workspace.',['Keys','Workspace','Usage'],'desk',[actor('key',-1.4,0,.25,.7,'turn'),actor('monitor',0,0,-.2,1.1,'still'),actor('chart',1.4,.1,.25,.7,'lift')],'#82a7dd'),
 '/aio/developers/terms':scene('api-agreement','Understand the API relationship','Terms, prepaid usage and responsibilities, together.',['Terms','Credits','Responsibilities'],'desk',[actor('document',-.85,.05,-.1,1.1,'still'),actor('receipt',.9,0,.25,.9,'sway')],'#82a7dd'),
 '/aio/developers/changelog':scene('api-release-train','The API, evolving','Follow published changes as the platform develops.',['Release','Changes','Reference'],'steps',[actor('code',-1.25,0,0,.75,'still'),actor('document',.1,.32,0,.85,'lift'),actor('server',1.5,.64,0,.65,'pulse')],'#82a7dd'),
 '/aio/sources/[id]':scene('source-reference-desk','Go back to the source','A reference sits alongside the context it supports.',['Reference','Context','Details'],'desk',[actor('books',-.9,0,-.2,1,'still'),actor('document',.9,.1,.3,1,'lift')],'#9994d6'),
 '/help':scene('help-reference-library','Find your next useful reference','Troubleshooting, organized around the task.',['Find','Read','Resolve'],'desk',[actor('books',-.75,0,-.15,1.2,'still'),actor('browser',1.15,.1,.3,.85,'lift')]),
 '/guides':scene('guide-library-shelves','A little guidance, in motion','Video and written guides share one library.',['Watch','Read','Try'],'platform',[actor('books',-1.2,0,-.2,.85,'still'),actor('monitor',.55,0,.2,1.1,'sway'),actor('document',1.7,.1,-.3,.6,'lift')]),
 '/guide':scene('video-guide-studio','A closer look at Auronix','The walkthrough, its chapters and your next step.',['Watch','Explore','Continue'],'desk',[actor('monitor',-.6,0,-.15,1.25,'still'),actor('books',1.25,0,.4,.75,'sway')]),
 '/faq':scene('questions-and-references','Good questions deserve clear answers','Questions and reference material, side by side.',['Questions','Answers','Details'],'network',[actor('document',-1,.15,.1,.95,'lift'),actor('books',1,0,-.2,1.1,'still')]),
 '/blog':scene('commerce-journal','Notes from the world of commerce','Ideas, references and a fresh perspective.',['Read','Consider','Explore'],'desk',[actor('books',-.8,0,-.25,1,'still'),actor('document',.85,.15,.3,1.1,'sway')],'#b7a087'),
 '/blog/[slug]':scene('journal-reading-desk','A closer look','Read the article and explore its references.',['Article','Ideas','References'],'desk',[actor('document',0,.1,0,1.3,'sway'),actor('books',-1.4,0,.3,.65,'still')],'#b7a087'),
 '/careers':scene('careers-next-step','Bring your perspective','People, opportunities and the next step in your work.',['People','Opportunity','Growth'],'steps',[actor('people',-1.3,0,0,.85,'still'),actor('folder',.1,.32,0,.85,'lift'),actor('people',1.45,.64,0,.8,'still')]),
 '/privacy':scene('privacy-vault','Information, handled with care','Privacy choices and protected records.',['Information','Choices','Protection'],'desk',[actor('folder',-1,0,-.1,1,'still'),actor('shield',.85,.15,.3,1.15,'sway')]),
 '/terms':scene('terms-balance','A clear relationship','Read the terms and understand each side’s responsibilities.',['Terms','Use','Responsibilities'],'platform',[actor('scales',-.55,0,0,1.15,'sway'),actor('document',1.35,.05,.25,.8,'still')]),
 '/disclaimer':scene('important-context','Read with context','Useful information and the limits that belong beside it.',['Information','Context','Limitations'],'desk',[actor('document',-.8,0,-.1,1.15,'still'),actor('browser',1,.1,.3,.85,'sway')]),
 '/cookie-policy':scene('preference-controls','Your browsing choices','Essential operation and optional preferences, kept distinct.',['Essential','Preferences','Choices'],'desk',[actor('settings',-.55,0,0,1.15,'sway'),actor('document',1.2,.05,.3,.8,'still')]),
 '/status':scene('service-observatory','Keeping the picture clear','Service information, incident context and published updates.',['Observe','Investigate','Update'],'network',[actor('server',-1.3,0,-.1,.85,'still'),actor('chart',.2,.05,.3,1,'pulse'),actor('document',1.55,.1,-.2,.7,'lift')]),
 '/whats-new':scene('public-release-journal','The next page in the story','Published improvements and new ways to use Auronix.',['Updates','Improvements','Explore'],'steps',[actor('document',-1.25,0,0,.8,'still'),actor('browser',.1,.32,0,.9,'lift'),actor('plane',1.45,.95,.1,.8,'glide')]),
 '/notifications':scene('personal-inbox','The updates that belong together','Application, account and support messages in one inbox.',['Applications','Account','Support'],'desk',[actor('bell',-.8,.1,-.1,1,'sway'),actor('envelope',.95,0,.3,1,'lift')]),
 '/snuzeiiii':scene('snuzeiiii-discovery','Your next discovery','Search, sources and your Snuzeiiii identity.',['Search','Sources','Explore'],'network',[actor('browser',-1,0,.2,1,'still'),actor('nodes',1,.1,-.2,1,'pulse')]),
 '/account':scene('identity-entry','Your identity. Your choice.','Email sign-in and Snuzeiiii authorization in one place.',['Email','Account','Continue'],'desk',[actor('people',-1,0,.2,1,'still'),actor('key',1,.1,-.2,1,'turn')]),
 '/account/callback':scene('identity-authorization-return','A verified connection','Finish the identity handoff to your Auronix workspace.',['Snuzeiiii','Identity','Auronix'],'route',[actor('shield',-1,0,.2,1,'sway'),actor('browser',1,.1,-.2,1,'still')]),
 '/account/verify':scene('identity-email-confirmation','Confirm the email you own','A secure email confirmation for your account.',['Email','Confirm','Continue'],'desk',[actor('envelope',-1,0,.2,1,'lift'),actor('shield',1,.1,-.2,1,'still')]),
 '/forgot-password':scene('account-recovery-mail','A path back to your account','A recovery message connects to your secure account.',['Email','Recovery','Access'],'route',[actor('envelope',-1,0,.2,1.05,'lift'),actor('key',1,.15,-.15,1,'turn')]),
 '/reset-password':scene('password-key-workbench','Set your next secure password','A private recovery step for your account.',['Recover','Update','Sign in'],'desk',[actor('key',-.7,.1,.2,1.2,'turn'),actor('lock',1,.05,-.2,1,'still')]),
 '/newsletter/confirm':scene('newsletter-envelope-seal','Confirm your newsletter choice','Your email preference starts with confirmation.',['Email','Confirm','Updates'],'desk',[actor('envelope',-.5,0,0,1.25,'lift'),actor('shield',1.1,.1,.3,.75,'sway')]),
 '/newsletter/preferences':scene('newsletter-personal-controls','Choose the updates you want','Topics and frequency, arranged around your preferences.',['Topics','Frequency','Preferences'],'desk',[actor('settings',-.8,0,-.1,1.1,'sway'),actor('envelope',1.05,.1,.3,.95,'lift')]),
 '/newsletter/unsubscribe':scene('newsletter-exit-controls','Your inbox. Your choice.','A clear way to change newsletter delivery.',['Newsletter','Preferences','Choice'],'route',[actor('envelope',-1,0,.25,1,'glide'),actor('settings',1,0,-.2,1,'still')]),
 '/go/[token]':scene('secure-link-handoff','Continue to your next step','A secure link connects to its intended destination.',['Link','Destination','Continue'],'route',[actor('key',-1,0,.2,1,'turn'),actor('browser',1,.1,-.2,1,'still')]),
 '/maintenance':scene('maintenance-workbench','Making room for improvements','A focused pause while work takes place.',['Maintain','Refine','Return'],'desk',[actor('settings',-.85,0,-.1,1.1,'turn'),actor('warehouse',1.05,0,.2,.85,'still')]),
};

// Each private workspace has its own subject and arrangement, using reusable model parts.
const objectLabels:Record<BusinessObject,string>={warehouse:'Operations',parcel:'Products',catalog:'Catalog',store:'Marketplace',truck:'Distribution',document:'Documents',envelope:'Messages',calendar:'Appointments',clock:'Timing',monitor:'Workspace',server:'Infrastructure',code:'Integration',headset:'Support',shield:'Protection',key:'Access',books:'References',chart:'Insights',bell:'Notifications',people:'People',settings:'Preferences',browser:'Website',nodes:'Context',plane:'Delivery',lock:'Account',receipt:'Records',scales:'Responsibilities',folder:'Information'};
const privateBriefs:[string,string,string,BusinessObject,BusinessObject,PageScene['floor']][]=[
 ['/admin','operations-overview','The operations workspace','warehouse','chart','network'],
 ['/aio/3/preview','aio-three-early-preview','Explore AIO 3 with web sources','browser','nodes','desk'],
 ['/admin/aio3/chat','aio-three-chat-preview','AIO 3 with Snuzeiiii web search','browser','nodes','desk'],
 ['/admin/aio3','aio-three-evaluation','Evaluate AIO 3 before launch','chart','nodes','desk'],
 ['/admin/ai','aio-operations','Knowledge and conversation tools','nodes','settings','desk'],
 ['/admin/aio/model/usage','aio-usage-observatory','AIO request diagnostics','chart','shield','desk'],
 ['/admin/snuzeiiii/model/usage','snuzeiiii-usage-observatory','Snuzeiiii request diagnostics','browser','chart','desk'],
 ['/admin/audit','audit-records','A record of important actions','document','shield','route'],
 ['/admin/blog','editorial-desk','Ideas ready for publication','books','browser','desk'],
 ['/admin/careers','careers-desk','People and opportunities','people','folder','steps'],
 ['/admin/changelog','release-desk','The public update journal','document','plane','steps'],
 ['/admin/contact','contact-inbox','Business correspondence','envelope','people','desk'],
 ['/admin/deal-room','commercial-review','Products and commercial details','parcel','document','desk'],
 ['/admin/developers','developer-operations','Integrations and developer accounts','server','key','network'],
 ['/admin/email-delivery','mail-delivery-route','The path behind a message','envelope','server','route'],
 ['/admin/faqs','answer-library','Questions and useful references','books','document','desk'],
 ['/admin/knowledge','knowledge-review','Company sources, organized','folder','books','platform'],
 ['/admin/legal','policy-desk','Policies and responsibilities','scales','document','desk'],
 ['/admin/login','admin-secure-access','Access your operations workspace','lock','shield','platform'],
 ['/admin/newsletter','newsletter-studio','The next newsletter','envelope','browser','desk'],
 ['/admin/newsletter/ai/pages','newsletter-page-workbench','Page context for newsletters','browser','nodes','network'],
 ['/admin/newsletter/analytics','newsletter-insights','Understand newsletter activity','chart','envelope','steps'],
 ['/admin/newsletter/reasons','subscriber-feedback','Understand subscriber choices','settings','document','desk'],
 ['/admin/newsletter/subscribers','subscriber-directory','Newsletter contacts and preferences','people','envelope','network'],
 ['/admin/notifications','operations-inbox','Tasks and messages in one place','bell','folder','desk'],
 ['/admin/operations','partnership-operations','Appointments, feedback and handoffs','calendar','headset','desk'],
 ['/admin/pagesmanager','website-workbench','The pages behind the experience','browser','settings','network'],
 ['/admin/partners','partner-directory','Connections across the business','people','warehouse','route'],
 ['/admin/popup','announcement-studio','Compose the next announcement','browser','bell','desk'],
 ['/admin/reports','reporting-workbench','A closer look at operations','chart','document','platform'],
 ['/admin/security','security-workbench','Account controls and access','shield','key','network'],
 ['/admin/sellers','seller-review-desk','Seller accounts and applications','store','folder','desk'],
 ['/admin/settings','workspace-controls','Settings that shape the experience','settings','browser','desk'],
 ['/admin/settings/business','business-record-workbench','Company information and channels','warehouse','document','platform'],
 ['/admin/status','incident-workbench','Service information and incidents','server','clock','network'],
 ['/admin/suppliers','supplier-review-desk','Supplier introductions and documents','catalog','warehouse','desk'],
 ['/admin/tickets','support-ticket-desk','Conversations and issue context','headset','folder','desk'],
 ['/admin/users','account-directory','People and account access','people','lock','network'],
 ['/seller/login','seller-secure-access','Open your seller workspace','key','browser','route'],
 ['/seller/activate','seller-account-setup','A secure start to your account','lock','document','desk'],
 ['/seller/activate/[token]','seller-invitation','Your account invitation','envelope','key','route'],
 ['/seller/dashboard','seller-workspace','Your business, connected','store','chart','platform'],
 ['/seller/dashboard/catalogs','seller-catalog-library','The details behind your products','catalog','folder','desk'],
 ['/seller/dashboard/products','seller-product-shelves','Your product workspace','parcel','store','platform'],
 ['/seller/deal-room','seller-commercial-desk','Commercial details, together','document','parcel','desk'],
 ['/seller/notifications','seller-message-tray','Partnership updates in one place','envelope','bell','route'],
 ['/seller/profile','seller-business-card','The profile behind your business','people','document','platform'],
 ['/seller/settings','seller-preference-desk','Your workspace preferences','settings','lock','desk'],
 ['/seller/support','seller-support-desk','Support with business context','headset','catalog','desk'],
 ['/seller/support/chat','seller-conversation','Keep your support context together','headset','document','network'],
 ['/seller/policy','seller-responsibilities','A clear partnership framework','scales','store','desk'],
];
for(const [route,id,title,left,right,floor] of privateBriefs){
 PAGE_SCENES[route]=scene(id,title,'Tools and information for this part of your workspace.',[objectLabels[left],'Workspace',objectLabels[right]],floor,[actor(left,-.95,0,-.2,1.05,'still'),actor(right,1.05,.1,.3,.95,id.includes('access')?'turn':'lift')],'#8baad0');
}
const helpBriefs:[string,string,BusinessObject,BusinessObject][]=[
 ['seller-dashboard-access','Workspace access','browser','lock'],['seller-application-resume','Continue an application','document','folder'],['email-verification','Verify your email','envelope','shield'],['seller-invitation-link','Open your invitation','envelope','key'],['password-reset-link','Recover your account','key','lock'],['seller-profile-saving','Keep your profile current','people','document'],['catalog-product-errors','Organize catalog information','catalog','parcel'],['seller-notifications','Find your updates','bell','envelope'],['support-ticket-problems','Share useful issue context','headset','browser'],['maintenance-page','Understand a maintenance pause','settings','clock'],['browser-site-data','Understand your browser data','browser','shield'],
];
for(const [slug,title,left,right] of helpBriefs)PAGE_SCENES['/help/'+slug]=scene('help-'+slug,title,'A visual companion to this troubleshooting guide.',['Understand','Check','Continue'],'desk',[actor(left,-.9,0,-.2,1,'still'),actor(right,1,.1,.3,.95,'sway')]);
const aliases:Record<string,string>={'/become-a-supplier':'/supplier','/cookies':'/cookie-policy'};
export function pageScene(path:string):PageScene {
 const route=path.split(/[?#]/,1)[0].replace(/\/$/,'')||'/';
 const exact=PAGE_SCENES[aliases[route]||route];if(exact)return exact;
 if(route.startsWith('/blog/'))return PAGE_SCENES['/blog/[slug]'];
 if(route.startsWith('/aio/sources/'))return PAGE_SCENES['/aio/sources/[id]'];
 if(route.startsWith('/seller/activate/'))return PAGE_SCENES['/seller/activate/[token]'];
 if(route.startsWith('/go/'))return PAGE_SCENES['/go/[token]'];
 if(route.startsWith('/help/'))return PAGE_SCENES['/help'];
 return PAGE_SCENES['/'];
}

export function sceneById(id:string){return Object.values(PAGE_SCENES).find(scene=>scene.id===id)||PAGE_SCENES['/'];}
