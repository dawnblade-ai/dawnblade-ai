# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 117 — CEO session_013xG9x8Jvkq79sTaGud65oN, 2026-12-14, at v8.38)

**MODEL: sonnet · EFFORT: medium · NOW: P16b — a MOCK of J45's chain and priority picture with J43's possession arrow, for the user to rule on; no code.**

**DONE (handoff 117): P16a, v8.38.** All five carried table items closed. (3) BACK on the flow screens: `ui/app.js` `holdFlow` (one history
entry off the title and the table; a back pops it and presses the screen's own `aria-label="Back"` button; a table unwinding onto our
entry is told apart by a per-page token); drills `test/ui-pager.test.js` (its `fakeRoot` now keeps several listeners per event) and
`node tools/ui-flow-drive.js --only back` (new, real `history.back()`). (4) `ui/panels.js` `cancelWord`: a soak's cancel reads "Back to
the barriers", a toll's "Back to the choice" (model `payCancel`, the hub's aria-label); drill in `test/arcane.test.js`. (5) an effect
beat's card flies to the chain only if it is on the chain/stack after the step, else fades in place (`ui/announce-view.js` `onChain`,
`stays` → `fadeOut`, `ui/director.js` announce leave); drill in `test/ui-announce.test.js`. FOUND ANSWERED, now drilled: (1) Gravy's
allies clear the pill at 375x548 (J35 in `tools/ui-drive.js --only targets` asserts no arena card crosses `[data-b="pill"]`, every
size, both engines); (2) the F8 X stays put while the menu body scrolls (the tutorial journey asserts it). Gate 5361 tests, 0 fail, 5
skipped; scenes 179/0; fairness 0; targets/tutorial/back PASS both engines. Server v8.38, livecheck ALL PASS. FLAKE seen once: WebKit
J19 at 375x548 "life 20 30px is not the largest type" (passed on rerun and on main). STILL OPEN, PRE-EXISTING (handoff 116):
`tools/ui-drive.js --only states3` fails on both engines (T5's glimpse ~50 px right of its mock, `glimpse-pitch` missing) — P17 must
fix or record it (it is part of "the drives green").

**NOW — P16b (sonnet · medium; ALPHA-TIMELINE.md :188), a mock only, no code:** one new file `docs/crescendo/mockups/table-12-chain.html`
(copy the head and `table.css` link of `table-4-attack.html` / `table-7-reaction.html`; 393x852 frame). The tester's words (inbox, `seen`):
J45 "We need a better representation of the chain, its length and the mechanic of breaking it." J43 "a big red 'possession clock' style
arrow board that points in the direction of the player who has priority … we want priority to hit the players attention every time,
maybe even a little around the whole board". Draw 2–3 variants side by side (e.g. A: a chain-link rail with numbered links and a
"chain breaks" moment; B: the priority arrow as a band across the centre; C: an edge glow on the holder's half), each captioned with
what it costs the screen at 375x548. Add the file to `docs/crescendo/mockups/index.html`'s list. Then mark J45/J43 in the handoff as
"mock ready — awaiting the user's pick" (do not `mark` them fixed). Ship = push the mock to main (no APP_VER bump: no page change;
CEO default). **THEN P17** (opus · medium): the W1 exit gate (ALPHA-TIMELINE.md "W1 EXIT BAR") incl. states3, and a real-iPhone
checklist for the user.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → **P16b** → P17 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 117: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.38** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.38. USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck, EVERY ui drive; the dir is the one `tools/page.js` names in its error): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
**WebKit in a fresh container:** `cd /opt/pw-webkit/webkit-*/minibrowser-wpe && yes | bash install-dependencies.sh` (+ `apt-get install -y libevent-2.1-7t64`).
**Gate traps:** sabotage drills anchor on exact source text (grep the anchor before repeating a line); `test/serverranked.test.js` forbids any op
named `record`/`result`/`settle`/`rate`, and the digits 1200, in referee.js; a UI class name can collide with another file's rule (J48 `.life`),
so grep the CSS first; to refresh a gate worktree, run `git reset --hard && git clean -fdq && git checkout --detach <HEAD>` BEFORE `git stash apply`;
a LOBBY_V bump moves `test/helpers/v628scenario.js`'s byte pin and needs nothing more. A one-off Node fetch to api.supabase.com needs
`NODE_USE_ENV_PROXY=1`. **Replaying a report INTO THE PAGE:** `tools/ui-drive.js` exports `launch`, `openPage`, `PLAY`; open
`play.html?hero=&foe=&seed=&first=&pace=0`, wait for `DawnUIApp.session()`, submit the report's seat-0 actions with `.submit(a)`; headless:
`require("./tools/reports.js").replay(rep, pageEnv())`. **SPX A/B:** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h` from a
worktree snapshot, `xargs -P4`; boards: `tools/board-ab.js`.

**CARRIED, NOT SCHEDULED:** grep QUEUE-ARCHIVE.md "HANDOFF 64" for the full text before touching the same code. B1 ✅ (v8.29, P12a). B2: the classic board offers its attack only. C: the J52 tag on hand cards. The pagedeal `askPitch` default; a reload loses `deckSeed`; Dash's Mechanologist-item
board field plus its A/B; re-measuring the M12 boards after a re-pin; the S/UI/H open items; the NEEDS A RULING list. **Carry tax (handoff 65):**
an item that waits 10 handoffs is either scheduled or left in the archive. This file is re-read on every tool call, so its length is a cost.
