/* ============================================================
   Dawnblade engine — servertable.js: THE PHONE'S SIDE OF THE RANKED SERVER

   server/referee.js is a stateless function: one request in, the table's row loaded, judged, saved, one
   answer out. This module asks it everything a phone ever asks: a seat at a ranked table (`sitAt`,
   `reclaim`), the queue (`seek`, `looking`), a player's name and numbers (`whoAmI`, `setName`, `ladder`),
   the recovery code, the sign-in, the reports' inbox. THE GAME ITSELF NEVER PASSES HERE: it is played
   phone to phone (engine/net.js, engine/room.js), and the server keeps what two phones cannot keep for
   each other. (Until v9.91 a second kind of table stood here, refereed move by move: docs/REFEREED.md.)

   ---- THE TRANSPORT IS INJECTED ----------------------------------------
     transport = {
       post(envelope) -> Promise<answer>        one call
       subscribe(topic, onPayload, onState?) -> unsubscribe       onState("joined"|"lost")
     }
   Nothing else here names a socket, a URL or a library: `supabaseTransport` (at the bottom) is the one
   place that does, and it is built to cost NOTHING until a player asks for the server (no request, no
   script tag). The offline fake the drills use lives in test/helpers/ and is never loaded by the page.

   CONFLICT. {refused: "conflict", retry: true} means somebody wrote first and NOTHING of ours was saved:
   the same request again, after a jittered, growing pause.
   A LOST ANSWER. The call failed in the network, and the server may or may not have heard it. Every
   request that writes is therefore safe to send twice: a join carries a claim token, the rest are
   write-once at the server.
   THE KEY. The seat key is dealt in the answer to the first join and given to the caller's own `keep`
   (ui/line.js keeps it beside the game). It is sent only inside the request envelope, and is never put in
   an error, a log or a JUDGE!! report.

   NO DOM, NO TIMERS OF ITS OWN BEYOND THE INJECTED ONES: `o.sleep` and `o.rand` let the drills run it
   without a clock.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./sha256.js"));
  else root.DawnServerTable = factory(root.DawnSHA);
})(typeof self!=="undefined" ? self : this, function(SHA){

/* the server's code alphabet (server/referee.js CODE_CHARS) and length */
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LEN = 6;
const normalize = c => String(c == null ? "" : c).toUpperCase().split("").filter(x => CODE_CHARS.indexOf(x) >= 0).join("").slice(0, CODE_LEN);
const isValid = c => normalize(c).length === CODE_LEN;
/* the channel a seat's pokes come on (server/referee.js `topic`): derived from the seat's secret key by a one-way
   hash (sha256.js `seatTopic`), so it is unguessable, never reveals the key, and the OTHER seat's name is never
   sent to this phone — it cannot even work it out. What comes on it is "look at the table", and nothing else. */
const topicFor = (code, seat, key) => SHA.seatTopic(code, seat, key);

const clone = v => JSON.parse(JSON.stringify(v));
const defaultSleep = ms => new Promise(r => setTimeout(r, ms));

/* an Error whose `why` is a short machine word the screen maps to a sentence */
const fail = (why, detail) => Object.assign(new Error(detail || why), {why});
/* the server's refusals, as the words a screen reasons in */
const WHY_OF = {"no-table": "no-table", full: "full", auth: "auth", wire: "wire", "bad-request": "bad-request", "seat-owned": "seat-owned",
  "ranked-signin": "ranked-signin", "ranked-name": "ranked-name", identity: "identity", unavailable: "unavailable"};

/* a transport failure: the network, a function that is not there, a paused
   project, a page that is not the server. Never carries the request. */
/* `status`: the HTTP status when the server answered one; `timeout`: the request was abandoned at its deadline; `detail`: the plain words for a screen
   that must say WHAT failed (JUDGE!! shows it; nothing else needs it) */
const transportErr = e => Object.assign(new Error("server unreachable"), {transport: true, why: "unavailable", status: e && e.status, timeout: !!(e && e.timeout), detail: e && e.detail});

/* ---- one call -----------------------------------------------------------
   Resolves with the answer, or rejects with a transport error: the server
   always answers {ok:boolean}, so anything else is not it. */
async function call(T, env, opts){
  let r;
  try { r = await T.post(env, opts); } catch(e){ throw transportErr(e); }
  if(!r || typeof r !== "object" || typeof r.ok !== "boolean") throw transportErr();
  return r;
}

/* ---- A SEAT AT A RANKED TABLE: `sitAt(o)`, or the one this phone held, `reclaim(o)` --------------------------------------
   o: {transport, code, identity?, keep, sleep?, rand?, tune?}. Resolves with the seat (`leanSeat`, below) once this phone HOLDS it; rejects with an Error whose
   `.why` is unavailable | no-table | full | auth | taken | wire | code | identity | ranked-signin | ranked-name (a ranked seat needs a signed-in player with a
   chosen name). `keep` ({get, set}) holds {seat, key} under "srv.<code>": ui/line.js keeps the two beside the game, and `reclaim` sits down again with them (B4c). */
async function open(o, back){
  o = o || {};
  const T = o.transport;
  if(!T || typeof T.post !== "function" || typeof T.subscribe !== "function") throw fail("unavailable", "no transport");
  const keep = o.keep || null, code = normalize(o.code);
  const kset = v => { try { if(keep) keep.set("srv." + code, v); } catch(_){} };
  if(!isValid(code)) throw fail("code", "a table code is " + CODE_LEN + " characters");
  let rec = null, token = null;
  if(back){
    try { rec = keep ? keep.get("srv." + code, null) : null; } catch(_){ rec = null; }
    if(!rec || (rec.seat !== 0 && rec.seat !== 1) || typeof rec.key !== "string") throw fail("auth", "no seat to claim");
  }
  /* WHO IS SITTING DOWN (S4.2): the sign-in, asked lazily, here. The key holds a chair already held, so a claim needs none */
  else if(o.identity && typeof o.identity.token === "function"){ try { token = await o.identity.token(); } catch(_){ token = null; } }
  /* THE CLAIM TOKEN. A join deals a seat; if its ANSWER is lost the phone cannot tell, and a second join would deal the other seat (or "full"), stranding
     the first one. So the phone picks 128 random bits ONCE per open and sends them with every attempt: the server remembers which seat the token took, saves
     the two in one write, and answers a repeat with the SAME seat and key. Always real randomness (never `o.rand`, which the drills pin): two phones must
     never share a token. */
  const req = {op: "join", table: code, ...(back ? {seat: rec.seat, key: rec.key} : {claim: o.claim || SHA.nonce(), ...(typeof token === "string" && token ? {identity: {token}} : {})})};
  /* a join that lost a version race wrote NOTHING, and one that FAILED in the network is safe to repeat: both are asked again, the second a couple of
     times, but never when the function is simply not there (404): that answer is final. */
  const sleep = o.sleep || defaultSleep, tune = {joinCap: 8, joinFailCap: 2, base: 120, max: 2000, ...(o.tune || {})};
  const pause = n => sleep(Math.min(tune.max, tune.base * Math.pow(2, n)) * (0.5 + (o.rand || Math.random)()));
  let res = null, fails = 0;
  for(let k = 0; k <= tune.joinCap + tune.joinFailCap; k++){
    try { res = await call(T, req); }
    catch(e){ if((e && e.status === 404) || ++fails > tune.joinFailCap) throw e; await pause(fails); continue; }
    if(res.ok || res.refused !== "conflict") break;
    await pause(k);
  }
  if(!res.ok){
    if(back && (res.refused === "auth" || res.refused === "no-table")) kset(null);   /* a seat that is not ours any more, or a table that is gone */
    if(res.refused === "auth" && res.taken === true) throw fail("taken", "refused: auth (taken)");
    throw fail(WHY_OF[res.refused] || "unavailable", "refused: " + res.refused);
  }
  let key = rec ? rec.key : null;
  if(!key) for(const f of res.frames || []) if(f && f.ch === "judge" && typeof f.key === "string") key = f.key;
  if((res.seat !== 0 && res.seat !== 1) || !key) throw fail("unavailable", "the table dealt no seat");
  kset({seat: res.seat, key});
  return leanSeat(o, T, code, res.seat, key, {line: res.line, names: res.names, ranked: res.ranked, ratings: res.ratings, result: res.result, ...(res.lean === true ? leanOf(res) : {})});
}

/* ---- M13 S5c: THE SEAT ------------------------------------------------
   The seat is held at the server (server/referee.js "THE LEAN RANKED TABLE"); the game is played phone to phone (ui/nettable.js).
   The server keeps four things, and this is how a phone gives them:
     sit(pk) -> answer             this seat is at the table (B7c): its public key for this game, once its phone has heard the other one; from both on, the game counts
     say({words?, call?, left?, have?, quit?}) -> answer   the lobby's signed words, when one of them does not come (engine/parley.js, ui/parley.js)
     commit(deckC, seedC?, pk, heroes, words?) -> answer   this seat's lobby commitment (seat 0 also the seed's), its public key for this game and both hero keys, BEFORE the foe is shown it; write-once. `words`: what makes those heroes
     call(word) -> answer          THE JUDGE'S CLOCK (engine/court.js): this phone's word on where the game stands (net.js `stand`), or {have} alone to ask
     onPoke(fn) -> off             the server says "look at the table" on this seat's own channel (a call, a claim, a result): no contents, so it is only a reason to
                                   ask. Listened to from the first onPoke on; `listening()` says whether the channel is up
     submit(record)        -> answer   this seat's record once both decks are open (lobby.js `leanRecord`), `check` when this phone's own replay of it failed; re-post after `wait` ms when it waits alone
     line()                -> the key that seals the two phones' second pipe until the game is dealt (a secret: never logged, stored or reported)
   Each answer is the server's (`{ok, ...}`: a refusal resolves, a transport failure rejects with `.why`); a version race (`conflict`) is asked again.
   `lean()` is the server's public account as last heard: {commits: {seedC, deckCs}, recorded, audit?, disputed?}; `rank()` is what the
   end screen reads: {ranked, ratings, result, disputed}. */
const leanOf = r => {
  const c = r && r.commits && typeof r.commits === "object" ? r.commits : null, okC = x => typeof x === "string" && /^[0-9a-f]{16,128}$/.test(x) ? x : null;
  return {commits: c && Array.isArray(c.deckCs) && c.deckCs.length === 2 ? {seedC: okC(c.seedC), deckCs: c.deckCs.map(okC), pks: [0, 1].map(i => Array.isArray(c.pks) && typeof c.pks[i] === "string" && c.pks[i].length === 87 ? c.pks[i] : null),
      heroes: [0, 1].map(i => Array.isArray(c.heroes) && typeof c.heroes[i] === "string" ? c.heroes[i] : null)} : null,
    recorded: Array.isArray(r && r.recorded) && r.recorded.length === 2 ? r.recorded.map(x => x === true) : [false, false],
    claimed: Array.isArray(r && r.claimed) && r.claimed.length === 2 ? r.claimed.map(x => x === true) : [false, false],
    audit: r && r.audit && typeof r.audit === "object" ? {checked: r.audit.checked === true, failed: Array.isArray(r.audit.failed) ? r.audit.failed.filter(x => x === 0 || x === 1) : []} : null,
    disputed: !!(r && r.disputed === true)};
};
function leanSeat(o, T, code, seat, key, who){
  const sleep = o.sleep || defaultSleep, rand = o.rand || Math.random, tune = {conflictCap: 8, base: 120, max: 2000, ...(o.tune || {})};
  let names = [null, null], ranked = false, ratings = [null, null], result = null, lean = {commits: null, recorded: [false, false], audit: null, disputed: false};
  const read = v => {
    if(!v || typeof v !== "object") return;
    if(Array.isArray(v.names) && v.names.length === 2) names = v.names.map(x => typeof x === "string" && x.length <= 64 ? x : null);
    if(v.ranked === true) ranked = true;
    if(Array.isArray(v.ratings) && v.ratings.length === 2) ratings = v.ratings.map(x => Number.isInteger(x) && x >= 0 && x < 100000 ? x : null);
    const got = v.result;
    if(!result && got && typeof got === "object" && (got.winner === 0 || got.winner === 1 || got.winner === null) && typeof got.how === "string" && Array.isArray(got.change)
       && got.change.length === 2 && got.change.every(c => c && Number.isInteger(c.from) && Number.isInteger(c.to)))
      result = {winner: got.winner, how: got.how, turns: Number.isInteger(got.turns) ? got.turns : null, change: got.change.map(c => ({from: c.from, to: c.to}))};
    if(v.lean === true || v.commits) lean = {...lean, ...leanOf(v)};
    try { if(o.onRank) o.onRank(handle.rank()); } catch(_){}
  };
  const ask = async req => {
    let r = null;
    for(let k = 0; k <= tune.conflictCap; k++){
      r = await call(T, {...req, table: code, seat, key});
      if(r.ok || r.refused !== "conflict") break;
      await sleep(Math.min(tune.max, tune.base * Math.pow(2, k)) * (0.5 + rand()));
    }
    if(r.ok) read(r);
    return r;
  };
  const lineKey = who && typeof who.line === "string" && /^[0-9a-f]{32}$/.test(who.line) ? who.line : null;
  const handle = {
    code, seat, lean: true,
    line: () => lineKey,      /* the first key of the phones' second pipe (engine/pipe.js), or null: the server hands it to the two seats alone */
    names: () => names.slice(),
    sit: pk => ask({op: "sit", pk}), say: word => ask({op: "say", ...word}),
    commit: (deckC, seedC, pk, heroes, words) => ask({op: "commit", deckC, pk, heroes, ...(seat === 0 ? {seedC} : {}), ...(words ? {words} : {})}),
    call: word => ask({op: "call", ...word}),
    onPoke(fn){
      let up = false, off = null;
      try { off = T.subscribe((o.topic || topicFor)(code, seat, key), p => { if(p && Array.isArray(p.frames) && p.frames.some(f => f && f.ch === "court")) fn(); }, s => { up = s === "joined"; }); } catch(_){ off = null; }
      handle.listening = () => up;
      return () => { up = false; try { if(off) off(); } catch(_){} };
    },
    listening: () => false,
    submit: (record, check) => ask({op: "submit", record, ...(check ? {check: true} : {})}),
    /* A(3): the other phone went silent — this seat's HALF record (its own deck seed; lobby.js leanRecord {half}) */
    claim: (record, turns) => ask({op: "claim", record, ...(Number.isInteger(turns) ? {turns} : {})}),
    lean: () => clone(lean),
    rank: () => ({ranked, ratings: ratings.slice(), result: result ? clone(result) : null, disputed: lean.disputed}),
    status: () => "seated", close(){}, forget(){}
  };
  read(who);
  return handle;
}

/* ---- WHO AM I / MY NAME (S4.2) ---------------------------------------------------------------------------------
   o: {transport, identity}. `whoAmI(o)` -> {name | null, rating?, games?, wins?, losses?, draws?} (S5.1: the rating and the record, public by design, when the
   function reads ratings); `setName(o, name)` -> the same. Both sign this phone in if it
   is not yet (lazily: only a server table or the name sheet ever asks). Rejects with `.why`:
     unavailable (no sign-in, no server) | name (the server's validator refused it; `.reason`: short | long | chars |
     space | reserved | type) | name-taken (another player holds it; names are unique whatever the capitals, spaces or
     look-alike letters) | identity (the server would not take this sign-in).
   The server is THE validator: nothing here judges a name, so the page and the server cannot disagree. */
async function me(o, name){
  o = o || {};
  const T = o.transport;
  if(!T || typeof T.post !== "function" || !o.identity || typeof o.identity.token !== "function") throw fail("unavailable", "no sign-in");
  let token = null; try { token = await o.identity.token(); } catch(_){ token = null; }
  if(typeof token !== "string" || !token) throw fail("unavailable", "no sign-in");
  const r = await call(T, {op: "me", identity: {token}, ...(name !== undefined ? {name} : {})});
  if(r.ok) return {name: typeof r.name === "string" ? r.name : null,
    ...(Number.isInteger(r.rating) ? {rating: r.rating, games: r.games | 0, wins: r.wins | 0, losses: r.losses | 0, draws: r.draws | 0} : {})};   /* S5.1: the rating and the record, when the function reads ratings */
  if(r.refused === "name-taken") throw fail("name-taken");
  if(r.refused === "bad-request" && r.field === "name") throw Object.assign(fail("name"), {reason: typeof r.reason === "string" ? r.reason : "chars"});
  if(r.refused === "identity") throw fail("identity");
  throw fail("unavailable", "refused: " + r.refused);
}
const whoAmI = o => me(o);
const setName = (o, name) => me(o, name);

/* ---- THE LADDER (S5.3): who stands where, and the last games — PUBLIC, read with no sign-in --------------------------------------------
   o: {transport, identity?}. `ladder(o)` -> {floor, cap, ladder: [{rank, name, rating, games, wins, losses, draws}], recent: [{names: [a, b], heroes: [a, b],
   winner: 0 | 1 | null, how: "life" | "concession" | "stalemate" | "forfeit" | "clock", at}], mine?: [{hero, foeHero, foe | null, result: "won" | "lost" | "drew", how, change, at}] (a named player's own last games, newest first), you: {name | null, rating, games, wins, losses, draws, listed, rank | null, toGo} | null}.
   `you` is the caller's own line and exists only when `o.identity` yields a token the server knows: pass an identity ONLY for a phone that already has a sign-in
   (looking at the ladder must never sign anyone in; the page asks `known()` first). A token the server refuses is not an error: the list still answers, without `you`.
   One copy: the page and the drills call this and nothing else. Rejects with `.why`: unavailable (no server, a function that does not do this yet, or an answer that is
   not a ladder). `o.season` = the standings of that one season, nobody's own line with them (016_seasons.sql); the running one's number comes as `season.n`. Nothing is cached here and nothing is written anywhere. The server decides who is listed (a chosen name, three ranked games); nothing here judges it. */
const LADDER_HOW = ["life", "concession", "stalemate", "forfeit", "clock"];
const isInt = v => Number.isInteger(v) && v >= 0;
async function ladder(o){
  o = o || {};
  const T = o.transport;
  if(!T || typeof T.post !== "function") throw fail("unavailable", "no transport");
  let token = null;
  if(o.identity && typeof o.identity.token === "function"){ try { token = await o.identity.token(); } catch(_){ token = null; } }
  const r = await call(T, {op: "ladder", ...(o.season != null ? {season: o.season} : {}), ...(typeof token === "string" && token && o.season == null ? {identity: {token}} : {})});
  if(!r.ok) throw fail("unavailable", "refused: " + r.refused);
  const bad = () => fail("unavailable", "an answer that is not a ladder");
  if(!Array.isArray(r.ladder) || !Array.isArray(r.recent) || !isInt(r.floor) || !isInt(r.cap)) throw bad();
  const rec = x => x && typeof x === "object" && typeof x.name === "string" && ["rank", "rating", "games", "wins", "losses", "draws"].every(k => isInt(x[k]));
  if(!r.ladder.every(rec)) throw bad();
  const rows = r.ladder.map(x => ({rank: x.rank, name: x.name, rating: x.rating, games: x.games, wins: x.wins, losses: x.losses, draws: x.draws}));
  const recent = r.recent.filter(x => x && Array.isArray(x.names) && x.names.length === 2 && Array.isArray(x.heroes) && x.heroes.length === 2 && x.heroes.every(h => typeof h === "string")
    && (x.winner === null || x.winner === 0 || x.winner === 1) && LADDER_HOW.indexOf(x.how) >= 0 && isInt(x.at))
    .map(x => ({names: x.names.map(n => typeof n === "string" ? n : null), heroes: x.heroes.slice(), winner: x.winner, how: x.how, at: x.at}));
  let you = null;
  const y = r.you;
  if(y && typeof y === "object" && ["rating", "games", "wins", "losses", "draws", "toGo"].every(k => isInt(y[k])) && typeof y.listed === "boolean")
    you = {name: typeof y.name === "string" ? y.name : null, rating: y.rating, games: y.games, wins: y.wins, losses: y.losses, draws: y.draws, listed: y.listed, rank: y.listed && isInt(y.rank) ? y.rank : null, toGo: y.toGo};
  /* 012: a named player's own last games (newest first), or no `mine` key when this server does not send them (an older function, a nameless or signed-out player): the page then shows nothing new */
  const OUTCOME = ["won", "lost", "drew"];
  const mine = Array.isArray(r.mine) && you ? r.mine.filter(x => x && typeof x.hero === "string" && typeof x.foeHero === "string" && (x.foe === null || typeof x.foe === "string") && OUTCOME.indexOf(x.result) >= 0
    && LADDER_HOW.indexOf(x.how) >= 0 && Number.isInteger(x.change) && isInt(x.at)).slice(0, 10).map(x => ({hero: x.hero, foeHero: x.foeHero, foe: x.foe, result: x.result, how: x.how, change: x.change, at: x.at})) : null;
  /* 016: the season these lines belong to, and the seasons this player ended among the first three; no `season` key from a server that has none */
  const q = r.season, season = q && isInt(q.n) && isInt(q.to) && (q.from === null || isInt(q.from)) ? {n: q.n, from: q.from, to: q.to} : null;
  if(you && season && Array.isArray(y.finishes)) you.finishes = y.finishes.filter(x => x && isInt(x.n) && isInt(x.rank) && x.rank >= 1 && x.rank <= 3).map(x => ({n: x.n, rank: x.rank}));
  if(o.season != null && (!season || season.n !== o.season)) throw bad();
  return {floor: r.floor, cap: r.cap, ladder: rows, recent, you, ...(mine ? {mine} : {}), ...(season ? {season} : {})};
}

/* ---- RECOVERY CODE (S4.3): a lost phone is not a lost player ---------------------------------------------------
   o: {transport, identity}, as whoAmI. `recoveryMint(o)` -> {code, days}: the signed-in player's NEW recovery code, in the clear, ONCE (the
   server keeps only its hash; the page must show it and then forget it — nothing here stores it). A new code retires the old one.
   `recoveryRedeem(o, code, tables?)` -> {name | null}: this phone's own (new) sign-in now belongs to the code's player, so its name and
   its seats are back. `code` is typed by a person: nothing here judges it, the server reads it leniently (case, spaces, dashes). `tables`:
   the table codes this phone has sat at; the server refuses while this phone's current player holds a chair at one of them. Rejects with `.why`:
     unavailable (no sign-in, no server, or the server does not do this yet) | identity (the server would not take this sign-in) |
     recovery (that code does not work: wrong, used, expired or replaced — the server says no more than that) |
     recovery-limited (too many wrong tries; wait an hour) | recovery-seated (this phone is sitting at a table: leave it first). */
async function recoveryCall(o, req){
  o = o || {};
  const T = o.transport;
  if(!T || typeof T.post !== "function" || !o.identity || typeof o.identity.token !== "function") throw fail("unavailable", "no sign-in");
  let token = null; try { token = await o.identity.token(); } catch(_){ token = null; }
  if(typeof token !== "string" || !token) throw fail("unavailable", "no sign-in");
  const r = await call(T, {...req, identity: {token}});
  if(r.ok) return r;
  if(r.refused === "recovery" || r.refused === "recovery-limited" || r.refused === "recovery-seated" || r.refused === "identity") throw fail(r.refused);
  throw fail("unavailable", "refused: " + r.refused);
}
async function recoveryMint(o){
  const r = await recoveryCall(o, {op: "recovery-mint"});
  if(typeof r.code !== "string" || !r.code) throw fail("unavailable", "no code");
  return {code: r.code, days: Number(r.days) > 0 ? Number(r.days) : null};
}
async function recoveryRedeem(o, code, tables){
  const list = (Array.isArray(tables) ? tables : []).map(normalize).filter(isValid).slice(0, 6);
  const r = await recoveryCall(o, {op: "recovery-redeem", code: String(code == null ? "" : code), ...(list.length ? {tables: list} : {})});
  return {name: typeof r.name === "string" ? r.name : null};
}

/* ---- THE SIGN-IN (S4.2): an anonymous Supabase user, kept on this phone ---------------------------------------
   No email, no password, nothing typed: the first time a server table (or the name sheet) needs to know who this phone
   is, it asks the project's auth service for an anonymous user and keeps the session in `keep` under "who.id"
   ({a: access token, r: refresh token, exp: ms}). `token()` answers a usable access token or null:
     - a stored token with more than two minutes left: that one, no request;
     - else the refresh token is traded for a new pair;
     - a refresh the service REFUSES (400/401/403: the sign-in is gone) or no session at all: a new anonymous user —
       a NEW PLAYER. Until S4.3's recovery code that is the only way back, and it is why a network failure or a 5xx
       is never read as a refusal: they answer null (no seat today) and the session is kept for next time.
   Callers share one request in flight. Nothing here is a secret of the game: the token says who the PLAYER is, the
   server turns it into a seat, and the seat key (never this token) is what speaks for it afterwards.
   VERIFIED live 2026-11-14: POST /auth/v1/signup {} and POST /auth/v1/token?grant_type=refresh_token
   {refresh_token}, both with the publishable key as `apikey`, answer {access_token, refresh_token, expires_in}. */
function supabaseIdentity(config, keep, o){
  config = config || {}; o = o || {};
  const base = String(config.url || "").replace(/\/+$/, "");
  const doFetch = config.fetch || (typeof fetch === "function" ? (u, i) => fetch(u, i) : null);
  const now = o.now || Date.now, K = "who.id";
  const kget = () => { try { return keep ? keep.get(K, null) : null; } catch(_){ return null; } };
  const kset = v => { try { if(keep) keep.set(K, v); } catch(_){} };
  const ask = (path, body) => doFetch(base + path, {method: "POST", headers: {"content-type": "application/json", apikey: config.key}, body: JSON.stringify(body)});
  async function take(resp){
    let j; try { j = await resp.json(); } catch(_){ return null; }
    if(!j || typeof j.access_token !== "string" || !j.access_token || typeof j.refresh_token !== "string" || !j.refresh_token) return null;
    const secs = Number(j.expires_in);
    kset({a: j.access_token, r: j.refresh_token, exp: now() + (secs > 0 ? secs : 3600) * 1000});
    return j.access_token;
  }
  async function fresh(){
    const rec = kget();
    if(rec && typeof rec.a === "string" && rec.a && Number(rec.exp) - 120000 > now()) return rec.a;
    if(!doFetch || !base || !config.key) return null;
    if(rec && typeof rec.r === "string" && rec.r){
      let resp; try { resp = await ask("/auth/v1/token?grant_type=refresh_token", {refresh_token: rec.r}); } catch(_){ return null; }
      if(resp && resp.ok) return take(resp);
      if(!resp || (resp.status !== 400 && resp.status !== 401 && resp.status !== 403)) return null;
    }
    let resp; try { resp = await ask("/auth/v1/signup", {}); } catch(_){ return null; }
    if(!resp || !resp.ok) return null;
    return take(resp);
  }
  let flight = null;
  return {
    token(){ if(!flight){ flight = fresh().then(v => { flight = null; return v; }, () => { flight = null; return null; }); } return flight; },
    known(){ const rec = kget(); return !!(rec && typeof rec.r === "string" && rec.r); }
  };
}
/* the sign-in the page uses: a drive may install one first (window.__dawnServerIdentity); with the door shut there is
   none (null: nothing is asked of the auth service) */
function defaultIdentity(config, keep, root_){
  const w = root_ || (typeof window !== "undefined" ? window : null);
  if(w && w.__dawnServerIdentity) return w.__dawnServerIdentity;
  if(!config || config.on !== true || config.signIn === false) return null;
  return supabaseIdentity(config, keep);
}

/* ---- FIND A MATCH (S6.1): the queue of players looking for an opponent -------------------------------------------------------------------------
   o: {transport, identity}. `seek(o, {table?, cancel?, leaving?})` (`leaving`: the page is closing, the word must outlive it) asks the server's queue once and resolves with
     {state: "matched", table}           somebody was waiting: sit down at `table` (sitAt) — the game starts at once
     {state: "waiting" | "taken", table, beat, typical?, looking?}   (`looking`: "none"|"one"|"few"|"many" other phones looking, approximate)   (`typical`: the usual wait in seconds, only when the server had enough seeks to say)   wait at `table` (this player's own: sitAt it, then call seek again every `beat` ms with {table});
                                         "taken": somebody is on their way there
     {state: "cancelled" | "none"}        (cancel) the seek is gone and its table closed
   The queue is for a ranked table (a chosen name). The server decides every match; nothing here judges one. Rejects with `.why`: unavailable (no sign-in,
   no server, or a function that does not do this yet) | identity | ranked-name | table-cap (`.open`: this player's open tables) | code.
   `looking(o)` -> {ranked}: how many players wait in the queue right now (public; never signs in). Rejects `unavailable`. */
async function seek(o, q){
  o = o || {}; q = q || {};
  const T = o.transport;
  if(!T || typeof T.post !== "function" || !o.identity || typeof o.identity.token !== "function") throw fail("unavailable", "no sign-in");
  let token = null; try { token = await o.identity.token(); } catch(_){ token = null; }
  if(typeof token !== "string" || !token) throw fail("unavailable", "no sign-in");
  const table = q.table == null ? null : normalize(q.table);
  if(table != null && !isValid(table)) throw fail("code", "a table code is " + CODE_LEN + " characters");
  const r = await call(T, {op: "seek", identity: {token}, ranked: true, lean: true, ...(q.cancel === true ? {cancel: true} : {}), ...(table ? {table} : {})}, {timeoutMs: 15000, ...(q.leaving ? {keepalive: true} : {})});
  if(r.ok){
    const st = r.state;
    if((st === "matched" || st === "waiting" || st === "taken") && isValid(normalize(r.table)))
      return {state: st, table: normalize(r.table), ...(st !== "matched" ? {beat: Number.isInteger(r.beat) && r.beat >= 2000 ? r.beat : 20000} : {}),
        ...(st === "waiting" && Number.isInteger(r.typical) && r.typical >= 5 && r.typical <= 86400 ? {typical: r.typical} : {}),
        ...(st === "waiting" && ["none", "one", "few", "many"].indexOf(r.looking) >= 0 ? {looking: r.looking} : {})};
    if(st === "cancelled" || st === "none") return {state: st};
    throw fail("unavailable", "an answer that is not a seek");
  }
  if(r.refused === "table-cap") throw Object.assign(fail("table-cap"), {open: (Array.isArray(r.open) ? r.open : []).map(normalize).filter(isValid).slice(0, 10), cap: Number(r.cap) > 0 ? Number(r.cap) : null});
  if(["identity", "ranked-name", "ranked-signin"].indexOf(r.refused) >= 0) throw fail(r.refused, "the queue refused: " + r.refused);
  throw fail("unavailable", "the queue refused: " + r.refused);
}
async function looking(o){
  o = o || {};
  const T = o.transport;
  if(!T || typeof T.post !== "function") throw fail("unavailable", "no transport");
  const r = await call(T, {op: "looking"});
  if(!r.ok || !isInt(r.ranked)) throw fail("unavailable", "refused: " + r.refused);
  return {ranked: r.ranked};
}

const sitAt = o => open(o, false), reclaim = o => open(o, true);

/* THE DOOR'S KILL SWITCH (v6.28; the tester's door of v6.26, kept). The table is open to everyone through the page's own switch
   (`window.SERVER_TABLE.on`); one phone can still say what it wants with the address: `?server=0` hides the server table on that phone
   (remembered through the page's `store` seam, so a home-screen relaunch that drops the query keeps it), `?server=1` brings it back
   (and offers it even while the shipped switch is off). Returns that phone's choice: true, false, or null (no choice: the shipped
   switch decides). `keep` is the page's store seam; `search` is location.search. Never throws. */
function doorChoice(keep, search){
  let q = null; try { q = new URLSearchParams(search || "").get("server"); } catch(_){}
  try {
    if(q === "1") keep.set("server", true);
    else if(q === "0") keep.set("server", false);
    const v = keep.get("server", null);
    return v === true ? true : v === false ? false : null;
  } catch(_){ return q === "1" ? true : q === "0" ? false : null; }
}
/* whether the server table is offered: this phone's choice beats the shipped switch */
function doorOpen(choice, on){ return choice === false ? false : (choice === true || on === true); }

/* ============================================================
   THE REAL TRANSPORT — Supabase (S3: checked against the live project where no secret is needed)
   ============================================================
   Project fokcpzplomjsraquaaid, publishable key only, 2026-11-13, from the build sandbox (Node 22 through the
   egress proxy — NOT a browser, so browser-only behaviour stays UNVERIFIED). Full record: server/S3-LOG.md and
   server/supabase/DEPLOY.md ("What was checked"). Each claim below is tagged VERIFIED (observed) or UNVERIFIED. */
const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.115.0/dist/umd/supabase.js";
/* ^ the file dist/umd/supabase.js exists in the 2.115.0 npm package and declares the global `supabase` (VERIFIED, read
     from the installed package). UNVERIFIED: that jsdelivr serves this URL — the sandbox's proxy answers 403 for
     cdn.jsdelivr.net, unpkg.com and cdnjs (host not allowed), so the HEAD request could not be made. */

let libP = null;
/* LAZY: nothing is requested until a player picks a table. Rejects (never hangs) so the screen can say so. */
function loadSupabase(o){
  o = o || {};
  if(o.lib) return Promise.resolve(o.lib);
  if(typeof window !== "undefined" && window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
  const doc = o.document || (typeof document !== "undefined" ? document : null);
  if(!doc) return Promise.reject(transportErr());
  if(libP) return libP;
  libP = new Promise((resolve, reject) => {
    const el = doc.createElement("script");
    el.src = o.libUrl || SUPABASE_JS;   /* `o.url` is the PROJECT address (config.url), never the script: v6.26 asked the project for its script and never got Realtime (PERF-LOG) */ el.async = true;
    el.onload = () => (window.supabase && window.supabase.createClient) ? resolve(window.supabase) : (libP = null, reject(transportErr()));
    el.onerror = () => { libP = null; reject(transportErr()); };
    doc.head.appendChild(el);
  });
  return libP;
}

/* ---- JUDGE!! (v7.26): a report into the judge's inbox -------------------------------------------------------------------
   o: {transport, report} — `report` is engine/report.js's build() (an object, never the pretty text). -> {ref: "J123"}, the reference the
   page shows the player. Throws {why}: unavailable (no server, the network, a function of an older release) | too-big (the report is over
   the server's cap: the page offers the file instead) | busy (the inbox is capped for the hour or full) | bad-request. No sign-in: a report
   is not a player's. Nothing is cached or retried here; the page decides what to offer next. */
const REPORT_TIMEOUT_MS = 15000;
async function sendReport(o){
  o = o || {};
  const T = o.transport;
  if(!T || typeof T.post !== "function") throw fail("unavailable", "no server");
  if(!o.report || typeof o.report !== "object") throw fail("bad-request", "no report");
  /* a deadline (JUDGE!!, 2026-12-19): a send that never answers must end in words, not sit on SENDING forever. The transport aborts the
     request at `timeoutMs`; a transport without that support is simply not aborted (the page's own timer still frees the screen). */
  const r = await call(T, {op: "report", report: o.report}, {timeoutMs: o.timeoutMs > 0 ? o.timeoutMs : REPORT_TIMEOUT_MS});
  if(r.ok){
    if(typeof r.ref !== "string" || !/^J[0-9]{1,12}$/.test(r.ref)) throw fail("unavailable", "an answer that is not a reference");
    return {ref: r.ref};
  }
  const why = r.refused === "too-big" || r.refused === "busy" || r.refused === "bad-request" ? r.refused : "unavailable";
  throw fail(why, "report refused: " + r.refused);
}

/* config: {url, key, fn?: "table", fetch?, lib?, document?}
   post:      POST <url>/functions/v1/<fn>, header `apikey` (the publishable key). A function that is not deployed answers
              HTTP 404, content-type application/json, body {"code":"NOT_FOUND","message":"Requested function was not found"},
              header sb-error-code: NOT_FOUND, access-control-allow-origin: * (VERIFIED today, with and without the apikey
              header, for POST and for a CORS preflight): `!resp.ok` below reads it as UNAVAILABLE, and a browser can read
              the status. A paused project or a 5xx reads the same. UNVERIFIED: that a DEPLOYED function accepts the
              publishable (non-JWT) key in `apikey` alone with JWT verification off (the function is deployed with it OFF;
              server/supabase/DEPLOY.md), and the CORS preflight against it (the function answers OPTIONS itself).
   subscribe: supabase-js's Realtime Broadcast, lazily loaded. VERIFIED with supabase-js 2.115.0 in Node 22 on a throwaway
              topic: createClient(url, publishableKey, {auth:{persistSession:false,...}}) joins a PUBLIC broadcast channel
              with no signed-in user; client.channel(topic, {config:{broadcast:{self:false}}}).on("broadcast", {event:"frame"},
              msg => msg.payload).subscribe(cb) reports "SUBSCRIBED" (and "CLOSED" after removeChannel); two clients joined the
              same topic and a broadcast reached both (this very transport, `subscribe`, got a payload sent over the HTTP
              endpoint). A topic shaped table:<6 chars>:<64 hex> joins. A PRIVATE channel (config.private:true) without a user
              is refused: status "CHANNEL_ERROR", "Unauthorized: You do not have permissions to read from this Channel topic".
              Status strings seen: SUBSCRIBED, CLOSED, CHANNEL_ERROR. Not provoked: TIMED_OUT. A client may also publish to a
              public channel (channel.send) and the other client receives it — the reason nothing that comes on one is believed: it is only a reason to ask. */
function supabaseTransport(config){
  config = config || {};
  const base = String(config.url || "").replace(/\/+$/, ""), fnName = config.fn || "table";
  const doFetch = config.fetch || (typeof fetch === "function" ? (u, i) => fetch(u, i) : null);
  let client = null;
  const getClient = () => client ? Promise.resolve(client) : loadSupabase(config).then(lib => (client = lib.createClient(base, config.key,
    {auth: {persistSession: false, autoRefreshToken: false}, realtime: {params: {eventsPerSecond: 20}}})));
  return {
    async post(env, opts){
      if(!doFetch || !base) throw transportErr();
      /* opts.timeoutMs: abandon the request at that deadline (AbortController); none = wait as the browser does */
      const ms = opts && opts.timeoutMs > 0 ? opts.timeoutMs : 0;
      const ac = ms && typeof AbortController === "function" ? new AbortController() : null;
      let timer = 0, timedOut = false;
      if(ac) timer = setTimeout(() => { timedOut = true; ac.abort(); }, ms);
      let resp;
      try {
        resp = await doFetch(base + "/functions/v1/" + fnName, {method: "POST", headers: {"content-type": "application/json", apikey: config.key},
          body: JSON.stringify(env), signal: ac ? ac.signal : undefined, ...(opts && opts.keepalive ? {keepalive: true} : {})});
      } catch(err){
        throw transportErr(timedOut ? {timeout: true, detail: "no answer in " + Math.round(ms / 1000) + " s"}
          : {detail: String(err && err.message || err).slice(0, 80)});
      } finally { if(timer && !resp) clearTimeout(timer); }
      if(!resp || !resp.ok){ if(timer) clearTimeout(timer); throw transportErr({status: resp && resp.status, detail: resp ? "HTTP " + resp.status : undefined}); }
      /* the deadline still runs while the body is read (an abort rejects resp.json() too) */
      let body; try { body = await resp.json(); } catch(_){ throw transportErr(timedOut ? {timeout: true, detail: "no answer in " + Math.round(ms / 1000) + " s"} : {detail: "an answer that is not JSON"}); }
      finally { if(timer) clearTimeout(timer); }
      return body;
    },
    subscribe(topic, onPayload, onState){
      let ch = null, dead = false, retry = null, told = false;
      const attempt = () => { if(dead) return; getClient().then(c => {
        if(dead) return;
        ch = c.channel(topic, {config: {broadcast: {self: false}}});
        ch.on("broadcast", {event: "frame"}, msg => { if(!dead) onPayload(msg && msg.payload); })
          .subscribe(s => { if(dead || !onState) return; if(s === "SUBSCRIBED") onState("joined"); else if(s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") onState("lost"); });
      }).catch(() => { if(!dead && onState && !told){ told = true; onState("lost"); } if(!dead) retry = setTimeout(attempt, 10000); });
    };
    attempt();
    return () => { dead = true; if(retry) clearTimeout(retry); try { if(ch && client) client.removeChannel(ch); } catch(_){} };
    },
    /* A FRIENDS' GAME'S SECOND PIPE (v9.26, engine/pipe.js): the same broadcast, both ways and with no server in it. onState says "joined" | "lost"
       (the library joins again by itself). A socket of its own each time: a phone that slept holds a dead one, and leaving one line never touches another.
       Nothing is said while the channel is down: the library would send it as a web request instead, one by one and out of order. */
    channel(topic, onPayload, onState){
      let own = null, ch = null, up = false, dead = false, retry = null;
      const attempt = () => { loadSupabase(config).then(lib => {
        if(dead) return;
        own = lib.createClient(base, config.key, {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "dawnblade-pipe"}});
        ch = own.channel(topic, {config: {broadcast: {self: false}}});
        ch.on("broadcast", {event: "frame"}, msg => { if(!dead) onPayload(msg && msg.payload); })
          .subscribe(s => { if(dead) return; up = s === "SUBSCRIBED"; if(up) onState("joined"); else if(s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") onState("lost"); });
      }).catch(() => { if(!dead){ onState("lost"); retry = setTimeout(attempt, 5000); } }); };
      attempt();
      return {
        send(payload){ if(up && !dead && ch) try { const p = ch.send({type: "broadcast", event: "frame", payload}); if(p && p.catch) p.catch(() => {}); } catch(_){} },
        close(){ dead = true; clearTimeout(retry); try { if(own){ Promise.resolve(own.removeAllChannels()).catch(() => {}); if(own.realtime) own.realtime.disconnect(); } } catch(_){} }
      };
    },
    /* THE PUB'S HALL (B6b, engine/pub.js): one channel whose PRESENCE lists who is there and what they said, and doors beside it on the same socket (one of
       the service's 200). VERIFIED against the service with supabase-js 2.115.0: `track` reaches every page as a "sync", `untrack` and a dead socket take the
       row away, a second channel joins on the same client. onState: "joined" | "lost" | "full" (the service takes no more; the library goes on trying).
       What is tracked is said again after every return: the service forgets it with the socket. */
    hall(topic, onSync, onState){
      let own = null, ch = null, up = false, dead = false, retry = null, row = null; const doors = new Set();
      const tell = () => { if(up && ch) try { Promise.resolve(row ? ch.track(row) : ch.untrack()).catch(() => {}); } catch(_){} };
      const word = (s, e) => s === "SUBSCRIBED" ? "joined" : /too.?many|limit|quota|max/i.test(String(e && e.message || "")) ? "full" : "lost";
      const attempt = () => { loadSupabase(config).then(lib => {
        if(dead) return;
        own = lib.createClient(base, config.key, {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "dawnblade-pub"}});
        ch = own.channel(topic, {config: {broadcast: {self: false}, presence: {key: ""}}});
        ch.on("presence", {event: "sync"}, () => { if(!dead && up) onSync(ch.presenceState()); })
          .subscribe((s, e) => { if(dead) return; up = s === "SUBSCRIBED"; onState(word(s, e)); if(up && row) tell(); });
        doors.forEach(d => d.open());
      }).catch(() => { if(!dead){ onState("lost"); retry = setTimeout(attempt, 5000); } }); };
      attempt();
      return {
        track(x){ row = x; tell(); }, untrack(){ row = null; tell(); },
        door(name, onFrame){
          let c = null, on = false, shut = false;
          const d = {open(){ if(c || shut || !own) return; c = own.channel(name, {config: {broadcast: {self: false}}}); c.on("broadcast", {event: "frame"}, m => { if(!shut) onFrame(m && m.payload); }).subscribe(s => { on = s === "SUBSCRIBED"; }); }};
          doors.add(d); d.open();
          return {send(p){ if(on && !shut) try { const r = c.send({type: "broadcast", event: "frame", payload: p}); if(r && r.catch) r.catch(() => {}); } catch(_){} },
            close(){ shut = true; doors.delete(d); try { if(c) Promise.resolve(own.removeChannel(c)).catch(() => {}); } catch(_){} }};
        },
        close(){ dead = true; clearTimeout(retry); try { if(own){ Promise.resolve(own.removeAllChannels()).catch(() => {}); if(own.realtime) own.realtime.disconnect(); } } catch(_){} }
      };
    }
  };
}

/* the transport the page uses: a drive or test may install one first (window.__dawnServerTransport — never the fake
   by default); otherwise the real one, built from the page's config. Cheap: nothing is fetched here. */
function defaultTransport(config, root_){
  const w = root_ || (typeof window !== "undefined" ? window : null);
  if(w && w.__dawnServerTransport) return w.__dawnServerTransport;
  /* THE SWITCH (index.html `window.SERVER_TABLE.on`): off, no server code path can start — the page does not even
     offer the option, and this transport answers "unavailable" without a request or a script tag. */
  if(!config || config.on !== true) return {post: () => Promise.reject(transportErr()), subscribe: () => () => {}};
  return supabaseTransport(config);
}

return {CODE_LEN, SUPABASE_JS, normalize, isValid, topicFor, sitAt, reclaim, seek, looking, doorChoice, doorOpen,
        supabaseTransport, loadSupabase, defaultTransport, whoAmI, setName, ladder, recoveryMint, recoveryRedeem, supabaseIdentity, defaultIdentity, sendReport};
});
