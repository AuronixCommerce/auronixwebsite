"use client";
import Link from "next/link";
import { InsightDownload } from "./insight-download";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { TROUBLESHOOTING_ARTICLES } from "@/lib/help-content";

type Entry = readonly [href: string, label: string];

const groups = [
  [
    "Company",
    [
      ["/", "Home"],
      ["/about", "About Auronix"],
      ["/#companies", "Our companies & products"],
      ["/our-process", "Our process"],
      ["/why-work-with-us", "Why work with us"],
      ["/company-verification", "Company verification"],
      ["/careers", "Careers"],
      ["/contact", "Contact us"],
    ],
  ],
  [
    "Commerce",
    [
      ["/solutions", "Solutions"],
      ["/marketplace-expertise", "Marketplace expertise"],
      ["/amazon-store", "AuronixDirect on Amazon"],
      ["/partners", "Our partners"],
      ["/supplier", "Supplier guide"],
      ["/become-a-supplier", "Become a supplier"],
      ["/supplier/track", "Supplier workspace"],
      ["/partnership-call", "Book a partnership call"],
    ],
  ],
  [
    "Accounts",
    [
      ["/account", "Auronix account"],
      ["/partner-portal", "Partner portal"],
      ["/notifications", "Notification center"],
      ["/seller", "Seller overview"],
      ["/seller/apply", "Apply to sell"],
      ["/seller/application/track", "Track an application"],
      ["/seller/login", "Seller sign in"],
      ["/forgot-password", "Forgot password"],
    ],
  ],
  [
    "AIO & search",
    [
      ["/scout", "Scout search"],
      ["/aio", "Meet AIO"],
      ["/aio/chat", "AIO chat"],
      ["/aio/3", "Hello, AIO 3"],
      ["/aio/3/preview", "AIO 3 preview"],
      ["/aio/one/goodbye", "Goodbye, AIO One"],
      ["/aio/developers", "AIO for developers"],
      ["/aio/developers/console", "Developer console"],
    ],
  ],
  [
    "Resources",
    [
      ["/blog", "Insights"],
      ["/whats-new", "What’s new"],
      ["/guide", "Getting started"],
      ["/guides", "Video guides"],
      ["/aio/developers/changelog", "Developer changelog"],
      ["/aio/developers/terms", "Developer terms"],
      ["/newsletter/unsubscribe", "Unsubscribe"],
      ["/sitemap.xml", "XML sitemap"],
    ],
  ],
  [
    "Support",
    [
      ["/support", "Support center"],
      ["/support/chat", "Support chat"],
      ["/support/contact", "Contact support"],
      ["/faq", "FAQs"],
      ["/help", "Technical help"],
      ["/status", "Service status"],
      ["/maintenance", "Maintenance"],
    ],
  ],
] as const;

const workspace = [
  ["/seller/dashboard", "Seller dashboard"],
  ["/seller/dashboard/products", "Products"],
  ["/seller/dashboard/catalogs", "Catalogs"],
  ["/seller/deal-room", "Deal room"],
  ["/seller/profile", "Seller profile"],
  ["/seller/settings", "Seller settings"],
  ["/seller/notifications", "Seller notifications"],
  ["/seller/support", "Seller support"],
  ["/seller/support/chat", "Seller support chat"],
] as const;

const help = TROUBLESHOOTING_ARTICLES.map(
  ({ slug, title }) => ["/help/" + slug, title] as const,
);

function DirectoryLinks({
  title,
  entries,
}: {
  title: string;
  entries: readonly Entry[];
}) {
  return (
    <nav aria-label={title}>
      {entries.map(([href, label]) =>
        href.endsWith(".xml") ? (
          <a key={href} href={href}>
            {label}
          </a>
        ) : (
          <Link
            key={href}
            href={href}
            prefetch={false}
            data-feedback-label={label}
          >
            {label}
          </Link>
        ),
      )}
    </nav>
  );
}

// Fetch the public title index from the same source as /blog. Sitemap
// regeneration and browser XML caches must never decide which posts exist.
type Insight = { slug: string; title: string };
function PublishedInsights() {
  const [entries, setEntries] = useState<Insight[] | null>(null);
  const [failed, setFailed] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function load() {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    setFailed(false);
    const timer = setTimeout(() => request.abort(), 14000);
    try {
      const response = await fetch("/api/public/insights", {
        cache: "no-store",
        signal: request.signal,
      });
      if (!response.ok) throw new Error();
      const rows: Insight[] = await response.json();
      if (!Array.isArray(rows) || rows.some((row) =>
        !row || typeof row.title !== "string" || !/^[a-z0-9_-]+$/i.test(row.slug)
      )) throw new Error();
      if (pending.current === request) setEntries(rows);
    } catch {
      if (pending.current === request) setFailed(true);
    } finally {
      clearTimeout(timer);
    }
  }

  return (
    <details onToggle={(event) => {
      if (event.currentTarget.open) void load();
      else {
        pending.current?.abort();
        pending.current = null;
        setEntries(null);
        setFailed(false);
      }
    }}>
      <summary>
        Published insights <ChevronDown size={17} aria-hidden="true" />
      </summary>
      {entries?.length ? (
        <nav aria-label="Published insights">
          {entries.map(({ slug, title }) => (
            <div key={slug} className="insight-row">
              <Link href={`/blog/${slug}`} prefetch={false} data-feedback-label={title}>
                {title}
              </Link>
              <InsightDownload slug={slug} title={title} compact />
            </div>
          ))}
        </nav>
      ) : (
        <p role="status">
          {failed ? "Article links are unavailable. " : entries ? "No articles published yet. " : "Loading articles… "}
          {(failed || entries) && <button onClick={load} type="button">Retry</button>}
        </p>
      )}
      <p><Link href="/blog" prefetch={false}>Browse insights</Link></p>
    </details>
  );
}

export function FooterDirectory() {
  return (
    <div className="dc-directory">
      <div className="dc-links">
        {groups.map(([title, entries]) => (
          <section className="site-footer-group" key={title}>
            <h3>{title}</h3>
            <DirectoryLinks title={title} entries={entries} />
          </section>
        ))}
      </div>
      <div className="dc-extras">
        <details>
          <summary>
            Help articles <ChevronDown size={17} />
          </summary>
          <DirectoryLinks title="Help articles" entries={help} />
        </details>
        <PublishedInsights />
        <details>
          <summary>
            Seller workspace <ChevronDown size={17} />
          </summary>
          <p>Seller sign-in required</p>
          <DirectoryLinks title="Seller workspace" entries={workspace} />
        </details>
      </div>
    </div>
  );
}
