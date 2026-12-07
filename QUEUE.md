# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 18 — CEO session_013xG9xAKcjTDbgrZcrqyU42, 2026-12-07, at v7.53)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), CHANGELOG's top (v7.53) and LESSONS.md's last entry on main.**
Grep everything else (QUEUE-ARCHIVE.md has handoffs 8–17), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.53 = go — it answered 502 once, retry; `show <id> --out $SP`,
never a report-J*.json in the repo). Open `seen`: J17 (ranked side = M14, draft = M15), J29 (`MATCHUPS.md` answers it — mark it `fixed`
with a pointer once the user has seen it). J8, J33–J39 are `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS
keyboard fix (`--vt`), the Field's two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD — v7.53 (CHANGELOG top), M11 item 1 (the attacker's half).**
- **The attacker census** (scratch script, 2 seeds, every foe — rebuild it from `observeGame`'s `observe` hook: at the attacker's first
  reaction-step play note `linkNow` power/wall, at the link's close sort it landed-by / landed-anyway / answered (wall rose) / short):
  Arakni + Dorinthea, 406 pumps: 156 landed by the pump, 129 landed anyway, 54 answered, **67 short** (never past the wall).
- **SPXPUMPSHORT v7.53:** `judge.pumpShortNow` (+ `effects.gatesOpenNow`) — the most the card adds still <= wall and it is bare -> hold
  (`rxShort`). Short 67 -> 33 (the rest carry riders: go again, reprise draw/buff, tokens). A/B +5 over 17 seats (Arakni 54 -> 58, none
  down > 1). Drill `test/pumpshort.test.js`; `test/rxhold.test.js`'s attacker drill now blocks with one card.
- **"Answered" (13%) left alone** — a card-for-card trade. **Arcane item measured and PARKED:** 1 seed over all 136 pairs, only 5
  heroes ever see a soak sheet (~125 in 272 games), a barrier stops <= 1 a sheet, 0 sheets starved of resources -> holding blues for
  Arcane Barrier has too little to win (LESSONS v7.53). Revisit only if a tester reports it.
- Win counts barely move for Arakni/Dorinthea from any reaction-step fix now; their gap is elsewhere (offence order, or the deck — M12).

**THE WORK = THE REST OF M11** (each SPX-gated, A/B'd by the recipe below, then the ladder):
1. **Over-block to deny a likely reaction** (ALPHA M11's last trick): the defender reads the attacker's pump odds (`foePumpOdds`,
   already in the wall's reach) — the open question is the attacker's side: does Arakni/Dorinthea lose to over-blocks? Census first
   (count links where the foe's wall exceeded power+median pump), then decide. A `CALL_WHY` key.
2. **Why Arakni (54/192) and Dorinthea trail** — not the reaction step any more (v7.53 census). Sample their turns for
   offence order / stealth-mark sequencing before tuning; maybe it is the deck (M12's evidence).
3. **Sharp's grid:** `node tools/matchups.js '' '' 3 --sharp --write` (~12 min; still 1 seed). The Steady grid is v7.52's (4 seeds).
**The A/B recipe:** a script over the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, grepping the
hero's count off `^WINS`, run from a `git worktree` snapshot. With 4 cores, `xargs -P4` over (hero, variant) pairs: 51 runs (off + two
candidates) took ~25 min. Temporary env knobs read inside the gate let one snapshot run several candidates — strip them before shipping.
**Deck evidence for M12 (carried, MATCHUPS.md):** Gravy's allies idle 58–84%; Boltyn's Duty Bound Blitz stuck 20%; Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.53** on main (`git log origin/main`); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.53): npm test pass 4943 / fail 0 / skipped 5 (+ the rxhold fix after) · scenes clean · fairness clean · chaos clean (0
findings) · ladder `'' '' 3` 816 games, 0 refusals / 0 violations / 0 stalls (2 draws) · livecheck ALL PASS · function v254 stamped.
Not re-run (no trainer or UI change since v7.47): trainchaos, the page drives.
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
