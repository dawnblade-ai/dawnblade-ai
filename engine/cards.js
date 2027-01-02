/* ============================================================
   Dawnblade engine — cards.js (pool resolution)
   Deck-entry → database-record resolution, extracted verbatim
   from index.html so Node tools (the pool auditor) see exactly
   the cards the trainer plays with. Unique card = name|pitch.

   mapDbCard/buildMaps mirror the field mapping inside
   useCardDB's load loop (index.html, not extractable as a
   function) — if that loop changes, change these by hand.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./parser.js"));
  else root.DawnCards = factory(root.DawnParser || {norm: s => root.DawnParser.norm(s)});   /* play.html runs this file before the parser: its title wants only a picture's address (V7) */
})(typeof self!=="undefined" ? self : this, function(P){

const {norm} = P;
let CDN = "";
const setCDN = url => { CDN = url || ""; };

const cdnImg = code => code ? (CDN + code + ".webp") : null;
const toNum = v => { const n = parseInt(v,10); return isNaN(n) ? null : n; };

/* ---- THE PRINTING THIS GAME SHOWS (v2.35) ---------------------------
   Every card is printed in many sets, and `_first` is whatever the card
   database happened to list first — arbitrary order, not a choice. That is
   why an Azalea deck was showing GEM, 1HP, PEN and DDD art side by side.

   This is a Silver Age trainer, so a card should wear its Silver Age face.
   Measured over all 503 deck entries: every one but a single card has a
   printing in its OWN hero's Silver Age set (SAZ for Azalea, SDO for
   Dorinthea, …). So the order is:

     1. an explicit code on the deck entry  — an author's deliberate choice
     2. this hero's own Silver Age set      — the default, and it covers 502
     3. any other Silver Age set            — shared cards printed elsewhere
     4. `_first`                            — the honest last resort

   Step 1 is what keeps the Dawnblade on its Marvel printing (MPW156-MV),
   which is the one card that is meant to be Marvel. Step 4 is reached by
   exactly one card in the pool today: Enigma Chimera at pitch 2 has no
   Silver Age printing at all (MON and PSM only), and pretending otherwise
   would be inventing a printing that does not exist. */
/* + SBW (v6.46): Viserai, Between Worlds, the first Usurp the Shadow Throne precon to open. */
const SA_SETS = ["SKA","SIY","SVI","SDA","SBR","SAZ","SDO","SFA","SEN","SAR","SBZ","SBL","SBA","SGB","SLY","SBW","SAT"];
function pickPrinting(card, code, prefer){
  /* AN EXPLICIT CODE ALWAYS WINS, even when the database has no record of
     that printing — the constructed CDN path is then the answer. Returning
     the set preference instead silently overrode the author's choice, which
     put the Dawnblade back on its Silver Age face (SDO002) when the whole
     point of the code is that this one card wears its Marvel printing. */
  if(code) return (card && card.pr[code]) || cdnImg(code);
  if(!card) return null;
  if(prefer && card.prs && card.prs[prefer]) return card.prs[prefer];
  if(card.prs){
    for(const s of SA_SETS) if(card.prs[s]) return card.prs[s];
  }
  return card.pr._first || null;
}
function resolveEntry(db, e, prefer){
  const k = norm(e.name);
  let cands = db.byName[k];
  if(!cands && e.name.includes("//")) cands = db.byName[norm(e.name.split("//")[0])];
  let card = null;
  if(!cands && e.code && db.byCode && db.byCode[e.code]) cands = [db.byCode[e.code]];
  if(cands){
    if(e.p>0) card = cands.find(c=>c.p===e.p) || null;
    if(!card && e.code) card = cands.find(c=>c.pr[e.code]) || null;
    if(!card) card = cands.slice().sort((a,b)=>(a.p??9)-(b.p??9))[0];
  }
  /* The chosen printing is the image. An explicit code that the database
     does not carry still falls back to the constructed CDN path, so a
     hand-written code keeps working even for a printing we have no record
     of — that is how MPW156-MV resolves. */
  const img = pickPrinting(card, e.code, prefer) || cdnImg(e.code) || null;
  const dbImg = card ? (pickPrinting(card, null, prefer) || card.pr._first || null) : null;
  return {
    name:e.name, q:e.q||1, code:e.code,
    /* WHAT THE DATABASE CALLS THIS CARD (v3.33). `name` is the ENTRY's
       name and stays that way — a deck list names its own cards and v2.48
       pins that. But a TOKEN's "entry" is a name captured out of another
       card's rules text, and `classifyClause` works on the lowercased
       clause, so every token the parser mints was reaching the board as
       "seismic surge" / "might" / "frostbite". Twelve token names across a
       dozen cards, and it is the v3.21 shape exactly: a lowercased capture
       riding onto the board and being shown to the player.

       Answered ONCE here rather than by each caller reaching into
       `db.byName`, and it is null when the card did not resolve, so a
       caller must still choose its fallback deliberately. */
    dbName: card ? card.n : null,
    /* AND THE SPLIT-CARD FLAG (v3.34). `resolveEntry` has silently
       narrowed the record TWICE before — `life`, so allies could not be
       attacked, and `ty`, so a defence reaction was playable on its own
       turn — and both were invisible because the card simply became a
       different card, consistently. A split card that arrives without
       `hz` is one whose halves nobody can tell apart. */
    hz: card ? !!card.hz : false,
    /* AND THE X IN ITS COST (v4.72) — opt-in, so no other card changes
       shape. Dropped here, Ice Eternal's XX is free. */
    ...(card && card.cx ? {cx: card.cx} : {}),
    pitch: card&&card.p!=null ? card.p : (e.p||0),
    cost: card?card.c:null, power: card?card.pw:null, def: card?card.d:null,
    /* An ally's LIFE. The database calls it `health` (mapDbCard puts it on
       `hp`) and this resolver used to drop it, so allies had no life at all
       in the trainer and could never be attacked — which made CR 1.4.5's
       mandatory attack-target choice impossible to offer. Heroes read their
       own health via resolveHero; this is what makes an ally a *living
       object* (CR 1.4.5a) and therefore attackable. */
    life: card&&card.hp!=null ? card.hp : null,
    tt: card?card.tt:"",
    /* THE STRUCTURED TYPE ARRAY, carried through beside the display
       string. Dropping it here is what let `tt`'s stray "Action" word
       reach the rules and make Den of the Spider — a Defense Reaction —
       playable on its controller's own turn. Same failure shape as the
       ally `life` note above: the resolver quietly narrowed the record
       and the rules could not see a field the database had all along. */
    ty: card?(card.ty||[]).slice():[],
    kw: card?card.kw:[], gkw: card?(card.gkw||[]):[], tx: card?card.tx:"",
    img, dbImg, resolved: !!card
  };
}
function resolveHero(db, e){
  if(!db || db.status!=="ready") return null;
  const k = norm(e.name);
  let c = (db.byName[k]||[])[0] || null;
  if(!c && e.code && db.byCode) c = db.byCode[e.code] || null;
  if(!c){
    let best=null;
    Object.keys(db.byName).forEach(nm=>{
      if(!nm.includes(k)) return;
      db.byName[nm].forEach(x=>{
        if(!/hero/i.test(x.tt||"")) return;
        if(best==null || (x.hp!=null?x.hp:99) < (best.hp!=null?best.hp:99)) best=x;
      });
    });
    c = best;
  }
  return c;
}

/* --- mirrors of useCardDB's load loop (see header note) --- */
/* A RECORD'S RULES TEXT, PLAIN (S4, v8.66): upstream's `functional_text_plain` where a record carries it, else its
   `functional_text` less the ** marks and blank lines. The pinned pool keeps `functional_text` alone; on every record it
   was pinned with, the two agree exactly (tools/pin-pool.js `slimRecord` refuses a record where they do not). */
function plainText(c){
  return (c && c.functional_text_plain) || String((c && c.functional_text) || "").split("**").join("").replace(/\n\n+/g, "\n");
}
function mapDbCard(c){
  const prints = {}, bySet = {};
  (c.printings||[]).forEach(pr=>{
    const id = pr.id || pr.identifier || pr.set_printing_unique_id || null;
    const url = pr.image_url || pr.image || null;
    if(url){
      if(id) prints[id]=url;
      /* FIRST printing per set wins. A set lists the same card several times
         for foiling and art variations; they share one image_url, so this is
         a stable pick rather than an arbitrary one. */
      if(pr.set_id && !bySet[pr.set_id]) bySet[pr.set_id]=url;
      if(!prints._first) prints._first=url;
    }
  });
  /* A CARD'S PROPERTIES ARE ITS RECORD (P5e): the pinned pool is the database's own text, and each printed number is
     the base value of its property; a blank is no property at all (`toNum` gives null), while a printed 0 is a value.
     Every reader asks these fields of the card itself. Driven in test/cr2a.test.js.
     CR 2.0.1 (verbatim): "A property is an attribute of an object that defines how the object interacts with the
        rules and effects of the game. There are 13 properties an object may have: abilities, color strip, cost,
        defense, intellect, life, name, pitch, power, subtypes, supertypes, text box, and type."
     CR 2.0.2 (verbatim): "The properties of a card or macro are determined by the true text of the card or macro on
        cardvault.fabtcg.com."
     CR 2.0.5 (verbatim): "The source of a property is the object of which the property is an attribute."
     CR 2.2.1 (verbatim): "Cost is a numeric property of a card or ability, which determines the starting resource
        asset-cost to play the card or activate the ability."
     CR 2.2.2 (verbatim): "The printed cost of a card is typically expressed within a resource point symbol located in
        the top right corner of the card. The printed cost defines the base cost of a card. If a card does not have a
        printed cost, it does not have the cost property (0 is a valid printed cost)."
     CR 2.4.2 (verbatim): "The printed intellect of a card is typically located at the bottom left corner of a card
        next to the {i} symbol. The printed intellect defines the base intellect of a card. If a card does not have a
        printed intellect, it does not have the intellect property (0 is a valid printed intellect)."
     CR 2.5.2 (verbatim): "The printed life of a card is typically located at the bottom right corner of a card next
        to the {h} symbol. The printed life defines the base life of a card. If a card does not have a printed life,
        it does not have the life property (0 is a valid printed life)."
     CR 2.7.2 (verbatim): "The printed name of a card is typically located at the top of the card. The printed name
        defines the name of a card."
     CR 2.7.4 (verbatim): "An object's printed name is always considered to be the English language version of its
        name, regardless of the printed language." */
  return {
    /* PITCH, POWER AND THE TEXT BOX ARE THE RECORD'S TOO (P5e2): `p` is the printed pitch, the number the {r} symbols
       draw; `pw` is the printed power; both are null where nothing is printed, and 0 is a value. `tx` is the
       database's functional text: the rules text alone (no pool record carries reminder or flavor text), one ability
       a line. Driven in test/cr2b.test.js.
       CR 2.8.2 (verbatim): "The printed pitch of a card is expressed visually as one, two, or three socketed {r} or
          {c} symbols, typically located in the top left corner of a card, where the types of symbols dictate what
          asset is generated when pitched and the number of symbols dictates the printed pitch value. The printed
          pitch value defines the base pitch value of a card. If a card does not have a printed pitch value, it does
          not have the pitch property."
       CR 2.8.4 (verbatim): "The visual expression of {r} or {c} symbols and the numerical expression of pitch are
          functionally identical."
       CR 2.9.2 (verbatim): "The printed power of a card is typically located at the bottom left corner of a card next
          to the {p} symbol. The printed power defines the base power of a card. If a card does not have a printed
          power, it does not have the power property (0 is a valid printed power)."
       CR 2.12.1 (verbatim): "The text box of a card contains the card text of a card, typically located on the lower
          half of a card beneath the illustration."
       CR 2.12.2 (verbatim): "The card text of a card contains the rules text, reminder text, and flavor text of the
          card (if any). Rules text is printed in roman and boldface. Reminder text is printed in parenthesized
          italics. Flavor text is separated vertically from the rules and reminder text (if any) by a horizontal bar
          and is printed in italics."
       CR 2.12.3 (verbatim): "The rules text of a card defines the base abilities of the card. A paragraph of rules
          text typically defines a single ability. Reminder and flavor text do not affect the game." */
    n:c.name, p:toNum(c.pitch), c:toNum(c.cost), pw:toNum(c.power),
    d:toNum(c.defense), hp:toNum(c.health), int:toNum(c.intelligence),
    tt:c.type_text||((c.types||[]).join(" ")),
    /* THE STRUCTURED TYPE ARRAY IS THE AUTHORITY; `tt` IS A DISPLAY STRING.
       They disagree on 5 of the database's 4,862 records, and the
       disagreement is not cosmetic:

         Den of the Spider   tt "Assassin / Warrior Action Defense Reaction - Trap"
                             ty ["Assassin","Warrior","Defense Reaction","Trap"]
         Lair of the Spider  same shape
         Comet Collision     tt "Lightning Wizard Instant"
                             ty ["Lightning","Wizard","Action"]

       A reaction cannot be an action, so the array is right about the two
       Spiders and the printed line carries a stray word. Reading `tt`
       made both of them playable in the action phase for an action point
       — a sev-3 illegal play, and one no card-level tool can see because
       the card's TEXT was read perfectly.

       Carried as `ty` so a type question can ask the structured field and
       fall back to parsing `tt` only when a record has none. */
    /* IS THIS A SPLIT CARD? (v3.34) The database says so itself, and the
       flag is the authority — `//` in the type line is how two typeboxes
       are RENDERED, not what makes a card a split card. Exactly two
       records in this pool carry it, and both print Meld.

       A split card is ONE card with two halves: one pitch value, one
       defence value, one card in hand and one card in the graveyard. The
       halves are told apart by `tt`, which is the one place the boundary
       survives — the structured `ty` array flattens both faces into a
       single list (v2.39). */
    hz:!!c.played_horizontally,
    /* TWO X ARE ADDED (P5e): Ice Eternal's "XX" is two undefined values, so its base cost is 2X. Driven in
       test/cr2a.test.js and test/iceeternal.test.js.
       CR 2.2.2a (verbatim): "If the printed value is expressed as two or more undefined symbols and/or numeric
          values, they are additive for determining the base cost of a card." */
    /* HOW MANY X THE PRINTED COST CARRIES (v4.72). Ice Eternal prints
       "XX", which `toNum` reads as no cost at all — so the price of the
       pool's only free-X card was simply not in the record, and nothing
       could charge it. Absent on every other card. */
    cx:(String(c.cost||"").match(/x/gi)||[]).length||undefined,
    ty:(c.types||[]).slice(),
    kw:(c.card_keywords||[]), gkw:(c.granted_keywords||[]),
    /* S4 (v8.66): the pinned pool carries `functional_text` alone; the plain text is it less the ** marks and blank lines
       (tools/pin-pool.js `slimRecord` refuses a record where that does not give back upstream's own plain text) */
    tx:plainText(c), pr:prints, prs:bySet
  };
}
function buildMaps(cards){
  const byNP={}, byName={}, byCode={};
  cards.forEach(c=>{
    const k=norm(c.n);
    /* NAME AND PITCH ARE THE KEY (P5e): two printings of one name at different pitches are different cards. Driven in
       test/cr2a.test.js.
       CR 2.7.1 (verbatim): "Name is a property of an object, which represents one of its object identities and
          determines the object's uniqueness (along with the pitch property)." */
    byNP[k+"|"+(c.p==null?0:c.p)]=c;
    (byName[k]=byName[k]||[]).push(c);
    Object.keys(c.pr||{}).forEach(id=>{ if(id!=="_first" && !(byCode[id] && /_BACK\.[a-z0-9]+$/i.test(String(c.pr[id])))) byCode[id]=c; });  /* a back face never shadows its front under the shared code */
  });
  return {status:"ready", byNP, byName, byCode, count:cards.length};
}
/* THE POOL AS THE CARD DATABASE, built once whoever asks first (v9.80): the hero sheet, the sideboard, the hero select and the table each
   built their own out of the same records. Read only, like the records themselves; another pool is another database. */
let _pool = null, _poolDb = null;
const poolDb = pool => {
  if(!Array.isArray(pool)) throw new Error("the card pool did not load");
  if(pool !== _pool){ _poolDb = buildMaps(pool.filter(c => c && c.name).map(mapDbCard)); _pool = pool; }
  return _poolDb;
};

/* ---- THE KEYWORDS A DECK USES (v6.60) --------------------------------
   The hero sheet's "Keywords" row: every keyword the list's cards use, counted
   in copies, most first, so a newcomer reads what the deck does off the cards
   themselves, not off prose somebody wrote. The source is the database's own
   index (`card_keywords`), which lists a keyword the text USES: Kayo's "clash
   with the attacking hero" and "intimidate" sit inside sentences, so
   `printedKw` (does the card CARRY it as a keyword line) would hide a whole
   deck. This row is a description and grants nothing; no rule reads it.
   - A parameter folds into its keyword: "Opt 1" and "Opt 3" are one Opt row.
   - Deck-building keywords are left out (CR 1.3: Legendary, Specialization and
     Unlimited say how many copies a deck may hold or which hero may hold it,
     not what the card does in a game).
   One count per card per keyword, times its copies; case folded; ties break
   on the name, so the row reads the same on every phone. */
const DECKBUILD_KW = /^(legendary|unlimited|.* specialization|specialization)$/i;
const deckKeywords = entries => {
  const m = new Map();
  (entries || []).forEach(c => {
    if(!c) return;
    const q = +c.q || 1, seen = new Set();
    (c.kw || []).forEach(k => {
      const name = String(k || "").trim().replace(/\s+(\d+|X)$/i, "");
      const key = name.toLowerCase();
      if(!key || seen.has(key) || DECKBUILD_KW.test(name)) return;
      seen.add(key);
      const row = m.get(key) || {k: name, n: 0};
      row.n += q; m.set(key, row);
    });
  });
  return [...m.values()].sort((a, b) => (b.n - a.n) || (a.k.toLowerCase() < b.k.toLowerCase() ? -1 : 1));
};

/* ---- THE TOKENS A DECK'S WORDS NAME (v9.96; a player's wish, J600) ----
   Every token a hero can meet by playing this deck, read off the printed text and never kept by hand. `cards` are resolved cards (the
   hero first, then the gear, then the deck: the order is "named first, shown first"), `db` the card database; the answer is names.
   - A token is a record whose structured types say Token. Its name counts as a whole word, as printed ("Runechants" is a Runechant).
   - An ability's own label is no token: Static Shock's "**Lightning Flow** - When this hits" shares its name with one it never makes.
   - A name the deck holds as a CARD is that card, unless the text says "<name> token" (Dash's Hyper Driver).
   - What a token's own text names comes along: whoever reads the first will meet the second. */
const _toks = new WeakMap();
const tokensIn = db => {
  if(!_toks.has(db)){
    const ns = new Set(); Object.keys(db.byName).forEach(k => db.byName[k].forEach(r => { if((r.ty || []).includes("Token")) ns.add(r.n); }));
    _toks.set(db, [...ns].map(n => { const e = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return {n, any: new RegExp("\\b" + e + "s?\\b(?!(?:\\*\\*)?\\s+-\\s)"), tok: new RegExp("\\b" + e + " tokens?\\b")}; }));
  }
  return _toks.get(db);
};
const deckTokens = (cards, db) => {
  if(!db || db.status !== "ready") return [];
  const own = new Set((cards || []).map(c => c && c.name)), out = [], texts = (cards || []).map(c => String(c && c.tx || ""));
  for(let i = 0; i < texts.length; i++) tokensIn(db).map(t => ({t, at: texts[i].search(own.has(t.n) ? t.tok : t.any)})).filter(x => x.at >= 0 && !out.includes(x.t.n)).sort((a, b) => a.at - b.at)
    .forEach(({t}) => { out.push(t.n); texts.push(...(db.byName[norm(t.n)] || []).filter(r => (r.ty || []).includes("Token")).map(r => String(r.tx || ""))); });
  return out;
};

/* ---- WHAT A KEYWORD MEANS (v6.60) -------------------------------------
   The Comprehensive Rules row (data/crkw.js, pinned verbatim by
   tools/pin-crkw.js) that defines a keyword the deck uses. A rule's name may
   carry alternatives ("The Crowd Cheers / The Crowd Boos") or a bracketed
   argument ("Pairs [with CARD]", "Create (token)"); each alternative is a name.
   An exact name wins; otherwise the longest rule name the keyword ENDS with,
   on a word boundary, because CR 8.3.17 writes Fusion as "[SUPERTYPES] Fusion"
   and the card index writes "Ice Fusion". Null when no row names it. */
const crKeyword = (name, rows) => {
  const key = String(name || "").trim().toLowerCase();
  if(!key) return null;
  let best = null, bl = 0;
  (rows || []).forEach(r => {
    String(r && r.n || "").split("/").map(x => x.replace(/\[[^\]]*\]|\([^)]*\)/g, "").trim().toLowerCase())
      .filter(Boolean).forEach(n => {
        const exact = n === key, tail = !exact && key.endsWith(" " + n);
        const score = exact ? 1e6 : tail ? n.length : 0;
        if(score > bl){ best = r; bl = score; }
      });
  });
  return best;
};

/* ---- THE SLIM CARD (M13 S2, SERVER-LEAN.md's < 1 KB record) -------------
   A card a step turns public (judge.js `reveals`, the `rv` unit) crosses the
   wire as `{uid, name, pitch}` and nothing else when it is the pool's card as
   printed: the receiving seat holds the same pinned pool (the build id keys
   it) and `fatCard` rebuilds the object by the same `resolveEntry` the deck
   builder used. Whatever the card carries that the bare resolve does not (a
   printing's code and image, Silver Age's halved numbers, a turn stamp) rides
   in `x`; a field the resolve adds that the card lacks is named in `d`. So the
   round trip is EXACT by construction, never a guess at which fields matter:
   `fatCard(slimCard(c, db), db)` deep-equals `c` (test/slimcard.test.js). */
const sameV = (a, b) => {
  if(a === b) return true;
  if(a == null || b == null || typeof a !== "object" || typeof b !== "object") return a !== a && b !== b;
  if(Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && sameV(a[k], b[k]));
};
const bareOf = (db, name, pitch) => resolveEntry(db, {name: String(name), p: pitch || 0, code: null, q: 1});
function slimCard(c, db){
  if(!c || c.uid == null || c.name == null) return c;
  const base = bareOf(db, c.name, c.pitch), out = {uid: c.uid, name: c.name, pitch: c.pitch};
  let x = null, d = null;
  for(const k of Object.keys(c)) if(k !== "uid" && k !== "name" && k !== "pitch" && !sameV(c[k], base[k])) (x = x || {})[k] = c[k];
  for(const k of Object.keys(base)) if(!(k in c)) (d = d || []).push(k);
  if(!("pitch" in c)) (d = d || []).push("pitch");
  if(x) out.x = x;
  if(d) out.d = d;
  return out;
}
function fatCard(s, db){
  if(!s || s.uid == null || s.name == null) return s;
  const out = {...bareOf(db, s.name, s.pitch), ...(s.x || {}), uid: s.uid, name: s.name, pitch: s.pitch};
  for(const k of (s.d || [])) delete out[k];
  return out;
}

return {setCDN, cdnImg, toNum, resolveEntry, resolveHero, mapDbCard, plainText, buildMaps, poolDb,
        SA_SETS, pickPrinting, deckKeywords, deckTokens, crKeyword, slimCard, fatCard};
});
