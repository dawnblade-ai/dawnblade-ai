# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 136 — CEO session_013xG9xBXNCnRvtXNKVWufEF, 2026-12-18, at v8.52)

**MODEL: sonnet · EFFORT: medium · NOW: R0 = P19e, the NEWBIE look-back + Gemini's verified UI fixes (UI only; a release, v8.53).**

**THE PLAN is ALPHA-TIMELINE.md PART 7** (the lens week: R0–R11, the learning loop). The final sprint of W1 left nothing (its branch
was never pushed); P19e is redone here. **NEW, EVERY RELAY (user 2026-12-18):** the final report ends with ONE fenced Gemini block —
`PROMPT-GEMINI.md`'s STANDING part + its ROUND part filled in (lens per PART 7's table, the live version, what changed for a player,
2–4 things to try). Verify every `[GEMINI …]` report against the code before acting; a false claim goes into its KNOWN NON-BUGS.
**GEMINI:** round 1 (v8.52, desktop, J59+J60): 2 reports, 1 bug verified (the Rules sheet), 3 small real items, 1 unconfirmed, 2 not ours.

**THE USER (2026-12-16):** no option sheets: decide, mark "CEO default", list under "Decided for you" in `docs/TESTER-JOB-AID.md`
(main). EVERY thread that ships something only a real phone can check ADDS ONE PLAIN LINE to its "Try these" table.
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since P19d: PILOT-2, -3, -4 (3) → **R0 (look-back)** → R1 …
**PUSH AT EVERY GREEN MILESTONE** to your session branch (PART 6): a limit cut must lose one milestone, never the step.

**R0 plan (sonnet · medium), in this order; each fix guarded in a drive (box measures, not screenshots):**
1. **The Rules sheet's raw tokens (J59, verified):** `ui/flow.js:446` prints `${r.t}` bare. Wrap it like `ui/hero.js:146`:
   `<${root.DawnUIPanels.Glyphs} s=${r.t}/>` (guard: plain text if `DawnUIPanels` is absent). Drive: open the Rules sheet, assert no
   `{` in `[data-b="rules-list"]`'s text and a glyph per `{d}` row (20 rows of `data/crkw.js` carry tokens: `grep -c '{[pdrh]}' data/crkw.js`).
2. **A quick tap on a hold button says "Hold" (newbie lens; J59 §3):** `ui/channel.js` `click` (:73) ignores a pointer click on a
   charged button. On a pointer click that did not fire, flash a short hint on the button (a class + CSS, e.g. the label briefly reads
   "Hold"), and give the button `aria-label`/`title` "Hold to <label>". Keep the J42 swallow (:36–42) intact: a lift after a fire
   must still be eaten (its drill must stay green).
3. **Enter/Space on a hold button (J60, unconfirmed):** in a drive, focus `[data-b="primary"]` and `page.keyboard.press("Enter")`;
   assert the action fired. If it fires, add the answer to PROMPT-GEMINI.md KNOWN NON-BUGS; if not, fix `click` (:76).
4. **The reorder chevrons (J60 §4):** `ui/table.css:227` `.ordb` centres `‹ ›` by line-height in the display font. Centre the glyph
   box (`display:grid;place-items:center;padding:0;line-height:1`, or the sprite's chevron); drive: the glyph's box centre within 2 px
   of the button's.
5. **The primary's focus ring (J60 §2):** a `:focus-visible` outline that reads on the cream pill (grep the CSS for `focus-visible` first).
6. **The newbie look-back:** REVIEW-7's recipe (`docs/crescendo/REVIEW-7.md` :1–10), `tools/ui-drive.js --shots <dir> --art`
   (`--only t1`, `states4`, `play`, `playrx`, ONE AT A TIME in the background), `tools/ui-flow-drive.js`, 375x548 · 393x852, Chromium.
   The lens: a player who has never played FaB, from a private tab — title → Tutorial → first card lands. Write
   `docs/crescendo/REVIEW-8.md` (ranked, each with its box measure); fix the top items that stand alone; job-aid lines for phone-only checks.
7. Ship (APP_VER 8.53, CHANGELOG, server deploy, livecheck). Report ends with the Gemini block: LENS = NEWBIE, try the Rules sheet
   (title → Menu → Rules), a quick tap then a hold on a play button, the reorder arrows, the first Tutorial turn.
**THEN S1 (sonnet · medium): the repo diet + `tools/weight.js`** (PART 7 SLIM TRACK; R0 and S1 share a model, so a thread that ships R0 early takes S1). **AFTER S1, R1 = PILOT-5 (opus · high, an AI policy A/B):** Bravo's starved turns. Probe first (PILOT-3's recipe in LESSONS.md: an
`observe` over `S.play(g, 4000, {observe})`, both seatings, record hand + blocks at each `starved` end of turn — `tools/matchups.js`
~:155 splits it). Likely family: a multi-card block that leaves a dead hand — `engine/sparring.js` `liveWithout` (:1532) judges ONE
removal; the SPXLIVEKEEP pick is at :668-690. Fix = judge the block on the hand it LEAVES, seat-gated as `seatGate` (:235); A/B per CLAUDE.md.
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`.
**W1 bar still NOT MET:** CR ch. 8 ✅ · 19 PILOT verdicts at v8.52 (`grep -c "— PILOT" MATCHUPS.md`) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main). CEO default: the polish loop runs until the bar is met or the user says "go multiplayer".

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P19d ✅ (v8.51) → PILOT-2 ✅ (v8.52) → PILOT-3 ✅ (no release) → PILOT-4 ✅ (no release; PILOT 22 -> 19) → W1's last sprint (P19e, max-effort swarm: cut, nothing pushed) → **R0 P19e** → S1 repo diet + weight tool → R1 PILOT-5 → R2 PILOT-6 → R3 PILOT-7 → S2 cache (service worker) → R4 P19f (critic) → R5 PILOT-8 → S3 load on demand → R6 P20 desktop → R7 PILOT-9 → R8 P19g (regular) → S4 pool diet → S5 database census + sweep → S6 hosting-ready → R9 scenes → R10 P17b → R11 tutorial gaps.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.
· desktop: a hover zoom on hand cards and keyboard play (Gemini J59; R6) · the Gemini lens as a scheduled nightly once its hit rate holds.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 136: none new; J59 J60 = Gemini round 1, `seen`, in R0). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21, J59 J60 (mark `fixed` when R0 ships).
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.52** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.52. USER RULINGS: `docs/ALPHA.md` §1.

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
