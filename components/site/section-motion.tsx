"use client";

import { useEffect } from "react";

const sections = [
  ".dispatch-facts article",
  ".chapter-diagram",
  "#route-content .ac-journey-story",
  "#route-content .ac-section-heading + .grid > div",
  "#route-content .dev-section-title",
  "#route-content .aio-model-cards article",
  "#route-content .sn-section-heading",
  "#route-content .amazon-section-title",
  ".ax-section-heading",
  ".ax-capability",
  ".parent-directory-heading",
  ".parent-tabs",
  ".ax-approach li",
  ".spatial-story-card",
  ".ax-principles article",
  ".ax-cta>div",
  ".ac-section-heading",
  ".ac-solution",
  ".ac-stagger>div",
  ".ac-final-cta>div",
  ".ac-support-choices>a",
  ".amazon-journey article",
  ".dev-benefits>article",
  ".op-guide-grid>a",
  ".site-footer-group",
  ".site-footer-newsletter",
].join(",");

// A single entrance per section. Content remains visible on script failure,
// navigation to an anchor or a change in the device motion preference.
export function SectionMotion() {
  useEffect(() => {
    const root = document.getElementById("main-content");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || !("IntersectionObserver" in window) || reduced.matches) return;
    const seen = new WeakSet<Element>();
    const flights = new Set<Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        let slot = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          observer.unobserve(el);
          if (
            reduced.matches ||
            document.documentElement.dataset.acReduceMotion === "true" ||
            el.matches(":focus-within") ||
            !el.animate
          )
            continue;
          const step = slot++ % 4;
          const flight = el.animate(
            [
              { opacity: 0.22, translate: "0 26px" },
              { opacity: 1, translate: "0 0" },
            ],
            {
              duration: 630,
              easing: "cubic-bezier(.18,.79,.14,1)",
              delay: step * 68,
              fill: "backwards",
            },
          );
          flights.add(flight);
          flight.onfinish = () => flights.delete(flight);
          flight.oncancel = () => flights.delete(flight);
        }
      },
      { rootMargin: "0px 0px -3% 0px" },
    );
    function register(el: Element) {
      if (seen.has(el)) return;
      seen.add(el);
      observer.observe(el);
    }
    function scan(node: Element) {
      if (node.matches(sections)) register(node);
      node.querySelectorAll(sections).forEach(register);
    }
    scan(root);
    document.querySelectorAll("footer.site-footer").forEach(scan);
    const observerUpdates = new MutationObserver((changes) => {
      for (const change of changes)
        change.addedNodes.forEach((node) => {
          if (
            node instanceof HTMLElement &&
            !node.closest(
              '.aio-window, .spatial-viewport, form, [role="dialog"]',
            )
          )
            scan(node);
        });
    });
    observerUpdates.observe(root, { childList: true, subtree: true });
    const stop = () => flights.forEach((a) => a.cancel());
    reduced.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      observerUpdates.disconnect();
      stop();
      reduced.removeEventListener("change", stop);
    };
  }, []);
  return null;
}
