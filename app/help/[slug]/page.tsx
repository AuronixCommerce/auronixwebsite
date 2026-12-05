import {RouteArtwork} from '@/components/site/route-artwork';
import { DownloadPdfButton } from '@/components/documents/download-pdf-button';
import { guideMarkdown } from '@/lib/documents/guides';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, LifeBuoy, ShieldAlert } from 'lucide-react';
import { SiteLayout } from '@/components/site/site-layout';
import { getTroubleshootingArticle, TROUBLESHOOTING_ARTICLES } from '@/lib/help-content';
import { buildSeo } from '@/lib/seo';

export function generateStaticParams() { return TROUBLESHOOTING_ARTICLES.map(({ slug }) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  if ((await params).slug === 'whatsapp-verification') permanentRedirect('/help/email-verification');
  const article = getTroubleshootingArticle((await params).slug);
  if (!article) return {};
  return buildSeo({ title: article.title, description: article.summary, path: `/help/${article.slug}`, keywords: ['Auronix help', 'seller troubleshooting', article.category] });
}

export default async function TroubleshootingArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  if ((await params).slug === 'whatsapp-verification') permanentRedirect('/help/email-verification');
  const article = getTroubleshootingArticle((await params).slug);
  if (!article) notFound();
  const related = TROUBLESHOOTING_ARTICLES.filter((item) => item.slug !== article.slug && (item.category === article.category || item.audience === article.audience)).slice(0, 3);
  const schema = { '@context': 'https://schema.org', '@type': 'TechArticle', headline: article.title, description: article.summary, audience: { '@type': 'Audience', audienceType: article.audience }, author: { '@type': 'Organization', name: 'Auronix Commerce LLC' }, publisher: { '@type': 'Organization', name: 'Auronix Commerce LLC' } };
  return <SiteLayout><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} /><article className="mx-auto max-w-4xl px-5 pb-24 pt-32 sm:px-6 lg:pt-40"><Link href="/help" className="inline-flex items-center gap-2 text-sm font-semibold text-foreground-muted hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to Help Center</Link><div className="mt-6"><DownloadPdfButton title={article.title} markdown={guideMarkdown(article)} source={`/help/${article.slug}`}/></div><div className="mt-8"><div className="flex flex-wrap gap-2"><span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">{article.category}</span><span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-foreground-muted">For {article.audience}</span></div><h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">{article.title}</h1><RouteArtwork/><p className="mt-6 text-lg leading-8 text-foreground-muted">{article.summary}</p></div><div className="mt-10 rounded-3xl border border-amber-500/25 bg-amber-500/10 p-5"><div className="flex gap-3"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" /><p className="text-sm leading-6">Protect your account: never share a password, OTP, invitation token, reset link, private key, or complete authentication URL while troubleshooting.</p></div></div><div className="mt-12 space-y-10">{article.sections.map((section, index) => <section key={section.heading} className="border-t border-border pt-8"><div className="flex gap-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-bold text-primary-foreground">{index + 1}</span><div><h2 className="text-2xl font-semibold">{section.heading}</h2><p className="mt-3 leading-7 text-foreground-muted">{section.body}</p>{section.steps && <ol className="mt-5 space-y-3">{section.steps.map((step, stepIndex) => <li key={step} className="flex gap-3 rounded-2xl bg-secondary/60 p-4"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" /><span className="text-sm leading-6"><strong className="mr-2">{stepIndex + 1}.</strong>{step}</span></li>)}</ol>}</div></div></section>)}</div><div className="mt-12 flex flex-col gap-4 rounded-3xl bg-primary p-7 text-primary-foreground sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><LifeBuoy className="mt-1 h-5 w-5 shrink-0" /><div><h2 className="font-semibold">Need human support?</h2><p className="mt-1 text-sm opacity-80">Share safe diagnostics and the title of this guide.</p></div></div><Link href="/support" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-background px-5 text-sm font-semibold text-foreground">Open Support <ArrowRight className="h-4 w-4" /></Link></div>{related.length > 0 && <section className="mt-14 border-t border-border pt-9"><h2 className="text-2xl font-semibold">Related troubleshooting</h2><div className="mt-5 grid gap-4 sm:grid-cols-3">{related.map((item) => <Link key={item.slug} href={`/help/${item.slug}`} className="ac-content-panel p-5 transition hover:-translate-y-1 hover:shadow-md"><span className="text-xs font-semibold text-accent">{item.category}</span><h3 className="mt-2 font-semibold leading-snug">{item.title}</h3><span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-foreground-muted">Read guide <ArrowRight className="h-3.5 w-3.5" /></span></Link>)}</div></section>}</article></SiteLayout>;
}
