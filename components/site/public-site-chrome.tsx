"use client";
import { Daylight } from "./daylight";
import { SectionMotion } from "./section-motion";
import { SiteTools } from "@/components/partner/site-tools";
import { SiteIntelligence } from "./site-intelligence";

import { usePathname } from "next/navigation";

import { SearchHost } from "@/components/design/search-trigger";

import { Header } from "./header";

import { Footer } from "./footer";

export function PublicSiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isPrivateArea =
    pathname === null ||
    pathname === "/support/chat" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/seller/activate") ||
    pathname.startsWith("/seller/dashboard") ||
    pathname === "/seller/deal-room" ||
    pathname === "/seller/profile" ||
    pathname === "/seller/settings" ||
    pathname.startsWith("/seller/support") ||
    pathname === "/seller/notifications";

  if (isPrivateArea) {
    return <>{children}</>;
  }

  if (pathname === "/seller/login")
    return (
      <main className="ac-shell sign-entry" data-route={pathname}>
        <Daylight path={pathname} />
        <div id="route-content">{children}</div>
      </main>
    );
  const corporate =
    pathname === "/" ||
    /^\/(about|solutions|our-process|why-work-with-us|partners|contact|company-verification|careers|supplier|become-a-supplier|marketplace-expertise|amazon-store|partnership-call|blog|guides?|whats-new|faq|privacy|terms|disclaimer|cookies?|cookie-policy|help|support|status|newsletter|seller|partner-portal|notifications)(\/|$)/.test(
      pathname,
    );
  return (
    <>
      <a className="ac-skip" href="#main-content">
        Skip to content
      </a>
      <Header />
      {pathname !== "/aio/chat" && <SectionMotion key={pathname} />}
      <SearchHost />

      <main
        data-route={pathname}
        id="main-content"
        tabIndex={-1}
        className={
          corporate ? "ac-shell parent-site" : "ac-shell platform-site"
        }
      >
        {pathname === "/" ? (
          children
        ) : (
          <>
            <Daylight path={pathname} />
            <div id="route-content">{children}</div>
          </>
        )}
        {pathname !== "/" && <SiteIntelligence />}
      </main>

      <Footer />
      <SiteTools />
    </>
  );
}
