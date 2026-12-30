import Link from "next/link";
import {
  Bookmark,
  Globe2,
  Image as ImageIcon,
  Newspaper,
  Search,
  ShieldCheck,
  Sparkles,
  Video,
  SlidersHorizontal,
  ExternalLink,
} from "lucide-react";
import { buildSeo } from "@/lib/seo";
import { SNUZEIIII_SEARCH_URL, snuzeiiiiQuery } from "@/lib/snuzeiiii";
import { SnuzeiiiiExperience } from "@/components/site/snuzeiiii-experience";

export const metadata = buildSeo({
  title: "Scout — Free Search with AIO Overviews",
  description:
    "Scout by Auronix. Search websites, images, news and videos for free, explore AIO Overviews with sources, and save your discoveries.",
  path: "/scout",
  image: "https://snuzeiiii.auronixcommerce.com/social-card.png",
  keywords: [
    "Scout",
    "Scout Search",
    "free web search",
    "AIO Overviews",
    "smart search",
  ],
});
const features = [
  {
    icon: Search,
    title: "A smarter way to look.",
    text: "Focus on a specific website, use an exact phrase, or narrow results by recency. Your question, with more control.",
  },
  {
    icon: Bookmark,
    title: "Keep the good finds.",
    text: "Compare up to three sources, add private notes to bookmarks and export a collection as Markdown or JSON.",
  },
  {
    icon: SlidersHorizontal,
    title: "Make it feel like yours.",
    text: "Choose your search region, adjust Safe Search and switch between light, dark and system appearance.",
  },
];
export default function SnuzeiiiiPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Scout — Free Search with AIO Overviews",
    url: "https://auronixcommerce.com/scout",
    description:
      "Meet Scout Search, a free web search experience by Auronix Commerce LLC.",
    about: {
      "@type": "WebSite",
      name: "Scout",
      url: SNUZEIIII_SEARCH_URL,
      publisher: {
        "@type": "Organization",
        name: "Auronix Commerce LLC",
        url: "https://auronixcommerce.com",
      },
    },
  };
  return (
    <div className="sn-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <section className="sn-hero ax-wrap">
        <div className="sn-hero-copy">
          <span className="sn-eyebrow">
            <span className="sn-square" /> A NEW DISCOVERY FROM AURONIX
          </span>
          <div className="sn-wordmark">
            <img src="/scout/mark.svg" width="40" height="40" alt="" />
            <span>Scout.</span>
          </div>
          <h1>
            The web is wide.
            <br />
            <em>Go find your thing.</em>
          </h1>
          <p>
            A free search experience for the questions, ideas and unexpected
            discoveries that take you somewhere new.
          </p>
          <div className="sn-actions">
            <a href={SNUZEIIII_SEARCH_URL} target="_top" className="sn-button">
              Try Scout for free
            </a>
            <a href="#explore" className="sn-link">
              Explore what it does
            </a>
          </div>
          <div className="sn-hero-meta">
            <span>Free to use</span>
            <span>No subscription</span>
            <span>Works in your browser</span>
          </div>
        </div>
        <SnuzeiiiiExperience variant="hero" />
      </section>
      <section className="sn-band">
        <div className="ax-wrap">
          <span>YOUR NEXT DISCOVERY STARTS HERE</span>
          <div>
            {[
              { icon: Globe2, name: "Websites" },
              { icon: ImageIcon, name: "Images" },
              { icon: Newspaper, name: "News" },
              { icon: Video, name: "Videos" },
            ].map(({ icon: Icon, name }) => (
              <span key={name}>
                <Icon size={18} />
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>
      <section className="sn-explore ax-wrap" id="explore">
        <div className="sn-section-heading">
          <div>
            <span className="sn-eyebrow">FOLLOW YOUR CURIOSITY</span>
            <h2>
              One search.
              <br />
              More ways to explore.
            </h2>
          </div>
          <p>
            From a useful website to a fresh perspective. Choose a search type
            and take a question into Scout.
          </p>
        </div>
        <SnuzeiiiiExperience variant="explore" />
      </section>
      <section className="sn-aio ax-wrap" id="aio-overview">
        <div className="sn-aio-copy">
          <span className="sn-eyebrow">
            <Sparkles size={16} /> MEET AIO OVERVIEW
          </span>
          <h2>
            A little context.
            <br />
            <em>A clearer starting point.</em>
          </h2>
          <p>
            AIO turns the search snippets into a concise overview, with links
            back to the sources used. Read the overview, check a citation, then
            go deeper on the original website.
          </p>
          <ul>
            <li>
              <ShieldCheck size={18} /> Source references alongside the answer
            </li>
            <li>
              <Search size={18} /> Website results available while AIO prepares
            </li>
            <li>
              <ExternalLink size={18} /> Direct links to keep exploring
            </li>
          </ul>
          <p className="sn-fine">
            AIO is AI-generated and can make mistakes. Check original sources
            for important details.
          </p>
          <Link href="/aio" className="sn-link">
            Discover the AIO platform
          </Link>
        </div>
        <div
          className="sn-aio-visual"
          aria-label="Illustration of search results becoming a cited AIO overview"
        >
          <div className="sn-visual-top">
            <span className="sn-aio-badge">AIO</span>
            <span>From discovery to understanding</span>
            <small>Illustration</small>
          </div>
          <div className="sn-flow">
            <div className="sn-flow-source">
              <Globe2 />
              <span>Search results</span>
              <div>
                <i />
                <i />
                <i />
              </div>
            </div>
            <span className="sn-flow-connector" />
            <div className="sn-flow-overview">
              <Sparkles />
              <h3>AIO Overview</h3>
              <p>
                A concise summary,
                <br />
                with sources in reach.
              </p>
              <div>
                <span>[1]</span>
                <span>[2]</span>
                <span>[3]</span>
              </div>
            </div>
          </div>
          <div className="sn-visual-foot">
            Read the overview. Follow the sources. Form your view.
          </div>
        </div>
      </section>
      <section className="sn-features ax-wrap" id="search-tools">
        <div className="sn-section-heading">
          <div>
            <span className="sn-eyebrow">THOUGHTFUL TOOLS, BUILT IN</span>
            <h2>
              Small details.
              <br />
              Better discoveries.
            </h2>
          </div>
        </div>
        <div className="sn-feature-grid">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <Icon size={26} />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="sn-free ax-wrap">
        <div>
          <span className="sn-eyebrow">PROUDLY BY AURONIX COMMERCE</span>
          <h2>
            Curiosity shouldn’t
            <br />
            need a subscription.
          </h2>
          <p>
            Scout is free to use. Search the web, explore AIO Overviews and save
            what matters, right from your existing browser.
          </p>
          <a className="sn-button" href={SNUZEIIII_SEARCH_URL} target="_top">
            Open Scout Search
          </a>
          <p className="sn-fine">
            Available today as a website. A standalone Windows app is not
            available yet.
          </p>
        </div>
        <div className="sn-free-object" aria-hidden="true">
          <span>FREE</span>
          <strong>
            Go on.
            <br />
            Get curious.
          </strong>
          <img src="/scout/mark.svg" alt="" width="74" height="74" />
        </div>
      </section>
      <section className="sn-faq ax-wrap">
        <span className="sn-eyebrow">A FEW GOOD QUESTIONS</span>
        <h2>Before your next search.</h2>
        {[
          {
            q: "What is Scout?",
            a: "Scout is a free search website operated by Auronix Commerce LLC. It combines website, image, news and video search with AIO Overviews, filters and saved links.",
          },
          {
            q: "How does AIO Overview work?",
            a: "After website results arrive, AIO can prepare a concise summary using a bounded set of search snippets. Citations connect the overview to the sources used. Overviews are not available for every search and may contain errors.",
          },
          {
            q: "Can I search without an account?",
            a: "Yes. Public search does not require a Scout account. Saved links and preferences are kept in your browser on this device.",
          },
          {
            q: "Where can I use it?",
            a: "Open Scout in a modern browser on your phone, tablet or computer. It is currently a website, rather than a standalone browser download.",
          },
        ].map(({ q, a }) => (
          <details key={q}>
            <summary>
              {q}
              <span aria-hidden="true">+</span>
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <section className="sn-final ax-wrap">
        <img src="/scout/mark.svg" width="57" height="57" alt="" />
        <h2>
          Your next discovery
          <br />
          is out there.
        </h2>
        <div className="sn-actions">
          <a href={SNUZEIIII_SEARCH_URL} target="_top" className="sn-button">
            Find it with Scout
          </a>
          <a
            href={snuzeiiiiQuery("space exploration")}
            target="_top"
            className="sn-link"
          >
            Give your curiosity a starting point
          </a>
        </div>
      </section>
    </div>
  );
}
