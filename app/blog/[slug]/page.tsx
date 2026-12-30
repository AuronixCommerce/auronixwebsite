import { InsightDownload } from '@/components/site/insight-download';
import { RouteArtwork } from '@/components/site/route-artwork';
import { SiteLayout } from '@/components/site/site-layout';
import { Section } from '@/components/site/section';
import { Reveal } from '@/components/site/reveal';
import { readArticle } from '@/lib/insights';
import Link from 'next/link';
import { ArrowLeft, Calendar, ArrowRight } from 'lucide-react';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = await readArticle((await params).slug);
  if (!post) notFound();

  return (
    <SiteLayout>
      <article>
        {/* Hero */}
        <header className="pt-32 pb-16 lg:pt-40 lg:pb-20">
          <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8">
            <Reveal>
              <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm text-foreground-muted hover:text-foreground transition-colors mb-6">
                <ArrowLeft className="w-4 h-4" />
                All insights
              </Link>
              <div className="flex flex-wrap items-center gap-3 mb-5">
                <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-accent">{post.category}</span>
                <span className="text-foreground-muted">·</span>
                <span className="text-xs text-foreground-muted flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.1] text-balance">
                {post.title}
              </h1>
              {!post.image && <RouteArtwork />}
              <p className="mt-5 text-lg text-foreground-muted leading-relaxed">{post.summary}</p>
              <div className="insight-byline">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-semibold text-primary">{post.author?.[0] || 'A'}</span>
                  </div>
                  <div>
                    <div className="text-sm font-medium">{post.author}</div>
                    <div className="text-xs text-foreground-muted">
                      {Math.ceil(post.content.trim().split(/\s+/).length / 220) || 1} min read
                    </div>
                  </div>
                </div>
                <InsightDownload slug={post.slug} title={post.title} />
              </div>
            </Reveal>
          </div>
        </header>

        {/* Cover image */}
        {post.image && (
          <div className="max-w-5xl mx-auto px-5 sm:px-6 lg:px-8 mb-16">
            <Reveal>
              <div className="aspect-[40/21] rounded-2xl overflow-hidden bg-secondary">
                <img src={post.image} alt={post.imageAlt || post.title} className="w-full h-full object-cover" />
              </div>
            </Reveal>
          </div>
        )}

        {/* Content */}
        <Section className="border-t border-border !py-16">
          <div className="max-w-2xl mx-auto">
            <Reveal>
              <div className="prose prose-lg max-w-none">
                {post.content.split('\n').map((paragraph, i) => (
                  paragraph.startsWith('## ') ? (
                    <h2 key={i} className="mt-10 mb-4 text-2xl font-semibold tracking-tight text-foreground">{paragraph.slice(3)}</h2>
                  ) : paragraph.trim() ? <p key={i} className="text-base lg:text-lg text-foreground-muted leading-relaxed mb-6">{paragraph}</p> : null
                ))}
              </div>
            </Reveal>
          </div>
        </Section>

        {/* CTA */}
        <Section className="border-t border-border bg-background-subtle !py-20">
          <Reveal className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl font-semibold tracking-tight mb-4">Interested in working with Auronix?</h2>
            <p className="text-base text-foreground-muted mb-8">We would like to hear from you.</p>
            <Link href="/contact" className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-all">
              Contact Auronix
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </Section>
      </article>
    </SiteLayout>
  );
}
