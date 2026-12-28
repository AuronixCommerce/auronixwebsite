"use client";

import { useEffect, useRef, useState } from "react";
import { Freight } from "./freight";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  ArrowDown,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

const routes = [
  {
    name: "Overview",
    title: ["Commerce", "in motion."],
    tag: "Florida-based · U.S. marketplace operations",
    caption:
      "Wholesale sourcing. Marketplace execution. Built for the U.S. market.",
    body: "Auronix Commerce connects wholesale procurement, product evaluation, and Amazon.com marketplace operations with a clear path for qualified supplier partners.",
    primary: ["Become a supplier", "/supplier"],
    secondary: ["Explore our capabilities", "/solutions"],
  },
  {
    name: "Sourcing",
    title: ["What makes a product", "right for our catalog?"],
    tag: "Supplier partnerships",
    caption: "Product evaluation and wholesale procurement",
    body: "We review product categories, wholesale terms, and marketplace fit. Share your catalog or follow an application you’ve already started.",
    primary: ["Supplier guide", "/supplier"],
    secondary: ["Track an application", "/seller/application/track"],
  },
  {
    name: "Distribution",
    title: ["From warehouse", "to doorstep."],
    tag: "Marketplace operations",
    caption: "Amazon.com · FBM / FBA fulfillment workflows",
    body: "See how Auronix connects inventory, product listings and fulfillment for customers on Amazon.com.",
    primary: ["Marketplace expertise", "/marketplace-expertise"],
    secondary: ["Explore AuronixDirect", "/amazon-store"],
  },
] as const;

export function Horizon() {
  const [index, setIndex] = useState(0);
  const item = routes[index];
  const drag = useRef<{ x: number; y: number } | null>(null);
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = hero.current;
    if (!el) return;
    const enabled = window.matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    );
    let frame = 0;
    function reset() {
      cancelAnimationFrame(frame);
      el?.style.removeProperty("--pan-x");
      el?.style.removeProperty("--pan-y");
    }
    function move(event: PointerEvent) {
      if (!enabled.matches || event.pointerType === "touch") return;
      const { clientX, clientY } = event;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty(
          "--pan-x",
          ((clientX - rect.left) / rect.width - 0.5) * 20 + "px",
        );
        el.style.setProperty(
          "--pan-y",
          ((clientY - rect.top) / rect.height - 0.5) * 12 + "px",
        );
      });
    }
    const visibility = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-offscreen", !entry.isIntersecting);
    });
    visibility.observe(el);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", reset);
    enabled.addEventListener("change", reset);
    return () => {
      reset();
      visibility.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
      enabled.removeEventListener("change", reset);
    };
  }, []);
  function select(next: number) {
    const position = (next + routes.length) % routes.length;

    setIndex(position);
  }
  return (
    <section
      ref={hero}
      className="dispatch"
      data-view={index}
      aria-label="Auronix Commerce"
      aria-roledescription="carousel"
    >
      <div className="dispatch-grid">
        <div aria-live="polite" aria-atomic="true" className="dispatch-intro">
          <div key={index}>
            <span className="dispatch-index">
              <i />
              {item.tag}
            </span>
            <h1 aria-label={item.title.join(" ")}>
              {item.title.map((line) => (
                <span key={line}>
                  <b>{line} </b>
                </span>
              ))}
            </h1>
            <p>{item.body}</p>
            <div className="dispatch-actions">
              <Link href={item.primary[1]}>
                {item.primary[0]} <ArrowUpRight size={18} />
              </Link>
              <Link href={item.secondary[1]}>
                {item.secondary[0]} <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
        <div className="yard">
          <div className="yard-field" aria-hidden="true" />
          <div
            className="yard-lift"
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              drag.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onPointerUp={(e) => {
              const point = drag.current;
              drag.current = null;
              if (!point) return;
              const dx = e.clientX - point.x;
              if (
                Math.abs(dx) > 45 &&
                Math.abs(dx) > Math.abs(e.clientY - point.y) * 1.4
              )
                select(index + (dx < 0 ? 1 : -1));
            }}
          >
            <Freight focus={index} />
          </div>
          <div
            className="yard-controls"
            role="group"
            aria-label="Choose a chapter"
          >
            <button
              type="button"
              aria-label="Previous chapter"
              onClick={() => select(index - 1)}
            >
              <ChevronLeft size={18} />
            </button>
            {routes.map((route, i) => (
              <button
                key={route.name}
                type="button"
                onClick={() => select(i)}
                aria-pressed={index === i}
              >
                {route.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => select(index + 1)}
              aria-label="Next chapter"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className="dispatch-base">
        <span>
          <MapPin size={16} />
          Florida, United States
        </span>
        <p key={index}>{item.caption}</p>
        <a href="#companies">
          Explore the Auronix family <ArrowDown size={16} />
        </a>
      </div>
    </section>
  );
}
