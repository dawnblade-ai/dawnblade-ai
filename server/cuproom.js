/* ============================================================
   Dawnblade server — cuproom.js: A TOURNAMENT BETWEEN PEOPLE, the server's half (B10; docs/MULTIPLAYER.md 4.5 "The server's half").

   engine/cup.js holds the rules; this file holds the ROOM: who sits where, the order of the words, the clock, and what is still secret. Two phones can
   keep a game in order by themselves, eight cannot, so here the server says which word came first. A room is one row of the table store ("cup-" + its
   code), found by nobody who asks for a table and forgotten after two days like one. No migration, no other table.

   ONE REQUEST: {op:"cup", do, v, ...}                                            every refusal: {ok:false, refused, why?}
     open   {n, name, claim, bar?, secs?}        a room of 4 or 8; `bar`: heroes that stay out; `secs`: 30 a word, or 0 for no clock      -> {cup, seat, key}
     sit    {cup, name, claim}                   the first free chair, until it begins. The same claim gets the same chair again           -> {cup, seat, key}
     start  {cup, seat, key}                     the host's: the computer takes every empty chair and the draft begins
     say    {cup, seat, key, w}                  a word: {k:"ban", x|null} · {k:"pick", n, x:[..], auto?} · {k:"choice", x}
                                                 {k:"end", i, n, win, life?, turn?, how?}   how game i ended, from one of its two players (from anybody, where two computers played)
                                                 {k:"out"}   I am going. Before the start the chair is free again
                                                 {k:"here", i, n, at: 0|1|2}   I sit at my table: gone again, waiting, or my end of the line stands (the host's, before the other phone calls it)
                 {k:"claim", i, n}   I have sat there for WAIT, and nobody has come: I go through
                 {k:"put", who}   the host's: that chair is empty from here on     {k:"rule", i, n, win}   the host's: who goes through, where two do not agree or one is gone (and `start`):
                 or anybody's, once the host has not been heard for WAIT (`leads`): a host whose phone died must not hold seven people up
     look   {cup, seat, key}                     where it stands
   THE ANSWER: {ok, ver, room, mine}. `room` is what everybody may know: {cup, n, host, secs, chairs:[{name, bot}|null], state, near, left, over}: `state` is engine/cup.js's own, in which a
   sealed word is a seal; `near` who sits at a table that is not over: {i: [0|1|2, 0|1|2]}, its two players in the bracket's order; `left` the ms this step has still. `mine` is this chair's alone: {lead?} what only the host may do, I may, {ban?, choice?} what I said and nobody may see yet, {table: {i, n, tag, host}} where I play now:
   from `tag` both phones make the same friends' table, and `host` opens it (it goes first); `wait`: the ms until I may say {k:"claim"}, null while they sit there too.
   A PUSH goes to every chair on its own channel after every change, sealed with that chair's key as a table's frames are: {ver, frames:[{ch:"cup", m: room}], mac}. Never `mine`.

   THE SECRET WORDS. A phone tells the server its ban and its choice; the server seals it, keeps the opening in the row, and opens all of them at once when the last one is in. So a
   phone that dies after its word holds nobody up, and nobody has to come back to open anything.
   THE CLOCK is the server's and needs nobody to watch it: whoever asks finds that the time was up, and whoever owed a word has said one (no ban; a good hero). A phone whose own clock has
   run out says its word itself, and asks again GRACE later. Computers' words take BREATH each on the page, and the next player's time begins after them.
   A FRIENDS' TOURNAMENT IS BUILT ON TRUST, as a friends' table is: a game's end is what its players say, nothing is rated and nothing is earned. The ranked one will take the judge's word.
   NAMES are strangers' words: a string of 1 to 24, and every page cleans what it reads (engine/pub.js `plainName`).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("../engine/sha256.js"), require("../engine/rng.js"), require("../engine/draft.js"), require("../engine/cup.js"), require("../data/matchups.js"));
  else root.DawnCupRoom = factory(root.DawnSHA, root.DawnRNG, root.DawnDraft, root.DawnCup, root.DAWN_MATCHUPS);
})(typeof self !== "undefined" ? self : this, function(SHA, RNG, DR, C, RATES){

const V = 1, SECS = [30, 0], GRACE = 4000, BREATH = 1400, WAIT = 180000, HEARD = 50000, AGAIN = 24, NAME = 24, ID_RE = /^[A-Z0-9]{4,12}$/, CLAIM_RE = /^[A-Za-z0-9_-]{16,64}$/;
const rowId = code => "cup-" + code, none = n => new Array(n).fill(null), int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, clone = v => JSON.parse(JSON.stringify(v));
/* two secrets are compared by their hashes, so that the time it takes tells nothing */
const sameKey = (a, b) => typeof a === "string" && typeof b === "string" && a.length < 200 && SHA.sha256("cup-key|" + a) === SHA.sha256("cup-key|" + b);
const nameOf = x => typeof x === "string" && x.trim() && Array.from(x).length <= NAME ? x.trim() : null;
const stepId = s => { const st = C.stepOf(s); return st.k + (st.k === "pick" ? s.picks.length : ""); };
const drafting = s => ["ban", "pick", "choice"].indexOf(C.stepOf(s).k) >= 0;
const person = c => !!c && !c.bot;

/* one word into the state: null, or why not ({dup} where it was said before) */
function put(row, m){ const r = C.reduce(row.cup, m); if(r.error) return r.error; row.cup = r.state; return null; }
/* what this chair says in the step that is on: sealed for a ban and a choice, open for a pick */
function speak(row, seat, x, auto, rand){
  const st = C.stepOf(row.cup); if(st.k === "pick") return put(row, C.pickWord(row.cup, seat, x, auto));
  const w = C.sealFor(row.cup, seat, x, rand), e = put(row, w.seal); if(e) return e; (row.hid[st.k] = row.hid[st.k] || none(row.n))[seat] = w.open; return null;
}
/* what the computer would say here; its taste is the chair's for the whole evening */
function think(row, seat){
  const seed = SHA.sha256(row.secret + "|bot|" + seat), taste = DR.tasteOf(row.cup.pool, RNG.make(seed)).taste;
  return C.act(row.cup, seat, RATES, RNG.make(SHA.sha256(seed + "|" + stepId(row.cup))), taste).x;
}
/* everything that follows by itself: the computers' words, and the opening of what everybody has sealed */
function run(row, was, now, rand){
  let talk = 0;
  for(let i = 0; i < 200; i++){
    const s = row.cup, st = C.stepOf(s), owe = C.waitingOn(s);
    if(/-open$/.test(st.k)){ const l = row.hid[st.k.split("-")[0]]; for(const x of owe) if(put(row, l[x])) throw new Error("a seal of the server's own does not open"); continue; }
    const bots = drafting(s) ? owe.filter(x => row.chairs[x].bot) : []; if(!bots.length) break;
    for(const x of bots) if(speak(row, x, think(row, x), false, rand)) throw new Error("the computer said what may not be said");
    if(st.k === "pick") talk++;
  }
  if(stepId(row.cup) !== was) row.at = now + talk * BREATH;
}
/* the time is up: whoever still owes a word has said one */
function late(row, now, rand){
  if(!row.cup || !row.secs || !drafting(row.cup) || now <= row.at + row.secs * 1000 + GRACE) return false;
  const was = stepId(row.cup), st = C.stepOf(row.cup); for(const x of C.waitingOn(row.cup)) speak(row, x, st.k === "ban" ? null : think(row, x), true, rand);
  run(row, was, now, rand); return true;
}

/* ---- who sits at which table: {i: {n, s: {seat: {at, since}}}} ---- */
function sat(row, i, n, seat){ const x = (row.near || {})[i]; return x && x.n === n && x.s[seat] || null; }
function nearOf(row){ const out = {}; if(row.cup) for(const g of C.bracket(row.cup)) if(g.live){ const l = g.seats.map(x => (sat(row, g.i, g.try, x) || {at: 0}).at); if(l[0] || l[1]) out[g.i] = l; } return out; }

/* what only the host may do is anybody's when the host is gone. `heard`: when the host asked for anything last; a host who plays says so once a minute (ui/friend.js `cupBeat`) */
const leads = (row, seat, now) => seat === row.host || now - (row.heard || 0) > WAIT;

/* ---- what a chair is told ---- */
function room(row, now){
  const s = row.cup, on = !!s && drafting(s);
  return {cup: row.code, n: row.n, host: row.host, secs: row.secs, chairs: row.chairs.map(c => c && {name: c.name || null, bot: !!c.bot}), state: s, near: nearOf(row), left: on && row.secs ? Math.max(0, row.at + row.secs * 1000 - now) : null, over: !!s && C.stepOf(s).k === "done"};
}
function mine(row, seat, now){
  const out = leads(row, seat, now) ? {lead: true} : {}, s = row.cup; if(!s) return out;
  for(const k of ["ban", "choice"]){ const w = (row.hid[k] || [])[seat]; if(w && !s[k === "ban" ? "bans" : "choice"].o[seat]) out[k] = {x: w.x}; }
  const g = C.gameFor(s, seat); if(g && g.seats.every(x => person(row.chairs[x]))) out.table = {i: g.i, n: g.try, tag: SHA.hmac(row.secret, "cup-table|" + g.i + "|" + g.try), host: g.seats[g.first], wait: waited(row, g, seat, now)};
  return out;
}

/* the ms a player who sits at a table alone has still to wait before the other is given up; null: nobody waits */
function waited(row, g, seat, now){ const me = sat(row, g.i, g.try, seat), them = sat(row, g.i, g.try, g.seats.find(x => x !== seat)); return !me || !me.at || them && them.at ? null : Math.max(0, me.since + WAIT - now); }

/* ---- the words ---- */
const no = (refused, why) => ({no: {ok: false, refused, ...(why ? {why} : {})}}), told = e => !e || e.dup ? null : no("word", e.why);
const nextHost = (row, now) => { const l = row.chairs.map((c, i) => person(c) && !(row.cup && row.cup.out[i] != null) ? i : -1).filter(i => i >= 0); if(l.length && l.indexOf(row.host) < 0) { row.host = l[0]; row.heard = now; } return l.length; };
function leave(row, who, now){
  if(row.cup){ const e = told(put(row, C.outWord(who))); if(e) return e; } else row.chairs[who] = null;
  if(!nextHost(row, now)) row.shut = true; return null;
}
function word(row, seat, w, now, rand){
  if(!w || typeof w !== "object") return no("bad-request"); if(w.k === "out") return leave(row, seat, now);
  if(w.k === "put") return !leads(row, seat, now) ? no("host") : !int(w.who, 0, row.n - 1) || w.who === seat || !person(row.chairs[w.who]) ? no("bad-request") : leave(row, w.who, now);
  const s = row.cup; if(!s) return no("word", "it has not begun"); const st = C.stepOf(s);
  if(w.k === "ban" || w.k === "choice"){
    const had = (row.hid[w.k] || [])[seat]; if(had) return had.x === w.x ? null : no("word", "what is sealed cannot change");
    if(st.k !== w.k) return no("word", "not the time for a " + w.k); if(C.legal(s, seat).indexOf(w.x) < 0) return no("word", w.k === "ban" ? "that hero is not in this tournament" : "that is not one of the three");
    return told(speak(row, seat, w.x, false, rand));
  }
  if(w.k === "pick"){ const m = {t: "cup", k: "pick", seat, n: w.n, x: w.x}; if(w.auto === 1) m.auto = 1; return told(put(row, m)); }
  if(w.k === "here" || w.k === "claim"){
    const g = C.gameFor(s, seat); if(!g || g.i !== w.i || g.try !== w.n || !g.seats.every(x => person(row.chairs[x]))) return no("word", "that is not your table"); const x = row.near && row.near[g.i], l = x && x.n === g.try ? x : {n: g.try, s: {}}, was = l.s[seat];
    if(w.k === "claim") return waited(row, g, seat, now) !== 0 ? no("early") : told(put(row, {t: "cup", k: "end", i: g.i, n: g.try, by: "judge", win: seat, how: "away"}));
    if(!int(w.at, 0, 2)) return no("bad-request"); if(was ? was.at === w.at : !w.at) return null;
    /* whoever gets up gives the other the whole time to wait for them again; a line that stands keeps the hour its player sat down */
    if(w.at) l.s[seat] = {at: w.at, since: was && was.at ? was.since : now}; else { delete l.s[seat]; for(const y of Object.values(l.s)) y.since = now; }
    row.near = {...(row.near || {}), [g.i]: l}; return null;
  }
  if(w.k !== "end" && w.k !== "rule") return no("bad-request"); if(!int(w.i, 0, row.n - 2)) return no("bad-request"); if(w.k === "rule" && !leads(row, seat, now)) return no("host");
  const g = C.bracket(s)[w.i]; if(!g) return no("word", "no game has begun");
  const both = g.seats.every(x => x != null && !person(row.chairs[x])), m = by => { const o = {t: "cup", k: "end", i: w.i, n: w.n, by, win: w.win === undefined ? undefined : w.win}; for(const k of ["life", "turn", "how"]) if(w[k] != null) o[k] = w[k]; return o; };
  const e = told(put(row, m(both || w.k === "rule" ? "judge" : seat))); if(e) return e;
  /* the computer has no phone: where one sat, its player's word is enough */
  const g2 = C.bracket(row.cup)[w.i], bot = !both && w.k === "end" ? g.seats.find(x => x != null && x !== seat && !person(row.chairs[x])) : null;
  return bot != null && g2.live && g2.try === g.try && w.n === g.try ? told(put(row, m(bot))) : null;
}

/* ---- one request ---- */
/* tools: {newId(deps)}, the referee's own */
async function handle(req, deps, tools){
  const bad = (r, x) => ({ok: false, refused: r, ...(x || {})}), time = () => deps.now ? deps.now() : Date.now(), rand = deps.rand ? deps.rand() : undefined; if(req.v !== V) return bad("wire");
  const answer = (row, ver, seat, now, x) => ({ok: true, ver, ...(x || {}), room: room(row, now), mine: mine(row, seat, now)});
  const push = async (row, ver, now) => { const frames = [{ch: "cup", m: clone(room(row, now))}], id = rowId(row.code);
    await Promise.all(row.chairs.map(async (c, i) => { if(person(c)) try { await deps.broadcast(SHA.seatTopic(id, i, c.key), {ver, frames, mac: SHA.frameMac(c.key, id, i, ver, frames)}); } catch(e){ if(deps.log) deps.log(e); } })); };

  if(req.do === "open"){
    const name = nameOf(req.name), heroes = typeof deps.heroes === "function" ? deps.heroes() : deps.heroes, bar = req.bar === undefined ? [] : req.bar, secs = req.secs === undefined ? SECS[0] : req.secs;
    if(!name || typeof req.claim !== "string" || !CLAIM_RE.test(req.claim) || C.SIZES.indexOf(req.n) < 0 || SECS.indexOf(secs) < 0 || !Array.isArray(bar) || bar.length > 64 || !Array.isArray(heroes)) return bad("bad-request");
    const pool = heroes.filter(h => bar.indexOf(h) < 0); if(!C.newCup({id: "x", n: req.n, pool})) return bad("few");
    for(let i = 0; i < 5; i++){
      const now = time(), code = tools.newId(deps), key = SHA.nonce(rand), chairs = none(req.n); chairs[0] = {name, key, claim: req.claim};
      const row = {v: "cup" + V, kind: "cup", code, n: req.n, secs, pool, secret: SHA.nonce(rand), host: 0, heard: now, chairs, cup: null, hid: {}, at: 0, made: now}, p = await deps.store.put(rowId(code), row, 0);
      if(p && p.ok) return answer(row, p.version, 0, now, {cup: code, seat: 0, key});
    }
    return bad("conflict", {retry: true});
  }
  if(typeof req.cup !== "string" || !ID_RE.test(req.cup)) return bad("bad-request");
  if(["sit", "start", "say", "look"].indexOf(req.do) < 0) return bad("bad-request");
  if(req.do === "sit" && (!nameOf(req.name) || typeof req.claim !== "string" || !CLAIM_RE.test(req.claim))) return bad("bad-request");
  /* EIGHT PEOPLE SPEAK AT ONCE when the bans fall. A word that lost the race is tried again on the row that won: each round somebody gets in, so nobody is asked to press twice */
  for(let i = 0; i < AGAIN; i++){
    const got = await deps.store.get(rowId(req.cup)), row = got && got.row; if(!row || row.kind !== "cup" || row.shut) return bad("no-cup"); if(row.v !== "cup" + V) return bad("wire");
    const now = time(), before = JSON.stringify(row); let seat = req.seat, more = null, refused = null;
    if(req.do === "sit"){
      seat = row.chairs.findIndex(c => c && c.claim === req.claim);
      if(seat < 0){ if(row.cup) return bad("begun"); seat = row.chairs.indexOf(null); if(seat < 0) return bad("full"); row.chairs[seat] = {name: nameOf(req.name), key: SHA.nonce(rand), claim: req.claim}; }
      more = {cup: row.code, seat, key: row.chairs[seat].key};
    } else if(!int(seat, 0, row.n - 1) || !person(row.chairs[seat]) || !sameKey(row.chairs[seat].key, req.key)) return bad("auth");
    if(seat === row.host && now - (row.heard || 0) > HEARD) row.heard = now;
    late(row, now, rand);
    if(req.do === "start"){
      if(!leads(row, seat, now)) refused = no("host"); else if(!row.cup){ row.chairs = row.chairs.map(c => c || {bot: true}); row.cup = C.newCup({id: row.code + "-" + row.made, n: row.n, pool: row.pool}); row.at = now; run(row, "", now, rand); }
    }
    if(req.do === "say"){ const was = row.cup ? stepId(row.cup) : ""; refused = word(row, seat, req.w, now, rand); if(!refused && row.cup) run(row, was, now, rand); }
    if(JSON.stringify(row) === before) return refused ? refused.no : answer(row, got.version, seat, now, more);
    const p = await deps.store.put(rowId(req.cup), row, got.version); if(!p || !p.ok) continue;
    if(!row.shut && JSON.stringify({...row, heard: 0}) !== JSON.stringify({...JSON.parse(before), heard: 0})) await push(row, p.version, now);   /* that the host was heard is news to nobody */
    return refused ? refused.no : answer(row, p.version, seat, now, more);
  }
  return bad("conflict", {retry: true});
}
return {handle, rowId, V, SECS, GRACE, BREATH, WAIT, HEARD};
});
