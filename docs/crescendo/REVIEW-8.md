<!-- REVIEW-8 (2026-12-18, R0 the newbie look-back, CEO thread at v8.52 -> v8.53). Shots were scratch files: rerun
     `node tools/ui-drive.js --shots <dir> --art --only t1`, `tools/ui-flow-drive.js --shots <dir> --art --only journey`,
     and the tutorial's first turn (title -> Tutorial -> hero -> primer -> first tip -> a card selected) at 393x852. -->
# CRESCENDO design review 8: the NEWBIE look-back (v8.52, Chromium, real art)

**The lens:** a player who has never played Flesh and Blood, from a private tab: title -> Tutorial -> the first card lands.
**What was driven:** `ui-flow-drive.js` journey (3 PASS at 375x548 / 393x660 / 430x932) and tutorial (393x852, 20 steps PASS),
`ui-drive.js` `t1` (3 PASS; 375x548 timed out on its first page load, the known cold-load effect of REVIEW-6/7), and a scratch drive
of the Tutorial's first turn at 393x852 (0 page errors). WebKit not driven (UI-only change, no new engine API).

## Items, ranked

1. **FIXED v8.53: nothing taught how to play a card.** The first tip (Action points) was a rule, not a gesture; the big button reads
   END TURN (purple) while the Coach says "Play Ice Bolt", and a card tap then needs a HOLD. Measured at 393x852: the primer is
   fine (Start is a 373x52 thumb-zone pill), the tip card sits at y 302-459 (x 10-383, CSS px) clear of the hand. The tip now says "tap it,
   then hold the big button" and names "the gold diamond above your hand" (the lone ◆ at about x 20, y 628 had no label).
   Guard: `test/tutorial-tips.test.js`; the tutorial journey's tip-box check still passes with the longer line.
2. **FIXED v8.53: a quick tap on a hold button did nothing, silently** (Gemini J59 §3). Now the label flashes "Hold" for 1.1 s and
   the button is named "Hold to <label>". Guard: the channel drive (hint text, aria-label, title).
3. **FIXED v8.53 (Gemini J59, verified): the Rules sheet printed `{d}`.** Guard: the flow journey (no `{` in `rules-list`, a glyph per row).
4. **Open (design, next look-back): "Next: arsenal · their turn" under END TURN** uses a word the newbie has not met (the arsenal tip
   only fires in the end phase). Candidates: "Next: set a card aside" or leave the forecast out until the first arsenal tip has run.
5. **Open (Review model, not UI): the first ranked turn can be a choice identical to the Coach's call** (REVIEW shot, TURN 3: YOU and
   COACH'S CALL both read "Put your pitch under your deck in this order"; only the hint differs). A newbie reads it as a mistake.
   Needs the price shown, or an identical pick left out of "where your choices cost the most".
6. **Open, cosmetic: hand cards' rules text is about 8 px at rest** (by design, hold a card to read it); the first tip does not say so.

## Good, keep
The first-visit title leads with TUTORIAL (248x56, above SINGLE PLAYER 248x44); the primer ("It knows your deck as well as you do",
three lines, one Start); the Coach's call card at the top of the first turn; the cream primary's name changing to the selected card
("PLAY WOUNDED BULL"); the reorder arrows now centred (glyph centre within 2 px of the button's).

## Known harness items (not this thread's)
`ui-drive.js --only states` fails at 393x852 on v8.52 itself (the drive's pass-through loop, `locator.count: Target page ... closed`);
the other three sizes pass, and they carry the J60 chevron guard.
