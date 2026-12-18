# Social Arcade Floor acceptance

The floor offers sharing only on loopback with a signed-in, non-anonymous account. Consent is per visit. The SQL gate starts closed. Use only an isolated Supabase project with synthetic users, the existing account and wearable migrations, and the staged floor migration. Point the local header client at that isolated project before enabling the single row in `floor_private.settings`. Never enable the production project for this test.

The private inbox is scoped to an authenticated account and random tab. Only `arcade_floor` publishes. One active tab per account is allowed. A second tab stays solo. A missing username or a full room (eight accounts) also leaves the player solo. Each peer receives only a temporary handle, username, supported avatar, owned equipped wearables and pose. Blocks are persistent and bidirectional for this floor. There is no public profile.

Changed poses are sampled at 200 ms with one outstanding movement request. The server checks bounds, direction and a 150 ms minimum interval. Stationary clients reconcile every seven seconds. Leave is best effort. After a lost connection the server excludes leases at 20 seconds and the next join deletes expired rows. An idle room can retain expired rows until then. A fresh snapshot removes stale peers on the next reconciliation.

## Local checks

Run `node tests/arcade-floor-social.cjs` from the root with Playwright and @electric-sql/pglite (tested with 0.6.3) available on NODE_PATH. Set RETRO_TEST_CHROMIUM if necessary. The fixture runs migration SQL in embedded PostgreSQL with synthetic auth roles, simplified tables and a simulated broadcast queue. Browser requests outside the fixture are blocked.

## Before activation

- Verify real Auth, PostgREST and private Realtime with two accounts, an anonymous client and a guest. Test cross-inbox reads, direct broadcasts, expired JWTs, sign-out, dropped connections, duplicate tabs and blocking in both directions. Confirm Realtime authorization, grants, replay and retention settings prevent bypasses. Check movement fanout against remaining free-tier quotas.
- On Android at 320 and 390 CSS pixels, check default privacy, tap movement around furniture, keyboard focus, cabinet launch, two-way avatars, equipment, online count and block controls. Switch networks, background the browser, sign out and rejoin.
- Establish age safeguards, reporting, moderation, block management, retention and owner acceptance before any production change. A later reviewed release must change the loopback gate, enable the backend separately and update the hub release version.
