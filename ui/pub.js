/* ============================================================
   ui/pub.js — DawnUIPub: THE PUB (B6b, docs/MULTIPLAYER.md 4.1, 4.2 and "B6b as built"). On demand, with the two-phone modules (ui/lazy.js, group "net").
   engine/pub.js reads the rows and works the door; this file holds this page's one place in the hall and says all of it in words.

     enter(fn) -> leave        this page is in the hall while somebody asks for it (the doors, the list, a table that stands, a knock); fn on every change
     stand() -> {st, rows}      st: "opening" | "open" | "lost" | "full"
     open({hero, rules, welcome, word, name}) -> Promise(table)    a table on the list; `word`: its password, or none. table = {ring(), answer(yes), ready(), refuse(), close(), over(), listed()}
     ask(row, name, word, {onAsk, onYes, onNo}) -> {close()} knock at a stranger's table
     List · Asking · Sitting   the guest's pages: the tables, the knock, the line being made
     lookers(fn) -> off        how many are looking for a ranked game, and how many wait for a ranked tournament (fn(n, m)): asked while the doors stand open and somebody can see them
     rankedFact(n) · night()   what the Ranked door says of itself · table night in one line ("" = none is set)
     Hour                      that line as a link that puts the evening into the player's own calendar (v9.96): {cls, b}
     Standing                  the host's page: the table stands, and nothing has to be waited for
     Wait                      a page of its own for whatever is waited for (ui/cuphall.js too)
     Bell                      somebody is here: a sheet over whatever is on screen, a practice game included
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/pub.js"));
  else root.DawnUIPub = factory(root, root.DawnPub);
})(typeof self !== "undefined" ? self : this, function(root, PB){

var P = root.htmPreact || {}, html = P.html, useState = P.useState, useEffect = P.useEffect;
var F = function(){ return root.DawnUIFlow; }, LINGER = 4000, SLEPT = 20000, LOOKS = 30000;
var nameOf = function(k){ return F().fullName(k); };
var called = function(n){ return n || "A player"; };   /* a player who gave no name */

/* ---------------- this page's one place in the hall ---------------- */
var H = null;
var said = function(){ if(H) H.subs.slice().forEach(function(f){ f(); }); };
function connect(h){
  var ST = root.DawnServerTable, tr = ST.defaultTransport(root.SERVER_TABLE, root);
  h.st = "opening";
  h.line = tr.hall(PB.HALL, function(state){
    var r = PB.readHall(state, {build: h.build, heroes: h.heroes, seen: h.seen, mine: h.mine}); h.rows = r.rows; h.seen = r.seen; said();
  }, function(st){ h.st = st === "joined" ? "open" : st; if(h.st !== "open") h.rows = []; said(); });
  if(h.row) h.line.track(h.row);
}
function enter(fn){
  if(!H){
    H = {subs: [], n: 0, rows: [], seen: [], mine: null, row: null, doors: [], build: root.DawnLobby.buildId(root.APP_VER, root.DATA_VER), heroes: F().catalog.list().map(function(h){ return h.k; }), away: 0};
    connect(H);
    /* a phone that slept holds a dead socket and does not know it: the hall is entered afresh, and every door hung again */
    var h = H, d = root.document, seen = function(){
      if(d.hidden){ h.away = Date.now(); return; }
      if(!h.away || Date.now() - h.away < SLEPT) return; h.away = 0; var old = h.line; connect(h); h.doors.forEach(function(x){ x.hang(); }); old.close();
    };
    if(d && d.addEventListener){ d.addEventListener("visibilitychange", seen); h.off = function(){ d.removeEventListener("visibilitychange", seen); }; }
  }
  var me = H, gone = false; me.n++; clearTimeout(me.t); if(fn) me.subs.push(fn);
  return function(){
    if(gone) return; gone = true; me.n--; me.subs = me.subs.filter(function(x){ return x !== fn; });
    if(!me.n) me.t = setTimeout(function(){ if(me.n) return; if(me.off) me.off(); me.line.close(); if(H === me) H = null; }, LINGER);
  };
}
/* a door that outlives the socket it hangs on */
function door(name, onFrame){
  var h = H, d = {c: null, hang: function(){ d.c = h.line.door(name, onFrame); }}; d.hang(); h.doors.push(d);
  return {send: function(m){ d.c.send(m); }, close: function(){ h.doors = h.doors.filter(function(x){ return x !== d; }); d.c.close(); }};
}
var stand = function(){ return H ? {st: H.st, rows: H.rows} : {st: "opening", rows: []}; };

function setTable(o){
  var leave = enter(o.on), h = H, off = function(){ if(h.row && h.mine === pub){ h.row = null; h.line.untrack(); } }, pub = null;
  return PB.mint().then(function(me){
    pub = me.pub; h.mine = pub;
    var D = PB.hostDoor({me: me, name: o.name, word: o.word, door: door, tune: root.__dawnPubTune, onRing: said, onEnd: function(){ off(); said(); }});
    h.row = PB.makeRow({build: h.build, pub: pub, name: o.name, hero: o.hero, rules: o.rules, welcome: o.welcome, word: o.word}); h.line.track(h.row);
    var end = function(f){ return function(){ off(); f(); setTimeout(leave, 1500); }; };
    return {ring: D.ring, over: D.over, ready: D.ready, listed: function(){ return h.st === "open"; }, st: function(){ return h.st; },
      answer: function(yes){ var r = D.answer(yes); off(); return r; }, refuse: end(D.refuse), close: end(D.close)};
  }).catch(function(e){ leave(); throw e; });
}
function knockAt(row, name, word, on){
  var leave = enter(null), end = function(f){ return function(x){ setTimeout(leave, 1000); f(x); }; };
  var k = PB.knock({row: row, name: name, word: word, door: door, tune: root.__dawnPubTune, onAsk: on.onAsk, onYes: end(on.onYes), onNo: end(on.onNo)});
  return {close: function(){ k.close(); setTimeout(leave, 1000); }};
}

/* ---------------- words ---------------- */
var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/* table night: the hour in New Zealand, the game's own clock (engine/nz.js), and what this phone's clock shows then (null: the same) */
function nightWords(night, now){
  var x = PB.nextNight(night, now == null ? Date.now() : now); if(!x) return null;
  var say = function(day, h, m){ return DAYS[day] + ", " + ((h + 11) % 12 + 1) + (m ? ":" + (m < 10 ? "0" : "") + m : "") + (h < 12 ? " am" : " pm"); };
  var p = root.DawnNZ.clockAt(x.at), d = new Date(x.at), there = say(p.dow, p.h, p.min), here = say(d.getDay(), d.getHours(), d.getMinutes());
  return {on: x.on, text: there, here: here === there ? null : here};
}
function night(now){ var n = nightWords((root.PUB || {}).night, now); return !n ? "" : n.on ? "Table night is now" : "Table night: " + (n.here || n.text); }
/* THE RANKED DOOR'S ONE FACT (v9.91): who is looking; with nobody there, the hour everybody tries to be. On this phone's own clock */
function rankedFact(n, now){ return n > 0 ? n + (n === 1 ? " player looking" : " players looking") : night(now); }
function lookers(fn){
  var n = 0, m = 0, t = null, gone = false, owed = false, doc = root.document, ST = root.DawnServerTable, ask = function(){
    t = setTimeout(ask, LOOKS); owed = !!(doc && doc.hidden); if(owed) return;
    var T = ST.defaultTransport(root.SERVER_TABLE, root);
    ST.looking({transport: T}).then(function(r){ if(!gone && r.ranked !== n){ n = r.ranked; fn(n, m); } }, function(){});
    Promise.resolve().then(function(){ return T.post({op: "cup", v: 1, do: "line"}); }).then(function(r){ if(!gone && r && r.ok && r.n !== m && r.n >= 0 && r.n <= 8){ m = r.n; fn(n, m); } }, function(){});
  };
  /* a question that was not asked because nobody saw the page is asked the moment somebody does (v9.94), not half a minute later */
  var seen = function(){ if(owed && !gone && !doc.hidden){ clearTimeout(t); ask(); } }; if(doc && doc.addEventListener) doc.addEventListener("visibilitychange", seen);
  ask(); return function(){ gone = true; clearTimeout(t); if(doc && doc.removeEventListener) doc.removeEventListener("visibilitychange", seen); };
}
/* THE HOUR GOES HOME WITH WHOEVER READS IT (v9.96): the first table night with Ranked open had nobody at it. A page that names an evening on
   a Sunday is forgotten by Saturday, so the line is a link to table-night.ics, one file for everybody (every week, on New Zealand's clock: a
   phone shows it on its own). A browser opens its calendar over the page or downloads it, and the page stays; the app on a home screen has no
   way back from a file, so there it opens beside the game. */
var CAL = "table-night.ics", beside = function(){ return root.DawnUIFull && root.DawnUIFull.state() === "app" ? "_blank" : null; };
function Hour(p){
  var n = nightWords((root.PUB || {}).night), t = night(); if(!n) return null;
  return n.on ? html`<span class=${p.cls} data-b=${p.b || "hour"}>${t}</span>`
    : html`<a class=${p.cls + " hour"} href=${CAL} target=${beside()} rel="noopener" data-tap data-b=${p.b || "hour"} aria-label=${t + ". Add it to your calendar"}><${F().Ico} n="cal"/>${t}</a>`;
}
function Night(){
  var n = nightWords((root.PUB || {}).night); if(!n) return null;
  if(!n.on) return html`<a class="pnight hour" href=${CAL} target=${beside()} rel="noopener" data-tap data-b="night"><span class="lab">Table night</span><b>${n.text}</b><span data-b="night-here">${"New Zealand time" + (n.here ? ". On your clock: " + n.here : "")}</span><span class="pkeep"><${F().Ico} n="cal"/>Add to your calendar</span></a>`;
  return html`<div class="pnight on" data-b="night"><span class="lab">Table night</span><b>It is now</b><span>This is the hour everyone tries to be here.</span></div>`;
}
var NO = {
  no: ["Not this time", "They are busy with something else, so their table has closed."],
  busy: ["Somebody was quicker", "Another player is sitting down there right now."],
  silent: ["Nobody answered", "Their phone may be asleep. Try another table, or open your own."],
  word: ["That is not the password", "Ask them for it, then try again."],
  later: ["Too many wrong passwords", "This table takes no more for a minute. Then try again."]
};
/* what one row says under the name; every word of it is this page's own */
var brings = function(r){ return r.r.heroes === "random" ? "Random heroes" : r.r.heroes === "draft" ? "A hero draft" : r.r.heroes === "same" ? "You both play " + nameOf(r.h) : "Brings " + nameOf(r.h); };
function useTick(ms){ var t = useState(0); useEffect(function(){ var i = setInterval(function(){ t[1](function(n){ return n + 1; }); }, ms); return function(){ clearInterval(i); }; }, []); }
var secs = function(till){ return Math.max(0, Math.ceil((till - Date.now()) / 1000)); };

/* ---------------- the guest ---------------- */
function Row(p){
  var r = p.row, words = r.old ? [] : root.DawnUIHouse.brief(r.r, 1, "They"), art = !r.old && r.h && F().catalog.art(r.h);
  return html`<button class=${"prow" + (r.old ? " old" : "")} disabled=${r.old} data-tap data-b="pub-row" onClick=${function(){ p.onPick(r); }}>
    <span class=${"pface" + (art ? " hero" : "")} aria-hidden="true" style=${art ? "background-image:url(" + art + ")" : ""}>${art ? "" : "?"}</span>
    <span class="ptext"><b>${called(r.n)}</b><span>${r.old ? "Another version of Dawnblade. One of you needs to load the page again." : brings(r)}</span>
      ${r.old ? null : html`<span class="pchips">${r.p ? html`<i class="plock"><${F().Ico} n="lock"/>Password</i>` : null}${(r.w ? ["New players welcome"] : []).concat(words.length ? words.filter(function(w){ return w !== brings(r); }) : ["Standard rules"]).map(function(w){ return html`<i>${w}</i>`; })}</span>`}</span>
    ${r.old ? null : html`<${F().Ico} n="next"/>`}</button>`;
}
function List(p){
  var h = p.look || stand(), T = F().Thumb, rows = h.rows, bad = h.st === "lost" || h.st === "full";
  return html`<div class="scr hs-page" data-b="pub"><div class="frame">
    <div class="hdr"><h1><span class="sub">The Pub · Never rated</span>Join a table</h1></div>
    <div class="hbody pbody">
      ${rows.length ? html`<div class="prows">${rows.map(function(r){ return html`<${Row} key=${r.k} row=${r} onPick=${p.onPick}/>`; })}</div>
          <p class="hnote" data-b="pub-note">A table is listed while its host is here.</p>`
        : html`<div class="pempty" data-b=${bad ? "pub-" + h.st : "pub-empty"}><div class=${"sunrise" + (bad ? " dim" : "")}><div class="halo"></div><div class="disc"></div><div class="horizon"><i></i></div></div>
          <h2>${h.st === "full" ? "The Pub is full" : h.st === "lost" ? "The Pub did not answer" : h.st === "opening" ? "Looking for tables" : "No open tables right now"}</h2>
          <p>${h.st === "full" ? "Every place is taken. A friend\u2019s link still works." : h.st === "lost" ? "Check your connection. This page keeps trying." : h.st === "opening" ? "One moment." : "Create one and play the computer while it stands. A bell rings when somebody sits down."}</p></div>`}
      ${rows.length || bad ? null : html`<${Night}/>`}
    </div>
    <div class="hfoot ptwo"><button class="btn" data-tap data-b="pub-create" onClick=${p.onCreate}>Create a table</button>
      <${T} onBack=${p.onBack}><button class="btn sec" data-tap data-b="pub-link" onClick=${p.onLink}>Send a friend the link</button></${T}></div>
  </div></div>`;
}
/* a page of its own for each thing that is waited for: one sentence, what goes on, and the way out */
function Wait(p){
  var T = F().Thumb;
  return html`<div class="scr f9" data-b=${p.b}><div class="bg" style="position:absolute;inset:0;background:var(--mat-bg)"></div><div class="frame">
    <div class="wr" style=${p.btns.length > 1 ? "--btnh:138px" : ""}><div class="stack"><div class=${"sunrise" + (p.dim ? " dim" : "")}><div class="halo"></div><div class="disc"></div><div class="horizon"><i></i></div></div>
      <div class="h"><h1>${p.title}</h1><p role="status">${p.text}</p></div>${p.children}${p.dots ? html`<p><span class="dots"><i></i><i></i><i></i></span></p>` : null}</div>
      <div class="btns">${p.btns.slice(0, -1)}<${T} dk=${true} onBack=${p.onBack}>${p.btns[p.btns.length - 1] || null}</${T}></div></div></div></div>`;
}
var Btn = function(b, text, on, sec){ return html`<button class=${"btn" + (sec ? " sec" : "")} data-tap data-b=${b} onClick=${on}>${text}</button>`; };
function Asking(p){
  useTick(500);
  var who = called(p.row.n), no = p.no && NO[p.no];
  if(no) return html`<${Wait} b="pub-no" dim=${true} title=${no[0]} text=${no[1]} onBack=${p.onBack} btns=${[Btn("pub-back", "See the tables", p.onBack)]}/>`;
  return html`<${Wait} b="pub-asking" dots=${true} title=${p.till ? "The bell is ringing" : "Knocking"} text=${p.till ? who + " has " + secs(p.till) + " seconds to answer." : "Reaching " + who + "\u2019s table."} onBack=${p.onBack} btns=${[Btn("pub-stop", "Stop", p.onBack, true)]}/>`;
}
/* the line between the two phones is being made; nobody is asked anything */
function Sitting(p){
  var who = called(p.name), back = Btn("pub-back", p.cup ? "See the bracket" : "See the tables", p.onBack);   /* `cup`: a tournament's table (ui/cuphall.js) */
  /* they were here, and got up before the first card: that is no fault of anybody's network */
  if(p.gone) return html`<${Wait} b="pub-gone" dim=${true} title=${who + " has left"} text=${"They got up before the first card." + (p.onAgain ? " Your table can stand again." : "")} onBack=${p.onBack} btns=${[p.onAgain ? Btn("pub-again", "Open the table again", p.onAgain) : back]}/>`;
  if(p.fail) return html`<${Wait} b="pub-fail" dim=${true} title="The two phones did not meet" text=${who + "\u2019s phone could not be reached. It may be the network of either one."} onBack=${p.onBack} btns=${[p.onAgain ? Btn("pub-again", "Open the table again", p.onAgain) : back]}/>`;
  if(p.late) return html`<${Wait} b="pub-late" dim=${true} title=${who + " did not come"} text=${"Their phone went quiet on the way." + (p.onAgain ? " Your table can stand again." : "")} onBack=${p.onBack} btns=${[p.onAgain ? Btn("pub-again", "Open the table again", p.onAgain) : back]}/>`;
  return html`<${Wait} b="pub-sitting" dots=${true} title=${"Sitting down with " + who} text="The two phones are finding each other." onBack=${p.onBack} btns=${[]}/>`;
}

/* ---------------- the host ---------------- */
function Standing(p){
  useTick(1000);
  var t = p.table, st = t ? t.st() : "opening", HU = root.DawnUIHouse;
  if(p.err) return html`<${Wait} b="pub-fail" dim=${true} title="The table could not open" text="Check your connection, then try again." onBack=${p.onBack} btns=${[Btn("pub-again", "Try again", p.onAgain)]}/>`;
  if(t && t.over()) return html`<${Wait} b="pub-missed" dim=${true} title="You missed somebody" text="They knocked and nobody answered, so your table came off the list." onBack=${p.onBack} btns=${[Btn("pub-again", "Open it again", p.onAgain)]}/>`;
  return html`<${Wait} b="pub-standing" title=${st === "open" ? "Your table is open" : st === "full" ? "The Pub is full" : st === "lost" ? "The Pub did not answer" : "Opening your table"}
    text=${st === "full" ? "Every place is taken. Your table goes on the list as soon as there is room." : st === "lost" ? "Your table goes back on the list by itself when the connection does." : `${p.word ? "Anyone who knows the password" : "Anyone"} may sit down. Play the computer meanwhile: a bell rings when somebody is here.`}
    onBack=${p.onBack} btns=${[Btn("pub-play", "Play the computer", p.onPlay), Btn("pub-close", "Close the table", p.onBack, true)]}><${HU.Brief} rules=${p.rules} seat=${0} who="They"/>${p.word ? html`<p class="pword" data-b="pub-word">Password<b>${p.word}</b></p>` : null}</${Wait}>`;
}
/* THE BELL. ring: {k: "open" | "link" | "search" | "cup" (a tournament asks who is there) | "slept" (it asked, and nobody answered) | "missed" | "gone" | "on" (they left, the search goes on), name, till, ms}; `playing`: a practice game lies under it. A finger that was on its way
   to a card must not answer for its player: the two buttons wake half a second after the sheet */
var AWAKE = 600;
function Bell(p){
  useTick(250);
  var r = p.ring, up = useState(false), T = F().Thumb;
  useEffect(function(){ var t = setTimeout(function(){ up[1](true); }, AWAKE); return function(){ clearTimeout(t); }; }, []);
  var note = /^(missed|gone|on|slept)$/.test(r.k), n = r.till ? secs(r.till) : null;
  var w = r.k === "cup" ? ["The tournament begins", "Are you here?" + (p.playing ? " Your practice game is kept." : "")] : r.k === "slept" ? ["Your chair is free again", "The tournament asked who is there, and nobody answered on this phone."] : r.k === "missed" ? ["You missed somebody", r.search ? "An opponent was found and nobody answered, so the search has ended." : "They knocked and nobody answered, so your table came off the list."]
    : r.k === "on" ? ["The other player is gone", "They left before the first card. The search goes on."]
    : r.k === "gone" ? r.search ? ["The other player is gone", "They left before the first card. Look again from Multiplayer."] : ["Your table has closed", "The connection was lost. Open it again from Multiplayer."]
    : [r.k === "link" ? "Your friend is here" : r.k === "search" ? "An opponent is here" : called(r.name) + " is here", (r.ranked ? "This is a ranked game. " : "") + (p.playing ? "Sit down with them? Your practice game is kept." : "Sit down with them?")];
  return html`<div class="scr bellwrap" data-b="bell"><div class="scrim full"></div><div class="sheet bell" role="alertdialog" aria-modal="true" aria-label=${w[0]}>
    <span class="grab"></span><h2>${w[0]}</h2><p>${w[1]}</p>
    ${n != null ? html`<div class="btime" role="timer" data-b="bell-time"><i style=${"width:" + (r.ms ? Math.max(0, Math.min(100, (r.till - Date.now()) / r.ms * 100)) : 0).toFixed(1) + "%"}></i><b>${n}</b></div>` : null}
    <div class="brow">${note ? html`<button class="btn sec" disabled=${!up[0]} data-tap data-b="bell-no" onClick=${p.onNo}>All right</button>${r.k === "missed" && !r.search ? html`<button class="btn" disabled=${!up[0]} data-tap data-b="bell-again" onClick=${p.onAgain}>Open it again</button>` : null}`
      : html`<button class="btn sec" disabled=${!up[0]} data-tap data-b="bell-no" onClick=${p.onNo}>Not now</button><button class="btn" disabled=${!up[0]} data-tap data-b="bell-yes" onClick=${p.onYes}>${r.k === "cup" ? "I am here" : "Sit down"}</button>`}</div>
  </div></div>`;
}

return {enter: enter, stand: stand, open: setTable, ask: knockAt, nightWords: nightWords, night: night, rankedFact: rankedFact, Hour: Hour, CAL: CAL, lookers: lookers, NO: NO, List: List, Asking: Asking, Sitting: Sitting, Standing: Standing, Bell: Bell, Wait: Wait};
});
