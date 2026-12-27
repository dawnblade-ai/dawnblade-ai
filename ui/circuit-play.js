/* ============================================================
   CRESCENDO — ui/circuit-play.js  ·  DawnUICircuitPlay: THE CIRCUIT's playing side — C5 (the result's plate), C6 (the Circuit), C7 (THE FIELD),
   C8 (today's challenge) — and the hooks into F1-F4, F7 and F8 (docs/crescendo/SCREENS-CIRCUIT.md §0 · mockups/circuit-5 … circuit-9).
   The store and the rules are ui/circuit.js (DawnCircuit); the shared parts, the store handle and the server read are ui/circuit-view.js.

   RECORDING. `finish(session, over, ctx, hooks)` is the ONE place a finished game enters the store: the table calls it once when it reports
   `over` (the moment the classic board calls `DawnLocal.recordResult`), with the game shape the doc specifies; it answers what C5 shows.
   A ranked game (a server table whose channel says it is ranked) is kept as a RECEIPT with the server's own {from, to}, taken from
   `rank().result.change[seat]`; until the server answers the plate says so, and if it never does nothing is recorded or invented.
   THE DAILY AND THE FIELD start real games through ui/session.js with the deal's seed, heroes and first player (Sharp, decks as printed).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUICircuitPlay = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {};
var html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
var CC = function(){ return root.DawnCircuit; };
var V = function(){ return root.DawnUICircuitView; };
var PT = function(){ return V().parts; };

function today(){ return CC().dayOf(); }

/* ---------------- the daily's words ---------------- */
function resetIn(now){
  var d = new Date(now == null ? Date.now() : now), next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1), ms = next - d.getTime();
  var h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return h + " h " + m + " m";
}
function dateWord(day){ var p = day.split("-"); return +p[2] + " " + PT().MONTH[+p[1] - 1]; }
function dayName(day){ var p = day.split("-"); return PT().WEEKDAY[new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()]; }
/* the share text: plain, spoiler-free, no links, no ids */
function shareText(day, rec){
  var h = PT().hname, line = rec.r === "w" ? "Won in " + rec.turns + " turns · " + rec.life + " life left" : rec.r === "l" ? "Lost on turn " + rec.turns : "Drew on turn " + rec.turns;
  return "Dawnblade Daily · " + dateWord(day) + "\n" + h(rec.me) + " vs " + h(rec.foe) + "\n" + line;
}
function weekStrip(s, day){
  var p = day.split("-"), t0 = Date.UTC(+p[0], +p[1] - 1, +p[2]), out = [];
  for(var i = 6; i >= 0; i--){
    var d = new Date(t0 - i * 86400000).toISOString().slice(0, 10), rec = s.marks.days[d];
    out.push({day: d, r: rec ? rec.r : null, today: i === 0, name: dayName(d)});
  }
  return out;
}
function dailyStats(s, day){
  var st = CC().streak(s, day), ds = Object.keys(s.marks.days), won = ds.filter(function(d){ return s.marks.days[d].r === "w"; }).length;
  var run = st.cur > 0 ? PT().cap1(PT().numw(st.cur)) + (st.cur === 1 ? " day" : " days") + " running" : "No run today";
  return run + " · best " + st.best + " · " + won + " won of " + ds.length + " played";
}

/* ============================================================
   RECORDING A FINISHED GAME
   ============================================================ */
/* the game shape of the doc (§ The local store), from a finished session; null when there is nothing to record */
function gameOf(s, over, ctx, now){
  var L = root.DawnLocal, st = s.state(), seat = s.seat, o = L && L.outcomeOf ? L.outcomeOf(over, seat) : null;
  if(!o || !st) return null;
  /* T3: a tutorial is not counted on the Field (no record, streak or best; docs/TUTORIAL.md §1, CEO default, user may overrule) */
  if(ctx && (ctx.kind === "tutorial" || ctx.kind === "again")) return null;   /* nor is a second try from Look back (W4, ui/again.js): it is not a game */
  var hk = s.heroKeys || [], me = hk[seat], foe = hk[1 - seat];
  if(!me || !foe) return null;
  var net = !!s.networked, ranked = false;
  try { ranked = net && !!(s.channel && s.channel() && s.channel().rank && s.channel().rank().ranked); } catch(e){}
  var kind = net ? (ranked ? "ranked" : "friend") : ctx && ctx.kind === "daily" ? "daily" : "ai";
  var at = now == null ? Date.now() : now, seed = !net && s.pick && s.pick.seed != null ? String(s.pick.seed) : null;
  var code = net ? String((s.code && s.code()) || "table") : null;
  var g = {id: net ? code + "." + me + "." + foe + "." + at.toString(36) : (seed || "x") + "." + me + "." + foe + "." + at.toString(36), at: at, kind: kind, me: me, foe: foe,
    level: net ? null : (s.pick && s.pick.search ? "sharp" : "steady"), result: o, how: over.how || (o === "d" ? "stalemate" : "life"),
    turns: st.turn | 0, life: [st.sides[seat].hp | 0, st.sides[1 - seat].hp | 0], first: st.firstPlayer === seat ? 1 : 0, seed: seed, rating: null, dv: root.DATA_VER || ""};
  var th = s.thought && s.thought(); if(th) g.think = th;
  if(net && root.DawnHouse && s.rules && root.DawnHouse.houseRules(s.rules())) g.house = 1;
  if(kind === "daily"){ g.day = ctx.day || today(); g.official = false; }
  return g;
}
/* one finished game into the store, once: -> {game, events, store} (events [] when the id was already there), or null */
function recordGame(g){
  var Vw = V(), r = CC().record(Vw.store(), g, root.HEROES || []);
  if(!r) return null;
  Vw.commit(r.store);
  return {game: g, events: r.events, store: r.store};
}
/* the game itself is kept beside its line (ui/shelf.js; A4), a moment later: the end is told first, and the files it needs come with Look back */
var SHELVE_MS = 2500;
function shelve(id, s){
  var L = root.DawnUILazy, rec = null; try { rec = s.replay && s.replay(); } catch(e){}
  if(!rec || !L || !L.can("review")) return;
  setTimeout(function(){ L.load("review", root).then(function(){ root.DawnUIShelf.keep(id, rec, root); }).then(null, function(){}); }, SHELVE_MS);
}
/* the table's one call at `over`. Local / friendly games record now. A ranked game waits (up to `wait` ms) for the server's own move of the
   rating and is recorded as a receipt; `update(model)` is called as the plate's facts arrive. -> the first model. */
function finish(s, over, ctx, o){
  o = o || {};
  var g = gameOf(s, over, ctx, o.now), update = o.update || function(){};
  if(!g) return {kind: "none", events: [], store: V().store()};
  if(g.kind !== "ranked"){
    var rec = recordGame(g); if(rec && g.seed) shelve(g.id, s);
    return {kind: g.kind, game: rec ? rec.game : g, events: rec ? rec.events : [], store: rec ? rec.store : V().store(), ranked: null};
  }
  /* ranked: what the cache knew BEFORE this read (for "was #14 when you last looked") */
  var was = V().readCache(), model = {kind: "ranked", game: g, events: [], store: V().store(), ranked: {state: "wait", was: was && was.you && was.you.rank != null && Date.now() - was.at < 7 * 86400000 ? was.you.rank : null}};
  var seat = s.seat, t0 = Date.now(), wait = o.wait == null ? 12000 : o.wait, stop = false, timer = null;
  var rank = function(){ try { return s.channel().rank(); } catch(e){ return null; } };
  /* the seat that did not make the move that ended the game is never TOLD the result: the channel's own `result()` asks the function for it (a few tries, a second apart;
     the classic page's RankChange does the same). `rank()` fills as it hears; the poll below reads it. */
  try { var ch0 = s.channel(); if(ch0 && typeof ch0.result === "function") ch0.result(Math.max(1, Math.round(wait / 1000)), 1000).then(null, function(){}); } catch(e){}
  var poll = function(){
    if(stop) return;
    var rk = rank(), res = rk && rk.result, ch = res && res.change && res.change[seat];
    if(ch && isFinite(ch.from) && isFinite(ch.to)){
      g.rating = {from: ch.from, to: ch.to};
      var rec2 = recordGame(g);
      model = Object.assign({}, model, {store: rec2 ? rec2.store : V().store(), events: rec2 ? rec2.events : [], ranked: Object.assign({}, model.ranked, {state: "ok", from: ch.from, to: ch.to, stand: "loading"})});
      update(model);
      V().ladderLoad().then(function(r){
        if(stop) return;
        model = Object.assign({}, model, {ranked: Object.assign({}, model.ranked, {stand: "ok", you: r.you, floor: r.floor})}); update(model);
      }, function(){ if(!stop){ model = Object.assign({}, model, {ranked: Object.assign({}, model.ranked, {stand: "fail"})}); update(model); } });
      return;
    }
    /* M13 S5c: a LEAN ranked game the server could not settle (the records disagree and none replays) moves no rating: say so, then stop */
    if(rk && rk.disputed === true){ model = Object.assign({}, model, {ranked: Object.assign({}, model.ranked, {state: "disputed"})}); update(model); return; }
    if(Date.now() - t0 > wait){ model = Object.assign({}, model, {ranked: Object.assign({}, model.ranked, {state: "late"})}); update(model); return; }
    timer = setTimeout(poll, 300);
  };
  poll();
  model.cancel = function(){ stop = true; clearTimeout(timer); };
  return model;
}

/* ============================================================
   C5 THE PLATE — beats, the ranked plate, the buttons per variant
   ============================================================ */
/* the beats of a game (P9 order, at most two): [{ic, t, d}] — every sentence is a fact of the store after the game */
function beatsOf(events, g, s){
  var Pt = PT(), h = root.HEROES || [], camp = CC().campaign(s, h), out = [];
  events.forEach(function(e){
    var m, t, d;
    /* the Road retired into THE FIELD (M7c): its summit / tier / rung events are kept in the store, never drawn */
    if(e.t === "field"){ out.push({k: e.t, ic: "sun", t: "Campaign cleared", d: "Every matchup won, going first and going second: " + camp.total + " of " + camp.total + "."}); }
    else if(e.t === "half"){ out.push({k: e.t, ic: "road", t: Pt.hname(e.me) + " vs " + Pt.hname(e.foe) + ": won", d: (e.first ? "Going first" : "Going second") + " · " + camp.green + " of " + camp.total + " on the field"}); }
    else if(e.t === "rank"){
      m = CC().mastery(s, e.hero, h); t = Pt.hname(e.hero) + " is now " + Pt.cap1(m.name.toLowerCase());
      d = m.beat + " of " + m.n + " Sharp foes beaten with " + Pt.first(e.hero) + (m.next ? " · " + Math.max(0, (m.rank < 3 ? m.need.proven : m.next.need) - m.beat) + " more for " + (m.next.rank >= 5 ? "the Dawnblade" : Pt.cap1(m.next.name.toLowerCase())) : "");
      out.push({k: e.t, ic: "seal", t: t, d: d});
    }
    else if(e.t === "daily"){
      var st = CC().streak(s, g.day || today()), days = s.marks.days, fast = null;
      Object.keys(days).forEach(function(k){ if(days[k].r === "w" && (fast == null || days[k].turns < fast)) fast = days[k].turns; });
      if(e.r === "w"){
        var bits = []; if(st.cur >= 2) bits.push(Pt.cap1(Pt.numw(st.cur)) + " days running");
        bits.push(fast === e.turns ? "your fastest daily win so far" : "your fastest daily win so far is " + fast);
        out.push({k: e.t, ic: "cal", t: "Won in " + e.turns + " turns", d: bits.join(" · ").replace(/^./, function(c){ return c.toUpperCase(); })});
      } else out.push({k: e.t, ic: "cal", t: (e.r === "l" ? "Lost" : "Drew") + " on turn " + e.turns, d: "That is today’s result. Play it again for practice: same deal, nothing changes."});
    }
    else if(e.t === "best"){
      out.push({k: e.t, ic: "sun", t: e.which === "fastWin" ? "Fastest win: " + e.value + " turns" : "Closest win: " + e.value + (e.value === 1 ? " life left" : " life left"),
        d: e.was == null ? "Your first one" : "Was " + e.was + (e.which === "fastWin" ? " turns" : " life left")});
    }
    else if(e.t === "pair"){
      m = CC().mastery(s, e.hero, h);
      out.push({k: e.t, ic: "seal", t: Pt.hname(e.hero) + ": " + Pt.plural(e.beaten, "foe") + " beaten",
        d: e.beaten === 1 ? Pt.hname(g.foe) + ", for the first time" : m.next ? Math.max(0, (m.rank < 3 ? m.need.proven : m.next.need) - m.beat) + " more for " + (m.next.rank >= 5 ? "the Dawnblade" : Pt.cap1(m.next.name.toLowerCase())) : "Every foe beaten"});
    }
  });
  return out.slice(0, 2);
}
function Beats(p){
  var Pt = PT(), b = p.beats;
  return html`<div class=${"plate beats" + (b.length === 1 ? " one" : "")} data-b="plate"><div class="mono">${p.label}</div>${b.map(function(x){
    return html`<div class="beat"><span class="bi">${Pt.Ic(x.ic, 24)}</span><span class="sp"><div class="ttl3" style="font-size:19px">${x.t}</div><div class="t13" style="font-size:13px;line-height:16px">${x.d}</div></span></div>`; })}</div>`;
}
/* the ranked plate (a button to C4): "RATED GAME · THE SERVER'S NUMBERS", old numeral → new, the move chip, the standing line */
function RankedPlate(p){
  var Pt = PT(), r = p.ranked, Mv = Pt.Mv;
  if(r.state === "wait") return html`<div class="plate" style="pointer-events:none" data-b="plate-wait"><div class="mono">Rated game · the server’s numbers</div><div class="row" style="margin-top:8px;gap:10px;align-items:center"><span class="skel" style="width:96px;height:34px;border-radius:10px"></span><span class="mono br">Recording the result<span class="dots"><i></i><i></i><i></i></span></span></div><div class="stand"><span>Your new rating appears the moment the server has it.</span></div></div>`;
  if(r.state === "disputed") return html`<div class="plate" style="pointer-events:none" data-b="plate-disputed"><div class="mono">Rated game · the server’s numbers</div><div class="row" style="margin-top:8px"><span class="ttl3" style="font-size:19px">Disputed · no rating moved</span></div><div class="stand"><span>The two phones’ records of this game did not agree, so the server could not settle it.</span></div></div>`;
  if(r.state === "late") return html`<button class="plate" data-tap data-b="plate" onClick=${p.onLadder} aria-label="The ladder"><div class="mono">Rated game · the server’s numbers</div><div class="row" style="margin-top:8px"><span class="ttl3" style="font-size:19px">The server has the result</span></div><div class="stand"><span>Your rating shows on the ladder when it answers.</span><span class="sp"></span>${Pt.Ic("next", 18)}</div></button>`;
  var you = r.you, place = you && !you.listed && you.toGo > 0, d = r.to - r.from, stand;
  if(r.stand === "loading") stand = html`<span>Reading the ladder…</span>`;
  else if(r.stand === "fail" || !you) stand = html`<span>Your new standing shows on the ladder.</span>`;
  else if(place) stand = html`<span>Rated game <b>${you.games}</b> of ${r.floor}. ${you.toGo === 1 ? "One more" : Pt.cap1(Pt.numw(you.toGo)) + " more"} and you are on the ladder.</span>`;
  else if(you.listed) stand = html`<span><b>#${you.rank}</b> on the ladder${r.was != null ? (r.was !== you.rank ? " · was #" + r.was + " when you last looked" : " · as when you last looked") : ""}</span>`;
  else stand = html`<span>Choose a player name and you are on the ladder.</span>`;
  return html`<button class="plate" data-tap data-b="plate" onClick=${p.onLadder} aria-label="Your rating, then the ladder"><div class="mono">${place ? "Your first rated games" : "Rated game · the server’s numbers"}</div>
    <div class="row" style="margin-top:4px;gap:10px;align-items:center"><span class="old" aria-label=${"Was " + r.from}>${r.from}</span>${Pt.Ic("next", 22)}<span class="new" aria-label=${"Now " + r.to}>${r.to}</span><span class="sp"></span><span style="text-align:right"><${Mv} d=${d} big=${true}/></span></div>
    <div class="stand">${stand}${r.stand === "ok" && you && you.listed ? html`<span class="sp"></span>${Pt.Ic("next", 18)}` : null}</div></button>`;
}
/* what F7's pad shows under the paper and on its buttons, for a recorded game: {cls, plate, cap, acts:{a,b,c}} or null (nothing to add) */
function resultKit(m){
  if(!m || m.kind === "none") return null;
  var Pt = PT(), g = m.game, ev = m.events || [], h = m.hooks || {}, s = m.store, nx = CC().pickUnbeaten(s, root.HEROES || []);
  var kit = {cls: "cx c5", plate: null, cap: null, acts: {}};
  var daily = ev.filter(function(e){ return e.t === "daily"; })[0], camp = !!g && CC().campaignGame(g);
  if(m.kind === "ranked"){ kit.plate = html`<${Pt.Sprite}/><${RankedPlate} ranked=${m.ranked} onLadder=${h.onLadder}/>`; return kit; }
  var beats = beatsOf(ev, g || {}, s);
  if(beats.length){
    kit.plate = html`<${Pt.Sprite}/><${Beats} beats=${beats} label=${daily ? "Today’s challenge · your official try" : "What this game did"}/>`;
  } else kit.cap = g && g.house ? "House rules: saved to your history, and counted nowhere else." : "Saved to your record.";
  if(daily && g){
    var rec = s.marks.days[g.day];
    kit.acts = {a: {label: "Share", onClick: function(){ h.onShare && h.onShare(shareText(g.day, rec)); }},
      c: daily.r === "w" ? {label: "Back to the Circuit", onClick: h.onCircuit} : {label: "Practice this deal", onClick: h.onPractice}};
  } else if(camp && nx && h.onNext){
    /* a campaign match (the caller passes onNext only for one): the third button starts the next unbeaten half (THE FIELD, M7c) */
    kit.acts = {a: {label: "Rematch", onClick: h.onRematch}, b: {label: "Leave", onClick: h.onLeave}, c: {label: "Next opponent", onClick: function(){ h.onNext(nx); }}};
  }
  return kit;
}

/* ============================================================
   C6 The Circuit
   ============================================================ */
function C6(p){
  var nav = p.nav, Pt = PT(), html_ = html, Vw = V(), s = Vw.useStore(), net = Vw.net(), Ic = Pt.Ic;
  Pt.useNet();
  var day = today(), deal = CC().dailyDeal(day, root.HEROES || []), rec = s.marks.days[day], hs = root.HEROES || [], camp = CC().campaign(s, hs), st = CC().streak(s, day);
  var srv = Vw.serverNow(), you = srv && srv.you && srv.you.games > 0 ? srv.you : null, offline = net.state === "fail" && !!srv && !srv.live;
  var last = Object.keys(s.marks.days).sort().filter(function(d){ return d < day; }).pop();
  /* the line under the deal: the run when there is one (the store's own count), else when it was last played, else the plain promise */
  var strk = st.cur >= 1 ? html_`<div class="strk" data-b="streak">Day ${st.cur} streak</div>`
    : last ? html_`<div class="t13" style="margin-top:3px">Last played ${Math.round((Date.parse(day) - Date.parse(last)) / 86400000)} days ago.</div>` : html_`<div class="t13" style="margin-top:3px">Same deal for everyone.</div>`;
  var path = srv ? Vw.ratingPath(you, srv.mine) : null;
  var pill = rec ? html_`<span class=${"pill " + (rec.r === "w" ? "w" : rec.r === "l" ? "l" : "d")}>${Ic(rec.r === "w" ? "check" : "x", 14)} ${rec.r === "w" ? "Won" : rec.r === "l" ? "Lost" : "Drew"} · turn ${rec.turns}</span>` : html_`<span class="pill br">Not played yet</span>`;
  /* THE FIELD's card (M7c): one dot per hero of yours — green when its whole row is, gold when it has started */
  var dots = hs.map(function(h){ var r = camp.hero[h.k] || {green: 0, total: 0}; return html_`<i class=${r.total && r.green === r.total ? "c" : r.green ? "n" : ""}></i>`; });
  var rowsDone = hs.filter(function(h){ var r = camp.hero[h.k]; return r && r.total && r.green === r.total; }).length;
  var nx = CC().pickUnbeaten(s, hs);
  var primary = !rec ? {label: "Play today’s challenge", go: function(){ nav.go("c8"); }} : nx ? {label: "Random unbeaten match", go: function(){ nav.fight(nx); }} : {label: "Play", go: nav.toWays};
  var standing;
  if(you) standing = html_`<div class="row" style="margin-top:8px;gap:${offline ? 10 : 12}px"><span class="nn m" style=${offline ? "color:var(--ink-1)" : ""}>${you.rating}</span><span class="sp">${offline ? html_`<div class="t13">As of ${Vw.agoLong(Date.now() - srv.at)} ago. The server is not answering.</div>` : html_`<div class="ttl3">${you.listed && you.rank != null ? "#" + you.rank + " on the ladder" : "Rated, not yet listed"}</div>`}</span>${!offline && path ? html_`<${Pt.Mv} d=${path.move}/>` : null}${Ic("next", 22)}</div>`;
  else standing = html_`<div class="row" style="margin-top:8px;gap:12px"><span class="nn m" style="color:var(--ink-2)">1200</span><span class="sp"><div class="t13">Everyone starts here. Open a ranked table to be rated.</div></span>${Ic("next", 22)}</div>`;
  return html_`<div class="scr cx c6" data-b="c6"><${Pt.Sprite}/><div class="frame">
    <${Pt.Hdr} title="The circuit" onBack=${nav.toTitle}/>
    <div class="vw"><div class="col6">
      <button class="card k1 cx-card lead btnlike" data-tap data-b="daily" onClick=${function(){ nav.go("c8"); }}>
        <div class="row"><h2 class="ct br">Today’s challenge</h2><span class="sp"></span>${pill}</div>
        <div class="row" style="margin-top:12px;gap:12px"><span class="vs"><${Pt.Pt} k=${deal.me} s=${52} cls="you" pos="50% 18%"/><${Pt.Pt} k=${deal.foe} s=${52} cls="opp" pos="50% 18%"/></span><span class="sp"><div class=${"ttl2" + ((Pt.hname(deal.me) + Pt.hname(deal.foe)).length > 12 ? " long" : "")}>${Pt.hname(deal.me)} <span style="color:var(--ink-2)">vs</span> ${Pt.hname(deal.foe)}</div>${strk}</span>${Ic("next", 22)}</div>
        <div class="mono i1 ft" data-b="resets">${rec ? "Next deal in " : "Resets in "}${resetIn()}</div></button>
      <button class="card k2 cx-card btnlike" data-tap data-b="field-door" onClick=${function(){ nav.go("c7"); }}>
        <div class="row"><h2 class="ct">The field</h2><span class="sp"></span><span class="mono i1">${rowsDone} of ${hs.length} heroes done</span></div>
        <div style="margin-top:12px"><div class="dots17" role="img" aria-label=${rowsDone + " of " + hs.length + " heroes have won every matchup"}>${dots}</div></div>
        <div class="row" style="margin-top:12px;gap:12px"><span class="sp"><div class="mono br">${camp.total && !camp.open.length ? "Campaign cleared" : "Your campaign"}</div><div class="ttl3">${camp.green} of ${camp.total} matchups won</div></span>${Ic("next", 22)}</div></button>
      <button class="card k3 cx-card btnlike" data-tap data-b="standing" onClick=${function(){ nav.go("c4"); }}><div class="row"><h2 class="ct">Your standing</h2><span class="sp"></span><span class="mono i1">${you ? you.wins + " won · " + you.losses + " lost" : "Not rated yet"}</span></div>${standing}</button>
      <div class="tilerow"><button class="tilel" data-tap data-b="record" onClick=${function(){ nav.go("c1"); }}>${Ic("pad", 22)}<span class="ttl3" style="font-size:17px">Your record</span></button>
        <button class="tilel" data-tap data-b="heroes" onClick=${function(){ nav.go("c2"); }}>${Ic("heroes", 22)}<span class="ttl3" style="font-size:17px">Heroes</span></button></div></div>
    <div class="hub"><button class="btn" data-tap data-b="primary" onClick=${primary.go}>${primary.label}</button></div></div></div></div>`;
}

/* ============================================================
   C7 THE FIELD (Alpha M7c, docs/ALPHA.md §4) — the Road retired into it (RULING, user 2026-12-03). One grid: your heroes down,
   foes across (mirrors in); each box split going first | going second with W–L; a half is green at its first win. Built over
   DawnCircuit.cells (any receipts): `p.cells` lets M18 draw a ranked Field with the same component; the campaign's is field(store).
   ============================================================ */
function wl(c){ return c.w + "–" + c.l + (c.d ? "–" + c.d : ""); }
function C7(p){
  var nav = p.nav, Pt = PT(), Vw = V(), s = Vw.useStore(), hs = root.HEROES || [], C = CC();
  var f = p.cells || C.field(s), camp = C.campaign(s, hs), keys = hs.map(function(h){ return h.k; }), N = keys.length;
  var st = useState(p.pick || null), sel = st[0], setSel = st[1], sc = useRef(null);
  useEffect(function(){
    var el = sc.current, b = el && el.querySelector(".fhalf.on");
    if(el && b){ el.scrollTop = Math.max(0, b.offsetTop - 120); el.scrollLeft = Math.max(0, b.offsetLeft - 140); }
  }, []);
  var cell = function(me, foe, first){ return f[C.cellKey(me, foe, first)] || {w: 0, l: 0, d: 0}; };
  var half = function(me, foe, first){
    var c = cell(me, foe, first), g = c.w > 0, n = c.w + c.l + c.d, on = !!sel && sel.me === me && sel.foe === foe && sel.first === first;
    return html`<button class=${"fhalf" + (g ? " g" : "") + (on ? " on" : "") + (n ? "" : " nil")} data-tap data-b=${"half-" + me + "-" + foe + "-" + (first ? 1 : 2)} aria-pressed=${on ? "true" : "false"}
      aria-label=${Pt.hname(me) + " against " + Pt.hname(foe) + ", going " + (first ? "first" : "second") + ": " + (n ? wl(c) : "not played") + (g ? ", a win" : "")}
      onClick=${function(){ setSel({me: me, foe: foe, first: first}); }}><i>${first ? "1st" : "2nd"}</i><b>${n ? wl(c) : "–"}</b></button>`;
  };
  var cols = "grid-template-columns:56px repeat(" + N + ",96px)", grid = [html`<div class="fq corner"><span>You ↓</span><span>Foe →</span></div>`];
  keys.forEach(function(k){ grid.push(html`<div class="fq fhd" data-b=${"fh-" + k}><${Pt.Pt} k=${k} s=${34} cls="opp" pos="50% 18%"/><span>${Pt.hname(k)}</span></div>`); });
  keys.forEach(function(me){
    var h = camp.hero[me] || {green: 0, total: N * 2}, done = h.total > 0 && h.green === h.total;
    grid.push(html`<div class=${"fq frw" + (done ? " done" : "")} data-b=${"fr-" + me}><${Pt.Pt} k=${me} s=${34} cls="you" pos="50% 18%"/><span>${h.green}/${h.total}</span></div>`);
    keys.forEach(function(foe){ grid.push(html`<div class=${"fq fbx" + (me === foe ? " mir" : "")}>${half(me, foe, true)}${half(me, foe, false)}</div>`); });
  });
  var frac = camp.total ? camp.green / camp.total : 0, all = camp.total > 0 && !camp.open.length;
  var pick = sel ? cell(sel.me, sel.foe, sel.first) : null;
  var line = sel ? html`<span class="ttl3">${Pt.hname(sel.me)} <span style="color:var(--ink-2)">vs</span> ${Pt.hname(sel.foe)}</span><span class="mono i1">${sel.first ? "You go first" : "You go second"} · ${pick.w + pick.l + pick.d ? wl(pick) : "not played yet"}</span>`
    : html`<span class="mono i1">${all ? "Every matchup is won. Replay any of them." : "Tap 1st or 2nd to pick a match"}</span>`;
  var random = function(){ var pk = C.pickUnbeaten(s, hs); if(pk) nav.fight(pk); };
  return html`<div class="scr cx c7" data-b="c7"><${Pt.Sprite}/><div class="frame">
    <${Pt.Hdr} sub="Every matchup, both turn orders" title="The field" onBack=${function(){ p.from === "sel" ? nav.toSel() : nav.go("c6"); }}/>
    <div class="vw"><div class="bar2" data-b="field-bar"><span class="mono i1">${all ? "Campaign cleared · " : ""}${camp.green} of ${camp.total} won</span><span class="tr"><i style=${"transform:scaleX(" + frac.toFixed(3) + ")"}></i></span></div>
      <div class="fsc" ref=${sc} data-b="field"><div class="fld" style=${cols}>${grid}</div></div>
      <div class="fsel" data-b="field-pick">${line}</div>
      <div class="hub"><button class=${"btn sec" + (camp.open.length ? "" : " dis")} disabled=${!camp.open.length} data-tap=${camp.open.length ? "" : undefined} data-b="field-random" onClick=${random}>Random unbeaten</button>
        <button class=${"btn" + (sel ? "" : " dis")} disabled=${!sel} data-tap=${sel ? "" : undefined} data-b="fight" onClick=${sel ? function(){ nav.fight(sel); } : null}>Fight</button></div></div></div></div>`;
}

/* ============================================================
   C8 Today's challenge
   ============================================================ */
function Faces(p){
  var Pt = PT(), a = Pt.art(p.deal.me), b = Pt.art(p.deal.foe);
  return html`<div class=${"faces" + (p.sh ? " sh" : "")}><div class="face me" style=${a ? "background-image:url(" + a + ")" : ""}><div class="who"><b>${Pt.hname(p.deal.me)}</b><span>You play</span></div></div>
    <div class="vsm">VS</div>
    <div class="face them" style=${b ? "background-image:url(" + b + ")" : ""}><div class="who"><b>${Pt.hname(p.deal.foe)}</b><span>Against</span></div></div></div>`;
}
function C8(p){
  var nav = p.nav, Pt = PT(), Vw = V(), s = Vw.useStore(), Ic = Pt.Ic, ui = useState(""), msg = ui[0], setMsg = ui[1];
  var day = today(), deal = CC().dailyDeal(day, root.HEROES || []), rec = s.marks.days[day];
  var week = weekStrip(s, day), stats = dailyStats(s, day), rules = {fn: Pt.hname(deal.foe)};
  var wk = html`<div class="week">${week.map(function(w){
    var c = w.r === "w" ? "w" : w.r === "l" ? "l" : w.r === "d" ? "d" : "n", word = w.r === "w" ? "won" : w.r === "l" ? "lost" : w.r === "d" ? "drew" : "not played";
    return html`<div class=${"wd " + c + (w.today ? " today" : "")} role="img" aria-label=${w.name + ": " + word + (w.today ? ", today" : "")}><span class="mono">${w.name.charAt(0)}</span><b>${w.r ? w.r.toUpperCase() : "–"}</b></div>`; })}</div>`;
  var sub = dateWord(day) + " · resets in " + resetIn();
  var copy = function(){
    var t = shareText(day, rec);
    try { root.navigator.clipboard.writeText(t).then(function(){ setMsg("Copied"); setTimeout(function(){ setMsg(""); }, 1600); }, function(){ setMsg("Could not copy here"); }); } catch(e){ setMsg("Could not copy here"); }
  };
  var line = function(ic, t){ return html`<div class="rl">${Ic(ic, 22)}<div class="t13" style="font-size:14px;line-height:19px;color:var(--ink-1)">${t}</div></div>`; };
  var body;
  if(!rec) body = html`<div class="stack"><${Faces} deal=${deal}/>
      <div>${line("cal", html`<b>Same deal for everyone today:</b> the same two decks, the same shuffle, the same coin.`)}${line("board", html`Decks as printed. The AI plays at its sharpest. <b>${deal.first === 0 ? "You go first" : rules.fn + " goes first"}</b> by the coin.`)}${line("flag", html`<b>One official try a day.</b> Your first finished game is today’s result. After that, play it again for practice.`)}</div>
      ${wk}${Object.keys(s.marks.days).length ? html`<div class="mono i1" style="text-align:center">${stats}</div>` : null}</div>
      <div class="hub"><button class="btn" data-tap data-b="play" onClick=${function(){ nav.daily(); }}>Play today’s deal</button></div>`;
  else {
    var won = rec.r === "w", head = won ? "Won in " + rec.turns + " turns" : rec.r === "l" ? "Lost on turn " + rec.turns : "Drew on turn " + rec.turns;
    var sub1 = won ? "You finished on " + rec.life + " life" : rec.r === "l" ? rules.fn + " finished the game ahead" : "A dead position";
    var days = s.marks.days, fast = null; Object.keys(days).forEach(function(k){ if(days[k].r === "w" && (fast == null || days[k].turns < fast)) fast = days[k].turns; });
    var foot = won ? (fast != null ? "Your fastest daily win so far is " + fast + " turns." : "") : "That is today’s result. A new deal arrives in " + resetIn() + ".";
    body = html`<div class="stack two"><${Faces} deal=${deal} sh=${true}/><div class="cx-card lead"><div class="row"><span class=${"rs " + rec.r}>${rec.r === "w" ? "WON" : rec.r === "l" ? "LOST" : "DREW"}</span><span style="margin-left:12px"><div class="ttl2">${head}</div><div class="mono i1" style="margin-top:3px">${sub1}</div></span></div>
        <div class="mono only-c" style="margin-top:8px">${Pt.hname(deal.me)} vs ${Pt.hname(deal.foe)}</div><p class="t13" style="margin-top:10px">${foot}</p></div>
      <div class="share" data-b="share">${shareText(day, rec)}</div>${wk}<div class="mono i1" style="text-align:center">${stats}</div></div>
      <div class="hub two"><button class="btn sec sp" style="min-width:0" data-tap data-b="practice" onClick=${function(){ nav.daily(true); }}>Practice this deal</button></div>
      <div class="hub"><button class="btn" data-tap data-b="copy" onClick=${copy}>${msg ? null : Ic("copy", 22)}${msg || "Copy my result"}</button></div>`;
  }
  return html`<div class="scr cx c8" data-b="c8"><${Pt.Sprite}/><div class="frame"><${Pt.Hdr} sub=${sub} title="Today’s challenge" onBack=${function(){ nav.go("c6"); }}/><div class="vw">${body}</div></div></div>`;
}

/* ============================================================
   HOOKS into F2, F3, F4, F8
   ============================================================ */
/* F2's fifth card: "The Circuit" (always lit: the solo half needs no server) */
var WAYS_CARD = {id: "circuit", title: "The Circuit", text: "Your field, today’s challenge, your record and the ladder.", tag: "Solo progress · no sign-in"};
/* F3: a hero's mastery pips (at SPARRED and above only: an untried hero shows none) */
function tilePips(k){
  try {
    var s = V().store(), m = CC().mastery(s, k, root.HEROES || []);
    if(m.rank < 1) return null;
    var out = [];
    for(var i = 0; i < 5; i++) out.push(html`<svg class=${"pip" + (i < m.rank ? " on" : "")} width="8" height="8" viewBox="0 0 24 24"><path d="M12 2L22 12 12 22 2 12z"/></svg>`);
    return html`<span class="mp" role="img" aria-label=${"Mastery " + m.rank + " of 5, " + m.name.toLowerCase()}>${out}</span>`;
  } catch(e){ return null; }
}
function peekPips(k){
  try {
    var s = V().store(), m = CC().mastery(s, k, root.HEROES || []);
    if(m.rank < 1) return null;
    var Pt = PT();
    return html`<span class="mp2" data-b="peek-rank"><${Pt.Pips} n=${m.rank} px=${14} gap=${3}/><span class="mono br">${m.name}</span></span>`;
  } catch(e){ return null; }
}
/* F4's label, per context: the daily (a campaign match is labelled by its own seating, ui/select.js campSeating) */
function sitLabel(ctx, foe){
  if(!ctx) return null;
  if(ctx.kind === "daily") return "Today’s challenge";
  if(ctx.kind === "tutorial") return "Tutorial · your mirror";
  return null;
}
/* the daily's seating: the seed's coin decides, no choice */
function dailySeating(first, foeName){
  return {label: "The coin", text: first === 0 ? "You go first" : foeName + " goes first", first: first, choices: null, ready: true, coin: true};
}

return {C5: null, C6: C6, C7: C7, C8: C8, finish: finish, gameOf: gameOf, recordGame: recordGame, beatsOf: beatsOf, resultKit: resultKit, RankedPlate: RankedPlate, Beats: Beats,
  shareText: shareText, weekStrip: weekStrip, dailyStats: dailyStats, resetIn: resetIn, dateWord: dateWord, today: today,
  WAYS_CARD: WAYS_CARD, tilePips: tilePips, peekPips: peekPips, sitLabel: sitLabel, dailySeating: dailySeating};
});
