# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 43 — CEO session_013xG9xArFiiM4EEwZ6ycqfi, 2026-12-09, at v7.72)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), `HIDDEN-HANDS.md` §2 (census) and
§8 (THE S1 RESULT, the ranked list).** Grep everything else. (Handoff 41's DONE paragraph → QUEUE-ARCHIVE.md.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 42: fixed 25 · seen 5 · wontfix 6; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 43): v7.72 SHIPPED** — handoff 42's DESIGN QUESTION decided as recommended (a)+(b)+(c), and
the fusion offer under the same rule. A FILTERED pick out of the owner's deck, or a hand the other seat has not seen whole
(`parser.handVeiled`: a card without `_kh`), is a VEILED SEARCH (`prompts.promptVeiled`): it ALWAYS opens for its owner
(empty when nothing matches; never confirmed on the spot), the other seat sees `view.veilPrompt` (cards/min/max/sel null),
the lean observer builds the same in `judge.openPrompt`, and `judge.unseal` builds its sheet from the sealed pick.
`judge.maybeFuse`: same — an empty offer on a hidden hand; `uids: null` to the other seat; the feed never says "holds no …
card". play.html: an empty pick reads NOTHING MATCHES / CONTINUE (`ui/sheets.js`; NOT driven on a phone). WIRE_V 59.
Spike: DIVERGED 58 → 9 (prompt 42 → 0, maybeFuse → 0), OK 99.5%, REFUSED 0. **The user has not seen (b)** (an extra empty
sheet when a search/fuse finds nothing, trainer too) — tell them; if they dislike the tap, the UI may auto-send CONTINUE
for an EMPTY veiled sheet client-side (the protocol must still see it open).
**NEXT (S2, what is left — 9):**
   1. Readers: `judge.js clearKnown` 3, `prompts.js discCostChoice` 2, `effects.js executeInner` 2; singles `_discWay`
      (+ `sides/FOE/deck`), `revealed`, one `arsenalFor + endHold + prompt + recap/hp`. `LEANDBG=<path>` (+`LEANDBGN`,
      `LEANDBGP`, `LEANDBGZ=<zone>`, `LEANDBGPR=1`, `LEANDBGPE=1`) prints them. Charge (`chargeOffer`) is unfiltered
      (any hand card), so it needs no veil — check it stays 0.
   2. Then slim `rv` to `{uid,name,pitch}` resolved by cards.js (S5's < 1 KB record), then the S2 drill (every hero's
      self-play: same `wire.hash` on both lean states) closes S2. net.js wiring of `rv`/sealed uids belongs with S3/S4
      (a sealed `cards` uid of a card going to a HIDDEN place names it — the wire must not send it: S3/S4).
   a–g ✅ v7.59–v7.71 (QUEUE-ARCHIVE.md, handoffs 41–42). v7.72: the veiled search.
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
**State:** live = **v7.72** on main. WIRE_V 59, DATA_VER sage-v19 (unchanged). Gate on v7.72: npm test 4991 · fail 0 ·
skipped 5, scenes 107/0, fairness clean, chaos 0/0 (289 games), trainchaos CLEAN (18), ladder 816 games 0 refusals/violations/
stalls. Server v7.72 deployed (fn v292); livecheck ALL PASS (67 s; a guest "pitch zone is put in order" banner text seen, as at v7.40 — not a failure). Inbox empty. Branch `claude/modest-galileo-g7cu0q` = main.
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
