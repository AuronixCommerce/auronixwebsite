'use client';

import { useMemo, useState } from 'react';
import { InsightDownload } from './insight-download';
import Link from 'next/link';
import { FileText, Search } from 'lucide-react';
import type { BlogPost } from '@/lib/types';

export function BlogContent({ posts }: { posts: BlogPost[] }) {
  const [search, setSearch] = useState('');

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return posts;
    }

    return posts.filter((post) => {
      const title = post.title ?? '';
      const summary = post.summary ?? '';
      const category = post.category ?? '';
      const author = post.author ?? '';
      const content = post.content ?? '';

      return (
        title.toLowerCase().includes(query) ||
        summary.toLowerCase().includes(query) ||
        category.toLowerCase().includes(query) ||
        author.toLowerCase().includes(query) ||
        content.toLowerCase().includes(query)
      );
    });
  }, [posts, search]);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="relative mb-10 insight-search">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted pointer-events-none" />

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search articles..."
          aria-label="Search articles"
          className="w-full h-14 ac-content-panel pl-12 pr-5 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/20"
        />
      </div>

      {filteredPosts.length === 0 ? (
        <div className="ac-content-panel p-14 text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center">
            <FileText className="w-6 h-6 text-foreground-muted" />
          </div>

          <h2 className="mt-5 text-xl font-semibold">
            {search ? 'No matching articles' : 'No published articles yet'}
          </h2>

          <p className="mt-2 text-sm text-foreground-muted">
            {search
              ? 'Try another search term.'
              : 'Published articles will appear here.'}
          </p>

          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="mt-5 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPosts.map((post) => (
            <article
              key={post.slug}
              className="group ac-content-panel overflow-hidden flex flex-col"
            >
              {post.image ? (
                <Link
                  prefetch={false} href={`/blog/${post.slug}`}
                  className="block aspect-[40/21] bg-secondary overflow-hidden"
                >
                  <img
                    loading="lazy"
                    src={post.image}
                    alt={post.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>
              ) : (
                <Link
                  prefetch={false} href={`/blog/${post.slug}`}
                  className="block aspect-[40/21] bg-secondary flex items-center justify-center"
                >
                  <FileText className="w-10 h-10 text-foreground-muted" />
                </Link>
              )}

              <div className="p-6 flex flex-col flex-1">
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                  {post.category || 'General'}
                </div>

                <h2 className="mt-3 text-xl font-semibold tracking-tight">
                  <Link
                    prefetch={false} href={`/blog/${post.slug}`}
                    className="hover:text-accent transition-colors"
                  >
                    {post.title}
                  </Link>
                </h2>

                {post.summary && (
                  <p className="mt-3 text-sm text-foreground-muted leading-relaxed mb-5">
                    {post.summary}
                  </p>
                )}

                <div className="mt-auto pt-4 border-t border-border">
                  <span className="text-xs text-foreground-muted mb-2 block">
                    {post.author || 'Auronix Commerce LLC'}
                  </span>

                  <div className="insight-action-row">
                    <Link
                      prefetch={false} href={`/blog/${post.slug}`}
                      className="text-sm font-medium text-foreground hover:text-accent transition-colors"
                    >
                      Read article →
                    </Link>
                    <InsightDownload slug={post.slug} title={post.title} />
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
