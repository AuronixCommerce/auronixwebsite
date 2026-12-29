"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { mountGlass } from "./glass";

import { openSearch } from "@/components/design/search-trigger";
import { destinationFor, images, type Destination } from "./destinations";
import { ArrowDown } from "lucide-react";

function Action({ item }: { item: Destination }) {
  const [href, title, note, Icon] = item;
  const content = (
    <>
      <span className="plate-icon">
        <Icon aria-hidden size={24} strokeWidth={1.6} />
      </span>
      <span className="plate-copy">
        <strong>{title}</strong>
        <small>{note}</small>
      </span>
      <ArrowUpRight className="plate-arrow" size={21} aria-hidden />
    </>
  );
  if (href === "#site-search" || href === "#cookie-settings")
    return (
      <button
        type="button"
        className="plate-link"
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
        className="plate-link"
        target="_blank"
        rel="noopener noreferrer"
      >
        {content}
        <span className="sr-only">Opens in a new tab</span>
      </a>
    );
  if (href.startsWith("#"))
    return (
      <a href={href} className="plate-link">
        {content}
      </a>
    );
  return (
    <Link prefetch={false} href={href} className="plate-link">
      {content}
    </Link>
  );
}

export function Daylight({ path = "/" }: { path?: string }) {
  const page = destinationFor(path);
  if (!page) return null;
  return <Scene key={path} page={page} home={path === "/"} />;
}
function Scene({
  page,
  home,
}: {
  page: NonNullable<ReturnType<typeof destinationFor>>;
  home: boolean;
}) {
  const Head = home ? "h1" : "p";
  const headline = page.title;
  const local = page.target.startsWith("#");
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = root.current,
      surface = canvas.current,
      img = photo.current;
    if (!el || !surface || !img) return;
    const frame = el.firstElementChild as HTMLElement;
    const cards = Array.from(
      frame.querySelectorAll<HTMLElement>(".plate-link"),
    );
    let active = -1;
    const lift = cards.map(() => 0);
    function hover(ev: Event) {
      const next = cards.indexOf(ev.currentTarget as HTMLElement);
      if (ev.type === "focus" || ev.type === "pointerenter") active = next;
      else if (next === active) active = -1;
      invalidate();
    }
    const events = ["focus", "blur", "pointerenter", "pointerleave"];
    for (const card of cards)
      for (const key of events) card.addEventListener(key, hover);
    let glass: ReturnType<typeof mountGlass> = null;
    let pending = 0,
      closed = false,
      visible = true,
      start = 0,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      offset = 0,
      travel = 1;
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = () =>
      query.matches ||
      document.documentElement.dataset.acReduceMotion === "true";
    function draw(now: number) {
      pending = 0;
      if (closed || !visible || !el) return;
      const quiet = reduced();
      const day = quiet
        ? 0.38
        : Math.min(1, Math.max(0, (scrollY - offset) / travel));
      frame.style.setProperty("--day", day.toFixed(4));
      x = quiet ? 0 : x + (tx - x) * 0.15;
      y = quiet ? 0 : y + (ty - y) * 0.15;
      const t = quiet || !glass ? 1 : Math.min(1, (now - start) / 1050);
      let settling = false;
      lift.forEach((v, i) => {
        const target = active === i ? 1 : 0;
        lift[i] = quiet ? 0 : v + (target - v) * 0.2;
        if (!quiet && Math.abs(lift[i] - target) > 0.002) settling = true;
      });
      if (glass) glass.render(x, y, day, t, lift);
      else {
        frame.style.setProperty("--yaw", -7 + x * 5 + day * 5 + "deg");
        frame.style.setProperty("--pitch", y * 5 + "deg");
      }
      if (
        settling ||
        t < 1 ||
        (!quiet && Math.abs(x - tx) + Math.abs(y - ty) > 0.002)
      )
        invalidate();
    }
    function invalidate() {
      if (!pending && visible && !closed) pending = requestAnimationFrame(draw);
    }
    function resize() {
      if (!el) return;
      offset = el.getBoundingClientRect().top + scrollY;
      travel = Math.max(
        1,
        el.offsetHeight - frame.offsetHeight || frame.offsetHeight * 0.48,
      );
      glass?.resize();
      invalidate();
    }
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse" || reduced() || !visible) return;
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      invalidate();
    }
    function reset() {
      tx = ty = 0;
      invalidate();
    }
    function lost(e: Event) {
      e.preventDefault();
      frame.removeAttribute("data-glass");
      glass?.dispose();
      glass = null;
    }
    async function load() {
      if (!surface || !img || !img.naturalWidth || closed || glass) return;
      try {
        const { mountGlass } = await import("./glass");
        if (closed) return;
        glass = mountGlass(surface, img, cards);
        if (!glass) return;
        start = performance.now();
        resize();
        frame.dataset.glass = "ready";
      } catch {
        frame.removeAttribute("data-glass");
      }
    }
    if (img.complete) void load();
    else img.addEventListener("load", load);
    surface.addEventListener("webglcontextlost", lost);
    surface.addEventListener("webglcontextrestored", load);
    const size = new ResizeObserver(resize);
    size.observe(el);
    size.observe(frame);
    size.observe(surface);
    cards.forEach((card) => size.observe(card));
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      invalidate();
    });
    io.observe(el);
    const options = new MutationObserver(resize);
    options.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-ac-reduce-motion"],
    });
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", reset);
    window.addEventListener("scroll", invalidate, { passive: true });
    query.addEventListener("change", resize);
    resize();
    return () => {
      closed = true;
      for (const card of cards)
        for (const key of events) card.removeEventListener(key, hover);
      cancelAnimationFrame(pending);
      io.disconnect();
      size.disconnect();
      options.disconnect();
      glass?.dispose();
      img.removeEventListener("load", load);
      surface.removeEventListener("webglcontextlost", lost);
      surface.removeEventListener("webglcontextrestored", load);
      window.removeEventListener("scroll", invalidate);
      query.removeEventListener("change", resize);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
    };
  }, []);
  return (
    <section
      ref={root}
      className="dawn"
      data-mode={home ? "home" : page.compact ? "utility" : "inside"}
      data-scene={page.scene}
      aria-label={home ? "Auronix Commerce" : headline}
    >
      <div className="dawn-stage">
        <img
          className="dawn-photo"
          ref={photo}
          src={images[page.scene]}
          loading="eager"
          alt=""
        />
        <div className="dawn-sky" aria-hidden="true" />
        <div className="dawn-grid">
          <div className="dawn-text">
            <Head className="dawn-headline" aria-label={headline}>
              <span aria-hidden="true">
                {Array.from(headline, (ch, i) => (
                  <span key={i} style={{ animationDelay: i * 28 + "ms" }}>
                    {ch === " " ? "\u00a0" : ch}
                  </span>
                ))}
              </span>
            </Head>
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
              className="dawn-button"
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
          </div>
          <nav className="plate-deck" aria-label="Quick actions">
            <canvas ref={canvas} aria-hidden="true" />
            {page.links.map((item) => (
              <Action key={item[0]} item={item} />
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
