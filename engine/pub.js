/* ============================================================
   engine/pub.js — DawnPub: THE LIST OF OPEN TABLES, AND THE KNOCK (docs/MULTIPLAYER.md 4.1, 4.2 and "B6b as built").

   A host who opens a table to anyone says one ROW in the hall: the server's broadcast channel, whose presence lists a page while it is there and drops
   it when it goes. No row is stored, no function is called. EVERYTHING READ HERE IS A STRANGER'S WORD.

     the row     {v, b, k, n, h, r, w, p}   v the row's shape · b the build · k the host's public key for this table, which is also what names it · n a name
                 (text, 24 characters) · h the hero it brings, or null where chance deals one · r the rule sheet (house.js) · w new players welcome
                 · p it asks for a password (that it does, never which)
     readRow     strict: these keys and no other, each a value this page knows. A row of another build is kept as `old` (a name, nothing to press);
                 everything else is no row at all
     readHall    the whole channel -> at most MAX_ROWS rows, in the order this page first saw them (a host cannot say it was here first)

   THE LINE BETWEEN TWO STRANGERS IS MADE, NEVER LISTED. A friend's link carries a secret; a public list cannot. So the host's row says one half of a key
   (ECDH, P-256, fresh for each table) and whoever knocks makes the other. Both work out the same secret, nobody who only listens can, and from it come
   the key of the second pipe, the four letters both phones meet under, and the seal on every word of the knock. A forged row or a copied one gets its
   author a knock it cannot read, and nothing else.

   A TABLE WITH A PASSWORD (v9.53, user 2026-12-27). It stands on the list like any other and its bell rings only for a guest who knows the word. The word is
   never sent: the knock carries `proof`, a slow hash of it that is good for these two halves of a key and no other, inside the knock's own seal. A stranger who
   listens reads nothing; one who copies the table's row under a key of his own gets a proof he can only guess at, slowly, and cannot use at the table he copied.
   That is a lock for a game among friends, not for a secret, and the page says so. Wrong words are counted for the whole table, because a guest has no name
   that holds: after `wrong` of them in `cool` ms nothing is tried until one has grown old, and whoever knocks then is told "later".

     plainWord(s) -> the password as it is compared: one line, 24 characters, small letters (a phone writes the first one large by itself). "" is none
     mint() -> {pub, priv}                          agree(me, theirPub, hostPub, guestPub) -> {key, code, seal}
     hostDoor(o)  the host's: {me, name, word, door, onRing(ring|null), onEnd(), tune} -> {answer(yes) -> {key, code, name}|null, ready(), ring(), close()}
               one guest at a time: the bell rings ASK ms, a second guest is told the host is busy; no, or no answer, and the door is shut for good
     knock(o)  the guest: {row, name, word, door, onAsk(ms), onYes({key, code}), onNo(why), tune} -> {close()}
               why: "no" · "busy" · "silent" (a phone that is asleep, or a row that was never a table) · "word" (not the password) · "later" (too many wrong ones)
     A knock is said again every KNOCK ms and each one is answered with where things stand, so a lost word costs one beat and nothing is counted.
     `door(topic, onFrame)` -> {send, close} is the transport's (engine/servertable.js `hall`).

     nextNight(night, now) -> {at, on}   table night: the hour everybody tries to be there ({day, hour} in New Zealand, one line in the page's data)
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("./sha256.js"), require("./house.js"), require("./pipe.js"), require("./room.js"), require("./nz.js"));
  else root.DawnPub = factory(root.DawnSHA, root.DawnHouse, root.DawnPipe, root.DawnRoom, root.DawnNZ);
})(typeof self !== "undefined" ? self : this, function(SHA, HS, PP, RM, NZ){

const PUB_V = 2, HALL = "dawnblade-pub", MAX_ROWS = 60, LOOK_AT = 400, NAME_LEN = 24, PUB_RE = /^[A-Za-z0-9_-]{87}$/, ROW = ["v", "b", "k", "n", "h", "r", "w", "p"];
/* knock: said again · silent: no word for so long is nobody · ask: how long the bell waits · gone: a guest who stopped knocking has left · wrong, cool: passwords */
const TUNE = {spent: 1000, knock: 1500, silent: 9000, ask: 20000, gone: 7000, linger: 6000, wrong: 6, cool: 60000};
const MAX_GUESTS = 12;   /* guests one table keeps in mind: a page that floods the door is not answered at all. One who has been silent for `gone` makes room */
const WORD_LEN = 24, SLOW = 150000;   /* turns of the hash behind a password: about a tenth of a second on a phone, for each guess */

/* text only: no control, invisible or direction-turning character, one line, cut by whole characters */
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\uffff]/g;
const plain = (s, n) => Array.from(String(typeof s === "string" ? s.slice(0, 400) : "").replace(/\s+/g, " ").replace(HIDDEN, "").trim()).slice(0, n).join("").trim();
const plainName = s => plain(s, NAME_LEN);
const plainWord = s => plain(typeof s === "string" ? s.slice(0, 400).normalize("NFKC").toLowerCase() : "", WORD_LEN);

/* o: {build, heroes: [keys this page can deal]} */
function readRow(x, o){
  if(!x || typeof x !== "object" || Array.isArray(x) || typeof x.k !== "string" || !PUB_RE.test(x.k) || typeof x.n !== "string") return null;
  if(!Number.isInteger(x.v) || typeof x.b !== "string" || !x.b || x.b.length > 60) return null;
  const n = plainName(x.n);
  if(x.v !== PUB_V || x.b !== o.build) return {k: x.k, n, old: true};
  if(Object.keys(x).length !== ROW.length || !ROW.every(k => Object.prototype.hasOwnProperty.call(x, k)) || typeof x.w !== "boolean" || typeof x.p !== "boolean") return null;
  const r = HS.readRules(x.r); if(!r) return null;
  if(HS.heroless(r) ? x.h !== null : o.heroes.indexOf(x.h) < 0 || r.ban.indexOf(x.h) >= 0) return null;
  return {k: x.k, n, h: x.h, r, w: x.w, p: x.p, old: false};
}
const makeRow = o => ({v: PUB_V, b: o.build, k: o.pub, n: plainName(o.name), h: HS.heroless(o.rules) ? null : o.hero, r: HS.readRules(o.rules), w: !!o.welcome, p: !!plainWord(o.word)});
/* the channel's presence is {who: [what they said, ...]}, and `who` is a stranger's word too. `seen`: the names of the rows already shown, oldest first; `mine`: this page's own */
function readHall(state, o){
  const by = new Map(), seen = o.seen || []; let left = LOOK_AT;
  for(const who of Object.keys(state && typeof state === "object" ? state : {})) for(const m of Array.isArray(state[who]) ? state[who] : []){
    if(--left < 0) break;
    const x = m && typeof m === "object" ? {...m} : null; if(x) delete x.presence_ref;   /* the service's own mark */
    const r = readRow(x, o); if(r && r.k !== o.mine && !by.has(r.k)) by.set(r.k, r);
  }
  const at = k => { const i = seen.indexOf(k); return i < 0 ? seen.length : i; };
  const shut = r => r.old ? 2 : r.p ? 1 : 0;   /* what anybody may sit down at, then what asks for a password, then another build */
  const rows = Array.from(by.values()).sort((a, b) => shut(a) - shut(b) || at(a.k) - at(b.k)).slice(0, MAX_ROWS);
  return {rows, seen: seen.filter(k => by.has(k)).concat(rows.filter(r => seen.indexOf(r.k) < 0).map(r => r.k))};
}

/* ---- the two halves of a key ---- */
const subtle = () => crypto.subtle, CURVE = {name: "ECDH", namedCurve: "P-256"};
const b64u = u => btoa(String.fromCharCode.apply(null, u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "="), c => c.charCodeAt(0));
async function mint(){
  const p = await subtle().generateKey(CURVE, false, ["deriveBits"]);
  return {pub: b64u(new Uint8Array(await subtle().exportKey("raw", p.publicKey))), priv: p.privateKey};
}
async function agree(me, theirs, hostPub, guestPub){
  const pk = await subtle().importKey("raw", unb64u(theirs), CURVE, false, []);
  const bits = new Uint8Array(await subtle().deriveBits({name: "ECDH", public: pk}, me.priv, 256));
  const s = SHA.sha256(["dawnblade-pub-pair", Array.from(bits, b => b.toString(16).padStart(2, "0")).join(""), hostPub, guestPub].join("|"));
  const c = SHA.sha256(s + "|code"); let code = "";
  for(let i = 0; i < RM.CODE_LEN; i++) code += RM.ALPHABET[parseInt(c.substr(i * 8, 8), 16) % RM.ALPHABET.length];
  return {key: SHA.sha256(s + "|line").slice(0, 32), code, seal: PP.sealer(s + "|knock")};
}
/* what a guest shows for the password: it answers for this table's key and this guest's, and for no other pair */
async function proof(word, hostPub, guestPub){
  const enc = new TextEncoder(), k = await subtle().importKey("raw", enc.encode(plainWord(word)), "PBKDF2", false, ["deriveBits"]);
  return b64u(new Uint8Array(await subtle().deriveBits({name: "PBKDF2", hash: "SHA-256", iterations: SLOW, salt: enc.encode(["dawnblade-pub-word", hostPub, guestPub].join("|"))}, k, 256)));
}
const doorOf = pub => "dawnblade-door:" + SHA.sha256("dawnblade-pub-door|" + pub);
const about = (from, host, guest) => [PUB_V, from, host, guest].join("|");
/* a word on the door: whose, and the guest it is to or from; the rest is sealed */
const isWord = (m, from) => !!m && typeof m === "object" && m.v === PUB_V && m.f === from && typeof m.k === "string" && PUB_RE.test(m.k) && typeof m.i === "string" && typeof m.x === "string" && m.x.length < 2000;

/* ---- the host's door ---- */
function hostDoor(o){
  const T = {...TUNE, ...(o.tune || {})}, me = o.me, word = plainWord(o.word), guests = new Map();   /* a guest's key -> what the two of them share, when it was last heard, and whether it knew the password */
  const spent = new Set(); let wrongs = [];   /* guests who are done with, the newest `spent`: a knock of theirs that somebody recorded rings nothing */
  const over = k => { spent.delete(k); spent.add(k); if(spent.size > T.spent) spent.delete(spent.values().next().value); };
  let at = null, taken = null, open = false, shut = false, done = false, timer = null, inQ = Promise.resolve();
  const D = o.door(doorOf(me.pub), m => { inQ = inQ.then(() => hear(m)).catch(() => {}); });
  const say = (g, body) => { const P = guests.get(g); if(P && !done) P.seal.seal(about("h", me.pub, g), body).then(s => { if(!done) D.send({v: PUB_V, f: "h", k: g, i: s.i, x: s.x}); }).catch(() => {}); };
  const left = () => Math.max(0, at.till - Date.now());
  const ring = r => { if(o.onRing) o.onRing(r); };
  const stand = g => taken ? (taken === g ? (open ? {t: "yes"} : {t: "ask", ms: T.ask}) : {t: "no", why: "busy"}) : shut ? {t: "no", why: "no"} : at && at.g !== g ? {t: "no", why: "busy"} : {t: "ask", ms: left()};
  function look(){
    if(done || !at || taken) return;
    if(Date.now() - at.heard > T.gone){ at = null; ring(null); return; }   /* they left again: the table stands */
    if(!left()) return end();
    timer = setTimeout(look, 250);
  }
  /* no, or nobody there to say it: the guest is told at once and the table comes off the list */
  function end(){
    if(shut || taken || done) return; shut = true; clearTimeout(timer); const g = at && at.g; at = null; if(g) say(g, {t: "no", why: "no"}); ring(null);
    setTimeout(close, T.linger); if(o.onEnd) o.onEnd();
  }
  /* room for one more: whoever has been silent for a while is forgotten, but never the one at the bell */
  function room(){
    if(guests.size < MAX_GUESTS) return true;
    guests.forEach((P, k) => { if(k !== taken && !(at && at.g === k) && Date.now() - P.at > T.gone){ guests.delete(k); over(k); } });
    return guests.size < MAX_GUESTS;
  }
  /* -> null, or why this guest may not ring. One guest shows one proof: it is looked at once */
  async function barred(P, g, w){
    if(!word || P.right) return null;
    if(P.right === false) return "word";
    wrongs = wrongs.filter(t => Date.now() - t < T.cool); if(wrongs.length >= T.wrong) return "later";
    P.right = typeof w.w === "string" && w.w === await proof(word, me.pub, g); if(P.right) return null;
    wrongs.push(Date.now()); return "word";
  }
  async function hear(m){
    if(done || !isWord(m, "g") || spent.has(m.k)) return;
    let P = guests.get(m.k);
    if(!P){ if(!room()) return; P = await agree(me, m.k, me.pub, m.k).catch(() => null); if(!P || done) return; P.at = Date.now(); guests.set(m.k, P); }
    const w = await P.seal.open(about("g", me.pub, m.k), m); if(!w || done) return;
    P.at = Date.now();
    if(w.t === "gone"){ if(taken !== m.k){ guests.delete(m.k); over(m.k); } if(at && at.g === m.k && !taken){ clearTimeout(timer); at = null; ring(null); } return; }
    if(w.t !== "knock") return;
    const why = await barred(P, m.k, w); if(done) return; if(why) return say(m.k, {t: "no", why});
    if(at && at.g === m.k) at.heard = Date.now();
    else if(!at && !taken && !shut){ at = {g: m.k, name: plainName(w.n), heard: Date.now(), till: Date.now() + T.ask}; ring({name: at.name, till: at.till, ms: T.ask}); look(); }
    say(m.k, stand(m.k));
  }
  function close(){ if(done) return; done = true; clearTimeout(timer); try { D.close(); } catch(_){} }
  return {
    ring: () => at && !taken ? {name: at.name, till: at.till, ms: T.ask} : null, taken: () => !!taken, over: () => shut || done,
    /* yes: what the line is made of; the guest is told once this phone's own end stands (`ready`), so nobody calls an empty room */
    answer(yes){ if(!at || taken || shut) return null; if(!yes){ end(); return null; } clearTimeout(timer); taken = at.g; const P = guests.get(taken); return {key: P.key, code: P.code, name: at.name}; },
    ready(){ if(!taken || open) return; open = true; say(taken, {t: "yes"}); },
    refuse(){ if(taken && !open) say(taken, {t: "no", why: "no"}); setTimeout(close, 300); },
    close(){ if(!done && !taken && !shut && at) say(at.g, {t: "no", why: "no"}); shut = true; setTimeout(close, 100); }
  };
}

/* ---- the guest's knock ---- */
function knock(o){
  const T = {...TUNE, ...(o.tune || {})}, host = o.row.k, word = plainWord(o.word); let me = null, shown = null, P = null, D = null, timer = null, done = false, heard = Date.now(), asked = false;
  const end = (f, x) => { if(done) return; done = true; clearTimeout(timer); const d = D; setTimeout(() => { try { if(d) d.close(); } catch(_){} }, 150); if(f) f(x); };
  const say = body => P.seal.seal(about("g", host, me.pub), body).then(s => D && D.send({v: PUB_V, f: "g", k: me.pub, i: s.i, x: s.x})).catch(() => {});
  function call(){ if(done) return; if(Date.now() - heard > T.silent) return end(o.onNo, "silent"); say(shown ? {t: "knock", n: plainName(o.name), w: shown} : {t: "knock", n: plainName(o.name)}); timer = setTimeout(call, T.knock); }
  async function hear(m){
    if(done || !P || !isWord(m, "h") || m.k !== me.pub) return;
    const w = await P.seal.open(about("h", host, me.pub), m); if(!w || done) return;
    heard = Date.now();
    if(w.t === "yes") return end(o.onYes, {key: P.key, code: P.code});
    if(w.t === "no") return end(o.onNo, /^(busy|word|later)$/.test(w.why) ? w.why : "no");
    if(w.t === "ask"){ asked = true; if(o.onAsk) o.onAsk(Math.max(0, Math.min(T.ask, Number(w.ms) || 0))); }
  }
  (async () => {
    try { me = await mint(); P = await agree(me, host, host, me.pub); if(word) shown = await proof(word, host, me.pub); } catch(_){ return end(o.onNo, "silent"); }
    if(done) return;
    heard = Date.now(); D = o.door(doorOf(host), m => { hear(m).catch(() => {}); }); call();
  })();
  return {asked: () => asked, close(){ if(done) return; if(P && D) say({t: "gone"}); end(); }};
}

/* night: {day 0-6 (Sunday 0), hour} on a New Zealand clock (engine/nz.js), one hour long; in the week after, the same hour THERE, whatever the clocks did */
function nextNight(night, now){
  if(!night || !Number.isInteger(night.day) || !Number.isInteger(night.hour)) return null;
  const p = NZ.clockAt(now), in_ = n => NZ.at(p.y, p.m, p.d + (night.day - p.dow + 7) % 7 + n, night.hour), at = in_(0), H = 3600000;
  if(now >= at && now < at + H) return {at, on: true};
  return {at: at + H <= now ? in_(7) : at, on: false};
}

return {PUB_V, HALL, MAX_ROWS, NAME_LEN, TUNE, WORD_LEN, plainName, plainWord, readRow, makeRow, readHall, mint, agree, proof, doorOf, hostDoor, knock, nextNight};
});
