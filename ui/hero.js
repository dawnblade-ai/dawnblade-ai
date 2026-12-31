/* ============================================================
   ui/hero.js — DawnUIHero: THE HERO SHEET (docs/crescendo/SCREENS-HERO.md, mockups/hero-*.html; the port of the classic page's
   HeroSheet + DeckView + KwRow + FxCoverage, README Q18). One sheet over whatever page is showing, bout left uncovered:
     the hero card and its numbers, the hero's own printed text, what the deck's rules meet (the Comprehensive Rules' own words,
     data/crkw.js through DawnCards.crKeyword), how much of it the engine scripts (DawnParser.fxParse tiers), and the deck as
     printed: weapons and equipment, then red, yellow and blue, a count on every card; a tap reads one.
   `model(key, env)` is the pure half (node-testable, read ONLY through the helpers the classic sheet uses: DawnGame.parseDeck,
   DawnCards.resolveEntry / resolveHero / deckKeywords / crKeyword, DawnParser.fxParse). `Sheet` is the Preact half. `show(key, env, now)` (now = the side of a two-sided hero that is up)
   mounts a layer of its own in `.stage` (so no page owns it); the mat's hero cell calls it. Public facts only: a deck list is
   printed on the box, so either seat's hero opens (HIDDEN-HANDS.md: nothing here reads a game state).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIHero = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {};
const html = P.html;

/* ---------- the pure half ---------- */

const PITCH = {1: ["red", "Red"], 2: ["yellow", "Yellow"], 3: ["blue", "Blue"]};
const firstName = n => String(n || "").split(",")[0];

const dbOf = env => { env.DawnCards.setCDN(env.CDN); return env.DawnCards.poolDb(env.DAWN_POOL || []); };

/* one card per name and pitch, with its copies: [{card, n}] */
function group(entries, R){
  const seen = {}, out = [];
  entries.forEach(e => {
    const k = e.name + "|" + (e.p || 0);
    if(!seen[k]){ seen[k] = {card: R(e), n: 0}; out.push(seen[k]); }
    seen[k].n += e.q || 1;
  });
  return out.sort((a, b) => a.card.name < b.card.name ? -1 : a.card.name > b.card.name ? 1 : 0);
}

/* the hero key -> everything the sheet shows, or null for a key this page holds no deck for (the Dummy's pile) */
function model(key, env){
  env = env || root;
  const h = key && (env.HEROES || []).filter(x => x.k === key)[0], raw = h && env.DECKS && env.DECKS[key];
  if(!h || !raw) return null;
  const C = env.DawnCards, d = env.DawnGame.parseDeck(raw), db = dbOf(env), sa = (d.hero.code || "").slice(0, 3) || null;
  const R = e => C.resolveEntry(db, e, sa);
  const card = R(d.hero), hc = C.resolveHero(db, d.hero);
  const gear = group(d.gear, R);
  const deckCards = d.deck.map(R), gearCards = d.gear.map(R);
  const sections = [];
  [1, 2, 3].forEach(p => {
    const es = d.deck.filter(e => (R(e).pitch || e.p) === p);
    if(es.length) sections.push({id: PITCH[p][0], label: PITCH[p][1], pitch: p, cards: group(es, R)});
  });
  const rest = d.deck.filter(e => { const p = R(e).pitch || e.p; return !(p >= 1 && p <= 3); });
  if(rest.length) sections.push({id: "none", label: "No pitch", pitch: 0, cards: group(rest, R)});
  sections.forEach(s => { s.n = s.cards.reduce((a, g) => a + g.n, 0); });
  const rows = (env.DAWN_CRKW && env.DAWN_CRKW.rows) || [];
  /* a hero printed on two sides (J557): the other one, as printed */
  const BD = env.DawnBuild, other = BD && BD.facesOf ? BD.facesOf(db, hc)[0] : null, back = other ? C.resolveEntry(db, {name: other.n, p: 0, code: null, q: 1}) : null;
  const says = c => String(c && c.tx || "").split(/\n+/).map(l => l.split("**").join("").trim()).filter(Boolean);
  const keywords = C.deckKeywords(deckCards).map(r => ({k: r.k, n: r.n, def: C.crKeyword(r.k, rows)})).filter(r => r.def);
  const cov = {full: 0, part: 0, none: 0};
  deckCards.concat(gearCards, [Object.assign({}, card, {q: 1})]).forEach(c => { cov[env.DawnParser.fxParse(c).tier] += (c.q || 1); });
  cov.total = cov.full + cov.part + cov.none;
  return {
    key, name: h.n, first: firstName(h.n), cls: h.cls || "", ch: h.ch, blk: h.blk || "", blurb: h.blurb || "",
    type: String(card && card.tt || "").replace(/\s+Hero.*$/, ""),
    card, life: hc && hc.hp != null ? hc.hp : card && card.life != null ? card.life : null, int: hc && hc.int != null ? hc.int : null,
    ability: says(card), back: back && back.resolved ? {card: back, ability: says(back)} : null,
    deckN: d.deck.reduce((a, e) => a + (e.q || 1), 0), gearN: d.gear.length,
    gear, sections, keywords, cov,
    missing: [...new Set(d.deck.concat(d.gear).map(R).filter(c => !c.resolved).map(c => c.name))]
  };
}

/* ---------- the Preact half ---------- */

const plain = s => String(s == null ? "" : s);

function Lines(p){
  const G = root.DawnUIPanels.Glyphs;
  return p.lines.map(l => html`<p><${G} s=${l}/></p>`);
}

function Stat(p){ return html`<div class="hs-stat" data-b=${p.b}><span class="hs-lab">${p.lab}</span><b>${p.n == null ? "-" : p.n}</b></div>`; }

function Tile(p){
  const K = root.DawnUICard || {}, g = p.g, c = g.card;
  return html`<div class="hs-tile" data-b=${p.b}>
    <${K.Face} muid=${"hs-" + p.b} card=${c} cls="hs-c" place="none" tap=${true} on=${p.press(() => p.onRead(c))}/>
    <span class="hs-x">×${g.n}</span>
  </div>`;
}

function Section(p){
  const s = p.s;
  return html`<section class=${"hs-sec " + s.id} data-b=${"hs-sec-" + s.id}>
    <h3><i></i>${s.label}<span>${s.n}</span></h3>
    <div class="hs-grid">${s.cards.map((g, i) => html`<${Tile} g=${g} b=${"hs-" + s.id + "-" + i} press=${p.press} onRead=${p.onRead}/>`)}</div>
  </section>`;
}

/* a card read at full size, inside the sheet: its art, its type line and its printed text */
function Reader(p){
  const c = p.card, tx = plain(c.tx).split("\n").filter(Boolean);
  return html`<div class="hs-reader" data-b="hs-reader" data-tap onClick=${p.onClose}>
    <div class=${"hs-rcard" + (c.hz ? " hz" : "")}>${c.img ? html`<img alt=${c.name} src=${c.img} decoding="async"/>` : html`<span>${c.name}</span>`}</div>
    <div class="hs-rtx"><h3>${c.name}</h3><div class="hs-ty">${(c.ty || []).join(" · ")}</div>
      ${tx.length ? html`<div class="hs-p"><${Lines} lines=${tx}/></div>` : null}</div>
  </div>`;
}

function Sheet(p){
  const m = p.m, K = root.DawnUICard || {}, U = P.useState;
  const kw = U(null), open = kw[0], setOpen = kw[1], rd = U(null), read = rd[0], setRead = rd[1];
  const T = root.DawnUITable, press = fn => T && T.press ? T.press(fn, null) : {onClick: fn};
  const def = open ? (m.keywords.filter(r => r.k === open)[0] || {}).def : null;
  const cv = m.cov, pc = n => (cv.total ? n / cv.total * 100 : 0) + "%";
  const back = () => read ? setRead(null) : p.onClose();
  return html`<div class="herosheet" data-b="hs">
    <div class="hs-veil" data-b="hs-veil" data-tap onClick=${back}></div>
    <section class="hs-sheet" data-b="hs-sheet" role="dialog" aria-modal="true" aria-label=${"Hero sheet, " + m.name}>
      <header class="hs-head" data-b="hs-head">
        <div class="hs-ht"><h2 data-b="hs-title">${m.first}</h2><div class="hs-sub">${[m.cls, m.blk || (m.ch != null ? "Chapter " + m.ch : "")].filter(Boolean).join(" · ")}</div></div>
        <button class="hs-close" data-tap data-b="hs-close" aria-label="Close" onClick=${p.onClose}><svg class="ico"><use href="#i-x"/></svg></button>
      </header>
      <div class="hs-body" data-b="hs-body">
        <div class=${"hs-top" + (m.back ? " two" : "")} data-b="hs-top">
          ${[m.card].concat(m.back ? [m.back.card] : []).map((c, i) => html`<${K.Face} muid=${"hs-hero" + (i || "")} card=${c} cls=${"hs-hc" + (m.back && c.name !== (p.now || m.card.name) ? " off" : "")} place="none" tap=${true} b=${i ? "hs-back" : "hs-hero"} on=${press(() => setRead(c))}/>`)}
          <div class="hs-id">
            <div class="hs-stats"><${Stat} b="hs-life" lab="Life" n=${m.life}/><${Stat} b="hs-int" lab="Intellect" n=${m.int}/>
              <${Stat} b="hs-deck" lab="Deck" n=${m.deckN}/><${Stat} b="hs-gear" lab="Gear" n=${m.gearN}/></div>
            ${m.type && m.type.toLowerCase() !== m.cls.toLowerCase() ? html`<div class="hs-ty">${m.type}</div>` : null}
          </div>
        </div>
        ${m.blurb ? html`<p class="hs-blurb">${m.blurb}</p>` : null}
        ${m.ability.length ? html`<div class="hs-ab" data-b="hs-ability"><span class="hs-lab">Hero ability</span><${Lines} lines=${m.ability}/></div>` : null}
        ${m.back ? html`<div class="hs-ab" data-b="hs-ability-back"><span class="hs-lab">${m.back.card.name}</span><${Lines} lines=${m.back.ability}/></div>` : null}
        ${m.keywords.length ? html`<section class="hs-kws" data-b="hs-kws"><h3><i></i>Keywords this deck meets</h3>
          <div class="hs-chips">${m.keywords.map(r => html`<button class=${"hs-kw" + (open === r.k ? " on" : "")} data-tap data-b=${"hs-kw-" + r.k.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
            aria-expanded=${open === r.k} ...${press(() => setOpen(open === r.k ? null : r.k))}>${r.k} <b>×${r.n}</b></button>`)}</div>
          ${def ? html`<div class="hs-def" data-b="hs-def" role="note"><span class="hs-lab"><b>${open}</b> · Comprehensive Rules ${def.r}</span><p><${root.DawnUIPanels.Glyphs} s=${def.t}/></p></div>` : null}
        </section>` : null}
        <section class="hs-cov" data-b="hs-cov"><h3><i></i>What the engine plays</h3>
          <div class="hs-chips">
            <span class="hs-cv full" data-b="hs-cov-full"><b>${cv.full}</b> scripted</span>
            <span class="hs-cv part" data-b="hs-cov-part"><b>${cv.part}</b> partial</span>
            <span class="hs-cv none" data-b="hs-cov-none"><b>${cv.none}</b> text only</span></div>
          <div class="hs-bar" aria-hidden="true"><i class="full" style=${"width:" + pc(cv.full)}></i><i class="part" style=${"width:" + pc(cv.part)}></i><i class="none" style=${"width:" + pc(cv.none)}></i></div>
        </section>
        ${m.gear.length ? html`<${Section} s=${{id: "gear", label: "Weapons and equipment", n: m.gear.reduce((a, g) => a + g.n, 0), cards: m.gear}} press=${press} onRead=${setRead}/>` : null}
        ${m.sections.map(s => html`<${Section} s=${s} press=${press} onRead=${setRead}/>`)}
        ${m.missing.length ? html`<p class="hs-note">Not yet in the card database: ${m.missing.join(", ")}.</p>` : null}
        <p class="hs-note">The decklist as Legend Story Studios published it for this Silver Age precon. Card text is theirs, as printed.</p>
      </div>
      ${read ? html`<${Reader} card=${read} onClose=${() => setRead(null)}/>` : null}
    </section>
  </div>`;
}

/* ---------- the layer ---------- */

let box = null, onKey = null, openKey = null;
function close(){
  if(!box) return false;
  try { P.render(null, box); } catch(e){}
  if(box.parentNode) box.parentNode.removeChild(box);
  if(onKey) root.removeEventListener("keydown", onKey, true);
  box = onKey = openKey = null; return true;
}
/* open the sheet for a hero key over `.stage`; false (nothing opened) when this page holds no deck for the key or has no DOM */
function show(key, env, now){
  const doc = root.document;
  if(!doc || !P.render || !P.useState) return false;
  let m = null; try { m = model(key, env || root); } catch(e){ m = null; }
  if(!m) return false;
  close();
  box = doc.createElement("div"); box.className = "hs-layer"; openKey = key;
  (doc.querySelector(".stage") || doc.body).appendChild(box);
  P.render(html`<${Sheet} m=${m} now=${now} onClose=${close}/>`, box);
  /* the pager listens for the arrows on the window; the sheet is modal, so it hears them first. Escape is the veil's tap: a card being read
     closes first, then the sheet (J497) */
  const back = () => { const v = box && box.querySelector('[data-b="hs-veil"]'); if(v) v.click(); else close(); };
  onKey = e => { if(e.key === "Escape" || e.key === "ArrowLeft" || e.key === "ArrowRight"){ e.stopImmediatePropagation(); e.preventDefault(); if(e.key === "Escape" && !e.repeat) back(); } };
  root.addEventListener("keydown", onKey, true);
  return true;
}
const isOpen = () => !!box;
/* may this key open a sheet here (the mat asks before it swaps Inspect for the sheet) */
const has = (key, env) => { env = env || root; return !!(key && (env.HEROES || []).some(x => x.k === key) && env.DECKS && env.DECKS[key]); };

return {model, Sheet, show, close, isOpen, has, PITCH};
});
