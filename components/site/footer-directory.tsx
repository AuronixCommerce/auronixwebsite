"use client";
import Link from "next/link";
import { useState } from "react";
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
      ["/snuzeiiii", "Snuzeiiii search"],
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

// Use the existing public sitemap to list published posts only. Read it on
// demand so the directory does not start a database request on every page.
function PublishedInsights() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  async function load() {
    setFailed(false);
    try {
      const response = await fetch("/sitemap.xml");
      if (!response.ok) throw new Error();
      const xml = new DOMParser().parseFromString(
        await response.text(),
        "application/xml",
      );
      if (xml.documentElement.localName !== "urlset") throw new Error();
      const posts = new Map<string, string>();
      for (const loc of Array.from(xml.getElementsByTagName("loc"))) {
        try {
          const { pathname } = new URL(loc.textContent || "");
          if (!/^\/blog\/[^/]+\/?$/.test(pathname)) continue;
          const label = decodeURIComponent(pathname.split("/")[2]).replace(
            /[-_]+/g,
            " ",
          );
          posts.set(pathname, label.charAt(0).toUpperCase() + label.slice(1));
        } catch {
          continue;
        }
      }
      setEntries(Array.from(posts.entries()));
    } catch {
      setFailed(true);
    }
  }
  return (
    <details
      onToggle={(event) => {
        if (event.currentTarget.open && !entries) void load();
      }}
    >
      <summary>
        Published insights <ChevronDown size={17} />
      </summary>
      {entries?.length ? (
        <DirectoryLinks title="Published insights" entries={entries} />
      ) : (
        <p role="status">
          {failed
            ? "Article links are unavailable. "
            : entries
              ? "No published articles yet. "
              : "Loading articles… "}
          <Link href="/blog" prefetch={false}>
            Browse insights
          </Link>
        </p>
      )}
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
