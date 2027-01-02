/* ============================================================
   ui/card.js — DawnUICard: THE CARD OBJECT (docs/crescendo/DESIGN-SYSTEM.md 6; SCREENS-TABLE.md 1 DEV-1).
   A card is a box with a reserved size, its art, and the numbers re-stamped at the printed corners:
   pitch TL, cost TR (J25, Alpha M5: as the printed card has them), power BL, defence BR (hand size); power + defence only on the mat. A stamp restates
   a value the card HAS (the engine already read it from the card text) — it is never invented, and a value the
   card lacks is simply not drawn. Art is the card's own `img` (the pinned database's printing), falling back to
   its `dbImg`, then to the real name on the same box (PHONE rule 14). Faces only: a hidden card is a back.
   Pure helpers are exported for node; the Preact parts need window.htmPreact (play.html loads it first).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUICard = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {};
const html = P.html;
const TY = root.DawnTypes || (typeof require === "function" ? require("../engine/types.js") : null);   /* what a card IS */

/* pitch 1/2/3 -> the strip and chip colour; 0 / none -> no colour */
const PITCH_CLASS = {1: "red", 2: "yellow", 3: "blue"};
const pitchClass = c => (c && !c.hidden && PITCH_CLASS[c.pitch]) || "";

const has = n => n != null && n !== "" && !isNaN(+n);

/* which stamps a card carries at a place: "hand" all four, "mat" power + defence. `def` is passed in (equipment
   reads its CURRENT defence through DawnGame.gearDef, a battleworn piece is not its printed number). */
/* `live` (Alpha M6, the J24 row): a hand or arsenal card's {cost, power} NOW (`judge.handNow`: the price the payment asks, the power it
   would swing for); a stamp that differs from the printed number carries "up" or "dn" as a third entry, and the card shows the live one */
function stamps(c, place, def, pow, live){
  if(!c || c.hidden || place === "perm" || place === "none") return [];
  const out = [], lv = (k, pr, n) => { if(!live || !has(live[n]) || !has(pr) || +live[n] === +pr) return [k, pr]; return [k, live[n], +live[n] > +pr ? "up" : "dn"]; };
  /* the link in flight stamps the damage step's power when the table passes it (`judge.linkNow`, v7.38: V of the Vanguard read 3 beside "Hit for 5") */
  if(place === "chain"){ const w = pow != null ? pow : c.power; if(has(w)) out.push(["pow", w]); return out; }
  if(place === "block"){ const d = def != null ? def : c.def; if(has(d)) out.push(["def", d]); return out; }
  if(place === "hand"){
    if(has(c.cost)) out.push(lv("cost", c.cost, "cost"));
    if(has(c.pitch) && +c.pitch > 0) out.push(["pitch", c.pitch]);
  }
  if(has(c.power)) out.push(place === "hand" || place === "mat" ? lv("pow", c.power, "power") : ["pow", c.power]);
  const d = def != null ? def : c.def;
  if(has(d)) out.push(["def", d]);
  return out;
}

/* THE HAND'S WORDS (user, 2026-12-23, over a mockup: "a crisp serif font with a dark outline and a shadow"). The printed name and type
   line are 3 px tall on an 80 px card, so a hand card says both again in real type: its NAME above it, its TYPE along its bottom edge
   (when it can be played is a question of type). A card on the rail that is not in the hand wears its ZONE there instead (`tag`).
   The type is `types.js`'s answer, shortened to fit the card; a card it cannot place says nothing. */
const KINDS = [["isDR", "Defense React"], ["isAR", "Attack React"], ["isBlock", "Block"], ["isInstant", "Instant"], ["isAttack", "Attack"], ["isAllyCard", "Ally"], ["isAction", "Action"]];
function kindWord(c){ if(!TY || !c || c.hidden) return ""; const k = KINDS.find(x => TY[x[0]](c)); return k ? k[1] : ""; }
function handWords(c, tag){
  if(!c || c.hidden) return null;
  return {name: isAbility(c) ? abilityOf(c).title : String(c.name || ""), kind: tag ? "" : kindWord(c), tag: tag || ""};
}
/* two lines is the room: a name whose best split still leaves a long line ("Blade Beckoner / Boots") is set a little tighter */
function nameFit(n){
  const w = String(n || "").split(" "); let best = w.join(" ").length;
  for(let i = 1; i < w.length; i++) best = Math.min(best, Math.max(w.slice(0, i).join(" ").length, w.slice(i).join(" ").length));
  /* one line that would fill the slot ("Clash of Agility" beside "Smash Instinct", J224) read as one sentence with its neighbour: it is set in two, when both lines are short enough for the narrower box */
  const all = w.join(" ").length; if(w.length > 1 && all >= 12 && all <= 17 && best <= 9) return " f0";
  return best >= 15 ? " f3" : best >= 14 ? " f2" : best >= 13 ? " f1" : "";
}
function Words(p){
  const w = handWords(p.card, p.tag); if(!w) return null;
  return html`<span class=${"hname" + nameFit(w.name)} aria-hidden="true">${w.name}</span>${w.tag ? html`<span class="ztag">${w.tag}</span>`
    : w.kind ? html`<span class="htype" aria-hidden="true">${w.kind}</span>` : null}${p.fresh ? html`<i class="spark"></i>` : null}`;
}

/* THE FEEL'S TWO QUESTIONS (ui/feel.css draws the answers).
   freshLit: which cards have JUST become playable? A card pulses the first time it lights in a turn, not again each time the move comes back to
   you. `m` is the caller's memory; a card stays in `m.on` while it stays lit, so a redraw never cuts a pulse short or starts it twice.
   useTick: did this number just DROP? A new key replays the knock; a rise, a redraw and the first sight of it do not. */
function freshLit(m, turn, lit){
  if(m.turn !== turn){ m.turn = turn; m.seen = new Set(); m.on = new Set(); }
  const now = new Set(lit);
  m.on.forEach(k => { if(!now.has(k)) m.on.delete(k); });
  now.forEach(k => { if(!m.seen.has(k)){ m.seen.add(k); m.on.add(k); } });
  return m.on;
}
function tickOf(r, n){ if(n !== r.n){ r.down = n < r.n; if(r.down) r.k++; r.n = n; } return {k: r.k, cls: r.down ? " ticked" : ""}; }
function useTick(n){ return tickOf(P.useRef({n, k: 0, down: false}).current, n); }

/* the art failed: try the database image once, then show the real name on the same box */
function artFailed(e, c){
  const img = e.target, box = img.parentNode;
  if(c && c.dbImg && img.getAttribute("data-fb") !== "1" && img.src !== c.dbImg){ img.setAttribute("data-fb", "1"); img.src = c.dbImg; return; }
  if(box && box.classList) box.classList.add("noimg");
  img.style.display = "none";
}

/* THE ABILITY FACE (user, 2026-11-30: "make a placeholder card for hero abilities - right now they show blank"). An activated
   ability (the hero's, an equipment's) is no printed card: the engine builds it with no art of its own (build.js HPOW / powCard),
   so every box that drew it by `img` drew an empty slate. It gets a face of its own, the same everywhere a card is drawn: its
   SOURCE's art in a window (the hero card the table registers by the ability's name, an equipment's own `img`), a brass sunburst
   where there is none, the kicker (Hero ability / Equipment ability), the source's name and, on a box wide enough, the engine's
   own text of the ability (`tx`, never re-derived here). Only the type line and the name the engine gave are read. */
const ABIL_NAME = / \u2014 (hero power|ability)$/;
const isAbility = c => !!(c && !c.hidden && (/\bability$/i.test(String(c.tt || "")) || ABIL_NAME.test(String(c.name || ""))));
const ART = {};   /* an ability's name -> its source's art (the table registers each seat's hero card) */
function setAbilityArt(name, img){ if(name && img) ART[name] = img; }
function abilityOf(c){
  const hero = /hero/i.test(String(c.tt || "")) || / \u2014 hero power$/.test(String(c.name || ""));
  return {hero, kicker: hero ? "Hero" : "Equipment", title: String(c.name || "").replace(ABIL_NAME, ""),
    text: String(c.tx || "").replace(/\s*\n+\s*/g, " ").trim(), art: (hero && ART[c.name]) || c.img || c.dbImg || null};
}
/* the ability's text with its symbols, by the one reader of them (ui/panels.js `Glyphs`). The copy that stood here knew three of nine, and called {p} the pitch: Knucklehead's tile said "{i}" (J578) */
const glyphText = s => html`<${root.DawnUIPanels.Glyphs} s=${s}/>`;
/* the sunburst: dawn over a blade, drawn in brass where the source has no art */
const SUN = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">'
  + '<path d="M12 44a20 20 0 0 1 40 0"/><path d="M6 44h52"/>'
  + [-75, -50, -25, 0, 25, 50, 75].map(a => { const r = a * Math.PI / 180, x = 32 + Math.sin(r) * 26, y = 44 - Math.cos(r) * 26, x2 = 32 + Math.sin(r) * 33, y2 = 44 - Math.cos(r) * 33;
      return '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '"/>'; }).join("")
  + '</g><path d="M32 18l3 22h-6z" fill="currentColor"/></svg>';
function abilityArtFailed(e){ const w = e.target.parentNode; e.target.style.display = "none"; if(w && w.classList) w.classList.add("noart"); }
function AbilityFace(p){
  const c = p.card, a = abilityOf(c), st = stamps(c, p.place, p.def, p.pow, p.live);
  return html`<div class=${"cd ab " + (a.hero ? "abh " : "abg ") + p.cls} data-tap=${p.tap ? "" : undefined} data-b=${p.b}
      aria-label=${c.name} data-uid=${p.muid != null ? undefined : c.uid} data-muid=${p.muid != null ? p.muid : undefined} style=${p.style} ...${p.on || {}}>
    <span class=${"ab-win" + (a.art ? "" : " noart")}>
      ${a.art ? html`<img class="ab-art" alt="" src=${a.art} decoding="async" onError=${abilityArtFailed}/>` : null}
      <span class="ab-sun" dangerouslySetInnerHTML=${{__html: SUN}}></span>
    </span>
    <span class="ab-pl"><span class="ab-k"><span class="ab-kk">${a.kicker} </span>ability</span>
    <span class="ab-t" style=${"--w:" + Math.max(...a.title.split(/[\s-]/).map(w => w.length))}>${a.title}</span>
    ${a.text ? html`<span class="ab-x">${glyphText(a.text)}</span>` : null}</span>
    ${st.map(s => html`<span class=${"st " + s[0] + (s[2] ? " " + s[2] : "")}>${s[1]}</span>`)}
    ${p.place === "hand" ? html`<${Words} card=${c} tag=${p.tag} fresh=${p.fresh}/>` : null}${p.children}
  </div>`;
}
/* the same face as plain DOM, for the announcer's glimpse (ui/announce-view.js builds its cards without Preact) */
function abilityDom(doc, c){
  const a = abilityOf(c), el = (tag, cls, text) => { const e = doc.createElement(tag); e.className = cls; if(text != null) e.textContent = text; return e; };
  const box = el("div", "cd ab " + (a.hero ? "abh" : "abg")), win = el("span", "ab-win" + (a.art ? "" : " noart"));
  if(a.art){ const im = doc.createElement("img"); im.className = "ab-art"; im.alt = ""; im.src = a.art; im.decoding = "async";
    im.onerror = () => { im.style.display = "none"; win.classList.add("noart"); }; win.appendChild(im); }
  const sun = el("span", "ab-sun"); sun.innerHTML = SUN; win.appendChild(sun); box.appendChild(win);
  const pl = el("span", "ab-pl"), k = el("span", "ab-k"); k.appendChild(el("span", "ab-kk", a.kicker + " ")); k.appendChild(doc.createTextNode("ability")); pl.appendChild(k);
  pl.appendChild(el("span", "ab-t", a.title)); box.appendChild(pl);
  if(a.text){ const A = root.DawnAnnounce, tx = A && A.symWords ? A.symWords(a.text, "rd") : a.text;   /* J111: {p} is power, said in words */
    pl.appendChild(el("span", "ab-x", tx.replace(/\{r\}/g, "\u25cf").replace(/\{d\}/g, "\u25c7"))); }
  return box;
}

/* FROZEN (V4): a card an effect froze cannot be played or activated until the thaw (CR 8.5.34); it wears ice and says so, on either seat's table */
const ICE = html && html`<span class="ice" aria-label="Frozen"><b>Frozen</b></span>`;
/* a face-up card. `cls` carries the place and state classes (cd hand ready ...); `b` is its box name (tests).
   `muid` (the mat pages and the pile browser, ui/mat.js): a COPY of a card that is drawn elsewhere carries `data-muid`
   and never `data-uid`, because the director resolves `[data-uid=...]` with querySelector and a copy would steal its flights. */
/* A CARD PRINTED SIDEWAYS (`hz`, a split card) lies on its side everywhere but in a hand (J527, a player's wish; the box and the turn: ui/shell.css .hz).
   On a mat page every card is turned already: there it only has to lie the right way up (`hzt`, ui/mat.css) */
const lies = (c, p) => !c.hz || p.place === "hand" || /\bhb\b/.test(p.cls) ? "" : /\bmm\b/.test(p.cls) ? " hzt" : " hz";
function Face(p){
  if(isAbility(p.card)) return AbilityFace(p);
  const c = p.card, st = stamps(c, p.place, p.def, p.pow, p.live), colour = pitchClass(c), ice = c._frozenBy != null;
  return html`<div class=${"cd " + p.cls + lies(c, p) + (ice ? " iced" : "") + (colour ? " " + colour : "")} data-tap=${p.tap ? "" : undefined} data-b=${p.b}
      aria-label=${c.name} data-uid=${p.muid != null ? undefined : c.uid} data-muid=${p.muid != null ? p.muid : undefined} style=${p.style} ...${p.on || {}}>
    ${c.img ? html`<img alt=${c.name} src=${c.img} width=${p.w} height=${p.h} decoding="async" onError=${e => artFailed(e, c)}/>` : null}
    <span class="cname">${c.name}</span>
    ${p.place !== "mat" && p.place !== "perm" && colour ? html`<span class="strip"></span>` : null}
    ${st.map(s => html`<span class=${"st " + s[0] + (s[2] ? " " + s[2] : "")}>${s[1]}</span>`)}
    ${p.place === "hand" ? html`<${Words} card=${c} tag=${p.tag} fresh=${p.fresh}/>` : null}${ice ? ICE : null}${p.children}
  </div>`;
}

/* a face-down card (their hand, a deck, an arsenal): the original card back. `muid` names a copy on a mat page (never a uid). */
function Back(p){
  return html`<div class=${"cd back " + (p.ice ? "iced " : "") + (p.cls || "")} data-b=${p.b} data-tap=${p.tap ? "" : undefined} aria-label=${p.label || "Face down"} data-muid=${p.muid != null ? p.muid : undefined} style=${p.style} ...${p.on || {}}>${p.ice ? ICE : null}${p.children}</div>`;
}

/* ---------------- THE DESKTOP HOVER CARD (R6, J59) ----------------
   A larger copy of a hand or rail card stands above the row while a mouse hovers it or a keyboard holds it (ui/table.js deskHand asks). The
   copy is DOM-only, outside the stage, with no data-uid / data-b (the director resolves [data-uid] by querySelector). WHERE IT STANDS (J499
   J501 J495): over the board no corner is free by rule, so it is measured: it keeps its place above the card unless that hides something,
   and then it steps sideways to the nearest spot that hides the least, drawn at its smallest if only that clears. Its name stays on the screen. */
/* what a board shows that the copy must not hide */
const KEEP = '.stage [data-uid],.stage [data-b="pill"],.stage .pband,.stage .saybox>*,.stage [data-b="stack"],.stage [data-b="links"],.stage .crail,.stage [data-b="coach-line"]';

/* PURE: the left edge for a box of width `w` spanning `top`..`bottom` (name and type included), nearest `want`, inside 8..`max`, that
   hides the least of `boxes` ({left, top, right, bottom}): [that left edge, the area it still hides] */
function zoomPlace(want, max, w, top, bottom, boxes){
  const clamp = x => Math.max(8, Math.min(max, x));
  const hid = x => boxes.reduce((n, b) => n + Math.max(0, Math.min(x + w + 5, b.right) - Math.max(x - 5, b.left)) * Math.max(0, Math.min(bottom, b.bottom) - Math.max(top, b.top)), 0);
  let best = clamp(want), least = hid(best);
  for(let d = 8; least > 0 && d <= max + Math.abs(want); d += 8){
    for(const x of [clamp(want - d), clamp(want + d)]){ const n = hid(x); if(n < least){ best = x; least = n; } }
  }
  return [best, least];
}

const SMALL = "190px";   /* the floor of --w in ui/table.css .cd.hzoom */
let zoom = null;
function zoomOff(){ if(zoom){ clearInterval(zoom.t); if(zoom.el.parentNode) zoom.el.parentNode.removeChild(zoom.el); zoom = null; } }
/* `cell`: the place on a board the card lies in (v9.97): the copy stands upright under it or over it and never leaves that board */
function zoomOn(src, cell){
  zoomOff();
  const doc = root.document;
  if(!src || !doc || !doc.body) return;
  const c = src.cloneNode(true), r = src.getBoundingClientRect();
  [c].concat([].slice.call(c.querySelectorAll("[data-uid],[data-b],[data-tap],[tabindex]"))).forEach(e => { ["data-uid", "data-b", "data-tap", "tabindex", "role", "aria-label"].forEach(a => e.removeAttribute(a)); });
  c.setAttribute("aria-hidden", "true");
  c.className = c.className.replace(/\b(ready|refused|pressed|holding|sel|blk)\b/g, "").trim() + " hzoom";
  doc.body.appendChild(c);   /* its size is CSS's (--w on .hzoom: a share of the visible height); the box is read back, never a viewport size */
  const vw = doc.documentElement.clientWidth;
  const boxes = [].slice.call(doc.querySelectorAll(KEEP)).filter(e => e !== src && !src.contains(e) && !e.closest(".handrow")).map(e => e.getBoundingClientRect()).filter(b => b.width && b.height);
  const own = cell && cell.getBoundingClientRect(), pg = cell && cell.closest(".mat-page"), lie = pg && pg.getBoundingClientRect();
  const spot = size => {
    if(size) c.style.setProperty("--w", size);
    const w = c.offsetWidth, h = c.offsetHeight, name = c.querySelector(".hname"), nh = name ? name.offsetHeight : 0;
    if(lie) return {size: size, hid: 0, left: Math.max(lie.left + 8, Math.min(lie.right - w - 8, (own.left + own.right - w) / 2)), top: own.bottom + 10 + h <= lie.bottom ? own.bottom + 10 : Math.max(8, own.top - 10 - h)};
    const top = Math.max(8 + nh, r.top - h - 46);   /* J462: the pill hangs under this card, the name (two lines at most) over that one */
    const at = zoomPlace(r.left + r.width / 2 - w / 2, vw - w - 8, w, top - nh, top + h + 18, boxes);
    return {size: size, left: at[0], hid: at[1], top: top};
  };
  let s = spot("");
  if(s.hid){ const small = spot(SMALL); if(small.hid < s.hid) s = small; else c.style.removeProperty("--w"); }
  c.style.left = s.left + "px"; c.style.top = s.top + "px";
  zoom = {el: c, t: setInterval(() => { if(!src.isConnected) zoomOff(); }, 250)};
}

/* a mouse over a card on a board reads it there (ui/mat.js): `h` is what the cell does for a finger, and a phone's stays as it is */
const fineMouse = () => { try { return !!(root.matchMedia && root.matchMedia("(hover: hover) and (pointer: fine)").matches); } catch(e){ return false; } };
function hovered(h){
  if(!fineMouse()) return h;
  const down = h.onPointerDown, leave = h.onPointerLeave;
  return Object.assign({}, h, {
    onPointerEnter: e => { const b = e.currentTarget, c = e.pointerType !== "mouse" ? null : b.classList.contains("cd") ? b : b.querySelector(".mc .fp:last-child .cd,.mc>.cd"); if(c && c.querySelector("img") && b.offsetWidth < 170) zoomOn(c, c === b ? null : b); },
    onPointerLeave: e => { zoomOff(); if(leave) leave(e); },
    onPointerDown: e => { zoomOff(); if(down) down(e); }
  });
}

return {fineMouse, hovered, zoomOn, zoomOff, zoomPlace, PITCH_CLASS, pitchClass, stamps, kindWord, handWords, nameFit, freshLit, tickOf, useTick, Face, Back, isAbility, abilityOf, setAbilityArt, abilityDom};
});
