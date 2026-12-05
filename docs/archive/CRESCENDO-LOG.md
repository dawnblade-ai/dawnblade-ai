# CRESCENDO — archived "Next" list and session log (moved from docs/crescendo/README.md, 2026-12-05)

Frozen history. The live plan is ALPHA-TIMELINE.md on `findings/queue`; open items are QUEUE.md's OPEN ITEMS.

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
