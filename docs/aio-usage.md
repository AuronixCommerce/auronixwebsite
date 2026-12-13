# AIO model usage

Admin dashboard: /admin/aio/model/usage and /admin/snuzeiiii/model/usage. Both use an authenticated server API and the existing administrator 2FA check. The Snuzeiiii tab classifies Auronix website paths, not independently authenticated standalone browser requests. Developer completions retain metadata only.

Merge the Firebase rules fragment into deployed rules, preserving existing rules and ensuring no parent grants broad read/write access. The admin SDK bypasses client rules. Set a stable, random server-only AIO_LOG_ENCRYPTION_KEY in Vercel; CRON_SECRET is the fallback. Without either secret, conversation text is not retained. Never expose the secret to the client or rotate it without accepting that older content cannot be decrypted.

Conversation diagnostics are opt-in, disabled with history off, encrypted and subject to best-effort credential/email redaction. Avoid entering sensitive content. API attempt slot 1 is the primary key; slots 2–6 map to GROQ_API_KEY_1 through GROQ_API_KEY_5. Status 200 is provider acceptance, not proof of completed streaming; the request status indicates overall completion. No credential values are logged. Rate-limit and authentication errors stop key switching.

Entries older than 48 hours are excluded immediately by the API. Physical deletion is best-effort on writes, admin reads, and the existing daily maintenance cron (CRON_SECRET required), so physical deletion can be delayed until a successful cleanup. Conversation history and developer billing records are separate and are not deleted by this policy. Verify the rules and cron in production.

Run npm run typecheck and npx playwright test tests/unit/groq-gateway-recovery.spec.ts before deployment.
