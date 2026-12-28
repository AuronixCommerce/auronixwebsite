"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ImageIcon,
  Orbit,
  Check,
  ShieldCheck,
  Mail,
} from "lucide-react";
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

function Stationery({ mail }: { mail: boolean }) {
  return (
    <div className="folio" aria-hidden="true">
      <div className="folio-back" />
      <div className="folio-sheet">
        <strong>
          <i /> AURONIX
        </strong>
        <span />
        <span />
        <span />
        {mail ? <Mail /> : <ShieldCheck />}
      </div>
      {mail ? (
        <div className="folio-envelope">
          <div />
          <div />
        </div>
      ) : (
        <div className="folio-seal">
          <Check size={36} />
        </div>
      )}
    </div>
  );
}

export function ChapterArt() {
  const path = usePathname() || "/";
  const chapter = chapters.find((item) => item.matches.test(path))!;
  const [diagram, toggle] = useState(false);
  const paper = chapter.art === "paper" || chapter.art === "mail";
  return (
    <div className="atlas" data-scene={chapter.art} data-open={diagram}>
      {diagram ? (
        <SpatialStage />
      ) : paper ? (
        <Stationery mail={chapter.art === "mail"} />
      ) : (
        <div className="atlas-picture" aria-hidden="true" />
      )}
      <div className="atlas-bar">
        <Link href={chapter.href === path ? "/contact" : chapter.href}>
          {chapter.href === path ? "Contact Auronix" : chapter.action}{" "}
          <ArrowUpRight size={16} />
        </Link>
        <button
          type="button"
          onClick={() => toggle(!diagram)}
          aria-pressed={diagram}
        >
          {diagram ? (
            <>
              <ImageIcon size={16} /> Cover
            </>
          ) : (
            <>
              <Orbit size={16} /> Motion view
            </>
          )}
        </button>
      </div>
      <span className="atlas-caption">{chapter.label}</span>
    </div>
  );
}
