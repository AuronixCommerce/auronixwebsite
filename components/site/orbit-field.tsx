"use client";
import { useEffect, useRef } from "react";

// A projected, twisted set of orbital paths around the Auronix ring.
export function OrbitField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = ref.current,
      ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let size = 0,
      frame = 0,
      visible = false,
      phase = 0,
      last = 0,
      tilt = 0,
      mouse = 0;
    function paint(t: number) {
      frame = 0;
      if (!node || !ctx || !size || !visible || document.hidden) return;
      const quiet =
        media.matches ||
        document.documentElement.dataset.acReduceMotion === "true";
      if (!quiet) phase += Math.min(t - last, 55) * 0.00029;
      last = t;
      tilt = quiet ? 0 : tilt + (mouse - tilt) * 0.08;
      ctx.clearRect(0, 0, size, size);
      const cos = Math.cos,
        sin = Math.sin;
      const gradient = ctx.createLinearGradient(
        0,
        size * 0.78,
        size,
        size * 0.15,
      );
      gradient.addColorStop(0, "#2352c6");
      gradient.addColorStop(0.34, "#80adff");
      gradient.addColorStop(0.53, "#f0fcff");
      gradient.addColorStop(0.7, "#5388ff");
      gradient.addColorStop(1, "#122c85");
      ctx.strokeStyle = gradient;
      for (let j = 0; j < 74; j++) {
        const p = (j * Math.PI) / 37;
        ctx.lineWidth = size * (j % 9 === 0 ? 0.0019 : 0.001);
        ctx.globalAlpha = 0.52 + 0.34 * cos(p);
        ctx.beginPath();
        for (let k = 0; k <= 160; k++) {
          const a = (k * Math.PI) / 80,
            v = p + 3 * a + phase,
            r = 0.318 + 0.075 * cos(v) + 0.019 * sin(a * 3 + phase);
          const x = r * cos(a),
            y = r * sin(a),
            z = 0.12 * sin(v) + 0.08 * cos(a * 2 + phase);
          const b = 0.61 + 0.17 * sin(phase) + tilt;
          const h = y * cos(b) - z * sin(b),
            depth = 1 + 0.48 * (z * cos(b) + y * sin(b));
          ctx.lineTo(
            (0.5 + (0.865 * x + 0.5 * h) * depth) * size,
            (0.5 + (0.865 * h - 0.5 * x) * depth) * size,
          );
        }
        ctx.stroke();
      }
      if (!quiet) draw();
    }
    function draw() {
      if (!frame && visible && !document.hidden)
        frame = requestAnimationFrame((t) => {
          if (t - last < 32) {
            frame = 0;
            draw();
          } else paint(t);
        });
    }
    const resize = new ResizeObserver(() => {
      size = Math.min(
        1050,
        Math.round(node.clientWidth * Math.min(devicePixelRatio, 1.6)),
      );
      node.width = node.height = size;
      draw();
    });
    const observer = new IntersectionObserver(([item]) => {
      visible = item.isIntersecting;
      draw();
    });
    const prefs = new MutationObserver(draw);
    prefs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-ac-reduce-motion"],
    });
    function move(e: PointerEvent) {
      mouse = (e.clientX / innerWidth - 0.5) * 0.45;
    }
    resize.observe(node);
    observer.observe(node);
    window.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", draw);
    media.addEventListener("change", draw);
    return () => {
      cancelAnimationFrame(frame);
      prefs.disconnect();
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", draw);
      media.removeEventListener("change", draw);
    };
  }, []);
  return (
    <canvas
      ref={ref}
      className="edition-orbit"
      width="640"
      height="640"
      aria-hidden="true"
    />
  );
}
