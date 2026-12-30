/* ============================================================
   CRESCENDO — ui/tune.js  ·  DawnUITune: FINE-TUNE, the player's own timings (user, 2026-12-22: "Add in any settings that the player
   can use to fine tune their experience such as hold time and notification time ... Players could also set the hold time required to
   see the card preview ... things like the auto pitch that could help pros play faster").

   ONE place knows every setting: its key on this device, its choices, its default. Everyone else asks `get(name)` when it needs the
   number, so a change in the Menu reaches the table at once and nothing is copied. A stored value that is not one of the choices (an
   old build, a hand edit) reads as the default.

     notice     how long a notice stays (ui/notices.js); unset, it follows Speed (4 / 3 / 2 s)
     pile       how many notices show at once; 1 is the old one-at-a-time slab
     big        how long the big card holds (ui/director.js `linger`); unset, it follows Speed
     holdGo · holdCareful · holdPlay   the hold on a button, one for each color it wears (J500, a player, 2026-12-30): green, nothing left
                to do; purple, a play is left (a pass or a block); white, a play or a payment (ui/channel.js `tone`); 0 = a tap. The one hold of
                before v9.73 (OLD_ACT) speaks for a color the player has not set. Concede and the shuffle keep theirs
     read       the hold that opens a card (ui/table.js press)
     clock      the practice clock (ui/rope.js; `forget` puts it back with the rest)
     autoPitch  a payment picks its own cards; nothing is spent until you say Play (or Quick pay does)
     autoPass   a window with no play in it passes by itself. Never the end of your turn, never at a table with another person: an
                instant pass would tell them you hold nothing
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUITune = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var SPEED_KEY = "dawnui.speed";
var BY_SPEED = {notice: {standard: 4000, quick: 3000, instant: 2000}};
var sec = function(ms){ return (ms / 1000) + " s"; };
var OLD_ACT = "dawnui.holdact";
/* name -> {key, opts (null = a switch) or range [least, most, step], def (null = follows Speed)} */
var DEFS = {
  notice: {key: "dawnui.notice", opts: [2000, 3000, 4000, 6000, 10000], def: null},
  pile: {key: "dawnui.pile", opts: [1, 2, 3, 4, 5], def: 4},
  big: {key: "dawnui.bigcard", opts: [500, 1000, 1500, 2000, 3000], def: null},
  holdGo: {key: "dawnui.holdgo", range: [0, 2000, 100], old: OLD_ACT, def: 1000},
  holdCareful: {key: "dawnui.holdcareful", range: [0, 2000, 100], old: OLD_ACT, def: 1000},
  holdPlay: {key: "dawnui.holdplay", range: [0, 2000, 100], old: OLD_ACT, def: 1000},
  read: {key: "dawnui.holdread", opts: [200, 400, 600, 1000], def: 1000},
  autoPitch: {key: "dawnui.autopitch", opts: null, def: false},
  autoPass: {key: "dawnui.autopass", opts: null, def: false},
  allArt: {key: "dawnui.allart", opts: null, def: false},
  clock: {key: "dawnui.clock", opts: null, def: false}
};
function raw(k){ try { return root.localStorage.getItem(k); } catch(e){ return null; } }
function stow(k, v){ try { if(v == null) root.localStorage.removeItem(k); else root.localStorage.setItem(k, String(v)); } catch(e){} }
/* the player's own choice, or null when none was made */
function chosen(name){
  var d = DEFS[name], v = raw(d.key);
  if((v == null || v === "") && d.old) v = raw(d.old);
  if(v == null || v === "") return null;
  if(d.range) return +v >= d.range[0] && +v <= d.range[1] && +v % d.range[2] === 0 ? +v : null;
  if(!d.opts) return v === "1";
  return d.opts.indexOf(+v) >= 0 ? +v : null;
}
/* the number in force (`big` unset is null: the director keeps its Speed's own hold) */
function get(name){
  var v = chosen(name); if(v != null) return v;
  if(BY_SPEED[name]) return BY_SPEED[name][raw(SPEED_KEY)] || BY_SPEED[name].standard;
  return DEFS[name].def;
}
function set(name, v){ stow(DEFS[name].key, v == null ? null : DEFS[name].opts || DEFS[name].range ? v : v ? "1" : "0"); apply(); }
function forget(){ Object.keys(DEFS).forEach(function(n){ stow(DEFS[n].key, null); }); stow(OLD_ACT, null); apply(); }

/* what the page keeps between reads: the director's hold and the preview ring's length (ui/table.css .cd.holding) */
function apply(director){
  try { var d = director || (root.DawnUIApp && root.DawnUIApp.director && root.DawnUIApp.director()); if(d && d.linger) d.linger(chosen("big")); } catch(e){}
  try { root.document.documentElement.style.setProperty("--hold-read", get("read") + "ms"); } catch(e){}
}
/* a button's weight, in the player's terms: the table writes 1000 for "a deliberate act" (ui/model.js, ui/sheets.js) and this says how long that is.
   `tone` = the color it wears: "go", "careful", or none (white) */
var TONES = {go: "holdGo", careful: "holdCareful"};
function actMs(ms, tone){ var n = TONES[tone] || "holdPlay"; return ms > 0 ? Math.round(ms * get(n) / DEFS[n].def) : ms; }

/* ---------------- the two helpers that play for you ---------------- */
var P = root.htmPreact || {};
var html = P.html, useState = P.useState, useEffect = P.useEffect;

/* AUTO PITCH: the cards the table's own policy would pay with (`sparring.act` mid-payment: the highest pitch first, never one more than
   the cost needs), selected and no more. Pure over `step(a)`, which submits and answers why not. */
function pitchFor(read, step, seat){
  var S = root.DawnSparring, n = 0;
  if(!S) return 0;
  for(; n < 12; n++){
    var st = read(), pd = st && st.pending;
    if(!pd || pd.kind !== "pay" || pd.seat !== seat) break;
    var a = S.act(st, seat, {});
    if(!a || a.t !== "paySel" || step({t: "paySel", uid: a.uid})) break;
  }
  return n;
}
/* AUTO PASS: may this primary be passed for you? only a bare "pass" the judge lists no alternative to (`primary.go`, the green button) */
function passes(m, solo){
  var p = m && m.primary;
  return !!(solo && p && p.go && !p.disabled && p.act && p.act.t === "pass" && !m.over && !m.menu && !m.insp && !m.prompted && !m.sheet);
}
var AUTO_PASS_MS = 350;
/* the table's hook (ui/table.js Live): `o` = {m, state, seat, solo, read, submit, busy} */
function useAuto(o){
  var pd = o.state && o.state.pending, pay = pd && pd.kind === "pay" && pd.seat === o.seat ? pd : null;
  var payKey = pay && pay.card ? String(pay.card.uid) + ":" + pay.need + ":" + o.state.turn : null;
  useEffect(function(){
    if(!payKey || !get("autoPitch") || (o.state.sides[o.seat].paySel || []).length) return;
    pitchFor(o.read, o.submit, o.seat);
  }, [payKey]);
  var passKey = passes(o.m, o.solo) && get("autoPass") ? [o.state.turn, o.state.phase, o.state.step, (o.state.log || []).length].join("|") : null;
  useEffect(function(){
    if(!passKey) return;
    var t = 0, tick = function(){ if(o.busy()){ t = root.setTimeout(tick, 120); return; } o.submit({t: "pass"}); };   /* the story is told first */
    t = root.setTimeout(tick, AUTO_PASS_MS);
    return function(){ root.clearTimeout(t); };
  }, [passKey]);
}

/* ---------------- every card's art, for a player who asked for it (ui/art.js `stock`) ---------------- */
var artUrls = null;
function artList(){ var S = root.DawnUISession; if(!artUrls || !artUrls.length) artUrls = S && S.allArt ? S.allArt(root) : []; return artUrls; }
/* on: ask for what is missing (ui/app.js at the first quiet moment of a visit, and the switch itself); off: ask for no more */
function stockArt(){ var A = root.DawnUIArt; if(!A) return; if(get("allArt")) A.stock(root, artList()); else A.stop(); }
function artLine(){
  var A = root.DawnUIArt; if(!get("allArt") || !A) return "Loads every card when you open the game, about 25 MB. Best on Wi-Fi";
  var p = A.progress(artList()); return p.of && p.done >= p.of ? "All " + p.of + " pictures are ready" : p.done + " of " + p.of + " pictures ready";
}

/* ---------------- the page in the Menu ---------------- */
var ROWS = [
  {n: "notice", t: "Notices stay", s: "The bar under a notice runs down as its time goes", say: sec},
  {n: "pile", t: "Notices at once", s: "Older ones slide down under the newest", say: String},
  {n: "big", t: "Big card stays", s: "How long a played card is held up", say: sec},
  {n: "read", t: "Hold to read a card", s: "Press a card this long to open it", say: sec}
];
/* Speed's own numbers, so an unset row still shows where it stands (the choice nearest to it) */
function near(opts, ms){ return opts.reduce(function(a, b){ return Math.abs(b - ms) < Math.abs(a - ms) ? b : a; }); }
function shown(name, director){
  var v = get(name); if(v != null) return v;
  if(name === "big"){ var T = director && director.tokens ? director.tokens().T : null, s = raw(SPEED_KEY) || "standard";
    return near(DEFS.big.opts, s === "quick" ? 700 : s === "instant" ? 400 : T ? T.holdAnnounce : 1900); }
  return null;
}
/* THE THREE HOLDS (J500): each is the button itself, in its color, with its time on it: move the slider, hold the button */
var HOLDS = [
  {n: "holdGo", tone: "go", t: "Nothing left to do"},
  {n: "holdCareful", tone: "careful", t: "A play is left"},
  {n: "holdPlay", tone: "", t: "Play or pay"}
];
function Holds(){
  var b = useState(0), CH = root.DawnUIChannel; if(!CH) return null;
  return html`<div class="mrow sp" data-b="tune-holds"><span class="t">Hold to act<small>Conceding is always 1 s</small></span>${HOLDS.map(function(h){
    var v = get(h.n), r = DEFS[h.n].range, said = v ? sec(v) : "Tap", put = function(e){ set(h.n, +e.currentTarget.value); b[1](function(x){ return x + 1; }); };
    return html`<div class="holdr" key=${h.n}><${CH.ChannelButton} cls=${"btn " + h.tone} b=${"try-" + h.n} label=${said} say=${"Try it: " + h.t + ", " + said} tone=${h.tone} ms=${1000} armKey=${"try" + v} onFire=${function(){}}/>
      <label>${h.t}<input type="range" min=${r[0]} max=${r[1]} step=${r[2]} value=${v} style=${"--at:" + v / r[1]} aria-valuetext=${said} data-b=${"tune-" + h.n} onInput=${put}/></label></div>`; })}</div>`;
}
function Page(p){
  var F = root.DawnUIFlow || {}, Ico = F.Ico, Switch = F.Switch, N = root.DawnUINotices;
  var bump = useState(0), n = bump[0], redraw = function(){ bump[1](n + 1); }, tick = useState(0);
  useEffect(function(){ var A = root.DawnUIArt, t = 0; if(!A) return; var off = A.onChange(function(){ if(!t && get("allArt")) t = root.setTimeout(function(){ t = 0; tick[1](function(x){ return x + 1; }); }, 200); }); return function(){ off(); root.clearTimeout(t); }; }, []);
  var pick = function(name, v){ set(name, v); if(name === "allArt") stockArt(); if(p.director) apply(p.director); redraw(); };
  var sw = function(name, icon, t, s){ var on = get(name); return html`<button class="mrow" data-tap data-b=${"tune-" + name} aria-pressed=${on ? "true" : "false"} onClick=${function(){ pick(name, !on); }}><${Ico} n=${icon}/><span class="t">${t}<small>${s}</small></span><${Switch} on=${on}/></button>`; };
  /* moved here from the menu (v9.60): Quick pay (J131: off = an exact pitch waits for Play), the practice clock (B5, read as a game sits down), the tutorial's tips */
  var row = function(b, icon, t, s, on, press){ return html`<button class="mrow" data-tap data-b=${b} aria-pressed=${on == null ? undefined : on ? "true" : "false"} onClick=${function(){ press(); redraw(); }}><${Ico} n=${icon}/><span class="t">${t}<small>${s}</small></span>${on == null ? null : html`<${Switch} on=${on}/>`}</button>`; };
  var RP = root.DawnUIRope, TP = root.DawnUITips, quick = F.store(F.K_PAY) !== "0", timed = !!(RP && RP.on()), tips = !!(TP && TP.tipsOn()), ag = useState(false);
  var mine = html`${row("row-quickpay", "check", "Quick pay", quick ? "Plays the card once your pitch covers it exactly" : "You press Play after you pitch", quick, function(){ F.store(F.K_PAY, quick ? "0" : "1"); })}
      ${RP && !p.net ? row("row-clock", "clock", "Practice clock", p.table && timed !== !!(p.session && p.session.timer) ? "Starts with your next game" : "A rope burns if you think too long. Against the AI", timed, function(){ RP.set(!timed); }) : null}`;
  var tipRows = TP && (!p.table || p.tips) ? html`${row("row-tips", "book", "Tutorial tips", "A short note the first time something happens", tips, function(){ TP.setTipsOn(!tips); if(tips && p.tips) p.tips.off(); })}
      ${row("row-tips-again", "book", "Show tips again", html`<span data-b="tips-again-note">${ag[0] ? "Every tip shows again in your next tutorial" : "Tips you have seen stay quiet"}</span>`, null, function(){ TP.resetSeen(); ag[1](true); })}` : null;
  return html`<div class="sheet mn" data-b="tune-sheet" role="dialog" aria-modal="true" aria-label="Fine-tune" ref=${(root.DawnUIMenu || {}).dlg}>
    <div class="mh"><button class="ib dk" aria-label="Back" data-tap data-b="tune-back" onClick=${p.onBack}><${Ico} n="back"/></button><h2>Fine-tune</h2><button class="ib dk" aria-label="Close" data-tap data-b="menu-close" onClick=${p.onClose}><${Ico} n="x"/></button></div>
    <div class="mb">
      ${mine}
      <${Holds}/>
      ${N ? html`<${N.Sample} key=${"s" + n} ms=${get("notice")}/>` : null}
      ${ROWS.map(function(r){ var cur = shown(r.n, p.director), d = DEFS[r.n];
        return html`<div class="mrow sp" data-b=${"tune-" + r.n}><span class="t">${r.t}<small>${r.s}</small></span>
          <div class="seg" style=${"grid-template-columns:repeat(" + d.opts.length + ",1fr)"} role="radiogroup" aria-label=${r.t}>${d.opts.map(function(v){
            return html`<button class=${"tn" + (cur === v ? " on" : "")} role="radio" aria-checked=${cur === v ? "true" : "false"} data-tap data-b=${"tune-" + r.n + "-" + v} onClick=${function(){ pick(r.n, v); }}>${r.say(v)}</button>`; })}</div></div>`; })}
      ${sw("autoPitch", "check", "Auto pitch", "Picks the cards that pay. You can still swap them")}
      ${sw("autoPass", "next", "Auto pass", "Passes when you have no play. Never ends your turn, and only against the AI")}
      ${sw("allArt", "deck", "All card art", artLine())}
      ${tipRows}
      <button class="mrow" data-tap data-b="tune-reset" onClick=${function(){ forget(); stockArt(); if(p.director) apply(p.director); redraw(); }}><${Ico} n="speed"/><span class="t">Back to the usual<small>Every timing as the game came</small></span></button>
    </div></div>`;
}

return {DEFS: DEFS, get: get, chosen: chosen, set: set, reset: forget, apply: apply, actMs: actMs, pitchFor: pitchFor, passes: passes, useAuto: useAuto, stockArt: stockArt, Page: Page};
});
