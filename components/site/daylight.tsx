"use client";
import { Orbital } from "./orbital";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { openSearch } from "@/components/design/search-trigger";
import { destinationFor, type Destination } from "./destinations";
import type { FilmFrame } from "./horizon";

import { SNUZEIIII_SEARCH_URL } from "@/lib/snuzeiiii";
import { ArrowRight, ArrowDown } from "lucide-react";

function Action({ item }: { item: Destination }) {
  const [href, title, note, Icon] = item;
  const content = (
    <>
      <span className="cine-icon">
        <Icon aria-hidden size={24} strokeWidth={1.6} />
      </span>
      <span className="cine-detail">
        <strong>{title}</strong>
        <small>{note}</small>
      </span>
      <ArrowUpRight className="cine-arrow" size={21} aria-hidden />
    </>
  );
  if (href === "#site-search" || href === "#cookie-settings")
    return (
      <button
        type="button"
        className="cine-link"
        onClick={() =>
          href === "#site-search"
            ? openSearch()
            : window.dispatchEvent(new Event("auronix:open-cookie-settings"))
        }
      >
        {content}
      </button>
    );
  if (href.startsWith("https://"))
    return (
      <a
        href={href}
        className="cine-link"
        target="_blank"
        rel="noopener noreferrer"
      >
        {content}
        <span className="sr-only">Opens in a new tab</span>
      </a>
    );
  if (href.startsWith("#"))
    return (
      <a href={href} className="cine-link">
        {content}
      </a>
    );
  return (
    <Link prefetch={false} href={href} className="cine-link">
      {content}
    </Link>
  );
}

type Layout = "film" | "field" | "spread" | "studio" | "guide" | "utility";
function direction(path: string, compact: boolean, scene: string): Layout {
  if (path === "/") return "film";
  if (compact) return "utility";
  if (path.startsWith("/aio")) return "studio";
  if (
    [
      "/solutions",
      "/our-process",
      "/about",
      "/seller",
      "/marketplace-expertise",
      "/amazon-store",
      "/partners",
    ].includes(path)
  )
    return "spread";
  if (
    scene === "desk" ||
    ["/guides", "/whats-new", "/blog", "/faq", "/status", "/help"].includes(
      path,
    )
  )
    return "guide";
  return "field";
}
const cover: Record<string, [string, string]> = {
  "/solutions": [
    "Our capabilities",
    "From supplier review and procurement to inventory and fulfillment.",
  ],
  "/marketplace-expertise": [
    "Amazon US",
    "See how product information, pricing and availability come together on the shelf.",
  ],
  "/about": [
    "Florida, United States",
    "Meet the company behind AuronixDirect, AIO and our growing family of businesses.",
  ],
  "/our-process": [
    "Working together",
    "Follow the decisions behind a product launch, from a first conversation to a live listing.",
  ],
  "/partners": [
    "Partnerships",
    "Find a partner by category or start a conversation with our team.",
  ],
  "/why-work-with-us": [
    "Supplier relationships",
    "See what we review and how we work with brands and distributors.",
  ],
  "/seller": [
    "Seller program",
    "Check the requirements, apply or pick up an existing application.",
  ],
  "/amazon-store": [
    "Amazon US",
    "Browse the products we source for our US storefront.",
  ],
  "/aio": [
    "Auronix Intelligence",
    "Ask about our business, get help with an application or build with the API.",
  ],
  "/aio/developers": [
    "Developer platform",
    "Compare models, review the API and manage your access.",
  ],
  "/aio/3": [
    "Auronix Intelligence",
    "Explore the model, try a conversation and see what’s changed.",
  ],
  "/scout": [
    "Scout",
    "Search the web, compare sources and explore AIO overviews.",
  ],
  "/careers": [
    "Working at Auronix",
    "Learn about the company and check current opportunities.",
  ],
};
export function Daylight({
  path = "/",
  frame,
  controls,
}: {
  path?: string;
  frame?: FilmFrame;
  controls?: React.ReactNode;
}) {
  const base = destinationFor(path);
  if (!base) return null;
  const page = frame
    ? {
        ...base,
        scene: frame.scene,
        target: frame.target,
        cta: frame.cta,
        title: frame.title.join(" "),
        links: [frame.link as Destination],
      }
    : base;
  const layout = direction(path, page.compact, page.scene);
  return (
    <Scene
      key={path}
      path={path}
      page={page}
      home={path === "/"}
      layout={layout}
      slide={frame}
      controls={controls}
    />
  );
}
function Scene({
  page,
  home,
  layout,
  slide,
  controls,
  path,
}: {
  page: NonNullable<ReturnType<typeof destinationFor>>;
  home: boolean;
  layout: Layout;
  slide?: FilmFrame;
  controls?: React.ReactNode;
  path: string;
}) {
  const [label, summary] = cover[path] || [];
  const Head = home ? "h1" : "p";
  const headline = page.title;
  const local = page.target.startsWith("#");
  const compact = layout === "utility" || layout === "guide";
  const scene = layout === "studio" ? "digital" : page.scene;
  const angle = {
    sea: 1.47,
    goods: -0.38,
    product: -1.69,
    digital: 0.07,
    summit: 1.16,
    desk: 2.32,
  }[scene];
  let letter = 0;
  return (
    <section
      className="cine"
      data-layout={layout}
      data-mode={home ? "home" : compact ? "short" : "feature"}
      data-scene={scene}
      aria-label={home ? "Auronix Commerce" : headline}
    >
      {!compact && (
        <Orbital wide={home} angle={angle} digital={scene === "digital"} />
      )}
      <div className="cine-frame">
        <div
          className="cine-copy"
          aria-live={home ? "polite" : undefined}
          key={headline}
        >
          {(slide || label) && (
            <div className="cine-label">{slide?.tag || label}</div>
          )}
          <Head className="cine-title" aria-label={headline}>
            {headline.split(" ").map((word, j) => (
              <span key={j} aria-hidden="true">
                {j > 0 ? " " : ""}
                <span className="cine-word">
                  {Array.from(word, (ch) => (
                    <span
                      key={letter}
                      style={{
                        animationDelay: Math.min(650, 18 * letter++) + "ms",
                      }}
                    >
                      {ch}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </Head>
          {(slide || summary) && (
            <p className="cine-description">{slide?.body || summary}</p>
          )}
          {path === "/scout" ? (
            <form
              className="sc-launch"
              role="search"
              action={SNUZEIIII_SEARCH_URL + "search"}
              method="get"
              target="_top"
            >
              <img src="/scout/mark.svg" alt="" width="25" height="25" />
              <input
                name="q"
                type="search"
                maxLength={400}
                required
                aria-label="Search with Scout"
                placeholder="Search the web"
              />
              <button type="submit" aria-label="Search">
                <ArrowRight size={20} />
              </button>
            </form>
          ) : (
            <Link
              href={
                page.target.endsWith("-form") ? "#route-content" : page.target
              }
              prefetch={false}
              onClick={(event) => {
                if (
                  !local ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                const target =
                  (page.target === "#contact-form" ||
                  page.target === "#supplier-form"
                    ? document.querySelector<HTMLElement>(
                        "#route-content .ac-section form",
                      )
                    : document.getElementById(page.target.slice(1))) ??
                  document.getElementById("route-content");
                if (!target) return;
                event.preventDefault();
                const node =
                  target.id === "route-content"
                    ? target.querySelector<HTMLElement>(
                        ".ac-section,.ac-application-panel,.dev-section,article",
                      ) || target
                    : target;
                if (!node.hasAttribute("tabindex")) node.tabIndex = -1;
                node.focus({ preventScroll: true });
                node.scrollIntoView({
                  block: "start",
                  behavior:
                    matchMedia("(prefers-reduced-motion:reduce)").matches ||
                    document.documentElement.dataset.acReduceMotion === "true"
                      ? "instant"
                      : "smooth",
                });
              }}
              className="cine-button"
              onPointerMove={(e) => {
                if (e.pointerType !== "mouse") return;
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty(
                  "--mx",
                  (e.clientX - r.left - r.width / 2) * 0.075 + "px",
                );
                e.currentTarget.style.setProperty(
                  "--my",
                  (e.clientY - r.top - r.height / 2) * 0.16 + "px",
                );
              }}
              onPointerLeave={(e) => {
                e.currentTarget.style.removeProperty("--mx");
                e.currentTarget.style.removeProperty("--my");
              }}
            >
              {page.cta}{" "}
              {local ? <ArrowDown size={19} /> : <ArrowUpRight size={19} />}
            </Link>
          )}
        </div>
        <div className="cine-bottom">
          {controls}
          <nav className="cine-links" aria-label="Quick actions">
            {page.links.map((item) => (
              <Action key={item[0]} item={item} />
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
