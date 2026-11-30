# CRESCENDO — the release UI (handoff: START HERE)

*(Rewritten by each CRESCENDO session. Keep it under ~80 lines; history goes in the session log at the bottom.)*

**What this is.** The user's "last hurrah" (2026-11-27): a NEW graphical framework for the release version, designed
first in great detail by a design team, then built by a development team, "sparing no expense". Read `BRIEF.md`
first (the user's words, the Melee bar, the phone truth, the constraints). It supersedes the LOOK of the classic
board and of Table Talk; it keeps Table Talk's vision (`docs/TABLE-TALK.md` §0–§10). The user said: walk step by
step, keep the CEO's context lean, use teams of Sonnet workers (one for design, one for development).

## The design (done in session 1 — the "should")

| file | what it fixes | owner |
|---|---|---|
| `BRIEF.md` | the mission, binding for every worker | CEO |
| `DESIGN-SYSTEM.md` + `tokens.css` | the visual language in px at 393×660: mood ("armory after closing, one lamp left on"), slate felt, jade (you) / orchid (them), type, THE CARD OBJECT at every size/state, the bout, icons, buttons, band heights at 375/393/430 | art director |
| `MOTION.md` | every event's choreography in ms, the `--m-*` tokens (merged into tokens.css), hit-stop, pace and fairness, WebAudio sound recipes | motion director |
| `SCREENS-TABLE.md` + `mockups/table-*.html` | every table state, element boxes, taps, manners | table designer |
| `SCREENS-FLOW.md` + `mockups/flow-*.html` + `mockups/index.html` | title → how to play → hero → sit down → prompt sheets → pad → result → menu; the gallery | flow designer |
| `MAT.md` (CEO, 2026-11-29, rev 2) → `SCREENS-MAT.md` + `mockups/mat-*.html` (team A) | the user's swipe system as the WC stream shows a table: YOUR board is the left page, THEIRS the right, the table (unchanged) in the middle; each board in the classic FaB layout turned toward its owner, cards lying sideways; hero card and piles inspectable | CEO → team A |
| `mockups/style-tile.html`, `mockups/motion-lab.html` | the language and the motion, live | design team |
| `mockups/stage.js` | the phone contract in miniature: one `--vh` from visualViewport, `data-band`, a phone frame on desktop (`?w=375&h=548`) | CEO |
| `mockups/shots/*.jpg` | 393×660 shots of every mockup (2x) | design team |

**On the phone:** `https://dawnblade-ai.github.io/dawnblade-ai/docs/crescendo/mockups/` (the gallery) and
`…/docs/crescendo/probe.html` (shows the phone's REAL viewport, safe areas, fonts, fps, tap latency — ask the user
for a screenshot of it; it calibrates everything).

## The foundation (development scout, session 1) — `FRAMEWORK.md`, `PHONE.md`

Why the phone fights back (evidence in FRAMEWORK.md §1): every drive ran Chromium at 393×852 while Safari shows
≈393×660, and nothing has ever run on WebKit; heights trust `100vh` + JS measurements; **in-browser Babel compiles
≈610k chars on every load: first paint 3.9 s at 1x and 17.5 s at 4x CPU throttle; precompiled it is 0.24 s / 0.75 s**
(Babel ≈ 93% of load); no unit system, 107 rules at ≤ 11 px; touch left to browser defaults.

**CEO decisions (session 1):**
1. **The new shell is a second page, `play.html` + `ui/*.js`, Preact 10 + `htm` tagged templates — no Babel at
   all** (FRAMEWORK.md §4). It reads the engine only through namespaced exports (view, legal, prompts, announce,
   local, servertable) — nothing new in `engine/`, so sync/wire drills are untouched; a new `test/ui-sync.test.js`
   guards play.html's load order and the no-mirror rule. play.html IS the default since v7.27 (index.html redirects a plain visit before Babel runs).
2. **Layout:** FRAMEWORK.md §4.3 — one unit `--u = min(100vw/393, var(--vh)/620)` so DESIGN-SYSTEM's px at 393 map
   1:1 (the SE then scales to ≈0.88, matching the art director's SE values); `--vh` from visualViewport in ONE place;
   the stage is fixed, never scrolls, pads the safe areas once; bands compact/regular/tall change only what the
   design says. Tap targets `max(44px, …)`, type `max(11px, …)`.
3. **Motion:** one director (`ui/director.js`) owns every Web Animation; transform/opacity only; MOTION.md's tokens.
4. Libraries from CDN at an exact version (today's rule) UNLESS the user rules to vendor (Q below).

## Built (sessions 2–3) — `play.html` + `ui/`, LIVE since v7.21 beside the classic page (still the default)

| file | job |
|---|---|
| `ui/boot.js` · `ui/data.js` | the stage, `--vh`, bands · GENERATED from index.html's data block (`node tools/ui-data.js --check`) |
| `ui/session.js` · `ui/worker/ai.js` | ONE adapter `{state, legal, submit, onStep}`: local AI, the Dummy (`?foe=dummy`), server table, two phones (`openNetworked`), rematch, the roll/throw seam, `modes()` · Sharp's search in a Worker (main-thread fallback wherever one is refused, e.g. Chrome file://) |
| `ui/table.*` `layout.js` `card.js` `pad.js` | the table T1–T10 (two-faced medallion, HIT FOR / NO HIT from the engine's `pend.total` + `rxPumpTotal` − `sparring.wallNow`) |
| `ui/director.js` `audio.js` · `sheets.*` `panels.js` · `announce-view.*` | every animation (MOTION beats, exact end poses) and WebAudio · prompt sheets (F5), inspect, menu · the announcer's slab + glimpse |
| `ui/circuit.js` · `circuit-view.js` `circuit-play.js` `circuit.css` | THE CIRCUIT (v7.22, `SCREENS-CIRCUIT.md`): the local store and rules P1–P10 (`test/ui-circuit.test.js`) · C1–C4 record/heroes/games/ladder · C5 plate, C6 home, C7 road, C8 daily |
| `ui/mat.*` · the pager in `ui/table.js` | THE MAT PAGES (v7.25, `MAT.md` rev 2, `SCREENS-MAT.md`): YOUR BOARD \| THE TABLE \| THEIR BOARD under a fixed bout; each board the stream's 3×7 half, cards sideways; the hero and every pile inspectable (`Pile` in `panels.js`); every mat rule scoped under `.mat-page` / `.pilelayer` (the menu shares `.mn .mh .mb`) |
| `ui/flow.*` `app.js` | F1–F9 and the router: every table the session can seat is lit; THE ROLL (die) locally, THE THROW networked; Learn the rules (CR keyword rows from `data/crkw.js`) |

**Drives** (deps: `PAGE_DEPS=<scratch>/pagedeps NODE_PATH=/opt/node-tools/node_modules`, see each header; WebKit at
`/opt/pw-webkit`, installed by the environment's setup script): `tools/ui-drive.js` (table box-match vs the mockups,
both engines × 4 viewports, play drives, 4x-CPU frames; `--art --shots DIR`), `tools/ui-flow-drive.js`,
`tools/ui-circuit-drive.js` (C1–C9 and the daily/road flows, both engines), `tools/ui-chaos.js` (random taps through whole games, every hero; `--coach 1` makes the player win). Drills: `test/ui-*.test.js`.
The design review with real art (20 items, most fixed) was a scratch file; its open items are below.

## Next (in order)

0. **THE MAT PAGES SHIPPED in v7.25** (`MAT.md` rev 2). Open: the user has not yet seen them; their words were "swipe
   left to see the left side" and the build reads that as a natural pager (drag right brings your board in from the
   left; ← and the left portrait do the same) — `PAGES` is one constant if they meant otherwise. Their arsenal is
   always a back (a default); the hero cell on the Dummy's side is its name. REVIEW-3 (item 3) covers the mats too.
1. **The real iPhone** on `…/play.html` (the user): the v7.24 table (tall band's two-row boards at Add-to-Home-Screen
   size), frame time, safe areas, fonts, sound, the Worker, file://. Everything so far is Chromium + WebKit headless.
2. **Make play.html the default — the user's call** (they lean yes). The parity scout (v7.24) found what only the
   classic page reaches; **v7.26 ported REJOIN** (`SCREENS-REJOIN.md`: a reload at a server table offers "Back to your table";
   a dropped link is said; a room guest can dial again; a room page reload is NOT covered — a room keeps no key) **and the
   hero sheet** (`SCREENS-HERO.md`, `ui/hero.js`: tap a hero on a mat page; F3's peek does not open it yet — that needs a
   flow-3 mockup change first). Still classic-only: the judge's third-device table (hub), Trophies, the Judge's quiz, a
   general rename. **v7.27 flipped the default** (Q17): those four live only at `index.html?ui=classic` now, unlinked from play.html.
3. **REVIEW-3 DONE (`REVIEW-3.md`)**: both engines, real art, stills and (Chromium) motion; 12 items, 2 fixed (the 320 wide table; a drag
   that starts on the announcer's scrim now turns the page, a tap still skips), 10 open and assigned inside it. WebKit motion was not seen by eye (headless
   screenshots take ~2 s): film the real phone.
4. Open UI: C4's per-player form strip needs a server field (the ladder rows carry no recent games per player) · a
   two-phone rematch protocol · the gear loadout (F4's live "Deck" button meanwhile) · `tools/ui-drive.js` whole exceeds a 10-minute foreground call: run it in the background or by
   `--only` section (the T1 flake is fixed: `settle` waits for the announcer's queue) · 320x568 is not a drive viewport (REVIEW-3 #1).
5. Engine: the simultaneous KO (CR 4.5.4a, a draw) — unreachable in today's pool (no card text hits both heroes); it
   needs the engine, the referee, a SQL migration (006's `(how = 'stalemate') = (winner is null)`) and the clients'
   validators together. The AI tick's worst is ~400 ms at 4x (Sharp bound; off the main thread in the Worker). The AI
   (H): the coach loses slow attrition games to the Dummy.
Use Sonnet workers per the user (one team per file set; each designs its mockup, then builds); give each the files it
owns and a ≤250-word report. Read every report's "workaround" and "exempted" lines: v7.24's builders overlaid one file's
text from another's CSS and exempted HIT FOR from "life is the largest type" — both reverted at merge. Run release gates
in a clean `git worktree` of the release commit.

## Questions for the user (defaults standing until answered)

Q1 Seat colours jade (you) / orchid (them) — default yes. Q2 Menu and pad live in the hub, not the bout — default yes.
Q3 A bone-white primary button (replaces purple/green) — default yes. Q4 Sound on at half volume by default, or off
until turned on — default on at 0.5. Q5 The result word: "DAWNBREAK" with a blade-of-light sweep — default yes.
Q6 Vendor the 13 KB Preact+htm file and self-host fonts (works offline/file://; amends CLAUDE.md's CDN rule) —
default no (CDN pinned). Q7 Allow the two Playwright download hosts for WebKit drives — asked at the next start.
Q8 (standing) Add to Home Screen stays decision C.
Q9 Mat cards 44×61 (8 equal columns per half: weapon, 4 gear, graveyard, deck, arsenal — the design system's 56×78
cannot fit 8 zones), or drop weapon/equipment as full-lane cards — default 44×61. Q10 Inspect a hand card by a
400 ms hold (not a tappable name-plate) — default the hold.
Q11 The KO word split DAWN / BREAK by the blade of dawn (flow designer; MOTION.md has it on one line) — default the
split. Q12 PLAY on the title goes straight to sit-down with the last choices (not always through "how to play") —
default straight.
Q13 (session 2) F4's first player: "THE ROLL" with a die locally (FaB rolls a die; engine/rps.js), "THE THROW" at networked
tables (the lobby's protocol) — default as built. Q14 F4's GEAR (loadout, undesigned) shows a live "Deck" button until a
loadout is designed — default yes. **ANSWERED by tester report J7 (2026-11-30): v7.32 builds it** — the Deck button opens the
sideboard (`ui/loadout.js`: equipment and cuts, saved per hero, worn at every table but the Daily).
Q15 (session 3) SCREENS-CIRCUIT.md Q1–Q20 stand at their defaults (the name "The Circuit"; the road's tiers ARMORY /
SKIRMISH / THE CALLING / THE SUMMIT adapt LSS event names; the daily's day is UTC; a streak, informational only; an open
road; only wins over the full-strength AI count). Q16 The coach is absent at friendly AND ranked tables (F8) — applied.
Q17 (session 4) Make play.html the default page. **ANSWERED (user, 2026-11-29): yes, and "remove all the artifacts of the past" — DONE in v7.27**: a plain visit opens play.html, play.html no longer links to the classic board (reachable only by `index.html?ui=classic`).
Q18 For each classic-only feature (the judge's third-device table, rejoin after a drop, Trophies, the Judge's quiz, the
full hero sheet, a general rename): port it to play.html or leave it on the classic board. Default: rejoin and the hero sheet first. **Rejoin and the hero sheet PORTED in v7.26.**
Q19 A form strip on the ladder (C4) needs the server to send each listed player's last results. Default: not yet.
Q20 The win-run chip counts what the Circuit's best run counts (no Dummy games, no practice daily tries). Applied.
Q21–Q28 (sessions 5–6, the mat pages; full text in `MAT.md` rev 2): your board is the LEFT page, theirs the RIGHT
(answered by the user's second message; one constant flips it) · cards turn like the stream, theirs your layout
turned 180° · the bout stays, everything below pans, mats are for reading, the table comes back when the game asks ·
the table page stays unchanged (the lane echo is dropped) · the bout portraits are the tap way · the piles follow the
stream's mat (pitch beside the deck) · a spent card turns upright · permanents and tokens stay on the table page.
All applied in v7.25.



## Session log

### 2026-11-27 — CEO thread, the design (session_013xG9x8ois1huSReX34RriM)
Five Sonnet workers: art director, motion director, foundation scout (development), table designer, flow designer.
All five delivered; every mockup box-checked clean at 375×548 / 393×660 / 430×932 (Chromium only). Loose ends for the
builders: the pad needs paper/pencil tokens (flow-6 has them locally); earlier chain links and tokens on cards are
specced, not mocked; mat cards are 44×61 (SCREENS-TABLE.md overrides DESIGN-SYSTEM.md's 56×78 — Q9); the two
screen designers paused at the account's 5-hour usage limit and were resumed with SendMessage after the reset.
The CEO wrote BRIEF.md, stage.js, merged the motion tokens, reviewed the style tile. No code shipped; live stays v7.20.

### 2026-11-27/28 — CEO thread, the build (session_013xG9x84b3jca3ZpKGRmHXL)
Q7 answered by approval: the two Playwright hosts were added and WebKit installed (setup script on the environment).
Three Sonnet builders (table, flow, session) and one design reviewer built steps 0–9: skeleton → T1–T10 → director +
sound → sheets + announcer → flow F1–F9 → server tables / Dummy / two phones → chaos on the new shell. Every table
state and flow screen box-matches its mockup (0.00 px) in Chromium AND WebKit at 375×548 / 393×660 / 430×932 / 393×852.
CEO rulings: HIT FOR numerals always under the life numerals; the compact glimpse is 190×265 (SCREENS-TABLE §14 over
the token); a fully blocked attack reads NO HIT (CR 7.5.5); "Defense" as FaB prints it; no number the server did not
give. Engine: `prompts.js` refuses a selection index the sheet does not hold (a wire hole, drilled); `sparring.js`
exports `wallNow` (the UI no longer re-derives the wall). Chaos found and fixed a KO beat that never played after an
unpaced game; the review found a mirrored turn medallion (fixed: two faces). Live stays v7.20 until the release.

### 2026-11-28 — CEO thread, the framework (session_013xG9xA6vFW9WwQ3FBuhVEU)
Shipped v7.21 (the build lands on main), v7.22 (THE CIRCUIT: a design worker wrote SCREENS-CIRCUIT.md + 9 mockups;
builder A the pure store/rules with every rule sabotaged; builder B the screens and hooks; engine effects context
built once, self-play identical) and v7.23 (ranked from play.html). A design reviewer with real art wrote REVIEW-2.md.
Lessons: a shared-tree drive while a worker edits `ui/` tests nothing — gate in a clean worktree; WebKit box checks
flake under CPU load; worktree isolation branches from main, not the session branch.

### 2026-11-28 — CEO thread, REVIEW-2 (session_013xG9x9p7ibrAAcQj7dXuSq)
Shipped v7.24. Three Sonnet teams (table · flow+pad · circuit), each in its own worktree, designed the mockup first and
then built; 24 of 25 findings fixed (C4's form strip needs a server field). CEO at merge: life floors at 0 in the engine
(CR 2.5.3e, both boards; self-play identical); the win-run chip reads the Circuit's one rule (`curRun`); the KO line is
rendered by the flow from `resultOf`, not overlaid by table CSS; HIT FOR stays under life (BRIEF 2); and a real bug — a
phone seated as seat 1 was told seat 0's result, pad and first player — fixed in `app.js` (`rel`) and drilled. A
read-only scout audited classic-vs-play.html parity (Next 2).

### 2026-11-29 — CEO thread, the mat pages (session_013xG9xBQREgNsJWR6SX2hg8)
The user reviewed the v7.24 table. The armour, deck, pitch and discard must sit in the classic layout, and they asked
for a new system: swipe to each board laid out the classic way, every card inspectable, the hero card included. The
CEO grounded the layout in CR v2.4.0's text (the classic board's `.armorgrid` already draws its equipment this way;
fabtcg.com refuses automated fetches, so TRP's diagram isn't quoted) and wrote `MAT.md`: the grid, the pager, the
traps (the director's `data-uid` resolver and the drives' `data-b` names must never hit an offscreen copy), the
steps, and Q21–Q25. Planning only: nothing was built and nothing shipped. Live stays v7.24.

### 2026-11-29 — CEO thread, the mat pages built (session_013xG9x9EoVAFjod7a9BTree)
Shipped v7.25. The user's second message (a frame of the WC Paris coverage) set the layout: your board left, theirs
right, the table unchanged in the middle, cards spaced and turned like the stream. The CEO rewrote `MAT.md` (rev 2);
team A (Sonnet) wrote `SCREENS-MAT.md`, mockups M1–M6 and `ui/mat.js`/`mat.css`/`Pile`; team B (Sonnet) built the
pager (gesture, keys, wheel, portraits, auto-return, history sentinel, flights skipped off-page, mat drive, chaos
swipes). CEO at merge: the networked surfaces resolve `heroCard` too (they returned null); the clean-copy gate caught
`mat.css`'s unscoped `.mn`/`.mh` leaking nowrap and a 44 px header onto the menu, report and concede sheets (F8) —
scoped, with a drill; and WebKit's sparse headless moves read a 14 % flick as no velocity — the pager now anchors the
velocity on the sample before its 100 ms window (drilled both ways). Self-play byte-identical.

### 2026-11-29 — CEO thread, JUDGE!! to the database + three teams (session_013xG9x9UvZQKus55Hoo8bjs)
v7.26. The CEO built JUDGE!! → the judge's inbox (F8's report sheet: a kind, the note, Send; the reference shown; failure words + the
file; the "judge noticed" hint on the menu row); three Sonnet teams in worktrees: REJOIN, the HERO SHEET, REVIEW-3 (+ the WebKit T1
settle). Merges: one conflict (the flow drive's RUN line, both sides kept). Lesson: a new body in an engine file can duplicate a line
another drill's sabotage anchors on — the anchor-uniqueness assertion caught it (servertable's `throw fail("unavailable", "refused: "…)`).

### 2026-11-29 — CEO thread, the tester's first four (session_013xG9xBGuYw9qn5AYFwaQN1)
v7.28, from the user's opening message of the testing week. (1) Every announcement lingers ≥ 1 s at Standard (`director.js`
`LINGER`; the accelerated queue never goes under it) and the local AI waits for the announcer before its next move
(`session.holdWhile`) — the queue used to back up because the AI acted every ~2 s while each play queued ~4 s. (2) The centre
lost its lanes (equipment, deck, graveyard, pitch: the mat pages hold them); the lane's box is now THE ARENA, each side's
permanents (tokens ×N, allies with their life; yours act on a tap). (3) The hand rail carries every other route the classic
rail did: arsenal, weapon swings, equipment abilities, the hero's ability, graveyard/banish plays, and the blockable
equipment in the defend step (declared equipment joins the wall). (4) A green primary when `judge.moves` lists nothing else.
SCREENS-TABLE.md and MOTION.md carry a v7.28 override box; the table mockups lost their lanes for an empty arena box.

### 2026-11-30 — CEO thread, the ability face (session_013xG9xAwLaE59xbRKvk1CJb)
v7.29. The user: hero abilities "show blank". The rail tile was fine (it borrowed the hero's art); the blank was everywhere
the ENGINE's ability card is drawn (paying centre, stack, glimpse), because build.js's HPOW has no art. Fixed in the card
object, not the engine (no wire/deploy surface): `ui/card.js` AbilityFace/abilityDom draw any card whose type line ends
"Ability" (hero and equipment) with the source's art (hero art registered by name in table.js), a sunburst fallback, kicker,
name, and the engine's text at ≥110 px. A design reviewer (REVIEW-4.md, 12 items; 5 fixed) and a dev tester (every drive
section on both engines; one 1 px clip fixed) ran in parallel. Lesson: parallel drives on 4 cores flake (states3 WebKit, panfps);
run sections one at a time in a clean worktree for the gate. Not confirmed by a drive: an AI FOE's hero ability in the glimpse
(the DOM twin is drilled; no seed reached it).
