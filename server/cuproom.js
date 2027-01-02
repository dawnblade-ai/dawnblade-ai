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
   A FRIENDS' TOURNAMENT IS BUILT ON TRUST, as a friends' table is: a game's end is what its players say, nothing is rated and nothing is earned.

   THE RANKED ONE (v9.94; docs/MULTIPLAYER.md 4.5 "The ranked tournament") is nobody's room: it has no host, no computer and no link. One at a time gathers, and its code stands in the row of LINE.
     enter  {identity:{token}, claim}            a chair in the one that gathers, or in a new one. A signed-in player with a name has one chair, whatever phone asks       -> {cup, seat, key}
     line   {}                                   how many wait for it                                                                                                     -> {n}
     say    {k:"ready"}                          I am here: asked of everybody for READY once every chair is taken, or FILL after the NEEDth sat down. Who says nothing has lost the chair; with NEED left it begins,
                                                 the empty chairs are byes (engine/cup.js `out`), and with fewer it gathers on
            {k:"here"} {k:"claim"} {k:"out"}     as above, the wait is SHOW. No `end`, `rule` or `put`: A GAME ENDS BY THE JUDGE'S WORD
   Each of its games is a ranked table of server/referee.js's, made here for two who are known, with the heroes and the coin of the bracket (`tools.seat`): who wins it is what that table's result says, its rating moves like any other, and a bye moves none.
   Whoever asks for anything makes the room look at its tables (`hear`). Whoever leaves in the middle of a game has given it up. Two who never begin are decided after NEVER: whoever is at the table, a coin where both are, nobody where none is; and two who began and both vanished are out after LONG.
   The room says also {ranked: true, wait, ready}: `wait` the ms until everybody is asked, `ready` {left, yes, me?: in `mine`}; a chair has its player's `rating`. `mine.table` has the table's `code` and no tag. A chair whose phone was not heard for SILENT while it gathers is free.
   NAMES are strangers' words: a string of 1 to 24, and every page cleans what it reads (engine/pub.js `plainName`).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("../engine/sha256.js"), require("../engine/rng.js"), require("../engine/draft.js"), require("../engine/cup.js"), require("../data/matchups.js"));
  else root.DawnCupRoom = factory(root.DawnSHA, root.DawnRNG, root.DawnDraft, root.DawnCup, root.DAWN_MATCHUPS);
})(typeof self !== "undefined" ? self : this, function(SHA, RNG, DR, C, RATES){

const V = 1, SECS = [30, 0], GRACE = 4000, BREATH = 1400, WAIT = 180000, HEARD = 50000, AGAIN = 24, NAME = 24, ID_RE = /^[A-Z0-9]{4,12}$/, CLAIM_RE = /^[A-Za-z0-9_-]{16,64}$/;
const LINE = "0000", NEED = 4, FILL = 180000, READY = 30000, SILENT = 150000, SHOW = 120000, FRESH = 75000, NEVER = 720000, LONG = 4500000;   /* the ranked one; no code that is drawn has a zero in it (referee.js CODE_CHARS) */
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

/* ---- who sits at which table: {i: {n, s: {seat: {at, since}}}}; at a ranked one also `heard`, for a phone that has died there says no goodbye ---- */
function sat(row, i, n, seat){ const x = (row.near || {})[i]; return x && x.n === n && x.s[seat] || null; }
const there = (row, g, seat, now) => { const x = sat(row, g.i, g.try, seat); return !x || (row.ranked && now - x.heard > FRESH) ? 0 : x.at; };
function nearOf(row, now){ const out = {}; if(row.cup) for(const g of C.bracket(row.cup)) if(g.live){ const l = g.seats.map(x => there(row, g, x, now)); if(l[0] || l[1]) out[g.i] = l; } return out; }

/* what only the host may do is anybody's when the host is gone. `heard`: when the host asked for anything last; a host who plays says so once a minute (ui/friend.js `cupBeat`) */
const leads = (row, seat, now) => !row.ranked && (seat === row.host || now - (row.heard || 0) > WAIT);

/* ---- what a chair is told ---- */
function room(row, now){
  const s = row.cup, on = !!s && drafting(s);
  return {cup: row.code, n: row.n, host: row.host, secs: row.secs, chairs: row.chairs.map(c => c && {name: c.name || null, bot: !!c.bot, ...(row.ranked ? {rating: c.rating} : {})}), state: s, near: nearOf(row, now), left: on && row.secs ? Math.max(0, row.at + row.secs * 1000 - now) : null, over: !!s && C.stepOf(s).k === "done",
    ...(row.ranked ? {ranked: true, wait: s || row.ready || row.since == null ? null : Math.max(0, row.since + FILL - now), ready: row.ready ? {left: Math.max(0, row.ready.at + READY - now), yes: row.ready.yes.length} : null} : {})};
}
function mine(row, seat, now){
  const out = leads(row, seat, now) ? {lead: true} : {}, s = row.cup; if(!s) return row.ready ? {...out, ready: row.ready.yes.indexOf(seat) >= 0} : out;
  for(const k of ["ban", "choice"]){ const w = (row.hid[k] || [])[seat]; if(w && !s[k === "ban" ? "bans" : "choice"].o[seat]) out[k] = {x: w.x}; }
  const g = C.gameFor(s, seat); if(g && g.seats.every(x => person(row.chairs[x]))) { const t = tableOf(row, g); if(!row.ranked || t) out.table = {i: g.i, n: g.try, ...(t ? {code: t.code} : {tag: SHA.hmac(row.secret, "cup-table|" + g.i + "|" + g.try)}), host: g.seats[g.first], wait: waited(row, g, seat, now)}; }
  return out;
}

/* the ms a player who sits at a table alone has still to wait before the other is given up; null: nobody waits */
function waited(row, g, seat, now){ const me = sat(row, g.i, g.try, seat), foe = g.seats.find(x => x !== seat), them = sat(row, g.i, g.try, foe); return !me || !me.at || there(row, g, foe, now) ? null : Math.max(0, Math.max(me.since, them && them.heard || 0) + (row.ranked ? SHOW : WAIT) - now); }

/* ---- the words ---- */
const no = (refused, why) => ({no: {ok: false, refused, ...(why ? {why} : {})}}), told = e => !e || e.dup ? null : no("word", e.why);
const nextHost = (row, now) => { const l = row.chairs.map((c, i) => person(c) && !(row.cup && row.cup.out[i] != null) ? i : -1).filter(i => i >= 0); if(!row.ranked && l.length && l.indexOf(row.host) < 0) { row.host = l[0]; row.heard = now; } return l.length; };
function leave(row, who, now){
  if(row.cup){ const e = told(put(row, C.outWord(who))); if(e) return e; } else { row.chairs[who] = null; if(row.ready) row.ready.yes = row.ready.yes.filter(x => x !== who); }
  if(!nextHost(row, now) && (!row.ranked || row.cup)) row.shut = true; return null;
}
function word(row, seat, w, now, rand){
  if(!w || typeof w !== "object") return no("bad-request"); if(w.k === "out") return leave(row, seat, now);
  if(w.k === "put") return !leads(row, seat, now) ? no("host") : !int(w.who, 0, row.n - 1) || w.who === seat || !person(row.chairs[w.who]) ? no("bad-request") : leave(row, w.who, now);
  const s = row.cup; if(w.k === "ready") return s ? null : !row.ready ? no("early") : (row.ready.yes.indexOf(seat) < 0 && row.ready.yes.push(seat), null);
  if(!s) return no("word", "it has not begun"); const st = C.stepOf(s);
  if(w.k === "ban" || w.k === "choice"){
    const had = (row.hid[w.k] || [])[seat]; if(had) return had.x === w.x ? null : no("word", "what is sealed cannot change");
    if(st.k !== w.k) return no("word", "not the time for a " + w.k); if(C.legal(s, seat).indexOf(w.x) < 0) return no("word", w.k === "ban" ? "that hero is not in this tournament" : "that is not one of the three");
    return told(speak(row, seat, w.x, false, rand));
  }
  if(w.k === "pick"){ const m = {t: "cup", k: "pick", seat, n: w.n, x: w.x}; if(w.auto === 1) m.auto = 1; return told(put(row, m)); }
  if(w.k === "here" || w.k === "claim"){
    const g = C.gameFor(s, seat); if(!g || g.i !== w.i || g.try !== w.n || !g.seats.every(x => person(row.chairs[x]))) return no("word", "that is not your table"); const x = row.near && row.near[g.i], l = x && x.n === g.try ? x : {n: g.try, s: {}}, was = l.s[seat];
    if(w.k === "claim") return waited(row, g, seat, now) !== 0 ? no("early") : told(put(row, {t: "cup", k: "end", i: g.i, n: g.try, by: "judge", win: seat, how: "away"}));
    if(!int(w.at, 0, 2)) return no("bad-request"); if(row.ranked && was && w.at) was.heard = now; if(was ? was.at === w.at : !w.at) return null;
    /* whoever gets up gives the other the whole time to wait for them again; a line that stands keeps the hour its player sat down */
    if(w.at) l.s[seat] = {at: w.at, since: was && was.at ? was.since : now, ...(row.ranked ? {heard: now} : {})}; else { delete l.s[seat]; for(const y of Object.values(l.s)) y.since = now; }
    row.near = {...(row.near || {}), [g.i]: l}; return null;
  }
  if(w.k !== "end" && w.k !== "rule") return no("bad-request"); if(row.ranked) return no("judge", "the judge says how a ranked game ends"); if(!int(w.i, 0, row.n - 2)) return no("bad-request"); if(w.k === "rule" && !leads(row, seat, now)) return no("host");
  const g = C.bracket(s)[w.i]; if(!g) return no("word", "no game has begun");
  const both = g.seats.every(x => x != null && !person(row.chairs[x])), m = by => { const o = {t: "cup", k: "end", i: w.i, n: w.n, by, win: w.win === undefined ? undefined : w.win}; for(const k of ["life", "turn", "how"]) if(w[k] != null) o[k] = w[k]; return o; };
  const e = told(put(row, m(both || w.k === "rule" ? "judge" : seat))); if(e) return e;
  /* the computer has no phone: where one sat, its player's word is enough */
  const g2 = C.bracket(row.cup)[w.i], bot = !both && w.k === "end" ? g.seats.find(x => x != null && x !== seat && !person(row.chairs[x])) : null;
  return bot != null && g2.live && g2.try === g.try && w.n === g.try ? told(put(row, m(bot))) : null;
}

/* ---- the ranked one ---- */
const tableOf = (row, g) => { const t = (row.tables || {})[g.i]; return t && t.n === g.try ? t : null; };
/* it begins: an empty chair is a bye at the ranked one, the computer's at a friends' */
function begin(row, now, rand){
  const out = []; row.chairs.forEach((c, i) => { if(!c){ if(row.ranked) out.push(i); else row.chairs[i] = {bot: true}; } });
  row.cup = C.newCup({id: row.code + "-" + row.made, n: row.n, pool: row.pool, out}); row.at = now; run(row, "", now, rand);
}
/* who still waits for it, and whether it is time to ask them */
function gather(row, now, rand){
  if(!row.ranked || row.cup) return; const on = () => row.chairs.filter(person).length, r = row.ready;
  if(r){
    const yes = i => r.yes.indexOf(i) >= 0; if(now <= r.at + READY + GRACE && !row.chairs.every((c, i) => !c || yes(i))) return;
    row.chairs = row.chairs.map((c, i) => c && yes(i) ? {...c, heard: now} : null); row.ready = null; if(on() >= NEED) return begin(row, now, rand);
  } else row.chairs = row.chairs.map(c => c && now - c.heard <= SILENT ? c : null);
  row.since = on() < NEED ? null : row.since == null ? now : row.since; if(on() === row.n || (row.since != null && now - row.since >= FILL)) row.ready = {at: now, yes: []};
}
/* THE JUDGE'S WORD: every game that is on has its table, and a table that is done with has its end. A round that ends opens the next one's tables at once */
async function hear(row, tools, now){
  if(!row.ranked || !row.cup) return;
  const end = (g, win, how, turn) => { const e = put(row, {t: "cup", k: "end", i: g.i, n: g.try, by: "judge", win, how, ...(int(turn, 0, 999) ? {turn} : {})}); if(e) throw new Error("the judge's own word is refused: " + e.why); };
  for(let more = true; more; ){
    more = false;
    for(const g of C.bracket(row.cup).filter(x => x.live)){
      const at = [g.seats[g.first], g.seats[1 - g.first]], t = tableOf(row, g);      /* whoever begins has the table's first chair */
      if(!t){ const who = at.map(x => row.chairs[x]); row.tables = {...(row.tables || {}), [g.i]: {n: g.try, at: now, code: await tools.seat(SHA.hmac(row.secret, "cup-game|" + g.i + "|" + g.try), {id: row.cup.id, i: g.i, n: g.try, heroes: at.map(x => row.cup.choice.o[x].x)}, who)}}; continue; }
      const s = await tools.stand(t.code);
      if(s.result) end(g, s.result.winner == null ? null : at[s.result.winner], s.result.how, s.result.turns);
      else if(s.gone) end(g, null, "stalemate");                                                                                            /* no result to be had: it is played again */
      else if(!s.begun && now - t.at > NEVER && await tools.shut(t.code)){ const here = at.filter(x => there(row, g, x, now)); if(here.length) end(g, here.length < 2 ? here[0] : at[parseInt(SHA.hmac(row.secret, "cup-coin|" + g.i).slice(0, 2), 16) % 2], "away"); else put(row, C.outWord(at[0], at[1])); }
      else if(s.begun && now - t.at > LONG) put(row, C.outWord(at[0], at[1]));                                                        /* both phones have gone in the middle of it, and nobody asks the judge */
      else continue;
      more = true; break;
    }
  }
}
/* what a word does to my table, before the room hears it: whoever leaves gives a game that has begun up; whoever claims finds that the other came after all. -> the refusal, or null */
async function atTable(row, seat, w, tools, now){
  const g = row.ranked && row.cup && w && (w.k === "out" || w.k === "claim") ? C.gameFor(row.cup, seat) : null, t = g && tableOf(row, g); if(!t) return null;
  if(w.k === "claim") return waited(row, g, seat, now) !== 0 || g.i !== w.i || g.try !== w.n || await tools.shut(t.code) ? null : no("early");
  if(!await tools.shut(t.code)) await tools.resign(t.code, seat === g.seats[g.first] ? 0 : 1); await hear(row, tools, now); return null;
}
/* a chair in the one that gathers. Whoever finds it begun, full or gone opens the next one: of two who do so at once the second sits down at the first one's */
async function enter(req, deps, tools, x){
  const who = await tools.who(req); if(who.refused) return who; if(typeof req.claim !== "string" || !CLAIM_RE.test(req.claim)) return x.bad("bad-request"); const rand = deps.rand ? deps.rand() : undefined;
  const heroes = typeof deps.heroes === "function" ? deps.heroes() : deps.heroes, chair = now => ({name: who.name, rating: who.rating, player: who.player, key: SHA.nonce(rand), claim: req.claim, heard: now});
  for(let i = 0; i < AGAIN; i++){
    const line = await deps.store.get(rowId(LINE)), code = line && line.row && line.row.cup, got = code ? await deps.store.get(rowId(code)) : null, row = got && got.row, now = x.time();
    if(row && !row.shut && row.v === "cup" + V){
      const before = JSON.stringify(row); gather(row, now, rand); let seat = row.chairs.findIndex(c => c && c.player === who.player);
      if(seat < 0 && !row.cup){ seat = row.chairs.indexOf(null); if(seat >= 0){ row.chairs[seat] = chair(now); if(row.ready) row.ready.yes.push(seat); gather(row, now, rand); } }
      if(seat >= 0 && !(row.cup && (row.cup.out[seat] != null || C.beaten(row.cup, seat) != null || C.stepOf(row.cup).k === "done"))){
        const more = {cup: code, seat, key: row.chairs[seat].key}; if(JSON.stringify(row) === before) return x.answer(row, got.version, seat, now, more);
        const p = await deps.store.put(rowId(code), row, got.version); if(!p || !p.ok) continue; await x.push(row, p.version, now); return x.answer(row, p.version, seat, now, more);
      }
    }
    const fresh = tools.newId(deps), chairs = none(8), next = {v: "cup" + V, kind: "cup", ranked: true, code: fresh, n: 8, secs: SECS[0], pool: heroes.slice(), secret: SHA.nonce(rand), host: -1, chairs, cup: null, hid: {}, at: 0, made: now, since: null, ready: null, tables: {}};
    chairs[0] = chair(now); const p = await deps.store.put(rowId(fresh), next, 0); if(!p || !p.ok) continue;
    const q = await deps.store.put(rowId(LINE), {v: "cup" + V, kind: "line", cup: fresh, at: now}, line && line.row ? line.version : 0); if(!q || !q.ok) continue;   /* somebody was faster: their room is the one, this one is found by nobody */
    return x.answer(next, p.version, 0, now, {cup: fresh, seat: 0, key: chairs[0].key});
  }
  return x.bad("conflict", {retry: true});
}

/* that a phone was heard is news to nobody */
const quiet = row => JSON.stringify(row, (k, v) => k === "heard" ? 0 : v);

/* ---- one request ---- */
/* tools: the referee's own (`cupTools`): {newId(deps)}, and for the ranked one {who(req), seat(hex, game, two), stand(code), shut(code), resign(code, seat)} */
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
  if(req.do === "line"){ const line = await deps.store.get(rowId(LINE)), got = line && line.row ? await deps.store.get(rowId(line.row.cup)) : null, row = got && got.row, now = time(); if(row && !row.cup) gather(row, now, rand);
    return row && !row.cup && !row.shut ? {ok: true, n: row.chairs.filter(person).length} : {ok: true, n: 0}; }      /* how many wait for the next ranked one: read, never written */
  if(req.do === "enter") return enter(req, deps, tools, {bad, time, answer, push});
  if(typeof req.cup !== "string" || !ID_RE.test(req.cup)) return bad("bad-request");
  if(["sit", "start", "say", "look"].indexOf(req.do) < 0) return bad("bad-request");
  if(req.do === "sit" && (!nameOf(req.name) || typeof req.claim !== "string" || !CLAIM_RE.test(req.claim))) return bad("bad-request");
  /* EIGHT PEOPLE SPEAK AT ONCE when the bans fall. A word that lost the race is tried again on the row that won: each round somebody gets in, so nobody is asked to press twice */
  for(let i = 0; i < AGAIN; i++){
    const got = await deps.store.get(rowId(req.cup)), row = got && got.row; if(!row || row.kind !== "cup" || row.shut) return bad("no-cup"); if(row.v !== "cup" + V) return bad("wire");
    const now = time(), before = JSON.stringify(row); let seat = req.seat, more = null, refused = null; if(row.ranked && (req.do === "sit" || req.do === "start")) return bad("ranked");
    if(req.do === "sit"){
      seat = row.chairs.findIndex(c => c && c.claim === req.claim);
      if(seat < 0){ if(row.cup) return bad("begun"); seat = row.chairs.indexOf(null); if(seat < 0) return bad("full"); row.chairs[seat] = {name: nameOf(req.name), key: SHA.nonce(rand), claim: req.claim}; }
      more = {cup: row.code, seat, key: row.chairs[seat].key};
    } else if(!int(seat, 0, row.n - 1) || !person(row.chairs[seat]) || !sameKey(row.chairs[seat].key, req.key)) return bad("auth");
    if(seat === row.host && now - (row.heard || 0) > HEARD) row.heard = now; if(row.ranked && !row.cup && now - row.chairs[seat].heard > HEARD) row.chairs[seat].heard = now;
    late(row, now, rand);
    if(req.do === "start"){
      if(!leads(row, seat, now)) refused = no("host"); else if(!row.cup) begin(row, now, rand);
    }
    if(req.do === "say"){ refused = await atTable(row, seat, req.w, tools, now); const was = row.cup ? stepId(row.cup) : ""; if(!refused) refused = word(row, seat, req.w, now, rand); if(!refused && row.cup) run(row, was, now, rand); }
    gather(row, now, rand); await hear(row, tools, now); if(!row.chairs[seat] && !(req.w && req.w.k === "out")) refused = no("auth");      /* asked too late whether they are there */
    if(JSON.stringify(row) === before) return refused ? refused.no : answer(row, got.version, seat, now, more);
    const p = await deps.store.put(rowId(req.cup), row, got.version); if(!p || !p.ok) continue;
    if(!row.shut && quiet(row) !== quiet(JSON.parse(before))) await push(row, p.version, now);
    return refused ? refused.no : answer(row, p.version, seat, now, more);
  }
  return bad("conflict", {retry: true});
}
return {handle, rowId, V, SECS, GRACE, BREATH, WAIT, HEARD, LINE, NEED, FILL, READY, SILENT, SHOW, FRESH, NEVER, LONG};
});
