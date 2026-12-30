import { cache } from 'react';
import { adminDb } from '@/lib/firebase-admin';
import type { BlogPost } from '@/lib/types';

type Article = BlogPost & { imageAlt: string };

function text(value: unknown) {
  return typeof value === 'string' ? value : '';
}

// The editor uses Firebase push IDs as well as slug keys. Resolve public
// links by the stored slug, and never pass draft records to the browser.
export const publishedArticles = cache(async (): Promise<Article[]> => {
  const snapshot = await adminDb.ref('blogPosts').get();
  const articles: Article[] = [];
  snapshot.forEach((record) => {
    const post = record.val();
    if (post?.published !== true || !text(post.title).trim() ||
        !text(post.content).trim() || !/^[a-z0-9_-]+$/i.test(text(post.slug))) return;
    articles.push({
      title: post.title,
      slug: post.slug,
      content: post.content,
      summary: text(post.summary),
      image: text(post.image),
      imageAlt: text(post.imageAlt),
      author: text(post.author),
      category: text(post.category),
      seoTitle: text(post.seoTitle),
      seoDescription: text(post.seoDescription),
      published: true,
      publishedAt: Number(post.publishedAt || post.createdAt) || 0,
      createdAt: Number(post.createdAt) || 0,
      updatedAt: Number(post.updatedAt) || 0,
    });
  });
  return articles.sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
});

export async function readArticle(slug: string) {
  return (await publishedArticles()).find((post) => post.slug === slug);
}
