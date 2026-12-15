# Kesar Lane showcase — preview handoff

This change features Auronix Commerce LLC’s Pakistan-facing retail brand on the existing homepage and adds `/projects/kesar-lane`. It retains the shared Auronix header, footer, announcements and all existing homepage sections. The homepage insertion follows the introduction and Snuzeiiii announcement, before the Amazon/business sections.

Kesar Lane appears in the existing Company menu and commerce footer group. The mobile menu consumes the same navigation registry, and site search discovers the same public page entry. The new route is registered with the existing background-scene lookup and sitemap. It has an absolute title, unique description, canonical URL and a 1200×630 social card built from the approved wordmark and product photo. No review/rating schema is added.

## Assets and published information

Sources checked December 15, 2026:

- Store: https://kesarlane.myshopify.com/
- Product: https://kesarlane.myshopify.com/products/46-piece-repair-toolkit — live; the feature links to this page without copying its price, inventory, ratings or offers.
- Artwork: `/cdn/shop/files/Kesar-Lane-Homepage-Banner.jpg?v=3983811370735904683` on the store.
- Product photography: `/cdn/shop/files/kesar-toolkit-01.jpg?v=1797281404`, downloaded at 640 pixels and its native 1254-pixel maximum.
- Wordmark: an actual crop of the live homepage wordmark; no replacement logo was designed. A standalone vector wordmark was not available in the repository/store asset markup.
- Walkthrough: actual desktop homepage and product-gallery captures plus the public product-page COD button. Crops exclude customer details, order references, prices, ratings, sales counts and promotions. There is no simulated checkout or invented mobile screenshot.
- Returns: https://kesarlane.myshopify.com/policies/refund-policy confirms return requests within 30 days of receipt, with contact required before sending an item back.
- Shipping and terms-of-service policy URLs returned 404. Delivery/payment links therefore go to the live store’s `#kesarlane-faq`; no delivery windows or shipping-charge promises are repeated here.

## Verification

- TypeScript check passed.
- Production build passed, including the social-image route.
- All 313 existing and relevant CJS tests passed, including new showcase/navigation/metadata/commercial-copy checks and the existing page-route/scene coverage checks.
- Scoped ESLint passed with no new errors; the existing homepage image warning remains.
- Full `npm run lint` was run and remains blocked by two pre-existing `next/no-html-link-for-pages` errors in `app/go/[token]/page.tsx:435` and `app/newsletter/confirm/page.tsx:16`. These files were kept outside this task’s scope.
- Desktop browser: homepage → brand page via keyboard Enter, external store handoff into a new tab, Company menu entry and Escape focus return, section anchors, exact title and canonical, and generated 1200×630 social image verified.
- Both themes: selected story/shopping body and link contrast measured at 7.12:1 or higher in light mode and 9.45:1 or higher in dark mode. The warm hero/walkthrough panels intentionally retain the brand palette in both themes.
- Responsive CSS includes stacked layouts at 760px, a further narrow-screen adjustment at 380px, wrapping CTAs, a single-column walkthrough/shopping layout and reduced-motion overrides. The available cloud browser did not expose viewport/device resizing, so no mobile browser or touch-device pass is claimed. Mobile visual/menu QA remains an explicit review item.
- No Shopify, checkout, AIO, authentication, API secrets or unrelated homepage sections were changed.

## Review and release

Use the feature-branch preview to approve the design and mobile behaviour before merging. This branch must not be merged or promoted to production until the user explicitly approves the preview. Desktop screenshots are in `docs/previews/kesar-lane/`.
