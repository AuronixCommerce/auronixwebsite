"use client";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Store,
  PackageSearch,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { Daylight } from "./daylight";

const film = [
  {
    title: ["From source", "to storefront."],
    tag: "Auronix Commerce LLC",
    name: "Overview",
    scene: "sea",
    body: "We source products from wholesale partners and bring them to customers on Amazon US.",
    cta: "Explore our business",
    target: "/solutions",
    link: [
      "/amazon-store",
      "AuronixDirect",
      "Visit our Amazon storefront",
      Store,
    ],
  },
  {
    title: ["The right", "product fit."],
    tag: "Supplier partnerships",
    name: "Sourcing",
    scene: "goods",
    body: "We review product categories, wholesale terms and marketplace fit. Share your catalog with our team.",
    cta: "Become a supplier",
    target: "/supplier",
    link: [
      "/supplier/track",
      "Supplier workspace",
      "Track your application",
      PackageSearch,
    ],
  },
  {
    title: ["From warehouse", "to doorstep."],
    tag: "Marketplace operations",
    name: "Distribution",
    scene: "product",
    body: "See how we coordinate inventory, listings and fulfillment for Amazon customers using FBM and FBA.",
    cta: "Marketplace expertise",
    target: "/marketplace-expertise",
    link: [
      "/solutions#solution-4",
      "Distribution",
      "Follow the fulfillment process",
      Truck,
    ],
  },
] as const;
export type FilmFrame = (typeof film)[number];
export function Horizon() {
  const [active, setActive] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const select = (n: number) => setActive((n + film.length) % film.length);
  return (
    <div
      className="editor-film"
      aria-roledescription="carousel"
      role="region"
      aria-label="Auronix Commerce"
      data-slide={active}
      onTouchStart={(e) => {
        const p = e.touches[0];
        start.current =
          e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const p = start.current;
        start.current = null;
        if (!p) return;
        const dx = e.changedTouches[0].clientX - p.x;
        if (
          Math.abs(dx) > 55 &&
          Math.abs(dx) > 1.6 * Math.abs(e.changedTouches[0].clientY - p.y)
        )
          select(active + (dx < 0 ? 1 : -1));
      }}
    >
      <Daylight
        frame={film[active]}
        controls={
          <div
            className="editor-controls"
            role="group"
            aria-label="Choose a chapter"
          >
            <button
              type="button"
              aria-label="Previous chapter"
              onClick={() => select(active - 1)}
            >
              <ArrowLeft />
            </button>
            <button
              type="button"
              aria-label="Next chapter"
              onClick={() => select(active + 1)}
            >
              <ArrowRight />
            </button>
            <div className="editor-rail">
              {film.map((slide, i) => (
                <button
                  key={slide.name}
                  type="button"
                  onClick={() => select(i)}
                  aria-pressed={active === i}
                  aria-label={slide.name}
                >
                  <span>0{i + 1}</span>
                  <b>{slide.name}</b>
                </button>
              ))}
            </div>
          </div>
        }
      />
    </div>
  );
}

const offers = [
  [
    "Sourcing & procurement",
    "We evaluate categories, supplier terms and commercial fit before buying a product.",
    "/solutions#solution-1",
  ],
  [
    "Marketplace operations",
    "We prepare product listings, check catalog data and manage the details of selling on Amazon.",
    "/marketplace-expertise",
  ],
  [
    "Supplier partnerships",
    "Share your wholesale catalog, talk to our team and follow the status of your application.",
    "/supplier",
  ],
  [
    "Distribution",
    "We coordinate inventory, selling channels and fulfillment so products reach customers.",
    "/solutions#solution-4",
  ],
] as const;
export function BusinessIndex() {
  const [selected, setSelected] = useState(0);
  return (
    <section
      id="capabilities"
      className="editor-index"
      aria-labelledby="core-business"
    >
      <div className="editor-index-head">
        <span className="edition-label">Our business</span>
        <h2 id="core-business">
          How we bring products <em>to market.</em>
        </h2>
      </div>
      <div
        className="editor-product"
        data-product={selected}
        aria-hidden="true"
      >
        <div key={selected} />
      </div>
      <div className="editor-list">
        {offers.map(([title, body, href], i) => (
          <div className="editor-row" key={title}>
            <h3>
              <button
                type="button"
                aria-expanded={selected === i}
                aria-disabled={selected === i}
                aria-controls={"offer-" + i}
                onClick={() => setSelected(i)}
              >
                <small>0{i + 1}</small>
                {title}
                <i aria-hidden="true" />
              </button>
            </h3>
            <div id={"offer-" + i} hidden={selected !== i}>
              <p>{body}</p>
              <Link href={href}>
                Explore {title.toLowerCase()} <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
