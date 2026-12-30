import { readArticle } from '@/lib/insights';
import { insightPdf } from '@/lib/insight-pdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const base = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' };
const missing = () => new Response('Article not found.', { status: 404, headers: base });

// Recheck publication on every request. Reuse the rendered bytes only if
// the public record still matches, with a small process-local cache.
const renderings = new Map<string, Promise<Uint8Array>>();

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9_-]+$/i.test(slug)) return missing();
  try {
    const post = await readArticle(slug);
    if (!post) return missing();
    const key = JSON.stringify(post);
    let pdf = renderings.get(key);
    if (!pdf) {
      if (renderings.size >= 24) renderings.delete(renderings.keys().next().value!);
      pdf = insightPdf(post).catch(error => { renderings.delete(key); throw error; });
      renderings.set(key, pdf);
    }
    return new Response(new Uint8Array(await pdf), {
      headers: {
        ...base,
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Auronix-${slug}.pdf"`,
      },
    });
  } catch {
    return new Response('PDF temporarily unavailable. Please try again.', { status: 503, headers: base });
  }
}
