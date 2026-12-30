/* ============================================================
   ui/table.js — DawnUITable: THE TABLE (docs/crescendo/SCREENS-TABLE.md; mockups/table-*.html are the references
   this is held to, box for box, by tools/ui-drive.js).

   Rendered ONLY from `DawnView.view(state, seat)` (what this seat may know: HIDDEN-HANDS.md) and what
   `DawnJudge.legal` says this seat may do now. A hidden card is a back whose COUNT is public and nothing more.
   `model()` is the pure half (ui/model.js since v7.39: view + legal -> plain data, testable in node); `Table` and `Live` are the Preact half.
   Band structure, top to bottom: bout (HUD) · world (their half, the stage, your half, the tray with the hand) · hub (HUD).

   A tap is an engine ACTION or it is refused BY NAME (the engine's own reason, on a chip over the card). The states (rest, select,
   pay, attack, defend, arsenal, the pitch order, inspect) are SCREENS-TABLE.md's T1-T10. Whatever the engine asks that this table
   cannot draw is a plain OPTIONS sheet of the legal answers (ui/panels.js), so the game never dead-ends.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUITable = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {};
const html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
const K = root.DawnUICard || {};
const SH = root.DawnUIPanels || {};
const {Arena, Bout, Marks, ctrChips, arenaFit, markedCard, held} = root.DawnUIArena || (typeof require === "function" ? require("./arena.js") : {});   /* the permanents' row and its waiting slots (ui/arena.js, v9.07) */
const CO = root.DawnUICoach || {};      /* the Coach beside your hand, and "the story is told" (ui/coach.js, V5) */
const CHAN = root.DawnUIChannel || {};   /* THE CHANNEL BUTTON (ui/channel.js, Alpha M4); absent, the primary is a plain button */
/* THE PAGER (ui/pager.js, DawnUIPager): the three pages' order and the gesture runtime, re-exported below */
/* THE PURE HALF (ui/model.js, DawnUIModel, v7.39): view + legal -> plain data; re-exported below */
const MD = root.DawnUIModel || (typeof require === "function" ? require("./model.js") : {});
const {model, pillOf, permsOf, firstName, heroName, cap} = MD;
const PGR = root.DawnUIPager || (typeof require === "function" ? require("./pager.js") : {});
const {PAGES, HOME, HOME_I, PAN, restX, pagerX, pagerLand, pagerAxis, makePager} = PGR;


/* a decision has OPENED for this seat: pay, defend, the arsenal step, an engine prompt, a plain options sheet */
const asksMe = m => !!(m.pay || m.defending || m.arsStep || m.pitchStep || m.prompted || m.sheet);

/* ---------- the Preact half ---------- */

const W_HAND = [80, 112], W_MAT = [44, 61];
const RAIL_WHERE = {arsenal: "Your arsenal, face down to them", gear: "Your equipment", ability: "Your equipment's ability", hero: "Your hero's ability", grave: "In your graveyard", banish: "Banished"};
const holdMs = () => root.DawnUITune ? root.DawnUITune.get("read") : 1000;   /* Alpha M4 (ALPHA §1, user): a card preview is a 1 s hold (or the player's own, ui/tune.js); the card wears `.holding` while it charges */

/* TAP vs HOLD (PHONE rule 9, SCREENS-TABLE 2): a press paints at once (boot.js); the tap commits on pointer-up, a hold of
   `holdMs()` opens the card instead, a drag past 8 px (a scroll) is neither */
/* J56: a tap commits on pointer-up, so the browser's own click for that same touch lands a moment later on whatever the tap just drew
   under the finger: a sheet's veil (which closed the soul browser as it opened) or a card in it. Each committed tap eats the one click
   that follows it at that spot, inside GHOST_MS; any other click, or a later one, goes through */
const GHOST_MS = 700;
let ghost = null;
function ghostEat(e){
  const g = ghost; if(!g || e.detail === 0) return;
  ghost = null;
  if(Date.now() - g.at < GHOST_MS && Math.abs(e.clientX - g.x) < 24 && Math.abs(e.clientY - g.y) < 24){ e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); }
}
if(root.document && root.document.addEventListener) root.document.addEventListener("click", ghostEat, true);

function press(tap, hold){
  const of = e => e.currentTarget.__press;
  const unlit = s => { if(s && s.el) s.el.classList.remove("holding"); };
  const end = e => { const s = of(e); if(s){ clearTimeout(s.t); s.live = false; unlit(s); } };
  return {
    onPointerDown: e => { const s = {x: e.clientX, y: e.clientY, live: true, held: false, t: null, el: hold ? e.currentTarget : null};
      if(hold){ s.t = setTimeout(() => { unlit(s); if(s.live){ s.held = true; hold(); } }, holdMs()); s.el.classList.add("holding"); }
      e.currentTarget.__press = s; },
    onPointerMove: e => { const s = of(e); if(s && s.live && (Math.abs(e.clientX - s.x) > 8 || Math.abs(e.clientY - s.y) > 8)){ clearTimeout(s.t); s.live = false; unlit(s); } },
    onPointerUp: e => { const s = of(e); if(!s) return; clearTimeout(s.t); unlit(s); const go = s.live && !s.held; e.currentTarget.__press = null; if(go && tap){ ghost = {at: Date.now(), x: e.clientX, y: e.clientY}; tap(); } },
    onPointerCancel: end, onPointerLeave: end,
    onContextMenu: e => e.preventDefault()
  };
}

/* THE DESKTOP HAND (R6, J59): a real mouse hovers and a keyboard Tabs; a phone does neither, so both are asked of the POINTER
   (hover + fine), never the width, and a phone's markup does not change by one attribute. A hand or rail card then (1) takes Tab focus and
   Enter / Space does what a tap does, "i" what a hold does (the inspect), and (2) shows a larger copy beside the row while hovered or
   focused. The copy is DOM-only, outside the stage, with no data-uid / data-b (the director resolves [data-uid] by querySelector). */
const fineMouse = () => { try { return !!(root.matchMedia && root.matchMedia("(hover: hover) and (pointer: fine)").matches); } catch(e){ return false; } };
let zoom = null;
function zoomOff(){ if(zoom){ clearInterval(zoom.t); if(zoom.el.parentNode) zoom.el.parentNode.removeChild(zoom.el); zoom = null; } }
function zoomOn(src){
  zoomOff();
  const doc = root.document;
  if(!src || !doc || !doc.body) return;
  const c = src.cloneNode(true), r = src.getBoundingClientRect();
  [c].concat([].slice.call(c.querySelectorAll("[data-uid],[data-b],[data-tap],[tabindex]"))).forEach(e => { ["data-uid", "data-b", "data-tap", "tabindex", "role", "aria-label"].forEach(a => e.removeAttribute(a)); });
  c.setAttribute("aria-hidden", "true");
  c.className = c.className.replace(/\b(ready|refused|pressed|holding|sel|blk)\b/g, "").trim() + " hzoom";
  doc.body.appendChild(c);   /* its size is CSS's (--w on .hzoom: a share of the visible height); the box is read back, never a viewport size */
  const w = c.offsetWidth, h = c.offsetHeight, vw = doc.documentElement.clientWidth;
  c.style.left = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2)) + "px";
  c.style.top = Math.max(8, r.top - h - 46) + "px";   /* J462: the pill hangs under this card, the name (two lines at most) over that one */
  zoom = {el: c, t: setInterval(() => { if(!src.isConnected) zoomOff(); }, 250)};
}
function deskHand(tap, hold){
  const p = press(tap, hold);
  if(!fineMouse()) return p;
  const down = p.onPointerDown, leave = p.onPointerLeave;
  return Object.assign(p, {
    tabIndex: 0, role: "button",
    onPointerDown: e => { zoomOff(); down(e); },
    onPointerEnter: e => { if(e.pointerType === "mouse") zoomOn(e.currentTarget); },
    onPointerLeave: e => { zoomOff(); leave(e); },
    onFocus: e => { if(e.currentTarget.matches && e.currentTarget.matches(":focus-visible")) zoomOn(e.currentTarget); },
    onBlur: zoomOff,
    onKeyDown: e => {
      if(e.key === "Enter" || e.key === " "){ e.preventDefault(); zoomOff(); if(tap) tap(); }
      else if((e.key === "i" || e.key === "I") && hold){ e.preventDefault(); zoomOff(); hold(); }
    }
  });
}

/* the stage: the card being paid for, or the link on the chain with its wall, the stack rail, earlier links; what it costs / hits for */
const coachCard = m => html`<${CO.Call} call=${m.coach} at=${m.coachAt} log=${m.coachLog} pips=${(m.you.ap || 0) + (m.you.coins || 0) + 3 * (m.you.ctrs || []).length}/>`;
function Stage(p){
  const m = p.m, F = K.Face, LA = root.DawnUILastAct;
  return html`<section class="centre" data-b="stage">
    <div class="atk anchor" data-anchor="chain" aria-hidden="true"><div class="cd chain" style="transform:none"></div></div>
    <div class="wall anchor long" data-anchor="wall" aria-hidden="true"><div class="cd block" style="transform:none"></div></div>
    ${m.stage.ask ? null : html`<div class=${"pill" + (m.stage.hot ? " hot" : "")} data-b="pill">${/ step$/.test(m.stage.pill) ? html`${m.stage.pill.slice(0, -5)}<span class="stp">\u00a0step</span>` : m.stage.pill}</div>`}
    ${m.links.length ? html`<div class="links" data-b="links">${m.links.map((c, i) => html`<${F} key=${c.uid || i} card=${c} cls="link" place="none" b=${"link-" + i} style=${i ? "margin-left:-22px" : undefined} on=${p.on.inspect(c, "An earlier link on the chain")}/>`)}</div>` : null}
    ${m.rail ? html`<div class="stackrail" data-b="stack"><span class="lab">Stack</span><${F} card=${m.rail.card} cls="block" place="none" tap b="stack-card" on=${p.on.inspect(m.rail.card, "On the stack · played by " + m.rail.who)}/><div class="who">${m.rail.who}<br/>${m.rail.kind}</div></div>` : null}
    ${m.crail ? html`<div class="railbox"><div class=${"crail" + (m.stage.ask ? " l" : "") + (m.crail.brk ? " brk" : "") + (m.chain && m.chain.ga && m.crail.items.length >= 4 ? " ga" : "")} data-b="crail" role="img" aria-label=${m.crail.brk || ("Chain of " + m.crail.items.length + (m.crail.note ? ", " + m.crail.note : ""))}><span class="row"><span class="tit">Chain</span>${m.crail.more ? html`<span class="cnt">×${m.crail.items.length}</span>` : null}${m.crail.items.slice(-10).map((x, i) => html`${i ? html`<i class="ln"></i>` : null}<i key=${x.n} class=${"lk" + (x.mine ? "" : " opp") + (x.isNew ? " new" : "") + (x.old ? " old" : "")} data-b=${"crail-" + x.n} title=${x.name}>${x.n}</i>`)}</span>${m.crail.note ? html`<span class="nx">${m.crail.note}</span>` : null}</div></div>` : null}
    ${m.crail && m.crail.brk ? html`<div class="cbrk" data-b="crail-brk">${m.crail.brk}</div>` : null}
    <div class="saybox">${m.stage.ask ? html`<div class="ask" data-b="ask">${m.stage.ask}</div>` : null}
    ${m.cue ? html`<div class=${"pband" + (m.cue.up ? " up" : "") + (m.cue.brk ? " brk" : "")} data-b="pband" key=${"cue" + (m.cue.brk ? "x" : m.cue.up ? "o" : "y")} role="status">${m.cue.brk ? null : html`<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8l7 7 7-7"/></svg>`}<b>${m.cue.word}</b>${m.clk ? html`<${root.DawnUIRope.Count} k=${m.clk}/>` : null}</div>` : m.clk ? html`<${root.DawnUIRope.Count} k=${m.clk} bare/>` : null}
    ${m.hit && m.hit.kind === "cost" ? html`<div class="hit" data-b="hit"><div class="lab">Cost</div>
      <div class="cost-coins">${Array.from({length: m.hit.need}, (_, i) => i < m.hit.have ? html`<span class="coin">1</span>` : html`<span class="coin off"></span>`)}</div>
      <div class=${"paid" + (m.hit.have < m.hit.need ? " short" : "")}>Paid ${Math.min(m.hit.have, m.hit.need)}/${m.hit.need}</div>
      ${m.hit.tip ? html`<div class="tip" data-b="pay-tip">Tap a hand card to pitch it. It pays its top-left number.</div>` : null}</div>` : null}
    ${m.hit && m.hit.kind === "hit" ? html`<div class="hit" data-b="hit"><div class="lab" style=${m.hit.n === 0 ? "visibility:hidden" : undefined}>${m.hit.dealt ? "Dealt" : "Hit for"}</div>${m.hit.n === 0 ? html`<div class="n zero nohit">No hit</div>` : html`<div class="n">${m.hit.n}</div>`}
      ${m.hit.eq ? html`<div class=${"eq" + (m.hit.eq.d ? "" : " z")} data-b="eq"><span class="p">${m.hit.eq.p}</span>−<span class="d">${m.hit.eq.d}</span></div>` : null}</div>` : null}</div>
    ${m.last && LA && !m.chain && !m.staged && !m.rail && !m.over ? html`<div class="lastbox"><${LA.Plate} act=${m.last} me=${m.seat} on=${p.on.last}/></div>` : null}
    ${m.coachAt === "centre" ? coachCard(m) : null}
    ${m.staged ? html`<div class="atk" data-b="staged"><${F} card=${m.staged.card} cls="chain staged" place="chain" tap b="staged-card" on=${p.on.inspect(m.staged.card, "Being played")}><span class="costring">${m.staged.need}</span><//></div>` : null}
    ${m.chain ? html`<div class=${"atk" + (m.chain.mine ? " mine" : "") + (m.chain.lone ? " lone" : "")} data-b="attack"><${F} card=${m.chain.card} pow=${m.chain.pow} cls="chain" place="chain" tap b="attack-card" on=${p.on.inspect(m.chain.card, m.where)}/>${m.chain.ga ? html`<span class="gatag" data-b="goagain">Go again</span>` : null}${m.chain.onHit ? html`<button class="onhit" data-tap data-b="onhit" aria-label="What happens if this hits" onClick=${p.on.onHit}><span>On hit${m.chain.onHit.n > 1 ? " ×" + m.chain.onHit.n : ""}</span></button>` : null}</div>` : null}
    ${m.wall.length ? html`<div class=${"wall" + (m.wall.length > 2 ? " long" : "")} data-b="wall" style=${"--wn:" + m.wall.length}>${m.wall.map((c, i) => html`<${F} key=${c.uid} card=${c} cls=${"block blk" + (m.wallAct && m.wallAct[c.uid] ? " " + m.wallAct[c.uid] : "")} place="block" tap b=${i ? "blocker-" + i : "blocker"} on=${p.on.wall(c)}>${c.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${c.def}</span>` : null}<//>`)}</div>` : null}
  </section>`;
}

function Table(p){
  const m = p.m, F = K.Face, B = K.Back, on = p.on, primary = m.primary, pay = m.pay;
  /* the rail's step is uniform; the extras start 10 px further on (ui/table.css .xr.first) */
  const xr = i => i >= m.hand.length && (m.xtra || []).length ? 10 : 0;
  const handX = i => "calc(var(--gut) + " + i + " * (var(--cw-hand) + var(--gap-card)) + var(--cw-hand) / 2 - " + (m.sl - xr(i)) + "px)";
  const at = m.ref && m.ref.at && m.ref.at.k === "hand" ? m.ref.at.i : null;
  const railAll = m.hand.concat(m.xtra || []);
  const selI = m.selUid != null ? railAll.findIndex(x => x.card.uid === m.selUid) : -1;
  const left = i => "calc(var(--gut) + " + i + " * (var(--cw-hand) + var(--gap-card)) - " + (m.sl - xr(i)) + "px)";
  const plate = (i, inner, l) => html`<div class=${"peek" + (l ? " l" : "")} data-b="peek" style=${"left:" + (l ? left(i) : "min(calc(100% - 66px), max(66px, " + handX(i) + "))") + ";bottom:" + (m.targets || m.routes ? "calc(var(--h-hub) + var(--h-hand) + 84px)" : "calc(var(--h-hub) + var(--ch-hand) + 26px)")}>${inner}</div>`;
  /* REORDER YOUR HAND (ALPHA §5): ‹ › on the selected card's plate, and on a hand card's REFUSAL plate too (J36, tester 2026-12-05:
     "cards should be able to be reordered on the opponent's turn" — there a tap selects nothing, it explains why it can't be played, so the
     arrows ride on that explanation; a move keeps the plate on the card it moved) */
  const ord = (i, keep, l) => i < m.hand.length && m.hand.length > 1 ? html`<span class=${"ord" + (l ? " l" : "")}>
      <button class="ordb" data-tap data-b="ord-left" aria-label="Move it left" disabled=${i === 0} onClick=${() => on.order(i, -1, keep)}><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5L7.5 12L15 19.5"/></svg></button><button class="ordb" data-tap data-b="ord-right" aria-label="Move it right" disabled=${i === m.hand.length - 1} onClick=${() => on.order(i, 1, keep)}><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5L16.5 12L9 19.5"/></svg></button></span>` : null;
  /* THE TARGET CHOOSER (J19): one chip per attack-target, over the top of the tray, in the thumb's reach; the chosen one is lit */
  const tg = m.targets, tgOn = tg && tg.find(t => t.on), rt = m.routes;
  /* THE ROUTE CHOOSER (M6 J19 row): a card whose play and hand ability are both legal says which, in the same place and shape (above the targets) */
  const rtRows = rt ? html`<div class="cap" data-b="route-cap">${rt[0].cap}</div>
      <div class="row" data-b="routes">${rt.map((t, i) => html`<button key=${t.spec} class=${"tgt" + (t.on ? " on" : "")} data-tap data-b=${"route-" + i} role="radio" aria-checked=${t.on ? "true" : "false"} onClick=${() => on.route(t.spec)}>
        <b>${t.name}</b><small>${t.note}</small></button>`)}</div>` : null;
  const chooser = (tg || rt) && m.page === HOME ? html`<div class="tgts" data-b=${tg ? "targets" : "route-box"} role="radiogroup" aria-label=${tg ? "Attack target" : "Play or ability"}>
      ${rtRows}${tg ? html`<div class="cap" data-b="target-cap">${tg[0] && tg[0].arc ? "Target" : "Attack target"}${tgOn && !tgOn.open && !tgOn.arc ? html`<span class="hint" data-b="target-hint"> · can’t be blocked</span>` : null}</div>
      <div class="row">${tg.map((t, i) => html`<button key=${t.spec} class=${"tgt" + (t.on ? " on" : "") + (t.ok ? "" : " dis")} data-tap data-b=${"target-" + i} role="radio" aria-checked=${t.on ? "true" : "false"} disabled=${!t.ok} onClick=${() => on.tgt(t.spec)}>
        <b>${t.name}</b><small>${t.kind === "hero" ? "Hero" : t.kind === "ally" ? "Ally" + (t.life != null ? " · " + t.life + " life" : "") : "Permanent"}</small></button>`)}</div>` : null}
    </div>` : null;
  /* the side pages: the mat (ui/mat.js, DawnUIMat) when it is loaded, else a plain stand-in so the pager runs without it */
  const MV = root.DawnUIMat;
  const matPage = who => MV && MV.Mat && m.mats && m.mats[who] ? html`<${MV.Mat} m=${m.mats[who]} on=${on.mat} page=${m.page}/>`
    : html`<section class=${"mat-page " + who} data-b=${"mat-" + who}><div class="mat-ph">${who === "you" ? "Your board" : "Their board"}</div></section>`;
  const slot = (id, inner) => html`<section class=${"pg pg-" + id} data-b=${"page-" + id} key=${id}>${inner}</section>`;
  /* THE DUEL (P19, the Melee look-back): the two heroes face each other behind the play, theirs above the seam and yours below, the
     way the F4 sit-down shows them; the one whose turn it is burns brighter (opacity only). Public faces only: nothing hidden is hinted. */
  const duel = html`<div class="duel" aria-hidden="true" data-b="duel">${[1, 0].map(i => { const s = m.bout[i]; return s.art ? html`<i key=${i} class=${"d " + (i ? "o" : "y") + (s.turn ? " turn" : "")} data-b=${"duel-" + (i ? "opp" : "you")} style=${"background-image:url(" + s.art + ")"}></i>` : null; })}</div>`;
  const tablePage = html`<main class="world" data-b="world">${duel}
      <section class=${"half opp" + (m.lit === 1 - m.seat ? " lit" : "")} data-b="opp-half">${m.clk && m.clk.two ? html`<${root.DawnUIRope.Cord} k=${m.clk} foe/><${root.DawnUIPair.Foe} k=${m.clk}/>` : null}
        <div class="mkrow"><${Marks} h=${m.opp} b="opp-ap" cb="opp-coins" eb="opp-hctrs" on=${on}/>${m.open ? html`<${root.DawnUIOpenHand.Row} o=${m.open} onOpen=${on.openHand}/>` : html`<div class=${"hf" + (m.faces ? " faces" : "")} data-b="their-hand">${m.faces ? m.faces.map((x, i) => html`<${F} key=${x.card.uid} card=${x.card} cls=${"hb" + (x.ars ? " ars" : "")} place="none" tap b=${"their-" + i} on=${on.foe(x.card, x.ars ? "In their arsenal" : "In their hand")}/>`) : Array.from({length: m.opp.handN}, () => html`<${B} cls="hb"/>`)}</div>`}</div>
        <${Arena} h=${m.opp} who="opp" on=${on} held=${on.held} fit=${on.fit}/>
      </section>
      <${Stage} m=${m} on=${on}/>
      <section class=${"half you" + (m.lit === m.seat ? " lit" : "")} data-b="you-half">${m.clk ? html`<${root.DawnUIRope.Cord} k=${m.clk}/>` : null}
        <${Arena} h=${m.you} who="you" on=${on} point=${m.point} held=${on.held} fit=${on.fit}/>
        <div class="mkrow"><${Marks} h=${m.you} b="ap" cb="coins" eb="you-hctrs" on=${on}/></div>
        ${m.coachAt === "hand" || m.coachAt === "line" ? coachCard(m) : null}
      </section>
      <section class="tray" data-b="tray"><div class="handrow" data-b="handrow" onScroll=${on.scroll}>
        ${m.hand.map((x, i) => html`<${F} key=${x.card.uid} card=${x.card} cls=${"hand " + x.state + (at === i ? " refused" : "") + (m.point === String(x.card.uid) ? " coachpt" : "")} place="hand" fresh=${m.fresh.has(x.card.uid)} tap b=${"hand-" + i} w=${W_HAND[0]} h=${W_HAND[1]} live=${x.live} on=${on.hand(x.card, i)}>
          ${x.state === "blk" && x.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${x.def}</span>` : null}
          ${x.state === "pitched" ? html`<span class="badge pt">Pitched</span>` : null}<//>`)}
        ${(m.xtra || []).map((x, k) => { const i = m.hand.length + k; return html`<${F} key=${x.key} card=${x.card} cls=${"hand xr " + x.state + (k === 0 ? " first" : "") + (at === i ? " refused" : "") + (m.point === String(x.card.uid) ? " coachpt" : "")} place="hand" tag=${x.tag} fresh=${m.fresh.has(x.key)} tap b=${"rail-" + k} w=${W_HAND[0]} h=${W_HAND[1]} def=${x.def} live=${x.live} on=${on.rail(x, i)}>
          ${x.state === "blk" && x.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${x.def}</span>` : null}${ctrChips(x.ctrs, "rail-ctrs-" + k)}<//>`; })}
      </div></section>
    </main>
    <footer class="hub" data-b="hub">${on.bar || html`
      ${m.insp || m.menu ? html`<span style="width:44px;flex:none"></span>` : html`<button class="btn sec sq" data-tap data-b="hub-left" aria-label=${pay ? (m.payCancel || "Cancel the play") : "Menu"} onClick=${pay ? on.cancel : on.menu}><svg class="ico"><use href=${pay ? "#i-x" : "#i-menu"}/></svg></button>`}
      ${CHAN.ChannelButton ? html`<${CHAN.ChannelButton} cls=${"btn primary" + primary.cls + (primary.prio ? " prio" : "") + (primary.disabled ? " dis" : "")} b="primary" label=${primary.label} sub=${primary.sub} disabled=${primary.disabled}
          ms=${primary.hold || 0} tone=${primary.tone} armKey=${primary.label + "|" + (primary.hold || 0) + primary.tone} onFire=${on.primary}/>`
        : html`<button class=${"btn primary" + primary.cls + (primary.prio ? " prio" : "") + (primary.disabled ? " dis" : "")} data-tap data-b="primary" disabled=${primary.disabled} onClick=${on.primary}>${primary.label}${primary.sub ? html`<small class="chsub">${primary.sub}</small>` : null}</button>`}
      ${m.insp || m.menu ? html`<span style="width:44px;flex:none"></span>` : html`<button class="btn sec sq" data-tap data-b="hub-right" aria-label="Open the life pad" title="Life pad" onClick=${on.pad}><svg class="ico"><use href="#i-pad"/></svg></button>`}`}
    </footer>`;
  const pages = {you: slot("you", matPage("you")), table: slot("table", tablePage), opp: slot("opp", matPage("opp"))};
  return html`<div class="stage" data-state=${m.insp ? "t10" : m.pay ? "t3" : "t1"} data-page=${m.page}>
    <${Bout} m=${m} onPad=${on.pad} onPor=${on.por} page=${m.page}/>
    <div class="pager" data-b="pager" ref=${on.pgRef}><div class="track" data-b="track">${PAGES.map(id => pages[id])}</div></div>
    ${chooser}
    ${selI >= 0 && !m.ref ? plate(selI, html`${ord(selI, false, m.plateL)}<span class=${"name" + (m.plateL ? " l" : "")}>${railAll[selI].card.name}</span>`, m.plateL) : null}
    ${m.ref ? html`${at != null ? plate(at, ord(at, true, false)) : null}<div class=${"peek rs" + (at != null ? " up" : "")} data-b="why" role="status"><span class="reason">${m.ref.text}</span></div>` : null}
    ${m.note && !m.ref ? html`<div class="qpnote" data-b="quickpay-note" role="status">${m.note}</div>` : null}
    ${m.pile && SH.Pile ? (m.pile.pitch
      ? html`<${SH.Pile} pitch=${true} title=${m.pile.title} cards=${m.pitchZone} order=${m.pitchCan ? on.pitchMove : null} onDone=${m.pile.step ? on.pitchDone : null} onInspect=${on.pileInspect} onClose=${m.pile.step ? null : on.closePile}/>`
      : html`<${SH.Pile} title=${m.pile.title} cards=${m.pile.cards} whole=${m.pile.whole} note=${m.pile.note} mark=${m.pile.mark} onInspect=${on.pileInspect} onClose=${on.closePile}/>`) : null}
    ${m.insp ? html`<${SH.Inspect} card=${m.insp.card} where=${m.insp.where} onClose=${on.close}/>` : null}
    ${m.menu ? html`<${SH.Menu} onClose=${on.close} onNew=${on.newGame}/>` : null}
    ${on.anc && root.DawnUIAnnounce ? html`<${root.DawnUIAnnounce.Announcer} ...${on.anc}/>` : null}
    ${on.prompt && root.DawnUISheets ? html`<${root.DawnUISheets.Sheet} key=${on.prompt.key} prompt=${on.prompt.p} view=${on.prompt.view} onAnswer=${on.answer} director=${on.anc && on.anc.director} coach=${m.coachAt === "sheet" ? coachCard(m) : null}/>` : null}
    ${m.sheet ? html`<${SH.Options} sheet=${m.sheet} onAct=${on.act} coach=${m.coachAt === "sheet" ? coachCard(m) : null}/>` : null}
    ${m.clk && (on.prompt || m.sheet || m.insp || m.pile || m.page !== HOME) ? html`<${root.DawnUIRope.Top} k=${m.clk}/>` : null}
    ${m.clk && m.clk.two ? html`<${root.DawnUIPair.Bench} k=${m.clk}/>` : null}
  </div>`;
}

/* the live table: the session's state in, one render per board push; the view is rebuilt from it each time */
/* is there more of the hand past the right edge? (J417) */
function handMore(){ const r = root.document && root.document.querySelector('[data-b="handrow"]'); if(r) r.parentNode.classList.toggle("more", r.scrollWidth - r.clientWidth - r.scrollLeft > 12); }
function Live(p){
  const s = p.session, J = root.DawnJudge, me = s.seat, W = p.watch;   /* W: a replay (ui/replay.js): its bar in the hub, its eyes, taps that only read; nothing is asked and nothing is sent */
  const st = useState(s.state()), state = st[0], setState = st[1];
  const us = useState({sel: null, insp: null, ref: null, sl: 0, pile: null}), ui = us[0], setUi = us[1];
  const pgs = useState(HOME), pgNow = pgs[0], setPg = pgs[1];
  useEffect(() => s.subscribe(setState), [s]);
  useEffect(() => s.onOpen ? s.onOpen(() => bump()) : undefined, [s]);   /* their open hand (ui/openhand.js) */
  /* THE DIRECTOR AND THE ANNOUNCER (ui/director.js, ui/announce-view.js). State is true at t=0; beats only dress it: the
     life number and bar stay at the pre-hit value until the hit's contact frame (`holds`), a real hand node is hidden
     while its card flies and shown when it lands. Nothing here gates an input. */
  const bump = (st2 => () => st2[1](n => n + 1))(useState(0));
  const ref = useRef(null);
  if(!ref.current){
    const r = ref.current = {sl: 0, memo: null, medalKey: null, medalTimer: null, restMedal: null, holds: [[], []], rects: new Map(), held: held(me), last: {act: null, atk: null}, lit: {on: new Set()}, api: {current: null}, buffer: [], hear: null, dir: null, layout: null, sub: null};
    /* ONE director for the whole app when the router has made one (its speed setting then reaches the table's beats) */
    /* the paying hint ("Tap a card in your hand to pitch it") shows for a player's first three games (a per-viewer convenience: no storage, no hint is fine) */
    const tipKey = "dawn.tip.pay", tipN = () => { try { return +root.localStorage.getItem(tipKey) || 0; } catch(e){ return 0; } };
    r.tipOn = tipN() < 3;
    r.tipSeen = () => { if(r.tipCounted) return; r.tipCounted = true; try { root.localStorage.setItem(tipKey, String(tipN() + 1)); } catch(e){} };
    r.dir = p.director || (root.DawnUIApp && root.DawnUIApp.director && root.DawnUIApp.director()) || null;
    if(!r.dir && root.DawnUIDirector){ r.dir = root.DawnUIDirector.create({root: root.document}); r.own = true; }
    if(root.DawnUIAudio && root.DawnUIAudio.init) root.DawnUIAudio.init();
    if(root.DawnUILayout) r.layout = root.DawnUILayout.create(() => root.document.querySelector(".stage"), me, r.rects);
    /* THE PAGER: the page the table shows. A sheet, a decision or the app's overlays own the touch, the keys and the wheel (r.paused is the app's) */
    r.live = {ui: null, paused: false};
    r.pager = makePager({root, onPage: (id, how) => { setPg(id); if(p.onPage) p.onPage(id, how); },
      off: () => !!(r.live.paused || r.live.ui && (r.live.ui.insp || r.live.ui.menu || r.live.ui.pile) || r.live.sheeted) });
    /* the handle the router and the drives hold: go(page), g (the pager's live state: page, moving), inspect(card, where) */
    if(p.pager){ p.pager.go = (id, how) => r.pager.go(id, how || "pop"); p.pager.g = r.pager.g; }
    /* flights resolve only inside the table page: while a mat page shows (settled), a table box is "offscreen" and nothing flies to it */
    if(r.layout) r.layout.offscreen = () => r.pager.g.page !== HOME && !r.pager.g.moving;
    const names = s.names.map(heroName);
    /* the medallion at rest: the pose and the face the state says (yours at 0/360, theirs at 180), whichever beat just ended */
    r.restMedal = () => { const md = root.document.querySelector('[data-b="medal"]'); if(!md || md.getAnimations().length) return;
      md.style.transform = r.medalMine ? "" : "rotateY(180deg)"; md.setAttribute("data-rest", r.medalMine ? "you" : "opp"); };
    /* the game stands somewhere else now (a replay's jump, a move taken back): what was still being told belongs to a moment that is gone */
    r.afresh = () => { if(r.dir) r.dir.tapThrough(); const q = r.api.current && r.api.current.pile; if(q) q.clear(); r.holds = [[], []]; r.held = held(me); };
    r.hear = step => {
      if(step.action && step.action.t === "back"){ r.afresh(); r.last = {act: null, atk: null}; return bump(); }
      const AV = root.DawnUIAnnounce; if(!AV || !r.api.current) return;
      const ds = AV.beatsFor(step, me, {names});
      if(r.held.hear(ds)) bump();
      if(ds.length && r.rest) r.rest.heard();
      ds.forEach(d => { if(d.kind === "hit" || d.kind === "ko" || d.kind === "lifegain") r.holds[d.side].push({from: d.from, d}); });
      ds.forEach(d => { if(r.layout) r.layout.extras = (d.extras || []).length; r.api.current.play([d]); });
      if(r.layout) r.layout.extras = 0;
    };
    /* subscribed at once, so a step heard before the announcer has mounted waits instead of being lost */
    r.sub = s.onStep(step => { if(r.api.current) r.hear(step); else r.buffer.push(step); });
    /* THE STORY IS TOLD (V5, ui/coach.js): the Coach speaks and the notices step back only when no beat is playing */
    if(CO.restOf && r.dir && r.dir.idle) r.rest = CO.restOf({idle: r.dir.idle, depth: r.dir.depth, onChange: () => bump()});
    if(s.onJump) s.onJump(steps => { r.afresh(); r.last = W.last(steps, names); });
    /* THE LINGER: a local AI's next move waits while the director still has beats to play (ui/session.js holdWhile) */
    if(s.holdWhile) s.holdWhile(() => !!(r.dir && r.dir.depth && r.dir.depth() > 0));
  }
  const RT = ref.current;
  useEffect(() => { RT.restMedal(); const b = RT.buffer.splice(0); b.forEach(RT.hear); return () => { if(RT.sub) RT.sub(); RT.sub = null; if(RT.rest) RT.rest.dispose(); if(s.holdWhile) s.holdWhile(null); if(RT.pager) RT.pager.dispose(); if(p.pager) p.pager.go = null; if(RT.own && RT.dir && RT.dir.dispose) RT.dir.dispose(); }; }, [s]);
  /* where the hand cards are, remembered for a flight from a card that has already left the row: read only when the hand
     changed (not on every render), once, after it was laid out */
  const handSig = state.sides[me].hand.map(c => c.uid).join(",");
  useEffect(() => { const st0 = root.document.querySelector(".stage"); if(st0 && root.DawnUILayout) root.DawnUILayout.remember(st0, RT.rects); }, [handSig]);
  /* THE HAND GOES ON (J417): while cards wait past the right edge the row fades there (ui/feel.css); at its end, or when all of it fits, nothing is drawn */
  useEffect(handMore); useEffect(() => { root.addEventListener("resize", handMore); return () => root.removeEventListener("resize", handMore); }, []);
  /* THE COACH'S RING MUST BE SEEN (J126): a ringed card that sits past the tray's edge (Death Dealer, 393x852) scrolls into view,
     sideways only, once per call (the key is the point and the hand) so a player who scrolls away is not dragged back. */
  const pointKey = p.point != null ? String(p.point) + "|" + handSig : "";
  useEffect(() => { if(!pointKey) return; const t = setTimeout(() => { const el = root.document.querySelector(".cd.coachpt"); if(el && el.scrollIntoView) el.scrollIntoView({inline: "center", block: "nearest", behavior: "smooth"}); }, 120); return () => clearTimeout(t); }, [pointKey]);
  useEffect(() => { if(!ui.ref) return; const t = setTimeout(() => setUi(u => u.ref === ui.ref ? {...u, ref: null} : u), 2400); return () => clearTimeout(t); }, [ui.ref]);
  useEffect(() => { if(!ui.note) return; const t = setTimeout(() => setUi(u => u.note === ui.note ? {...u, note: null} : u), 6000); return () => clearTimeout(t); }, [ui.note]);
  /* the practice clock says what it did and why (ui/rope.js); a default has moved the game on, so nothing stays selected */
  useEffect(() => s.timer ? s.timer.onSay(x => setUi(u => ({...u, note: x.text, ...(x.kind === "default" ? {sel: null, ref: null} : {})}))) : undefined, [s]);
  /* both hands lie open (B6c): said once, after the clock has had its word; not to a player who found it already */
  useEffect(() => { const R = s.rules && s.rules(), O = root.DawnUIOpenHand; if(!R || !R.open || !O || s.resumed) return; const t = setTimeout(() => setUi(u => u.pile || u.note ? u : {...u, note: O.TELL}), s.timer ? 6800 : 900); return () => clearTimeout(t); }, [s]);
  /* a move asked back (ui/takeback.js): how it ended is said on the table, and nothing stays picked from before */
  useEffect(() => { const t = s.takeback && s.takeback(); return t ? t.on(() => { const x = t.state(), say = k => root.DawnUITakeBack.SAID[k](heroName(s.names[1 - me])); if(!x) return;
    if(!x.said) return setUi(u => u.note && (u.note === say("off") || u.note === say("no")) ? {...u, note: null} : u);   /* a new question: the last one's answer is old (J506) */
    t.heard(); setUi(u => ({...u, note: say(x.said), sel: null, ref: null, ...(/done|gave/.test(x.said) ? {pile: null, insp: null, tgt: null, order: null, route: null, porder: null} : {})})); }) : undefined; }, [s]);
  /* QUICK PAY IS FOUND (J131, J182: asked twice after it shipped): the first time the table plays a card by itself it says so, once per device.
     Not under a tutorial tip: the mark is kept for the next one, so the line is never spent unseen. */
  const sayQuickPay = () => { const F = root.DawnUIFlow; if(!F || !F.store || F.store(F.K_PAY_SAID) === "1" || root.document.querySelector('[data-b="tip"]')) return;
    F.store(F.K_PAY_SAID, "1"); setUi(u => ({...u, note: "Quick pay played it for you. Turn it off in the Menu."})); };
  /* the row's width and height change with the phone (a turn, a band): watched, and the model is rebuilt when the fit moves (J190) */
  useEffect(() => { const el = root.document.querySelector('[data-b="you-arena"]'); if(!el) return;
    const read = () => { const f = arenaFit(el); if(f !== null && f !== RT.fit){ RT.fit = f; bump(); } };
    read();
    if(!root.ResizeObserver) return;
    const ro = new root.ResizeObserver(read); ro.observe(el); return () => ro.disconnect(); }, [s]);
  const game = root.DawnGame;
  const L = a => J.legal(state, a, me);
  /* an ATTACK says its target: a card from the hand, the arsenal or a pile, a weapon's swing, an ally's or an aura's attack (a weapon's
     type line carries no "Attack" and an arena attack is an ability, so those two are asked of the gear and the judge). The list is
     the judge's (`targets`, CR 1.4.5): the hero first, then each ally / Spectra permanent; `spec` is what rides on the action. */
  const targetsFor = (a, card) => {
    const T = J.targets(state, 1 - me, null);
    if(T.length < 2) return null;
    const sd = state.sides[me], uid = a.uid;
    const swing = a.t === "activate" && a.from !== "hand" && a.from !== "hero" && !/^(gp|hpow)/.test(String(uid))
      && ((sd.gear || []).some(g => g && g.uid === uid && (/weapon/i.test(g.tt || "") || (g.ty || []).indexOf("Weapon") >= 0)) || !!J.boardAttackOf(state, me, uid));
    /* J35: a card that deals arcane damage to "any target" is asked the same way — the hero or one of their allies (`parser.arcAnyTarget`) */
    const arc = !swing && a.t === "play" && !!root.DawnParser.arcAnyTarget && root.DawnParser.arcAnyTarget(card);
    if(!swing && !arc && !(a.t === "play" && root.DawnParser.isAttack(card))) return null;
    const T2 = arc ? T.filter(t => t._target.kind === "hero" || t._target.kind === "ally") : T;
    if(T2.length < 2) return null;
    return T2.map(t => { const kind = t._target.kind;
      return {spec: J.targetSpec(t), kind, name: kind === "hero" ? heroName(s.names[1 - me]) : firstName(t.name), life: t._life != null ? t._life : null, open: kind === "hero", ...(arc ? {arc: true} : {})}; });
  };
  /* a hero's card AS IT IS NOW (J197): the Agent of Chaos Arakni has become, by the resolver's own pick; else the card it sat down with */
  const faceNamed = (n, i) => { const h = s.heroCard ? s.heroCard(i) : null; if(h && h.name === n) return h; const a = J.agentsNow ? J.agentsNow(state, i) : null; return (a && a.agents.find(c => c.name === n)) || null; };
  const heroNow = i => { const f = MD.formOf(state, i); return (f && faceNamed(f.n, i)) || (s.heroCard ? s.heroCard(i) : null); };
  const ctx = {
    seat: me, holder: J.waitingOn(state), legal: L, ui, tip: RT.tipOn && !W, fit: RT.fit,
    /* QUICK PAY (J131): the Menu's switch; stored "0" keeps the payment's confirm button instead of playing the card on its own */
    quickPay: !W && (() => { const F = root.DawnUIFlow; try { return !(F && F.store(F.K_PAY) === "0"); } catch(e){ return true; } })(),
    defending: root.DawnPriority.canDeclareDefenders(state, me),
    excess: uid => MD.excessNow(state, me, uid), chi: () => J.chiNeed(state, me),
    game: {slotOf: game.slotOf, gearDef: game.gearDef}, paySum: J.paySum, art: [0, 1].map(i => { const c = MD.formOf(state, i) && heroNow(i); return (c && c.img) || s.heroArt(i); }),
    /* HIT FOR is the DAMAGE STEP's own figure for the link in flight (v7.38, J30 + J24): `judge.linkNow` runs `linkPumps`
       (reaction pumps, standing grants like V of the Vanguard's, stealth at a marked hero, piercing, the late conditions)
       and `wallTally` (each declared defender's `defendValue` vs THIS attack, defence reactions on `blockRx`) on a copy of
       the view — the bodies `strike` spends, so what the board says before the damage is what the damage does. */
    link: vw => vw.pend && vw.pend.total != null ? J.linkNow(vw) : null,
    onHit: vw => J.hitNow ? J.hitNow(vw) : null,
    goesAgain: vw => !!(J.linkGoesAgain && vw.pend && J.linkGoesAgain(vw)),
    hitOf: vw => { const l = vw.pend && vw.pend.total != null ? J.linkNow(vw) : null; return l ? l.power : null; },
    wallOf: (sd, vw) => { const l = vw && vw.pend ? J.linkNow(vw) : null; return l ? l.wall : root.DawnSparring.wallNow(sd); },
    defOf: uid => J.defValueNow(state, me, uid),
    markCard: markedCard(),
    live: (uid, from) => J.handNow(state, me, uid, from),   /* a held card's cost + power NOW (M6, J24 row) */
    name: i => i === me ? "You" : heroName(s.names[i]),
    /* the judge's own readers, never card text: what a permanent of mine can do, every move this seat has, the hero's ability */
    board: uid => J.boardAttackOf(state, me, uid) ? {attack: true, ability: !!J.boardAbilityOf(state, me, "bp" + uid)}   /* J47: an ally with a second, non-attack ability */
      : J.boardAbilityOf(state, me, uid) ? {attack: false} : null,
    moves: () => J.moves(state, me),
    targets: targetsFor,
    heroPow: (() => { try {
      /* each seat's hero card is its ability's art wherever the ability is drawn (ui/card.js, the ability face) */
      [0, 1].forEach(i => { const hp = J.bOf(state, i).HPOW, hc = hp ? heroNow(i) : null;
        if(hp && hc && K.setAbilityArt) K.setAbilityArt(hp.name, hc.img || hc.dbImg); });
      const hp = J.bOf(state, me).HPOW; if(!hp) return null; const hc = heroNow(me);
      return {...hp, uid: "hpow", img: hp.img || (hc && hc.img) || null, dbImg: hp.dbImg || (hc && hc.dbImg) || null}; } catch(e){ return null; } })()
  };
  /* THE VIEW AND THE MODEL ARE A FUNCTION OF (state, what the player has selected / opened / been refused, the hand's scroll):
     computed once per such change, not once per render (a hit's hold release, a scroll tick or a refusal timeout re-render without them) */
  const key = [state, ui.sel, ui.insp, ui.ref, ui.menu, RT.sl, root.DawnUIMat, ui.tgt, ui.order, ui.route, RT.fit, W && W.open];
  if(!RT.memo || RT.memo.key.some((x, i) => x !== key[i])){
    const v0 = (W || root.DawnView).view(state, me), m0 = model(v0, {...ctx, ui: {...ui, sl: RT.sl}});
    /* what this seat was asked that the table cannot draw yet, or a holder with no drawable button: plain options */
    const coach = !!p.tutor;   /* "Let the coach choose" is the tutorial's alone (v9.33): the sheet lists every move the judge allows, so nobody is stuck */
    const asked = W ? null : SH.sheetOf(v0, {seat: me, legal: L, coach});
    /* THE MAT PAGES (ui/mat.js): both boards modelled from this one view, once per change, so a pan mounts nothing */
    if(root.DawnUIMat && root.DawnUIMat.model){
      const mctx = who => ({viewer: me, markCard: ctx.markCard, game: {slotOf: game.slotOf, gearDef: game.gearDef}, pow: uid => { const e = J.effPowerNow(state, who, uid, "weapon"); return e ? e.power : null; }, hero: s.heroCard ? s.heroCard(who) : null, art: ctx.art[who], home: !MD.formOf(state, who), name: ctx.name(who),
        brood: (() => { try { return J.agentsNow ? J.agentsNow(state, who) : null; } catch(e){ return null; } })()});
      try { m0.mats = {you: root.DawnUIMat.model(v0, me, mctx(me)), opp: root.DawnUIMat.model(v0, 1 - me, mctx(1 - me))}; } catch(e){ m0.mats = null; }
    }
    m0.sheet = asked || (m0.primary.stuck && !W ? SH.stuckSheet(v0, {seat: me, legal: L, coach, moves: J.moves(state, me)}) : null);
    if(m0.sheet) m0.primary = {...m0.primary, disabled: true};
    RT.memo = {key, v: v0, m: m0};
  }
  const v = RT.memo.v;
  /* the pre-hit hold is laid over a copy (the memoized model is shared) */
  const m = {...RT.memo.m, bout: RT.memo.m.bout.map(b => b), page: pgNow, pile: ui.pile, note: ui.note, last: RT.last.act, clk: s.timer || null};
  /* YOUR PITCH ORDER, AT THE END OF THE TURN ONLY (judge `pitchFor`, CR 4.4.3c): the sheet opens itself at (c) and keeps the order being
     built (`ui.porder`) until Done sends it; any other time your pitch pile is only a look */
  if(W) m.pitchStep = false;
  if(m.pitchStep){ const z = v.sides[me].pitch || [], by = new Map(z.map(c => [String(c.uid), c]));
    const ok = ui.porder && ui.porder.length === z.length && ui.porder.every(u => by.has(String(u)));
    m.pile = {title: "Your pitch", pitch: true, step: true}; m.pitchZone = ok ? ui.porder.map(u => by.get(String(u))) : z; m.pitchCan = z.length > 1; }
  else if(ui.pile && ui.pile.pitch){ m.pitchZone = v.sides[me].pitch || []; m.pitchCan = false; }
  m.open = s.open ? s.open() : null;
  if(ui.pile && ui.pile.open) m.pile = m.open ? {title: "Their hand", cards: m.open.hand.concat(m.open.ars), note: root.DawnUIOpenHand.note(m.open), whole: true} : {title: "Their hand", cards: [], note: "Not known right now", whole: true};
  RT.medalMine = m.medal.mine;
  { const mk = m.medal.n + "/" + m.medal.mine;   /* a new turn: both faces are drawn while it flips; it settles when the beat lands, or after 1.6 s if none comes */
    if(RT.medalKey !== mk){ const first = RT.medalKey == null; RT.medalKey = mk; clearTimeout(RT.medalTimer);
      if(!first){ const md = root.document.querySelector('[data-b="medal"]'); if(md) md.removeAttribute("data-rest"); RT.medalTimer = setTimeout(RT.restMedal, 1600); } } }
  [0, 1].forEach(si => { const h = RT.holds[si][0]; if(h){ const idx = si === me ? 0 : 1, max = v.sides[si].maxHp, frac = Math.max(0, Math.min(1, h.from)); m.bout[idx] = {...m.bout[idx], frac, life: Math.round(frac * max), low: frac <= 0.25}; } });

  /* a payment and the arsenal step light cards for another reason: only play and defence count as newly playable */
  if(!m.pay && !m.arsStep) K.freshLit(RT.lit, m.medal.n + "/" + m.medal.mine, m.hand.concat(m.xtra || []).filter(x => x.state === "ready").map(x => x.key || x.card.uid));
  m.fresh = RT.lit.on;

  const refuse = (text, at) => setUi(u => ({...u, ref: {text, at: at || {k: "stage"}}, sel: null}));
  const submit = (a, at) => { if(RT.dir && RT.dir.skip) RT.dir.skip(); const why = a.suggest ? (() => { const x = s.suggest(); return x ? s.submit(x) : "nothing to suggest"; })() : s.submit(a);
    if(why) refuse(why, at); else { if(a.t === "payConfirm") RT.tipSeen(); setUi(u => ({...u, sel: null, ref: null})); } return !why; };
  /* ONE TAP LESS (REVIEW-5 #5): an exact payment plays the card after a short beat; any other tap changes the state and cancels it */
  const autoKey = m.payAuto && v.pending ? "pay:" + v.pending.card.uid + ":" + (v.sides[me].paySel || []).join(",") : null;
  useEffect(() => { if(!autoKey) return; const t = setTimeout(() => { if(RT.memo.m && RT.memo.m.payAuto && submit({t: "payConfirm"})) sayQuickPay(); }, 450); return () => clearTimeout(t); }, [autoKey]);
  const open = (card, where) => setUi(u => ({...u, insp: {card, where}, sel: null, ref: null}));
  if(p.pager) p.pager.inspect = open;
  /* an attack that can go at more than one target needs the target said (CR 1.4.5): the one the chooser holds (the model's primary
     carries it), else the hero */
  const withTarget = (a, card) => {
    if(a.target != null) return a;
    const T = targetsFor(a, card);
    return T ? {...a, target: T[0].spec} : a;
  };

  const on = {
    /* the scroll offset only places the name-plate: it is kept in a ref, and re-renders only while a plate or a refusal chip needs it */
    scroll: e => { const x = e.currentTarget.scrollLeft; handMore(); if(Math.abs(RT.sl - x) < 1) return; RT.sl = x; if(m.selUid != null || ui.ref) bump(); },
    hand: (card, i) => deskHand(() => {
      if(m.pay) return submit({t: "paySel", uid: card.uid}, {k: "hand", i});
      if(m.arsStep){ const a = {t: "arsenal", uid: card.uid}; const why = L(a);
        return why ? refuse(why, {k: "hand", i}) : setUi(u => ({...u, sel: u.sel && u.sel.uid === card.uid ? null : {uid: card.uid, from: "hand"}, ref: null})); }
      if(m.defending) return submit({t: "defend", uid: card.uid}, {k: "hand", i});
      if(m.selUid === card.uid) return setUi(u => ({...u, sel: null, ref: null}));
      const p0 = {t: "play", uid: card.uid, from: "hand"}, h0 = {t: "activate", from: "hand", uid: card.uid};
      const a = L(withTarget(p0, card)) == null || L(h0) != null ? withTarget(p0, card) : h0, why = L(a);
      if(why) return refuse(why, {k: "hand", i});
      setUi(u => ({...u, sel: {uid: card.uid, from: "hand"}, ref: null}));
    }, () => open(card, "In your hand")),
    /* an extra on the rail (the arsenal, a weapon, an equipment ability, the hero's ability, a graveyard or banished card): in the
       defend step a piece's tap declares it (or takes it back); otherwise the tap selects the route and the primary names it */
    rail: (x, i) => deskHand(() => {
      if(m.defending) return x.a.t === "defend" ? submit(x.a, {k: "hand", i}) : refuse(L(x.a) || "Not now", {k: "hand", i});
      if(m.selUid === x.card.uid) return setUi(u => ({...u, sel: null, ref: null}));
      const why = L(withTarget(x.a, x.card));
      if(why) return refuse(why, {k: "hand", i});
      setUi(u => ({...u, sel: {uid: x.card.uid, from: x.from}, ref: null}));
    }, () => open(x.card, x.from === "arsenal" && x.card && x.card._faceUp ? "Your arsenal, face up" : RAIL_WHERE[x.from] || "Yours")),   /* J49 */
    inspect: (card, where) => press(() => open(card, where), null),
    /* the last act's card, opened by a tap or a hold (a card nobody may name has none) */
    last: card => card && card.name ? press(() => open(card, "The last play"), () => open(card, "The last play")) : null,
    /* J37: the ON HIT chip opens the cards that put a "when this hits" clause on the link (a pile sheet, each card opens on a tap); a
       clause no seen card accounts for is said in words */
    onHit: e => { if(e && e.stopPropagation) e.stopPropagation(); const oh = m.chain && m.chain.onHit; if(!oh) return;
      if(oh.cards.length && SH.Pile) setUi(u => ({...u, pile: {title: "If it hits", cards: oh.cards}, sel: null, ref: null}));
      else setUi(u => ({...u, ref: {text: oh.text || "A granted ability pays out if this hits", at: {k: "stage"}}, sel: null})); },
    /* a wall card: yours with a live ability selects it (J6); else a tap, or a hold, opens it */
    wall: card => press(() => {
      /* J13: in the defend step a declared card of mine is in the wall, and its tap takes the declaration back (the judge's
         `defend` toggles, as the hand tap did) */
      if(m.defending && m.mineWall && m.mineWall[card.uid]) return submit({t: "defend", uid: card.uid}, {k: "stage"});
      const st = m.wallAct && m.wallAct[card.uid];
      if(!st) return open(card, "Blocking");
      setUi(u => ({...u, sel: st === "sel" ? null : {uid: card.uid, from: "hand"}, ref: null}));
    }, () => open(card, "Blocking")),
    /* a permanent: yours selects its attack or ability when the judge allows it; any other tap, or a hold, opens the card */
    perm: (who, x) => press(() => {
      if(who === "you" && x.a && x.ready){ if(m.selUid === x.uid) return setUi(u => ({...u, sel: null, ref: null})); return setUi(u => ({...u, sel: {uid: x.uid, from: "board"}, ref: null})); }
      open(x.card, who === "you" ? "Your arena" : "Their arena");
    }, () => open(x.card, who === "you" ? "Your arena" : "Their arena")),
    /* the Marked card reads; it does nothing (J200) */
    mark: (who, c) => { const go = () => open(c, MD.markLine(who === "you")); return press(go, go); },
    /* a sheet closes one layer at a time: the card first (a pile browser stays under it), then the pile or the menu */
    close: () => setUi(u => u.insp ? {...u, insp: null, menu: false} : {...u, pile: null, menu: false}),
    openHand: () => setUi(u => ({...u, pile: {title: "Their hand", open: true}, sel: null, ref: null})),
    closePile: () => setUi(u => ({...u, pile: null})),
    pileInspect: (card, where) => open(card, where || (ui.pile && ui.pile.title) || "In a pile"),
    pgRef: RT.pager.ref,
    /* the bout's portraits: your board, their board; the same portrait again, home */
    por: who => e => { if(e && e.stopPropagation) e.stopPropagation(); if(ui.insp || ui.menu || ui.pile || RT.live.paused || RT.live.sheeted) return; RT.pager.go(RT.pager.g.page === who ? HOME : who, "portrait"); },
    /* what a mat page may do (docs/crescendo/MAT.md, the contract) */
    mat: {inspect: (card, where) => open(card, where), pile: (title, cards, opt) => { if(SH.Pile) setUi(u => ({...u, pile: {title, cards, pitch: !!(opt && opt.pitch), note: (opt && opt.note) || null, mark: (opt && opt.mark) || null}, sel: null, ref: null})); }, go: id => RT.pager.go(id, "dot")},
    /* the selected hand card one place left (-1) or right (+1): this viewer's order, the selection stays */
    order: (i, dir, keep) => { const z = m.hand.map(x => x.card.uid), j = i + dir; if(j < 0 || j >= z.length) return;
      const t = z[i]; z[i] = z[j]; z[j] = t;
      setUi(u => ({...u, order: z, ref: keep && u.ref ? {...u.ref, at: {...u.ref.at, i: j}} : null})); },
    /* a card one place earlier (-1) or later (+1) in the order being built; the first goes under first, so it is drawn first */
    pitchMove: (i, dir) => { const z = (m.pitchZone || []).map(c => c.uid), j = i + dir; if(j < 0 || j >= z.length) return;
      const t = z[i]; z[i] = z[j]; z[j] = t; setUi(u => ({...u, porder: z, ref: null})); },
    pitchDone: () => { const z = (m.pitchZone || []).map(c => c.uid); if(submit({t: "pitchOrder", uids: z})) setUi(u => ({...u, porder: null, pile: null})); },
    cancel: () => submit({t: "payCancel"}),
    menu: () => p.onMenu ? p.onMenu() : setUi(u => ({...u, menu: !u.menu, sel: null, ref: null})),
    pad: () => { if(p.onPad) p.onPad(); },
    newGame: () => { try { root.location.href = root.location.pathname; } catch(e){} },
    act: a => submit(a),
    /* the target chooser's chip (J19): the attack goes there when the primary is pressed */
    tgt: spec => setUi(u => ({...u, tgt: {uid: m.selUid, spec}, ref: null})),
    route: spec => setUi(u => ({...u, route: {uid: m.selUid, spec}, ref: null})),
    primary: () => {
      const pr = m.primary;
      if(pr.close) return on.close();
      if(pr.pitchDone) return on.pitchDone();
      if(pr.disabled) return;
      if(pr.act) return submit(pr.act);
      if(pr.play){
        /* the route the model checked; an attack says its target (CR 1.4.5) */
        const sel = pr.play, all = m.hand.concat(m.xtra || []), i = all.findIndex(x => x.card.uid === sel.uid);
        return submit(withTarget(sel.a, sel.card), i >= 0 ? {k: "hand", i} : null);
      }
    }
  };
  /* every card only reads; their open hand (and arsenal) stands where its backs did */
  if(W){ on.bar = W.bar; W.hands(on, (c, w, then) => { const f = () => { then(); open(c, w); }; return deskHand(f, f); });
    if(W.open) m.faces = m.opp.cards.map(card => ({card})).concat(v.sides[1 - me].arsenal ? [{card: v.sides[1 - me].arsenal, ars: true}] : []).filter(x => x.card.name && !x.card.hidden); }
  const release = d => { const q = RT.holds[d.side]; const i = q.findIndex(h => h.d === d); if(i >= 0){ q.splice(i, 1); bump(); } };
  const dom = root.document;
  on.held = RT.held; on.fit = RT.fit;
  on.anc = RT.dir && root.DawnUIAnnounce && RT.layout ? {
    face: faceNamed,
    director: RT.dir, viewer: me, view: {names: s.names.map(heroName)}, layout: RT.layout, api: RT.api, size: {w: 393, h: 660}, tune: root.DawnUITune,
    onHide: (uid, hide) => { const st0 = dom.querySelector(".stage"), e = st0 && st0.querySelector('[data-uid="' + uid + '"]'); if(e) e.style.visibility = hide ? "hidden" : ""; },
    onTold: (d, n, name) => { const LA = root.DawnUILastAct, x = LA ? LA.fold(RT.last, d, n, name) : RT.last; if(x !== RT.last){ RT.last = x; bump(); } },
    onContact: d => { if(d.kind !== "change") release(d); },
    drawn: () => new Promise(f => setTimeout(f, 32)),   /* a slot that waits (ui/arena.js) is on the page by then */
    onLand: d => {
      if(d.kind === "change"){ RT.held.land(d); bump(); }
      if(d.kind === "lifegain" || d.kind === "hit" || d.kind === "ko") release(d);
      /* a turn beat that lands late (the queue was behind) must not leave the medallion on the PREVIOUS turn's pose: it rests where the
         current state says (yours at 0/360, theirs at 180), whichever beat just ended */
      if(d.kind === "turn"){ setTimeout(RT.restMedal, 0); setTimeout(RT.restMedal, 80); }   /* after the director's own end-pose write, which can follow the commit */
    }
  } : null;
  /* every engine prompt is a real sheet (ui/sheets.js); it sends each engine action through the session, in order */
  const pr = !W && v.prompt && ((v.prompt.side || 0) === me || v.prompt.tag === "reveal") ? v.prompt : null;
  /* the card that asks: anywhere the view shows it (either seat's public zones, the stack, the link in flight) */
  const cardNamed = name => {
    const nm = SH.named(v, me); for(const c of nm.values()) if(c.name === name) return c;
    const pool = [].concat(v.sides[1 - me].grave || [], v.sides[1 - me].banish || [], (v.sides[1 - me].board || []).map(b => b && (b.card || b)), v.sides[1 - me].gear || [],
      (v.stack || []).map(e => e && e.card), v.pend ? [v.pend.card] : [], v.featured ? [v.featured.card] : []);
    const seen = pool.find(c => c && c.name === name && !c.hidden);
    if(seen) return seen;
    /* a hero power asks by the hero's first name ("Blaze"): the question wears the hero's own card and its words, not an empty frame (J233) */
    for(const i of [v.prompt ? v.prompt.side || 0 : me, me, 1 - me]){ const h = heroNow(i); if(h && (h.name === name || heroName(h.name) === name)) return h; }
    /* J90 (v8.66): a TOKEN that asks after it left (a popped Runechant's arcane) is in no zone (a token leaving the arena ceases to
       exist): its face comes from the pinned pool by name. Tokens only: a token has one printing, so the art cannot be the wrong colour */
    const F = root.DawnUIFlow, C = root.DawnCards, db = F && F.catalog && F.catalog.db ? F.catalog.db() : null;
    const rec = db && C ? C.resolveEntry(db, {name, p: 0, code: null, q: 1}) : null;
    return rec && rec.resolved && (rec.ty || []).includes("Token") ? rec : null;
  };
  /* J44 (v7.79): this seat's hand as the turn first showed it; a uid that joined it since was drawn (or returned) this turn, and a
     sheet's tile says DRAWN — "draw, then put one back" shows which card just came in */
  { const hu = (v.sides[me].hand || []).map(c => String(c.uid));
    if(RT.turnHand == null || RT.turnHand.turn !== v.turn) RT.turnHand = {turn: v.turn, uids: new Set(hu)}; }
  const freshCards = (v.sides[me].hand || []).filter(c => !RT.turnHand.uids.has(String(c.uid))), fresh = new Set(freshCards.map(c => String(c.uid)));
  on.prompt = pr ? {p: pr, key: [pr.src, pr.tag, pr.title].join("|"), view: {seat: me, names: s.names.map(heroName), cardOf: cardNamed, fresh, freshCards}} : null;
  on.answer = a => submit(a);
  m.prompted = !!on.prompt;
  /* THE CROWDED TABLE (V5): once the story is told and the move is yours, the notices step back to single lines and the Coach speaks, in room nothing else uses */
  const told = !RT.rest || RT.rest.now(), n0 = m.you.perms.length + (m.you.mark ? 1 : 0), band = root.document.documentElement.getAttribute("data-band"), tall = band === "tall";
  m.coach = told && !m.over && p.coach && CO.wordsOf ? CO.wordsOf(p.coach.call, m.primary.next || m.primary.sub) : null; m.coachLog = p.coach && p.coach.log;
  m.coachAt = m.coach ? CO.placeOf({sheet: !!(on.prompt || m.sheet), near: m.selUid != null || !!ui.ref || !!m.targets || !!m.routes || !!ui.note || m.pitchStep,
    busy: !!(m.chain || m.staged || m.rail || m.links.length || m.wall.length), roomy: tall && n0 <= (RT.fit || 0) / 2, perms: n0, tip: band === "compact" && !!(m.hit && m.hit.tip)}) : null;
  const back = told && ctx.holder === me && !m.over;
  useEffect(() => { const q = RT.api.current && RT.api.current.pile; if(q && q.rest) q.rest(back); });
  /* AUTO PITCH and AUTO PASS (ui/tune.js, both off until switched on): the table waits for its own story before it passes for you */
  if(root.DawnUITune && !W) root.DawnUITune.useAuto({m, state, seat: me, solo: !s.networked, read: () => s.state(), submit: a => s.submit(a), busy: () => !!(RT.dir && RT.dir.depth && RT.dir.depth() > 0)});
  /* THE COACH POINTS (R12, J117): the uid the Coach's call names rings its card (hand, rail or your board); the app passes it only in a tutorial with the rail and the Coach on */
  m.point = p.point != null ? String(p.point) : null;
  /* an equipment ability the call names by the piece's bare uid (the judge reads both) rides the rail as its ability tile, "gp" + uid (R14) */
  if(m.point && !(m.hand || []).some(x => String(x.card.uid) === m.point) && (m.xtra || []).some(x => x.from === "ability" && String(x.card.uid) === "gp" + m.point)) m.point = "gp" + m.point;
  /* what owns the touch: a sheet over the table (a prompt, an options sheet), read by the pager's gestures; the app's overlays say so through `paused` */
  RT.live.ui = ui; RT.live.paused = !!p.paused; RT.live.sheeted = !!(on.prompt || m.sheet || m.pitchStep);
  /* THE TABLE COMES BACK BY ITSELF when the game asks this seat something (pay, defend, the arsenal step, a prompt, an options sheet) and a mat page is
     showing with no card or pile open: on the OPENING edge only, never every frame */
  /* ESCAPE closes what is open over the table (Inspect, a pile; J74): the hero sheet takes its own Escape first, in the capture phase */
  const lid = !!(ui.insp || ui.pile);
  useEffect(() => { if(!lid) return; const k = e => { if(e.key === "Escape"){ e.preventDefault(); on.close(); } }; root.addEventListener("keydown", k); return () => root.removeEventListener("keydown", k); }, [lid]);
  const asks = !W && asksMe(m);
  useEffect(() => {
    const was = RT.asked; RT.asked = asks;
    if(asks && !was){ const g = RT.pager.g; if(g.page !== HOME && !ui.insp && !ui.pile){ RT.pager.abort(); RT.pager.go(HOME, "ask"); } }
  }, [asks]);
  return html`<${Table} m=${m} on=${on}/>`;
}

return {model, pillOf, permsOf, press, Table, Live, Bout, Arena, PAGES, HOME, PAN, restX, pagerX, pagerLand, pagerAxis, makePager};
});
