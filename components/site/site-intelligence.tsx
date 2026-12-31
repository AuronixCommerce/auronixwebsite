'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Check, ChevronDown, Compass, FileText, MessageCircle, RotateCcw, Search, ShieldCheck, Sparkles, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AuronixMark } from './auronix-mark';
import { openAio } from '@/lib/aio-selection';
import { readAioStream } from '@/lib/aio/stream';
import type { AioAction, AioSource } from '@/lib/aio/types';

const RichAnswer = dynamic(() => import('./ai-message-content').then(m => m.AIMessageContent), { ssr: false });

type Tool = { title: string; detail: string; question: string; icon: 'spark' | 'book' | 'compass' | 'search' };
type PageProfile = { title: string; headline: string; description: string; tools: Tool[] };
const tools = (title: string, questions: [string, string, string]): Tool[] => [
  { title: 'Summarize', detail: 'Get the key points', question: 'Summarize the public Auronix ' + title + ' page in three concise bullet points. Use the supplied page text and verified Auronix information.', icon: 'book' },
  { title: 'Guide me', detail: 'Find your next step', question: questions[0], icon: 'compass' },
  { title: 'Explore details', detail: 'Understand what matters', question: questions[1], icon: 'spark' },
  { title: 'Find an answer', detail: 'Get relevant information', question: questions[2], icon: 'search' },
];
const profiles: Record<string, PageProfile> = {
  '/': { title: 'Home', headline: 'Find your next connection with AIO.', description: 'Explore the Auronix ecosystem, understand opportunities, and find the right next step.', tools: tools('home', ['What is the best starting point for a new Auronix supplier or marketplace partner?', 'How do sourcing, marketplace operations and supplier partnerships fit together at Auronix?', 'Where can I find the relevant Auronix products, platforms and support pages?']) },
  '/about': { title: 'About Auronix', headline: 'Get to know Auronix.', description: 'Understand the company, its approach and where to start.', tools: tools('about', ['How can a business explore working with Auronix Commerce?', 'What does Auronix Commerce do, and what is its role in US marketplace operations?', 'Where can I verify the company and contact its team?']) },
  '/solutions': { title: 'Commerce solutions', headline: 'Find the right commerce solution.', description: 'Explore capabilities and clarify what a partnership could involve.', tools: tools('solutions', ['I have a branded product catalog. What Auronix workflow should I explore first?', 'Explain Auronix sourcing, procurement, distribution and marketplace operations.', 'What information should a prospective partner prepare before contacting Auronix?']) },
  '/marketplace-expertise': { title: 'Marketplace expertise', headline: 'Navigate marketplace operations.', description: 'Get practical explanations of marketplace workflows and requirements.', tools: tools('marketplace expertise', ['What should a brand prepare for an Amazon marketplace partnership?', 'Explain the difference between FBM and FBA in general and Auronix’s marketplace approach.', 'Where can I learn more about Auronix marketplace capabilities and limitations?']) },
  '/supplier': { title: 'Supplier partnership', headline: 'Prepare for your supplier journey.', description: 'Get a checklist, understand evaluations and plan your next steps.', tools: tools('supplier', ['Make a practical supplier application preparation checklist based on the verified Auronix process.', 'Explain the supplier evaluation process and what happens after I apply.', 'What catalog and documentation details should I have ready as a potential supplier?']) },
  '/become-a-supplier': { title: 'Supplier application', headline: 'Prepare before you apply.', description: 'Understand the workflow without sharing private application details.', tools: tools('supplier application', ['Give me a supplier application readiness checklist.', 'What does Auronix evaluate in a potential supplier?', 'Where can I find supplier application help and tracking information?']) },
  '/partners': { title: 'Partnerships', headline: 'Explore partnership possibilities.', description: 'Discover practical ways to connect and prepare for a conversation.', tools: tools('partners', ['How can my business begin a partnership conversation with Auronix?', 'Explain the types of partnerships described by Auronix.', 'What information should I prepare for an introductory call?']) },
  '/why-work-with-us': { title: 'Working with Auronix', headline: 'Understand the fit.', description: 'Explore the partnership approach and decide what to ask next.', tools: tools('why work with us', ['What should a prospective partner discuss with Auronix?', 'Explain Auronix’s approach to building supplier relationships.', 'Where can I learn about the partnership process?']) },
  '/our-process': { title: 'Our process', headline: 'Make the process clearer.', description: 'Understand each step, from the first conversation onward.', tools: tools('our process', ['Walk me through the Auronix process step by step.', 'What might happen during the evaluation stage?', 'Where should I start if I want to work with Auronix?']) },
  '/amazon-store': { title: 'Amazon storefront', headline: 'Explore AuronixDirect.', description: 'Learn about the storefront and find the official marketplace link.', tools: tools('Amazon storefront', ['How do I visit the official AuronixDirect Amazon storefront?', 'Explain AuronixDirect and how marketplace purchasing works.', 'Where should I go for information about orders or marketplace support?']) },
  '/support': { title: 'Support center', headline: 'Get to the right support faster.', description: 'Find guides, understand support options and get help with next steps.', tools: tools('support', ['Help me choose the right Auronix support channel for a general issue.', 'Explain how to create and follow up on a support ticket.', 'Where can I find official Auronix account or supplier troubleshooting guides?']) },
  '/faq': { title: 'Frequently asked questions', headline: 'Find an answer in plain English.', description: 'Turn frequently asked questions into clear, actionable guidance.', tools: tools('FAQ', ['What are the most useful first steps for a new Auronix visitor?', 'Explain the most relevant Auronix partner and supplier FAQs.', 'Where can I find more help if the FAQ does not answer my question?']) },
  '/contact': { title: 'Contact Auronix', headline: 'Find the right team.', description: 'Choose the appropriate channel and prepare an effective inquiry.', tools: tools('contact', ['Which Auronix contact route is appropriate for a supplier inquiry?', 'What details should a business include in an initial inquiry, without personal or sensitive information?', 'Where can I get general Auronix product or platform support?']) },
  '/company-verification': { title: 'Company verification', headline: 'Understand company verification.', description: 'Find official verification guidance and clarify what it means.', tools: tools('company verification', ['How can a visitor verify Auronix Commerce using official information?', 'Explain what company verification information Auronix publishes.', 'Where can I ask about company verification?']) },
  '/aio': { title: 'AIO platform', headline: 'Explore intelligence in action.', description: 'Understand AIO models, capabilities and available workflows.', tools: tools('AIO platform', ['Which available AIO chat mode is appropriate for a simple question versus a complex task?', 'What can AIO help me do, and what are its limitations?', 'Where can I find AIO developer documentation and the chat workspace?']) },
  '/aio/3': { title: 'AIO 3', headline: 'Explore the next generation of AIO.', description: 'Learn about reasoning, search and what is available today.', tools: tools('AIO 3', ['Where can I access the current public AIO chat and its available modes?', 'Explain the differences between AIO 3 and AIO 2 using verified information.', 'What capabilities and limitations should I understand before using AIO 3?']) },
  '/aio/developers': { title: 'AIO for Developers', headline: 'Get started with the AIO API.', description: 'Find integration guidance, model information and documentation.', tools: tools('AIO developer documentation', ['Explain the official steps to integrate the AIO API into a website.', 'What are the current documented AIO API model options and their limitations?', 'Where can I find API authentication, pricing and integration documentation?']) },
  '/blog': { title: 'Blog', headline: 'Make what you read useful.', description: 'Summarize public information or ask AIO for additional explanation.', tools: tools('blog', ['What practical next steps can I take from the public page content?', 'Explain the main concepts from the public page in simple language.', 'Where can I find related Auronix resources?']) },
  '/guides': { title: 'Guides', headline: 'Find a guide for your next step.', description: 'Understand the information and navigate to the appropriate instructions.', tools: tools('guides', ['Help me find a useful Auronix guide for getting started.', 'Explain the publicly documented workflow on this page.', 'What is the next relevant resource I should read?']) },
  '/guide': { title: 'Guide', headline: 'Turn the guide into a plan.', description: 'Clarify the steps and find the relevant resources.', tools: tools('guide', ['Turn the public guide into a concise, practical checklist.', 'Explain any difficult concepts from this guide.', 'Where should I go if I need help following these steps?']) },
  '/help': { title: 'Help center', headline: 'Get guidance without the guesswork.', description: 'Find support resources and understandable next steps.', tools: tools('help center', ['Give me the next appropriate step based on this public help page.', 'Explain this help topic in simple language.', 'What official support resources are relevant to this topic?']) },
  '/scout': { title: 'Scout', headline: 'Explore smarter search.', description: 'Understand Scout and how it connects to the Auronix ecosystem.', tools: tools('Scout', ['How can I start using Scout search?', 'Explain the relationship between AIO and Scout using verified information.', 'Where can I find relevant Scout or AIO resources?']) },
  '/whats-new': { title: 'What’s new', headline: 'Make sense of what changed.', description: 'Get a concise explanation of public updates and relevant next steps.', tools: tools('what’s new', ['Which public updates should an Auronix visitor explore?', 'Explain the important public changes on this page.', 'Where can I find the related official Auronix pages?']) },
  '/careers': { title: 'Careers', headline: 'Explore the careers process.', description: 'Understand public career guidance without sharing personal details.', tools: tools('careers', ['How can a prospective applicant find current Auronix career information?', 'Summarize public career requirements without inventing vacancies.', 'Where can I ask general questions about a career at Auronix?']) },
};

function pageProfile(path: string) {
  if (profiles[path]) return profiles[path];
  if (path.startsWith('/blog/')) return profiles['/blog'];
  if (path.startsWith('/help/')) return profiles['/help'];
  return undefined;
}

function publicPageText(pathname: string) {
  // Read only known editorial pages, never application fields, search results or account pages.
  if (!['/', '/about', '/solutions', '/marketplace-expertise', '/partners', '/why-work-with-us', '/our-process', '/amazon-store', '/faq', '/company-verification', '/blog', '/guide', '/guides', '/help', '/whats-new', '/careers'].includes(pathname) && !pathname.startsWith('/blog/') && !pathname.startsWith('/help/')) return '';
  const main = document.getElementById('main-content');
  if (!main) return '';
  const parts: string[] = [];
  let length = 0;
  for (const el of Array.from(main.querySelectorAll<HTMLElement>('h1,h2,h3,p,li,dt,dd'))) {
    if (el.closest('[data-site-intelligence],form,[data-no-selection-actions],[data-private],[aria-hidden="true"],[hidden],dialog') || !el.getClientRects().length) continue;
    const line = (el.innerText || '').replace(/\s+/g, ' ').trim();
    if (!line || parts.includes(line)) continue;
    const available = 3400 - length;
    if (available <= 0) break;
    parts.push(line.slice(0, available));
    length += Math.min(line.length, available) + 1;
  }
  return parts.join('\n');
}

function safeLink(href?: string) {
  if (!href) return '';
  if (href.startsWith('/') && !href.startsWith('//') && !href.includes('\\') && !/^\/(admin|api|auth)(\/|$)/.test(href)) return href;
  if (/^https?:\/\//i.test(href)) {
    try { return new URL(href).href; } catch { return ''; }
  }
  return '';
}

const icons = { spark: Sparkles, book: BookOpen, compass: Compass, search: Search };
type Phase = 'idle' | 'working' | 'complete' | 'stopped' | 'error';

export function SiteIntelligence({ featured = false }: { featured?: boolean }) {
  const pathname = usePathname();
  const profile = pageProfile(pathname);
  if (!profile || (featured ? pathname !== '/' : pathname === '/')) return null;
  return <IntelligencePanel key={pathname} profile={profile} pathname={pathname} featured={featured} />;
}

function IntelligencePanel({ profile, pathname, featured }: { profile: PageProfile; pathname: string; featured: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [sources, setSources] = useState<AioSource[]>([]);
  const [actions, setActions] = useState<AioAction[]>([]);
  const [copied, setCopied] = useState(false);
  const request = useRef<AbortController | null>(null);
  const conversationId = useRef('');
  const working = phase === 'working';

  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);

  async function ask(raw: string) {
    const prompt = raw.trim().slice(0, 1600);
    if (!prompt || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    conversationId.current ||= 'page-' + (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
    setExpanded(false);
    setQuestion(prompt);
    setInput('');
    setAnswer('');
    setError('');
    setSources([]);
    setActions([]);
    setCopied(false);
    setStatus('Preparing your answer…');
    setPhase('working');
    let complete = false;
    let text = '';
    try {
      const result = await fetch('/api/aio/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          pathname,
          conversationId: conversationId.current,
          messages: [{ role: 'user', content: prompt }],
          preferences: { model: 'aio-2', replyLength: 'brief', tone: 'professional', saveHistory: false, shareDiagnostics: false, generateTitle: false, webSearch: false },
          context: { pageTitle: profile.title, selectedText: publicPageText(pathname) || undefined },
        }),
      });
      if (!result.ok) {
        const body = await result.json().catch(() => null);
        throw new Error(typeof body?.error === 'string' ? body.error : 'AIO could not respond right now. Please try again.');
      }
      if (!result.body) throw new Error('Streaming is not available. Please try again.');
      for await (const event of readAioStream(result.body)) {
        if (controller.signal.aborted || request.current !== controller) return;
        if (event.type === 'status') setStatus(event.label);
        else if (event.type === 'token') { text += event.token; setAnswer(text); }
        else if (event.type === 'source') setSources(current => current.some(source => source.id === event.source.id) ? current : [...current, event.source]);
        else if (event.type === 'action') setActions(current => current.some(action => action.id === event.action.id) ? current : [...current, event.action]);
        else if (event.type === 'error') throw new Error(event.message);
        else if (event.type === 'message_complete') {
          if (event.finalText) { text = event.finalText; setAnswer(text); }
          complete = true;
          break;
        }
      }
      if (!controller.signal.aborted && request.current === controller) {
        if (!complete || !text.trim()) throw new Error('The answer did not finish. Please try again.');
        setPhase('complete');
      }
    } catch (err) {
      if (!controller.signal.aborted && request.current === controller) {
        setError(err instanceof Error ? err.message : 'AIO could not respond right now.');
        setPhase('error');
      }
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  function stop() {
    request.current?.abort();
    request.current = null;
    setPhase('stopped');
  }
  function continueInChat() {
    openAio(question ? 'Help me follow up on this question: ' + question : 'Help me understand the Auronix ' + profile.title + ' page.', answer.slice(0, 3500) || undefined);
  }

  return <section className="v-assist" data-featured={featured} data-site-intelligence data-no-selection-actions aria-label={'AIO assistant for ' + profile.title}>
    <div className="v-assist-inner">
      <div className="v-assist-title">
        <span className="v-aio-label"><span aria-hidden="true" className="v-sound" data-working={working}>
          {[12,20,28,16,24,12,18].map((height,i)=><i key={i} style={{height,animationDelay:i*90+'ms'}}/>)}
        </span>Auronix Intelligence</span>
        <h2>{featured?'Ask AIO.':profile.headline}</h2>
        {featured && <p>Our AI assistant, developed by Auronix Commerce LLC. Explore Auronix, prepare a supplier checklist or get help with a marketplace question.</p>}
      </div>
      <div className="ai-site-shell v-query">
        <form className="ai-site-input" onSubmit={event => { event.preventDefault(); void ask(input); }}>
          <AuronixMark/>
          <input value={input} onChange={event => setInput(event.target.value)} maxLength={1600} disabled={working} placeholder={featured?'What would you like to know?':'Ask about this page…'} aria-label={'Ask AIO about ' + profile.title}/>
          {working ? <button className="ai-site-send" type="button" onClick={stop} aria-label="Stop response"><Square size={17} fill="currentColor"/></button> : <button className="ai-site-send" type="submit" disabled={!input.trim()} aria-label="Ask AIO"><ArrowUp size={21}/></button>}
        </form>
        <div className="v-quick">
          <button type="button" disabled={working} onClick={()=>void ask(profile.tools[0].question)}><BookOpen size={15}/>Summarize</button>
          <button type="button" aria-expanded={expanded} aria-controls="ai-site-panel" disabled={working} onClick={()=>setExpanded(!expanded)}>Suggestions<ChevronDown size={15}/></button>
          <button type="button" onClick={continueInChat}>Open chat<ArrowUpRight size={15}/></button>
        </div>
        <div id="ai-site-panel" hidden={!expanded}>
          {profile.tools.slice(1).map((tool,i)=>{
            const Icon=icons[tool.icon];
            return <button key={tool.title} type="button" onClick={()=>void ask(tool.question)} style={{animationDelay:i*55+'ms'}}><Icon size={17}/>{tool.question}<ArrowUpRight size={16}/></button>
          })}
        </div>
        {phase !== 'idle' && <div className="ai-site-response" data-phase={phase}>
          <p className="v-asked">{question}</p><div className="ai-site-response-header">
            <div className="ai-site-answer-brand"><AuronixMark/><span>AIO <small>· Page assistant</small></span></div>
            {working && <span role="status" className="ai-site-status"><i/>{status}</span>}
            {phase === 'complete' && <span className="ai-site-status"><Check size={14}/>Answer ready</span>}
            {phase === 'stopped' && <span className="ai-site-status">Response stopped</span>}
          </div>
          {working && !answer && <div className="ai-site-wait" aria-hidden="true"><span/><span/><span/></div>}
          {answer && <div className="ai-site-answer"><RichAnswer content={answer} streaming={working}/>{working && <span className="ai-site-caret" aria-hidden="true"/>}</div>}
          {error && <p className="ai-site-error" role="alert">{error}</p>}
          {sources.length > 0 && <div className="ai-site-references"><strong>References</strong>{sources.slice(0, 4).map(source => { const href = safeLink(source.route || source.url); return href ? <a href={href} key={source.id} target={href.startsWith('/') ? undefined : '_blank'} rel={href.startsWith('/') ? undefined : 'noopener noreferrer'}>{source.title}<ArrowUpRight size={13}/></a> : <span key={source.id}>{source.title}</span>; })}</div>}
          {actions.length > 0 && <div className="ai-site-references">{actions.slice(0, 3).filter(action => safeLink(action.href).startsWith('/')).map(action => <Link key={action.id} href={action.href}>{action.label}<ArrowRight size={14}/></Link>)}</div>}
          {!working && <div className="ai-site-response-actions">
            {answer && <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(answer); setCopied(true); } catch { setCopied(false); } }}>{copied ? <Check size={15}/> : <FileText size={15}/>} {copied ? 'Copied' : 'Copy answer'}</button>}
            {(phase === 'error' || phase === 'stopped') && <button type="button" onClick={() => void ask(question)}><RotateCcw size={15}/> Retry</button>}
            <button type="button" onClick={continueInChat}><MessageCircle size={15}/> Continue in AIO chat <ArrowRight size={14}/></button>
          </div>}
        </div>}
        <small className="v-disclose"><ShieldCheck size={14}/>AIO uses public information and can make mistakes.</small>
      </div>
    </div>
    {featured && <details className="v-explore">
      <summary>Explore the AIO platform <ChevronDown size={18}/></summary>
      <p>Explore Auronix-developed chat, reference retrieval, and developer API tools built around supplier and marketplace questions. AIO uses externally hosted foundation models.</p>
      <nav aria-label="Explore AIO">
        {[['/aio','Platform overview'],['/aio/3','Meet AIO 3'],['/aio/developers','Developer API'],['/aio/one/goodbye','The AIO One farewell']].map(([href,label])=><Link key={href} href={href}>{label}<ArrowUpRight size={16}/></Link>)}
      </nav>
    </details>}
  </section>;
}
