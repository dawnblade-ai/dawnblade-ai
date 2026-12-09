# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 42 — CEO session_013xG9xCrWuf57BQCFLQ8sSA, 2026-12-09, at v7.71)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), `HIDDEN-HANDS.md` §2 (census) and
§8 (THE S1 RESULT, the ranked list).** Grep everything else. (Handoff 41's DONE paragraph → QUEUE-ARCHIVE.md.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 42: fixed 25 · seen 5 · wontfix 6; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 42): v7.71 SHIPPED** — three hidden-info LEAKS the lean spike found (each was also a divergence):
(1) a draw reaching the known-bottom block (pitch order hidden) let the block's set name the drawn card → `judge.clearKnown`
clears the whole block when a card leaves it for a hidden place; (2) a pending's `uids`/`picked` (charge, discost, abtarget…)
carried real uids (= decklist index = the card's name) to the other seat → `view.js` mask maps hidden ones to the slot's
placeholder uid, `view.reveal` restores it; (3) Fai's `startGrave` copy dropped from the game's builds. WIRE_V 58.
Spike (`node tools/lean-spike.js 30 lean --lean --own`): DIVERGED 141 → 58, OK 99.3%, REFUSED 0. (A first cut used
slot placeholder uids in the pending; THE SCRAMBLE caught it — they said WHICH slots qualify. Carriers `?<owner>x` it is,
the referee seatView's v6.25 form; `judge.unreveal` swaps the answer's card in for one, with or without `rv`.) New: `LEANDBG=<path text>`
(+`LEANDBGN`, `LEANDBGP`, `LEANDBGZ=<zone>`, `LEANDBGPR=1` prompt, `LEANDBGPE=1` pending) prints the matching divergences.
**NEXT (S2, what is left — 58):**
   1. **`prompt` 42 — A DESIGN QUESTION, decide before coding.** A foe's FILTERED pick out of a hidden zone (Prism's "Search
      your deck?", Flamecall Awakening, Golden Tipple's discard, Bull's Eye Bracers' arrow): the observer's lean reducer
      cannot filter placeholders, so it lists every slot (39) where the truth lists the matches (2) — and in 14 cases the
      truth opens NO prompt (no match) where lean opens one. Both the count and "did it open" are hidden info today LEAKED by
      the referee's view. Recommended: (a) view masks a prompt not addressed to the seat whose cards include a hidden one
      to `{...p, cards: null, cardsHidden: n_slots_of_the_zone}` and lean builds the same; (b) a filtered search of a hidden
      zone ALWAYS opens for its owner (CR "fail to find" is legal; an empty sheet the AI/autoAnswer confirms at once) so
      "it opened" tells nothing; (c) `unseal`/`sealWhy` accept a sealed answer on a `cardsHidden` sheet (rv puts the card in
      its zone). (b) changes play (an extra empty sheet): check `npm run play`, and ask the user if the UI shows it.
   2. Readers behind 15 divergences: `judge.js maybeFuse` 7 — THE SAME FAMILY as 1 (`PR.fusionOffer` reads the foe's hidden
      hand to decide whether the fuse pending opens; charge too: one rule for every hand-gated offer), `clearKnown` 4,
      `prompts.js discCostChoice` 2, `executeInner` 2 — and singles `_discWay`, `revealed`, one recap/hp.
   3. Then slim `rv` to `{uid,name,pitch}` resolved by cards.js (S5's < 1 KB record), then the S2 drill (every hero's
      self-play: same `wire.hash` on both lean states) closes S2. net.js wiring of `rv` belongs with S3/S4.
   g. ✅ v7.68 (reView).   e. ✅ v7.69 + v7.70.   v7.71: deck 52, pending 18, startGrave 11 → 0.
**S2 sub-slices a–g are all shipped** (v7.59–v7.71; their notes: QUEUE-ARCHIVE.md, handoff 41). What is left is NEXT above.
**Carried from M12:** re-measure the boards after every re-pin/pilot change (`tools/board-ab.js`, Azalea Sharp 2nd first);
M12 depth (a second screen pass, deck size toward 40) is the user's call.
**The M13 slices after S1** (unchanged; a–f above are S2's parts):
2. **S2** the reducer accepts opaque foe uids (fix S1's list in effects.js/judge.js, one shared body; owner-answered prompts);
   drill: every hero's self-play reproduces the same `wire.hash` on both seats' opaque states.
3. **S3** commit: each seat shuffles its own deck with a private seed, sends the seed hash + board hash (lobby.js already
   commits seeds; sha256 exists); joint seed for shared randomness; WIRE_V bump.
4. **S4** reveal + replay: end-of-game seed reveal, each client replays the log and checks `wire.hash`; non-reveal = forfeit.
5. **S5** the server: the record (`{matchId, DATA_VER, APP_VER, heroes, board hashes, first, commits+reveals, log}` < 1 KB
   gzipped), agree → record, disagree/spot-check → the existing referee bundle replays the log (the dispute replayer).
   Measure before/after per SERVER-LEAN.md's last section.
**The A/B recipe (unchanged for SPX gates):** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, from a `git worktree`
snapshot, `xargs -P4`. For boards use `tools/board-ab.js` from a worktree snapshot (12 runs of 12 seeds took ~1 h on 4 cores).
**Deck evidence (carried; v7.55 showed idle is not a cut signal):** Gravy's allies idle 58–84%; Boltyn's charge cards (Duty Bound Blitz gate opens 19/114 turns, Valiant Thrust charged 14/161 — too few go-again chargers, handoffs 22–23); Viserai BW starved of pitch (Runechant of Lust/Sloth pitched with no alternative, handoff 23); Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.71** on main. WIRE_V 58, DATA_VER sage-v19 (unchanged). Gate on v7.71: npm test 4989 · fail 0 ·
skipped 5, scenes 107/0, fairness clean, chaos 0/0, ladder 816 games 0 refusals/violations/stalls. livecheck ALL PASS; server
v7.71 deployed (fn v290). (No UI change.) Inbox empty. Branch `claude/nifty-hopper-xf5rv0` = main.
**WebKit in a fresh container** needs its libs: `cd /opt/pw-webkit/webkit-*/minibrowser-wpe && yes | bash install-dependencies.sh`
(+ `apt-get install -y libevent-2.1-7t64`).
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps (trainchaos and livecheck need them): `npm install --prefix
$SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0
@fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then
`PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**Bumping APP_VER regenerates `ui/data.js`** (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep its log for `pageerror`.

**SMALL ITEMS (v7.42, carried):** F3 back after a Multiplayer pick returns to the FULL Ways list (`go` clears `multi`). The F1 mockup
does not draw the WHO chip (not compared). `sel`'s default foe is the URL/last foe, or a fresh draw on a bare `?screen=sel`. The
campaign counts only Sharp; a Steady game (`?search=0`) never greens a half.

**OPEN ITEMS (carried; pick up only where M8 touches the same code):** **S** the referee trusts a sent board's legality
(`build.boardFor` in `buildMatch` for hero seats); a sideboard edit after a networked lobby sent its board applies next game; the
simultaneous KO (CR 4.5.4a); C4's form strip (Q19); a room page reload. **UI** the F8 menu sheet's close X stays at the sheet top; the phone's BACK
gesture on flow screens; a play.html livecheck; Gravy's allies overlap the "Action phase" pill at 375x548; the chooser hides on a mat
page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's gear flies to the chain
rect; seven heroes' turn-start abilities refused (only fai, lyath driven); REVIEW-4 #3 #5–#8 #11; the trainer's phantasm-pop path.
livecheck's classic two-phone drive flaked once at v7.40 (guest refused "the pitch zone is put in order at the end of the
turn" while lagging; rerun clean). **J35 follow-ups:** your own hero/allies as an arcane "any target", and an on-hit "any target" (Vexing Gloomblade) still at the hero
(`tools/approx.js`); the AI never aims arcane at an ally (it sends no target). **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** crescendo README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear
strip; sudden death when both clocks < 30 s (M16, back burner).
