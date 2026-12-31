# AIO provider failover

AIO chat and developer completions prefer Groq. They can use Cloudflare Workers AI after a rate limit, timeout, unavailable service, rejected credential (401), or an empty answer. Requests that have already shown a token stay on the original stream. Cancellation, input errors and safety refusals stop the request. The fallback receives the same text messages, including identity, history and tool context. No speech or tool endpoints change.

## Server configuration

Keep the existing Groq and Firebase Admin settings. Set these variables on the server only.

| Variable | Value |
| --- | --- |
| CLOUDFLARE_ACCOUNT_ID | The 32-character account ID |
| CLOUDFLARE_API_TOKEN | A sensitive, account-scoped Workers AI token |
| CLOUDFLARE_AI_MODEL | @cf/openai/gpt-oss-20b |

Removing the model setting and redeploying restores the existing Groq-only path. No other Cloudflare model is accepted.

## Limits and operations

The app reserves an estimated upper bound before every fallback with an atomic Firebase transaction at `aioProviderUsage/cloudflare/<UTC day number>`. The daily limit is 9,000 estimated Neurons. Keep the path inaccessible to browser clients. The ledger contains reserved units, request count and any cooldown. A failed reservation prevents inference. Reservations remain even on stream interruption.

The ledger covers this app only. Check the Workers AI dashboard for combined account usage. Keep the account on Workers Free to enforce a provider-side hard limit. Verify the plan before promoting the preview. No deployment step changes billing.

Run `node --test tests/unit/aio-cloudflare.test.cjs` with installed dependencies. The isolated suite uses the real SDK with test responses and an in-memory transaction stand-in. Use Node 20.3 or newer. Check the actual provider and model in AIO diagnostics. Slot 0 denotes a Cloudflare request.
