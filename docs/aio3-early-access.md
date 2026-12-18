# AIO 3 early access

The `/aio/3` countdown offers password access to `/aio/3/preview`. The same streamed chat component serves the administrator workspace at `/admin/aio3/chat`. The test lab remains at `/admin/aio3`.

The preview password is never stored in browser code, logs, or plaintext repository configuration. `lib/aio/preview-password.json` contains an RSA-OAEP/SHA-256 encrypted scrypt verifier (16-byte salt, 64-byte hash), with the OAEP label `auronix-aio3-preview-v1`. Only the existing Firebase Admin runtime private key can decrypt it. Its public encryption key is available to authenticated administrators in the test lab. No private runtime credential needs to be retrieved to update the verifier.

A successful password check creates a two-hour signed HttpOnly, Secure, SameSite=Strict, host-only cookie. Its signature uses a domain-separated key derived from the runtime credential and configuration version. The grant authorizes only the AIO 3 preview endpoint. It does not authorize administrator APIs, account changes, outbound mail, saved account history, or private account records.

Password attempts retain the shared public protection: five attempts per 15-minute window. Preview chat retains 30 requests per 15-minute window. Rate-limit identity uses Vercel’s platform-set forwarded IP and does not vary with user-agent or caller-supplied Cloudflare IP headers. See https://vercel.com/docs/headers/request-headers. Origin checks, expiration, signature verification, and the public/global AI kill switches apply. The original public chat endpoint still rejects AIO 3 before the shared launch deadline. At the deadline, the dedicated AIO 3 page and preview chat become publicly available automatically.

If the Firebase Admin private key changes before launch, re-encrypt a newly generated verifier using the new public key. The preview fails closed until the configuration matches; the status endpoint reports `configured: false`. Increment the configuration version when changing the password to invalidate existing grants. Never commit a plaintext password or an unencrypted verifier.

Web research uses Snuzeiiii search-result snippets, lists the returned sources, and distinguishes those snippets from full-page browsing. Query planning is bounded and falls back to topic keywords. Streaming shows a filled dot, real search activity, and circular source icons without artificial typing delays.
