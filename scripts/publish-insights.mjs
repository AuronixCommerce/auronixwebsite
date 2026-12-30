// One editorial release, after Next has built successfully. No public write route.
import { readFileSync } from 'node:fs';
import { deepStrictEqual, ok } from 'node:assert/strict';

const articles = JSON.parse(readFileSync(new URL('./insights-2026-12.json', import.meta.url), 'utf8'));
const normalized = (value) => String(value || '').trim().toLowerCase();
const titles = new Set(articles.map(post => normalized(post.title)));
const slugs = new Set(articles.map(post => post.slug));

export async function publish(ref, now) {
  ok(articles.length === 21 && titles.size === 21 && slugs.size === 21);
  const batch = {};
  for (const post of articles) {
    ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug) && post.title && post.content && post.summary);
    ok(post.image === '/insights/' + post.slug + '.svg');
    readFileSync(new URL('../public' + post.image, import.meta.url), 'utf8');
    batch[post.slug] = { ...post, published: true, createdAt: now, updatedAt: now, publishedAt: now };
  }

  // Firebase retries this comparison on concurrent writes. Abort the whole batch
  // for any existing key, slug or title, including those belonging to drafts.
  const result = await ref.transaction(current => {
    const records = current ?? {};
    if (typeof records !== 'object' || Array.isArray(records)) return;
    for (const [key, post] of Object.entries(records)) {
      if (slugs.has(key) || slugs.has(normalized(post?.slug)) || titles.has(normalized(post?.title))) return;
    }
    return { ...records, ...batch };
  });
  const saved = (await ref.get()).val() ?? {};
  for (const post of articles) {
    const row = saved[post.slug];
    ok(row?.published === true);
    for (const [key, value] of Object.entries(post)) deepStrictEqual(row[key], value);
  }
  return result.committed ? articles.length : 0;
}

if (process.env.VERCEL_ENV === 'production' &&
    process.env.VERCEL_PROJECT_ID === 'prj_v4fJiaXv2BNlMMBwaotfpeREzYAi' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'main' &&
    process.env.VERCEL_GIT_COMMIT_MESSAGE?.trim() === 'Publish 21 Auronix Commerce insights with worked examples') {
  const { adminDb } = await import('../lib/firebase-admin.ts');
  const { deleteApp, getApps } = await import('firebase-admin/app');
  const timeout = setTimeout(() => {
    console.error('Insights verification timed out.');
    process.exit(1);
  }, 60000);
  try {
    const added = await publish(adminDb.ref('blogPosts'), Date.now());
    console.log('Insights release verified 21 published articles, newly added ' + added);
  } catch {
    console.error('Insights release could not verify publication. Check for existing titles or slugs and database availability.');
    process.exitCode = 1;
  } finally {
    await Promise.all(getApps().map(app => deleteApp(app)));
    clearTimeout(timeout);
  }
}
