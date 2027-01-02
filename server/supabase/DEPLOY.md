# DEPLOY — the hosted referee on Supabase

**State today (2026-11-14):** the SQL is run and the function is **deployed and live-tested** on `fokcpzplomjsraquaaid` (path B, below; record in `server/S3-DEPLOY-LOG.md`, stamp in `DEPLOYED.json`, currently v6.28). The page's server table is **open to everyone** since v6.28 (`window.SERVER_TABLE.on` is `true`, the user's decision); `?server=0` hides it on one phone (remembered), `?server=1` brings it back. After every push, `node tools/livecheck.js`.

**Project:** `https://fokcpzplomjsraquaaid.supabase.co`

## What is public and what is secret

| value | public? | where it lives |
|---|---|---|
| project URL `https://fokcpzplomjsraquaaid.supabase.co` | public | `data/site.js` (`SERVER_TABLE.url`) |
| publishable key `sb_publishable_…` | **public** by design | `data/site.js` (`SERVER_TABLE.key`) |
| **service-role / secret key** | **SECRET** | only the function's own environment (Supabase provides it) — never in a repo, a chat, a commit, an issue |
| **Supabase access token** (`sbp_…`, for path B) | **SECRET** | only the cloud environment's secure credential form — never in chat |
| a table's seat keys, channel names, claim tokens | secret per table | the `tables` row, which only the function can read |

Nothing in this repo is secret. `server/supabase/dist/` (generated) holds code and the public config only.

## What gets deployed (two generated forms of the same function)

`node tools/supabase-bundle.js` (plain Node, no install) cuts `server/supabase/dist/` — git-ignored, so it is **not on
GitHub**; run it in a checkout, or ask Claude to cut it and hand you the file.

- `dist/table.single.ts` — ONE file (about 3.5 MB), nothing to upload but itself. For the dashboard editor (path A).
- `dist/supabase/functions/table/` — the same code as a folder (`index.ts` plus straight copies of the engine files) and
  `dist/supabase/config.toml` (`verify_jwt = false`). For the CLI (path B).

The function is named exactly **`table`** (the page calls `/functions/v1/table`). It uses no `eval` and reads no files.

## Path A — dashboard only (works from a phone)

1. **Create the table.** Dashboard → project → **SQL Editor** → **New query** → paste all of
   `server/supabase/001_tables.sql` (GitHub: open the file, copy icon) → **Run**. The last result is one row,
   `ok` (the file checks itself: row-level security on and forced, no access for `anon`/`authenticated`, the
   compare-and-set function behaves). Then **Table Editor** → `tables` should show RLS enabled and **no policies**. A policy
   there means stop and ask: the row holds both seats' secrets. *(If the self-check's first insert fails with a
   row-level-security error, the editor's role does not bypass RLS; tell Claude, the deploy itself is unaffected.)*
2. **Create the function.** **Edge Functions** → **Deploy a new function** → **Via Editor** → name it `table` → select
   everything in the editor, paste `table.single.ts` → **Deploy**. *(UNVERIFIED: that the editor accepts a file this
   size from a phone. If it chokes, use path B, or ask Claude to hand you the folder.)*
3. **Turn JWT verification OFF for `table`.** Edge Functions → `table` → **Details/Settings** → the toggle named
   **Verify JWT** (the newer dashboard words it "Verify JWT with legacy secret"; UNVERIFIED label) → **off** → save.
   *Why:* the page calls the function with the publishable key in an `apikey` header, which is not a user's JWT, so a
   function that insists on a JWT turns every player away. The function authenticates a **seat** by its seat key, never a user.
4. **Secrets: normally nothing to do.** Supabase hands every function `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
   *(UNVERIFIED on projects using the newer API keys.)* If the function's **Logs** say it "has no SUPABASE_URL / service
   key", open **Edge Functions → Secrets** and add `TABLE_SERVICE_KEY` = the project's service-role (secret) key,
   pasted by you, on your device. Do not send it to anyone.
5. **Realtime: nothing to do** unless you changed defaults. Seats listen on **public** channels with unguessable names;
   the project's Realtime must allow public channels (the default; **Realtime → Settings → "Allow public access"** if
   shown). Do not switch Realtime to private-only.
6. **Check it.** Open `https://fokcpzplomjsraquaaid.supabase.co/functions/v1/table` in a browser: expect
   `{"service":"dawnblade-table","build":"v6.27 · sage-v17"}` (the build must equal the page's, shown in-game). If the
   browser says a key is needed, that is the gateway; the game itself sends it (UNVERIFIED which way the gateway asks).
7. **Switch the page on.** Tell Claude "turn the server table on": a release sets `on: true`. Then open the game, *Find an
   opponent* → *Join a server table* → *Open a server table*: a six-character code appears. If it says the service is not
   answering, read `table`'s **Logs**.

## Path B — CLI or Management API, from the cloud environment

**DONE 2026-11-14 through the Management API (no CLI), with the environment's proxy injecting the access token.** Exact calls, all VERIFIED:
`POST /v1/projects/{ref}/database/query` with body `{"query": <001_tables.sql>}` (201, last result `[{"dawnblade_tables":"ok"}]`);
`POST /v1/projects/{ref}/functions/deploy?slug=table`, multipart: a `metadata` part (`{"entrypoint_path":"index.ts","verify_jwt":false,"name":"table"}`,
type application/json) and one `file` part per file of the FOLDER variant, each with `filename=<relative path>` (`index.ts`, `src/engine/…`); 201,
status ACTIVE, `verify_jwt:false`; a redeploy to the same slug raises `version`. The 3.5 MB folder (25 files) was accepted with no size complaint.
The OpenAPI document is at `https://api.supabase.com/api/v1-json`. The notes below were the plan and are kept for a human doing it by hand.

Needs the environment's network to allow `api.supabase.com` (the Management API and the CLI both use it) and, to
install the CLI, the host(s) its npm package downloads a binary from (`github.com`, `objects.githubusercontent.com` —
UNVERIFIED which). `fokcpzplomjsraquaaid.supabase.co` already works from the sandbox. *Today `api.supabase.com` and
`supabase.com` are blocked there and nothing in this path has been run.*

1. **Allow the hosts** (the environment's network settings; Claude can propose the exact edit, you approve it).
2. **Give Claude the access token the safe way.** Create a personal access token (dashboard → account → Access Tokens), then
   let Claude open the environment's **secure credential form** for host `api.supabase.com` and paste it **there**.
   Never in chat. Revoke the token when the deploy is done.
3. Claude runs, in a checkout:
   ```sh
   node tools/supabase-bundle.js
   cd server/supabase/dist
   supabase db query --linked -f ../001_tables.sql        # or paste the SQL in the dashboard (path A step 1)
   supabase functions deploy table --project-ref fokcpzplomjsraquaaid     # config.toml already says verify_jwt = false
   ```
   (the proxy injects the token; every command is UNVERIFIED here). The Management API equivalents are
   `POST /v1/projects/fokcpzplomjsraquaaid/database/query` and `POST /v1/projects/fokcpzplomjsraquaaid/functions/deploy?slug=table`.
4. Then steps 3 (JWT off, if the CLI did not apply `config.toml`), 6 and 7 of path A.

## Every release after that (the function must match the page)

**One command (2026-11-19):** `node tools/supabase-deploy.js` cuts `dist/`, sends the Path B multipart deploy through the proxy and stamps on `ACTIVE` (`--dry-run` sends nothing). The manual steps below are what it does.

A page of another release than the function reads as "different versions of the game" on the lobby screen. So, with every release
that changes `APP_VER`, `DATA_VER`, the pool, or any engine file the function loads:

```sh
node tools/supabase-bundle.js --check     # exit 1 = STALE; it says whether the generated copy or the deployed stamp is old
node tools/supabase-bundle.js             # regenerate
# redeploy (path A step 2 or path B step 3), then record it:
node tools/supabase-bundle.js --stamp     # writes server/supabase/DEPLOYED.json — commit it
```
`--check` also fails if the stamp is older than the tree, which is how a forgotten redeploy shows up. Before the first
deploy there is no stamp; `--check` then compares the generated copy only.

## What was checked, and what was not

**VERIFIED against the real project, 2026-11-13 (publishable key only)**
- A missing function answered HTTP 404 `{"code":"NOT_FOUND",...}` with `access-control-allow-origin: *`.
- Realtime HTTP endpoint: `POST /realtime/v1/api/broadcast` needs the `apikey` header (publishable key works, 202); 250,000-byte payloads accepted, 260,000 refused (422). The function refuses to send above 240,000; the largest push in a live game was about 26 KB.
- supabase-js 2.115.0 (Node 22, `NODE_USE_ENV_PROXY=1`): a client with the publishable key joins a **public** channel with no user; a **private** channel is refused (`CHANNEL_ERROR`).
- `001_tables.sql` on PGlite: self-check `ok`.
- The generated function under Deno 2.9.6 against local stand-ins (`tools/supabase-rehearse.js`), both variants.

**VERIFIED against the deployed function, 2026-11-14** (full record: `server/S3-DEPLOY-LOG.md`)
- SQL ran on the real project: self-check `ok`; RLS on and forced, 0 policies; with the publishable key `GET`/`POST /rest/v1/tables` and `POST /rest/v1/rpc/table_put` all answer 401 (42501 permission denied).
- The function (folder variant, `verify_jwt` **false**) answers `GET /functions/v1/table` with `{"service":"dawnblade-table","build":"v6.25 · sage-v17"}` using the publishable key in `apikey` alone; CORS preflight 204 with `access-control-allow-origin: https://dawnblade-ai.github.io`, allow-headers `authorization, x-client-info, apikey, content-type`. A POST with no `apikey` at all is also answered (JWT off means the gateway asks for nothing); the function authenticates seats by key.
- **`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided on this new-API-key project:** the function reads and writes the table, so `TABLE_SERVICE_KEY` was NOT needed.
- Real games through `supabaseTransport` (real HTTP + supabase-js Realtime websocket from Node): created, joined by code, played to the end, final seat views equal the in-process referee's, shuffles verify, blindness scan clean, wrong key refused (`auth`), a mid-game reload reclaimed its seat. Numbers in the deploy log (per-request median about 190 ms, p95 about 400 ms; cold first answer 100 to 550 ms).
- **Realtime re-encodes a broadcast with its object keys sorted.** Found live: every seal over insertion-order JSON failed on arrival. Fixed: `frameMac` seals canonical (key-sorted) JSON (`sha256.js` `canon`) and `referee.replay` compares the result canonically; the rehearsal's stand-in now sorts keys too, so offline drills see it.

**STILL UNVERIFIED**
- A real browser's websocket and the page's CDN script URL for supabase-js (jsdelivr is blocked from the sandbox); dashboard labels; behaviour at the free plan's quotas.
- A real PHONE's reload against the live service (the page's own reload was driven to the end of a game, and verified, against the offline fake only; the harness's reloaded seat verifies true/true live since v6.26).
- Edge Function limits under load (only sequential two-seat games, and four at once, were run).

## Sign-in and names (S4.2, live since v6.29)

- **Anonymous sign-in is ON** (the user's decision, 2026-11-14): `PATCH /v1/projects/{ref}/config/auth` body `{"external_anonymous_users_enabled":true}`.
  The page signs in with `POST /auth/v1/signup` body `{}` and refreshes with `POST /auth/v1/token?grant_type=refresh_token` (publishable key as `apikey`).
- **SQL, in order, each safe to run twice:** `001_tables.sql`, `002_players.sql`, `003_names.sql`, `004_recovery.sql`, `005_table_cap.sql`, `006_ratings.sql`, `007_forfeit.sql`, `008_ladder.sql`, `009_seek.sql`, `010_rating_window.sql`, `011_seek_wait.sql`, `012_my_games.sql`, `013_reports.sql`, `014_seek_lean.sql`, `015_clock.sql` (`POST /v1/projects/{ref}/database/query`; each ends with one `ok` row;
  `005` ends `dawnblade_table_cap`, `006` ends `dawnblade_ratings`, `007` ends `dawnblade_forfeit`, `008` ends `dawnblade_ladder`, `009` ends `dawnblade_seek`, `010` ends `dawnblade_rating_window`, `011` ends `dawnblade_seek_wait`, `012` ends `check_012`, `013` ends `dawnblade_reports`, `014` ends `dawnblade_seek_lean`, `015` ends `dawnblade_clock`). **`014` was run on the project 2026-12-11 (`ok`; both `seek_step` forms present, no test rows left), before the v7.92 page.** **Run `014` BEFORE the v7.92 page goes live** (the page seeks lean ranked by default; an old function keeps working against 014 — its 4-argument `seek_step` now means not lean — and the v7.92 function sends `p_lean` only on a lean seek). **Rerun `014` after any rerun of `009`/`010`** (they rewrite the 4-argument `seek_step` back to one that ignores `lean`). **`013` was run on the project 2026-11-29 (`ok`; anon `GET /rest/v1/reports` and `POST /rest/v1/rpc/report_put` answer 401), before the v7.26 function** (JUDGE!! calls `report_put`; an older function answers the page's report op `bad-request`, which the page words as "could not be reached" and offers the file). **Run `012` before the function that carries a player's own games deploys** (it replaces `ladder_get`, same signature, adding `mine`; an old function keeps working against 012 because it never reads `mine`, and a new function against a project without 012 simply shows no 'your games' card). `012` is NOT run on the project yet. **Run `011` before (or any time around) the function that tells the usual wait deploys** (the function's `seek_wait_stats` call is optional: against a project without 011 the call fails and the seek answers without the line, so order does not matter for safety). `011` is safe to run twice and keeps a live project's log (its self-check sets the real rows aside and puts them back). **Run `010` on the project BEFORE the function that expects rating-windowed ranked pairing deploys** (it replaces `seek_step`; the function's calls are unchanged, so an old function still works against 010, but the window is only live once 010 is run). **`010` was run on the project 2026-11-24 (`ok`; `seek_window(0)`=100, `seek_window(200)` open; no test rows left), before the v6.84 function.** **`009` was run on the project 2026-11-24 (twice, `ok`), before the v6.80 function** (Find a match calls `seek_step` / `seek_cancel` / `seek_count`). **Run `008` BEFORE redeploying the v6.34 function** (the ladder calls `ladder_get`; without it the ladder answers `internal` and nothing else is affected). **Run `006` BEFORE redeploying the v6.32 function (ranked results call `result_record`, `me` calls `rating_get`). Run `005` BEFORE redeploying the v6.31 function:** a signed-in create calls `table_create_capped`, which must exist.
  Offline check: `PGLITE_DIR=<scratch> node tools/sql-pglite.js`.
- The function verifies a token at `/auth/v1/user`, maps it with `identity_resolve`, stores a name with `player_rename`. `TABLE_IDENTITY=off` (a function secret) switches all of it off:
  every table is then casual.

## At most 5 open tables per player (S4.4, v6.31)

- A signed-in player may CREATE at most 5 open tables (user ruling 2026-11-14). `005_table_cap.sql`'s `table_create_capped` counts and inserts in one transaction under a per-player advisory
  lock. OPEN = `row->>'creator'` is the player, `row->>'over'` is not `true`, `updated_at` within 48 hours. The referee sets `over` when a game ends or the creator closes the table
  (`{op:"close"}`). The sixth answers `table-cap` (+ `cap`, `open:[codes]`). Casual tables (no identity) have no creator and are neither counted nor refused.
- Real-Postgres race proof: `tools/sql-race.sh start|real|nolock|stop` (needs the Postgres 16 server binaries; offline).

## Ranked results and ratings (S5.1, v6.32)

- `006_ratings.sql`: `ratings` (one row per player), `results` (one row per ranked game, key = table code + creation time), `rating_get`, `result_record` (idempotent; both ratings and the result in one
  transaction under one advisory lock per player, lower id first), constants `rating_start()` = 1200, `rating_k()` = 32. service_role only. Offline: `PGLITE_DIR=<scratch> node tools/sql-pglite.js`; real race: `tools/sql-race.sh start|rate|ratenolock|stop`.
- A ranked table is a v4 row. A closed-mid-game ranked table records nothing (the forfeit clock, later).

## The forfeit clock, closing and recovery (S5.2, v6.33)

- `007_forfeit.sql`: `results.how` also allows `forfeit`; `result_record` is REPLACED (006's body, one list widened); `recovery_redeem` is REPLACED (004's body; a throwaway with a ranked footprint is kept orphaned
  instead of deleted). **Run `007` BEFORE redeploying the v6.33 function** (a forfeit or a concession-by-close calls `result_record`; without 007 a forfeit is refused by the database and healed later).
  **Re-running 004 or 006 afterwards puts the old function bodies back: run 007 again.** Offline: `PGLITE_DIR=<scratch> node tools/sql-pglite.js` (001..007 twice) and `node tools/sql-sab-007.js`.
- A ranked table is a v5 row (`clock`, `forfeit`); v4 ranked rows are still read; a v6.32 function refuses v5 (`wire`). The limit (`FORFEIT_MS`, seven and a half minutes) is in `server/referee.js`; the function needs no new secret or setting.
- A closed-mid-game ranked table is no longer free: for a started game it is the creator's concession. A ranked game nobody finishes or claims records nothing and ages out with the row (48 hours).

## The ladder (S5.3, v6.34)

- `008_ladder.sql`: two indexes (`ratings_ladder_idx` on rating, games; `results_ended_idx` on ended_at) and ONE read-only function, `ladder_get(floor, limit, recent, player)` -> one jsonb `{ladder, recent, you?}`
  (STABLE, service_role only, no id leaves it). Run it once, after 007; safe to run twice; it edits nothing from 001-007 and survives a re-run of 004/006/007. The numbers (floor 3, top 50, last 10) live in
  `server/referee.js` and are passed in: changing the rule is a redeploy of the function, not a database change. Offline: `PGLITE_DIR=<scratch> node tools/sql-pglite.js` (001..008 twice) and
  `PGLITE_DIR=<scratch> node tools/sql-sab-008.js`.
- `009_seek.sql` (S6.1, v6.80): the matchmaking queue — table `seeks` (one row per player: their waiting table, friendly or ranked, last seen, taken) and three
  service-role functions under one global advisory lock: `seek_step(player, ranked, table, ttl)`, `seek_cancel(player, ttl)`, `seek_count(ttl)`. The ttl (60 s) and
  the heartbeat (20 s) are `server/referee.js`'s SEEK_TTL / SEEK_BEAT. Offline: `tools/sql-pglite.js` (001..009) and `PGLITE_DIR=<scratch> node tools/sql-sab-009.js` (15 sabotages).
- `010_rating_window.sql`: ranked pairing by rating — `seek_window(waited s)` = 100 + 50 per whole 20 s, and `seek_step` replaced so a ranked seek only pairs with a ranked seek whose rating (006; unrated = 1200) is inside the window of the LONGER of the two waits, oldest first among those inside; the window opens fully from 180 s of the longer wait (`seek_window_open_s()`); casual unchanged. Offline: `tools/sql-pglite.js` (001..010) and `PGLITE_DIR=<scratch> node tools/sql-sab-010.js` (15 sabotages).
- `011_seek_wait.sql`: how long players usually wait — `seek_wait_log` (kind + seconds, no player, no table; RLS forced, service_role only) filled by a trigger on `seeks` when a seek is taken, pruned at 7 days; `seek_wait_stats(ranked)` -> `{n, typical}`: the median wait of the last 24 h's completed seeks of that kind, rounded up to 5 s, `typical` null under 5 seeks. The referee's `seek` answer carries `typical` on a *waiting* answer only; the page shows one line under the clock. Offline: `tools/sql-pglite.js` (001..011) and `PGLITE_DIR=<scratch> node tools/sql-sab-011.js` (15 sabotages).
- `014_seek_lean.sql`: the queue keyed by kind — `seeks.lean` (check `seeks_lean_ranked`: a lean seek is ranked), index `seeks_queue_kind_idx` (replaces `seeks_queue_idx`), `seek_step(p_player, p_ranked, p_lean, p_table, p_ttl)` (010's body; the candidate must share `lean`; a caller whose seek differs in lean drops it), and the 4-argument `seek_step` = `p_lean false`. Its self-check removes the wait-log rows it causes. Offline: `tools/sql-pglite.js` (001..014) and `PGLITE_DIR=<scratch> node tools/sql-sab-014.js` (8 sabotages).
- `015_clock.sql` (v9.24): a ranked game may end `clock` — a seat's time ran out, or LAST LIGHT ended it (higher life wins, level is a draw). `results_how_check` widened, 006's unnamed draw check replaced by `results_draw_check`, `result_record` REPLACED (007's body, one list and one line). **Re-running 006 or 007 puts the old body back: run 015 again.** Run it BEFORE the v9.24 function. Offline: `tools/sql-pglite.js`, `PGLITE_DIR=<scratch> node tools/sql-sab-015.js` (7 sabotages).
- `016_seasons.sql` (v9.84, **NOT RUN: it waits for the user's yes**): a season is a New Zealand quarter; `ratings.season`, `results.season`, the table `standings`, `season_ladder(n, floor, limit)`, and `rating_get`, `result_record`, `ladder_get`, `seek_step`
  REPLACED with the same signatures. The function deployed since v9.84 works with and without it. **Re-running 006, 012, 014 or 015 after it puts an old body back: run 016 again.** What it does and the order to wake it: `docs/MULTIPLAYER.md` 4.4.
- `017_daily.sql` (v9.95): how everybody did in the Daily Challenge — `daily` (day, a number the phone made up for that day, result, turns: nobody can be told from it), `daily_facts(day)` -> `{n, won, turns}`, `daily_put(day, key, r, turns)`
  -> the same, each key once | `{late}` (neither today nor yesterday in New Zealand) | `{busy}` (120 a minute, 50,000 a day). RLS forced, service_role only. It stands on no other file. Offline: `tools/sql-pglite.js`, `PGLITE_DIR=<scratch> node tools/sql-sab-017.js` (12 sabotages).
- `013_reports.sql`: JUDGE!! — the judge's inbox. `reports` (summary columns, the whole report in `body`, the operator's `status`/`triage`), `report_put(p_row)` -> `{id}` | `{busy}` (120 an hour) | `{full}` (5000 open), `report_mark(id, status, triage)`. RLS forced, no policies, nothing for anon. Read it with `node tools/reports.js` (list / show / replay / mark, through the Management API). Offline: `tools/sql-pglite.js` (001..013) and `PGLITE_DIR=<scratch> node tools/sql-sab-013.js` (12 sabotages).
- `012_my_games.sql`: a player's own last ranked games — replaces `ladder_get` (same signature, 008's body) and adds `mine` to the answer for a NAMED caller: up to 10 `{hero, foeHero, foe, result: won|lost|drew, how, change, at}`, newest first, read from the caller's own seat; `[]` when none; no key for a nameless or unknown caller. No new table or index (006's `results_player_0_idx` / `results_player_1_idx` serve it). Offline: `tools/sql-pglite.js` (001..012) and `PGLITE_DIR=<scratch> node tools/sql-sab-012.js` (15 sabotages).
- The request is `{op:"ladder", identity?:{token}}`: public, needs only the publishable key, never writes, never signs anyone in. Not cached (see S5-LOG). `TABLE_IDENTITY=off` still serves the list (without anyone's own line).
- After deploying: `node tools/livecheck.js` (read-only ladder rows). A ranked game is played offline, on two real pages: `tools/ui-ranked-drive.js`.

## Known limits of the casual stage (see `001_tables.sql` for the channel decision)
- Public channels: anyone who learns a seat's channel name can listen to that seat's hand and cannot be revoked; they cannot forge a frame (every push is sealed under the seat key). Private channels with sign-in are S4.
- The function is callable by anyone who knows the project URL (JWT verification is off): a stranger can open empty tables. Rows idle 48 hours are forgotten whenever a table is opened (`table_put`); real abuse limits come with sign-in.

## Rolling back
Delete nothing (tables idle 48 hours are forgotten by `table_put` itself since v6.26). Set `on: false` in a release (the page stops offering it), or undeploy the function (the page then reads "not
answering" and offers the direct table). Table rows are small and expire on their own (48 hours idle).
