"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { mountGlass } from "./glass";

const headline = "Commerce in motion.";

export function Daylight() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = root.current,
      surface = canvas.current,
      img = photo.current;
    if (!el || !surface || !img) return;
    const frame = el.firstElementChild as HTMLElement;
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
      glass?.render(x, y, day, t);
      if (t < 1 || (!quiet && Math.abs(x - tx) + Math.abs(y - ty) > 0.002))
        invalidate();
    }
    function invalidate() {
      if (!pending && visible && !closed) pending = requestAnimationFrame(draw);
    }
    function resize() {
      if (!el) return;
      offset = el.getBoundingClientRect().top + scrollY;
      travel = Math.max(1, el.offsetHeight - frame.offsetHeight);
      glass?.resize();
      invalidate();
    }
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse" || reduced()) return;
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
        glass = mountGlass(surface, img);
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
    <section ref={root} className="dawn" aria-label="Auronix Commerce">
      <div className="dawn-stage">
        <img
          className="dawn-photo"
          ref={photo}
          src="/brand/alps.webp"
          loading="eager"
          alt=""
        />
        <div className="dawn-sky" aria-hidden="true" />
        <div className="dawn-grid">
          <div className="dawn-text">
            <h1 aria-label={headline}>
              <span aria-hidden="true">
                {Array.from(headline, (ch, i) => (
                  <span key={i} style={{ animationDelay: i * 28 + "ms" }}>
                    {ch === " " ? "\u00a0" : ch}
                  </span>
                ))}
              </span>
            </h1>
            <Link
              href="/supplier"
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
              Become a supplier <ArrowUpRight size={19} />
            </Link>
          </div>
          <div className="dawn-art" aria-hidden="true">
            <div className="dawn-static">
              <i />
              <i />
              <i>
                <b />
                AURONIX
              </i>
            </div>
            <canvas ref={canvas} />
          </div>
        </div>
      </div>
    </section>
  );
}
