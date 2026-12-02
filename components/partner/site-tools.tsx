"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { WebsiteFeedback } from "./website-feedback";
export function trackInsight(
  event: string,
  metadata: Record<string, string> = {},
) {
  if (typeof window === "undefined" || !window.__AURONIX_CONSENT__?.analytics)
    return;
  try {
    let session = sessionStorage.getItem("auronix-insight-session");
    if (!session) {
      session = crypto.randomUUID();
      sessionStorage.setItem("auronix-insight-session", session);
    }
    void fetch("/api/insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event,
        session,
        path: location.pathname,
        ...metadata,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
export function SiteTools() {
  const pathname = usePathname();
  useEffect(() => {
    if (!["/supplier", "/become-a-supplier"].includes(pathname || "")) return;
    const sent = new Set<string>();
    const listener = (event: Event) => {
      const target = event.target as HTMLElement;
      if (
        !target.closest("form") ||
        target.closest(".op-access,.op-feedback,.op-draft")
      )
        return;
      if (!sent.has("start")) {
        trackInsight("supplier_start");
        sent.add("start");
      }
      const label =
        target.getAttribute("aria-label") ||
        target.closest("label")?.textContent ||
        (target.id
          ? document.querySelector(`label[for="${CSS.escape(target.id)}"]`)
              ?.textContent
          : "") ||
        "";
      const section = /brand|pric|quantity|lead|incoterm|commercial/i.test(
        label,
      )
        ? "commercial"
        : /catalog|authorization|file/i.test(label)
          ? "documents"
          : /country|website|distribution|years/i.test(label)
            ? "business"
            : /consent|agree|submit/i.test(label)
              ? "review"
              : "company";
      if (!sent.has(section)) {
        trackInsight("supplier_section", { section });
        sent.add(section);
      }
    };
    document.addEventListener("change", listener);
    return () => document.removeEventListener("change", listener);
  }, [pathname]);
  return <WebsiteFeedback />;
}
