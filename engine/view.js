/* ============================================================
   Dawnblade engine — view.js (HIDDEN HANDS H1, HIDDEN-HANDS.md §4.1)

   `view(state, seat)` is the game as ONE SEAT may know it, and
   `determinize(view, k)` deals that knowledge back out as one playable guess.
   ON THE PAGE because sparring.js calls it: Sharp's lookahead root IS
   `determinize(view(g, seat), k)` (sparring.js `laMask`), one body, so the
   search can never see more than the view does.

   CR 3.0.4a: "The arms, banished, chest, combat chain, graveyard, head, hero,
   legs, permanent, pitch, stack, and weapon zones are public zones."
   CR 3.0.4b: "The arsenal, deck, and hand zones are private zones."
   CR 3.0.4c: "A public zone may contain a private object, if the object is
   made private while in that zone, or if the object is moved into that zone
   as a private object." (intimidate's face-down banish, CR 8.5.10; a
   face-down equipment piece.)
   CR 3.0.4d covers the reverse, a PUBLIC object in a private zone: judge.js
   keeps a declared defender (`blockH`), a card picked to pitch (`paySel`) and
   the card being played (`pending`) in the hand after they went public, and
   the view shows them.

   WHAT IS HIDDEN, for seat S (opponent O):
     O.hand              placeholders, count kept (minus the public cards above)
     O.arsenal           a placeholder unless `_faceUp`
     O.intimidated       placeholders (S sees its own: RULING 2026-11-07)
     O face-down gear    placeholders
     O.soul              shown: the soul is public (RULING 2026-11-07)
     BOTH decks          order hidden, count kept. S's own deck is shown as its
                         COMPOSITION: real cards in canonical order, the range
                         flagged `_unordered` (a seat knows its decklist minus
                         every card it has seen, never the order). O's deck is
                         placeholders; O.unseen is the canonically sorted
                         multiset of every real card behind O's placeholders
                         (decklist minus public cards: public by format),
                         except face-down gear, whose multiset is
                         O.unseenGear (the loadout minus its face-up pieces):
                         equipment is never dealt into a hand or a deck.
     game.rng            a constant: the seed IS every future draw.
   KNOWN SLOTS stay face-up to both (game.js KNOWN_MARKS; judge.clearKnown
   drops a stale one): the bottom block put there from the pitch zone at the
   end phase (`_kb`); the top block a public reveal, a clash or Brain Freeze's
   hand-to-top left there (`_kt`); a card a reveal showed in a hand, or a known
   top card drawn (`_kh`), until the hand changes in private.

   A placeholder has no text and a POSITIONAL uid (`?<owner><zone><i>`); in a
   carrier field it is `?<owner>x`. A real uid is the card's index in the PUBLIC
   decklist (build.js counts uids in list order), so a kept uid names the card.

   CARRIERS is the census of every game field outside the zones that holds a
   card object or a card's name, with its visibility rule.
   test/view.test.js fails when self-play finds a carrier not listed here.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./rng.js"));
  else root.DawnView = factory(root.DawnRNG);
})(typeof self!=="undefined" ? self : this, function(RNG){

/* THE THREE VISIBILITY QUESTIONS (HIDDEN-HANDS.md §7) — DECIDED. Each stays
   one named switch, so the view reads it in one place.
   RULING (user, 2026-11-07), asked and answered verbatim:
   SOUL_PUBLIC            "Is the soul public?" — "Yes". Both seats see the
                          cards in a hero's soul (charge, Boltyn).
   OWNER_SEES_INTIMIDATED "May an owner look at their own face-down
                          intimidated card?" — "Yes". The owner's view shows
                          its own intimidated cards; the opponent's does not.
   PITCH_ORDER_PUBLIC     "Is the order of pitched cards on the deck bottom
                          known to the opponent?" — "No". The known bottom
                          block is a set (canonical order) to the opponent;
                          its owner knows the order. */
const SWITCHES = {SOUL_PUBLIC: true, OWNER_SEES_INTIMIDATED: true, PITCH_ORDER_PUBLIC: false};

/* THE CARRIER CENSUS. Key: a game field, or `sides.<field>` for a per-side
   field outside the zones. Rule:
     public     what it holds is public (a played, paid-for, resolving or
                chained card). Its cards count as PUBLIC: one still sitting in
                the hand is shown there.
     addressed  a sheet addressed to `side`: its cards are public to that seat
                (the card showed them) and swept for the other.
     revealed   a reveal both seats saw, unless `_to` names the one seat that
                LOOKED (Compass of Sunken Depths): then the other seat sees null.
                Swept too: the table never clears it, and a stale one whose
                card has since been drawn must not tie that card to a slot.
     sweep      may copy a hidden card: every hidden card in it becomes a
                carrier placeholder.
     names      holds card NAMES only, of played or public cards (the feed-leak
                and name drills check it).
   Every rule but `names` is swept too, as defence. */
const CARRIERS = {
  pending: "public", pend: "public", chainCards: "public", featured: "public", stack: "public",
  _actTarget: "public",
  /* `builds` is swept (HIDDEN HANDS H2, found by the loopback drill): a
     build keeps construction inputs (Fai's `startGrave`, a COPY of a dealt card, is no longer kept: judge.newMatch). Was: a
     dealt card that can come back to a hand (Phoenix Flame), naming it. Only
     judge.newMatch reads those inputs, so the sweep moves no rule. */
  builds: "sweep",
  prompt: "addressed",
  promptQ: "sweep", _discWay: "sweep", _costWay: "sweep", _tookWay: "sweep",
  revealed: "revealed",
  chain: "names", chainHist: "names",
  "sides.name": "names", "sides.hero": "names", "sides.hist": "names", "sides.wardNext": "names",
  "sides.hitNext": "names", "sides.buffQ": "names", "sides.gaNextQ": "names"   /* J37: a granted rider names its public source */
};
/* The zones the view itself rules on (not carriers). */
const ZONES = ["deck", "hand", "arsenal", "pitch", "grave", "banish", "soul", "board", "gear", "intimidated"];

const ZONE = {hand: "h", deck: "d", arsenal: "a", intimidated: "i", gear: "g", soul: "s"};
const blank = uid => ({uid, name: "(hidden)", hidden: true,
  q: 1, pitch: 0, cost: 0, power: 0, def: 0, ty: [], kw: [], gkw: [], tx: "", tt: ""});
const ph = (owner, zone, i) => blank("?" + owner + ZONE[zone] + i);
const phCarrier = owner => blank("?" + owner + "x");
const RNG_HIDDEN = {seed: 0, s: 0, n: 0, hidden: true};
const isPh = c => !!(c && c.hidden === true && /^\?/.test(String(c.uid)));

/* Canonical order: name, then pitch, then uid. Never where a card sat. */
const num = (c, k) => (c && c[k] != null) ? c[k] : 0;
const canon = (a, b) => String(a.name) < String(b.name) ? -1 : String(a.name) > String(b.name) ? 1
  : num(a, "pitch") - num(b, "pitch") || (String(a.uid) < String(b.uid) ? -1 : String(a.uid) > String(b.uid) ? 1 : 0);

const uidsIn = (v, out, d) => { if(v == null || typeof v !== "object" || (d || 0) > 6) return out;
  if(Array.isArray(v)){ v.forEach(x => uidsIn(x, out, (d || 0) + 1)); return out; }
  if(v.uid != null) out.add(String(v.uid));
  /* a face-down piece being turned face-up as a cost (effects.js, Cloaked) */
  if(v._flipGear != null) out.add(String(v._flipGear));
  for(const k of Object.keys(v)) if(k !== "uid") uidsIn(v[k], out, (d || 0) + 1);
  return out; };

/* Cards that went public while sitting in a private zone (CR 3.0.4d). */
function publicUids(g, seat){
  const s = new Set();
  for(const k of Object.keys(CARRIERS)) if(CARRIERS[k] === "public") uidsIn(g[k], s);
  if(g.prompt && g.prompt.side === seat) uidsIn(g.prompt, s);
  for(const sd of g.sides) for(const u of [...(sd.blockH || []), ...(sd.paySel || [])]) s.add(String(u));
  return s;
}
/* The reveal standing for `seat`, or null. */
const revealFor = (g, seat) => {
  const r = g.revealed;
  return r && (r._to == null || r._to === seat) ? r : null;
};
/* The leading block of cards both players saw on top (never reaching into the known bottom). */
const knownTop = (deck, kb) => { let k = 0; while(k < deck.length - (kb || 0) && deck[k] && deck[k]._kt) k++; return k; };
/* The trailing block of cards put on the bottom from the pitch zone. */
const knownBottom = deck => { let k = 0; for(let i = deck.length - 1; i >= 0 && deck[i] && deck[i]._kb; i--) k++; return k; };

/* Per owner: which slots are hidden from `seat`. Deck slots are listed for
   both owners (nobody knows an order; CR 4.1.8b, a starting deck is private); `identity` is false for the seat's own
   deck (it knows the composition). */
/* PUBLIC AND PRIVATE (P5f): a seat sees its own private cards (hand, arsenal, soul) but not its own deck's order; a
   foe's private cards are slots.
   CR 3.0.3 (verbatim): "An object can have one of two possible states of visibility: public, or private. A public
      object is an object where information about the properties of the object is currently available to all players.
      A private object is an object where the information about the properties of that object is not currently
      available to all players."
   CR 3.0.3a (verbatim): "A player may look at any private object they own, or is in a zone that they own, unless the
      object is in the deck zone." */
/* NOT EVEN ITS OWNER LOOKS INTO A DECK (P5f2): the seat knows what its deck holds (its list, less what it has seen)
   but not where; the order is the hidden part.
   CR 3.7.4 (verbatim): "A player cannot look at objects in their own deck zone unless specified by a rule or effect." */
function slots(g, seat){
  const pub = publicUids(g, seat);
  return g.sides.map((sd, owner) => {
    const deck = sd.deck || [], kb = knownBottom(deck);
    /* A KNOWN TOP (`_kt`, game.js KNOWN_MARKS): the unbroken block at the very
       top that both players saw there. `revealed` cannot say it (the table
       never clears it); the mark can, because judge.clearKnown drops it the
       moment it goes stale and a private reorder (opt) drops it at once. */
    const top = knownTop(deck, kb);
    const out = {deck: [], kb, top, hand: [], arsenal: [], intimidated: [], gear: [], soul: []};
    /* A LOOK INTO THIS (OPPONENT'S) DECK BY `seat` (S-item, Scout the
       Periphery's "target hero's deck"): the looker knows the top card while
       it is still the top card. `_from` is stamped only on such a look, and
       judge.clearKnown drops the look the moment that deck changes other than
       by cards put under it — so a shuffle never leaves a stale known top. */
    const lk = revealFor(g, seat);
    const looked = !!(lk && lk._to === seat && lk._from === owner && owner !== seat
                      && deck[0] && String(deck[0].uid) === String(lk.uid));
    for(let i = top; i < deck.length - kb; i++) if(!(deck[i] && pub.has(String(deck[i].uid))) && !(looked && i === 0)) out.deck.push(i);
    const foe = owner !== seat;
    if(foe){
      /* a card both players saw in this hand (`_kh`: a hand reveal, a fusion
         reveal, a known top drawn) stays face up until the hand changes in private */
      (sd.hand || []).forEach((c, i) => { if(c && !c._kh && !pub.has(String(c.uid))) out.hand.push(i); });
      if(sd.arsenal && !sd.arsenal._faceUp && !pub.has(String(sd.arsenal.uid))) out.arsenal.push(0);
      (sd.gear || []).forEach((c, i) => { if(c && c._faceDown && !pub.has(String(c.uid))) out.gear.push(i); });
      if(!SWITCHES.SOUL_PUBLIC) (sd.soul || []).forEach((c, i) => { if(c && !pub.has(String(c.uid))) out.soul.push(i); });
    }
    if(foe || !SWITCHES.OWNER_SEES_INTIMIDATED) (sd.intimidated || []).forEach((c, i) => { if(c && !pub.has(String(c.uid))) out.intimidated.push(i); });
    return out;
  });
}
const zoneArr = (sd, z) => z === "arsenal" ? [sd.arsenal] : (sd[z] || []);

/* uid -> {owner, zone, i, card} for every card whose identity `seat` may not
   tie to its slot. The seat's own deck is not listed: it knows the cards. */
function hiddenFrom(g, seat, sl){
  const out = new Map();
  (sl || slots(g, seat)).forEach((h, owner) => {
    const sd = g.sides[owner];
    for(const z of ["hand", "deck", "arsenal", "intimidated", "gear", "soul"]){
      if(z === "deck" && owner === seat) continue;
      const arr = zoneArr(sd, z);
      for(const i of h[z]) if(arr[i] && arr[i].uid != null) out.set(String(arr[i].uid), {owner, zone: z, i, card: arr[i]});
    }
  });
  return out;
}

/* Replace every hidden card inside `v` by a carrier placeholder. Returns `v`
   itself when nothing inside changed. */
function sweep(v, hid, d){
  if(v == null || typeof v !== "object" || (d || 0) > 8) return v;
  if(Array.isArray(v)){ let ch = false; const o = v.map(x => { const y = sweep(x, hid, (d || 0) + 1); if(y !== x) ch = true; return y; }); return ch ? o : v; }
  if(v.uid != null && hid.has(String(v.uid))) return phCarrier(hid.get(String(v.uid)).owner);
  let o = null;
  for(const k of Object.keys(v)){ const y = sweep(v[k], hid, (d || 0) + 1); if(y !== v[k]){ o = o || {...v}; o[k] = y; } }
  return o || v;
}

/* UID-KEYED MAPS (v6.25). `weaponUsed`, `counters` and `hist.wpnHits` are keyed by a card's uid,
   and `weaponUsed` also by a prefixed one (`ct`/`ally`/`aura`/`gp` + uid). A key
   NAMES the card, so a key whose card is hidden from this seat is dropped: the
   once-per-turn mark on a card everyone can see in the arena stays public, the
   same mark on a card that went back to a hand (or is face-down) does not. The
   table's own state keeps the key (it is a per-turn allowance the rules read),
   so no rule moves. Returns `m` itself when nothing was dropped. */
const KEYED = ["weaponUsed", "counters"];
/* the census of per-side maps whose KEYS name a card (test/view.test.js fails on one not listed) */
const KEYED_MAPS = ["sides.weaponUsed", "sides.counters", "sides.hist.wpnHits"];
const KEY_PREFIX = /^(?:ct|ally|aura|gp)/;
function redactKeyed(m, hid){
  if(!m || typeof m !== "object" || !hid.size) return m;
  let out = null;
  for(const k of Object.keys(m)) if(hid.has(k) || hid.has(k.replace(KEY_PREFIX, ""))){ out = out || {...m}; delete out[k]; }
  return out || m;
}

function view(g, seat){
  if(!g || !g.sides) return g;
  if(g.viewSeat === seat) return g;   /* a view of a view is the view */
  return mask(g, seat, false);
}

/* RE-VIEW A LEAN STATE (M13 S2g, HIDDEN-HANDS.md §8 item 9). A lean seat holds its own side whole and the foe's
   hidden cards as placeholders, and runs judge.reduce on that. The reducer cannot forget: a card both players saw
   (`_kh` in a hand, a `_kt` top) stays face up in the lean state after clearKnown drops its mark, where view.js
   would hide it. `reView` re-masks the lean state as the referee's view would: a REAL card in a slot now hidden
   becomes a placeholder and joins `unseen`; a placeholder already there keeps standing for its card (it is
   renamed to its slot and never pushed into `unseen` — its card is already in that multiset). The seat's own
   side and the joint rng stay as the lean state held them. A full (non-lean) state is simply viewed. */
function reView(L, seat){
  if(!L || !L.sides) return L;
  if(L.viewSeat == null) return view(L, seat);
  return mask(L, seat, true);
}

/* A SEAT'S OWN LEAN COPY of a full state (M13 S3c): the seat's view, its own side WHOLE (its hand, deck order and
   private shuffle are its own to know), the joint rng kept, `lean: true`. What a two-phone room's phone steps
   (net.js `createLeanSession`); tools/lean-carry.js and test/leannet.test.js build their copies here too. */
function leanCopy(g, seat){
  const v = view(g, seat), sides = v.sides.slice();
  sides[seat] = g.sides[seat];
  return {...v, sides, rng: g.rng, lean: true};
}

function mask(g, seat, lean){
  const sl = slots(g, seat), hid = hiddenFrom(g, seat, sl);
  const sides = g.sides.map((sd, owner) => {
    if(lean && owner === seat) return sd;
    const h = sl[owner], o = {...sd}, deck = sd.deck || [], foe = owner !== seat;
    if(foe && sd.shuf) o.shuf = RNG_HIDDEN;   /* the owner's private shuffle stream (M13 S3c) */
    for(const f of KEYED){ const m = redactKeyed(sd[f], hid); if(m !== sd[f]) o[f] = m; }
    if(sd.hist && sd.hist.wpnHits){ const m = redactKeyed(sd.hist.wpnHits, hid); if(m !== sd.hist.wpnHits) o.hist = {...sd.hist, wpnHits: m}; }
    const unseen = lean ? (sd.unseen || []).slice() : [], unseenGear = lean ? (sd.unseenGear || []).slice() : [];
    const a = h.top, b = deck.length - h.kb;
    const mid = deck.slice(a, b);
    let block = deck.slice(b);
    if(foe && !SWITCHES.PITCH_ORDER_PUBLIC) block = block.slice().sort(canon);
    /* the pitch zone's ORDER is the order it will go under the deck (judge's `pitchOrder`, CR 4.4.3c "hidden information"):
       the other seat sees which cards are there, never the order their owner set */
    if(foe && !SWITCHES.PITCH_ORDER_PUBLIC && (sd.pitch || []).length > 1) o.pitch = sd.pitch.slice().sort(canon);
    const dh = new Set(h.deck);
    o.deck = deck.slice(0, a).concat(foe ? mid.map((c, j) => dh.has(a + j) ? ph(owner, "deck", a + j) : c) : mid.slice().sort(canon), block);
    o._unordered = [a, b];
    if(foe) unseen.push(...mid.filter((c, j) => dh.has(a + j) && !isPh(c)));
    const hide = (z, hidIdx) => {
      if(!hidIdx.length) return;
      const set = new Set(hidIdx);
      o[z] = (sd[z] || []).map((c, i) => { if(!set.has(i)) return c; if(!isPh(c)) (z === "gear" ? unseenGear : unseen).push(c); return z === "gear" ? {...ph(owner, z, i), _faceDown: true} : ph(owner, z, i); });
    };
    hide("hand", h.hand); hide("intimidated", h.intimidated); hide("gear", h.gear); hide("soul", h.soul);
    if(h.arsenal.length){
      /* `_frozenBy` is PUBLIC (the freeze was played face up): the placeholder
         keeps it, the unseen copy drops it (it marks the slot, not a card) */
      const fz = sd.arsenal._frozenBy, bare = {...sd.arsenal}; delete bare._frozenBy;
      if(!isPh(sd.arsenal)) unseen.push(fz != null ? bare : sd.arsenal);
      o.arsenal = fz != null ? {...ph(owner, "arsenal", 0), _frozenBy: fz} : ph(owner, "arsenal", 0);
    }
    o.unseen = unseen.sort(canon);
    o.unseenGear = unseenGear.sort(canon);
    return o;
  });
  const out = {...g, sides, rng: lean ? g.rng : RNG_HIDDEN, viewSeat: seat};
  for(const k of Object.keys(CARRIERS)){
    if(k.indexOf(".") >= 0 || g[k] == null) continue;
    const rule = CARRIERS[k];
    if(rule === "names") continue;
    if(rule === "revealed"){ out.revealed = sweep(revealFor(g, seat), hid); continue; }
    out[k] = sweep(g[k], hid);
  }
  /* A PENDING'S CANDIDATE LISTS (`uids`, `picked`: a charge, a discard cost, an ability's targets) hold bare uids,
     and a real uid names its card (the decklist index): for the seat the pending is not addressed to, a hidden one
     becomes the carrier placeholder uid (`?<owner>x`, as the referee's seatView does since v6.25) — not its slot's,
     which would say WHICH hand slots qualify (THE SCRAMBLE). M13 S2, lean spike; judge.unreveal names it again. */
  /* A VEILED OFFER (judge.js `maybeFuse`): the seat it is not addressed to holds no candidate list at all */
  if(out.pending && out.pending.veiled && out.pending.seat !== seat && out.pending.uids != null) out.pending = {...out.pending, uids: null};
  if(out.pending && out.pending.seat !== seat){
    let pd = null;
    /* `picked` IS NOT MASKED (M13 S3, v7.76): its uids are the actor's own sent answers (the wire carries them), and
       since build.js numbers a deck AFTER its private shuffle a uid names no card. The lean carry drill with private
       seeds parted on it (boltyn's multi-charge: the observer's copy held the sent uid, the view a carrier). */
    for(const f of ["uids"]){
      const l = out.pending[f];
      if(!Array.isArray(l) || !l.some(u => u != null && typeof u !== "object" && hid.has(String(u)))) continue;
      pd = pd || {...out.pending};
      pd[f] = l.map(u => { const r = u != null && typeof u !== "object" ? hid.get(String(u)) : null; return r ? phCarrier(r.owner).uid : u; });
    }
    if(pd) out.pending = pd;
  }
  /* A VEILED SEARCH (prompts.js `promptVeiled`) shows the other seat only THAT its owner is searching. */
  if(out.prompt && out.prompt.veiled && out.prompt.side !== seat) out.prompt = veilPrompt(out.prompt);
  /* A PAY OR SOAK SHEET'S REACH is the foe's hand pitch summed (prompts.js
     `ownerReach`): withheld from the seat it is not addressed to while that
     hand holds a card this seat cannot see. */
  /* AN X-COST'S BOUND (judge.js `xval`, Ice Eternal's XX) is the same reach, divided: withheld alike (the lean
     carry drill, iyslander v blaze: the foe's copy cannot compute it, and the referee's view had shown it). */
  if(out.pending && out.pending.kind === "xval" && out.pending.max != null && out.pending.seat !== seat
     && ((sides[out.pending.seat] || {}).hand || []).some(isPh)) out.pending = {...out.pending, max: null};
  if(out.prompt && out.prompt.avail != null && out.prompt.side !== seat
     && ((sides[out.prompt.side] || {}).hand || []).some(isPh)) out.prompt = {...out.prompt, avail: null};
  return out;
}

/* A VEILED SHEET AS THE SEAT IT IS NOT ADDRESSED TO SEES IT (M13 S2, handoff 42 item 1): a filtered pick out of
   its owner's hidden zone. The matches, their count and the bounds the count sets (`min`/`max`/`optional`) are
   the owner's hidden cards; the owner's selection indexes them. One body: this view's mask and the lean
   observer's `judge.openPrompt`, so both hold the same sheet. Idempotent. */
const veilPrompt = p => ({...p, cards: null, sel: [], down: [], min: null, max: null, optional: null, veiled: true});

/* The real uids `view(g, seat)` withheld, for leak scans and reveals. */
const hiddenUids = (g, seat) => hiddenFrom(g, seat);

/* REVEAL: put the real card back into a view at its placeholder's slot (the
   unit a commit would carry: {owner, zone, i, card}). */
function reveal(v, r){
  const sides = v.sides.slice(), sd = {...sides[r.owner]};
  if(r.zone === "arsenal") sd.arsenal = sd.arsenal && sd.arsenal._frozenBy != null ? {...r.card, _frozenBy: sd.arsenal._frozenBy} : r.card;
  else { const arr = (sd[r.zone] || []).slice(); arr[r.i] = r.card; sd[r.zone] = arr; }
  for(const k of ["unseen", "unseenGear"]) if(sd[k]){ const j = sd[k].findIndex(c => c && String(c.uid) === String(r.card.uid));
    if(j >= 0) sd[k] = sd[k].slice(0, j).concat(sd[k].slice(j + 1)); }
  sides[r.owner] = sd;
  return {...v, sides};
}

/* THE REVEAL MESSAGE (M13 S2e, P5). A step can turn a hidden card public in
   mid-resolution (a clash, a boost's banish, a deck-top banish, a card
   discarded or played out of a hand): the other seat's lean state holds only
   its placeholder and cannot step through it. The cards' owner sends them with
   the action (`rv`, judge.js `reveals`): every card some seat could not see
   BEFORE the step and can see AFTER it, at its slot as it was (the unit
   `reveal` puts back). A card only its owner sees after the step (a draw)
   is not in it, and neither is one that left the game unseen: `rv` tells a
   seat nothing the step itself does not show it. */
function liveUids(g){
  const out = new Set(), walk = (v, d) => {
    if(v == null || typeof v !== "object" || d > 8) return;
    if(Array.isArray(v)){ for(const x of v) walk(x, d + 1); return; }
    if(v.uid != null && !isPh(v)) out.add(String(v.uid));
    for(const k of Object.keys(v)) if(k !== "log" && k !== "feed") walk(v[k], d + 1);
  };
  walk(g, 0);
  return out;
}
/* `owner` (optional, M13 S2e part 2): only that seat's own cards, as its foe could not see them: what the
   owner computes on its LEAN state (its own side whole) and sends itself ("each owner its own cards"). */
function revealsOf(before, after, owner){
  const out = [], seen = new Set();
  let live = null;
  for(const v of owner == null ? [0, 1] : [1 - owner]){
    const was = hiddenFrom(before, v), now = hiddenFrom(after, v);
    for(const [u, r] of was){
      if(r.owner === v || (owner != null && r.owner !== owner) || isPh(r.card) || now.has(u) || seen.has(u)) continue;
      live = live || liveUids(after);
      if(!live.has(u)) continue;
      seen.add(u); out.push({owner: r.owner, zone: r.zone, i: r.i, card: r.card});
    }
    /* THE KNOWN BOTTOM'S ORDER (M13 S2, the lean spike's blaze g2 t27): a foe's pitched-to-the-bottom block is
       shown by its SET, never its order (PITCH_ORDER_PUBLIC off, `mask` sorts it), so its cards are not hidden
       and the loop above never names them. A card that leaves the block and lands where `v` sees it (drawn, then
       discarded at random: the deck held nothing else) is a reveal of WHICH slot it held — without it the other
       seat's lean deck takes its sorted guess. A card that leaves it for a hidden place is not named: clearKnown
       breaks the whole block (its set would name the card). */
    if(SWITCHES.PITCH_ORDER_PUBLIC) continue;
    for(const o of [0, 1]){
      if(o === v || (owner != null && o !== owner)) continue;
      const deck = (before.sides[o] || {}).deck || [], kb = knownBottom(deck);
      if(kb < 2) continue;
      const ad = (after.sides[o] || {}).deck || [], akb = knownBottom(ad);
      const stays = new Set(ad.slice(ad.length - akb).map(c => c && String(c.uid)));
      /* LEFT THE BLOCK AND CAME BACK in one step (lean carry s3c g2, viserai v kayo: Bare Fangs drew the block's top,
         discarded it at random, and Reincarnate put itself under the deck): it "stays", but a public trace outside
         the deck (`_discWay`) named it, and with it the slot it held */
      let named = null;
      for(let i = deck.length - kb; i < deck.length; i++){
        const c = deck[i], u = c && String(c.uid);
        if(!c || isPh(c) || seen.has(u) || now.has(u)) continue;
        if(stays.has(u)){
          if(!named){ const sides = after.sides.slice(); sides[o] = {...sides[o], deck: []}; named = liveUids({...after, sides}); }
          if(!named.has(u)) continue;
        }
        live = live || liveUids(after);
        if(!live.has(u)) continue;
        seen.add(u); out.push({owner: o, zone: "deck", i, card: c});
      }
    }
  }
  return out;
}

/* LEVEL and COMMON (M13 S3c, the lean two-phone session's canary). `level` strips what is not information from a
   lean state (the feed, a placeholder's positional uid: each copy names its placeholders by slot); `common(L)` is
   what BOTH seats' lean copies agree on: each side as its foe knows it (`reView` toward the other seat), with every
   hidden zone cut to its size. A private look one seat holds (Azalea's view of the foe's top, measured) is in one
   copy only, so it is dropped with the zone. lean-carry measured it equal on both copies through 20 private-seed
   games (8,667 steps); the S4 replay is the whole audit. */
const LEVEL_SKIP = new Set(["log", "feed", "inspect", "boostOn", "_unmapped", "img", "dbImg", "prs", "still", "viewSeat", "unseen", "unseenGear", "_unordered"]);
function level(v, d){
  d = d || 0;
  if(v == null || typeof v !== "object" || d > 12) return v;
  if(isPh(v)) return (v._faceDown ? "?FD" : "?") + (v._frozenBy != null ? "F" + v._frozenBy : "");
  if(Array.isArray(v)) return v.map(x => level(x, d + 1));
  const o = {}; for(const k of Object.keys(v)) if(!LEVEL_SKIP.has(k)) o[k] = level(v[k], d + 1); return o;
}
const COMMON_HIDDEN = ["hand", "deck", "arsenal", "intimidated", "soul"];
function common(L){
  if(!L || !L.sides || L.viewSeat == null) return null;
  const v = level(reView(L, 1 - L.viewSeat), 0);
  v.sides = v.sides.map(sd => { const o = {...sd};
    for(const z of COMMON_HIDDEN) if(Array.isArray(o[z])) o[z] = o[z].length; else if(o[z] && typeof o[z] === "object") o[z] = 1;
    return o; });
  return v;
}

/* ONE GUESS AT THE HIDDEN CARDS, as a playable state: Sharp's lookahead root
   (sparring.js `laMask`). The opponent's hand, face-down arsenal and deck are
   pooled with the cards behind its placeholders, sorted canonically, and
   dealt back from a stream seeded by public facts only; the seat's own deck
   is reshuffled the same way; the game gets its own rng. Any other placeholder
   (intimidated, a hidden soul) is dealt from what is left; face-down gear
   from `unseenGear`.
   With none of those, this is v5.37's `laMask` deal byte for byte. */
/* WHAT BOTH PLAYERS SEE STAYS WHERE IT IS (J479, Gemini, v9.72). `judge.js` keeps a declared defender in the hand (the header above), and the view shows it; the deal
   then shuffled it back with the hidden cards. So in the reaction step the foe's wall was gone from Sharp's root in 9 of 10 states, and a pass "won". MEASURED (v9.72, Sharp in both seats, 604 games, one decision changed at a time): 31 differ once a wall is up, and it wins that turn on 21 where it won on 10; no game went from won to lost. A real card in the
   foe's hand is one this seat has seen (a blocker, a card pitched or being played, `_kh`): it keeps its slot, and only the placeholders are dealt. `redeal` = as before. */
function determinize(v, k, salt, redeal){
  const seat = v.viewSeat, op = 1 - seat, sides = v.sides.slice();
  const me = sides[seat], o = sides[op];
  const pub = [v.turn, seat, k, salt != null ? salt : (v.feed || []).length, (o.hand || []).length, (o.deck || []).length,
               (me.deck || []).length, (me.hand || []).map(c => c.uid).join(".")].join("|");
  let r = RNG.make("la|" + pub);
  const strip = sd => { const x = {...sd}; delete x.unseen; delete x.unseenGear; delete x._unordered; return x; };
  /* the opponent */
  const hidArs = !!(o.arsenal && !o.arsenal._faceUp);
  const real = c => c && !isPh(c);
  const extra = [];
  for(const z of ["intimidated", "soul"]) (o[z] || []).forEach((c, i) => { if(isPh(c)) extra.push([z, i]); });
  const seen = redeal ? [] : (o.hand || []).filter(real), hide = c => seen.indexOf(c) < 0;
  const pool = (o.hand || []).filter(hide).concat(o.deck || [], hidArs ? [o.arsenal] : []).filter(real)
    .concat(o.unseen || []).sort(canon);
  let sh = RNG.shuffle(r, pool); r = sh.rng;
  const nh = (o.hand || []).filter(hide).length, nd = (o.deck || []).length, na = hidArs ? 1 : 0;
  const so = strip(o);
  let hi = 0; so.hand = (o.hand || []).map(c => hide(c) ? sh.arr[hi++] : c);
  so.arsenal = hidArs ? (o.arsenal._frozenBy != null ? {...sh.arr[nh], _frozenBy: o.arsenal._frozenBy} : sh.arr[nh]) : o.arsenal;
  so.deck = sh.arr.slice(nh + na, nh + na + nd);
  dealExtra(so, o, extra, sh.arr.slice(nh + na + nd));
  /* face-down gear: from its own multiset, in order (one piece per slot in
     every pool loadout, so in practice there is one way) */
  const gearAt = [];
  (o.gear || []).forEach((c, i) => { if(isPh(c)) gearAt.push(["gear", i]); });
  dealExtra(so, o, gearAt, o.unseenGear || []);
  sides[op] = so;
  /* the seat itself */
  const mine = [];
  for(const z of ["intimidated"]) (me[z] || []).forEach((c, i) => { if(isPh(c)) mine.push([z, i]); });
  sh = RNG.shuffle(r, (me.deck || []).concat(me.unseen || []).slice().sort(canon)); r = sh.rng;
  const sm = strip(me), md = (me.deck || []).length;
  sm.deck = sh.arr.slice(0, md);
  dealExtra(sm, me, mine, sh.arr.slice(md));
  sides[seat] = sm;
  const out = {...v, sides, rng: RNG.make("la-game|" + pub), feed: [], log: []};
  delete out.viewSeat;
  return out;
}
function dealExtra(dst, src, at, cards){
  let j = 0;
  for(const [z, i] of at){
    const arr = (dst[z] === src[z] ? (src[z] || []).slice() : dst[z]);
    const c = cards[j++];
    arr[i] = c && z === "gear" ? {...c, _faceDown: true} : c;
    dst[z] = arr;
  }
}

return {level, common, LEVEL_SKIP, view, reView, leanCopy, veilPrompt, hiddenUids, reveal, revealsOf, determinize, canon, isPh, SWITCHES, CARRIERS, ZONES, KEYED_MAPS, RNG_HIDDEN};
});
