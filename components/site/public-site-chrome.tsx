'use client';
import { SiteTools } from '@/components/partner/site-tools';
import { SiteIntelligence } from './site-intelligence';

import {
  usePathname,
} from 'next/navigation';

import { SearchHost } from '@/components/design/search-trigger';
import { AioLaunchStrip } from './aio-launch';
import {
  Header,
} from './header';

import {
  Footer,
} from './footer';

export function PublicSiteChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname =
    usePathname();

  const isPrivateArea =
    pathname === null ||
    pathname === '/support/chat' ||
    pathname.startsWith(
      '/admin'
    ) ||
    pathname.startsWith(
      '/api'
    ) ||
    pathname.startsWith(
      '/auth'
    ) ||
    pathname.startsWith('/seller/activate') ||
    pathname === '/seller/login' ||
    pathname.startsWith('/seller/dashboard') ||
    pathname === '/seller/deal-room' ||
    pathname === '/seller/profile' ||
    pathname === '/seller/settings' ||
    pathname.startsWith('/seller/support') ||
    pathname === '/seller/notifications';

  if (
    isPrivateArea
  ) {
    return (
      <>
        {children}
      </>
    );
  }

  const commerce = !/^\/(aio|snuzeiiii|seller|account|partner-portal|support|projects)(\/|$)/.test(pathname);
  return (
    <>
      <a className="ac-skip" href="#main-content">Skip to content</a>
      <Header />
      <SearchHost />

      <main id="main-content" tabIndex={-1} className={commerce ? "ac-shell commerce-shell" : "ac-shell"}>
        {!commerce && <><AioLaunchStrip /><SiteIntelligence /></>}
        {children}
        {commerce && pathname !== '/' && <SiteIntelligence />}
      </main>

      <Footer />
      <SiteTools />
    </>
  );
}
