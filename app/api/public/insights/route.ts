import { publishedArticles } from '@/lib/insights';

export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

export async function GET() {
  try {
    const posts = await publishedArticles();
    const unique = new Map<string, string>();
    for (const { title, slug } of posts) {
      if (!unique.has(slug)) unique.set(slug, title);
    }
    return Response.json(Array.from(unique, ([slug, title]) => ({ slug, title })), { headers });
  } catch {
    return Response.json({ error: 'Article index unavailable' }, { status: 503, headers });
  }
}
