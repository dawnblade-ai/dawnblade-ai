/* ============================================================
   Dawnblade engine — parser.js (Phase 1 extraction)
   THE JUDGE's reading eye: the pure card-text interpreter,
   extracted verbatim from index.html. Zero DOM; runs in Node
   and the browser (window.DawnParser).

   Golden rule: teach the parser, never special-case a card
   by name. Function bodies must stay textually identical to
   index.html — test/sync.test.js enforces the lockstep until
   the trainer imports this file directly.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory();
  else root.DawnParser = factory();
})(typeof self!=="undefined" ? self : this, function(){

/* MEMO (speed, decision-identical): `norm` and `clean` are pure string functions asked the
   same few thousand card strings on every rollout step; a bounded Map answers repeats. */
const strMemo = f => { const m = new Map(); return s => { if(typeof s !== "string") return f(s);
  let r = m.get(s); if(r === undefined){ r = f(s); if(m.size > 20000) m.clear(); m.set(s, r); } return r; }; };
const norm = strMemo(s => s.toLowerCase().replace(/[^a-z0-9]+/g," ").trim());
/* A NOOP'S REASON HAS TWO READERS, AND THIS IS WHERE THEY PART (1.0 polish
   audit). The audit wants the reason to NAME THE READER that makes the clause
   real (v3.16: "(resolveInertia)"); the player reads the same string in the
   feed, under the card's name (v4.24), where "carried by heaveOffer/heave"
   is a code comment. So a reason names its reader in ONE place — a trailing
   parenthetical of identifiers — and the feed prints the reason without it. */
const noopFeedText = why => String(why == null ? "" : why)
  .replace(/\s*\((?:[a-z]+[A-Z][\w]*|[A-Za-z_$][\w$]*\.[\w$.]+)(?:\s*[\/,]\s*(?:[a-z]+[A-Z][\w]*|[A-Za-z_$][\w$]*\.[\w$.]+|[a-z]+))*\)\s*$/, "");
/* A noop that DESCRIBES A STANDING FACT (a printed keyword, a cost cut, a marker
   other cards read) is not an event at resolution: printing it reads as engine
   talk, or as if the card just did it (QA v5.85 FEED-2). The reason stays in
   source for the audit; the feed stays quiet. A noop that names an unbuilt or
   deferred clause is NOT quiet: an honest gap stays visible. */
const noopIsQuiet = why => /^(?:printed keyword|a cost reduction|a condition on the ability|deckbuilding marker|hero-locked card|qualifier|ward \d|Revered is a static)/.test(String(why == null ? "" : why));
const isAttack = c => /attack/i.test(c.tt) && /action/i.test(c.tt) && c.power!=null;
const isArrow  = c => /arrow/i.test(c.tt);
/* ---- DOES THIS PIECE PRINT ITS OWN WEAPON ATTACK? (v4.49) -----------
   Every caller of this asks that one question — "may I swing it" — at nine
   sites across `build.js`, `judge.js`, `advisor.js` and the trainer. It used
   to ANSWER a proxy: a weapon with a PRINTED POWER. That proxy is wrong for
   exactly one card in the pool, and wrong in the way a proxy always is —
   PLASMA BARREL SHOT's power is DERIVED ("this card's {p} is equal to 1 plus
   the number of times you've boosted this combat chain"), so it prints none,
   and the predicate that decides whether it swings refused it BECAUSE of the
   very line that says what it swings for.

   IT HAD NO ROUTE AT ALL. `equipPiece`'s swing branch is gated on this, so
   the piece got no folded cost, no steam button and no `_powBoost`; and
   `parseHeroPower` refuses a payload of "Attack" (that is the weapon
   reader's job), so the ABILITY branch built nothing either. A Gun in
   Dash's gear zone with three printed lines and not one button, on both
   boards. Measured over the 16 Weapon records: two reach no route, and the
   other is COSMO, whose route is `fx.auraWeapon` (v3.84) — so it is
   correct for Cosmo and wrong for exactly one card.

   THE DISCRIMINATOR IS THE **QUOTE**, and that is a measurement. `weaponCost`
   will happily match a quoted GRANTED ability inside a card's own rules text
   — Cosmo's "auras you control … are weapons with \"Once per Turn Action -
   {r}: Attack\"" — which is what v3.83 recorded as 254 illegal 0-power
   swings when judge asked the TYPE instead. Stripping quoted text first
   separates exactly Cosmo and moves no other record: measured over 797,
   `isWeapon` and this reading differ on Plasma Barrel Shot alone.

   `types.isWeaponType` IS STILL THE TYPE QUESTION and the two still differ,
   on THREE records rather than four — Death Dealer, Cosmo and the Crucible,
   each of which prints no weapon attack and needs the ability route.
   `test/types.test.js` pinned that split at FOUR and argued "the powerless
   four need the ability route": right about three, and about the fourth it
   was a guard pinning an anomaly, which legitimises it (v3.13). */
const isWeapon = c => !!(c && /weapon/i.test(c.tt || "")
                         && weaponCost(String(c.tx || "").replace(/"[^"]*"/g, "")));
/* THE KEYWORDS A PRINTED QUALIFIER MAY NAME — a CLOSED vocabulary, and
   one copy of it (v4.01). It answers "which words can a card mean when it
   says `with <X>`", and `printedKw` is what actually resolves one — so
   widening it to any word after "with" re-opens the hole v3.33's refusal
   was protecting: a DYNAMIC limit would read as a keyword and be dropped.

   IT HAD TWO READERS THE DAY IT GREW ONE. v3.33 wrote it inline in
   `optFilter`'s reveal branch; v4.01's Compass of Sunken Depths asks the
   same question of a different clause, and two spellings of one closed
   list is the drift this file names on nearly every page. */
const KW_VOCAB_SRC = "crush|stealth|dominate|go again|piercing|intimidate|blade break|battleworn|temper|guardwell|phantasm|reprise|boost|ward|watery grave|blood debt";
/* EVERY KEYWORD PREFIX THE POOL PRINTS (v4.21), measured over all 797
   records: a line beginning "<Keyword> - " that is not an ACTIVATION
   prefix (those are v3.59's, guarded above). Five have bespoke readers
   further up and never reach the catch-all; `unity` and `material`
   answer for themselves.

   IT HOLDS ONLY THE TWO WITH NO OTHER READER, and that is a MEASURED
   boundary rather than a cautious one. The first draft listed all ten,
   and `crush`'s reader lives BELOW this point — so stripping the prefix
   here took the clause away from `fx.crush` and moved 28 parses across
   twelve cards. Measuring the blast radius BOTH WAYS is what caught it
   (v3.33): the count alone would have looked like a big win.

   `test/prefix.test.js` holds the census from the other end — it fails
   the day the pool prints a prefix that reaches the loose matchers
   ungated, which is how these two should have been found. */
/* THE PREFIX LABELS (P5g2): each stays a gate on its own ability (prefix.test.js).
   CR 8.4.9 (verbatim): "Solflare is a label for an ability typically written as "Solflare - When this is charged to
   your hero's soul, [EFFECTS].""
   CR 8.4.16 (verbatim): "Flow is a label for an ability typically written as "[ELEMENT] Flow - If you've played a
   [ELEMENT] card this turn, [EFFECTS]," where ELEMENT is either earth, ice, or lightning." */
const KW_PREFIX = new Set(["lightning flow", "solflare"]);
/* A PRINTED COLOUR IS A PRINTED PITCH VALUE, and it is one map (v4.12):
   `revColorPitch`'s reveal-and-pitch op, the next-attack pump Flying High
   gates on its own colour, the "discarded this way" and "charged this way"
   colour gates, and Art of Desire's banish trigger (v4.82). Two copies of a
   three-entry table is still the no-mirror rule broken inside one file —
   the shape that makes a sabotage silent (v3.41's `quotedText`) — and the
   sentence above said "two readers" while two more gates carried their own
   copy inline. v4.82 retired both copies. */
/* COLOR IS READ OFF THE PITCH (P5e): "if it's blue" asks pitch 3; every pool card's strip matches its pitch, which
   tools/approx.js's `color-read-from-pitch` pins. Driven in test/cr2a.test.js.
   CR 2.1.1 (verbatim): "Color is a visual representation of the color of a card."
   CR 2.1.2 (verbatim): "The printed color of a card is typically expressed at the top of a card as a color strip. * A
      card with a red color strip is considered red. * A card with a yellow color strip is considered yellow. * A card
      with a blue color strip is considered blue." */
const COLOR_PITCH = {red: 1, yellow: 2, blue: 3};
const KW_VOCAB = new RegExp("^(?:" + KW_VOCAB_SRC + ")$", "i");
const hasGA = c => (c.kw||[]).some(k=>/go again/i.test(k)) || /\bgo again\b/i.test(c.tx||"");
const arcaneDmg = c => { const m=(c.tx||"").match(/deals? (\d+) arcane damage/i); return m?+m[1]:null; };

const NWORD = {a:1,an:1,one:1,two:2,three:3,four:4};
const num = w => NWORD[w] || parseInt(w,10) || 1;
/* Markdown emphasis, both spellings. Upstream prints keyword lines bold,
   and one record in the pool ("Washed Up Wave") carries a stray empty
   emphasis run — `**Blade Break** __` — which left the clause reading
   "blade break __" and stopped the keyword line being recognised at all. */
const clean = strMemo(t => (t||"").replace(/\*\*?/g,"").replace(/__?/g,"").replace(/\s+/g," ").trim());
/* A PRINTED PROPER NOUN — every word capitalised, e.g. "Nimblism",
   "Phoenix Flame", "Spectral Shield". ONE spelling, because this pattern
   is the discriminator in TWO places now (`optFilter`'s named-card branch
   and the named-permanent condition below) and two spellings of one
   pattern is the drift v3.41's `quotedText` documents: sabotage one copy
   and the other keeps the drill green.

   IT IS THE ONLY THING THAT TELLS A NAME FROM A COMMON NOUN, which is
   why `classifyClause` has to recover the RAW capitalisation to use it
   (v3.53). Measured over the pool's four singular "you control a X"
   subjects: only "Spectral Shield" answers TRUE — "Lightning attack"
   capitalises a CLASS and not the second word, "aura of suspense" and
   "card with 6 or more {p}" are common nouns. */
const PROPER_NOUN = /^[A-Z][A-Za-z'\-]*(?: [A-Z][A-Za-z'\-]*)*$/;
/* FaB counts occurrences in words ("the SECOND time this hits each turn"),
   so a clause that names WHICH occurrence it fires on needs these. Kept at
   module scope rather than rebuilt inside classifyClause, which recurses. */
const ORDINAL = {first:1, second:2, third:3, fourth:4, fifth:5};

/* WHICH OPS CAN FIRE AT THE MOMENT THE ATTACK IS DECLARED (CR 7.2, v4.08).
   "When this attacks" fires on DECLARATION; the payload used to ride to
   RESOLUTION with `pend.ops`, so an arcane landed after the swing's own
   damage and a token reached the board after the wall had been declared
   against an empty one.

   THIS IS AN ALLOW-LIST AND THAT IS THE SAFETY PROPERTY. A kind nobody
   has reasoned about stays where it is — unchanged and visible — rather
   than being moved into a moment nothing has checked it in. Measured
   over the pinned pool: NINE records, THREE cards — Vexing Malice,
   Spellblade Assault, Arcanic Shockwave.

   WHAT IS DELIBERATELY NOT HERE, each for its own reason (v4.04's rule
   that a blanket approximation hides which parts of it are actually
   hard):

     draw · discardRandom · eachArsPut · reveal · revPitch ·
     revColorPitch · payOrLose      already fire at declaration, through
                                    `execute`'s pre-run and `declOps`
     buffNext · dracNext            NOT OBSERVABLY LATE, measured at
                                    v4.78. Each grants the NEXT attack,
                                    which cannot be declared until this
                                    one resolves, and none of the three
                                    cards printing them (Fire Tenet:
                                    Strike First, Teklo Trebuchet 2000,
                                    Brand with Cinderclaw) prints
                                    phantasm, so each always resolves.
                                    (The old reason here — "taken by THIS
                                    attack" — was true of the PRE-RUN,
                                    which runs before `pend` is built;
                                    `fx.onAtk` fires after it, so it no
                                    longer holds. What keeps them out now
                                    is that moving them buys nothing.)
     noop                           nothing to fire

   AND TWO JOINED AT v4.78, because each is late in a way the SAME CHAIN
   LINK can see — both in Arakni's own list:

     costTax     Hyper Inflation's "cards cost {r} more to play this turn"
                 names no seat, so it taxes the DEFENDER's reactions on this
                 very link. Fired at resolution, the defender reacted
                 untaxed.
     pickPrompt  Pick Up the Point's retrieve. A dagger equipped at
                 declaration is a legal target for Danger Digits' jab in
                 this link's reaction step ("a dagger that isn't on the
                 active chain link"); retrieved at resolution it arrives
                 after the only window it could be used in. The sheet is
                 queued like any other. v4.78 said it was "drained at the
                 tail of `execute`" — false for an attack, whose branch
                 stops at `_declared` before that tail — so until v4.80 it
                 opened at the damage step. Both boards drain the
                 declaration's queue at the declaration now.

   Both members touch nothing the attack does and nothing touches them:
   an arcane resolves against the defending hero and a token mint lands on
   the board, neither of which the swing's own total or wall can change.
   `atkTrigAt` is captured at the top of `execute`, so a Runechant minted
   here is NOT in the firing set and cannot pop for the attack that made
   it (v2.23). */
const DECL_OPS = new Set(["arcane", "rune", "costTax", "pickPrompt"]);

/* ---- ONE IDIOM, TWO SPELLINGS (v3.00) --------------------------------

   The card database is somebody else's `develop` branch, and between
   v2.84 and v3.00 it ran an editorial pass over 138 of this pool's 405
   cards: contractions expanded, "it" resolved to "this", "or greater"
   levelled to "or more". 22 cards stopped being read. Nothing invented a
   new rule — the same effect is simply spelled differently.

   BOTH SPELLINGS MUST BE READ, AND NOT ONLY FOR TIDINESS. `DATA_VER`
   keys a localStorage cache, so a player who opened the game last week
   is still holding the OLD text while a player opening it today gets the
   new. The two populations coexist until every cache turns over, and a
   parser that reads only one of them breaks somebody's game either way.

   Every entry here is a SYNONYM of one printed idiom, never a change of
   meaning — that is the line, and it is why `has` is levelled only where
   it governs a pump ("this has +1{p}") and never on its own, where it is
   a real question ("if this has 3 or more rust counters"). Widening an
   anchor is the alternative and it is the right move when the two
   wordings are not synonyms; see Brand with Cinderclaw, which grew a
   TRIGGER, and is fixed at its anchor rather than here. */
const SYNONYMS = [
  /* contractions — upstream expanded them, the anchors read the long form */
  [/\byou've\b/g,          "you have"],
  [/\bthey've\b/g,         "they have"],
  [/\byou'd\b/g,           "you would"],
  /* `it's` -> `it is`, and it was levelled LATE (v3.36) because the
     database prints BOTH FORMS TODAY: ten clauses say "if it's blue",
     two say "if it is Draconic". So the anchors had drifted to match
     whichever one they were written against — `/^it'?s blue$/` on one
     line and `/^it is draconic$/` three lines below it — and either
     would stop dead the moment upstream levelled the other way, which
     is v3.00's whole lesson wearing a contraction.
     `\bit's\b` cannot match the possessive `its`. */
  [/\bit's\b/g,            "it is"],
  /* self-reference. `fxParse` already rewrites a card's own NAME to
     "this"/"this's" before we get here, so these two land on that form. */
  [/\bthis card's\b/g,     "this's"],
  [/\bthis card\b/g,       "this"],
  /* comparatives and hyphenation */
  [/\bor greater\b/g,      "or more"],
  [/\bface-up\b/g,         "face up"],
  [/\b(\d+)-sided die\b/g, "$1 sided die"],
  /* "gains"/"has" governing a pump or a keyword grant — CLAUDE.md has
     said since v2.12 that FaB prints all three of gains/gets/has, and most
     anchors already spell the alternation out. These level the ones that
     do not, and they are anchored to what FOLLOWS so a bare "has" is
     untouched. */
  [/\b(?:gains|has)(?=\s*\+\d+\s*\{[pdhi]\})/g, "gets"],
  [/\b(?:gains|has) go again\b/g,               "gets go again"]
];
const levelIdiom = c => SYNONYMS.reduce((s, [re, to]) => s.replace(re, to), c);

/* ---- "+N{p} FOR EACH <countable>" — THE MULTIPLIER VOCABULARY (v4.48)
   The pool prints a printed number MULTIPLIED by something countable, and
   the loose `this gets +N{p}` matcher four hundred lines down claimed the
   clause and DROPPED the multiplier — so Fender Bender, Overblast and Salt
   the Wound each granted a flat +1 whatever the count was. Wrong in BOTH
   directions at once (stronger at a count of 0, weaker at 2 or more), all
   `tier: full` because the clause IS consumed, so coverage is blind and
   the one-sided fairness sweep looks the other way.

   AND THE TWO OPS THIS PROJECT ALREADY BUILT FOR IT HAD **ZERO** POOL
   EMITTERS. `perEquipDef` (v2.11) and `perBoost` were anchored on
   "this gains +X{p}, WHERE X IS THE NUMBER OF …", which no record prints:
   measured over 797, the printed form is "+1{p} FOR EACH …" on every one.
   v3.00's drift, and the sharpest instance of it in the project — the
   DRILL that pinned `perBoost` wrote the stale wording out BY HAND, so it
   was green against text the database had stopped printing.

   THE KEYS ARE THE **LEVELLED** SPELLING (v3.71). `SYNONYMS` rewrites
   "you've" to "you have" and a pip-leading "gains"/"has" to "gets" before
   `classifyClause` sees a word, so a key spelling the printed contraction
   matches nothing and looks exactly like a pattern that is simply wrong.

   IT IS KEYED BY THE PRINTED SYMBOL, and `{d}` is deliberately EMPTY.
   Big Blue Sky prints "+1{d} for each blue card you've pitched this turn"
   — a DEFENCE buff, whose landing site is the wall rather than the
   attack's power, and whose own refusal `parser.js` already records four
   hundred lines below ("the pool prints a whole self-buff family on other
   gates … each needs its own reader"). Keyed by symbol, a countable added
   for `{d}` cannot be silently fired as a POWER op — which is what a
   single flat table would have allowed the moment somebody built it. The
   empty set is pinned by a drill, so the day an entry arrives somebody
   decides where it lands (v4.33's `multi` rule). */
/* THE SYMBOLS (P5d3): each printed symbol is read as the property it stands for: {p} a power pump (`self`), {d} a
   defense buff (`defBuff`), {h} life (`life`), {r} resources (`res`), {c} a Chi cost (`parseHeroPower`'s pips,
   `_chiCost`), {i} intellect (Knucklehead's `intRoll`), {t} a tap cost (`tapsToActivate`), {u} an untap (Jack Be
   Quick's `stealAlly`). Driven in test/cr1d.test.js and test/chi.test.js.
   CR 1.12.4 (verbatim): "Symbols are typically used to represent the value of specified properties."
   CR 1.12.4a (verbatim): "The defense symbol is {d} and represents a defense value."
   CR 1.12.4b (verbatim): "The intellect symbol is {i} and represents an intellect value."
   CR 1.12.4c (verbatim): "The life symbol is {h} and represents a life value."
   CR 1.12.4d (verbatim): "The power symbol is {p} and represents a power value. It is also used to refer to physical
      damage."
   CR 1.12.4e (verbatim): "The resource symbol is {r} and represents a resource value."
   CR 1.12.4f (verbatim): "The chi symbol is {c} and represents a chi value."
   CR 1.12.4g (verbatim): "The tap symbol is {t} and represents the tap effect."
   CR 1.12.4h (verbatim): "The untap symbol is {u} and represents a untap effect." */
const PER_COUNT = {
  "{p}": {
    "equipment defending it":                  "perEquipDef",
    "time you have boosted this combat chain": "perBoost",
    "attack that has hit this combat chain":   "perChainHit",
    /* v4.56 — THE ONE COUNTABLE THAT COUNTS A COST RATHER THAN A BOARD.
       The other three ask about the table (the wall, the chain, the boost
       record); this asks what the card's OWN additional cost just paid,
       which is why it is counted off `_chgWay` — a per-resolution trace of
       the `_discWay` family (v3.62) — rather than off any zone. It is also
       the only one that lands on a STANDING grant instead of the resolving
       card's power, and the table is shared deliberately: a countable
       built for a pump must be countable for a grant or the two drift. */
    "light card charged this way":             "perChargedLight"
  },
  "{d}": {}
};

/* ---- WHAT A DEFENDER'S "+N{d} FOR EACH …" COUNTS (v4.48) ------------
   `PER_COUNT`'s twin for the WALL rather than for the attack's power, and
   it is a separate table because the two land in different places: an op
   pumps the resolving attack, and this moves what a card is worth when it
   blocks. `fx.defSelf.per` carries it and `effects.defendValue` — already
   the ONE reader of what a defender is worth (v3.23) — multiplies.

   ONE ENTRY, MEASURED: Big Blue Sky is the pool's only record of the
   shape. `effects.defPerCount` is the one counter, and an unknown key
   leaves the clause UNREAD rather than counting zero (v3.55). */
const DEF_PER = {
  "blue card you have pitched this turn": "bluePitched"
};

/* ---- THE SAME COUNTABLE IN TWO PRINTED GRAMMARS (v4.49) -------------
   `PER_COUNT` is keyed on the countable as the FOR-EACH form prints it,
   and the pool prints one of them a second way:

     Overblast           "for each TIME you have boosted this combat chain"
     Plasma Barrel Shot  "the number of TIMES you have boosted this combat chain"

   The head noun is plural after "the number of" and singular after "for
   each" — English grammar rather than a difference in meaning, and exactly
   the shape `SYNONYMS` exists for except that it is governed by the words
   in front of it rather than standing free.

   SO THE LOOKUP TRIES THE PHRASE AND THEN ITS SINGULAR HEAD, and nothing
   else. The vocabulary stays CLOSED — this widens which STRINGS reach a key,
   never which keys exist — and the alternative is the same countable written
   into the table twice, which is where drift starts. Measured: exactly one
   of the three countables is reached by both grammars today. */
const perCountKey = (tab, phrase) => {
  const k = String(phrase || "").trim();
  return tab[k] || tab[k.replace(/^(\w+?)s\b/, "$1")] || null;
};

/* ---- A GRANTED ABILITY RIDING IN QUOTES ------------------------------
   FaB prints a granted ability in QUOTES, which is what makes it readable
   rather than guessable: the quoted text is a clause in its own right and
   goes back through `classifyClause`.

   IT RETURNS NULL ON A PAYLOAD IT CANNOT READ, deliberately (v3.10) — an
   unreadable rider refuses and the head still lands, which is weaker than
   printed and honest. `fxParse` asks it a SECOND time, to mark the clause
   unread when that happens, so the gap reaches the audit instead of the
   card reporting `full` with a printed ability doing nothing (v3.40).

   AT MODULE SCOPE so both callers share one matcher. It was nested inside
   `classifyClause`, and re-testing "is there a quoted ability here" in
   `fxParse` with a second regex would be two descriptions of one question
   — free to disagree about which clauses have one. */
/* THE QUOTED TEXT ITSELF, and ONE matcher for it. The closing quote is
   BACKREFERENCED to the opening one: a bare character class for either end
   lets a mid-word apostrophe close the quote, so "defense reactions can't
   be played…" captured `defense reactions can` — a capture that then fails
   to parse for a reason that is not the card's, and which the audit
   printed as its finding.

   ONE BODY BECAUSE TWO CALLERS ASK IT. `quotedOnHit` reads the payload and
   `fxParse` records the ones with no reader; writing the regex twice made
   them free to disagree about where a quote ends, and a sabotage of one
   left the other correct — which is how this was found. */
function quotedText(txt){
  const g = txt.match(/\band (["\u201c\u2018'])(.+?)\1/) || txt.match(/\band ["\u201c](.+?)["\u201d]/);
  if(g) return g[2] != null ? g[2] : g[1];
  /* AN ADDED PAIR (P5d): the Loot cards add both abilities of a connected pair at once, so they are connected on the
     attack they are added to (test/loot.test.js).
     CR 1.7.6c (verbatim): "If an effect adds a connected ability pair (both the leading and following abilities) to
     an object, they are connected on that object and the added following ability will only refer to the added
     leading ability. If only one of the abilities is added, or both abilities are added by separate effects, then
     they are not connected on the object they are added to."
     CR 1.7.7 (verbatim): "The abilities of an object can be modified." */
  /* A RIDER-ONLY GRANT HAS NO "and" (v3.45). "Your next Pirate ally attack
     this turn gets \"…\"" is the whole card, so the anchor every other
     shape leans on is simply absent — and this returned null, which meant
     the two Loot cards' riders could not be read OR reported, and the
     quoted-unread audit flag was blind to them.

     DOUBLE QUOTES ONLY on this fallback. v3.41 found that a bare character
     class lets a mid-word apostrophe close the quote, and dropping the
     "and" anchor removes the very thing that kept that rare. The
     backreferenced apostrophe branch above still serves the shapes that
     need it. Measured over the pool before widening: 22 extractions
     identical, 6 newly found, and ZERO changed. */
  const d = txt.match(/(["\u201c])(.+?)["\u201d]/);
  return d ? d[2] : null;
}

/* THE QUOTED RIDER, AND WHOSE HIT IT ASKS ABOUT — ONE BODY (v3.45).

   The granted ability is a clause in its own right, so `classifyClause`
   already answers both questions in one pass: what it does, and whether
   its trigger names a HERO. Avast Ye!, Yo Ho Ho!, Loot the Hold and Loot
   the Arsenal all print "When this hits a hero, …", so their riders must
   not fire off an ally hit either.

   Asking a second regex here would be the matcher written twice — the
   defect v3.41 found in `quotedText` itself, where sabotaging one copy
   left the other correct and the drill stayed green. */
function quotedRider(txt){
  const q = quotedText(txt);
  if(q == null) return null;
  /* THE WHOLE QUOTED PAYLOAD MUST BE CONSUMED, OR IT REFUSES (v3.45) —
     v2.29's rule for optional-cost filters, applied to a rider. The two
     Loot cards print a payload in two sentences, and `classifyClause`
     reads ONE of them: Loot the Hold gave the discard and dropped the
     Gold, and Loot the Arsenal gave the GOLD and dropped the destroy it
     is printed to pay for — the reward without the cost, which is the
     direction that steals games.

     "If you do, …" is the family this project deliberately does not read
     (see Known approximations), so a quoted payload carrying one is not
     fully readable and must claim nothing rather than claim half. */
  /* "…, IF YOU DO, …" — THE SECOND SENTENCE, READ (v3.95).

     Until now this refused, and the refusal was honest: `classifyClause`
     over the whole quoted string reads ONE of the two sentences and drops
     the other, INCONSISTENTLY — Loot the Hold gave the discard and lost
     the Gold; Loot the Arsenal gave the GOLD and lost the destroy it is
     printed to pay for, which is the reward without the cost. Claiming
     half is worse than claiming nothing (v2.29).

     So the two sentences are SPLIT and read separately, and the second
     rides as a GATE rather than as more ops: an empty hand discards
     nothing and an empty arsenal destroys nothing, and the rider is the
     whole difference. `way:took` is the condition and
     `effects.thisWayMet` is its one evaluator (v3.60).

     "IF YOU DO" AND "IF THEY DO" NAME THE SAME EVENT from its two ends —
     Loot the Arsenal destroys (yours) and Loot the Hold makes them
     discard (theirs) — so both spellings read, and neither is a different
     question. A THIRD sentence refuses: the pool prints none, and reading
     only the first two would be the same half-claim one sentence over. */
  const parts = String(q).split(/\.\s+/).map(x => x.trim().replace(/\.$/, "")).filter(Boolean);
  if(parts.length > 2) return null;
  if(parts.length === 2){
    if(!/^if (?:you|they) do,\s*/i.test(parts[1])) return null;
    const head = classifyClause(parts[0]);
    if(!(head && head.status === "run" && head.onHit && head.ops.length)) return null;
    const tail = classifyClause(parts[1].replace(/^if (?:you|they) do,\s*/i, ""));
    if(!(tail && tail.status === "run" && tail.ops && tail.ops.length)) return null;
    /* THE GATE IS ON THE TAIL, NEVER ON THE HEAD. The head is what the
       ability DOES; making it conditional would gate the card on a thing
       that has not happened yet. */
    return {ops: head.ops, heroOnly: !!head.heroOnly,
            condOnHit: tail.ops.map(op => ({cond: "way:took", op, heroOnly: !!head.heroOnly}))};
  }
  const sub = classifyClause(q);
  if(!(sub && sub.status === "run" && sub.onHit && sub.ops.length)) return null;
  return {ops: sub.ops, heroOnly: !!sub.heroOnly};
}
/* the ops alone, for the callers that only ask "is there a reader" */
function quotedOnHit(txt){
  const r = quotedRider(txt);
  return r ? r.ops : null;
}

/* A GRANTED ABILITY THAT IS A STATIC RESTRICTION, NOT A TRIGGER (v4.69).
   `quotedRider` is an ON-HIT reader by construction — it requires
   `sub.onHit` — and Release the Tension grants its arrow attack "Defense
   reactions can't be played from arsenal this chain link", which fires on
   nothing: it holds for as long as that link is open. So it is a second,
   narrow reader beside the first rather than a widening of it, and it
   answers only for the one static the engine has a reader for (`noDrx`,
   `drxBarWhy`'s field). Anything else stays unread and the card keeps
   `fx.quotedUnread`, which is the honest report (v3.41).

   MEASURED BEFORE BUILDING: over the pinned pool, exactly TWO records'
   quoted riders were unread, and this is one of them — the other is
   Display Loyalty's attacks-trigger, a different family. */
function quotedStatic(txt){
  const q = quotedText(txt);
  if(q == null) return null;
  const sub = classifyClause(q);
  return sub && sub.status === "run" && sub.noDrx ? {noDrx: sub.noDrx} : null;
}

/* A GRANTED "WHEN THIS ATTACKS A HERO" (v5.53, QUEUE S15) — the third
   reader beside the two above, and the family the note above named:
   Display Loyalty's "When this attacks a hero, create a Fealty token."
   v3.10 refused it because the engine had no schedule for an attacks-
   trigger; it has had one since v3.46 (`atkHero`), and the condition loop
   runs an attack's conditions at declaration, which is when this fires.

   HERO-GATED ONLY. A bare granted "when this attacks" would need
   `DECL_OPS`' allow-list asked as well (v4.08), and the pool prints none,
   so it stays unread rather than given a reading nothing has measured. */
function quotedAtkHero(txt){
  const q = quotedText(txt);
  if(q == null) return null;
  const sub = classifyClause(q);
  return sub && sub.status === "run" && sub.atkHero && !sub.cond && !sub.onHit
    && (sub.ops || []).length ? sub.ops : null;
}

/* THE PICK SHAPES, NAMED ONCE. Each is matched twice — against the
   lowercased clause for the shape, and against the raw clause to recover
   the subject's printed capitalisation (see `cased` inside
   `classifyClause`). Two spellings of one pattern is exactly the drift
   this project keeps paying for — v3.41's `quotedText` was written twice
   and sabotaging one copy left the other correct — so the pattern is a
   constant and both reads share it. */
const RX_FOE_TOP  = /^put (.+) from their hand on top of their deck$/;
const RX_FOE_GY   = /^banish target (.+) from an opposing hero'?s graveyard$/;
const RX_GY_DECK  = /^put target (.+) from your graveyard on (?:the )?(top|bottom) of your deck$/;
/* TWO TARGETS IN ONE SENTENCE (v4.59) — Crown of Dichotomy, and MEASURED
   over 797 records it is the pool's ONLY one. What made the card read `part`
   is the SINGLE-target reader below: its `(.+)` swallowed the whole phrase,
   "and target …" included, and `pickSubject` rightly refused it.

   THE LAZY CAPTURES HERE BUY NOTHING ON THIS CARD, AND THAT IS MEASURED
   RATHER THAN ASSUMED. The printed clause contains exactly one
   " and target ", so a greedy group backtracks to the same split and the two
   answer BYTE-IDENTICALLY — a sabotage to greedy came back SILENT, which is
   v3.62's rule (a sabotage that cannot express its bug proves nothing). They
   part only on a THREE-target clause, where greedy reads "A and target B" as
   the first subject and lazy reads "A" — and `pickSubject` refuses BOTH, so
   the clause refuses either way. Lazy is kept as the faithful reading of
   "the shortest subject that reaches ` and target `", and the premise is a
   drill so the next reader is not left thinking it is load-bearing.

   "IN ANY ORDER" IS IN THE ANCHOR AND IS NOT DECORATION. It is the phrase
   that makes the ORDER the controller's choice, and the order is what the
   sheet asks for: without it the printed line says nothing about which
   card is drawn first, so a sheet that asked would be inventing a decision.
   READ WHOLE OR REFUSE (v2.29) — a variant printing the pair without the
   phrase refuses here rather than being read as this one, which is weaker
   than printed and visible in the audit. */
const RX_GY_DECK2 = /^put target (.+?) and target (.+?) from your graveyard on (?:the )?(top|bottom) of your deck in any order$/;
const RX_GY_HAND  = /^(you may )?return (.+) from your graveyard to your hand$/;
/* A PERMISSION ON A TARGET IN THE BANISHED ZONE (v6.41) — Gate to i'Arathael:
   "You may play target action card with blood debt from your banished zone
   this turn." The target is PRINTED, so it is declared when the ability is
   activated (`abTargetSpec`, v5.72) and the ability is illegal with none
   (RULING 2026-11-13). "You may play" is the permission the effect grants,
   not an option on the target: the pick is mandatory, nothing moves, and the
   chosen card is stamped playable for this turn (`_playTurn`, the window
   `playZoneWhy` already reads). Anchored whole: READ WHOLE OR REFUSE. */
const RX_BAN_PLAY = /^you may play target (.+) from your banished zone this turn$/;
const RX_RETRIEVE = /^(you may )?retrieve (.+) from your graveyard$/;
/* A DECK SEARCH (v4.58) — Flamecall Awakening. It is the SAME pick with a
   different SOURCE ZONE, and the zone is the whole of what makes it a
   different mechanic: a graveyard is public and unordered, a deck is HIDDEN
   and ORDERED. Looking at it is the point of a search; the printed SHUFFLE
   is what pays for having looked, because without it the controller has
   learned their remaining deck order permanently — strictly stronger than
   printed, and not a small thing in a game whose opt and `lookOrder` exist
   to manage exactly that (v3.72).

   READ WHOLE OR REFUSE (v2.29). The DISPOSITION is part of the anchor, not
   stripped and defaulted: measured over the pinned pool exactly TWO records
   print a deck search and they dispose of the found card DIFFERENTLY —

     Flamecall Awakening   "reveal it, put it into your HAND, then shuffle"
     Arakni, Trap-Door     "BANISH it FACE-DOWN, then shuffle"  (refuses)

   so a reader that dropped the tail would send a face-down banish to the
   hand. Trap-Door's refusal is recorded with its blocker NAMED (the
   disposition, plus an "if it's a trap you may play it" rider on a second
   sentence) rather than half-built: half-building a disposition is worse
   than the honest gap (v3.23).

   AND THE REVEAL COSTS NOTHING TO BUILD, because `applyPrompt` already
   names the moved card in `msgs` and the feed is read by BOTH seats
   (v2.83) — which is what a printed reveal IS. A second line would be two
   records of one fact. */
const RX_DECK_SEARCH = /^(you may )?search your deck for (.+), (?:reveal it, put it into your hand|(put it into the arena)), then shuffle$/;
/* AND "PUT IT INTO THE ARENA" (v6.47, Prism, Advent of Thrones: "search your deck for a
   figment, put it into the arena, then shuffle"). No reveal is printed, and none is needed:
   a card in the arena is public. It goes to `to: "arena"`, which `applyPrompt` files as a
   permanent of its own kind (`types.permanentKind`), never as an item (CR 8.2.16b: a
   figment that enters the arena becomes a permanent). */
/* SHUFFLE-AND-REDRAW (Hope Merchant's Hood) — and "ANY NUMBER OF" IS IN
   THE ANCHOR, not left to the subject reader. `pickSubject` answers NULL
   for "any number of cards" (measured), so a rule that handed it the whole
   phrase would simply refuse; and a rule that stripped the phrase before
   asking would read "shuffle A CARD from your hand … then draw that many"
   as unbounded too — a bound the card never prints, on the one card in the
   pool where the bound IS the decision. Anchored, a bounded variant
   refuses: weaker than printed and visible (v2.29).

   THE SUBJECT STILL GOES THROUGH `pickSubject` (v3.53), so no vocabulary
   is invented and a restricted wording ("shuffle any number of RED cards")
   carries its printed filter rather than dropping it. */
const RX_SHUF_DRAW = /^shuffle any number of (.+) from your hand into your deck,? then (.+)$/;
/* "DRAW A CARD AND <SOMETHING>" IS TWO EFFECTS (v4.82). The plain-draw rule
   was unanchored, so it consumed the whole sentence and returned the draw
   ALONE — Golden Tipple's Gold token, Fire that Burns Within's +2{p} and
   two printed put-backs all silently gone, every one of them `tier: full`.
   The tail goes back through `classifyClause` (one reader per payload), and
   an unreadable tail REFUSES THE WHOLE SENTENCE (v2.29): reading the draw
   and dropping the rest is the defect itself, not a cheap approximation. */
const RX_DRAW_THEN = /^draw (a|an|one|two|three|\d+) cards?,? (?:and then|then|and) (.+)$/;
/* "PUT A CARD FROM YOUR HAND ON THE BOTTOM OF YOUR DECK" (v4.82). A pick
   out of the hand, and the printed "top OR bottom" is the player's choice
   of destination, so it is a mode ahead of the pick rather than a guess. */
/* "CREATE N RUNECHANTS", ONE SPELLING (v4.84). Two readers of the one
   printed phrase — the plain create, and Mauvrion Skies' rider count — were
   each written with their own copy, differing only in the order of the
   alternation. Two copies of one pattern is the shape that makes a sabotage
   silent (v3.41's `quotedText`), and `npm run unanchored` reported them as
   two families of one sentence shape. */
const RX_RUNE_MAKE = /create (a|an|one|two|three|\d+) runechants?/;
/* v4.83: a token created with a CONDITIONAL counter, and the only tails the
   generic token rule may leave behind it. */
const RX_TOKEN_THEN_CTR = /^create an? (.+?) token, then if you control no other ([a-z]+) auras, put (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? on it$/;
const RX_TOKEN_TAIL = /^(?:under (?:their|the attacking hero'?s?|target hero'?s?) control|in .*\bexposed\b.* zones?|with (?:a|an|one|two|three|four|five|six|\d+) [a-z+{}0-9-]+ counters?)$/;
const RX_PUT_BACK = /^put (a|an|one|two|three|\d+) cards? from your hand on (?:the )?(top or bottom|bottom|top) of your deck$/;

/* PUTTING COUNTERS ON A PERMANENT YOU CONTROL.

   THE KIND IS READ OFF THE PRINTED LINE and mapped to the storage key the
   engine ALREADY reads — never invented, and never widened to "whatever
   word came before 'counter'". A counter kind nothing reads is a counter
   that does nothing, filed `full`, which is the no-op blind spot at its
   purest; an unrecognised kind REFUSES and leaves the card unclaimed.

   Each of these five is genuinely consumed somewhere:
     steam  a weapon's `needSteam` activation, Plasma Barrel Shot, and
            `ctrTick` — the counter clock (v4.23)
     rust   `rustedThrough` — the piece shatters at its printed threshold
     aim    the `aim` condition, and Drill Shot's piercing
     pow    `powCtr` on a weapon swing, and the idle-counter wipe
     verse  `ctrTick`

   `+1{p}` IS THE PRINTED SPELLING OF `pow`. Mapping a printed form onto
   an existing field is reading; adding a key here without a reader
   would be parsing ahead of wiring.

   `verse` JOINED AT v4.23, AND ITS READER IS WHY IT MAY. Malefic
   Incantation's counters used to live on the BOARD ENTRY as `b.verse`,
   ticked by an inline regex over raw text inside `execute` — a SECOND
   storage for one card's counters, and v3.58's inline-reader defect.
   `ctrTick` reads the printed line for both cards that print the clock,
   so the counter goes in the one bag everything else already reads and
   the entry field is retired. Measured before adding it: exactly three
   records' parse moves, all Malefic Incantation, and no pool record
   prints "put a verse counter on …" for `ctrPut` to newly claim. */
const CTR_KINDS = {"steam":"steam", "rust":"rust", "aim":"aim", "+1{p}":"pow", "verse":"verse"};
/* WHAT A FILTERED ARSENAL DESTROY MAY NAME (v4.62). Wreck Havoc prints
   "destroy a DEFENSE REACTION in their arsenal" and the unrestricted
   `foeArsDestroy` sits two rules away, so an open reading is that op wearing
   a restriction it does not enforce — v2.30's arrow buff on a sword, one zone
   over. The vocabulary is CLOSED for `CTR_KINDS`' reason: a printed word only
   belongs here once something CONSUMES it, and `runOps` refuses a key it does
   not know rather than destroying whatever is there (v2.04 — `reduce` is fed
   by JSON off a wire). Measured over 797 records the pool prints one subject. */
const ARS_DESTROY_TYPES = {"defense reaction": "dr", "defence reaction": "dr"};
const CTR_WORDS = {a:1, an:1, one:1, two:2, three:3, four:4, five:5, six:6};
const RX_CTR_PUT = /^put (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? on (.+)$/;
/* WHAT A COUNTER CLAUSE MAY NAME, AND WHY AN EMPTY ANSWER REFUSES (v4.44).

   `pickSubject` answers `{}` for a bare "card" and is RIGHT to: a zone
   pick's subject genuinely can be any card in that zone (v3.53, Pass
   Over). A COUNTER clause is a different question — its candidates are
   the board AND the gear (v3.55) — so an unrestricted filter there claims
   every permanent the seat controls, which is the sev-3 the closed
   subject vocabulary exists to prevent.

   MEASURED OVER THE PINNED POOL: of the sixteen records that emit a
   counter put or wipe, the printed subjects are "sword", "aura with
   ward", "Hyper Driver" and "weapons" — and NOT ONE answers `{}`. So the
   guard costs no card today and refuses the shape rather than admitting
   everything, which is the direction v2.29 chose for every unreadable
   subject.

   FIX THE FAMILY, NOT THE MEMBER YOU FOUND (v4.21): all three counter
   readers ask this, so the put that has been live since v3.55 gains the
   same refusal as the two arriving here. */
function ctrSubject(raw){
  const subj = String(raw || "").trim()
                 .replace(/\s+you control\b/i, " ")
                 .replace(/^target\s+/i, "")
                 .replace(/\s+/g, " ").trim();
  const f = pickSubject(subj);
  if(!f || !Object.keys(f).length) return null;
  return f;
}

/* DISTRIBUTE — the pool's only ALLOCATION, and the only clause where the
   player splits one pool of counters across several permanents (v4.44).
   Glisten prints FOUR / THREE / TWO across its three pitches, so the
   number is read off the printed word like every other counter clause and
   no pool fixture is needed to prove it (v3.89's Shred, the second time
   the pool has settled a magnitude by itself). */
const RX_CTR_SPREAD = /^distribute (?:up to )?(a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? among any number of (.+)$/;
/* AND THE DELAYED WIPE ITS SECOND SENTENCE SCHEDULES. "Weapons you
   control" is evaluated AT THE END PHASE rather than at resolution, which
   is the whole reason this cannot be `wipeEnd`'s per-entry stamp (v3.66):
   sharpen removes counters "from IT", the piece it sharpened, and this
   removes them from every weapon the seat controls when the trigger
   fires — including one equipped after Glisten resolved. */
const RX_CTR_END = /^at the beginning of your end phase, remove all ([a-z+{}0-9-]+) counters from (.+)$/;

/* THE DELAYED-HIT SUBJECTS, CLOSED AND MEASURED (v4.41).

   Exactly two pool records print "the next time … this turn, …" and these
   are their two subjects. The value is the printed HERO GATE: Burn Up
   says "hits a HERO" and Banneret says a bare "you hit", and `onHit` /
   `onHitHero` are two lists precisely because a bare trigger fires on a
   hit at an ALLY and a gated one does not (v3.45). A third wording
   refuses the clause rather than being read as whichever of these two it
   most resembles — see the reader in `classifyClause`. */
const HITNEXT_SUBJ = {"an attack you control hits a hero": true, "you hit": false};

function classifyClause(raw){
  /* modal options print with a leading dash ("- Target dagger attack gets +3{p}") */
  const c = levelIdiom(clean(raw).toLowerCase().replace(/\.$/,"").replace(/^-\s*/,""));
  if(!c) return null;
  const R = (ops,extra) => Object.assign({status:"run",ops},extra||{});
  const NOOP = why => ({status:"noop",ops:[["noop",why]]});
  /* "PUT IT INTO YOUR SOUL AND <rider>" IS TWO OPS (v6.47, Prism's Heralds). The rider's
     own unanchored reader ("gain 1{h}", "create a ... token", "deal 1 arcane damage")
     matched first and the soul half was dropped, filed `full`. Split here, before any
     reader sees the line; a rider that cannot be read refuses the whole clause. */
  const soulAnd = c.match(/^put (?:it|this card) into your (?:hero'?s? )?soul and (.+)$/);
  if(soulAnd){
    const sub = classifyClause(soulAnd[1]);
    if(!sub || sub.status!=="run") return null;
    return R([["soulSelf"], ...sub.ops]);
  }
  /* ---- LAY LOW (v6.47, Prism reader 7) — two lines about a MARK -------------------------
     "If you are marked, you can't play this." is a play gate: `fx.playIf` {kind: "notMarked"}
     is hoisted in `fxParse` and answered by `effects.playIfOk` on both boards; the clause
     itself is accounted for here. "If the attacking hero is marked, their next attack this
     turn gets -1{p}." is the card's effect: the condition is asked as it resolves (the
     defence reaction's controller is the actor, so the attacking hero is `foe`) and the
     -N rides on that hero's `buffNext`, spent by their next attack and swept with the
     turn's grants. */
  if(/^if you are marked, you can't play this$/.test(c))
    return NOOP("a play gate — a marked hero cannot play this (playIfOk)");
  { const mk = c.match(/^if the attacking hero is marked, their next attack this turn gets -(\d+)\s*\{p\}$/);
    if(mk) return R([["markedFoeNext", -mk[1]]]); }
  /* HERALD OF JUDGMENT (v6.47): "the defending hero can't play cards from their banished
     zone until the end of their next turn" — a `foeNextTurn` lock, `noBanPlay`, live at
     once (the rest of this turn is inside "until the end of their next turn", the halving's
     reading) and read by `nextTurnBars` with the zone the card is played from. */
  if(/^the defending hero can't play cards from their banished zone until the end of their next turn$/.test(c))
    return R([["foeNextTurn", "noBanPlay", 0]]);
  /* A NAMED-KEYWORD GATE IS STILL A GATE, and "instead" still REPLACES
     inside one. The generic if/when/while handler below marks a conditional
     payload containing "instead" so `execute` suppresses the unconditional
     base op of the same kind — that is v2.32's Emeritus Scolding fix. The
     keyword-gated handlers (Reprise, High Tide, Surge) are the same shape
     wearing a keyword's name and each hand-rolled its own two lines, so not
     one of them read it. Overpower prints "Target weapon attack gains
     +4{p}. Reprise - ... INSTEAD it gains +6{p}" and the replacement parsed
     as an ADDITION: +10 where the card prints +6.
     One helper, so a fourth keyword gate cannot reintroduce the gap. */
  const GATED = (payload, cond) => {
    const sub = classifyClause(payload);
    if(!sub || sub.status!=="run") return null;
    if(/\binstead\b/i.test(payload)) sub.instead = true;
    return Object.assign(sub, {cond});
  };
  /* THE SUBJECT KEEPS ITS PRINTED CAPITALISATION, and it has to.
     `classifyClause` works on the LOWERCASED clause, but `optFilter`'s
     NAMED-CARD branch is anchored on a proper noun — "a Phoenix Flame",
     "a Nimblism" — because that is the only thing that tells a name from
     a common noun. Handed the lowercased text it answers `null`, so a
     reader that passes `c` straight through refuses every card whose
     subject is a name, and looks for all the world like the shape simply
     was not matched.

     v3.33's lesson from the other end: `classifyClause` lowercases, and a
     minted token wore the lowercased name to the board. Here the same
     lowercasing silently REFUSES instead of mis-naming. So the shape is
     matched on `c` (levelled, so the idiom table still reaches it) and the
     SUBJECT is recovered from the raw clause with the same pattern; a raw
     match that fails falls back to the lowercased capture, which is
     correct for every subject that is not a name. */
  const CASED = clean(raw).replace(/\.$/, "").replace(/^-\s*/, "");
  const cased = (rx, gi, fallback) => {
    const mm = CASED.match(new RegExp(rx.source, rx.flags.replace("i","") + "i"));
    return (mm && mm[gi] != null) ? mm[gi] : fallback;
  };
  let m;
  /* Activated abilities first. "Instant - Destroy this: Gain {r}" is a cost
     you pay, not an effect that fires on its own — matching it against the
     generic effect rules below would hand out the resource for free. The
     cost/effect split belongs to weaponCost and parseHeroPower. */
  /* A REACTION WINDOW IS AN ACTIVATION PREFIX TOO (v3.59). The guard
     listed `action` and `instant`; the pool also prints
     "Attack Reaction - <cost>: <effect>" on five records, and without
     them here the generic matchers below ate the whole line INCLUDING
     ITS COST. Prey Spotters' "Attack Reaction - Destroy this: Mark
     target opposing hero" was claimed by the loose `mark` matcher and
     filed `tier: full` — while `parseHeroPower` refuses the line, so
     `build.js` gives the piece NO powCard and neither board can reach
     it. A card that reports finished and cannot be activated at all is
     the no-op blind spot, and this is the unanchored-match half of it
     (v3.00's Stir the Aetherwinds, on an activation line).

     ANCHORED ON THE DASH, exactly like the existing prefixes: Widowmaker
     and Wreck Havoc print "Defense reactions can't be played to this
     chain link", which is a RESTRICTION and not an activation, and it
     has no dash to match.

     These four cards now report `part`, which is the truth. Building the
     route is a real job — see HANDOFF.md — and reading the payload
     before it exists is the never-parse-ahead-of-wiring rule. */
  if(/^(?:once per turn )?(?:action|instant)\s*[-—]/.test(c)){
    /* ONE WORDING FOR EVERY CARRIER (v5.47, QUEUE FEED 19). It reaches the
       feed on every ally deploy, and 26 pool cards carry it: allies,
       weapons, Bait and Teklovossen. "The weapon's attack" was false of
       all but the weapons. */
    if(weaponCost(raw)) return NOOP("it attacks through its own ability — the cost is paid each time it attacks");
    if(parseHeroPower(raw, true)) return NOOP("an activated ability — used from its own button");
    return null;
  }
  /* AND IT REFUSES OUTRIGHT, rather than deferring to the equipment
     reader like the two prefixes above. `parseHeroPower`'s PROBE form
     answers truthily for these lines, but `build.js` builds a powCard
     only from an `action`/`instant` line — so filing them `noop` as
     "read by the equipment reader" names a reader that does not run, and
     Stalker's Steps went straight from `part` to `full` while staying
     completely inert. That is the blind spot this guard exists to close,
     re-created one line further down.

     `null` is the truth: nothing reads these yet. Building the route is a
     real job across parser, build.js, judge and the trainer's offering
     path — see HANDOFF.md — and reading the payload first is the
     never-parse-ahead-of-wiring rule. */
  if(/^(?:once per turn )?(?:attack|defense) reaction\s*[-—]/.test(c)) return null;
  /* ---- whole-clause patterns -----------------------------------------
     These all begin with If/When but must be read as ONE unit. The if/when
     handler below splits on the first comma and would either fail to read
     the payload or lose the condition entirely, so they come first. */
  /* THE SAME BONUS-ARCANE POOL, PRINTED AS TWO SENTENCES (Stir the
     Aetherwinds). Upstream split "…as though it were an instant AND if it
     has an effect that deals arcane damage, instead…" into two, which is
     how anyone noticed that the single-sentence form was matched by an
     UNANCHORED rule further down and quietly swallowed the instant-speed
     grant with it. This reads the bonus half, which is the half the engine
     models; the grant itself is genuinely unbuilt and is left UNREAD
     rather than nooped — a noop counts as accounted for, and the card
     would go back to claiming it works.

     It belongs up here with the other whole-clause patterns: the if/when
     handler below splits on the first comma and would take the condition
     off, leaving a payload that means nothing on its own. */
  if(m=c.match(/^if it has an arcane damage effect, instead it deals that much arcane damage plus (\d+)$/))
    return R([["amp",+m[1]]]);

  /* IT SITS WITH THE WHOLE-CLAUSE PATTERNS, and that placement is the
     rule rather than a convenience: the loose payload matchers further
     down recognise words like "they discard a card", and a GRANT's quoted
     payload is made of payload language by construction — so read late,
     the grant is stolen by its own rider. Loot the Hold was: the discard
     matcher at the top of the loose block took it and fired on play.

     The anchor is unambiguous — a quote IMMEDIATELY after gets/gains/has,
     which is what "rider-only" means. A headed grant ("gets +3{p} and
     \"…\"", "gets go again and \"…\"") has its head in the way and is
     left to its own reader further down. */
  /* "YOUR NEXT <x> ATTACK THIS TURN GETS \"<granted ability>\"" — the
     RIDER-ONLY member of the qualified single-shot grant family (v3.45).
     Loot the Hold and Loot the Arsenal print no head at all: no pump for
     `buffNext` to read and no go again for `gaNext`, so neither reader
     matched and the quoted payload fell through to the loose matchers and
     fired ON PLAY.

     It reuses `buffQ` whole, as a grant of ZERO power carrying a rider —
     the entry shape is already `{amt, q, rider}`, the taker already
     gathers riders from the entries that matched, and the expiry is
     already there. A fifth side field would be a second description of
     one thing.

     AN UNREADABLE PAYLOAD REFUSES THE WHOLE CLAUSE, which is the point:
     both pool cards carry an "if you do" tail this project does not read,
     so they claim nothing — and, critically, nothing fires on play. The
     shape is still recognised, so the audit can see the clause was read
     and `quotedUnread` names the rider that was not. */
  if(m = c.match(/^(?:your|the) next([^.]*?)\b(non-attack|attack)\b([^.]*?)\s*(?:gets?|gains?|has)\s*["\u201c\u2018']/)){
    const q0 = attackQual(m[1], m[3]);
    if(!q0) return null;
    let full = Object.assign({}, q0);
    if(m[2] === "non-attack"){ delete full.aac; full.nonAtk = true; }
    else full.atk = true;
    const ro = quotedRider(c);
    if(!ro) return null;
    /* THE GATED HALF RIDES ALONGSIDE (v3.95) — `condOnHit` is the shape
       the engine already uses for a conditionally granted on-hit ability
       (v3.10), and it is re-checked at the HIT rather than at declaration,
       which is the only moment "if you do" can be answered. */
    const _r = ro.heroOnly ? {onHitHero: ro.ops} : {onHit: ro.ops};
    if(ro.condOnHit && ro.condOnHit.length) _r.condOnHit = ro.condOnHit;
    return R([["buffNext", 0, full, _r]]);
  }

  if(/^when this is discarded at random, put it on the bottom of (?:its owner'?s?|your) deck$/.test(c))
    return NOOP("it applies whenever this is discarded");
  if(/^when you win a clash revealing this, deal \d+ damage to the other hero$/.test(c))
    return NOOP("reveal payoff — fires if this is the card revealed on a winning clash");
  /* THREE `noop`s STOOD HERE AND ALL THREE ARE GONE (v4.23) — the two
     halves of Malefic Incantation's verse unwind and the shared
     "when it has none, destroy it". They pointed at an inline regex in
     `execute` that read one card's raw text, so the CLAIM was true for
     that card and false for the four Hyper Driver records printing the
     identical sentence: v3.16's rule, that a noop must describe the
     clause in front of it and never a sibling. `fx.ctrTick` and
     `fx.emptyDies` read the printed line for both cards, so these
     clauses are read rather than credited, and a card whose payload has
     no reader now leaves them visibly unread. */
  /* COLD SNAP — BUILT, and this comment used to say it was not (v3.40).

     It was a `noop` until v3.02 for reasons that had already stopped being
     true in v2.71 ("the dummy pays no costs"; "freeze taxes a play the
     dummy never makes") — facts about a training prop rather than about
     the rules. **A `noop` COUNTS AS ACCOUNTED FOR**, so Cold Snap reported
     `tier: full` while doing nothing at all: the no-op blind spot, on
     Iyslander's signature card. That lesson is why this note survives.

     WHAT REPLACED IT is the recorded ruling, in full — "target hero may
     pay {r}; if they don't, freeze a card in their arsenal or an ally they
     control until the start of your next turn" — as `payOr` with `freeze`
     as its else-payload, a `_frozenBy` stamp honoured by
     `playableFromZone` and by the activation gate on both boards, and a
     thaw at the start of the freezing seat's next turn.

     THE COMMENT OUTLIVED THE GAP BY SEVERAL VERSIONS, which is its own
     lesson: a long confident note saying a card is deliberately unbuilt,
     sitting directly above the code that builds it, is worse than no note
     — it sends the next reader looking for work that is done. When you
     close a recorded gap, delete the record of it. */
  /* RULING (Saltwater Swell): "reveal the top card of your deck" and "if
     it's blue, pitch it" are two SEPARATE printed clauses, but reading them
     apart breaks on an ATTACK card — the generic conds loop that would
     check "it's blue" runs BEFORE the reveal happens at declaration (see
     the "Declaration-time ops" comment in execute()), so it would always
     see last card's stale reveal, or none. One atomic op — read here as a
     single unit, same rule that keeps other if/when patterns off the
     generic splitter — checks the SAME n.revealed the reveal op just set,
     in the same declOps pass. */
  /* "EQUIP A <NAME> TOKEN" (v4.15). Measured across every pool record,
     FOUR print it — Orb-Weaver Spinneret x3 and Arakni's Orb-Weaver
     Agent — and all four name the same token, which is the pool's ONLY
     record typed both Token and Weapon. So the destination is not the
     board: `equipTok` files into the GEAR zone, and a token that is not
     equipment refuses there rather than landing somewhere nothing reads
     (v3.55's closed vocabulary, v3.07's token with no clock).

     THE NAME IS LOOKED UP, NOT PRINTED FROM HERE. `classifyClause` works
     on the lowercased clause and `resolveEntry` is case-insensitive, so
     the capture finds the record and `dbName` supplies the printed form
     at the mint — the same split the `token` op has kept since v3.33. */
  if(m=c.match(/^equip an? ([a-z][a-z' -]*?) token$/))
    return R([["equipTok", m[1].trim()]]);
  if(m=c.match(/^if it is (red|yellow|blue), pitch it$/))
    return R([["revColorPitch", COLOR_PITCH[m[1]]]]);
  if(/^if you win, this gets \+\d+\s*\{d\}(?: until end of turn)?$/.test(c))
    return NOOP("clash payoff — the defence step applies this to the clash's winner");
  /* RULING (Reaping Blade): a static lock — the hero ahead on life can't gain
     any. The life op checks it before healing. */
  if(/^if a hero has more \{h\} than (?:any|each) other hero, they can'?t gain \{h\}$/.test(c))
    return R([["lifeLock",1]]);
  /* RULING (Pyroglyphic Protection): prevents arcane PER SOURCE while it is in
     play — ten runechants popping are ten sources, so ten prevented. Distinct
     from ward/awd, which is a single pool that drains. */
  if(m=c.match(/^if (?:your hero|you) would be dealt arcane damage, prevent (\d+) (?:arcane damage that source would deal|of that damage)$/))
    return R([["arcShield", +m[1]]]);
  /* Cost reductions are read by boardRed / runeRed inside effCost, before the
     pitch prompt — they are not effects that fire on resolution. Both must sit
     above the if/when handler, which would otherwise split them and fail. */
  if(/^if you control (?:a|an) [a-z' -]+, this costs \{r\} less to play$/.test(c))
    return NOOP("a cost reduction — taken off the price when it is played");
  if(/^this costs \{r\} less to play for each runechant(?: token)? you control$/.test(c))
    return NOOP("a cost reduction — taken off the price when it is played");
  /* THE MARK DISCOUNT (v3.96) — `parser.markRed` reads it inside `effCost`
     for the same reason its two neighbours above do: a discount is applied
     when the card is PAID for, never as an op on resolution. It is a
     `noop` only now that `effCost` actually carries it; filed earlier it
     would have been the no-op blind spot at its purest. */
  if(/^if the defending hero is marked, this costs (?:\{r\})+ less to play$/.test(c))
    return NOOP("a cost reduction — taken off the price against a marked defending hero");
  /* The clash block reads "the winner creates a <X> token" off the card's own
     text at declaration and routes the token to whoever won. */
  if(/^the winner creates? (?:a|an|\d+) [a-z' -]+ tokens?$/.test(c))
    return NOOP("clash payoff — the clash block creates this for whoever wins");
  /* ---- A CONDITIONAL WEAPON STATIC (v3.58) --------------------------
     "If <condition>, this card's attacks get <payload>." THREE pool cards
     print it and all three are weapons:

       Mandible Claw      if you've discarded a 6+ {p} card this turn
       Searing Emberblade if you control 2 or more Draconic chain links
       Star Fall          if you've played a Lightning card this turn

     Until v3.58 Mandible Claw's was a NOOP here whose reason named an
     inline `from==="weapon"` regex in `execute` — one card's rider,
     hand-written, with the other two unread. That is the golden rule
     broken twice over: a card special-cased by name, and a `noop` filed
     for a clause that has real behaviour.

     NOTHING NEW IS NEEDED TO RUN IT. `execute`'s condition loop already
     handles `ga` and `self` specially, and a weapon swing goes through
     `execute` with `attacking` true — so the payload reads as ordinary
     ops and the EXISTING gate machinery applies them at the swing, which
     is exactly when the card says. The conditions were already there too
     (`discard6`, `drac2`); only Star Fall's needed writing.

     `wpnOnly` RIDES ON THE CLAUSE, because "this card's ATTACKS" is not
     "this card". Without it the bonus would also fire when the same piece
     is activated for a non-attack ability — the wrong route, and the
     distinction v3.44 had to make for allies. */
  if(m=c.match(/^this'?s attacks? (?:gets?|gains?|has|have) (.+)$/)){
    const tail = m[1].trim();
    const ops = [];
    const pm = tail.match(/^\+(\d+)\s*\{p\}(?:\s+and\s+go again)?$/);
    if(pm){ ops.push(["self", +pm[1]]); if(/go again/.test(tail)) ops.push(["ga"]); }
    else if(/^go again$/.test(tail)) ops.push(["ga"]);
    /* an unreadable payload refuses rather than claiming the clause */
    if(!ops.length) return null;
    return R(ops, {wpnOnly:true});
  }
  /* ---- THE "+1{p} COUNTER" FAMILY ------------------------------------
     Eight pool cards move +1{p} counters around, and the Dawnblade is the
     one that EARNS them:

       "The second time this hits each turn, put a +1{p} counter on it."
       "At the beginning of your end phase, if this hasn't hit this turn,
        remove all +1{p} counters from it."

     RULING (user, 2026-08-09): the counters PERSIST and accumulate across
     turns. The removal clause only makes sense under that reading — it is
     there precisely to punish a turn where the blade never connected. So
     the blade grows while you keep hitting with it and resets to printed
     the first turn you do not.

     Both clauses are SCHEDULES, not on-play effects, so fxParse hoists
     them out of `fx.ops`: left there, `runOps` would hand over the counter
     the moment the weapon was activated, before it had hit anything.

     The ordinal is read off the text rather than assumed to be "second" —
     the clause names its own number, and picking it here would be
     inventing card text. Two swings is also exactly what Dorinthea's
     ability allows in a turn, which is why the blade rewards its second
     hit and not its third; that is the card's design, not a coincidence
     to hardcode. */
  if(m=c.match(/^the (first|second|third|fourth|fifth) time this hits each turn, put an? \+(\d+)\s*\{p\} counter on it$/))
    return R([["hitCounter", ORDINAL[m[1]], +m[2]]]);
  if(/^at the beginning of your end phase, if this hasn'?t hit this turn, remove all \+\d+\s*\{p\} counters from it$/.test(c))
    return R([["wipePowIfIdle"]]);
  /* ---- "IF THIS HAS NO <K> COUNTERS, PUT A <K> COUNTER ON IT" (v4.63) --
     > "Action - {r}{r}: If this has no steam counters, put a steam
     >  counter on it. Go again"             — PLASMA BARREL SHOT, Dash's

     The pool's only record of the shape, and for fourteen versions its
     powCard was WRITTEN BY HAND in `build.equipPiece` — cost, text and
     all — because nothing here read a word of it (`classifyClause`
     answered null for the whole line and for each half). v3.58's
     inline-reader shape, left standing and recorded
     (`steam-build-powcard-handwritten`).

     IT IS A WHOLE-CLAUSE READER, ABOVE THE if/when HANDLER, AND THE
     REASON IS "IT". That handler splits on the first comma and hands the
     payload over alone, where "put a steam counter on IT" has no
     antecedent — the pool prints that pronoun meaning the ARROW that was
     put (Crow's Nest), the TOKEN just created (Spectral Manifestations)
     and the SWORD sharpened (Edict of Steel's reminder). Inside this one
     sentence the gate's subject is the only noun before it, so "it" is
     THIS, and the only place that can see both halves at once is here.
     v2.33's Bull's Eye Bracers trap, answered by reading the sentence
     whole rather than guessing the pronoun.

     `ctrSrc` IS NOT `ctrSelf`. That one stamps counters on a card that
     is ENTERING the arena, applied at the board-placement site; this one
     puts them on a permanent that is ALREADY THERE — the piece the
     resolving ability belongs to, found back off its `gp`/`bp` uid by
     `abSourceUid`. Two events, two ops (v3.40's rule).

     THE GATE IS A CONDITION, NOT A PROPERTY OF THE OP, so `execute`'s
     condition loop is what decides whether it runs — which is the
     machinery every other printed "if" already rides on, and what lets
     the legality (`abCtrGateFails`) read the SAME parse rather than a
     stamp. Both kinds go through the closed `CTR_KINDS` vocabulary in
     the GUARD (v3.57): an unknown kind falls through to refuse. */
  if((m=c.match(/^if this has no ([a-z+{}0-9-]+) counters?, put (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? on (?:it|this)$/))
     && CTR_KINDS[m[1]] && CTR_KINDS[m[3]]){
    const cn = CTR_WORDS[m[2]] != null ? CTR_WORDS[m[2]] : parseInt(m[2], 10);
    if(cn > 0) return R([["ctrSrc", {kind: CTR_KINDS[m[3]], n: cn, label: m[3]}]],
                        {cond: "noCtr:" + CTR_KINDS[m[1]]});
  }
  /* ---- "UNTIL END OF TURN, IF ONE OR MORE CARDS WOULD BE PUT ON TOP OF A
     DECK, INSTEAD THEY'RE PUT ON THE BOTTOM" (v4.65) — TOPSY TURVY, Arakni's
     Head piece, the pool's only replacement effect over a ZONE MOVE.

     IT IS ONE OP AND IT IS GAME STATE. "A deck" names no seat, so it covers
     BOTH decks — Hyper Inflation's `costTax` shape (v4.06) rather than a side
     grant — and `parser.deckTopTo` is the ONE reader every writer that puts
     a card on top of a deck asks. The window is printed ("until end of
     turn") and is swept at the end phase of whichever turn it was made in;
     the card is an Instant, so that can be the opponent's.

     READ WHOLE, ABOVE THE if/when HANDLER: the clause OPENS with its window,
     and the "if … instead" inside it is the replacement's own shape rather
     than a gate on a payload. Both apostrophe spellings read (v3.36). */
  if(/^until end of turn, if one or more cards would be put on top of a deck, instead (?:they'?re|they are) put on the bottom$/.test(c))
    return R([["deckFlip", 1]]);
  /* "THEN IF …" (v4.72) — ICE ETERNAL, the pool's only clause that opens
     with "Then": "Then if this was fused, deal arcane damage to that hero
     equal to the number of Frostbites they control."

     THE LEADING "THEN" DEFEATED THE HANDLER BELOW, AND THE GATE WENT WITH
     IT. Measured: "then if this was fused, draw a card" answered an
     UNCONDITIONAL draw — a loose matcher claimed the payload and the
     condition vanished, which is the one shape the fairness sweep cannot
     see (v3.57). Latent only because Ice Eternal's payload had no reader;
     building that reader without this would have shipped a free fused
     rider (v3.72: a source makes a latent defect reachable).

     "THEN" ORDERS THE PAYLOAD AFTER THE SENTENCE BEFORE IT, and `execute`
     answers `fx.conds` BEFORE it runs `fx.ops` (v3.60) — so the gate rides
     as a LATE condition (`way:`), the one pass that runs after the ops,
     and the Frostbites the first sentence created are there to be counted.
     Only a gate that pass can answer is accepted; anything else REFUSES
     rather than dropping its condition. */
  if(m = c.match(/^then (if [^,:]+[,:] ?.+)$/)){
    const inner = classifyClause(cased(/^then (if [^,:]+[,:] ?.+)$/, 1, m[1]));
    if(!inner || inner.status !== "run" || inner.cond !== "fused" || inner.onHit) return null;
    return Object.assign({}, inner, {cond: "way:fused"});
  }
  /* "DEAL ARCANE DAMAGE TO THAT HERO EQUAL TO THE NUMBER OF <TOKENS> THEY
     CONTROL" (v4.72) — the amount is a COUNT of a named permanent on the
     damaged hero's board, taken when the op runs. "That hero" is the target
     the sentence before named, which on this card is the opponent — the
     same reading the token under "target hero's control" gets. The NAME
     keeps its printed capitalisation (v3.53) and the plural is dropped;
     `runOps` counts board entries by that name. */
  if(m = c.match(/^deal arcane damage to (?:that hero|them) equal to the number of ([a-z][a-z' -]*?)s they control$/)){
    const nm = cased(/^deal arcane damage to (?:that hero|them) equal to the number of ([A-Za-z][A-Za-z' -]*?)s they control$/i, 1, m[1]);
    return R([["arcaneCount", {name: nm.charAt(0).toUpperCase() + nm.slice(1), side: "foe"}]]);
  }
  /* `WHENEVER` IS `WHEN`'S SPELLING OF THE SAME TRIGGER (v4.84), and the
     handler knew only `when`. So every "Whenever …" sentence fell through
     to the loose payload rules below: Teklovossen's "Whenever this attacks
     a hero, they discard a card" read as a bare discard with its trigger
     and its HERO gate gone, and three hero passives read as a loose token
     or Runechant op nothing used. Found by `npm run unanchored`, which
     sees `.test(c)` rules as well as `c.match` ones. Measured: exactly
     four records' parse moves (v3.33), and no deck card. */
  if(m=c.match(/^(?:if|when(?:ever)?|while) ([^,:]+)[,:] ?(.+)$/)){
    /* THE RECURSION CARRIES THE RAW TAIL (v4.22). `m` was matched against
       `c`, which is LOWERCASED — so recursing on `m[2]` hands the inner
       call text whose printed capitalisation is already gone, and every
       reader below that needs a proper noun to tell a NAME from a common
       noun answers `null`. It looks exactly like a pattern that simply
       did not match.

       v3.53's lesson one recursion deeper: there the lowercasing ate a
       printed name at the top level, here it ate one INSIDE a gate. The
       tail is recovered from the raw clause with the same shape, and
       `cased` falls back to the lowercased capture when the two diverge —
       correct for every payload whose subject is not a name. Re-levelled
       on entry, because `classifyClause` levels its own input (line ~327),
       so nothing depends on the caller having done it.

       MEASURED over all 797 records: exactly ONE record's parse moves,
       and it is the card this was found on. */
    const cond=m[1], rest=classifyClause(cased(/^(?:if|when(?:ever)?|while) [^,:]+[,:] ?(.+)$/, 1, m[2]));
    if(!rest) return null;
    /* A noop inner is already accounted for elsewhere (a keyword the engine
       carries, a cost the reader applies). It does nothing either way, so pass
       it through rather than throwing the whole clause away —
       "When this attacks, intimidate." was failing for exactly this reason. */
    if(rest.status!=="run") return rest;
    /* "INSTEAD" REPLACES, it does not add. Emeritus Scolding reads "Deal 2
       arcane damage. If played during an opponent's turn, INSTEAD deal 4" —
       parsed as an addition that is 2 + 4 = 6 when the card prints 4. Flag
       it here; execute suppresses the base op when the condition fires. */
    if(/\binstead\b/i.test(m[2])) rest.instead = true;
    /* WHOSE ATTACK? (v3.46) — the on-ATTACK twin of v3.45's `heroOnly`.
       "When this ATTACKS A HERO" is a trigger with a printed subject, and
       the wrapper was consumed and thrown away: Mocking Blow booed the
       crowd and Path of Same Ends dealt its arcane "to them" while
       attacking an ALLY, where there is no them.

       It is set BEFORE the cond dispatch below, so whichever branch
       returns carries it — every one of them `Object.assign`s onto this
       same object. 32 pool clauses print a BARE "when this attacks" and
       are untouched: a bare trigger fires on any attack, which is the
       distinction v2.12 named (a trigger is not a gate). */
    if(/\battacks?\s+a\s+hero\b/.test(cond)) rest.atkHero = true;
    /* AND A BARE "WHEN THIS ATTACKS" FIRES ON DECLARATION (CR 7.2, v4.08).
       The trigger was flattened into `fx.ops` and rode to RESOLUTION with
       the attack, so Vexing Malice's 2 arcane landed AFTER the swing's own
       damage and Spellblade Assault's Runechants reached the board after
       the defend step had already been declared against an empty one.

       IT IS A SEPARATE FLAG FROM `atkHero`, not a widening of it: a bare
       trigger fires on ANY attack-target and a hero-gated one does not
       (v3.46), so collapsing them would fire these three off a swing at
       an ally — which is the direction v3.46 exists to stop. Only the
       WHEN form: `if`/`while` reach this same branch and are gates. */
    if(/^when/.test(m[0]) && /^this attacks$/.test(cond.trim())) rest.onAtk = true;
    /* ARSENAL FACE-UP. Azalea's arrows fire when put FACE UP into the
       arsenal, which is NOT the end-of-turn arsenal step (that sets face
       DOWN). Three printed phrasings, one trigger:
         "this is put face-up into your arsenal"
         "this is put into your arsenal face up"     (Ridge Rider Shot)
         "this is put or turned face up in arsenal"  (Spire Sniping) */
    if(/\b(?:put|turned)\b/.test(cond) && /\barsenal\b/.test(cond) && /face.?up/.test(cond))
      /* TURNING IS NOT PUTTING, and the printed word is what says so
         (v3.72). Spire Sniping alone says "put OR TURNED"; every other
         arsenal trigger in the pool says "put", and Bravo's ability is
         the pool's only card that TURNS one face up. Read off the clause
         rather than defaulted either way: defaulted true, four arrows
         gain a bonus their text never grants; defaulted false, Spire
         Sniping loses a printed line of play. */
      return Object.assign(rest,{arsUp:true, arsUpTurn:/\bturned\b/.test(cond)});
    /* FACE-UP FROM THE **DECK** (v3.79) — Back Alley Breakline:
       "When an activated ability or action card effect puts this face-up
        into a zone FROM YOUR DECK, gain 1 action point."

       A DIFFERENT TRIGGER FROM THE ONE ABOVE, not a variant of it. That
       one fires on any face-up put; this one fires ONLY when the card
       came off the deck, so reading it as `arsUp` would pay an action
       point every time the card is set face up out of the HAND — an
       action point is the most valuable thing in the game to hand out
       wrongly (v2.31's go again, one resource over).

       "INTO A ZONE" IS DELIBERATELY GENERIC AND THE ARSENAL IS THE ONLY
       ONE REACHABLE. Measured: Azalea's hero ability is the sole thing in
       the pool that puts a card face-up from a deck, so the honest
       reading is the event that exists — and a wider zone has no site to
       fire at. */
    if(/\bputs? this face.?up\b/.test(cond) && /\bfrom your deck\b/.test(cond))
      return Object.assign(rest, {deckUp: true});
    /* "this hits A MARKED HERO" is a COMPOUND gate — on-hit AND the target
       being marked — and it must be caught before the generic /hits?/
       catch-all just below, or the marked half is silently lost and the
       payload (Mark of the Black Widow's forced banish) would fire on
       every hit regardless of marking. Same family of bug as the fusion
       compound gate: checking one half first drops the other. */
    /* "WHEN THIS LEAVES THE ARENA, …" IS A DEPARTURE TRIGGER, and until
       v3.00 the trainer had no arena-departure schedule, so the payload
       was queued on PLAY — Act of Glory handed you its +6{p} the moment
       the aura landed instead of when it left. That is the whole drawback
       of Suspense inverted into a bonus: you are meant to WAIT.

       Tagged rather than run, exactly like `onHit`, so the site that
       destroys the permanent fires it. */
    /* "ENTERS **OR** LEAVES" IS TWO OCCASIONS, NOT ONE (v3.07). The test
       above is for "leaves", and it matched the compound wording first —
       so the whole payload was filed as a departure and the ENTRY was
       thrown away. Two pool cards print it, and on Booze! that was the
       card's only effect: with nothing consuming `onLeave` either, the
       crowd booed ZERO times for a card whose printed job is to boo
       twice. For Lyath that is a Might token per boo, which is his whole
       engine.

       Flagged on both, and `fxParse` pushes the op into `fx.ops` and
       `fx.onLeave` alike — one printed trigger, two occasions it fires
       on, not one value read by two rules (which is v2.30's bug and the
       opposite mistake). */
    if(/\bleaves the arena\b/.test(cond)){
      /* A GATED LEAVE-TRIGGER READS (v4.30), AND v3.57 REFUSED IT FOR TWO
         REASONS — one of which the engine has since falsified.

         REASON ONE WAS A REAL GAP AND IS BUILT. The dispatcher had no
         branch for a condition riding with a leave payload, so the gate
         would have been silently DROPPED and the payload fired
         unconditionally — the COND-BYPASSED shape, and one `npm run
         fairness` cannot catch, because its model needs an unconditional
         TWIN to compare against and a vanished gate leaves none. The
         entry now rides in `fx.condOnLeave`, which `effects.leavePayout`
         evaluates at the exit against a CLOSED vocabulary (v3.96's rule
         for `condOnHit`, one trigger over): a condition the evaluator
         does not know answers FALSE, which is weaker than printed and
         visible, and `test/leavearena.test.js` fails the day the pool
         emits one that is not named.

         REASON TWO STOPPED BEING TRUE, AND IT WAS THE ONE DOING THE WORK.
         It read: "`fx.onLeave` HAS EXACTLY ONE CALLER, `tickSuspense` …
         so nothing in this engine can make it leave the arena at all."
         `sweepArena` became a second caller at **v3.20**, and **v4.29**
         wired the five exits somebody else can force — including the
         board->grave destroy Condemn to Slaughter reaches across a table.
         Waning Vengeance can leave the arena now, so the clause has an
         occasion to fire. A recorded reason is only as good as the day it
         was measured (v3.69), and this is the second half of one going
         stale underneath a conclusion that was right when it was written.

         MEASURED, BOTH TIMES: Waning Vengeance is the pool's ONLY gated
         leave-trigger — 3 records, all three printings — so nothing was
         ever shipped wrong and nothing else moves.

         The UNGATED wording is untouched: Booze!, Lyath's boo and the
         enters-or-leaves pair all still read. */
      return Object.assign(rest, /\benters?\b/.test(cond) ? {onLeave:true, onEnter:true} : {onLeave:true});
    }
    /* ---- AN ALLY DYING IS AN EVENT (v3.46) ----------------------------
       Exactly ONE pool record prints a death trigger — Oysten, Heart of
       Gold, "When this dies, create a Gold token" — and it sat unread
       because until v3.44 no ally could attack and until v3.45 nothing
       decided what an attack on one meant. It is in the Gravy Bones deck,
       so it is reachable now rather than hypothetical.

       Tagged rather than run, exactly like `onHit` and `onLeave`, so the
       site that files the corpse fires it. */
    if(/^this dies$/.test(cond)) return Object.assign(rest,{onDeath:true});
    /* ---- "WHEN THIS IS CHARGED TO YOUR SOUL" (v4.41) -----------------
       > "Solflare - When this is charged to your soul, the next time you
       >  hit this turn, gain 1{h}."      — BANNERET OF SALVATION, Boltyn

       `boostBanish`'s shape ONE COST OVER (v3.56): a schedule that fires
       on a card its controller never PLAYED, out of a zone nothing else
       triggers from. Charge sends a card from the hand to the soul as an
       additional cost of some OTHER card, so this card's own text has to
       be read at the moment it leaves — and `execute` has had exactly one
       such site since v4.33 built the offer.

       IT IS TAGGED, NEVER RUN, and that is the whole of why: left in
       `fx.ops` the 1{h} lands when Banneret is PLAYED as an attack, which
       is v3.07's suspense bug — a printed condition collected as a bonus,
       and precisely what v4.21 found this card doing before it refused.

       THE OLD WORDING IS READ TOO. v4.21's own comment quotes this line as
       "charged to your HERO'S soul" and the database prints "charged to
       your soul" today — upstream moved under the note (v3.00), and both
       populations coexist while caches turn over, so the anchor admits
       either. */
    if(/^this is charged to your (?:hero'?s? )?soul$/.test(cond.trim()))
      return Object.assign(rest,{onChargeSoul:true});
    if(/^this hits a marked hero$/.test(cond)) return Object.assign(rest,{cond:"marked", onHit:true, heroOnly:true});
    /* ---- WHOSE HIT? (v3.45) --------------------------------------------
       CR 1.4.5 makes an ALLY an attack-target, so "hits" and "hits a HERO"
       stopped being the same event the moment an ally could be attacked.
       The pool partitions cleanly: 19 records print "hits a hero" (or
       "hits them", the same claim with the noun resolved) and 13 print a
       bare "when this hits" — Illuminate goes to the soul on ANY hit,
       Mauvrion Skies forges its Runechants on any hit.

       Driven before this existed: Infecting Shot's "When this hits a
       HERO, create a Bloodrot Pox token under their control" fired off a
       hit on Barnacle, an ALLY. Stronger than printed, live at the table,
       and invisible to every tool here — coverage counts the clause
       consumed and the fairness sweep does not model attack-targets. */
    /* ---- AND WHOSE HIT IS IT? THE SUBJECT (v4.24) --------------------
       `onHit` means "when THIS hits". The test above was unanchored, so
       any `when …hits…` condition was filed as the RESOLVING card's own
       trigger whatever the sentence actually named — v3.63's "a damage
       clause can name a subject", one clause up, and v2.33's Bull's Eye
       Bracers trap in a trigger instead of a payload.

       MEASURED — the pool prints SEVEN distinct on-hit subjects and FOUR
       of them are third person:

         a dagger you own hits a hero            Arakni, Tarantula (v3.77)
         a weapon attack you control hits        Refraction Bolters (v3.93)
         a mechanologist attack … hits a hero    BOOM GRENADE — mis-filed
         nasreth hits a hero                     Nasreth, the Soul Harrower

       The first two are BUILT, each on its own route, and neither reaches
       here. Boom Grenade's was filed into `fx.onHitHero` — a list read
       only from `pend`, which an ITEM never opens — so the clause read
       `run`, counted as covered, and did nothing. The card is LIVE in
       Dash's deck.

       IT REFUSES rather than being routed, and the refusal is the honest
       report: the payload prints "destroy this AND deal N damage", the
       destroy is dropped by the payload reader below, and a watcher route
       for a played attack action card does not exist yet. Claiming it
       would file the card `full` with an unbounded repeatable 4 damage —
       stronger than printed, which is the direction that steals games. */
    if(/\bhits?\b/.test(cond)){
      if(!/^(?:this|it)\b/.test(cond)) return null;
      /* "WHEN THIS ATTACKS OR HITS" IS TWO OCCASIONS, ONE PAYLOAD (v6.46) — Murmuring Gloomblade,
         "When this attacks or hits, create a Runechant token". It was read as a hit trigger
         alone, so the attack made no Runechant: weaker than printed, found when the card was
         dealt. The "enters or leaves" precedent: the payload lands on BOTH lists, and the attack
         half fires at declaration like every bare "when this attacks" (`fx.onAtk`, v4.08). */
      const _both = /^when/.test(m[0]) && /^this attacks or hits$/.test(cond.trim());
      return Object.assign(rest,{onHit:true, heroOnly: /\bhits?\s+(?:a\s+)?(?:marked\s+)?hero\b|\bhits?\s+them\b/.test(cond)},
                           _both ? {alsoAtk:true} : {});
    }
    /* "IF THERE ARE NO CARDS IN YOUR SOUL" (v4.64) — Roaring Beam, the
       pool's only record, asked at the moment the card resolves. The
       SOUL is the charged cards under the hero, `sd.soul`, and nothing
       else; "your hero's soul" is the same zone spelled the long way
       (v4.48's two charge spellings). */
    if(/^there are no cards in your (?:hero'?s? )?soul$/.test(cond)) return Object.assign(rest,{cond:"soulEmpty"});
    if(/another attack action card this turn/.test(cond)) return Object.assign(rest,{cond:"atk"});
    if(/another non-attack action card this turn/.test(cond)) return Object.assign(rest,{cond:"non"});
    if(/6 or more \{p\}[^.]*pitch zone/.test(cond)) return Object.assign(rest,{cond:"pitch6"});
    if(/defended by fewer than 2 non-equipment/.test(cond)) return Object.assign(rest,{cond:"defLt2"});
    /* "DISCARDED THIS WAY" IS NOT "DISCARDED THIS TURN". Bare Fangs reads
       "draw a card then discard a random card. If a card with 6 or more
       {p} is discarded THIS WAY, ..." — it asks about the discard the card
       itself just made, not about the turn. Collapsing both to one
       condition let any earlier discard satisfy it, and because an attack
       reaches the graveyard at DECLARATION it could even be satisfied by
       the attacking card itself. Savage Feast says "as that cost", which
       is the same scoping in different words. */
    /* Savage Feast says it a third way — "was discarded AS AN ADDITIONAL
       COST TO PLAY IT" — which is the same scoping as "this way": the
       discard this card itself just made, not the turn's history. */
    if(/6 or more \{p\}[^.]*discard/.test(cond) && /this way|that cost|as an additional cost/.test(cond))
      return Object.assign(rest,{cond:"discard6way"});
    /* ---- "…THIS WAY" IS THIS CARD'S OWN RESOLUTION (v3.60) ------------
       Not the turn's history: the phrase means "by the effect I just
       resolved". Seventeen pool cards print it and eight already read —
       each hand-built with its own condition name (`discard6way`,
       `chargedPitch`, the reveal ops). This is the first one to go
       through a shared per-resolution TRACE instead.

       THE `way:` PREFIX IS LOAD-BEARING. `execute` evaluates `fx.conds`
       BEFORE it runs `fx.ops`, so a condition asking what its own ops did
       is otherwise answered against an empty trace — always false, on
       every card. The prefix is what lets the condition loop skip these
       and a LATE pass pick them up after the ops have run. */
    /* "IF DAMAGE IS DEALT THIS WAY" (v3.62) — Path of Same Ends, asking
       whether the arcane its OWN preceding clause just dealt actually
       landed. CR 7.5.5: prevented is not dealt, and the trace is recorded
       where the damage lands so that rule governs it without restating. */
    if(/^damage is dealt this way$/.test(cond)) return Object.assign(rest,{cond:"way:dealt"});
    if(m=cond.match(/^an? (yellow|blue|red) card is discarded this way$/))
      return Object.assign(rest,{cond:"way:discardPitch" + COLOR_PITCH[m[1]]});
    if(/6 or more \{p\}[^.]*discard/.test(cond)) return Object.assign(rest,{cond:"discard6"});
    /* THE OTHER PRINTED ORDER (v3.58). Every other card in the pool says
       "a card WITH 6 or more {p} IS DISCARDED"; Mandible Claw says
       "you've DISCARDED a card WITH 6 or more {p} this turn" — the same
       turn-history question with the two halves swapped, which the
       pattern above cannot see. Measured: it is the only card printing
       this order that reaches the condition reader (Run Roughshod prints
       it too and goes through `fx.playIf` instead).

       ANCHORED ON 6, not on `\d+`, because `discard6` names its threshold
       in the cond itself — a "4 or more" card mapped here would be
       answered against the wrong number, which is the silent direction. */
    if(/discarded a card with 6 or more \{p\} this turn/.test(cond))
      return Object.assign(rest,{cond:"discard6"});
    if(/^you attack with /.test(cond)) return rest;
    /* "WHEN THIS ENTERS THE ARENA" IS ITS RESOLUTION (v4.97), so the
       payload riding to on-play is the EXACT reading rather than the
       approximation this was flagged as: a permanent enters the arena at the
       moment it resolves into it. The note here said "the trainer has no
       leaves/enters-the-arena schedule"; leaving has had one since v3.20
       (`sweepArena`) and v4.29 (`leavePayout`), and its clauses are claimed
       by the `onLeave` readers above. Measured: Concealed Object is the only
       record that reaches this line, a permanent, and the drill pins that.

       THE LEAVE FORMS NEVER REACH HERE, and that is a premise rather than
       a guard: the `onLeave` readers above claim "this leaves the arena"
       and "enters or leaves" in every wording, so a refusal written here
       could not fire (v4.11). The drill pins the premise instead. */
    if(/^this enters the arena/.test(cond)) return rest;
    /* "When this is played, …" is just on-resolution, which is when every
       effect already fires — pass the inner clause (and its own condition)
       straight through.

       "If you do, …" used to be listed here as deliberately unread. As of
       v2.28 it IS read, but not by this function: an optional cost and its
       rider are two separate clauses, so they are paired in fxParse where
       the whole card is visible, and gated behind a `pick` prompt whose
       rider only fires when the cost was actually paid. Running it free
       is still the v2.04 bug; the difference is the prompt now exists. */
    if(/^(?:this is played|you play this|this attacks(?: a hero)?)$/.test(cond)) return rest;
    /* "When this defends, …" — the block step is a real trigger point. `onDef` (P8) carries an ungated payload to
       `fx.onDef`, which `effects.defendsTriggers` runs at the wall: left in `fx.ops` it waited for a PLAY, and
       On the Horizon is a Block — never played, so "look at the top card of your deck" never fired anywhere. */
    if(/^this defends(?: an attack)?$/.test(cond)) return Object.assign(rest,{onDef:true});
    /* THE FOUR TRAPS (v3.08) — "when this defends AN ATTACK WITH …".

       Arakni's Den of the Spider, Lair of the Spider, Frailty Trap and
       Inertia Trap are a 2x2: two conditions over two payloads, and all
       four read `none` — the whole card, unparsed, because the qualifier
       on the attack fell past the anchored rule above.

       THE SUBJECT IS THE INCOMING ATTACK, NOT THIS CARD, and that is why
       neither reuses `pumped`. `pumped` asks whether MY attack was pumped
       above its own base and is resolved in `linkPumps` once the total is
       struck; these ask about the attack I am DEFENDING against, from the
       other seat, at the moment the trap resolves. Same words, opposite
       side of the chain — exactly the same-name-different-meaning trap
       `KNOWN_COLLISIONS` polices one layer up. */
    if(/^this defends an attack with go again$/.test(cond))
      return Object.assign(rest,{cond:"defGA"});
    if(/^this defends an attack with \{p\} greater than its base$/.test(cond))
      return Object.assign(rest,{cond:"defPumped"});
    /* "ATTACKS OR DEFENDS" IS ONE CLAUSE NAMING TWO EVENTS (v4.97), and the
       defend half was DROPPED — flagged `approx` and left there. Full of
       Bravado and Fyendal's Fighting Spirit, six records, every one `tier:
       full`, did nothing when they blocked: weaker than printed, which the
       one-sided sweep cannot see. The attack half stays where it was (the
       condition loop at declaration); `alsoDef` hands the same gated
       payload to `effects.defendsTriggers`, the one body both boards' walls
       call. `entersLeaves`' shape: one printed clause, two sites. */
    if(/^this attacks or defends$/.test(cond)) return Object.assign(rest,{alsoDef:true});
    /* RULING (Emeritus Scolding): a card played at instant speed during the
       opponent's turn gets the bigger effect — Iyslander's whole game. */
    if(/(?:is|was) played during an opponent'?s? turn/.test(cond)) return Object.assign(rest,{cond:"foeTurn"});
    /* RULING (Sigil of Suffering): +{d} once you've already dealt arcane */
    if(/you have dealt arcane damage this turn/.test(cond)) return Object.assign(rest,{cond:"arcDealt"});
    /* THE OTHER DIRECTION (Arcane Polarity x3, v3.40) — "if you have BEEN
       DEALT arcane damage this turn". A different question from the line
       above and it needed a different record: `hist.arc` is what the
       DEALER did, `hist.arcTaken` what the hero SUFFERED. Reading this as
       `arcDealt` would pay Blaze for burning the opponent rather than for
       being burned, which is the card backwards. */
    if(/you have been dealt arcane damage this turn/.test(cond)) return Object.assign(rest,{cond:"arcTakenTurn"});
    /* RULING (auras): non-attack actions that stay in play — so "played or
       created an aura this turn" is a countable fact about the board. */
    if(/you'?(?:ve| have) played or created an aura this turn/.test(cond)) return Object.assign(rest,{cond:"auraTurn"});
    if(/you'?(?:ve| have) created a card this turn/.test(cond)) return Object.assign(rest,{cond:"madeCard"});
    /* RULING: being booed is a per-turn state other cards test for */
    if(/you'?(?:ve| have) been booed this turn/.test(cond)) return Object.assign(rest,{cond:"booed"});
    /* "IF YOU'VE PITCHED A BLUE CARD THIS TURN" (v3.57) — the Illusionist
       package's own condition, and it maps EXACTLY onto the `pitchBlue<N>`
       evaluator that has existed since High Tide.

       THE EQUIVALENCE IS THE CR, NOT AN APPROXIMATION. CR 4.4.3c sends
       the pitch zone to the bottom of the deck in the end phase, so
       during a turn that zone holds exactly the cards pitched THIS turn —
       "pitched a blue card this turn" and "a blue card is in your pitch
       zone" are the same question asked twice. That is why this reuses
       the existing evaluator rather than adding a `hist` field: a second
       record of one fact is a second thing to keep in step.

       IT IS A DIFFERENT QUESTION FROM `blue` BELOW, which asks what you
       PLAYED. Pitched and played are two ways to spend a card and a card
       does only one of them — v3.40's rule that two directions of one
       event are two records, here as two fates of one card. */
    /* "IF YOU'VE PLAYED A <CLASS> CARD THIS TURN" (v3.58) — Star Fall.
       `hist.playTy` (v3.38) is the structured type words of every card
       played this turn, so the class is CAPTURED off the card rather than
       listed here — the same discipline `playedAnotherCls` follows.

       It is deliberately WIDER than `blue`/`red` beside it: those ask
       about a pitch VALUE and say "another", where this asks about a
       class and does not exclude the card being played. Read as one of
       those the card would be wrong in both directions. */
    if(m=cond.match(/^you'?(?:ve| have) played an? ([a-z]+) card this turn$/))
      return Object.assign(rest,{cond:"playedCls:"+m[1]});
    if(/you'?(?:ve| have) pitched a blue card this turn/.test(cond)) return Object.assign(rest,{cond:"pitchBlue1"});
    if(/you'?(?:ve| have) played another blue card this turn/.test(cond)) return Object.assign(rest,{cond:"blue"});
    if(/you'?(?:ve| have) played another red card this turn/.test(cond)) return Object.assign(rest,{cond:"red"});
    if(/you'?(?:ve| have) transcended this turn/.test(cond)) return Object.assign(rest,{cond:"transcended"});
    /* RULING: cards get a bonus "if played from arsenal" — the engine always
       knew which zone a card came from, it just had no condition for it. */
    if(/^(?:this was |it was |this is )?played from (?:your )?arsenal/.test(cond)
       || /^this was played from arsenal/.test(cond)) return Object.assign(rest,{cond:"arsenal"});
    /* RULING (Scar for a Scar): go again while you are behind on life */
    if(/you have less \{h\} than (?:an|the) opposing hero/.test(cond)) return Object.assign(rest,{cond:"lifeLt"});
    if(/you have more \{h\} than (?:them|an opposing hero)/.test(cond)) return Object.assign(rest,{cond:"lifeGt"});
    /* RULING: chain links are counted per turn, link 1 being the turn's first
       attack; Draconic is a talent printed alongside the other types. */
    if(m=cond.match(/you control (\d+) or more draconic chain links/)) return Object.assign(rest,{cond:"drac"+m[1]});
    if(/^this is attacking a marked hero/.test(cond) || /the defending hero is marked/.test(cond))
      return Object.assign(rest,{cond:"marked"});
    /* THE SAME MARK, THE OTHER PRINTED WORDING (v4.16). The pool prints
       both — "if this IS ATTACKING a marked hero" above, and Graphene
       Chelicera's "when this ATTACKS a marked hero" — which is v3.36's
       and v3.65's rule: an anchor that knows one spelling is a card
       waiting to be found.

       `atkHero` IS LOAD-BEARING HERE, NOT DECORATION. The evaluator asks
       `foe(n).marked` — a state on the opposing HERO, not on the
       attack-target — so without the flag this grants its go again off a
       swing at an ALLY whenever the hero happens to be marked, which is
       exactly the direction v3.46 built `atkHero` to stop. The flag line
       three hundred lines up matches a BARE "a hero" and cannot see the
       qualifier, so it is set here, where the qualifier is read.

       ONE POOL CLAUSE, MEASURED, and it is the token `equipTok` made
       reachable at v4.15 — Mark of the Huntsman is what marks the hero
       AND what frees the hand to equip it. The loop is designed. */
    if(/^this attacks a marked hero$/.test(cond))
      return Object.assign(rest,{cond:"marked", atkHero:true});
    /* ---- conditions the engine can already answer -----------------------
       Each of these reads state the trainer has held all along: the aim
       counter on the chain link, the aura count on the board, the arsenal,
       the pitch zone, the turn's attack count, the graveyard stamp. */
    if(/^this has an aim counter$/.test(cond)) return Object.assign(rest,{cond:"aim"});
    if(m=cond.match(/^you control (\d+) or more auras$/)) return Object.assign(rest,{cond:"auras"+m[1]});
    if(/^you have a card in your arsenal$/.test(cond)) return Object.assign(rest,{cond:"hasArsenal"});
    if(/^you control a seismic surge token$/.test(cond)) return Object.assign(rest,{cond:"seismic"});
    /* "an aura of suspense" — the board qualifier the bare Suspense keyword
       tags (see the NOOP above); reads the board the same way "seismic"
       reads it for its own named token. */
    if(/^you control an aura of suspense$/.test(cond)) return Object.assign(rest,{cond:"suspenseAura"});
    /* A NAMED PERMANENT YOU CONTROL (v4.22) — "if you control a Spectral
       Shield". `seismic` above is the same question with ONE card's name
       written into the parser, which is this project's golden rule broken
       at the condition level (v3.22's Runechant, v4.04's Inertia). This
       reads the NAME off the printed line and carries it in the condition,
       so `boardEntryNamed` — already the one reader of "the permanent that
       a printed line names, on one side's board" (v3.86) — answers it.

       THE DISCRIMINATOR IS THE PRINTED CAPITALISATION, and it has to be
       (v3.53): `classifyClause` works on the LOWERCASED clause, so the
       name is recovered from the raw one with `cased`. Measured over the
       pool's four singular subjects of this shape, only "Spectral Shield"
       is a proper noun — "a Lightning attack" capitalises a CLASS and not
       its second word, and "an aura of suspense" and "a card with 6 or
       more {p}" are common nouns, all three of which have their own
       readers above or are noop'd on an activation line. An OPEN "any
       word after `you control a`" claims every one of them, silently.

       IT SITS BELOW EVERY EXISTING READER, so nothing already answered
       moves: measured before and after over all 797 records, exactly TWO
       clauses change and both are Enigma's — Spectral Rider's overpower
       grant and Astral Etchings' as-instant gate, the pool's only two
       refusals of this shape. */
    if(/^you control (?:a|an) [a-z][a-z' -]*$/.test(cond)){
      const nm = cased(/you control (?:a|an) ([^,.]+?)(?:,|\.|$)/, 1, null);
      if(nm && PROPER_NOUN.test(nm))
        return Object.assign(rest,{cond:"board:"+nm.toLowerCase()});
    }
    /* `or greater` is levelled to `or more` by SYNONYMS — one canonical
       comparative, so an anchor spells it once. */
    if(m=cond.match(/^there is a card with cost (\d+) or more in your pitch zone$/))
      return Object.assign(rest,{cond:"pitchCost"+m[1]});
    if(/^an ally has been put into your graveyard this turn$/.test(cond))
      return Object.assign(rest,{cond:"allyDied"});
    if(/^you have attacked with a weapon this turn$/.test(cond))
      return Object.assign(rest,{cond:"weaponSwung"});
    if(/^this is defended by fewer than 2 cards$/.test(cond))
      return Object.assign(rest,{cond:"defLt2any"});
    /* "IF IT IS DEFENDED BY AN ATTACK ACTION CARD" (v3.91) — Agile
       Engagement, an attack REACTION, so "it" is the attack it targets
       rather than the reaction itself.

       THE CONDITION ALREADY EXISTS ONE ROUTE OVER. Boltyn's clause 1 asks
       the identical question of the wall (v3.74) and both boards already
       compute it for `linkPumps`; what was missing here is that
       `attackRx` was given the wall as a COUNT and not as CARDS — which
       v3.89 fixed for Shred. This is v3.47's rule: when you build a
       mechanic, sweep the refusals that were waiting on it.

       IT IS ANSWERED IN `attackRx`, not by the generic loop, because that
       loop is given no wall at all — the same reason `reprise` and
       `charged` are `RX_CONDS` (v3.89). */
    if(/^it is defended by an attack action card$/.test(cond))
      return Object.assign(rest,{cond:"defAtkAction"});
    if(/^you'?(?:ve| have) dealt damage this turn$/.test(cond))
      return Object.assign(rest,{cond:"dealtDmg"});
    /* "IF YOU'VE DEALT DAMAGE TO THE DEFENDING HERO THIS TURN" (v6.43) —
       Bloodfrenzy Gloomblade (staged). NOT `dealtDmg` one line up, which is
       answered off `hist.atk || hist.arc` — "an attack was played or arcane
       landed" — so a swing blocked to nothing, or a hit on an ally, would
       count. This is its own record, `hist.heroDmg`, credited by
       `effects.creditHeroDmg` where damage LANDS on the opposing hero
       (prevented damage is not dealt, CR 7.5.5). CR 7.2.3b makes "the
       defending hero" the controller of the attack-target; with two seats
       that is always the opposing hero, which is the hero credited. */
    if(/^you'?(?:ve| have) dealt damage to the defending hero this turn$/.test(cond))
      return Object.assign(rest,{cond:"dealtHero"});
    /* "IF YOU'VE PLAYED A CARD FROM YOUR BANISHED ZONE THIS TURN" (v6.43) —
       Galaxxi Black (staged). `hist.banPlay`, recorded where a card PLAYED
       leaves the banished zone in `execute` (one site, both boards). */
    if(/^you'?(?:ve| have) played a card from your banished zone this turn$/.test(cond))
      return Object.assign(rest,{cond:"banPlayed"});
    /* "{p} greater than its base" — the pump is known once the total is struck.

       TWO PRINTED WORDINGS OF ONE SHAPE (v3.71). The pool spells it both
       ways at once: three Guardian attacks say "this HAS {p} greater than
       its base" and Bolt'n' Shot says "this CARD'S {p} IS greater than its
       base". Anchored to the first alone, Bolt'n' Shot read `tier: none`
       and its whole card — go again plus a granted "when this hits,
       reload" — was inert, while the identical condition worked three
       cards over. v3.65's rule, and v3.36's: the database prints both
       spellings simultaneously, so an anchor that knows one is a card
       waiting to be found.

       AND THE ANCHOR IS WRITTEN AGAINST THE LEVELLED TEXT, NOT THE PRINTED
       TEXT. `SYNONYMS` already rewrites "this card's" to "this's" before
       `classifyClause` sees a word of it, so a pattern spelling the printed
       form matches NOTHING and looks exactly like a pattern that is simply
       wrong. That table is the one place to check when a widening you have
       verified in isolation does not fire — v3.53 is the same lesson from
       the other end, where the lowercasing silently ate a printed NAME. */
    if(/^this(?: has|'s) \{p\} (?:is )?greater than its base$/.test(cond))
      return Object.assign(rest,{cond:"pumped"});
    /* `/^it is blue$/ -> revBlue` WAS HERE AND IS RETIRED (v4.12). Its
       only claimant in the whole pool was FLYING HIGH, where "it" is the
       next attack the head sentence granted rather than a revealed card —
       so the condition had never once been evaluated about the thing it
       names. And it could not be: the neighbouring `revColorPitch` op
       exists BECAUSE the generic conds loop runs before a declaration-time
       reveal, so a cond asking about `n.revealed` reads the last card's
       stale reveal or none. A rule with no emitter and a written reason it
       can never be right is dead rules code, which reads as a rule
       somebody can reach (v3.77, v3.82, v4.11). Saltwater Swell — the one
       pool card that genuinely prints the phrase — keeps `revColorPitch`,
       and a future card printing a different payload after the same reveal
       refuses honestly and shows up in the audit. */
    /* "if it is Draconic" — a question about the card's own printed talent,
       which may also be granted for the chain by dracNext. */
    if(/^it is draconic$/.test(cond)) return Object.assign(rest,{cond:"isDraconic"});
    /* a pitch-zone card fatter than this card's own printed power */
    if(/^there is a card in your pitch zone with \{p\} greater than this'?s? base \{p\}$/.test(cond))
      return Object.assign(rest,{cond:"pitchOverBase"});
    /* THE `lifeTie` CONDITION IS DELETED (v4.51), AND ITS COMMENT WAS THE
       REASON. It read "ties count as 'more' and 'less' both ways (Line
       Crossers)" — which is the card's two printed sentences collapsed
       into one, and the collapse is wrong: the piece's controller counts
       as AHEAD and their OPPONENT counts as BEHIND, so a tie is never
       both for the same seat. It also had ZERO emitters for as long as it
       existed, because the clause's payload has no reader and
       `classifyClause` refuses the whole line — so the evaluator in
       `effects.js` could never once run.

       And a condition is the wrong SHAPE for it either way: a `fx.conds`
       entry gates a payload, and this card has none. It is a static that
       changes how a comparison reads, so it lives on the permanent as
       `fx.lifeTie` and `effects.lifeAhead`/`lifeBehind` answer it — see
       the whole-card fold in `fxParse`. */
    if(m=cond.match(/^you'?(?:ve| have) attacked with a ([a-z' -]+) this turn$/))
      return Object.assign(rest,{cond:"atkNamed:"+m[1].trim()});
    if(m=cond.match(/^you'?(?:ve| have) hit (\d+) or more times this combat chain$/))
      return Object.assign(rest,{cond:"hit"+m[1]});
    /* CHARGE (Boltyn) — "As an additional cost to play this, you may
       charge your hero's soul." is a real additional cost (hoisted into
       fx.chargeCost below), and these are the riders that ask about it:
       a turn-scoped boolean ("if you've charged this turn") and a
       card-property check on the SPECIFIC card charged as this card's own
       cost ("if a yellow card is/was charged this way"). Blue is pitch 3,
       yellow is pitch 2, red is pitch 1 throughout this engine. */
    if(/you'?(?:ve| have) charged this turn/.test(cond)) return Object.assign(rest,{cond:"charged"});
    if(m=cond.match(/^an? (red|yellow|blue) card (?:is|was) charged this way$/))
      return Object.assign(rest,{cond:"chargedPitch" + COLOR_PITCH[m[1]]});
    /* FUSION — CR: paying the additional cost (revealing a matching card
       from hand) makes the played card "fused". Some cards gate their
       rider on fusion ALONE ("if it was fused, …"); others gate on fusion
       AND the attack actually connecting ("…was fused and deals damage to
       a hero, …") — a compound condition read as one unit, same as the
       Aether-Icevein shape, so it must be caught before the generic
       comma-split below would otherwise misparse the "and". Both route
       through condOnHit when combined with a hit. */
    if(/^(?:this|it) was fused and deals damage to a hero$/.test(cond))
      return Object.assign(rest,{cond:"fused", onHit:true});
    if(/^(?:this|it) was fused$/.test(cond)) return Object.assign(rest,{cond:"fused"});
    return null;
  }
  /* "This/it gains '<ability text>'" — grants an entirely new ability
     rather than modifying the card's own stats (Bolt of Courage: "gains
     'If this hits, draw a card.'"; Engulfing Light: "gains 'If this hits,
     put it into your hero's soul.'"). Read the quoted text with the SAME
     reader rather than inventing a second vocabulary for granted text —
     an on-hit grant recurses back through the onHit branch above via the
     inner clause's own "when this hits" wrapper. */
  /* GAINS **AND GETS AND HAS** (v3.10). CLAUDE.md has said since v2.12
     that FaB prints all three and every anchor must accept all three;
     this one spelled only `gains`, and the cards print `gets`.

     A missing alternation here does not merely drop the grant — it
     RELOCATES IT. The quoted text fell past this anchor into the loose
     payload matchers below, which found "draw a card" inside it and
     returned that op with NO `onHit`. So Bolt of Courage drew a card on
     PLAY rather than on hit, Hot on Their Heels marked on play, and
     Display Loyalty made a Fealty token on play. A trigger stripped of
     its trigger is strictly stronger than printed, and all three cards
     reported tier `full` throughout.

     Same shape as Stir the Aetherwinds at v3.00: an unanchored match
     consuming a sentence and modelling half of it. */
  if(m=c.match(/^(?:this|it) (?:gains?|gets|has) ["“'](.+)["”']$/)){
    const inner = classifyClause(m[1]);
    return (inner && inner.status==="run") ? inner : null;
  }
  if(/^go again$/.test(c)) return R([["ga"]]);
  /* RELOAD — CR: "you may put a card from your hand face-down into your
     arsenal, only if your arsenal is empty." No type filter (unlike the
     arrow-only, face-UP arsenalPut shape above) — verified against the CR
     text rather than the type-restricted wording the arsenalPut cards
     print. */
  if(/^reload$/.test(c)) return R([["reload"]]);
  /* ANCHORED at both ends. Unanchored, this matched the TAIL of a gated
     sentence that the if/when handler never saw because it does not START
     with if/when — "Surge - If this deals more than 2 damage, it gets go
     again" and "High Tide - If there are 2 or more blue cards in your pitch
     zone, this gets go again" both granted go again outright. */
  if(/^(?:this|it) (?:gains?|gets?|has) go again(?: this turn)?$/.test(c)) return R([["ga"]]);
  /* "THE ATTACK" IS A THIRD SUBJECT, and it names the LIVE LAYER rather
     than the resolving card (v3.93). Refraction Bolters is an equipment
     WATCHER — "when a weapon attack you control hits, you may destroy
     this. If you do, THE ATTACK gets go again" — so "this" would be the
     iron and is exactly the wrong subject (v2.33, v3.47, v3.92: fourth
     time).

     `runOps`'s `ga` case sets `_gaGrant`, which folds onto the live
     `pend` — so on every route that can reach this clause the two
     readings coincide in their effect and differ in what they NAME.
     Measured across all 797 records: six print the phrase, and the three
     `atkTrigger` tokens (Blade Dance, Embodiment of Lightning, Quicken)
     have their whole clause claimed by that whole-card reader before
     this loop runs, so nothing there moves. */
  if(/^the attack (?:gains?|gets?|has) go again(?: this turn)?$/.test(c)) return R([["ga"]]);
  /* Printed keyword lines. The database prints these on their own line.
     The engine honors them through card_keywords — equipment wear, the
     boost prompt, the crush threshold — or they are honestly inert
     against a hand-less dummy. Pending and unreviewed keywords are
     deliberately absent: they must keep surfacing as coverage gaps. */
  if(/^(?:boost|battleworn|temper|guardwell|blade break|crush)$/.test(c)) return NOOP("printed keyword — applied by the rules when the card is used");
  /* USURP (v6.39). CR 8.3.49 (verbatim, rules.fabtcg.com): "Usurp is a
     play-static ability that means 'As an additional cost to play this,
     destroy a Runechant if able. If you destroy a Runechant in this way,
     this gets +2 {p}.'" The line is a `noop` because the keyword is a
     COST, settled where every cost is (`effects.execute`), off `usurps`
     and `usurpTarget` below. */
  if(/^usurp$/.test(c)) return NOOP("printed keyword — as it is played, its owner destroys a Runechant if they have one, and if they do it gets +2 power");
  /* BLOOD DEBT (v6.38). CR 8.3.11 (verbatim, rules.fabtcg.com): "Blood Debt
     is a triggered-static ability. Blood debt means 'While this is in your
     banished zone, at the beginning of your end phase, lose 1 {h}.'" The
     line is a `noop` because nothing happens when the card is played: the
     keyword is carried by `bloodDebt` below, which the shared end phase
     (`effects.beginEndPhase`) asks on both boards. */
  if(/^blood debt$/.test(c)) return NOOP("printed keyword — while this sits in its owner's banished zone, they lose 1 life at the beginning of each of their end phases");
  /* HEAVE N (v3.32). This line is a `noop` for the same reason as the ones
     above and for NO OTHER: the keyword is carried, by `heaveOf` /
     `heaveOffer` / `heave`, and both boards offer it at the arsenal step.

     FILING IT HERE BEFORE IT WAS BUILT WOULD HAVE BEEN THE NO-OP BLIND
     SPOT EXACTLY — a keyword with real rules meaning filed as accounted
     for, which every coverage tool then counts as read. `tools/ledger.js`
     is what keeps this honest: heave is `live` there, so `failstates.js`
     grades it against the claim rather than against a grep of the source. */
  if(/^heave \d+$/.test(c)) return NOOP("printed keyword — offered at the arsenal step, when the card can be heaved (heaveOffer)");
  /* ARCANE BARRIER / SPELLVOID are LIVE as of v2.74 — read off
     `card_keywords` by `arcaneBarrier`/`spellvoid` and offered by
     `arcaneSoaks` at the one place a hero takes arcane damage. The old
     reason on this line, "the dummy throws only fists", was a fact about
     the training prop; seat 1 plays Ice Bolt now. They stay `noop` HERE
     because the printed keyword line carries no payload of its own — the
     rule hangs off the damage event, not off the clause — which is the
     same bookkeeping "watery grave" above uses to credit a hero ability
     for a different card's keyword. */
  if(/^(?:arcane barrier|spellvoid)(?: \d+| x)?$/.test(c)) return NOOP("live — paid at the moment arcane damage is dealt (arcaneSoaks)");
  /* INERTIA IS LIVE (v2.75), and the reason this line used to give was
     wrong about the MECHANIC, not just about the prop. It never taxed an
     action phase: the printed token is "At the beginning of your end
     phase, destroy Inertia, then put all cards from your hand and arsenal
     on the bottom of your deck" — a hand wipe, resolved by
     `DawnEffects.resolveInertia` at the beginning of its controller's end
     phase. `noop` here because the printed keyword line carries no payload
     of its own, the same bookkeeping "arcane barrier" above uses. */
  if(/^inertia$/.test(c)) return NOOP("live — a hand wipe at the beginning of its controller's end phase (resolveInertia)");
  if(/^watery grave$/.test(c)) return NOOP("a hero ability lets it be played from the graveyard");
  /* VERSE COUNTERS (Malefic Incantation): the unwind-into-a-Runechant is
     read directly off the board in execute() at declaration (it scans
     every board permanent's own text for this exact shape on every attack
     played), not through this per-clause reader — so this clause is
     genuinely handled, just not by this function. Marking it noop here is
     what lets the coverage audit see that, the same way "watery grave"
     above credits Gravy Bones' ability for a different card's keyword.
     Its "if you do, create a Runechant token" rider is caught separately,
     up in the whole-clause patterns — it has to be, since a bare "if you
     do" cond string is shared by every optional-cost rider in the pool and
     would over-match if read as a generic condition here. */
  /* Ephemeral, per its own printed reminder text: if it would be put into a
     graveyard from anywhere, instead it ceases to exist. Enforced by
     ceasesToExist at every graveyard funnel. The line is CONDITIONAL
     (v5.42): played from banish, the card files back to banish and
     reaches no graveyard, so an unconditional "it ceases to exist" told
     the player the opposite of the state. */
  if(/^ephemeral$/.test(c)) return NOOP("live — if it would be put into a graveyard, it ceases to exist instead");
  /* Reprise is live from v2.09: the dummy blocks from hand, so "has defended
     with a card from their hand this chain link" is a real count of the
     non-equipment defenders currently declared. */
  if(/^reprise$/.test(c)) return NOOP("qualifier — the payload clause below carries the condition");
  /* REPRISE (P5g2): a gate asked when the card resolves, never again.
     CR 8.4.3 (verbatim): "Reprise is a label for a resolution ability typically written as "Reprise - If the
     defending hero has defended with a card from their hand this chain link, [EFFECTS].""
     CR 8.4.3a (verbatim): "The condition of a reprise ability effect is checked on resolution - it does not
     retroactively generate effects if the condition is met after resolution." */
  if(m=c.match(/^reprise\s*[-—]\s*if the defending hero has defended with a card from their hand this chain link, (.+)$/))
    return GATED(m[1], "reprise");
  /* HIGH TIDE — named-keyword-gated, same shape as Reprise above:
     "High Tide - If there are 2 or more blue cards in your pitch zone,
     this gets go again." (Swiftwater Sloop). Blue is pitch value 3
     throughout this engine (see the "colour is pitch" comment in
     execute()); the printed threshold rides in the cond name so a future
     High Tide card with a different number is read correctly rather than
     assumed to be 2. */
  /* HIGH TIDE (P5g2): the count is asked of the pitch zone as the card resolves (effects.js `pitchBlue`).
     CR 8.4.18 (verbatim): "High Tide is a label for an ability typically written as "High Tide - If there are 2 or
     more blue cards in your pitch zone, [EFFECTS]."" */
  if(m=c.match(/^high tide\s*[-—]\s*if there are (\d+) or more blue cards in your pitch zone,\s*(.+)$/i))
    return GATED(m[2], "pitchBlue"+m[1]);
  /* SURGE — "Surge - If this deals more than N damage, it gets go again"
     (Aether Quickening). N is always this card's OWN printed arcane base
     — the clause is comparing the card to itself — and Amp (parser's own
     "amp" op) is the only mechanic in this pool that can push a non-attack
     arcane effect above its printed value, so "will this deal more than
     its base" reduces exactly to "is there a live Amp bonus queued right
     now". Evaluated before the arcane op runs and consumes it. */
  /* SURGE (P5g2): asked of the damage that landed (`thisWayMet`), never of a prediction.
     CR 8.4.8 (verbatim): "Surge is a label for a resolution or static ability typically written as "Surge - If this
     deals N damage, [EFFECTS]."" */
  if(m=c.match(/^surge\s*[-—]\s*if this deals more than (\d+) damage,\s*(.+)$/i))
    return GATED(m[2], "way:dealtOver"+m[1]);
  /* ---- QUICKSTRIKE AND RUPTURE (v3.99) ------------------------------
     The last two keyword-gated lines in the pool whose GATE was being
     eaten, and both fail STRONGER than printed — the direction that
     steals games.

     A KEYWORD PREFIX IS AN ACTIVATION PREFIX'S COUSIN (v3.59). Reprise,
     surge and high tide are read here precisely so the loose matchers
     below cannot claim the line INCLUDING its condition; quickstrike and
     rupture were never given the same treatment, so:

       Rush of Power  "Quickstrike - If this has go again, it gets +1{p}"
       Lava Burst     "Rupture - If this is played as chain link 4 or
                       higher, it gets +3{p}"

     …were both read as a BARE `[["self",N]]`. Four records, every one
     `tier: full`, every one granting its pump unconditionally.

     NO TOOL HERE COULD SEE IT. Coverage counts the clause consumed. And
     `npm run fairness`'s `COND-BYPASSED` needs an unconditional TWIN to
     compare a gate against — when the gate simply DISAPPEARS there is
     nothing to compare, which is v3.57's lesson stated about a keyword
     prefix instead of an op dispatcher.

     THE GATE IS SELF-CONTAINED, so neither keyword's semantics are being
     invented. Both printings (OMN068, DRO010) were read and neither
     carries reminder text: the keyword is a NAME for the ability whose
     condition the card spells out in full, which is exactly how reprise
     and surge are already treated here.

     THE THRESHOLD RIDES IN THE COND NAME (v3.88), so a future Rupture
     card printing a different link number is READ rather than assumed —
     and the pool prints only 4, so no pool fixture can tell a read number
     from a literal. Both amounts are the card's own for the same reason:
     Rush of Power prints +1 at all three pitches.

     AND THE ANCHOR IS WRITTEN AGAINST THE LEVELLED TEXT (v3.71). The
     card prints "if this HAS go again" and `SYNONYMS` rewrites
     `(?:gains|has) go again` to `gets go again` before `classifyClause`
     sees a word of it — so a pattern spelling the PRINTED form matches
     nothing and looks exactly like a pattern that is simply wrong. That
     table is the first place to look when a widening you verified in
     isolation does nothing. Both spellings are accepted so the rule
     survives the table moving either way. */
  /* ---- "THE FIRST CARD WITH <KEYWORD> YOU PLAY FROM YOUR GRAVEYARD
     EACH TURN GETS GO AGAIN" (v4.01) — COMPASS OF SUNKEN DEPTHS -------
     v3.85's shape one card over, and the pool's only unbuilt member:
     three records print "the first … each turn" and the other two are
     Briar's and Dorinthea's HERO passives, both built.

     IT IS A STATIC ON A PIECE, not an ability, so it is filed on the
     card and read by whoever is PLAYING something — `execute` — rather
     than run as an op. `fx.gyFirstGa` carries the KEYWORD off the
     printed line (v3.21: read the name, never move it into the engine),
     so a future card naming a different keyword is read rather than
     assumed to say watery grave.

     THE KEYWORD VOCABULARY IS CLOSED to what `printedKw` can actually
     answer. An unknown word refuses the clause — a grant keyed on a
     keyword nothing carries is a card filed `full` that does nothing,
     which is the no-op blind spot at its purest (v3.55's rule about
     counter kinds, one mechanic over). */
  if(m=c.match(/^the first card with ([a-z' ]+?) you play from your graveyard each turn gets go again$/)){
    const kwName = m[1].trim();
    if(!KW_VOCAB.test(kwName)) return null;
    return R([["noop", "a standing ability — it applies when its controller plays that card from the graveyard"]], {gyFirstGa: kwName});
  }
  /* QUICKSTRIKE (P5g2):
     CR 8.4.20 (verbatim): "Quickstrike is a label for an ability typically written as "If this has go again,
     [EFFECTS]."" */
  if(m=c.match(/^quickstrike\s*[-—]\s*if this (?:gets|has) go again,\s*(.+)$/i))
    return GATED(m[1], "hasGa");
  /* RUPTURE (P5g2):
     CR 8.4.6 (verbatim): "Rupture is a label for an ability typically written as "Rupture - If this is played [as /
     at] chain link 4 or higher, [EFFECTS]." %" */
  if(m=c.match(/^rupture\s*[-—]\s*if (?:this|[a-z' ]+) is played as chain link (\d+) or higher,\s*(.+)$/i))
    return GATED(m[2], "chainLinkGe"+m[1]);
  /* ---- THE REST OF v3.99's FAMILY (v4.21) ---------------------------
     v3.99 gave `quickstrike` and `rupture` the guard `reprise`, `surge`
     and `high tide` already had, and stopped there. Censused, the pool
     prints TEN keyword prefixes and TWO more were still being eaten:

       Static Shock          "LIGHTNING FLOW - When this hits a hero, if
                              you've played a Lightning card this turn,
                              deal 1 arcane damage to them."
       Banneret of Salvation "SOLFLARE - When this is charged to your
                              hero's soul, the next time you hit this
                              turn, gain 1{h}."

     Both read `tier: full` and both parsed to a BARE unconditional op —
     `[["arcane",1]]` and `[["life",1]]` — fired on PLAY, with the
     trigger AND the gate gone. Stronger than printed twice over on one
     card, which is the direction that steals games, and invisible to
     every tool here for v3.99's own reason: coverage counts the clause
     consumed, and `COND-BYPASSED` needs an unconditional TWIN to compare
     a gate against, so a gate that DISAPPEARS leaves nothing to compare.

     THE FIX IS TO STRIP AND RECURSE, NOT TO WRITE A READER PER KEYWORD.
     Neither printing carries reminder text (AST016, DTD055 — both read),
     so the keyword is a NAME for an ability the card spells out in full,
     exactly as v3.99 established. Handed the rest of its own line,
     `classifyClause` already reads Static Shock in full: a `playedCls`
     gate on an on-hit-hero arcane.

     AND AN UNREADABLE REMAINDER REFUSES (v2.29) rather than falling
     through to the loose matchers — which is the whole defect. Solflare
     refuses today: "when this is charged to your hero's soul" has no
     trigger and "the next time you hit this turn" has no schedule, and
     claiming the tail alone is what granted 1{h} on play. A RECORDED
     REFUSAL IS A DEBT (v3.38); the tail already reads on its own, so
     what this is waiting on is the trigger and the delay.

     THE LIST IS CLOSED AND MEASURED, and `test/prefix.test.js` fails the
     day the pool prints an eleventh — the census property, so a new
     keyword cannot walk into this bug the way these two did. The five
     with bespoke readers above never reach here; `crush` is lifted into
     `fx.crush` and `unity`/`material` answer for themselves. */
  if(m=c.match(/^([a-z][a-z' ]{2,20}?)\s*[-—]\s+(.+)$/)){
    if(KW_PREFIX.has(m[1].trim())){
      const inner = classifyClause(m[2]);
      return inner || null;
    }
  }
  /* THE COUNTER CLOCK'S TICK IS A WHOLE-CARD READING, AND THIS IS ITS
     GUARD (v4.23) — the same discipline v3.59 gives an activation prefix
     and v3.99/v4.21 give a keyword one: a triggered line must not be
     claimed by a loose matcher BELOW, gate and cost and all.

     Measured: `Once per turn, when you boost a card, remove a steam
     counter from this and gain {r}` was claimed by the unanchored
     "gains {r}" rule, which returned a bare `[["res",1]]` — the payload
     with the trigger, the once-per-turn limit and the counter removal all
     gone. That is how Hyper Driver came to pay its {r} once, on PLAY,
     while reading `tier: full`. Malefic Incantation's own tick escaped
     only because nothing below happened to match its wording.

     IT REFUSES rather than reading half: when `fx.ctrTick` claims the
     clause it is marked handled and never reaches here, so anything that
     DOES reach here is a clock whose payload or counter kind has no
     reader — and that card must report the clause unread (v2.29) rather
     than fire a payload with no schedule. */
  if(/^(?:once per turn, )?when you [a-z ]+, remove (?:a|an|one|two|three|four|five|six|\d+) [a-z+{}0-9-]+ counters? from (?:this|it)\b/.test(c))
    return null;
  /* DECK-BUILDING KEYWORDS (P5g2): Dawnblade's decks are the printed precons, so these are read by no game rule;
     test/cr8b.test.js asks every list to obey them.
     CR 8.3.6 (verbatim): "Legendary is a meta-static ability that means "You may only have 1 of this in your
     constructed deck.""
     CR 8.3.40 (verbatim): "Unlimited is a meta-static ability that means "You may have any number of this card in
     your deck.""
     CR 8.3.21a (verbatim): "A player cannot include a card with ephemeral in their card-pool." */
  if(/^legendary$/.test(c)) return NOOP("deckbuilding marker — one copy per deck");
  if(/^unlimited$/.test(c)) return NOOP("deckbuilding marker — any number of copies per deck");   /* v6.47, Figment of Hope */
  /* COLD SNAP's cost-offer half is UNREAD with the freeze it gates — see
     the long note above. Reading the offer alone would ask the opponent
     to pay for nothing. */
  /* FUSION — the bare "X Fusion" line is the additional cost itself
     (hoisted into fx.fusionCost above, same layout rule as a standalone
     "Go again" line); the riders that ask "if this was fused" are read
     below via cond "fused". */
  if(/^[a-z]+(?:(?:, ?| and\/or | and )[a-z]+)* fusion$/.test(c)) return NOOP("additional cost — enforced when played (Fusion)");
  /* RULING 2026-07-25: stealth, mark and aim counters "do nothing on their
     own" — they are qualifiers other cards test for. So the bare keyword
     line is genuinely a no-op; what matters is the state it leaves behind,
     which the mark/aim effect clauses below actually set. */
  /* STEALTH (P5g2): no rule reads it; only the cards that ask for it do.
     CR 8.3.24 (verbatim): "Stealth is an ability that means nothing." */
  if(/^stealth$/.test(c)) return NOOP("qualifier only — other cards check an attack for it");
  /* CLOAKED IS NOT A QUALIFIER, AND FILING IT WITH STEALTH SAID IT WAS
     (v3.99). Its printed reminder text (ENG005) is "Equip this
     face-down" — a real property of the piece, not something other cards
     check an attack for. That is v3.16's shape at the keyword level: **a
     noop must describe the clause in front of it, never a sibling**, and
     this one borrowed its neighbour's reason and reported Uphold
     Tradition fully scripted with the mechanic doing nothing.

     IT IS A `noop` ONLY NOW THAT `build.js` EQUIPS THE PIECE FACE-DOWN
     and the flip cost spends it — filed earlier it would have been the
     no-op blind spot exactly, which is the argument v3.32 makes for
     heave. The half that is still unmodelled is what face-down means for
     the piece's DEFENCE and its Ward, which the card does not state and
     the database prints no CR text for; the ledger carries that, so
     `failstates.js` grades the keyword against the claim rather than
     against a grep (v3.00). */
  if(/^cloaked$/.test(c)) return NOOP("this is equipped face-down, and its own ability pays to turn it up");
  /* CRANK (v4.24). Its parameters are the keyword's own and live in
     `crankCost`, off the printed reminder text the database omits — so
     the clause is a `noop` whose reason names a reader that EXISTS,
     which is the whole of v3.16's rule. Filed before the offer was built
     it would have been the no-op blind spot exactly (v3.32's argument for
     heave), which is why it stayed `skip` through v4.23. */
  /* CRANK (P5g2): offered as the item enters (effects.js), and a taken crank is a cranked card.
     CR 8.3.29 (verbatim): "Crank is a static ability that means "As this enters the arena, you may remove a steam
     counter from it. If you do, gain an action point.""
     CR 8.3.29a (verbatim): "If a player removes a steam counter using crank, they are considered to have cranked, and
     the card is considered to be cranked." */
  if(/^crank$/.test(c)) return NOOP("offered as this enters the arena — a counter for an action point");
  /* MELD (v3.34). The printed reminder text is the whole rule:

       Meld (You may play 1 or both halves of this card. Each costs 0.)

     A `noop` because the keyword grants nothing on its own — what it does
     is make "both" a legal DECLARATION, and that is asked before the card
     resolves (`judge.doSplit`, the trainer's `splitpick`) rather than
     resolved as a clause.

     ONLY HONEST NOW THAT THE CHOICE EXISTS. Filed before it, this would
     have been the no-op blind spot at its purest: the keyword counted as
     accounted for while the engine quietly played BOTH halves of every
     split card for free. It did exactly that until this version. */
  if(/^meld$/.test(c)) return NOOP("declared when the card is played — one half, the other, or both");
  /* THE SEPARATOR BETWEEN TWO TEXTBOXES is not a clause. It is how the
     database writes the cut down the middle of a horizontal card. */
  if(/^\/\/$/.test(c)) return NOOP("the cut between a split card's two halves");
  /* "CHOOSE 1;" IS A HEADING, NOT A CLAUSE (v3.33). The audit splits text
     on newlines and a modal header looks like a sentence, so Pummel and
     Two Sides to the Blade reported `part` with BOTH of their modes read.
     Same shape as Briar's "Essence of Earth and Lightning" and
     Iyslander's "Essence of Ice" — a line that names the thing below it.

     THIS IS ONLY HONEST BECAUSE THE MODES ARE BUILT. `fx.modes` carries
     them, `attackRx` picks one, and a mode whose restriction cannot be
     read is still refused (v3.12) — so the header genuinely does nothing
     on its own. Filed before the modes existed it would have been the
     no-op blind spot: a line counted as accounted for with the card's
     whole choice unbuilt. */
  if(/^choose \d+;?$/.test(c)) return NOOP("a choice of the modes printed below");
  /* SUSPENSE — same shape as stealth/mark: a bare qualifier tag on certain
     Guardian auras ("Aura of Suspense") that another card (Full of
     Bravado) checks for generically via cond "suspenseAura" below. Does
     nothing on its own. */
  if(/^suspense$/.test(c)) return NOOP("qualifier only — tags this as an aura of Suspense for cards that check the board");
  /* RULING 2026-07-25: phantasm is a drawback, not an ability — a single
     blocker with 6+ printed POWER destroys the attack outright ("popping"
     it), and because it is destroyed its go again never resolves. Enforced
     at the declare step, so the keyword line itself is a no-op. */
  /* THE REASON DESCRIBED THE ENGINE, NOT THE CARD (v4.31). It read "a
     single 6+ power blocker", which is what the pop site asked for and
     not what the keyword prints — a `noop` must describe the clause in
     front of it (v3.16), and this one described an approximation. */
  /* SPECTRA (CR 8.3.14, v6.47): "This can be attacked." and "When this becomes the target
     of an attack, destroy this." Both halves are read off the printed keyword
     (`printedKw`) where they act: the target list (`game.attackTargets`, judge's
     `ATTACKABLE`) and the trigger (`effects.spectraStrike`, judge's `commitPlay`). */
  if(/^spectra$/.test(c)) return NOOP("static — this can be attacked, and it is destroyed when an attack targets it (the attack is then cleared)");
  if(/^phantasm$/.test(c)) return NOOP("drawback — a non-Illusionist attack action card with 6 or more power destroys this attack (checked when defenders are declared)");
  /* RULING: "the crowd boos you" leaves a per-turn state and nothing else;
     Reviled is a static talent. Other cards read the state. */
  if(/^the crowd boos (?:you|each reviled hero)$/.test(c)) return R([["boo",1]]);
  if(/^the crowd cheers each revered hero$/.test(c)) return NOOP("Revered is a static talent — nothing to resolve");
  if(/^(?:mark|marked)$/.test(c)) return NOOP("qualifier only — marking is a state other cards read");
  /* SPECIALIZATION (P5g2): a precon list's specializations are its own hero's (test/cr8b.test.js).
     CR 8.3.7 (verbatim): "Specialization is a meta-static ability. Specialization is written as "[HERO]
     Specialization" which means "You may only have this in your deck if your hero is [HERO]," where HERO is the
     moniker of the player's hero card." */
  if(/^[a-z' ]+ specialization$/.test(c)) return NOOP("hero-locked card — deckbuilding marker");
  /* THE NOTE WAS STALE, NOT THE CARD (v3.06). It read "the payload reaches
     for a hand, arsenal or turn the dummy hasn't got" — a fact about a
     training prop that stopped existing in v2.71, and it reaches AUDIT.md.
     Crush IS built: `linkPayload` forces a card from the defending hero's
     hand onto their deck when a crush attack deals 4 or more. What is
     approximate is WHICH card — the last in hand rather than their choice
     — and that is worth saying instead. */
  /* THE CRUSH NOOP DESCRIBED ONE CARD AND CLAIMED TWELVE (v3.16).

     This was anchored to the crush PREFIX only — "Crush - When this deals
     N or more damage to a hero" — and returned a noop whose text asserts
     a specific payload: *"the keyword system forces a card from their hand
     onto their deck."* That is true of Boulder Drop and of nothing else.

     Eleven other pool cards across two heroes print a completely different
     rider behind the same prefix — a -1{d} counter on equipment, a tax on
     their next action, an arsenal card to the bottom, a discard, a halving
     of their attack actions — and every one of them reported `tier: full`
     while doing nothing at all, because a `noop` counts as ACCOUNTED FOR.

     That is the blind spot CLAUDE.md names in as many words: "where a
     ruling says a keyword does nothing on its own, `noop` is right; where
     it describes real behaviour, `noop` is a mis-filing." This one
     described real behaviour — someone else's.

     Anchored to the payload it actually names. Every other crush rider now
     falls through to be read on its own terms, or to be refused honestly. */
  if(m=c.match(/^crush\s*[-—]\s*when this deals (\d+) or more damage to a hero, (.+?)\.?$/)){
    /* THE PAYLOAD IS THE CARD'S OWN, read with the ordinary reader. An
       unreadable one REFUSES the whole clause rather than claiming it —
       the five "during their next turn" riders need a schedule that does
       not exist, and a noop would hide them again. */
    const sub = classifyClause(m[2]);
    if(!sub || sub.status !== "run" || !sub.ops.length) return null;
    return R([["crushRider", +m[1], sub.ops]]);
  }
  /* ---- the crush payloads, each read on its own terms (v3.16) --------
     None of these existed: one noop stood in for all twelve. */
  /* ---- CRUSH RIDERS THAT REACH INTO THEIR NEXT TURN (v3.29) ---------
     Five pool names print one, and all five refused until now because no
     schedule existed to fire on — the honest refusal v3.16 recorded.
     `nextTurn` on the side is that schedule, and these two are the ones
     whose payload maps onto a reader that already exists:

       Debilitate       a power debuff, like `atkMinus` but deferred
       Cartilage Crush  a cost tax, like frostbite's but one-shot

     BOTH ARE "FIRST X", not "every X". A blanket debuff for the whole
     turn is strictly stronger than printed.

     THE OTHER THREE STILL REFUSE, and each for its own reason rather
     than a shared shrug: Chokeslam and Crush the Weak are RESTRICTIONS
     ("can't gain {p}", "can't play") that belong in `legal` and in every
     pump path, and Walk in My Shoes halves base {p} and {d} across a
     whole turn. Claiming them here would file a card `full` that does
     nothing, which is the tier lie this project keeps finding. */
  if(m=c.match(/^their first attack during their next turn gets -(\d+)\{p\}$/))
    return R([["foeNextTurn", "firstAtkMinus", +m[1]]]);
  if(/^their first action during their next turn costs an additional \{r\} to play or activate$/.test(c))
    return R([["foeNextTurn", "firstActionTax", 1]]);
  /* CHOKESLAM — a RESTRICTION rather than a debuff, and it lasts the whole
     phase rather than one attack: "attack action cards they control CAN'T
     GAIN {p} during their next action phase". So the entry is never spent;
     it expires with the turn like the rest.

     It caps rather than subtracts: something that made the attack WEAKER
     (frailty, Debilitate) must not be undone by a rule that only forbids
     gaining. */
  if(/^attack action cards they control can'?t gain \{p\} during their next action phase$/.test(c))
    return R([["foeNextTurn", "noPump", 0]]);
  /* CRUSH THE WEAK — a play RESTRICTION, and the threshold is printed.
     "3 or less base {p}" is read off the clause rather than hardcoded:
     the card names its own number, and a literal here is inventing card
     text one level up. Like Chokeslam it lasts the whole phase. */
  if(m=c.match(/^they can'?t play attack action cards with (\d+) or less base \{p\} during their next action phase$/))
    return R([["foeNextTurn", "noSmallAtk", +m[1]]]);
  /* WALK IN MY SHOES — the fifth of the five, and the only one whose
     window opens NOW rather than at their next turn: "UNTIL the end of
     their next turn" covers the rest of this turn too. So the entry rides
     the same `nextTurn` schedule for its END alone (armed at their turn,
     dropped at their end phase) and `effects.restampHalving` applies it
     the moment it is pushed.

     THE WHOLE PRINTED SHAPE OR NOTHING (v2.29): the subject is attack
     action cards, both symbols are named, and the rounding is printed —
     a variant rounding DOWN, or halving {p} alone, refuses rather than
     reading as this one. */
  if(/^until the end of their next turn, the base \{p\} and \{d\} of attack action cards they control are halved, rounded up$/.test(c))
    return R([["foeNextTurn", "halveBase", 0]]);

  if(/^they put a card from their hand on top of their deck$/.test(c))
    return R([["foeHandToDeck", 1]]);
  if(m=c.match(/^put a -(\d+)\{d\} counter on (?:target |an )?equipment they control$/))
    return R([["foeGearDef", -(+m[1])]]);
  /* JACK BE QUICK — THE POOL'S ONLY CONTROL CHANGE (v4.74), measured over
     797 records: nothing else prints "steal" or "gain control". Read WHOLE,
     untap and steal and the window together, because each half alone is a
     different card: an untap with no steal hands THEIR ally a fresh
     attack, and a steal with no window keeps it forever. The window is
     "this ACTION PHASE", which ends before the end phase begins —
     `effects.beginEndPhase`'s step (0) hands it back.

     WHICH ALLY IS THE STEALER'S CHOICE, so the op opens a pick among the
     opponent's living allies rather than naming one; one candidate is
     confirmed on the spot (v4.68). */
  if(/^\{u\} an ally they control, then steal it until the end of this action phase$/.test(c))
    return R([["stealAlly", 1]]);
  if(/^destroy a card in their arsenal$/.test(c))
    return R([["foeArsDestroy", 1]]);
  /* ---- TURN IT OVER, THEN TAKE IT IF IT IS WHAT YOU FEARED (v4.62) ----
     "When this hits a hero, YOU MAY turn a card in their arsenal face-up,
      THEN destroy a defense reaction in their arsenal."  — WRECK HAVOC x3

     THE POOL'S LAST `part` DECK CARD, and the diagnostic that found the gap
     is this project's cheapest, run from the head end (v3.79, v4.43): hand
     the same trigger a payload that HAS a reader and
     `when this hits a hero, destroy a card in their arsenal` parses in
     full — so the trigger, the hero qualifier and the "you may" were never
     the blocker and BOTH halves of the payload were. Ninth outing of
     v3.47's shape: reading the payload is what creates the route.

     ONE CLAUSE, TWO OPS, AND NO STATE THREADED BETWEEN THEM. "Then" is
     SEQUENCING rather than a gate, and the arsenal holds one card, so the
     destroy re-reads the same object the turn just exposed — `runOps`
     already sequences, and two ops that each stand alone beat a compound
     op that has to describe both (v3.71's rule from the other end: a
     whole-card reader is for when state genuinely has to cross).

     THE "YOU MAY" IS THE WHOLE COMPOUND, so it wraps both ops rather than
     only the turn: read as "you may [turn], then [destroy]" the modal
     governs the sentence, and offering the destroy after a declined turn
     would destroy a card the controller was never shown. `mayOffer` is the
     costless offer (there is no price here at all — v4.24's standing rule
     is about a price this policy cannot weigh, and a play with none is not
     that case), and it is a ONE-MODE OPTIONAL MODAL, which `buildPrompt`
     builds only because v4.61 gave that sheet a Decline control and this
     version gave it a floor of one.

     WHY IT IS A REAL DECISION RATHER THAN A DOMINATED ONE, MEASURED:
     turning their card face up fires their own turn-legal arsenal trigger,
     and the pool prints exactly one — SPIRE SNIPING, whose "put OR TURNED
     face-up" is the only wording `faceUpArsenal` lets a turn reach (v3.72).
     So accepting can hand the opponent a look at their own deck, and the
     controller cannot see which card it is before choosing. Contrast
     ENTANGLING SHOT, the family's other member: its printed "you may {t}
     target hero" is taken unconditionally because tapping an opponent's
     hero can never help them (v3.48's ruling is that narrow), so declining
     is strictly DOMINATED — v4.23's reprieve, and both halves are drilled
     so the difference is measured rather than assumed.

     THE SUBJECT IS A CLOSED VOCABULARY AND AN UNKNOWN ONE REFUSES THE
     WHOLE CLAUSE (v2.29, v3.53, v3.55). Read loose, "destroy a <anything>
     in their arsenal" is the unrestricted `foeArsDestroy` two lines up
     wearing a restriction it does not enforce — which is v2.30's arrow
     buff on a sword, one zone over. Measured over 797 records the pool
     prints this one subject. */
  /* AND THE ANCHOR IS WRITTEN AGAINST THE LEVELLED CLAUSE (v3.71, v3.99).
     The card prints "face-up" and `SYNONYMS` rewrites it to "face up"
     before `classifyClause` sees a word, so the printed spelling matches
     NOTHING and looks exactly like a pattern that is simply wrong — which
     is what the first draft of this rule did. That table is the first place
     to look when a rule you verified in isolation does nothing. */
  if(m = c.match(/^you may turn a card in their arsenal face up, then destroy an? (.+?) in their arsenal$/)){
    const kind = ARS_DESTROY_TYPES[m[1]];
    if(!kind) return null;
    return R([["mayOffer", {
      label: "Turn their arsenal card face up, then destroy a " + m[1],
      ops: [["foeArsUp", 1], ["foeArsDestroy", 1, kind]]}]]);
  }
  /* BANISH IS NOT DESTROY (v3.96). Mark of the Funnel Web prints the same
     sentence one verb over, and the verb is the whole difference: a
     destroyed card reaches the GRAVEYARD, where `retrieve` and every
     "from your graveyard" reader can still find it, and a banished one is
     out of the game. Reading either onto the other hands a card back that
     the text removed, or removes one it did not.

     Its sibling Mark of the Black Widow has read `full` since the marked
     trigger was built — same hero, same stealth line, same "when this
     hits a marked hero" gate — so this ONE payload was the whole gap. */
  /* "THEY BANISH A CARD IN THEIR ARSENAL" (v6.43) — Plundersong Gloomblade
     (staged), the same sentence with its subject printed: "they" and
     "their" are one player, the hero the trigger names, so the card that
     goes is the same one either way (the arsenal holds one card). */
  if(/^(?:they )?banish a card in their arsenal$/.test(c))
    return R([["foeArsBanish", 1]]);
  /* AND THE FOE'S DECK (v3.96) — Goon Tactics' granted rider. `deckDestroy`
     (v3.90) mills the ACTOR's own for a cost; this mills the opponent's as
     a payload, and they are two ops rather than one with a side parameter
     for `revPitch`/`revColorPitch`'s reason: whose deck is milled is what
     the card SAYS, not something its text should get to choose. */
  if(/^destroy the top card of their deck$/.test(c))
    return R([["foeDeckDestroy", 1]]);
  if(/^put a card from their arsenal on the bottom of (?:its owner'?s|their) deck$/.test(c))
    return R([["foeArsBottom", 1]]);
  if(/^put all cards in all arsenals on the bottom of (?:their owner'?s|its owner'?s) decks?$/.test(c))
    return R([["allArsBottom", 1]]);
  if(m=c.match(/^destroy an? ([a-z' -]+?) token they control$/))
    return R([["destroyFoeToken", m[1].trim()]]);
  if(/^as an additional cost/.test(c)) return NOOP("additional cost — enforced when played");
  /* ---- A MULTIPLIER, NOT A PUMP (v4.48) ------------------------------
     "This gets +1{p} for each <countable>." It sits ABOVE the two loose
     `defBuff` matchers below it AND the loose `self` matcher four hundred
     lines down, because those are what were eating the multiplier —
     v3.60's rule: when you anchor a rule to stop a loose one stealing a
     clause, ask which OTHER matchers read the same shape.

     AN UNKNOWN COUNTABLE REFUSES THE WHOLE CLAUSE (v2.29), and that is
     the load-bearing half rather than caution: falling through IS the
     bug. A countable the engine cannot count, read as a flat +N, is a
     card granting a number its text never grants — so the clause is left
     unread, visible in the audit, which is the direction this project
     chooses for every unreadable payload.

     THE AMOUNT IS READ. All four pool records print 1, so a hardcoded 1
     is SILENT against every real fixture and the drill that sees it is
     synthetic (v3.32). */
  if(m=c.match(/^(?:this(?: attack)?|it) gets \+(\d+)\s*(\{p\}|\{d\}) for each (.+?)\.?$/)){
    const _pk = perCountKey(PER_COUNT[m[2]] || {}, m[3]);
    if(!_pk) return null;
    return R([[_pk, +m[1]]]);
  }
  if(m=c.match(/(?:target )?defending card (?:gains?|gets?) \+(\d+)\s*(?:\{d\}|defense)/)) return R([["defBuff",+m[1]]]);
  /* IRONHIDE GAUNTLET (v6.47): "it gets +2{d} and \"When the combat chain closes, destroy this.\""
     The unanchored line below matched the head and DROPPED the quoted rider, so the piece kept
     its +2 and survived: stronger than printed. The rider is Blade Break's own meaning (destroy it
     when the combat chain closes), so it rides as `breakAtClose` and the defend-cost answer marks
     the piece (`effects`, the `defUid` site); `game.gearBlockApply` destroys a marked piece on both
     boards. Measured: Ironhide is the only pool record whose +N{d} carries a tail no earlier reader claims. */
  if(m=c.match(/^(?:this|it) (?:gains?|gets?) \+(\d+)\s*(?:\{d\}|defense) and "?when the combat chain closes, destroy (?:this|it)\.?"?$/)) return R([["defBuff",+m[1]],["breakAtClose"]]);
  if(m=c.match(/(?:^|this |it )(?:gains?|gets?|has) \+(\d+)\s*(?:\{d\}|defense)/)) return R([["defBuff",+m[1]]]);
  /* the printed "target" rides as a flag (v6.00): `effects.playTargetWhy`
     refuses the play when no attack is there to be its target */
  if(m=c.match(/(?:target )?attack(?:ing card)? (?:gets?|gains?) -(\d+)\s*(?:\{p\}|power)/))
    return R([/^target /.test(m[0]) ? ["atkMinus",+m[1],{target:true}] : ["atkMinus",+m[1]]]);
  /* "Target <weapon/sword/dagger/…> attack gains +N{p}" — the pump a
     reaction hands the attack it is targeting. playRx folds fx.self into
     the chain link, so self is the faithful op here.

     THE QUALIFIER USED TO BE SWALLOWED BY `[^.]*` — v2.30's arrow-buff-
     on-a-sword bug, in the one op that never got that fix. `buffNext`
     has carried its restriction in `op[2]` since v2.30; `self` had
     nowhere to put one, so ELEVEN pool cards granted their pump to any
     attack at all: Puncture (+3 and piercing to a "sword or dagger")
     landed on a bow, Pummel's +8 for a "club or hammer weapon" landed
     on anything, and Agile Engagement's "Warrior" restricted nothing.
     Sev-2 "an effect reaches illegal targets".

     The capture is LAZY so it takes the words between "target" and
     "attack" and no more. `attackQual` is the same reader buffNext uses,
     so "sword or dagger" is an OR of two groups and "Pirate ally" is one
     group of two words. */
  /* ---- "…AND GO AGAIN" ON THE **TARGETED** PUMP (v4.18) -------------
     v3.99 built this reader for the SELF-pump matcher and measured its
     five claimants there. The identical printed shape sits one MATCHER
     over, on the targeted pump, and nothing looked:

       "Target attack with stealth gets +3{p} AND GO AGAIN."
                                              — STAINS OF THE REDBACK

     v3.53's rule, in the family v3.99 had just been working in: a fix
     for one mechanic is not a fix for the SHAPE. Three printings, all
     in ARAKNI's deck, all reading `tier: full`, and the printed ACTION
     POINT (CR 5.3.5) was dropped on every one.

     WEAKER THAN PRINTED, so the one-sided fairness sweep cannot look in
     that direction, and the clause IS consumed, so coverage counts it
     accounted for — the same pair of blind spots v3.99 names.

     AND IT REACHES THE TABLE THROUGH `fx.ga`, WHICH IS WHY IT WORKS
     WITH NO NEW WIRING. `effects.attackRx` grants the TARGET's go again
     off `fx.ga` + `fx.gaQ` (v3.74), and `fxParse` sets both from a bare
     `["ga", n, q]` op. The grant carries `q1`, the head's own qualifier,
     because one printed sentence names ONE target and gives it both.

     MEASURED BEFORE WIDENING, the way v3.99 measured its own: exactly
     ONE pool record matches this matcher and contains "go again", and it
     prints the ADJACENT form. So the anchor is the adjacency here too,
     and it claims nothing else in the pool. */
  if(m=c.match(/^target ([^.]*?)\battack\b([^.]*?) (?:gets?|gains?|has) \+(\d+)\s*(?:\{p\}|power)(?: and (go again|piercing \d+))?/)){
    /* AND ITS GRANTED ABILITY RIDES ALONG (v3.12) — the same `quotedOnHit`
       the next-attack pump and the self-grant already share. Scar Tissue
       and Spike with Bloodrot print "…and \"When this hits a hero, mark
       them.\"", and the rider belongs to the ATTACK being pumped, not to
       the reaction: a reaction never hits anything itself. `attackRx`
       stamps it onto the open link. */
    /* THE TAIL IS PART OF THE TARGET (v3.31) — `[^.]*` used to eat it, so
       "with cost 1 or less" restricted nothing. An unreadable tail refuses
       the whole clause rather than pumping an illegal target. */
    const q1 = attackQual(m[1], m[2]);
    if(q1 === false) return null;
    const rider = quotedOnHit(c);
    /* THE GO AGAIN IS A SECOND OP, NOT A FLAG ON THE PUMP. `fxParse`
       reads `fx.ga`/`fx.gaQ` off a bare `ga` op (v3.31's one shape, one
       matcher), and a conditional clause emits one `fx.conds` entry per
       op — so both halves survive a gate without anything new. */
    const ops = [["self", +m[3], q1]];
    /* THE TAIL IS A CLOSED SET OF TWO (v4.18, v4.20), never "and
       anything". Three pool records print "gets +N{p} and <something>"
       whose something is neither — Scar Tissue and Spike with Bloodrot
       follow the "and" with a QUOTED ABILITY, which has its own reader
       and must not be read as a keyword grant. */
    if(m[4] === "go again") ops.push(["ga", 1, q1]);
    else if(m[4]) ops.push(["piercing", +m[4].match(/\d+/)[0], q1]);
    return rider ? R(ops, {riderOnHit: rider}) : R(ops);
  }
  /* PIERCING (P5g2):
     CR 8.3.23 (verbatim): "Piercing is a static ability. Piercing is written as "Piercing N" which means "If this is
     defended by an equipment, it gets +N {p}."" */
  /* ---- PIERCING N (v4.20) -------------------------------------------
     The database carries no reminder text for any keyword, and this one
     was `unreviewed` in `tools/ledger.js` — so it sat in `KW_VOCAB_SRC`,
     where `printedKw` could answer for it, and NOTHING consumed it.

     TRY THE PRINTING BEFORE BOOKING A QUESTION (v3.32, v3.54, v3.66,
     v3.78, v3.99 — sixth time it has paid). The AAZ010 face of Drill Shot
     prints the parenthetical the database omits:

       "If this has an aim counter, it gets **piercing 1**.
        (If this is defended by an EQUIPMENT, this gets +1{p}.)"

     So piercing N is a conditional pump settled at the WALL, and it is
     `perEquipDef`'s flat twin one card over — that one is +N per separate
     equipment, this one is +N if there is at least one. The reader for
     both is the same site in `linkPumps`, and `equipDefenders` has been
     the caller's answer from BOTH boards since it was written.

     TWO POOL CARDS GRANT IT AND BOTH ARE DECKED — Drill Shot (Azalea,
     gated on an aim counter) and Puncture (Dorinthea, granted to the
     TARGET of an attack reaction). Neither did anything: Drill Shot read
     `tier: part` with the whole clause unread, and Puncture read `full`
     with the +3 landing and the piercing silently dropped. */
  if(m=c.match(/^(?:this|it) (?:gets?|gains?|has) piercing (\d+)$/))
    return R([["piercing", +m[1]]]);
  /* AN OR-GROUP OF WHOLE QUALIFIERS (v6.47, Luminaris): "target angel attack or attack
     action card with Herald in its name gets go again". `attackQual`'s word groups OR the
     words BEFORE "attack" and share one tail, so a tail that belongs to one alternative only
     refused the clause. Each alternative is read whole (its own words and its own tail),
     every one must read, and the qualifier is `{any: [...]}`, which `qualMatches` answers
     as either. Two alternatives each naming "attack" is the only shape claimed. */
  if(m=c.match(/^target (.*?\battack\b.*?) or (.*?\battack\b.*?) (?:gets?|gains?) go again$/)){
    const alt = s => { const a = s.match(/^(.*?)\battack\b(.*)$/); return a ? attackQual(a[1], a[2]) : false; };
    const qs = [alt(m[1]), alt(m[2])];
    if(qs.some(q => !q)) return null;
    return R([["ga", 1, {any: qs}]]);
  }
  /* the go-again twin of the target-attack pump, restriction and all */
  if(m=c.match(/^target ([^.]*?)\battack\b([^.]*?) (?:gets?|gains?) go again$/)){
    const q2 = attackQual(m[1], m[2]);
    if(q2 === false) return null;
    return R([["ga", 1, q2]]);
  }
  /* "they lose N{h}" is damage to the opposing hero */
  /* LIFE LOSS, NOT DAMAGE (S-4): `loseLife`, not `dmg` — CR 8.5.12b is
     quoted at the op in effects.js. */
  if(m=c.match(/^(?:they|the defending hero|target hero) loses? (\d+)\s*\{h\}$/)) return R([["loseLife",+m[1]]]);
  /* BLOODROT POX PRINTS AN ESCAPE HATCH (v3.09) — "…then it deals 2 damage
     to you unless you pay {r}{r}{r}". The `rot` counter this replaced
     offered no payment and never expired, so it was a permanent
     unavoidable tick where the card is a ONE-SHOT the controller can buy
     out of. Both halves of that were stronger than printed.

     `selfPayOr` rather than `payOr`: the payer is the token's CONTROLLER,
     which is the acting seat when `sweepArena` fires this at their end
     phase — `payOr` is Cold Snap's shape and hardcodes the opponent. Same
     self/foe pairing `selfDiscard` and `foeDiscard` already keep. */
  if(m=c.match(/^it deals (\d+) damage to you unless you pay ((?:\{r\})+|\d+)$/))
    return R([["selfPayOr", rCost(m[2]), [["dmgSelf", +m[1]]]]]);
  /* FRAILTY'S SCOPE IS PRINTED AND IT IS NARROW (v3.09): attack action
     cards played FROM ARSENAL, and WEAPON attacks. An attack action from
     hand is untouched. The `fra` counter this replaced shaved any incoming
     swing at all.

     Filed as a reader-noop for the same reason the cost reductions are:
     the rule is real and it is applied by a NAMED reader (`frailtyCount`,
     inside `execute`'s bonus), not on resolution. */
  if(/^attack action cards you'?(?:ve| have) played from arsenal and your weapon attacks get -1\{p\}$/.test(c))
    return NOOP("frailty's debuff — it applies as an attack is declared (frailtyCount)");
  /* "it gets -N{p}" while defending — the incoming swing is shaved */
  if(m=c.match(/^(?:this|it) gets -(\d+)\s*\{p\}$/)) return R([["atkMinus",+m[1]]]);
  /* "it gets -N{p} unless you pay {cost}" (Look Tuff) — this REDUCES ITS
     OWN power, unlike the atkMinus pattern above which shaves an INCOMING
     attack while blocking. A genuine decision at declaration, before the
     total is struck — read into a single op so execute() can resolve it
     at the same point Charge/Fusion's declare-time reads already live. */
  if(m=c.match(/^(?:this|it) gets -(\d+)\s*\{p\} unless you pay ((?:\{r\})+|\d+)$/)){
    const cost = /^\d+$/.test(m[2]) ? +m[2] : (m[2].match(/\{r\}/g)||[]).length;
    return R([["payOrLose", +m[1], cost]]);
  }
  /* the clash block reads this off the card and applies it to the block */
  /* THE PARAMETRISED PRINTING READS AT v4.75. It was refused on the
     grounds that "the chain belongs to the attacker rather than to the
     hero being hit" — which is true, and is exactly what the printed "YOU
     CONTROL" answers: a chain link is controlled by the player whose
     attack it is (every link on a chain is the turn-player's), so X is
     the Mask-wearer's links while they are the one attacking, and 0 on
     the opponent's turn. `linksControlled` counts it off the game at the
     moment the arcane damage is dealt — never in the parse, which is
     memoized on `name|pitch` (v3.39) — and `arcaneSoaks` offers it.

     THE REASON HERE USED TO READ "the dummy throws only fists" — a
     training prop retired at v2.71, and false twice over: PLAIN spellvoid
     is live (`arcaneSoaks` offers it at the point arcane damage is dealt,
     from the shared body, so both boards pay it), and at the table seat 1
     plays a real hero deck. A noop must describe the clause in front of it
     (v3.16) and its reason must describe a world that still exists. */
  if(SPELLVOID_X.test(c))
    return NOOP("X is the number of chain links its wearer controls, counted when the arcane damage is dealt");
  /* RUST IS A CLOCK, AND IT IS THE CARD'S OWN NUMBER (v3.17).
     This was a NOOP reading "the end phase already destroys it at 3
     counters" — a reason that named a payload living in ONE board's end
     phase (index.html's, seat 0's), which is exactly the shape v3.16 found
     under crush. At the table Talishar accrued counters forever and never
     shattered: a weapon that prints its own death swinging on past it.
     `effects.beginEndPhase` fires it now, for either seat, off THIS
     number rather than a literal 3. */
  if(m=c.match(/^at the beginning of your end phase, if this has (\d+) or more rust counters(?: on it)?, destroy it$/))
    return R([["rustDestroy", +m[1]]]);
  /* CONDEMN TO SLAUGHTER'S RIDER (v3.18). "Each opponent destroys an aura
     permanent they control" — THEIR aura, and THEIR choice which one, so
     this is an op that opens a prompt addressed to the other seat rather
     than a destruction performed here. In a two-player game "each
     opponent" is exactly one seat; the count rides in the op so a wider
     table is a change to the op's caller and not to this reader.
     "permanent" is not a second restriction: an aura in the arena IS a
     permanent, and the word is the card distinguishing it from an aura
     sitting in a graveyard. */
  if(m=c.match(/^each opponent destroys an aura(?: permanent)? they control$/))
    return R([["foeDestroyAura",1]]);
  /* the dummy holds a hand now, so revealing it is a real thing to do */
  if(/^target opponent reveals their hand$/.test(c)) return R([["foeReveal",1]]);
  /* a self-imposed cost tax for the rest of the turn */
  if(m=c.match(/^cards cost \{r\} more to play this turn$/)) return R([["costTax",1]]);
  /* A NOOP'S REASON IS PLAYER-FACING TEXT (v4.24). `runOps` prints it
     verbatim into the feed, so it has TWO readers — the audit, which
     wants to know that the clause is accounted for, and the player, who
     is being taught the game. A version number and the name of a training
     prop retired at v2.71 served neither. Say what happens at the table.
     `test/noopvoice.test.js` is the standing census. */
  if(/^dominate$/.test(c)) return NOOP("a defence restriction — it applies when this attacks");
  if(/^intimidate$/.test(c)) return NOOP("it fires when this attacks — a card is banished from their hand for the turn");
  /* "…UNLESS THEY REVEAL A CARD FROM THEIR HAND WITH {p} GREATER THAN THE
     DAMAGE DEALT" — the defender's escape hatch, and it did not exist.
     `classifyClause` returned BYTE-IDENTICAL output with and without this
     half of the sentence, so Strongest Survive (three printings, six copies
     in Kayo's deck) discarded unconditionally: stronger than printed, which
     is the direction that steals games. Ordered ABOVE the bare foeDiscard
     so the qualified sentence is claimed by the qualified rule — the same
     hazard as the unanchored draw that swallowed the discard in v2.55. */
  if(/(?:they|the defending hero|target hero|defending hero|opponent) discards? a card unless (?:they|he|she) reveals? a card from (?:their|his|her) hand with \{p\} greater than the damage dealt/.test(c))
    return R([["foeDiscardUnlessReveal",1]]);
  /* "…UNLESS THEY PAY {r}{r}{r}" — the same shape as the reveal hatch
     above, and it was missing for the same reason. `classifyClause` gave
     BYTE-IDENTICAL output with and without this half of the sentence, so
     Winter's Bite made a hero holding NINE resources discard without ever
     being offered the chance to pay: stronger than printed, the direction
     that steals games, reported tier `full`, and invisible to
     `npm run fairness` because the sweep asks whether a card grants its
     controller more than it prints, not whether it dropped the OPPONENT'S
     printed escape.

     Ordered ABOVE the bare foeDiscard so the qualified sentence is claimed
     by the qualified rule — miss that and the loose rule eats it first.

     The payload is written from the ASKED hero's point of view
     (`selfDiscard`, not `foeDiscard`) because `openPrompt` resolves a
     prompt at the actor of the side it is addressed TO. Writing it
     actor-relative to the caster would discard from the caster's own hand,
     which is the seat-hardcoding bug v2.25 fixed wearing a prompt. */
  /* "[EFFECT] UNLESS [OPPCONDITION]" (P5d2): the discard runs unless the asked hero pays, and paying is their option
     (`payOr`, a sheet addressed to them). Driven in test/paytoll.test.js.
     CR 1.8.4b (verbatim): "A conditional effect, written in the format "[EFFECT] unless [OPPCONDITION]," is an effect
        that is conditional on the opposite of the OPPCONDITION. This effect's condition is only met when the
        OPPCONDITION is not met, or the OPPCONDITION is an effect that fails. If the OPPCONDITION is an effect instead
        of a condition, it is an optional effect." */
  if(m=c.match(/(?:they|the defending hero|target hero|defending hero|opponent) discards? a card unless (?:they|he|she) pays? ((?:\{r\})+|\d+)/))
    return R([["payOr", rCost(m[1]), [["selfDiscard",1]]]]);
  if(/(?:they|the defending hero|target hero|defending hero|opponent|each opponent) discards?/.test(c)) return R([["foeDiscard",1]]);
  /* mandatory hand-banish — same shape as foeDiscard, banish zone instead */
  if(/(?:they|the defending hero|target hero|defending hero|opponent|each opponent) banish(?:es)? a card from (?:their|his|her) hand/.test(c))
    return R([["foeBanish",1]]);
  /* ---- "THE NEXT TIME … HITS THIS TURN, …" — A DELAYED GRANT (v4.41)

     > "The next time an attack you control hits a HERO this turn, deal 4
     >  arcane damage to them."            — BURN UP // SHOCK, Briar x2
     > "Solflare - When this is charged to your soul, the next time YOU
     >  HIT this turn, gain 1{h}."         — BANNERET OF SALVATION, Boltyn

     A GRANT THAT WAITS FOR A HIT IS NOT A GRANT THAT WAITS FOR AN ATTACK,
     and v3.34 read this one as the latter: `[["buffNext", 0, null,
     {onHit: […]}]]`, a `buffQ` entry of zero power carrying a rider. The
     argument written down for it was that such an entry "already waits
     rather than being spent by a card it does not name" — TRUE of every
     other member of that family, because each carries a QUALIFIER. This
     clause names no card at all, so `q` is `null`, `qualMatches` answers
     TRUE for everything, and the entry is spent by the next attack
     DECLARED. Driven, seat 0 holding the grant:

       swing 1, blocked to nothing   buffQ 0 ... the grant is GONE
       swing 2, hits the hero        pend.onHit [] ... nothing fires

     WEAKER THAN PRINTED, so the one-sided fairness sweep is blind, and
     the card reads `tier: full` throughout because the clause IS
     consumed — v4.18's lesson one grant over. It is v3.87's
     standing-versus-single-shot split asked about a different axis: not
     how LONG a grant lasts, but which EVENT spends it.

     AND THE PRINTED "A HERO" WAS DROPPED TOO. `pend.onHit` fires on any
     hit and `pend.onHitHero` only on a hero (v3.45), and the old reading
     filed Burn Up's arcane into the first — so 4 arcane landed off a
     swing at an ALLY, which is exactly the direction that list exists to
     stop. The gate is READ off the clause here, never defaulted either
     way (v3.69): defaulted true, Banneret loses a printed hit; defaulted
     false, Burn Up fires off an ally.

     THE SUBJECT VOCABULARY IS CLOSED AND MEASURED — exactly these two
     wordings in the pool, so a third refuses and is visible rather than
     being read as whichever of the two it resembles. THE PAYLOAD GOES
     BACK THROUGH `classifyClause` (v4.21's strip-and-recurse), so it
     shares every reader, AND AN UNREADABLE PAYLOAD REFUSES (v2.29). */
  if(m=c.match(/^the next time ([^,]*\bhits?\b[^,]*) this turn, (.+)$/)){
    /* AN UNKNOWN SUBJECT REFUSES THE WHOLE CLAUSE, and that is the half
       that needed measuring rather than reasoning about. Anchored to the
       two printed wordings alone, a third fell THROUGH to the loose
       matchers below and read as an immediate op fired on PLAY — driven,
       "the next time a weapon you control hits this turn, gain 1{h}"
       answered `[["life",1]]`, the delay gone. That is v4.19's rule about
       an unreadable rung and v3.59's about an activation prefix: when a
       guard exists to stop a loose rule stealing a clause, the guard has
       to reach every wording of the shape, not only the ones with a
       reader. So the SHAPE is matched wide and the SUBJECT is a closed
       table — a third wording is weaker than printed and visible in the
       audit rather than being read as whichever of these two it resembles.

       AND THE SHAPE IS BOUNDED BY THE WORD "HIT", WHICH IS A MEASUREMENT.
       Written to match the delay alone this swallowed a family that has
       its own reader: the pool prints SEVEN "the next time … this turn,"
       clauses and FIVE are preventions — "the next time you WOULD BE
       DEALT DAMAGE this turn, prevent N of that damage" — so Cloud Cover,
       Toe the Line and Throw Caution all went `full` -> `none` in one
       edit, a working prevention deleted by a guard. That is v3.57
       exactly: a reader that cannot read its own match must not CONSUME
       the clause. The event this op is about is a HIT, so the bound is
       the printed word, and every other wording of the shape reaches the
       reader that owns it. */
    const heroOnly = HITNEXT_SUBJ[m[1]];
    if(heroOnly === undefined) return null;
    const sub = classifyClause(m[2]);
    if(!sub || sub.status !== "run" || !sub.ops || !sub.ops.length || sub.cond) return null;
    return R([["hitNext", sub.ops, heroOnly]]);
  }

  /* THE `Ward N` KEYWORD IS A PROPERTY OF THE PERMANENT, NOT A POOL (v4.34).

     SEN037 — the Silver Age Spectral Shield this project deals — prints
     reminder text the database omits: "Ward 1 (If you would be dealt
     damage, DESTROY THIS to prevent 1 of that damage.)" Upstream's own
     keyword dictionary agrees: "If your hero would be dealt damage,
     prevent X of that damage and destroy this."

     So the number is spent by DESTROYING the permanent that carries it,
     and reading it as an op filled a standing pool at PLAY that the
     permanent then outlived — stronger than printed twice over, and
     unreachable a third time, because Uphold Tradition prints Ward 1 on
     EQUIPMENT and a gear piece is never played, so its op never ran at
     all.

     `wardValue` is the ONE reader of the printed line (v3.84, built for
     Cosmo) and it already answers for all eight records. `preventDamage`
     spends them. Nothing is lost by refusing the op — the clause is
     accounted for, by a reader that was already there. */
  if(m=c.match(/^ward (\d+)/))
    return NOOP("ward " + m[1] + " — it destroys itself to prevent that much damage to its controller");
  /* THE WINDOW IS READ OFF THE PRINTED WORDS (v3.87, v4.07). Every
     prevention in this pool prints "this turn" — Cloud Cover, Oasis
     Respite, Toe the Line, Throw Caution, Radiant Touch, Seeker's Mitts,
     Runebleed Robe — and the pool NEVER EXPIRED, so an unspent prevention
     followed its controller into every later turn of the game.

     The one ward source that is NOT windowed is the `Ward N` KEYWORD one
     rule up: that is a number an AURA carries, not a one-shot the card
     grants for a turn, so it must not be swept with these. Which matcher
     fired is the discriminator — reading the clause rather than assuming
     the pool's shape, because "every prevention in the pool says this
     turn" is a statement about today. */
  if(m=c.match(/prevent (?:the next )?(\d+) (?:points? of |of )?(arcane )?(?:that )?damage/)){
    const win = /\bthis turn\b/.test(c) ? {until:"turn"} : null;
    /* ONE EVENT OR A BUDGET (v5.06) — the pool prints both. "Prevent the
       next N damage that would be dealt to you this turn" (Oasis Respite,
       Radiant Touch, Seeker's Mitts) is a BUDGET spread over hits; "The next
       time you would be dealt damage this turn, prevent N of that damage"
       (Cloud Cover, Toe the Line) is ONE EVENT, and what it does not use is
       gone with that event. Read off the clause's opening words. */
    if(win && /^the next time you would be dealt damage\b/.test(c)) win.next = true;
    return R([[m[2] ? "awd" : "ward", +m[1], ...(win ? [win] : [])]]);
  }
  /* RULING (Crucible of Aetherweave, Absorb in Aether): "the next card you
     play this turn with an effect that deals arcane damage, instead deals
     that much arcane damage plus N" is the bonus-arcane pool — which the
     engine already has, as amp. Same mechanic, spelled out longhand. */
  if(m=c.match(/(?:next card you play this turn with an (?:effect that deals arcane damage|arcane damage effect), instead deals|(?:effect that deals arcane damage|arcane damage effect), instead (?:that effect|it) deals) that much arcane damage plus (\d+)/))
    return R([["amp",+m[1]]]);
  /* "YOUR NEXT <x> COSTS {r} LESS TO PLAY" (v3.32) — the third qualified
     single-shot grant, beside `buffNext`/`buffQ` and `gaNext`/`gaNextQ`.

     Seismic Surge is the pool's only printing and it is Bravo's keystone:
     four of his cards create the token and a fifth reads it. The clause
     was deliberately UNREAD until now — `selfDestruct … then X` refuses
     when X has no reader, precisely so the schedule could not be filed
     `full` with its payout missing.

     THE SUBJECT GOES THROUGH `attackQual` LIKE ANY OTHER. "your next
     GUARDIAN attack ACTION CARD this turn" is a head, a subject and a
     tail, and v3.31 taught one reader all three — so this rule invents no
     qualifier vocabulary of its own. */
  if(m=c.match(/^(?:your|the) next([^.]*?)\battack\b([^.]*?) costs? ((?:\{r\})+|\d+) less to play$/)){
    const q = attackQual(m[1], m[2]);
    if(q === false) return null;
    const amt = /^\d+$/.test(m[3]) ? +m[3] : (m[3].match(/\{r\}/g)||[]).length;
    return R([["costOff", amt, q]]);
  }

  /* "…DESTROY THIS **UNLESS** YOU REMOVE A COUNTER FROM IT" (v4.23).

     The reprieve, and it is the other half of the counter clock read as a
     whole card above. Four pool records print it — three Boom Grenade and
     the Golden Cog token — and the clause refused whole, so the item was
     IMMORTAL on both boards: a printed DRAWBACK skipped, which is
     `failstates.js`'s sev-3 and the direction that steals games.

     IT RIDES ON THE SCHEDULE, not beside it. `["selfDestruct", when]` is
     already what the board entry is stamped with and what `sweepArena`
     acts on, so the reprieve is a third element on that op — the same
     relationship the payout half has with "…destroy this, THEN X" one
     rule down, one printed word over.

     THE KIND VOCABULARY IS THE SHARED ONE. A counter kind nothing reads
     is a reprieve that can never be paid, which would report the clause
     consumed and leave the item immortal anyway — so an unknown kind
     falls through and the card stays honestly unread. That is what keeps
     Zen State's "unless you remove a BALANCE counter" out: `balance` is
     not in `CTR_KINDS`, its own enter-clause refuses for the same reason,
     and building one half of a card whose other two clauses have no
     reader is worse than the honest gap (v3.23). */
  if(m=c.match(/^at the (?:beginning|start) of your (action phase|turn|end phase), destroy (?:this|it) unless you remove (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? from (?:it|this)$/)){
    const kind = CTR_KINDS[m[3]];
    const cn = CTR_WORDS[m[2]] != null ? CTR_WORDS[m[2]] : parseInt(m[2], 10);
    if(kind && cn > 0)
      return R([["selfDestruct", m[1] === "end phase" ? "end" : "turn", {kind, n: cn}]]);
  }
  /* RULING: auras that scrub themselves at the top of your next turn */
  if(/^at the (?:beginning|start) of your (?:action phase|turn), destroy this$/.test(c))
    return R([["selfDestruct","turn"]]);
  if(/^at the beginning of your end phase, destroy this$/.test(c))
    return R([["selfDestruct","end"]]);
  /* "…IF YOU HAVEN'T <X> OR <Y> THIS TURN, DESTROY THIS" (v5.53, QUEUE
     S15) — Fealty's clock, and the pool's only printing. The reprieve is
     a TURN-RECORD question rather than a counter, so it rides on the
     schedule in the slot the counter reprieve above uses (`op[2]`), as a
     list of the things that spare it: any one of them done this turn and
     the card stays.

     EVERY ALTERNATIVE MUST READ, OR THE CLAUSE REFUSES (v2.29): sparing
     the card on half its printed reasons would kill it on a turn it
     survives. Two shapes are read — "created a <name> token" (the card's
     own name arrives as "this", so `made: "self"`), and "played a <class>
     card", which is `playedCls`'s question off `hist.playTy`. */
  if(m=c.match(/^at the beginning of your end phase, if you haven'?t (.+) this turn, destroy (?:this|it)$/)){
    const spare = m[1].split(/\s+or\s+/).map(alt => {
      let a;
      if(/^created an? this token$/.test(alt)) return {made: "self"};
      if(a = alt.match(/^played an? ([a-z]+) card$/)) return {playedCls: a[1]};
      return null;
    });
    if(spare.length && spare.every(Boolean)) return R([["selfDestruct", "end", {spare}]]);
  }
  /* "…DESTROY THIS, **THEN** X" — THE SCHEDULE AND ITS PAYOUT (v3.07).

     The two rules above are anchored to the whole clause, so the far more
     common wording — the one every counter-style token prints — fell past
     them into the generic temporal-prefix handler, which stripped "At the
     start of your turn, destroy this, then" and kept only X. Might parsed
     to `[["buffNext",1]]` and Vigor to `[["res",1]]`: the payload with no
     schedule, and the card reporting `full`.

     That is v3.00's Stir the Aetherwinds shape exactly — a loose match
     consuming a sentence and modelling half of it — and it is why the
     trainer grew a SECOND sweep that re-reads the raw printed line to find
     these, while the table had no start-of-turn trigger at all.

     The payload rides AFTER the destroy, in printed order, which is what
     lets one sweep pay a departing card without re-running its on-play
     statics: Pyroglyphic Protection's `arcShield` sits before its
     `selfDestruct` and is therefore not part of the payout.

     IT REFUSES WHEN THE PAYLOAD IS UNREADABLE rather than claiming the
     card for the half it can read — Seismic Surge's cost reduction is not
     read, so Seismic Surge stays unread, exactly as it is today. Emitting
     the destroy alone would report the clause consumed and hide the
     unbuilt half, which is the trap this whole rule exists to undo. */
  if(m=c.match(/^at the (?:beginning|start) of your (action phase|turn|end phase), destroy (?:this|it)(?:, then |,? and )(.+)$/)){
    const rest = classifyClause(m[2]);
    if(!rest || !rest.ops || !rest.ops.length) return null;
    if(rest.ops.some(o=>o[0]==="noop")) return null;
    return R([["selfDestruct", m[1]==="end phase" ? "end" : "turn"], ...rest.ops]);
  }
  /* A KEYWORD GRANTED BY A CLAUSE, e.g. Pulping's "this gets dominate".
     Without this the gated half of `kwGated` has nothing to grant when its
     condition DOES fire, and refusing the unconditional grant would simply
     turn the card off instead of correcting it. "go again" is deliberately
     absent: it has its own `ga` path and two readers of one value is the
     v2.30 double-count. */
  if(m=c.match(/^(?:this|it) (?:gets|gains|has) (dominate|intimidate|overpower|crush|phantasm)$/))
    return R([["gainKw",m[1]]]);
  /* "…ARCANE DAMAGE TO ANY TARGET" (J35, tester 2026-12-05: "Frosting couldn't target the ally") keeps its target word: CR 1.4.5's
     target is declared as the card is played, and "any target" may be a hero or an ally. The third slot is read only by the play's
     declared target (`effects` `_arcTgt`, judge `arcAnyTarget` / `targetWhy`); everything else reads the amount as before. */
  if(m=c.match(/deals? (\d+) arcane damage to any target/)) return R([["arcane",+m[1],"any"]]);
  if(m=c.match(/deals? (\d+) arcane damage/)) return R([["arcane",+m[1]]]);
  /* plain (non-arcane) damage from an effect — "deal 2 damage to any target"

     A DAMAGE CLAUSE CAN NAME A SUBJECT, AND DROPPING IT IS THREE BUGS AT
     ONCE. This match is unanchored, so Danger Digits' "target dagger you
     control THAT ISN'T ON THE ACTIVE CHAIN LINK deals 1 damage to the
     defending hero" reads as a bare [["dmg",1]] from the EQUIPMENT — the
     chosen dagger, the "the dagger has hit" fiction and the printed
     "Destroy the dagger" all silently gone, and the last of those is a
     DRAWBACK. Measured over the pool: exactly two records print the
     third-person "deals", and Bloodrot Pox's subject is "it", which IS the
     resolving card. Everything else is imperative. So a third-person
     subject that is not this/it refuses — v3.00's unanchored-match rule,
     and the reason it matters here is that nothing reached this clause
     until the reaction-ability route did. */
  if(m=c.match(/(deals?) (\d+) damage to (?:any target|target hero|them|the other hero|the defending hero)/)){
    const subj = c.slice(0, m.index).trim();
    if(m[1] === "deals" && !/\b(this|it)$/.test(subj)) return null;
    return R([["dmg",+m[2]]]);
  }
  /* PUTTING A CARD BACK (v4.82) — Rising Sun, Setting Moon and Stroke of
     Foresight, both printed as the tail of a draw. Every card in the hand
     is a legal choice, so the filter is empty: that is the faithful
     reading of "a card from your hand", not an unpinned subject (v3.53
     refuses a bare "card" where the subject IS the restriction). With an
     empty hand `buildPrompt` answers null and the sheet skips itself, and
     with exactly one card the choice is confirmed on the spot (v4.68).

     "TOP OR BOTTOM" IS A MODE, then the pick. The two orders offer the same
     outcomes — any card, either end — and choosing the end first is what
     lets the pick carry a destination rather than the answer inventing
     one. */
  if(m=c.match(RX_PUT_BACK)){
    const k = num(m[1]);
    const one = k === 1 ? "a card" : k + " cards";
    const pick = to => ["pickPrompt", {zone: "hand", to, filter: {}, min: k, max: k,
      title: `Put ${one} from your hand on the ${to === "deckTop" ? "top" : "bottom"} of your deck`,
      hint: to === "deckTop" ? "It is the next card you draw." : "It goes under everything else."}];
    if(m[2] === "top or bottom") return R([["modalPrompt", {
      title: `Top or bottom of your deck?`,
      hint: `Then choose ${one} from your hand to put there.`,
      options: [{label: `Put ${one} from your hand on top of your deck`, ops: [pick("deckTop")]},
                {label: `Put ${one} from your hand on the bottom of your deck`, ops: [pick("deckBottom")]}]}]]);
    return R([pick(m[2] === "top" ? "deckTop" : "deckBottom")]);
  }
  /* "WHENEVER THIS BANISHES A RED CARD, …" (v4.82) is read by `fxParse`,
     which pairs it with the card's own banish. v4.82 refused it here by
     name, so no loose payload rule below could claim it; from v4.84 the
     if/when handler reads `whenever` and refuses the unknown trigger
     itself, which made that line unreachable, and it is deleted rather
     than kept as a rule that reads like one (v4.11). */
  /* "DRAW A CARD THEN DISCARD A RANDOM CARD" IS TWO OPS, AND ONLY THE
     FIRST WAS READ. The match below is unanchored, so it consumed the
     clause, returned [["draw",1]] and filed it `run` — tier `full`, with
     the cost silently deleted. Five Kayo rows drew for free and never
     paid, and the "if a 6+ card is discarded this way" riders hanging off
     that discard then read an unrelated graveyard instead. Ordered BEFORE
     the plain draw so the compound form is claimed by the compound rule. */
  /* ONE RULE, NOT TWO (v4.70). A second compound rule stood here spelling
     only "…discard N random cards", and every string it matched the rule
     above matches first — its optional "cards at" group empty — so it could
     never answer. `npm run anchors` listed it among the fifteen never
     reached; asked why, it is dead by CONSTRUCTION rather than by the pool,
     which is v4.11's dead rules code. The subsumption is a drill. */
  if(m=c.match(/draws? (a|an|one|two|three|\d+) cards?,? (?:then |and (?:then )?)discards? (a|an|one|two|three|\d+) (?:cards? at )?random(?: cards?)?/))
    return R([["draw",num(m[1])],["discardRandom",num(m[2])]]);
  if(m=c.match(/^discards? (a|an|one|two|three|\d+) random cards?$/)) return R([["discardRandom",num(m[1])]]);
  /* THE SAME BUG AS THE COMMENT ABOVE, ONE WORDING OVER (v3.60). The
     compound rules above cover a RANDOM discard; the non-random form had
     none, so the unanchored plain-draw rule below claimed the clause and
     returned the draw ALONE — Portside Exchange's "Discard a card, then
     draw a card" drew for free, and so did Gravy Bones' hero ability.
     A dropped drawback is strictly stronger than printed.

     THE ORDER IS OBSERVABLE, so it is read rather than normalised: which
     card you may discard depends on whether you have drawn yet, and the
     two printings genuinely differ. Both must also sit BEFORE the plain
     draw, which is what the comment above already says and is the whole
     reason that rule keeps biting.

     `random` cannot leak in here: these patterns require the count word
     to be followed immediately by "card", and the random wording puts
     "random" between the two. */
  if(m=c.match(/^draws? (a|an|one|two|three|\d+) cards?,? (?:then |and (?:then )?)discards? (a|an|one|two|three|\d+) cards?$/))
    return R([["draw",num(m[1])],["selfDiscard",num(m[2])]]);
  if(m=c.match(/^discards? (a|an|one|two|three|\d+) cards?,? (?:then |and (?:then )?)draws? (a|an|one|two|three|\d+) cards?$/))
    return R([["selfDiscard",num(m[1])],["draw",num(m[2])]]);
  /* ============================================================
     SHUFFLE-AND-REDRAW — HOPE MERCHANT'S HOOD (v4.43)

     > "Instant - Destroy this: Shuffle any number of cards from your hand
     >  into your deck, then draw that many cards."

     THE COST HALF HAS BEEN BUILT FOR VERSIONS AND THE WHOLE CARD READ
     `tier: none`. Handed the identical printed line with a payload that
     HAS a reader, `parseHeroPower` answers in full — `{kind:"instant",
     sd:true}` — so the destroy, the window and the powCard were all
     waiting on this sentence. v3.47's shape, sixth outing: READING THE
     PAYLOAD IS WHAT CREATES THE ROUTE. Until now `build.js` built the
     piece no powCard and neither board could offer it.

     IT IS ONE PICK CARRYING A COUPLING, NOT THREE OPS. The count is the
     ANSWER's own size — "that many" names the cards the player just chose
     — so three independent ops would need `runOps` to thread "how many did
     the last one move" between them, which is state no op carries (v3.71's
     whole-card argument, v3.88's one-op-for-both-seats). `shuffleDraw`
     rides on the spec and `applyAnswer` reads `r.picked.length`.

     "ANY NUMBER" INCLUDES ZERO, so `min: 0` — which is what gives the
     sheet its "Choose none" button. Refusing zero would be a restriction
     the card does not print; and the Hood is already destroyed by then, so
     the decision is the player's to get wrong.

     AND IT IS THE POOL'S FIRST MULTI-CARD PICK. Measured: every other
     `pickPrompt` in the parser is `max: 1`. `maxAll` is the printed "any
     number" and `buildPrompt` resolves it against the CANDIDATE POOL it
     has already filtered — never at the queue site and never in the parse,
     because `fxParse` memoizes on `name|pitch` and a hand size stored
     there would freeze at whatever the first reader saw (v3.39, v3.92).
     ============================================================ */
  if(m=c.match(RX_SHUF_DRAW)){
    /* THE TAIL IS A CLOSED READING, AND THAT IS WHY THIS RULE SITS HERE
       rather than beside its `pickPrompt` family three hundred lines down.
       The plain-draw rule immediately below is UNANCHORED, so a variant
       printing "…then draw TWO cards" reads as a bare [["draw",2]] —
       measured — with the card's entire printed cost gone. That is v3.00's
       unanchored match and v3.60's rule verbatim: when you anchor a rule to
       stop a loose one stealing a clause, it has to come FIRST. So the
       shape is matched wide and an unreadable tail REFUSES (v2.29, v4.41),
       which takes the clause away from the loose rule rather than leaving
       it to be read half-way. */
    if(!/^draw that many cards?$/.test(m[2])) return null;
    const filter = pickSubject(String(cased(RX_SHUF_DRAW, 1, m[1]) || "").trim());
    if(!filter) return null;
    return R([["pickPrompt", {zone:"hand", to:"deck", filter,
      min:0, maxAll:true, shuffleDraw:true,
      title:"Shuffle any number of cards back?",
      hint:"They go into your deck, it is shuffled, and you draw that many — what you put back can come off the top again."}]]);
  }
  /* ANCHORED (v4.82). This rule was `c.match(/draw … cards?/)` with no
     anchor at either end, and it sat above every payload reader below it —
     so it answered for ANY sentence containing "draw a card". Measured
     over the pool, five shapes were read as a bare draw:

       "draw a card and create a Gold token"          Golden Tipple ×3
       "draw a card and this gets +2{p}"               Fire that Burns Within
       "draw a card, then put a card … on the bottom"  Rising Sun, Setting Moon
       "draw a card, then put a card … top or bottom"  Stroke of Foresight ×3
       "whenever this banishes a red card, draw a card and gain 1{h}"
                                                       Art of Desire ×2

     Every one read `tier: full`, because the clause WAS consumed (v4.18's
     pair of blindnesses: coverage counts consumption, and three of the five
     are WEAKER than printed, which the one-sided sweep does not look for).
     The last is worse than weaker: its trigger went with the rest, so Art
     of Desire drew a card on EVERY attack whatever it banished.

     v2.29's rule and v3.60's, fourth time for this one matcher: the three
     compound draw rules above were each written to stop it stealing one
     wording, and each left it free to steal the next. Anchoring the rule
     itself is what ends that — a sentence it does not read whole now falls
     to a reader that does, or refuses. */
  if(m=c.match(/^draw (a|an|one|two|three|\d+) cards?$/)) return R([["draw",num(m[1])]]);
  if(m=c.match(RX_DRAW_THEN)){
    const tail = classifyClause(cased(RX_DRAW_THEN, 2, m[2]));
    /* THE TAIL MUST BE A PLAIN PAYLOAD. A tail carrying its own schedule or
       gate ("…and when this hits, …") is a different sentence, and the
       draw would take none of it. */
    if(!tail || tail.status !== "run" || !(tail.ops || []).length
       || Object.keys(tail).some(k => k !== "status" && k !== "ops")) return null;
    return R([["draw",num(m[1])], ...tail.ops]);
  }
  if(m=c.match(/gains? (\d+)\s*(?:\{r\}|resource)/)) return R([["res",+m[1]]]);
  /* Bare pip costs: "Gain {r}{r}" is two resources — count the symbols. */
  if(m=c.match(/gains? ((?:\{r\})+)/)) return R([["res",m[1].split("{r}").length-1]]);
  if(m=c.match(/gains? (\d+) action points?/)) return R([["ap",+m[1]]]);
  if(m=c.match(/gains? (\d+)\s*(?:\{h\}|life)/)) return R([["life",+m[1]]]);
  /* "Your next ARROW attack this turn gets +3{p}" — the qualifier is not
     decoration. This pattern used to swallow it ([^.+]{0,70}) and emit a
     bare buffNext, so 24 pool cards granted their pump to ANY next attack:
     an arrow buff landed on a sword, a Runeblade buff on a Generic. That is
     the same class as the Mounting Anger filter bug — a printed restriction
     silently dropped, making the card strictly better than printed.
     `attackQual` reads the qualifier off the type line, and null means
     genuinely unqualified. */
  /* A GRANTED ABILITY RIDES ALONGSIDE — ONE READER FOR ALL OF IT (v3.10).

     FaB prints a granted ability in QUOTES, which is what makes it
     readable rather than guessable: the quoted text is a clause in its own
     right, so it goes back through `classifyClause` instead of being
     pattern-matched here. The next-attack rule below has done this since
     v2.30; three other printed shapes did not, and each dropped the rider
     in a different way. This is the one reader they now share. */
  /* A FUNCTION DECLARATION, NOT A `const` — it is called from rules ABOVE
     its own position in this file (the targeted pump at "target … attack
     gets +N{p}"), and a `const` arrow is in the temporal dead zone there.
     Hoisting is the point rather than an accident. */
  /* "this gets <keyword-or-pump> and \"<granted ability>\"" — the SELF
     grant, four pool cards across two heroes, and the worst-behaved of the
     shapes because the head was lost too:

       Hot on Their Heels / Display Loyalty (Fai)
         "…this gets go again and \"When this hits a hero, mark them.\""
       Goon Beatdown / Goon Tactics (Lyath)
         "…this gets +3{p} and \"When this hits a hero, the crowd boos you.\""

     Unanchored, the Fai pair fell through to the loose `mark them` matcher
     — so GO AGAIN was thrown away and the mark fired on PLAY instead of on
     hit. A trigger stripped of its trigger is stronger than printed, and
     losing the keyword is weaker; the card was wrong in both directions at
     once and reported tier `full`.

     `riderOnHit` is routed by `fxParse`, which is the only place that can
     see whether the clause also carries a condition — a gated rider is
     `condOnHit`, an ungated one is `onHit`. */
  if(m=c.match(/^(?:this|it) (?:gains?|gets|has) (go again|\+\d+\s*\{p\}) and ["\u201c'].+["\u201d']$/)){
    const head = /go again/.test(m[1]) ? ["ga"] : ["self", +m[1].match(/\d+/)[0]];
    const rider = quotedRider(c);
    if(rider) return R([head], {riderOnHit: rider.ops, riderHeroOnly: rider.heroOnly});
    /* …OR AN ATTACKS-A-HERO TRIGGER (v5.53) — `fxParse` files it as a
       condition entry carrying `atkHero`, behind the same gate as the head. */
    const atk = quotedAtkHero(c);
    return atk ? R([head], {riderAtkHero: atk}) : R([head]);
  }
  if(m=c.match(/(?:your|the) next([^.+]{0,70}?)attack([^+]*)\+(\d+)\s*(?:\{p\}|power)/)){
    /* THE TAIL RESTRICTS TOO (v3.31). Nimblism's "action card with cost 1
       or less", Scout the Periphery's "you play from arsenal" and
       Re-Charge!'s "you boost" all sat inside the old `[^+]*`. */
    const q = attackQual(m[1], m[2]);
    if(q === false) return null;
    /* A GRANTED ABILITY RIDES ALONG WITH THE PUMP, and it was silently
       dropped. Warrior's Valor prints

         Your next weapon attack this turn gets +3{p}
         and "When this hits, it gets go again."

       and the match above stops at the pump, so the whole quoted ability
       — the half that makes the card a Dorinthea staple — was thrown
       away. Six physical cards across her three pitches. Weaker than
       printed, so `npm run fairness` is one-sided against seeing it, and
       the audit counted the clause as consumed either way.

       FaB prints a granted ability in QUOTES, which is what makes this
       readable rather than guessable: the quoted text is a clause in its
       own right, so it goes back through `classifyClause` instead of
       being pattern-matched here. "When this hits, it gets go again"
       already reads as an on-hit `ga`. If the quoted half cannot be read
       the rider is simply absent — the pump still lands, and the audit
       still reports the clause honestly. */
    const ro = quotedRider(c);
    /* …OR A STATIC ONE (v4.69), which rides on the same entry and lands on
       the collecting attack's LINK rather than in its on-hit list. */
    const rider = ro ? (ro.heroOnly ? {onHitHero: ro.ops} : {onHit: ro.ops}) : quotedStatic(c);
    const op = ["buffNext", +m[3]];
    if(q || rider) op[2] = q || null;
    if(rider) op[3] = rider;
    return R([op]);
  }
  /* "…gets go again and \"When this hits, create N Runechant tokens.\"" —
     Mauvrion Skies, at all three pitches, and the count is PRINTED: 3 at
     red, 2 at yellow, 1 at blue. The old test was the bare string "create
     a runechant", which matches only the blue copy — so red and yellow
     forged NOTHING and blue forged one by accident. `runeHitNext` was a
     boolean, so it could not have carried 3 even if it had matched.
     Viserai's own card, and runechants are his engine. */
  /* "YOUR NEXT <x> ATTACK … GETS GO AGAIN" — and the subject and the tail
     were BOTH unread until v3.31.

     "NON-ATTACK" CONTAINS "ATTACK". The old test was a bare substring, so
     Mage Master Boots' "the next NON-ATTACK action card you play this turn
     gets go again" handed the grant to the next ATTACK instead. That is the
     Reaction-contains-action trap (v2.44) on the single most valuable
     keyword in the game to get wrong — go again keeps your action point.

     AND THE RESTRICTION WAS DROPPED. Trot Along prints "with 3 or less base
     {p}" and Mauvrion Skies "Runeblade attack ACTION CARD you play"; both
     granted go again to any attack at all, reading `tier: full`. */
  if(m = c.match(/(?:your|the) next([^.]*?)\b(non-attack|attack)\b([^.]*?)\s*(?:gets?|gains?|has)\s*go again/)){
    const q = attackQual(m[1], m[3]);
    if(q === false) return null;
    /* "action card" in the tail belongs to the SUBJECT phrase, so on the
       non-attack reading it must not also set `aac` — a card cannot be an
       attack action card and a non-attack one, and asking for both is a
       qualifier that matches nothing. */
    let full = q;
    if(m[2] === "non-attack"){
      full = Object.assign({}, q || {}); delete full.aac; full.nonAtk = true;
    }
    /* AND THE "ATTACK" ANCHOR IS A RESTRICTION TOO (v3.43), symmetric with
       the `non-attack` unpicking directly above. `gaNextQ` is the ONE
       grant in this family with a NON-attack taker (v3.31 added it for
       Mage Master Boots), so it is the one whose qualifier has to be able
       to say "an attack" — its three siblings are attack-only by where
       they are read, which is why Yo Ho Ho! prints the identical "Pirate
       ally attack" phrase into `buffQ` and is safe.

       Two of the six pool grants carried NOTHING that excluded a
       non-attack: Avast Ye! and Hit and Run. Avast Ye! was live — playing
       any of the six Pirate allies in its own deck ate the grant, since
       an ally card is an `Action - Ally` and matches "pirate ally" on the
       type line. Hit and Run escaped only because a powCard carries no
       type line for `{g:[["weapon"]]}` to match: an accident, not a rule.
       Both read `tier: full`. */
    else if(full) full = Object.assign({}, full, {atk: true});
    /* An unqualified grant stays the bare op it has always been — and the
       bare boolean is spent in the attack branch alone, so it needs no
       atom to say what it already cannot reach. */
    const o=[full ? ["gaNext", full] : ["gaNext"]];
    const rn = c.match(RX_RUNE_MAKE);
    if(rn) o.push(["runeHitNext", num(rn[1])]);
    /* A GRANTED ABILITY CAN RIDE WITH GO AGAIN TOO (v3.42) — Avast Ye!:
       "Your next Pirate ally attack this turn gets go again and \"When
       this hits a hero, create a Gold token.\"" The quoted half parsed
       fine — `quotedOnHit` is the one reader every other shape in this
       family already shares — and was simply never asked here, so the
       rider was dropped even though a reader exists for it. That is the
       one card v3.41's `fx.quotedUnread` flag cannot see: it asks "is
       there a reader", and there is.

       MUTUALLY EXCLUSIVE WITH THE RUNECHANT COUNT ABOVE. Mauvrion Skies'
       rider is already read, by name, into `runeHitNext` — asking
       `quotedOnHit` there too would mint the same runechants twice. Only
       a QUALIFIED grant carries a rider: `gaNext`'s bare boolean form has
       no side field to hold one, and no pool card needs it to. */
    if(!rn && full){
      const ro = quotedRider(c);
      if(ro) o[0] = ["gaNext", full, ro.heroOnly ? {onHitHero: ro.ops} : {onHit: ro.ops}];
    }
    return R(o);
  }
  /* "YOU MAY PLAY YOUR NEXT <x> THIS TURN AS THOUGH IT WERE AN INSTANT"
     — Stir the Aetherwinds, and the FOURTH qualified single-shot grant
     beside `buffQ` (power), `gaNextQ` (go again) and `costOff` (cost).

     It reuses `attackQual` and the `non-attack` unpicking verbatim from
     the go-again reader above, which is the third time this family has
     been extended without inventing vocabulary. The same trap applies:
     "action card" in the tail belongs to the SUBJECT, so on the
     non-attack reading it must not also set `aac` — a card cannot be
     both an attack action card and a non-attack one, and asking for both
     is a qualifier that matches nothing.

     UNQUALIFIED IS REFUSED, not defaulted to "any card". No pool card
     prints that wording, and a grant that frees EVERY card at instant
     speed is the strongest thing on this list to get wrong. */
  if(m = c.match(/^you may play (?:your|the) next([^.]*?)\b(non-attack|attack)\b([^.]*?)\s*as though (?:it|they) (?:were|was) an instant$/)){
    const q = attackQual(m[1], m[3]);
    if(!q) return null;
    let full = Object.assign({}, q);
    if(m[2] === "non-attack"){ delete full.aac; full.nonAtk = true; }
    return R([["instantNext", {q: full}]]);
  }
  /* "YOUR NEXT <x> THIS TURN CAN'T BE DEFENDED BY MORE THAN N <kind>
     CARDS" — Confidence, and the FIFTH qualified single-shot grant beside
     `buffQ` (power), `gaNextQ` (go again), `costOff` (cost) and
     `instantNextQ` (the window). Same `attackQual` tail reader, same
     "waits rather than being spent" rule; building it invented no
     vocabulary, which is the fourth time that has been true here.

     THE COUNTED SET IS READ OFF THE LINE, never assumed. Confidence
     prints "non-block cards" and Block is a TYPE (`types.js`: Test of
     Might, Test of Strength, On the Horizon, Crash and Bash), so a
     declared piece of EQUIPMENT is a non-block card and counts. That is
     the literal reading and it is stronger for the attacker than counting
     hand cards alone — which is exactly why it is read off the printed
     word rather than defaulted to dominate's set.

     DOMINATE IS NOT THIS OP. The database prints no reminder text for any
     keyword (which is why the ruling file exists), and this project's
     recorded reading of dominate is "the defender is limited to 1 card
     from hand". Two caps, two counted sets, one reader — `parser.defCap`
     is where they meet. */
  if(m = c.match(/^the next([^.]*?)\battack\b([^.]*?) can'?t be defended by more than (\d+) (non-block|non-equipment) cards?$/)){
    const q = attackQual(m[1], m[2]);
    if(q === false) return null;          /* an unreadable tail refuses the whole clause */
    return R([["defCapNext", +m[3], Object.assign({}, q || {}),
               m[4] === "non-block" ? "nonBlock" : "hand"]]);
  }
  /* ---- "…AND GO AGAIN" IS A SECOND GRANT (v3.99) --------------------
     "This gets +1{p} and go again" was read as the pump ALONE, so the
     printed go again — an ACTION POINT, CR 5.3.5, and this file's own
     "most valuable keyword in the game to get wrong" — was dropped on
     the floor. SECOND STRIKE prints it at all three pitches and reads
     `tier: full`; JACK BE QUICK prints it as an optional cost's rider.

     WEAKER THAN PRINTED, so the one-sided fairness sweep cannot look in
     that direction, and the clause IS consumed, so coverage counts it
     accounted for. Only reading the printed words next to each other
     finds it.

     THE ANCHOR IS THE ADJACENCY, not the presence of the phrase.
     Measured over the pool, five clauses match this pump matcher AND
     contain "go again", and only two of them are grants of both:

       Second Strike        "this gets +1{p} and go again"     BOTH
       Jack Be Quick        "this gets +1{p} and go again"     BOTH
       Rush of Power        "if this HAS go again, it gets +1{p}"  a CONDITION
       Enflame the Firebrand  the go again belongs to a DIFFERENT threshold
       Bait                 an attack-reaction ability that refuses (v3.63)

     A test for the phrase anywhere in the clause hands three of those
     five a keyword their text does not grant them there — stronger than
     printed, which is the direction that steals games.

     THE DISPATCHER DOES THE REST. `classifyClause` returning two ops
     means a conditional clause emits TWO `fx.conds` entries sharing one
     condition, which is the natural expression of "if X, A and B", and
     `execute` already has cases for both (`ga` is a GAIN tracked in a
     local, `self` folds into the attack). Nothing new is wired. */
  if(m=c.match(/(?:^|this(?: attack)? |it )(?:gains?|gets?|has) \+(\d+)\s*(?:\{p\}|power)( and go again)?/)){
    const ops = [["self",+m[1]]];
    if(m[2]) ops.push(["ga"]);
    return R(ops);
  }
  if(m=c.match(/\bamp (\d+)/)) return R([["amp",+m[1]]]);
  if(m=c.match(RX_RUNE_MAKE)) return R([["rune",num(m[1])]]);
  /* RULING: opt X — look at the top X, then put them back on top or bottom
     in any order. The trainer reorders by advisor value and says so. */
  /* ---- TAPPING A HERO (v3.48) ---------------------------------------
     RULING (user, 2026-08-25): "Tapping a hero doesn't mean much on its
     own — when tapped it mainly means it cannot be tapped again to pay a
     cost. The tapping mechanism was added in later sets and older heroes
     are often unaffected by being tapped."

     So the op sets ONE state and nothing else. The narrowness is the
     ruling, not a shortcut: inventing a defence or speed penalty for a
     tapped hero would be the golden rule broken at the keyword level, and
     the ruling says in as many words that most heroes are unaffected.

     "THEM AND ALL ALLIES THEY CONTROL" is one printed sentence naming two
     targets, so it is one op with a flag rather than two clauses — and
     the ally half is what the card is FOR now that allies tap to attack
     (v3.44): a tapped ally cannot swing. */
  if(/^(?:you may )?\{t\} (?:target hero|them)$/.test(c)) return R([["tapFoeHero",1]]);
  if(/^(?:you may )?\{t\} them and all allies they control$/.test(c))
    return R([["tapFoeHero",1,{allies:true}]]);
  if(/^(?:you may )?\{t\} your hero$/.test(c)) return R([["tapSelfHero",1]]);
  /* ---- UNTAP, AND WHY IT ONLY MEANS SOMETHING NOW (v3.47) -----------
     "{u} target ally you control" — Scuttle Toes, Gravy Bones' Legs.
     `{u}` was flagged "not parsed" in the ledger for as long as the flag
     has existed, and REFUSING it was right the whole time: until v3.44
     allies did not tap, so untapping one bought nothing and reading it
     would have been a card doing nothing dressed as a card that works.
     Now `{t}` is what an ally spends to attack, so an untap buys a second
     attack — and it is the ally's ONLY way to swing twice in a turn.

     The scope is the printed one: an ally, controlled by YOU. Widening it
     to any permanent would hand a weapon a second swing, which is the
     Sledge/Scorpio distinction (v2.46) undone from the other end. */
  if(/^\{u\} target ally you control$/.test(c)) return R([["untapAlly",1]]);
  /* "OPT X, WHERE X IS THE DAMAGE DEALT BY THIS" (v4.83) — Aether Spindle.
     This rule read `m[1]==="x" ? 1`, so X was ONE whatever the card dealt:
     four damage opted one card, and a hit prevented to nothing still opted
     one. `tier: full`, because the clause was consumed. X is the damage the
     card's own arcane actually DEALT — `_dmgWay`, recorded where the damage
     lands (v3.62) — so it is a `way:dealt` gate (nothing dealt, nothing to
     opt) whose op takes its number from the trace. That also carries it
     through an arcane-barrier sheet, where the damage is not known until the
     sheet is answered (v4.77's `wayRider`). Any other X refuses: an X this
     reader cannot count is not a 1. */
  if(/^opt x, where x is the damage dealt by this$/.test(c)) return R([["opt", "dealt"]], {cond: "way:dealt"});
  if(m=c.match(/^opt (\d+)\b/)) return R([["opt", +m[1]]]);
  if(/^opt x\b/.test(c)) return null;
  /* "LOOK AT THE TOP N CARDS OF YOUR DECK, THEN PUT THEM BACK IN ANY
     ORDER" — Spire Sniping, and it is NOT opt (v3.71).

     Opt lets you send cards to the BOTTOM; this only reorders the top. So
     reading it as `opt` is wrong in both directions at once — stronger,
     because a card could be buried, and it would also fire Blaze's
     "whenever you OPT" energy trigger off a card that does not opt.

     A CARD DOES NOT OPT BECAUSE IT LOOKS. The keyword is a keyword; the
     printed sentence is a different effect that happens to start the same
     way, which is why `lookOrder` is its own op rather than a flag on the
     other one.

     Anchored on "of YOUR deck" and on the put-back half: three other pool
     records print "look at the top card" — On the Horizon (a bare reveal)
     and Scout the Periphery x3 (TARGET HERO's deck) — and none of them
     reorders anything. */
  if(m=c.match(/^look at the top (\d+|a|one|two|three) cards? of your deck,? then put (?:them|it) back in any order$/))
    return R([["lookOrder", {a:1, one:1, two:2, three:3}[m[1]] || +m[1]]]);
  /* RULING (Ravenous Rabble): reveal the top card, then the attack shifts by
     that card's PITCH — red 1, yellow 2, blue 3. The reveal itself is
     information both players see; the maths is what the engine needs. */
  if(/^reveal the top card of your deck$/.test(c)) return R([["reveal",1]]);
  /* LOOKING IS PRIVATE where revealing is public (CR 3.0.4b, the deck is a
     private zone): the third element says so, and effects.js tells only the
     seat that looked (HIDDEN HANDS H1). */
  if(/^look at the top card of your deck$/.test(c)) return R([["reveal",1,"look"]]);
  /* "TARGET HERO'S DECK" IS A CHOICE OF HERO, NOT THE ACTOR'S OWN DECK
     (S-item, 2026-11-07). Scout the Periphery x3 print "Look at the top card
     of target hero's deck", and this line used to share the "your deck"
     regex above — so the look always read the actor's deck and the
     opponent's could never be chosen. A hero can target either hero, so it
     is a mandatory choice between two printed readings (`modalPrompt`, the
     Stroke of Foresight shape), and the look carries WHOSE deck it reads:
     `["reveal",1,"look","foe"]`. The opposing hero is the first mode, the
     one every other "target hero" payload here resolves to. */
  if(/^look at the top card of target hero'?s? deck$/.test(c)) return R([["modalPrompt", {
    title: "Whose deck do you look at?",
    hint: "Target either hero. Only you see the card, and it stays on top.",
    options: [{label: "Look at the top card of the opposing hero's deck", ops: [["reveal",1,"look","foe"]]},
              {label: "Look at the top card of your own deck", ops: [["reveal",1,"look"]]}]}]]);
  if(m=c.match(/this gets ([+-])x\s*\{p\}, where x is the pitch value of the card revealed/))
    return R([["revPitch", m[1]==="-" ? -1 : 1]]);
  /* THE SAME REVEAL, A DIFFERENT CONSUMER (v3.68). Three pool records
     print "X is the pitch value of the card revealed this way": the two
     Rabbles spend it on the attack's power (`revPitch`, above) and Throw
     Caution to the Wind spends it on a PREVENTION.

     NO X MACHINERY IS NEEDED, which is v3.39's rule about Blaze: X here
     is not a free variable the player chooses, it is settled by the card
     the reveal turns up. The reveal op runs first and leaves `n.revealed`
     on the state; this reads it. Two names because they feed two
     different pools — folding them into one op would make the consumer a
     parameter of a card's text, which is exactly what `revPitch` and
     `revColorPitch` already stay apart to avoid.

     NO RIDER HERE. `ward`'s third element carries Toe the Line's "if you
     prevent damage this way" (v3.67); measured, no pool card prints a
     rider on the revealed-X form, so claiming one would be parsing ahead
     of wiring. */
  if(/^the next time you would be dealt damage this turn, prevent x of that damage, where x is the pitch value of the card revealed/.test(c))
    return R([["revWard", 1]]);
  /* RULING (Knucklehead): roll a d6, and your base intellect becomes the
     roll until end of turn — intellect is the end-of-turn draw, so this is
     a real swing. Two ops, because they are two printed sentences. */
  /* the hyphen is levelled out by SYNONYMS — upstream prints it both ways */
  if(/^roll a (?:6|six) sided die$/.test(c)) return R([["roll",6]]);
  if(/^until end of turn, your base \{i\} is the number rolled$/.test(c)) return R([["intRoll"]]);
  /* RULING (Put in Context): a printed limit on what this may be declared
     against — enforced when blockers are declared, not on resolution. */
  if(/^this can only defend an attack with \d+ or less base \{p\}$/.test(c))
    return NOOP("defender restriction — checked when it is declared as a blocker");
  if(/^play this only if /.test(c)) return NOOP("play restriction — checked before the card can be played");
  /* RULING (Out Pace): a restriction on what may be declared against it */
  if(/^this can'?t be defended by equipment$/.test(c))
    return NOOP("defence restriction — the opponent may not raise equipment against this");
  /* ---- TWO ANCHORS THAT HAD NEVER ONCE FIRED (v4.50) ----------------
     Two readers lived here, for Fender Bender and Overblast, anchored on
     "this gets +X{p}, WHERE X IS THE NUMBER OF …" — which is the RULING's
     paraphrase and **not a wording the database prints on any of 797
     records**. v4.48 measured that, built the `for each` reader the cards
     actually print (see `PER_COUNT`), named these two as "dead rules code
     that reads like a rule (v4.11)" — and left them standing.

     Deleted. The two RULINGS are unchanged and honoured by the `for each`
     reader: Fender Bender is +1 per separate equipment the opponent
     defended with (knowable only after defenders are declared, so it
     resolves late) and Overblast is Dash's per-chain boost count. The op
     KINDS and their fire sites are untouched — only the unreachable
     anchors go, and `tools/anchors.js` is the standing question that
     would have caught them the version they were written. */
  /* RULING (Under Loop): on hit it recycles instead of hitting the graveyard,
     and the combat chain stays open. Written as the bare payload so the
     if/when handler above applies the onHit wrapper itself. */
  /* ---- "RETURN THIS TO ITS OWNER'S HAND, THEN CHARGE YOUR SOUL" (v4.64) --
     > "Create a Courage token. If there are no cards in your soul, return
     >  this to its owner's hand, then CHARGE your soul. (Put a card from
     >  your hand under your hero.)"         — ROARING BEAM, SBL032, Boltyn's

     The database prints no reminder text and the SBL032 face does, and it
     settles what "charge" means as an EFFECT — every other charge in the
     pool is an additional COST (v4.33), paid before the card resolves.
     Here it happens after, and nothing makes it optional: a card from your
     hand goes under your hero. TWELFTH time reading the printing first.

     "THEN" IS LOAD-BEARING. The card goes to the hand FIRST, so it is one
     of the cards the charge may take — a player whose hand is otherwise
     empty charges Roaring Beam itself. So the two are ONE reading in
     printed order, never two clauses, and the charge is a PICK queued
     behind the return: prompts drain at the tail of `execute`, by which
     time the card is back in hand.

     THE WHOLE SENTENCE OR NOTHING (v2.29). Measured over 797 records, it
     is the pool's only "return this to … hand" and its only charge as an
     effect; a bare half of either would be vocabulary with no claimant,
     which is dead rules code that reads like a rule (v4.52). */
  if(/^return this to (?:its owner'?s?|your) hand, then charge your (?:hero'?s? )?soul$/.test(c))
    return R([["returnSelf", 1], ["charge", 1]]);
  if(/^put (?:it|this) on the bottom of (?:its owner'?s?|your) deck$/.test(c))
    return R([["bottomSelf",1]]);
  /* RULING 2026-07-25: transcend flips the card over — it BECOMES Inner Chi
     (printed on its back) and returns to hand instead of hitting the
     graveyard on resolution. Inner Chi is already a card in the database. */
  if(/^transcend$/.test(c)) return R([["transcend"]]);
  /* "THE ATTACKING HERO" IS THE OPPOSING HERO, from the defender's seat —
     the only seat that can read this line, since every card printing it is
     a Defense Reaction. `mark` already writes to `foe(n)`, so the existing
     op is the right one and this is a wording the reader did not have. */
  if(m=c.match(/\bmark (?:them|the attacking hero|target (?:opposing )?hero)\b/)) return R([["mark",1]]);
  if(m=c.match(/put an aim counter on it/)) return R([["aim",1]]);
  /* the dummy has a real deck now, so banishing off the top is a real cost */
  if(/^banish the top card of their deck$/.test(c)) return R([["foeBanishTop",1]]);
  /* AND THE SEAT'S OWN (v6.40) — "Banish the top card of your deck", Pull
     from Beyond's head sentence (staged; Viserai, Between Worlds). The same
     move one seat over, so it is its own op rather than a flag: whose deck
     is milled is what the two differ in. Its "If it's red, …" rider is
     paired in `fxParse`, where the whole card is visible. */
  if(/^banish the top card of your deck$/.test(c)) return R([["banTop",1]]);
  /* THE SAME MOVE, AIMED AT THE OTHER SEAT (Brain Freeze): "put an action
     card with cost 0 from THEIR hand on top of THEIR deck". The reader is
     `optFilter` again — the subject phrase has to be consumed whole or the
     card stays unclaimed — and the destination is fixed by the text.

     It is a separate op from `pickPrompt` because `prompts.js` reads ONE
     side: the sheet is addressed to the seat that played the card, and the
     cards are in the other seat's hand. Supplying the candidates and doing
     the move in the caller is the pattern v3.03's freeze already
     established, and it is what keeps the prompt module data-driven. */
  if(m=c.match(RX_FOE_TOP)){
    const filter = pickSubject(cased(RX_FOE_TOP, 1, m[1]));
    if(!filter) return null;
    return R([["foePick", {zone:"hand", to:"deckTop", filter,
      title:"Put one of their cards on top of their deck",
      hint:"It leaves their hand and becomes the next card they draw."}]]);
  }
  /* THE SAME CROSS-SEAT SHAPE, READING A ZONE BOTH PLAYERS CAN SEE (Pass
     Over): "banish target card from an opposing hero's graveyard". The
     CHOICE is the caster's — the card says "banish target", not "they
     banish" — and the card is in the other seat's zone, which is exactly
     what `foePick` is: candidates from over there, chosen here, moved
     there.

     IT IS THE SAME OP AS BRAIN FREEZE'S, deliberately. A `foePickBanish`
     beside a `foePickTop` would be two bodies for one shape, and the
     lesson this project keeps paying for is that the second one drifts
     (v3.41's matcher written twice, v3.50's guard without its sibling).
     The zone and the destination are DATA on the op.

     `pickSubject` rather than `optFilter`, because the printed subject is
     a bare "card" — genuinely unrestricted, and `optFilter` refuses that
     for the cost readers it serves. */
  if(m=c.match(RX_FOE_GY)){
    const filter = pickSubject(cased(RX_FOE_GY, 1, m[1]));
    if(!filter) return null;
    return R([["foePick", {zone:"grave", to:"banish", filter,
      title:"Banish a card from their graveyard",
      hint:"It goes to their banished zone."}]]);
  }
  /* RETRIEVE (Memorial Ground): a MANDATORY target pick from the graveyard
     back onto the deck — reads the subject the same way optFilter already
     does for optional-cost riders, and refuses (returns null, leaving the
     card unclaimed) on anything it cannot read honestly, same discipline.
     min:1 makes the prompts.js `pick` mandatory rather than a decline-able
     optional cost. Written generically (zone/to are data, not hardcoded to
     this one card) so a future "put target X from your Y on top of your
     deck" reuses it rather than growing its own op. */
  /* THE DESTINATION IS THE PRINTED HALF THAT VARIES, so it is read rather
     than fixed: Memorial Ground says "on top", Preserve Tradition says "on
     the bottom". Written as one reader because they are one sentence with
     one word different — two readers here is the drift this file names on
     nearly every page. */
  /* AND THE TWO-TARGET FORM IS READ FIRST (v4.59). It cannot be a widening
     of the reader below: ONE filter covering both subjects is the union,
     and a union bounded at two accepts two Runeblade ATTACKS — the printed
     second target silently deleted, which is v3.31's swallowed tail in the
     direction that steals games. `filters` is a LIST and `promptReady` asks
     for a PERFECT MATCHING, so one of each is the only legal answer.

     EACH SUBJECT GOES THROUGH `pickSubject`, so no vocabulary is invented
     and an unreadable HALF refuses the WHOLE clause (v2.29) rather than
     leaving the card holding one target it never printed alone.

     IT NEEDS NO NEW MACHINERY BEYOND THE MATCHING (v3.58, v3.73): `sel` has
     been an array in TAP ORDER since `prompts.js` was written and
     `moveCards`' deckTop branch front-inserts the list, so the printed "in
     any order" IS the selection order — the first card tapped is the first
     card drawn.

     AND IT CREATES A LEGALITY THAT DID NOT EXIST. Measured, NO activation
     line in the pool had a pick as its payload before this one, so an
     ability whose sheet cannot be satisfied — an empty graveyard, on turn
     one — would destroy the piece, spend {r} and the action point, and skip
     the sheet. v2.04's mirror, which v4.49 states in as many words: a PAID
     cost that does nothing is the player losing value for a play the rules
     should have refused first. `abPickTargets` is the one reader and both
     boards refuse it (v3.11). */
  if(m=c.match(RX_GY_DECK2)){
    /* THE SUBJECTS KEEP THEIR PRINTED CAPITALISATION, and the HINT is why
       it matters twice over: `cased` exists so `pickSubject`'s named-card
       branch can see a proper noun (v3.53), and this sheet also prints the
       two subjects back to the player, where "runeblade" reads as a typo. */
    const subA = cased(RX_GY_DECK2, 1, m[1]), subB = cased(RX_GY_DECK2, 2, m[2]);
    const fA = pickSubject(subA), fB = pickSubject(subB);
    if(!fA || !fB) return null;
    const top2 = m[3] === "top";
    const where = top2 ? "top" : "the bottom";
    return R([["pickPrompt", {zone:"grave", to: top2 ? "deckTop" : "deckBottom",
      filters:[fA, fB],
      title:"Put two cards from your graveyard on " + where + " of your deck",
      hint:"One of each — " + subA + ", and " + subB + "."
        + (top2 ? " The first you tap is the first you draw." : "")}]]);
  }
  if(m=c.match(RX_GY_DECK)){
    const filter = pickSubject(cased(RX_GY_DECK, 1, m[1]));
    if(!filter) return null;
    const top = m[2] === "top";
    return R([["pickPrompt", {zone:"grave", to: top ? "deckTop" : "deckBottom",
      filter, min:1, max:1,
      title:"Put a card from your graveyard on " + (top ? "top" : "the bottom") + " of your deck"}]]);
  }
  /* RETURNING FROM THE GRAVEYARD TO HAND — the same pick with a third
     destination, and the "you may" is what makes it OPTIONAL rather than a
     second shape. `min` carries that: 1 for a printed "return target …",
     0 for "you may return …", which is what gives prompts.js its "Choose
     none" button and stops a mandatory sheet appearing for a card that
     printed a choice.

     BECKONING HAUNT REFUSES HERE AND THAT IS CORRECT. It prints "return
     target aura WITH COST X from your graveyard to your hand" against an
     {x}{x}{r} cost; `optFilter` cannot consume "with cost x", so the whole
     subject fails to read and the clause stays unclaimed. Reading it as a
     bare "aura" would drop a printed restriction — the v3.31 shape, and
     the direction that steals games. X-costs were refused across this
     engine on purpose until v4.71/v4.72 built both kinds; this was that
     refusal arriving through the subject reader rather than as a special
     case. */
  /* …AND AT v4.71 IT READS, BECAUSE X IS SETTLED BY THE CHOICE. "Target
     aura with cost X" against an {x}{x}{r} cost is Blaze's shape (v3.39):
     the player picks an aura and X is that aura's own printed cost, so no
     number is ever asked for. `xOf` names what X is read off; the cost's
     own X pips ride on the powCard (`_xPips`), and `parseHeroPower`
     refuses a line whose pips and whose coupling do not come together —
     an X cost with nothing to settle it would be read as FREE.

     "TARGET" IS PRINTED AND IS NOT PART OF THE SUBJECT. The graveyard-to-
     deck reader above consumes it in its own pattern; this one captured
     it, and `optFilter` read it as a CLASS. */
  if(m=c.match(RX_GY_HAND)){
    let sub = cased(RX_GY_HAND, 2, m[2]);
    const tgt = /^target\s+/i.test(sub);
    sub = sub.replace(/^target\s+/i, "");
    const xm = sub.match(/^(.+?) with cost x$/i);
    if(xm) sub = xm[1];
    const filter = pickSubject(sub);
    if(!filter) return null;
    const may = !!m[1];
    return R([["pickPrompt", Object.assign({zone:"grave", to:"hand", filter,
      min: may ? 0 : 1, max:1,
      title: xm ? "Return an aura from your graveyard — X is its cost"
         : may ? "Return a card from your graveyard to your hand?"
               : "Return a card from your graveyard to your hand",
      hint: xm ? "Only what you can pay for is offered." : may ? "You don't have to." : undefined},
      xm ? {xOf: "cost"} : {}, tgt ? {tgt: true} : {})]]);
  }
  /* AWAKEN (v6.47, CR 8.5.43: "To awaken a double-faced card, its back-face becomes its
     active face"). Prism's hero prints "Awaken target figment you control": a declared
     target among the seat's own permanents, flipped where it lies by `effects.awaken`. */
  if(/^awaken target figment you control$/.test(c))
    return R([["pickPrompt", {zone:"board", filter:{ty:"figment"}, min:1, max:1, tgt:true, awaken:true,
      title:"Choose a figment you control — it awakens"}]]);
  /* THE GATE'S GRANT (v6.41) — see RX_BAN_PLAY. `banStamp` is the stamp
     Mounting Anger's rider writes on a card it has just banished; here the
     card is already there (`zone` banish, no `to`), so the same answer path
     stamps it where it lies. No speed is granted: the card is played at its
     own printed speed, for its own printed cost. */
  if(m=c.match(RX_BAN_PLAY)){
    const filter = pickSubject(cased(RX_BAN_PLAY, 1, m[1]));
    if(!filter) return null;
    return R([["pickPrompt", {zone:"banish", filter, min:1, max:1, tgt:true,
      banStamp:{playThisTurn:true},
      title:"Choose a card in your banished zone — it may be played this turn"}]]);
  }
  /* THE DECK SEARCH — see RX_DECK_SEARCH's header for why the disposition
     is anchored and why the shuffle is the price of looking.

     `shuffleAfter` IS NOT `shuffleDraw`. Hope Merchant's Hood's flag
     shuffles AND draws what was put back, gated on `picked.length`; this
     one draws NOTHING (the found card is already moving to hand) and fires
     WHETHER OR NOT a card was taken, because the sheet showed the
     controller their matching cards in deck ORDER either way. Reusing the
     Hood's flag would hand a search a free card and let a decline keep the
     order it just learned — wrong in both directions at once. */
  if(m=c.match(RX_DECK_SEARCH)){
    const filter = pickSubject(cased(RX_DECK_SEARCH, 2, m[2]));
    if(!filter) return null;
    const may = !!m[1];
    /* `reveal`: "reveal it" — the found card is KNOWN to both in the hand */
    const arena = !!m[3];
    return R([["pickPrompt", Object.assign({zone:"deck", to: arena ? "arena" : "hand", filter},
      arena ? {} : {reveal:true}, {min: may ? 0 : 1, max:1, shuffleAfter:true,
      title: may ? "Search your deck?" : "Search your deck",
      hint: may ? "You don't have to. Your deck is shuffled either way."
                : "Your deck is shuffled afterwards."})]]);
  }
  /* "THIS ENTERS THE ARENA WITH A +1{p} COUNTER" (v3.57) — the same
     counter vocabulary as `ctrPut`, aimed at the card itself as it
     lands. Waxing Specter prints it behind "if you've pitched a blue card
     this turn", so it arrives here as a GATED op and `execute`'s
     condition loop is what decides whether it runs — which is why it is
     an op rather than an `fx` field: a field would land unconditionally
     and the printed gate would be decoration.

     IT IS STASHED, NOT APPLIED, exactly as `selfDestruct` is. The card is
     not on the board when the op runs, so the op records the intent and
     the board-placement site stamps it — the pattern `_selfDestruct` and
     the suspense counters already follow. */
  /* A READER THAT CANNOT READ ITS OWN MATCH MUST NOT CONSUME THE CLAUSE.
     `CTR_KINDS` is tested in the GUARD, not in the body: written as a
     match-then-refuse this rule swallowed Malefic Incantation's "this
     enters the arena with 3 VERSE counters" — a kind it does not know —
     and returned null, which killed a clause an existing verse reader
     further down was already handling. The card went `full` -> `part`
     and `coverage.test.js`'s pinned baseline is what caught it.

     Falling through keeps BOTH properties: an unknown kind still refuses
     if nothing else claims the clause (classifyClause returns null at the
     end), and a reader that does know the shape still gets its turn. */
  if((m=c.match(/^this enters the arena with (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters?$/))
     && CTR_KINDS[m[2]]){
    const kind = CTR_KINDS[m[2]];
    const cn = CTR_WORDS[m[1]] != null ? CTR_WORDS[m[1]] : parseInt(m[1], 10);
    if(cn > 0) return R([["ctrSelf", {kind, n:cn, label:m[2]}]]);
  }
  /* A TARGETED COUNTER PUT (v3.53) — "put a steam counter on a Hyper
     Driver you control", "put three +1{p} counters on target aura with
     ward you control".

     `counters` has been a per-side map keyed by uid for a long time and
     `aim` was the one worked example of putting one on a chosen object.
     This is the general form: a KIND, an AMOUNT and a TARGET read from a
     printed filter, with the choice offered when more than one permanent
     qualifies.

     BOTH NUMBERS COME OFF THE LINE. Astral Etchings prints three / two /
     one across its three pitches, so a hardcoded amount would be right
     for one printing and silently wrong for the other two — the same
     reason `rustDestroy` reads its threshold (v3.17) and Thunder Quake's
     heave reads both of its (v3.32).

     "YOU CONTROL" IS CONSUMED, and it is the one phrase that may be:
     the op is actor-relative and searches the ACTOR's own permanents, so
     the words restate what the target zone already says. v3.18 settled
     exactly this for `optFilter`'s destroy costs. Everything else in the
     subject still has to be read whole, so "target aura with ward" keeps
     its ward and an unreadable subject refuses the clause.

     WHAT THIS DELIBERATELY DOES NOT CLOSE: Crankshaft and Big Bertha
     print the same payload behind *"when this is banished from
     boosting"*, and no such trigger exists. The when-handler's trigger
     vocabulary is CLOSED, so those clauses still refuse as a whole and
     the two cards stay `part` — a payload that parses with no schedule to
     fire on is the one shape `failstates.js` cannot see (v3.07), and it
     is avoided here by the wrapper refusing rather than by anything this
     reader does. */
  /* THE KIND IS TESTED IN THE GUARD, for the reason spelled out at
     `ctrSelf` below: a match-then-refuse steals the clause from any
     reader further down that DOES know the shape. */
  /* SHARPEN — AND THE PRINTED CARD IS THE ORACLE FOR A KEYWORD, FOURTH
     TIME (v3.66). The database carries no reminder text for any keyword,
     and the ruling recorded 2026-07-25 said "ADD +1 ATTACK POWER COUNTER
     … AT END OF TURN, REMOVE ALL +1 ATTACK POWER COUNTERS". The MPW103
     printing of Edict of Steel prints it in parentheses and is more
     precise than the ruling in the way that matters:

       Sharpen target sword you control. (Put a +1{p} counter on it.
       REMOVE ALL +1{p} COUNTERS FROM IT at end of turn.)

     All of them, and only from IT — so a sword sharpened after Glisten
     has distributed counters loses those too. Clash of Agility, Thunder
     Quake, Pick Up the Point and now this: reading the printing is the
     FIRST thing to try, not the last.

     IT IS `ctrPut`, NOT NEW MACHINERY (v3.58's rule). The kind is `pow`,
     which is the printed spelling `+1{p}` already maps to; the candidate
     scan already covers the board AND the gear, which is where a sword
     lives; and the pick sheet already exists for two or more. What the
     keyword adds is the WIPE, which rides on the spec because it belongs
     to the sharpen rather than to the sword — the sword's own text says
     nothing about it, which is exactly why `idleCounterWipes` (whose
     predicate is the PIECE's printed line) cannot answer for it. */
  /* CR 8.5.58 (verbatim): "Sharpen is a discrete effect and delayed-triggered effect. To sharpen a card, put a +1 {p}
        counter on it, and then at the beginning of the end phase, remove all +1 {p} counters from it."
     CR 8.5.58a (verbatim): "The player is considered to sharpened, and the card is considered to be sharpened."
     The put is `ctrPut`; the end-phase removal is its `wipeEnd` stamp. Driven in test/cr8e.test.js. */
  if(m = c.match(/^sharpen (.+)$/)){
    let subj = String(cased(/^sharpen (.+)$/, 1, m[1]) || "").trim()
                 .replace(/\s+you control\b/i, " ")
                 .replace(/^target\s+/i, "")
                 .replace(/\s+/g, " ").trim();
    const filter = pickSubject(subj);
    if(!filter) return null;
    /* TARGETED OFF THE PRINTED WORD (v5.22) — see the plain put below */
    return R([["ctrPut", {kind:"pow", n:1, filter, label:"+1{p}", wipeEnd:true,
      ...(/^target\b/.test(m[1]) ? {target: true} : {})}]]);
  }
  if((m=c.match(RX_CTR_PUT)) && CTR_KINDS[m[2]]){
    const kind = CTR_KINDS[m[2]];
    const n = CTR_WORDS[m[1]] != null ? CTR_WORDS[m[1]] : parseInt(m[1], 10);
    if(!(n > 0)) return null;
    /* the SUBJECT keeps its printed capitalisation — "a Hyper Driver" is
       a NAME, and `optFilter`'s name branch is anchored on a proper noun.
       `ctrSubject` is the one reader for all three counter clauses and
       refuses an UNRESTRICTED answer; see its header. */
    const filter = ctrSubject(cased(RX_CTR_PUT, 3, m[3]));
    if(!filter) return null;
    /* "ON TARGET aura" IS TARGETED; "on AN aura" IS NOT (v5.22). A targeted
       op with nothing to target is a play the rules refuse
       (`playTargetWhy`); an untargeted one simply finds nothing and the rest
       of the card resolves — Uphold Tradition's flip turns its Ward 1 on
       (ruling 2026-10-04) whether or not an aura takes the counter. The flag
       is opt-in (v3.58), so every untargeted spec keeps its shape. */
    return R([["ctrPut", {kind, n, filter, label:m[2],
      ...(/^target\b/.test(m[3]) ? {target: true} : {})}]]);
  }
  /* ============================================================
     GLISTEN — AN ALLOCATION, AND A WIPE WITH A WIDER SCOPE (v4.44)

     > "Distribute up to four +1{p} counters among any number of weapons
     >  you control.
     >  At the beginning of your end phase, remove all +1{p} counters from
     >  weapons you control."

     THE LAST POOL CARD AT `tier: none`, and the one whose recorded
     blocker was named correctly: `prompts.js` has five variants and not
     one APPORTIONS. `pick` chooses a SET, and a set cannot say "two of
     these on that one" — so the sixth variant is the work, and `ctrPut`
     carries `spread` to ask for it.

     "UP TO" INCLUDES ZERO, so the sheet's floor is 0 and declining is a
     printed line of play rather than a cancel. And the whole distribution
     is ONE op: the count is a single pool split across targets, so four
     single-counter ops would need `runOps` to thread "how many are left"
     between them — state no op carries (v3.71, v3.88, v4.43).

     IT SHARES EVERYTHING ELSE `ctrPut` ALREADY HAS — the closed
     `CTR_KINDS` vocabulary (a counter nothing consumes is a no-op wearing
     a number, v3.55), the printed number, `pickSubject`, the board AND
     gear candidate scan (v3.33, v3.55), and the single-candidate fast
     path that places a FORCED distribution with no sheet at all. That
     last one is not a nicety: Boltyn is the only hero who decks Glisten
     and he prints exactly ONE weapon, two-handed, so his loadout can
     never wear a second and the allocation he faces is forced. A sheet
     offering a single forced choice is a tap that teaches nothing
     (v3.55). The MULTI-target path is therefore LATENT and drilled with a
     synthetic (v3.73) — measured: the pool's only runtime gear-equips are
     Arakni's `equipTok` and the two `retrieve` cards, and none is in
     Boltyn's list. It is still a printed decision, and a reader that
     cannot express one is reading the card wrong whether or not anything
     notices today. */
  if((m=c.match(RX_CTR_SPREAD)) && CTR_KINDS[m[2]]){
    const kind = CTR_KINDS[m[2]];
    const n = CTR_WORDS[m[1]] != null ? CTR_WORDS[m[1]] : parseInt(m[1], 10);
    if(!(n > 0)) return null;
    const filter = ctrSubject(cased(RX_CTR_SPREAD, 3, m[3]));
    if(!filter) return null;
    return R([["ctrPut", {kind, n, filter, label:m[2], spread:true}]]);
  }
  /* THE SECOND SENTENCE IS A DELAYED TRIGGER ON THE SIDE, NOT A STAMP.
     `wipeEnd` (v3.66) marks the PIECE that was sharpened, because sharpen
     prints "remove all +1{p} counters FROM IT". This prints "from weapons
     you control" and is evaluated when the trigger fires, so a weapon
     that was equipped after Glisten resolved loses its counters too and a
     weapon Glisten never touched is not spared. Read as a stamp it would
     spare both — weaker than printed, and invisible while the one deck
     that holds it wears a single weapon.

     AND GLISTEN IS AN INSTANT, which is what makes the side-level record
     load-bearing rather than tidy: played on the opponent's turn the
     counters land now and the wipe waits for the controller's NEXT end
     phase, a full turn of +{p} later. `beginEndPhase(game, seat)` is
     already per-seat, so that falls out.

     THE SCOPE IS CARRIED, not baked into the field's name. Both halves
     are read off this line anyway — the kind through `CTR_KINDS` and the
     subject through `pickSubject` — so storing them costs nothing and is
     the faithful reading; a `powWipeEnd` boolean would move "+1{p}" and
     "weapons" into `effects.js`, which is the golden rule broken at the
     schedule level. */
  if((m=c.match(RX_CTR_END)) && CTR_KINDS[m[1]]){
    const kind = CTR_KINDS[m[1]];
    const filter = ctrSubject(cased(RX_CTR_END, 2, m[2]));
    if(!filter) return null;
    /* THE PRINTED SUBJECT PHRASE RIDES ALONG, because the FEED is a reader
       (v4.24) and a line that says "on a weapon" while the spec carries a
       filter has the noun written into `effects.js` — the golden rule one
       message over. Read off the same capture the filter came from, so the
       two cannot disagree about what the card named. */
    return R([["ctrEnd", {kind, filter, label:m[1], subj:String(m[2]).trim()}]]);
  }
  /* RETRIEVE — and THE PRINTED CARD IS THE ORACLE FOR A KEYWORD (v3.32),
     for the third time. The database carries no reminder text for any
     keyword and upstream's own `keyword.json` lists Retrieve with an
     EMPTY description, so this looked like a question that had to be
     booked. The SAR017 printing of Pick Up the Point answers it in
     parentheses:

       "When this attacks, you may retrieve a dagger from your graveyard.
        (Pay {r} to equip it.)"

     So retrieve is a graveyard pick whose price is {r} and whose
     destination is the GEAR zone — it comes back equipped, not to hand.
     That matches the recorded ruling (user, 2026-07-25) exactly, which
     said a player "will need to pitch if they do not have 1 resource to
     be consumed" and never named the destination.

     IT NEEDED THE GEAR ZONE TO REACH THE GRAVEYARD FIRST. Until v3.53 a
     destroyed piece was flagged in place and filed nowhere, so the pool's
     only daggers could never be in a graveyard and this reader would have
     been a card that does nothing. RULING (user, 2026-08-29) moved them;
     see `effects.sweepGear`. Mark of the Huntsman destroys ITSELF to
     mark, which is the loop these two cards are printed for.

     THE SUBJECT IS AN EQUIPMENT SUBTYPE, and it is read off the printed
     TYPE LINE rather than guessed — `optFilter` is tried first so a
     retrieve that ever named a subject it already knows keeps one reader,
     and only a single bare word falls through to the subtype branch. A
     word is either consumed whole or the clause refuses, same discipline
     as everywhere else: "a dagger with cost 1 or less" fails the
     single-word test and stays unclaimed rather than dropping the limit. */
  if(m=c.match(RX_RETRIEVE)){
    const raw2 = String(cased(RX_RETRIEVE, 2, m[2]) || "").trim();
    const may  = !!m[1];
    let filter = pickSubject(raw2);
    if(!filter){
      const sub = raw2.replace(/^(?:a|an|one)\s+/i, "");
      if(!/^[A-Za-z][A-Za-z-]*$/.test(sub)) return null;
      filter = {tt: "\\b" + sub.toLowerCase() + "\\b"};
    }
    return R([["pickPrompt", {zone:"grave", to:"gear", filter,
      min: may ? 0 : 1, max:1,
      /* THE PRICE IS THE KEYWORD'S, off the printed reminder text. */
      cost:1, equipStamp:true,
      title:"Retrieve from your graveyard?",
      hint:"Pay {r} to equip it."}]]);
  }
  /* ---- BANISH-FOR-COUNTERS, AND PLAY IT AT INSTANT SPEED (v3.39) ----
     Blaze's hero ability, whose cost is "Remove X energy counters":

       "Banish a Wizard non-attack action card from your hand with an
        effect that deals arcane damage equal to X. You may play it this
        turn as though it were an instant."

     X IS NOT A FREE VARIABLE. The player picks a card and X is that
     card's OWN arcane damage, so the amount is settled by the choice —
     which is why this needs no X-cost machinery and why the filter, not
     a number prompt, is where the coupling lives. The QUEUE SITE bounds
     it by the counters actually held (`arcLe`), the same way `notUid` is
     supplied there for `notSelf` (v3.20): a bound that depends on the
     game cannot come from a memoized parse.

     THE SUBJECT MUST BE CONSUMED WHOLE, as everywhere `optFilter` is
     used — an unreadable subject refuses the clause and leaves the card
     unclaimed rather than banishing something the text never named. */
  if(m=c.match(/^banish (.+?) from your hand with an effect that deals arcane damage equal to x$/)){
    const filter = staticFilter(optFilter(m[1]));
    if(!filter) return null;
    /* `arcGe:1` is the printed "WITH an effect that deals arcane damage":
       a card the engine cannot count arcane on is not a legal choice,
       because that number is the COST. */
    return R([["pickPrompt", {zone:"hand", to:"banish",
      filter: Object.assign({}, filter, {arcGe: 1}),
      min:0, max:1, ctrSpend:"energy", playThisTurn:true,
      title:"Banish a card? You pay energy equal to its arcane damage"}]]);
  }
  /* ---- "PUT A CARD FROM YOUR HAND INTO YOUR SOUL" (v4.01) ----------
     HALO OF ILLUMINATION — "Instant - {r}, destroy this: Put a card from
     your hand into your soul. If it's Light, draw a card."

     A PLAIN PICK. `moveCards` already routes to `soul` through its
     fallback (`soul` is a real side array), so nothing new is moved —
     what was missing was a rule that emits the spec, which is why
     `parseHeroPower` refused the whole line and the equipment had no
     powCard at all. v3.47's shape: reading the PAYLOAD is what creates
     the route, and the plumbing was already there.

     `min:1` — the card does not say "you may", so the put is mandatory;
     `buildPrompt` returns null on an empty hand and the sheet politely
     skips itself, which is the difference between mandatory and
     impossible.

     THE RIDER IS PAIRED IN `fxParse`, not here: "IT" is the card that was
     PUT (v2.33's Bull's Eye Bracers, v3.47's Scuttle Toes, v3.92 — fourth
     time), and this reader sees one clause at a time. */
  if(/^put (?:a|an|one) card from your hand into your (?:hero'?s? )?soul$/.test(c))
    return R([["pickPrompt", {zone:"hand", to:"soul", min:1, max:1,
      title:"Put a card into your soul"}]]);
  /* "YOUR FIRST ATTACK EACH TURN GETS +1{p}" IS A STANDING STATIC (v4.83) —
     The Suspense is Killing Me, an aura that stays in the arena for as long
     as its suspense counters last. It read as an op, `firstAtkBuff`, which
     fired ONCE, when the aura was PLAYED — so the printed "each turn" held
     for exactly the turn it arrived. A CARD FACT, not an op (`noDrx`'s
     shape, v4.60): `fx.firstAtk` is read off the board at every attack's
     declaration, and applies while the attack is the turn's first. */
  if(m=c.match(/^your first attack each turn gets \+(\d+)\s*\{p\}$/))
    return R([["noop", "it applies to the turn's first attack"]], {firstAtk: +m[1]});
  /* ---- "LOSES AND CAN'T GAIN PHANTASM" (v6.47, Prism reader 5b) ------------------------
     Passing Mirage: "Your first Illusionist attack each turn loses and can't gain phantasm."
     A STATIC on an aura (`firstAtk`'s shape): `fx.firstLoseKw` = {q, kw}, read off the
     arena when an attack is declared (`effects.execute`), and it applies while that attack
     is the turn's first one the qualifier matches (`hist.atkTy`). Dream Weavers: "The next
     Illusionist attack action card you play this turn loses and can't gain phantasm" — a
     one-shot grant on the `buffNext` queue with no power and a `loseKw` rider, spent by
     the card it matches. Both land on the chain link as `pend.loseKw`, and the one site that
     reads phantasm (`afterDefenders`) asks it: "loses" strikes the printed keyword and
     "can't gain" a granted one, and that site is where either would act. The keyword is
     closed to phantasm, the only one the pool says this of. */
  if(m=c.match(/^your first (.+?) attack each turn loses and can't gain (phantasm)$/)){
    const q = attackQual(m[1], "");
    if(q === false) return null;
    return R([["noop", "it applies to the first such attack each turn"]], {firstLoseKw: {q, kw: m[2]}});
  }
  if(m=c.match(/^the next (.+?) attack (action cards?) you play this turn loses and can't gain (phantasm)$/)){
    const q = attackQual(m[1], m[2] + " you play this turn");
    if(q === false) return null;
    return R([["buffNext", 0, q, {loseKw: m[3]}]]);
  }
  /* ---- "-N{p} WHILE DEFENDING" (v6.47, Prism reader 6) ---------------------------------
     Herald of Triumph: "Attack action cards get -1{p} while defending this." A STATIC on the
     attack (`fx.defAtkPow`), applied to the declared wall's attack action cards where a
     defender's power is read: phantasm's pop (`afterDefenders`) is the only such reader, so
     a 6{p} blocker meets this Herald as a 5. Herald of Victoria's discard instant: "Until end
     of turn, attack action cards your opponents control get -1{p} while attacking and
     defending." A "this turn" standing grant on the OPPONENT's `atkBuff` ({amt: -N, q:
     attack action card, def: true}): `linkPumps` applies it while attacking (every standing
     grant is read there) and the pop site while defending. */
  if(m=c.match(/^attack action cards get -(\d+)\s*\{p\} while defending this$/))
    return R([["noop", "it applies to the attack action cards that defend against this"]], {defAtkPow: -m[1]});
  if(m=c.match(/^until end of turn, attack action cards your opponents control get -(\d+)\s*\{p\} while attacking and defending$/))
    return R([["foeAtkBuff", -m[1], {aac: true}, "turn"]]);
  /* "THE FIRST <qual> ATTACK ACTION CARD YOU PLAY EACH TURN GETS +N{p}" (v6.47, Pierce
     Reality) — `firstAtk`'s static with a qualifier and the word PLAY: a weapon swing is
     activated, not played, so only a card played counts toward "first" (`hist.atkTy`). */
  if(m=c.match(/^the first (.+?) attack (action cards?) you play each turn gets \+(\d+)\s*\{p\}$/)){
    const q = attackQual(m[1], m[2] + " you play");
    if(q === false) return null;
    return R([["noop", "it applies to the first such card played each turn"]], {firstPlayBuff: {q, n: +m[3]}});
  }
  /* "INTIMIDATE TARGET HERO" IS AN OP (S-2, QA-A). It was a NOOP whose text
     described the trainer dummy ("live — the dummy loses a card…") and
     nothing ran: the real intimidate lived only on an attack carrying the
     keyword. CR 8.5.10 is quoted at `effects.intimidateFoe`, the one body. */
  if(/^intimidate target hero$/.test(c)) return R([["intimidate"]]);
  /* RULING 2026-07-25 (Ninja / Crouching Tiger) — a card minted straight into
     the banished zone, playable that turn. Written generically off the name in
     the text, so it is not Crouching-Tiger-specific. */
  if(m=c.match(/^create a ([a-z][a-z' -]*?) in your banished zone$/))
    return R([["mkBanish", m[1].trim()]]);
  if(/^you may play it this turn$/.test(c))
    return NOOP("it may be played from the banished zone this turn");
  if(m=c.match(/^the next ([a-z][a-z' -]*?) you play this turn gets \+(\d+)\s*\{p\}$/))
    /* THE NAME KEEPS ITS PRINTED CAPITALISATION (v5.33): the feed line read
       "the next crouching tiger" off the lowercased clause (QUEUE v3 S4). The
       match is case-insensitive at the reader (`norm`), so only the words move. */
    return R([["namedBuff", String(cased(/^the next (.+?) you play this turn gets \+\d+\s*\{p\}$/, 1, m[1])).trim(), +m[2]]]);
  /* activation gates on equipment abilities — the gate is its own printed
     sentence, so it must read as accounted-for while fx.activateIf enforces it */
  if(/^activate this(?: ability)? only (?:if|while|during)/.test(c))
    return NOOP("a condition on the ability — it can only be used when that holds");
  /* Clash fires when the card DEFENDS (which is what every clash card says),
     resolved in the defence step off the clash keyword. */
  if(/^clash with the attacking hero$/.test(c))
    return NOOP("clash — resolved when this blocks, off the clash keyword");
  /* RULING (Draconic chain): a card can make your next attack count as Draconic */
  /* upstream dropped ", in addition to its other card types" and moved the
     trigger to the front; the if/when handler above unwraps "when this
     attacks," and hands the payload here either way. */
  /* "YOUR NEXT ATTACK" (P5d2): the grant waits on the seat and is spent by the next attack that seat plays or
     activates, whatever it is. Driven in test/costtax.test.js.
     CR 1.8.10 (verbatim): "If an effect specifies "your next attack" but does not specify how the player gains
        control of the attack, it refers to the next attack that is played, activated, triggered, or otherwise comes
        under the player's control, and the effect applies to the attack at that time." */
  if(/^your next attack this combat chain is draconic(?: in addition to its other card types)?$/.test(c))
    return R([["dracNext",1]]);
  /* ---- THE STANDING TWIN (v4.19) -----------------------------------
     "Your ATTACKS are Draconic this combat chain" — Enflame the
     Firebrand's middle rung, and the pool's only printing of it.

     A STANDING GRANT IS NOT A SINGLE-SHOT ONE (v3.87), and getting it
     backwards is wrong in both directions: read as `dracNext` the first
     attack spends it and every later one on the chain is plain, which is
     WEAKER than printed; and v4.06 had to build the spend for `dracNext`
     precisely because a standing read of a single-shot line was STRONGER
     than printed. The printed words are the discriminator — "your NEXT
     attack" against "your ATTACKS" — so they are two ops, not one with
     a flag.

     IT COMPOUNDS, which is why the split matters here more than usual:
     `parser.dracLinks` counts Draconic chain links, and that number is
     Fai's discount, every `dracN` gate and Mounting Anger's banish
     bound. Enflame is in FAI's deck. */
  if(/^your attacks are draconic this combat chain(?: in addition to their other card types)?$/.test(c))
    return R([["dracChain",1]]);
  /* ---- THE NEXT CARD, NOT THE NEXT ATTACK (v5.53, QUEUE S15) --------
     Fealty: "The next CARD you play THIS TURN is Draconic." A third grant
     beside the two above, because the printed words differ on both axes:
     any card played (an instant, a defence reaction, a non-attack action)
     where `dracNext` waits for an attack, and the turn where both of those
     print the combat chain. Spent by the card that takes it (v4.06), and
     the card itself is Draconic — `effects.execute` stamps `_drac` on the
     played instance, so its chain link, "if it is Draconic", a Draconic
     qualifier and the turn's play record all read one fact. */
  if(/^the next card you play this turn is draconic(?: in addition to its other card types)?$/.test(c))
    return R([["dracCard",1]]);
  /* "When it has none, destroy it" — the tail of a counter-tick sentence; the
     tick op that precedes it owns the destruction. */
  if(/^destroy it at the beginning of the end phase$/.test(c))
    return R([["selfDestruct","end"]]);
  /* "DAMAGE THAT WOULD BE DEALT BY THIS CAN'T BE PREVENTED" (v5.26) —
     Murkmire Grapnel x3. It was an op setting `n._unpreventable`, which
     nothing read, and an attack's ops ride to RESOLUTION (v4.08), after the
     damage they were meant to govern. A CARD FACT, read where the attack's
     damage meets `preventDamage` on both boards (`noDrx`'s shape). */
  if(/^damage that would be dealt by this can'?t be prevented$/.test(c))
    return R([["noop", "its damage can't be prevented"]], {unpreventable: true});
  /* ---- "YOU MAY PLAY THIS FROM YOUR BANISHED ZONE" (v6.37) --------------
     The six Gloomblades of Viserai, Between Worlds (staged, data/staged.js)
     print it as a line of its own. `fx.fromBan` has been set off the whole
     text since v3.00 and `playZoneWhy` has asked it on both boards since
     then, so the ROUTE was built before a card printed it; what was missing
     is this clause saying so, which left the line `skip` and the card
     reported as unread. A CARD FACT, forwarded by the clause loop. The play
     itself files to the graveyard like any card (RULING, user, 2026-10-31),
     so the permission is not a loop: the card must be banished again. */
  if(/^you may play this from your banished zone$/.test(c))
    return R([["noop", "a standing permission — it may be played from its owner's banished zone"]], {fromBan: true});
  /* ---- "DEFENSE REACTIONS CAN'T BE PLAYED TO THIS CHAIN LINK" (v4.60) --
     Widowmaker x3 (Azalea's) and Wreck Havoc x3 (Dorinthea's), and until
     now the clause was filed:

         NOOP("the dummy plays no defence reactions — nothing to deny yet")

     A reason that STOPPED BEING TRUE (v3.69, v4.33, v4.43). v4.03 built
     the whole reaction step and gave `sparring.act` a caller for it — the
     ladder plays 824 defence reactions per 630 games — so the sentence was
     false at the TABLE from that version on, while staying true of the
     trainer, whose opponent fabricates its swing (v3.16's shape: a noop
     describing a SIBLING board).

     NO TOOL HERE COULD SEE IT, and that is three blindnesses rather than
     two. Coverage counts a `noop` as ACCOUNTED FOR — the no-op blind spot
     this project calls the first place to look. The one-sided fairness
     sweep looks for a card STRONGER than printed, and a restriction on the
     OPPONENT dropped is the other direction. And `test/noopvoice.test.js`
     grades a reason's VOICE — version numbers, filenames, identifiers —
     and cannot see one that is factually STALE.

     IT IS A CARD FACT, NOT AN OP, so it rides as `fx.noDrx` and is
     answered where the play is decided — `parser.drxBarWhy`, one body both
     boards call. `fx.gyFirstGa` four rules up is the shape verbatim, and
     v4.01's rule comes with it: a clause-level field only exists if the
     clause loop FORWARDS it.

     AND AN OP WOULD BE WRONG RATHER THAN MERELY DIFFERENT. An attack
     card's `fx.ops` ride to RESOLUTION (v4.08) — hundreds of lines after
     the defend and reaction steps this restriction governs — so a
     restriction pushed as an op is a restriction that arrives once the
     window it closes has already shut.

     "THIS CHAIN LINK" IS `pend`'s OWN LIFETIME, which is why nothing is
     banked and nothing expires: judge replaces `pend` at every
     declaration and clears it at the close, so the restriction is DERIVED
     off the open link (`wardValue`'s rule, v4.34; `runeCount`'s, v2.23).
     A side field would need the per-link sweep `blockH`/`blockG` get in
     `strike` (v2.46) and a `WIRE_V` bump for a fact the link already
     carries.

     THE THIRD PRINTED WORDING IS NARROWER AND IS DELIBERATELY REFUSED.
     Release the Tension x3 (Azalea's, and she decks Widowmaker too) grants
     "Defense reactions can't be played FROM ARSENAL this chain link" as a
     quoted ability on her next arrow attack. Read by this anchor it would
     bar a defence reaction from the HAND as well — STRONGER than printed,
     the direction that steals games — so the anchor stops short of it and
     the card keeps the honest `fx.quotedUnread` flag v3.41 built for
     exactly this. `tools/approx.js` carries the gap with a driven probe;
     the zone is not a parameter here, because vocabulary with no claimant
     is dead rules code that reads like a rule (v4.11, v4.52).

     "CARDS" AND "REACTIONS" MEAN THE SAME THING TO THIS ENGINE, MEASURED.
     In the CR the bare plural also covers a defence-reaction ABILITY; over
     797 records the pool prints ZERO of them (`classifyClause` guards
     `Action -`, `Instant -` and `Attack Reaction -` and there is no fourth
     prefix), and `abWindow` has no such window to answer. So `isDR` — the
     printed TYPE — is the whole of what either wording can reach here, and
     an INSTANT played in the defence window is not a defence reaction and
     is correctly untouched. */
  /* …AND AT v4.69 THE NARROW WORDING READS, WITH ITS ZONE AS A VALUE.
     Release the Tension is the claimant the note above was waiting for, so
     the zone stops being vocabulary with no reader: `noDrx` is `true` for a
     bar on every zone and the ZONE NAME for a bar on one, and `drxBarWhy`
     asks the zone the defence reaction is being played FROM. The narrow
     form still cannot bar the hand — that is the half the refusal existed
     to protect, and a drill drives it. */
  if(m = c.match(/^defense reaction(?: card)?s can'?t be played (?:(from arsenal) )?(?:to )?this(?:'s)? chain link$/))
    return R([["noop", "a restriction on this chain link — the defending hero cannot play those defense reactions"]],
             {noDrx: m[1] ? "arsenal" : true});
  /* TWO `enterCounters` RULES STOOD HERE AND THE OP WAS DEAD (v4.23).
     `runOps` stashed it as `_enterCounters` and NOTHING read that field,
     ever — while the verse count the clause describes was recovered by a
     separate regex over raw text at the board-placement site and the
     steam count came from `ctrSelf` above, which claims the same clause
     first. So one of the two rules was unreachable and the other wrote a
     number into the void. `ctrSelf` is the one reader now. */
  /* FROSTBITE HAS NO NOOP ANY MORE (v2.74). It used to be intercepted here
     with "frostbite — dummy pays no costs", which was a fact about the old
     training prop and not about the rules — and a `noop` counts as
     ACCOUNTED FOR, so Frost Spike reported tier `full` while creating
     nothing at all. The dummy pays costs as of v2.71. It now falls through
     to the generic token rule below like any other token, and the tax it
     applies is read off the board by `frostCount` inside `effCost`. */
  /* BLOODROT AND FRAILTY HAVE NO INTERCEPT ANY MORE (v3.09), and deleting
     the two lines that were here is most of what building them took.

     They were routed to dedicated side counters — `rot` and `fra` — with
     the note that "a generic token would quietly take their place". That
     was true and it was the wrong way round: both print `Generic Token -
     Aura`, both say "under their control", and the generic rule below
     already puts a token on the correct player's board. The counters were
     the thing taking the TOKEN's place, and each was read in exactly one
     spot inside the trainer, so at the table both did nothing at all.

     Same move Runechant made at v2.23 and Frostbite at v2.74, and it buys
     the same three things: they expire on their own printed schedule
     (`sweepArena`, both boards), they are countable by the seven pool
     cards that ask about auras generically, and there is no bespoke state
     to keep in step. `fra` was never once set in a real game — its only
     source, Frailty Trap, read `none` until v3.08.

     RULING (user, 2026-08-19): build both to PRINT. The counters were also
     stronger than printed in both directions — see `frailtyCount` for the
     debuff's real scope, and `selfPayOr` for the escape hatch Bloodrot
     prints and the tick never offered. */
  /* "CREATE A SPECTRAL SHIELD TOKEN, THEN IF YOU CONTROL NO OTHER
     ILLUSIONIST AURAS, PUT THREE +1{p} COUNTERS ON IT" (v4.83) — Spectral
     Manifestations, Enigma's. The generic rule below stopped at the comma
     and minted a bare Shield: the counters, which are the Shield's power as
     a Cosmo weapon and its go again (v3.84), were dropped. `tier: full`.

     The counters ride as the creator's override spec (v4.54's `ctr`, which
     Enigma's own hero ability already uses) with the GATE beside it:
     `ctrIf.noOther` is the printed class, asked of the recipient's board at
     the mint, excluding the token just made — which is what "OTHER" says.
     The class is a word read off the line, never a name in the engine. */
  if(m=c.match(RX_TOKEN_THEN_CTR)){
    const cn = CTR_WORDS[m[3]] != null ? CTR_WORDS[m[3]] : parseInt(m[3], 10);
    if(!CTR_KINDS[m[4]] || !(cn > 0)) return null;
    return R([["token", m[1].trim(), 1, "self",
               {ctr: {kind: CTR_KINDS[m[4]], n: cn, label: m[4]}, ctrIf: {noOther: m[2]}}]]);
  }
  /* RULING: a token is a card — put one copy on the correct player's board.
     "under their control" sends it to the opponent instead.
     (Runechant is handled above; Frostbite falls through here.) */
  if(m=c.match(/create (a|an|\d+|one|two|three|x) ([a-z][a-z' ,-]*?) tokens?(?: in| under| on| with|,|\.|$)/)){
    /* AN "X" QUANTITY IS REFUSED, NOT READ AS ONE. Ice Eternal prints
       "Create X Frostbite tokens" for a printed cost of "XX", and nothing
       in this engine models an X cost — so there is no value of X to read.
       Taking the old `m[1]?+m[1]:1` default would have created exactly ONE
       Frostbite for a card that charges the player for X of them: quietly
       WEAKER than printed, the direction `npm run fairness` is deliberately
       one-sided against and coverage reads as `full` because the clause was
       consumed. Refusing leaves it a visible gap until X-costs exist. It is
       the only X card in the pool, so this costs nothing else. */
    /* …AND FROM v4.72 IT READS AS "X", NOT AS A NUMBER. The X cost exists
       now (`cx` on the card, declared through the `xval` pending), so the
       quantity is resolved in `runOps` off the DECLARED X — and a token op
       carrying "X" with nothing declared creates NONE. An X nothing paid
       for is inert, never free (v2.04). */
    /* WHAT FOLLOWS THE TOKEN MUST BE READ WHOLE (v4.83). The terminator
       above accepts a bare comma, so "create a Spectral Shield token, THEN
       if …" minted the Shield and dropped the rest of the sentence — v4.82's
       unanchored draw, one rule over. After the last "token(s)" the pool
       prints only a control phrase, an exposed-zone placement or a counter
       clause, each read below; anything else refuses. */
    const _tail = (c.match(/tokens?((?:\s.*|,.*)?)$/) || [])[1] || "";
    if(_tail.trim() && !RX_TOKEN_TAIL.test(_tail.trim())) return null;
    const QTY = {a:1, an:1, one:1, two:2, three:3};
    const qty = m[1]==="x" ? "X" : QTY[m[1]]!=null ? QTY[m[1]] : +m[1];
    /* WHOSE BOARD. Two printed shapes say "the opponent's", and they are
       read separately because they are different sentences:

       1. a CONTROL phrase — "under their control" (Polar Cap), "under
          target hero's control" (Ice Eternal);
       2. a PLACEMENT into an exposed armour zone — "in an exposed head,
          chest, arms, or legs zone" (Frost Spike).

       (2) is a placement onto a HERO'S armour, and RULING (user,
       2026-08-14): a Frostbite is handed to the opponent to slow them
       down. Every other card in the database that prints this phrase says
       so outright — Jarl Vetreiði "in an opponent's exposed …", Summit
       "in their exposed …" — so the bare wording is the odd one out
       rather than a different rule.

       The zone list must be read WHOLE or the clause is refused: an
       ungated token is strictly stronger than a printed one that can
       fizzle, and this placement is the one thing that makes Frost Spike
       WEAKER than an ordinary create. `zone:"exposed"` rides in the op and
       effects.js fizzles it when the target has no exposed armour zone. */
    const exposed = /\bexposed\b/.test(c);
    const ez = c.match(/\bin (?:an?|their|the|target(?: hero'?s?)?|an opponent'?s?) (?:opponent'?s? )?exposed ((?:head|chest|arms|legs)(?:,?\s*(?:or\s+)?(?:head|chest|arms|legs))*) zones?\b/);
    if(exposed && !ez) return null;
    const foe = !!ez || /under (?:their|the attacking hero'?s?|target hero'?s?) control/.test(c);
    /* "Create an Agility and a Vigor token" is TWO tokens sharing one noun —
       split the list, or the name resolves to "agility and a vigor" and the
       card silently creates nothing. */
    const names = m[2].split(/\s*,\s*|\s+and\s+/)
      .map(x=>x.replace(/^(?:a|an|one|two|three)\s+/,"").trim()).filter(Boolean);
    if(!names.length) return null;
    /* The placement is APPENDED only when the card prints one, so the op
       every ordinary token emits keeps the exact four-element shape it has
       always had. A fifth slot carrying `null` on 30-odd cards would churn
       the drills that pin this vocabulary and the wire format, for no card
       that can ever read it. */
    /* ---- A TOKEN CAN BE CREATED WITH COUNTERS ON IT (v4.54) ---------
       "Create a Spectral Shield token with a +1{p} counter" — ENIGMA's
       hero ability, and the pool's ONLY record that creates a token
       carrying counters (measured; the six that print "enters the arena
       with" say it on the TOKEN, which is `ctrSelf`'s clause and has read
       since v3.57).

       IT NEEDED NO MACHINERY. `enterWithCounters` has taken an override
       spec as its fifth argument since v4.24 and the token mint passes
       `null`; the spec shape is `ctrSelf`'s exactly. Before building
       machinery for a shape, check whether the machinery is the shape you
       already have (v3.58, v3.73).

       AND IT WAS THE WHOLE BLOCKER. The tail alternation above had no
       ` with`, so the clause matched NOTHING, `classifyClause` answered
       null, `parseHeroPower` refused the line and `build.js` built her no
       powCard at all — so her ability could not be offered on either
       board. v3.47's shape, seventh outing: reading the payload is what
       creates the route. It was the LAST unread hero clause in the pool.

       READ WHOLE OR REFUSE, exactly as the exposed-zone list above is
       (v2.29). Widening the tail makes "token with <anything>" reach this
       rule for the first time, so a counter clause this reader cannot
       read must take the clause back rather than mint a bare token and
       drop a printed value.

       THE KIND VOCABULARY IS CLOSED (v3.55) — a counter nothing consumes
       is a counter that does nothing, filed `full`. And BOTH NUMBERS come
       off the line: she prints ONE, and is the pool's only record, so a
       hardcoded 1 is silent against every real fixture and the drill that
       sees it is synthetic (v3.32, twelfth outing). */
    const cw = c.match(/tokens? with (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters?\b/);
    if(/tokens? with\b/.test(c) && !(cw && CTR_KINDS[cw[2]])) return null;
    const cn = cw ? (CTR_WORDS[cw[1]] != null ? CTR_WORDS[cw[1]] : parseInt(cw[1], 10)) : 0;
    if(cw && !(cn > 0)) return null;
    const extra = (ez || cw) ? Object.assign({}, ez ? {zone:"exposed"} : {},
                     cw ? {ctr:{kind: CTR_KINDS[cw[2]], n: cn, label: cw[2]}} : {}) : null;
    return R(names.map(nm=> extra ? ["token", nm, qty, foe?"foe":"self", extra]
                                  : ["token", nm, qty, foe?"foe":"self"]));
  }
  if(/inertia/.test(c)) return NOOP("live — see the Inertia token; the wipe resolves in its controller's end phase");
  if(/put (?:it|this card) into your (?:hero'?s? )?soul/.test(c)) return R([["soulSelf"]]);
  if(m=c.match(/banish (a|an|one|two|three|\d+) cards? from your (?:hero'?s? )?soul[:,]? ?(.*)/)){
    const sub = m[2] ? classifyClause(m[2]) : null;
    if(!sub || sub.status!=="run") return null;
    return R([["soulSpend", num(m[1]), sub.ops]]);
  }
  return null;
}

const FXMEMO = new Map();
/* Read the SUBJECT of an optional cost ("an aura", "a yellow card",
   "a Nimblism", "an attack action card with cost 2 or less") into a
   prompts.js filter. Returns null when the phrase cannot be read
   honestly — the caller then leaves the card unclaimed rather than
   guessing, which is the golden rule applied to a cost.

   Reads printed FIELDS only (type line, pitch, cost, name), never rules
   text, exactly as promptFilter does. */
/* Read the qualifier out of "your next <QUALIFIER> attack this turn gets
   +N{p}" into a matcher over the printed TYPE LINE.

   Two shapes, and they mean different things:
     "Brute or Warrior"  -> OR   : either type line matches
     "Pirate ally"       -> AND  : the type line needs BOTH words
   so the result is an OR-list of AND-groups: [["brute"],["warrior"]] vs
   [["pirate","ally"]].

   Returns null when there is no qualifier at all ("your next attack"),
   which is the honest unqualified case and must stay unqualified. */
/* WHAT COMES AFTER THE WORD "ATTACK" IS ALSO A RESTRICTION (v3.31).

   Every reader of this family captured the words BEFORE "attack" and let
   `[^.]*` swallow everything after it, so

     target attack action card WITH COST 1 OR LESS gets +3{p}

   parsed as an unqualified pump and Lightning Press buffed a cost-3
   attack. Thirteen pool cards printed a restriction in the tail and every
   one of them applied to any attack at all — all reading `tier: full`,
   because the clause WAS consumed. v3.00's rule, in the oldest matcher
   here: an unanchored match hides an unbuilt clause.

   THE TAIL IS AN ALL-OR-NOTHING READ. Each atom is stripped in turn and
   whatever is left over means the restriction is not understood — so this
   returns `null` and the CALLER REFUSES THE WHOLE CLAUSE. Treating an
   unreadable restriction as "matches anything" is the direction that
   steals games; refusing is weaker than printed and visible, the same
   call v2.04 made for unpayable costs and v3.12 for an unreadable mode.

   A WINDOW IS NOT A RESTRICTION. "this turn" and "this combat chain" say
   how long a buff waits, never which attack it may land on, so they are
   consumed and dropped rather than refused. */
function attackTail(raw){
  let t = String(raw||"").toLowerCase().replace(/[\u2019]/g, "'")
            .replace(/\s+/g, " ").trim();
  const f = {};
  /* PUNCTUATION IS NOT A RESTRICTION, and upstream moves it: this pool
     prints "…you play this turn gains +3{p}" while the same card has been
     printed with a comma before the verb. A stray comma left in the tail
     would read as unreadable and refuse a card that is perfectly clear —
     v3.00's drift, one layer down. */
  const drop = () => { t = t.replace(/^[,;]\s*/, "").replace(/[,;]\s*$/, "").trim(); };
  drop();
  /* a trailing verb belongs to the sentence, not to the target */
  t = t.replace(/\b(?:gets?|gains?|has)$/, "").trim(); drop();
  t = t.replace(/\bthis (?:turn|combat chain)$/, "").trim(); drop();
  let m;
  /* "attack ACTION CARD" — a weapon attack is not one, which is the whole
     point of the words. `isAtkActionCard` is the one predicate for it. */
  if(/^action cards?\b/.test(t)){ f.aac = true; t = t.replace(/^action cards?\b/, "").trim(); }
  /* RULING 2026-07-25: stealth "does nothing on its own — other cards
     check to see if an attack HAS stealth as a qualifier". This is that
     check, and it asks `printedKw`: seven pool cards CARRY stealth on its
     own line and seven only mention it in a sentence. */
  if(m = t.match(/^with stealth\b/)){ f.kw = "stealth"; t = t.slice(m[0].length).trim(); }
  /* "WITH HERALD IN ITS NAME" (v6.47, Prism's Angelic Wrath) names a WORD of the card's
     printed name: a printed field, matched whole-word by `qualMatches`. One word only;
     a longer name in the phrase leaves a tail and refuses. */
  if(m = t.match(/^with ([a-z][a-z'-]*) in (?:its|their) names?\b/)){ f.named = m[1]; t = t.slice(m[0].length).trim(); }
  if(m = t.match(/^with cost (\d+) or (less|more)\b/)){
    f[m[2] === "less" ? "costLe" : "costGe"] = +m[1]; t = t.slice(m[0].length).trim(); }
  if(m = t.match(/^with (\d+) or (less|more) base \{p\}/)){
    f[m[2] === "less" ? "powLe" : "powGe"] = +m[1]; t = t.slice(m[0].length).trim(); }
  /* "WITH {p} GREATER THAN ITS BASE" IS NOT A FIELD — it is a fact about
     the OPEN LINK, so it joins `from` and `boosted` as an atom the caller
     answers. Four pool records print the phrase; the two TRAPS
     (Den of the Spider, Inertia Trap) ask it of the attack they defend and
     have their own `defPumped` condition, and these two ask it of the
     attack they are buffing: Bolt'n Boots and Boltyn. `pumped` is already
     the name of that question in `linkPumps`, so this reuses it rather
     than inventing a second word for one fact. */
  if(m = t.match(/^with \{p\} greater than (?:its|their) base/)){
    f.pumped = true; t = t.slice(m[0].length).trim(); }
  /* THESE TWO ARE ABOUT THE PLAY, NOT THE CARD, so `qualMatches` takes
     them from the caller — the same split `defendValue` keeps. A caller
     that does not say answers no, and the buff simply does not apply. */
  if(m = t.match(/^you play from arsenal\b/)){ f.from = "arsenal"; t = t.slice(m[0].length).trim(); }
  else if(m = t.match(/^you play\b/)){ t = t.slice(m[0].length).trim(); }
  if(m = t.match(/^you boost\b/)){ f.boosted = true; t = t.slice(m[0].length).trim(); }
  drop();
  t = t.replace(/\bthis (?:turn|combat chain)$/, "").trim(); drop();
  return t ? null : f;
}

/* THE QUALIFIER IS ONE OBJECT, NEVER TWO SHAPES (v3.31). It used to be a
   bare array of word-groups; the tail atoms above have nowhere to live in
   an array, and an array that sometimes carries extra properties is the
   same-name-different-meaning trap `KNOWN_COLLISIONS` polices. `g` holds
   the word groups, everything else is a printed field.

   Returns `false` — not `null` — when the tail cannot be read, because
   the two answers are opposites: `null` means "nothing restricts this"
   and `false` means "something does and we cannot say what". */
function attackQual(phrase, tail){
  const t = attackTail(tail);
  if(t === null) return false;
  const p = String(phrase||"").toLowerCase()
    .replace(/[^a-z ]+/g, " ")
    .replace(/\b(a|an|the|your|this|turn|other|another)\b/g, " ")
    .replace(/\s+/g, " ").trim();
  const groups = p ? p.split(/\s+or\s+/).map(g => g.split(/\s+/).filter(Boolean)).filter(g => g.length) : [];
  const q = Object.assign({}, t);
  if(groups.length) q.g = groups;
  return Object.keys(q).length ? q : null;
}

/* HOW TO SAY A QUALIFIER OUT LOUD. Five sites formatted it by hand as
   `q.map(g => g.join(" ")).join(" or ")`, which knew the qualifier was an
   array of word groups — a second reader of the shape, and it threw the
   moment the shape gained a field. One namer, beside the one matcher. */
/* CLASS AND TALENT WORDS ARE PRINTED CAPITALISED (v5.54, FEED 21). A
   qualifier stores its words lowercased, and the feed printed "Next draconic
   or ninja attack action card"; the card prints "Draconic or Ninja". A
   subtype (arrow, dagger, ally, sword) is lowercase in rules text too, so
   only these are raised. Presentation vocabulary, not a rule: the CR's
   classes and talents. `test/qualifier.test.js` holds it against the pool's
   own type lines, both ways. */
/* THE SUPERTYPE WORDS (P5e2): the class and talent keywords, as printed, and "generic", a word card text names that
   is no supertype. Driven in test/cr2b.test.js.
   CR 2.11.6b (verbatim): "The talent supertype keywords are Chaos, Draconic, Earth, Elemental, Ice, Light, Lightning,
      Mystic, Revered, Reviled, Royal, and Shadow." */
const CLASS_TALENT_WORDS = new Set([
  "adjudicator", "assassin", "bard", "brute", "guardian", "illusionist", "mechanologist",
  "merchant", "necromancer", "ninja", "pirate", "ranger", "runeblade", "shapeshifter",
  "thief", "warrior", "wizard", "generic",
  "chaos", "draconic", "earth", "elemental", "ice", "light", "lightning", "mystic",
  "revered", "reviled", "royal", "shadow"]);
const qualWord = w => CLASS_TALENT_WORDS.has(w) ? w[0].toUpperCase() + w.slice(1) : w;
/* THE COLOUR A QUALIFIER ASKS, as a word — or null. Flying High's colour is
   a CONDITION on the card the grant takes (v4.12), so its feed line puts it
   after the pump ("Next attack +1 if it is blue") rather than inside the
   noun, where it read backwards; `qualLabel(q, {colour: false})` leaves it
   out for that caller. */
const qualColour = qual => !qual || qual.pitch == null ? null
  : (Object.keys(COLOR_PITCH).find(k => COLOR_PITCH[k] === qual.pitch) || ("pitch " + qual.pitch));
function qualLabel(qual, o){
  if(!qual) return "an attack";
  if(Array.isArray(qual.any)) return qual.any.map(q => qualLabel(q, o)).join(" or ");
  const pre = qual.g ? qual.g.map(g => g.map(qualWord).join(" ")).join(" or ") + " " : "";
  const post = [];
  if(qual.kw) post.push("with " + qual.kw);
  if(qual.named) post.push("with " + qual.named[0].toUpperCase() + qual.named.slice(1) + " in its name");
  if(qual.pitch != null && !(o && o.colour === false)) post.push("if it is " + qualColour(qual));
  if(qual.costLe != null) post.push("with cost " + qual.costLe + " or less");
  if(qual.costGe != null) post.push("with cost " + qual.costGe + " or more");
  if(qual.powLe  != null) post.push("with " + qual.powLe + " or less base {p}");
  if(qual.powGe  != null) post.push("with " + qual.powGe + " or more base {p}");
  if(qual.from)    post.push("played from the " + qual.from);
  if(qual.boosted) post.push("that is boosted");
  if(qual.pumped)  post.push("with {p} above its base");
  const noun = pre + (qual.nonAtk ? "non-attack action card"
                    : qual.aac ? "attack action card" : "attack")
             + (post.length ? " " + post.join(" ") : "");
  return (/^[aeiou]/.test(noun) ? "an " : "a ") + noun;
}

/* Does a card satisfy such a qualifier? Reads printed FIELDS and printed
   KEYWORD LINES — never free rules text — so it stays inside the golden
   rule. `opts` carries what only the play site knows. */
function qualMatches(qual, card, opts){
  if(!qual) return true;                          /* unqualified buffs hit everything */
  /* A BARE ARRAY IS THE OLD SHAPE, AND IT MATCHES NOTHING (v3.31). Every
     field test below passes vacuously on an array, so a stale caller
     would silently get "matches everything" — the exact direction that
     steals games. Refusing is weaker than printed and visible. It does
     not THROW, because `reduce` is fed by JSON off a wire and one bad
     qualifier must cost a buff, never a session. */
  if(Array.isArray(qual)) return false;
  opts = opts || {};
  /* AN OR-GROUP OF WHOLE QUALIFIERS (v6.47): either alternative, each with its own tail. */
  if(Array.isArray(qual.any)) return qual.any.some(q => !!q && qualMatches(q, card, opts));
  const c = card || {};
  if(qual.g){
    /* A CARD FEALTY MADE DRACONIC IS ONE (v5.53) — the stamp is the played
       instance's, set by `effects.execute` and stripped when it is filed. */
    const tt = String(c.tt || "").toLowerCase() + (c._drac ? " draconic" : "");
    if(!qual.g.some(group => group.every(word => tt.indexOf(word) >= 0))) return false;
  }
  if(qual.aac && !isAtkActionCard(c)) return false;
  if(qual.nonAtk && !isNonAtkActionCard(c)) return false;
  if(qual.kw && !printedKw(c, qual.kw)) return false;
  /* A NAME MATCHES WORD FOR WORD (P5e): "with Shark in its name" is a whole word in any case, never part of one.
     Driven in test/cr2a.test.js.
     CR 2.7.5 (verbatim): "A name or part of a name is equal to another name or part of a name only if it is an exact
        case-insensitive match of each whole word in order." */
  if(qual.named && !new RegExp("(?:^|[^a-z])" + qual.named.replace(/[^a-z'-]/g, "") + "(?:$|[^a-z])")
                      .test(String(c.name || "").toLowerCase())) return false;
  /* A PRINTED COLOUR IS A PRINTED FIELD (v4.12) — the safest kind, and the
     one atom in this matcher that the tail reader cannot set: only the
     whole-card fold for Flying High builds it, because the colour names a
     CONDITION on the card the head sentence already picked out rather
     than a restriction on which card the grant is looking for. A card
     that prints no pitch (Equipment, Weapons, Blocks) satisfies no colour
     comparison, for `costLe`'s reason one field up. */
  if(qual.pitch != null && !(c.pitch != null && +c.pitch === qual.pitch)) return false;
  /* A CARD THAT NAMES A COST READS THE PRINTED ONE (P5e): "with cost 2 or less" compares `c.cost`, never `effCost`.
     Driven in test/cr2a.test.js.
     CR 2.2.4b (verbatim): "An effect that refers to the cost of an object refers to the unmodified cost property of
        an object. An effect that refers to the payment of an object, refers to the modified cost of an object when it
        was paid to play/activate and put that object on the stack." */
  /* A CARD THAT PRINTS NO COST CANNOT SATISFY A PRINTED COST COMPARISON.
     Equipment, Weapons and Blocks carry `cost: null`, and reading that as
     0 would hand every "cost 1 or less" buff to a weapon swing. */
  if(qual.costLe != null && !(c.cost != null && +c.cost <= qual.costLe)) return false;
  if(qual.costGe != null && !(c.cost != null && +c.cost >= qual.costGe)) return false;
  if(qual.powLe != null && !(c.power != null && +c.power <= qual.powLe)) return false;
  if(qual.powGe != null && !(c.power != null && +c.power >= qual.powGe)) return false;
  if(qual.from && opts.from !== qual.from) return false;
  if(qual.boosted && !opts.boosted) return false;
  /* THE CALLER'S ANSWER, and an absent one is NO. Only the site holding the
     open link can compare a total against a base, and a reaction that
     buffed an unpumped attack would be stronger than printed. */
  if(qual.pumped && !opts.pumped) return false;
  /* IS THIS PLAY AN ATTACK AT ALL? (v3.43) The printed word "attack" is the
     ANCHOR the readers below match on, not a captured atom, so until now no
     qualifier could say it — and `qualLabel` was already claiming it out
     loud ("a pirate ally attack") while nothing tested it. One namer, one
     matcher, and they disagreed.

     IT IS THE CALLER'S ANSWER, never re-derived here. `isAttack` reads the
     type line and a WEAPON's line carries no "Attack" at all, so deriving
     it would refuse every weapon swing — Hit and Run's whole card.
     `execute` already decides this once (`isAttack(card) || from ===
     "weapon"`) to pick its branch, and hands the verdict down. A caller
     that does not say answers NO: weaker than printed and visible, the
     same direction `defendValue` takes with an absent condition. */
  if(qual.atk && !opts.atk) return false;
  return true;
}

/* The subjects a leading CLASS word may qualify. Kept beside `optFilter`
   as one list so the "try the whole phrase first" rule and the fallback
   cannot drift apart about what counts as a subject. */
const CLS_SUBJECTS = /^(?:non-attack action cards?|attack action cards?|action cards?)$/;
/* The printed weapon subtypes the pool names as a TARGET. Closed on
   purpose — see `optFilter`. */
const WPN_SUBTYPES = /^(?:swords?|daggers?)$/;

/* ---- A TARGETED JAB FROM A SECOND WEAPON (v4.38) ---------------------

   > "**Attack Reaction** - Destroy this: Target dagger you control that
   >  isn't on the active chain link deals 1 damage to the defending
   >  hero. If damage is dealt this way, the dagger has hit. Destroy the
   >  dagger."                                        — DANGER DIGITS ×1

   Three sentences about ONE object, reaching across the clause split, so
   the reader is a WHOLE-CARD one in `fxParse` — v3.71's Azalea shape, and
   v2.33's Bull's Eye Bracers rule about whose "it" it is: *the dagger* is
   the card the FIRST sentence targeted, never the Arms piece, which the
   cost has already destroyed.

   v3.63 MADE THE HEAD REFUSE ON PURPOSE and wrote down why: the `dmg`
   matcher is unanchored, so read loose this is a bare `[["dmg",1]]` from
   the EQUIPMENT with the chosen dagger, the "has hit" fiction AND the
   printed "Destroy the dagger" drawback all silently gone. That refusal
   was the honest report while it lasted; a recorded refusal is a DEBT
   (v3.38).

   MEASURED OVER 797 RECORDS: it is the pool's ONLY claimant of every
   shape in the sentence — "target dagger you control", "isn't on the
   active chain link", "destroy the <noun>". Only Salt the Wound shares
   "has hit", and that clause is about ATTACKS on the combat chain.

   BOTH SPELLINGS OF THE CONTRACTION ARE READ (v3.36, v3.65): the database
   prints "isn't" today and no record prints "is not", so the alternation
   moves nothing and is right the day upstream levels it. `SYNONYMS` does
   not reach this shape, and widening the table would change every other
   reader.

   THE SUBJECT GOES THROUGH `optFilter`, so no vocabulary is invented and
   the CLOSED list above is what decides: "dagger" and "sword" answer,
   a bare "card" refuses (v3.53), and `promptFilter` is then the one
   matcher both the offer and the resolution ask. */
const JAB_HEAD = /^target (.+?) you control that (?:isn't|is not) on the active chain link deals (\d+) damage to the defending hero$/i;
const JAB_HIT  = /^if damage is dealt this way, the (.+?) has hit$/i;
const JAB_KILL = /^destroy the (.+?)$/i;

/* THE CLASS WORDS THAT MAY QUALIFY A BARE "CARD" (v4.09).

   `optFilter` refuses a bare "card" on purpose (v3.53): a cost whose
   subject the reader cannot pin is a cost a player could pay wrongly,
   and that refusal covers 19 subjects across 11 pool cards. A CLASS
   pins it — "an Assassin card" names a printed field — so the class
   prefix is what makes this subject readable at all, and the list is
   CLOSED for `WPN_SUBTYPES`' reason: an open "any word before card"
   re-opens the hole the refusal is protecting.

   MEASURED over the pinned pool, the words printed in this position are
   `assassin` (the five Agents of Chaos), `shadow` (Blasmophet),
   `random` and `yellow`. Only the first two are CLASSES:

     random   is not a class at all — "discard a RANDOM card" is a
              different mechanic, read by `discardRandom`, and admitting
              it here builds a filter matching nothing, which is an
              unpayable cost dressed as a payable one
     yellow   is a PITCH VALUE and already reads as `{pitch: 2}`

   So a third word appearing in this position must be a deliberate edit
   here rather than something the reader quietly claims. */
const CARD_CLASSES = /^(?:assassin|shadow)$/;
/* …AND THE CLASS BEFORE "(NON-)ATTACK ACTION CARD" IS CLOSED TOO (v4.71).
   v3.39 consumed ANY leading word there as a class, so "TARGET attack
   action card" read as a card of class "target" — a filter matching
   nothing, which is an unpayable cost or an empty pick dressed as a legal
   one, and "a RED attack action card" would read a pitch as a class the
   same way. v4.09 closed the bare-"card" branch above for exactly this
   reason and left this one open. MEASURED over the pinned pool and every
   powCard the builders make: the words printed in this position are
   `wizard` and `runeblade`, nothing else — so a third is a deliberate edit
   here, and until then it refuses (weaker than printed and visible). */
const ACTION_CLASSES = /^(?:wizard|runeblade)$/;
/* THE CLASS AND TALENT WORDS A BANISHED CARD MAY BE ASKED ABOUT (v6.40).
   Closed for the reason the two lists above are: the words Embrace Ursur
   prints, and a third is a deliberate edit here. A colour is NOT one of
   them — "if it is red" asks a pitch, and reads as a type nothing has. */
const RIDER_CLASSES = /^(?:runeblade|shadow)$/;

/* A FILTER WHOSE BOUND ONLY ONE QUEUE SITE CAN RESOLVE (v3.92).
   `costLtDrac` is supplied by the `hits` optional-cost site out of the
   live chain; every OTHER consumer of `optFilter` has no such site, so a
   subject carrying it must leave those cards unclaimed exactly as it did
   before v3.92. Refusing there is weaker than printed and visible;
   admitting it is the sev-3 "illegal play allowed" the original refusal
   was protecting against. */
const staticFilter = f => (f && f.costLtDrac) ? null : f;

function optFilter(phrase){
  let rest = String(phrase||"").trim();
  if(!rest) return null;
  /* "ANOTHER aura" EXCLUDES THE CARD ITSELF. That is a STRUCTURAL fact
     rather than a printed field, which is why this refused outright until
     v3.20: a prompts.js filter reads fields and cannot say "not this
     one", and flattening it to "an aura" offers an illegal choice.

     It rides as `notSelf` now — and the uid is deliberately NOT baked in
     here. `fxParse` MEMOIZES ON `name|pitch`, so one parse is shared by
     every copy of the card in the match; a uid stored in it would name
     whichever copy happened to be parsed first and exclude the wrong
     object forever after. The QUEUE SITE supplies the uid as `notUid`,
     and a `notSelf` filter that never receives one refuses every
     candidate rather than offering the source — weaker than printed, and
     therefore the honest direction (v2.04 settled the same question for
     costs).

     The exclusion is load-bearing exactly on Sigil of Silphidae's LEAVE
     trigger: by the time it asks, the Sigil is an aura sitting in the
     very graveyard it is banishing from, so without `another` it eats
     itself. */
  const notSelf = /^another\s+/i.test(rest);
  if(notSelf) rest = rest.replace(/^another\s+/i, "");
  rest = rest.replace(/^(?:a|an|one)\s+/i, "");

  const f = {};
  if(notSelf) f.notSelf = true;
  /* Consume the qualifiers we can actually express, removing each from the
     phrase as we go. */
  /* A DYNAMIC BOUND — "with cost less than the number of DRACONIC CHAIN
     LINKS you control" (v3.92). v2.29 REFUSED this outright and wrote
     down why: no printed field expresses it, and a loose substring test
     that read "attack action card" and dropped the limit made any attack
     in hand a legal banish — sev-3 "illegal play allowed", the direction
     that steals games.

     THE REFUSAL STOPPED BEING RIGHT AT v3.86, when `parser.dracLinks`
     was built for Fai's discount. A recorded refusal is a debt (v3.38),
     and what discharges it is usually somewhere else entirely (v3.47).

     THE BOUND IS NOT IN THE PARSE. `fxParse` memoizes on `name|pitch`, so
     one parse serves every copy in a match and a number stored here
     freezes at whatever the chain was the first time it was read — the
     same rule `notSelf` follows for its uid (v3.20) and `arcAmount` for
     Blaze's X (v3.39). `costLtDrac` says WHICH count, and the QUEUE SITE
     supplies it as `costLe`.

     A FILTER THAT NEVER RECEIVES ONE ADMITS NOTHING, for `notSelf`'s
     reason: offering a card the printed limit excludes is stronger than
     printed; offering none is weaker and visible. */
  const dm = rest.match(/\s*\bwith cost less than the number of draconic chain links you control\b/i);
  if(dm){ f.costLtDrac = true; rest = (rest.slice(0, dm.index) + " " + rest.slice(dm.index + dm[0].length)).trim(); }
  const cm = rest.match(/\s*\bwith cost (\d+) or less\b/i);
  if(cm){ f.costLe = +cm[1]; rest = (rest.slice(0, cm.index) + " " + rest.slice(cm.index + cm[0].length)).trim(); }
  /* AN EXACT COST is a different printed qualifier from "or less", and
     Brain Freeze prints one: "an action card with cost 0". Read as
     `costLe` alone it would also offer a cost-1 card if one ever printed
     below it; both bounds are set so the phrase is consumed exactly. */
  else {
    const ce = rest.match(/\s*\bwith cost (\d+)\b/i);
    if(ce){ f.costLe = +ce[1]; f.costGe = +ce[1];
      rest = (rest.slice(0, ce.index) + " " + rest.slice(ce.index + ce[0].length)).trim(); }
  }

  /* "WITH <KEYWORD>" IS A PRINTED FIELD, NOT FREE TEXT (v3.33). This
     phrase was REFUSED while nothing could answer it honestly — the pin
     read "a rules-text qualifier; promptFilter reads fields only" — and
     `printedKw` answers it precisely: does the card CARRY the keyword as
     printed rules text. `hasKw` is deliberately loose and would offer a
     card that merely NAMES crush in a sentence, which is why the loose
     one stays the wrong predicate. Same call v3.31 made for stealth.

     THE KEYWORD MUST BE ONE THE ENGINE KNOWS. An unrecognised word after
     "with" is still a dynamic or rules-text limit and still refuses —
     widening this to any word would re-open exactly the hole the pin was
     protecting. */
  /* `ward` JOINED THE LIST AT v3.53, and the blast radius was measured
     rather than reasoned about (v3.33): exactly THREE pool cards print
     "with ward" — Astral Etchings and Uphold Tradition, which are the two
     the counter reader exists for, and Cosmo, whose clause is a different
     shape entirely. A keyword the engine already carries, on a phrase
     almost nothing prints. */
  const km = rest.match(new RegExp("\\s*\\bwith (" + KW_VOCAB_SRC + ")\\b", "i"));
  if(km){ f.kw = km[1].toLowerCase(); rest = (rest.slice(0, km.index) + " " + rest.slice(km.index + km[0].length)).trim(); }

  /* THE WHOLE PHRASE MUST BE CONSUMED. What is left has to match one of
     these EXACTLY — not as a substring.

     This is the difference between reading a card and guessing at it.
     Mounting Anger says "an attack action card from your hand with cost
     LESS THAN THE NUMBER OF DRACONIC CHAIN LINKS YOU CONTROL": a loose
     substring test saw "attack action card", returned {type:"attack"} and
     silently dropped the restriction — which would let a player banish any
     attack card at all and make the card strictly better than printed.
     A dynamic limit like that is genuinely unreadable here, so the honest
     answer is null and the card stays unclaimed. */
  let low = rest.toLowerCase();
  /* A LEADING CLASS WORD (v3.39) — "a WIZARD non-attack action card".
     Consumed here and added to `ty`, which now takes a LIST so the class
     and the type are asked TOGETHER: asking "action" alone offers a
     Runeblade action and asking "wizard" alone offers a Wizard attack.

     Only ever consumed when what REMAINS is a subject this reader
     already knows — the whole phrase must still be consumed, so an
     unreadable remainder refuses as it always did rather than being
     rescued by dropping the class. */
  /* THE WHOLE PHRASE IS TRIED FIRST, and the class prefix only if that
     fails. Ordered the other way "ATTACK ACTION CARD" splits as class
     "attack" plus "action card" — a subject the reader already knows,
     read as two things it is not. Three drills caught it, which is the
     whole-phrase discipline doing its job on a change to itself. */
  let cls = null;
  if(!CLS_SUBJECTS.test(low)){
    const cm2 = low.match(/^([a-z]+) (.+)$/);
    if(cm2 && CLS_SUBJECTS.test(cm2[2]) && ACTION_CLASSES.test(cm2[1])){ cls = cm2[1]; low = cm2[2]; }
    /* AND A CLASS MAY QUALIFY A BARE "CARD" (v4.09) — "an ASSASSIN
       card". The bare subject still refuses on its own; what makes this
       one readable is the class, so the vocabulary is closed and the
       remainder must be exactly "card". */
    else if(cm2 && /^cards?$/.test(cm2[2]) && CARD_CLASSES.test(cm2[1]))
      return staticFilter(Object.assign(f, {ty: [cm2[1]]}));
  }
  const withCls = (o) => { if(cls) o.ty = [cls].concat(o.ty ? [].concat(o.ty) : []); return o; };
  if(/^auras?$/.test(low))                { f.tt = "aura";     return f; }
  /* AN ALLY IS A PRINTED TYPE, read the same way (v4.14). Measured over
     the pinned pool: `tt` says "ally" on exactly the eleven records whose
     structured `types` array says Ally and on nothing else, so no word
     boundary is needed and none is invented — this is the aura line one
     type over, not a widening of the subtype list. v3.66's own
     measurement names `ally` as one of the three printed subjects of the
     board-target shape; that one is `pickSubject`'s and answers a
     different question. This is a card in a HAND. */
  if(/^allies$|^ally$/.test(low))         { f.tt = "ally";     return f; }
  /* A PRINTED WEAPON SUBTYPE (v3.66) — "target SWORD you control". It is
     read off `tt`, where the database keeps the subtype ("Warrior Weapon
     - Sword (2H)"), and the vocabulary is CLOSED for the same reason
     `CTR_KINDS` and the keyword list are: an open "any word before
     `you control`" would claim every dynamic or rules-text subject this
     reader exists to refuse.

     MEASURED BEFORE ADDING IT (v3.33's rule): across the whole pool the
     printed subjects of this shape are "sword" (Edict of Steel), "dagger"
     (Danger Digits) and "ally" (Scuttle Toes, which has its own reader).
     So this claims exactly one live card and one that refuses earlier for
     its own reasons — no cost or pick anywhere else changes answer. */
  if(WPN_SUBTYPES.test(low))              { f.tt = low.replace(/s$/, ""); return f; }
  /* "WEAPONS YOU CONTROL" — a printed TYPE, so it is read off the
     STRUCTURED ARRAY and never off `tt` (v4.44). The two lines above and
     below this one are the split: Sword and Dagger are SUBTYPES, which
     the display string is the only field carrying, and Weapon is a TYPE,
     which `ty` carries and `types.isWeaponType` is the authority on.

     MEASURED BOTH WAYS (v3.33): `{ty:"weapon"}` and `{tt:"weapon"}` agree
     on all 796 pool records and both claim exactly 16 — so nothing moves
     today and the `ty` read is right the day they diverge, which is the
     same argument `promptFilter`'s own header makes about Den of the
     Spider. CLOSED, like its neighbours: Glisten is the pool's only card
     printing this subject, and an open "any word before `you control`"
     would claim every dynamic subject these readers exist to refuse. */
  if(/^weapons?$/.test(low))              { f.ty = "weapon";   return f; }
  /* "A FIGMENT" (v6.47, Prism) — a printed SUBTYPE, read off the structured array, which
     carries it ("Light Illusionist Instant Figment"). Lower-case only: a CAPITALISED
     "Figment" was a name and still is (`cased`). Measured: Prism's own search is the one
     pool or staged line printing it as a pick subject. */
  if(/^figments?$/.test(low))             { f.ty = "figment";  return f; }
  if(/^attack action cards?$/.test(low))  { f.type = "attack"; return withCls(f); }
  /* "A NON-ATTACK ACTION CARD" — the pair, off the STRUCTURED array. An
     attack action card carries Action AND Attack, so excluding Attack is
     what makes this non-attack; a Defense Reaction carries no Action at
     all and is correctly left out (v3.23's subject rule). */
  if(/^non-attack action cards?$/.test(low)){ f.ty = "action"; f.type = "nonAttack"; return withCls(f); }
  /* "AN ACTION CARD" — read off the STRUCTURED type array, never `tt`.
     The display string calls Den of the Spider and Lair of the Spider
     "Action Defense Reaction" and both are in this pool, so a `tt` read
     would offer a defence reaction as an action card. An attack action IS
     an action card, which is why this is a wider filter than the line
     above rather than a rival to it. */
  if(/^action cards?$/.test(low))         { f.ty = "action";   return withCls(f); }
  if(/^yellow cards?$/.test(low))         { f.pitch = 2;       return f; }
  if(/^blue cards?$/.test(low))           { f.pitch = 3;       return f; }
  if(/^red cards?$/.test(low))            { f.pitch = 1;       return f; }
  /* A BARE "CARD", but ONLY behind a printed KEYWORD. Crash and Bash
     reveals "a card with crush", and once the keyword is consumed the
     subject really is any card carrying it.

     NARROWED TO `kw` ON PURPOSE. "A card with cost 0" is equally
     readable in principle and NO POOL CARD PRINTS IT, so claiming it
     would be parsing ahead of wiring — the rule that exists because
     reading a clause raises a card's tier and makes the audit say it
     works. Widen this when a card asks for it. */
  if(/^cards?$/.test(low) && f.kw) return f;
  /* A NAMED card — "a Nimblism", "a Phoenix Flame". Only when what remains
     is a bare proper noun, so "a card" never becomes a name filter. */
  if(PROPER_NOUN.test(rest) && !/^cards?$/i.test(rest)){
    f.name = "^" + rest.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$";
    return f;
  }
  return null;
}

/* THE SUBJECT OF A ZONE PICK — `optFilter`'s question with exactly ONE
   printed phrase added, and the narrowness is the point.

   `optFilter` REFUSES a bare "card" unless a keyword follows it, and that
   refusal is correct where it lives: its callers read the subject of a
   COST ("banish an attack action card from your hand"), and a cost whose
   subject the reader cannot pin is a cost a player could pay wrongly.

   A ZONE PICK asks a different question. Pass Over prints "banish target
   CARD from an opposing hero's graveyard" — the subject genuinely is any
   card in that zone, so an empty filter is the FAITHFUL reading rather
   than a widened guess. Everything else defers to `optFilter`, so there is
   still one subject reader and the two cannot drift about what "an aura"
   or "an action card" means.

   THE WIDENING IS DELIBERATELY NOT IN `optFilter` ITSELF, and the blast
   radius was measured rather than reasoned about (v3.33's rule). A bare
   "card" subject appears **19 times across 11 pool cards**, and most of
   them are COSTS on hero abilities — Boltyn's and Blasmophet's charges,
   Nasreth's banish, Azalea's put. Widening `optFilter` would claim every
   one of them for readers nobody has wired, which is the "never parse
   ahead of wiring" rule: reading a clause raises a card's tier and makes
   the audit say it works. Only the pick sites ask this question, so only
   the pick sites get the answer. */
function pickSubject(phrase){
  const rest = String(phrase||"").trim().replace(/^(?:a|an|one)\s+/i, "");
  if(/^cards?$/i.test(rest)) return {};
  /* AND A DYNAMIC BOUND IS REFUSED HERE (v3.92). Every `pickPrompt` site
     goes through this reader and none of them has a queue site that can
     resolve `costLtDrac` against the live chain — so those cards stay
     unclaimed exactly as they were before v3.92, which is the property
     the original refusal was protecting. */
  return staticFilter(optFilter(phrase));
}

/* THE ARSENAL FACE-UP PUT (v2.34). Two shapes that must be read together,
   because the second one's subject is defined by the first: a card that puts
   an arrow face up into the arsenal, and a rider whose "it" is that ARROW.
   Kept as named constants so the clause router and the whole-card reader
   below cannot drift apart on what counts as the stamp. */
const ARS_PUT   = /put an? [a-z ]+?(?: card)? (?:from your hand )?face.?up into your arsenal/i;
/* The three printed sentences of Azalea's cycle. Anchored whole, because
   an unanchored "put a card from your arsenal" would claim Iyslander's
   "play blue non-attack action cards FROM YOUR ARSENAL" — the only other
   pool record that prints the phrase. */
/* THE FINAL CLAUSE KEEPS ITS PERIOD. v3.45 stopped the splitter eating the
   trailing `.` (treating end-of-string as a break lost it), so the LAST
   sentence of a card arrives with the dot still attached and every earlier
   one arrives without. Azalea's grant is not her last sentence — "Go again"
   is — so an anchor that forgot this matched HER and would have refused the
   same wording on a card that ends with it. Found by a synthetic fixture,
   which is the only thing that could tell the two apart. */
const CYC_BOTTOM = /^put a card from your arsenal on the bottom of your deck\.?$/i;
const CYC_PUT    = /^if you do, put the top card of your deck face.?up into your arsenal\.?$/i;
/* Bravo, Flattering Showman: "Turn a face-down card in your arsenal face-up." */
const ARS_TURN   = /^turn a face.?down card in your arsenal face.?up\.?$/i;

/* ---- WHAT THE ARSENAL CARD GAINS (v3.72) ----------------------------
   TWO HEROES PRINT THE SAME SENTENCE ABOUT DIFFERENT SUBJECTS:

     Azalea  "If it's an ARROW,   it gets dominate until end of turn."
     Bravo   "If it HAS CRUSH,    it gets +2{p} and dominate this turn."

   One is a TYPE test and the other a KEYWORD test; the payload is a
   power stamp, a keyword stamp, or both. So it is one matcher with a
   discriminator rather than two nearly-identical regexes — the second
   copy is where the drift starts (v3.41's `quotedText`, written twice,
   where sabotaging one copy left the other correct).

   "UNTIL END OF TURN" AND "THIS TURN" ARE THE SAME DURATION in the CR,
   and both spellings are in the pool; `_upTurn` carries either.

   IT IS MATCHED ON THE LEVELLED CLAUSE. A whole-card reader scans
   `fx.clauses` RAW, so `SYNONYMS` has not reached it — and `it's` is
   levelled to `it is` (v3.36), which the database already prints both
   ways. An anchor spelling only the contraction works today and dies the
   moment upstream levels the other way. */
const ARS_GRANT = /^if it (?:is an?|(has)) ([a-z]+), it (?:gets?|gains?) (.+?)(?:\s+(?:until end of turn|this turn))?\.?$/;
/* THE GRANT VOCABULARY IS CLOSED, for the reason v3.55 gives about
   counter kinds: a keyword nothing consumes is a no-op wearing a name,
   and filing the card `full` for it is the blind spot at its purest.
   `dominate` is the one keyword an arsenal stamp can be spent on —
   `parser.defCap` is its single reader. */
const ARS_GRANT_KW = /^dominate$/;
function arsGrant(rawClause){
  const m = levelIdiom(String(rawClause||"").toLowerCase()).match(ARS_GRANT);
  if(!m) return null;
  const g = {ifTt: m[1] ? null : m[2], ifKw: m[1] ? m[2] : null, pow: 0, kw: []};
  /* The payload is a list: "+2{p} and dominate", "dominate", "+2{p}". */
  for(const part of m[3].split(/\s+and\s+/)){
    const pm = part.trim().match(/^\+(\d+)\s*\{p\}$/);
    if(pm){ g.pow += +pm[1]; continue; }
    if(ARS_GRANT_KW.test(part.trim())){ g.kw.push(part.trim()); continue; }
    return null;      /* an unreadable half refuses the whole grant (v2.29) */
  }
  return (g.pow || g.kw.length) ? g : null;
}
const ARS_STAMP = /^\s*it (?:gains?|gets?)\s*\+\d+\s*\{p\}\s*until end of turn/i;
/* ---- CARD OVERRIDES — the guarded escape hatch (v2.39) ----------------
   The golden rule stays the default: teach the parser to read text, never
   special-case a card by name. But some printed abilities genuinely are
   not expressible as a generic clause rule — multi-branch state-dependent
   gates, or cross-references to concepts the clause reader has no
   vocabulary for. For those, and ONLY those, a named entry may hand-write
   the logic here — on two conditions that keep it from becoming the
   silent-drift trap the golden rule exists to prevent:

     1. every entry PINS the exact printed text it was written against
        (`text`, whitespace/markdown-normalized the same way `clean` does);
     2. `applyOverride` re-checks that text against the LIVE card every
        single time it runs, and REFUSES ITSELF — leaving whatever the
        generic reader already produced untouched — the instant the
        database text no longer matches. A card whose wording changes
        underneath a stale override must never keep running the old logic;
        it falls back to `part`/`none` and waits to be re-taught, same as
        any other unclaimed card.

   Keyed by name|pitch, same as FXMEMO. `read(card, fx)` sees the fx object
   the generic reader already built for this card — most overridden cards
   still have some generically-readable parts — and returns a patch to
   merge in, or null/falsy to decline (e.g. a sub-case the override does
   not actually cover). `clausesRun` lets the patch mark specific printed
   clauses (or `true` for all of them) as satisfied, so the coverage tiers
   in AUDIT.md/tools/stack.js stay honest about what is actually running. */
const CARD_OVERRIDES = {
  /* populated as genuinely non-generalizable cards are found — see
     CARD_PROGRESS.md for the running list of what has been routed here
     and why the generic reader could not take it. */
};
function applyOverride(card, fx){
  const key = norm(card.name)+"|"+(card.pitch||0);
  const ov = CARD_OVERRIDES[key];
  if(!ov) return;
  const live = clean(card.tx||"");
  const expect = clean(ov.text||"");
  if(live !== expect){
    fx.overrideRefused = key;
    return;
  }
  const patch = ov.read(card, fx);
  if(!patch) return;
  if(patch.ops && patch.ops.length) fx.ops.push(...patch.ops);
  if(patch.onHit && patch.onHit.length) fx.onHit.push(...patch.onHit);
  if(patch.conds && patch.conds.length) fx.conds.push(...patch.conds);
  if(patch.self) fx.self += patch.self;
  if(patch.ga) fx.ga = true;
  if(patch.perm) fx.perm = patch.perm;
  ["arsenalPut","arsenalUp","addCost","addPay","playIf","activateIf","defLimit",
   "noEquipDefend","fromGY","fromBan","optCost","bottomOnDiscard"].forEach(k=>{
    if(patch[k]!==undefined) fx[k]=patch[k];
  });
  if(patch.clausesRun === true) fx.clauses.forEach(c=>{ c.st="run"; });
  else if(Array.isArray(patch.clausesRun)){
    patch.clausesRun.forEach(sub=>{
      fx.clauses.forEach(c=>{ if(c.t.includes(sub)) c.st="run"; });
    });
  }
  fx.overrideApplied = key;
}

/* WHAT AN ABILITY IS (P5d). `fxParse` reads a card's rules text into its base abilities: activated ones
   (`handAbility`, and the weapon or ally attack judge.js reads off the type), resolution ones (`ops`, run by
   `execute` as the layer resolves) and static ones (`countsAs`, cost changes, keywords). Driven in
   test/cr1b.test.js.
   CR 1.7.1 (verbatim): "An ability is a property of an object that influences the game by generating effects or by
   creating a layer on the stack that resolves and generates effects. The base abilities of a non-token card are
   determined by its rules text. The base abilities of a token card, macro, or non-card layer are defined by a
   rule, or the effect or ability that created it."
   CR 1.7.2 (verbatim): "If an object has an ability as a property, it is considered a card with that ability. If
   the ability is a base ability, it is considered a card with that base ability."
   CR 1.7.3 (verbatim): "There are three categories of abilities: activated abilities, resolution abilities, and
   static abilities. An ability is categorized based on how it generates effects."
   CR 1.7.3a (verbatim): "Activated abilities can be activated by a player to put an activated-layer on the stack."
   CR 1.7.3b (verbatim): "Resolution abilities generate effects when a layer with the ability resolves on the
   stack."
   CR 1.7.3c (verbatim): "Static abilities simply generate effects." */
function fxParse(card){
  const key = norm(card.name)+"|"+(card.pitch||0);
  if(FXMEMO.has(key)) return FXMEMO.get(key);
  const tt = (card.tt||"").toLowerCase();
  const kw = (card.kw||[]).map(k=>String(k).toLowerCase());
  /* PRINTED go again, not merely MENTIONED go again.

     The database's `card_keywords` is a keyword INDEX: it lists every
     keyword that appears anywhere on the card, including ones the text
     only grants conditionally. Seeding fx.ga straight from it gave 28
     pool cards unconditional go again when their text says otherwise —
     Buckwild ("IF there is a card with 6 or more {p} in your pitch zone,
     this gets go again") went again on an empty pitch zone, and Runerager
     Swarm logged "condition not met" and then went again anyway.

     Go again is the tempo engine of this game, so that is not a small
     mis-read. This is the same family as the Kayo bug — kw and gkw are
     already kept apart; the remaining trap is INSIDE card_keywords.

     The discriminator is the printed layout: the database puts real
     keyword lines in their own paragraph, so a PRINTED go again stands
     alone on a line while a granted one sits inside a sentence. If the
     text never mentions it at all, trust the keyword list. */
  const gaStandalone = (card.tx||"").split(/\n+/).some(l => /^\**go again\**\.?$/i.test(clean(l)));
  const gaMentioned  = /\bgo again\b/i.test(card.tx||"");
  /* FUSION — CR: "[SUPERTYPES] Fusion" means "As an additional cost to play
     this, you may reveal a [SUPERTYPES] card from your hand." No card
     changes zones — it's shown, not spent — so "fused" just means the
     reveal happened. Printed as its own paragraph, same layout rule as a
     standalone "Go again" line. */
  const fusionLine = (card.tx||"").split(/\n+/).map(l=>clean(l))
    .find(l => /^[a-z]+(?:(?:, ?| and\/or | and )[a-z]+)* fusion$/i.test(l));
  const fusionTypes = fusionLine
    ? fusionLine.replace(/\s*fusion$/i,"").split(/,\s*| and\/or | and /i).map(s=>s.trim().toLowerCase()).filter(Boolean)
    : null;
  const fx = {ga: gaStandalone || (!gaMentioned && kw.some(k=>k==="go again")),
    /* `dr` is isDR's answer, not a second copy of the regex: the type
       question is asked in one place so a DFC's front face is read the
       same way here as everywhere else. */
    self:0, ops:[], onHit:[], onHitHero:[], onAtkHero:[], onAtk:[], onDeath:[], conds:[], clauses:[], perm:null, dr:isDR(card), defDebuff:null, millCost:null, tapCost:null};
  if(fusionTypes) fx.fusionCost = {types:fusionTypes};
  if(/\bally\b/.test(tt)) fx.perm="ally";
  else if(/\bitem\b/.test(tt)) fx.perm="item";
  else if(/\baura\b/.test(tt)) fx.perm="aura";
  else if(/\bfigment\b/.test(tt)) fx.perm="figment";   /* CR 8.2.16b, v6.47 */
  /* A TRAP IS A SUBTYPE OF DEFENSE REACTION, NOT A PERMANENT (v3.08).

     `perm` used to be set off a `\btrap\b` match on the printed line, so
     all four of the pool's Traps — Den of the Spider, Lair of the Spider,
     Frailty Trap, Inertia Trap — resolved INTO THE ARENA and stayed there
     for the rest of the game. `types.destination` says `grave` for every
     one of them and has been right the whole time; this is the settled
     ruling (v2.39: where `tt` and `ty` conflict, the structured array
     wins) reaching one layer further down than anyone had looked.

     Nobody noticed because all four read `tier: none` — the card did
     nothing, so no one asked where it went. Building their triggers is
     what made the zone visible.

     CLEARED FOR ANY DEFENCE REACTION rather than by deleting the trap
     branch: the defect is not that "trap" was the wrong word, it is that
     a reaction is not a permanent whatever its subtype says. A future DR
     printing "Aura" would walk into the identical bug. */
  if(fx.dr) fx.perm = null;
  /* Split on the printed line breaks FIRST: the database puts keyword
     lines in their own paragraph, and clean() collapses newlines, so
     splitting after it would glue "Stealth" onto the rules text. */
  /* ---- THE SPLITTER DOES NOT CUT INSIDE A QUOTE (v3.45) --------------
     FaB prints a granted ability in QUOTES precisely to delimit it, and
     splitting on ". " cut straight through one — leaving clause 1 holding
     an UNTERMINATED quote, so `quotedText` found no closing mark and the
     payload fell to the loose matchers instead. Driven, that made Loot
     the Hold discard a card ON PLAY (no attack, no ally, no hit) and Loot
     the Arsenal mint its Gold token unconditionally, dropping the destroy
     it is printed to pay for. Both read `tier: part`, so no coverage tool
     was looking.

     Only a quoted span with a sentence break inside it is affected — the
     other 26 quoted riders in the pool are single sentences and split
     identically either way. */
  const splitSentences = seg => {
    const out = []; let buf = "", q = null;
    for(let i = 0; i < seg.length; i++){
      const ch = seg[i];
      if(q){ if(ch === q) q = null; }
      else if(ch === '"' || ch === "\u201c"){ q = ch === "\u201c" ? "\u201d" : ch; }
      /* A TRAILING period is not a sentence BREAK. The rule this replaces
         was `split(/\.\s+/)`, which needs real whitespace after the dot —
         treating end-of-string as a break silently ate the final "." and
         a drill pinning an override's exact clause text caught it. */
      else if(ch === "." && seg[i+1] !== undefined && /\s/.test(seg[i+1])){ out.push(buf); buf = ""; continue; }
      buf += ch;
    }
    if(buf.trim()) out.push(buf);
    return out;
  };
  let clauses = (card.tx||"").split(/\n+/).map(seg=>clean(seg)).filter(Boolean)
    .reduce((acc,seg)=>acc.concat(splitSentences(seg)),[]).map(s=>s.trim()).filter(Boolean);
  /* FaB text names the card instead of saying "this": "Sigil of Suffering
     gains +1{d}", "Bare Fangs gains +2{p}". Rewrite the card's own name to
     "this" so every self-reference rule below sees the form it expects.
     This is normalization, not a per-card special case — it is driven by
     card.name, so it works for cards the parser has never seen. */
  if(card.name){
    const esc = String(card.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    /* A SELF-REFERENCE IS "THIS" (P5e2): Cintari Sellsword's "Cintari Sellsword can only attack if…", Blasmophet's
       "When Blasmophet attacks". Driven in test/cr2b.test.js.
       CR 2.12.3a (verbatim): "If the rules text specifies the name and/or moniker of its source object in the
          third-person it is a self-reference. A self-reference can be interpreted as "this" and it refers to its
          source object and not other cards with the same name." */
    const selfRe = new RegExp("\\b"+esc+"(?:'s)?\\b", "gi");
    clauses = clauses.map(s => s.replace(selfRe, mm => /'s$/i.test(mm) ? "this's" : "this"));
    /* A subtitled name ("Raydn, Duskbane") is often shortened to its first
       part in the card's OWN text ("Raydn gains +3{p}"), which the full-name
       regex above never sees. Still driven entirely by card.name — not a
       per-card exception — so it works for any future subtitled card. */
    const shortName = String(card.name).split(",")[0].trim();
    if(shortName && shortName !== card.name){
      const escS = shortName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const shortRe = new RegExp("\\b"+escS+"(?:'s)?\\b", "gi");
      clauses = clauses.map(s => s.replace(shortRe, mm => /'s$/i.test(mm) ? "this's" : "this"));
    }
  }
  /* ---- OPTIONAL COST + "If you do, …"  (v2.28) ------------------------
     "When this attacks, you may banish an aura from your graveyard.
      If you do, deal 1 arcane damage to target hero."

     Twenty-four pool cards are shaped like this and NOT ONE was fully
     read: "If you do" was left deliberately unread because it hangs off
     an optional cost, and running the payload for free is the bug v2.04
     fixed. The prompt machinery to ask the question properly now exists
     (engine/prompts.js `pick`, whose rider fires only when cards actually
     moved), so the text can finally be read instead of skipped.

     The two halves arrive as SEPARATE clauses — the splitter breaks on
     the period — so they are paired here, where the whole card is
     visible, rather than in classifyClause which sees one at a time.

     The rider is classified by classifyClause itself, so "deal 1 arcane
     damage" / "draw a card" / "this gets +2{p}" all keep using the one
     reader. Nothing about a card is special-cased by name. */
  const handled = new Set();
  /* ---- COLD SNAP: "may pay, and if they don't, FREEZE" (v3.03) --------

     Two printed sentences, so they arrive as two clauses and are paired
     here where the whole card is visible — the same reason `optCost` and
     `payCost` are paired here rather than in `classifyClause`, which sees
     one at a time.

     RULING 2026-07-25: "this gives the opponent a pop up that allows them
     to pay 1 resource to avoid the negative effect of the card. if they
     don't pay the player gets a pop up and they can choose the arsenal or
     an ally - whatever they choose cannot be played or activated until
     the start of your next turn."

     `payOr` is the offer and already exists (Winter's Bite uses it); the
     freeze is its `elseOps`, which is exactly the shape that rule was
     built for — declining is what makes the consequence happen. Until
     v3.03 both halves were `noop`, so the card reported `tier: full`
     while doing nothing; see the long note at the freeze clause above. */
  for(let i = 0; i < clauses.length - 1; i++){
    /* THE TRAILING PERIOD SURVIVES on the last clause of a paragraph — the
       splitter breaks on ". " and nothing follows the final sentence — so
       these anchors tolerate it. `classifyClause` strips it for its own
       matching; this loop reads the raw clause text. */
    const offer = clauses[i].match(/^target hero may pay ((?:\{r\})+|\d+)\.?$/i);
    if(!offer) continue;
    if(!/^if they don'?t, freeze .+ until the start of your next turn\.?$/i.test(clauses[i+1])) continue;
    fx.ops.push(["payOr", rCost(offer[1]), [["freeze", 1]]]);
    /* `handled` is how a paired reading marks its clauses read — the loop
       below reports them `run` and does not re-classify them. Written as a
       direct edit of `fx.clauses` this found nothing, because that array
       is not built until the loop below runs. */
    handled.add(i); handled.add(i+1);
    break;                                       /* one pay-or-freeze per card in the pool */
  }

  /* ---- A BOARD STATIC THAT BUFFS OTHER CARDS' DEFENCE (v3.23) --------
     "Non-attack action cards you control get +1{d} while defending."

     Briar's Embodiment of Earth, and the only card in the pool that buffs
     ANOTHER card's defence rather than its own. The self-buff family —
     Blade Beckoner's "this gets +1{d} while defending a weapon attack",
     Big Blue Sky, Sigil of Suffering — is a different shape and is
     deliberately NOT read here; each gates on its own condition and
     claiming them together would grant conditions nobody has built.

     THE SUBJECT MUST BE ONE WE CAN EXPRESS, or this refuses. A defence
     buff handed to the wrong cards is a wall that stops more than it
     should, which is the direction that steals games. */
  for(let ci = 0; ci < clauses.length; ci++){
    const dg = clauses[ci].match(
      /^(non-attack action cards) you control get \+(\d+)\{d\} while defending\.?$/i);
    if(!dg) continue;
    fx.defGrant = {amt: +dg[2], subject: "nonAttackAction"};
    handled.add(ci);
    break;
  }

  /* ---- A TURN-SCOPED DEFENCE GRANT (v3.78) — Lyath's clause 2 rider ---
     "Defending action cards you control get +1{d} this turn."

     THE TWIN ABOVE IS A BOARD STATIC AND THIS IS A GRANT, and the
     difference is the whole reason it is a separate op rather than a
     second `defGrant` subject. Briar's Embodiment sits in the arena and
     `defendValue` finds it by walking the board every time it is asked;
     Lyath's is fired by an ACTIVATED ability, applies to cards that are
     nowhere near the board when it fires, and expires with the turn. A
     board walk cannot see it and a grant cannot be re-derived.

     THE SUBJECT IS "ACTION CARDS" — both halves, which is `isActionCard`
     and NOT the complement of the twin's subject: a Defense Reaction
     carries no Action at all, so `!isNonAtkActionCard` would hand the
     buff to a whole type the line never names.

     IT IS NOT SPENT BY THE FIRST DEFENDER. "This turn" is a window, not
     a charge — every action card he declares this turn gets it, and a
     grant consumed by the first block is weaker than printed. */
  for(let ci = 0; ci < clauses.length; ci++){
    const lg = clauses[ci].match(
      /^defending action cards you control get \+(\d+)\{d\} this turn\.?$/i);
    if(!lg) continue;
    fx.ops.push(["defActBuff", +lg[1]]);
    handled.add(ci);
    break;
  }

  /* ---- A STANDING ATTACK GRANT, WITH A WINDOW (v3.87) ----------------
     "Your attacks with stealth get +1{p} this turn."        Night's Embrace
     "Your attacks this combat chain get +1{p} for each …"   V of the Vanguard

     IT IS NOT `buffQ`, AND GETTING THAT BACKWARDS IS WRONG IN BOTH
     DIRECTIONS. `buffQ` grants "your NEXT attack" and is SPENT by the
     card it lands on; this applies to EVERY matching attack inside its
     window and is never spent. A standing grant consumed by the first
     swing is weaker than printed; a single-shot grant left standing is
     stronger. Same distinction v3.30 draws between a debuff and a
     restriction, one grant over.

     THE WINDOW IS READ OFF THE PRINTED WORDS, never defaulted. The pool
     prints both — "this turn" expires at the controller's end phase,
     "this combat chain" at the close step — and defaulting either way
     changes how long a real card's bonus lasts.

     THE QUALIFIER IS `attackQual`'s, so this invents no vocabulary: the
     same tail reader the four single-shot grants use (v3.31, v3.37), and
     an unreadable tail REFUSES the whole clause rather than granting to
     everything. `qualMatches` is the one matcher.

     MEASURED BEFORE IT WAS BUILT: exactly two pool cards print the shape,
     and the audit read Night's Embrace `none` and V of the Vanguard
     `part`. Neither could be seen by the fairness sweep — both are WEAKER
     than printed, which is the direction it is built not to look in. */
  for(let ci = 0; ci < clauses.length; ci++){
    /* `clauses[ci]` IS RAW, so this levels for itself (v3.36, v3.71) —
       `SYNONYMS` is applied inside `classifyClause` and does not reach a
       whole-card scan, and an anchor spelling the printed contraction
       matches nothing while looking exactly like one that is simply
       wrong. Lowercased with it, because `PER_COUNT`'s keys are. */
    const agl = levelIdiom(String(clauses[ci]).toLowerCase());
    const ag = agl.match(
      /^your (.*?)attacks(?: (this turn|this combat chain))?( .+?)? gets? \+(\d+)\{p\}(?: (this turn|this combat chain))?(?: for each ([^.]+?))?\.?$/i);
    if(!ag) continue;
    /* THE WINDOW IS PRINTED IN EITHER POSITION, AND THE POOL PRINTS BOTH
       (v4.56). This anchor required it at the END of the clause, and the
       database puts it right after the SUBJECT on the other of its two
       records — so a grant four words apart from a grant this reader has
       read since v3.87 read NOTHING:

         "Your attacks with stealth get +1{p} THIS TURN."   Night's Embrace
         "Your attacks THIS COMBAT CHAIN get +1{p} for …"   V of the Vanguard

       Driven, the clause with the window moved and nothing else changed
       refuses, and the same clause with it at the end reads in full. That
       is v3.36's rule verbatim — the database prints both spellings at
       once — and the comment block above has named V of the Vanguard as
       one of its two examples since v3.87 while the anchor could not
       reach it, which is v4.48's dead `perBoost` one reader over.

       NEVER BOTH. A clause naming its window twice is one nobody has
       measured, so it refuses rather than picking a side.

       AND THE VERB IS PLURAL, WHICH IS THE WHOLE THING SEPARATING THIS
       FAMILY FROM `buffQ`'s. It read `attacks?` and that was harmless only
       while the window had to come LAST: "your NEXT arrow attack THIS TURN
       gets +3{p}" prints its window mid-clause too, so accepting either
       position made the optional `s` live and this reader swallowed
       `buffQ`'s whole single-shot family — measured, 31 records across ten
       cards, every one turned into a grant that is never spent. That is
       v3.87's own distinction inverted in the direction that steals games,
       and it is v3.72's rule about a SOURCE one reader over: widening one
       thing makes a looseness somewhere else reachable that was wrong the
       whole time it could not be.

       The plural is a RULE and not a coincidence of this pool — "your next
       attack" names ONE card by construction and "your attacks" names the
       standing set — which is v4.49's grammar argument one family over.
       Measured: all four of the pool's standing records print the plural
       and no record prints "your next/first … attackS", so an exclusion
       beside this would be a guard that cannot express a bug (v4.11). */
    const win = ag[2] || ag[5];
    if(!win || (ag[2] && ag[5])) continue;
    /* TWO ARGUMENTS, BECAUSE THE PRINTED RESTRICTION CAN SIT ON EITHER
       SIDE OF THE WORD (v3.31): "your ARROW attacks" is a leading class
       group and "your attacks WITH STEALTH" is a tail. `attackQual` is
       the one reader of both, so nothing here re-derives either. */
    const q = attackQual(ag[1] || "", ag[3] || "");
    /* `false` means "a restriction I cannot read", which is a DIFFERENT
       answer from `null` ("nothing restricts this") — collapsing the two
       is how v3.31's bug shipped, and `qualMatches` answers TRUE for a
       falsy qualifier, so a `false` reaching it grants to everything. */
    if(q === false) continue;
    /* ---- "+N{p} FOR EACH …" ON A STANDING GRANT (v4.56) -------------
       v4.48 built the multiplier for the RESOLVING CARD's power
       (`PER_COUNT`) and v4.48's twin for the WALL (`DEF_PER`); a standing
       grant is the third place one can land, and it shares v4.48's table
       so a countable built for a pump is countable here too.

       AN UNKNOWN COUNTABLE REFUSES THE WHOLE CLAUSE, and that is the
       load-bearing half rather than caution (v4.48, v2.29): read as a
       flat +N it is wrong in BOTH directions at once — a point the card
       does not grant at a count of 0, and less than printed at 2 or more
       — which is exactly the pair of blindnesses that kept the four
       for-each cards reading `tier: full` for eight versions. */
    let per = null;
    if(ag[6]){
      per = perCountKey(PER_COUNT["{p}"], ag[6].trim());
      if(!per) continue;
    }
    /* THE OP CARRIES THE COUNTABLE AND `runOps` RESOLVES IT ONCE, because
       "for each Light card charged this way" counts a PAST EVENT — the
       cost this card's own play just paid — which is fixed the moment the
       grant is made and cannot move again. A countable re-counted at each
       attack would be the same number on every one of them, and storing
       it on the entry would be a second record of it (v3.61). Without a
       for-each the op is four elements exactly as before, so Night's
       Embrace's parse is byte-identical. */
    fx.ops.push(per ? ["atkBuff", +ag[4], q || null, /this turn/i.test(win) ? "turn" : "chain", per]
                    : ["atkBuff", +ag[4], q || null, /this turn/i.test(win) ? "turn" : "chain"]);
    handled.add(ci);
    break;
  }

  /* ---- A DEFENDER THAT BUFFS ITSELF AGAINST A KIND OF ATTACK (v3.24)
     "This gets +1{d} while defending a weapon attack." — the four Blade
     Beckoner pieces, and the condition is a property of the INCOMING
     attack rather than of the card, so it can only be answered at the
     wall. `defendValue` takes it from the caller.

     ONLY THIS CONDITION IS READ. The pool prints a whole self-buff family
     on other gates — "for each blue card you've pitched this turn", "if
     you've dealt arcane damage this turn", "if you control a Seismic
     Surge token" — and each needs its own reader. Claiming them together
     would grant conditions nobody has built, which is how a card ends up
     blocking for more than it prints. */
  for(let ci = 0; ci < clauses.length; ci++){
    const cl = clauses[ci];
    let ds = null;
    /* "while defending a WEAPON attack" — Blade Beckoner x4 (v3.24) */
    let m = cl.match(/^this gets \+(\d+)\{d\} while defending a weapon attack\.?$/i);
    if(m) ds = {amt: +m[1], when: "weaponAttack"};
    /* "if you've DEALT ARCANE DAMAGE this turn" — Sigil of Suffering x3.
       The same event `arcDealt` already answers for the attack side of the
       card; here it gates the defence. */
    if(!ds){
      m = cl.match(/^if you.?ve dealt arcane damage this turn, this gets \+(\d+)\{d\}\.?$/i);
      if(m) ds = {amt: +m[1], when: "arcDealt"};
    }
    /* "IF YOU'VE BEEN ATTACKED N OR MORE TIMES THIS TURN" (v6.43) — Olde
       Leather Boots (staged). The defending side's own turn record,
       `hist.attacked`, counted where an attack aimed at that seat's HERO
       becomes attacking (`effects.noteAttacked`); the attack this piece is
       defending has already been counted. The number is read off the line. */
    if(!ds){
      m = cl.match(/^if you(?:.?ve| have) been attacked (\d+) or more times this turn, this gets \+(\d+)\{d\}\.?$/i);
      if(m) ds = {amt: +m[2], when: "attackedN", n: +m[1]};
    }
    /* CR 5.4.7: "A while-static ability is a static ability with a condition that makes it functional under
       specified circumstances." CR 5.4.7a: "A while-static ability is functional when its while-condition is
       met and when its source is public". Driven in test/defstatic.test.js. */
    /* (P5d) The same rule in chapter 1:
       CR 1.7.4g (verbatim): "A while-static ability is functional when its while-condition is met." */
    /* "[EFFECT] WHILE [CONDITION]" (P5d2): the defence bonus applies only while its condition holds, read per
       defending card each time the wall is counted (`defendValue`). Driven in test/defstatic.test.js.
       CR 1.8.4c (verbatim): "A conditional effect, written in the format "[EFFECT] while [CONDITION]," is an effect
          that only applies as long as CONDITION is met. The CONDITION is evaluated at all times while the effect
          exists. If the effect applies to one or more subjects, CONDITION is evaluated per subject." */
    /* "while this is defending an ATTACK ACTION CARD WITH COST N" — Wax On
       x3. A property of the incoming attack, like the weapon test, so the
       caller supplies the card. The COST IS READ OFF THE CLAUSE rather
       than hardcoded to 0: the card names its own number. */
    if(!ds){
      m = cl.match(/^while this is defending an attack action card with cost (\d+), this gets \+(\d+)\{d\}\.?$/i);
      if(m) ds = {amt: +m[2], when: "atkActionCostLe", cost: +m[1]};
    }
    /* "UNITY - when this defends TOGETHER WITH a card from hand" — the two
       Unity pieces. Wall-time, like the weapon test: it is a fact about
       the rest of the wall, not about the piece. The keyword prefix is
       part of the printed line and is consumed with it. */
    if(!ds){
      /* UNITY (P5g2):
         CR 8.4.10 (verbatim): "Unity is a label for an ability typically written as "Unity - When this defends
         together with a card from hand, [EFFECTS]."" */
      m = cl.match(/^unity\s*[-—]\s*when this defends together with a card from hand, this gets \+(\d+)\{d\}(?: until end of turn)?\.?$/i);
      if(m) ds = {amt: +m[1], when: "withHandDefender"};
    }
    /* "IF THIS WAS PLAYED FROM ARSENAL" — Springboard Somersault. The zone
       it came from is the caller's answer, the same as everything else
       here: by the time the wall asks, the card is no longer in it. */
    if(!ds){
      m = cl.match(/^if this was played from arsenal, it gets \+(\d+)\{d\}\.?$/i);
      if(m) ds = {amt: +m[1], when: "fromArsenal"};
    }
    /* "IF THE ADDITIONAL COST IS PAID, THIS GETS +N{d}" — Staunch Response.
       The answer belongs to the PLAY, not to the card: by the time the
       wall asks, the payment is long settled. Same split as `fromArsenal`
       and, one layer up, the same split `heroHit` keeps. */
    if(!ds){
      m = cl.match(/^if the additional cost is paid, (?:this|it) gets \+(\d+)\{d\}\.?$/i);
      if(m) ds = {amt: +m[1], when: "addCostPaid"};
    }
    /* "+N{d} FOR EACH <countable>" — A MULTIPLIER, NOT A GATE (v4.48).
       Big Blue Sky prints "This gets +1{d} for each blue card you've
       pitched this turn", and the note above this loop has RECORDED it as
       deliberately unread since v3.24 — while the loose `defBuff` matcher
       nine hundred lines up claimed it anyway, into an op `runOps` only
       LOGS. So the card reported `tier: full`, the feed said "+1 defense to
       the wall", and no number moved on either board: the no-op blind spot
       with a feed line asserting the opposite, which is the sev-2 category
       the player TRUSTS.

       IT CARRIES A COUNT WHERE ITS SIBLINGS CARRY A GATE, so `per` is a
       field of its own and `defendValue` MULTIPLIES rather than asking
       `defSelfMet` — which answers FALSE for a `when` it does not know
       (v3.26), so an entry smuggled in with no gate would read as zero.

       THE COUNTABLE VOCABULARY IS CLOSED and an unknown one leaves the
       clause unread (v3.55's rule, one field over): a count the engine
       cannot make, read as a flat +N, is a defender blocking for a number
       its text never grants.

       THE {p} TWIN IS AN OP AND THIS IS NOT, and that is the reason
       `PER_COUNT["{d}"]` is empty rather than this living there: an op
       lands on the attack's POWER, and what this moves is what a card is
       worth at the WALL — `defendValue`'s number, on a card that may never
       be on the chain at all. Big Blue Sky is a Defense Reaction. */
    if(!ds){
      m = cl.match(/^this gets \+(\d+)\{d\} for each (.+?)\.?$/i);
      const _dk = m && perCountKey(DEF_PER, levelIdiom(m[2].toLowerCase()));
      if(_dk) ds = {amt: +m[1], per: _dk};
    }
    if(!ds) continue;
    fx.defSelf = ds;
    handled.add(ci);
    break;
  }

  /* ---- "AS THOUGH IT WERE AN INSTANT" — A SPEED GRANT (v3.36) --------
     14 pool records print one and NOT ONE OF THEM WAS READ, across three
     heroes — Iyslander, Blaze and Enigma. It is Iyslander's whole
     identity: both clauses of her hero ability are about acting on the
     opponent's turn, and this is the half that lets her.

     WHAT THE GRANT CHANGES IS THE WINDOW, AND THE ACTION POINT WITH IT.
     RULING (user, 2026-08-10), recorded in the trainer since v2.71: "as
     though they were an instant" is more than dropping the action point —
     an instant may be played ANY TIME the player has priority, where an
     action is confined to its own action phase. The action point is
     deliberately never charged (CR 8.1.6), and the reductio is that it
     could not be: a seat holds no action point during the opponent's turn
     (CR 4.4.3e takes it, CR 4.3.2 issues the next one at the start of
     their OWN action phase), so a grant that still charged one would be a
     grant that can never once be used.

     IT IS A CARD FACT, NOT AN OP — nothing resolves. So it is read here
     beside `defSelf` and answered at the PLAY site by `playsAsInstant`,
     which is pure and takes the game's half from its caller, exactly as
     `playableFromZone` does. `handled` counts the clause as consumed so
     the audit stops reporting it unread.

     AN UNREADABLE CONDITION IS LEFT UNREAD, not defaulted. `asInstantMet`
     answers FALSE for a `when` it does not know (v3.26's rule), so a
     condition added here and forgotten there confines the card to its
     printed window — weaker than printed and visible. The other direction
     opens an instant-speed window nobody built. */
  for(let ci = 0; ci < clauses.length; ci++){
    const cl = clauses[ci];
    /* The subject is THIS card. Iyslander's hero line grants over a ZONE
       ("blue non-attack action cards from your arsenal") and is a build
       passive rather than a clause; Stir the Aetherwinds grants to a
       FUTURE card and is a different shape again — see `instantNextQ`. */
    const m = cl.match(
      /^(?:if (.+?), )?you may play this as though it were an instant\.?$/i);
    if(!m) continue;
    const when = asInstantCond(m[1]);
    if(!when) continue;          /* unreadable gate — the clause stays unread */
    fx.asInstant = when;
    handled.add(ci);
    break;
  }

  /* ---- THE ATTACK-PLAY AURA TRIGGER (v3.22) --------------------------
     "When you play an attack action card[ or activate a weapon attack],
      destroy this and X."

     FOUR POOL TOKENS PRINT THIS and only one of them was built. Runechant
     worked, by name, through `isRunechantEntry` and a hardcoded pop; the
     other three — Courage, Quicken and Briar's Embodiment of Lightning —
     read `tier: none` and did nothing at all. That is the shape rule 4 of
     the method names: fix the RULE, not the card. One reader, one site,
     four tokens, and nothing named.

     THE WEAPON HALF IS PART OF THE TRIGGER, not decoration. Runechant,
     Courage and Quicken all fire on a weapon swing; the Embodiment fires
     ONLY on an attack action card. Dropping that distinction would make
     Briar's token strictly stronger than printed.

     AN UNREADABLE PAYLOAD REFUSES. Malefic Incantation prints the same
     trigger with "remove a verse counter from this" instead of a destroy,
     so it never reaches here — and anything whose payload has no reader
     leaves the card unclaimed rather than firing a guess. */
  /* A FIXED WORDING IS NOT A FIXED SHAPE (v3.65). v3.22 built this reader
     for the one printed SUBJECT it found and never asked which others the
     pool prints. Three more tokens print the identical shape with a
     different subject and read `tier: none` — they do nothing at all:

       Blade Dance   "when you ACTIVATE A WEAPON ATTACK, destroy this and
                      the attack gets go again"          (no play half)
       Flurry        same trigger, "…and you may attack with the weapon
                      twice this turn"
       Eloquence     "when you play a NON-ATTACK action card, destroy this
                      and the card gets go again"

     So the trigger carries `on`, a list of ROUTES read off the printed
     subject, rather than v3.22's single `weaponToo` boolean. Same rule as
     v3.60's draw-and-discard matcher one level up: when you anchor a
     reader to a wording, ask which other printed wordings of that shape
     it still has to reach.

     AN ALLY ATTACK IS NEITHER (v3.44). `weaponToo || from !== "weapon"`
     answered TRUE for `from === "ally"`, so an ally's activated attack
     popped every one of these as though an attack action card had been
     played. Latent rather than live — measured across all fifteen decks,
     none holds both a minter and an attacking ally — but the route has
     existed since v3.44 and the routes are named now. */
  /* THE SPECIAL RUNECHANTS (v6.42) print the trigger with NO payload and a
     second event in front of it:

       "At the beginning of your action phase or when you play an attack
        action card, destroy this."     — Runechant of Lust / of Sloth

     Both halves are one printed sentence and both destroy the card, so the
     reader takes them together: the leading event becomes the start-of-turn
     schedule every other "at the beginning of your action phase, destroy
     this" card rides on (`selfDestruct "turn"`, `sweepArena`), and the play
     half is this trigger with an EMPTY payload — the destroy alone. What a
     destroyed card pays out is its own "when this is destroyed" line
     (`fx.onDestroy`), paid wherever it leaves (`effects.payDestroyed`). */
  for(let ci = 0; ci < clauses.length; ci++){
    const cl = clauses[ci];
    const m = cl.match(
      /^(at the beginning of your action phase or )?when you (?:play an? (attack|non-attack) action card( or activate a weapon attack)?|activate a weapon attack), destroy (?:this|it)(?: and (.+?))?\.?$/i);
    if(!m) continue;
    const lead = !!m[1];
    m.splice(1, 1);
    const on = !m[1] ? ["weapon"]
             : m[1].toLowerCase() === "non-attack" ? ["nonAtk"]
             : (m[2] ? ["atk", "weapon"] : ["atk"]);
    const tail = (m[3] || "").trim().replace(/\.$/, "");
    let ops = null;
    /* "THE ATTACK" and "THE CARD" name the same thing on their own route —
       the object just played or activated — so they share an op. Read off
       the printed word all the same: a token whose trigger is a non-attack
       cannot say "the attack", and one whose trigger is an attack cannot
       say "the card". */
    const subj = on[0] === "nonAtk" ? "card" : "attack";
    if(!tail) ops = [];                   /* the destroy alone (v6.42) */
    else if(new RegExp("^the " + subj + " (?:gains?|gets?|has) go again$", "i").test(tail)) ops = [["ga"]];
    else {
      const pm = tail.match(/^the attack (?:gains?|gets?|has) \+(\d+)\{p\}$/i);
      if(pm) ops = [["pump", +pm[1]]];
      else {
        const am = tail.match(/^deal (\d+) arcane damage to target opposing hero$/i);
        if(am) ops = [["arcane", +am[1]]];
        /* FLURRY'S PAYLOAD IS A MECHANIC THIS ENGINE ALREADY HAS.
           Dorinthea's hero ability is "you may attack an additional time
           with that weapon this turn", and `weaponRefresh` models it by
           lifting the weapon's Once-per-Turn allowance and nothing else.
           "Twice this turn" counts the activation that TRIGGERED this, so
           one extra swing is the whole of it. Before building machinery
           for a shape, check whether the machinery is the shape you
           already have (v3.58). */
        else if(/^you may attack with the weapon twice this turn$/i.test(tail)) ops = [["wpnAgain"]];
      }
    }
    if(!ops) continue;                    /* unreadable payload — do not claim it */
    fx.atkTrigger = {on, ops};
    if(lead) fx.ops.push(["selfDestruct", "turn"]);
    /* MARK IT CONSUMED, because it is WIRED. Rule 2 forbids parsing ahead
       of wiring — reading a clause raises the card's tier and makes the
       audit claim it works — and the other side of that rule is that a
       clause which really is built must stop reporting as unread. All
       four of these tokens read `tier: none` while Runechant was the only
       one that did anything. */
    handled.add(ci);
    break;                                /* one such trigger per card in the pool */
  }

  /* ---- A PERMANENT ON A COUNTER CLOCK (v4.23) -----------------------

     Eleven pool records print the same three-part machine, and not one of
     them ran it:

       ENTER   "this enters the arena with N <kind> counters"   `ctrSelf`
       TICK    "(Once per turn, )when you <EVENT>, remove a <kind>
                counter from this[ and <PAYLOAD>]"              here
       EMPTY   "when (it|this) has (none | no <kind> counters),
                destroy it"                                     here

     HYPER DRIVER READ `tier: full` AND DID NEITHER HALF. Its tick clause
     parsed to a bare `["res",1]` — the payload with the trigger and the
     removal gone — so the {r} landed once, on PLAY, and the counters
     never moved; and its EMPTY clause was a `noop` whose reason names a
     reader that only exists for the OTHER card in this family. So a
     printed three-use engine was an immortal one that paid out once at
     the wrong moment. It is LIVE in Dash's deck (`1|Hyper Driver|1`), and
     both halves are the direction that steals games.

     THE NOOP DESCRIBED A SIBLING — v3.16, exactly. Malefic Incantation
     prints the identical EMPTY clause and really is destroyed when its
     counters run out, by an inline regex over raw text inside `execute`
     (v3.58's shape, and a SECOND counter storage on the board entry).
     Four Hyper Driver records inherited the claim and none of it.

     ONE READER, BOTH CARDS, and the family is what makes it safe: the two
     print two EVENTS, two KINDS and two PAYLOADS, so nothing here can be
     a card special-cased by name. `on` is a ROUTE read off the printed
     subject, the way `atkTrigger` above reads its own (v3.65).

     THE PAYLOAD ARRIVES TWO WAYS AND BOTH ARE PRINTED. Hyper Driver joins
     it with "and" inside one sentence; Malefic Incantation puts it in a
     following "If you do, …", which the clause splitter delivers as its
     own clause — so the fold happens here, where the whole card is
     visible, exactly as `optCost` pairs its two halves (v2.28).

     AN UNREADABLE PAYLOAD REFUSES THE WHOLE CLOCK (v2.29). A tick with a
     payload nobody built would spend the counter, kill the permanent on
     schedule and pay nothing — weaker than printed AND reported as read.

     "IF YOU DO" IS LOAD-BEARING, not decoration: an empty bag removes no
     counter, so the Runechant is not minted. `ctrTick.ops` therefore run
     only when the removal actually happened, which is where `effects.js`
     puts them. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    const m = clauses[ci].match(
      /^(once per turn, )?when you (play an attack action card|boost a card), remove (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? from (?:this|it)(?:[,.]? and (.+?))?\.?$/i);
    if(!m) continue;
    const kind = CTR_KINDS[m[4].toLowerCase()];
    if(!kind) continue;                    /* an unknown kind is a counter nothing reads */
    const cn = CTR_WORDS[m[3].toLowerCase()] != null ? CTR_WORDS[m[3].toLowerCase()]
             : parseInt(m[3], 10);
    if(!(cn > 0)) continue;
    /* THE PAYLOAD, FROM WHICHEVER HALF PRINTS IT. `used` is the second
       clause index when the fold consumed one, so a card that prints
       neither form leaves the "if you do" clause reporting unread. */
    let tail = m[5] ? m[5].trim() : null, used = -1;
    if(!tail){
      const nx = clauses[ci + 1] || "";
      const im = nx.match(/^if you do,\s*(.+?)\.?$/i);
      if(im){ tail = im[1].trim(); used = ci + 1; }
    }
    if(!tail) continue;
    const pay = classifyClause(tail);
    /* A `run` NEVER CARRIES A NOOP OP, so a `some(noop)` test beside this
       one is dead rules code that reads like a rule (v3.67, v3.77, v4.05,
       v4.11). The premise is a DRILL rather than a claim — `test/agentcost
       .test.js` drives every distinct pool clause and asserts the three
       answer shapes — so a reader that starts mixing them fails there
       first. `status !== "run"` is the live half: `classifyClause("dominate")`
       answers `noop`, and a watcher built on it would print the noop's
       reason into the feed on every hit. */
    if(!pay || pay.status !== "run" || !pay.ops.length) continue;
    fx.ctrTick = {on: m[2].toLowerCase() === "boost a card" ? "boost" : "atkPlay",
                  kind, n: cn, once: !!m[1], ops: pay.ops};
    handled.add(ci);
    if(used >= 0) handled.add(used);
    break;                                /* one clock per card in the pool */
  }

  /* THE EMPTY HALF, AND THE KIND IS THE CARD'S OWN ANSWER.

     The database prints BOTH wordings (v3.36, v3.65): the Hyper Driver
     TOKEN says "when this has no STEAM counters" and names the kind,
     while all three Action printings say "when this has NONE" and leave
     it to the sentence beside them. So a bare "none" is resolved from the
     clock this card already declared — its tick or the counter it enters
     with — and a card that declares neither REFUSES rather than guessing
     a kind, which would arm a destroy against a bag that is empty because
     nothing ever filled it.

     IT IS READ AFTER THE TICK ON PURPOSE: the tick is the stronger
     source, because a token enters with nothing and gets its counters
     from elsewhere. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    const m = clauses[ci].match(/^when (?:it|this) has (?:none|no ([a-z+{}0-9-]+) counters?), destroy (?:it|this)\.?$/i);
    if(!m) continue;
    let kind = m[1] ? CTR_KINDS[m[1].toLowerCase()] : null;
    if(!kind && !m[1]){
      /* READ OFF THE SIBLING CLAUSE, NOT OFF `fx.ops`. These whole-card
         scans run BEFORE the per-clause loop — that is what `handled`
         exists for — so `fx.ops` is still empty here and a lookup there
         answers for no card at all. The first draft did exactly that and
         its own drill is what caught it. */
      const en = clauses.map(x => x.match(/enters the arena with (?:a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters?/i))
                        .find(Boolean);
      kind = (fx.ctrTick && fx.ctrTick.kind)
           || (en && CTR_KINDS[en[1].toLowerCase()]) || null;
    }
    if(!kind) continue;
    fx.emptyDies = kind;
    handled.add(ci);
    break;
  }

  /* ---- "WHEN THIS IS DESTROYED, …" (v3.58) --------------------------
     ONE READER REPLACING AN INLINE ONE. The phantasm pop site in
     `effects.js` has read this trigger since v3.01 — with its own regex
     over the card's raw text, which is the cached-card-fact shape v3.22
     names ("the pop asks each token's own printed line instead"). The
     clause therefore fired correctly and still reported UNREAD, so
     Phantasmal Haze sat at `part` with a mechanic that works: the same
     under-reporting Call in the Big Guns had at v3.53.

     Measured before replacing it: the inline regex matches exactly one
     pool card (Phantasmal Haze, three printings), so this reader is an
     exact swap rather than a widening.

     HELD OFF `fx.ops`, like every other schedule. Phantasmal Haze is an
     ATTACK card — left in `ops` the token would be minted every time the
     card was PLAYED, which is the v3.07 shape. The payload goes back
     through `classifyClause`, and an unreadable one refuses. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    const dm = clauses[ci].match(/^when this is destroyed, (.+)$/i);
    if(!dm) continue;
    const sub = classifyClause(dm[1]);
    if(!sub || sub.status !== "run" || !sub.ops || !sub.ops.length) continue;
    /* a gated destroy payload would need the condition carried too, and
       no pool card prints one — refuse rather than dropping the gate,
       the call v3.57 made for the leave-trigger. */
    if(sub.cond) continue;
    fx.onDestroy = sub.ops;
    handled.add(ci);
    break;
  }
  /* "WHEN THIS IS AWAKENED, <payload>" (v6.47, the back face of a figment: Suraya, Archangel
     of Endless Hope). Held off `fx.ops`, like `onDestroy` above: it is paid by
     `effects.awaken` the moment the back face becomes active (CR 8.5.43), never on a play. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    const am = clauses[ci].match(/^when this is awakened, (.+)$/i);
    if(!am) continue;
    const sub = classifyClause(am[1]);
    if(!sub || sub.status !== "run" || !sub.ops || !sub.ops.length || sub.cond) continue;
    fx.onAwaken = sub.ops;
    handled.add(ci);
    break;
  }

  /* ---- THE SPECIAL RUNECHANTS (v6.42) — "THIS COUNTS AS A RUNECHANT" ----

     CR 1.8.8 (verbatim, rules.fabtcg.com): "If an effect instructs a player
     to perform an action "as though" the game state or rules were
     modified, or if an effect states an object or action "counts as"
     another object or action, rules and effects consider the modified game
     state or rules for the applicable effect only."

     So the card IS a Runechant to every rule and effect that asks for one:
     it is counted ("for each Runechant you control"), and a cost that
     destroys "a Runechant" may destroy it (usurp, CR 8.3.49 — and the card
     says so itself: "when an attack usurps this"). It does NOT gain the
     token's printed text: its own lines say what it does when an attack is
     played. Carried as `fx.countsAs` (the lowercased object it counts as);
     `isRunechant` is the one reader. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    /* A PROPERTY-STATIC (P5d): the card counts as a Runechant wherever it is (test/cr1b.test.js reads it in a hand).
       CR 1.7.4f (verbatim): "A property-static ability is functional when its source is in any zone or outside the
       game." */
    const cm = clauses[ci].match(/^this counts as an? ([a-z][a-z' -]*?)\.?$/i);
    if(!cm || !/^runechant$/i.test(cm[1])) continue;   /* only the object a reader asks about */
    fx.countsAs = cm[1].toLowerCase();
    handled.add(ci);
    break;
  }
  /* ---- "WHEN AN ATTACK USURPS THIS, …" (v6.42) ---------------------------
     CR 8.3.49a (verbatim): "If a player pays the additional cost to play a
     card with usurp, the player and the played card are considered to have
     usurped and Runechant that was destroyed is considered to have been
     usurped." The trigger is the DESTROYED card's: it fires when the cost
     is paid with it (`effects.executeInner`, where usurp is paid). Two
     payloads are printed and both are read: "create a Runechant token" (the
     one reader, `classifyClause`) and "it gets go again" — "it" is the
     attack that usurped, so the op is the attack's `ga`. Anything else
     refuses: `effects` runs only `rune` and `ga` from this list. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    const um = clauses[ci].match(/^when an attack usurps this, (.+?)\.?$/i);
    if(!um) continue;
    let ops = null;
    if(/^it (?:gains?|gets?) (?:\*\*)?go again(?:\*\*)?$/i.test(um[1].trim())) ops = [["ga"]];
    else {
      const sub = classifyClause(um[1]);
      if(sub && sub.status === "run" && !sub.cond && sub.ops && sub.ops.length
         && sub.ops.every(o => o[0] === "rune")) ops = sub.ops;
    }
    if(!ops) continue;
    fx.onUsurp = ops;
    handled.add(ci);
    break;
  }

  /* ---- "WHEN THIS IS BANISHED FROM BOOSTING, …" (v3.56) -------------
     Boost banishes the top card of your deck to pay for the card you are
     playing — so this trigger fires from the DECK, on a card its
     controller never played. Three pool records print it (Crankshaft at
     two pitches, Big Bertha), all with the same payload, and that payload
     has read correctly since v3.55: what was missing was the SCHEDULE.

     IT IS HELD OFF `fx.ops`, WHICH IS THE WHOLE POINT. Crankshaft is an
     attack card; left in `ops` its steam counter would land every time
     the card was PLAYED, which is v3.07's suspense bug — a printed delay
     collected as a bonus. `fx.boostBanish` is read at the one site that
     banishes a card for boosting.

     THE PAYLOAD GOES BACK THROUGH `classifyClause`, so it shares every
     reader rather than growing its own vocabulary, and AN UNREADABLE
     PAYLOAD REFUSES — the clause stays unclaimed and the card stays
     `part`, rather than the trigger firing a guess (v2.29's rule, and
     `atkTrigger` above makes the same call one shape over). */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    const bm = clauses[ci].match(/^when this is banished from boosting, (.+)$/i);
    if(!bm) continue;
    const sub = classifyClause(bm[1]);
    if(!sub || sub.status !== "run" || !sub.ops || !sub.ops.length) continue;
    /* a CONDITIONAL payload would need the gate carried too, and no pool
       card prints one — refuse rather than dropping the condition. */
    if(sub.cond) continue;
    fx.boostBanish = sub.ops;
    handled.add(ci);
    break;
  }

  /* ---- THE HAND WIPE, READ RATHER THAN MATCHED BY NAME (v4.03) -------

     > "At the beginning of your end phase, destroy this, then put all
     >  cards from your hand and arsenal on the bottom of your deck."
     >                                                        — INERTIA

     `effects.resolveInertia` implemented this by NAME —
     `norm(b.card.name) === "inertia"` — which is the golden rule broken
     at the top of this file: *never special-case a card by name; teach
     the parser to read its text.* v3.22 is the same defect one token
     over, where Runechant was built by name and the three siblings
     printing the identical trigger read `tier: none` and did nothing.

     MEASURED: Inertia is the pool's ONLY record printing this payload,
     and it is the reason the token read `none` — the SCHEDULE half has
     read since v3.07 ("destroy this, then X" over eight records), and it
     was the payload that had no reader, so the whole clause refused
     (v2.29: never parse ahead of wiring).

     IT IS HELD OFF `fx.ops` (v3.56's rule, one schedule over). Left in
     `ops` the wipe would fire when the token is PLAYED rather than at the
     end phase — v3.07's suspense bug, a printed delay collected as a
     bonus — and emitting the `selfDestruct` would hand the token to
     `sweepArena` as well, so it would be destroyed twice and the wipe's
     position in the end-phase order would move. The whole clause is
     marked handled and `resolveInertia` keeps both the destroy and the
     order it already has. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    if(!/^at the beginning of your end phase, destroy this, then put all cards from your hand and arsenal on the bottom of your deck$/i
         .test(clauses[ci].replace(/\.$/, "").trim())) continue;
    fx.handWipe = {when: "end"};
    handled.add(ci);
    break;
  }

  /* ---- CLASH, AS A READING RATHER THAN A REGEX IN ONE BOARD (v3.94)

     "When this defends, clash with the attacking hero. The winner creates
      a Might token."                            — six pool records
     "…If you win, this gets +1{d} until end of turn." — STONEWALL IMPASSE
     "When you win a clash revealing this, deal 1 damage to the other
      hero."                                     — UNEXPECTED BACKHAND

     ALL SEVEN READ `tier: full` AND THE MECHANIC EXISTED ON ONE BOARD.
     `index.html` had 31 mentions of clash, `judge.js` had ONE and it is a
     COMMENT — the very comment recording that clash once fired on the
     wrong trigger for five versions. Every clash clause was filed `noop`
     with a reason naming "the clash block", which is a reader in the
     trainer: the no-op blind spot at its purest, and v3.16's rule
     (a noop must describe the clause in front of it, never a sibling)
     one board over.

     A WHOLE-CARD READER, because the trigger and the payoff arrive as
     separate clauses — the splitter breaks on the period, which is the
     same reason `optCost` and `atkTrigger` are paired here.

     THE TOKEN NAME KEEPS ITS PRINTED CAPITALISATION (v3.53, v3.33): the
     clause loop works on lowercased text and `resolveEntry` answers the
     ENTRY's name, so a lowercased capture puts "might" on the board.
     Matched on the LEVELLED clause and captured from the RAW one, which
     is the split v3.53 had to make for `optFilter`'s named subject.

     THE WINDOW IS READ OFF THE PRINTED WORDS (v3.87). Stonewall Impasse
     says "until end of turn" and `defMod` is chain-scoped, so a bonus
     filed without its window is weaker than printed the moment a second
     chain opens the same turn. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    if(!/^when this defends, clash with the attacking hero$/i.test(levelIdiom(clauses[ci]).trim().replace(/\.$/, ""))) continue;
    const cl = {token: null, defBuff: null};
    /* the payoff, if there is one, is the NEXT clause */
    const nx = clauses[ci + 1] == null ? "" : String(clauses[ci + 1]).trim().replace(/\.$/, "");
    const tm = nx.match(/^the winner creates? (?:a|an|\d+) ([A-Za-z' -]+?) tokens?$/i);
    const dm = nx.match(/^if you win, this gets \+(\d+)\s*\{d\}( until end of turn)?$/i);
    if(tm) cl.token = tm[1].trim();
    else if(dm) cl.defBuff = {amt: +dm[1], until: dm[2] ? "turn" : "chain"};
    /* AN UNREADABLE PAYOFF REFUSES THE WHOLE THING (v2.29). A clash with
       no reward is a reveal that decides nothing, filed `full`. */
    if(!cl.token && !cl.defBuff) continue;
    fx.clash = cl;
    handled.add(ci); handled.add(ci + 1);
    break;
  }

  /* THE REVEALED CARD'S OWN PAYOFF (v3.94). It fires when this card is the
     one turned up on a winning clash — an event that happens to a card in
     the DECK, so it can never be an op on resolution. Held off `fx.ops`
     for `boostBanish`'s reason one schedule over. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    const rm = String(clauses[ci]).trim().replace(/\.$/, "")
      .match(/^when you win a clash revealing this, deal (\d+) damage to the other hero$/i);
    if(!rm) continue;
    fx.clashReveal = {dmg: +rm[1]};
    handled.add(ci);
    break;
  }

  /* ---- AN AURA THAT IS A WEAPON (v3.84) — Cosmo's whole static -------
     A WHOLE-CARD READER, because the two sentences are one mechanic and
     the second names the first ("your AURA ATTACKS"): read a clause at a
     time, the go-again rider is a bare grant with no attack to attach to.

     CREDITED ONLY IF THE GRANT ACTUALLY READS, which is v3.63's rule —
     `auraWeaponGrant` refuses a quoted ability `weaponCost` cannot parse,
     and crediting a clause whose reader declined is the no-op blind spot.
     The route is built on both boards (`parser.auraAttackOf`, judge's
     arena branch, `execute`'s `from: "aura"`), so this is a real credit
     rather than a `noop`. */
  { const g = auraWeaponGrant(card);
    if(g){
      fx.auraWeapon = g;
      for(let ci = 0; ci < clauses.length; ci++){
        if(handled.has(ci)) continue;
        const t = clauses[ci].toLowerCase();
        if(/auras you control (?:with ward )?are weapons/.test(t)
           || (g.gaWithCounters && /your aura attacks with one or more/.test(t)))
          handled.add(ci);
      }
    } }

  /* ---- "YOU MAY BANISH A CARD FROM YOUR HAND. IF IT'S <CLASS>, …" (v6.40)
     EMBRACE URSUR (staged; Viserai, Between Worlds):

       "When this attacks, you may banish a card from your hand. If it's
        Runeblade, create a Runechant token. If it's Shadow, this gets go
        again."

     `optCost`'s offer with a different second half: there is no "if you
     do" — each rider asks about THE CARD THAT WAS BANISHED, and both can be
     true of one card. So the riders are DATA on the offer (`classRiders`,
     the list form of Halo of Illumination's `classRider`, v4.01) and
     `applyAnswer` asks the class where the chosen card is in hand — never
     `fx.conds`, which `execute` answers about the attack itself.

     CLOSED, like every vocabulary beside it: the trigger is the one the
     card prints, and the class words are the two it prints. EVERY rider
     must read or the card stays unclaimed — a banish that pays half its
     printed reward is a cost a player would be wrong to pay. */
  for(let i = 0; i < clauses.length - 1; i++){
    if(handled.has(i)) continue;
    if(!/^when this attacks, you may banish a card from your hand\.?$/i.test(String(clauses[i]).trim())) continue;
    const riders = [], used = [];
    let ok = true;
    for(let j = i + 1; j < clauses.length && !handled.has(j); j++){
      const rm = levelIdiom(String(clauses[j]).toLowerCase().trim().replace(/\.$/, ""))
        .match(/^if it is ([a-z]+), (.+)$/);
      if(!rm) break;
      const pay = RIDER_CLASSES.test(rm[1]) ? classifyClause(rm[2]) : null;
      if(!pay || pay.status !== "run" || !(pay.ops || []).length
         || Object.keys(pay).some(k => k !== "status" && k !== "ops")){ ok = false; break; }
      riders.push({cls: rm[1], ops: pay.ops});
      used.push(j);
    }
    if(!ok || !riders.length) continue;
    fx.optCost = {trigger: "attacks", kind: "banish", zone: "hand", filter: {}, ops: [], classRiders: riders};
    handled.add(i); used.forEach(j => handled.add(j));
    break;
  }

  for(let i = 0; i < clauses.length - 1; i++){
    const rider = clauses[i+1];
    if(!/^if you do\b/i.test(rider)) continue;
    const cm = clauses[i].match(
      /^(?:when(?:ever)? (this attacks|this defends|this hits|this enters or leaves the arena|you play an aura),\s*)?you may (banish|discard|destroy|reveal) (.+)$/i);
    if(!cm) continue;
    let subject = cm[3].trim();
    let zone = null;
    /* A DESTROY IS PAID OUT OF THE ARENA, AND "YOU CONTROL" IS THE ZONE
       SAYING ITSELF (v3.18). Condemn to Slaughter reads "you may destroy
       an aura you control" — you cannot destroy a card in a graveyard or
       a hand, so the zone is the board, and a board reached through
       `spec.side` is already the asked seat's own.
       This is NOT the subject-consumption rule being relaxed. That rule
       exists because a dropped qualifier makes a cost cheaper than
       printed — Mounting Anger's dynamic limit, "another aura"'s
       exclusion. "You control" is the one phrase a seat-addressed board
       zone genuinely restates, so consuming it adds nothing and drops
       nothing. Anything else in the phrase still has to be read. */
    if(cm[2].toLowerCase() === "destroy"){
      zone = "board";
      subject = subject.replace(/\s+you control$/i, "").trim();
    }
    /* A REVEAL IS AN INFORMATION COST (v3.33). The card is SHOWN and stays
       exactly where it was — nothing is spent, so the "cost" is that both
       players now know you hold it. That makes it the one member of this
       family with no destination, which is why `to` is omitted rather
       than defaulted: `prompts.js` already treats a pick with no `to` as
       a reveal that moves nothing. Its natural zone is the hand, because
       revealing from anywhere public is not a cost at all. */
    if(cm[2].toLowerCase() === "reveal") zone = zone || "hand";
    /* NOT end-anchored: "an attack action card from your hand with cost 2
       or less" puts the zone in the MIDDLE. Anchoring it missed that and
       silently fell back to the wrong zone — banishing from the graveyard
       a card the text says comes from hand. */
    const zm = subject.match(/\s*\bfrom your (graveyard|hand)\b/i);
    if(zm){ zone = zm[1].toLowerCase(); subject = (subject.slice(0, zm.index) + " " + subject.slice(zm.index + zm[0].length)).trim(); }
    /* "A CARD FROM YOUR HAND" IS PINNED BY ITS ZONE (v6.40) — Corrupted
       Crown (staged): "you may banish a card from your hand". `optFilter`
       refuses a bare "card" (v3.53) because a cost whose subject the reader
       cannot pin is a cost a player could pay wrongly; here the PRINTED zone
       pins it, so any card in that hand is the faithful reading
       (`pickSubject`'s argument for Pass Over). Only the banish verb with
       the hand printed: measured, no pinned pool record prints it. */
    const filter = (cm[2].toLowerCase() === "banish" && zm && zone === "hand" && /^(?:a|one) card$/i.test(subject))
      ? {} : optFilter(subject);
    if(!filter) continue;                       /* unreadable cost — do not claim the card */
    /* "IT" IS THE BANISHED CARD, NOT THE ATTACKER (v3.92). v2.29 pinned
       this and refused both cards for it: "in both, 'it' is the banished
       card, not the attacker, so the existing `self` op is the wrong op
       for either."

       Left to `classifyClause`, "it gets +1{p}" comes back as
       `[["self",1]]` — a pump on the CARD BEING RESOLVED, which is the
       attack that just hit. That is v2.33's Bull's Eye Bracers trap and
       v3.47's Scuttle Toes, a third time.

       SO THE RIDER IS A STAMP ON THE CARD THAT MOVED, not ops: the same
       shape `arsStamp` (v2.34) and `untapStamp` (v3.47) already take, and
       for the same reason — this module runs no effects, so returning it
       as ops hands it to `runOps`, which applies it to the SOURCE.

       "AND YOU MAY PLAY IT THIS TURN" IS `playThisTurn`, built for
       Blaze's banish (v3.39) and read by `playsAsInstant`. */
    const _rid = rider.replace(/^if you do,?\s*/i, "").trim().replace(/\.$/, "");
    /* FaB PRINTS gains / gets / has, AND EVERY ANCHOR MUST ACCEPT ALL
       THREE (v2.12, and v3.10 records what a missing alternation costs:
       it does not drop the rule, it RELOCATES it into a loose matcher
       below). The pool prints "gets" here; a drill's synthetic printing
       "gains" is what found the gap. */
    const _bp = _rid.match(/^it (?:gains?|gets?|has) \+(\d+)\{p\} and you may play it this turn$/i);
    const _bc = _rid.match(/^it costs ((?:\{r\})+|\d+) less to play and you may play it this turn$/i);
    if(_bp || _bc){
      const filter2 = filter;
      fx.optCost = {
        trigger: cm[1] ? cm[1].toLowerCase().replace(/^this /,"")
                              .replace(/^enters or leaves the arena$/,"entersLeaves")
                              .replace(/^you play an aura$/,"playAura") : "play",
        kind: cm[2].toLowerCase(),
        zone: zone || (cm[2].toLowerCase() === "discard" ? "hand" : "grave"),
        filter: filter2,
        ops: [],
        /* DATA THE ANSWER APPLIES TO THE CARD THAT MOVED. */
        banStamp: Object.assign({playThisTurn: true},
          _bp ? {pow: +_bp[1]}
              : {costOff: /^\d+$/.test(_bc[1]) ? +_bc[1] : (_bc[1].match(/\{r\}/g)||[]).length})
      };
      if(fx.optCost.zone === "graveyard") fx.optCost.zone = "grave";
      handled.add(i); handled.add(i+1);
      continue;
    }
    const rr = classifyClause(rider.replace(/^if you do,?\s*/i, ""));
    if(!rr || !rr.ops || !rr.ops.length) continue;   /* unreadable payload — same */
    fx.optCost = {
      /* ONE PRINTED PHRASE NAMING TWO EVENTS. "When this enters or leaves
         the arena" is a single clause and two schedules, so it maps to one
         trigger name that BOTH queue sites answer to — `execute` when the
         aura reaches the arena, `sweepArena` when its own printed clock
         takes it away again. */
      trigger: cm[1] ? cm[1].toLowerCase().replace(/^this /,"")
                            .replace(/^enters or leaves the arena$/,"entersLeaves")
                            .replace(/^you play an aura$/,"playAura") : "play",
      kind: cm[2].toLowerCase(),
      /* the printed zone if it says one; otherwise the natural home of the
         cost — you discard from hand, you banish from the graveyard */
      zone: zone || (cm[2].toLowerCase() === "discard" ? "hand" : "grave"),
      /* where the paid card LANDS. A banish goes to the banished zone; a
         discard and a destroy both reach the graveyard. */
      filter,
      ops: rr.ops
    };
    if(fx.optCost.zone === "graveyard") fx.optCost.zone = "grave";
    handled.add(i); handled.add(i+1);
    break;                                       /* one optional cost per card in the pool */
  }
  /* ---- AN OPTIONAL ADDITIONAL COST THAT BANISHES FROM THE GRAVEYARD (v6.43)
     "As an additional cost to play this, you may banish a card with 1{p}
      from your graveyard. If you do, this gets +1{p} and go again."
      — LOOKING FOR A SCRAP (staged)

     NOT `optCost`, whose offer is a queued prompt: those drain after the
     card has resolved, and a COST is settled before it (CLAUDE.md: "a COST
     is a `pending` settled before the card resolves"). So it is a whole-card
     field, `fx.banCost`, asked as judge's `bancost` pending / the trainer's
     `bancostpick` sheet (`banCostOffer` is the one reader of the question),
     and paid at the top of `effects.executeInner`. "You may" is the whole
     difference from a mandatory cost: declining is an answer.

     THE RIDER IS "THIS", the card being played (not the banished card,
     which is v3.92's "it"), so it is read by `classifyClause` and each op
     becomes a `fx.conds` entry gated on `banCostPaid`, which the condition
     loop answers off THIS play's payment and nothing else.

     THE SUBJECT IS PINNED OR THE CARD STAYS UNCLAIMED. "A card with N{p}" is
     the printed power, exactly (a card with no printed power has none);
     anything else goes through `optFilter`, which refuses a bare "card". */
  if(!fx.optCost){
    for(let i = 0; i < clauses.length - 1; i++){
      const bm = levelIdiom(clean(clauses[i]).toLowerCase().replace(/\.$/, ""))
        .match(/^as an additional cost to play this, you may banish (.+) from your graveyard$/);
      if(!bm) continue;
      const rider = clauses[i+1];
      if(!/^if you do\b/i.test(rider)) continue;
      const pw = bm[1].match(/^(?:a|an|one) card with (\d+)\{p\}$/);
      const filter = pw ? {powerGe: +pw[1], powerLe: +pw[1]} : optFilter(bm[1]);
      if(!filter) continue;                          /* unreadable subject */
      const rr = classifyClause(rider.replace(/^if you do,?\s*/i, ""));
      if(!rr || !rr.ops || !rr.ops.length || rr.cond) continue; /* unreadable rider */
      if(rr.ops.some(o => o[0] === "noop")) continue;
      fx.banCost = {zone: "grave", filter};
      rr.ops.forEach(op => fx.conds.push({cond: "banCostPaid", op, instead: false, atkHero: false}));
      handled.add(i); handled.add(i+1);
      break;
    }
  }
  /* PAY-COST RIDER (Brothers in Arms): "When this defends, you may pay
     {r}. If you do, it gets +2{d}." Same two-clause pairing as optCost
     just above — paired here where the whole card is visible, never in
     classifyClause, which sees one clause at a time — but the verb is PAY,
     a resource cost, not a card leaving a zone, so it needs its own field
     rather than overloading optCost's zone/filter shape. Generalized on
     `trigger` the same way optCost is, even though "defends" is the only
     one wired today — see execute()/takeIt() for where each trigger is
     actually consumed. */
  for(let i = 0; i < clauses.length - 1; i++){
    if(handled.has(i) || handled.has(i+1)) continue;
    const rider = clauses[i+1];
    if(!/^if you do\b/i.test(rider)) continue;
    /* "YOU MAY {t} THIS AND PAY {r}" — Magmatic Carapace (v3.33). The tap
       is part of the cost, not decoration: a tapped permanent does not
       untap until its controller's untap step (CR 4.4.3d), which is what
       makes this once per turn without the card printing "Once per Turn".
       Reading only the {r} would make it repeatable and strictly stronger
       than printed — the same shape as Scorpio vs the Sledge (v2.42). */
    /* ---- THE THIRD COST VERB: DESTROY THIS (v3.93) -----------------
       "Whenever you discard a random card with 6 or more {p}, YOU MAY
        DESTROY THIS. If you do, gain 1 action point."   — BEATEN TRACKERS
       "When a weapon attack you control hits, YOU MAY DESTROY THIS. If
        you do, the attack gets go again."          — REFRACTION BOLTERS

       Exactly two pool records print it, and both are Legs equipment
       watching an event that happens somewhere else — so the piece is a
       WATCHER, never the resolving card (v3.33's Magmatic Carapace,
       v3.72's Crow's Nest).

       IT IS `payCost`'s SHAPE WITH A DIFFERENT PRICE, not new machinery
       (v3.58): a trigger, an optional cost, and a rider that resolves
       only if the cost was paid. What changes is the verb, so the cost is
       0 resources and `destroySelf` says what is actually spent.

       THE TRIGGER VOCABULARY IS CLOSED. An unknown one refuses the whole
       clause and leaves the card unclaimed — the alternative is a piece
       destroyed by an event nobody built, which is the never-parse-ahead-
       of-wiring rule at its most literal, since the cost here DESTROYS
       the player's equipment.

       AND THE THRESHOLD IS THE CARD'S OWN NUMBER. Beaten Trackers prints
       6 and is the pool's only card of the shape, so a hardcoded 6 is
       indistinguishable from a read one against every pool fixture — the
       inline reader this replaces did exactly that, matching `\d+` in its
       regex and then testing `pow6`, a literal. A synthetic printing 8 is
       what sees it (v3.32, tenth outing). */
    const dm = clauses[i].match(/^when(?:ever)? (.+?), you may destroy this$/i);
    if(dm){
      const trig = payTrigger(dm[1]);
      /* AN EVENT `offerPayCost` DOES NOT FIRE CANNOT CARRY THIS COST
         (v4.52) — see `OFFER_TRIGGERS`. Unknown, or known and fired
         somewhere that drops the destroy: either way the card is left
         unclaimed rather than destroyed for free. */
      if(!trig || OFFER_TRIGGERS.indexOf(trig.trigger) < 0) continue;
      const rr2 = classifyClause(rider.replace(/^if you do,?\s*/i, ""));
      /* AN UNREADABLE PAYLOAD REFUSES (v2.29) — AND SO DOES A `noop` ONE.
         `classifyClause` answers `{status:"noop", ops:[["noop", …]]}` for
         a keyword it reads and deliberately does nothing about, so
         `ops.length` is 1 and the length test alone lets it through: the
         piece is DESTROYED for a reward nothing delivers. That is v2.04's
         free-ability rule read from the other end — a cost with no reward
         — and it matters most on this verb, where the price is a
         permanent rather than resources.

         Measured over the pool: NO record's optCost or payCost rider is
         nothing but noops, so this is a guard for a shape only a
         synthetic can reach, and the drill for it uses one. A fixture
         whose rider `classifyClause` answers NULL for never reaches the
         status test at all — third time that flaw has cost a drill. */
      if(!rr2 || rr2.status !== "run" || !rr2.ops || !rr2.ops.length) continue;
      fx.payCost = Object.assign({cost: 0, taps: false, destroySelf: true, ops: rr2.ops}, trig);
      handled.add(i); handled.add(i+1);
      break;
    }
    /* THE TRIGGER IS `payTrigger`'s ANSWER (v4.52). This used to spell its
       own four-phrase alternation here and munge the capture into a name,
       which is the same question `destroyTrigger` was already answering
       one cost verb over — see that function's header. An unknown event
       leaves the card unclaimed, exactly as it does for the destroy cost:
       a rider that fires on an event nobody built is a payload with no
       schedule, which is the one shape `failstates.js` cannot reach. */
    const cm = clauses[i].match(/^(?:when(?:ever)? (.+?),\s*)?you may (\{t\} this and )?pay ((?:\{r\})+|\d+)$/i);
    if(!cm) continue;
    const trigP = cm[1] ? payTrigger(cm[1]) : {trigger: "play"};
    if(!trigP) continue;                         /* unknown event — leave the card unclaimed */
    /* "IF YOU DO, DESTROY THIS AND …" — THE PRINTED DRAWBACK (v4.52).
       `classifyClause("destroy this and gain 1 action point")` answers
       `[["ap",1]]` — the payload with the destroy SILENTLY DROPPED — so
       read whole this is an unbounded, repeatable free action point off a
       permanent that never leaves. That is v4.37's Mark of the Huntsman
       verbatim and v4.25's Boom Grenade one joiner over, and it was
       LATENT here for exactly as long as the trigger refused: building
       the trigger is what makes the payload path reachable, which is
       v3.72's rule (when you build a SOURCE, ask what it just exposed).

       IT RIDES AS A FLAG, NOT AS AN OP — `hitWatch.selfDestroy`'s shape
       (v4.37) — because the destroy happens IF THE COST IS PAID and the
       one body that already knows that is the answer, not `runOps`.

       AND IT IS OPT-IN (v3.58), set only when the card prints it, so the
       drills that `deepEqual` a whole `payCost` keep their shape. */
    let tail = rider.replace(/^if you do,?\s*/i, "").trim(), selfDestroy = false;
    const sd1 = tail.match(/^destroy this and (.+?)\.?$/i);
    if(sd1){ selfDestroy = true; tail = sd1[1].trim(); }
    /* AN UNREADABLE PAYLOAD REFUSES — AND SO DOES A `noop` ONE (v4.52).
       This branch tested only `ops.length`, which is the exact hole
       v3.93's header describes and guards against in the destroy branch
       twenty lines up: `classifyClause` answers
       `{status:"noop", ops:[["noop", …]]}` for a keyword it reads and
       deliberately does nothing about, so the length is 1 and a length
       test alone lets it through — the cost is charged for a reward
       nothing delivers, which is v2.04's free-ability rule read from the
       other end. v4.21's rule: fix the family, not the member in front
       of you.

       IT MATTERS MORE NOW THAN IT DID, because a `payCost` can carry a
       printed DESTROY as of this version, so the price a noop payload
       would charge is a permanent as well as the resources.

       Measured over the pinned pool: NO record's payCost rider is
       nothing but noops, so this refuses nothing that exists and the
       drill for it uses a synthetic (v3.73). */
    const rr = classifyClause(tail);
    if(!rr || rr.status !== "run" || !rr.ops || !rr.ops.length) continue;
    const cost = /^\d+$/.test(cm[3]) ? +cm[3] : (cm[3].match(/\{r\}/g)||[]).length;
    fx.payCost = Object.assign({cost, taps: !!cm[2], ops: rr.ops}, trigP);
    if(selfDestroy) fx.payCost.selfDestroy = true;
    handled.add(i); handled.add(i+1);
    break;                                       /* one pay-cost rider per card in the pool */
  }

  /* ---- THE SAME COST IN ONE SENTENCE (v4.37) -------------------------

     > "When this hits a hero, YOU MAY CHOOSE TO DESTROY THIS AND mark
     >  them."                              — MARK OF THE HUNTSMAN x2

     THE LOOP ABOVE NEEDS TWO CLAUSES — a cost sentence and an "If you
     do" rider — and this card prints one, joined by AND. So the loose
     `mark` matcher claimed the whole payload and answered `[["mark",1]]`:
     the printed DESTROY silently dropped and the printed "you may"
     unrefusable. Driven, the dagger hit for 1, marked the opponent and
     stayed in the gear zone with no sheet offered.

     v4.25's SPLIT, ONE JOINER OVER. Boom Grenade prints "destroy this and
     deal 4 damage to them" and that version records why the tail must not
     be read whole: `classifyClause` answers the payload with the drawback
     gone. This is the same sentence with a "you may" in front of it, so
     it is the same split plus an OFFER — and v3.60's rule is the reason
     it is here rather than in a second reader: A FIXED WORDING IS NOT A
     FIXED SHAPE, so when you anchor a rule to stop a loose one stealing a
     clause, ask which other printed wordings of that shape it still
     reaches.

     BOTH DIRECTIONS ARE WRONG AND ONLY ONE IS VISIBLE. Taking the mark
     without the destroy is STRONGER than printed, which is what steals
     games; being unable to decline is WEAKER, which the one-sided sweep
     is built not to see (v4.33's charge, one cost over). The card read
     `tier: full` throughout, because the clause WAS consumed.

     "CHOOSE TO" IS AN OPTIONAL MIDDLE, NOT A SECOND READER (v3.79).
     Measured over 797 records: one card prints "you may choose to destroy
     this and", none prints the phrase without "choose to", so the
     alternation moves nothing today and is right the day upstream levels
     it — v3.36's rule, where the database prints both wordings at once.

     AN UNREADABLE PAYLOAD REFUSES, AND SO DOES A `noop` ONE, for the
     reason the loop above states: a cost with no reward is v2.04's
     free-ability rule read from the other end, and it matters most on
     this verb, where the price is a permanent rather than resources. */
  if(!fx.payCost) for(let i = 0; i < clauses.length; i++){
    if(handled.has(i)) continue;
    const dm1 = clauses[i].match(/^when(?:ever)? (.+?), you may (?:choose to )?destroy this and (.+?)\.?$/i);
    if(!dm1) continue;
    const trig1 = payTrigger(dm1[1]);
    if(!trig1 || OFFER_TRIGGERS.indexOf(trig1.trigger) < 0) continue;   /* see OFFER_TRIGGERS */
    const rr1 = classifyClause(dm1[2].trim());
    if(!rr1 || rr1.status !== "run" || !rr1.ops || !rr1.ops.length) continue;
    /* "MAY CHOOSE TO" MAKES THE DESTROY PART OF THE EFFECT, NOT ITS PRICE
       (RULING-B, ship/rules-qa). CR 1.8.3b (verbatim, rules.fabtcg.com):
       "If the optional effects are phrased with "may choose to" then the
       player may choose to generate the effects regardless of their
       outcome." Its own example is this card: "Mark of the Huntsman has the
       text "When this hits a hero, you may choose to destroy this and mark
       them." Even if Mark of the Huntsman cannot be destroyed or the hero is
       already marked, the player may choose to generate the optional
       effects, in which case Mark of the Huntsman will be destroyed (if
       able) and the hero will be marked (if able)." `chooseTo` carries it to
       `payCostSpec` (`destroyEffect`): a piece already gone does not lapse
       the offer. Without "choose to", the v5.17 lapse stands. */
    fx.payCost = Object.assign({cost: 0, taps: false, destroySelf: true, ops: rr1.ops},
      /\byou may choose to destroy\b/i.test(clauses[i]) ? {chooseTo: true} : {}, trig1);
    handled.add(i);
    break;                                     /* one pay-cost rider per card in the pool */
  }

  /* ---- A MANDATORY WATCHER ON SOMEBODY ELSE'S HIT (v4.25) -----------

     > "When a Mechanologist attack action card you control hits a hero,
     >  destroy this and deal 4 damage to them."   — BOOM GRENADE ×3

     THE POOL PRINTS FOUR THIRD-PERSON ON-HIT SUBJECTS (v4.24's census)
     and this is the one with no route. Arakni's dagger drain is a hero
     passive, Refraction Bolters' is an OPTIONAL cost read by `payCost`
     above — so it is claimed before this loop ever sees it, and the
     `you may` wording refuses here anyway — and Nasreth's payload has no
     reader. This is the mandatory one.

     v4.24 MADE THE CLAUSE REFUSE rather than be filed as the item's own
     `onHitHero`, which is a list read only from `pend` — something an
     ITEM never opens. That refusal was the honest report and this is the
     route that discharges it (v3.47: a recorded refusal is a debt).

     THE SUBJECT GOES THROUGH `attackQual` LIKE ANY OTHER (v3.31), so
     this rule invents no qualifier vocabulary: "MECHANOLOGIST attack
     ACTION CARD" is a leading class group plus the `aac` tail, and the
     same object answers at the fire site through `qualMatches`. An
     unreadable restriction REFUSES — `false` means "a limit I cannot
     read", and a watcher with no qualifier fires off every attack in the
     game (v3.87, v3.43).

     AND THE PRINTED DESTROY IS KEPT. `classifyClause("destroy this and
     deal 4 damage to them")` answers `[["dmg",4]]` — the payload with
     the drawback silently dropped — so reading the tail whole would file
     an unbounded repeatable 4 damage. It is split off here and carried
     as `selfDestroy`, the same way `ctrTick` splits its counter removal
     from its payload.

     "TO THEM" IS THE HERO THAT WAS HIT, which is what `dmg` already
     means at the fire site: `linkPayload`'s actor is the attacker, so it
     lands on the defender. */
  for(let ci = 0; ci < clauses.length; ci++){
    if(handled.has(ci)) continue;
    const m = clauses[ci].match(/^when (?:a|an) ([^.,]*?)\battack\b([^.,]*?) you control hits( a hero)?, (.+?)\.?$/i);
    if(!m) continue;
    /* `false` MEANS "A RESTRICTION I CANNOT READ" AND `null` MEANS
       "NOTHING RESTRICTS THIS" — collapsing the two is the bug v3.31 and
       v3.87 both name. A `false` reaching `qualMatches` would answer TRUE
       for every card (it tests a falsy qualifier as unqualified), so an
       unreadable subject must refuse the whole clause; a genuinely bare
       "when an attack you control hits" is the faithful unqualified
       reading and fires on any attack, which is what the words say.
       Measured: no pool record prints the bare form, so the second half
       is LATENT and drilled with a synthetic (v3.73). */
    const q = attackQual(m[1], m[2]);
    if(q === false) continue;
    let tail = m[4].trim(), selfDestroy = false;
    const dm = tail.match(/^destroy (?:this|it),? and (.+)$/i);
    if(dm){ selfDestroy = true; tail = dm[1].trim(); }
    const pay = classifyClause(tail);
    /* A `run` NEVER CARRIES A NOOP OP, so a `some(noop)` test beside this
       one is dead rules code that reads like a rule (v3.67, v3.77, v4.05,
       v4.11). The premise is a DRILL rather than a claim — `test/agentcost
       .test.js` drives every distinct pool clause and asserts the three
       answer shapes — so a reader that starts mixing them fails there
       first. `status !== "run"` is the live half: `classifyClause("dominate")`
       answers `noop`, and a watcher built on it would print the noop's
       reason into the feed on every hit. */
    if(!pay || pay.status !== "run" || !pay.ops.length) continue;
    fx.hitWatch = {q, heroOnly: !!m[3], selfDestroy, ops: pay.ops};
    handled.add(ci);
    break;                                 /* one such watcher per card in the pool */
  }

  /* Does this card print a MODAL choice? Asked once, off the whole text,
     because a single mode line cannot tell you it is one of several. */
  const modal = /\bchoose \d/i.test(clean(card.tx||"").toLowerCase());
  /* Does this clause carry a quoted granted ability the reader dropped?
     Asked of the SAME matcher `quotedOnHit` uses — see the note below and
     at that function. Hoisted above the loop because BOTH exits need it:
     a clause consumed by a dedicated reader (`handled`) took an early
     return that pushed `run` without ever asking, which is how Avast Ye!
     kept reporting `full` after the other three were fixed. */
  /* ---- A HERO TAP AS AN OPTIONAL COST (v3.91) ----------------------
     "Deal 5 arcane damage to any target. If this deals damage, you may
      {t} your hero. If you do, create a Ponder token."
                                                   — TURN TO MINDFIRE

     THE POOL'S ONLY ONE, measured — so it is a NAMED shape rather than a
     widening of `optCost`, which is the never-parse-ahead-of-wiring rule.

     BOTH HALVES ALREADY EXISTED AND NEITHER WAS ASKED. `_dmgWay` has
     recorded "did this resolution deal damage" since v3.62 (and it is
     recorded INSIDE `arcaneHit`'s `left > 0` branch, so CR 7.5.5's
     "prevented is not dealt" governs it without being restated), and
     `heroTapped` has been the hero's own tap state since v3.48. v3.47's
     rule: when you build a mechanic, sweep the refusals that were waiting
     on it.

     A HERO TAP IS NOT A PERMANENT'S TAP. `weaponUsed[uid]` is a per-turn
     ALLOWANCE lifted at every turn boundary; `heroTapped` is a STATE only
     the controller's own untap step lifts (CR 4.4.3d). They coincide for
     a hero using its own ability and come apart the moment an opponent
     taps you — v3.48 states this, and using the wrong one here would make
     the cost payable again on the opponent's turn. */
  for(let ci = 0; ci < clauses.length - 1; ci++){
    if(handled.has(ci) || handled.has(ci+1)) continue;
    if(!/^if this deals damage, you may \{t\} your hero$/i.test(clauses[ci].trim().replace(/\.$/, ""))) continue;
    const tr = clauses[ci+1].match(/^if you do,?\s*(.+?)\.?$/i);
    if(!tr) continue;
    const rr3 = classifyClause(tr[1]);
    /* AN UNREADABLE PAYLOAD REFUSES THE WHOLE CLAUSE (v2.29) — a cost
       with no reward is the free-ability bug v2.04 fixed, inverted. */
    if(!rr3 || rr3.status !== "run" || !rr3.ops || !rr3.ops.length) continue;
    fx.tapCost = {when: "dealt", ops: rr3.ops};
    handled.add(ci); handled.add(ci+1);
    break;
  }

  /* ---- A MODAL OPTIONAL COST, AND "THAT CARD" (v3.90) --------------
     "When this attacks, you may discard a card OR destroy the top card of
      your deck. If THAT CARD has watery grave, this gets go again."
                                                        — JITTERY BONES
     "When this defends, … If that card has watery grave, this gets +2{d}."
                                                     — WASHED UP WAVE

     MEASURED: exactly TWO pool records print this, with the SAME cost,
     two different triggers and two different payloads — so one reader
     closes both, and one of them was among the four cards reading
     nothing at all.

     IT IS A MODE, NOT A FILTER. `fx.optCost` describes ONE cost with a
     zone and a filter, and `optFilter` cannot express "either of these
     two different things"; the printed shape is a CHOICE, which is what
     `prompts.js`'s `modal` variant is for. Reading it as a plain discard
     would silently delete a printed line of play — milling is the branch
     you take when your hand holds nothing with the keyword.

     "THAT CARD" IS THE ONE THE COST CONSUMED, on either branch, so the
     condition cannot be answered until the cost has been paid — which is
     why it rides on the spec rather than becoming a `fx.conds` entry that
     `execute`'s loop would answer FALSE before the ops ran (v3.60).

     THE KEYWORD IS READ off the printed line, never stored: a second card
     naming a different one reads correctly, and the pool prints only
     `watery grave` today.

     BOTH TRIGGERS ARE ALREADY WIRED — `attacks` in `execute` and
     `defends` in `afterDefenders` — so this needed no new queue site
     (v3.52's rule: before building anything, check whether it exists). */
  for(let ci = 0; ci < clauses.length - 1; ci++){
    if(handled.has(ci) || handled.has(ci+1)) continue;
    const mc = clauses[ci].match(
      /^when(?:ever)? this (attacks|defends|hits), you may discard a card or destroy the top card of your deck$/i);
    if(!mc) continue;
    const mr = clauses[ci+1].match(/^if that card has ([a-z' ]+?), (.+?)\.?$/i);
    if(!mr) continue;
    const rr2 = classifyClause(mr[2]);
    /* AN UNREADABLE PAYLOAD REFUSES THE WHOLE CLAUSE (v2.29). Half a
       cost is not a cheap approximation when the half that reads is the
       REWARD. */
    if(!rr2 || rr2.status !== "run" || !rr2.ops || !rr2.ops.length) continue;
    fx.millCost = {trigger: mc[1].toLowerCase(), kw: mr[1].trim().toLowerCase(), ops: rr2.ops};
    handled.add(ci); handled.add(ci+1);
    break;
  }

  /* ---- A DEFENDER SHRUNK FOR THE REST OF THE CHAIN (v3.89) ---------
     "Target card defending an Assassin attack gets -2{d} this combat
      chain."   — SHRED, and the pool's only defender debuff.

     THE AMOUNT IS READ, AND THE POOL ITSELF PROVES IT: Shred prints
     **-4 / -3 / -2** across its three pitches, so a hardcoded number is
     right for one printing and silently wrong for two. Every other time
     this rule has been needed the discriminator had to be synthetic
     (v3.32, v3.55, v3.74, v3.77, v3.81, v3.86, v3.88) — here the card
     does it on its own.

     THE GATE IS ABOUT THE ATTACK, not the defender: "defending an
     ASSASSIN attack" restricts which swing this may be played on, and
     `attackQual` is the one reader of that phrase — no new vocabulary,
     seventh member of the family.

     IT IS A WHOLE-CARD FIELD, NOT AN OP, for `optCost`'s reason: WHICH
     CARDS DEFEND is the caller's answer (v3.11, v3.24, v3.27) — the
     trainer holds them as `{k:"def"}` stack layers and judge on
     `blockH`/`blockG` — and `runOps` is handed neither. The queue site is
     `attackRx`, which is already the one body both boards call for a
     played attack reaction and is already given the wall. */
  for(let ci = 0; ci < clauses.length; ci++){
    /* TWO CAPTURES, BECAUSE THE PRINTED RESTRICTION CAN SIT ON EITHER
       SIDE OF THE WORD (v3.31) — "an ASSASSIN attack" is a leading class
       group and "an attack WITH STEALTH" is a tail. `attackQual` is the
       one reader of both, and without the tail the refusal below is DEAD
       CODE that reads like a rule (v3.67, v3.77). */
    const sh = clauses[ci].match(
      /^target card defending (?:an?\s+)?(.*?)attack\b(.*?) gets -(\d+)\{d\} this combat chain\.?$/i);
    if(!sh) continue;
    const q = attackQual(sh[1] || "", sh[2] || "");
    /* `false` is "a restriction I cannot read" and is NOT `null`
       ("nothing restricts this") — `qualMatches` answers TRUE for a falsy
       qualifier, so collapsing them lets the card be played on any swing
       in the game (v3.31). */
    if(q === false) continue;
    fx.defDebuff = {amt: +sh[3], q: q || null};
    handled.add(ci);
    break;
  }

  /* ---- EACH HERO PUTS THEIR TOP CARD IN THEIR ARSENAL (v3.88) ------
     Concoct Disorder, and it is the pool's only card of the shape:

       "When this attacks, EACH HERO puts the top card of THEIR deck
        face-down into THEIR arsenal. If 2 OR MORE cards are put into
        arsenals THIS WAY, this gets go again."

     A WHOLE-CARD READER, because the two sentences reach across the
     clause split: "this way" names the puts the FIRST sentence made, and
     the splitter breaks on the period. Same place and reason `optCost`
     pairs its halves and `arsCycle` reads Azalea's three.

     THE THRESHOLD IS THE CARD'S OWN NUMBER, never a literal — a second
     printing naming a different count reads correctly, and a hardcoded 2
     is right for this face and silently wrong for any other (v3.17,
     v3.32, v3.55).

     THE PUT IS FACE-DOWN, and that is READ rather than defaulted: the
     face of an arsenal put is the caller's answer (v3.69), and reading
     this as face UP would fire every arrow's put-face-up trigger for both
     seats — Azalea's whole deck, off an attack that never says so.

     IT IS ONE OP FOR BOTH SEATS, not two, because "2 or more cards are
     put THIS WAY" counts across them: two ops could not answer it without
     threading a total between them, which is state no op carries. */
  {
    const ci = clauses.findIndex(c =>
      /^when this attacks, each hero puts the top card of their deck face.?down into their arsenal$/i
        .test(levelIdiom(c.trim().replace(/\.$/, ""))));
    const wi = clauses.findIndex(c =>
      /^if (\d+) or more cards are put into arsenals this way, this gets go again\.?$/i
        .test(levelIdiom(c.trim())));
    if(ci >= 0 && wi >= 0 && !handled.has(ci) && !handled.has(wi)){
      const nm = levelIdiom(clauses[wi].trim())
        .match(/^if (\d+) or more cards are put into arsenals this way/i);
      fx.ops.push(["eachArsPut"]);
      fx.conds.push({cond: "way:arsPut" + (+nm[1]), op: ["ga"], instead: false, atkHero: false});
      handled.add(ci); handled.add(wi);
    }
  }

  const ladderBad = new Set();
  /* ---- AN ESCALATING LADDER IS N GATES, NOT ONE (v4.19) ------------
     ENFLAME THE FIREBRAND prints three thresholds in one sentence:

       "When this attacks, if you control 2 OR MORE Draconic chain links,
        this gets GO AGAIN, 3 OR MORE, your attacks are Draconic this
        combat chain, 4 OR MORE, this gets +2{p}."

     `classifyClause` splits an if/when clause on the FIRST comma and
     recurses into the gate, so the head gate was read and then the loose
     pump matcher below claimed the rest of the sentence — finding the
     LAST payload and attaching it to the FIRST gate. Measured, the parse
     was one entry: `{cond: "drac2", op: ["self", 2]}`.

     WRONG IN BOTH DIRECTIONS AT ONCE, on a card in FAI's own deck:
     +2{p} arrived at TWO links where the card grants it at four
     (STRONGER than printed, the direction that steals games), the go
     again it prints at two was never granted at all (CR 5.3.5, WEAKER),
     and the middle rung was dropped entirely.

     AND NO TOOL HERE COULD SEE IT. The clause is consumed, so coverage
     read the card `tier: full`; and `COND-BYPASSED` needs an
     unconditional TWIN to compare a gate against, so a payload
     SUBSTITUTED onto the wrong gate leaves nothing to compare — v3.57's
     lesson, about a threshold instead of a dispatcher.

     EVERY RUNG GOES BACK THROUGH `classifyClause`, so this invents no
     gate vocabulary and no payload vocabulary: the continuation carries
     only a NUMBER, so each rung is rebuilt as the head's own printed
     condition with that number substituted, and read by the reader that
     already answers the head. `drac2`/`drac3`/`drac4` all fall out of the
     one emitter, and the evaluator reads its threshold from the
     condition's NAME (v3.88), so nothing downstream needed telling.

     AN UNREADABLE RUNG REFUSES THE WHOLE CLAUSE (v2.29). Claiming the
     rungs that read and dropping one is the half-claim this file names
     on nearly every page — and it is exactly what the old behaviour did.

     MEASURED BEFORE BUILDING: across all 797 records, ONE prints an
     escalating ladder and ONE prints the standing Draconic grant its
     middle rung needs. Both are this card. */
  {
    for(let ci = 0; ci < clauses.length; ci++){
      if(handled.has(ci)) continue;
      const lc = levelIdiom(clauses[ci].toLowerCase().trim()).replace(/\.$/, "");
      const hm = lc.match(/^(?:when this attacks, )?if ([^,]+), (.+)$/);
      if(!hm) continue;
      const head = hm[1], tail = hm[2];
      /* THE LADDER MARKER IS A BARE THRESHOLD IN THE TAIL. A clause with
         no ", N or more," continuation is an ordinary conditional and is
         left entirely alone — the whole pool but this one card. */
      if(!/,\s*\d+ or more,/.test(tail)) continue;
      if(!/\b\d+\b/.test(head)) continue;
      const parts = tail.split(/,\s*(\d+) or more,\s*/);
      const rungs = [[head, parts[0]]];
      for(let k = 1; k < parts.length; k += 2)
        rungs.push([head.replace(/\b\d+\b/, parts[k]), parts[k + 1]]);
      const got = [];
      let ok = rungs.length > 1;
      for(const [cnd, pay] of rungs){
        const r = pay == null ? null : classifyClause("if " + cnd + ", " + pay);
        if(!r || r.status !== "run" || !r.cond || !(r.ops || []).length){ ok = false; break; }
        for(const op of r.ops) got.push({cond: r.cond, op, instead: !!r.instead, atkHero: !!r.atkHero});
      }
      /* A REFUSED LADDER MUST NOT FALL BACK — that fallback IS the bug.
         `classifyClause` reads the head gate and lets the loose pump
         matcher below claim the rest of the sentence, so a ladder this
         pre-pass declines is read as ONE gate carrying the LAST rung's
         payload. Driven against a synthetic whose middle rung has no
         reader, that is exactly what came back: `{drac2, ["self",2]}`,
         reported `run`. So the clause is marked UNREADABLE instead —
         weaker than printed and VISIBLE in the audit, which is the
         direction v2.29 chose for every unreadable payload. */
      if(!ok){ ladderBad.add(ci); continue; }
      fx.conds = [...(fx.conds || []), ...got];
      handled.add(ci);
    }
  }

  /* ---- TWO "IT"S, ONE ANCHOR (v4.12) -------------------------------
     Flying High prints TWO sentences about ONE card:

       "Your next attack this turn gets go again. If it's RED, it gets
        +1{p}."                                   — and yellow, and blue

     `classifyClause` sees one clause at a time, so it cannot know what
     "it" is — and the pool prints the identical rider about a DIFFERENT
     "it": Saltwater Swell's "reveal the top card of your deck. If it's
     blue, pitch it", where "it" is the REVEALED card. That is the whole
     reason a colour condition existed at all, and it claimed Flying
     High's rider too: measured, `revBlue` had exactly ONE claimant in the
     pool and it was the wrong card, so it is RETIRED — see the note
     beside its old home in `classifyClause`.

     THE BLUE PRINTING THEREFORE READ `tier: full` AND DID NOTHING TWICE
     OVER — the condition asks `n.revealed.pitch === 3` on a card that
     reveals nothing, and the payload `["self", 1]` pumps Flying High
     itself, a Generic NON-ATTACK with no printed power. Red and yellow
     were honestly `skip`. v2.33's Bull's Eye Bracers trap (sixth outing:
     "it" is the card the head sentence named, never the source) wearing
     v3.58's disguise (a tier that claims a card is read while nothing
     happens).

     THE DISCRIMINATOR IS THE HEAD CLAUSE, so this is a whole-card
     pre-pass: a head that grants the next attack go again says "it" is
     that attack; a head that REVEALS says it is the revealed card, and
     Saltwater Swell is pinned unmoved.

     IT IS A CONDITION, NOT A RESTRICTION (v3.30, one grant over). A
     qualified `buffQ` WAITS for a card its qualifier matches (v2.30) —
     correct for "your next ARROW attack", and stronger than printed
     here: the printed line names YOUR NEXT ATTACK, and a red one takes
     the go again and ends the sentence. `once` says the grant is spent by
     that attack whether or not the colour matched. It is OPT-IN (v3.58),
     so every existing `buffQ` entry keeps its shape.

     ONLY THE RIDER IS MARKED HANDLED. The head already reads correctly
     as a bare `gaNext`, and claiming it here would mean re-emitting an op
     this file already knows how to build — a second reader of one clause,
     which is the defect being fixed. */
  {
    const hi = clauses.findIndex(c =>
      /^your next attack this turn gets go again\.?$/i.test(levelIdiom(c.trim())));
    if(hi >= 0 && !handled.has(hi)){
      for(let ri = 0; ri < clauses.length; ri++){
        if(ri === hi || handled.has(ri)) continue;
        const rm = levelIdiom(clauses[ri].toLowerCase().trim())
          .match(/^if it is (red|yellow|blue), it (?:gets|gains) \+(\d+)\{p\}\.?$/);
        if(!rm) continue;
        /* THE AMOUNT IS THE CARD'S OWN NUMBER (v3.17, v3.32, v3.55) — all
           three printings say 1 today, so no pool fixture can tell a read
           number from a hardcoded one and the drill is synthetic (v3.73). */
        fx.ops.push(["buffNext", +rm[2], {pitch: COLOR_PITCH[rm[1]]}, null, true]);
        handled.add(ri);
        break;
      }
    }
  }

  /* ---- "THEY" IS THE HERO THE PREVENTION TARGETED (v4.36) -----------
     Oasis Respite prints TWO sentences about ONE hero:

       "Prevent the next 4 damage that would be dealt to TARGET HERO this
        turn by a source of your choice. If THEY have less {h} than each
        other hero, THEY may gain 1{h}."

     The second sentence has read NOTHING since the card was dealt — three
     records, in Dorinthea's, Enigma's and Lyath's lists — and it cannot be
     fixed at clause level, because in `classifyClause` "they" means the
     OPPONENT everywhere else it appears: "they discard a card" is
     `foeDiscard` and "they lose N{h}" is damage to the foe. Read there,
     this line would give the opponent a life gain for being behind, which
     is the card exactly backwards.

     SO THE HEAD IS THE DISCRIMINATOR and this is a whole-card pre-pass —
     v2.33's Bull's Eye Bracers trap for the seventh time ("it"/"they" is
     the object the head sentence named, never the source), and the same
     shape v4.12's fold one block up uses for two different "it"s.

     `lifeLt` ALREADY EXISTS AND IS ALREADY EVALUATED (`act(n).hp <
     foe(n).hp`), so no condition vocabulary is invented — what was missing
     is that the printed subject is different: the anchor beside it spells
     "YOU have less {h} than an opposing hero".

     "EACH OTHER HERO" IS THE OPPONENT because there are two seats. Stated
     rather than derived; a third seat would need the comparison widened
     rather than this reading corrected.

     THE AMOUNT IS READ, and no pool fixture can prove it: all three
     printings say 1 while the prevention above says 4 / 3 / 2, so a
     hardcoded 1 is silent against every real card and the drill is
     synthetic (v3.32, twelfth outing).

     AND THE "MAY" IS TAKEN. Gaining 1{h} while BEHIND on life is strictly
     dominated-positive — there is nothing to weigh — which is the same
     argument v4.23 makes for the reprieve. `lifeLock` (Reaping Blade)
     cannot conflict with it either: that fizzles a gain only when you are
     AHEAD, and this gate says you are not.

     WHAT IS NOT READ IS RECORDED. The head drops two printed restrictions
     — "to TARGET hero" and "by a SOURCE of your choice" — and both are in
     `tools/approx.js` as `prevention-target-and-source` with a driven
     probe, because the fairness sweep's RESTRICTION-DROPPED checks are all
     about attack buffs and cannot see this family at all. */
  {
    const hi = clauses.findIndex(c =>
      /^prevent the next \d+ damage that would be dealt to target hero this turn/i
        .test(levelIdiom(c.trim())));
    if(hi >= 0 && !handled.has(hi)){
      for(let ri = 0; ri < clauses.length; ri++){
        if(ri === hi || handled.has(ri)) continue;
        const rm = levelIdiom(clauses[ri].toLowerCase().trim())
          .match(/^if they have less \{h\} than each other hero, they may gain (\d+)\s*\{h\}\.?$/);
        if(!rm) continue;
        fx.conds.push({cond: "lifeLt", op: ["life", +rm[1]], instead: false, atkHero: false});
        handled.add(ri);
        break;
      }
    }
  }

  /* ---- A TIE THAT COUNTS AS A LEAD, ONE WAY ONLY (v4.51) ------------
     LINE CROSSERS, Lyath's Arms piece, and the pool's only record of the
     shape:

       "If you have the same {h} as a hero, it also counts as YOU HAVING
        MORE {h} than them, and THEM HAVING LESS {h} than you."

     It is not a trigger and not a payload — it changes how a COMPARISON
     reads, for as long as the piece is worn. So it is a property of the
     PERMANENT, derived off the printed line wherever the piece is, which
     is `wardValue`'s shape (v4.34) and `runeCount`'s before it: a static
     banked as a side field at the deal would outlive the piece, and a
     gear piece never resolves anyway so it has no play moment to bank at.

     THE ASYMMETRY IS THE CARD, AND READING IT AS "A TIE COUNTS AS BOTH"
     WOULD BE TWO PRINTED SENTENCES COLLAPSED INTO ONE. Its controller
     counts as AHEAD; its controller's OPPONENT counts as BEHIND. Nothing
     makes the controller count as behind, and nothing makes the opponent
     count as ahead, so the two halves are read separately and each names
     whose comparison it moves. A synthetic piece printing only the first
     half is what proves that (v3.73), because the one real record prints
     both and no pool fixture can tell a read pair from a hardcoded one.

     AND ONE HALF HELPS THE OPPONENT, WHICH IS WHY IT IS READ RATHER THAN
     DROPPED. "Them having less {h} than you" is what turns on Fyendal's
     Fighting Spirit, Scar for a Scar and Wounded Bull — five decks' worth
     of life-behind cards, none of them Lyath's. Reading only the upside is
     the direction that steals games; reading neither is what shipped, and
     it is wrong in BOTH directions at once (Lyath loses Mocking Blow's boo
     on a tie, the opponent loses their behind-clauses), which is exactly
     why neither the coverage audit nor the one-sided sweep could see it.

     MEASURED over the pinned pool: FIVE conditions across five cards read
     a life comparison — `lifeGt` (Mocking Blow) and `lifeLt` (Fyendal's,
     Scar for a Scar, Wounded Bull, Oasis Respite) — plus Reaping Blade's
     `lifeLock`, and `effects.js` holds every one of the three sites that
     compares the two heroes' life. Lyath decks Line Crossers, Mocking
     Blow AND Oasis Respite, so all of it is reachable in one list.

     IT IS MATCHED ON THE LEVELLED CLAUSE (v3.36) — a whole-card scan sees
     `fx.clauses` RAW, so `SYNONYMS` has not reached it — and AN
     UNREADABLE TAIL REFUSES (v2.29): a clause whose head matches and
     whose halves do not is left `skip` rather than filed with a grant
     nobody read. */
  {
    /* BOTH WORDINGS (the Line Crossers re-pin, 2026-11-10). Upstream reworded "as a hero" to
       "as ANOTHER hero"; the meaning is the same — a hero cannot tie its own life total — so
       the reword is a clarification, and a later database edit could flip it back. */
    const HEAD = /^if you have the same \{h\} as (?:a|another) hero, it also counts as (.+?)\.?$/;
    for(let ri = 0; ri < clauses.length; ri++){
      if(handled.has(ri)) continue;
      const m = levelIdiom(clauses[ri].toLowerCase().trim()).match(HEAD);
      if(!m) continue;
      const tail = m[1];
      const ahead  = /\byou having more \{h\} than them\b/.test(tail);
      const behind = /\bthem having less \{h\} than you\b/.test(tail);
      if(!ahead && !behind) continue;          /* v2.29 — refuse, do not guess */
      fx.lifeTie = {ahead, behind};
      handled.add(ri);
      break;
    }
  }

  /* ---- THE TARGETED JAB, READ WHOLE (v4.38) -------------------------
     See `JAB_HEAD` above for the card and for why the head refuses at
     clause level. The three sentences are folded here because the second
     and third both name the object the FIRST one targeted.

     ONLY THE RIDERS ARE MARKED HANDLED. The head is credited by the
     attack-reaction block at the tail of this function, which is
     CONDITIONAL on `parseHeroPower` answering (v3.63) — so an ability
     whose line that reader refuses reports `part` and never `full`, which
     is the under-report that keeps a card with no route honest.

     THE WHOLE PRINTED SHAPE, OR NOTHING (v2.29). Claiming the head and
     dropping the destroy would file an unbounded repeatable jab, which is
     v4.25's rule one card over; claiming the destroy without the fiction
     drops the only reason the card exists. A subject `optFilter` cannot
     pin refuses outright (v3.53). */
  {
    const strip = c => levelIdiom(String(c).toLowerCase().trim())
      .replace(/^(?:once per turn )?attack reaction\s*[-—]\s*[^:]*:\s*/i, "")
      .replace(/\.$/, "").trim();
    let hi = -1, hm = null;
    for(let i = 0; i < clauses.length && hi < 0; i++){
      if(handled.has(i)) continue;
      const m0 = strip(clauses[i]).match(JAB_HEAD);
      if(m0){ hi = i; hm = m0; }
    }
    if(hi >= 0){
      const sub = hm[1].trim(), filt = optFilter(sub);
      let hit = -1, kill = -1;
      for(let i = 0; i < clauses.length; i++){
        if(i === hi || handled.has(i)) continue;
        const c0 = strip(clauses[i]);
        const mh = c0.match(JAB_HIT), mk = c0.match(JAB_KILL);
        /* THE SUBJECT MUST BE THE HEAD'S. "Destroy the top card of your
           deck" is a different sentence entirely, and matching on the verb
           alone would claim it. */
        if(hit < 0 && mh && mh[1].trim() === sub) hit = i;
        else if(kill < 0 && mk && mk[1].trim() === sub) kill = i;
      }
      if(filt && hit >= 0 && kill >= 0){
        fx.daggerJab = {sub, amt: +hm[2], filter: filt};
        handled.add(hit); handled.add(kill);
      }
    }
  }

  clauses.forEach((raw,ci)=>{
    if(handled.has(ci)){ fx.clauses.push({t:raw, st:"run"}); return; }
    /* v4.19: a ladder whose rungs do not all read is refused whole rather
       than handed to the fallback that reads it wrong. */
    if(ladderBad.has(ci)){ fx.clauses.push({t:raw, st:"skip"}); return; }
    const r = classifyClause(raw);
    if(!r){ fx.clauses.push({t:raw,st:"skip"}); return; }
    /* A CLAUSE-LEVEL FIELD ONLY EXISTS IF SOMETHING FORWARDS IT (v4.01).
       v2.34 states this rule about a prompt SPEC — `arsStamp` had to be
       added to `buildPrompt` explicitly or it vanished — and it is the
       same rule about `fx`: `classifyClause` returning `{gyFirstGa}` sets
       nothing unless this loop copies it across. The first draft did not,
       and the symptom is the worst one available: the clause reported
       `run`, the card went `part -> full`, and NOTHING was built. That is
       the no-op blind spot arriving through the front door. */
    if(r.gyFirstGa) fx.gyFirstGa = r.gyFirstGa;
    /* v4.60, the same rule one field over: "defense reactions can't be
       played to this chain link" is a CARD FACT read by `drxBarWhy` at the
       play, so without this line the clause reports `run` and bars nothing
       — v4.01's no-op blind spot arriving through the front door. */
    if(r.noDrx) fx.noDrx = r.noDrx;
    /* v5.26: the same rule again, read at the damage step. */
    if(r.unpreventable) fx.unpreventable = true;
    /* v6.37: and at the play, by `playZoneWhy`. */
    if(r.fromBan) fx.fromBan = true;
    /* v4.83, the same rule a third time: a board static the declaration
       reads, forwarded or it is a noop that does nothing. */
    if(r.firstAtk) fx.firstAtk = (fx.firstAtk || 0) + r.firstAtk;
    /* v6.47 (Prism): two more board statics the declaration reads, forwarded. */
    if(r.firstLoseKw) fx.firstLoseKw = [...(fx.firstLoseKw || []), r.firstLoseKw];
    if(r.firstPlayBuff) fx.firstPlayBuff = [...(fx.firstPlayBuff || []), r.firstPlayBuff];
    if(r.defAtkPow) fx.defAtkPow = (fx.defAtkPow || 0) + r.defAtkPow;
    /* A DROPPED QUOTED ABILITY MUST NOT REPORT AS READ (v3.40).

       `quotedOnHit` returns null on a payload it cannot read, and v3.10
       chose that deliberately — an unreadable rider REFUSES and the head
       still lands, which is the honest direction. What it did NOT do is
       tell the audit: the clause was consumed by its head, reported `run`,
       and the card came out `tier: full` with a printed ability doing
       nothing. Measured across the pool: FOUR records — Avast Ye!,
       Display Loyalty, Drop the Anchor and Goon Tactics — and v3.10's own
       note claims this case "leaves the gap visible in the audit", which
       is exactly what was not happening.

       This is v3.00's Stir the Aetherwinds remedy: an unanchored match
       hides an unbuilt clause, so the clause's TIER is made honest rather
       than the reader made to guess. Coverage cannot see it otherwise
       (the clause IS consumed) and neither can the fairness sweep (all
       four are WEAKER than printed, and it is one-sided).

       Asked of the SAME matcher `quotedOnHit` uses, so the two cannot
       disagree about what counts as a quoted ability. */
    fx.clauses.push({t:raw, st:r.status});
    /* A GRANTED ABILITY RIDING ALONGSIDE THE CLAUSE'S OWN HEAD (v3.10).
       "this gets go again and \"When this hits a hero, mark them.\"" is two
       effects in one clause: an immediate keyword or pump, and an ability
       granted to the same card. The head goes through the op loop below;
       the rider lands here, because this is the only place that can see
       whether the clause ALSO carried a condition.

       A GATED RIDER IS `condOnHit`, NOT `onHit` — the same distinction the
       loop below already draws for Bolt of Courage. Filing Fai's pair as a
       plain `onHit` would mark the hero on every hit whether or not the
       Draconic chain links were ever there, which is the KEYWORD-UNGATED
       shape `npm run fairness` exists to catch. */
    /* "CHOOSE 1;" IS A CHOICE, AND IT WAS BEING SUMMED (v3.12).

       Pummel and Two Sides to the Blade each print two modes with the SAME
       pump, and the clause loop added both: Pummel gave **+8** where it
       prints +4, Two Sides +6 where it prints +3. Driven on a real board,
       Sledge of Anvilheim went from 6 to **14** instead of 10.

       `npm run fairness` could not see it. Its VALUE-DOUBLED check looks
       for one printed value applied by two PATHS; here the value is
       printed TWICE — once per mode — and both are consumed. A third
       check (`MODAL-SUMMED`) now covers that shape.

       THE BOARD PICKS THE MODE, and no prompt is needed for either card:
       the printed target restrictions are disjoint (a WEAPON attack and an
       ATTACK ACTION CARD cannot be the same object), so exactly one mode
       can ever be legal against what is actually swinging. `attackRx`
       chooses it and refuses when neither matches — which is the same
       "no legal target" refusal a single-mode reaction already gives. */
    if(modal && /^-\s/.test(raw)){
      const pump = (r.ops || []).find(op => op[0] === "self");
      fx.modes = [...(fx.modes || []), {
        label: raw.replace(/^-\s*/, "").replace(/\.$/, ""),
        self: pump ? pump[1] : 0,
        q: pump ? (pump[2] || null) : null,
        riderOnHit: r.riderOnHit || null,
        ops: (r.ops || []).filter(op => op[0] !== "self")
      }];
      return;
    }
    if(r.riderOnHit)
      for(const rop of r.riderOnHit)
        if(r.cond) fx.condOnHit = [...(fx.condOnHit||[]), {cond:r.cond, op:rop, heroOnly: !!r.riderHeroOnly}];
        else       (r.riderHeroOnly ? fx.onHitHero : fx.onHit).push(rop);
    r.ops.forEach(op=>{
      /* An arsenal-face-up payload is not an on-play effect: it fires when
         the card ENTERS the arsenal, and is stamped onto the card to be
         collected when it is later played. Route it first, or "it gets go
         again this turn" would become the card's own printed go again. */
      if(r.arsUp){ fx.arsenalUp = [...(fx.arsenalUp||[]), op];
        if(r.arsUpTurn) fx.arsenalUpTurn = true;
        return; }
      /* ITS DECK-ONLY SIBLING (v3.79), held off `fx.ops` for the same
         reason: left there, the action point is paid when the card is
         PLAYED, which is the opposite of a trigger that fires while it
         is still in the deck. */
      if(r.deckUp){ fx.deckFaceUp = [...(fx.deckFaceUp||[]), op]; return; }
      /* A SCHEDULE, NOT AN ON-PLAY EFFECT. Both of these fire long after
         the activation that reads them — one when the weapon HITS for the
         Nth time this turn, the other at the beginning of an end phase.
         Left in `fx.ops` they would run at declaration, handing over the
         counter before the swing had connected with anything. */
      if(op[0]==="hitCounter"){ fx.hitCounter = {nth:op[1], amt:op[2]}; return; }
      /* A CRUSH RIDER IS A GATED TRIGGER, not an on-play op. Left in
         `fx.ops` it would fire at declaration for every crush card — which
         is how Short Shrift briefly discarded on play while this was being
         built. `linkPayload` reads `fx.crush` once the damage is struck. */
      /* CRUSH IS HERO-GATED BY ITS OWN ANCHOR (v3.45). The pattern that
         produces this op REQUIRES the printed words "damage to a hero",
         so every one of the pool's 15 crush riders is gated — that is
         read off the card, not assumed about the keyword. */
      if(op[0]==="crushRider"){ fx.crush = {n:op[1], ops:op[2], heroOnly:true}; return; }
      if(op[0]==="wipePowIfIdle"){ fx.wipePowIfIdle = true; return; }
      /* A SCHEDULE, NOT AN OP. Left in `fx.ops` it would shatter the piece
         the moment it was equipped; `beginEndPhase` reads `fx.rustDestroy`
         at the seat's end phase, which is what the card prints. */
      if(op[0]==="rustDestroy"){ fx.rustDestroy = op[1]; return; }
      if(op[0]==="ga" && !r.cond && !r.onHit){ fx.ga=true; if(op[2]) fx.gaQ = op[2]; return; }
      /* "It gains +1{p} until end of turn" on a card that also puts an arrow
         face up into the arsenal — "it" is the ARROW, not this equipment.
         Folding it into fx.self gave Bull's Eye Bracers the power its arrow
         is printed to get. Held back here and re-read below as
         `arsenalPut.stamp`, which puts it on the card that was actually put. */
      if(op[0]==="self" && ARS_STAMP.test(raw) && ARS_PUT.test(clean(card.tx||""))) return;
      /* THE RESTRICTION RIDES WITH THE CARD, not with the op, because a
         reaction has exactly one target and its qualifier decides whether
         the card may be played at all. Collected from a conditional self
         too — Ironsong Response's whole "target WEAPON attack" clause sits
         inside its reprise gate, and the restriction is printed either
         way. */
      if(op[0]==="self" && op[2] && !fx.selfQ) fx.selfQ = op[2];
      if(op[0]==="self" && !r.cond && !r.onHit){ fx.self+=op[1]; return; }
      /* A CONDITIONALLY GRANTED on-hit ability (Bolt of Courage: "if you've
         charged this turn, gains 'If this hits, draw a card.'") is NOT the
         same thing as a plain on-hit clause. Checking r.onHit first and
         running the op unconditionally — as this dispatcher used to — would
         grant the ability on every hit regardless of the gate, which is
         exactly the VALUE-DOUBLED/KEYWORD-UNGATED shape `npm run fairness`
         exists to catch: a printed condition decorating an op the engine
         also runs for free. condOnHit keeps the gate attached so the trigger
         site (resolveStack) can re-check it before the op fires. */
      /* A GATED on-hit carries the subject too, so "if you charged AND
         this hits a HERO" is not silently widened to any hit (v3.45). */
      if(r.onHit && r.cond){
        /* A NON-ATTACK OPENS NO `pend`, SO `condOnHit` NEVER RUNS (v3.97).
           `pend.condOnHit` is read at exactly one site, inside
           `linkPayload`, which is the attack path — so Aether Icevein and
           Polar Cap parsed their gate perfectly and it was consulted by
           nothing. The gate was not unknown; the ROUTE was missing, which
           is a different gap from an unteachable condition and was
           recorded as such at v3.96.

           A NON-ATTACK'S "IF THIS … AND DEALS DAMAGE" IS A `way:`
           CONDITION, answered by the late pass after the ops have run
           (v3.60) — the same machinery `_dmgWay` was built for at v3.62.
           Both pool cards print `fused`, so that is the one compound
           named; anything else still routes to `condOnHit` and is honest
           about firing on an attack alone. */
        if(!isAttack(card) && r.cond === "fused"){
          fx.conds.push({cond:"way:dealtFused", op, instead:false, atkHero:false});
          return;
        }
        fx.condOnHit = [...(fx.condOnHit||[]), {cond:r.cond, op, heroOnly: !!r.heroOnly}]; return; }
      /* A GATE RIDING WITH A LEAVE PAYLOAD IS ITS OWN LIST (v4.30) —
         `condOnHit`'s shape one trigger over, and a separate list for the
         same reason (v3.45): an op is a bare array, so a flag on it sits
         where another reader expects a parameter. Folded into
         `fx.onLeave` the gate is DROPPED and the payload fires
         unconditionally, which is COND-BYPASSED and the one shape the
         sweep cannot see — its model needs an unconditional twin, and a
         vanished gate leaves none.

         THE ENTRY HALF IS NOT GATED HERE. "Enters or leaves" pairs two
         occasions with one payload, and a card printing a gate on both is
         not in the pool; the gated wording that IS printed names leaving
         alone, so the enter half is left to the ungated branch below
         rather than given a reading nothing has measured. */
      if(r.onLeave && r.cond && !r.onEnter){
        fx.condOnLeave = [...(fx.condOnLeave||[]), {cond: r.cond, op}];
        return; }
      if(r.onLeave){ fx.onLeave = [...(fx.onLeave||[]), op];
        /* "enters OR leaves" — the entry half is an ordinary on-play op
           for a permanent, which is where every other "when this enters
           the arena" payload already lands. */
        if(r.onEnter) fx.ops.push(op);
        return; }
      /* TWO LISTS, NOT A TAG ON THE OP (v3.45). An op is a bare array —
         `["token","gold",1,"self"]` — so there is nowhere on it for a
         flag to live that some other reader will not mistake for a
         parameter. The split mirrors `condOnHit`, which is already a
         separate list for the same reason. */
      if(r.onHit){ (r.heroOnly ? fx.onHitHero : fx.onHit).push(op);
        /* "attacks or hits" (v6.46): the attack half, for the ops that can honour declaration */
        if(r.alsoAtk && DECL_OPS.has(op[0])) fx.onAtk.push(op);
        return; }
      /* `wpnOnly` IS ADDED ONLY WHEN TRUE (v3.58). `instead` and `atkHero`
         are always present because every cond entry has had them since
         they were introduced; a fourth always-present key changes the
         SHAPE of every cond in the pool, and five drills that deepEqual
         `fx.conds` went red on cards that print no weapon static at all.
         Those drills are right to compare the whole object — so the flag
         appears only on the entries that carry it. */
      else if(r.cond) fx.conds.push(Object.assign(
        {cond:r.cond, op, instead:!!r.instead, atkHero:!!r.atkHero},
        r.wpnOnly ? {wpnOnly:true} : {},
        /* opt-in for the same reason (v4.97) */
        r.alsoDef ? {alsoDef:true} : {}));
      /* AN UNGATED "when this attacks a HERO" PAYLOAD gets its own list
         (v3.46), for the reason `onHitHero` does: an op is a bare array
         and a flag on it sits where a reader expects a parameter. */
      /* AN UNGATED "when this defends" PAYLOAD (P8): its own list, opt-in for v4.97's reason (a new always-present
         key changes the shape every deepEqual drill compares) — `onDeath`'s shape, read by `defendsTriggers`. */
      /* ONLY ON A CARD THAT IS NEVER PLAYED (a Block, a piece of Equipment): a DEFENSE REACTION is played, and its
         "when this defends an attack, …" (Drag Down) resolves on that play, so it stays in `fx.ops`. */
      else if(r.onDef && ((card.ty || []).length ? (card.ty || []).some(t => t === "Block" || t === "Equipment")
                                                  : /\b(?:block|equipment)\b/.test(tt))){
        fx.onDef = [...(fx.onDef||[]), op]; return; }
      else if(r.atkHero){ fx.onAtkHero.push(op); return; }
      /* A BARE ATTACKS-TRIGGER, FOR THE OPS THAT CAN HONOUR IT (v4.08).
         `DECL_OPS` is an ALLOW-list, pinned, because the safe direction
         is that a kind nobody has reasoned about stays exactly where it
         is — unchanged and visible — rather than being moved into a
         moment nothing has checked it in. A blacklist is the bug (v3.35,
         v3.80): the next kind added walks into the new site. */
      else if(r.onAtk && DECL_OPS.has(op[0])){ fx.onAtk.push(op); return; }
      /* HELD OFF `fx.ops` FOR `boostBanish`'s REASON (v3.56, v4.41): the
         card is never PLAYED on this route, so an op left in `ops` fires
         on the play instead of on the charge. */
      else if(r.onChargeSoul){ fx.chargeSoul = [...(fx.chargeSoul||[]), op]; return; }
      else if(r.onDeath){ fx.onDeath.push(op); return; }
      else fx.ops.push(op);
    });
    /* A GRANTED ATTACKS-A-HERO TRIGGER (v5.53) rides behind the head's
       gate, after the head in printed order, as one more condition entry —
       the declaration loop already runs those with the `atkHero` check
       (v3.46). Ungated it is `onAtkHero`. */
    if(r.riderAtkHero)
      for(const rop of r.riderAtkHero)
        if(r.cond) fx.conds.push({cond:r.cond, op:rop, instead:false, atkHero:true});
        else       fx.onAtkHero.push(rop);
  });

  /* ---- THE GRANT'S CARD IS THE RIDER'S "IT" TOO (v4.13) ------------
     Weave Lightning prints ONE card across two sentences:

       "The next Lightning or Elemental attack action card you play this
        turn gets +3{p}. If it's FUSED, it gets go again."

     `fused` is not a printed field and never can be — it is HOW THE CARD
     WAS PLAYED (v3.96), settled at the top of `execute` and carried on
     `pend`. So it cannot ride in the qualifier the way v4.12's colour
     does; it is answered where the play happens.

     AND IT IS NOT A SECOND GRANT. The head already waits for the card the
     line names (a genuine RESTRICTION: "the next LIGHTNING OR ELEMENTAL
     attack action card"), and the rider is about that same card — so it
     rides in `buffQ`'s existing RIDER slot, which v3.42 built precisely
     because a rider "belongs to the attack that eventually collects the
     pump, not to the card that handed it over". A separate `gaNextQ`
     entry would be spent by a card the head never matched, and a `once`
     flag cannot express "the card that took the OTHER grant".

     LIVE, NOT LATENT (v3.73's question, asked and answered the other
     way): Briar decks Weave Lightning AND both of the pool's fusable
     Lightning attack action cards — Arcanic Shockwave and Entwine
     Lightning — so the printed action point has been lost in real games.
     Go again is a GAIN (CR 5.3.5), this file's own "most valuable keyword
     in the game to get wrong".

     ONLY THE RIDER IS CLAIMED, as in v4.12: the head already reads. */
  {
    /* IT RUNS AFTER THE CLAUSE LOOP, not in the pre-pass beside v4.12's:
       that one PUSHES an op and this one MUTATES the one the head already
       produced, so it needs `fx.ops` to exist. The first draft sat in the
       pre-pass, found an empty `fx.ops`, and refused — silently, and
       looking exactly like a pattern that does not match. */
    /* THE HEAD IS "the buffNext op this card produced", full stop. An
       earlier draft also demanded `o[2]` — a printed RESTRICTION — and
       that guard was both unexpressible (no pool card prints the
       near-miss, and its sabotage came back SILENT) and NARROWER than the
       printed rule: "your next attack gets +3. If it's fused, it gets go
       again" would be a perfectly good card and the guard would refuse
       it. Dropped rather than kept as rules code that reads like a rule
       (v3.67, v3.77, v4.05, v4.11). */
    const op = (fx.ops || []).find(o => o[0] === "buffNext");
    /* NO "already read" GUARD, AND THAT IS MEASURED. `classifyClause`
       answers NULL for this rider on its own — which is the whole reason
       the fold exists — so a matching clause is always `skip` and a
       `st === "run"` test beside this could never fire (v3.67, v3.77,
       v4.05, v4.11; third dead guard this fortnight, and its sabotage
       came back SILENT for exactly that reason). The premise is pinned in
       flyinghigh.test.js: if that phrase ever gains a reader of its own,
       this claim becomes a SECOND one and the guard comes back.

       ENTWINE LIGHTNING IS THE POOL'S CONTROL, and it is a genuinely
       different sentence: it prints "if THIS WAS fused, it gets go
       again", where "this" is the card itself — an attack — and
       `classifyClause` reads it in full as `{ga, cond: "fused"}`. Two
       wordings, two subjects; the anchor must not reach the other one. */
    if(op) for(let ri = 0; ri < (fx.clauses || []).length; ri++){
      if(!/^if it is fused, it (?:gets|gains) go again\.?$/i
           .test(levelIdiom(String(fx.clauses[ri].t || "").toLowerCase().trim()))) continue;
      op[3] = Object.assign({}, op[3] || {}, {gaIf: "fused"});
      fx.clauses[ri].st = "run";
      break;
    }
  }

  /* ---- "WHENEVER THIS BANISHES A RED CARD, …" (v4.82) -------------
     Art of Desire prints its trigger in two sentences:

       "When this hits a hero, banish the top card of their deck.
        Whenever this banishes a red card, draw a card and gain 1{h}."

     The second sentence was read by the unanchored plain draw as a bare
     [["draw",1]] in `fx.ops` — so the card, an ATTACK, drew a card at every
     resolution whatever it banished or whether it hit at all, and the 1{h}
     was never gained. `tier: full`.

     THE ONLY THING THAT CAN MAKE "THIS" BANISH IS THE CARD'S OWN BANISH, so
     the trigger rides on that op as its third element and is answered off
     the banished card's printed pitch, where the op runs (effects.js). It
     runs AFTER the clause loop for v4.13's reason: it MUTATES an op the
     loop produced. Measured: the pool's two records put the banish in
     `onHitHero`; a card whose banish is anywhere else is not paired, and
     its trigger keeps `classifyClause`'s refusal — weaker and visible. */
  {
    const bop = [...(fx.onHitHero || []), ...(fx.onHit || [])].find(o => o[0] === "foeBanishTop" && !o[2]);
    if(bop) for(let ri = 0; ri < (fx.clauses || []).length; ri++){
      const bm = levelIdiom(String(fx.clauses[ri].t || "").toLowerCase().trim().replace(/\.$/, ""))
        .match(/^whenever this banishes an? (red|yellow|blue) card, (.+)$/);
      if(!bm) continue;
      const pay = classifyClause(bm[2]);
      /* AN UNREADABLE PAYLOAD REFUSES (v2.29), and so does one that
         carries its own schedule: the trigger IS the schedule. */
      if(!pay || pay.status !== "run" || !(pay.ops || []).length
         || Object.keys(pay).some(k => k !== "status" && k !== "ops")) break;
      bop[2] = {pitch: COLOR_PITCH[bm[1]], word: bm[1], ops: pay.ops};
      fx.clauses[ri].st = "run";
      break;
    }
  }

  /* ---- "BANISH THE TOP CARD OF YOUR DECK. IF IT'S RED, …" (v6.40) ----
     PULL FROM BEYOND (staged). "It" is the card the head sentence banished,
     so the rider rides on that op as its third element and is answered off
     the banished card's printed pitch where the op runs — `foeBanishTop`'s
     shape just above, and never an `fx.conds` entry, which `execute`
     answers about the RESOLVING card before any op has run (v2.33, v3.60).

     THE RIDER MUST BE THE NEXT CLAUSE, and its payload must read: an
     unreadable one leaves the clause reporting unread and the banish still
     happens — weaker than printed and visible.

     AND AN OPT PRINTED AHEAD OF IT FINISHES FIRST. "Opt 2. Banish the top
     card of your deck": the opt is a sheet answered after `runOps` returns,
     so a banish left beside it in `fx.ops` would take the top card BEFORE
     the player arranged it. The banish therefore rides on the opt as its
     continuation (`op[2].then`) and runs when the sheet is answered.
     Measured over the pinned pool: no record has any op after an opt, so
     this moves nothing a player can be dealt today. */
  {
    const bi = (fx.clauses || []).findIndex(c =>
      /^banish the top card of your deck\.?$/i.test(String(c.t || "").trim()));
    const bop = bi >= 0 ? (fx.ops || []).find(o => o[0] === "banTop" && !o[2]) : null;
    if(bop){
      const nx = fx.clauses[bi + 1];
      const bm = nx ? levelIdiom(String(nx.t || "").toLowerCase().trim().replace(/\.$/, ""))
        .match(/^if it is (red|yellow|blue), (.+)$/) : null;
      if(bm && nx.st === "skip"){
        const pay = classifyClause(bm[2]);
        if(pay && pay.status === "run" && (pay.ops || []).length
           && !Object.keys(pay).some(k => k !== "status" && k !== "ops")){
          bop[2] = {pitch: COLOR_PITCH[bm[1]], word: bm[1], ops: pay.ops};
          nx.st = "run";
        }
      }
      const oi = fx.ops.findIndex(o => o[0] === "opt" && typeof o[1] === "number" && !o[2]);
      const at = fx.ops.indexOf(bop);
      if(oi >= 0 && oi < at){
        fx.ops[oi] = [fx.ops[oi][0], fx.ops[oi][1], {then: [bop]}];
        fx.ops.splice(at, 1);
      }
    }
  }

  /* ---- A GRANT'S RIDER CAN NARROW ITS OWN TARGET (v4.11) -----------
     Three of Arakni's six Agents print an attack-reaction ability in two
     sentences:

       "Target Assassin attack gets +3{p}. If it has STEALTH, it gets
        go again."                                    — REDBACK

     "It" is the attack the FIRST sentence targeted, so the two are paired
     HERE where the whole card is visible — v3.37's Stir the Aetherwinds
     shape, and the same reason `optCost` pairs its halves.

     THE RIDER IS A NARROWER QUALIFIER, NOT A NEW CONDITION FAMILY. The
     head already restricts the target (`selfQ`), and the second sentence
     restricts it further by a printed keyword — which is exactly what
     `qualMatches` answers, since v3.31 made "with stealth" one of the
     five tail atoms. So the payload rides on a qualifier that is the
     head's PLUS the keyword: no new evaluator, and a target that fails
     the head could never reach the rider anyway.

     THE KEYWORD VOCABULARY IS CLOSED (v3.55, v3.66). An open "any word
     after has" reads a card NAME or a type as a keyword and silently
     grants off it. Measured: the pool prints exactly four records of this
     shape — three Agents (`stealth`) and Bravo (`crush`), whose own is an
     ARSENAL grant read elsewhere since v3.73 and must not move.

     AND AN UNREADABLE PAYLOAD REFUSES THE WHOLE RIDER (v2.29). Half a
     grant is not a cheap approximation when the half that reads is the
     reward. THE REFUSAL IS THE `took` GATE, and a `pay.status !== "run"`
     test beside it was DEAD (v3.67, v3.77, v4.05): `classifyClause`
     answers `null`, `{status:"run", ops:[...at least one]}`, or
     `NOOP(why)` — which is `[["noop", why]]` and therefore carries no
     `ga` and no on-hit op, so the take loop below refuses it already.
     `ops.length` is 1 on a noop, so a length test is silent too (v3.93).
     The premise is DRIVEN over the pinned pool in agentcost.test.js
     rather than restated here. */
  if(fx.selfQ && (fx.clauses || []).length > 1){
    for(let ci = 1; ci < fx.clauses.length; ci++){
      const raw2 = String((fx.clauses[ci] || {}).t || "");
      const km = levelIdiom(raw2.toLowerCase().trim())
        .match(/^if it has ([a-z ]+?), it (?:gets|gains) (.+?)\.?$/);
      if(!km) continue;
      const kw = km[1].trim();
      if(!new RegExp("^(?:" + KW_VOCAB_SRC + ")$").test(kw)) continue;
      /* THE `gets` IS PART OF THE PAYLOAD'S ANCHOR, so the whole phrase
         goes back to `classifyClause` rather than the tail alone. A
         granted ability arrives in QUOTES and `quotedText`'s anchor is a
         quote IMMEDIATELY after gets/gains (v3.45) — strip the verb and
         the two Agents whose rider is a granted ability fall through to
         the loose matchers and read NOTHING. Driven: Redback's plain
         `go again` worked either way and the other two did not, which is
         v3.26's rule about a fixture that cannot tell two shapes apart,
         one layer up. */
      const pay = classifyClause("it gets " + km[2]);
      if(!pay) continue;
      const q = Object.assign({}, fx.selfQ, {kw});
      let took = false;
      for(const op of pay.ops){
        if(op[0] === "ga"){ fx.ga = true; fx.gaQ = q; took = true; }
        else if(pay.onHit){
          const list = pay.heroOnly ? "onHitHero" : "onHit";
          fx[list] = [...(fx[list] || []), op];
          fx.onHitQ = q;
          took = true;
        }
      }
      if(took) fx.clauses[ci].st = "run";
    }
  }

  /* ---- "IT" IS THE CARD THE GRANT NAMES (v3.37) --------------------
     Stir the Aetherwinds prints TWO sentences about ONE card:

       "You may play your next WIZARD NON-ATTACK ACTION CARD this turn as
        though it were an instant. If IT has an arcane damage effect,
        instead it deals that much arcane damage plus 1."

     They arrive as separate clauses — the splitter breaks on the period —
     so they are paired HERE, where the whole card is visible, which is
     the same place and the same reason `optCost` pairs its two halves.

     UNPAIRED, THE AMP LEAKS. `amp` is a bare number on the side meaning
     "the next arcane, whatever it is", and driven that way Stir's +1
     landed on Sigil of Suffering — a Runeblade DEFENSE REACTION, which is
     neither Wizard nor a non-attack action card. RESTRICTION-DROPPED, and
     the fairness sweep could not see it because that check does not model
     `amp`. Same shape as v2.30's arrow buff landing on a sword, and the
     same fix: the qualifier rides WITH the payload.

     THE BARE OP STAYS RIGHT FOR ITS OWN CARD. Cindering Foresight prints
     "THE NEXT CARD you play this turn with an arcane damage effect" —
     genuinely unqualified — so it keeps the loose `amp` it has always
     had. Two cards, one op, two printed scopes; folding only where a
     grant is present is what keeps both faithful. */
  {
    const gi = fx.ops.findIndex(o => o[0] === "instantNext");
    if(gi >= 0){
      const ai = fx.ops.findIndex(o => o[0] === "amp");
      if(ai >= 0){
        /* THE PAYLOAD IS SEPARATE FROM THE QUALIFIER (v3.98). It used to
           be mixed INTO the qualifier object — `{...q, amp}` — which made
           `amp` show up as a qualifier atom in a census of what the pool
           emits, and left `qualMatches` handed a key that is not a
           question about the card at all. The other four single-shot
           grants have kept them apart since they were built (`buffQ` is
           `{amt, q, rider}`, `gaNextQ` is `{q, rider}`); this was the odd
           one out, and an extra key riding on a matched object is the
           same-name-different-meaning trap v3.31 names one shape over. */
        fx.ops[gi] = ["instantNext", {q: fx.ops[gi][1].q, amp: fx.ops[ai][1]}];
        fx.ops.splice(ai, 1);
      }
    }
  }
  /* ---- "IF YOU PREVENT DAMAGE THIS WAY" (v3.67) ---------------------

     Toe the Line prints "The next time you would be dealt damage this
     turn, prevent 2 of that damage. IF YOU PREVENT DAMAGE THIS WAY,
     create a Flurry token."

     IT IS NOT A `way:` CONDITION, and the difference is the whole reason
     it needed building. v3.60's late pass answers "what did THIS
     resolution just do", and its traces are cleared with the resolution
     that set them — correctly, or the next card reads a discard it never
     made. The prevention here happens on a LATER resolution, possibly on
     the opponent's turn, so the rider has to WAIT with the ward. It rides
     on the op, is held beside the pool, and is fired by
     `effects.preventDamage` where the damage is actually turned aside —
     the same place and the same reason `hist.arc`'s credit lives inside
     `arcaneHit` (v3.28): a prevention that turns nothing aside must
     trigger nothing.

     PAIRED IN `fxParse`, where the whole card is visible, because the
     splitter breaks on the period — the same place and reason `optCost`,
     Stir the Aetherwinds and Sharpen pair their halves. Read alone the
     second clause refuses, because nothing else can say what "this way"
     refers to. */
  {
    const wi = fx.ops.findIndex(o => o[0] === "ward");
    if(wi >= 0){
      for(let k = 0; k < clauses.length; k++){
        if(handled.has(k)) continue;
        const pm = clauses[k].match(/^if you prevent damage this way, (.+)$/i);
        if(!pm) continue;
        const sub = classifyClause(pm[1]);
        if(!sub || sub.status !== "run" || !sub.ops || !sub.ops.length || sub.cond) continue;
        /* MERGE, NEVER REPLACE (v4.07). Written as a fresh literal this
           DROPPED the printed window the matcher had just attached — and
           Toe the Line is the one card that prints both a rider AND
           "this turn", so the one card with two things to carry was the
           one that lost one. v2.34's rule at the CONSUMER end (v3.53). */
        fx.ops[wi] = ["ward", fx.ops[wi][1], Object.assign({}, fx.ops[wi][2], {ops: sub.ops})];
        const RIDER = /^if you prevent damage this way,/i;
        fx.clauses.forEach(cl => { if(cl.st === "skip" && RIDER.test(clean(cl.t))) cl.st = "run"; });
        handled.add(k);
        break;
      }
    }
  }
  /* ---- SHARPEN'S SECOND SENTENCE IS ABOUT THE SHARPENED SWORD (v3.66)

     "Sharpen target sword you control. IF IT HAS N OR MORE +1{p}
     COUNTERS, create a Flurry token."

     "It" is the sword the first clause targeted, not the card resolving —
     v2.33's Bull's Eye Bracers and v3.47's Scuttle Toes for the third
     time. So the rider is folded onto the `ctrPut` spec here, where the
     whole card is visible, which is the same place and reason `optCost`
     and Stir the Aetherwinds pair their halves. Read alone the clause
     refuses, because nothing else can say what "it" is.

     THE THRESHOLD IS THE CARD'S OWN NUMBER. Upstream prints "1 or more"
     on the red MPW103 face and "3 or more" elsewhere, so a hardcoded
     number is right for one printing and silently wrong for the others —
     `rustDestroy` (v3.17), Thunder Quake's heave (v3.32) and `ctrPut`'s
     own amount (v3.55) are the same rule.

     IT IS COUNTED AFTER THE COUNTER LANDS, which is what makes "1 or
     more" satisfiable by the sharpen itself. */
  {
    const ci = fx.ops.findIndex(o => o[0] === "ctrPut" && o[1] && o[1].wipeEnd);
    if(ci >= 0){
      for(let k = 0; k < clauses.length; k++){
        if(handled.has(k)) continue;
        const rm = clauses[k].match(
          /^if it has (\d+) or more \+1\{p\} counters?, (.+)$/i);
        if(!rm) continue;
        const sub = classifyClause(rm[2]);
        /* an unreadable payload refuses the rider and leaves the clause
           unread — the head still lands, and the gap stays visible */
        if(!sub || sub.status !== "run" || !sub.ops || !sub.ops.length || sub.cond) continue;
        fx.ops[ci] = ["ctrPut", Object.assign({}, fx.ops[ci][1],
          {then: {min: +rm[1], ops: sub.ops}})];
        /* THE CLAUSE LEDGER IS BUILT DURING THE WALK, and this pairing
           runs after it — `handled` is already spent by then. So the
           clause's own status is corrected here, the same fixup and the
           same guard `handAbility` uses: only ever a clause this reader
           actually folded, so a rider that refused stays `skip` and the
           card stays honestly unfinished. */
        const RIDER = /^if it has \d+ or more \+1\{p\} counters?,/i;
        fx.clauses.forEach(cl => { if(cl.st === "skip" && RIDER.test(clean(cl.t))) cl.st = "run"; });
        handled.add(k);
        break;
      }
    }
  }
  /* ---- "IT" IS THE ALLY, NOT THE SOURCE (v3.47) ---------------------
     Scuttle Toes prints "{u} target ally you control. Destroy IT at the
     beginning of the end phase." The splitter breaks on the period, so
     the second sentence arrives on its own and reads as `selfDestruct
     end` — which destroys the SOURCE. The source is Scuttle Toes, already
     destroyed to pay for the ability, so the printed drawback would land
     on nothing at all and the untapped ally would live for free.

     That is v2.33's Bull's Eye Bracers trap exactly — "it" naming the
     card that was acted on rather than the card doing the acting — and
     the fix is the same: hold the schedule back and let it ride on the
     op that knows which card "it" is. Paired HERE because this is the
     only place that can see both sentences, the same reason `optCost`
     and Stir the Aetherwinds' amp are paired here. */
  {
    const ui = fx.ops.findIndex(o => o[0] === "untapAlly");
    if(ui >= 0){
      const di = fx.ops.findIndex(o => o[0] === "selfDestruct" && o[1] === "end");
      if(di >= 0){
        fx.ops[ui] = ["untapAlly", fx.ops[ui][1], {sd: "end"}];
        fx.ops.splice(di, 1);
      }
    }
  }
  /* ---- A QUOTED ABILITY WITH NO READER (v3.40) ----------------------
     FaB prints a granted ability in quotes, and `quotedOnHit` returns null
     on a payload it cannot read — v3.10's deliberate refusal, so the head
     still lands and the card is weaker than printed rather than guessed
     at. What it did NOT do is tell anyone: the clause is consumed by its
     head, reports `run`, and the card comes out `tier: full` with a
     printed ability doing nothing. v3.10's own note claims this "leaves
     the gap visible in the audit"; measured across the pool it left four
     records claiming to work.

     RECORDED, NOT DOWNGRADED. Marking the clause unread was the first
     attempt and it lies in the other direction — Display Loyalty's go
     again really does work, and the card reported `none`. The tier stays
     accurate about the HEAD and `fx.quotedUnread` carries the riders, so
     `tools/audit.js` flags them by name. Both facts, neither hidden.

     IT ASKS "IS THERE A READER", not "did it land": a rider can ride
     somewhere other than `fx.onHit` — Mauvrion Skies' Runechants are the
     COUNT `runeHitNext` — so a landing-check demotes cards that work, and
     enumerating the carriers here would put card knowledge in a generic
     guard. Avast Ye! is the one this cannot see (its payload READS and is
     then dropped by the `gaNext` path); that is a missing feature, it is
     recorded in HANDOFF.md, and a tier check should not paper over it. */
  fx.clauses.forEach(cl => {
    if(cl.st !== "run") return;
    const low = levelIdiom(clean(cl.t).toLowerCase().replace(/\.$/,"").replace(/^-\s*/,""));
    const q = quotedText(low);
    if(q == null || quotedOnHit(low) || quotedStatic(low) || quotedAtkHero(low)) return;
    /* A QUOTED ABILITY THE AURA-WEAPON GRANT CONSUMED HAS A READER
       (v3.84). This flag asks exactly one question — "is there a reader
       for this quoted ability" — and `auraWeaponGrant` is one: it hands
       the quoted line to `weaponCost` and `parser.auraAttackOf` offers it
       on the board. Left unsuppressed, the flag and the clause credit
       three lines up would contradict each other about the same sentence,
       and the census in `test/quoted.test.js` would carry a card that
       works. `fx.auraWeapon` is set only when the grant actually parsed,
       so an unreadable one still reports. */
    /* v6.47: Iris of Reality prints the base AFTER a number ("weapons with 4 base {p}"). */
    if(fx.auraWeapon && /are weapons with (?:\d+ )?base/.test(low)) return;
    /* v6.47: Ironhide Gauntlet's quoted destroy rider rides its defend cost as `breakAtClose`. */
    if(/^when the combat chain closes, destroy this\.?$/.test(q)
       && [fx.payCost, fx.optCost].some(x => x && (x.ops || []).some(o => o[0] === "breakAtClose"))) return;
    fx.quotedUnread = [...(fx.quotedUnread || []), q];
  });
  applyOverride(card, fx);
  const tl = clean(card.tx||"").toLowerCase();
  /* TWO THINGS MADE THIS MISS SAVAGE FEAST, and both are in one line of
     printed text: "As an additional cost to play SAVAGE FEAST discard a
     RANDOM card."
       1. `(?: this)?` — the card NAMES ITSELF rather than saying "this".
          `chargeCost` on the line below already allows that alternative
          and says why; addCost never got it.
       2. `discard (a|…) cards?` cannot span the word "random".
     Net effect: `fx.addCost` was never set on any Kayo card, so the cost
     was not paid and the rider that asks about it ("if a card with 6 or
     more {p} was discarded as that cost") read an unrelated event. Cost
     skipped, payload collected — the exact shape v2.04 fixed elsewhere.

     `random` is captured, not merely tolerated: a random discard and a
     chosen one are different costs. The engine's auto-discard picks your
     LOWEST-VALUE card, which is strictly better than the card prints. */
  const am = tl.match(/as an additional cost to play(?: this| [a-z',\-! ]{2,30}?)?,? (you may )?discard (a|an|one|two|\d+) (random )?cards?/);
  if(am && !am[1]) fx.addCost = {discard: num(am[2]), random: !!am[3]};
  /* AN OPTIONAL RESOURCE ADDITIONAL COST (v3.34) — Staunch Response's
     "As an additional cost to play this, you MAY pay {r}{r}{r}{r}."

     IT IS A COST, NOT A TRIGGER, so it is settled at play time beside the
     resource cost and cannot be a queued prompt (those drain after the
     card has resolved — the wall Charge and Fusion still sit behind).
     Boost is the precedent: an optional additional cost asked BEFORE
     `execute` and answered onto the state.

     "YOU MAY" IS THE WHOLE DIFFERENCE. A mandatory additional cost would
     simply raise the price; this one is a choice, and the rider that
     reads it is `defSelf.when === "addCostPaid"`. */
  {
    const ap = clean(card.tx||"").toLowerCase()
      .match(/as an additional cost to (?:play|activate) this, you may pay ((?:\{r\})+|\d+)/);
    if(ap) fx.addPay = {cost: /^\d+$/.test(ap[1]) ? +ap[1] : (ap[1].match(/\{r\}/g)||[]).length};
  }
  /* ---- "THIS CARD'S {p} IS EQUAL TO N PLUS <countable>" (v4.49) ------
     A BASE, NOT A PUMP. Cosmo's is the precedent — "weapons with base {p}
     equal to their ward" (v3.84) — and the difference from v4.49's
     multiplier family matters in both directions: "gets +N for each" ADDS
     to a printed base, "is equal to" REPLACES it. Plasma Barrel Shot prints
     no power at all, so read as a pump it swings for 0 + N and read as a
     base for N; those coincide only because its printed power is null, and
     a card printing both would be wrong under either collapse.

     IT USED TO BE AN INLINE REGEX OVER RAW TEXT IN `build.js`, which is a
     card special-cased by its own words (v3.58) and DEAD TWICE OVER: it sat
     inside `if(isWeapon(gr))`, which was false for the one card that needs
     it, and it spelled "you have boosted" where the card prints "you've".
     So `effects.js`'s `_powBoost` branch was dead rules code reading like a
     rule (v4.11). Read here it is levelled for free.

     THE COUNTABLE VOCABULARY IS v4.49's OWN — one table, so a countable
     built for a pump is countable for a base and neither can drift. An
     unknown one leaves the clause unread (v2.29). */
  {
    /* `tl` IS `clean(tx).toLowerCase()` AND IS **NOT** LEVELLED — a raw-text
       scan must level for itself (v3.36), or "this card's" and "you've"
       never match and the pattern looks exactly like one that is simply
       wrong. `clean` also collapses the newlines, so the clause is bounded
       by its own printed period. */
    const pf = levelIdiom(tl).match(/this(?:'s)? \{p\} is equal to (\d+) plus the number of ([^.]+)\.?/);
    const pk = pf && perCountKey(PER_COUNT["{p}"], pf[2]);
    if(pk){
      fx.powFormula = {base: +pf[1], per: pk};
      /* THE CLAUSE LEDGER IS BUILT DURING THE PER-CLAUSE WALK and this is a
         whole-card read running after it, so the clause's own status is
         corrected here — the same fixup and the same guard `handAbility`
         uses. Only ever the clause this reader actually folded, so a formula
         whose countable refused stays `skip` and the card stays honestly
         unfinished. */
      const FORM = /\{p\} is equal to \d+ plus the number of /i;
      fx.clauses.forEach(cl => { if(cl.st === "skip" && FORM.test(clean(cl.t))) cl.st = "run"; });
    }
  }
  /* CHARGE — hoisted off the raw text (not the name-rewritten clauses)
     because it may name the card instead of saying "this"; the pattern
     therefore skips either rather than requiring one.

     BOTH PRINTED SPELLINGS READ (v4.48). Measured over the pinned pool, 16
     records print an additional-cost charge and the database prints the
     subject TWO WAYS AT ONCE: NINE say "your HERO'S soul" and SEVEN say
     "your soul". This anchor required the word "hero", so those seven read
     NOTHING — and v4.41 had already taught `onChargeSoul` both spellings
     and left this reader on one, which is v3.53's "a fix for one matcher is
     not a fix for the shape" and v4.21's "fix the family, not the two
     members you found".

     SIX OF THE SEVEN ARE LIVE AND READ `tier: full` WITH A RIDER THAT
     COULD NEVER FIRE. Beaming Bravado ×3 prints "if a YELLOW card is
     charged this way, this gets +1{p}" and Light the Way ×3 "when this
     hits, if a yellow card was charged this way, this gets GO AGAIN" —
     both riders parse perfectly and both are gated on a charge that never
     happened, so the +1 and an ACTION POINT (CR 5.3.5) were simply
     unreachable. WEAKER than printed, which the one-sided fairness sweep is
     built not to look in, and the clause IS consumed, so coverage is blind
     too. All of them are BOLTYN's, the hero the mechanic exists for. */
  const chgm = tl.match(/as an additional cost to play(?: this| [a-z' ]+)?,? you may charge your (?:hero'?s? )?soul( any number of times)?/);
  if(chgm) fx.chargeCost = {multi: !!chgm[1]};
  /* the blocker limit itself, hoisted so the declare step can read it */
  const dl = tl.match(/can only defend an attack with (\d+) or less base \{p\}/);
  if(dl) fx.defLimit = +dl[1];
  /* RULING 2026-07-25 — "Play this only if …" is a gate on being played at
     all, not an effect. Hoist it so the play path can refuse and say why.
     Bear Hug reads the pitch zone; Run Roughshod reads the graveyard for a
     6+ power card stamped with this turn. */
  /* THE NUMBER AND THE COLOUR ARE READ (v4.90). Both regexes captured the
     threshold and threw it away — a hardcoded 6, right for the two cards
     that print 6 and wrong for any other (v3.32) — and the soul gate was
     spelled for yellow alone. `effects.playIfOk` is the one evaluator,
     asked by BOTH boards (it lived in the trainer only, so at the table
     these were never asked at all), and `PLAY_IF_KINDS` is its census. */
  let pm;
  if(pm = tl.match(/play this only if you'?(?:ve| have) pitched a card with (\d+) or more \{p\} this turn/))
    fx.playIf = {kind:"pitchPow", n:+pm[1], why:`you haven't pitched a card with ${pm[1]} or more power this turn`};
  else if(pm = tl.match(/play this only if you'?(?:ve| have) discarded a card with (\d+) or more \{p\} this turn/))
    fx.playIf = {kind:"discardPow", n:+pm[1], why:`you haven't discarded a card with ${pm[1]} or more power this turn`};
  else if(pm = tl.match(/play this only if an? (red|yellow|blue) card has been put into your soul this turn/))
    fx.playIf = {kind:"soulPitch", pitch:{red:1, yellow:2, blue:3}[pm[1]],
                 why:`no ${pm[1]} card has been put into your soul this turn`};
  /* LAY LOW (v6.47): "If you are marked, you can't play this." */
  else if(/\bif you are marked, you can.?t play this/.test(tl))
    fx.playIf = {kind:"notMarked", why:"you are marked"};
  /* AN UNREAD PLAY CONDITION REFUSES — the activation gate's rule (v3.04),
     one gate over. Measured, no pool record reaches it today. */
  else if(/play this only if/.test(tl))
    fx.playIf = {kind:"unreadable", why:"its printed play condition isn't modelled yet"};
  /* "When this is discarded at random, put it on the bottom of its owner's
     deck" — a discard redirect the auto-discard path has to honour. */
  if(/when this is discarded at random, put it on the bottom of (?:its owner'?s?|your) deck/.test(tl))
    fx.bottomOnDiscard = true;
  /* RULING (Out Pace): hoisted so the declare step can refuse equipment */
  if(/can'?t be defended by equipment/.test(tl)) fx.noEquipDefend = true;
  /* ---- ACTIVATION GATES, hoisted the same way play gates are ---------

     "ACTIVATE THIS" AND "ACTIVATE THIS ABILITY" ARE THE SAME LINE, and
     mixing the two spellings cost four cards. Six patterns wrote the word
     as optional and two did not, so Spellfire Cloak ("Activate this only
     during an opponent's turn") and Achilles Accelerator ("…only if
     you've boosted this turn") had their restriction silently dropped —
     free to activate on any turn, which is strictly stronger than
     printed. `ACT_ONLY` is the one prefix now.

     CONTRACTIONS TOO. `SYNONYMS` levels "you've" to "you have", but it
     runs inside `classifyClause` and these read `tl` directly, so the
     v3.00 rewording reached here untouched. They accept both. */
  let ag;
  const ACT_ONLY = "activate this(?: ability)? only ";
  const A = re => new RegExp(ACT_ONLY + re);
  const YOUVE = "you'?(?:ve| have) ";
  if(ag = tl.match(A("if " + YOUVE + "attacked with a ([a-z' -]+) this turn")))
    fx.activateIf = {kind:"atkNamed", name:ag[1].trim(), why:`you haven't attacked with a ${ag[1].trim()} this turn`};
  else if(ag = tl.match(A("if " + YOUVE + "hit (\\d+) or more times this combat chain")))
    fx.activateIf = {kind:"hits", n:+ag[1], why:`you haven't hit ${ag[1]} or more times on this chain`};
  else if(tl.match(A("if " + YOUVE + "boosted this turn")))
    fx.activateIf = {kind:"boosted", why:"you haven't boosted this turn"};
  else if(ag = tl.match(A("if you control a card with (\\d+) or more \\{p\\}")))
    fx.activateIf = {kind:"controlPow", n:+ag[1], why:`you control nothing with ${ag[1]} or more power`};
  else if(tl.match(A("while this card is defending")))
    fx.activateIf = {kind:"defending", why:"this card isn't defending"};
  else if(tl.match(A("during an opponent'?s? turn")))
    fx.activateIf = {kind:"foeTurn", why:"it's your turn, not your opponent's"};
  /* "…PLAYED A CARD FROM A BANISHED ZONE THIS TURN" (P6, v8.14) — Seven Sin Nebula. This is
     WHERE a card was played from, not a NAME: read by the line below it as `playedNamed` "card from
     a banished zone", it asked for a card so named, which no card is, and the sword could never swing.
     `hist.banPlay` is the record (the `banPlayed` condition Bloodfrenzy-era cards already ask). */
  /* A ZONE WITH NO OWNER NAMED IS THE CONTROLLER'S (P5f): Seven Sin Nebula's "a banished zone" reads as "your
     banished zone".
     CR 3.0.13 (verbatim): "If an effect refers to one or more zones without specifying the owner of those zones (or
        specifying "any"), it refers to the zones owned by the controller of the effect." */
  else if(tl.match(A("if " + YOUVE + "played a card from (?:a|your) banished zone this turn")))
    fx.activateIf = {kind:"banPlayed", why:"you haven't played a card from a banished zone this turn"};
  else if(ag = tl.match(A("if " + YOUVE + "played an? ([a-z' -]+) this turn")))
  {
    /* the NAME as printed — `tl` is this same cleaned text lowercased, so
       the index lines up, and a feed line saying "a nimblism" reads as a
       typo (v3.53) */
    const nm = ag[1].trim(), at = tl.indexOf(nm);
    const shown = at >= 0 ? clean(card.tx || "").substr(at, nm.length) : nm;
    fx.activateIf = {kind:"playedNamed", name:nm, why:`you haven't played a ${shown} this turn`};
  }
  /* "IF YOU CONTROL AN AURA OF <KEYWORD>" (v4.89) — Stand Strong, refused
     as unreadable since v3.04 while Full of Bravado's identical printed
     condition read as `suspenseAura`. The keyword is a CLOSED vocabulary:
     measured, the pool prints this phrase with exactly one, so another
     arriving falls through to `unreadable` and refuses (v3.55's rule). */
  else if(ag = tl.match(A("if you control an aura of (suspense)\\b")))
    fx.activateIf = {kind:"auraOf", kw:ag[1], why:`you control no aura of ${ag[1]}`};
  /* "IF YOU CONTROL A <CLASS> ATTACK" (v4.94) — Scorpio, Comet Tail.

     RULING (user, 2026-10-04): "the lightning attack has to be on the
     chain even if it was link 1 and you are link 3". So an attack you
     control is any attack on the COMBAT CHAIN that is yours, a resolved
     link as much as the open one, and the chain closing is what ends it.
     That is also what makes the swing reachable at all: a weapon attack is
     action speed and needs an empty stack, so the open link alone is never
     there when Scorpio can be activated.

     The word is printed as a CLASS or TALENT and is matched against the
     attack's STRUCTURED type array (v2.39), never its type line or its
     name. One word only: a phrase this cannot pin falls through to
     `unreadable` and refuses (v2.29). `cls` is the printed word as written,
     for the feed. */
  else if(ag = tl.match(A("if you control an? ([a-z]+) attack\\b"))){
    const at = tl.indexOf(ag[1], tl.indexOf("only if you control"));
    const shown = at >= 0 ? clean(card.tx || "").substr(at, ag[1].length) : ag[1];
    fx.activateIf = {kind:"ctrlAtkOf", cls:ag[1], why:`you control no ${shown} attack on the combat chain`};
  }
  /* AN UNREAD RESTRICTION MUST REFUSE, NOT WAVE THROUGH. Two pool cards
     print a condition no pattern above reads — Scorpio, Comet Tail ("only
     if you control a Lightning attack"; Stand Strong's "aura of
     suspense" reads since v4.89). With `activateIf` left undefined the
     ability was activatable with NO restriction at all, which is the
     sev-3 direction: a card strictly stronger than printed.

     v2.04 settled this shape for costs — an unpayable cost is INERT
     rather than free — and it is the same call. Inert is honest and
     `tools/failstates.js` reports it as "ability inert"; free is a card
     above rate that every coverage tool calls `full`. */
  else if(new RegExp(ACT_ONLY).test(tl))
    fx.activateIf = {kind:"unreadable", why:"its printed activation condition isn't modelled yet"};
  /* THE CARD MUST GRANT ITSELF THE ROUTE, and the subject of that grant is
     "this". Written without it, these matched any card that merely TALKS
     about graveyard plays: Compass of Sunken Depths ("the first card with
     watery grave you play from your graveyard each turn gets go again")
     was the only pool card either flag fired on, and it is Equipment,
     which is never played from anywhere. Under `playableFromZone` that
     false positive is a card replayable out of the graveyard against its
     printed text, so the loose read stopped being harmless the moment
     anything consumed the flag.

     No pool card sets either flag now, and that is the honest answer
     rather than a gap: Gravy Bones grants the graveyard route through his
     HERO ABILITY, and Crouching Tiger's banish route is a `_playTurn`
     stamp at mint time. The flags stay because the shape is real in FaB
     and a future set will print it. */
  if(/\b(?:play|played)\b[^.]{0,20}\bthis\b[^.]{0,30}?\bfrom (?:your |the |its owner'?s )?graveyard/.test(tl)
     || /\bthis\b[^.]{0,30}?\b(?:may|can) be played from (?:your |the )?graveyard/.test(tl)) fx.fromGY = true;
  if(/\b(?:play|played)\b[^.]{0,20}\bthis\b[^.]{0,30}?\bfrom (?:your |the |its owner'?s )?banish/.test(tl)
     || /\bthis\b[^.]{0,30}?\b(?:may|can) be played from (?:your |the )?banish/.test(tl)) fx.fromBan = true;
  /* the enabler half: "you may put an arrow from your hand face-up into
     your arsenal". Read the SUBJECT so a card that says "an arrow" cannot
     put a non-arrow; anything else is left unclaimed.

     THIS MUST BE READ BEFORE THE SELF-PUMP FALLBACK BELOW. Bull's Eye
     Bracers' rider is "It gains +1{p} until end of turn", where "it" is the
     ARROW that was just put — not the equipment. The fallback scans the whole
     text for "gains +N{p}" and was setting fx.self = 1, so the bracers
     themselves gained the power the arrow is printed to get. That is exactly
     the VALUE-DOUBLED/wrong-subject shape `npm run fairness` exists to catch. */
  /* ---- BRAVO'S TURN-UP (v3.72) --------------------------------------
     "Action - {r}{r}, {t}: Turn a face-down card in your arsenal face-up.
      If it has crush, it gets +2{p} and dominate this turn. Go again"

     HIS DECK READS 100% AND HIS HERO READ 0% — the sharpest illustration
     in the pool of why deck coverage was never the binding constraint.
     And it needed no new machinery: Azalea's v3.71 build already turns a
     card face up, fires its triggers and stamps a conditional bonus onto
     it. What is new is the EVENT and the keyword test.

     A WHOLE-CARD READER for the same reason `arsCycle` is one: "IT" names
     the card the first sentence turned, and the clause splitter breaks on
     the period. The grant shares `arsGrant` with Azalea's, so there is
     one reader of that printed sentence and not two.

     THE GRANT IS OPTIONAL AND THE TURN IS NOT. An unreadable grant leaves
     the turn-up working and the clause `skip`, so the audit still reports
     it — where a card whose whole payload is the grant would refuse. */
  {
    const ti = fx.clauses.findIndex(c => ARS_TURN.test(c.t.trim()));
    if(ti >= 0){
      let grant = null, gi = -1;
      fx.clauses.forEach((c, i) => {
        const g2 = arsGrant(c.t);
        if(g2 && !grant){ grant = g2; gi = i; }
      });
      fx.ops = [...fx.ops, ["arsTurn", grant]];
      [ti, gi].forEach(i => { if(i >= 0 && fx.clauses[i].st === "skip") fx.clauses[i].st = "run"; });
    }
  }
  /* ---- CROW'S NEST — HER SPECIALIZATION (v3.72) ---------------------
     "Whenever an arrow is put face-up into your arsenal FROM YOUR DECK,
      you may pay {r}. If you do, put an aim counter on it."

     THE TRIGGER HAD NO SOURCE UNTIL v3.71. Nothing in the pool put a card
     face-up into the arsenal from the DECK, so her specialization watched
     for an event that could not happen — and it is the pool's ONLY source
     of aim counters, which three of her arrows read. A whole family, dead
     behind one hero ability.

     A WHOLE-CARD READER, because the two halves arrive as separate clauses
     ("if you do" names the first one's payment) — the place `optCost` pairs
     its halves and `arsCycle` folds its grant.

     "IT" IS THE ARROW THAT WAS PUT, not the Quiver watching it. The
     payload goes back through `classifyClause` so it shares every reader,
     and the DESTINATION is decided here, where the whole card is visible —
     v3.66's rule about the sharpened sword, and v2.33's about the Bracers.
     Read off the piece alone, `["aim",1]` lands on whatever is on the
     chain, which is a different card on a different turn. */
  {
    const tm = fx.clauses.map(c => c.t.toLowerCase().match(
      /^whenever an? ([a-z]+) is put face.?up into your arsenal from your deck, you may pay ((?:\{r\})+)$/));
    const ti = tm.findIndex(Boolean);
    if(ti >= 0){
      const ri = fx.clauses.findIndex(c => /^if you do,/i.test(c.t));
      const rc = ri >= 0 ? classifyClause(fx.clauses[ri].t.toLowerCase().replace(/^if you do,\s*/, "")) : null;
      /* AN UNREADABLE PAYLOAD REFUSES THE WHOLE TRIGGER (v2.29). A cost
         with its reward missing is a card that charges for nothing. */
      if(rc && rc.status === "run" && rc.ops && rc.ops.length && !rc.cond){
        fx.arsUpDeck = {
          tt: tm[ti][1],
          pay: (tm[ti][2].match(/\{r\}/g) || []).length,
          ops: rc.ops.map(op => op[0] === "aim" ? ["aim", op[1], "arsenal"] : op)
        };
        [ti, ri].forEach(i => { if(i >= 0 && fx.clauses[i].st === "skip") fx.clauses[i].st = "run"; });
      }
    }
  }
  /* ---- "IF IT'S <CLASS>, …" ON A SOUL PUT (v4.01) ------------------
     HALO OF ILLUMINATION — "Put a card from your hand into your soul. If
     it's Light, draw a card."

     "IT" IS THE CARD THAT WAS PUT, never the equipment (v2.33's Bull's
     Eye Bracers, v3.47's Scuttle Toes, v3.92's banish riders — fourth
     time). So it cannot be an `fx.conds` entry, which `execute` answers
     about the RESOLVING card: it rides on the pick's spec and is asked
     in `applyAnswer`, where the chosen card is in hand.

     THE TWO SENTENCES ARRIVE AS SEPARATE CLAUSES — the splitter breaks on
     the period — so they are paired HERE, where the whole card is
     visible. Same place and reason `optCost` pairs its halves (v2.28).

     THE CLASS IS READ OFF THE PRINTED WORD and tested through
     `promptFilter`'s `ty`, which reads the STRUCTURED ARRAY (v2.39: `tt`
     is a display string and the two disagree on five records). One
     reader, so a class means the same thing in a filter and in a rider.

     AN UNREADABLE PAYLOAD REFUSES THE RIDER AND KEEPS THE PUT (v2.29,
     v3.10): the head still lands, the card is weaker than printed rather
     than guessed at, and the clause stays `skip` so the audit says so. */
  {
    /* TWO SHAPES REACH THIS, AND THE SECOND IS THE CARD ITSELF (v4.01).
       On the POWCARD the put is a clause of its own — `build.js` strips
       the cost prefix — so it matches directly. On the CARD the put lives
       INSIDE the activation line, which `classifyClause` files `noop`, so
       the rider's clause would report unread on a card whose ability is
       fully built. That is v3.21's one-sided ledger: under-reporting is
       the safe direction only while somebody is looking, and the audit
       is looking.

       THE CREDIT IS CONDITIONAL ON THE ROUTE EXISTING — `parseHeroPower`
       answering is what makes `build.js` build a powCard at all, and
       crediting a clause whose ability nothing can offer is the no-op
       blind spot (v3.63's guard, same shape one route over). */
    const soulPut = t => /^put (?:a|an|one) card from your hand into your (?:hero'?s? )?soul\.?$/i.test(t)
                      || (/:\s*put (?:a|an|one) card from your hand into your (?:hero'?s? )?soul\.?$/i.test(t)
                          && !!parseHeroPower(card.tx || "", true));
    const pi = fx.clauses.findIndex(c => soulPut(clean(c.t)));
    if(pi >= 0){
      const ri = fx.clauses.findIndex(c =>
        /^if it(?:'|\u2019)?s? (?:is )?[a-z]+, /i.test(clean(c.t)));
      const rm = ri >= 0 ? clean(fx.clauses[ri].t)
        .match(/^if it(?:'|\u2019)?s? (?:is )?([a-z]+),\s*(.+?)\.?$/i) : null;
      const rc = rm ? classifyClause(rm[2].toLowerCase()) : null;
      if(rc && rc.status === "run" && rc.ops && rc.ops.length && !rc.cond && !rc.onHit){
        const put = (fx.ops || []).find(o => o[0] === "pickPrompt" && o[1] && o[1].to === "soul");
        /* THE OP EXISTS ONLY ON THE POWCARD'S PARSE. On the card's own,
           the put is inside a `noop`ed activation line — so the rider is
           CREDITED as read (the powCard carries it, and `execute`
           re-reads that) without being attached twice. Attaching it here
           as well would be `VALUE-DOUBLED` on the fairness sweep's own
           terms if any op ever reached both. */
        if(put) put[1].classRider = {cls: rm[1].toLowerCase(), ops: rc.ops};
        if(fx.clauses[ri].st === "skip") fx.clauses[ri].st = "run";
      }
    }
  }
  /* ---- AZALEA'S ARSENAL CYCLE (v3.71) ------------------------------
     THE HERO ABILITY IS THE DECK. Her whole package is the FACE-UP
     arsenal — Swift Shot, Dry Powder Shot and Entangling Shot each print
     "when this is put face-up into your arsenal", Bull's Eye Bracers and
     Death Dealer are enablers, and Crow's Nest watches for an arrow put
     face-up FROM YOUR DECK. Nothing in the pool put a card there from the
     deck, so her specialization had no source and her hero did nothing at
     all: `parseHeroPower` refused the line, so `build.js` built her no
     powCard. Read the hero ability before the cards (v2.55, Kayo).

     ONE READER FOR THREE SENTENCES, and it is a whole-card reader because
     two of them REACH ACROSS the split: "if you DO" names the first
     sentence's put and "IT" names the second's card. The clause splitter
     breaks on the period, so `classifyClause` sees one at a time and can
     answer neither — the same reason `optCost` pairs its halves here and
     Sharpen folds its wipe here (v3.66).

     IT REFUSES UNLESS BOTH HALVES READ. Sentence 1 alone is a card put on
     the bottom of the deck for nothing: a DRAWBACK with its payoff
     dropped, which is worse than an honest refusal (v2.29). */
  {
    const ci = fx.clauses.findIndex(c => CYC_BOTTOM.test(c.t));
    const pi = fx.clauses.findIndex(c => CYC_PUT.test(c.t));
    if(ci >= 0 && pi >= 0){
      /* "IF IT'S AN ARROW, IT GETS DOMINATE UNTIL END OF TURN." "It" is
         the card that was PUT, not the hero and not the card that left —
         v2.33's Bull's Eye Bracers trap and v3.47's Scuttle Toes, third
         outing. Both the subject and the keyword come off the printed
         line; neither is assumed. */
      let grant = null, gi = -1;
      fx.clauses.forEach((c, i) => {
        const g2 = arsGrant(c.t);
        if(g2 && !grant){ grant = g2; gi = i; }
      });
      /* An unreadable grant drops the GRANT and keeps the cycle, because
         the cycle is the mechanism and reads on its own — `arsGrant`
         refuses rather than guessing, and the clause stays `skip` so the
         audit still reports the gap. */
      fx.ops = [...fx.ops, ["arsCycle", grant]];
      [ci, pi, gi].forEach(i => { if(i >= 0 && fx.clauses[i].st === "skip") fx.clauses[i].st = "run"; });
    }
  }
  const apm = tl.match(/you may put an? ([a-z ]+?) (?:card )?from your hand face.?up into your arsenal/)
           || tl.match(/you may put an? ([a-z ]+?) (?:card )?face.?up into your arsenal/);
  if(apm){
    const subj = apm[1].trim();
    if(/^arrows?$/.test(subj)){
      fx.arsenalPut = {filter:{tt:"arrow"}};
      /* THE CLAUSE LEDGER, TOLD. This reader runs over the whole card
         AFTER the clause router has already filed "You may put an arrow
         from your hand face-up into your arsenal" as `skip`, so Call in
         the Big Guns sat at `part` with a mechanic that is genuinely
         built and now genuinely fires. Same correction the "If you do"
         rider below makes, and made for the same reason: the ledger
         should say what the engine does.

         ONLY EVER FLIPPED WHERE THE PUT WAS ACTUALLY CLAIMED — inside
         this branch, after `fx.arsenalPut` is set. A blanket flip would
         mark the clause read on a card whose subject this reader
         refused, which is the audit lying in the expensive direction.
         Equipment and weapons reach the same mechanic through their
         ability line, which the router already files `noop`, so this
         only ever matches the plain printed sentence. */
      const pc = fx.clauses.find(c => c.st === "skip" && ARS_PUT.test(c.t));
      if(pc) pc.st = "run";
      /* TWO DIFFERENT GATES, and they are not the same question. Call in the
         Big Guns just puts, so it needs a FREE SLOT. Bull's Eye Bracers and
         Death Dealer both print "if you have no cards in your arsenal", which
         means ZERO — with a second slot (New Horizon, not in this pool) they
         would need BOTH empty. Ruling, user 2026-07-28. */
      if(/if you have no cards in your arsenal/.test(tl)) fx.arsenalPut.needEmpty = true;
      /* Bull's Eye Bracers: "It gains +1{p} until end of turn." "It" is the
         put card, so this is a second STAMP on the arrow on top of the
         arrow's own arsenal trigger, not an effect on the source. "Until end
         of turn" and "this turn" are the same duration in the CR. */
      const stm = tl.match(/\bit (?:gains?|gets?)\s*\+(\d+)\s*\{p\}\s*until end of turn/);
      if(stm) fx.arsenalPut.stamp = [["self", +stm[1]]];
      /* Death Dealer: "If you do, draw a card." The rider hangs off the put
         ACTUALLY HAPPENING — prompts.js only returns `ops` when cards moved,
         which is the v2.04 rule that keeps a declined optional from paying. */
      const rdm = tl.match(/into your arsenal\.\s*if you do,\s*([^.]+)\./);
      if(rdm){
        const rc = classifyClause(rdm[1]);
        if(rc && rc.status === "run" && rc.ops && rc.ops.length && !rc.cond){
          fx.arsenalPut.ops = rc.ops;
          /* The clause ledger runs BEFORE this reader, so "If you do, draw a
             card" was filed as skip and held Death Dealer at `part`. It is
             genuinely wired — it rides on the prompt as the put's rider — so
             the ledger is corrected here rather than left understating it.
             Only ever flipped when the ops were actually claimed above. */
          const ic = fx.clauses.find(c => c.st === "skip" && /if you do/i.test(c.t));
          if(ic) ic.st = "run";
        }
      }
    }
  }
  /* ---- THE WHOLE-TEXT SELF-PUMP FALLBACK IS RETIRED (v5.02) ------------
     It scanned the WHOLE text of a non-attack for "gets/gains +N{p}" and,
     when no op had read that number, queued it as a pump for the next
     attack. Five versions (v2.30, v3.00, v3.72, v3.87, and every
     `pumpRead` widening) each found it reading a number SOME OTHER reader
     already owned, and each answer was to tell it about one more list.

     CENSUSED OVER THE PINNED POOL BEFORE DELETING IT: 20 records reached
     it and not one was a pump the parser had failed to read. Every one
     was a number another reader owns or deliberately refuses —
       * a `noop`ed ACTIVATION line (Concealed Object, Cutty Shark,
         Swiftstrike Bracers, Tearing Shuko): the powCard reads that line,
         and Concealed Object and Cutty Shark queued a free, untargeted +1
         for the next attack on being PLAYED, on top of the ability;
       * a standing static (The Suspense is Killing Me's `fx.firstAtk`,
         v4.83): its first attack got +2 where it prints +1;
       * a token's attack trigger (Courage's `atkTrigger`), a modal
         reaction's modes (Pummel, Two Sides — overridden by the chosen
         mode, so inert), a refused reaction line (Bait, v3.63), and eight
         HERO records whose clauses other readers own.
     A pump no reader has read is a `skip` clause, and the audit reports
     it — which is the honest direction (v2.29). A reader that only ever
     answers when it is WRONG is dead rules code wearing a safety net
     (v4.11). `test/selfpump.test.js` holds the pool to it. */
  /* An activated ability on a card in HAND. It deliberately did NOT touch
     `tier` from v2.63 to v3.05 — "the audit keeps reporting Agile Windup
     as unread UNTIL ITS CLAUSE IS PROPERLY CONSUMED", which is the
     never-parse-ahead-of-wiring rule holding the line while only the
     parser could read it.

     IT IS CONSUMED NOW, on both boards: `effects.handAbilityOK` and
     `effects.activateHandAbility` are the shared route, and judge.js
     activates one with `{t:"activate", uid, from:"hand"}`. So the clause
     is marked read, which is what that comment was waiting for.

     THE CLAUSE, NOT THE CARD. Only the ability's own line is credited —
     a card whose OTHER text is still unread stays `part`, and Rally the
     Coast Guard's printed restriction is a separate clause that is read
     on its own account (`fx.activateIf`). */
  fx.handAbility = parseHandAbility(card);
  if(fx.handAbility){
    const HA = /^(?:once per turn )?instant\s*[-—]/i;
    fx.clauses.forEach(cl => { if(cl.st === "skip" && HA.test(cl.t)) cl.st = "run"; });
  }
  /* AN ACTIVATED ATTACK REACTION IS READ BY `parseHeroPower`, NOT HERE
     (v3.63) — `classifyClause` refuses the line on purpose, so the generic
     matchers below cannot claim it INCLUDING ITS COST (v3.59). Now that
     the route exists on both boards, leaving the clause `skip` under-reports
     a card that works: v3.21's one-sided ledger, and "under-reporting is the
     safe direction only while somebody is looking".

     THE CREDIT IS CONDITIONAL ON THE READER ANSWERING, which is the whole
     difference between this and a `noop`. Danger Digits' payload refuses
     (its subject is a chosen dagger and it prints a drawback) and Boltyn's
     cost is a soul banish nothing builds — `parseHeroPower` returns null
     for both, so neither is credited and both stay honestly unfinished.
     Same shape and same guard as `handAbility` directly above. */
  {
    const rxAb = parseHeroPower(card.tx || "", true);
    if(rxAb && rxAb.kind === "attackRx"){
      const RA = /^(?:once per turn )?attack reaction\s*[-—]/i;
      fx.clauses.forEach(cl => { if(cl.st === "skip" && RA.test(cl.t)) cl.st = "run"; });
    }
  }
  const runs = fx.clauses.filter(x=>x.st!=="skip").length;
  fx.tier = fx.clauses.length===0 ? "full" : runs===fx.clauses.length ? "full" : runs>0 ? "part" : "none";
  /* `onHitHero` COUNTS TOO (v3.45). Splitting the on-hit list by its
     printed subject left this asking only half the question, and six
     cards whose ONLY payload is hero-gated — Strongest Survive x3, Drill
     Shot, Searing Shot, Rush of Power — flipped to `playable: false`.
     That is the trainer's "no scripted effect yet" refusal, and it was
     caught by the audit diff rather than by a drill. When you split a
     list, grep for everyone who was reading the whole of it. */
  /* AND A JAB IS A PAYLOAD (v4.38). The powCard's own clauses are the
     three sentences with no activation prefix, so `classifyClause`
     refuses all three on their own — without this the piece would build
     an ability the trainer then dims as "no scripted effect yet". */
  fx.playable = !!fx.daggerJab
             || fx.ops.length>0 || fx.onHit.length>0 || (fx.onHitHero||[]).length>0
             || (fx.onAtkHero||[]).length>0 || (fx.onDeath||[]).length>0
             || (fx.onLeave||[]).length>0
             || fx.conds.length>0 || !!fx.perm || fx.ga;
  FXMEMO.set(key,fx);
  return fx;
}
function parseHeroPower(tx, allowDestroy){
  const t = clean(tx);
  /* "REACTION" CONTAINS "ACTION", AND THIS MATCH WAS UNANCHORED (v3.63).
     `clean` collapses the newlines, so the reader cannot anchor on `^`
     and never did — which meant "Attack Reaction - Destroy this: …"
     matched on the `action` inside RE-ACTION and came back
     `kind: "action"`. Driven through `build.js`: Prey Spotters and
     Stalker's Steps were BUILT as action-speed abilities and offered in
     the action phase, where their printed window is the attack-reaction
     step. Sev-3 "illegal play allowed", and Stalker's Steps granted go
     again — an action point — off an ability with no attack to target.

     v2.44 named this trap and v3.30 hit it again in `nextTurnBars`; here
     it had been live since equipment abilities got a route. The guard
     v3.59 put in `classifyClause` kept the COVERAGE TIER honest and could
     never reach this, because this reader runs its own regex over the raw
     text — a refusal asserted in one function and not driven in the other.

     No lookbehind: this ships to a phone as authored, so the preceding
     character is CONSUMED instead. `[^a-z]` under /i excludes upper case
     too, which is the point — the `e` of "Reaction" must not qualify. */
  const m = t.match(/(?:^|[^a-z])(once per turn )?(attack reaction|action|instant)\s*[-—]*\s*([^:]{0,40}?):\s*([^.]+)/i);
  if(!m) return null;
  const costStr = (m[3]||"").trim();
  /* ONE NAME FOR THE WINDOW. "attack reaction" is the printed spelling and
     `attackRx` is what build.js stamps and judge.js gates on, so it is
     normalised HERE rather than at each of the three consumers — two
     spellings of one fact is the drift this project names on every page. */
  const kind = m[2].toLowerCase() === "attack reaction" ? "attackRx" : m[2].toLowerCase();
  const sd = allowDestroy && /\bdestroy\b/i.test(costStr);
  /* A COUNTER COST IS THE ONE "REMOVE" THIS READER ACCEPTS (v3.39), and
     it is narrow for the same reason the arsenal put is (v2.34): a broad
     relaxation would raise the tier of cards nothing wires, which is the
     "never parse ahead of wiring" rule that has already cost a real bug.

     Blaze prints "Remove X energy counters from Blaze:", and X is not a
     free variable — the player picks a card and X is that card's own
     arcane damage, so the amount is settled by the CHOICE rather than
     asked for up front. `ctr` names the counter; the cost in RESOURCES is
     zero, because counters are what it spends. */
  const ctrM = costStr.match(/^remove (x|\d+) ([a-z]+) counters? from /i);
  if(ctrM){
    const eff0 = classifyClause(m[4]);
    if(!eff0 || eff0.status !== "run") return null;
    const after0 = t.slice(m.index + m[0].length);
    return {cost: 0, ga: /^\.?\s*go again/i.test(after0), sd: false,
            kind,
            ctr: {kind: ctrM[2].toLowerCase(), x: /^x$/i.test(ctrM[1]) ? "x" : +ctrM[1]},
            eff: m[4].trim(),
            label: (m[1] ? "once/turn: " : "") + m[4].trim()};
  }
  /* A SOUL BANISH IS THE SECOND COST THIS READER ACCEPTS (v3.74), and it
     is narrow for the same reason the counter cost is: a broad relaxation
     raises the tier of cards nothing wires.

     BOLTYN'S ONE MECHANIC IS THE SOUL. "Attack Reaction - Banish a card
     from your soul: Target attack with {p} greater than its base gets go
     again" is Bolt'n Boots' shape with a different cost — the `pumped`
     atom and the whole attack-reaction route already exist (v3.63), and
     this refusal was the only thing between him and the ability.

     THE COST IS ZERO IN RESOURCES, because it is paid in soul cards. It
     rides on the powCard as `_soulCost` and is charged on activation —
     a LEGALITY, refused before the ability resolves (v3.11), because
     refusing afterwards costs the player an activation the rules never
     allowed. */
  /* "BANISH THIS AND …" IS THE SAME COST WITH THE SOURCE ADDED (v3.79).
     Radiant Touch prints "Instant - Banish THIS AND a card from your
     soul: Prevent the next 2 damage…" — one printed `banish` governing
     two objects, so it is this matcher with an optional middle rather
     than a second reader. Its payload (`ward 2`) has read since v3.67 and
     the soul cost since v3.74: the ONLY thing between the card and the
     table was that the anchor demanded the soul be the whole cost.

     THE SELF-BANISH IS THE DRAWBACK AND IT MUST LAND. A prevention pool
     you can raise every turn for one soul card is a different card; the
     piece leaving for good is the price. Dropping it is the free-ability
     bug v2.04 fixed, one cost over. */
  /* AND WITH RESOURCES IN FRONT, IN A SOUL CALLED BY THE HERO'S NAME (v6.47). Prism prints
     "Once per Turn Instant - {r}{r}, banish a card from Prism's soul: Awaken target figment
     you control." The pips are the resource cost, counted; the soul is the hero's own (her
     name, possessive, is the only other owner a soul has). Nothing else moves. */
  /* PIPS COUNTED, A MONIKER READ AS ITS HERO (P5e): {r}{r} is a cost of 2, and "Prism's soul" names Prism, Advent of
     Thrones by her moniker. Driven in test/cr2a.test.js.
     CR 2.2.3 (verbatim): "The printed cost of an activated ability is expressed as {r} symbols as part of the
        description of the ability, where the number of {r} symbols dictates the printed cost. If there are no
        resource symbols, then the printed cost is 0. The printed cost defines the base resource cost of the ability."
     CR 2.2.5 (verbatim): "The visual expression in {r} symbols and the numerical expression of cost are functionally
        identical."
     CR 2.7.3 (verbatim): "If an object has a name that is a personal name, that name determines the object's moniker
        - the most significant identifier of the object's name. A personal name is typically written in the format
        "[HONORIFIC?] [MONIKER] [LAST?] [, SUFFIX?]," where HONORIFIC (if any) is one or more name honorifics, MONIKER
        is the moniker of the name, LAST (if any) is one or more middle and/or last names, and SUFFIX (if any) is a
        title or nickname written after a comma."
     CR 2.7.3b (verbatim): "If two objects have different names, they may have the same moniker. An effect that refers
        to an object using a moniker may refer to two or more objects with different names but the same moniker." */
  const pipM = costStr.match(/^((?:\{r\})+),\s*(banish .*)$/i);
  const pips = pipM ? (pipM[1].match(/\{r\}/gi) || []).length : 0;
  const soulM = (pipM ? pipM[2] : costStr).match(/^banish (this and )?(a|an|one|two|three|\d+) cards? from (?:your|[a-z][a-z' -]*'s) (?:hero'?s? )?soul$/i);
  if(soulM){
    /* "…: ATTACK" MAKES THE SOURCE ATTACK, a route this reader does not build (v6.47). With
       the pips allowed, Teklovossen's "{r}{r}{r}, banish 2 cards from your soul: Attack" read
       ACROSS its line break as "the opponent discards a card": refused, as it was before. */
    if(/^attack\b/i.test(String(m[4] || "").trim())) return null;
    const eff1 = classifyClause(m[4]);
    if(!eff1 || eff1.status !== "run" || eff1.cond || eff1.onHit) return null;
    const after1 = t.slice(m.index + m[0].length);
    const nSoul = {a:1, an:1, one:1, two:2, three:3}[soulM[2].toLowerCase()] || +soulM[2];
    const selfB = !!soulM[1];
    return {cost: pips, ga: /^\.?\s*go again/i.test(after1), sd: false, kind,
            soul: nSoul, selfBanish: selfB, eff: m[4].trim(),
            label: (m[1] ? "once/turn: " : "") + (pips ? "{r}".repeat(pips) + ", " : "") + "banish "
                 + (selfB ? "this and " : "") + nSoul
                 + " from your soul: " + m[4].trim()};
  }
  /* A NAMED BOARD PERMANENT IS THE THIRD COST THIS READER ACCEPTS (v3.86),
     and it is named for the same reason the counter cost (v3.39) and the
     soul banish (v3.74) are: a broad relaxation raises the tier of cards
     nothing wires.

     GRAVY BONES' ABILITY IS THE POOL'S ONLY ONE. Measured across all 797
     records: 39 print an activation cost containing "destroy", and
     **38 of them destroy THIS** — the source, which is the `sd` flag
     below. His is the single record whose cost destroys a card SOMEWHERE
     ELSE, and the guard underneath refused the whole line for it, so his
     hero ability was inert while his deck read 100%.

     THE NAME KEEPS ITS PRINTED CAPITALISATION (v3.53). `costStr` comes off
     the raw cleaned text rather than the lowercased clause, because a
     proper noun is the only thing separating a token's NAME from a common
     noun — and matched lowercased, this claims "destroy a card you
     control" as a name.

     THE TAP NEEDS NOTHING HERE. `tapsToActivate` reads the hero's own
     printed line for the `{t}` in the cost half (v3.48), and Gravy's line
     is the shape it already answers for; carrying the tap a second time
     would be two records of one fact. */
  /* AND THE SECOND OBJECT IS AN OPTIONAL MIDDLE, NOT A SECOND READER
     (v4.55) — v3.79's Radiant Touch move one cost verb over.

         "Instant - Destroy this AND A RUNECHANT YOU CONTROL: Prevent the
          next 1 arcane damage that would be dealt to you this turn."
                                        — RUNEBLEED ROBE, Viserai's Chest

     THE SECOND HALF OF THE PRINTED COST WAS SILENTLY DROPPED, and the
     proof is that it parsed BYTE-IDENTICALLY to a control printing only
     "Destroy this:" — same cost, same `sd`, same label. So the ability
     was offered, resolved, shattered the piece, and left on the board the
     Runechant the card is printed to spend. **Stronger than printed**, in
     the one hero whose engine IS Runechants: each one the player keeps is
     a point of arcane damage on their next swing that the card had
     already charged them for.

     NO TOOL HERE COULD SEE IT. The activation line is filed `noop` (the
     powCard is its reader, which is correct), so the card reads
     `tier: full` and coverage counts the text accounted for; and the
     one-sided fairness sweep looks for a PAYLOAD read too generously,
     never for a COST that was skipped (v4.27's fusion, one verb over).
     `test/costcensus.test.js` is what found it — every cost ATOM the pool
     prints, against the reader that accounts for it, and this was the one
     accepted cost with an atom no flag named.

     ONE RECORD, MEASURED, so the near-miss is SYNTHETIC (v3.73): the pool
     prints 29 distinct activation costs and exactly one of this shape.

     THE `{t}` GOES OPTIONAL WITH IT and that moves nothing today — no
     pool record prints a bare "destroy a <Name> you control" — but a
     required tap is a restriction the printed line does not carry, and
     Gravy Bones' own cost is pinned unchanged as the control.

     THE NAME STILL KEEPS ITS PRINTED CAPITALISATION (v3.53). `costStr`
     comes off the raw cleaned text, so "destroy a card you control" is
     refused by the `[A-Z]` — the guard that separates a token's NAME
     from a common noun, and the half a widening is most likely to lose.

     WHICH IS WHY THE VERB IS `[Dd]estroy` AND THE RULE IS NOT `/i`.
     The same printed verb arrives in two cases: Gravy's follows a pip
     ("{t}, destroy a Gold…") and is lowercase, and the Robe's OPENS the
     cost ("Destroy this and…") so the printing capitalises it. Adding
     `/i` reads both — and takes the `[A-Z]` on the name down with it,
     claiming "destroy a card you control" for a reader that would then
     look for a permanent named "card". **The case-sensitivity three
     tokens later is what the flag would delete**, so the one letter that
     legitimately varies is spelled out instead. Found by driving it: the
     first draft of this widening came back BYTE-IDENTICAL to the old
     answer, because the Robe never reached the branch at all. */
  const destM = costStr.match(/^(?:\{t\},? )?[Dd]estroy (this and )?(?:a|an|one) ([A-Z][A-Za-z'\u2019 -]*?) you control$/);
  /* AND `allowDestroy` GATES THE NEW HALF, BECAUSE A HERO DESTROYING
     "THIS" DESTROYS THE HERO (v4.14's gate, its sibling owed — v3.43:
     a guard belongs to the SHAPE, not to the version that wrote it).
     This branch never had to ask before, because it always answered
     `sd: false`; the moment it can answer TRUE it inherits the question
     every other destroy-this reader here already asks. Measured over
     797 records: no HERO prints the shape, so it is latent and drilled
     with a synthetic — and the first draft without it handed a hero
     record a self-destroying cost where the old reader had refused. */
  if(destM && destM[1] && !allowDestroy) return null;
  if(destM){
    const eff2 = classifyClause(m[4]);
    if(!eff2 || eff2.status !== "run" || eff2.cond || eff2.onHit) return null;
    const after2 = t.slice(m.index + m[0].length);
    return {cost: 0, ga: /^\.?\s*go again/i.test(after2), sd: !!destM[1], kind,
            destroyBoard: destM[2].trim(), eff: m[4].trim(),
            label: (m[1] ? "once/turn: " : "") + "destroy "
                 + (destM[1] ? "this and " : "") + "a " + destM[2].trim()
                 + ": " + m[4].trim()};
  }
  /* TURNING THE SOURCE FACE-UP IS THE FOURTH NAMED COST (v3.99), beside
     the counter cost (v3.39), the soul banish (v3.74) and the named board
     permanent (v3.86) — named rather than relaxed, for their reason: a
     broad relaxation raises the tier of cards nothing wires.

     UPHOLD TRADITION IS THE POOL'S ONLY RECORD, measured: exactly one
     card prints "turn this face-up" and exactly one carries Cloaked. Its
     printed reminder text settles what the keyword does, and reading the
     printing is the FIRST thing to try here rather than the last (v3.32,
     v3.54, v3.66, v3.78 — fifth time):

         Cloaked (Equip this face-down.)
         Instant - {r}, turn this face-up: Put a +1{p} counter on an
         aura you control with ward.

     SO THE FLIP IS A ONE-SHOT AND THE COST GUARD NEVER SAW IT. "turn
     this face-up" contains none of the words the catch-all below refuses,
     so the line fell through, `cost` was read off the {r} alone, and the
     ability became a +1{p} counter for one resource EVERY TURN, FOREVER —
     where the card grants it exactly once. Live, `tier: full`, and
     STRONGER than printed, which is the direction that steals games and
     the one the one-sided fairness sweep is built not to look in.

     THE RESOURCE HALF IS STILL READ. The cost is {r} AND the flip, so
     dropping either is a different price: charging the resource without
     the flip is today's bug, and the flip without the resource is free. */
  const flipM = costStr.match(/^((?:\{r\})*)\s*,?\s*turn this face-?up$/i);
  if(flipM){
    const eff3 = classifyClause(m[4]);
    if(!eff3 || eff3.status !== "run" || eff3.cond || eff3.onHit) return null;
    const after3 = t.slice(m.index + m[0].length);
    return {cost: (flipM[1].match(/\{r\}/gi)||[]).length, ga: /^\.?\s*go again/i.test(after3),
            sd: false, kind, flipUp: true, eff: m[4].trim(),
            label: (m[1] ? "once/turn: " : "") + "turn face-up: " + m[4].trim()};
  }
  /* "THIS" IS THE SOURCE, AND ON A REACTION ROUTE THE SOURCE IS NOT THE
     ATTACK (v3.63). An activated attack reaction resolves onto the OPEN
     LINK, so a payload whose subject is the card itself has no reading
     this engine can give: Bait prints "Once per Turn Attack Reaction - 0:
     THIS gets +1{p} and go again" on a Ranger Token AURA, and pumping the
     link with it would be deciding what "this" refers to — the golden rule
     broken on an activation line. v2.33's Bull's Eye Bracers and v3.47's
     Scuttle Toes are the same sentence about "it".

     Measured: it refuses Bait alone. The three built cards print "Target
     …" / "Mark target …", and Bait is a token NOTHING IN THE POOL CAN
     CREATE — so this costs no card today and stops `fxParse` crediting a
     line whose meaning nobody has ruled on. */
  if(kind === "attackRx" && /^(?:this|it)\b/i.test((m[4]||"").trim())) return null;
  /* A DISCARD FROM HAND IS THE FIFTH NAMED COST (v4.09), beside v3.39's
     counter, v3.74's soul banish, v3.86's named permanent and v3.99's
     turn-this-face-up. NAMED rather than relaxed, for their reason.

     IT IS THE WHOLE OF WHY ARAKNI'S TRANSFORMATION MADE HER WORSE. v3.76
     gave her six Agents to become and v3.77 recorded that every one of
     their abilities REFUSED — five on exactly this cost — so the mechanic
     fired, announced itself in the feed, swapped her whole ability half,
     and left her with an ability nothing reads. That is the no-op blind
     spot wearing a hero's face, and worse than an unbuilt card because
     the game TELLS the player something happened.

     THE SUBJECT MUST BE ONE `optFilter` CAN PIN, which is what keeps this
     a reading rather than a guess: a cost whose subject the reader cannot
     name is a cost a player could pay wrongly (v3.53). An unreadable one
     falls through to the refusal below exactly as before. */
  /* AND IT MAY CARRY A SECOND OBJECT (v4.14). Carrion Crown prints
     "Action - Discard an ally, DESTROY THIS: Draw a card" — the pool's
     ONLY compound activation cost, measured across every record: four
     distinct discard-bearing costs, and this is the one with a second
     half. v3.79's Radiant Touch is the same shape read from the other
     end ("Banish THIS AND a card from your soul") and its note is the
     ruling here too: *one optional middle — it is the same cost with a
     second object, not a second reader.*

     THE SECOND OBJECT IS `destroy this` AND NOTHING ELSE. Anything wider
     re-opens the guard below, which refuses a destroy cost that does not
     name the source (v3.86's measurement: 38 of the pool's 39 say
     "destroy this", and the one that does not is Gravy Bones' named
     permanent, read by its own reader).

     AND `allowDestroy` STILL GATES IT. The HERO builder passes false, so
     a hero printing this shape is refused exactly as before — the flag
     decides whether a self-destroy is payable at all, and this reader
     must not be the door around it. */
  {
    const dcm = costStr.match(/^discard (an?|another) ([a-z][a-z -]*?)(, destroy this)?$/i);
    if(dcm && (!dcm[3] || allowDestroy)){
      const filt = dcm[2] && optFilter(dcm[1] + " " + dcm[2]);
      if(!filt) return null;
      const eff2 = classifyClause(m[4]);
      if(!eff2 || eff2.status !== "run") return null;
      return {cost: 0, ga: /^\.?\s*go again/i.test(t.slice(m.index + m[0].length)),
              sd: !!dcm[3], kind, discardCost: {filter: filt, subject: dcm[2].trim()},
              eff: m[4].trim(),
              label: (m[1] ? "once/turn: " : "") + "discard " + dcm[2].trim()
                     + (dcm[3] ? ", destroy this" : "") + ": " + m[4].trim()};
    }
  }
  if(!sd && /(discard|banish|remove|destroy|sacrifice|put |reveal|soul|life|\{h\})/i.test(costStr)) return null;
  if(sd && /(discard|banish|remove|sacrifice|put |reveal|soul|life|\{h\})/i.test(costStr)) return null;
  /* A SECOND DESTROY OBJECT THIS READER CANNOT NAME REFUSES THE WHOLE LINE
     (v4.55) — READ WHOLE OR REFUSE (v2.29).

     `sd` two guards up is a LOOSE test for the word "destroy" anywhere in
     the cost, which is what let the Robe's "Destroy this AND A RUNECHANT
     YOU CONTROL" fall through here and read as a bare `destroy this`:
     the piece shattered, the Runechant stayed, and the second half of a
     printed cost was simply free. The `destM` branch above reads that
     shape in full now — and anything of the shape it CANNOT read must
     not be handed to the loose reader instead, because half a cost paid
     is the free-ability bug v2.04 fixed, one object over.

     LATENT AND MEASURED: the pool prints 29 distinct activation costs and
     exactly one names a second destroy object, which `destM` claims. So
     this guard changes no pool record today and refuses the day one
     arrives that `destM` cannot name — weaker than printed and VISIBLE
     in the audit, which is the direction v2.29 chose for every cost this
     reader will not guess at. A synthetic near-miss drills it, because
     no real card can express the counterexample (v3.73). */
  if(sd && /^destroy this and /i.test(costStr)) return null;
  const dm = costStr.match(/(\d+)/);
  const rsym = (costStr.match(/\{r\}/gi)||[]).length;
  /* A CHI PIP IS A RESOURCE PIP PLUS A RESTRICTION (v4.54). Enigma prints
     "Once per Turn Instant - {c}{c}{c}: …" and the count above sees no
     digit and no {r}, so her ability read **cost 0** — free, once a turn,
     forever, on both boards. Latent only because the PAYLOAD refused and
     `build.js` therefore built her no powCard at all; reading the payload
     without this would have SHIPPED the free ability, which is v2.04's
     free-ability bug arriving through the door a fix opened.

     THREE CHI IS THREE POINTS OUT OF THE POOL, so it counts into `cost`
     like any pip and every cost reader, payment sheet and charge site is
     untouched. What the symbol adds is `chi` — how many of those points
     must BE Chi — which is a LEGALITY both boards refuse before the
     ability resolves (v3.11, v3.99). Read as plain resources instead, her
     ability becomes "pitch any blue card" and the transcend loop her deck
     is built around is decoration: STRONGER than printed, the direction
     that steals games. */
  const csym = (costStr.match(/\{c\}/gi)||[]).length;
  const cost = dm ? +dm[1] : rsym + csym;
  const eff = classifyClause(m[4]);
  /* AN X PIP IS PAID PER X, AND X MUST BE SETTLED BY THE PAYLOAD (v4.71).
     The count above sees no digit and no {r} in "{x}{x}", so Beckoning
     Haunt's "{x}{x}{r}" read as COST 1 — X silently FREE. Latent only
     because its payload refused; reading the payload without this would
     have shipped the free X, which is Enigma's {c} story (v4.54) one
     symbol over.

     So the pips are COUNTED (`x`) and COUPLED: a cost with X pips is read
     only when its payload is a pick whose choice settles X (`xOf`), and a
     payload that settles an X nothing charges is refused too. Measured:
     the pool prints exactly ONE activation cost with {x}. */
  const xsym = (costStr.match(/\{x\}/gi)||[]).length;
  const xPick = !!(eff && eff.status === "run"
    && (eff.ops || []).some(o => o[0] === "pickPrompt" && o[1] && o[1].xOf));
  if(!!xsym !== xPick) return null;
  /* THE ARSENAL PUT IS THE ONE CONDITIONAL SHAPE THIS READER ACCEPTS (v2.34).
     Bull's Eye Bracers and Death Dealer both print "If you have no cards in
     your arsenal, you may put an arrow card ... into your arsenal", so
     classifyClause hands back a conditional (or nothing) and the guard below
     dropped the whole ability — both were silently INERT.

     It is safe to let exactly this through because the powCard carries the
     ability's whole printed line and `execute` re-reads it with fxParse, which
     DOES read the gate (`arsenalPut.needEmpty`) and the riders. The guard is
     deliberately not loosened any further: a broad relaxation would raise the
     tier of cards nothing wires, which is the "never parse ahead of wiring"
     rule that has cost a real bug before. */
  /* THE ARSENAL CYCLE IS THE SECOND (v3.71), and it is here for exactly
     the reason the put is: its reader is a WHOLE-CARD one in `fxParse`,
     because two of Azalea's three sentences reach across the clause split
     ("if you do", "it"). The powCard carries her whole printed line and
     `execute` re-reads it, so nothing is lost by this reader answering on
     the first sentence alone. A NAMED pattern, never a relaxation of the
     guard below — that is the never-parse-ahead-of-wiring rule. */
  /* THE TARGETED JAB IS THE THIRD (v4.38), and it is here for the reason
     the two above are: its reader is a WHOLE-CARD one in `fxParse`,
     because all three of Danger Digits' sentences reach across the clause
     split ("this way", "the dagger"). The powCard carries the ability's
     whole printed line and `execute` re-reads it, so nothing is lost by
     this reader answering on the first sentence alone.

     A NAMED PATTERN, NEVER A RELAXATION of the guard below — that is the
     never-parse-ahead-of-wiring rule, and it is what keeps `classifyClause`'s
     own v3.63 refusal intact for every other third-person "deals". */
  /* AND THE SUBJECT MUST BE ONE `optFilter` CAN PIN (v3.53, v4.09's rule
     one shape over). Accepting the SENTENCE alone would build a powCard
     whose whole-card fold then refuses — an ability offered, activated,
     and paying its destroy for nothing, which is the free-ability shape
     v2.04 fixed. The two readers ask the same question, so the offer and
     the resolution cannot disagree. */
  const _jabM = m[4].trim().match(JAB_HEAD);
  /* THE SELF-COUNTER FILL IS THE FOURTH (v4.63) — "If this has no steam
     counters, put a steam counter on it". Its reader is `classifyClause`'s
     own whole-clause rule, which answers with the gate as a CONDITION, and
     that is exactly what the guard below refuses by design. A NAMED shape,
     never a relaxation: the powCard carries the ability's whole printed
     line and `execute` re-reads it, so the gate is honoured by the
     condition loop, and the legality asks the same parse
     (`abCtrGateFails`). Accepted only when every op the clause emits is a
     `ctrSrc` — the one shape measured, on the one pool record that prints
     it — and THAT IS THE WHOLE TEST. The first draft also asked for a
     `noCtr:` gate, a present gate and no on-hit flag, and all three came
     back SILENT under sabotage: `ctrSrc` has exactly one emitter, the
     whole-clause rule, which always carries that gate and never an on-hit
     one, and an UNGATED run is accepted by the ordinary guard below anyway.
     A guard that cannot refuse anything is dead code that reads like a rule
     (v4.11), so the PREMISE is a drill instead (test/steamline.test.js) and
     a second emitter fails a test rather than quietly reaching this door. */
  const ctrFill = !!(eff && eff.status === "run" && eff.ops.every(o => o[0] === "ctrSrc"));
  const arsPut = ARS_PUT.test(m[4]) || CYC_BOTTOM.test(m[4].trim()) || ARS_TURN.test(m[4].trim())
              || !!(_jabM && optFilter(_jabM[1].trim())) || ctrFill;
  if(!arsPut && (!eff || eff.status!=="run" || eff.cond || eff.onHit)) return null;
  const after = t.slice(m.index + m[0].length);
  const ga = /^\.?\s*go again/i.test(after);
  return Object.assign({cost, ga, sd:!!sd, kind, eff:m[4].trim(),
    label:(sd?"destroy: ":(m[1]?"once/turn: ":""))+m[4].trim()
          +(xsym ? " [" + "X".repeat(xsym) + (cost ? "+" + cost + "r" : "") + "]"
                 : cost?" ["+cost+(csym?"c":"r")+"]":"")+(ga?" · go again":"")},
    /* OPT-IN, like every other named cost this reader answers (v3.58): a
       key present on every ability would churn the drills that `deepEqual`
       this shape for no card that can read it. */
    csym ? {chi: csym} : {}, xsym ? {x: xsym} : {});
}
/* ---- A CARD IN YOUR HAND WITH AN ACTIVATED ABILITY -------------------
   `parseHeroPower` deliberately REFUSES a discard/banish/sacrifice cost —
   see its comment: letting one through would raise the tier of cards
   nothing wires, which is the "never parse ahead of wiring" rule that has
   already cost a real bug. So this is a separate reader rather than a
   relaxation of that one, and it exists because the trainer now wires it.

   Two pool cards need it, and NEITHER had any route at all: only gear
   (build.js) and arena permanents (`boardPow`) ever got a powCard, so
   "Instant - Discard this: …" on a card in hand was unreachable even
   though the effect itself parses perfectly.

     Agile Windup          "Instant - Discard this: Create an Agility token."
     Rally the Coast Guard "Once per Turn Instant - Discard a card: This
                            gets +3{d}." (+ a separate "Activate this only
                            while this card is defending", already read as
                            fx.activateIf)

   The cost is the DISTINCTION that matters: "discard THIS" spends the card
   itself, "discard A CARD" spends another one and is therefore a choice.
   They are different costs and the caller must be able to tell them apart. */
function parseHandAbility(c){
  const t = clean((c && c.tx) || "");
  const m = t.match(/(once per turn )?instant\s*[-—]*\s*discard (this|a card)\s*:\s*([^.]+)/i);
  if(!m) return null;
  const eff = classifyClause(m[3]);
  /* Same guard as parseHeroPower: an ability whose payload the parser
     cannot read in full would arm a tap that then does nothing. */
  if(!eff || eff.status !== "run" || eff.cond || eff.onHit) return null;
  return {oncePerTurn: !!m[1], cost: /this/i.test(m[2]) ? "self" : "card",
          kind: "instant", eff: m[3].trim(), ops: eff.ops};
}

/* "costs {r} less to play for each Runechant you control" — the printed form
   is the resource PIP, not a digit, so the old digit-or-word pattern never
   matched and the discount silently never applied. */
function runeRed(c){ const m=clean(c.tx||"").toLowerCase().match(/costs? (?:\{r\}|\{?(\d+)\}?|a|an|one) less(?: to play)? for each runechant/); return m?(m[1]?+m[1]:1):0; }
/* RULING 2026-07-25 (Dash): "If you control a Hyper Driver, this costs {r}
   less to play" — a discount conditional on a permanent being on your board.
   Read by name off the card's own text, so it works for any such card, not
   just Hyper Driver. */
/* COST READERS TAKE A SIDE, NOT THE GAME (v2.18). Runechants and the board
   that discount a card belong to whoever is PLAYING it, so these are handed
   `sd` — one side — rather than the whole state. Call them with you(s) or
   opp(s). Passing the game would silently read side 0 for both players, and
   boardRed had already drifted that way once before the drills caught it. */
function boardRed(c,sd){
  const m = clean(c.tx||"").toLowerCase().match(/if you control (?:a|an) ([a-z' -]+), this costs \{r\} less to play/);
  if(!m || !sd || !sd.board) return 0;
  const want = norm(m[1]);
  return sd.board.some(b => norm(((b && b.card && b.card.name) || "")) === want) ? 1 : 0;
}
/* ---- RUNECHANTS ARE AURAS, NOT A COUNTER ----------------------------
   The printed token reads:

     Runechant — "Runeblade Token - Aura"
     "When you play an attack action card or activate a weapon attack,
      destroy this and deal 1 arcane damage to target opposing hero."

   It is an AURA permanent in the arena, and that is load-bearing rather
   than flavour: at least seven pool cards ask about auras generically —
   "if you control 3 or more auras" (Goon Beatdown, Goon Tactics), "you
   may destroy an aura you control" (Condemn to Slaughter), "whenever you
   play an aura" (Magmatic Carapace), "if you've played or created an aura
   this turn" (Runerager Swarm, Shrill of Skullform, Hit the High Notes).

   While a runechant was a bare integer on the side, NONE of those could
   see it: it could not be counted and it could not be destroyed. So the
   board is the single source of truth and the count is derived from it.
   That it also renders real card art instead of the text "Runechant ×2"
   is a consequence, not the goal.

   These live in the parser because it is the module everything else takes
   as its dependency, and because `boardRed` already reads `sd.board`. */
/* AND WHAT COUNTS AS ONE (v6.42, CR 1.8.8 — quoted at `fx.countsAs`): the
   special Runechants are counted, and may pay a cost that destroys "a
   Runechant", wherever this reader is asked. */
const isRunechantCard = c => !!c && (norm(c.name) === "runechant" || fxParse(c).countsAs === "runechant");
const isRunechant = b => !!(b && b.card && isRunechantCard(b.card));
const runeCount = sd => (sd && sd.board) ? sd.board.filter(isRunechant).length : 0;
/* Any aura this side controls — what "3 or more auras" has to count. */
const isAura = b => !!(b && (b.kind === "aura" || (b.card && /\baura\b/i.test(b.card.tt || ""))));
const auraCount = sd => (sd && sd.board) ? sd.board.filter(isAura).length : 0;

/* ---- FROSTBITE IS AN AURA TOO (v2.74) -------------------------------
   Exactly the same move as the runechant above, and for exactly the same
   reason. The printed token, verbatim:

     Frostbite — "Elemental Token - Aura"
     "Cards and abilities cost you an additional {r} to play or activate.
      At the beginning of your end phase or when you play a card or
      activate an ability, destroy Frostbite."

   Until v2.74 `frost` was a bare integer on the side that NOTHING read:
   `effCost` did not see it, effects.js never mentioned it, and the only
   writer in the project was one hardcoded line in `foeTurnIce`. Frost
   Spike's "create a Frostbite token" resolved to nothing at all. The
   number on the hero row was decoration with no rule behind it.

   Counting off the board is what makes it a real permanent: it can be
   counted by "3 or more auras", it can be destroyed by "destroy an aura",
   and it renders its own art instead of a "❄2" chip — the same three
   consequences the runechant move bought, none of them the goal.

   The count is the TAX, because each token is its own source and each
   prints the same additional {r} (RULING, user 2026-08-14: three
   Frostbites make one play cost +3, and all three are then destroyed by
   that one play). */
/* A printed resource cost, however it is written: "{r}{r}{r}" or a bare
   number. Counting the symbols is the reliable read — the pool prints the
   same cost both ways on different cards, and Winter's Bite prints {r} on
   one printing and {r}{r}{r} on another, so a hardcoded 3 would be wrong
   on the copy the player actually drew. */
const rCost = s => /^\d+$/.test(String(s||"")) ? +s : (String(s||"").match(/\{r\}/g)||[]).length;

const isFrostbite = b => !!(b && b.card && norm(b.card.name) === "frostbite");
/* A STATIC IN THE ARENA (P5d): Frostbite's tax counts only the Frostbites on the board, public and in the arena;
   it works from the moment the token enters. Driven in test/frostbite.test.js.
   CR 1.7.4h (verbatim): "A static ability is functional when its source resolves as a layer on the stack and/or as
   its source enters the arena." */
const frostCount = sd => (sd && sd.board) ? sd.board.filter(isFrostbite).length : 0;

/* FRAILTY IS A BOARD FACT TOO (v3.09), read the same way frostbite's tax
   is: the token sits on the board of the hero it weakens, so the count is
   derived rather than stored. It replaced a `fra` side counter that only
   the trainer read — and that counter applied a blanket -1 to ANY incoming
   swing, where the token prints a much narrower scope. See `execute`. */
const isFrailty = b => !!(b && b.card && norm(b.card.name) === "frailty");
const frailtyCount = sd => (sd && sd.board) ? sd.board.filter(isFrailty).length : 0;

/* ---- CHI IS A RESOURCE THAT PAYS FOR MORE THAN A RESOURCE (v4.54) ----
   THE PRINTING SETTLES IT, THIRTEENTH TIME — and upstream's own keyword
   dictionary could not, because its `Transcend` row has an EMPTY
   description, exactly as `Retrieve`'s did (v3.54). The card face carries
   both halves of the mechanic:

     A Drop in the Ocean  "…**transcend**. (Put this into its owner's hand
                           FLIPPED.)"
     Inner Chi            "({c} can pay for {c} and/or {r} costs.)"
                          `Mystic Resource - Chi`, pitch THREE CHI

   And the DATABASE says the two are one card: `Inner Chi`'s printings are
   the `_BACK` images of exactly the printing ids the five Legendary
   Mystic instants carry (SEN031..SEN035 are Enigma's). Transcend flips
   the card over; its back face is a Chi.

   SO THE RELATION IS ONE-WAY AND THE CARD SAYS SO: a Chi pays a {c} cost
   AND an {r} cost; a resource point pays only an {r} cost. Read the other
   way round Enigma's hero ability becomes "pitch any blue card" and her
   whole transcend loop is decoration.

   IT IS DERIVED, NEVER BANKED — `runeCount`'s rule (v2.23), `frostCount`'s
   (v2.74), `wardValue`'s (v4.34), and the one v3.82 had to enforce after
   `sd.rune` sat on the wire for sixty versions with no reader. There is no
   `sd.chi`: the floating pool is ONE number and this says how much of it
   is Chi, off the PITCH ZONE, which CR 4.4.3c empties at end of turn — so
   "floating Chi" and "Chi pitched this turn" coincide and nothing has to
   expire it.

   SPEND NON-CHI FIRST, AND THAT IS A MEASUREMENT RATHER THAN A JUDGEMENT.
   A Chi does everything a resource does and more, so preserving it is
   weakly dominant for its controller — the same argument v4.23 makes for
   taking the reprieve without asking. `min(res, chiPitched)` is what that
   spend order leaves floating. */
const CHI_TYPE = "Chi";
/* THE LEAN SCOPE (M13 S2c part 3 → S2d, one counter for every engine module).
   While a `lean` state (each seat's own copy: its own side whole, the foe's
   hidden cards as `view.js` placeholders) is judged, `judge.legal`/`reduce`
   enter `leanScope`; `leanPh` names a placeholder only inside it, so a full
   state and a view outside a lean judgement keep today's answers.

   P13, AFFORDABILITY BEFORE THE PITCH (HIDDEN-HANDS.md §8 item 3, slice d): the
   observer cannot read what the foe's hidden hand pitches, so on its lean state
   a placeholder in hand counts the most a card pitches (`PITCH_CEIL`; a drill
   reads the pool for it). That TRUSTS a foe's cost claim: the actor's own state
   holds its real hand and refuses an unpayable play there, and the pitch picks
   that pay it arrive as revealed cards; the end-of-game replay (S4) audits the
   rest. Never a free play: the sheet still has to be paid with real cards. `pitchOf` is
   that one answer for every reader that sums a hand (`payCeiling`, `chiValue` — a
   placeholder may be a Chi — and `addCostWhy`'s count of the cards a payment spends). */
const PITCH_CEIL = 3;
let LEAN = 0;
function leanScope(fn){ LEAN++; try { return fn(); } finally { LEAN--; } }
const leanPh = c => LEAN > 0 && !!c && c.hidden === true && /^\?/.test(String(c.uid));
const pitchOf = c => leanPh(c) ? PITCH_CEIL : ((c && c.pitch) || 0);
/* WHAT ONE CARD IS WORTH IN CHI — its printed pitch value if the card's
   TYPE says Chi, else nothing.

   OFF THE STRUCTURED ARRAY, NEVER THE NAME OR `tt` (v2.39, v2.44). The
   live database prints SIX records whose NAME contains "Chi" and which
   are not Chi cards — the Tenets of Chi — and **Second Tenet of Chi: Wind
   is in Enigma's own deck**, so a name scan claims a real decked card and
   hands her three Chi for pitching an attack. v4.25's "Lightning Fusion"
   falling back to "lightning", with the near-miss printed on a card the
   drills already deal. */
const chiValue = c => leanPh(c) ? PITCH_CEIL : (c && (c.ty || []).indexOf(CHI_TYPE) >= 0) ? (c.pitch || 0) : 0;
/* WHAT A LIST OF CARDS IS WORTH IN CHI. One body, because both boards sum
   it over their own pitch selection and six hand-rolled copies of one
   filter is what v4.53 had to collapse. */
const chiSum = cards => (cards || []).reduce((t, c) => t + chiValue(c), 0);
/* HOW MUCH OF THE FLOATING POOL IS CHI. */
/* CHI POINTS (P5d3): a Chi card pitched gains its pitch value as resources, and that much of the pool is Chi: it pays
   a resource cost like any resource, and only it pays a Chi cost. Driven in test/chi.test.js and test/cr1d.test.js.
   CR 1.13.5 (verbatim): "A chi point is an asset that is typically used to play cards and activate abilities."
   CR 1.13.5a (verbatim): "A player can gain chi points from the following: pitching cards during the payment of an
      asset-cost that requires chi or resource points."
   CR 1.13.5b (verbatim): "A chi point can be used in place of a resource point for paying resource point costs." */
const chiFloating = sd => !sd ? 0 : Math.min(sd.res || 0, chiSum(sd.pitch || []));

/* ---- A CARD IS PITCHED ONLY WHILE THE COST IS UNPAID (v4.93) ----------

   RULING (user, 2026-08-01): "you cannot pitch to bank resources. The pool
   is filled only when an activation costs more than you hold." Both boards
   honoured the WHEN — a payment opens only when the cost exceeds the pool —
   and neither honoured the HOW MUCH: the payment confirmed any selection
   that covered the cost, so a player paying 1 could tap two blues and float
   5 for later. That is banking, inside a payment.

   PITCHING IS SEQUENTIAL: each card is pitched while the cost is still
   unpaid, and the last one may overshoot. So a selection is legal exactly
   when SOME card in it was still needed — taking it out leaves a
   requirement unmet — because that card can be the one pitched last and
   every card before it was pitched while short. Measured both ways, the
   last card's overshoot is kept: a 3 pitched for a cost of 1 is one card,
   and legal.

   TWO REQUIREMENTS, NOT ONE. A Chi cost (v4.54) is paid only by Chi, so
   Enigma's {c}{c}{c} opens a payment with three resources already
   floating: the resource half is met before anything is pitched, and an
   Inner Chi pitched for the Chi half is NEEDED. A test of the resource half
   alone refuses every Chi payment there is. `need` is the whole cost the
   pool must reach and `chiCost` the Chi it must hold. */
/* A CARD IS PITCHED ONLY FOR ASSETS THE COST NEEDS (P5d3): a selection with a card the cost did not need is refused,
   and a card with no pitch value adds nothing, so it never pays. Driven in test/cr1d.test.js.
   CR 1.14.3a (verbatim): "A card cannot be pitched if it does not have the pitch property."
   CR 1.14.3b (verbatim): "A player may only pitch a card if that card will gain them assets they need to pay an
      asset-cost or if they are instructed by an effect." */
const pitchExcessWhy = (sd, sel, need, chiCost) => {
  sel = (sel || []).filter(Boolean);
  if(!sel.length) return null;
  const res = (sd && sd.res) || 0, chi0 = chiFloating(sd);
  const unmet = T => res + T.reduce((t, c) => t + ((c && c.pitch) || 0), 0) < (need || 0)
                  || ((chiCost || 0) > 0 && chi0 + chiSum(T) < chiCost);
  if(sel.some((_, i) => unmet(sel.filter((__, j) => j !== i)))) return null;
  return "that is more than the cost needs — a card is pitched only while the cost is unpaid, so take one back";
};
/* THE MOST CHI THIS SEAT COULD REACH RIGHT NOW — what is floating plus
   every Chi still in hand. `payCeiling`'s twin: a seat cannot pre-pitch
   (the recorded ruling is that the pool is filled only when a cost
   demands it), so refusing on the FLOATING number alone would make a {c}
   cost unpayable by construction rather than merely hard. A card never
   pitches for itself. */
/* THE MOST A SEAT COULD PUT INTO THE POOL RIGHT NOW (v4.95, moved here
   from judge.js): what the HAND can pitch, the card being paid for
   excluded, because a card never pitches for itself. The arsenal is face
   down and pitches nothing. It lived in judge alone, so the trainer's
   instant-speed doors asked a different question — "is it already
   floating" — and refused every reaction the table pays for on demand
   (RULING 2026-08-01). One reader, both boards. */
/* ---- A DECLARED DEFENDER IS NOT IN THE HAND (v5.04) ---------------------
   Declaring a card from hand as a defender commits it to the combat chain;
   both boards keep it on `sd.hand` until the damage step only because the
   wall is held as uids into the hand (`blockH`) — a representation, not a
   zone. So every reader of "what this seat could spend from hand" must
   leave it out, or a card blocks AND pays: driven at the table, Wounding
   Blow was declared, then pitched for Absorb in Aether, and sat in the pitch
   zone and the wall at once; Bravo's The Suspense is Killing Me (an Instant
   with 2{d}) was declared and then PLAYED into the arena from the wall.

   ONE READER. Five copies of `blockH.indexOf(uid) < 0` were hand-rolled
   before this (a hand ability's discard, its keep-back, `discCostChoice`,
   the sparring wall pick, the hand-ability gate) while the pitch paths had
   none. `self` is the card being paid for or activated, which never pays
   for itself either. */
const handFree = (sd, self) => !sd ? [] : (sd.hand || [])
  .filter(c => c && !(self && c.uid === self.uid) && (sd.blockH || []).indexOf(c.uid) < 0);
const isDeclaredDefender = (sd, uid) => !!sd && (sd.blockH || []).indexOf(uid) >= 0;
/* A PLAYED DEFENCE REACTION IS A DEFENDING CARD (v5.21). It is never
   DECLARED (CR 8.1.3a), so it is not on `blockH`/`blockG` — it resolves
   into `blockRx`, and the wall has added its defence since v3.25. Every
   COUNT of the defenders has to see it too, or one wall gives two answers:
   reprise ("defended with a card from their hand") read none, and Pulping's
   "fewer than 2 non-equipment cards" read a DR plus one declared card as
   one. `all` is every played defence reaction (each is a non-equipment
   card); `fromHand` is the ones played from HAND, which is what reprise
   names — one from the arsenal defends, and was never in a hand this link.
   An entry that predates the zone stamp counts toward `all` only: the
   narrow reading, never a reprise granted off a zone nobody recorded. */
const rxDefenders = sd => {
  const ls = (sd && sd.blockRx) || [];
  return {all: ls.length, fromHand: ls.filter(l => l && l.from === "hand").length};
};
const payCeiling = (sd, self) => handFree(sd, self)
  .reduce((t, c) => t + pitchOf(c), 0);
const chiCeiling = (sd, self) => !sd ? 0 : chiFloating(sd) + chiSum(handFree(sd, self));

/* ---- ARCANE BARRIER AND SPELLVOID (v2.74) ---------------------------
   Two keywords, 21 pieces of equipment across ALL FIFTEEN heroes, and
   both were filed `noop` with the reason "stops arcane damage — the dummy
   throws only fists". Another fact about the training prop rather than
   about the rules, and one that expired when seat 1 got real cards.

   THE DATABASE SHIPS NO REMINDER TEXT FOR EITHER, so neither could be
   read off the card. Both come from the user (RULING, 2026-08-14):

     Arcane Barrier N — when a hero is THREATENED with arcane damage, it
       triggers. Its controller is prompted to pay N; if they do, N is
       subtracted from the damage. The payment is the FULL N even when
       that exceeds the damage — Arcane Barrier 2 costs 2 to prevent 1.
       The equipment survives. EVERY instance triggers.

     Spellvoid N — same trigger, but the cost is the PERMANENT: destroy it
       and subtract N. No resources.

   They are read off `card_keywords` because that is where the database
   puts them and where the number lives. The v2.31 lesson does not apply:
   that was about `card_keywords` being a keyword INDEX which can list a
   keyword the text only grants CONDITIONALLY, so seeding an unconditional
   grant from it was wrong. Neither of these is ever conditional on these
   pieces — the one card that gates it (Arcanite Skullcap, "if you have
   less {h} than your opponent") is outside this pool, and it prints the
   grant in its text rather than relying on the index.

   AN "X" AMOUNT IS REFUSED here. (It used to say "exactly as Ice
   Eternal's is" — that X is a declared COST and reads from v4.72; this
   one is a live count, which is a different question.) Mask of the
   Swarming Claw prints "Spellvoid X, where X is the number of chain links
   you control" — a dynamic value, and the chain in question belongs to
   whoever is attacking rather than to the frozen hero, so guessing it
   would be inventing a rule. It keeps its printed Arcane Barrier 1 and
   loses only the X, which stays a visible gap. */
const kwAmount = (c, kw) => {
  const list = (c && c.kw) || [];
  for(const raw of list){
    const m = String(raw).trim().match(new RegExp("^" + kw + "\\s*(\\d+|x)?$", "i"));
    if(!m) continue;
    if(!m[1] || String(m[1]).toLowerCase() === "x") return null;  /* dynamic — refused */
    return +m[1];
  }
  return 0;
};
const arcaneBarrier = c => kwAmount(c, "arcane barrier");
const spellvoid     = c => kwAmount(c, "spellvoid");
/* SPELLVOID X (v4.75) — Mask of the Swarming Claw, the pool's only
   printing. ONE spelling of the printed where-clause, asked by the clause
   reader (so the line is accounted for) and by `spellvoidX` (so the soak
   is offered): two copies of one pattern is v3.41's `quotedText`. */
const SPELLVOID_X = /^spellvoid x, where x is the number of chain links you control$/;
function spellvoidX(c){
  if(!c || kwAmount(c, "spellvoid") !== null) return false;
  return String(c.tx || "").split(/\n+/).some(l => SPELLVOID_X.test(clean(l).toLowerCase().replace(/\.\s*$/, "")));
}
/* HOW MANY CHAIN LINKS A SEAT CONTROLS, NOW. A chain link is controlled by
   the player whose ATTACK it is, and one chain is one turn-player's: the
   links already resolved are on the display strip (`kind:"atk"` — arcane
   entries are not links), and the attack being answered is a chain link
   from the moment it is declared (CR 7.2) but joins the strip only when
   `linkPayload` resolves it (v3.99), so it is counted off `pend`. */
function linksControlled(g, seat){
  if(!g) return 0;
  const p = g.pend;
  const mine = p ? (p.by == null ? g.turnPlayer === seat : p.by === seat) : g.turnPlayer === seat;
  if(!mine) return 0;
  return (g.chain || []).filter(l => l && l.kind === "atk").length + (p ? 1 : 0);
}

/* Every piece of iron this side is wearing that could soak an arcane hit,
   with what it would cost. A DESTROYED piece protects nothing — equipment
   wears rather than leaving, so the flag has to be read here the same way
   `exposedZones` reads it. Returned as data so the prompt layer can offer
   them without knowing a single card name. */
/* ARCANE BARRIER AND SPELLVOID (P5g2): a piece whose abilities are not live (`abilitiesLive`) is not offered.
   CR 8.3.8 (verbatim): "Arcane Barrier is a static ability. Arcane Barrier is written as "Arcane Barrier N" which
   means "If you would be dealt arcane damage, you may pay N {r} to prevent N of that damage.""
   CR 8.3.15 (verbatim): "Spellvoid is a static ability. Spellvoid is written as "Spellvoid N" which means "If you
   would be dealt arcane damage, you may destroy this to prevent N of that damage.""
   CR 8.3.15a (verbatim): "If the controlling player cannot destroy the object with Spellvoid, they cannot apply the
   optional prevention effect." */
function arcaneSoaks(sd, o){
  const out = [];
  for(const p of ((sd && sd.gear) || [])){
    if(!abilitiesLive(p)) continue;
    const ab = arcaneBarrier(p);
    if(ab) out.push({uid: p.uid, name: p.name, kind: "barrier", amount: ab, cost: ab});
    /* X IS THE CALLER'S ANSWER (v4.75): the links this seat controls, off
       the game. A caller that says nothing gets 0, and a Spellvoid 0 is
       not offered — weaker than printed and visible. */
    const sv = spellvoidX(p) ? ((o && o.links) || 0) : spellvoid(p);
    if(sv) out.push({uid: p.uid, name: p.name, kind: "spellvoid", amount: sv, cost: 0});
  }
  /* A TOTAL ORDER, ties broken on uid. An unordered list is a desync
     waiting for two equal pieces — the same rule sparring.js is held to. */
  return out.sort((a, b) => b.amount - a.amount || String(a.uid).localeCompare(String(b.uid)));
}

/* ---- ARSENAL CAPACITY (v2.34) ---------------------------------------
   Two printed wordings that are NOT the same question, per the user's
   ruling of 2026-07-28:

     "you may put an arrow ... into your arsenal"        -> needs a FREE SLOT
     "IF YOU HAVE NO CARDS IN YOUR ARSENAL, you may ..." -> needs ZERO cards

   With the normal capacity of 1 those coincide, which is exactly why
   hardcoding 1 would hide the difference until New Horizon (a second slot,
   not in this pool) made Death Dealer and Bull's Eye Bracers wrong. The
   storage stays a single card or null — `arsCap` is read off the side with a
   default, so the seam exists without adding a field the migration ledger
   would have to carry. */
/* "THE ARSENAL" IS ALL OF A PLAYER'S ARSENAL ZONES (P5f2), one in every format this project plays:
   CR 3.3.3 (verbatim): "The term "arsenal" refers to all arsenal zones owned by a player and the cards in those
      zones."
   CR 3.3.3a (verbatim): "A player's arsenal is considered empty if all of their arsenal zones are empty." */
const arsCap   = sd => (sd && sd.arsCap) || 1;
const arsCount = sd => (sd && sd.arsenal) ? 1 : 0;
const arsFree  = sd => arsCap(sd) - arsCount(sd);
const arsEmpty = sd => arsCount(sd) === 0;

/* FROSTBITE TAXES "CARDS AND ABILITIES ... TO PLAY OR ACTIVATE", and this
   one function is where both halves of that sentence already meet: the
   trainer charges a weapon swing and an equipment ability through
   `effCost` on their `powCard` exactly as it charges a card from hand, so
   the tax reaches all fourteen call sites without one of them opting in.
   That is the whole reason it goes here and not at the play sites.

   THE ORDER MATTERS AND IT IS NOT ARITHMETIC PEDANTRY. A reduction cannot
   push a cost below zero and bank the difference, so the floor is applied
   to the reduced cost FIRST and the tax is added on top. Folding it into
   one `Math.max(0, cost - red + frost)` would let a spare {r} of reduction
   silently eat a Frostbite — the tax would vanish on precisely the cheap
   cards Iyslander is trying to tax. */
/* WHAT A LINGERING EFFECT ADDS TO A COST (v3.29). Cartilage Crush taxes
   "their FIRST action during their next turn", so this reports the tax
   while one is live and unspent; the site that charges it marks it spent.
   Only `ready` entries count — an effect armed during this turn is aimed
   at the next one. */
function nextTurnTax(sd){
  return ((sd && sd.nextTurn) || [])
    .filter(e => e && e.ready && !e.spent && e.kind === "firstActionTax")
    .reduce((a, e) => a + (e.amt || 0), 0);
}
/* IS A RESTRICTION LIVE? (v3.30) A restriction carries no AMOUNT, so
   asking `nextTurnDebuff` for one gives 0 and every `>= 0` test around it
   is true forever — a gate a reviewer reads as a gate and that gates
   nothing. Restrictions are asked by kind, never summed. */
function nextTurnHas(sd, kind){
  return ((sd && sd.nextTurn) || [])
    .some(e => e && e.ready && !e.spent && e.kind === kind);
}
/* CAN THIS SIDE PLAY THIS CARD RIGHT NOW? (v3.30)

   Crush the Weak forbids "attack action cards with N or less base {p}"
   for a whole action phase. It is a LEGALITY, not a modifier: refusing
   after the card has left the hand costs the player a card for a play the
   rules never allowed — the same reasoning that put the attack-reaction
   target restriction in `judge.legal` at v3.11.

   TWO THINGS THE PRINTED WORDS DECIDE, and each is a way to be wrong:

     ATTACK ACTION CARD    `isAtkActionCard`, never `isAttack` — the
                           latter tests `tt` and "Reaction" CONTAINS
                           "action", so an attack REACTION would be
                           barred by a card that never names one.
     BASE {p}              the printed number. A buff must not lift a
                           card over the line, and a debuff must not
                           push one under it. */
function nextTurnBars(sd, card, from){
  if(!card) return null;
  /* HERALD OF JUDGMENT (v6.47): "can't play cards from their banished zone until the end of
     their next turn". Live from the hit (an unarmed entry is this turn, an armed one their
     next), gone when the armed entry is cleared at the end of their turn. A card played, not
     an ability: the caller names the zone. */
  if(from === "banish" && ((sd && sd.nextTurn) || []).some(e => e && !e.spent && e.kind === "noBanPlay"))
    return "cards can't be played from the banished zone until the end of this hero's next turn";
  if(!isAtkActionCard(card)) return null;
  for(const e of ((sd && sd.nextTurn) || [])){
    if(!e || !e.ready || e.spent || e.kind !== "noSmallAtk") continue;
    if((card.power || 0) <= (e.amt || 0))
      return "the crush still holds — attack action cards with "
           + e.amt + " or less base power can't be played this phase";
  }
  return null;
}
function nextTurnDebuff(sd, kind){
  return ((sd && sd.nextTurn) || [])
    .filter(e => e && e.ready && !e.spent && e.kind === kind)
    .reduce((a, e) => a + (e.amt || 0), 0);
}
/* WHAT A ONE-SHOT COST REDUCTION IS WORTH TO THIS CARD (v3.32).

   PURE, and it consumes nothing — `effCost` is read TWICE and only one of
   those reads takes resources (v2.80), so a reader that spent here would
   discount the affordability check and then charge full price, or the
   reverse. The CHARGE SITE spends it, exactly as the next-turn tax is
   spent (v3.29).

   Only the FIRST matching entry applies. Two Seismic Surges resolving on
   the same turn are two separate grants against two separate cards, not
   {r}{r} off one — the printed line says "your NEXT". */
/* HEAVE N — read off the printed KEYWORD, semantics off the printed
   REMINDER TEXT (v3.32).

   `functional_text` carries the bare words "**Heave 3**" and the database
   prints no reminder text for it. The CARD does:

     Heave 3 (At the beginning of your end phase, if Thunder Quake is in
     your hand and you have an empty arsenal zone, you may pay {r}{r}{r}
     and put Thunder Quake FACE UP into your arsenal. If you do, create 3
     Seismic Surge tokens.)

   Read off the printing, the way Clash of Agility's comparison was
   settled — the printed product is the oracle, and it is more precise
   than the ruling recorded in 2026-07-25, which had heave replacing the
   arsenal action rather than performing one.

   BOTH NUMBERS ARE N. The keyword's parameter is the cost and the token
   count on the one card that prints it; storing one and hardcoding the
   other would be inventing card text the moment a second heave exists.

   THE EMPTY-ARSENAL GATE IS `arsEmpty`, NOT `arsFree` (v2.34). They
   coincide at the normal capacity of 1, which is exactly why reading the
   wrong one stays invisible until a second slot exists. */
function heaveOf(c){
  const kws = [...((c && c.kw) || []), ...String((c && c.tx) || "").split("\n")];
  for(const k of kws){
    const m = clean(String(k)).match(/^heave (\d+)$/i);
    if(m) return {n: +m[1]};
  }
  return null;
}

function costOffFor(c, sd){
  const e = ((sd && sd.costOff) || []).find(x => x && qualMatches(x.q, c));
  return e ? (e.amt || 0) : 0;
}
/* THE ONE COST READER, and it takes an optional third argument for the
   reductions that depend on GAME state rather than on the side (v3.86).

   Fai's ability prints "this ability costs {r} less to activate for each
   DRACONIC CHAIN LINK you control", and the combat chain is not on the
   side — so it is the CALLER'S ANSWER, exactly as the wall and the
   attack-target are. A caller that says nothing pays full price: weaker
   than printed and visible, which is the safe direction.

   IT IS NOT A FOURTH READER. v3.80's lesson was that three sites reading
   a cost three ways is how a seat ends up owing resources, so the dynamic
   half lands INSIDE `effCost` rather than being subtracted at each call
   site — every existing caller keeps the same answer, and the ones that
   can see the chain hand it in. */
/* "IF THE DEFENDING HERO IS MARKED, THIS COSTS {r} LESS TO PLAY" (v3.96).

   Read off the card's own text, like `runeRed` and `boardRed` beside it —
   this is a discount, not an effect that fires on resolution, so it is
   never an op.

   WHETHER THERE IS A DEFENDING HERO AND WHETHER THEY ARE MARKED IS THE
   CALLER'S ANSWER. `sd` is the side PAYING; the defending hero belongs to
   the combat, which is game state a side cannot see (v3.24, v3.86). A
   caller that says nothing pays FULL PRICE — weaker than printed and
   visible, where the other direction is a card cheaper than it prints.

   THE AMOUNT IS READ. Stains of the Redback is the pool's only card of
   the shape and prints one pip, so a hardcoded 1 is indistinguishable
   from a read one against every pool fixture (v3.32 — eleventh outing);
   a synthetic printing two is what sees it. */
function markRed(c){
  const m = clean((c && c.tx) || "").toLowerCase()
    .match(/if the defending hero is marked, this costs ((?:\{r\})+|\d+) less to play/);
  if(!m) return 0;
  return /^\d+$/.test(m[1]) ? +m[1] : (m[1].match(/\{r\}/g) || []).length;
}

/* ---- WHICH TAXES A PAYMENT OWES (v4.86) --------------------------------
   Three cards tax a cost, and each prints WHICH payments it reaches:

     Frostbite          "Cards AND ABILITIES cost you an additional {r} to
                         play or activate"                   — both
     Hyper Inflation    "CARDS cost {r} more to PLAY this turn" — a card
                         played, never an ability activated
     Cartilage Crush    "their first ACTION during their next turn costs
                         an additional {r} to play or activate" — an action,
                         card or ability, and never an instant or a reaction

   `effCost` added all three to everything it priced, so Hyper Inflation
   taxed Prey Spotters' free ability (found driving the trainer, v4.85), and
   an ally's or an aura's ATTACK — which is an activated ability priced off
   its own printed line and never through `effCost` (v3.44, v3.84) — paid
   none of them: a Frostbite was destroyed by the attack it never taxed.

   `route` is the caller's answer for the two routes `effCost` cannot see,
   exactly as the wall and the chain are (v3.24): "ally" and "aura" name an
   activated attack, printed "Action - …: Attack" on every one. Everything
   else is read off the object being paid for. */
/* AN ACTIVATION, NOT A PLAY. A powCard is typed "<Hero|Equipment|Arena>
   Ability" by the three builders (`build.js`), and a WEAPON is never played
   — it is equipped — so pricing one is always pricing its attack. The
   structured array, never `tt` (v2.39). */
function isActivation(c, route){
  if(route === "ally" || route === "aura" || route === "handAbility") return true;
  return !!c && (/\b(?:Hero|Equipment|Arena) Ability$/.test(c.tt || "")
                 || (c.ty || []).indexOf("Weapon") >= 0);
}
/* AN ACTION, CARD OR ABILITY. An ability is an action unless its window is
   the instant or the attack reaction (`_instant`, `_attackRx`, the flags
   `abWindow` reads); a card is one when its STRUCTURED type says Action —
   "Reaction" contains "action" (v2.44), and a Defense Reaction is not an
   action card. */
function isActionPaid(c, route){
  if(route === "ally" || route === "aura") return true;
  /* A HAND ABILITY (v4.87) is an activation of the card's printed
     "<Instant|Action> - …" line, and its window is the one it prints. */
  if(route === "handAbility"){
    const ha = c && fxParse(c).handAbility;
    return !!ha && ha.kind !== "instant";
  }
  if(!c) return false;
  if(isActivation(c)) return !c._instant && !c._attackRx;
  return (c.ty || []).indexOf("Action") >= 0;
}
/* WHAT A HAND ABILITY'S ACTIVATION OWES (v4.87). "Instant - Discard this:
   Amp 1" prints no resource cost, so nothing priced it and Frostbite —
   "cards AND ABILITIES cost you an additional {r} to activate" — was never
   charged. It is the taxes alone, through the one reader. */
function handAbilityTax(c, sd, o){
  return (c && fxParse(c).handAbility) ? costTaxes(c, sd, o, "handAbility") : 0;
}
/* The taxes, added AFTER the floor (a discount cannot take a cost below
   zero, and a tax on a free card is still a tax, v4.06). */
function costTaxes(c, sd, o, route){
  o = o || {};
  return frostCount(sd)
       + (isActionPaid(c, route) ? nextTurnTax(sd) : 0)
       + (isActivation(c, route) ? 0 : (o.costTax || 0));
}

  /* A PLAY-STATIC (P5d): "This costs {r} less to play" is read here, off the card being played
     (test/parser.test.js's runeRed drill).
     CR 1.7.4e (verbatim): "A play-static ability is functional when its source is public in any zone and when it is
     played." */
/* A DISCOUNT OR A TAX IS A PRICE, NEVER THE CARD (P5e): this returns what playing the card costs now and writes
   nothing back, so `c.cost` stays printed. Driven in test/cr2a.test.js.
   CR 2.2.4 (verbatim): "The cost property of an object cannot be modified."
   CR 2.2.4a (verbatim): "An effect that increases or reduces the cost of an object does not modify the cost property
      of that object. Effects that modify cost are only applied as part of the process for playing or activating that
      object." */
function effCost(c,sd,o){
  o = o || {};
  /* AND WHAT A BANISH-RIDER STAMPED ON THE CARD ITSELF (v3.92) — Rising
     Resentment's "it costs {r} less to play". It rides on the CARD rather
     than on the side, because the printed line names one specific card;
     `costOff` is the side-level qualified grant and would apply to
     whatever matched next. */
  const stamp = (c && c._banCostOff) || 0;
  /* THE MARK IS THE CALLER'S ANSWER (v3.96) — see `markRed`. */
  const mk = o.foeMarked ? markRed(c) : 0;
  const dyn = ((c && c._dracDiscount) ? c._dracDiscount * (o.dracLinks || 0) : 0) + stamp + mk;
  /* A TAX IS ADDED AFTER THE FLOOR, never folded into the discount — a
     discount cannot take a cost below zero, and a tax on a free card is
     still a tax. `costTax` is the GAME's (v4.06), beside the two side
     taxes, and it reaches every caller because all of them ask `costCtx`
     (v3.96, v4.00). */
  /* AN X COST IS PART OF THE PRINTED COST (v4.72) — Ice Eternal's "XX" is
     `cx` 2, and X is the DECLARED value riding on the game (`costCtx`), so
     it is inside the floor like any printed cost, where a discount can
     reach it. A caller that says nothing prices X at 0. */
  /* …AND AN ACTIVATION'S {x} PIPS ARE THE SAME PRICE (v5.72) — Beckoning
     Haunt's "{x}{x}{r}" is `_xPips` 2 on its powCard, and the X its target
     settles is declared with the target, BEFORE the payment, so the whole
     price is known when anyone may respond. */
  const xPart = (c && (c.cx || c._xPips)) ? (c.cx || c._xPips) * (o.x || 0) : 0;
  return Math.max(0,(c.cost||0)+xPart-runeRed(c)*runeCount(sd)-boardRed(c,sd)-costOffFor(c,sd)-dyn)
       + costTaxes(c, sd, o);
}

/* WHAT THE GAME CONTRIBUTES TO A COST, IN ONE PLACE (v3.96).

   `effCost` takes a SIDE, because runechants and the board that discount
   a card belong to whoever is playing it (v2.18). Two of its inputs are
   not facts about a side at all — the combat chain, and whether the
   DEFENDING hero is marked — so they arrive from the caller.

   THEY ARRIVE FROM ONE READER. v3.80 is the version that had to learn
   this: an activation's cost was read at THREE sites, only one of them
   used `effCost`, and a seat ended up owing resources — `NEGATIVE-RES`,
   and the `legal`/`reduce` agreement `fuzz.test.js` exists to hold. A
   second input threaded by hand at four sites is that bug waiting to
   happen again, so the sites ask this instead.

   IT IS A PURE STATEMENT ABOUT STATE, not a rules decision: `pend` is
   what makes a defending hero exist at all, so a card priced outside
   combat pays full price — weaker than printed and visible (v3.24). */
function costCtx(g, seat){
  g = g || {};
  const i = seat == null ? (g.actor || 0) : seat;
  /* the open attack counts (v5.55, `dracLinksNow`) */
  return {dracLinks: dracLinksNow(g, i),
          /* HYPER INFLATION'S TAX (v4.06). "Cards cost {r} more to play this
             turn" names no seat, so it is GAME state and taxes both players'
             cards — which is why it rides here rather than on a side. It was
             written to `game.costTax` by one line and READ BY NOTHING for as
             long as the op has existed: a no-op wearing a number (v3.55),
             with a feed line telling the player it had worked. */
          costTax: +(g.costTax || 0),
          /* THE DECLARED X (v4.72), settled by the `xval` pending before the
             payment and stripped with the other declarations after it. */
          x: +(g._x || 0),
          foeMarked: !!(g.pend && (((g.sides || [])[1 - i]) || {}).marked)};
}

/* HOW MANY DRACONIC CHAIN LINKS ARE ON THE CHAIN. One reader — it was
   inline in `effects.js`'s condition loop, where the `dracN` gate uses
   the same number, and Fai's discount is its second consumer.

   "…YOU CONTROL" (v5.55): with a seat, only that seat's links count. A
   resolved link carries `by` (v4.94); an entry without one (a drill's
   fixture) counts, as it always did. Only a Fai mirror can tell. */
function dracLinks(chain, seat){
  return (chain || []).filter(l => l && l.drac && l.kind === "atk"
    && (seat == null || l.by == null || l.by === seat)).length;
}

/* ---- AN ATTACK COUNTS ITS OWN CHAIN LINK (v5.55) ----------------------
   RULING (user, 2026-10-31): "Yes, an attack counts its own chain link."
   The strip (`chain`) gets an attack's entry only when `linkPayload`
   resolves it, so every reader asked BEFORE that — the declaration's
   `dracN` gates, Fai's discount in a reaction window — was one link
   short: Fai's SECOND Draconic attack in a row did not get Cinderskin
   Devotion's go again; the third did. The user's 2026-07-25 ruling ("the
   first attack each turn is chain link 1") and Rupture's reader
   (`chain.length + 1`, v3.99) already said so.

   `dracNow` is whether an attack about to be, or being, a link is
   Draconic: by its printed talent, Fealty's stamp (v5.53), or a waiting
   `dracNext` / standing `dracChain` grant — exactly the four facts
   `linkPayload` stamps the entry's `drac` from, so the count before the
   push and after it cannot disagree. `dracLinksNow` adds the OPEN attack
   (`pend`) until its link is pushed (`pend.linked`, set at the push: the
   table keeps `pend` through the resolution step). */
const dracNow = (card, sd) => !!card && (/draconic/i.test(card.tt || "") || !!card._drac
  || !!(sd && (sd.dracNext || sd.dracChain)));
function dracLinksNow(g, seat){
  g = g || {};
  const p = g.pend;
  const open = !!(p && p.card && !p.linked && (seat == null || p.by == null || p.by === seat)
    && dracNow(p.card, (g.sides || [])[p.by != null ? p.by : (g.actor || 0)]));
  return dracLinks(g.chain, seat) + (open ? 1 : 0);
}

/* HOW MANY ATTACKS HAVE HIT ON THIS COMBAT CHAIN — Salt the Wound (v4.48).
   `dracLinks`' sibling, and the ONE printed word separates them: a
   Draconic LINK exists whether or not it connected, so that reader asks
   nothing about damage, while this one asks about a HIT. CR 7.5.5 — if
   prevention means no damage is dealt it is no longer a hit — so `dmg > 0`
   is the test rather than decoration: `linkPayload` pushes an attack's
   link UNCONDITIONALLY, with `dmg: total`, so a swing blocked to nothing
   is on the strip at zero.

   IT READS THE DISPLAY STRIP, AND THAT IS THE RIGHT RECORD (v4.39).
   `g.chain` is what `effects.js` pushes an entry onto for anything that
   dealt damage, ARCANE INCLUDED (`kind:"arc"`) — so the `kind === "atk"`
   filter is what makes this count attacks rather than every source of
   damage on the chain. `g.chainCards` is the ZONE and answers a different
   question entirely.

   THE ASKING ATTACK IS NOT YET ON THE STRIP (v3.99): `linkPayload` pushes
   it, so a card reading this at declaration counts only the links BEFORE
   it, which is what "have hit" says. A fixture at 0 hits and one at 3
   agree under both the broken flat reading and the correct one at a count
   of 1, so only the pair either side of that tells them apart. */
function chainHits(chain){
  return (chain || []).filter(l => l && l.kind === "atk" && (l.dmg || 0) > 0).length;
}
function weaponCost(tx){
  /* CR 5.2.1: "Activated abilities are always written in the format "[LIMIT?] [TYPE] -- [COST]: [ABILITIES]
     [CONDITION?]."" CR 5.2.1a: "The LIMIT (if any) is written at the start of the ability". CR 5.2.1b: "The
     TYPE is written directly before the dash". CR 5.2.1c: "The COST is written between the dash and colon."
     CR 5.2.1d: "The ABILITIES are written after the colon". Driven in test/cr5.test.js. */
  const t = clean(tx||"");
  const m = t.match(/((?:once per turn )?)action\s*[-—]*\s*([^:]{0,90}?):\s*attack\b/i);
  if(!m) return null;
  const cs = (m[2]||"").trim();
  /* ---- A BARE DIGIT IN A COMPOUND COST OUTRANKED THE PIPS (v4.50) ----
     The cost read was `(\d+)\s*(?:resource|\{r\})` ELSE any `(\d+)`
     anywhere in the cost string, so a digit belonging to a DIFFERENT half
     of a compound cost won over the pip count:

       Teklovossen  "Action - {r}{r}{r}, banish 2 cards from your soul: Attack"
                    read as cost 2 — the `2` from "banish 2 cards"

     A pip CHEAPER than printed, and `weaponCost` is asked at nine sites.
     THE EXPLICIT DIGIT FORM, THEN THE PIP COUNT, AND NOTHING ELSE.

     AND THE BARE-DIGIT FALLBACK IS DELETED, WHICH MY OWN FIRST COMMENT
     GOT BACKWARDS. It said the rung had four claimants — "Action - 0:
     Attack" on Blasmophet, Nasreth, Raydn and Ursur — "so dropping it
     would read all four as free." **They ARE free.** The pip count of a
     cost string with no pips is already 0, so measured over all 26
     Action-Attack records the rung **changes the answer on none of them**
     and no record prints a NON-ZERO bare digit: a guard that cannot
     express a bug is dead code that reads like a rule (v4.11), and its
     sabotage came back silent for exactly that reason. The premise is a
     drill instead, so a record printing `Action - 3: Attack` fails a test
     rather than being read as free.

     Exactly ONE record's cost moves (2 -> 3) and it is LATENT: nothing in
     the pool becomes or equips Teklovossen, and `isWeapon` is false for a
     Demi-Hero Equipment so `equipPiece` builds it no powCard at all. The
     reading is still what the card prints, which is the whole standard
     (v3.23: half-building a value is worse than the honest gap, and this
     is the other end — a value read wrong is worse than one not read).

     FOUND BY A CENSUS, not by reading the card: `tools/anchors.js` asks
     which parser readers the pool never reaches, and `soulSpend` came
     back with zero claimants, which is what put this line in front of
     anybody. */
  const dm = cs.match(/(\d+)\s*(?:resource|\{r\})/i);
  const rs = (cs.match(/\{r\}/gi)||[]).length;
  /* "ONCE PER TURN" IS PRINTED, NOT UNIVERSAL — and it is not the only
     thing that limits a weapon to one swing.

     Of the pool's eleven swinging weapons, nine print "Once per Turn".
     TWO DO NOT, and they are not the same case as each other:

       Sledge of Anvilheim   "Action - {r}{r}{r}{r}: Attack"
         genuinely repeatable. Pay four again, swing again.

       Scorpio, Comet Tail   "Action - {t}: Attack. ..."
         limited to one swing per turn ANYWAY, because {t} taps it and a
         tapped permanent does not untap until CR 4.4.3d in the end
         phase. Same outcome, completely different reason.

     A blanket "already swung" flag makes Sledge strictly WEAKER than
     printed — a direction `npm run fairness` is deliberately one-sided
     against and cannot report, and one coverage reads as `full` because
     the text was read correctly and then CHARGED wrongly. Reading only
     `oncePerTurn` and ignoring `{t}` would make Scorpio stronger than
     printed, which is the direction that steals games. Both are read,
     and the caller must honour both. */
  return {cost: dm ? +dm[1] : rs,
          addRust:/rust counter/i.test(cs),
          needSteam:/remove a steam counter/i.test(cs),
          taps: /\{t\}/i.test(cs),
          oncePerTurn: !!m[1]};
}
/* ---- AN ALLY IS A PERMANENT THAT ATTACKS (v3.44) --------------------

   Every ally in the pool that can attack prints the SAME grammar a weapon
   does:

     Swabbie            Action - {r}{r}, {t}: Attack
     Limpit, Hop-a-long Action - {r}, {t}: Attack. Go again
     Cintari Sellsword  Once per Turn Action - {r}: Attack. Go again

   So `weaponCost` — which is really the one reader of "Action - <cost>:
   Attack" — already answers cost, `taps` and `oncePerTurn` correctly for
   all eleven, and did so for years while nothing asked it. The parser was
   never the gap; the ROUTE was, on both boards (v3.04's shape, a third
   time). This is the named question, not a second parse of the same line.

   `parser.isWeapon` deliberately stays false for an ally (its type line
   says no Weapon), which is why this needs its own name rather than
   widening that one — the same two-names-two-questions split
   `types.isWeaponType` vs `parser.isWeapon` has been pinned to since
   v2.44.

   THE GO AGAIN ON THE LINE BELONGS TO THE ABILITY. Limpit prints
   "Action - {r}, {t}: Attack. Go again" and the clause splitter breaks on
   the period, so "Go again" arrives as a clause of its own and sets
   `fx.ga` — the CARD's go again. For a weapon that is exactly right and
   is how Mark of the Huntsman's swing goes again, because a weapon is
   never played from hand. An ALLY is: driven before the fix, DEPLOYING
   Limpit kept its action point, which is a free ally out of Gravy Bones'
   own deck and stronger than printed. `printedKw` is the discriminator
   and already answered correctly (the keyword is mid-line, not its own
   paragraph); nothing was asking it. */
function allyAttack(c){
  if(!c) return null;
  const wc = weaponCost(c.tx || "");
  if(!wc) return null;
  if(!(c.power != null && c.power !== "" && +c.power > 0)) return null;
  return {cost: wc.cost, taps: wc.taps, oncePerTurn: wc.oncePerTurn, ga: attackLineGa(c)};
}

/* A TYPE GAINED (P5e2): during your turn Cosmo makes each warded aura a weapon. Driven in test/basepow.test.js.
   CR 2.15.5 (verbatim): "An object can gain or lose types from rules and/or effects." */
/* ---- AN AURA THAT IS A WEAPON (v3.84) -------------------------------
   Cosmo, Scroll of Ancestral Tapestry:

     "During your turn, auras you control with WARD are weapons with base
      {p} equal to their WARD and \"Once per Turn Action - {r}: Attack\".
      Your aura attacks with one or more +1{p} counters get go again."

   ENIGMA'S WHOLE ENGINE. The Spectral Shield token's entire printed text
   is "Ward 1" — it has no attack at all, and her hero's clause 1 prices
   "your first Spectral Shield ATTACK each turn". Cosmo is what makes that
   attack exist, so every one of those cards is waiting on this one.

   THE GRANT'S COST IS READ OFF THE QUOTED ABILITY, by `weaponCost`, the
   same reader that answers for a real weapon and for an ally. Three
   sources of activated attacks and one reader of the grammar — which is
   also the reason Cosmo was routed as a swing itself until v3.83:
   `weaponCost` matches the quoted line whether it belongs to the card or
   to something the card is talking about, so the ROUTE is decided by
   `isWeapon`, never by asking it. */
/* AND IRIS OF REALITY (v6.47, Prism's weapon) prints the same grant with three words moved:
     "During your action phase, Illusionist auras you control are weapons with 4 base {p} and
      "Once per Turn Action - {r}{r}{r}: Attack. Go again""
   The SUBJECT is a class word (`cls`, read off the aura's structured types) instead of "with
   ward"; the POWER is a printed number (`basePow`) instead of the ward; and the GO AGAIN is on
   the quoted ability itself (`ga`), unconditional. "During your action phase" is narrower than
   Cosmo's "during your turn" and is asked of nothing more: the granted ability is an Action, so
   it can only be activated in its controller's action phase anyway (`ownTurnOnly`). */
const RX_AURA_GRANT = /(?:^|\. )(?:during your (turn|action phase), )?(?:auras you control with ward|([a-z]+) auras you control) are weapons with (?:base \{p\} equal to their ward|(\d+) base \{p\}) and "([^"]+)"/;
function auraWeaponGrant(c){
  if(!c) return null;
  const t = clean(c.tx || "").toLowerCase();
  const m0 = t.match(RX_AURA_GRANT);
  if(!m0) return null;
  /* the ward subject and the ward power travel together (Cosmo); the class subject with a number (Iris) */
  if(!m0[2] !== !m0[3]) return null;
  const m = [m0[0], m0[4]];
  const wc = weaponCost(m[1]);
  if(!wc) return null;                       /* an unreadable grant refuses */
  /* THE SECOND SENTENCE IS THE SAME CARD'S and rides with the grant, so
     one reader answers for the whole static. Enigma's deck is full of
     +1{p} counter-putters — Astral Etchings, Uphold Tradition, Spectral
     Manifestations — which is what makes it a real line of play rather
     than a rider nobody can turn on. */
  const ga = /your aura attacks with one or more \+1\{p\} counters get go again/.test(t);
  return {cost: wc.cost, taps: wc.taps, oncePerTurn: wc.oncePerTurn,
          gaWithCounters: ga, ownTurnOnly: !!m0[1],
          cls: m0[2] || null, basePow: m0[3] ? +m0[3] : null,
          ga: /:\s*attack\.?\s*go again\b/.test(m[1])};
}

/* THE NUMBER AN AURA CARRIES, read off its printed keyword line.

   IT IS A PROPERTY, NOT THE PREVENTION POOL, and since v4.34 that is the
   ONLY reading. Cosmo's own text says so — "base {p} equal to their WARD"
   is a number the aura CARRIES — and SEN037's reminder text settles what
   spends it: "Ward 1 (If you would be dealt damage, DESTROY THIS to
   prevent 1 of that damage.)"

   THE OPEN RULING THIS HEADER USED TO CARRY IS ANSWERED. It read
   "whether a board aura's ward ALSO feeds the prevention pool is an open
   ruling" — and `fx.ops` was giving Spectral Shield `[["ward",1]]` all
   along, so the question was answered by accident, in the affirmative, as
   a standing pool banked at play that the permanent then outlived. The
   printed card answers it in the other direction: there is no pool, the
   permanent carries the number and pays for it with itself.
   `wardBearers` finds them and `effects.preventDamage` spends them. */
function wardValue(c){
  if(!c) return 0;
  const line = String(c.tx || "").split(/\n+/).map(l => clean(l).trim().toLowerCase())
    .find(l => /^ward\s+\d+$/.test(l));
  return line ? +line.split(/\s+/)[1] : 0;
}

/* THE PERMANENTS THAT CARRY A PRINTED `Ward N` (v4.34).

   BOARD **AND** GEAR, because the pool prints the keyword on both — seven
   auras and Uphold Tradition, a Mystic Arms piece. A board-only scan
   finds seven of the eight (v3.33's Magmatic Carapace, v3.55, v4.25), and
   the gear half is the one that was doing NOTHING before this: an
   equipment is dealt straight into the gear zone and never resolves, so
   the op that used to fill a prevention pool at play never ran for it.

   `wardValue` (v3.84) is the ONE reader of the printed line and it
   already answered for all eight — Cosmo asks it for an aura's base {p}
   and this asks it for the same number. Two readers of one printed value
   is where the drift starts, so there is one.

   A DESTROYED GEAR PIECE CARRIES NOTHING. It is filed when the resolution
   that destroyed it ends (v4.79), so it can still be in the array while
   this scan runs — the same guard `auraAttackOf` and `gearDef` keep.

   THE ORDER IS STABLE, because two peers and a replay must destroy the
   same permanent, and it is a TOTAL order — a ranking that leaves ties
   unbroken is a desync waiting for two equal wards (`sparring.js` states
   the same rule for two equal blockers). Four keys, and the middle two
   are arguments rather than tie-breaks:

     1. printed ward ASCENDING — the caller takes the smallest that
        covers what is left, so the cheapest sufficient one goes first
     2. BOARD before GEAR at equal ward — an equipment also carries a
        printed defence and an activated ability, so losing one gives up
        strictly more than losing an aura that carries only its ward
     3. FEWEST COUNTERS first (J284, a player, v9.38): a Spectral Shield
        with three +1{p} counters went to stop 1 damage while an empty
        one stood beside it. The counters leave with the permanent
     4. uid as a string, which is what makes it total */
function wardBearers(sd){
  if(!sd) return [];
  const out = [];
  for(const b of (sd.board || [])){
    if(!b || !b.card) continue;
    const w = wardValue(b.card);
    if(w > 0) out.push({where: "board", uid: b.uid, card: b.card, ward: w, ent: b});
  }
  for(const gp of (sd.gear || [])){
    if(!abilitiesLive(gp)) continue;
    const w = wardValue(gp);
    if(w > 0) out.push({where: "gear", uid: gp.uid, card: gp, ward: w, ent: gp});
  }
  const zone = x => x.where === "board" ? 0 : 1;
  const held = x => Object.values((sd.counters || {})[x.uid] || {}).reduce((n, v) => n + (typeof v === "number" ? v : 0), 0);
  return out.sort((a, b) =>
    a.ward - b.ward || zone(a) - zone(b) || held(a) - held(b)
    || (String(a.uid) < String(b.uid) ? -1 : String(a.uid) > String(b.uid) ? 1 : 0));
}

/* WHICH WARD GOES, WHEN NOBODY SAYS (v4.34): the smallest that alone covers what is left, else the largest, and of
   equals the first in `wardBearers`' order. It is what a seat with nobody in it gives, and what the sheet lists first. */
function wardDefault(bearers, left){
  if(!bearers || !bearers.length) return null;
  const most = bearers[bearers.length - 1].ward;
  return bearers.find(x => x.ward >= left) || bearers.find(x => x.ward === most);
}
/* IS IT A QUESTION WHICH WARD GOES? (J284, v9.39.) CR 6.5.1 (verbatim): "If there are two or more replacement effects that
   could replace an event with a modified event, then effects are applied based on an order determined by the turn-player and
   then an order determined by each controlling player." Ward is no "you may" (CR 8.3.20): something goes, and which is theirs.
   The wards the damage could take, the default first, or null when there is nothing to choose: one ward, damage that
   takes every ward there is, or wards nobody could tell apart (name, zone, number, counters, used or suspended).
   `only` names the wards that were in the arena when the damage came. */
function wardAsk(sd, left, only){
  if(!sd || !(left > 0)) return null;
  const ok = only ? new Set(only.map(String)) : null;
  const list = wardBearers(sd).filter(x => !ok || ok.has(String(x.uid)));
  if(list.length < 2 || list.reduce((a, x) => a + x.ward, 0) <= left) return null;
  const used = sd.weaponUsed || {}, ctr = x => (sd.counters || {})[x.uid] || {};
  const face = x => [x.where, x.card.name, x.ward, !!x.ent.spent, x.ent.susp || 0, !!used["aura" + x.uid],
    Object.keys(ctr(x)).filter(k => ctr(x)[k]).sort().map(k => k + ":" + ctr(x)[k]).join(",")].join("|");
  const kinds = new Map();
  for(const x of list) kinds.set(face(x), [...(kinds.get(face(x)) || []), x]);
  if(kinds.size < 2) return null;
  const first = wardDefault(list, left);   /* one of each kind is shown, with how many there are: they come in this order, so the first of its kind is the one the default names */
  const shown = [...kinds.values()].map(k => ({...k[0], ctr: ctr(k[0]), same: k.length}));
  return [...shown.filter(x => x.uid === first.uid), ...shown.filter(x => x.uid !== first.uid)];
}

/* WHAT THIS SIDE CAN PREVENT RIGHT NOW — the pool PLUS its permanents.

   THREE PLACES PUT A `ward N` PIP ON THE SCREEN and all three read the
   side field, which since v4.34 holds only the WINDOWED family. A seat
   holding a Ward 3 Waxing Specter would have shown nothing at all — and a
   number on screen that disagrees with what actually happens is the sev-2
   category the player TRUSTS (v3.39: a resource the player cannot see is
   one they cannot plan around).

   The two really are additive: the pool is spent first and the permanents
   after it, so their sum is the damage this seat turns aside. */
function wardTotal(sd){
  if(!sd) return 0;
  /* …plus the one-event shields (v5.06): what they turn aside of the next hit */
  return (sd.ward || 0) + (sd.wardNext || []).reduce((a, x) => a + ((x && x.n) || 0), 0)
       + wardBearers(sd).reduce((a, x) => a + x.ward, 0);
}

/* CAN THIS BOARD AURA ATTACK RIGHT NOW, AND FOR HOW MUCH? (v3.84)

   The aura's half of Cosmo's static, and the one reader all three callers
   ask — `judge.legal`, `judge.doActivate` and `effects.execute` — so no
   two of them can disagree about the cost or the power the way v3.80's
   three cost readers did.

   THE GRANT COMES FROM A DIFFERENT CARD, which is what makes this unlike
   `allyAttack`: an ally prints its own attack, and an aura is handed one
   by whatever is equipped. So the SIDE is an argument.

   "DURING YOUR TURN" IS THE CALLER'S ANSWER and there is no default: a
   caller that does not say gets NOTHING, which is weaker than printed and
   visible — the direction v3.24 takes with `defendValue`'s conditions and
   v3.72 with the arsenal put's source zone. Defaulting the other way
   would let an aura swing on the opponent's turn, which the card's first
   three words forbid. */
function auraAttackOf(card, sd, o){
  o = o || {};
  if(!card || !sd) return null;
  const w = wardValue(card);
  if(o.yourTurn !== true) return null;       /* "during your turn" */
  /* A DESTROYED PIECE GRANTS NOTHING — `gearDef` already answers 0 for
     one, and it is filed only when the resolution that destroyed it ends
     (v4.79), so it can still be in the array while the grant is asked.
     THE FIRST GRANT WHOSE SUBJECT THIS CARD IS (v6.47): Cosmo's asks for ward ("no ward, no
     weapon"), Iris's for an AURA of the printed class, both off structured fields. */
  const tys = (card.ty || []).map(x => String(x).toLowerCase());
  const g = (sd.gear || [])
    .map(x => abilitiesLive(x) ? auraWeaponGrant(x) : null)
    .find(gr => gr && (gr.cls ? (tys.indexOf("aura") >= 0 && tys.indexOf(gr.cls) >= 0) : w > 0));
  if(!g) return null;
  /* THE HERO'S FIRST-ATTACK DISCOUNT (v3.84) — Enigma's clause 1, and it
     is the CALLER'S ANSWER because it lives on a build, which this file
     cannot see. A caller that says nothing pays full price: weaker than
     printed and visible, the direction every optional answer here takes.

     "YOUR FIRST <NAME> ATTACK EACH TURN" IS A FACT ABOUT ONE NAMED CARD,
     so it is spent by a swing from a card of that name and by nothing
     else — a Waxing Specter attacking first must not spend the Spectral
     Shield's discount. `hist.auraAtkNames` is that record, and CR 4.4.4
     clears it at the turn boundary so "each turn" needs no other
     bookkeeping. */
  let cost = g.cost;
  const d = o.discount;
  if(d && d.amt && d.name
     && String(card.name || "").toLowerCase() === String(d.name).toLowerCase()
     && !((sd.hist || {}).auraAtkNames || [])
          .some(n => String(n).toLowerCase() === String(d.name).toLowerCase()))
    cost = Math.max(0, cost - d.amt);
  return {cost, taps: g.taps, oncePerTurn: g.oncePerTurn,
          power: g.basePow != null ? g.basePow : w, gaWithCounters: !!g.gaWithCounters, ga: !!g.ga};
}

/* THE GO AGAIN ON *THIS* ABILITY, not on a sibling. Cutty Shark prints
   TWO activated abilities — "Action - {r}, {t}: Attack" and "Once per
   Turn Action - {r}: Your next ally attack this turn gets +1{p}. Go
   again" — and only the second carries the keyword. Granting it to the
   attack would be reading one ability's text onto another. */
function attackLineGa(c){
  if(!c || printedKw(c, "go again")) return false;
  return String(c.tx || "").split(/\n+/).some(l =>
    /^(?:once per turn\s+)?(?:action|instant)\s*[-\u2014][^\n]*:\s*attack\b[^\n]*\bgo again\b/i.test(l.trim()));
}

/* Is this card's go again the TAIL OF AN ACTIVATED-ABILITY LINE rather
   than its own printed keyword line? One reader, asked by `fxParse` (to
   flag it) and by `allyAttack` (to grant it to the attack it belongs to).

   15 pool cards answer yes and 13 of them are Equipment or Weapons, which
   are never played from hand — so for those the distinction is invisible
   and `fx.ga` must keep working exactly as it does, or Mark of the
   Huntsman's swing silently loses its go again. The two that are neither
   are Limpit and Cutty Shark: allies, played from hand. */
function abilityGa(c){
  if(!c) return false;
  if(printedKw(c, "go again")) return false;       /* a real keyword line is the card's */
  return String(c.tx || "").split(/\n+/).some(l =>
    /^(?:once per turn\s+)?(?:action|instant)\s*[-\u2014][^\n]*\bgo again\b/i.test(l.trim()));
}

/* TWO LIMITS LIVE IN `weaponUsed` AND THEY EXPIRE DIFFERENTLY (CR 4.4.3d).
   Drop every entry whose limit is a per-turn ALLOWANCE — it comes back at
   every turn boundary, for both seats — and keep every entry that records
   a TAPPED permanent, because only its controller's untap step lifts that,
   and a permanent that is both tapped and once-per-turn is still tapped.

   Reading the limit off the piece's OWN printed line rather than storing a
   kind on the flag is what keeps it from drifting: `weaponCost` is already
   the one reader of that line and it answers both questions.

   They coincide for a weapon swing — action speed, so a seat only reaches
   it on its own turn — and stop coinciding at the first `Instant - Once
   per Turn` equipment ability, which is Crucible of Aetherweave, which is
   in Iyslander's gear. This lived in judge.js until v2.71; the trainer
   needed the same answer and a second copy of it is the no-mirror rule
   being broken in slow motion, so it moved here, beside `weaponCost`. */
/* Does the printed ACTIVATION cost tap the permanent? `weaponCost` answers
   this for a weapon's attack line and only for that — it requires ":
   attack" — so an equipment ABILITY ("Once per Turn Instant - {t}: …")
   reads as null there and would be treated as a plain allowance. Two
   shapes, one question, asked of the cost segment before the colon. */
function tapsToActivate(tx){
  /* SPLIT THE RAW TEXT, THEN CLEAN EACH LINE (v3.48). This called
     `clean(tx).split(/\n+/)`, and `clean` COLLAPSES the very newlines the
     split depends on — the same trap `printedKw` and `kwGated` each carry
     a comment about. The whole card arrived as one line, so the `.find`
     only ever matched a card whose activated ability is its FIRST printed
     line, and answered FALSE for any other.

     Two live casualties: Lyath Goldmane, whose "Instant - {r}{r}, {t}:"
     sits under his halving static, and Concealed Object, whose tap sits
     under its own destroy clock. For those two the flag was filed as a
     per-turn ALLOWANCE instead of a TAP, so `perTurnCleared` lifted it at
     the turn boundary rather than at the controller's untap step. */
  const line = String(tx || "").split(/\n+/).map(l => clean(l))
    .find(l => /^(?:once per turn )?(?:action|instant)\s*[-—]/i.test(l)) || "";
  const cost = (line.split(":")[0] || "");
  return /\{t\}/i.test(cost);
}
/* IS THIS PIECE'S ACTIVATED ABILITY AVAILABLE AT INSTANT SPEED, RIGHT NOW?
   Printed facts only: the speed off its own ability line, the piece still
   in play, and the once-per-turn / tap flag not yet set.

   It deliberately does NOT ask the WINDOW — priority.js owns that (CR
   8.1.6) — and does NOT ask the printed `activateIf` gate, because that
   reads board state the parser has no business knowing. Both are asked
   beside it by the caller.

   EXTRACTED SO IT CAN BE DRIVEN. As a `const instAb = …` inside the render
   it could only ever be pinned by grepping the source, and a grep for the
   call it guards stays green when the gate is replaced by `if(false)` —
   which is precisely how a drill went green against a disabled route
   during this change. Pin the gate, not the identifier; better still,
   make the gate a function a drill can call. */
function instantAbilityReady(gr, sd){
  if(!gr || !gr.pow || gr.destroyed) return false;
  if(!gr.powCard || !gr.powCard._instant) return false;
  const used = (sd && sd.weaponUsed) || {};
  return !used["gp" + gr.uid];
}
function perTurnCleared(sd){
  const used = (sd && sd.weaponUsed) || {};
  const out = {};
  for(const uid of Object.keys(used)){
    if(!used[uid]) continue;
    /* AN ABILITY'S FLAG IS NAMESPACED ("gp"+uid, "bp"+uid) so it cannot
       collide with the piece's own swing — so the lookup has to strip it,
       or every ability entry misses the gear list, reads as an allowance
       and silently untaps a tapped permanent on the wrong seat's turn. */
    const bare = String(uid).replace(/^(?:gp|bp)/, "");
    /* COMPARED AS STRINGS, deliberately. A gear uid is a NUMBER and the
       namespaced flag is a string, so stripping "gp9" yields "9" and a
       strict === against 9 never matches — the piece is not found, the
       entry falls through as an allowance, and a tapped ability untaps at
       the wrong boundary. The prefix only exists to keep an ability's flag
       from colliding with its piece's own swing, so identity here is the
       printed uid regardless of how it was spelled. */
    const piece = ((sd && sd.gear) || [])
      .find(x => x && (String(x.uid) === String(uid) || String(x.uid) === bare));
    if(!piece) continue;                    /* unknown: treat as an allowance */
    const wc = weaponCost(piece.tx || "");
    if((wc && wc.taps) || tapsToActivate(piece.tx || ""))
      out[uid] = true;                      /* still tapped — only (d) lifts it */
  }
  return out;
}
/* THE KEYWORD READERS (P5g1): an ability keyword is read by `hasKw` / `printedKw`; a label keyword's ability is
   lifted to its own gated field ("Crush - ..." to `fx.crush`), not run on play; an effect keyword is its op (draw,
   discard, banish), and a token keyword names the token an op creates. A keyword's event is noted where a card asks
   (tools/approx.js `keyword-events-where-asked`). Driven in test/cr8a.test.js.
   CR 8.0.4 (verbatim): "An ability keyword is a keyword that substitutes for the rules text of an ability."
   CR 8.0.5 (verbatim): "A label keyword is a keyword that groups abilities with common effects. A label keyword and
      its ability are typically written in the format "[KEYWORD] - [ABILITY].""
   CR 8.0.6 (verbatim): "An effect keyword is a keyword that substitutes for the rules text of an effect."
   CR 8.0.6a (verbatim): "When a discrete keyword effect is generated, or when a continuous effect is applied, it
      produces a corresponding event of that keyword."
   CR 8.0.7 (verbatim): "A token keyword is a keyword that refers to a specific token. A token keyword is typically
      written in the format "[KEYWORD] token."" */
const hasKw = (c,k) => (c.kw||[]).some(x=>String(x).toLowerCase().includes(k)) || new RegExp("\\b"+k+"\\b","i").test(c.tx||"");
/* A DOUBLE-FACED CARD'S TYPE LINE CARRIES BOTH FACES — "Runeblade Action //
   Earth Instant". The card you PLAY is the front face; the back is reachable
   only by melding, so every type question is asked of the front. Reading the
   whole line called Arcane Seeds // Life and Burn Up // Shock instants, which
   is exactly how an action card would slip past its action point below. */
/* MELD (P5g2): declared on the play, both halves resolve as one card. The pool's two melds print each half at 0, so
   twice the base cost is 0 (tools/approx.js `meld-at-zero`).
   CR 8.3.38 (verbatim): "Meld is a static ability that means "You may pay twice the base cost of this to play both
   halves of this.""
   CR 8.3.38a (verbatim): "If a player chooses to pay the alternative cost to play a card with meld, the player is
   considered to have melded and the card is melded. The card remains melded until it ceases to exist." */
/* ---- SPLIT CARDS (v3.34) ---------------------------------------------

   Two records in this pool are printed HORIZONTALLY and cut in half, and
   the reminder text on both says exactly what that means:

     Meld (You may play 1 or both halves of this card. Each costs 0.)

   IT IS ONE CARD, and that is the thing to hold on to. One pitch value,
   one defence value, one card in hand, one card in the graveyard. What is
   doubled is the TEXTBOX, not the card — so it cannot be dealt as two
   cards without breaking the 55-card count, the pitch value, the wall and
   the census all at once.

   You DECLARE, on playing it, which half you are playing — or, with meld,
   that you are playing both. The engine ran BOTH halves unconditionally
   and asked nothing, which made Burn Up // Shock deal FIVE arcane damage
   the moment it was played.

   THE BOUNDARY LIVES IN `tt`, AND ONLY THERE. `ty` flattens both faces
   into one list ("Runeblade","Action","Earth","Instant") — v2.39's note —
   so each half's types are read off its own segment of the display
   string. That is the documented case where `tt` knows more than `ty`. */
/* CR 9.2.1: "A split-card is a card with two names, typeboxes, and textboxes". CR 9.2.2: "A split-card is
   considered a single card with all the properties of both sides, except when put onto the stack."
   Driven in test/split.test.js. */
const isSplit = c => !!(c && (c.hz || /\/\//.test(String(c.tt || ""))));

/* The halves, left to right as the card is read when turned. Returns null
   for an ordinary card, so a caller must ask rather than assume. */
function splitHalves(c){
  if(!isSplit(c)) return null;
  const tts = String(c.tt || "").split("//").map(x => x.trim());
  const nms = String(c.name || "").split("//").map(x => x.trim());
  /* The text splits on a line that is exactly "//" — the database writes
     the separator as its own line between the two textboxes. */
  const lines = String(c.tx || "").split(/\n/);
  const at = lines.findIndex(l => l.trim() === "//");
  const txs = at < 0 ? [c.tx || "", ""]
    : [lines.slice(0, at).join("\n"), lines.slice(at + 1).join("\n")];
  if(tts.length < 2) return null;
  return tts.slice(0, 2).map((tt, i) => ({
    /* THE HALF IS A CARD FOR EVERY PURPOSE THE PARSER HAS. It carries the
       whole card's pitch, cost and defence, because those are printed once
       on the card and belong to it rather than to a half. */
    name: nms[i] || nms[0] || c.name, tt,
    ty: tt.split(/\s+/).filter(Boolean),
    tx: (txs[i] || "").trim(),
    /* A HALF'S KEYWORDS ARE WHAT ITS OWN TEXTBOX PRINTS, and the card's
       `card_keywords` list is NOT that: it is a keyword INDEX for the
       whole card (v2.31). Both of these print `["Meld","Go again"]` while
       Go again is on the TOP half only — copying the list to both halves
       hands the instant half a keyword it does not print, which is the
       most valuable keyword in the game to get wrong. Left empty, so
       `hasGA` and friends read the half's own text. */
    kw: [],
    pitch: c.pitch, cost: c.cost, def: c.def, power: c.power,
    uid: c.uid, _half: i, _of: c.name
  }));
}

/* WHICH HALF IS BEING PLAYED, as an fx (v3.34).

   `half` is 0, 1, or "both". For an ordinary card it is ignored and the
   card's own fx comes back, so every caller can ask unconditionally.

   MELD MERGES THE TEXTBOXES, NOT THE CARD. The CR is explicit that a
   melded split card is a SINGLE card, played as a SINGLE layer, with the
   properties of both sides — so the two op lists concatenate and the
   keywords are the union.

   RESOLUTION ORDER IS A STATED APPROXIMATION. The CR resolves a melded
   card one side then the other with priority between; this runs them in
   printed order as one layer. Both pool cards' halves are independent —
   two Runechants and 1 life, a delayed rider and 1 arcane — so no order
   is observable on either. Revisit if a split card ever prints halves
   that interact. */
function splitFx(card, half){
  if(!isSplit(card)) return fxParse(card);
  const hs = splitHalves(card);
  if(!hs) return fxParse(card);
  if(half === 0 || half === 1) return fxParse(hs[half]);
  const a = fxParse(hs[0]), b = fxParse(hs[1]);
  /* MELDED, THE RIGHT SIDE RESOLVES FIRST (v8.10). CR 5.3.4d: "If the layer is melded and it is its first time
     being resolved, only the right-side resolution abilities generate their effects, then resolution stops and
     the turn-player gains priority; if it is the second time is being resolved, only the left-side resolution
     abilities generate their effects". The order is the CR's; the priority window between the two is not
     (tools/approx.js `meld-resolves-once`). Driven in test/cr5.test.js. */
  return Object.assign({}, a, b, {
    ops: [...(b.ops || []), ...(a.ops || [])],
    onHit: [...(a.onHit || []), ...(b.onHit || [])],
    conds: [...(a.conds || []), ...(b.conds || [])],
    ga: !!(a.ga || b.ga),
    self: (a.self || 0) + (b.self || 0),
    tier: (a.tier === "full" && b.tier === "full") ? "full" : "part"
  });
}

/* DOES THE CHOSEN HALF COST AN ACTION POINT? CR 8.1.1 / 8.1.6, and the
   ruling that makes melding expensive: if EITHER side of a melded card
   has the Action type the play costs an action point and needs an empty
   stack, even though the other side is an Instant. */
function splitCostsAP(card, half, window){
  if(!isSplit(card)) return costsAP(card, window);
  const hs = splitHalves(card);
  if(!hs) return costsAP(card, window);
  if(half === 0 || half === 1) return costsAP(hs[half], window);
  /* TWO DIFFERENT QUESTIONS, and they take different answers.

     "both" is MELD: the CR plays it as one layer on an empty stack for an
     action point if EITHER side is an Action, even though the other is an
     Instant. So: OR.

     NOTHING DECLARED YET is the affordability check asking whether the
     card can be played at all — and it can, if ANY half is free in this
     window. Answering it with meld's rule refuses a seat with no action
     point a card whose instant half costs none. So: AND. */
  if(half === "both") return costsAP(hs[0], window) || costsAP(hs[1], window);
  return costsAP(hs[0], window) && costsAP(hs[1], window);
}

const frontFace = c => String((c && c.tt) || "").split("//")[0];
const isAR = c => /attack reaction/i.test(frontFace(c));
const isDR = c => /defense reaction/i.test(frontFace(c));
const isRx = c => isAR(c) || isDR(c);
const isInstantT = c => /\binstant\b/i.test(frontFace(c)) && !/reaction/i.test(frontFace(c));

/* ---- WHAT COUNTS AS "A CARD WITH 6 OR MORE {p}" ---------------------
   ONE QUESTION, ASKED IN ONE PLACE. It was spelled `(c.power||0)>=6` in
   five separate spots across index.html and effects.js — the pitch-zone
   check, the graveyard check, the play-gate, the discard pool and an
   inline find. That is the same shape as the five hand-rolled copies of
   "may this be played here" that `rxAllowed` replaced in v2.40, and it
   drifts the same way.

   It is not a constant, because a hero can change it. KAYO prints:

     "Attack action cards you own get +1{p} while they are in any zone
      other than the combat chain."

   The combat chain is where an attack STRIKES, so this is deliberately
   NOT a damage buff — it is a THRESHOLD rule. A printed-5 attack action
   is a 6 in hand, in the pitch zone, in the graveyard, in the arsenal
   and in the deck, and reverts to 5 the moment it is declared. Kayo's
   deck is 22 cards that print 6+ and 23 attack actions that print
   exactly 5 — all of them the pitch-2 and pitch-3 cards you actually
   pitch — so without this rule the deck's own engine never fires.
   RULING (user, 2026-08-08): every 6+ check sees the buffed value; the
   strike sees the printed one.

   `zonePow` is therefore the value a THRESHOLD reads. Nothing in the
   damage path may call it, and no caller passes a build for a card on
   the chain. */
const isAtkActionCard = c => {
  if(!c) return false;
  /* THE STRUCTURED ARRAY IS THE AUTHORITY (v2.44) — type_text carries
     errors on 5 of the database's records. The one thing the display
     string knows better is a DOUBLE-FACED card, whose `ty` flattens
     both faces, so fall back to the FRONT of `tt` when there is no
     array to read. */
  if(Array.isArray(c.ty) && c.ty.length && !/\/\//.test(c.tt || ""))
    return c.ty.indexOf("Action") >= 0 && c.ty.indexOf("Attack") >= 0;
  const ff = frontFace(c);
  return /attack/i.test(ff) && /action/i.test(ff) && !/reaction/i.test(ff);
};
/* ITS TWIN, and the two are NOT complements: a Defense Reaction carries
   no Action at all and is neither. Lived in effects.js until v3.31, where
   `qualMatches` also needed it — so it moved rather than being copied. */
const isNonAtkActionCard = c => {
  const ty = (c && c.ty) || [];
  return ty.some(t => /^action$/i.test(String(t)))
      && !ty.some(t => /^attack$/i.test(String(t)));
};
/* THE UNION OF THE TWO ABOVE (v3.78) — Lyath's "defending ACTION cards
   you control get +1{d} this turn", where the printed subject is neither
   half but both. It is NOT `!isNonAtkActionCard`: a Defense Reaction
   carries no Action at all, so the complement of one twin sweeps in a
   whole type the card never names — the same trap "Reaction" contains
   "action" sets for a `tt` scan (v2.44). Ask the array for Action. */
const isActionCard = c => {
  const ty = (c && c.ty) || [];
  return ty.some(t => /^action$/i.test(String(t)));
};
/* AN ARROW, off the structured array (v4.91). `isArrow` above reads `tt`,
   which carries stray words on five database records; the play-zone rule
   asks this one, and falls back to the FRONT of the printed line only for
   a record with no array (a hand-built fixture, a warm old cache). */
const isArrowCard = c => {
  if(!c) return false;
  if(Array.isArray(c.ty) && c.ty.length && !/\/\//.test(c.tt || ""))
    return c.ty.some(t => /^arrow$/i.test(String(t)));
  return /\barrow\b/i.test(frontFace(c));
};

/* DOES THE CARD BOOST BANISHED PAY OFF? (v5.37) Boost's reminder grants go
   again when the banished card is a Mechanologist card. One reader, asked by
   `execute` at the banish and by `judge.boostShare` for the seat policy, off
   the structured array (v2.39: the array is the authority). The printed line
   is the fallback only for a record with no array. Measured: the two agree
   on all 797 pool records, so this moves nothing today. */
const boostPays = c => {
  if(!c) return false;
  if(Array.isArray(c.ty) && c.ty.length)
    return c.ty.some(t => /^mechanologist$/i.test(String(t)));
  return /mechanologist/i.test(String(c.tt || ""));
};

/* ---- DOES THIS DECLARED DEFENDER POP A PHANTASM ATTACK? (v4.31) ------

   The database prints no reminder text for any keyword, and this project
   has said so in six places while reading printed CARD FACES one at a
   time to settle them. SAT011 — a card face from a set upstream does not
   carry yet — prints phantasm's reminder in full, and upstream's OWN
   `csvs/english/keyword.csv` says the same thing independently:

     "When this is defended by a NON-ILLUSIONIST ATTACK ACTION CARD with
      6 or more {p}, destroy this."            — SAT011, fetched and read
     "When an attack with phantasm is defended by a 6{p}+ non-Illusionist
      attack action card, the attack is destroyed and the combat chain
      closes."                        — the-fab-cube keyword.csv, develop

   THE ENGINE ASKED ONLY FOR THE SIX. `(c.power||0) >= 6` over the wall,
   so TWO printed restrictions were dropped — and the Illusionist half is
   LIVE, measured: the pool's nine 6+-power Illusionist attack action
   cards are Enigma's OWN phantasm attacks at every pitch (Enigma Chimera,
   Phantasmal Haze, Spectral Rider), so an Enigma blocking with one popped
   the opponent's, which the keyword forbids by name.

   IT IS WEAKER THAN PRINTED for the attacking card, which is why nothing
   here could see it: the one-sided fairness sweep looks only for cards
   that are too STRONG, and coverage reads all four phantasm cards `full`
   because the keyword line is correctly consumed as a `noop`.

   THE ATTACK-ACTION-CARD HALF IS LATENT, and that is measured too rather
   than assumed: nothing in the pool can reach a wall without being one.
   `wall` is the declared NON-EQUIPMENT cards, so the Sledge and
   Teklovossen go down the gear branch, the three demon Tokens are never
   in a hand, and the two 6+-power Ally cards print no defence at all, so
   `legal` refuses to declare them. It is still a printed restriction,
   and a reader that ignores one is reading the card wrong whether or not
   anything notices today (v3.73) — so it is drilled with a synthetic.

   THE POWER IS THE PRINTED ONE, deliberately and unchanged: this reads
   the DEFENDING card, which is the opponent's and is already on the
   combat chain, the one zone Kayo's clause 2 excludes. Both reasons say
   printed, and that reading is a RULING (user, 2026-08-08).

   "Illusionist" is a literal here beside the 6, and that is the same kind
   of literal: it is part of what the WORD phantasm means, not a fact
   about any card. A card NAME in the parser breaks the golden rule
   because the card is data; a keyword's own printed definition is rules.
   Read off the STRUCTURED ARRAY (v2.44), never `tt`. */
const phantasmPops = c => {
  if(!c) return false;
  if((c.power || 0) < 6) return false;
  if(!isAtkActionCard(c)) return false;
  return !((c.ty || []).some(t => /^illusionist$/i.test(String(t))));
};

/* ---- HOW MUCH ARCANE DAMAGE THIS CARD'S EFFECT DEALS (v3.39) --------
   Blaze's ability asks it twice — once as a FILTER ("with an effect that
   deals arcane damage equal to X") and once as the COST — so it lives in
   one place rather than being computed at each site.

   THE UNCONDITIONAL OPS ONLY. A gated arcane ("if you've dealt arcane
   damage this turn, deal 6 instead") is not an amount the engine can
   promise, and this number IS the price: Emeritus Scolding prints 4 with a
   conditional 6, and charging 6 for a card that deals 4 is the wrong
   direction. A card with no readable arcane answers 0 and is simply never
   offered — weaker than printed and visible. */
const arcAmount = c => !c ? 0 : (fxParse(c).ops || [])
  .filter(o => o && o[0] === "arcane" && typeof o[1] === "number")
  .reduce((a, o) => a + o[1], 0);

const zonePow = (c, b) => (c && c.power != null ? +c.power : 0)
  + ((b && b.atkPowOffChain && isAtkActionCard(c)) ? b.atkPowOffChain : 0);
/* THE EVENTS A `payCost` WATCHER MAY WATCH FOR (v3.93, one body v4.52).
   A CLOSED vocabulary, and closed harder than most: one of the two cost
   verbs DESTROYS the player's own equipment, so a trigger nobody built
   would spend a piece on an event that never happens — or worse, on one
   that happens for a different reason.

   IT WAS TWO READERS OF ONE QUESTION (v4.52). This answered for the
   `destroy this` cost while the `you may pay` branch carried its own
   inline alternation of four more phrases — the same question, asked
   twice, so a trigger could be (and was) added to one half and not the
   other. The cost VERB and the EVENT are orthogonal: which of the two
   prices a card charges says nothing about what it is watching for, and
   v4.21's rule is to fix the family rather than the member in front of
   you. Measured over the pinned pool before merging: the seven phrases
   are pairwise disjoint under their own anchors (`this hits` and `this
   hits a hero` are separate patterns), and NO record's parse moves.

   THE THRESHOLD TRAVELS WITH THE TRIGGER rather than being known by the
   site that fires it (v3.88's `thisWayMet` rule): Beaten Trackers prints
   6 and is the only card of its shape, so a literal at the fire site is
   invisible to every pool fixture.

   "A RANDOM CARD" IS THE DISTINCTION THAT MATTERS. Kayo's hero clause
   fires on ANY discard; this one only on a random one, and reading the
   two as the same event hands out a free action point every time a cost
   is paid by choice. */
/* WHICH OF THOSE EVENTS `offerPayCost` ACTUALLY FIRES (v4.52) — a
   census, pinned as a SET the way `PENDING_KINDS` and `CTR_KINDS` are,
   because the two cost verbs this vocabulary serves are not equally
   supported at every site.

   `effects.offerPayCost` builds its sheet through `payCostSpec`, which
   knows BOTH prices — the resources and the permanent. `defends` is the
   one trigger it never fires: a declared defender is not a watcher
   sitting in a zone, so the trainer scans the WALL for it in a site of
   its own, and that site carries `{uid, name, cost, ops}` and drops
   `destroySelf` on the floor. A `destroy this` cost routed there would
   hand its payload over for free, which is v2.04 read from the other
   end.

   SO THE DESTROY VERB REQUIRES MEMBERSHIP AND THE PAY VERB DOES NOT.
   Both prices are honoured at every site in this set; only the resource
   price is honoured at the wall. Measured: no pool record prints a
   `destroy this` cost on a defends trigger, so this refuses nothing that
   exists and is the never-parse-ahead-of-wiring rule stated as data.

   IT IS ALSO WHY `defends` IS NOT SIMPLY DELETED as unreachable here:
   Brothers in Arms is live in two precon lists and its resource cost IS
   offered — on ONE board. See `tools/approx.js`,
   `paycost-defends-trainer-only`. */
const OFFER_TRIGGERS = ["discardRandom", "weaponHit", "selfHitHero",
                        "playAura", "allyDiesOrPhantasm"];

function payTrigger(phrase){
  const p = String(phrase||"").trim().toLowerCase();
  let m;
  if((m = p.match(/^you discard a random card with (\d+) or more \{p\}$/)))
    return {trigger: "discardRandom", trigN: +m[1]};
  if(/^an? weapon attack you control hits$/.test(p))
    return {trigger: "weaponHit"};
  /* THE WATCHER CAN BE THE CARD THAT HIT (v4.37). Both v3.93 records are
     Legs pieces watching an event somewhere else; Mark of the Huntsman
     prints the same cost on the DAGGER ITSELF, so `offerPayCost`'s `ok`
     predicate is what tells the two apart — it is asked per watcher, and
     here it asks whether this piece is the one that hit.

     "A HERO" IS PART OF THE TRIGGER, NOT DECORATION (v3.45). A bare
     "when this hits" fires on a hit at an ALLY too, which is a different
     event and a different card; no pool record prints the bare form on
     this cost, so it stays out of the vocabulary and an unknown trigger
     leaves the card unclaimed. */
  if(/^this hits a hero$/.test(p))
    return {trigger: "selfHitHero"};
  /* THE TWO THE `you may pay` BRANCH USED TO SPELL INLINE. Their names
     are that branch's own, because the sites that consume them were
     written against these strings.

     IT SPELLED FOUR, AND TWO HAD NO CARD (v4.52). `this attacks` and
     `this hits` were written as a generalisation and measured over the
     pinned pool they have ZERO claimants — the ten records printing
     "when this attacks/hits, you may …" all pay with a DISCARD or a
     BANISH and are `optCost`'s, not this reader's. Unclaimed vocabulary
     is v4.50's finding one reader over, and here it is worse than inert
     twice over:

       - `attacks` and `hits` have no `offerPayCost` fire site either, so
         a card reaching one would parse a payload with no schedule —
         the single shape `failstates.js` cannot see (v3.07).
       - and the bare `hits` is a phrase v3.45 measured and EXCLUDED by
         name: "a hero" is part of the trigger, so a bare "when this
         hits" fires on a hit at an ALLY, which is a different event.
         Merging the two readers quietly brought it back.

     So they are deleted rather than carried, and the near-miss stays
     refused: a drill drives both wordings and fails if either is read. */
  if(/^this defends$/.test(p))     return {trigger: "defends"};
  if(/^you play an aura$/.test(p)) return {trigger: "playAura"};
  /* ONE PRINTED CLAUSE NAMING TWO EVENTS (v4.52) — `entersLeaves`'s shape
     (v3.20), which is this file's answer for exactly this sentence:

     > "Whenever an attacking ally you control dies OR an attack action
     >  card you control is destroyed by phantasm, you may pay {r}{r}{r}.
     >  If you do, destroy this and gain 1 action point."
     >                                   — SILENT STILETTOS, Enigma's Legs

     ONE TRIGGER NAME, TWO SITES ANSWER TO IT. Splitting it into two
     triggers would need `payCost.trigger` to become a list, and every
     existing record then carries a one-element array for a card that
     names one event — a shape change with no card behind it.

     THE TWO HALVES ARE NOT EQUALLY REACHABLE, AND THAT IS MEASURED.
     Every pool record a phantasm pop can destroy is an `Illusionist
     Action - Attack` (4 cards, 12 records) and Enigma decks four of
     them, so that half is LIVE. The other half needs an ATTACKING ally
     to die, and `effects.allyDeath`'s one caller is handed the ally that
     was the attack TARGET — so it is latent, gated on the caller's own
     answer (v3.69), and drilled with a synthetic (v3.73). */
  if(/^an attacking ally you control dies or an attack action card you control is destroyed by phantasm$/.test(p))
    return {trigger: "allyDiesOrPhantasm"};
  return null;
}

const pow6 = (c, b) => zonePow(c, b) >= 6;

/* ---- A KEYWORD THE CARD ONLY GRANTS CONDITIONALLY -------------------
   v2.31 established that `card_keywords` is an INDEX — it lists every
   keyword APPEARING on the card, including ones the text grants only
   under a condition — and applied the fix to `fx.ga`. It was never
   applied to `hasKw`, which is what the trainer asks for every OTHER
   keyword, and `hasKw` matches the raw text as well as the list. So:

     Pulping — "If a card with 6 or more {p} is discarded this way,
                this gets dominate."

   was held to one blocker on EVERY swing, its printed gate pure
   decoration. Same shape, same card family, four versions later.

   THE DISCRIMINATOR IS THE GATE WORD, AND A TRIGGER IS NOT A GATE.
   "When this attacks, intimidate" (Smash Instinct) fires every time the
   card attacks — treating that as conditional would make the card do
   nothing. "If X, this gets dominate" may not fire at all. So `if` and
   `unless` gate; a bare `when`/`whenever` does not, unless the when-
   clause itself carries a nested `if` (Spectral Rider: "When you play
   this, IF you control a Spectral Shield, this gains overpower").

   Across the whole pool exactly three keywords are non-standalone and
   gated this way: Pulping's dominate, Spectral Rider's overpower, and
   Smash Instinct's intimidate — which this correctly does NOT flag. */
const kwGated = (c, k) => {
  if(!c || !k) return false;
  const raw = String(c.tx || "");
  const tx = clean(raw);
  if(!tx) return false;
  const kw = String(k).toLowerCase();
  const rx = new RegExp("\\b" + kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
  if(!rx.test(tx)) return false;
  /* A KEYWORD PRINTED ON A LINE OF ITS OWN IS UNCONDITIONAL, whatever else
     the card says — v2.31's layout rule, and the database really does put
     real keyword lines in their own paragraph.
     READ THE RAW TEXT HERE, NOT THE CLEANED ONE: `clean` collapses the
     newlines this rule depends on. Getting that wrong reported Loot the
     Arsenal and Loot the Hold as too strong — both print "Go again" on its
     own final line, and both happen to carry an "If you do, …" inside a
     QUOTED ability granted to another card, which the sentence scan below
     then read as the gate. */
  if(raw.split(/\n+/).some(l => new RegExp("^\\**" + kw + "\\**\\.?$", "i").test(l.trim()))) return false;
  /* otherwise: is EVERY sentence mentioning it gated? */
  const sentences = tx.split(/(?<=\.)\s+|\n+/).filter(s => rx.test(s));
  if(!sentences.length) return false;
  return sentences.every(s => {
    const before = s.slice(0, s.search(rx)).toLowerCase();
    if(/\b(if|unless)\b/.test(before)) return true;          // a real condition
    return false;                                             // a bare when/whenever trigger, or plain text
  });
};
/* what the card actually HAS right now, before any conditional grant */
const hasKwNow = (c, k) => hasKw(c, k) && !kwGated(c, k);

/* ---- DOES THE CARD *PRINT* THIS KEYWORD? (v2.84) ---------------------
   The third predicate, and the three answer genuinely different
   questions. Reaching for the wrong one is how a keyword gets granted
   off raw text, which is v2.31's bug:

     hasKw      the keyword appears ANYWHERE — list or text. Deliberately
                loose, and load-bearing: 58 pool cards grant go again
                inside a sentence and really do gain it.
     hasKwNow   ...and no `if`/`unless` gates every mention of it.
     printedKw  the card CARRIES the keyword as printed rules text —
                nothing about whether it currently applies.

   The discriminator is v2.31's layout rule: the database puts a real
   keyword line in its own paragraph, so a printed keyword stands alone
   on a line while a reference sits inside a sentence. If the text never
   mentions it at all, trust `card_keywords`.

   WHY THIS EXISTS: an ADDITIONAL COST cannot be conditionally granted.
   Boost is printed on the card or it is not — so "when you boost a card"
   (Hyper Driver) and "the next attack you boost this turn" (Re-Charge!)
   are references to the mechanic, and `hasKw` answers TRUE for both.
   Offering their controller boost's cost would be strictly stronger than
   printed, the direction that steals games. Neither prints the keyword;
   both are Mechanologist non-attacks; and the trainer only escaped by
   ALSO testing `isAttack`, which is an accident rather than the rule —
   a non-attack that genuinely printed Boost would be wrong there. */
const printedKw = (c, k) => {
  if(!c || !k) return false;
  const raw = String(c.tx || ""), kw = String(k).toLowerCase();
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /* READ THE RAW TEXT, NOT THE CLEANED ONE — `clean` collapses the very
     newlines this rule depends on. Same trap kwGated documents above. */
  /* A KEYWORD LINE MAY CARRY A RIDER (v3.33), and 21 pool cards print one:
     the database writes a TRIGGERED keyword as "Crush - When this deals 4
     or more damage to a hero, …" — still its own line, still the layout
     rule this function is built on, and the old test demanded the line be
     the keyword and NOTHING else. So `printedKw(c,"crush")` was FALSE for
     every crush card in the pool, and the same for reprise, high tide,
     surge and heave.

     THE WIDENING IS THE DASH, NOT A SUBSTRING. The keyword must still
     START the line, so "when you boost a card" and "your attacks with
     stealth" — the references this function exists to exclude — are
     untouched. Measured across the pool and every keyword: 21 answers
     move, all of them cards that genuinely carry the keyword, and none
     for boost, go again, stealth or dominate.

     A PARAMETER IS PART OF THE KEYWORD. "Heave 3" is one line. */
  if(raw.split(/\n+/).some(l => new RegExp(
        "^\\**" + esc + "(?:\\s*\\d+)?\\**\\.?(?:\\s*[-\u2014]\\s|$)", "i").test(l.trim())))
    return true;
  if(!new RegExp("\\b" + esc + "\\b", "i").test(raw))
    return (c.kw || []).some(x => String(x).toLowerCase().includes(kw));
  return false;
};
/* DOES AN ARSENAL TURN'S RIDER APPLY TO THIS CARD? (SPXFLIPCRUSH) One body for the engine
   (`effects.applyArsGrant`, which grants it) and the judge (`judge.arsTurnPays`, which tells the
   AI seat whether turning the card pays): Bravo's "If it has crush, it gets +2{p} and dominate"
   is `{ifKw: "crush"}`, answered by `printedKw`; `{ifTt}` by the type line; no qualifier: always. */
const arsGrantMet = (c, grant) => !!c && !!grant
  && (grant.ifKw ? printedKw(c, grant.ifKw)
    : grant.ifTt ? new RegExp("\\b" + grant.ifTt + "\\b", "i").test(c.tt || "")
    : true);

/* ---- USURP — THE COST AND WHAT PAYS IT (v6.39) -------------------------

   CR 8.3.49 (verbatim): "Usurp is a play-static ability that means 'As an
   additional cost to play this, destroy a Runechant if able. If you
   destroy a Runechant in this way, this gets +2 {p}.'" CR 8.3.49a: "If a
   player pays the additional cost to play a card with usurp, the player
   and the played card are considered to have usurped and Runechant that
   was destroyed is considered to have been usurped."

   "IF ABLE" IS NOT "YOU MAY": with a Runechant in the arena the cost is
   paid, and with none the card is still played, at its printed power.
   So there is nothing to ask while every Runechant is the same token.

   `printedKw`, NEVER `hasKw` (an additional cost is carried or it is not).

   WHICH RUNECHANT IS THE PLAYER'S CHOICE (v6.42). The special Runechants
   ("This counts as a Runechant", CR 1.8.8 at `fx.countsAs`) are Runechants
   too, and destroying one is not the same play as destroying a token:
   Runechant of Lust pays a Runechant token when an attack usurps it, Sloth
   gives the attack go again. So:

     usurpTargets(sd)       every entry that may pay — the CANDIDATES;
     usurpOffer(card, sd)   the question, or null when there is none to
                            ask: one uid per DIFFERENT card (by name), and
                            null while every candidate is the same card (all
                            plain Runechant tokens: nothing to choose, so no
                            question is asked, exactly as before v6.42);
     usurpTarget(sd, uid)   the entry that pays: the one the player named
                            when it is a candidate, else the first.

   The answer is a COST, so both boards ask it as a `pending` before the
   card resolves (`judge.maybeUsurp`, the trainer's `usurppick`) and it rides
   to `execute` on the state as `_usurpUid`, `_fuseUid`'s seam. */
const usurps = c => !!c && printedKw(c, "usurp");
const usurpTargets = sd => ((sd && sd.board) || []).filter(isRunechant);
function usurpOffer(card, sd){
  if(!usurps(card)) return null;
  const seen = new Set(), uids = [];
  for(const b of usurpTargets(sd)){
    const k = norm(b.card.name);
    if(seen.has(k)) continue;
    seen.add(k); uids.push(b.uid);
  }
  return uids.length > 1 ? {uids} : null;
}
function usurpTarget(sd, uid){
  const all = usurpTargets(sd);
  return (uid != null && all.find(b => b.uid === uid)) || all[0] || null;
}

/* ---- BLOOD DEBT — WHICH BANISHED CARDS BILL THEIR OWNER (v6.38) --------

   CR 8.3.11 (verbatim): "Blood Debt is a triggered-static ability. Blood
   debt means 'While this is in your banished zone, at the beginning of
   your end phase, lose 1 {h}.'" CR 8.3.11a: "Blood debt only triggers if
   its source is public in the banished zone at the beginning of the
   owner's end phase."

   `printedKw`, NEVER `hasKw`: the Gate to i'Arathael says "target action
   card WITH BLOOD DEBT" and is a reference, not a carrier. One life per
   card, so the answer is the cards, not a count.

   PUBLIC (8.3.11a): every card in `banish` is face-up in this engine.
   The one face-down banish, intimidate's, is held in its own field
   (`intimidated`) and never enters the zone this reads. A reader that
   ever files a face-down card into `banish` must teach this function. */
function bloodDebt(banish){
  return (banish || []).filter(c => c && printedKw(c, "blood debt"));
}

/* ---- CRANK — THE KEYWORD'S OWN PARAMETERS (v4.24) --------------------

   The database carries no reminder text for any keyword, and the SDA023
   face of Boom Grenade prints it — fetched and read:

     **Crank** (As this enters the arena, you may remove a steam counter
     from it. If you do, gain an action point.)

   TENTH TIME READING THE PRINTED CARD FIRST HAS PAID (v3.32, v3.54,
   v3.66, v3.78, v3.99, v4.20, v4.22). `card.printings[].image_url` is in
   every pool record.

   SO IT IS AN OPTIONAL SELF-COST, PAID IN COUNTERS, AT THE MOMENT THE
   PERMANENT LANDS — and it is what makes the counter clock a decision
   rather than a countdown: bank the action point now and the item dies at
   the next upkeep, or hold the counter and buy a turn of uptime with it.
   v4.23 built the clock and left this half honestly `skip`.

   THE PARAMETERS ARE THE KEYWORD'S, NOT THE CARD'S. No printing carries a
   number, so the kind, the amount and the payload are the keyword's own
   definition and live here, once, with the printing cited — the same
   treatment `suspense`'s two counters get (RULING 2026-07-25) and for the
   same reason. Four pool records print it and all four print it bare.

   `printedKw`, NEVER `hasKw` (v2.84's three questions). An ADDITIONAL
   COST cannot be conditionally granted, and neither can a triggered
   ability a keyword names: the card CARRIES crank as printed rules text
   or it does not. Measured over the pool: `hasKw` and `printedKw` agree
   on all four records here, so the discriminator is drilled with a
   synthetic near-miss (v3.73). */
/* FUSION IS A COST, AND IT WAS BEING TAKEN WITHOUT BEING PAID (v4.27).

   > "[TALENT] Fusion" — as an additional cost to play this, YOU MAY
   > reveal a [TALENT] card from your hand.

   `fx.fusionCost` has parsed the keyword line since it was written and
   `execute` settled `fused` by SCANNING THE HAND — so the bonus was
   taken on every play that could take it, no card was ever named, and
   the opponent learned nothing. That is v2.04's free-ability shape read
   from the other end: **the reward without the cost.** The price a
   reveal charges is INFORMATION, and in a two-player game with hidden
   hands that is the whole of what the card asks for.

   A "YOU MAY" THAT CANNOT BE REFUSED IS STRONGER THAN PRINTED (v3.90),
   and a printed choice never offered is sev-1 on `failstates.js`'s own
   scale — the player can see the card did something they were not asked
   about. The ruling recorded 2026-07-25 says it in as many words: the
   pop-up shows the qualifying cards, THEY CHOOSE ONE, and the opponent
   is shown it.

   THIS IS THE READER, ONCE, FOR BOTH BOARDS (v3.01). It answers WHICH
   cards in a given hand could pay, so the offer, the legality of an
   answer and the feed line cannot disagree about it — and the card
   asking is excluded by uid, because a card being played is not in the
   hand to reveal.

   THE TALENT COMES OFF THE STRUCTURED ARRAY (v2.39's ruling: where `tt`
   and `ty` conflict the array wins). Measured over all 797 records for
   both printed talents: the two readers agree on every one, so this
   moves nothing today and is right the day they diverge. A DFC's array
   carries BOTH faces, which is correct here rather than a hazard — the
   reveal shows the physical card, and a card printing Lightning on
   either face IS a Lightning card. */
/* A HAND THE OTHER SEAT CANNOT SEE ALL OF (M13 S2, handoff 42): a card in it (not `except`) carries no known mark
   (`_kh`). Read only off what both seats hold (a placeholder has no mark either), so both decide it alike. Whether
   such a hand holds a card that MATCHES is its owner's secret: a search of it opens either way (prompts.js
   `promptVeiled`, judge.js `maybeFuse`). */
const handVeiled = (sd, except) => ((sd && sd.hand) || []).some(c => c && (except == null || c.uid !== except) && !c._kh);
function fusionOffer(card, sd, uid){
  const fx = fxParse(card);
  if(!fx.fusionCost || !sd) return null;
  const types = fx.fusionCost.types;
  /* a lean state's placeholder may be any card: it stands in the offer (judge.js `maybeFuse` veils the list) */
  const uids = (sd.hand || [])
    .filter(c => c && c.uid !== (uid != null ? uid : (card && card.uid)))
    .filter(c => leanPh(c) || types.some(t => (c.ty || []).some(x => String(x).toLowerCase() === t)))
    .map(c => c.uid);
  return uids.length ? {types, uids} : null;
}

const crankCost = c => printedKw(c, "crank")
  ? {kind: "steam", n: 1, ops: [["ap", 1]]} : null;

/* ---- WHICH CARDS COULD PAY A CHARGE (v4.33) -------------------------

   > "As an additional cost to play this, YOU MAY charge your hero's soul."
   >
   > "As an additional cost to playing a card with charge you may put a
   >  card from your hand into your hero's soul. … *You may elect to not
   >  pay the additional cost of charge — however this would mean you did
   >  not charge.*"    — the-fab-cube `csvs/english/keyword.csv`, develop

   THE PARSE HAS READ THE "YOU MAY" SINCE CHARGE WAS BUILT, and `execute`
   ignored it: the block auto-picked from hand whenever the hand was
   non-empty, preferring whatever pitch the card's own rider asked for.
   Its own comment said why — *"the trainer has no prompt wired for a cost
   paid before the card's own total is struck"* — and that stopped being
   true at v4.27, which built exactly that for fusion. A recorded reason
   is only as good as the day it was measured (v3.69, v4.26).

   IT IS A COST, NOT A BONUS, so being unable to refuse is WEAKER than
   printed for its controller, not stronger — which is why the one-sided
   fairness sweep is blind and all nine records read `tier: full`. Bolt
   of Courage is the sharpest: charged, it gets *"when this hits, draw a
   card"*, so the engine spent a card from hand for a CONDITIONAL draw on
   every copy, and a swing that got blocked paid it for nothing. In a
   training sim that is a losing trade made quietly on the player's
   behalf — the same reason `selfPayOr` never pitches for them (v3.09).

   THE ANSWER IS WHICH CARD, NOT YES/NO — fusion's shape one cost over,
   and more so: a revealed card stays in the hand and a charged one is
   GONE to the soul, so which one leaves is the whole decision.

   MEASURED: 16 pool records print an additional-cost charge — three
   Boltyn cards at nine records and V of the Vanguard, plus the six v4.48
   brought in when it taught this reader the second printed spelling. No
   pool record prints two additional costs of any kind, so where this sits
   in the cost chain cannot change an outcome today — stated rather than
   assumed, the same note `maybeFuse` and `doAddPay` carry.

   AND THE COUNT (v4.56). The two sentences that stood here said "none
   prints `multi`" and "`test/charge.test.js` pins that SET empty", and
   BOTH stopped being true at v4.48 — the same edit that widened the
   spelling brought V of the Vanguard in, and that drill has pinned the set
   as exactly that card ever since. A measurement is only as good as the
   day it was taken (v3.69), and this one sat inside the function the next
   reader would open. */
function chargeOffer(card, sd, uid, taken){
  const fx = fxParse(card);
  if(!fx.chargeCost || !sd) return null;
  /* WHAT IS ALREADY CHOSEN IS EXCLUDED, AND THE CALLER ANSWERS IT (v3.58,
     opt-in): a caller that says nothing gets exactly the single offer this
     made before. It cannot be derived here, because a charge is settled in
     `execute` and nothing has LEFT the hand yet while the offer is being
     re-made — so a re-offer that asked the hand alone would offer the same
     card again, and the same uid charged twice moves one card and counts
     two (v2.48: `reduce` is fed by JSON off a wire). */
  const skip = new Set([uid != null ? uid : (card && card.uid), ...(taken || [])]);
  const uids = (sd.hand || []).filter(c => c && !skip.has(c.uid)).map(c => c.uid);
  /* `multi` RIDES ON THE OFFER so this stays the ONE reader of the charge
     cost — the offer, the legality of the answer and `execute`'s own
     re-derivation all come from here, and a board that asked `fxParse`
     itself would be a second reader of the same printed words (v3.61). */
  return uids.length ? {uids, multi: !!fx.chargeCost.multi} : null;
}

/* ---- WHICH ZONE A CARD MAY BE PLAYED FROM (v3.00) -------------------

   A card is played from the HAND. The graveyard and the banished zone are
   exceptions that something has to GRANT — Gravy Bones' watery grave,
   Crouching Tiger's own printed line, a card that says "you may play this
   from your graveyard".

   THAT RULE LIVED IN THE TRAINER'S UI. `playables()` decided it while
   building the tap list, so `judge.legal` never had it, and at the table
   **every card in your graveyard was playable** — driven: a vanilla
   Brutal Assault with no watery grave anywhere near it went from the
   graveyard straight onto the combat chain, `legal` returning null. That
   is sev-3 "illegal play allowed" over the whole pool rather than over a
   keyword, and it is the same shape as phantasm: a rule that exists on
   one board only, because the board that has it keeps it somewhere the
   other one cannot reach.

   It is asked of PRINTED fields and `fxParse`, so it stays pure and both
   callers share it. What the caller supplies is the part that belongs to
   the game rather than the card: whose hero grants watery grave, whether
   a blue card has hit the graveyard this turn, and which turn it is.

   `printedKw`, NOT `hasKw`. The hero reads "you may play cards WITH
   watery grave from your graveyard" — a card that merely mentions the
   keyword does not have it. Three pool cards do exactly that (Jittery
   Bones, Compass of Sunken Depths, Washed Up Wave, all of which ASK
   about watery grave), and under `hasKw` all three were replayable from
   the graveyard against their own printed text. */
/* AND IT ANSWERS WITH THE REASON NOW (v4.91), so both boards can say WHY
   in one spelling. `playableFromZone` is `!playZoneWhy`, and it stays,
   because a UI asking "may I offer this tile" wants the boolean.

   AN ARROW IS PLAYED FROM THE ARSENAL. RULING (user, 2026-07-25): "all
   cards that are 'arrow attack's can ONLY be played from arsenal". The
   trainer refused an arrow from hand inside `tryPlay`, a React closure,
   and `judge.legal` asked nothing — so at the table all eleven of
   Azalea's arrows played straight out of her hand, and the self-play
   ladder has played them that way since the table existed. v4.90's
   shape exactly: a rule in a trainer closure does not exist at the
   table. The subtype is read off the STRUCTURED array (`isArrowCard`),
   never `tt` (v2.44). */
/* "IF A BLUE CARD HAS BEEN PUT INTO YOUR GRAVEYARD THIS TURN" (Gravy Bones),
   ANY ROUTE IN (v6.50). The counter `hist.blueGY` was bumped in one place:
   a blue ATTACK filed after its link. A blue non-attack action resolving
   (Portside Exchange, Avast Ye!, Loot the Hold), a blue instant, a discard,
   a milled card and a blue block all put a blue card into the graveyard and
   none counted, so in 16 measured games Gravy was offered a graveyard play
   ONCE. Every path into a graveyard stamps `_gy` with the turn, so the
   graveyard answers for itself — the same scan `allyDied` reads. The counter
   stays (a blue card filed this turn and then moved on still counts). The
   caller passes its own graveyard and turn: the parser stays pure. */
const blueToGraveThisTurn = o => (o.blueGY || 0) > 0 ||
  (o.grave || []).some(g => g && g._gy != null && g._gy === o.turn && Number(g.pitch) === 3);
const playZoneWhy = (c, zone, o) => {
  o = o || {};
  if(!c) return "there is no such card";
  /* FROZEN (Cold Snap). "Whatever they choose cannot be played or
     activated until the start of your next turn" — so the gate is here,
     where both boards already ask whether a card may be played from where
     it sits. `_frozenBy` records WHICH seat's freeze it is; the thaw
     (`effects.thawFreeze`) reads the same mark, so no turn arithmetic is
     stored and the two boards' different `turn` clocks cannot disagree. */
  if(c._frozenBy != null) return "it is frozen until the start of its freezer's next turn";
  /* THE ARROW (P5g1): the arsenal half is read here; the bow half is not asked (tools/approx.js
     `bow-read-from-the-loadout`).
     CR 8.2.6a (verbatim): "An arrow can only be played from the player's arsenal and only if they control a bow." */
  if(isArrowCard(c) && zone !== "arsenal")
    return "an arrow is played only from the arsenal; set it there at the end of your turn";
  /* the ordinary routes, and the two the trainer models as zones */
  if(zone === "hand" || zone === "arsenal" || zone === "weapon" || zone === "hero") return null;
  if(zone === "grave"){
    if(fxParse(c).fromGY) return null;
    /* FACE DOWN IS THE DRAWBACK, and it is why watery grave is a keyword
       rather than a bonus: an ally that dies is turned face-down
       "specifically so it cannot be replayed infinitely" (RULING
       2026-07-25). Without this the six allies are a loop. */
    if(c._fd) return "it died face-down, so it cannot be replayed";
    return (o.wateryGrave && blueToGraveThisTurn(o) && printedKw(c, "watery grave")) ? null
      : "nothing lets it be played from the graveyard";
  }
  if(zone === "banish"){
    if(fxParse(c).fromBan) return null;
    return (c._playTurn != null && c._playTurn === o.turn) ? null
      : "nothing lets it be played from banishment this turn";
  }
  return "cards are not played from there";
};
const playableFromZone = (c, zone, o) => !!c && !playZoneWhy(c, zone, o);

/* "YOU MAY PLAY IT THIS TURN" IS ONE PERMISSION (v5.42, QUEUE v4 S9). A card
   played out of banish under one of these grants is filed back into banish
   when it resolves, and the stamps that made it playable travelled with it,
   so `playZoneWhy` answered "playable" again the same turn: Snapback replayed
   off Blaze's ability, and Crouching Tiger (cost 0, go again) attacked without
   limit. Every stamp the grant writes is the PLAY's, so the filing strips them
   all through this one body: `_playTurn` (the window), `_asInstant` (Blaze's
   speed grant), `_banPow` and `_banCostOff` (Mounting Anger / Rising
   Resentment, "it gets +1{p}" / "it costs {r} less", read when it is played).
   `_drac` (v5.53) is Fealty's "the next card you play is Draconic", stamped
   by `effects.execute` on the instance played; it is stripped on the
   hand/arsenal filings too, since a card that changes zones is a new object. */
const PLAY_GRANT_STAMPS = ["_playTurn", "_asInstant", "_banPow", "_banCostOff", "_drac"];
const spendPlayGrant = c => {
  if(!c || !PLAY_GRANT_STAMPS.some(k => k in c)) return c;
  const out = {...c};
  PLAY_GRANT_STAMPS.forEach(k => { delete out[k]; });
  return out;
};

/* ---- A CARD PLAYED, NOT AN ABILITY ACTIVATED (v5.05) ------------------
   Two heroes ask about cards PLAYED: Viserai — "Whenever you PLAY a
   Runeblade card, if you've played another NON-ATTACK ACTION CARD this
   turn" — and Briar — "the second time you PLAY a non-attack action card
   each turn". `execute` is reached by every route, so both were answered
   off routes that play nothing: Reaping Blade's SWING fired the rite (a
   weapon is activated, never played), and `hist.non` counted every
   non-attack that resolved — instants, defence reactions and activated
   abilities included — so Blossom of Spring's ability or Arcane Polarity
   (an Instant) satisfied "another non-attack action card".

   `PLAY_ROUTES` is an ALLOW-list (a blacklist is the bug, v3.35): the zones
   a card is played from. The activation routes — weapon, ally, aura, hero,
   board — are left out by not being named. A split card is the type of the
   HALF it was played as (v3.34): Shock alone is an Instant, Burn Up alone
   an Action, and melded it is both, so the meld counts. */
const PLAY_ROUTES = ["hand", "arsenal", "grave", "banish"];
const isCardPlay = from => PLAY_ROUTES.indexOf(from) >= 0;
const isNonAtkActionPlay = (c, from, half) => {
  if(!c || !isCardPlay(from)) return false;
  if(isSplit(c) && (half === 0 || half === 1)){
    const hs = splitHalves(c);
    if(hs) return isNonAtkActionCard(hs[half]);
  }
  return isNonAtkActionCard(c);
};

/* ---- AN ADDITIONAL DISCARD COST MUST BE PAYABLE (v4.91) -------------

   > "As an additional cost to play Savage Feast discard a random card."
   >                                         — SAVAGE FEAST ×3, Kayo's

   A cost you cannot pay is a play you cannot make. The trainer refused it
   when the rest of the hand was empty; `judge.legal` asked nothing, so at
   the table Savage Feast swung for its full power with an empty hand and
   `execute` logged that the cost had nothing to feed — the cost skipped
   and the card collected (v2.04's shape, which is sev-3).

   AND THE TRAINER'S OWN TEST WAS SHORT BY THE PITCH. A card pitched for
   the resource cost is not in the hand to be discarded, so with one other
   card in hand and nothing floating, that card is spent on the PITCH and
   the discard again has nothing to take. The question is whether SOME
   payment leaves enough behind, and the fewest cards a payment can use
   is the greedy one, highest pitch first.

   `cost` is the caller's answer (`effCost` with the game's half), and a
   seat that cannot raise it at all is refused by the cost check beside
   this; here it only decides how many cards the payment must spend.

   THE PLAYED CARD IS EXCLUDED BY UID, AND THAT IS THE WHOLE ZONE QUESTION.
   The first draft also took the zone and excluded the card only when it
   was played from hand; a sabotage dropping that test came back SILENT,
   because a card played from the arsenal is not in the hand to exclude.
   A guard that cannot express a bug is dead code that reads like a rule
   (v4.11), so the parameter went. */
const addCostWhy = (sd, c, cost) => {
  const ac = c && fxParse(c).addCost;
  if(!ac || !ac.discard) return null;
  const others = ((sd && sd.hand) || []).filter(x => !(x && c && x.uid === c.uid));
  let need = Math.max(0, (cost || 0) - ((sd && sd.res) || 0));
  const ps = others.map(pitchOf).sort((a, b) => b - a);
  let spent = 0;
  while(need > 0 && spent < ps.length){ need -= ps[spent]; spent++; }
  const left = others.length - spent;
  if(left >= ac.discard) return null;
  return "its additional cost discards " + ac.discard + (ac.random ? " at random" : "")
    + ", and " + (spent ? "after paying for it " : "") + "you would hold "
    + (left > 0 ? left : "no") + " card" + (left === 1 ? "" : "s") + " to discard";
};

/* ---- THE SPEED GRANT'S CONDITION, READ AND ANSWERED (v3.36) ---------
   Two halves, deliberately apart. `asInstantCond` reads the printed gate
   off the card and is a pure statement about TEXT; `asInstantMet` answers
   it against the game and is a pure statement about STATE, with the state
   supplied by the caller. Same split `defSelf` / `defSelfMet` keep, and
   for the same reason: neither board can answer these from the card.

   THE CONDITION VOCABULARY IS CLOSED, and each entry is one printed
   wording rather than a family. A gate this cannot read returns null, the
   clause stays unread, and the card keeps its printed window. */
function asInstantCond(gate){
  /* NO GATE AT ALL is a grant that always applies. No pool card prints
     one today; it is read because the sentence is grammatical without the
     if-clause and refusing it would be refusing the simplest form. */
  if(gate == null) return {when: "always"};
  /* LEVELLED HERE, because this loop scans RAW clauses (like `defSelf`
     beside it) rather than the lowercased text `classifyClause` works on
     — so without this the gates would have to spell every contraction
     twice, which is the drift SYNONYMS exists to delete. */
  const g = levelIdiom(String(gate).trim().toLowerCase());
  /* "if it is not your turn" — Cindering Foresight x3, and the same gate
     Iyslander's hero line prints. Levelled from "it's" by SYNONYMS. */
  if(/^it is not your turn$/.test(g)) return {when: "notYourTurn"};
  /* "if you control a Spectral Shield" — Astral Etchings x3. The NAME is
     captured off the card rather than listed here: a table of names is
     card text written into the engine, which is the golden rule's whole
     point. Answered against the caller's board. */
  let m = g.match(/^you control an? (.+)$/);
  if(m) return {when: "controls", name: m[1].trim()};
  /* "IF YOU HAVE PLAYED ANOTHER <class> NON-ATTACK ACTION CARD THIS TURN"
     — Snapback x3, REFUSED at v3.36 for want of a class-aware turn
     history. `hist.playTy` is that history (v3.38): the structured type
     words of every card played this turn, so the class and the type can
     be asked TOGETHER. Reading it as the bare `non` count would have
     granted the window off any non-attack at all — stronger than the
     card's own text, which is why it waited for the record rather than
     being approximated.

     THE CLASS IS CAPTURED off the card, never listed here. */
  m = g.match(/^you have played another ([a-z]+) non-attack action card this turn$/);
  if(m) return {when: "playedAnotherCls", cls: m[1]};
  return null;
}

function asInstantMet(g, o){
  if(!g) return false;
  o = o || {};
  switch(g.when){
    case "always":      return true;
    case "notYourTurn": return !!o.notYourTurn;
    /* A BOARD SCAN BY THE CARD'S OWN PRINTED NAME. The board is entries,
       not cards — `b.card.name` — which is the shape every other board
       reader here takes. */
    case "controls":
      return (o.board || []).some(b => b && b.card
        && String(b.card.name || "").toLowerCase() === g.name);
    /* THE CLASS AND THE TYPE ARE ASKED TOGETHER, off ONE recorded entry.
       A flat set of words would answer TRUE for a Wizard ATTACK plus an
       unrelated non-attack — two cards contributing half the condition
       each, which is not what the card asks. */
    case "playedAnotherCls":
      return ((o.hist || {}).playTy || []).some(ty =>
        ty.indexOf(g.cls) >= 0 && ty.indexOf("action") >= 0 && ty.indexOf("attack") < 0);
  }
  /* AN UNKNOWN `when` RETURNS FALSE (v3.26). A condition added to
     `asInstantCond` and forgotten here leaves the card in its printed
     window: weaker than printed and visible, where the other direction
     opens a window nobody built. */
  return false;
}

/* ---- MAY THIS CARD BE PLAYED AS AN INSTANT, RIGHT NOW? (v3.36) ------
   The ONE question, asked by both boards at the play site. It answers
   for TWO printed sources, because they are the same question and
   building only one leaves the same gap wearing the other's name:

     * the CARD's own line   — `fx.asInstant`, above
     * the HERO's standing grant over a zone — Iyslander's clause 1,
       which is a build passive (`arsenalInstant`) rather than a clause
       and so cannot be read off the card at all.

   Pure, and the game's half arrives in `o`: whose turn it is, the board,
   the zone the card sits in, and whether the acting hero grants the
   arsenal window. `playableFromZone` is the model. */
const playsAsInstant = (c, o) => {
  if(!c) return false;
  o = o || {};
  /* IYSLANDER: "If it's not your turn, you may play BLUE NON-ATTACK
     ACTION CARDS FROM YOUR ARSENAL as though they were instants."
     Every one of those four words is a gate, and `isNonAtkActionCard`
     reads the STRUCTURED ARRAY, so an Instant already in the arsenal is
     not an Action and is correctly left alone — it needs no grant. */
  /* A STAMP ON ONE CARD INSTANCE (v3.39) — Blaze banishes a card and it
     "may be played this turn as though it were an instant". A stamp
     rather than a grant because it names THAT COPY rather than a
     qualifier, and it rides on the card the way `_playTurn` does. The
     zone check is `playableFromZone`'s job; this answers only the SPEED. */
  if(c._asInstant) return true;
  if(o.arsenalInstant && o.zone === "arsenal" && o.notYourTurn
     && isNonAtkActionCard(c) && (c.pitch || 0) >= 3) return true;
  /* A GRANT THE SIDE IS ALREADY HOLDING (v3.37) — Stir the Aetherwinds.
     READ, NEVER SPENT: this is asked on every dim and every legality
     check, so consuming here would burn the grant on merely LOOKING at
     the hand. `takeInstantNext` in effects.js spends it, once, when the
     card is actually played. Same read/spend split `effCost` keeps for
     `costOff` (v3.32), and for the same reason. */
  if((o.grants || []).some(gq => qualMatches(gq && gq.q, c, o))) return true;
  return asInstantMet(fxParse(c).asInstant, o);
};

/* AN ATTACK REACTION IS A REACTION (P5g1): it plays in the attacking seat's reaction window (`types.playWindows`).
   Driven in test/cr8a.test.js.
   CR 8.1.2c (verbatim): "An attack reaction card/activated ability is considered to be a reaction card/ability." */
/* ---- WHICH CARD FITS WHICH WINDOW (CR 8.1.2a / 8.1.3a / 8.1.6) ------
   CR 8.1.2a — an attack reaction "can only be played/activated by a
   player who controls the attack during the Reaction Step of combat."
   CR 8.1.3a — a defense reaction "can only be played/activated by a
   player who controls a hero as an attack-target during the Reaction
   Step of combat."
   CR 8.1.6 — an instant is legal in any window where you hold priority.

   So the reaction step is TWO windows, not one: the attacking player may
   play attack reactions, the defending player defense reactions, and
   neither may play the other's. `win` is a window name straight out of
   priority.js's `speedAllowed`, which already splits them by attacker —
   this answers the card half of the same question.

   The `fx.ops.length` test on an instant is a TRAINER concern, not a
   rules one: an instant the parser reads nothing from would arm the tap
   and then do nothing, which is a dead tap rather than a refusal. It is
   the one thing here that is not a citation. */
function rxAllowed(c, win){
  if(!c) return false;
  const inst = isInstantT(c) && fxParse(c).ops.length > 0;
  if(win === "attack-reaction")  return isAR(c) || inst;
  if(win === "defense-reaction") return isDR(c) || inst;
  return inst;
}

/* ---- AND THE LINK CAN CLOSE THE DEFENCE WINDOW (v4.60) --------------
   "Defense reactions can't be played to this chain link." — Widowmaker
   x3, Azalea's; "Defense reaction cards can't be played this chain
   link." — Wreck Havoc x3, Dorinthea's. Nine records print the family
   and six of them are these two cards, live in two precon lists.

   `rxAllowed` above answers the CARD half of "may this be played here"
   and cannot answer this one: the restriction is a fact about the OPEN
   LINK, not about the card being played. So it takes the attacking card
   as its own argument — the caller's answer, like the wall (v3.11), the
   incoming attack (v3.24) and the game's half of a cost (v3.96). A
   caller that says nothing bars nothing, which is weaker than printed
   and visible, never the reverse.

   ONE BODY BECAUSE THREE DOORS ASK IT — `judge.legal` and the trainer's
   two (`playRx` from hand, `playRxA` from arsenal). It returns the
   SENTENCE rather than a boolean for the reason v4.59's
   `promptZoneWord` exists: two spellings of one refusal across two
   boards is the mirror the no-mirror rule is for, and in a training sim
   the feed is the lesson (v3.60, v4.24) — the line names the card that
   closed the window, so a player learns why rather than being told no.

   IT IS DERIVED, NEVER BANKED (v2.23, v4.34, v4.54). "This chain link"
   is exactly `pend`'s lifetime — judge replaces it at every declaration
   and clears it at the close — so there is no side field, no sweep and
   no `WIRE_V` bump.

   THE TRAINER'S HALF IS LATENT AND THAT IS MEASURED, not assumed. Its
   two doors are only reachable in `mode:"block"`, which `foeVanilla`
   enters with the swing FABRICATED as the [3,4,5] escalation — no card,
   so nothing can print the restriction (both doors already pass
   `atkCard: null` into `defendValue`, which is the same measurement from
   the other end). The site still exists on that board, because a rule
   that lives on one board is this project's recurring defect (v3.01),
   and it is drilled with a synthetic `pend` (v3.73). */
/* THE LINK, NOT THE CARD, AND THE ZONE IT IS PLAYED FROM (v4.69).

   Two sources can close the window, and only one of them is printed on the
   card on the link. Widowmaker prints its own bar; Release the Tension
   GRANTS one to "your next arrow attack", so the bar rides on the pump to
   whichever arrow collects it and lands on that attack's `pend` as
   `noDrx: [{from, src}]` — "this chain link" is `pend`'s lifetime either way.

   AND THE ZONE IS THE CALLER'S ANSWER (v3.24): the granted bar names the
   ARSENAL, so the question is where the defence reaction is being played
   FROM. A caller that says nothing gets no narrow bar — weaker than printed
   and visible — and the unconditional one bars every zone as before.

   Answers `{src}` — the card the refusal should name — or null. */
function drxBarred(link, from){
  if(!link) return null;
  const own = link.card ? fxParse(link.card).noDrx : null;
  if(own === true || (own && own === from)) return {src: link.card.name, from: own === true ? null : own};
  for(const b of link.noDrx || [])
    if(b && (b.from == null || b.from === from)) return {src: b.src || link.card && link.card.name, from: b.from};
  return null;
}
/* "THIS CAN'T BE DEFENDED BY EQUIPMENT" (Out Pace) — a RESTRICTION on the declare step.
   CR 1.0.2 (rules.fabtcg.com/en/cr/01-game-concepts/, fetched 2026-11-22), verbatim:
     "A restriction is a rule or effect that states something cannot happen. ... A
      restriction takes precedence over any requirement or allowance, subject to [1.0.1a]."
     "'They can't defend this with equipment' is a restriction, ..."
   So it beats CR 7.3.2a's allowance to declare "public equipment permanents they control".
   It was read on ONE board only: the trainer's dummy skipped its iron, while the table
   (judge.legal's defend door) let equipment defend an Out Pace attack: 18 such blocks in
   Dash's 48 self-play games at 3 seeds. One body now, asked by both doors. `atk` is the
   attacking card (a chain link's `card`); answers the refusal in plain words, or null. */
function noEquipDefendWhy(atk){
  if(!atk || !atk.name || !fxParse(atk).noEquipDefend) return null;
  return atk.name + " can't be defended by equipment";
}
function drxBarWhy(link, c, from){
  if(!c || !isDR(c)) return null;
  const bar = drxBarred(link, from);
  if(!bar) return null;
  const onto = link.card && bar.src !== link.card.name ? " on " + link.card.name : "";
  return bar.from
    ? c.name + " is in an arsenal, and " + bar.src + onto
      + " says no defence reaction can be played from arsenal to this chain link."
    : c.name + " is a defence reaction, and " + bar.src + onto
      + " says none can be played to this chain link.";
}

/* ---- WHAT COSTS AN ACTION POINT (CR 8.1.1 / 8.1.6) ------------------
   CR 8.1.1 — "An action card/activated ability has the additional
   asset-cost of one action point to play/activate."
   CR 8.1.6 — "A card/activated ability with the type instant can be
   played/activated any time the player has priority." No such cost.

   One question, asked in ONE place: the trainer's play gate and its
   resolution arithmetic must not answer it separately, or they drift.
   `_instant` is the flag parseHeroPower stamps on the powCard of an
   "Instant - …" activated ability, so a piece of equipment answers this
   the same way a card does — which matters, because "Instant - Destroy
   this: Gain 1 action point" (Achilles Accelerator) nets to nothing at
   all if activating it silently spends one. */
/* THE WINDOW IS AN OPTIONAL SECOND ARGUMENT (v2.77), and it can only ever
   make the answer CHEAPER. CR 8.1.1 charges the point to an ACTION; a card
   played in a reaction window is not being played as one, which is why a
   dual-typed card like Den of the Spider costs a point as an Action and
   none as a Defense Reaction. The trainer has no windows and passes
   nothing, so its answer is unchanged to the character; judge.js decides
   the window at `doPlay` and carries it through the payment, so the answer
   cannot change while the player pitches.

   `types.js`'s `typeCostsAP` asks the same question off the structured
   type array and is the authority on what a card IS. It is deliberately
   not called from here: parser.js is loaded before types.js, and the two
   agree on every case that can actually reach this line — the disagreement
   is only for a reaction card in the ACTION window, which `playWindowFor`
   never returns. */
/* WHICH WINDOW AN ACTIVATED ABILITY HAPPENS IN (v3.63).

   Three flavours, and the FLAG is the answer: `build.js` stamps `_instant`
   and `_attackRx` onto the powCard because its `tt` reads "Equipment
   Ability" / "Hero Ability" and carries no printed type at all.

   ONE BODY BECAUSE FOUR SITES ASK IT — judge's hero branch, judge's
   equipment branch, and both of the trainer's gear taps. Two of those were
   already hand-rolled ternaries kept in step by hand, which is how
   `rxAllowed` came to exist: five copies of "may this be played here" had
   drifted, and the drift showed up as a card that looked playable and did
   nothing when tapped. */
const abWindow = ab => ab && ab._attackRx ? "attack-reaction"
                     : ab && ab._instant  ? "instant" : "action";

/* HOW MANY CARDS MAY DEFEND THIS ATTACK (v3.64) — the ONE reader.

   Two printed sources cap the wall and they count DIFFERENT SETS, which
   is the whole reason this is a function rather than a number:

     dominate         1 card FROM HAND. The database prints no reminder
                      text for any keyword — which is why `tools/rulings.json`
                      exists — and this project's recorded reading (see
                      CLAUDE.md, "Key implemented rules") is the hand limit.
                      Changing it is a RULING, not an engineering call.
     `defCapNext`     Confidence's grant, and its counted set is read off
                      the printed word: "non-block cards". Block is a TYPE,
                      so a declared piece of EQUIPMENT is a non-block card
                      and counts against it.

   IT WAS ENFORCED ON ONE BOARD. `dummyDefence` capped the dummy's own
   pick at `dominating ? 1 : 2` — the 2 being a HEURISTIC, how many cards
   it chooses to spend — and `judge.legal`'s defend branch mentioned
   dominate nowhere at all, so at the table any number of cards could be
   declared against a dominate attack. v3.01's shape: a rule that exists
   on one board.

   THE GRANT IS THE CALLER'S ANSWER, like the wall and the incoming
   attack: only the site holding `pend` knows which one-shot restriction
   this attack took. Absent, the answer is the card's own dominate, and
   that is weaker than printed rather than stronger.

   Returns `{n, count}` or null. The TIGHTEST cap wins when both apply —
   two restrictions do not cancel. */
/* WHAT AN ACTIVATED ABILITY COSTS BEYOND RESOURCES (v3.74). Today that is
   one thing — a soul banish — and it exists as a named reader rather than
   two boards each reaching for `ab._soulCost`, because a cost read in one
   place and forgotten in the other is the v3.01 shape this project pays
   for on nearly every page. Both boards ask it before the ability resolves
   (v3.11): refusing afterwards costs the player an activation the rules
   never allowed. */
/* DOES THIS CARD CEASE TO EXIST INSTEAD OF REACHING A GRAVEYARD? (v3.82)

   ONE READER, because there were two and they disagreed. The trainer's
   `gy()` tested the KEYWORD LIST and judge's `toGrave` tested the printed
   REMINDER SENTENCE — and measured across all 797 records, **one card is
   ephemeral by keyword and NOT ONE prints the reminder text**. So judge's
   regex matched nothing, ever, and Crouching Tiger reached the graveyard
   at the table: a card the rules remove from the game handed back to the
   player, on the board that is supposed to be the CR-exact one.

   The database carries no reminder text for ANY keyword — this file says
   so in four other places — so that reader was doomed the day it was
   written. `printedKw` is the right question (v2.84's three): does the
   card CARRY it as printed rules text. Crouching Tiger's whole text is
   "**Ephemeral**\n\n**Go again**", two keyword lines and nothing else. */
/* DOES THIS CARD PRINT THE END-PHASE HAND WIPE? (v4.03)

   The one reader of Inertia's clause, and it asks the card's own PARSED
   TEXT rather than its name — `effects.resolveInertia` matched
   `norm(name) === "inertia"`, which is the golden rule broken at the
   keyword level (v3.22's Runechant, one token over). A token that merely
   MENTIONS the wipe does not have it; the reader is the parse. */
const isHandWipe = c => !!(c && fxParse(c).handWipe);

/* EPHEMERAL (P5g2): `ceasesToExist` answers the graveyard half; a card removed from the game is in no zone the engine
   reads again.
   CR 8.3.21 (verbatim): "Ephemeral is a meta-static ability and a static ability that respectively mean "You can't
   start the game with this in your deck." and "If this would be put into a graveyard from anywhere, instead remove it
   from the game.""
   CR 8.3.21b (verbatim): "A card that is removed from the game has no further interaction with the rules and effects
   in the game." */
const isEphemeral = c => printedKw(c, "ephemeral");
/* A TOKEN, off the structured array (v5.16) — `isArrowCard`'s shape, with
   the same fallback to the FRONT of the printed line for a record that has
   no array (a hand-built fixture, a warm old cache). */
const isToken = c => {
  if(!c) return false;
  if(Array.isArray(c.ty) && c.ty.length && !/\/\//.test(c.tt || ""))
    return c.ty.some(t => /^token$/i.test(String(t)));
  return /\btoken\b/i.test(frontFace(c));
};
/* DOES THIS CARD CEASE TO EXIST ON ITS WAY TO `to`? (v5.16)

   Two rules, and they differ in WHERE:
     a TOKEN that leaves the arena ceases to exist, whatever zone it was
       headed for; five sites in this engine have said so since v2.23 (the
       Runechant pop, the trigger pop, Frostbite's shatter, the end-phase
       sweep's header, `popRunechants`) and the rest of the writers did not;
     an EPHEMERAL card ceases to exist only instead of being put into a
       GRAVEYARD (Crouching Tiger's printed reminder text), so it may still
       reach a hand or a deck.
   `to` defaults to the graveyard, which is what every funnel that asks it
   files into. The arena is the board and the gear (an equipped Graphene
   Chelicera token is in the arena), and a move between those two is not a
   departure. QUEUE item 3: twelve Might tokens sat in one graveyard by the
   end of a game, and Pass Over then offered one as a legal banish. */
/* THE ARENA (P5f): of the arena's zones, a card is moved into the permanent zone (`board`) or an equipment or weapon
   zone (`gear`); the hero zone and the combat chain are entered only by playing and by the hero itself, and nothing
   here is a sub-card.
   CR 3.1.2a (verbatim): "A card is considered to be in the arena if it is in any of the arena zones, and it is not a
      sub-card under permanent." */
const ARENA_ZONES = ["board", "gear"];
/* WHERE DOES A CLAUSE THAT PUTS A CARD INTO AN ARSENAL TAKE IT FROM? (S-item close-out)
   `game.js resetLeavers` sweeps counters off a card that entered the hand, deck, pitch,
   graveyard, banished zone or soul (CR 3.0.9), but deliberately not the arsenal: a counter
   can be put on a face-up card already there (Crow's Nest), and a sweep cannot tell that
   counter from one carried in. That is safe only while no card moves a PERMANENT from the
   arena into an arsenal. This reader is the guard (test/arsenalsrc.test.js): for one clause
   that puts or returns a card into an arsenal it answers "hand", "deck", "arena" or
   "unknown" — null for a clause that does no such thing. Every pinned-pool clause reads
   "hand" or "deck"; the drill fails the day one reads anything else.
   CR 3.1.1a (verbatim): "The arsenal, banished, deck, graveyard, hand, pitch, and stack
   zones are not part of the arena." — so a card put into an arsenal has left the arena. */
function arsenalPutSource(text){
  const c = norm(String(text || ""));
  if(!/\b(?:put|puts|return|returns)\b/.test(c) || !/\b(?:into|in|to) (?:your|their|its owner s|target hero s|an?) (?:face (?:up|down) )?arsenal\b/.test(c)) return null;
  /* a trigger ON a put ("when this is put face-up into your arsenal", Crow's Nest's
     "whenever an arrow is put ...") reacts to a move some other clause makes */
  if(/\bwhen(?:ever)? (?:this|it|an? [a-z]+) (?:is|are) put\b/.test(c)) return null;
  if(/\bfrom (?:your|their) hand\b/.test(c)) return "hand";
  if(/\btop card of (?:your|their) deck\b|\bfrom (?:your|their) deck\b/.test(c)) return "deck";
  if(/\byou control\b|\bin the arena\b|\bpermanent\b|\b(?:aura|item|ally|equipment|weapon|token)\b/.test(c)) return "arena";
  return "unknown";
}
/* THE FACE A CARD HAS OFF THE ARENA (v6.47). CR 9.1.3b: a flip-card's "front-face is active
   until a rule or effect would make its back-face active. If the card would then become a
   new card, its front-face is active again" — and a card leaving the arena becomes a new
   object. `effects.awaken` keeps the front as `_front` on the awakened card; every filer of a
   board card asks this, so the graveyard holds the figment, never the angel. */
function offArenaFace(c){ return c && c._front ? c._front : c; }
/* A TOKEN IS NEVER FILED (P5f): clearing a token, or moving it to a zone that cannot hold it (a hand holds only
   deck-cards, CR 3.9.2), ends it.
   CR 3.0.11 (verbatim): "If an object would move to a zone that does not exist, or the zone cannot contain that
      object, the object is cleared instead. If an effect caused that object to move, and the object would not be
      removed from the game by another rule or effect, then the move event fails."
   CR 3.0.12a (verbatim): "If the object is a token, macro, or a non-card-layer, it leaves its current zone and simply
      ceases to exist." */
/* A TOKEN LIVES ONLY IN THE ARENA (P5g1): leaving it, it is gone. Driven in test/cr8a.test.js.
   CR 8.1.8a (verbatim): "Tokens only exist in the arena or as sub-cards. If a token leaves the arena and it is not a
      sub-card, it is removed from the game." */
const ceasesToExist = (c, to) => {
  const dest = to || "grave";
  if(ARENA_ZONES.indexOf(dest) >= 0) return false;
  return isToken(c) || (dest === "grave" && isEphemeral(c));
};
const abSoulCost = ab => (ab && ab._soulCost) || 0;
/* "A CARD HAS BEEN PUT INTO YOUR SOUL THIS TURN" IS AN EVENT (v5.40).
   v4.90 stamped the card (`_soulT`) and the gate asked whether a stamped
   card was still IN the soul, so a yellow charged and then banished to
   Boltyn's own ability no longer counted and Duty Bound Blitz was refused
   against its printed text. The event is recorded in `hist`, which CR 4.4.4
   clears at the turn boundary, by every writer that adds to a soul — and
   `soulPutNote` is the one way they write it. */
const soulPutNote = (hist, cards) => ({...(hist || {}),
  soulPut: [...((hist && hist.soulPut) || []), ...(cards || []).map(c => +(c && c.pitch) || 0)]});
const soulPutThisTurn = (sd, pitch) => ((sd && sd.hist && sd.hist.soulPut) || []).indexOf(pitch) >= 0;
/* ITS SIBLING (v3.79) — does the ability ALSO banish its own source?
   One reader, for the same reason `abSoulCost` is one: a cost read in one
   place and re-derived in the other is two descriptions of one price. */
const abSelfBanish = ab => !!(ab && ab._selfBanish);
/* THE NAMED BOARD PERMANENT AN ABILITY'S COST DESTROYS (v3.86), or null.
   One reader, for the reason `abSoulCost` and `abSelfBanish` are one: a
   cost read in one place and charged in another is how an ability comes
   to be free on one board (v2.04, v3.01). */
const abDestroyBoard = ab => (ab && ab._destroyBoard) || null;

/* THE DISCARD AN ACTIVATION COSTS (v4.09), as a prompts.js FILTER or
   null. One reader, for the reason `abSoulCost` and its siblings each
   have one: a cost read in one place and re-derived in another is two
   descriptions of one price (v3.79, v3.86). */
const abDiscardCost = ab => (ab && ab._discardCost) || null;
/* DOES THIS ABILITY'S COST TURN ITS SOURCE FACE-UP? (v3.99) One reader,
   for the reason the three costs above each have one: a cost read in one
   place and charged in another is how an ability comes to be free on one
   board (v2.04, v3.01). */
/* WHICH SIDE-WIDE STATIC GRANTS THE FIRST GRAVEYARD PLAY GO AGAIN (v4.01),
   or null. ONE reader, for the reason `abSoulCost` and its siblings each
   have one — and it scans BOTH the gear and the arena, because the
   watcher is not the card being played: Compass of Sunken Depths is an
   Off-Hand, and a future record printing the same static on a permanent
   would otherwise be silently inert (v3.33's Magmatic Carapace, v3.55,
   v3.93 — a board-only scan finds nothing for half the family). */
/* `gyFirstGaSource` answers the CARD that carries it, so the feed can
   name the grant's source (v5.47); the keyword is read off that card, one
   body for both questions. */
function gyFirstGaSource(sd){
  if(!sd) return null;
  const carriers = [...(sd.gear || []).filter(abilitiesLive),
                    ...(sd.board || []).map(b => b && b.card).filter(Boolean)];
  for(const c of carriers){
    const f = fxParse(c);
    if(f && f.gyFirstGa) return c;
  }
  return null;
}
function gyFirstGaKw(sd){
  const c = gyFirstGaSource(sd);
  return c ? fxParse(c).gyFirstGa : null;
}
const abFlipUp = ab => !!(ab && ab._flipUp);
/* ---- THE PICK AN ACTIVATION'S PAYLOAD OPENS (v4.59) -----------------
   The pick SPEC for an ability whose payload opens one, else null.

   MEASURED: FIVE POOL ACTIVATION LINES HAVE A PICK AS THEIR PAYLOAD, and
   for three of them the cost was paid and the sheet then skipped itself —
   `buildPrompt` answers null on an empty candidate pool, which is how a
   prompt politely declines to show nothing, and that is right THERE and
   wrong at the activation. Fai spent {r}{r}{r} and his once-per-turn on an
   empty graveyard; Halo of Illumination and Hope Merchant's Hood DESTROYED
   THEMSELVES on an empty hand. v2.04 made an unpayable cost INERT on
   purpose; v4.49 states the mirror, that a PAID cost which does nothing is
   the player losing value for a play the rules should have refused first
   (v3.11). Crown of Dichotomy is the fourth and this version's own.

   MY FIRST CENSUS SAID THE FAMILY HAD ONE MEMBER, AND IT ASKED THE WRONG
   THING: it parsed the whole printed LINE, which `classifyClause` files
   `noop` as an activation, so every record came back with no pick and the
   scan reported ZERO — indistinguishable from a pool with nothing in it
   (v3.81, v4.07). `equipPiece` builds the powCard out of the PAYLOAD with
   the cost prefix stripped, which is what this reader is handed. v4.09,
   again: check your own fixture by asking the file.

   IT IS READ, NOT STAMPED. Every cost flag beside it is a stamp `build.js`
   puts on the powCard, and that is right for a COST — the legality has to
   know the price before anything parses the payload. This fact lives IN the
   payload, so `execute` derives it from the same `fxParse` call; a stamp
   would be a second record of one fact (v3.61) and the one that drifts is
   the one nobody reads. `gyFirstGaKw` three lines up reads its own answer
   the same way. */
/* THE PICK A LEGALITY ASKS ABOUT, WITH ITS X BOUND (v4.71). Beckoning
   Haunt's X is the chosen aura's cost and is paid once per X pip, so an
   aura the seat cannot pay for is not a legal choice — Blaze's `arcLe`
   (v3.39), in resources rather than counters. What the seat can raise is
   the floating pool plus the hand's pitch, less the FIXED part of the cost
   the activation charges first; `ctx` is the game's half of that cost
   (v3.96), and a caller that supplies none gets the side's alone. Both
   boards ask this, so the refusal and the sheet cannot disagree about which
   auras are affordable. A pick with no X answers exactly `abPickSpec`. */
const handPitch = sd => ((sd && sd.hand) || []).reduce((t, c) => t + ((c && c.pitch) || 0), 0);
function abPickBound(sd, ab, ctx){
  const spec = abPickSpec(ab);
  if(!spec || !spec.xOf) return spec;
  const per = (ab && ab._xPips) || 0;
  const fixed = effCost(ab, sd || {}, Object.assign({}, ctx, {x: 0}));   /* the FIXED part: X is what the pick settles */
  const avail = ((sd && sd.res) || 0) + handPitch(sd) - fixed;
  const bound = per > 0 ? Math.floor(Math.max(0, avail) / per) : -1;
  return Object.assign({}, spec, {filter: Object.assign({}, spec.filter || {}, {costLe: bound})});
}
/* ---- THE TARGET AN ACTIVATION DECLARES (v5.72) ------------------------
   An activated ability's printed TARGET is declared when it is activated,
   before anyone may respond (CR 1.4.5's moment, for an ability), and the
   fixed part of an X cost with it. `abPickSpec` answers the pick the payload
   queues; this answers whether that pick is a printed "target" — the
   parser marks it (`tgt`) where it reads the word — as opposed to a choice
   made while the ability resolves ("put a card from your hand into your
   soul", which prints no target). Null for anything that declares nothing. */
function abTargetSpec(ab){
  const sp = abPickSpec(ab);
  return sp && sp.tgt ? sp : null;
}
/* ---- HAS THIS WEAPON SPENT ITS SWING? (v5.01) --------------------------
   Two printed limits, and only a weapon that prints one of them is limited
   at all: `Once per Turn` (nine of the pool's swinging weapons) and `{t}`
   (Scorpio — a tapped permanent stays tapped until CR 4.4.3d). Sledge of
   Anvilheim prints NEITHER, so paying four again swings again (v2.46).

   `execute` marks `weaponUsed[uid]` on EVERY swing, which is right — the
   record is a fact about what happened. The REFUSAL is what must read the
   print, and it was read two ways: judge asked the two limits, and the
   trainer's door refused any second swing, so Bravo's Sledge was weaker
   than printed on the board a player uses (v3.01's one-board shape, found
   reading the reverse census of the weapon door). One reader, both boards. */
function swingSpentWhy(sd, piece){
  if(!piece) return null;
  const wc = weaponCost(piece.tx || "");
  if(!wc || !(wc.oncePerTurn || wc.taps)) return null;
  if(!((sd && sd.weaponUsed) || {})[piece.uid]) return null;
  return piece.name + (wc.taps ? " is tapped until your end phase" : " has already swung this turn");
}
function abPickSpec(ab){
  /* THE NAME IS THE MEMO KEY, so `fxParse` throws without one — and this is
     reached from `judge.legal`, a surface fed by JSON off a wire whose
     contract is that it never throws (`fuzz.test.js`). Every other `ab*`
     reader beside it reads a stamp and cannot. */
  if(!ab || typeof ab.name !== "string") return null;
  const fx = fxParse(ab);
  const op = (fx.ops || []).find(o => o[0] === "pickPrompt" && o[1]);
  return op ? op[1] : null;
}
/* ---- WHERE A CARD "PUT ON TOP OF A DECK" ACTUALLY GOES (v4.65) --------
   Topsy Turvy prints a REPLACEMENT: "if one or more cards would be put on
   top of a deck, instead they're put on the bottom". So every writer that
   puts a card on top of a deck asks this, and there is one answer — the
   moment one writer asks and another does not, the replacement holds for
   Memorial Ground and not for an opt, which is two rules for one event
   (v3.17: the event is one body, or it is not an event). The census of
   writers is a drill (test/topsy.test.js), so a sixth arriving fails it
   rather than quietly putting a card on top under the flip.

   OPT IS ONE OF THEM, AND THE PRINTING IS WHY. SAZ005 prints opt's reminder
   text — "(Look at the top 2 cards of your deck. You may PUT THEM ON THE
   TOP and/or bottom in any order.)" — so a card kept on top is a card PUT
   on top. Spire Sniping's "put them BACK in any order" is the same event.
   The CR site is unreachable from this sandbox; the printing is not. */
const deckTopTo = game => (game && game.deckFlip) ? "deckBottom" : "deckTop";
/* ---- WHICH PERMANENT IS "THIS" FOR A RESOLVING ABILITY (v4.63) --------
   An equipment ability resolves as a powCard keyed `"gp"+uid` and an arena
   permanent's as `"bp"+uid` (v2.71's namespacing, so neither collides with
   a real card) — so when its text says "this", the object meant is the
   PIECE, and the counter bag is keyed by the piece's uid, not the powCard's.
   `execute` has matched the powCard back to its piece inline at three sites
   (`("gp"+x.uid) === card.uid`); this is that match as ONE reader, matched
   the same way, because a real uid is a NUMBER and slicing the prefix off
   would hand back a string that looks right and keys differently in a
   `find` (v4.49's own first draft).

   Anything else answers its OWN uid: a card asking about itself — the
   `aim` condition's reading (v3.72). A powCard whose piece is gone answers
   null, which every caller treats as "nothing to put a counter on". */
function abSourceUid(sd, card){
  if(!card) return null;
  const u = card.uid;
  if(typeof u === "string" && /^gp/.test(u)){
    const e = ((sd && sd.gear) || []).find(x => x && ("gp" + x.uid) === u);
    return e ? e.uid : null;
  }
  if(typeof u === "string" && /^bp/.test(u)){
    const e = ((sd && sd.board) || []).find(x => x && ("bp" + x.uid) === u);
    return e ? e.uid : null;
  }
  return u == null ? null : u;
}
/* ---- A PAID ABILITY WHOSE WHOLE PAYLOAD SITS BEHIND A GATE IT FAILS -----
   (v4.63, the legality v4.49 wrote against a hand-written stamp.)

   Plasma Barrel Shot's steam line prints "IF THIS HAS NO STEAM COUNTERS,
   put a steam counter on it" — so activating it with one already there
   charges {r}{r} and the action point to do nothing. v2.04's mirror: an
   unpayable cost is rightly INERT, a PAID cost that does nothing is the
   player losing value for a play the rules should have refused first
   (v3.11, v4.49).

   IT READS THE SAME PARSE `execute` RESOLVES, so the offer and the
   resolution cannot disagree about when the gate is met — which is the
   whole reason the `_buildSteam` stamp it replaces is gone. Answers the
   printed LABEL of the first failing kind, or null.

   DELIBERATELY NARROW: only a parse with NO unconditional op and every
   gate a `noCtr:` one. Anything wider is a judgement about whether a
   partly-live payload is "nothing", which is not this reader's to make.
   The go again rides as a keyword and is not a payload — it returns the
   action point and never the resources. The name is the memo key, so an
   unnamed ability answers null rather than throwing (`abPickSpec`'s
   reason: this is reached from `judge.legal`). */
function abCtrGateFails(sd, ab){
  if(!ab || typeof ab.name !== "string") return null;
  const fx = fxParse(ab);
  const cs = fx.conds || [];
  if((fx.ops || []).length || !cs.length) return null;
  if(!cs.every(x => /^noCtr:/.test(x.cond) && x.op && x.op[0] === "ctrSrc")) return null;
  const u = abSourceUid(sd, ab);
  if(u == null) return null;
  const bag = ((sd && sd.counters) || {})[u] || {};
  const held = cs.filter(x => (bag[x.cond.slice(6)] || 0) > 0);
  if(held.length !== cs.length) return null;
  return ctrLabel(held[0].cond.slice(6));
}
/* A COUNTER KIND'S PRINTED SPELLING — `CTR_KINDS` read backwards, so the
   feed says "+1{p}" where the bag says `pow`. One table, two directions:
   a second hand-written list of labels is how the two drift. */
const ctrLabel = k => Object.keys(CTR_KINDS).find(w => CTR_KINDS[w] === k) || k;
/* THE CHI AN ACTIVATION COSTS (v4.54), or 0. One reader, for the reason
   `abSoulCost` and its siblings each have one: a cost read in one place
   and re-derived in another is two descriptions of one price (v3.79,
   v3.86). The RESOURCE half of a {c} cost is `ab.cost` like any other —
   three Chi really is three points out of the pool — so this says only
   the extra thing the printed symbol asks: that at least this many of
   them be Chi. */
const abChiCost = ab => (ab && ab._chiCost) || 0;
/* CLOAKED — "Equip this face-down", off the card's PRINTED reminder line.
   `printedKw` is the question (v2.84's three), not `hasKw`: a card that
   merely MENTIONED the keyword would otherwise be equipped face-down,
   which is a rule invented at the keyword level. */
/* CLOAKED (P5g2): build.js equips it face-down.
   CR 8.3.36 (verbatim): "Cloaked is a static ability that means "Equip this face-down."" */
const isCloaked = c => printedKw(c, "cloaked");
/* A FACE-DOWN PIECE'S PRINTED ABILITIES ARE NOT LIVE (v4.94).

   RULING (user, 2026-10-04): a Cloaked card must be turned face-up with
   its own activated ability before its static abilities do anything. So
   a face-down piece is still IN the gear zone, and still yours to
   activate, and its Ward, its keywords and its watchers are off until the
   flip. A destroyed piece is off for v4.79's reason: it is marked and
   filed when the resolution ends, so it can still be in the array.

   ONE reader, because "is this piece's printed text live" is asked by
   every scan that reads a static or a trigger off the gear zone. Eleven of
   them each wrote `!g.destroyed` by hand, and a twelfth copy of a
   two-part test is where one of them forgets the second part (v3.43: a
   guard belongs to the SHAPE). A board entry wraps its card, so either is
   accepted.

   WHAT IT DOES NOT GATE: the ACTIVATION. The flip is printed as that
   ability's cost, so the one thing a face-down piece can do is the thing
   that turns it up. And a printed DEFENCE is a value rather than an
   ability; the pool's only Cloaked record prints none, which is pinned as
   a premise rather than decided here. */
const abilitiesLive = c => {
  if(!c) return false;
  const p = c.card && !c.name ? c.card : c;
  return !c.destroyed && !p.destroyed && !c._faceDown && !p._faceDown;
};
/* THE PERMANENT THAT COST NAMES, on one side's board — or null (v3.86).
   ONE reader, because "which card satisfies the cost" is asked in three
   places (both boards' legality and `execute`'s charge) and three
   spellings of a name match is how an ability comes to be legal on one
   board and free on another (v3.01).

   FIRST MATCH IN BOARD ORDER, deliberately. Two Gold tokens are
   indistinguishable — nothing in the pool tells one from the other — so
   there is no choice to offer, and a sheet with one forced option is a
   tap that teaches nothing (v3.55). Board order is a TOTAL order, which
   is what keeps two peers replaying one log on the same entry. */
function boardEntryNamed(sd, name, uid){
  /* AN OBJECT THAT COUNTS AS ONE PAYS TOO (v6.42, CR 1.8.8 at
     `fx.countsAs`): Runebleed Robe's "destroy this and a Runechant you
     control" may take a special Runechant. WHICH one, when two DIFFERENT
     cards could pay, is the player's (v6.66, `boardCostOffer`): the answer
     rides in as `uid` and is taken when it is a candidate; otherwise the
     card NAMED so first, then the first that counts as one. */
  const all = boardCostTargets(sd, name);
  return (uid != null && all.find(b => b.uid === uid)) || all[0] || null;
}
/* EVERY ENTRY THAT MAY PAY a cost naming a permanent — the card NAMED so in
   board order, then those that count as one (CR 1.8.8) in board order. */
function boardCostTargets(sd, name){
  if(!sd || !name) return [];
  const want = String(name).toLowerCase();
  const board = (sd.board || []).filter(b => b && b.card);
  return [...board.filter(b => String(b.card.name || "").toLowerCase() === want),
          ...board.filter(b => String(b.card.name || "").toLowerCase() !== want && fxParse(b.card).countsAs === want)];
}
/* THE QUESTION A DESTROY COST ASKS (v6.66) — `usurpOffer`'s shape for an
   activation (`abDestroyBoard`): one uid per DIFFERENT card (by name) that
   could pay, or null while every candidate is the same card (two Gold
   tokens, three Runechant tokens: nothing to choose, nothing asked). CR
   1.8.8 (verbatim): "An object that counts as another object for the
   purposes of rules and effects is considered to be that object, in
   addition to its other properties." Destroying a Runechant of Lust is not
   the play destroying a token is (its "When this is destroyed" line pays,
   the token's pop is kept), so with both in the arena the player chooses. */
function boardCostOffer(ab, sd){
  const name = abDestroyBoard(ab);
  if(!name) return null;
  const seen = new Set(), uids = [];
  for(const b of boardCostTargets(sd, name)){
    const k = norm(b.card.name);
    if(seen.has(k)) continue;
    seen.add(k); uids.push(b.uid);
  }
  return uids.length > 1 ? {uids, name} : null;
}

function defCap(card, held, opts){
  const caps = [];
  /* A GRANTED dominate IS THE CALLER'S ANSWER. `hasKwNow` drops a keyword
     the text only grants under an if/unless (v2.31's rule, applied to
     `hasKw` at v2.84), and `_kwGrant` is how the clause hands it over when
     the gate DOES fire — a fact about this resolution that no reader of
     the card alone can see. A caller that does not say answers no: weaker
     than printed and visible. */
  const granted = ((opts && opts.kwGrant) || []).indexOf("dominate") >= 0;
  if(granted || (card && hasKwNow(card, "dominate"))) caps.push({n: 1, count: "hand"});
  /* OVERPOWER IS THE THIRD SOURCE, AND ITS COUNTED SET IS ITS OWN (v4.22).
     The database prints no reminder text for any keyword; the DYN229 face
     of Spectral Rider prints it — "(This can't be defended by more than 1
     ACTION card.)" — so the number and the counted set are both read off
     a printing rather than guessed.

     THREE SOURCES, THREE COUNTED SETS, AND NONE IS THE OTHERS' DEFAULT:
     dominate counts cards FROM HAND (this project's recorded reading),
     Confidence counts NON-BLOCK cards (so a declared piece of equipment
     counts), and this counts ACTION cards — which is neither, because an
     equipment is not an action card and a Block card from hand is not
     one either. Defaulting to a sibling's set changes what may block.

     `isActionCard` reads the STRUCTURED ARRAY, which is the authority
     (v2.39): "Reaction" contains the substring "action", so a Defense
     Reaction declared as a defender must not count against a limit its
     own printing never names.

     IT IS THE CALLER'S ANSWER WHEN IT IS GRANTED. Spectral Rider prints
     it only "if you control a Spectral Shield", so `hasKwNow` correctly
     drops it — `_kwGrant` is how the clause hands it over when the gate
     fires, exactly as it does for a granted dominate (v3.64, v3.71). */
  const over = ((opts && opts.kwGrant) || []).indexOf("overpower") >= 0;
  if(over || (card && hasKwNow(card, "overpower"))) caps.push({n: 1, count: "action"});
  if(held && held.n != null) caps.push({n: held.n, count: held.count || "hand"});
  if(!caps.length) return null;
  /* THE TIGHTEST CAP WINS — two restrictions do not cancel, and taking
     the looser one would let a card through that either alone forbids. */
  return caps.reduce((a, b) => b.n < a.n ? b : a);
}

/* Does a declared defender COUNT against a cap? `hand` is the recorded
   dominate reading — equipment is declared separately and freely.
   `nonBlock` is Confidence's printed word, and a Block card is the one
   thing it excludes; `types.js` is the authority on what a Block is, but
   parser.js loads before it, so the printed line is read here the same
   way `isAttack` reads it. */
const isBlockCard = c => /\bblock\b/i.test((c && c.tt) || "");
function defCounts(cap, card, fromGear){
  if(!cap) return false;
  if(cap.count === "hand") return !fromGear;
  /* `action` is overpower's printed word (v4.22), and it is read off the
     STRUCTURED ARRAY rather than the type line: "Reaction" contains
     "action" (v2.44), so a Defense Reaction declared as a defender would
     otherwise count against a cap its printing never names — and a
     declared piece of EQUIPMENT is not an action card at all, so the
     `fromGear` half needs no restating here. */
  if(cap.count === "action") return isActionCard(card);
  return !isBlockCard(card);          /* nonBlock — equipment counts too */
}

/* MAY ONE MORE DEFENDER BE DECLARED? (v4.96) — the cap's whole question,
   ONE body. It lived inline in `judge.legal` alone, so the trainer's defend
   door never asked it: v3.01's shape, LATENT there (the dummy's swing is
   fabricated with no card to print dominate or overpower) and recorded as
   such. `declared` is the caller's answer — `[{card, gear}]` — because the
   two boards hold the wall differently (uids at the table, indices into
   `gear` on the trainer). A WITHDRAWAL never asks: the cap limits how many
   may be declared. THE MESSAGE NAMES THE COUNTED SET (v3.64, v4.22). */
/* OVERPOWER (P5g2): the cap is asked of each NEW defender only, so a wall declared before the attack gained it keeps
   every card.
   CR 8.3.22 (verbatim): "Overpower is a static ability that means "This can't be defended by more than one action
   card.""
   CR 8.3.22a (verbatim): "If an attack with overpower is currently defended by an action card, an additional action
   card cannot be added as a defending card to the attack's chain link.."
   CR 8.3.22b (verbatim): "If an attack is defended by two or more action cards and then the attack gains overpower,
   no cards are retroactively removed from defending." */
function defCapWhy(pend, declared, card, fromGear){
  const cap = defCap(pend && pend.card, pend && pend.defCap);
  if(!cap || !defCounts(cap, card, fromGear)) return null;
  const n = (declared || []).filter(d => d && d.card && defCounts(cap, d.card, !!d.gear)).length;
  if(n < cap.n) return null;
  return (((pend && pend.card) || {}).name || "that attack") + " can't be defended by more than "
       + cap.n + (cap.count === "nonBlock" ? " non-block"
                : cap.count === "action" ? " action" : "") + " card"
       + (cap.n === 1 ? "" : "s")
       + (cap.count === "hand" ? " from hand" : "");
}

/* …AND A DEFENCE REACTION PLAYED INTO THE CAP COUNTS TOO (S-1, QA-A).
   `defCapWhy` was asked on the DECLARE route only, so after one card from
   hand was declared against a dominate attack, a defence reaction from hand
   was still playable and became a second hand defender. CR (verbatim,
   rules.fabtcg.com) CR 8.3.4: "Dominate is a static ability that means "This
   can't be defended by more than one card from hand."" 8.3.4b: "If an attack
   with dominate is currently defended by a card from hand on the activate
   chain link, defense reaction cards cannot be played from hand.[7.4.2c]"
   CR 7.4.2c: "A defense reaction card cannot be played if a rule or effect would
   prevent the player from defending with that card." So this is a PLAY gate,
   asked before the card leaves the hand (both boards' doors). `declared` is
   the caller's `[{card, gear}]` as for `defCapWhy`; `rx` is
   `rxDefenders(sd)` — a played defence reaction is a defending card (v5.21),
   never declared. `zone` is where the new card comes FROM: dominate counts
   cards from hand only, so one from the arsenal is never refused by it.
   Overpower's ACTION set cannot read a played reaction (its entry keeps no
   card), so only the declared ones count there: the narrow reading. */
function defCapRxWhy(pend, declared, rx, card, zone){
  const cap = defCap(pend && pend.card, pend && pend.defCap);
  if(!cap) return null;
  const ds = declared || [], r = rx || {all: 0, fromHand: 0};
  let n;
  if(cap.count === "hand"){
    if(zone !== "hand") return null;
    n = ds.filter(d => d && !d.gear).length + (r.fromHand || 0);
  } else {
    if(!defCounts(cap, card, false)) return null;
    n = ds.filter(d => d && (d.card ? defCounts(cap, d.card, !!d.gear) : !!d.gear)).length
      + (cap.count === "nonBlock" ? (r.all || 0) : 0);
  }
  if(n < cap.n) return null;
  return defCapWhy(pend, Array.from({length: n}, () => ({card, gear: false})), card, false);
}

const costsAP = (c, window) => {
  /* An ACTIVATED ATTACK REACTION is never played in the action window
     (v3.63), so it never carries CR 8.1.1's point — the same reading this
     function already gives a reaction CARD one line down, stated for the
     flag because a powCard has no printed type line to read it off. */
  if(c && c._attackRx) return false;
  if(c && c._instant) return false;
  if(window && window !== "action") return false;
  return !isInstantT(c);
};

/* DOES THIS PLAY COST AN ACTION POINT ON THIS ROUTE? (v5.15)

   `costsAP` asks the CARD, which is right for a card played from a zone and
   wrong for an ally's or an aura's ATTACK: that is an activated ability whose
   own line prints "Action -" (an ally's "Action - {r}: Attack", Cosmo's grant
   "Once per Turn Action - {r}: Attack"), and `linkPayload` charges every
   attack link a point when it resolves. Measured over the pool: every ally
   is typed Action or Token, so asking the card happened to work for them, but
   Waxing Specter and Waning Vengeance are `Instant - Aura`. So the trainer's
   one gate let Enigma swing a Cosmo-armed Specter at 0 action points and the
   link charged the point she did not have (`NEGATIVE-AP`, CR 4.4.3e; QUEUE
   N2). Both boards ask this now: the trainer's `tryPlay` gate and judge's
   board-attack branch, which refused it already and now says why from the
   same reader. */
const routeCostsAP = (c, from) => (from === "ally" || from === "aura") ? true : costsAP(c);

/* ---- THE REACTION PUMP (v2.66) --------------------------------------
   How much an attack reaction adds to the attack it targets. TWO printed
   things fold into one number and each has been wrong:

     fx.self    the reaction's own unconditional "+N{p}"
     fx.conds   a GATED pump — and "instead" REPLACES the base (v2.32)

   A THIRD USED TO FOLD IN AND IT WAS NEVER THIS ATTACK'S (v5.20). A
   `buffNext` op is a "your NEXT attack" grant, and an attack reaction is
   played on an attack that is already on the chain, so "next" is a LATER
   attack: Run Through prints "Target sword attack gets go again. Your next
   sword attack this turn gets +N{p}", and the +N landed on the swing it
   targeted, while Dorinthea's hero hands her exactly the second sword swing
   it was printed for (QUEUE item 6). `attackRx` runs the op now, so it
   waits on the side as a qualified grant. Out for Blood's reprise rider
   prints the same shape behind its gate and has always run that way.

   It lived as one hand-rolled line inside `playRx`, a React closure no
   drill could reach, and it read `(fx.self||0) + condPump + …` — a plain
   sum. Overpower prints "Target weapon attack gains +4{p}. Reprise - …
   INSTEAD it gains +6{p}" and that line granted **+10**, the same shape
   as v2.32's Emeritus Scolding bug in the one place the fairness sweep
   does not look.

   Pure on purpose: deciding WHICH conditions fired needs the board and
   stays with the caller, which passes in the names of the ones that did.
   That is what makes the arithmetic drillable rather than pinned by
   grepping the trainer's source. */
function rxPump(fx, fired){
  const on = new Set(fired||[]);
  let cond = 0, replaced = false;
  (fx.conds||[]).forEach(c => {
    if(!on.has(c.cond) || c.op[0] !== "self") return;
    cond += c.op[1];
    /* only a pump may replace the pump — an `instead` cond running some
       other kind of op has no business deleting the printed base */
    if(c.instead) replaced = true;
  });
  const base = replaced ? 0 : (fx.self||0);
  return {pump: base + cond, base, cond, replaced};
}

/* ---- THE IDLE-COUNTER WIPE (v2.68) ----------------------------------
   Which permanents lose their +1{p} counters at the beginning of an end
   phase: the ones whose OWN printed text carries the schedule, that
   actually hold counters, and that did NOT hit this turn.

     "At the beginning of your end phase, if this hasn't hit this turn,
      remove all +1{p} counters from it."

   RULING (user, 2026-08-09): the counters PERSIST across turns, so this
   is the only thing that removes them — which is what makes a turn where
   the blade never connects genuinely cost something.

   It is a function rather than four lines inside `endTurn` because a
   decision buried in a React closure can only be pinned by grepping the
   trainer's source, and a grep is satisfied by a COMMENT. Written that
   way first, this drill passed with the gate replaced by `if(false)` —
   the words it was looking for were sitting in the comment above it. A
   false pass is worse than no drill at all.

   `hits` is the per-turn tally keyed by uid; the caller supplies it
   because "this turn" is the caller's clock. */
function idleCounterWipes(gear, counters, hits){
  return (gear||[])
    .filter(gr => abilitiesLive(gr) && ((counters||{})[gr.uid]||{}).pow > 0
                     && fxParse(gr).wipePowIfIdle
                     && !(((hits||{})[gr.uid]||0) > 0))
    .map(gr => gr.uid);
}

/* WHICH PIECES HAVE RUSTED THROUGH (v3.17) — the same shape, and here for
   the same reason: the threshold is the CARD'S printed number, so a piece
   that prints 4 must not shatter at 3 because a board's inline filter said
   so. Talishar is the pool's only ruster today; the next one is data. */
function rustedThrough(gear, counters){
  return (gear||[])
    .filter(gr => {
      if(!abilitiesLive(gr)) return false;
      const n = fxParse(gr).rustDestroy;
      return n != null && (((counters||{})[gr.uid]||{}).rust || 0) >= n;
    })
    .map(gr => gr.uid);
}

/* test hook — fxParse memoizes on name|pitch; drills must clear between fixtures */
const fxReset = () => FXMEMO.clear();

/* DOES THIS CARD'S PLAY DECLARE AN ARCANE "ANY TARGET" (J35)? The ops the clause reader marked `["arcane", n, "any"]`, on the card's
   own resolution (an on-hit trigger's "any target" is not the play's and is not asked here). One reader: the judge's target list
   and refusal, the table's target chooser. */
function arcAnyTarget(c){
  if(!c || !c.name || isAttack(c)) return false;
  try { return (fxParse(c).ops || []).some(o => o && o[0] === "arcane" && o[2] === "any"); } catch(e){ return false; }
}

return {norm, noopFeedText, noopIsQuiet, isAttack, arcAnyTarget, isArrow, isWeapon, hasGA, arcaneDmg, num, clean, optFilter,
  PER_COUNT, DEF_PER, perCountKey, chainHits, pickSubject, attackQual, markRed, costCtx, qualMatches, abWindow, defCap, defCounts, defCapWhy, defCapRxWhy, isBlockCard,
        nextTurnTax, nextTurnDebuff, nextTurnHas, nextTurnBars, qualLabel, qualColour, CLASS_TALENT_WORDS, attackTail, isSplit, splitHalves, splitFx, splitCostsAP, isNonAtkActionCard, isActionCard, costOffFor, heaveOf,
        classifyClause, fxParse, fxReset, playableFromZone, playZoneWhy, addCostWhy, isArrowCard, boostPays, playsAsInstant, asInstantCond, asInstantMet, arcAmount, parseHeroPower, parseHandAbility, runeRed, boardRed, effCost, isActivation, isActionPaid, costTaxes, handAbilityTax,
        DECL_OPS, dracLinks, dracNow, dracLinksNow, weaponCost, payTrigger, OFFER_TRIGGERS, allyAttack, auraWeaponGrant, wardValue, wardBearers, wardDefault, wardAsk, wardTotal, auraAttackOf, abilityGa, attackLineGa, perTurnCleared, tapsToActivate, instantAbilityReady, hasKw, isAR, isDR, isRx, isInstantT, costsAP, routeCostsAP, rxAllowed, drxBarred, drxBarWhy, noEquipDefendWhy, rxPump,
        idleCounterWipes, rustedThrough, bloodDebt, usurps, usurpTarget, usurpTargets, usurpOffer, isRunechantCard,
        isAtkActionCard, phantasmPops, zonePow, pow6, kwGated, hasKwNow, printedKw, arsGrantMet,
        crankCost, fusionOffer, handVeiled, chargeOffer,
        isRunechant, runeCount, isAura, auraCount, isFrostbite, frostCount,
        isFrailty, frailtyCount,
        arcaneBarrier, spellvoid, spellvoidX, linksControlled, arcaneSoaks,
        ARS_PUT, ARS_STAMP, arsCap, arsCount, arsFree, arsEmpty,
        chiValue, chiSum, chiFloating, pitchExcessWhy, chiCeiling, payCeiling, PITCH_CEIL, leanScope, leanPh, handFree, isDeclaredDefender, rxDefenders, PLAY_ROUTES, isCardPlay, isNonAtkActionPlay, abChiCost, abSoulCost, soulPutNote, soulPutThisTurn, abSelfBanish, abDestroyBoard, abDiscardCost, abFlipUp, abPickSpec, abTargetSpec, swingSpentWhy, abPickBound, handPitch, abSourceUid, abCtrGateFails, ctrLabel, deckTopTo, isCloaked, abilitiesLive, boardEntryNamed, boardCostTargets, boardCostOffer, isEphemeral, isToken, ceasesToExist, offArenaFace, PLAY_GRANT_STAMPS, spendPlayGrant, ARENA_ZONES, arsenalPutSource, isHandWipe, gyFirstGaKw, gyFirstGaSource,
        CARD_OVERRIDES};
});
