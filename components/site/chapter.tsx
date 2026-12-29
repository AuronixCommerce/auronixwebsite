"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ImageIcon,
  Orbit,
  Search,
  ArrowDown,
} from "lucide-react";
import { openSearch } from "@/components/design/search-trigger";
import { SpatialStage } from "./spatial-stage";

const chapters = [
  {
    matches:
      /^\/(seller|supplier|partners|partner-portal|become-a-supplier|partnership-call)/,
    art: "goods",
    label: "Supplier partnerships",
    href: "/seller/application/track",
    action: "Track an application",
  },
  {
    matches:
      /^\/(solutions|marketplace-expertise|why-work-with-us|our-process)/,
    art: "freight",
    label: "Marketplace operations",
    href: "/supplier",
    action: "Become a supplier",
  },
  {
    matches: /^\/(contact|help|faq|support|status)/,
    art: "mail",
    label: "Auronix support",
    href: "/aio/chat",
    action: "Ask AIO",
  },
  {
    matches: /^\/(privacy|cookie|terms|disclaimer|company-verification)/,
    art: "paper",
    label: "Company information",
    href: "/contact",
    action: "Contact Auronix",
  },
  {
    matches: /^\/(blog|guides?|whats-new|newsletter)/,
    art: "library",
    label: "Marketplace operations",
    href: "/supplier",
    action: "Become a supplier",
  },
  {
    matches: /.*/,
    art: "summit",
    label: "Auronix Commerce LLC",
    href: "/#companies",
    action: "Explore our family",
  },
];

const directories: Record<string, [string, string][]> = {
  mail: [
    ["/support/contact", "Contact support"],
    ["/support/chat", "Live support"],
    ["/help", "Help center"],
    ["/status", "Service status"],
  ],
  paper: [
    ["/privacy", "Privacy"],
    ["/terms", "Terms"],
    ["/cookie-policy", "Cookies"],
    ["/disclaimer", "Disclaimer"],
    ["/company-verification", "Company verification"],
  ],
  library: [
    ["/blog", "Insights"],
    ["/guide", "Getting started"],
    ["/guides", "Video guides"],
    ["/whats-new", "What’s new"],
  ],
};
function jumpToContent(event: React.MouseEvent<HTMLButtonElement>) {
  const hero = event.currentTarget.closest("section");
  const next = hero?.nextElementSibling;
  if (!(next instanceof HTMLElement)) return;
  if (!next.hasAttribute("tabindex")) next.tabIndex = -1;
  next.focus({ preventScroll: true });
  next.scrollIntoView({
    block: "start",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}
export function ChapterArt() {
  const path = usePathname() || "/";
  const chapter = chapters.find((item) => item.matches.test(path))!;
  const [diagram, toggle] = useState(false);
  const links = directories[chapter.art];
  const scene = chapter.art;
  return (
    <div className="folio-index" data-type={scene}>
      {links && (
        <div className="folio-nav">
          {scene !== "paper" && (
            <button
              type="button"
              className="folio-search"
              onClick={() => openSearch()}
            >
              <Search size={20} />
              Search Auronix
              <ArrowUpRight size={18} />
            </button>
          )}
          <nav aria-label="Related pages">
            {links
              .filter(([p]) => p !== path)
              .map(([p, label]) => (
                <Link href={p} key={p}>
                  {label}
                  <ArrowUpRight size={15} />
                </Link>
              ))}
          </nav>
        </div>
      )}
      {diagram ? (
        <div className="folio-scene">
          <SpatialStage />
        </div>
      ) : (
        !links && (
          <div className="folio-photo" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )
      )}
      <div className="folio-actions">
        <Link href={chapter.href === path ? "/contact" : chapter.href}>
          {chapter.href === path ? "Contact Auronix" : chapter.action}
          <ArrowUpRight size={16} />
        </Link>
        <button
          type="button"
          onClick={() => toggle(!diagram)}
          aria-pressed={diagram}
        >
          {diagram ? (
            <>
              <ImageIcon size={16} />
              Overview
            </>
          ) : (
            <>
              <Orbit size={16} />
              Motion view
            </>
          )}
        </button>
        <button
          type="button"
          onClick={jumpToContent}
          aria-label="Skip introduction"
        >
          <ArrowDown size={18} />
        </button>
      </div>
    </div>
  );
}
