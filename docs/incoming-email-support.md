# Customer email reply loop

Customer replies previously stopped at the email inbox: outgoing SMTP was configured, but the app had no incoming-mail endpoint and the connected Hostinger mailbox had no incoming webhook. Email delivery events are separate from incoming customer mail.

The implemented flow is: application/contact/support message → linked ticket and indexed outgoing Message-ID → customer replies → authenticated Hostinger webhook → read-only IMAP sync → sender/thread matching → customer turn in the same admin ticket → AIO reply only while admin is offline. Admins continue to reply through the existing ticket page while online. Every subsequent customer email repeats this flow.

## Activation

1. Retain the existing production SMTP configuration. SMTP and IMAP accept the current `SMTP_USER` + `SMTP_PASSWORD`/`SMTP_PASS` names and the existing deployment's `SMTP_EMAIL` + `SMTP_APP_PASSWORD` aliases. Explicit `IMAP_USER`, `IMAP_PASSWORD`, `IMAP_HOST` and `IMAP_PORT` override the incoming connection. Default server is `imap.hostinger.com:993` with verified TLS. No mailbox API token is required. Credential values never appear in configuration status responses.
2. Create a **paused** Hostinger webhook for `message.received` on the support mailbox, targeting `https://www.auronixcommerce.com/api/webhooks/email-inbound`.
3. Save its one-time secret as the **production-only Secret** `INBOUND_EMAIL_WEBHOOK_SECRET`. Keep it out of code, logs and client variables. Redeploy, then activate and test the webhook.
4. In **Admin → Email delivery → Incoming replies**, check the mailbox/webhook configuration, run a sync and check status. The UI reports missing setup instead of claiming incoming mail works.
5. Verify a real, disposable customer thread: submit a support request, receive its email, reply, see that message in Admin → Tickets, receive one offline AIO answer, reply again and verify a second answer. Switch admin online and verify the next email remains pending for staff. Test with an address you control; do not contact real customers for QA.

The webhook body is only a wake-up; full messages are read from the mailbox. No truncated webhook preview is fed to AIO. The first sync considers the latest 30 messages from approximately the activation time onward, then uses mailbox UID validity and a cursor. It never automatically replies to months of old mail. A daily Vercel job (`/api/cron/email-queue`) reconciles incoming mail, due queue jobs and pending offline replies. This schedule fits a daily-only environment; fast retry after a failed delivery requires a more frequent external/plan-supported scheduler. Healthy webhooks process replies immediately.

## Protections and limits

- Only replies linked by indexed Message-ID/references, an `[AX:ticket]` subject marker, or one unambiguous legacy subject for the exact sender are accepted into tickets. Unmatched mail appears in admin email events and is not sent to AIO.
- The sender must match the ticket email. Only a receiver-added authentication result from the configured trusted mail server can authorize AI. Default authentication-server suffixes are `hostinger.com` and `hostinger.io`, including Hostinger’s observed regional receiving servers. `IMAP_AUTH_SERVER_SUFFIX` can provide an explicit comma-separated allowlist for another verified receiving service. Only the first receiver-added Authentication-Results header is eligible. Unverified replies appear in the ticket for human review and cannot be auto-replied by the offline worker.
- Company mail, bounces, mailing lists, bulk messages and automatic responses cannot trigger a loop. AIO mail includes `Auto-Submitted: auto-replied` and suppresses automatic responses.
- Deterministic incoming message IDs, ticket transactions, worker leases and existing AI revision leases deduplicate retries. Human replies and online availability are checked before committing an AI answer.
- Email HTML is converted to text; quoted history is removed. HTML is never rendered into admin. Attachments are not uploaded or given to AIO: names are shown and files remain in the mailbox. Messages over 2 MB are flagged for manual mailbox review.
- Applications and billing threads retain business references. They do not grant AIO approval, credit, password, payment or account-change authority. Security/OTP emails are not copied into application threads.
- Keep `emailThreadIndex`, `emailInboundEvents` and `workerHealth` server/admin-only under database rules; they are not public collections. Their record contents are not returned by public endpoints.

Tests cover repeated reply rounds, duplicate delivery, online/offline handling, sender mismatch, automated loops, ambiguous legacy mail, source authentication, thread identity and webhook authentication. Live SMTP/IMAP and mailbox-to-ticket behavior must be checked after activation; mocked integration tests are not inbox-delivery proof.

## Safe connection diagnostics

Admin → Email delivery now separates **Check outgoing connection** from **Check incoming connection**. The incoming check only logs in to IMAP and opens INBOX read-only. It does not fetch messages, update the sync cursor, import tickets or send replies. Its last result is stored separately from the last actual sync attempt and last successful sync.

The admin-only configuration shows the selected variable names, never password values. An explicit `IMAP_PASSWORD` overrides the existing SMTP password; without it, the original `SMTP_PASSWORD` → `SMTP_PASS` → `SMTP_APP_PASSWORD` precedence remains unchanged. No credential rotation or TLS verification bypass is part of this repair.

A saved webhook secret is only configuration. Check the Hostinger webhook itself for `active` status; a paused webhook cannot deliver incoming events. Resolve the connection/sync failure before resuming a paused hook. Keep the existing secret; do not regenerate it just to retry a connection.

Safe diagnostic categories identify configuration, login rejection, DNS, TLS, network timeouts, opening INBOX, reading messages, ticket processing, database indexes and storage failures. In particular, `INBOUND_DATABASE_INDEX_REQUIRED` points to the incoming query’s index (normally `tickets.email`); merge an index with existing database rules rather than replacing or opening permissions. `INBOUND_AUTH_REJECTED` means the incoming login was rejected, while `INBOUND_CONNECTION_TIMEOUT` means the server did not respond within the connection budget.

Only fixed explanations, category codes and stages are logged or returned. Raw provider messages, commands, passwords and email bodies are excluded. An authenticated failing webhook still returns 503 with a safe code and Retry-After guidance; busy and incomplete batches are not silently acknowledged as complete. Unauthorized webhook requests cannot invoke mailbox operations. Diagnostic admin actions require the existing administrator checks.

The legacy subject lookup requires `tickets` to include `.indexOn: ["email"]`. Merge `docs/firebase/incoming-email-rules.fragment.json` into the existing database rules, preserving all existing permissions and other indexes; it is not a complete rules file. The production ERPRISE-APP index was added and a live sync succeeded on December 15, 2026.

Lease cleanup must allow Firebase to retry a transaction after an initially empty local cache. Returning `undefined` immediately for that initial null value aborts cleanup without reading the owned server lease, leaving completed syncs busy until expiry. Only the matching lease may be released; a different worker’s lease must be preserved.

Incoming ticket transactions also need to tolerate an initially empty Firebase cache. A null updater value must reach the server before making sender/duplicate decisions. A missing ticket after the server retry cannot be reported as synced. After deploying this repair, an already-advanced mailbox UID can be replayed by an administrator with the existing cursor and normal deduplication; never insert fabricated customer mail or bypass sender/authentication checks to recover a reply.
