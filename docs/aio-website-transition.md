# AIO website model transition

The shared deadline remains December 20, 2026 at 12:10 UTC / 17:10 Pakistan time (`lib/aio/launch.ts`). No scheduled deployment is needed at that time. Open pages update at the deadline and recheck on focus or visibility changes.

Before launch, `/aio/3#aio-three-chat` shows the AIO 3 conversation UI beneath a lock and countdown. The fieldset is disabled, client event handlers recheck availability, and explicit AIO 3 requests to public chat return HTTP 423 (`AIO_THREE_LOCKED`).

At launch, the AIO 3 panel unlocks in place. Popup and full-page chat model lists replace AIO One with AIO 3; a previously selected AIO One preference migrates to AIO 3. Requests normalize the selection at send time, including tabs that remained open across the deadline.

The `/aio/one/goodbye` page remains available after retirement. Its countdown becomes “AIO One · Discontinued,” and the complete conversation interface stays visible beneath a disabled overlay with a link to AIO 3. Existing turns in that mounted panel are retained; the panel still does not persist account history. Existing saved chats elsewhere are not deleted. Public requests explicitly selecting AIO One, or using the farewell experience, return HTTP 410 (`AIO_ONE_RETIRED`). These checks happen before knowledge lookup, customer-action routing, or provider work.

AIO 3 uses its own `aioThreeModel` setting, defaulting to `openai/gpt-oss-120b`, with adaptive reasoning effort (medium for everyday questions; high for complex work or detailed replies) and `openai/gpt-oss-20b` fallback. The `aioThreeMaxResponseTokens` setting defaults to 3600, bounded to 200–4000; reasoning and final text share this budget. Both settings are editable through Admin → AI settings and are separate from economy routing for other website models. Reasoning uses provider work; output is streamed without artificial character delays. Request deadlines, rate limits, capacity handling, maintenance controls, and global administrator switches continue to apply.

Developer API model contracts and entitlements are unchanged by this website transition.

Regression coverage checks the deadline, model availability, both locked and unlocked panel states, preservation of the retired UI, server rejection of unavailable modes before provider work, independent AIO 3 routing and budgets, and validation/authorization for administrator settings. Live provider capacity is not exercised by mocked tests.

Launch readiness: the dedicated AIO 3 panel defaults to professional tone. AIO 3 adds concise, precise response guidance, preserves the advanced model for everyday questions and uses deeper reasoning for demanding requests. Provider tokens stream directly without artificial typing delays. Live pre-launch public requests remain locked; do not claim a private AIO 3 provider benchmark from a public pre-launch request.

Readiness checks on December 16, 2026: production returned 423 / AIO_THREE_LOCKED before launch; current public AIO 2 completed a synthetic arithmetic question correctly with its first token at approximately 5.3 seconds from the test environment. This is an AIO 2 baseline, not an AIO 3 latency benchmark. The current maintenance controls do not block /aio/3 or /aio/chat at the configured launch timestamp. Tests cover tabs crossing the deadline and resuming from the background. Provider capacity and account quotas at launch remain external dependencies.
