'use client';

import {
  usePathname,
} from 'next/navigation';

import { WebsiteFeedback } from '@/components/partner/website-feedback';
import { AIChatLauncher } from '@/components/site/ai-chat-launcher';
import { SelectionActions } from '@/components/site/selection-actions';

import {
  SiteAnnouncementPopup,
} from '@/components/site/site-announcement-popup';

import {
  PublicSiteChrome,
} from '@/components/site/public-site-chrome';
import { DesktopPointer } from './desktop-pointer';

export function PublicRuntime({
  children,
}: {
  children:
    React.ReactNode;
}) {
  const pathname =
    usePathname();

  /*
   * ADMIN IS COMPLETELY OUTSIDE
   * THE PUBLIC EXPERIENCE.
   */
  if (
    pathname === '/ui-preview' || pathname === '/admin' ||
    pathname.startsWith(
      '/admin/'
    )
  ) {
    return (
      <>
        {children}

      </>
    );
  }

  /*
   * Maintenance page also gets a
   * clean standalone presentation.
   * Its own page renders AIChat.
   */
  if (
    pathname === '/aio/3/preview' || pathname === '/aio/3/preview' || pathname === '/aio/chat' || pathname ===
    '/maintenance'
  ) {
    return (
      <>
        {children}
        <DesktopPointer />
        {pathname === '/aio/chat' && <WebsiteFeedback />}
      </>
    );
  }

  return (
    <>
      <DesktopPointer />
      <PublicSiteChrome>
        {children}
      </PublicSiteChrome>

      <SiteAnnouncementPopup />
      {pathname === '/support/chat' && <WebsiteFeedback />}

      {pathname !== '/support/chat' && !pathname.startsWith('/seller/') && (
        <>
          <SelectionActions />
          <AIChatLauncher />
        </>
      )}
    </>
  );
}

export default PublicRuntime;
