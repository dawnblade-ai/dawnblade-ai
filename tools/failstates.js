#!/usr/bin/env node
/* ============================================================
   FAIL STATES — how each card goes WRONG at the table.

   The audit answers a coverage question: "how much of this card's text
   does the parser read?" That is the right question for building the
   parser and the wrong question for judging a game. A card can be 90%
   read and still hand a player a win they did not earn.

   This tool asks the judge's question instead: **if this card is played
   tonight, what happens that should not?** The categories are ordered by
   how much damage they do to a game judged at pro-tour standards, and
   the ordering is deliberately NOT "how much text is unread":

     3  UNFAIR      the sim lets a player do something the rules forbid,
                    or skips a drawback they agreed to. They win games
                    they should lose. This is the worst thing a trainer
                    can do, because it teaches wrong play.
     2  WRONG NUM   the sim shows a number that is arithmetically wrong.
                    Insidious: the player TRUSTS the total. Worse than a
                    dead card, which is at least visibly dead.
     2  NO SCHEDULE a delayed or continuous effect (CR 6.3/6.4) with
                    nowhere to live, so it fires early, late, or never.
     1  LOST VALUE  the player is denied something they earned. Annoying,
                    honest, and visible — they can see the card did
                    nothing.
     0  INERT       the card does literally nothing and looks like it.

   HONESTY RULE. Every verdict here is INFERRED from clause text by
   pattern, not from playing the card. A pattern can misread a clause,
   and this tool must never claim otherwise — each entry carries the
   clause that triggered it so a human can overrule it. That is the same
   discipline `mentions()` uses in the sweep: report the signal, name its
   basis, let the reviewer judge. It is also why the output goes into the
   review station rather than straight into a fix.

   Consumed by tools/sweep.js as section 4. Run standalone for a report:
     node tools/failstates.js
   ============================================================ */
const fs = require("fs");
const path = require("path");
const HERE = __dirname;

const slug = s => String(s||"").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const clean = t => String(t||"").replace(/\*\*?/g, "").replace(/\s+/g, " ").trim();

/* A clause is a gap only when the parser SKIPPED it. "run" is handled and
   "noop" is parsed-and-deliberately-nothing (already accounted for). */
const isUnread = x => x && x.st === "skip";

/* ---- the categories -------------------------------------------------
   Each carries the patterns that identify it and the sentence that says
   what actually happens at the table. Patterns are matched against ONE
   clause at a time, lowercased. */
const CATS = [
  {
    key: "illegal-play",
    sev: 3,
    label: "Illegal play allowed",
    /* Restrictions are the sharpest kind of rules text: they say what MAY
       NOT happen. An unenforced restriction is a rules violation every
       time the card is played, not a missing bonus. */
    re: [
      /can'?t be defended/, /cannot be defended/, /can only be defended/,
      /can only defend/, /play this only if/, /can'?t be played/,
      /can'?t attack/, /may not be/, /can'?t block/, /only if you/,
      /can'?t gain/, /cannot gain/, /can'?t be targeted/
    ],
    table: "The restriction is not enforced, so a play the rules forbid goes through — every time this card is used."
  },
  {
    key: "missing-drawback",
    sev: 3,
    label: "Drawback skipped",
    /* These cards are priced with a downside. Skip the downside and the
       card is simply better than printed — the player gets an above-rate
       effect the format never gave them.

       SUBJECT MATTERS, and getting it wrong overstates the danger. A
       reduction aimed at the OPPONENT ("they discard", "target card
       defending gets -2{d}") is the player's upside, not their drawback.
       `otherSubject` below downgrades those to lost value. Bare
       /is destroyed/ is deliberately absent: in this pool it is almost
       always a TRIGGER condition ("when this is destroyed, create …"),
       which is a payoff. */
    re: [
      /destroy(ed)? this attack/, /this attack is destroyed/,
      /this gets? -\d/, /it gets? -\d/, /-\d+\s*\{p\} unless/,
      /unless you pay/, /you lose \d/, /deals? \d+ damage to you/,
      /halved/, /rounded up/,
      /put(s)? this into (his|her|their|your) graveyard instead/
    ],
    table: "The card's own downside never lands, so it plays as strictly better than printed."
  },
  {
    key: "cost-inert",
    sev: 1,
    label: "Ability inert — cost not modelled",
    /* NOT a free lunch, and calling it one would be dishonest. v2.04 made
       exactly these deliberately inert rather than free, and CLAUDE.md
       records "If you do, …" as intentionally unread for the same reason:
       running the payload without charging the cost IS the bug, so
       refusing to run it is the correct conservative choice.

       These are flagged because they are now BUILDABLE, not because they
       are broken. engine/prompts.js has a `pay` variant (pay-or-decline,
       addressed to a side) that did not exist when they were shelved.
       Every card here is a spec away from working. */
    re: [
      /as an additional cost/, /destroy this/, /discard (a|an|one|two|three|\d+)/,
      /banish (a|an|another|\d+)/, /pay \{r\}/, /pay \d/, /if you do/,
      /you may pay/
    ],
    table: "The cost cannot be charged, so the whole ability is deliberately inert (the v2.04 fix). Safe, but the player simply cannot use it — and the `pay` prompt variant now exists to build it."
  },
  {
    key: "wrong-number",
    sev: 2,
    label: "Displayed total is wrong",
    /* The most insidious failure mode in a trainer: the player reads the
       number off the screen and believes it. */
    re: [
      /\+\d+\s*\{p\}/, /\+\d+\s*\{d\}/, /gets? \+\d/, /gains? \+\d/, /has \+\d/,
      /deals? \d+ (arcane )?damage/, /power (is|becomes)/,
      /defense (is|becomes)/, /for each/, /equal to/
    ],
    table: "This modifies power, defense or damage. Unread, the total shown to the player is arithmetically wrong — and they will trust it."
  },
  {
    key: "no-schedule",
    sev: 2,
    label: "No schedule to fire on",
    /* CR 6.3 continuous effects and 6.4 delayed triggered effects. The
       user's rulings call these "macros" over and over, which is exactly
       what they are. The trainer has no register for them. */
    re: [
      /at the (beginning|start|end) of/, /the next time/, /until end of turn/,
      /until the (beginning|start|end) of/, /this turn/, /next turn/,
      /when this (leaves|enters)/, /while (this|you)/, /each time/,
      /whenever/, /during (your|an opponent)/
    ],
    table: "A delayed or continuous effect (CR 6.3/6.4) with nowhere to live — it fires early, late, or never. This is the 'macro' register the rulings keep asking for."
  },
  {
    key: "choice-skipped",
    sev: 1,
    label: "Choice never offered",
    re: [
      /you may/, /choose (one|a|an|up to)/, /target/, /up to \d/,
      /any target/, /may choose/, /if (you|they) wish/
    ],
    table: "A decision that belongs to a player is never offered; the engine silently takes one branch."
  },
  {
    key: "lost-upside",
    sev: 1,
    label: "Earned value denied",
    re: [
      /go again/, /draw (a|an|one|two|\d+)/, /create (a|an|\d+)/,
      /gain \d+ life/, /search/, /return .* to (your|his|her|their) hand/,
      /put .* into (your|his|her|their) (hand|arsenal|soul)/,
      /gain \d+ action point/, /gain(s)? \{r\}/, /dominate/, /go-again/
    ],
    table: "The player earned this and does not get it. Visible and honest — they can see the card did nothing."
  }
];

/* Does this clause aim its effect at somebody OTHER than the controller?
   If so, a "penalty" pattern in it is the controller's upside. */
const otherSubject = t => /\b(they|their|them|opponent|opposing|target card defending|defending card|each other|its controller)\b/.test(t);

/* ---- THE NOOP BLIND SPOT --------------------------------------------
   The audit files a clause as "noop" to mean "parsed, and it genuinely
   does nothing on its own" — printed keywords like stealth and mark,
   which really are inert until another card asks about them.

   But a keyword filed as noop that ACTUALLY has rules meaning is
   invisible to every coverage tool, because noop counts as accounted
   for. Phantasm is the case that proves it: the ruling says an attack
   blocked by a 6+ power card is DESTROYED, and yet

       Spears of Surreality   tier = full    kw = [Phantasm, Go again]

   reports as fully scripted while its entire drawback is ignored. A
   coverage audit can never surface that; a fail-state audit must.

   The honest test is the ruling's own words. Where the user wrote that a
   keyword "does nothing on its own", noop is correct and this is silent.
   Where the ruling describes real behaviour, noop is a mis-filing. */
const INERT_BY_DESIGN = /does nothing on its own|doesn'?t mean anything on it'?s own|nothing happens|is static and doesn'?t change|nothing on its own/i;

const { KEYWORDS } = require("./ledger.js");

function noopBlindSpots(card, RULINGS, mentionsFn){
  const out = [];
  for(const cl of (card.clauses || [])){
    if(!cl || cl.st !== "noop") continue;
    const kw = clean(cl.t).toLowerCase().replace(/\s+\d+$/, "");   /* "arcane barrier 1" -> "arcane barrier" */
    const key = slug(kw);
    const r = (RULINGS || {})[key];
    if(!r) continue;
    const txt = String(r.ruling || r.answer || r.note || r.text || "");
    if(!txt || INERT_BY_DESIGN.test(txt)) continue;   /* correctly inert */
    /* THE MENTION CROSS-CHECK, same discipline sweep.js uses for tokens.
       A keyword the parser files as noop may still be enforced in the
       trainer by name. Phantasm is exactly that: fxParse records it as a
       noop, and the trainer nevertheless pops the attack at declaration.
       Reporting "ignored" from parser status alone over-claims — so count
       the trainer's mentions and let the reviewer judge. Zero mentions plus
       real meaning is the only combination that reliably means absent. */
    const hits = mentionsFn ? mentionsFn(kw) : null;
    /* THE LEDGER OUTRANKS THE GREP. `tools/ledger.js` records what this
       project claims to have BUILT, keyword by keyword, and a status of
       `pending` means "understood and not implemented" in as many words.
       Letting a mention count overrule that is how suspense — 11 mentions
       across the engine, every one of them in the parser — would be
       downgraded from a drawback nobody built to a "verify". A keyword
       the ledger has not marked live is never `likelyHandled`, however
       often the source says its name. */
    const led = (KEYWORDS || {})[kw] || (KEYWORDS || {})[key] || null;
    /* A drawback filed as noop is the worst case: the card is above rate
       and every tool reports it as handled. */
    /* "can not" with a space is how the watery-grave ruling phrases it, and
       a /can'?t/-only test read that whole mechanic as harmless. Getting
       this wrong matters: unread, watery grave lets Gravy Bones replay the
       same ally out of the graveyard forever. */
    const isDrawback = /drawback|destroy(ed)?|penalt|can ?not|can'?t|reduce|restrict|prevent|infinit/i.test(txt);
    /* A DRAWBACK HELD TO A HIGHER BAR THAN AN UPSIDE, deliberately. Half a
       keyword is fine for a bonus and is exactly the wrong shape for a
       penalty: watery grave's UPSIDE is live (Gravy Bones replays allies
       out of the graveyard) while the face-down half the ruling exists for
       is not built at all, which leaves the card above rate and every tool
       calling it handled. So `partial` counts as built for meaning and not
       for a drawback. */
    const claimedBuilt = !led || led.status === "live"
      || (!isDrawback && (led.status === "partial" || led.status === "approx"));
    /* THE LEDGER OUTRANKS THE GREP IN BOTH DIRECTIONS (v4.27). v3.00 made
       the relation one-way — a status short of `live` can never be
       "likely handled" however loud the source is — and left the reverse
       to a mention count, which is wrong for exactly the keywords this
       project builds BEST.

       "[TALENT] Fusion" is a FAMILY, not a keyword: the parser reads the
       talent off the printed line into `fx.fusionCost.types` and matches
       it against the structured array, so the engine says `fusionCost`
       and never "ice fusion". Naming it would be the golden rule broken
       at the keyword level — and the tool answered ZERO mentions and
       reported a mechanic that fires 44 times in 210 self-play games as
       "the trainer never names it, so it is almost certainly absent".

       `live` IS AN ASSERTION, NOT A CLAIM. `test/ledger.test.js` holds
       every `live` entry to being named by the engine — and, since
       v4.27, holds a generically-built one to naming the identifier the
       engine DOES carry. So the status is backed by a drill and the
       mention count is not. Measured before changing it: exactly TWO
       keywords move, and both are that generic case. */
    const likelyHandled = claimedBuilt
      && ((led && led.status === "live") || (hits != null && hits >= 3));
    out.push({
      /* CARRIED (v6.71): a keyword the LEDGER marks live is drill-backed (`test/ledger.test.js`),
         so the row is kept for `classify` (graded built, sev 1) and left out of the REPORT
         (`failStates` below). The mention count greps the trainer only: since the rules moved to
         engine/, it filed 44 "verify" rows for suspense, fusion, meld, watery grave, phantasm and
         crank, each carried with 6-25 drills. */
      carried: !!(led && led.status === "live"),
      cat: "noop-with-meaning",
      /* a keyword the trainer clearly names is a VERIFY, not a defect */
      sev: likelyHandled ? 1 : (isDrawback ? 3 : 2),
      label: likelyHandled
        ? "Keyword filed as no-op — but the trainer names it (verify)"
        : (isDrawback ? "Keyword filed as no-op, but it is a DRAWBACK"
                      : "Keyword filed as no-op, but it has meaning"),
      table: "The parser records \"" + clean(cl.t) + "\" as doing nothing, so this card reports as fully " +
             "scripted from coverage alone. " +
             (likelyHandled
               ? "The trainer names it " + hits + " times, so it is probably enforced by name (phantasm is: fxParse " +
                 "calls it a no-op and the trainer still pops the attack). Verify it is carried, not just mentioned."
               : (hits === 0
                   ? "The trainer never names it, so it is almost certainly absent. "
                   : "The trainer names it only " + hits + " time(s). ")) +
             "Your ruling describes real behaviour: " + txt.replace(/\s+/g, " ").trim().slice(0, 220),
      clause: clean(cl.t),
      keyword: kw,
      trainerMentions: hits
    });
  }
  return out;
}

/* ---- classify one card ---------------------------------------------- */
function classify(card, RULINGS, mentionsFn){
  const clauses = card.clauses || [];
  const unread = clauses.filter(isUnread);
  const runs = clauses.filter(x => x && x.st === "run").length;
  const blind = noopBlindSpots(card, RULINGS, mentionsFn);

  /* Nothing skipped AND no mis-filed keyword: genuinely not a fail state.
     A card with only blind spots still is one — that is the whole point. */
  if(!unread.length && !blind.length) return null;

  const hits = [...blind];
  for(const cl of unread){
    const t = clean(cl.t).toLowerCase();
    const other = otherSubject(t);
    for(const cat of CATS){
      if(!cat.re.some(re => re.test(t))) continue;
      /* A penalty aimed at the opponent is not the controller's drawback:
         skipping it denies the PLAYER a payoff and spares the OPPONENT a
         cost. Real, but the opposite of unfair-to-the-opponent.

         THE SAME IS TRUE OF A RESTRICTION (v3.16). `illegal-play` is sev-3
         because an unenforced restriction lets a play through that the
         rules forbid — but only when it binds the CONTROLLER. Chokeslam
         prints "attack action cards THEY control can't gain {p} during
         their next action phase": leaving that unbuilt lets the OPPONENT
         do something they should not, which costs the Chokeslam player a
         payoff. Filing it UNFAIR points the reader at the wrong seat and
         at the wrong severity.

         This was invisible until v3.16 made the crush riders honest — one
         noop had been claiming the whole family, so the clause never
         reached this matcher at all. The `other` test already existed and
         was already written up as "a penalty pattern in it is the
         controller's upside"; it was simply wired to one category. */
      if((cat.key === "missing-drawback" || cat.key === "illegal-play") && other){
        hits.push({cat: "lost-upside", sev: 1, label: "Earned value denied",
          table: "This penalty lands on the OPPONENT, so skipping it denies the player a payoff and spares the opponent a cost.",
          clause: clean(cl.t)});
        continue;
      }
      hits.push({cat: cat.key, sev: cat.sev, label: cat.label, table: cat.table, clause: clean(cl.t)});
    }
  }

  if(!hits.length){
    /* Unread text that matches no pattern. Honest answer: we do not know
       what breaks, only that something is unread. Never guess. */
    return {
      sev: runs ? 2 : 0,
      cats: [{cat: "unclassified", sev: runs ? 2 : 0, label: "Unread, effect unknown",
        table: runs
          ? "Part of this card resolves and part is unread, so the outcome is some unknown fraction of the printed card."
          : "Nothing on this card resolves. It is inert, and at least visibly so.",
        clause: clean(unread[0].t)}],
      unread: unread.length, runs
    };
  }

  /* Dedupe by category, keep the worst severity. */
  const byCat = new Map();
  for(const h of hits) if(!byCat.has(h.cat)) byCat.set(h.cat, h);
  const cats = [...byCat.values()].sort((a,b) => b.sev - a.sev);
  return {sev: cats[0].sev, cats, unread: unread.length, runs};
}

/* ---- which rulings already cover a card ------------------------------
   A card whose ruling exists but which still fails is the highest-value
   entry in the whole tool: the thinking is done, only the building is
   left. Index rulings both by their own slug convention and by the
   "Name (pitch)" strings they list. */
function rulingIndex(RULINGS){
  const bySlug = new Set(), byCard = new Map();
  for(const [k, v] of Object.entries(RULINGS || {})){
    if(k.startsWith("_")) continue;
    bySlug.add(k);
    for(const c of (v.cards || [])){
      const m = String(c).match(/^(.*?)\s*\((\d+)\)\s*$/);
      const key = m ? slug(m[1]) + "-" + m[2] : slug(String(c)) + "-0";
      if(!byCard.has(key)) byCard.set(key, []);
      byCard.get(key).push(v.mechanic || k);
    }
  }
  return {bySlug, byCard};
}

/* ---- build ----------------------------------------------------------- */
function failStates(A, RULINGS, mentionsFn){
  const idx = rulingIndex(RULINGS);
  const out = [];
  for(const c of Object.values(A.cards || {})){
    const f0 = classify(c, RULINGS, mentionsFn);
    if(!f0) continue;
    /* a row the ledger proves carried is not a fail state (see `carried` above) */
    const cats = (f0.cats || []).filter(x => !x.carried);
    if(!cats.length) continue;
    const f = Object.assign({}, f0, {cats, sev: Math.max(...cats.map(x => x.sev))});
    const key = slug(c.name) + "-" + (c.pitch || 0);
    const mechanics = idx.byCard.get(key) || [];
    const ruled = mechanics.length > 0 || idx.bySlug.has("card-" + key);
    const heroes = [...new Set(((A.usage || {})[c.name.toLowerCase() + "|" + (c.pitch||0)] || [])
      .map(u => u.hero))];
    out.push({
      slug: "fail-" + key,
      kind: "fail",
      title: c.name,
      sub: (c.tt || "") + " · pitch " + (c.pitch || 0),
      pitch: c.pitch || 0,
      tier: c.tier,
      tx: c.tx || "",
      sev: f.sev,
      cats: f.cats,
      unread: f.unread,
      runs: f.runs,
      ruled,
      mechanics,
      heroes,
      clauses: (c.clauses || []).map(x => ({t: x.t, covered: !isUnread(x), st: x.st}))
    });
  }
  /* Worst first; within a severity, put the ones whose ruling already
     exists at the top — those are ready to build. */
  return out.sort((a, b) =>
    b.sev - a.sev ||
    (a.ruled === b.ruled ? 0 : a.ruled ? -1 : 1) ||
    b.unread - a.unread ||
    a.title.localeCompare(b.title));
}

/* Hero abilities get the same treatment. Their clauses use `covered`
   rather than a status, so adapt the shape and reuse one classifier. */
function heroFailStates(A, RULINGS, mentionsFn){
  const out = [];
  for(const h of Object.values(A.heroes || {})){
    const shaped = {
      name: h.name, pitch: 0, tt: h.tt, tier: "hero", tx: h.tx,
      clauses: (h.clauses || []).map(c => ({t: c.t, st: c.covered ? "run" : "skip"}))
    };
    const f = classify(shaped, RULINGS, mentionsFn);
    if(!f) continue;
    out.push({
      slug: "fail-hero-" + slug(h.name),
      kind: "fail",
      title: h.name,
      sub: (h.tt || "Hero") + " — hero ability",
      pitch: 0, tier: "hero", tx: h.tx || "",
      sev: f.sev, cats: f.cats, unread: f.unread, runs: f.runs,
      ruled: false, mechanics: [], heroes: [slug(h.name)],
      isHero: true,
      clauses: shaped.clauses.map(x => ({t: x.t, covered: x.st === "run", st: x.st}))
    });
  }
  return out.sort((a, b) => b.sev - a.sev || b.unread - a.unread || a.title.localeCompare(b.title));
}

const SEV_NAME = {3: "UNFAIR", 2: "WRONG", 1: "LOST VALUE", 0: "INERT"};

/* ---- THE SOURCE SCAN, ONE BODY (v4.25) --------------------------------
   THE SEMANTICS ARE NOT IN index.html ANY MORE, AND HAVE NOT BEEN SINCE
   v2.53. This read the trainer alone, so every keyword carried by
   `engine/effects.js` counted ZERO mentions and was graded sev-3
   "filed as no-op" — which is how 16 of the 17 UNFAIR entries came to
   be one tool looking at the file the code left. Measured with this
   tool's own regex: phantasm 2 mentions in index.html and 11 across the
   engine, watery grave 2 and 13, suspense 2 and 11.

   A source scan aimed at the wrong file passes by finding nothing; this
   one FAILED by finding nothing, which is the same defect wearing the
   opposite sign. It reads the whole engine now, and the count stays
   what it always was — a SIGNAL, not a verdict. Phantasm is the worked
   example in both directions: it was mentioned 11 times and still did
   nothing at the table until v3.00 wired judge.js to call it.

   AND v3.00 FIXED IT IN ONE CONSUMER ONLY (v4.25). `tools/sweep.js` kept
   its own copy of this counter, still reading `index.html` alone, and
   passed THAT into `failStates` — so one function graded the same card
   two ways and the UNFAIR block CLAUDE.md tells a reader to act on was
   produced by the wrong one. Driven: crank is named 2 times in
   index.html and 16 across the engine, so `npm run sweep` filed Boom
   Grenade sev-3 "it is a DRAWBACK" while `node tools/failstates.js`
   filed the identical card sev-1 "the trainer names it (verify)".
   v3.35's rule (when a census exists, grep for every consumer of it) and
   the no-mirror rule, in a tool.

   AND THE FIRST-WORD FALLBACK IS OPT-IN, WHICH THE MEASUREMENT DECIDED
   (v3.58). sweep.js added it for a TOKEN NAME — the trainer calls the
   Bloodrot Pox token plain "Bloodrot", so a full-name-only search
   reports a live counter as absent — and folding it into the KEYWORD
   count as a union moved a card on a lie: "Lightning Fusion" falls back
   to "lightning", which the engine says 35 times about a CLASS, a token
   and a talent, so Arcanic Shockwave was upgraded to "the trainer names
   it (verify)" on a count of a word its keyword only borrows. Measured
   both ways before choosing: exactly one card moves, and it moves wrong.
   A name's first word is its distinguishing one; a keyword's is usually
   not. */
/* AND IT READS CODE, NOT PROSE (v4.27). This counted COMMENTS too, and
   the bill came due within the hour: v4.27's own `APP_VER` comment names
   the keyword it is about, so writing the release note took "ice fusion"
   from 0 mentions to 1 and a drill that pins the premise went red. **The
   report was reading the documentation.** A keyword named in a comment
   is not a keyword the engine CARRIES — which is the entire question this
   count exists to answer — and this codebase comments more than most, so
   the prose was doing real work in the verdict.

   MEASURED BOTH WAYS BEFORE CHANGING IT (v3.33). Nine keywords' counts
   cross the tool's threshold of 3 when comments go; seven are `live` and
   are graded as built by the LEDGER now regardless, one is `pending` and
   was never promoted either way, and exactly ONE verdict moves:
   `cloaked` 9 -> 2, from "the trainer names it (verify)" to "it has
   meaning" — which is the honest grade for a `partial` whose display
   half is deliberately unbuilt. The two v4.27 changes compose: the
   ledger promotes what this project has CLAIMED, and the grep now counts
   only what the engine SAYS.

   `//` IS STRIPPED ONLY AT LINE START, because `https://` is not a
   comment, a split card is literally named "Burn Up // Shock", and 34
   surviving `//` in the scanned source are neither. MEASURED: no
   keyword's count changes either way today, so the anchor is a stated
   choice about the SHAPE rather than a guard with a fixture — recorded
   as such instead of pretending a drill covers it (v3.67, v4.11: a guard
   that cannot express a bug is dead code that reads like a rule). */
function sourceText(){
  if(sourceText._t != null) return sourceText._t;
  const srcOf = f => { try { return fs.readFileSync(f, "utf8"); } catch(e){ return ""; } };
  const ENG = path.join(HERE, "..", "engine");
  let TR = srcOf(path.join(HERE, "..", "index.html")) + "\n" + srcOf(path.join(HERE, "..", "data", "site.js"));   /* v9.64: the lists left the page; the count reads both, as it always did */
  try {
    for(const f of fs.readdirSync(ENG).filter(x => x.endsWith(".js")).sort())
      TR += "\n" + srcOf(path.join(ENG, f));
  } catch(e){}
  TR = TR.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
  return (sourceText._t = TR);
}
function sourceMentions(name, opts){
  const TR = sourceText();
  const bare = String(name||"").replace(/[^A-Za-z ]/g, "").trim();
  if(!bare || !TR) return 0;
  const tries = [bare];
  const first = bare.split(/\s+/)[0];
  if(opts && opts.loose && first && first.length >= 5 && first !== bare) tries.push(first);
  let best = 0;
  for(const t of tries){
    const n = (TR.match(new RegExp("\\b" + t.replace(/\s+/g, "\\s*") + "\\b", "gi")) || []).length;
    if(n > best) best = n;
  }
  return best;
}

module.exports = {failStates, heroFailStates, classify, CATS, SEV_NAME, isUnread,
                  sourceMentions, sourceText};

/* ---- standalone report ----------------------------------------------- */
if(require.main === module){
  const A = JSON.parse(fs.readFileSync(path.join(HERE, "audit.json"), "utf8"));
  let R = {}; try { R = JSON.parse(fs.readFileSync(path.join(HERE, "rulings.json"), "utf8")); } catch(e){}
  const mentionsFn = sourceMentions;
  const cards = failStates(A, R, mentionsFn), heroes = heroFailStates(A, R, mentionsFn);
  const B = t => "\x1b[1m" + t + "\x1b[0m";
  console.log("\n" + B("FAIL STATES") + " — how each card goes wrong at the table\n");
  const bySev = s => cards.filter(c => c.sev === s);
  for(const s of [3, 2, 1, 0]){
    const list = bySev(s);
    if(!list.length) continue;
    console.log(B("  " + SEV_NAME[s] + "  (" + list.length + " cards)"));
    for(const c of list.slice(0, 14)){
      console.log("     " + (c.ruled ? "◆" : " ") + " " + c.title.padEnd(30) +
        c.cats.map(x => x.label).join(", ").slice(0, 62));
    }
    if(list.length > 14) console.log("     … and " + (list.length - 14) + " more");
    console.log();
  }
  const cat = {};
  for(const c of cards) for(const x of c.cats) cat[x.label] = (cat[x.label] || 0) + 1;
  console.log(B("  BY CATEGORY"));
  for(const [k, v] of Object.entries(cat).sort((a, b) => b[1] - a[1]))
    console.log("     " + String(v).padStart(4) + "  " + k);
  console.log("\n  ◆ = a ruling already exists (" + cards.filter(c => c.ruled).length +
    " of " + cards.length + ") — the thinking is done, only the building is left.");
  console.log("  Heroes with fail states: " + heroes.length);
  console.log("\n  Station: npm run sweep && open tools/sweep.html\n");
}
