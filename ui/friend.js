/* ============================================================
   ui/friend.js — DawnUIFriend: A GAME BETWEEN TWO PHONES SURVIVES A PHONE CALL (B2, v9.25; a ranked one since B4c; docs/MULTIPLAYER.md section 3).
   The lean game between two phones is kept on THIS phone after every move, and either phone picks it up from there:
     the slot    one for a friend's game, one ("….ranked") for a ranked game, which also holds this phone's seat at the server; so neither writes over the other. "dawnblade.crescendo.friend": the table's code, this phone's chair, the lobby both agreed on, this chair's own
                 `deckSeed` and its key for this game (engine/heads.js), and the moves (net.js `kept()`). No game state: ui/session.js deals the copy again and replays the moves.
                 IT HOLDS SECRETS (deckSeed: the order of your deck; the key you sign with), so it never enters the backup file (ui/backup.js KEEPS does not
                 name it) and no report carries it. It goes when the game ends, when another friend's game begins, or after three days.
                 `own` names the page that is playing it: a second tab that takes the game up makes the first one let go
                 A DRAFT (B7b) stands in the same slot before there is a game: `pre` is the lobby so far, this phone's own words and what it has still to open.
                 It is kept for an hour, as a pair between two games is
     the mark    sessionStorage: this very tab was at the table. A page the phone threw away and loaded again goes straight back
     table       a table opened, joined or picked up again (ui/app.js's doors)
     pipe        the second way to the other phone (engine/pipe.js), and the key a friend's link carries for it
     Gone        the panel over a table whose friend is away: both phones are calling, nothing is asked of anybody
     ended(o)    a table that ends before its first card, in words: {title, text, go: {id, label} | null}. The list of every ending: docs/MULTIPLAYER.md "How a table ends"
     fromQuery(search, hash, newSeed)   the page's opening state: a friend's link, a game sent as a link, a screen or a table named in the address. `pubOn`: is the Pub's list open here
   Every read and write is guarded: a phone that keeps nothing plays on, and only cannot come back.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIFriend = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var KEY = "dawnblade.crescendo.friend", KEY_RK = "dawnblade.crescendo.friend.ranked", MARK = "dawnui.attable", V = 1, MAX_AGE = 3 * 24 * 3600 * 1000, BETWEEN_AGE = 3600 * 1000;
var keyOf = function(ranked){ return ranked ? KEY_RK : KEY; };
function kept(env, ranked, now){
  try {
    var o = JSON.parse((env || root).localStorage.getItem(keyOf(ranked)) || "null");
    if(o && ranked && o.v === V && o.pre) return /^[A-Z0-9]{6}$/.test(o.code || "") && (o.seat === 0 || o.seat === 1) && o.srv && typeof o.srv.key === "string" && o.srv.seat === o.seat && o.key && o.pre.lob && o.pre.words && (now || Date.now()) - o.at < BETWEEN_AGE ? o : null;   /* a ranked table before its deal (B7c) */
    if(o && o.v === V && (o.between === true || (o.pre && o.pre.lob && o.pre.lob.draft && Array.isArray(o.pre.said))) && !ranked) return /^[A-Z0-9]{4}$/.test(o.code || "") && (o.seat === 0 || o.seat === 1) && o.pair && o.pair.keys && o.rules && (now || Date.now()) - o.at < BETWEEN_AGE ? o : null;
    return o && o.v === V && (ranked ? /^[A-Z0-9]{6}$/.test(o.code || "") && o.srv && typeof o.srv.key === "string" && o.srv.seat === o.seat : /^[A-Z0-9]{4}$/.test(o.code || "")) && (o.seat === 0 || o.seat === 1) && o.lob && o.deckSeed && o.net && Array.isArray(o.net.log)
      && (now || Date.now()) - o.at < MAX_AGE ? o : null;
  } catch(e){ return null; }
}
/* what the title offers: the ranked game first, for its clock runs */
function read(env, now){ return kept(env, true, now) || kept(env, false, now); }
/* a pair between two games gives way to a game this phone has played since */
function ahead(o, save){ return !!(o && o.between && save && save.at > o.at); }
function clear(env, ranked){ try { (env || root).localStorage.removeItem(keyOf(ranked)); } catch(e){} mark(env, null); }
/* the writer for one game: the moves only ever grow, so each is turned to text once (a long game is ~90 KB, written after every move) */
function keeper(env, head){
  var n = 0, text = "", top = null, KEY = keyOf(!!head.srv);
  return function(k){
    if(top == null) top = JSON.stringify(Object.assign({v: V}, head)).slice(0, -1);
    if(k.log.length < n){ n = 0; text = ""; }
    for(; n < k.log.length; n++) text += (n ? "," : "") + JSON.stringify(k.log[n]);
    try { (env || root).localStorage.setItem(KEY, top + ',"at":' + Date.now() + ',"net":{"log":[' + text + '],"out":' + JSON.stringify(k.out) + ',"next":' + k.next + ',"began":' + JSON.stringify(k.began || null) + ',"head":' + JSON.stringify(k.head || null) + (k.asked && k.asked.length ? ',"asked":' + JSON.stringify(k.asked) : "") + "}}"); return true; } catch(e){ return false; }
  };
}
/* A PAIR BETWEEN TWO GAMES (B6c, ui/round.js): no game, only who they are to each other, for an hour; the line's secrets are in it as in a kept game's lobby */
function between(env, o){ try { (env || root).localStorage.setItem(KEY, JSON.stringify(Object.assign({v: V, between: true, at: Date.now()}, o))); } catch(e){} mark(env, o.code); }
/* the heroes are being drafted: written after every word, before it is sent */
function early(env, o){ try { (env || root).localStorage.setItem(keyOf(!!o.srv), JSON.stringify(Object.assign({v: V, at: Date.now()}, o))); } catch(e){} mark(env, o.code); }
function mark(env, code){ try { var s = (env || root).sessionStorage; if(code) s.setItem(MARK, code); else s.removeItem(MARK); } catch(e){} }
function marked(env){ try { return (env || root).sessionStorage.getItem(MARK); } catch(e){ return null; } }
/* the slot this visit should open at once: the tab that was at the table, or the friend's own link tapped again */
function straight(env, join){ var at = marked(env); return [kept(env, true), kept(env, false)].filter(function(o){ return o && (at === o.code || (!o.srv && join === o.code)); })[0] || null; }

/* what stands over the table while the other phone is away. `why`: "old" (two versions of the page), "parted" (the two copies cannot agree) */
function words(name, why){
  if(why === "old") return {title: "Two different versions", text: "One of you has an older page. Both close Dawnblade and open it again. The game is kept on both phones.", busy: false};
  if(why === "elsewhere") return {title: "This game is open in another window", text: "Play it there, or close that window and come back from the title.", busy: false};
  if(why === "parted") return {title: "This game cannot go on", text: "The two phones no longer agree on what happened, so nothing more can be played here. Start a new table together.", busy: false, gone: true};
  return {title: "Waiting for " + name + "\u2019s phone", text: "The connection dropped. The game is kept on both phones and goes on by itself when they are back. They may need to open Dawnblade again.", busy: true};
}
/* A TABLE THAT ENDS BEFORE ITS FIRST CARD (LB, v9.50). o: {why: the surface's fault() in the engine's own words, guest, online: found by the search, ranked, peer: the other phone was
   the one not reached, not the server}. Each sentence says what is known and no more: a line that broke and a player who left look alike from here */
function ended(o){
  var why = String(o.why || ""), again = {id: "again", label: o.online ? "Look again" : "Try again"}, calm = o.ranked ? " Nobody gains or loses anything." : "";
  if(/not ready/.test(why)) return {title: "Your friend is not ready right now", text: "They closed the table before you both sat down. Ask them for a new link when they are.", go: null};
  if(/different build/.test(why)) return {title: "Two different versions", text: "One of you has an older page. Both load Dawnblade again, then " + (o.online ? "look again." : "send a new link."), go: {id: "reload", label: "Load the page again"}};
  if(/link is cut/.test(why)) return {title: "That link is not whole", text: "A part of it got lost on the way. Ask your friend to send it again.", go: null};
  if(/is taken/.test(why)) return {title: "That table is taken", text: "Somebody is sitting there already. If that place is yours, ask your friend for a new link.", go: null};
  /* a ranked table both had sat down at (B7c): the judge has said who lost it */
  if(/^(won|lost) before the deal/.test(why)){ var c = o.change && /^\d+$/.test(o.change.from) ? " Your rating: " + o.change.from + " \u2192 " + o.change.to + "." : "", won = /^won/.test(why);
    return won ? {title: "They left, so you win", text: "The other player got up or went silent before the first card. It counts like any win." + c, go: again, won: true}
      : {title: "This game is lost", text: "You both sat down, and then your phone was silent for too long or you got up. The judge gave the game to the other player." + c, go: again}; }
  if(/left before the deal/.test(why)) return {title: "The other player is gone", text: "They left, or the connection dropped, before the first card." + calm, go: again};
  if(/cannot sign/.test(why)) return {title: "This browser cannot play ranked", text: "Each phone signs a ranked game, and this browser has no way to. Open Dawnblade in Safari or Chrome.", go: null};
  if(/server never saw|by other rules/.test(why)) return {title: "This game cannot be played", text: "The other phone did not offer the game the judge knows." + calm, go: again};
  if(o.guest && o.part) return {title: "Could not reach the other phone", text: "It may be asleep, or the link lost its end on the way. Ask your friend to open Dawnblade, or ask for a new link.", go: again};
  if(o.guest) return {title: "Could not reach the other phone", text: "It may be asleep: ask your friend to open Dawnblade, then try again. If they closed the page, ask for a new link.", go: again};
  return {title: o.peer ? "Could not reach the other phone" : "The server did not answer", text: "Check your connection, then try again. Nothing is lost, and the computer is always at the table.", go: again};
}
/* the way back said no: the save itself (an update changed the rules it was played by), or only the connection */
function refused(why, ranked){
  if(ranked && /^(no-table|auth|taken)$/.test(why || "")) return rejoinWords(why);
  if(ranked && why === "old-save") return {title: "That game cannot be picked up", text: "Dawnblade was updated while you were away and this ranked game no longer plays the same. The judge gives it to the player who is still there.", dim: true};
  if(why === "old-save") return {title: "That game cannot be picked up", text: "Dawnblade was updated while you were away and this game no longer plays the same. Start a new table together.", dim: true};
  return {title: "No connection", text: "Your game is kept on this phone. Check your connection, then try again.", dim: true, again: true};
}
/* A TOURNAMENT WITH FRIENDS (B11, ui/cupnet.js) plays at tables like these: the chair kept on this phone knows which table is a game of its, also after the page was loaded again.
   cupOf(env, code) -> what a tournament's game carries as its `ctx`, or null. cupEnd: how it ended is written down first, and then said: this page may be gone before anybody looks at the bracket */
var CUP = "dawnblade.cup.room";
function cupOf(env, code){ try { var x = JSON.parse((env || root).localStorage.getItem(CUP) || "null"); return x && x.table && x.table.code === code ? Object.assign({kind: "cup", room: x.cup}, x.table) : null; } catch(e){ return null; } }
function cupEnd(env, c, g, seat, rec){
  env = env || root; var w = g.over.winner, life = [g.sides[seat].hp | 0, g.sides[1 - seat].hp | 0], e = {i: c.i, n: c.n, win: w == null ? null : w === seat ? c.seat : c.foe, turn: Math.min(999, g.turn | 0), how: g.over.how || "", life: c.a ? life.reverse() : life};
  try { var x = JSON.parse(env.localStorage.getItem(CUP) || "null"); if(!x || x.cup !== c.room) return; x.end = e; if(rec) (x.recs = x.recs || {})[c.i] = rec; env.localStorage.setItem(CUP, JSON.stringify(x)); } catch(q){}
  env.DawnUILazy.load("net", env).then(function(){ return env.DawnUILazy.load("cup", env); }).then(function(){ return env.DawnUICupNet.ended(env, e); }).catch(function(){});
}
/* a host who plays says once a minute that they are there: a silent one is taken for gone, and anybody may settle a game then. -> the way to stop */
function cupBeat(env){ var t = env.setInterval(function(){ env.DawnUILazy.load("net", env).then(function(){ return env.DawnUILazy.load("cup", env); }).then(function(){ return env.DawnUICupNet.beat(env); }).catch(function(){}); }, 60000); return function(){ env.clearInterval(t); }; }
/* THE SECOND PIPE (v9.26, engine/pipe.js): what engine/room.js needs to carry a friends' game over the server's broadcast channel when the direct link will
   not form. `key` is the secret in the friend's link, after the #; a kept game needs none (its own lobby makes one). {} where this page cannot */
function pipe(env, key){
  var P = env.DawnPipe, ST = env.DawnServerTable, tr = P && P.canSeal() && ST && env.SERVER_TABLE ? ST.defaultTransport(env.SERVER_TABLE, env) : null;
  return tr && tr.channel ? {key: key || null, pipe: function(secret){ return P.lib({secret: secret, channel: tr.channel}); }} : {};
}
/* the page is in front again -> the way to stop asking */
function onShow(env, fn){
  var d = env.document, w = function(){ if(!d.hidden) fn(); };
  if(!d || !d.addEventListener) return function(){};
  d.addEventListener("visibilitychange", w); return function(){ d.removeEventListener("visibilitychange", w); };
}
/* A GAME SENT AS A LINK (ui/send.js reads it): what stands after #g=, or null */
function gameOf(hash){ var m = /^#g=(.+)$/.exec(hash || ""); return m ? m[1] : null; }
function linkKey(hash){ var m = /^#k=([0-9a-f]{32})(?![0-9A-Za-z])/.exec(hash || ""); return m ? m[1] : null; }
/* a new table (`how`: room-host | room-guest) or the kept game (`slot`), once the two-phone modules are here (ui/lazy.js). a: {nav, bump, peer, manual} */
function table(a, hero, how, code0, slot){
  var S = root.DawnUISession, there = slot ? {screen: "f9", kind: "rejoin", v: "rejoin", rj: {code: slot.code, friend: slot}} : {screen: "f9", kind: "phones", v: "phone"};
  var fail = function(e){ e = e || new Error("the table could not open"); if(e.why === "old-save" || (slot && slot.srv && /^(no-table|auth|taken)$/.test(e.why || ""))) clear(root, !!(slot && slot.srv)); a.nav(Object.assign({}, there, slot ? {} : {v: "fail"}, {netErr: e})); };
  /* a: also `rules`, the sheet this phone opens its table by (B6a); `onWaiting`, told once this end stands (B6b: only then is the guest called) */
  if(slot){ mark(root, null); root.DawnUIFlow.spendLink(root); a.nav(Object.assign({}, there, {net: null, netErr: null, hero: slot.hero, join: null})); }
  if(!root.DawnRoom && root.DawnUILazy) return root.DawnUILazy.load("net", root).then(function(){ table(a, hero, how, code0, slot); }, fail);
  try {
    var code = slot ? slot.code : code0 || root.DawnRoom.makeCode();   /* the host claims a fresh four-letter table */
    var P = root.DawnPipe, key = slot ? null : code0 ? a.key : P && P.canSeal() ? P.newKey() : null, line = pipe(root, key);
    /* a ranked game goes back through the server's door too (`a.door`): its seat first, then the line */
    var net = S.openNetworked(Object.assign(slot && slot.srv ? a.door() : {}, {how: slot && slot.srv ? "lean-join" : how, hero: hero, code: code, rules: a.rules || null, manual: a.manual, resume: slot || null, line: line, mate: slot ? slot.mate || null : a.mate || null,
      onStatus: function(st){ if(st === "waiting" && a.onWaiting) a.onWaiting(); if(st === "closed" || st === "error"){ net.dropped = true; a.bump(); } }}, a.peer), root);
    net.start().then(function(){ if(!slot) return a.bump(); if(a.still()) a.nav({net: net}); else net.dispose(); }, function(e){ if(!slot) a.nav({netErr: e || new Error("the table could not open")}); else if(a.still()) fail(e); });
    if(!slot) a.nav(Object.assign({}, there, {net: net, netErr: null, roomCode: code, key: line.pipe ? key : null, guest: how === "room-guest", join: null}));
  } catch(e){ fail(e); }
}
function Gone(p){
  var w = words(p.name || "your friend", p.why), html = root.htmPreact.html;
  return html`<${root.DawnUIFlow.Waiting} v="quiet" title=${w.title} text=${w.text} busy=${w.busy} busyLabel="Calling" leaveLabel=${w.gone ? "Back to the title" : "Leave for now"} onLeave=${function(){ if(w.gone) clear(root); else mark(root, null); p.onLeave(); }}/>`;
}
/* ---- BACK TO YOUR TABLE: the seat this phone may claim back ----
   The newest "srv.<CODE>" key in the page's store that is under three days old (the classic page's window), or null. A key is deleted when its
   game ends (`forget`), when the referee says the seat or table is gone (engine/servertable.js), and when the player gives it up. Never throws. */
const SEAT_MAX_AGE = 3 * 24 * 3600 * 1000;
function savedSeat(r){
  try {
    const ST = r.DawnServerTable, ls = r.localStorage, names = [];
    if(!ST || !ST.savedSeats || !ls) return null;
    for(let i = 0; i < ls.length; i++){ const k = ls.key(i); if(/^dawnblade\.srv\.[A-Z0-9]+$/.test(k || "")) names.push(k.slice("dawnblade.".length)); }
    return ST.savedSeats(r.DawnUISession.pageStore(r), names, Date.now(), SEAT_MAX_AGE)[0] || null;
  } catch(e){ return null; }
}
/* what the rejoin screen says for each way the table can refuse, in plain words; `again` only where trying again can help */
function rejoinWords(why){
  if(why === "no-table") return {title: "That table is gone", text: "It closed while you were away. It is not coming back.", dim: true};
  if(why === "taken") return {title: "Your seat was taken", text: "Another phone has claimed your seat at that table.", dim: true};
  if(why === "auth") return {title: "That seat is not yours now", text: "That table no longer knows this phone's seat.", dim: true};
  return {title: "The server did not answer", text: "Your seat at the table is kept. Check your connection, then try again.", dim: true, again: true};
}
/* ---- what the address asks for (ui/app.js opens the page with it) ---- */
/* the Pub's list is open to everybody (data/site.js `PUB`), or to this phone alone: ?pub=1 is remembered here. ?pub=0 forgets it and shows this visit the doors without the list */
const K_PUB = "dawnui.pub";
const pubOn = () => { const F = root.DawnUIFlow; return !/[?&]pub=0(&|$)/.test(root.location.search) && !!(root.PUB && (root.PUB.on || F.store(K_PUB) === "1")) && !!(root.SERVER_TABLE && root.SERVER_TABLE.on); };
/* a code out of a link as a message may hand it over: in any case, with the sentence's own full stop, bracket or space behind it */
const whole = x => String(x || "").trim().toUpperCase().replace(/[^A-Z0-9]+$/, "");
function fromQuery(search, hash, newSeed){
  const K = root.DawnUIFlow, q = new URLSearchParams(search || ""), cat = K.catalog;
  if(/^[01]$/.test(q.get("pub") || "")) K.store(K_PUB, q.get("pub"));
  const last = K.readLast() || {}, has = k => !!cat.byKey(k);
  const hero = has(q.get("hero")) ? q.get("hero") : has(last.hero) ? last.hero : cat.list()[0].k;
  const foe = has(q.get("foe")) && q.get("foe") !== hero ? q.get("foe") : has(last.foe) && last.foe !== hero ? last.foe : cat.draw(hero);
  const urlFirst = q.get("first") === "1" ? 1 : q.get("first") === "0" ? 0 : null;
  const base = {screen: "f1", hero, foe, kind: "ai", seed: newSeed(), choice: null, urlFirst, mode: "hero", game: 0, v: q.get("v") || "phone",
    peek: q.get("peek") || null, ctx: null, fixedFoe: null, from: null, sheet: q.get("sheet") || null, side: q.get("side") === "people" ? "people" : "solo", query: null, menu: false, rules: false, session: null, pre: null, net: null, netErr: null, typical: null, roomCode: null, park: null, pub: null, mate: null, seatAs: null, row: null, ask: null, any: false, ranked: false, room: false, call: null, pace: q.get("pace"), join: whole(q.get("join")) || null, key: hash ? root.DawnUIFriend.linkKey(hash) : null, guest: false};
  const sc = q.get("screen");
  if(/^f[134]$|^f9$|^c[123478]$|^sel$|^who$|^house$|^doors$|^pub$|^draft$|^cup$/.test(sc || "")) return {...base, screen: sc, ...(sc === "sel" ? {selStep: q.get("step") || "hero"} : q.get("seed") ? {seed: q.get("seed")} : {})};
  /* A GAME SENT AS A LINK (v9.41, ui/send.js) */
  const gift = root.DawnUIFriend.gameOf(hash);
  /* A FRIEND'S TOURNAMENT (B11, ui/cuphall.js) */
  if(/^[A-Z0-9]{4,12}$/.test(whole(q.get("cup")))) return {...base, screen: "cup", room: true, call: whole(q.get("cup"))};
  if(gift) return {...base, screen: "shared", shared: {code: gift}};
  /* A FRIEND'S LINK (v9.23): the friend reaches the table at once and reads its rules (B6a), then picks a hero and sits down; a first visit too (nothing
     else is asked, the code is never lost) */
  if(/^[A-Z0-9]{4}$/.test(base.join || "")) return {...base, screen: "f9", kind: "phones", guest: true, roomCode: base.join};
  /* a link that lost a letter says so, and opens nothing (J580: it used to be the title, without a word) */
  if(q.has("join") || q.has("cup")) return {...base, screen: "f9", kind: "phones", guest: true, join: null, netErr: {cut: true}};
  if(q.has("hero") || q.has("foe") || q.has("seed") || sc === "table")
    return {...base, screen: "table", query: Object.fromEntries(q.entries()), game: 1};
  return base;
}

return {cupOf: cupOf, cupEnd: cupEnd, cupBeat: cupBeat, fromQuery: fromQuery, pubOn: pubOn, ahead: ahead, between: between, early: early, keyOf: keyOf, kept: kept, savedSeat: savedSeat, rejoinWords: rejoinWords, pipe: pipe, onShow: onShow, linkKey: linkKey, gameOf: gameOf, KEY: KEY, read: read, clear: clear, keeper: keeper, mark: mark, marked: marked, straight: straight, words: words, ended: ended, refused: refused, table: table, Gone: Gone};
});
