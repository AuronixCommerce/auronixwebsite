# Follow-up production review fixes

Reviewed base: `1100c9da22124e0154556ca86742838af942bb79`.
Date: 13 December 2026 (Asia/Karachi).

## Changes

- Search uses one shared privacy guard in the browser and server. Bare `sk-` and `sk-proj-` keys, existing underscore key formats, bearer tokens, JWT-shaped values, email addresses and credential labels stay out of AI matching. The search-to-chat action also refuses these queries. This is a best-effort safeguard, not a guarantee that arbitrary private prose can be detected.
- A provider request has one 45-second budget shared by credential recovery, model fallback, headers and streamed content. A stalled stream is cancelled instead of waiting indefinitely. Public chat supplies its absolute 52-second deadline across its retry rounds; optional AI title generation is bounded by the request's 55-second mark. Existing administrator response-token limits are unchanged.
- Parent cancellation propagates to the provider, and partial replies never trigger another model. Rate-limit and authentication responses still do not trigger credential switching.
- Partner-directory failure evidence is required context before ranked sources. It survives the retrieval count limit and context budget, so AIO knows when it cannot verify a current listing. Required records still pass through visibility checks.
- Dedicated scene mappings cover the farewell page and both new usage dashboards. These routes no longer fall back to the homepage scene.
- Public AIO 3 knowledge now uses the shared release date instead of the obsolete statement that no launch date was confirmed. Website-mode tests exercise both sides of the launch boundary.
- AI title tests explicitly enable optional AI naming. Separate tests verify that default local naming makes no inference request, expired title budgets remain local, and manual names/deletions remain protected during a pending AI title request.

## Validation

| Check | Result |
| --- | --- |
| Application tests, including new privacy/deadline regressions | 305 passed; 0 failed; 0 cancelled |
| Pure gateway and memory checks | 13 passed; no browser launched |
| TypeScript | Passed |
| Optimized Next.js build | Passed; 177 static pages generated |
| Patch whitespace validation | Passed |

The timeout tests cover a slow first model leaving only five seconds for fallback, a stalled upstream stream, expired requests that must not start inference, and live reply cancellation. Search tests use synthetic credentials only and check both automatic and forced matching. The real account, payment, email-delivery, device and capacity acceptance work from the earlier production audit remains separate.

## Publication

The reviewed base and the two preceding logo/animation commits were rejected by Vercel with `build-rate-limit`. These code fixes require a successful new deployment before they affect the public website. A successful local build does not establish that they are live, and another source push does not remove the hosting quota.
