#!/usr/bin/env node
/* ============================================================
   PIN THE POOL — the drills' copy of the card database.

   `npm test` on a fresh clone was 749 passes and 304 SILENT SKIPS,
   because every drill that needs a card gates on `tools/.cache/card.json`
   — a 22MB download that is gitignored. "1053 green" therefore meant
   "1053 green on the machine that happened to have fetched", and on this
   one it hid 22 pool cards that had quietly stopped resolving.

   So the pool's own records are pinned in the repo. Since v5.74 it is the
   ONLY card text there is: RULING (user, 2026-11-02), "pinned pool only"
   — `play.html` loads this file and fetches no card database at all, so
   the phone plays exactly the text the drills tested. It is (a) what the
   page plays, (b) the fixture every drill runs on, so a clone with no
   network measures the same engine, and (c) the reference the drift
   guard diffs the live text against at the start of a release cycle.

   IT IS A SCRIPT, NOT A .json (v5.74). Safari and Chrome refuse fetch()
   of a local file from file://, and the page must run from file://, so
   the records ride in a `<script src>` that assigns `window.DAWN_POOL`
   (and is `module.exports` under Node, so `require` hands a drill the
   array). The array itself is plain JSON, one record per line, between
   the wrapper's first and last lines — `readPool` in
   test/helpers/extract.js slices it out for a fresh copy. ONE copy of the
   data in the repo: there is no pool.json twin.

   IT IS FETCHED DATA, NEVER AUTHORED. Nothing here edits a card's text;
   the golden rule is about not inventing effects, and pinning the source
   verbatim is the opposite of inventing.

   WHAT IT KEEPS: every record whose name the pool can reach — all 15
   decks' heroes, cards and gear, both halves of a DFC, the dummy's pile
   and gear, the two cards effects mint at runtime, and every token named
   in any of their text. `printings` is slimmed to the fields `mapDbCard`
   actually reads. That slimming is not taken on trust: `test/drift.test.js`
   asserts the pinned records and the live ones map to byte-identical cards.

   THE POOL DIET (S4, v8.66): a record keeps only `KEEP`, the fields the page
   reads (`mapDbCard`) plus the few a Node reader asks of the raw record
   (the drills' text and traits, tools/silver-age.js, tools/cr-census.js).
   Gone: every other format's legality flags, upstream's ids, its reverse
   references, and `functional_text_plain`, which on every record is
   `functional_text` with its `**` marks and blank lines taken out, so
   `mapDbCard` derives it. That is CHECKED, not trusted: `slimRecord` refuses
   a record whose plain text the derivation does not give back exactly.

   THE PRINTINGS (v9.80): upstream lists every printing a card ever had, 4,135 of them, and they were half of the file. `slimPool` keeps the
   ones this game can show or ask by (`keptPrintings` says which four). The page loads a lighter copy still, min/data/pool.js
   (tools/strip.js), and test/lightpool.test.js maps both to the same cards.

     node tools/pin-pool.js            # rewrite data/pool.js
     node tools/pin-pool.js --check    # exit 1 if it would change
     node tools/pin-pool.js --only "Line Crossers"   # take one card's live record, keep the rest
     node tools/pin-pool.js --add-staged  # a staged hero opened: add its staged records, keep the rest
     node tools/pin-pool.js --slim     # put the pinned records through `slimPool` (no fetch); --check exits 1 if not slim
   ============================================================ */
const fs = require("fs");
const path = require("path");
const G = require("../engine/game.js");
const { SA_SETS } = require("../engine/cards.js");
const { loadData } = require("../test/helpers/extract.js");

const ROOT = path.join(__dirname, "..");
const CACHE = path.join(ROOT, "tools", ".cache", "card.json");
const OUT = path.join(ROOT, "data", "pool.js");

const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/* The same set the page's loader builds, derived the same way rather
   than listed — a hand-kept list rots the moment a deck changes. */
function neededNames(W){
  const need = new Set();
  for(const k of Object.keys(W.DECKS)){
    const d = G.parseDeck(W.DECKS[k]);
    need.add(norm(d.hero.name));
    d.gear.forEach(e => need.add(norm(e.name)));
    d.deck.forEach(e => {
      need.add(norm(e.name));
      /* A DOUBLE-FACED CARD is reachable by its front face too. */
      if(e.name.includes("//")) need.add(norm(e.name.split("//")[0]));
    });
  }
  (W.DUMMY_GEAR || []).forEach(n => need.add(norm(n)));
  (W.DUMMY_DECK || []).forEach(([n]) => need.add(norm(n)));
  /* Cards no deck lists and `effects.js` can still mint at runtime. */
  ["Crouching Tiger", "Inner Chi"].forEach(n => need.add(norm(n)));
  /* THE CARD A CONDITION IS SHOWN BY (J200): CR 9.3.1's marked is a state of the hero, and the "Marked" card (no type, so neither a
     token nor a deck card) is what a table puts beside the hero to say so. The page draws it; no rule reads it. */
  need.add(norm("Marked"));
  return need;
}

/* TOKENS ARE READ OUT OF THE POOL'S OWN TEXT, never listed by hand — the
   audit learned this the expensive way, with a hardcoded list that
   carried 6 of the 17 real tokens and named "Bloodrot" for what the
   database calls "Bloodrot Pox". */
/* A TOKEN NAME CAN CONTAIN A LOWERCASE WORD (v3.21). This required every
   word of the name to be capitalised, so "create an Embodiment of Earth
   token" captured **"Earth"** — a name no card has. It then added it,
   matched nothing, and said nothing: a scan aimed at the wrong SHAPE
   passes by finding nothing, the same family as the `makeEffects` guard
   that excluded the only call form anyone writes.

   Both of Briar's Embodiments were lost this way, and they are the only
   two in the pool — measured, not assumed. The connective is allowed
   before each following word now; a leading verb or article is stripped
   after the fact, because "Destroy the Runechant token" would otherwise
   capture the verb along with the name.

   v6.41: "Gate to i'Arathael token" was read as "arathael" — the name has
   a lowercase connective ("to") and a word that opens with a lowercase
   letter and an apostrophe. Both are allowed now; measured over the pool
   and the staged records, the only name that moves is the Gate's. */
function tokenNames(records){
  const found = new Set();
  for(const c of records)
    for(const m of (c.functional_text || "")
        .matchAll(/\b([A-Z][A-Za-z0-9'-]*(?:(?: of| the| and| to)? (?:[a-z]')?[A-Z][A-Za-z0-9'-]*){0,3}) tokens?\b/g))
      found.add(norm(m[1]
        .replace(/^(?:Create|Equip|Destroy|Put|Gain) (?:X |\d+ )?/, "")
        .replace(/^(?:a|an|the|of|and)\s+/i, "")));
  return found;
}

/* `mapDbCard` reads exactly these three things off a printing. Keeping the
   rest is 70% of the file for artist credits and foiling. */
const slimPrinting = pr => {
  const o = {};
  const id = pr.id || pr.identifier || pr.set_printing_unique_id;
  if(id) o.id = id;
  if(pr.image_url || pr.image) o.image_url = pr.image_url || pr.image;
  if(pr.set_id) o.set_id = pr.set_id;
  return o;
};

/* THE FIELDS A RECORD KEEPS (S4). The first line is what `mapDbCard` reads (engine/cards.js); the rest are read off the raw record by Node only: `functional_text` (the source `tx` is derived from, and
   the drills' card text), `traits` and `referenced_cards` (build.js's Agents of Chaos, its drills), `arcane` and `color`
   (tools/matchups.js), `silver_age_banned[_start]` (tools/silver-age.js), and the two keyword lists
   tools/cr-census.js counts. A field a reader needs that is not here is a drill failure, never a silent blank. */
const KEEP = ["name", "pitch", "cost", "power", "defense", "health", "intelligence", "type_text", "types",
  "played_horizontally", "card_keywords", "granted_keywords", "functional_text", "printings",
  "traits", "referenced_cards", "arcane", "color", "silver_age_banned", "silver_age_banned_start",
  "ability_and_effect_keywords", "interacts_with_keywords"];
/* the plain text `mapDbCard` derives from `functional_text` (the same two replacements, engine/cards.js) */
const plainOf = t => require("../engine/cards.js").plainText({functional_text: t});
function slimRecord(c){
  if(c.functional_text_plain != null && plainOf(c.functional_text) !== c.functional_text_plain)
    throw new Error("\"" + c.name + "\": its plain text is not its functional text less the ** marks; keep `functional_text_plain` for it before slimming");
  const o = {};
  for(const k of KEEP) if(k in c) o[k] = k === "printings" ? (c.printings || []).map(slimPrinting) : c[k];
  return o;
}

/* THE PRINTINGS A RECORD KEEPS (v9.80). A picture is chosen by `cards.pickPrinting`: the code a list names, the hero's own Silver Age set, any
   Silver Age set, the first printing upstream lists. And a back face is found by the print code it shares with its front (`build.facesOf`,
   `flipBackOf`, `cards.buildMaps`). So a record keeps: its first picture · its first in each Silver Age set · every one a list names · every
   one whose code another card carries too. A code upstream lists twice maps to the LAST of the two and a set to its FIRST, so those stay with it:
   what is left maps to a part of the old maps, never to a different picture. Asking twice changes nothing, and `--slim --check` holds the file to it. */
function namedCodes(W){
  const out = new Set((W.HEROES || []).map(h => h.code));
  for(const k of Object.keys(W.DECKS)){ const d = G.parseDeck(W.DECKS[k]); [d.hero, ...d.gear, ...d.deck].forEach(e => { if(e && e.code) out.add(e.code); }); }
  return out;
}
function keptPrintings(prints, named, shared){
  const pics = prints.filter(p => p.image_url), keep = new Set(pics.slice(0, 1));
  for(const s of SA_SETS) pics.filter(p => p.set_id === s).slice(0, 1).forEach(p => keep.add(p));
  pics.filter(p => named.has(p.id) || shared.has(p.id)).forEach(p => keep.add(p));
  [...keep].forEach(k => { keep.add(pics.filter(p => p.id === k.id).pop()); keep.add(pics.find(p => p.set_id === k.set_id)); });
  [...keep].forEach(k => keep.add(pics.filter(p => p.id === k.id).pop()));
  return pics.filter(p => keep.has(p));
}
function slimPool(records, W){
  const all = records.map(slimRecord), named = namedCodes(W), one = new Map(), shared = new Set();
  for(const c of all) for(const p of c.printings || []){ if(one.has(p.id) && one.get(p.id) !== c) shared.add(p.id); one.set(p.id, c); }
  for(const c of all) if(c.printings) c.printings = keptPrintings(c.printings, named, shared);
  return all;
}

/* ---- A STAGED HERO OPENS (v6.46) ----------------------------------------
   RULING (user, 2026-11-15): a new precon joins the pool when the engine reads
   its whole list. Its text was pinned beforehand from an unmerged upstream
   branch into `data/staged.js` (tools/pin-staged.js), because `develop` does
   not carry the set. So a name a deck needs that the database lacks is taken
   from the staged file, whole, as fetched. Never authored either way.

   A DOUBLE-FACED HERO BRINGS ITS OTHER FACE. The list names the front; the
   back is on no list, and without it a traverse fails (CR 8.5.60a). The faces
   are found the way `build.facesOf` finds them: another HERO record sharing a
   print code, where exactly one of the two images is the back. One hop only.

   A FLIP-CARD BRINGS ITS BACK TOO (Prism's opening). CR 9.1.3: "A flip-card is a
   double-faced card that has a front-face and a back-face, with one of the following
   printed subtypes on its front-face: figment, invocation, or construct." Figment of
   Hope's back, Suraya, Archangel of Endless Hope, shares print code SAT023 and is on no
   list; without it the awaken fails (CR 8.5.43a). Found the way `build.flipBackOf`
   finds it: a record sharing a print code whose image is the `_BACK` where the
   front's is not. */
const STAGED = path.join(ROOT, "data", "staged.js");
const readStaged = () => fs.existsSync(STAGED) ? require(STAGED).filter(c => c && c.name) : [];
const isHeroRec = c => (c.types || []).some(t => /^hero$/i.test(String(t)));
const isBackUrl = u => /_BACK\.[a-z0-9]+$/i.test(String(u || ""));
const isFlipFront = c => (c.types || []).some(t => /^(?:figment|invocation|construct)$/i.test(String(t)));
const hasFaces = c => isHeroRec(c) || isFlipFront(c);
function facesRaw(records, card){
  if(isHeroRec(card)){
    const mine = new Map((card.printings || []).map(p => [p.id, isBackUrl(p.image_url)]));
    return records.filter(c => c && c.name !== card.name && isHeroRec(c)
      && (c.printings || []).some(p => mine.has(p.id) && mine.get(p.id) !== isBackUrl(p.image_url)));
  }
  if(!isFlipFront(card)) return [];
  const fronts = new Set((card.printings || []).filter(p => !isBackUrl(p.image_url)).map(p => p.id));
  return records.filter(c => c && c.name !== card.name
    && (c.printings || []).some(p => fronts.has(p.id) && isBackUrl(p.image_url)));
}
function withStaged(db, need, staged){
  const have = new Set(db.filter(c => c && c.name).map(c => norm(c.name)));
  const took = staged.filter(c => need.has(norm(c.name)) && !have.has(norm(c.name)));
  const all = db.concat(took);
  const faces = [];
  for(const h of all.filter(c => need.has(norm(c.name)) && hasFaces(c)))
    for(const f of facesRaw(db.concat(staged), h))
      if(!all.includes(f) && !faces.includes(f) && !have.has(norm(f.name))) faces.push(f);
  return {records: all.concat(faces), took: took.concat(faces)};
}

function build(db, W, staged){
  const need = neededNames(W);
  db = withStaged(db, need, staged || readStaged()).records;
  const direct = db.filter(c => c && c.name && need.has(norm(c.name)));
  tokenNames(direct).forEach(t => need.add(t));
  /* A TOKEN IS KEPT BY ITS TYPE, THE WAY THE LOADER KEEPS ONE (v3.21).
     `cards.js` keeps any record whose type says Token — so the browser
     could mint Briar's Embodiments while the PINNED POOL, which found its
     tokens by scanning names out of card text, could not see them. That
     is the fixture and production disagreeing about what a card is, which
     is the hazard `mapDbCard`'s field-map guard exists for one layer up:
     the Node tools audit one pool while the phone plays another.

     One rule for "what is a token", not two. It costs 24 records on 764
     and it cannot be defeated by how a name is spelled. */
  const isTok = c => /token/i.test(c.type_text || "")
                  || /token/i.test((c.types || []).join(" "));
  /* A DEMI-HERO IS KEPT BY ITS TYPE TOO (v3.76), and for the identical
     reason. Arakni prints "you become a random Agent of Chaos", and the
     six Agents are Demi-Hero records no deck lists — so without this the
     pool cannot express the thing her hero ability does, exactly as it
     could not express Briar's Embodiments before v3.21.

     ONE RULE, TWO READERS: the page's loader keeps them by the same
     test. A pool the Node tools can see and the phone cannot is the
     fixture and production reasoning about different games.

     It costs 9 records: the six Arakni Agents plus Blasmophet, Levia
     Redeemed and Teklovossen, which no hero in this pool can become. */
  const isDemi = c => /demi-hero/i.test(c.type_text || "")
                   || (c.types || []).some(t => /^demi-hero$/i.test(t));
  const faceNames = new Set(direct.filter(hasFaces).flatMap(h => facesRaw(db, h)).map(c => norm(c.name)));
  const keep = db.filter(c => c && c.name && (need.has(norm(c.name)) || faceNames.has(norm(c.name)) || isTok(c) || isDemi(c)));
  /* Stable order, so a re-pin against an unchanged upstream is an empty
     diff rather than a reshuffle nobody can review. */
  keep.sort((a, b) => (a.name === b.name)
    ? (a.pitch || 0) - (b.pitch || 0) || String(a.unique_id||"").localeCompare(String(b.unique_id||""))
    : a.name.localeCompare(b.name));
  return slimPool(keep, W);
}

/* THE FILE'S SHAPE. The wrapper is fixed text; the array between its
   first `\n[` and its last `]` is JSON, so a reader that wants a fresh
   copy (or the raw text) never has to evaluate the script. */
const HEAD = "/* THE PINNED POOL — every card the game can play, as the-fab-cube printed it.\n"
  + "   Written by tools/pin-pool.js; fetched data, NEVER AUTHORED — do not edit by hand.\n"
  + "   RULING (user, 2026-11-02): the page loads this and no live card database. */\n"
  + "(function(root, records){\n"
  + "  if(typeof module === \"object\" && module.exports) module.exports = records;\n"
  + "  else root.DAWN_POOL = records;\n"
  + "})(typeof window !== \"undefined\" ? window : this,\n";
function serialize(pool){
  return HEAD + "[\n" + pool.map(r => JSON.stringify(r)).join(",\n") + "\n]);\n";
}

/* `--add-staged`: the opening of a staged hero WITHOUT a full re-pin. Every
   pinned record keeps its text word for word; the staged records the decks now need
   (and the other face of a needed hero) are added, in the full build's order.
   No live download, so no unreviewed upstream drift rides along. */
function addStaged(W){
  const pinned = fs.existsSync(OUT) ? require(OUT) : [];
  const need = neededNames(W);
  const {took} = withStaged(pinned, need, readStaged());
  const fresh = took.map(slimRecord);
  const pool = slimPool(pinned.concat(fresh), W);
  pool.sort((a, b) => (a.name === b.name)
    ? (a.pitch || 0) - (b.pitch || 0) || String(a.unique_id||"").localeCompare(String(b.unique_id||""))
    : a.name.localeCompare(b.name));
  return {pool, took: fresh.map(c => c.name + (c.pitch ? " " + c.pitch : ""))};
}

function main(){
  if(process.argv.includes("--slim")){
    const pinned = require(OUT), text = serialize(slimPool(pinned, loadData()));
    if(process.argv.includes("--check")){
      if(fs.readFileSync(OUT, "utf8") === text){ console.log("data/pool.js is slim (" + pinned.length + " records)."); return; }
      console.error("data/pool.js carries fields `KEEP` or printings `keptPrintings` does not name: node tools/pin-pool.js --slim"); process.exit(1);
    }
    fs.writeFileSync(OUT, text);
    console.log("Slimmed " + pinned.length + " records to " + (text.length / 1048576).toFixed(2) + " MB.");
    return;
  }
  if(process.argv.includes("--add-staged")){
    const {pool, took} = addStaged(loadData());
    const text = serialize(pool);
    if(process.argv.includes("--check")){
      const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : null;
      if(prev === text){ console.log("data/pool.js holds every staged record the decks need."); return; }
      console.error("data/pool.js lacks staged records the decks need: " + took.join(", ")); process.exit(1);
    }
    fs.writeFileSync(OUT, text);
    console.log("Added " + took.length + " staged record(s): " + took.join(", ") + " (" + pool.length + " records).");
    return;
  }
  if(!fs.existsSync(CACHE)){
    console.error("no live database at " + path.relative(ROOT, CACHE) + " — run: node tools/audit.js");
    process.exit(2);
  }
  const W = loadData();
  const db = require("../test/helpers/extract").readCards(CACHE);
  let pool = build(db, W);
  /* A SCOPED RE-PIN (`--only "<name>[,<name>…]"`, the Line Crossers re-pin): take the live
     records for the named cards only, and keep every other record exactly as pinned, so a
     release cycle can take one reviewed change without silently taking every other upstream
     edit with it. The live records are still fetched data, copied whole — nothing is
     authored — and the order is the full build's, so a later full re-pin is a clean diff. */
  const oi = process.argv.indexOf("--only");
  if(oi >= 0){
    const only = new Set(String(process.argv[oi + 1] || "").split(",").map(norm).filter(Boolean));
    if(!only.size){ console.error("--only needs a card name"); process.exit(2); }
    const pinned = fs.existsSync(OUT) ? require(OUT) : [];
    /* The pinned file is the base and the named live records are laid over it (J200): it used to start from the live build, which let every
       token upstream had printed since the last full re-pin in beside the one card asked for (8 rode along with "Marked"). */
    const live = pool.filter(r => only.has(norm(r.name))), took = live.map(r => (r.name + " " + r.pitch).trim());
    pool = slimPool(pinned.filter(r => !only.has(norm(r.name))).concat(live), W);
    pool.sort((a, b) => (a.name === b.name) ? (a.pitch || 0) - (b.pitch || 0) : a.name.localeCompare(b.name));
    if(!took.length){ console.error("--only matched no record: " + [...only].join(", ")); process.exit(2); }
    console.log("Scoped re-pin: took the live record for " + took.join(", ") + "; every other record kept as pinned.");
  }
  const text = serialize(pool);
  const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : null;

  if(process.argv.includes("--check")){
    if(prev === text){ console.log("data/pool.js is current (" + pool.length + " records)."); return; }
    console.error("data/pool.js is STALE — the live database has moved under it.");
    console.error("Review the drift, then: node tools/pin-pool.js");
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, text);
  console.log("Pinned " + pool.length + " records ("
    + (text.length / 1048576).toFixed(2) + " MB) to " + path.relative(ROOT, OUT));
}

if(require.main === module) main();
module.exports = {build, neededNames, tokenNames, slimPrinting, slimRecord, slimPool, namedCodes, plainOf, KEEP, serialize, facesRaw, withStaged, addStaged, OUT, CACHE};
