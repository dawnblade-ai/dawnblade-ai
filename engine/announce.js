/* ============================================================
   Dawnblade engine — announce.js  ·  TABLE TALK (TT0, v7.18)

   WHAT IS SAID ACROSS THE TABLE. docs/archive/TABLE-TALK.md §4–§5.

   At a real table every play is spoken: "5.1.2 Announce: First, the player
   proposes the card to be played" (CR 5.1.1–5.1.2). "Pitching a blue —
   Snatch, attacking for four." "Block with one." "Take three." And the only
   thing anyone writes down is the life: TRP 5.8 allows "Recording the life
   total, changes to the life total, and the source of the change".

   This module turns ONE ACCEPTED ACTION — the action, its seat, and the
   states either side of it (`engine/local.js`'s `onStep`, or a table's
   commit) — into:

     say(step, viewer)   -> [line]   what is announced, in order
     marks(step)         -> [mark]   what goes on the pad: {seat, delta,
                                     total, source}

   A line is {k, seat, head, sub, card, cards, pitched, n, ga}:
     k        attack | play | ability | hero | block | noblock | arsenal |
              pitch | effect | hit | blocked | close | life | turn | over
              (close: the combat chain closed — the log says it; the board's beats have none)
              (effect: what a card's text did, from the feed — `lines` holds each clause)
     seat     who is speaking (the actor), or whose life / turn it is
     head     the big words: a card's name, or the phrase ("NO BLOCK")
     sub      the small words: "attacking for 4", "instant", "a card, face down"
     card     the card to glimpse (always public to `viewer`), or null
     cards    for a block: every card declared in this action
     used     an attack or ability of something already in the arena (a weapon, an ally, an aura, a piece, the hero): used, not played
     pitched  the cards this seat pitched in this action (public: CR 3.14.1)
     n        the number the line is about (power, damage, life)
     ga       the attack has go again
     again    an attack landing on the chain after its glimpse was shown when it
              was played (it waited on the stack): say the power, no new glimpse

   THREE RULES IT KEEPS:
   1. IT READS NAMES AND ENGINE NUMBERS, NEVER CARD TEXT (the golden rule).
      An attack's power is `pend.total`, the number the engine put on the
      chain; a type is `engine/types.js`'s structured reading.
   2. IT NEVER NAMES WHAT THE VIEWER MAY NOT KNOW. A card is named only if
      `view.hiddenUids(next, viewer)` does not hold it (TRP 5.1: no player
      may know Private information). A card set face down in their arsenal
      is "a card"; it is never inferred from anything else.
   3. IT IS SILENT RATHER THAN WRONG. Passes are not announced. A pad entry
      names its source only when the engine says which link or layer dealt
      it; otherwise it is a number alone, as on a real pad when you missed it.

   Pure: no DOM, no clock, no randomness. test/announce.test.js drives whole
   self-play games through it from both seats.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./types.js"), require("./view.js"));
  else root.DawnAnnounce = factory(root.DawnTypes, root.DawnView);
})(typeof self!=="undefined" ? self : this, function(T, V){

const nameOf = c => c ? String(c.name || c.n || "") : "";
/* "Blossom of Spring — ability" is the ability's own record; the pad and the headline say the card */
const plain = s => String(s || "").replace(/\s+[—-]\s+ability$/i, "");
const uidKey = c => c && c.uid != null ? String(c.uid) : null;
/* THE CARD SYMBOLS IN WORDS (J112, Gemini NEWBIE v8.70: "6 or more {p}" in the banner and the log). CR 1.12.4: {r} resource,
   {p} power, {d} defense, {h} life, {i} intellect, {c} chi; {t} tap and {u} untap; {x} is the X of a cost. `keep` names symbols a
   caller draws itself (the sheets draw {r} and {d}), left as they are. A run of {r} is counted ("{r}{r}" -> "2 resource"). */
const SYM = {p: "power", d: "defense", h: "life", i: "intellect", c: "chi", t: "tap", u: "untap", x: "X"};
function symWords(s, keep){
  let t = String(s == null ? "" : s);
  const k = String(keep || "");
  if(k.indexOf("r") < 0){
    /* an X cost first ("{x}{x}{r}" -> "2X + 1 resource"), then a counted run, or a run after its own count ("pay N {r}") */
    t = t.replace(/((?:\{x\})+)((?:\{r\})*)/gi, (m, xs, rs) => (xs.length > 3 ? xs.length / 3 : "") + "X" + (rs ? " + " + rs.length / 3 : "") + " resource");
    t = t.replace(/(\b(?:\d+|N) ?)?((?:\{r\})+)/g, (m, cnt, run) => (cnt ? cnt.trim() : run.length / 3) + " resource");
  }
  /* a run of any other symbol is counted too ("{c}{c}{c}" -> "3 chi", J201: the hero sheet said "chichichi") */
  t = t.replace(/\{([a-z])\}(?:\{\1\})+/gi, (m, ch) => { const w = SYM[ch.toLowerCase()], n = m.length / 3; return !w || k.indexOf(ch.toLowerCase()) >= 0 ? m : n + (w === "X" ? "" : " ") + w; });
  return t.replace(/(\d|\b[NX])?\{([a-z])\}/gi, (m, dg, ch) => { const w = SYM[ch.toLowerCase()]; return !w || k.indexOf(ch.toLowerCase()) >= 0 ? m : (dg ? dg + " " : "") + w; });
}
const sideOf = (g, i) => (g && g.sides && g.sides[i]) || {};

/* Every card a state holds, by uid: both seats' zones, the board's entries,
   the attack, the stack, the chain. Finds the card an action named. */
function cardAt(g, uid){
  if(uid == null || !g) return null;
  const k = String(uid);
  for(const sd of g.sides || []){
    for(const z of ["hand", "grave", "pitch", "banish", "soul", "gear", "intimidated", "deck"])
      for(const c of sd[z] || []) if(c && String(c.uid) === k) return c;
    if(sd.arsenal && String(sd.arsenal.uid) === k) return sd.arsenal;
    for(const b of sd.board || []) if(b && (String(b.uid) === k || (b.card && String(b.card.uid) === k))) return b.card || b;
  }
  if(g.pend && g.pend.card && String(g.pend.card.uid) === k) return g.pend.card;
  for(const l of g.stack || []) if(l && l.card && String(l.card.uid) === k) return l.card;
  for(const e of g.chainCards || []) { const c = e && (e.card || e); if(c && String(c.uid) === k) return c; }
  return null;
}

/* cards in `after` that were not in `before`, by uid */
const fresh = (before, after) => {
  const had = new Set((before || []).map(uidKey));
  return (after || []).filter(c => c && !had.has(uidKey(c)));
};

/* WHICH CARD THIS ACTION PUT INTO PLAY, if any. A play whose cost is not yet
   paid opens a `pending` and is announced when it settles (the card and its
   pitch together, as a player says it); a cancelled one is never announced. */
const SETTLES = new Set(["payConfirm", "boost", "addPay", "xval", "split", "fuse", "charge",
                         "discost", "soulcost", "boardcost", "usurp", "bancost", "abtarget"]);
/* a permanent USED, not a card played: a weapon's swing, an ally's or an aura's attack, a piece's or a hero's ability */
const IN_ARENA = new Set(["weapon", "ally", "aura", "board", "hero"]);
function playedBy(prev, a, seat, next){
  const np = next.pending, pp = prev.pending;
  const still = c => np && np.card && c && String(np.card.uid) === String(c.uid);
  if(a.t === "play" || a.t === "activate"){
    const src = String(a.uid || "");
    let card = null, how = a.t;
    /* v8.99: an ability with a cost (a hero's, a piece's) is said once, as it is paid for, like any card; it was said here and again there */
    if(a.t === "activate" && np && np !== pp && np.seat === seat && np.from !== "prompt") return null;
    if(a.t === "activate" && src === "hpow") how = "hero";
    else if(a.t === "activate" && /^gp/.test(src)) card = cardAt(prev, src.slice(2));
    if(!card && how !== "hero") card = cardAt(prev, a.uid);
    if(how === "hero"){
      const top = (next.stack || [])[(next.stack || []).length - 1];
      card = top && top.seat === seat ? top.card : null;
    }
    if(card && still(card)) return null;          /* waiting on its cost */
    if(pp && np && pp === np) return null;
    return {card, how: how === "play" && IN_ARENA.has(a.from) ? "activate" : how, from: a.from || null};
  }
  /* a soak's price paid (`from: "prompt"`, v7.33) settles no play: the barrier is not a card being played */
  if(SETTLES.has(a.t) && pp && pp.card && pp.from !== "prompt" && !(np && np.card && String(np.card.uid) === String(pp.card.uid)))
    return {card: pp.card, how: / — hero power$/i.test(String(pp.card.name || "")) ? "hero" : pp.kind === "activate" || IN_ARENA.has(pp.from) ? "activate" : "play", from: pp.from || null};
  return null;
}

/* the line's small words for a card that is not an attack */
function kindWords(card, how){
  if(how === "hero") return "hero ability";
  if(how === "activate") return "activates";
  if(!card) return "";
  if(T.isDR(card)) return "defense reaction";
  if(T.isAR(card)) return "attack reaction";
  if(T.isInstant(card)) return "instant";
  return "";
}

/* A NEW ATTACK ON THE CHAIN in this action: a different card than the last
   one, or the same weapon swinging again (the old link had struck, the new one
   has not). Returns the attack (`pend`) or null. */
function newAttack(prev, next){
  const np = next.pend, pp = prev.pend;
  if(!np || !np.card) return null;
  if(!pp || !pp.card) return np;
  if(String(pp.card.uid) !== String(np.card.uid)) return np;
  return (pp._struck != null || pp.dealt != null) && np._struck == null && np.dealt == null ? np : null;
}
/* a weapon swings; armour and other equipment activate (Blossom of Spring is a chest piece, not an attack) */
const swings = c => T.isWeaponType(c);
const atkWords = p => (swings(p.card) ? "swinging for " : "attacking for ") + (p.total | 0);

/* EVERY EFFECT IS SAID (v7.34, ALPHA M2 — the cycle's #1 QoL; tester J11 "the card text triggered and dealt 2 arcane",
   J21 "Strongest Survive's reveal needs to be announced"). The engine already NARRATES every resolved clause in the shared
   feed, in the effect voice `<card>: <what it did>` (effects.js `L(n, srcName + ": …")`), and the feed is public by design
   (HIDDEN HANDS H1: a line naming a card the reader may not see is tagged `feedTo` for its seat, and the feed-leak drill
   holds it). So an effect line is the step's NEW feed lines in that voice, one line per source card, in feed order —
   never a line tagged for the other seat, never a fact of this file's own.
   QUIET: the effect voice also carries the engine's own bookkeeping (a gate that did not open, a static note, a cost
   already paid, the go again the attack beat already says). Each pattern below names one such shape; the census in
   test/announce.test.js holds every effect-voice shape self-play reaches either SAID or matched here. */
const QUIET = [
  /^condition not met\b/i, / — condition not met\b/i,      /* a gate that did not open: nothing happened */
  /^\d+ lingering effects?(?:\(s\))? expires? with the turn\.?$/i,   /* the turn's own housekeeping (v8.99) */
  /^go again — action point kept\.?$/i,          /* the attack beat's GO AGAIN already says it */
  /^static — /i, /^additional cost — /i, /^drawback — /i,   /* rules notes, not events */
  /^an activated ability — /i, /^a hero ability lets /i, /^a standing permission\b/i,
  /^it attacks through its own ability\b/i,
  /\bis on the stack — either seat may answer\b/i,
  /^\d+ unspent “this turn” grants? expires? with the turn\.?$/i,
  /\btaps to pay — tapped until\b/i,
  /\bbanished from the soul — the cost is paid\.?$/i,
  /— the cost is paid\.?$/i,
  /^no card named .* in the database\b/i, /\bnot in the card database\b/i,
  /^whether its damage lands waits on\b/i,
  /* v9.15, the look-back (tools/silence.js --said, 64 games read line by line): WHEN a rule is looked at, not something that happened. Each
     stood on the table as a notice of its own, some with the card raised over the board */
  /^(?:play|defender) restriction — checked\b/i, /^a play gate — /i, /^it applies to the\b/i, /^that waits on\b/i,
  /^declared when the card is played\b/i, /^offered as this enters the arena\b/i, /^live — if it would be put into a graveyard\b/i,
  /— pitch, or cancel\.?$/i,                     /* the payment itself is on the table, asking */
  /^[^:]{2,40}: condition not met\b/i,           /* the same gate, of one half of a card ("Wind: condition not met") */
  /^[^:]{2,40}: go again — action point kept\.?$/i,
  /^[^:—]{2,40} resolves for \d+ damage\b/i      /* the hit or the block says it, with its number */
];
const quietLine = t => QUIET.some(r => r.test(t));
/* THE EFFECT VOICE, AND ONLY IT: "<source>: <what it did>", the source a NAME — no sentence punctuation in it, and a dash only
   as "— ability" / "— hero power". A narrated sentence that merely contains a colon later ("X resolves for 1. Wall of 3 —
   Y: …") is not a source speaking. -> [line, source, body] or null. */
const effectVoice = t => {
  const m = /^([^:\n]{2,64}): (.+)$/.exec(String(t || ""));
  if(!m) return null;
  const src = m[1];
  if(/[.!?]/.test(src)) return null;
  if(/ — /.test(src) && !/ — (?:ability|hero power)$/i.test(src)) return null;
  /* a card whose NAME has a colon ("Fai plays Art of the Dragon: Fire", "pitched Second Tenet of Chi: Wind") is a sentence, not a source (v8.99) */
  if(/^pitched | (?:plays|declares|pitches|will discard) /i.test(src)) return null;
  return m;
};
/* THE EVENT VOICE (Alpha M6, the J11/J21 row): a public fact the engine narrates in a sentence of its own rather than in the
   effect voice — a clash's reveal (J21's kind: hidden cards turned face up), a card coming back from the graveyard, a card set
   face up in the arsenal, a hero marked, a permanent destroyed. A census of every feed line self-play writes (v7.39) found each
   SILENT whenever no other line rode the same step (a clash on a hit, a destroy on a pass). Each pattern names one shape:
   [regex, the source's capture, what is said]. The source is a name the feed already made public. */
const EVENTS = [
  [/^(.+?) clashes — (.+?)\.?$/, m => "clashes — " + m[2]],
  [/^(.+?) goes from the graveyard to the hand\.?$/, () => "returns from the graveyard to the hand"],
  [/^(.+?) set face up in arsenal\.?$/, () => "is set face up in the arsenal"],
  [/^(.+?) is marked — /, () => "is marked"],
  [/^(.+?) is destroyed — it goes to .+ graveyard\.?$/, () => "is destroyed"],
  /* J51 (v7.91): a PUBLIC reveal off the top (Ravenous Rabble) is an effect beat of its own, so the board glimpses the card and holds
     it (ui/announce-view.js `look`) — folded into the attack's line it flashed by unseen */
  [/^(.+?) reveals (.+? \(pitch \d+\)) off the top — (.+?)\.?$/, m => "reveals " + m[2] + " off the top — " + m[3]],
  /* J55c (v8.05, tools/silence.js): a permanent arriving, and the counters a card gains or loses, were said by no one —
     an ally or aura entering play rode a pass with no line at all */
  [/^(.+?) enters play \((\w+)\)(?: with (\d+ suspense counters?))?/, m => "enters play (" + m[2] + ")" + (m[3] ? " with " + m[3] : "")],
  [/^(.+?) enters with (\d+ [\w ]*?counters?)\.?$/, m => "enters with " + m[2]],
  [/^(.+?) loses its (\d+ \S+ counters?) — /, m => "loses its " + m[2]],
  [/^(.+?) burns bright — (.+?)\.?$/, m => "burns bright — " + m[2]],
  [/^(.+?) has crush — it (gains .+?)\.?$/, m => m[2]]   /* Bravo's hero power, the half that matters */
];
const eventVoice = t => { for(const [re, say] of EVENTS){ const m = re.exec(String(t || "")); if(m) return [m[1].trim(), say(m)]; } return null; };
const textOf = f => typeof f === "string" ? f : (f && (f.t || f.text)) || "";
function effectLines(prev, next, viewer, seen, actor){
  const pf = prev.feed || [], nf = next.feed || [];
  if(nf.length <= pf.length) return [];
  const to = next.feedTo || {}, order = [], by = new Map();
  for(let i = pf.length; i < nf.length; i++){
    if(to[i] != null && to[i] !== viewer) continue;
    const m = effectVoice(textOf(nf[i])), e = m ? null : eventVoice(textOf(nf[i]));
    if(!m && !e) continue;
    const src = plain(m ? m[1].trim() : e[0]), body = m ? m[2].trim() : e[1];
    if(!src || quietLine(body)) continue;
    /* rule 2 holds for the event voice too, and both seats hear the same table: its source is said only where BOTH seats can see
       the card now (a card gone back to its owner's hand is said to neither), or it is a hero */
    if(e && heroSeat(next, src) == null && !findSeen(next, src, pubOf(next))) continue;
    if(!by.has(src)){ by.set(src, []); order.push(src); }
    by.get(src).push(body);
  }
  return order.map(src => {
    const card = findSeen(next, src, seen) || findSeen(prev, src, seen);
    let owner = card ? ownerOf(next, card) : null;
    /* NO CARD TO ASK (a hero's ability, a keyword): the seat the source names ("Viserai's hero ability", "Azalea — hero
       power"), else the attack's controller, else the turn's — never merely whoever acted (a pass can carry the other seat's
       trigger) */
    if(owner == null) owner = heroSeat(next, src);
    if(owner == null) owner = next.pend && next.pend.by != null ? next.pend.by : next.turnPlayer != null ? next.turnPlayer : actor;
    return {k: "effect", seat: owner, head: src, sub: by.get(src).join(" · "), lines: by.get(src), card: card || null};
  });
}
/* the seat a source names by its hero: the full name, or its first word as a possessive / before a dash */
function heroSeat(g, src){
  for(let i = 0; i < 2; i++){
    const nm = String(sideOf(g, i).name || ""), first = nm.split(/[ ,]/)[0];
    if(!nm) continue;
    if(src === nm || src === first || src.indexOf(nm + " ") === 0 || src.indexOf(nm + "'s") === 0 || (first && (src.indexOf(first + "'s ") === 0 || src.indexOf(first + " — ") === 0))) return i;
  }
  return null;
}
/* the card a source name names, only where the viewer may know it (a glimpse never reveals) */
/* seen by BOTH seats in `g` (the event voice's test) */
const pubOf = g => { const h = [0, 1].map(v => V.hiddenUids(g, v)); return c => !!c && c.uid != null && !h[0].has(String(c.uid)) && !h[1].has(String(c.uid)); };
function findSeen(g, name, seen){
  const hit = c => c && plain(nameOf(c)) === name && seen(c);
  for(const sd of g.sides || []){
    for(const z of ["gear", "grave", "pitch", "banish", "soul", "hand", "intimidated"]) for(const c of sd[z] || []) if(hit(c)) return c;
    if(hit(sd.arsenal)) return sd.arsenal;
    for(const b of sd.board || []) if(b && hit(b.card || b)) return b.card || b;
  }
  if(g.pend && hit(g.pend.card)) return g.pend.card;
  for(const l of g.stack || []) if(l && hit(l.card)) return l.card;
  for(const e of g.chainCards || []) { const c = e && (e.card || e); if(hit(c)) return c; }
  return null;
}
function ownerOf(g, card){
  const k = String(card.uid);
  for(let i = 0; i < 2; i++){
    const sd = sideOf(g, i);
    for(const z of ["gear", "grave", "pitch", "banish", "soul", "hand", "intimidated"]) if((sd[z] || []).some(c => c && String(c.uid) === k)) return i;
    if(sd.arsenal && String(sd.arsenal.uid) === k) return i;
    if((sd.board || []).some(b => b && (String(b.uid) === k || (b.card && String(b.card.uid) === k)))) return i;
  }
  if(g.pend && g.pend.card && String(g.pend.card.uid) === k && g.pend.by != null) return g.pend.by;
  for(const l of g.stack || []) if(l && l.card && String(l.card.uid) === k && l.seat != null) return l.seat;
  for(const e of g.chainCards || []) if(e && e.card && String(e.card.uid) === k && e.by != null) return e.by;
  return null;
}

/* the one layer that left the stack in this action, or null (none, or more than one) */
function resolvedLayer(prev, next){
  const keep = new Set((next.stack || []).map(l => l && l.card && String(l.card.uid)));
  const gone = (prev.stack || []).filter(l => l && l.card && l.card.uid != null && !keep.has(String(l.card.uid)));
  return gone.length === 1 && !T.isAttack(gone[0].card) ? gone[0] : null;
}
/* WHAT CAME OF IT, SAID WITH NO SOURCE (J204, v9.05): the engine writes some results as a bare sentence ("+3 Runechants — 3 on the
   board."), so a card whose whole text is one of them was said only as "resolves". Each shape below is one the self-play feeds
   write beside a non-attack card that did nothing else the effect voice names. -> what to say, or null */
const OUTCOMES = [
  [/^Next .+[+.]/, m => m.input],
  [/^\+(\d+) (.+?) — \d+ on the board\.?$/, m => "creates " + m[1] + " " + m[2]],
  [/^.+? chooses a card to discard for /, () => "chooses a card to discard"],
  [/^Drew (\d+)\.?$/, m => "draws " + m[1] + (m[1] === "1" ? " card" : " cards")],
  [/^(Amp \d+ — next arcane \+\d+)\.?$/, m => m[1]]
];
const outcomeOf = t => { for(const [re, say] of OUTCOMES){ const m = re.exec(t); if(m) return say(m); } return null; };
/* the step's new shared feed lines, as text (a line tagged for one seat only is heard only by it) */
function newShared(prev, next, viewer){
  const pf = prev.feed || [], nf = next.feed || [], to = next.feedTo || {}, out = [];
  for(let i = pf.length; i < nf.length; i++) if(to[i] == null || to[i] === viewer) out.push(textOf(nf[i]));
  return out;
}

/* WHAT IS SAID. `step` = {seat, action, prev, next} (local.js onStep). */
function say(step, viewer){
  const {seat, action: a, prev, next} = step || {};
  if(!prev || !next || !a || !next.sides || !prev.sides) return [];
  const hid = V.hiddenUids(next, viewer);
  const seen = c => !!c && c.uid != null && !hid.has(String(c.uid)) && !(V.isPh && V.isPh(c));
  const out = [];
  const pitched = [0, 1].map(i => fresh(sideOf(prev, i).pitch, sideOf(next, i).pitch).filter(seen));
  const atk = newAttack(prev, next);
  let atkSaid = false;

  const pl = playedBy(prev, a, seat, next);
  if(pl){
    const lands = atk && atk.by === seat && pl.card && String(atk.card.uid) === String(pl.card.uid), used = pl.how === "activate";
    if(lands){
      out.push({k: "attack", seat, head: nameOf(atk.card), card: seen(atk.card) ? atk.card : null,
                sub: atkWords(atk), n: atk.total | 0, ga: !!atk.ga, pitched: pitched[seat], used});
      atkSaid = true;
    } else if(pl.card && seen(pl.card)){
      /* AN ATTACK THAT WAITS ON THE STACK (a weapon's swing, a card with an extra cost while the other seat may
         answer): its glimpse now, with what was pitched; its power when it lands on the chain (`again` below) */
      const waits = (pl.how !== "hero") && (T.isAttack(pl.card) || (used && (swings(pl.card) || pl.from === "ally" || pl.from === "aura")));
      out.push({k: waits ? "attack" : pl.how === "hero" ? "hero" : pl.how === "activate" ? "ability" : "play", seat,
                head: plain(nameOf(pl.card)), card: pl.card, pitched: pitched[seat],
                sub: waits ? (swings(pl.card) ? "swing" : "attack") : kindWords(pl.card, pl.how), used});
    } else if(pl.how === "hero" && !pl.card){
      /* J55c: A HERO ABILITY THAT RESOLVED AT ONCE (Fai's, at instant speed) leaves no layer on the stack to name — the hero
         speaks it, with no card to glimpse */
      out.push({k: "hero", seat, head: String(sideOf(next, seat).name || ""), card: null, pitched: pitched[seat], sub: "hero ability"});
    }
    if(out.length) pitched[seat] = [];
  }
  /* the attack landed in this action without being played in it: the power it lands with, said once more, quietly */
  if(atk && !atkSaid)
    out.push({k: "attack", seat: atk.by, head: nameOf(atk.card), card: seen(atk.card) ? atk.card : null, again: true,
              sub: atkWords(atk), n: atk.total | 0, ga: !!atk.ga, pitched: []});

  if(a.t === "defend"){
    const c = cardAt(next, a.uid);
    if(seen(c)) out.push({k: "block", seat, head: "BLOCKING", sub: nameOf(c), card: c, cards: [c], n: c.defense != null ? c.defense : null});
  }
  /* THE DEFENDER'S LAST PASS OF THE DEFEND STEP, WITH NOTHING DECLARED: "no block" */
  if(a.t === "pass" && prev.step === "defend" && next.step !== "defend" && seat !== prev.turnPlayer && prev.pend){
    const sd = sideOf(next, seat);
    if(!(sd.blockH || []).length && !(sd.blockG || []).length && !(prev.pend.target && prev.pend.target.kind && prev.pend.target.kind !== "hero"))
      out.push({k: "noblock", seat, head: "NO BLOCK", sub: "", card: null});
  }
  if(a.t === "arsenal" && a.uid != null){
    const c = sideOf(next, seat).arsenal;
    out.push({k: "arsenal", seat, head: "ARSENAL", sub: seen(c) ? nameOf(c) : "a card, face down", card: seen(c) ? c : null});
  }
  /* what a seat pitched with no play of its own to carry it (a "pay or" prompt, a cost settled later) */
  [0, 1].forEach(i => { if(pitched[i].length) out.push({k: "pitch", seat: i, head: "PITCH", sub: pitched[i].map(nameOf).join(", "), card: null, pitched: pitched[i]}); });

  /* WHAT THE CARDS DID: every effect, said (v7.34, ALPHA M2) — after the play that caused it, before the damage it adds up to */
  const fx = effectLines(prev, next, viewer, seen, seat);
  for(const l of fx) out.push(l);
  /* J55c (v8.05): A LAYER RESOLVED WITH NOTHING IN THE EFFECT VOICE — the one non-attack card that left the stack in this action
     (CR 5.3.1: "if the stack is not empty and all players pass in succession, the top layer of the stack resolves") is said resolving, with the grant it left behind ("Next attack +4"), the engine's
     own sentence; it rode a silent pass before */
  const outcomes = () => newShared(prev, next, viewer).map(outcomeOf).filter(Boolean);
  const gone = resolvedLayer(prev, next);
  if(gone && seen(gone.card) && !fx.some(l => l.head === plain(nameOf(gone.card))) && !(atk && String(atk.card.uid) === String(gone.card.uid))){
    const did = outcomes();
    /* "resolves" only when the step said nothing else: beside "Fault Line is set face up in the arsenal", Bravo's own "resolves" was a second notice with nothing in it (v9.15) */
    /* nor when the card has just ASKED something (Ice Bolt's damage waits on the barrier, Winter's Bite on "pay or discard"): what came of it is said by the answer (v9.17) */
    if(did.length || !fx.length && !(next.prompt && !prev.prompt)) out.push({k: "effect", seat: gone.seat != null ? gone.seat : seat, head: plain(nameOf(gone.card)), card: gone.card,
              sub: did.length ? did.join(" · ") : "resolves", lines: did.length ? did : ["resolves"]});
  }
  /* …AND THE SAME FOR A CARD THAT RESOLVED AS IT WAS PLAYED, when nobody could answer it: no layer was ever seen, so what came
     of it was said by no one. Only with something to say: the play itself was just announced */
  const at1 = gone ? null : out.find(l => l.k === "play" && l.card && !fx.some(f => f.head === l.head)
    && !(next.stack || []).some(l2 => l2 && l2.card && String(l2.card.uid) === String(l.card.uid)));
  const did1 = at1 ? outcomes() : [];
  if(did1.length) out.push({k: "effect", seat: at1.seat, head: at1.head, card: at1.card, sub: did1.join(" · "), lines: did1});
  /* A LINK RESOLVED: hit, or turned away */
  const pc = prev.chain || [], nc = next.chain || [];
  if(nc.length > pc.length){
    const L = nc[nc.length - 1];
    if(L && L.kind === "atk"){
      if((L.dmg | 0) > 0) out.push({k: "hit", seat: L.by, head: "HIT", sub: plain(L.n), n: L.dmg | 0, card: null});
      else out.push({k: "blocked", seat: 1 - (L.by | 0), head: L.out === "prevented" ? "PREVENTED" : "BLOCKED", sub: plain(L.n), n: 0, card: null});
    }
  }
  /* LIFE: said by whoever's life it is (the pad writes it, see marks) */
  for(const m of marks(step)) out.push({k: "life", seat: m.seat, head: (m.delta > 0 ? "+" : "") + m.delta, sub: m.source || "", n: m.delta, total: m.total, card: null});

  /* J55c (v8.05): THE COMBAT CHAIN CLOSES (CR 7.7.1, "the combat chain closes and combat ends") — its cards go to the graveyard; the table's most common silence (tools/silence.js) */
  if((prev.chain || []).length && !(next.chain || []).length && !(next.over && !prev.over))
    out.push({k: "close", seat: prev.turnPlayer != null ? prev.turnPlayer : seat, head: "CHAIN CLOSED", sub: "", card: null});
  if((next.turn | 0) !== (prev.turn | 0) && next.turnPlayer != null)
    out.push({k: "turn", seat: next.turnPlayer, head: "TURN " + (next.turn | 0), sub: "", card: null, n: next.turn | 0});
  if(next.over && !prev.over)
    out.push({k: "over", seat: next.over.winner, head: "GAME", sub: next.over.how || "", card: null});
  /* what is said is said in words: no card symbol reaches a banner or the log (J112) */
  out.forEach(l => { if(typeof l.head === "string") l.head = symWords(l.head); if(typeof l.sub === "string") l.sub = symWords(l.sub); });
  return out;
}

/* WHO DEALT IT, in the feed's own words (V6): "Runechant: 1 arcane damage", "Boom Grenade: 4 damage", "Overblast resolves for 3 damage". A layer
   that left the stack in the same step is not evidence: an attack becoming the active link took the blame for the Runechants its play set off
   ("SCAR FOR A SCAR −2"), and arcane damage paid for in the same action had no name at all. -> the name, two joined by +, null where the
   lines do not account for the loss, undefined where no line speaks of damage. Both seats read the same public lines. */
const DEALT = /^(.+): (\d+) (?:[a-z]+ )?damage\b/, LANDED = /^(.+?) resolves for (\d+) damage\b/;
function dealtBy(prev, next, seat, n, dead){
  const got = new Map(); let sum = 0;
  for(const t of newShared(prev, next, seat)){
    const m = DEALT.exec(t) || LANDED.exec(t); if(!m || !(m[2] | 0)) continue;
    const k = plain(m[1]); got.set(k, (got.get(k) || 0) + (m[2] | 0)); sum += m[2] | 0;
  }
  if(!got.size) return undefined;
  const o = 1 - seat, foe = (sideOf(prev, o).hp | 0) - (sideOf(next, o).hp | 0);
  if(foe > 0 && !(sum === n && got.size === 1)) return null;   /* both heroes lost life: the lines do not say whose is whose */
  if(got.size === 1) return [...got.keys()][0];
  return sum === n || dead ? [...got.keys()].slice(0, 2).join(" + ") : null;
}

/* WHAT GOES ON THE PAD (TRP 5.8): each change to a hero's life, the total it
   leaves, and the source when the engine says it — the link that dealt it, or
   the one layer that resolved in this action. Nothing else is ever written. */
function marks(step){
  const {action: a, prev, next, seat} = step || {};
  if(!prev || !next || !prev.sides || !next.sides) return [];
  const out = [];
  const pc = prev.chain || [], nc = next.chain || [];
  const link = nc.length > pc.length ? nc[nc.length - 1] : null;
  const nk = new Set((next.stack || []).map(l => l && l.card && String(l.card.uid)));
  const gone = (prev.stack || []).filter(l => l && l.card && !nk.has(String(l.card.uid)));
  for(const i of [0, 1]){
    const before = sideOf(prev, i).hp, after = sideOf(next, i).hp;
    if(before == null || after == null || before === after) continue;
    const delta = after - before;
    const dealt = delta < 0 ? dealtBy(prev, next, i, -delta, after <= 0) : undefined;
    let source = null;
    if(dealt) source = dealt;
    else if(delta < 0 && link && link.by !== i && (link.dmg | 0) === -delta) source = plain(link.n);
    else if(delta < 0 && next.pend && next.pend.by !== i && next.pend.dealt != null && !(prev.pend && prev.pend.dealt != null)
            && (next.pend.dealt | 0) === -delta) source = plain(next.pend.name || nameOf(next.pend.card));
    else if(dealt === undefined && gone.length === 1) source = plain(nameOf(gone[0].card));
    else if(delta > 0 && a && (a.t === "defend" || a.t === "play") && seat === i){
      const c = cardAt(next, a.uid); if(c) source = plain(nameOf(c));
    }
    out.push({seat: i, delta, total: after, source});
  }
  return out;
}

/* the words a voice says for a line (Web Speech, optional): the headline and its small words */
const spoken = l => !l ? "" : [l.head, l.sub].filter(Boolean).join(", ").replace(/\bHIT\b/, "hit").toLowerCase();

return {say, newShared, symWords, marks, spoken, cardAt, playedBy, quietLine, effectVoice, eventVoice, EVENTS, QUIET};
});
