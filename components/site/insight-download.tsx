import { Download } from 'lucide-react';

export function InsightDownload({ slug, title, compact = false }: {
  slug: string;
  title: string;
  compact?: boolean;
}) {
  return (
    <a
      className={compact ? 'insight-pdf compact' : 'insight-pdf'}
      href={`/api/public/insights/${encodeURIComponent(slug)}/pdf`}
      download={`Auronix-${slug}.pdf`}
      aria-label={`Download PDF of ${title}`}
      title="Download PDF"
    >
      <Download size={16} strokeWidth={1.8} aria-hidden="true" />
      {compact ? 'PDF' : 'Download PDF'}
    </a>
  );
}
