/* ============================================================
   ui/cuphall.js — DawnUICupHall: THE PAGES OF A TOURNAMENT WITH FRIENDS (B11, docs/MULTIPLAYER.md 4.5). On demand (ui/lazy.js, groups "net" and "cup"). ui/cupnet.js keeps this phone's chair and
   speaks with the room; the draft and the bracket are ui/cup.js's own, so both kinds of tournament look and work alike.

     Page {code, name, onName(name), pace, onBack, onPlay(match), onResume(saved), onTable(t), onSlot(slot), onExit(to), onSat(), ranked}     whichever of these it is time for
       a name     asked once, where this phone has none                 Start     four or eight (ui/cup.js)
       Chairs     the room before it begins: who sits, the link, and the host's one button. The computer takes what is still open
       Board · Tree     ui/cup.js
       Meet       my table with another person: both sit down, and the game opens by itself. Whoever waits alone for three minutes may go through
     t: {how: "room-host" | "room-guest", code, key, hero, foe, rules, mate, up}     a friends' table (ui/friend.js `table`) between two who are both there; `up`: the host's end stands, the other phone may call
     linkOf(env, code)     the link that brings a friend to a chair

   THE RANKED ONE (v9.94, `ranked`; server/cuproom.js) goes through the same pages, and is nobody's: whoever opens the page sits down (`door`: the sign-in), and
       Gather     who waits, and the time until it begins. Then everybody is asked whether they are there; `onAside(desk, screen)`: a practice draft meanwhile, or the doors, and the desk rings the bell behind it
       Meet       both open the ranked table the judge has made for them. Two minutes, not three
     onNameless()     a ranked player has a name: the doors ask for it

   Leaving the page leaves nothing: the chair is kept, and the tournament goes on. Only "Leave" gives it up.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/cup.js"), require("./cup.js"), require("./cupnet.js"));
  else root.DawnUICupHall = factory(root, root.DawnCup, root.DawnUICup, root.DawnUICupNet);
})(typeof self !== "undefined" ? self : this, function(root, C, CU, CN){

var P = root.htmPreact || {}, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
var F = function(){ return root.DawnUIFlow; }, linkOf = function(env, code){ return F().pageOf(env) + "?cup=" + encodeURIComponent(code); };
var Btn = function(b, text, on, sec, off){ return html`<button class=${"btn" + (sec ? " sec" : "") + (off ? " dis" : "")} disabled=${!!off} data-tap data-b=${b} onClick=${on}>${text}</button>`; };
/* why a door is shut */
var NO = {
  "no-cup": ["That tournament is over", "It has ended, or the link is old."],
  begun: ["It has begun", "Nobody can sit down any more. Ask your friend to call you for the next one."],
  full: ["Every chair is taken", "Ask your friend to call you for the next one."],
  auth: ["Your place is gone", "Somebody gave your chair up."],
  few: ["That cannot be played", "Too few heroes are left for so many players."],
  asleep: ["Your chair is free again", "Nobody answered on this phone."],
  unavailable: ["The server did not answer", "Check your connection, then try again."]
};
/* the rule sheet of every table: Standard, and the bracket's coin has said who begins (that player's phone opens the table) */
var sheet = function(){ return root.DawnHouse.makeRules({first: "host"}); };
var clock = function(ms){ var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + s % 60; };

function Name(p){
  var d = useState(""), go = function(){ var n = d[0].trim(); if(n) p.onName(n); };
  return html`<div class="scr cu cu-name" data-b="cup-name"><div class="frame"><h1>Your name</h1><p>The others see it on the bracket.</p>
    <input class="ta" data-b="cup-name-input" aria-label="Your name" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" value=${d[0]} onInput=${function(e){ d[1](e.target.value); }} onKeyDown=${function(e){ if(e.key === "Enter") go(); }}/>
    <div class="drfoot"><${F().Thumb} onBack=${p.onBack}>${Btn("cup-name-go", "Go on", go, false, !d[0].trim())}</${F().Thumb}></div></div></div>`;
}
/* ---- before it begins ---- */
function Chairs(p){
  var d = p.desk, r = d.room(), me = d.me, host = d.host(), lead = d.leads(), sd = useState(""), q = useState(false), hold = useRef(r.chairs.filter(Boolean).length), n = r.chairs.filter(Boolean).length;
  useEffect(function(){ if(n > hold.current) CU.cue("bell"); hold.current = n; }, [n]);
  var send = function(){ F().share(root, linkOf(root, d.code), "Sit down at my Dawnblade tournament.").then(function(x){ sd[1](x === "copied" ? "The link is copied. Paste it to your friends." : x === "shown" ? linkOf(root, d.code) : ""); }); };
  return html`<div class="scr cu cu-hall" data-b="cup-chairs"><div class="frame"><div class="cu-top"><h1>${host ? "Your tournament" : d.name(r.host) + "\u2019s tournament"}</h1><button class="cu-end" data-tap data-b="cup-end" onClick=${function(){ q[1](true); }}>Leave</button></div>
    <div class=${"cu-seats n" + r.n}>${r.chairs.map(function(c, i){ return html`<div key=${i} class=${"cu-seat" + (c ? i === me ? " me" : "" : " e")} data-b=${"seat-" + i}><b>${c ? i === me ? "You" : d.name(i) : "Open"}</b>${c ? null : html`<small>or the computer</small>`}</div>`; })}</div>
    <p class="cu-no" role="status" data-b="cup-note">${p.note || sd[0]}</p>
    <div class="drfoot">${n < r.n ? Btn("cup-link", "Send your friends the link", send, lead) : null}<${F().Thumb} onBack=${p.onBack}>${lead ? Btn("cup-start", "Start", function(){ d.start(); }) : Btn("cup-wait", d.name(r.host) + " starts it", null, true, true)}</${F().Thumb}></div>
  </div>${q[0] ? html`<${CU.Quit} b="cup-ask" title="Leave this tournament?" text="Your chair is free again." onNo=${function(){ q[1](false); }} btns=${[["cup-end-yes", "Leave", p.onLeave], ["cup-end-no", "Stay", function(){ q[1](false); }]]}/>` : null}</div>`;
}
/* the ranked one: nobody's tournament, so nobody starts it */
function Gather(p){
  var d = p.desk, r = d.room(), t = useState(0), q = useState(false), on = r.chairs.filter(Boolean).length, ask = d.ready(), w = d.wait(), hold = useRef(on), rung = useRef(false);
  useEffect(function(){ var i = setInterval(function(){ t[1](function(n){ return n + 1; }); }, 250); return function(){ clearInterval(i); }; }, []);
  useEffect(function(){ if(on > hold.current && !ask) CU.cue("slap", {gain: .5}); hold.current = on; }, [on]);
  useEffect(function(){ if(ask && !ask.me && !rung.current){ CU.cue("bell"); try { if(root.navigator.vibrate) root.navigator.vibrate([40, 90, 40]); } catch(e){} } rung.current = !!ask; }, [!!ask]);
  return html`<div class="scr cu cu-hall rk" data-b="cup-gather"><div class="frame"><div class="cu-top"><h1 role="status">${ask ? ask.me ? "It begins" : "Are you here?" : w != null ? "Begins in " + clock(w) : "Waiting for players"}</h1><button class="cu-end" data-tap data-b="cup-end" onClick=${function(){ q[1](true); }}>Leave</button></div>
    <div class="cu-seats n8">${r.chairs.map(function(c, i){ return html`<div key=${i} class=${"cu-seat" + (c ? i === d.me ? " me" : "" : " e")} data-b=${"seat-" + i}><b>${c ? d.name(i) : "Open"}</b>${c ? html`<small>${c.rating}</small>` : null}</div>`; })}</div>
    ${!ask && w == null ? html`<${root.DawnUIWait.Waited} since=${d.sat = d.sat || Date.now()}/>` : null}
    <p class="cu-no" role="status" data-b="cup-note">${p.note || (ask ? ask.yes + " of " + on + " are here." : on < 4 ? "Four players are enough." : "")}</p>
    ${!ask && on < 4 && root.DawnUIPub ? html`<div class="cu-hour"><${root.DawnUIPub.Hour} cls="hourlink"/></div>` : null}
    <div class="drfoot"><${F().Thumb} onBack=${p.onBack}>${ask ? ask.me ? Btn("cup-wait", "Waiting for the others", null, true, true) : Btn("cup-ready", "I am here \u00b7 " + Math.ceil(ask.left / 1000), function(){ d.imHere(); }) : Btn("cup-play", "Practice draft", function(){ p.onAside(d, "draft"); })}</${F().Thumb}></div>
  </div>${q[0] ? html`<${CU.Quit} b="cup-ask" title="Leave this tournament?" text="Your chair is free again." onNo=${function(){ q[1](false); }} btns=${[["cup-end-yes", "Leave", p.onLeave], ["cup-end-no", "Stay", function(){ q[1](false); }]]}/>` : null}</div>`;
}
/* ---- my table ---- */
function Meet(p){
  var d = p.desk, m = p.m, t = useState(0), gone = useRef(false), here = m.near[1] > 0, host = m.table && m.table.host === d.me, PB = root.DawnUIPub;
  useEffect(function(){ d.here(1); var i = setInterval(function(){ t[1](function(n){ return n + 1; }); }, 500), k = d.ranked ? setInterval(function(){ if(!gone.current) d.here(1); }, 20000) : 0; return function(){ clearInterval(i); clearInterval(k); if(!gone.current) d.here(0); }; }, []);
  /* both are here: the one who begins opens the table, and the other calls once it stands. A ranked table stands already, and its two phones find each other there */
  var ready = !!m.table && (host || d.ranked ? here : m.near[1] === 2);
  useEffect(function(){ if(!ready || gone.current) return; gone.current = true; p.onMeet(m, host); }, [ready]);
  var late = !here && m.wait === 0;
  return html`<${PB.Wait} b="cup-meet" dots=${!late} title=${here ? "Sitting down with " + m.who : "Waiting for " + m.who} text=${here ? "The two phones are finding each other." : late ? "Nobody came. You may go through without a game." : m.wait == null ? "The game begins when you both sit here." : "They have " + clock(m.wait) + " to sit down."}
    onBack=${p.onBack} btns=${late ? [Btn("cup-claim", "Go through", function(){ d.claim(); })] : []}/>`;
}

/* ---- the page ---- */
function Page(p){
  var rk = !!p.ranked, tk = useState(0), bump = function(){ tk[1](function(n){ return n + 1; }); }, S = root.DawnUISession, ref = useRef(undefined), er = useState(null), size = useRef(0), at = useState(null), ru = useState(null), busy = useRef(false);
  var rate = p.pace != null && +p.pace === 0 ? 0 : S.paceNow(root)(null, {t: "play"}) / 2000, open = function(rec){ return CN.open({rec: rec, env: root, rate: rate}); };
  /* a link brings its friend to that room; without one it is the room this phone sits in */
  if(ref.current === undefined){ var k = CN.kept(root, null, rk); ref.current = k && (!p.code || p.code === k.cup) ? open(k) : null; if(ref.current && p.code) setTimeout(p.onSat, 0); }
  var d = ref.current;
  useEffect(function(){ if(!d) return; var off = d.on(bump); d.wake(); return function(){ off(); d.drop(); }; }, [d]);
  var enter = function(o){ if(busy.current) return; if(rk) o = {how: "enter", identity: p.door().identity}; busy.current = true; er[1](null); bump(); CN.enter(Object.assign({name: p.name, env: root}, o)).then(function(rec){ busy.current = false; p.onSat(); ref.current = open(rec); bump(); }, function(e){ busy.current = false; if(rk && /^ranked-name$/.test(e.why)) return p.onNameless(); er[1]({why: NO[e.why] ? e.why : "unavailable", again: function(){ enter(o); }}); }); };
  var calls = !d && !er[0] && (rk || (!!p.code && !!p.name)); useEffect(function(){ if(calls) enter({how: "sit", cup: p.code}); }, [calls]);
  var leave = function(){ if(ref.current && !ref.current.gone()) ref.current.leave(); CN.forget(root, rk); if(mine) root.DawnUIFriend.clear(root, rk); ref.current = null; p.onSat(); bump(); }, PB = root.DawnUIPub, off = rk ? function(){ leave(); p.onBack(); } : leave;
  var m = d && d.state() ? d.match() : null, slot = m && m.table ? root.DawnUIFriend.kept(root, rk) : null, mine = slot && !slot.between && slot.code === (rk ? m.table.code : CN.tableOf(d.code, m.table).code) ? slot : null;
  var meet = m && m.who && at[0] === m.ctx.i + "/" + m.ctx.n;
  /* a game this phone kept, and somebody else has settled meanwhile: it is not offered any more */
  var past = !rk && d && d.state() && d.state().tree ? (CN.kept(root) || {}).table : null; if(past){ var pg = C.bracket(d.state())[past.i]; if(pg.live && pg.try === past.n) past = null; }
  useEffect(function(){ var x = past && root.DawnUIFriend.kept(root, false); if(x && !x.between && x.code === past.code) root.DawnUIFriend.clear(root); }, [!!past]);
  /* I got up from my table, or came back from one that never opened */
  useEffect(function(){ if(m && m.who && !meet && !mine && m.near[0]) d.here(0); }, [!!meet, m && m.near && m.near[0], m && m.ctx.i]);
  if(er[0]){ var w = NO[er[0].why]; return html`<${PB.Wait} b="cup-no" dim=${true} title=${w[0]} text=${w[1]} onBack=${p.onBack} btns=${[er[0].why === "unavailable" ? Btn("cup-again", "Try again", er[0].again) : Btn("cup-new", "New tournament", function(){ er[1](null); p.onSat(); })]}/>`; }
  if(!d){
    if(rk) return html`<${PB.Wait} b="cup-opening" dots=${true} title="Ranked tournament" text="One moment." onBack=${p.onBack} btns=${[]}/>`;
    if(!p.name) return html`<${Name} onName=${p.onName} onBack=${p.onBack}/>`;
    if(p.code || busy.current) return html`<${PB.Wait} b="cup-opening" dots=${true} title="Tournament" text="One moment." onBack=${p.onBack} btns=${[]}/>`;
    return html`<${CU.Start} title="With friends" onBack=${p.onBack} onStart=${function(n){ enter({how: "open", n: n}); }}/>`;
  }
  if(d.gone()){ var g = NO[rk && d.gone() === "auth" ? "asleep" : d.gone()] || NO["no-cup"]; return html`<${PB.Wait} b="cup-gone" dim=${true} title=${g[0]} text=${g[1]} onBack=${function(){ leave(); p.onBack(); }} btns=${[Btn("cup-new", rk && d.gone() === "auth" ? "Sit down again" : "New tournament", leave)]}/>`; }
  var note = d.lost() ? "No connection. This page keeps trying." : "", s = d.state(), room = d.room();
  if(!room) return html`<${PB.Wait} b="cup-opening" dots=${true} title="Tournament" text=${note || "One moment."} onBack=${p.onBack} btns=${[]}/>`;
  if(!s && rk) return html`<${Gather} desk=${d} note=${note} onBack=${function(){ p.onAside(d, "doors"); }} onLeave=${off} onAside=${p.onAside}/>`;
  if(!s) return html`<${Chairs} desk=${d} note=${note} onBack=${p.onBack} onLeave=${leave}/>`;
  if(!s.tree) return html`<${CU.Board} desk=${d} note=${note} onBack=${p.onBack}/>`;
  if(meet) return html`<${Meet} desk=${d} m=${m} onBack=${function(){ at[1](null); }} onMeet=${function(x, host){
    if(rk){ var q = x.ctx; CN.change(root, d.code, function(y){ y.table = {ranked: true, code: x.table.code, i: q.i, n: q.n, seat: q.seat, foe: q.foe, a: q.a, label: q.label, say: q.say}; });
      return p.onTable({ranked: true, how: "lean-join", code: x.table.code, hero: x.hero, foe: x.foe, mate: x.who}); }
    var t = CN.tableOf(d.code, x.table), c = x.ctx; CN.change(root, d.code, function(y){ y.table = {code: t.code, i: c.i, n: c.n, seat: c.seat, foe: c.foe, a: c.a, lead: c.lead, label: c.label, say: c.say}; });
    p.onTable({how: host ? "room-host" : "room-guest", code: t.code, key: t.key, hero: x.hero, foe: x.foe, rules: sheet(), mate: x.who, up: function(){ CN.say(root, {k: "here", i: c.i, n: c.n, at: 2}).catch(function(){}); }}); }}/>`;
  /* a game that was left stands where it was left: against the computer in this phone's one slot, against a person in the friends' */
  var sv = m && !m.who ? S.readSave(root) : null, saved = sv && sv.ctx && sv.ctx.kind === "cup" && sv.ctx.id === m.ctx.id && sv.ctx.i === m.ctx.i && sv.ctx.n === m.ctx.n ? sv : null;
  return html`<${CU.Tree} desk=${d} near=${room.near} saved=${saved || mine} note=${note} onBack=${p.onBack} onNew=${leave} onLeave=${off} onRule=${d.leads() ? function(x){ ru[1](x); } : null}
      onPlay=${function(){ if(mine) p.onSlot(mine); else if(saved) p.onResume(saved); else if(m.who) at[1](m.ctx.i + "/" + m.ctx.n); else p.onPlay(m); }}
      onWatch=${function(i){ return CU.watched(d, i, p.onExit, d.code); }}/>${ru[0] && C.bracket(s)[ru[0].i].live ? html`<${CU.Quit} b="cup-rule" even=${true} title="Who goes through?" text="Only if one of them is gone for good." onNo=${function(){ ru[1](null); }}
      btns=${ru[0].seats.map(function(x, j){ return ["rule-" + j, x === d.me ? "You" : d.name(x), function(){ d.rule(ru[0].i, x); ru[1](null); }]; })}/>` : null}`;
}
return {Page: Page, linkOf: linkOf, NO: NO};
});
