import { AIO_LAUNCH_LABEL } from './aio/launch';
export type SiteKnowledgeEntry = {
  path: string;
  title: string;
  visibility: 'public' | 'private';
  summary: string;
  topics: string[];
  actions?: string[];
  related?: string[];
  updatedAt?: string;
};

export const AURONIX_SITE_KNOWLEDGE: SiteKnowledgeEntry[] = [
  {path:'/account',title:'Auronix accounts — email/password and Sign in with Snuzeiiii',visibility:'public',updatedAt:'2026-12-13',summary:'Auronix account entry is https://auronixcommerce.com/account. Users can sign up and sign in directly with their own existing email address and a password, or choose the separate Sign in with Snuzeiiii button. The Snuzeiiii button starts a fresh authorization request and redirects to https://snuzeiiii.auronixcommerce.com/authorize, where the user chooses a verified remembered account or selects Use another account or Create a Snuzeiiii account. After reviewing the requesting service, the user explicitly selects Allow and continue to share only a verified email address and stable account ID, then returns signed in to Auronix. Cancel grants no new access. New signups confirm their email before continuing; an existing account signs in. Snuzeiiii can remember up to five verified signed-in accounts on a browser for up to five days with secure HttpOnly cookies. This uses email addresses the user already owns; it does not create email addresses or inboxes. Signing in never grants supplier, developer or administrator approval, developer credits, API permissions or admin security verification. Those remain separate. Authorization codes are single-use and expire after two minutes; a pending sign-in request lasts ten minutes. For an expired or used authorization, start again from /account with Sign in with Snuzeiiii rather than reusing the callback URL. Password reset is /forgot-password. Never collect passwords or email verification codes in chat. Other Auronix apps can retain their own browser session and should be signed out there as needed.',topics:['Snuzeiiii accounts','Auronix account','sign in with Snuzeiiii','login','sign up','signup','email verification','choose account','use another account','authorize access','Allow and continue','expired authorization','password reset','new account features'],actions:['open account sign-in or signup','start Snuzeiiii authorization','reset password'],related:['/snuzeiiii','/seller/login','/aio/developers/console','/partner-portal','/forgot-password']},

  {path:'/snuzeiiii',title:'Snuzeiiii — Free search with AIO Overviews',visibility:'public',updatedAt:'2026-12-13',summary:'Snuzeiiii Search is a free public search website operated by Auronix Commerce LLC at https://snuzeiiii.auronixcommerce.com/. It offers website, image, news and video searches, regional settings, Safe Search, recency and website filters, exact phrases, device-local saved links and exports, light/dark/system themes and motion preferences. Smart searches include live autocomplete, related searches and spelling corrections when returned by the search service, richer source cards and sitelinks, image previews, and cited AIO follow-up questions. Optional recent-search history stays on the device. Search and overview loading states use animations and the Snuzeiiii logo, with reduced-motion preferences respected. After web results arrive, AIO may summarize a bounded set of search snippets with citations back to source URLs. Overviews can be unavailable or inaccurate; users should check original sources. Public searching does not require an account or subscription. Dedicated Snuzeiiii accounts are available at https://snuzeiiii.auronixcommerce.com/account with email verification, sign-in, signup and up to five remembered browser accounts. Auronix also offers a separate Sign in with Snuzeiiii authorization flow at /account: choose an account, review verified-email and account-ID access, then Allow and continue. Login does not approve restricted services. Account creation does not sync saved links or create an email inbox. It is currently a website, not a released standalone Windows browser. The dedicated Auronix introduction page includes search examples and links to the live service.',topics:['Snuzeiiii','search engine','free search','smart search','AIO Overview','web search','images','news','videos','saved links'],actions:['open Snuzeiiii Search','explore search features'],related:['/aio','/snuzeiiii']},
  {path:'/aio/developers',title:'AIO for developers — API platform',visibility:'public',updatedAt:'2026-11-16',summary:'AIO for developers is Auronix Commerce LLC’s text-generation API platform. Create an email-verified account, submit a use case, wait for admin approval, request at least 5 prepaid credits, receive real manual payment instructions, submit a transfer reference, and wait for staff verification before credits are granted. Approval and customer payment claims do not automatically fund a wallet. Multiple named API keys share one wallet. The platform supports AIO One, AIO 2 and AIO 2 Fast, usage charts, spending controls, key model/IP/expiry restrictions, low-balance alerts, signed webhooks, branded approved-payment receipts and Node.js/Python starters. API v1 is text only and has no administrative or customer-action access. The approved AIO for developers logo is shown on developer pages and in developer-related chat replies. Current published prices come from live pricing evidence; never quote old launch rates as current.',topics:['AIO developer platform','AIO API','developer account','API access','approval','API keys','SDK','webhooks','API credits','billing','tokens','pricing'],actions:['apply for API access','open developer console','view current model pricing','download SDK starter'],related:['/aio/developers/console','/aio/developers#models','/aio/developers/terms','/aio/developers/changelog']},
  {path:'/aio/developers/console',title:'AIO Developer Console',visibility:'public',updatedAt:'2026-11-16',summary:'The developer console provides email verification, application review status, API keys, live metered playground, credit requests and manual-payment status, balance and usage history, daily/monthly spending controls, key permissions, webhook configuration and receipt downloads. Actual balances, application details, keys and receipts require the owner’s authenticated account or an authorized administrator. Keys and signing secrets are shown once; never ask users to paste them into chat. The playground defaults to AIO 2 with 4096 completion tokens; developers can choose up to 8192, and explicit smaller API limits are respected. Supported GPT-OSS models use high reasoning effort. Reasoning counts when included by the provider in reported output usage; limits are not minimum charges.',topics:['developer console','API key','API credits','playground','test API','API usage','tokens','spending limits','receipts','webhook'],actions:['open console','test text API','review usage','request credits'],related:['/aio/developers','/aio/developers/terms']},
  {path:'/aio/developers/terms',title:'AIO API terms, manual payments and privacy',visibility:'public',updatedAt:'2026-11-16',summary:'API billing terms explain manual verified payments, current published token prices, shared wallets, maximum-cost holds, provider-reported usage, failed-request refunds, API key security and privacy. On November 16, 2026 input and output rates increased 5x for new requests. Existing balances, past charges and locked invoice quotes were unchanged; 1 standard credit remains USD 1. Current admin-published rates override standard rates, so use live pricing evidence. API prompts are processed by an upstream model provider; Auronix does not claim it trained the foundation model. Usage records store metadata, token counts and charges, not prompt/answer text.',topics:['API billing terms','API privacy','manual payment','token pricing','refund','API credits','upstream model'],related:['/aio/developers#models','/aio/developers/console']},
  {path:'/aio/developers/changelog',title:'AIO API changelog and pricing updates',visibility:'public',updatedAt:'2026-11-16',summary:'The developer changelog publishes API releases, model and deprecation notices and the November 16 pricing-v2 update. Developer controls include named keys with permissions, usage charts, payment receipts, signed webhooks, spending limits and downloadable starters. Read current published notices and pricing before changing an integration.',topics:['API changelog','developer updates','pricing update','model updates','deprecation'],related:['/aio/developers','/aio/developers/terms']},
  {path:'/aio/developers#developer-video',title:'AIO Developer Platform video walkthrough',visibility:'public',updatedAt:'2026-11-16',summary:'A clean 4-minute-30-second developer walkthrough explains registration, approval, manual credit payments, API keys, text requests and usage. It is on the developer landing page and guide library, with custom playback controls. Recorded November 13, 2026: check current prices and console behavior rather than treating recorded prices as current.',topics:['developer guide','AIO API video','watch developer walkthrough','tutorial','register','API key'],related:['/aio/developers','/guides']},
  {path:'/amazon-store',title:'AuronixDirect — Auronix Amazon store',visibility:'public',updatedAt:'2026-11-16',summary:'AuronixDirect is Auronix Commerce LLC’s Amazon selling presence. The dedicated Amazon store page links to https://amazon.com/shops/AuronixDirect and explains browsing listings, checking Sold by and Ships from, reviewing delivery and return details, and getting order support through Amazon Your Orders. An orange Available at Amazon button appears beside Become a supplier on the right of the desktop header; the mobile menu includes both destinations. Availability, prices, fulfillment and delivery depend on the current Amazon listing and customer address. Do not invent stock, Prime eligibility, ratings, shipping or refund guarantees. AuronixDirect’s seller storefront is separate from the affiliate discovery shop at https://shop.auronixcommerce.com.',topics:['AuronixDirect','Amazon store','Amazon storefront','shop','buy','delivery','returns','orders','Amazon button'],actions:['open Amazon store page','shop AuronixDirect','find order support'],related:['/company-verification','/support/contact','/marketplace-expertise']},
  {path:'/aio/3',title:'AIO 3 — The next chapter',visibility:'public',updatedAt:'2026-12-13',summary:`AIO 3 is scheduled to replace AIO One in website chat at ${AIO_LAUNCH_LABEL}. The shared server deadline controls availability; before it, AIO One remains available, and afterward AIO 3 takes its place. AIO 2 and AIO 2 Fast remain available. Existing developer API model aliases and contracts remain unchanged. AIO 3 is an Auronix chat experience using existing third-party foundation-model inference, with higher reasoning effort and a bounded response budget; it is not a newly trained foundation model. Existing saved conversations are not deleted by the transition. See /aio/one/goodbye for AIO One reflections and /aio/3 for release information.`,topics:['AIO 3','launch','coming soon','release date','AIO One','retirement'],actions:['view release countdown','read the AIO One farewell'],related:['/aio','/aio/chat','/aio/one/goodbye']},
  {path:'/aio',title:'Meet AIO — Auronix assistant',visibility:'public',updatedAt:'2026-11-16',summary:'AIO is the Auronix Commerce AI assistant. Choose AIO One, AIO 2 or AIO 2 Fast in popup chat or full-page /aio/chat. It offers grounded website guidance, approved company-document sources, selected-text assistance, saved/searchable/renamed conversations, pinned answers and authenticated history sync when enabled. Verified customer actions can guide supplier applications, subscriptions, support and other supported workflows with email OTP and review before confirmation. Ordinary website chat is distinct from the separately approved, prepaid AIO developer API.',topics:['AIO','models','chat','saved conversations','sources','email verification','developer API'],related:['/aio/chat','/aio/developers','/help']},
  {path:'/aio/chat',title:'Full-page AIO chat workspace',visibility:'public',updatedAt:'2026-12-03',summary:'Follow-up questions stay in one conversation. Refresh opens a fresh chat; the History button opens previous conversations. AIO generates concise topic titles rather than copying the first question. Guest history is stored in the browser when enabled, and signed-in history also syncs to the account. A full-page version of AIO chat alongside existing popup chat. Provides model selection, searchable saved conversations, rename/pin actions, response preferences, approved sources and verified customer-action forms where enabled. Transcript email requires verifying the destination address; branded transcript PDFs are available through the supported delivery flow. Never ask for passwords or OTPs in ordinary chat text. Developer-related replies display the approved AIO for developers logo and link to the developer platform.',topics:['AIO full-page chat','chat workspace','transcript','saved chat','model selection','developer logo'],related:['/aio','/aio/developers','/help']},
  {path:'/notifications',title:'Account notification center',visibility:'public',updatedAt:'2026-11-16',summary:'Signed-in customers can review their own application updates, document requests, support responses and related account notifications in one place. Access is scoped to the authenticated account; chat cannot expose another customer’s messages or records.',topics:['notifications','application update','support reply','document request'],related:['/supplier/track','/support']},
  {path:'/status',title:'Auronix service status',visibility:'public',updatedAt:'2026-11-16',summary:'The public service-status page shows published service health, incidents and maintenance updates. Open the current page for live status; do not infer an outage or invent an incident from an old conversation or a single failed request.',topics:['status','outage','incident','maintenance','service health'],related:['/help','/support']},

 {path:'/supplier#supplier-video',title:'Supplier application video',visibility:'public',summary:'Watch the one-minute supplier application walkthrough showing company details, optional catalogs and authorization documents, commercial terms, consent and submission. Captions are built into the video.',topics:['supplier','how to apply','video','tutorial','catalog','documents'],related:['/supplier/track','/guides']},
 {path:'/supplier/track',title:'Supplier Workspace',visibility:'public',summary:'Verify your application email with a six-digit code to resume a saved draft, track supplier review status, read replies and notifications, upload requested private documents, and manage partnership calls. Never provides another email’s records.',topics:['supplier tracking','resume','saved draft','document request','notification','application status'],related:['/supplier','/notifications']},
 {path:'/guides',title:'Guide Library',visibility:'public',summary:'Search and filter available video and written guides by suppliers, accounts, applications, and AIO. Links to the real supplier video, overview video, and help guides; no unpublished video tutorials.',topics:['video library','guides','tutorial','how to','watch'],related:['/guide','/help','/supplier#supplier-video']},
 {path:'/partnership-call',title:'Book a Partnership Call',visibility:'public',summary:'Choose a future time published by the Auronix team, verify email, review details and confirm a call. Times display in the chosen timezone. If no availability is published, contact the team. Manage bookings in the supplier workspace.',topics:['book call','meeting','partnership','availability','appointment'],related:['/supplier/track','/contact']},
  { path:'/guide',title:'Meet Auronix — Video Guide',visibility:'public',summary:'A two-minute video overview of Auronix Commerce and AIO, with English captions, clickable chapters, a readable transcript and a downloadable PDF guide. Covers AIO modes, customer actions, email verification, saved conversations, company sources, support, applications, emails and service status. Includes links for getting started.',topics:['video','watch','overview','tutorial','guide','getting started','AIO','captions','transcript','chapters'],actions:['watch the video overview','jump to a chapter','read the transcript','download the guide','open AIO chat'],related:['/aio','/aio/chat','/help','/supplier','/seller/apply','/status'] },
  {
    path: '/',
    title: 'Auronix Commerce LLC Homepage',
    visibility: 'public',
    summary:
      'The main Auronix Commerce LLC website homepage. It introduces Auronix as a commerce company focused on eCommerce operations, product sourcing, procurement, supplier relationships, distribution, marketplace operations, and long-term growth.',
    topics: [
      'company overview',
      'eCommerce',
      'procurement',
      'product sourcing',
      'supplier partnerships',
      'marketplace operations',
      'distribution',
      'commerce strategy',
    ],
    actions: [
      'learn about Auronix',
      'navigate to solutions',
      'learn about the process',
      'become a supplier',
      'become a seller',
      'contact Auronix',
    ],
    related: [
      '/about',
      '/solutions',
      '/our-process',
      '/marketplace-expertise',
      '/partners',
      '/become-a-supplier',
      '/seller/apply',
      '/contact',
    ],
  },

  {
    path: '/about',
    title: 'About Auronix Commerce LLC',
    visibility: 'public',
    summary:
      'Company information describing what Auronix Commerce LLC is, how it approaches commerce operations, and how it works with suppliers, brands, products, procurement, distribution, and marketplaces.',
    topics: [
      'company',
      'business',
      'commerce',
      'supplier relationships',
      'procurement',
      'marketplaces',
    ],
    related: [
      '/',
      '/solutions',
      '/our-process',
      '/partners',
      '/contact',
    ],
  },

  {
    path: '/solutions',
    title: 'Auronix Commerce Solutions',
    visibility: 'public',
    summary:
      'The solutions page explains Auronix Commerce capabilities across product sourcing, procurement, supplier relationships, marketplace operations, distribution, catalog operations, and commerce strategy.',
    topics: [
      'solutions',
      'procurement',
      'sourcing',
      'distribution',
      'marketplace operations',
      'catalog management',
      'commerce strategy',
    ],
    actions: [
      'learn about a solution',
      'contact Auronix',
      'explore supplier opportunities',
    ],
    related: [
      '/contact',
      '/become-a-supplier',
      '/marketplace-expertise',
    ],
  },

  {
    path: '/our-process',
    title: 'Our Process',
    visibility: 'public',
    summary:
      'The process page explains the Auronix operating journey from discovery and evaluation through supplier/product sourcing, procurement, preparation, marketplace operations, launch, optimization, and growth.',
    topics: [
      'process',
      'discovery',
      'evaluation',
      'sourcing',
      'procurement',
      'preparation',
      'launch',
      'optimization',
      'growth',
    ],
    related: [
      '/solutions',
      '/marketplace-expertise',
      '/partners',
      '/contact',
    ],
  },

  {
    path: '/why-work-with-us',
    title: 'Why Work With Auronix',
    visibility: 'public',
    summary:
      'The page explains why suppliers, brands, and business partners may work with Auronix, focusing on structured processes, quality, marketplace expertise, communication, procurement discipline, partnerships, and growth.',
    topics: [
      'partnership',
      'suppliers',
      'brands',
      'quality',
      'marketplace expertise',
      'communication',
      'growth',
    ],
    related: [
      '/partners',
      '/become-a-supplier',
      '/contact',
    ],
  },

  {
    path: '/marketplace-expertise',
    title: 'Marketplace Expertise',
    visibility: 'public',
    summary:
      'The marketplace expertise page covers product and catalog operations, listing workflows, marketplace positioning, product selection, inventory coordination, operational consistency, and optimization. Auronix also operates a separate Amazon affiliate product-discovery shop at https://shop.auronixcommerce.com. Visitors can compare selected products there, then continue to Amazon for checkout. The affiliate discovery shop does not process checkout or orders and may earn a commission from qualifying purchases. This affiliate-shop role is separate from AuronixDirect, Auronix Commerce LLC’s Amazon seller presence at /amazon-store. For AuronixDirect orders, use Amazon Your Orders and the order’s seller-contact options.',
    topics: [
      'marketplaces',
      'catalog',
      'product listings',
      'product selection',
      'inventory',
      'optimization',
      'marketplace strategy',
      'affiliate product shop',
      'Amazon product discovery',
    ],
    related: [
      '/solutions',
      '/our-process',
      '/contact',
    ],
  },

  {
    path: '/partners',
    title: 'Partners and technology partners',
    updatedAt: '2026-12-13',
    visibility: 'public',
    summary:
      'The public Partners page lists active published partner cards with the name, category, description and website when supplied. AIO reads current active public partner listings for partner questions. For questions about a named listing such as Chohan Space, use its supplied live public record for category and description; do not infer company ownership, exclusivity, investment or staff roles. Archived and unpublished entries and private partner records are not public evidence.',
    topics: [
      'partners',
      'Chohan Space',
      'technology partner',
      'public partner directory',
      'manufacturers',
      'wholesalers',
      'distributors',
      'suppliers',
      'brands',
      'business relationships',
    ],
    actions: [
      'contact Auronix',
      'become a supplier',
      'ask about partnerships',
    ],
    related: [
      '/become-a-supplier',
      '/contact',
      '/why-work-with-us',
    ],
  },

  {
    path: '/become-a-supplier',
    title: 'Become a Supplier',
    visibility: 'public',
    summary:
      'Supplier acquisition page explaining why suppliers may work with Auronix, what company/product information is useful, and how supplier inquiries are handled.',
    topics: [
      'supplier',
      'wholesale',
      'manufacturer',
      'brand',
      'product catalog',
      'supplier inquiry',
    ],
    actions: [
      'submit supplier interest',
      'contact Auronix',
    ],
    related: [
      '/partners',
      '/contact',
      '/company-verification',
    ],
  },

  {
    path: '/contact',
    title: 'Contact Auronix Commerce LLC',
    visibility: 'public',
    summary:
      'Business contact page for supplier inquiries, partnerships, seller inquiries and general business questions. The published contact email is business@auronixcommerce.com. The official support form is https://auronixcommerce.com/support/contact. Do not infer a personal mailbox or guarantee routing to a named person.',
    topics: [
      'contact',
      'support',
      'supplier inquiry',
      'partnership inquiry',
      'seller inquiry',
      'business inquiry',
    ],
    actions: [
      'submit contact form',
      'request human support',
    ],
    related: [
      '/support',
      '/become-a-supplier',
      '/seller/apply',
    ],
  },

  {
    path: '/support',
    title: 'Support',
    visibility: 'public',
    summary:
      'Public support area for FAQs, general help, and guidance for sellers and suppliers. Submit a support request through https://auronixcommerce.com/support/contact; the published general business email is business@auronixcommerce.com. No separate support mailbox is verified.',
    topics: [
      'support',
      'help',
      'FAQ',
      'seller support',
      'supplier support',
    ],
    related: [
      '/faq',
      '/contact',
      '/seller/support',
    ],
  },

  {
    path: '/faq',
    title: 'Frequently Asked Questions',
    visibility: 'public',
    summary:
      'Public FAQ page containing approved business questions and answers. FAQ data is also available to the AI assistant when approved by the site.',
    topics: [
      'FAQ',
      'questions',
      'answers',
      'business information',
      'support',
    ],
    related: [
      '/contact',
      '/support',
      '/help',
    ],
  },

  {
    path: '/help',
    title: 'Help Center and Seller Troubleshooting',
    visibility: 'public',
    summary:
      'Step-by-step technical troubleshooting for seller applications, verification, invitation links, password reset, seller dashboard access, catalogs, notifications, support, maintenance, and browser site data. Written guides offer branded PDF downloads for offline reading. Password recovery uses the website’s own request/reset pages and emailed links; never ask users to share a complete reset link or code in chat.',
    topics: [
      'technical help',
      'seller dashboard troubleshooting',
      'verification problems',
      'account access',
      'catalog troubleshooting',
    ],
    related: [
      '/faq',
      '/support',
      '/seller/login',
      '/seller/apply',
    ],
  },

  {
    path: '/careers',
    title: 'Careers',
    visibility: 'public',
    summary:
      'Public careers page for opportunities and company roles.',
    topics: [
      'careers',
      'jobs',
      'opportunities',
      'company',
    ],
    related: [
      '/about',
      '/contact',
    ],
  },

  {
    path: '/company-verification',
    title: 'Company Verification',
    visibility: 'public',
    summary:
      'Official company information page intended to help suppliers, brands, partners, and service providers understand the business identity of Auronix Commerce LLC.',
    topics: [
      'company verification',
      'business identity',
      'company information',
      'trust',
    ],
    related: [
      '/about',
      '/contact',
      '/become-a-supplier',
    ],
  },

  {
    path: '/blog',
    title: 'Auronix Commerce Blog',
    visibility: 'public',
    summary:
      'Public blog and insights area covering eCommerce, sourcing, procurement, supplier relationships, marketplace strategy, distribution, product operations, and commerce technology.',
    topics: [
      'blog',
      'eCommerce insights',
      'procurement',
      'sourcing',
      'marketplace strategy',
      'commerce technology',
    ],
    related: [
      '/contact',
      '/solutions',
      '/marketplace-expertise',
    ],
  },

  {
    path: '/blog/[slug]',
    title: 'Blog Article',
    visibility: 'public',
    summary:
      'Dynamic individual blog article route. Published articles may contain title, summary, body, author, image, category, publication date, updated date, and dedicated SEO metadata.',
    topics: [
      'blog article',
      'eCommerce',
      'commerce insights',
    ],
    related: [
      '/blog',
    ],
  },

  {
    path: '/seller',
    title: 'Seller Information',
    visibility: 'public',
    summary:
      'Public seller information hub explaining the seller relationship and directing users to seller application, seller policy, and support.',
    topics: [
      'seller',
      'seller relationship',
      'seller application',
      'seller policy',
    ],
    actions: [
      'apply as a seller',
      'read seller policy',
      'get seller support',
    ],
    related: [
      '/seller/apply',
      '/seller/policy',
      '/seller/support',
    ],
  },

  {
    path: '/seller/apply',
    title: 'Seller Application',
    visibility: 'public',
    summary:
      'Seller application form collecting applicant/business information and required narrative information. The application includes validation and an explicit agreement/consent requirement.',
    topics: [
      'seller application',
      'business information',
      'products',
      'business type',
      'application',
      'seller screening',
    ],
    actions: [
      'apply as seller',
      'submit seller application',
    ],
    related: [
      '/seller',
      '/seller/policy',
      '/seller/support',
    ],
  },

  {
    path: '/seller/policy',
    title: 'Seller Policy',
    visibility: 'public',
    summary:
      'Public seller policy describing eligibility, seller responsibilities, verification expectations, product/business information, and policy requirements.',
    topics: [
      'seller policy',
      'eligibility',
      'seller responsibilities',
      'verification',
      'requirements',
    ],
    related: [
      '/seller',
      '/seller/apply',
      '/support',
    ],
  },

  {
    path: '/seller/login',
    title: 'Seller Login',
    visibility: 'private',
    summary:
      'Private seller authentication route.',
    topics: [
      'seller login',
      'authentication',
    ],
  },

  {
    path: '/seller/activate',
    title: 'Seller Activation',
    visibility: 'private',
    summary:
      'Seller account activation workflow.',
    topics: [
      'seller activation',
      'account activation',
    ],
  },

  {
    path: '/seller/activate/[token]',
    title: 'Seller Token Activation',
    visibility: 'private',
    summary:
      'Tokenized seller account activation route.',
    topics: [
      'activation',
      'seller account',
      'token',
    ],
  },

  {
    path: '/seller/dashboard',
    title: 'Seller Dashboard',
    visibility: 'private',
    summary:
      'Authenticated seller dashboard.',
    topics: [
      'seller dashboard',
      'seller account',
      'seller operations',
    ],
  },

  {
    path: '/seller/dashboard/catalogs',
    title: 'Seller Catalogs',
    visibility: 'private',
    summary:
      'Authenticated seller catalog management area.',
    topics: [
      'seller catalogs',
      'catalogs',
      'products',
    ],
  },

  {
    path: '/seller/dashboard/products',
    title: 'Seller Products',
    visibility: 'private',
    summary:
      'Authenticated seller product management area.',
    topics: [
      'products',
      'seller products',
      'catalog',
    ],
  },

  {
    path: '/seller/profile',
    title: 'Seller Profile',
    visibility: 'private',
    summary:
      'Authenticated seller profile management page.',
    topics: [
      'seller profile',
      'account information',
    ],
  },

  {
    path: '/seller/settings',
    title: 'Seller Settings',
    visibility: 'private',
    summary:
      'Authenticated seller account settings page.',
    topics: [
      'seller settings',
      'account',
      'preferences',
    ],
  },

  {
    path: '/seller/support',
    title: 'Seller Support',
    visibility: 'private',
    summary:
      'Seller-specific support area.',
    topics: [
      'seller support',
      'support',
      'tickets',
    ],
  },

  {
    path: '/partner-portal',
    title: 'Partner Portal',
    visibility: 'private',
    summary:
      'Controlled partner portal for authorized partners.',
    topics: [
      'partner portal',
      'partners',
      'authentication',
    ],
  },

  {
    path: '/privacy',
    title: 'Privacy Policy',
    visibility: 'public',
    summary:
      'Public privacy policy describing privacy and data handling information.',
    topics: [
      'privacy',
      'data',
      'personal information',
    ],
  },

  {
    path: '/terms',
    title: 'Terms',
    visibility: 'public',
    summary:
      'Public website terms governing use of the website and its services.',
    topics: [
      'terms',
      'website terms',
      'legal',
    ],
  },

  {
    path: '/disclaimer',
    title: 'Disclaimer',
    visibility: 'public',
    summary:
      'Public disclaimer page containing important limitations and general informational notices.',
    topics: [
      'disclaimer',
      'legal',
      'limitations',
    ],
  },

  {
    path: '/cookie-policy',
    title: 'Cookie Policy',
    visibility: 'public',
    summary:
      'Public cookie policy describing cookie-related website practices.',
    topics: [
      'cookies',
      'privacy',
      'website data',
    ],
  },

  {
    path: '/whats-new',
    title: "What's New",
    visibility: 'public',
    summary:
      'Public updates/changelog-style content explaining notable Auronix website or business updates.',
    topics: [
      'updates',
      'news',
      'changelog',
      'announcements',
    ],
    related: [
      '/',
      '/blog',
    ],
  },

  {
    path: '/forgot-password',
    title: 'Forgot Password',
    visibility: 'private',
    summary:
      'Private password recovery workflow.',
    topics: [
      'password recovery',
      'authentication',
    ],
  },

  {
    path: '/reset-password',
    title: 'Reset Password',
    visibility: 'private',
    summary:
      'Private password reset workflow.',
    topics: [
      'password reset',
      'authentication',
    ],
  },

  /*
   * ADMIN ROUTES
   * These are known to the application but must never
   * be exposed as public navigation or revealed casually.
   */

  {
    path: '/admin',
    title: 'Admin Dashboard',
    visibility: 'private',
    summary:
      'Internal Auronix administration dashboard.',
    topics: [
      'admin',
      'operations',
      'dashboard',
    ],
  },

  {
    path: '/admin/login',
    title: 'Admin Login',
    visibility: 'private',
    summary:
      'Internal administrator authentication.',
    topics: [
      'admin authentication',
      'admin login',
    ],
  },

  {
    path: '/admin/ai',
    title: 'Admin AI',
    visibility: 'private',
    summary:
      'Internal AI administration tools.',
    topics: [
      'admin AI',
      'internal AI',
    ],
  },

  {
    path: '/admin/blog',
    title: 'Admin Blog Manager',
    visibility: 'private',
    summary:
      'Internal blog management and publishing tools.',
    topics: [
      'blog management',
      'publishing',
      'admin',
    ],
  },

  {
    path: '/admin/careers',
    title: 'Admin Careers',
    visibility: 'private',
    summary:
      'Internal careers management.',
    topics: [
      'careers',
      'admin',
    ],
  },

  {
    path: '/admin/changelog',
    title: 'Admin Changelog',
    visibility: 'private',
    summary:
      'Internal change/update management.',
    topics: [
      'changelog',
      'updates',
      'admin',
    ],
  },

  {
    path: '/admin/contact',
    title: 'Admin Contact Management',
    visibility: 'private',
    summary:
      'Internal contact submission management.',
    topics: [
      'contact submissions',
      'admin',
    ],
  },

  {
    path: '/admin/faqs',
    title: 'Admin FAQ Manager',
    visibility: 'private',
    summary:
      'Internal FAQ creation and editing.',
    topics: [
      'FAQ management',
      'admin',
    ],
  },

  {
    path: '/admin/legal',
    title: 'Admin Legal Manager',
    visibility: 'private',
    summary:
      'Internal legal/policy management.',
    topics: [
      'legal',
      'policies',
      'admin',
    ],
  },

  {
    path: '/admin/newsletter',
    title: 'Admin Newsletter Manager',
    visibility: 'private',
    summary:
      'Internal newsletter subscriber, campaign, AI generation, preview, and sending management.',
    topics: [
      'newsletter',
      'campaigns',
      'subscribers',
      'AI content generation',
      'admin',
    ],
  },

  {
    path: '/admin/partners',
    title: 'Admin Partner Management',
    visibility: 'private',
    summary:
      'Internal partner relationship management.',
    topics: [
      'partners',
      'admin',
    ],
  },

  {
    path: '/admin/popup',
    title: 'Admin Popup Manager',
    visibility: 'private',
    summary:
      'Internal popup creation, scheduling, targeting, and activation management.',
    topics: [
      'popup',
      'announcements',
      'targeting',
      'admin',
    ],
  },

  {
    path: '/admin/sellers',
    title: 'Admin Seller Management',
    visibility: 'private',
    summary:
      'Internal seller application review, screening, approval, invitation, and seller management.',
    topics: [
      'seller applications',
      'seller screening',
      'seller approvals',
      'admin',
    ],
  },

  {
    path: '/admin/settings',
    title: 'Admin Settings',
    visibility: 'private',
    summary:
      'Internal administrative settings.',
    topics: [
      'settings',
      'admin',
    ],
  },

  {
    path: '/admin/settings/business',
    title: 'Business Settings',
    visibility: 'private',
    summary:
      'Internal business/company settings.',
    topics: [
      'business settings',
      'company information',
      'admin',
    ],
  },

  {
    path: '/admin/suppliers',
    title: 'Admin Supplier Management',
    visibility: 'private',
    summary:
      'Internal supplier/contact management tools.',
    topics: [
      'suppliers',
      'admin',
    ],
  },

  {
    path: '/admin/tickets',
    title: 'Admin Ticket Management',
    visibility: 'private',
    summary:
      'Internal support ticket management.',
    topics: [
      'tickets',
      'support',
      'admin',
    ],
  },

  {
    path: '/admin/users',
    title: 'Admin User Management',
    visibility: 'private',
    summary:
      'Internal user/account administration.',
    topics: [
      'users',
      'accounts',
      'admin',
    ],
  },

  {
    path: '/admin/pagesmanager',
    title: 'Admin Page Manager',
    visibility: 'private',
    summary:
      'Internal page availability manager used to inspect public routes, configure dedicated-page maintenance, schedule maintenance, manage page notices/popups, inspect failures, and control site availability.',
    topics: [
      'page maintenance',
      'scheduled maintenance',
      'full-site maintenance',
      'popup management',
      'page health',
      'admin',
    ],
  },
];

export const PUBLIC_SITE_KNOWLEDGE =
  AURONIX_SITE_KNOWLEDGE.filter(
    (entry) =>
      entry.visibility ===
      'public'
  );

export const PRIVATE_SITE_KNOWLEDGE =
  AURONIX_SITE_KNOWLEDGE.filter(
    (entry) =>
      entry.visibility ===
      'private'
  );

export function getPageKnowledge(
  pathname: string
) {
  const exact =
    PUBLIC_SITE_KNOWLEDGE.find(
      (entry) =>
        entry.path === pathname
    );

  if (exact) {
    return exact;
  }

  const dynamicBlog =
    pathname.startsWith(
      '/blog/'
    );

  if (dynamicBlog) {
    return (
      AURONIX_SITE_KNOWLEDGE.find(
        (entry) =>
          entry.path ===
          '/blog/[slug]'
      ) || null
    );
  }

  const dynamicActivation =
    pathname.startsWith(
      '/seller/activate/'
    );

  if (dynamicActivation) {
    return (
      AURONIX_SITE_KNOWLEDGE.find(
        (entry) =>
          entry.path ===
          '/seller/activate/[token]'
      ) || null
    );
  }

  const dynamicSellerDashboard =
    pathname.startsWith(
      '/seller/dashboard'
    );

  if (dynamicSellerDashboard) {
    return (
      AURONIX_SITE_KNOWLEDGE.find(
        (entry) =>
          entry.path ===
          '/seller/dashboard'
      ) || null
    );
  }

  return null;
}

export function buildSiteKnowledgeText() {
  return PUBLIC_SITE_KNOWLEDGE
    .map(
      (entry) => {
        const actions =
          entry.actions?.length
            ? `\nActions: ${entry.actions.join(
                ', '
              )}`
            : '';

        const related =
          entry.related?.length
            ? `\nRelated routes: ${entry.related.join(
                ', '
              )}`
            : '';

        return [
          `ROUTE: ${entry.path}`,
          `TITLE: ${entry.title}`,
          `SUMMARY: ${entry.summary}`,
          `TOPICS: ${entry.topics.join(
            ', '
          )}`,
          actions,
          related,
        ]
          .filter(
            Boolean
          )
          .join(
            '\n'
          );
      }
    )
    .join(
      '\n\n---\n\n'
    );
}
