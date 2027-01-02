/* ============================================================
   Dawnblade server — referee.js: THE RANKED TABLE'S PURE CORE

   Two phones play a ranked game to each other and each steps its own copy of it. This function never
   deals a card or takes a move: it knows who sits where, keeps what both phones promised before the
   deal (the commitments), times a phone that falls silent, and settles the two records of the finished
   game into one result. It is a STATELESS function on an Edge Function (Deno): every call LOADS the
   table's row, does one thing, SAVES the row (optimistic version check) and POKES the other seat on
   that seat's own channel.

     handle(request, deps) -> Promise<response>      (handleNow: same body, sync deps)

   (Until v9.91 it also refereed whole games itself, move by move, for a table no player had used
   since v7.92. docs/REFEREED.md is the record of that table and of how it went.)

   NOT LOADED BY THE PAGE. It re-declares no engine export: lobby.js owns the record and the
   commitments, heads.js the signatures, court.js the judge's clock, parley.js the words before the
   deal, net.js the audit of a record, sha256.js the seat secrets.

   ---- deps ---------------------------------------------------------------
     store      {get(id) -> {version, row}|null, put(id, row, expectedVersion)
                 -> {ok, version}}   (a put against any other version than the
                 stored one is {ok:false} — that is the whole concurrency
                 story). Either may return a promise.
     store.createCapped  (id, row, creator, cap) -> {ok:true, version} | {ok:false, exists:true} | {ok:false, capped:true, open:[ids]}   (S4.4;
                may return a promise) — create a table unless its creator already holds `cap` open ones, the count and
                the insert ONE atomic step (005_table_cap.sql table_create_capped).
     broadcast  (topic, payload) — fire the payload at the seat's channel
     deal       (spec) -> {state}   a match from its spec, for the audit of a record: the card database lives with the caller
     heroes     the hero keys a lobby may name, or () -> them
     build      the build id both phones must match
     now        () -> ms      rand  () -> a [0,1) function (default: crypto)
     log        (error) -> void   server-side only; never in a response
     identify   (token) -> {player, name?} | null   (S4.1; may return a promise) — who a sign-in token is, as OUR
                player id; null when the token is forged, expired or unknown.
     rename     (player, name, fold) -> "ok" | "taken"   (S4.2, optional; may return a promise) — store the player's display
                name; "taken" when another player holds a name with the same fold. Only called by op "me" with a name.
     mint       (player, hash, days) -> "ok"   (S4.3, optional; may return a promise) — store a recovery code's SHA-256 hex for the
                player, retiring that player's older unused codes (004_recovery.sql recovery_mint). Only called by op "recovery-mint".
     rating     (player) -> {rating, games, wins, losses, draws}   (S5.1, optional; may return a promise) — 006_ratings.sql rating_get. Only called by op "me"
                and by a first join. record  (result) -> {recorded, ratings:[{from,to},{from,to}]}   (S5.1, optional; may return a
                promise) — 006_ratings.sql result_record, once per game. A function without both cannot make a table.
     ladder     ({player|null, floor, limit, recent}) -> {ladder:[...], recent:[...], you?}   (S5.3, optional; may return a promise) — 008_ladder.sql ladder_get: the public
                ladder, the last recorded results and, when `player` (OUR id) is given, that player's own line. Only called by op "ladder"; a function without it answers
                `unavailable`. It is handed the three numbers below (LADDER_FLOOR, LADDER_CAP, LADDER_RECENT): the rules live in this file, the database only bounds them.
     redeem     (token, hash) -> {status:"ok"|"refused"|"limited", name?} | null   (S4.3, optional; may return a promise) — spend the
                code and move the token's sign-in to the code's player (recovery_redeem). null: the token is not a sign-in. Only
                called by op "recovery-redeem". The Edge Function owns the provider subject; this file never sees it.

   ---- requests -----------------------------------------------------------
     {op:"create", identity:{token}, ranked:true, lean:true, table?}   a fresh table (needs a signed-in creator with a chosen name)
     {op:"join", table, identity:{token}, claim?}   a chair; the answer carries {ch:"judge", seat, key}. `claim`: a token the phone
                chose (16-64 of A-Za-z0-9_-); asked again with the same token the answer is the SAME seat and key (a lost
                answer can be retried)
     {op:"join", table, seat, key}                a returning phone's own chair: nothing is written
     {op:"sit" | "say" | "commit" | "call" | "claim" | "submit", table, seat, key, ...}   see "THE TABLE" below
     {op:"seek" | "looking" | "close" | "me" | "ladder" | "recovery-mint" | "recovery-redeem" | "report" | "daily" | "cup", ...}   each at its own code
     `ranked` and `lean` are asked for by name though there is no other kind of table left: a page of before v9.91 sends them, and one that
     asks for the table that is gone (either word missing) is told `unavailable`. `key` is the secret a seat was dealt.

   ---- identity (S4.1: a seat belongs to a player) ------------------------
        `token` is whatever the sign-in provider issued; THIS FILE NEVER SEES HOW IT IS VERIFIED: `deps.identify(token)
        -> {player, name?} | null` (promise or not) is the whole seam (the Edge Function wires it to Supabase, the
        drills to a fake). `player` is OUR player id (players table, server/supabase/002_players.sql), never the
        provider's subject.
        - a first join: the seat dealt is BOUND to the player in the stored row (`owners`); no identity is `ranked-signin`, a player
          with no name `ranked-name`; the two chairs are two different players;
        - a later unkeyed join by the SAME player (a claim token is optional) TAKES THE SEAT OVER: a fresh seat
          key is dealt and the old key RETIRED (its hash is kept, never the key), the old claim token stops working,
          and the old phone gets (a) a sealed push on its own channel `{ch:"judge", taken:true}` and (b) on any request
          it makes with the old key `{ok:false, refused:"auth", taken:true}` — never a hang;
        - a keyed join (the key holds the chair) that also presents a token of ANOTHER player, or a claim token
          replayed by another player, is refused `seat-owned`; nothing is written;
        - `identity` that is not an object with a string token, or that carries a `name`: `bad-request` (a name
          adds `field:"name"`, `reason:"at-join"`); `identify` answered null (forged, expired, unknown): `identity`; the
          function has no `identify`: `identity` (it never guesses); `identify` THROWING (provider down) is an
          `internal` answer, not a verdict on the token.
        The answers carry `names:[n0,n1]` and `ratings:[r0|null, r1|null]` (each player's rating as they SAT DOWN; public: both seats
        read both), and `owned:true` on a join that bound/kept the caller's seat. The player id, the token and the provider's subject
        are never in any response to anyone, any broadcast, or a report (they live only in the row's `owners`).

   ---- at most 5 open tables per player (S4.4; RULING user 2026-11-14 "cap 5 open tables per player") ---------------------
        The row has `creator` (OUR player id, in the row only) and the table is made through `deps.store.createCapped` — the count of the
        creator's OPEN tables and the insert in one atomic step. OPEN = created by this player, game not finished (`over`) and not closed
        by its creator, and not idle for 48 hours (forgotten). A player holding OPEN_CAP of them is refused `{ok:false, refused:"table-cap",
        cap, open:[their codes]}` and nothing is written. Joining another player's table never counts (only `creator` does).
        Refusals: bad-request | identity | unavailable | ranked-signin | ranked-name | table-cap | exists (retry:true when the code was ours to pick) | internal.
     {op:"close", table, identity:{token}}
        the creator closes their own table (the smallest way out of the cap: a table nobody will play still counts as open until it is
        48 hours idle). Marks the row `over` and `closed`: a closed table is then answered `no-table` to everything, for both seats.
        -> {ok:true}; refusals: bad-request | identity | no-table | not-creator | conflict (retry:true) | internal.
        Closing a table that is already over or closed is {ok:true} and writes nothing.
        A game that has begun is given up by closing it: {ok:true, conceded:true, result?}; `early` where a record is in and waits for the other one.

   ---- results and ratings (S5.1) ---------------------------------------------------------------------------------------------------
     THE RESULT comes from the two records alone ("THE TABLE" below), or from the judge's clock, or from a player who gave the game up. No request field
        ever names a winner. `deps.record({game, table, players, names, heroes, winner, how, turns, build, started, ended})` -> {recorded, ratings:[{from,to},
        {from,to}]} (006_ratings.sql result_record: one row per game id and both ratings moved in ONE transaction, idempotent); the row keeps the
        public summary {winner, how, turns, heroes, change:[{from,to},{from,to}]} (`result`) and every later answer carries it. A record that fails is
        `internal`, nothing is saved, and the same request asked again settles it. The rating arithmetic lives in SQL only; this file never computes one.
     {op:"me"} also answers `rating, games, wins, losses, draws` when the function can read ratings. Ratings and names are public; the player id, the
        token and the subject never are.

   ---- the ladder (S5.3: PUBLIC, read without signing in) ---------------------------------------------------------------------------
     {op:"ladder", identity?:{token}, season?: n}      (with `season`, 016: that season's standings alone -> {ok, floor, cap, ladder, recent:[], season} | no-season)
        -> {ok:true, floor, cap, ladder:[{rank, name, rating, games, wins, losses, draws}], recent:[{names:[a,b], heroes:[a,b], winner:0|1|null, how, at}], you?, mine?}
        WHO IS LISTED: a player with a chosen name, at least `floor` (3) recorded ranked games and a sign-in that points at them (an orphan kept by 007's recovery
        rule, a nameless player and a provisional player (fewer games) never appear). ORDER: rating, then more games, then name: a total order; `rank` is the
        position. The top `cap` (50). `recent`: the last LADDER_RECENT (10) recorded ranked results, newest first: both names, both heroes, the winner (null: a draw),
        how it ended (life | concession | stalemate | forfeit) and when it was recorded (ms since 1970).
        THE CALLER'S LINE (`you`, only when the request presents a token that identifies): {name|null, rating, games, wins, losses, draws, listed, rank|null, toGo}:
        `rank` is their position among LISTED players (also below the cap), `toGo` the ranked games still to play before they are listed (0 when listed, or when they
        have the games but no chosen name). A request with no identity, a malformed one, a forged or expired token, or a provider that is down is simply answered WITHOUT
        `you`: the public read never fails for the caller's sake. NOTHING ELSE LEAVES: no player id, no sign-in subject, no table code, no game id, no token; every row
        is rebuilt here from its public fields. READ-ONLY: nothing is written and no row is made for anyone; not cached (see S5-LOG: one indexed statement, and a
        ladder that does not show your own game just finished would read as a bug). The answer is checked against its own rules (at most `cap` rows, none under the
        floor, in the stated order, ranks 1..n): a backend that breaks them is `internal`, never shown. Refusals: unavailable (no `ladder` wired) | internal.

   ---- recovery codes (S4.3: a lost phone is not a lost player) ------------------------------------------------
     {op:"recovery-mint", identity:{token}}
        -> {ok:true, code:"XXXXX-XXXXX-XXXXX", days:730}. THE ONLY ANSWER, BROADCAST, ROW OR REPORT THAT EVER HOLDS A CODE: it is
        shown to the player once and only its SHA-256 hex is stored (never the code). 15 characters of a 31-letter alphabet
        (no 0 O 1 I L) = 74 bits, drawn from crypto.getRandomValues with rejection sampling (never Math.random), grouped for reading.
        One live code per player: a new one retires the older unused ones. Refusals: bad-request | identity | unavailable (no
        `mint` wired) | internal.
     {op:"recovery-redeem", identity:{token}, code, tables?:[table ids]}
        -> {ok:true, name: <the recovered player's name> | null}: THIS sign-in (a new phone's own fresh one) now belongs to the
        code's player; the old phone's sign-in stays on that player (one player, two phones; the last to sit down wins the seat).
        The code is normalised (case, spaces, dashes and any other separators ignored). Wrong, used, expired, retired and malformed
        are ONE answer, {ok:false, refused:"recovery"}; too many wrong tries from one sign-in in an hour is {refused:"recovery-limited"}
        (it says nothing about the code). `tables`: the tables this phone knows it has sat at; if its current player holds a seat at
        any of them the redeem is refused `recovery-seated` BEFORE anything changes (the seat would be left to a player that no
        longer exists). The code, its hash and every identifier stay inside; the answer carries only `name`.
        Refusals: bad-request | identity | unavailable | recovery | recovery-limited | recovery-seated | internal.

   ---- responses ----------------------------------------------------------
     {ok:true, version, ...}   a join's also carries `frames: [{ch:"judge", seat, key}]`: its seat and, on a first join, that seat's key
        (no other response and no broadcast ever does).
     {ok:false, refused: "auth"|"conflict"|"no-table"|"exists"|"full"|"bad-request"|"wire"|"internal"|
                 "identity"|"seat-owned"|"table-cap"|"not-creator"|"ranked-signin"|"ranked-name"|"unavailable"|
                 "too-big"|"busy", retry?}      (and the table's own, at "THE TABLE")
        `conflict` (someone else wrote first) is the only retry:true.

   ---- broadcasts ---------------------------------------------------------
     topic table:<id>:<hash of the seat's key> (sha256.js seatTopic; a PUBLIC channel — see there for the trade-off), payload
     {ver, frames:[...], mac} — `mac` is HMAC-SHA256 under the seat's key (sha256.js frameMac). Two frames exist: {ch:"court"}, "look at
     the table", with no contents, and the old phone's {ch:"judge", taken:true}. Sent after a successful save, never for a refused, read-only or
     conflicted call. No response ever names a topic: a phone derives its OWN from the key it was dealt, and the other seat's is never sent to anyone.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("../engine/wire.js"), require("../engine/judge.js"), require("../engine/sha256.js"), require("../engine/lobby.js"), require("../engine/net.js"), require("../engine/view.js"), require("../engine/heads.js"), require("../engine/court.js"), require("../engine/parley.js"), require("./cuproom.js"));
  else root.DawnServer = factory(root.DawnWire, root.DawnJudge, root.DawnSHA, root.DawnLobby, root.DawnNet, root.DawnView, root.DawnHeads, root.DawnCourt, root.DawnParley, root.DawnCupRoom);
})(typeof self!=="undefined" ? self : this, function(W, J, SHA, L, N, V, HD, Court, P, Rooms){

/* the stored row's own version. 1 to 4 were the refereed tables of v6.31 to v9.90; 5 is a ranked table, and every one since v7.92 is lean.
   A row of another version is refused `wire`; a v5 row that is not lean is one of theirs too, and nobody can sit at it any more (`no-table`). */
const ROW_V = 5;
const rowOk = v => v === ROW_V;
const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/* a seat's channel: derived from its secret key by a one-way hash (sha256.js `seatTopic`), so the name is
   unguessable and never reveals the key. PUBLIC channel, CEO decision (casual stage): see sha256.js. */
const topic = (id, seat, key) => SHA.seatTopic(id, seat, key);
const CLAIM_RE = /^[A-Za-z0-9_-]{16,64}$/;

/* a value that may or may not be a promise: the core runs synchronously
   over synchronous deps (the drills' fakes) and asynchronously over a
   database, with ONE body */
const isP = v => !!v && typeof v.then === "function";
const then = (v, f) => isP(v) ? v.then(f) : f(v);

const no = (refused, extra) => ({ok: false, refused, ...(extra || {})});

/* ---- display names: THE one validator (S4.1) ----------------------------------------------------------------
   3-16 characters (Unicode code points, after NFC), trimmed, no leading/trailing space, single spaces only.
   Letters (\p{L}), combining marks (\p{M}, at most 2 in a row: Thai, Arabic, Indic and accented scripts need them,
   a stack of them is the zalgo trick), decimal digits (\p{Nd}, any script) and the ASCII space: so Spanish, Portuguese,
   Cyrillic, Greek, Japanese, Chinese, Korean, Arabic, Thai names all work on an international phone audience, while
   emoji, punctuation, symbols, zero-width and bidi controls (category Cf), line breaks and tabs do not. A name must
   start with a letter or digit. Reserved words are matched on a FOLD (lower case, spaces gone, look-alike digits and
   Cyrillic/Greek homoglyphs mapped to Latin) so "Adm1n", "a d m i n" and Cyrillic "аdmin" are reserved too. */
const NAME_MIN = 3, NAME_MAX = 16;
const NAME_RESERVED = ["admin", "administrator", "mod", "moderator", "judge", "referee", "system", "server", "support", "staff",
  "dawnblade", "coach", "you", "opponent", "trainer", "dummy", "guest", "player", "anonymous", "nobody", "null", "undefined"];
const HOMOGLYPH = {"0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "\u0430": "a", "\u0435": "e", "\u043e": "o", "\u0440": "p", "\u0441": "c",
  "\u0445": "x", "\u0443": "y", "\u0456": "i", "\u0455": "s", "\u03bf": "o", "\u03b1": "a", "\u03b5": "e", "\u03b9": "i", "\u03c1": "p"};
const nameFold = s => Array.from(s.toLowerCase().replace(/ /g, "")).map(ch => HOMOGLYPH[ch] || ch).join("").replace(/i/g, "l");
const NAME_FOLDED = NAME_RESERVED.map(nameFold);
function validateName(raw){
  if(typeof raw !== "string") return {ok: false, reason: "type"};
  const s = raw.normalize("NFC"), cps = Array.from(s);
  if(s !== s.trim()) return {ok: false, reason: "space"};
  if(cps.length < NAME_MIN) return {ok: false, reason: "short"};
  if(cps.length > NAME_MAX) return {ok: false, reason: "long"};
  if(!/^[\p{L}\p{M}\p{Nd} ]+$/u.test(s) || !/^[\p{L}\p{Nd}]/u.test(s)) return {ok: false, reason: "chars"};
  if(/\p{M}{3}/u.test(s)) return {ok: false, reason: "chars"};
  if(/  /.test(s)) return {ok: false, reason: "space"};
  if(NAME_FOLDED.includes(nameFold(s))) return {ok: false, reason: "reserved"};
  return {ok: true, name: s};
}
/* equal strings, without stopping at the first difference */
const keyEq = (a, b) => { if(typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0; for(let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

/* the row a table is stored as. `hub.keys`: each seat's secret, where the tables of before v9.91 kept them (the function of that day can still read this row).
   `claims`: the join tokens; `line`: the first key of the two phones' second pipe (`lineOf`) */
const newRow = (id, creator, deps) => ({v: ROW_V, wireV: W.WIRE_V, id, build: deps.build || null, hub: {keys: [null, null]}, claims: [null, null],
  owners: [null, null], names: [null, null], retired: [[], []], creator, ranked: true, ratings: [null, null],
  lean: true, commits: {seedC: null, deckCs: [null, null]}, records: [null, null], line: SHA.nonce(),
  created: deps.now ? deps.now() : 0, updated: deps.now ? deps.now() : 0});
/* a seat as its phone is told of it; the key only in the answer that deals it */
const seatFrame = (seat, key) => ({ch: "judge", seat, ...(key == null ? {} : {key})});
const dealKey = deps => SHA.nonce(deps.rand ? deps.rand() : undefined);

const ownersOf = row => Array.isArray(row.owners) ? row.owners : [null, null];
const namesOf = row => Array.isArray(row.names) ? row.names : [null, null];
const retiredOf = row => Array.isArray(row.retired) ? row.retired : [[], []];
const ratingsOf = row => Array.isArray(row.ratings) ? row.ratings : [null, null];
/* public by design: the display names, the two ratings as each player SAT DOWN and, once recorded, how the game ended and the rating moves */
const pub = row => { const n = namesOf(row); return {...(n[0] != null || n[1] != null ? {names: n.slice()} : {}), ranked: true, ratings: ratingsOf(row).slice(), ...(row.result ? {result: row.result} : {})}; };
/* a retired key is remembered by hash, never by value */
const retireHash = (id, seat, key) => SHA.sha256("dawnblade-retired|" + id + "|" + seat + "|" + key);
const RETIRED_CAP = 8;
/* the answer to a wrong key: `taken:true` when it is a key this seat used to have (an identity takeover) */
function authFail(row, seat, key){
  if((seat === 0 || seat === 1) && typeof key === "string" && retiredOf(row)[seat].includes(retireHash(row.id, seat, key))) return no("auth", {taken: true});
  return no("auth");
}

function newId(deps){
  const r = deps.rand ? deps.rand() : Math.random;
  let s = ""; for(let i = 0; i < 6; i++) s += CODE_CHARS[Math.floor(r() * CODE_CHARS.length)];
  return s;
}

/* send every payload in turn; a failed push is reported, never thrown (the
   row is already saved — a phone that missed one asks on its own beat) */
function pushAll(list, deps, i, failed){
  if(i >= list.length) return !failed;
  let res;
  try { res = deps.broadcast(list[i][0], list[i][1]); } catch(_){ return pushAll(list, deps, i + 1, true); }
  if(isP(res)) return res.then(() => pushAll(list, deps, i + 1, failed), () => pushAll(list, deps, i + 1, true));
  return pushAll(list, deps, i + 1, failed);
}

/* write the row if nobody wrote since it was read, then tell each seat its
   own frames. `reply`: the caller's response frames. */
function save(id, row, version, deps, frames, reply, extra, also){
  row.updated = deps.now ? deps.now() : row.updated;
  return then(deps.store.put(id, row, version), p => {
    if(!p || !p.ok) return no("conflict", {retry: true});
    const list = [];
    for(const s of [0, 1]){
      const key = row.hub.keys[s];
      /* a seat nobody was ever dealt has no channel (and no frames); the seal is the seat's own key's */
      if(frames[s].length && key != null) list.push([topic(id, s, key), {ver: p.version, frames: frames[s], mac: SHA.frameMac(key, id, s, p.version, frames[s])}]);
    }
    if(also) for(const a of also(p.version)) list.push(a);
    return then(pushAll(list, deps, 0, false), sent => ({ok: true, version: p.version, ...(extra || {}), frames: reply, ...(sent ? {} : {broadcast: "failed"})}));
  });
}

const intIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/* what `deps.rating(player)` must answer: the rating and the record, as integers (a malformed answer is a bug, answered `internal`) */
function ratingOf(rt){
  if(!rt || typeof rt !== "object" || !intIn(rt.rating, 0, 100000) || !["games", "wins", "losses", "draws"].every(k => intIn(rt[k], 0, 1e9))) throw new Error("rating answered something that is not a rating");
  return {rating: rt.rating, games: rt.games, wins: rt.wins, losses: rt.losses, draws: rt.draws};
}
const RANKED_HOW = ["life", "concession", "stalemate", "forfeit", "clock"];
/* a winner fits how a game ended: a stalemate has none; a clock ending may have either (LAST LIGHT level on life is a draw: judge.js, 015_clock.sql); every other names one */
const winnerFits = (winner, how) => how === "clock" || (winner === null) === (how === "stalemate");
/* the record's key: the table code AND the moment the table was made, so a code that is drawn again after the old table was forgotten is a new game */
const gameId = row => row.id + "-" + (Number.isInteger(row.created) ? row.created : 0);

/* ---- ops ------------------------------------------------------------- */

const OPEN_CAP = 5;
/* the one kind of table there is, asked for by name: {ranked: true, lean: true}. A page of before v9.91 that asks for the refereed one is told it cannot have it */
const wanted = req => (req.ranked !== undefined && req.ranked !== true) || (req.lean !== undefined && (req.lean !== true || req.ranked !== true)) ? "bad-request" : req.lean !== true ? "unavailable" : null;
/* who may open or sit at one: a player with a chosen name, at a function that can read ratings and record a result */
const readyFor = (who, deps) => { if(typeof deps.record !== "function" || typeof deps.rating !== "function") return "unavailable"; const v = who.name != null ? validateName(who.name) : null; return v && v.ok ? null : "ranked-name"; };
function create(req, deps){
  const given = req.table != null, id = given ? req.table : newId(deps), w = wanted(req);
  if(typeof id !== "string" || !ID_RE.test(id)) return no("bad-request");
  if(w) return no(w);
  if(req.identity === undefined) return no("ranked-signin");
  return createAs(req, id, given, deps);
}
/* S4.4: the decision (count, then insert) is the STORE's, in one atomic step; this only says who and what. */
function createAs(req, id, given, deps){
  return recoveryWho(req, deps, who => {
    if(typeof deps.store.createCapped !== "function") return no("unavailable");      /* never an unchecked table */
    const bad = readyFor(who, deps); if(bad) return no(bad);
    return then(deps.store.createCapped(id, newRow(id, who.player, deps), who.player, OPEN_CAP), p => {
      if(p && p.ok) return {ok: true, table: id, version: p.version};
      if(p && p.capped === true) return no("table-cap", {cap: OPEN_CAP, open: (Array.isArray(p.open) ? p.open : []).filter(x => typeof x === "string" && ID_RE.test(x)).slice(0, 10)});
      if(p && p.exists === true) return no("exists", {retry: !given});
      throw new Error("createCapped answered something that is neither created, capped nor exists");
    });
  });
}

/* ---- {op:"ladder", identity?:{token}} (S5.3) — the public ladder -------------------------------------------------------------------- */
const LADDER_FLOOR = 3, LADDER_CAP = 50, LADDER_RECENT = 10;
const SEASONS_KEPT = 20;   /* how many of a caller's finishes are told (016_seasons.sql) */
const LADDER_MINE = 10;   /* a named caller's own last games (012_my_games.sql) */
const ladderStr = v => typeof v === "string" && v.length >= 1 && v.length <= 64;
const ladderCmp = (x, y) => y.rating - x.rating || y.games - x.games;
/* the caller, if they can be told: never a reason to fail the public read */
function ladderWho(req, deps){
  const idn = req.identity;
  if(!idn || typeof idn !== "object" || Array.isArray(idn) || typeof idn.token !== "string" || idn.token.length < 1 || idn.token.length > 4096 || typeof deps.identify !== "function") return null;
  const soft = e => { try { if(deps.log) deps.log(e); } catch(_){} return null; };
  const pick = who => who && typeof who === "object" && typeof who.player === "string" && PLAYER_RE.test(who.player) ? who.player : null;
  let v; try { v = deps.identify(idn.token); } catch(e){ return soft(e); }
  return isP(v) ? v.then(pick, soft) : pick(v);
}
function ladderShape(a){
  const bad = why => { throw new Error("ladder answered something that is not a ladder: " + why); };
  if(!a || typeof a !== "object" || !Array.isArray(a.ladder) || !Array.isArray(a.recent)) bad("no lists");
  if(a.ladder.length > LADDER_CAP) bad("more than the cap");
  if(a.recent.length > LADDER_RECENT) bad("more recent results than asked for");
  const ladder = a.ladder.map((x, i) => {
    if(!x || typeof x !== "object" || !ladderStr(x.name) || !intIn(x.rating, 0, 100000) || !["games", "wins", "losses", "draws"].every(k => intIn(x[k], 0, 1e9))) bad("a row");
    if(x.rank !== i + 1) bad("ranks that are not 1..n");
    if(x.games < LADDER_FLOOR) bad("a player under the floor");
    return {rank: x.rank, name: x.name, rating: x.rating, games: x.games, wins: x.wins, losses: x.losses, draws: x.draws};
  });
  for(let i = 1; i < ladder.length; i++) if(ladderCmp(ladder[i - 1], ladder[i]) > 0) bad("rows out of order");
  const recent = a.recent.map(x => {
    if(!x || typeof x !== "object" || !Array.isArray(x.names) || x.names.length !== 2 || !x.names.every(n => n === null || ladderStr(n)) || !Array.isArray(x.heroes) || x.heroes.length !== 2 || !x.heroes.every(ladderStr)
       || !(x.winner === null || x.winner === 0 || x.winner === 1) || RANKED_HOW.indexOf(x.how) < 0 || !winnerFits(x.winner, x.how) || !intIn(x.at, 0, 1e15)) bad("a recent result");
    return {names: x.names.slice(), heroes: x.heroes.slice(), winner: x.winner, how: x.how, at: x.at};
  });
  /* 012: a named caller's own last games, newest first: {hero, foeHero, foe, result, how, change, at}. Absent on a function that does not know 012 yet, and for a nameless caller. */
  let mine;
  if(a.mine !== undefined){
    if(!Array.isArray(a.mine) || a.mine.length > LADDER_MINE) bad("the caller's games");
    mine = a.mine.map(x => {
      if(!x || typeof x !== "object" || !ladderStr(x.hero) || !ladderStr(x.foeHero) || !(x.foe === null || ladderStr(x.foe)) || ["won", "lost", "drew"].indexOf(x.result) < 0 || RANKED_HOW.indexOf(x.how) < 0
         || !winnerFits(x.result === "drew" ? null : 0, x.how) || !intIn(x.change, -1000, 1000) || !intIn(x.at, 0, 1e15)) bad("one of the caller's games");
      return {hero: x.hero, foeHero: x.foeHero, foe: x.foe, result: x.result, how: x.how, change: x.change, at: x.at};
    });
  }
  let you = null;
  if(a.you != null){
    const y = a.you;
    if(typeof y !== "object" || !(y.name === null || ladderStr(y.name)) || !intIn(y.rating, 0, 100000) || !["games", "wins", "losses", "draws"].every(k => intIn(y[k], 0, 1e9)) || typeof y.listed !== "boolean"
       || (y.listed ? !intIn(y.rank, 1, 1e9) : y.rank !== null)) bad("the caller's line");
    you = {name: y.name, rating: y.rating, games: y.games, wins: y.wins, losses: y.losses, draws: y.draws, listed: y.listed, rank: y.listed ? y.rank : null, toGo: y.listed ? 0 : Math.max(0, LADDER_FLOOR - y.games)};
  }
  /* 016: the season these lines belong to {n, from (null for Season 0), to}, and where the caller stood among the first three of seasons that are over. Absent before 016 */
  let season = null;
  if(a.season != null){
    const q = a.season;
    if(typeof q !== "object" || !intIn(q.n, 0, 9999) || !(q.from === null ? q.n === 0 : intIn(q.from, 1, 1e15)) || !intIn(q.to, 1, 1e15) || q.to <= (q.from || 0)) bad("a season");
    season = {n: q.n, from: q.from, to: q.to};
    if(you && a.you.finishes !== undefined){
      if(!Array.isArray(a.you.finishes) || !a.you.finishes.every(x => x && intIn(x.n, 0, q.n - 1) && intIn(x.rank, 1, 3))) bad("the caller's finishes");
      you.finishes = a.you.finishes.slice(0, SEASONS_KEPT).map(x => ({n: x.n, rank: x.rank}));
    }
  }
  return {ladder, recent, you, mine, season};
}
function opLadder(req, deps){
  if(typeof deps.ladder !== "function") return no("unavailable");
  /* the standings of ONE season, by its number (016): the list alone, nobody's own line. A season that has not begun is no season, whatever the database says about asking */
  if(req.season !== undefined){
    if(!intIn(req.season, 0, 9999)) return no("bad-request");
    if(typeof deps.season !== "function") return no("unavailable");
    return then(deps.season({season: req.season, floor: LADDER_FLOOR, limit: LADDER_CAP}), a => {
      if(a == null) return no("no-season");
      const s = ladderShape({...a, recent: [], you: null, mine: undefined});
      if(!s.season || s.season.n !== req.season) throw new Error("ladder answered another season");
      return {ok: true, floor: LADDER_FLOOR, cap: LADDER_CAP, ladder: s.ladder, recent: [], season: s.season};
    });
  }
  return then(ladderWho(req, deps), player => then(deps.ladder({player, floor: LADDER_FLOOR, limit: LADDER_CAP, recent: LADDER_RECENT}), a => {
    const s = ladderShape(a);
    return {ok: true, floor: LADDER_FLOOR, cap: LADDER_CAP, ladder: s.ladder, recent: s.recent, ...(s.you ? {you: s.you} : {}), ...(s.you && s.mine ? {mine: s.mine} : {}), ...(s.season ? {season: s.season} : {})};
  }));
}

/* ---- {op:"close", table, identity:{token}} (S4.4) --------------------------------------------------------------- */
function opCloseTable(req, deps){
  if(typeof req.table !== "string" || !ID_RE.test(req.table)) return no("bad-request");
  return recoveryWho(req, deps, who => then(deps.store.get(req.table), got => {
    if(!got || !got.row || got.row.closed === true) return no("no-table");
    if(!rowOk(got.row.v) || got.row.wireV !== W.WIRE_V) return no("wire");
    if(got.row.creator == null || got.row.creator !== who.player) return no("not-creator");
    if(got.row.over === true) return {ok: true};
    /* CLOSING A GAME THAT HAS BEGUN IS GIVING IT UP (v9.89): until then its creator could close a ranked game they were losing, and it counted for nobody.
       It has begun when both have sat down, or both decks are committed. A record that is in already, or the closer's own claim, is waited for (`early`), never
       closed over; a disputed game has no result to lose and closes like an empty table. */
    if(got.row.lean === true && !got.row.disputed && leanBegun(got.row)){
      const row = got.row, seat = ownersOf(row).indexOf(who.player);
      if(seat >= 0) return recsOf(row).some(Boolean) || halvesOf(row)[seat] ? no("early")
        : then(walkover(row, got, deps, 1 - seat, [], bothIn(row) ? "concession" : "forfeit"), a => a.ok ? {ok: true, conceded: true, ...(a.result ? {result: a.result} : {})} : a);
    }
    const row = got.row; row.over = true; row.closed = true;
    return then(save(req.table, row, got.version, deps, [[], []], []), a => a.ok ? {ok: true} : a);
  }));
}

function join(req, got, deps){
  const fresh = req.key === undefined;       /* a keyed join is a phone that already holds its chair */
  if(req.identity === undefined) return fresh ? no("ranked-signin") : joinAs(req, got, deps, null);
  const idn = req.identity;
  if(!idn || typeof idn !== "object" || Array.isArray(idn) || typeof idn.token !== "string" || idn.token.length < 1 || idn.token.length > 4096) return no("bad-request");
  /* S4.2: a display name is the PLAYER'S (op "me": validated, unique on its fold, stored once) and a join shows the stored one.
     A name offered at a join would let anyone wear another player's name for a game, so it is refused, never ignored. */
  if(idn.name !== undefined) return no("bad-request", {field: "name", reason: "at-join"});
  if(typeof deps.identify !== "function") return no("identity");
  return then(deps.identify(idn.token), who => {
    if(who == null) return no("identity");
    if(typeof who !== "object" || typeof who.player !== "string" || !PLAYER_RE.test(who.player)) throw new Error("identify answered something that is not a player");
    if(!fresh) return joinAs(req, got, deps, {player: who.player});
    const bad = readyFor(who, deps); if(bad) return no(bad);
    /* the lobby shows the player's rating as they sit down (read once, kept in the row) */
    return then(deps.rating(who.player), rt => joinAs(req, got, deps, {player: who.player, name: validateName(who.name).name, rating: ratingOf(rt).rating}));
  });
}
const PLAYER_RE = /^[A-Za-z0-9_-]{1,64}$/;

/* ---- {op:"me", identity:{token}, name?} (S4.2) ---------------------------------------------------------------
   WHO AM I, and what am I called. No table: a player's name is theirs across every table.
     no `name`  -> {ok:true, name: <the stored display name> | null}                       (never writes)
     `name`     -> validated by THE validator, then `deps.rename(player, name, fold)` -> "ok" | "taken":
                   {ok:true, name} | {ok:false, refused:"name-taken"}. `fold` is nameFold(name): lower case, spaces gone,
                   look-alikes levelled, so "Dawn Smith", "dawnsmith" and "Dawn Sm1th" are ONE name and only one player
                   can hold it (RULING (user, 2026-11-14): display names are unique, case-folded). Asking for the name
                   you already hold is "ok". The store decides the race (a unique index), not this function.
   Refusals: bad-request (+field:"name", reason) | identity (forged, expired, or no provider / no registry wired) |
   name-taken | internal (the provider or the registry threw). The player id never rides the answer. */
/* S5.1: `me` answers who the player is and what they are called (meCore, S4.2); when the function can read ratings the answer also carries the
   player's rating and record, read for the very player meCore identified (public by design; the player id stays inside) */
function me(req, deps){
  const seen = {player: null};
  return then(meCore(req, deps, seen), ans => {
    if(!ans || ans.ok !== true || typeof deps.rating !== "function" || seen.player == null) return ans;
    return then(deps.rating(seen.player), rt => ({...ans, ...ratingOf(rt)}));
  });
}
function meCore(req, deps, seen){
  const idn = req.identity;
  if(!idn || typeof idn !== "object" || Array.isArray(idn) || typeof idn.token !== "string" || idn.token.length < 1 || idn.token.length > 4096) return no("bad-request");
  let want = null;
  if(req.name !== undefined){
    const v = validateName(req.name);
    if(!v.ok) return no("bad-request", {field: "name", reason: v.reason});
    want = v.name;
  }
  if(typeof deps.identify !== "function") return no("identity");
  return then(deps.identify(idn.token), who => { if(who && typeof who.player === "string") seen.player = who.player;      /* for `me`'s rating */
    if(!who) return no("identity");                 /* forged, expired, unknown */
    if(typeof who !== "object" || typeof who.player !== "string" || !PLAYER_RE.test(who.player)) throw new Error("identify answered something that is not a player");
    if(want == null){ const v = who.name != null ? validateName(who.name) : null; return {ok: true, name: v && v.ok ? v.name : null}; }
    if(typeof deps.rename !== "function") return no("identity");
    return then(deps.rename(who.player, want, nameFold(want)), r => {
      if(r === "ok") return {ok: true, name: want};
      if(r === "taken") return no("name-taken");
      throw new Error("rename answered something that is neither ok nor taken");
    });
  });
}

/* ---- recovery codes (S4.3) ------------------------------------------------------------------------------------ */
const RECOVERY_DAYS = 730;                                /* two years; recovery_mint's own bound is 1..3650 */
const RECOVERY_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; /* 31 characters: no 0 O 1 I L */
const RECOVERY_LEN = 15;                                  /* 15 * log2(31) = 74.3 bits */
const recoveryNormal = raw => typeof raw === "string" ? raw.toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
const recoveryValid = c => c.length === RECOVERY_LEN && Array.from(c).every(ch => RECOVERY_CHARS.indexOf(ch) >= 0);
const recoveryHash = code => SHA.sha256(code);            /* of the NORMALISED code, no salt: the code itself is 74 random bits */
function recoveryDraw(deps){
  const rb = deps.randBytes || (n => { const c = typeof crypto !== "undefined" ? crypto : null;
    if(!c || typeof c.getRandomValues !== "function") throw new Error("no cryptographic randomness for a recovery code");
    return c.getRandomValues(new Uint8Array(n)); });
  let out = "";
  while(out.length < RECOVERY_LEN){
    for(const b of Array.from(rb(32))){ if(b < 248 && out.length < RECOVERY_LEN) out += RECOVERY_CHARS[b % 31]; }   /* 248 = 31*8: no modulo bias */
  }
  return out;
}
const recoveryShow = c => c.match(/.{1,5}/g).join("-");
function recoveryWho(req, deps, f){
  const idn = req.identity;
  if(!idn || typeof idn !== "object" || Array.isArray(idn) || typeof idn.token !== "string" || idn.token.length < 1 || idn.token.length > 4096) return no("bad-request");
  if(typeof deps.identify !== "function") return no("identity");
  return then(deps.identify(idn.token), who => {
    if(!who) return no("identity");
    if(typeof who !== "object" || typeof who.player !== "string" || !PLAYER_RE.test(who.player)) throw new Error("identify answered something that is not a player");
    return f(who, idn.token);
  });
}
function opMintCode(req, deps){
  return recoveryWho(req, deps, who => {
    if(typeof deps.mint !== "function") return no("unavailable");
    const code = recoveryDraw(deps);
    return then(deps.mint(who.player, recoveryHash(code), RECOVERY_DAYS), r => {
      if(r !== "ok") throw new Error("mint answered something that is not ok");
      return {ok: true, code: recoveryShow(code), days: RECOVERY_DAYS};
    });
  });
}
function opRedeemCode(req, deps){
  const code = recoveryNormal(req.code);
  const tables = req.tables === undefined ? [] : req.tables;
  if(!Array.isArray(tables) || tables.length > 6 || !tables.every(t => typeof t === "string" && ID_RE.test(t))) return no("bad-request");
  return recoveryWho(req, deps, (who, token) => {
    if(typeof deps.redeem !== "function") return no("unavailable");
    /* the throwaway player must not be left holding a chair: look at the tables the phone says it has sat at */
    const seated = i => i >= tables.length ? false : then(deps.store.get(tables[i]), got => {
      const owners = got && got.row && Array.isArray(got.row.owners) ? got.row.owners : [];
      return owners.indexOf(who.player) >= 0 ? true : seated(i + 1);
    });
    return then(seated(0), held => {
      if(held) return no("recovery-seated");
      if(!recoveryValid(code)) return no("recovery");          /* malformed = the same answer as wrong */
      return then(deps.redeem(token, recoveryHash(code)), r => {
        if(r == null) return no("identity");
        if(r.status === "ok") { const v = r.name != null ? validateName(r.name) : null; return {ok: true, name: v && v.ok ? v.name : null}; }
        if(r.status === "limited") return no("recovery-limited");
        if(r.status === "refused") return no("recovery");
        throw new Error("redeem answered something that is not ok, refused or limited");
      });
    });
  });
}

/* B4c: THE FIRST KEY OF THE SECOND PIPE (engine/pipe.js). Two friends' phones have one in their link; two strangers have only this function, so the table makes a random
   key and a join's answer hands it to the seat it seats, and to nobody else: it is in no push, no public reader (`pub`, `leanPub`) and no log. It seals the lobby alone:
   from the deal on the two phones use a secret of their own (lobby.js `lineKeys`), which this function cannot make. A table opened before v9.36 has none: the direct line only */
const lineOf = row => row.lean === true && typeof row.line === "string" ? {line: row.line} : {};
/* `who`: {player, name, rating}, or null for a returning phone that brings its key alone */
function joinAs(req, got, deps, who){
  const row = got.row, id = row.id, owners = ownersOf(row), seated = (seat, key, extra) => ({seat, n: 0, ...(extra || {}), ...pub(row), ...lineOf(row), frames: [seatFrame(seat, key)]});
  if(req.key !== undefined){
    /* a returning phone: the key holds the chair (and nothing is written) */
    if((req.seat !== 0 && req.seat !== 1) || !keyEq(req.key, row.hub.keys[req.seat])) return authFail(row, req.seat, req.key);
    /* a token of ANOTHER player does not ride a key that is not theirs (S4.1); no token: the key alone */
    if(who && owners[req.seat] !== who.player) return no("seat-owned");
    return {ok: true, version: got.version, ...seated(req.seat, null, who ? {owned: true} : {})};
  }
  /* AN UNKEYED JOIN carries a CLAIM TOKEN the phone chose (128+ random bits). The seat and the token are saved
     in ONE write, so a phone that never got the answer asks again with the same token and is handed the SAME
     seat and key. (A token is a bearer secret like the key, stored only in the row.) */
  const tok = req.claim, claims = Array.isArray(row.claims) ? row.claims.slice() : [null, null];
  if(tok !== undefined && (typeof tok !== "string" || !CLAIM_RE.test(tok))) return no("bad-request");
  const prior = tok === undefined ? undefined : [0, 1].find(s => claims[s] != null && keyEq(claims[s], tok));
  if(prior !== undefined) return owners[prior] === who.player ? {ok: true, version: got.version, ...seated(prior, row.hub.keys[prior], {owned: true})} : no("seat-owned");
  /* a tournament's table (`cupTools`) knows its two players before they come: nobody else sits down, and the first of a player's phones has no older one to send away */
  const own = owners.indexOf(who.player), mine = own >= 0 && row.hub.keys[own] != null ? own : -1, seat = own >= 0 ? own : row.cup ? undefined : [0, 1].find(s => row.hub.keys[s] == null);
  if(seat === undefined) return no("full");
  /* THE SAME PLAYER, A NEW PHONE: the seat's key is replaced and the old one retired; the old claim token is dropped
     (it would hand the old key back); the old phone is told on its own channel, sealed under the key it holds. */
  const oldKey = row.hub.keys[seat], key = dealKey(deps), put = (l, x) => l.map((y, s) => s === seat ? x : y);
  if(mine >= 0) row.retired = put(retiredOf(row), retiredOf(row)[seat].concat([retireHash(id, seat, oldKey)]).slice(-RETIRED_CAP));
  row.hub = {...row.hub, keys: put(row.hub.keys, key)}; row.claims = put(claims, tok !== undefined ? tok : null);
  row.owners = put(owners, who.player); row.names = put(namesOf(row), who.name); row.ratings = put(ratingsOf(row), who.rating);
  const {frames, ...extra} = seated(seat, key, {owned: true}), notice = [{ch: "judge", taken: true, seat}];
  return save(id, row, got.version, deps, [[], []], frames, extra,
    mine >= 0 ? ver => [[topic(id, seat, oldKey), {ver, frames: notice, mac: SHA.frameMac(oldKey, id, seat, ver, notice)}]] : null);
}

/* ---- {op:"seek", identity:{token}, ranked:true, lean:true, table?, cancel?:true} (S6.1) — FIND A MATCH -------------------------------------------
   A QUEUE OF PLAYERS LOOKING FOR AN OPPONENT (009_seek.sql). The phone asks; the answer is one of
     {ok:true, state:"matched", table}   somebody was waiting: sit down at THEIR table (as the second player)
     {ok:true, state:"waiting", table}   nobody was: this player now waits at `table` (opened here when they had none) — sit down at it and ask
                                         again every SEEK_BEAT ms (the heartbeat, with `table` = that code), or the seek is forgotten after SEEK_TTL
     {ok:true, state:"taken", table}     this player's seek was taken: someone is on their way to `table` — keep waiting there
     cancel:true -> {ok:true, state:"cancelled"|"none"} (the waiting table is closed: nobody was matched to it) or {state:"taken", table} (too late:
                                         go and sit there)
   A signed-in player with a chosen name only (`identity`): the queue is keyed by OUR player id, one seek each. `table` (the heartbeat) is honoured only for a table this player created,
   still open, with no other player in it; any other code is ignored (it never moves a stranger's table into the queue).
   A MATCHED table is checked before it is handed out (it exists, is open, has an empty chair, and its creator is not the
   caller); a stale one is skipped (it stays marked taken and ages out) and the queue is asked again, at most SEEK_TRIES times.
   Tables the caller leaves behind (`drop`: its own waiting table when it is matched elsewhere) are closed here when
   nobody else sits in them; a close that fails is logged and the table ages out like any idle table.
   Refusals: bad-request | identity | ranked-name | unavailable (no queue wired, no ratings, or a page of before v9.91 asking for the table that is gone) | table-cap (opening the waiting
   table met the cap of open tables; `open` names them) | internal. */
const SEEK_TTL = 60, SEEK_BEAT = 20000, SEEK_TRIES = 3;
const seekOpen = (row, player) => !!row && row.closed !== true && row.over !== true && rowOk(row.v) && row.lean === true && row.wireV === W.WIRE_V;
function seekMine(code, who, deps){
  if(code == null) return null;
  return then(deps.store.get(code), got => {
    const row = got && got.row;
    if(row && row.lean === true && row.creator === who.player && leanBegun(row)) return {begun: true};
    if(!seekOpen(row) || row.creator !== who.player) return null;
    const o = ownersOf(row);
    return o.every(x => x == null || x === who.player) ? code : null;
  });
}
/* WHOEVER STOPS A SEARCH TURNS ITS MATCH DOWN (v9.85): a taken seek stayed theirs until it aged out, so a player who looked again within the minute was sent back to the
   table of the opponent who had left, and waited there alone while the queue named another table. A failure here costs that minute and no more */
function seekForget(code, who, deps){
  const soft = e => { try { if(deps.log) deps.log(e); } catch(_){} return null; };
  try { const r = deps.seek({player: who.player, forget: code}); return isP(r) ? r.then(() => null, soft) : null; } catch(e){ return soft(e); }
}
function seekDrop(code, who, deps){
  if(code == null || !ID_RE.test(code)) return null;
  const soft = e => { try { if(deps.log) deps.log(e); } catch(_){} return null; };
  try {
    return then(deps.store.get(code), got => {
      const row = got && got.row;
      if(!seekOpen(row) || row.creator !== who.player || !ownersOf(row).every(x => x == null || x === who.player)) return null;
      row.over = true; row.closed = true;
      const v = save(code, row, got.version, deps, [[], []], []);
      return isP(v) ? v.then(() => null, soft) : null;
    });
  } catch(e){ return soft(e); }
}
/* FIVE SEARCHES WALKED AWAY FROM ARE NOT FIVE GAMES (v9.91): a page that closes leaves its table standing, and the cap then said no to its player for two days.
   One who looks again is at none of them: every table of theirs where no game has begun is closed, whoever else sat down at it. -> how many */
function seekSweep(codes, who, deps){
  const at = (i, n) => i >= codes.length ? n : then(deps.store.get(codes[i]), got => {
    const row = got && got.row;
    if(!seekOpen(row) || row.creator !== who.player || leanBegun(row)) return at(i + 1, n);
    row.over = true; row.closed = true;
    return then(save(codes[i], row, got.version, deps, [[], []], []), a => at(i + 1, n + (a.ok ? 1 : 0)));
  });
  return at(0, 0);
}
function seekGood(code, who, deps){
  return then(deps.store.get(code), got => {
    const row = got && got.row;
    if(!seekOpen(row) || row.creator === who.player) return false;
    const o = ownersOf(row);
    return o.indexOf(who.player) < 0 && o.some(x => x == null);
  });
}
/* {op:"looking"} (S6.1, PUBLIC, never signs anyone in): how many players are in the queue right now — the first screen's "2 players looking".
   -> {ok:true, ranked:n}; `unavailable` when no count is wired. A number only: no names, no tables. */
function opLooking(req, deps){
  if(typeof deps.seekCount !== "function") return no("unavailable");
  return then(deps.seekCount(SEEK_TTL), c => {
    if(!c || !intIn(c.ranked, 0, 1e6)) throw new Error("seek count answered something that is not a count");
    return {ok: true, ranked: c.ranked};
  });
}
/* HOW LONG PLAYERS USUALLY WAIT (011_seek_wait.sql): `deps.seekWait(ranked)` -> {n, typical}; `typical` is the median wait in seconds of the day's completed seeks
   and is null under 5 of them. A waiting seeker's answer carries `typical` (a whole number of seconds) ONLY when the count is real: too little data, a missing
   dependency or a failing statement all answer without it — a number that cannot be trusted is left out, and the seek itself never fails over it. */
const typicalWait = deps => {
  if(typeof deps.seekWait !== "function") return null;
  const ok = v => v && typeof v === "object" && intIn(v.n, 5, 1e9) && intIn(v.typical, 5, 86400) ? v.typical : null;
  try { const r = deps.seekWait(true); return isP(r) ? r.then(ok, () => null) : ok(r); } catch(_){ return null; }
};
/* WHO ELSE IS LOOKING (S6.1, approximate on purpose): a WAITING seeker's answer carries `looking`, one of "none" | "one" | "few" | "many": the other live, untaken
   seeks, never a number, a name or an id. The caller's own seek is in the count (it was just refreshed) and is taken out of it. A missing dependency, a nonsense answer or a
   failing statement leaves the word out: the seek itself never fails over it. */
const lookingBucket = n => n <= 0 ? "none" : n === 1 ? "one" : n <= 4 ? "few" : "many";
const crowdWord = deps => {
  if(typeof deps.seekCount !== "function") return null;
  const ok = c => c && typeof c === "object" && intIn(c.ranked, 0, 1e6) ? lookingBucket(c.ranked - 1) : null;
  try { const r = deps.seekCount(SEEK_TTL); return isP(r) ? r.then(ok, () => null) : ok(r); } catch(_){ return null; }
};
function opSeek(req, deps){
  const w = wanted(req); if(w === "bad-request") return no(w);
  if(req.cancel !== undefined && req.cancel !== true) return no("bad-request");
  if(req.table !== undefined && (typeof req.table !== "string" || !ID_RE.test(req.table))) return no("bad-request");
  return recoveryWho(req, deps, (who, token) => {
    if(typeof deps.seek !== "function") return no("unavailable");
    if(req.cancel === true){
      return then(deps.seek({player: who.player, cancel: true, ttl: SEEK_TTL}), a => {
        if(!a || typeof a !== "object") throw new Error("seek answered nothing");
        if(a.state === "taken" && typeof a.table === "string" && ID_RE.test(a.table)) return then(seekForget(a.table, who, deps), () => ({ok: true, state: "taken", table: a.table}));
        if(a.state === "cancelled") return then(seekDrop(a.table, who, deps), () => ({ok: true, state: "cancelled"}));
        if(a.state === "none") return {ok: true, state: "none"};
        throw new Error("seek cancel answered something that is neither cancelled, taken nor none");
      });
    }
    const bad = w || readyFor(who, deps); if(bad) return no(bad);
    const step = (table, tries, made) => then(deps.seek({player: who.player, ranked: true, lean: true, table, ttl: SEEK_TTL}), a => {
      if(!a || typeof a !== "object" || ["matched", "waiting", "taken", "none"].indexOf(a.state) < 0) throw new Error("seek answered something that is not a seek");
      const dropped = typeof a.drop === "string" ? a.drop : null;
      const fin = ans => then(seekDrop(dropped, who, deps), () => ans);
      if(a.state === "none"){
        if(made) throw new Error("seek forgot the table it was just given");
        /* nobody waiting: open this player's table (counted against the cap like any table they open) and queue it */
        return then(seekDrop(dropped, who, deps), () => then(createAs({identity: req.identity}, newId(deps), false, deps), c => {
          if(!c.ok) return c.refused === "exists" && tries < SEEK_TRIES ? step(null, tries + 1, false)
            : c.refused === "table-cap" && tries < SEEK_TRIES ? then(seekSweep(c.open, who, deps), n => n ? step(null, tries + 1, false) : c) : c;
          return step(c.table, tries, true);
        }));
      }
      if(typeof a.table !== "string" || !ID_RE.test(a.table)) throw new Error("seek answered no table");
      if(a.state === "waiting") return then(typicalWait(deps), t => then(crowdWord(deps), l => fin({ok: true, state: "waiting", table: a.table, beat: SEEK_BEAT, ...(t == null ? {} : {typical: t}), ...(l == null ? {} : {looking: l})})));
      if(a.state === "taken") return fin({ok: true, state: "taken", table: a.table, beat: SEEK_BEAT});
      /* matched: hand it out only if it is still a table the caller can sit at */
      return then(seekGood(a.table, who, deps), good => {
        if(good) return fin({ok: true, state: "matched", table: a.table});
        if(tries >= SEEK_TRIES) return then(seekDrop(dropped, who, deps), () => no("unavailable", {retry: true}));
        return then(seekDrop(dropped, who, deps), () => step(null, tries + 1, false));
      });
    });
    /* A GAME HAS BEGUN AT THAT TABLE: nobody is found another one (v9.91). The queue forgets a match after a minute, and a page of before v9.91 that asks on was given a new table then and let go of its game */
    return then(seekMine(req.table === undefined ? null : req.table, who, deps), mine => mine && mine.begun ? {ok: true, state: "taken", table: req.table, beat: SEEK_BEAT} : step(mine, 1, false));
  });
}

/* ---- {op:"report", report:{...}} (v7.26) — JUDGE!! straight to the judge's inbox -----------------------------------
   The page's JUDGE!! button sends engine/report.js's report here; deps.report (013_reports.sql's report_put) stores ONE row and answers its id,
   which the page shows as the player's reference ("J123"). Nothing is read back: the inbox is the operator's (tools/reports.js), never a player's.
   No sign-in is asked for (a tester who has never sat at a server table can still report). The limits are here AND in the SQL (which is the
   real boundary, since anyone can POST): the whole report at most REPORT_MAX bytes of JSON, the note at most REPORT_NOTE characters, a kind from
   REPORT_KINDS. The SQL also caps the inbox per hour and in total and answers {busy} or {full}; both reach the page as `busy`, which it words
   honestly ("the judge's inbox is full right now") and still offers the file. An error never carries the report's contents out. */
const REPORT_MAX = 200 * 1024, REPORT_NOTE = 2000, REPORT_KINDS = ["rules", "ai", "screen", "other"];
const shortStr = (v, n) => typeof v === "string" ? v.slice(0, n) : null;
function opReport(req, deps){
  if(typeof deps.report !== "function") return no("unavailable");
  const r = req.report;
  if(!r || typeof r !== "object" || Array.isArray(r)) return no("bad-request");
  let size;
  try { size = JSON.stringify(r).length; } catch(_){ return no("bad-request"); }
  if(size > REPORT_MAX) return no("too-big", {max: REPORT_MAX});
  if(r.note != null && (typeof r.note !== "string" || r.note.length > REPORT_NOTE)) return no("bad-request");
  if(r.kind != null && !REPORT_KINDS.includes(r.kind)) return no("bad-request");
  const inv = Array.isArray(r.invariantsNow) ? r.invariantsNow.length : 0;
  const row = {note: r.note || "", kind: r.kind || null, appVer: shortStr(r.appVer, 16), dataVer: shortStr(r.dataVer, 32), source: shortStr(r.source, 16),
    hero: shortStr(r.hero, 24), turn: Number.isInteger(r.turn) && r.turn >= 0 && r.turn < 100000 ? r.turn : null, inv, body: r};
  return then(deps.report(row), a => {
    if(a && Number.isInteger(a.id) && a.id > 0) return {ok: true, ref: "J" + a.id};
    if(a && (a.busy === true || a.full === true)) return no("busy");
    return no("internal");
  });
}

/* ---- {op:"daily", day, key?, r?, turns?} (v9.95) — how everybody did in the Daily Challenge -------------------------------------------
   With a `key`: one phone's first finished game of that day, counted once (017_daily.sql daily_put). Without: the day's facts alone (daily_facts). -> {ok, day, n, won, turns}, where
   `turns` is what a win took on average, null while nobody has won. PUBLIC and nameless: `key` is a number the phone made up for this one day, nobody signs in for it, and a sign-in
   that came along would not be looked at. The phone is believed (nothing is won here, nobody is listed). The database's clock says which days are on.
   Refused: unavailable (no `daily` wired) | bad-request | late (a day that is neither today nor yesterday in New Zealand) | busy. */
const DAY_RE = /^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/, DAILY_KEY = /^[0-9a-f]{32}$/;
const realDay = d => { if(typeof d !== "string" || !DAY_RE.test(d)) return false; const t = Date.parse(d + "T00:00:00Z"); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d; };
function opDaily(req, deps){
  if(typeof deps.daily !== "function") return no("unavailable");
  const put = req.key !== undefined;
  if(!realDay(req.day) || (put && !(typeof req.key === "string" && DAILY_KEY.test(req.key) && ["w", "l", "d"].includes(req.r) && intIn(req.turns, 1, 999)))) return no("bad-request");
  return then(deps.daily(put ? {day: req.day, key: req.key, r: req.r, turns: req.turns} : {day: req.day}), a => {
    if(a && a.late === true) return no("late");
    if(a && a.busy === true) return no("busy");
    if(!a || !intIn(a.n, 0, 1e9) || !intIn(a.won, 0, a.n) || !(a.turns === null ? a.won === 0 : a.won > 0 && intIn(a.turns, 1, 999)) || (put && a.n < 1)) throw new Error("daily answered something that is not a day: " + JSON.stringify(a));
    return {ok: true, day: req.day, n: a.n, won: a.won, turns: a.turns};
  });
}

/* ---- THE TABLE (M13 S5b): the phones play peer to peer; the server keeps the commitments and settles the RECORDS --------------------------
   `create` makes one and `join` seats a player; the game itself never reaches this function.
     {op:"sit", table, seat, key, pk}   B7c: THIS SEAT IS AT THE TABLE, sent once its phone has heard the other one, before either names a hero or bans one. `pk`: the public
         half of its key for this one game, write-once. From the moment both have sat down THE GAME COUNTS: whoever leaves it, or stays silent too long, loses it
     {op:"say", table, seat, key, words?, call?, left?, have?, quit?}   B7c, engine/parley.js: the two lists of signed words this lobby is made of, as far as this phone
         holds them and the server may not. Nobody sends one while the two phones hear each other: it is for a word that does not come. The server puts the
         lists through lobby.js, so it knows whose word is missing, passes on what the other phone has shown, and times the silence on the game's own clock (`court`). Without
         `words` it is a question; `quit` gives the game up at once. -> {court, have: [n, n], ready?, foe?: {from, ws}}; `ready`: both lists make a dealt lobby, and `call` and `claim` are heard
         Refused: unseated | bad-request | gap (+ have) | bad-word (a signature that does not fit, or a word the lobby would not take) | call-early is `early`, as in `call`.
         One place in a seat's list with two words, both signed by it, or a deck or key shown to the other phone that is not the one the server was given: that seat loses.
     {op:"commit", table, seat, key, deckC, pk, heroes, seedC?, words?}   the seat's OWN lobby commitment (lobby.js `deckCommitMsg`; seat 0, the lean host, also the
         seed's `seedC`) and `pk`, the public half of its key for this one game (engine/heads.js: every head it signs is checked with it), sent here BEFORE the foe sees it. Write-once: the same value again is answered as it stands, another value is `committed`.
         `heroes` = both hero keys as this lobby has them: the `words` that come with it must make the same two (a draft's result, B7c; else `heroes`), the second seat must name them too, and every
         record is held to them. The answer carries both seats' commitments so far: a phone checks the foe's lobby message against them, so a seat that shows the server
         one commitment and the foe another is caught before the deal, not after the game.
     {op:"submit", table, seat, key, record}   the seat's RECORD (lobby.js `leanRecord`, with `end`). Capped at RECORD_MAX characters of JSON
         before anything reads it. Both seats in, byte-equal, anchored to the STORED commitments and not drawn for a spot check -> the result is
         the records' own `end` (both players signed the same game; no replay). Otherwise -> net.js `auditRecord` on each distinct record against
         the stored commitments (never the record's own: a record alone can carry a whole forged game, commitments and all): the result is the
         REPLAYED game's, a seat whose record fails is named in `audit.failed`, and when no record replays (or two replay to different ends) there is
         no result (`disputed`: no rating moves). A lone record waits RECORD_WAIT_MS for the other seat; the same seat asking again after that has
         it replayed alone. Elo: deps.record (006 result_record, idempotent on the game id), once.
     {op:"claim", table, seat, key, record, turns?}   A(3), v7.94: THE OTHER PHONE WENT SILENT. `record` is this seat's HALF record (lobby.js
         `leanRecord` with `half`: its log and its OWN deck seed, the foe's still unopened — the foe never revealed, or the link dropped mid-game).
         Its own seed must open its stored commitment. The server never shows a half to anyone. When the other seat has a record or a half of
         its own, each half is FILLED with the other's seed and the two are judged (`verdict` below). A lone half waits the judge's time
         (engine/court.js T.TOTAL; a rope and two candles more unless the other seat has signed that the game is over) from its first ask, and the other seat is told; asked again past it with the other seat still silent, the
         silent seat FORFEITS (how:"forfeit"). A half beside a full record waits RECORD_WAIT_MS for its own seat's full record (a link that dropped and
         came back) before it is settled as it stands.
     {op:"call", table, seat, key}   what the judge's clock says, and what the other phone has shown (a read; `have`: the move this phone is at)
     {op:"call", table, seat, key, at, known, moves, step?, left?, turn?}   B4: THE JUDGE'S CLOCK. This phone's word on where the game stands
         (net.js `stand`), its signatures checked here against the stored keys and nothing replayed. engine/court.js is the rule: when the
         game waits on the other seat its silence is timed from now; a move past that point, or a step the other has not taken, stops one's
         own clock; 2:00 of silence in the whole game loses it (how:"forfeit"), on the next ask by either seat. The other seat is poked
         ({ch:"court"}, no contents) on every word shown, and asks. -> {court:{on, n, left, grace}, foe?, parted?, stands?}
         Refused: uncommitted | bad-request | bad-head (a signature that does not fit) | behind (this seat has signed a later head) |
         off-ruling (not the game the judge ruled on) | call-early (+ left: ms).

   THE VERDICT ON TWO HALVES (docs/MULTIPLAYER.md 2.7). Both are replayed. One that breaks the rules, or a head its owner signed that is not
   the game its owner's log makes, is FALSE: its seat loses. Two true ones: the longer is the game, but a move by the SHORTER phone's own seat
   counts only as far as that phone's signature vouches for it (the half's `proof.head`); where they fork, the seat whose signature vouches
   for the other's log loses, and with no signature the mover's own log stands. A game that is over there has its result. One that is not
   goes on: the server keeps where it `stands`, forgets the halves, and the judge's clock runs again from the next call. A seat may ask
   for this twice a game (`claim-cap`): two replays each is the dearest thing this function does.
   A table where nobody has sat (`sit`) counts for nobody; one where both have is lost by the seat that walks away, however early (CEO, B7c).
   `close` is walking away too (v9.89): `early` while a record waits for the other one.
   OPEN: the spot-check rate (RECORD_SPOT) against the edge CPU limit. */
const RECORD_MAX = 32768, RECORD_WAIT_MS = 2 * 60 * 1000, RECORD_SPOT = 0.1;
const C_RE = /^[0-9a-f]{16,128}$/;
const commitsOf = row => row.commits && typeof row.commits === "object" && Array.isArray(row.commits.deckCs) ? row.commits : {seedC: null, deckCs: [null, null]};
const pksOf = row => Array.isArray(commitsOf(row).pks) ? commitsOf(row).pks : [null, null];      /* B3: each phone's public key for this game (engine/heads.js) */
const recsOf = row => Array.isArray(row.records) ? row.records : [null, null];
const satOf = row => Array.isArray(row.sat) ? row.sat : [false, false];
const wordsOf = row => row.pre && Array.isArray(row.pre.ws) ? row.pre.ws : null;          /* B7c: both have sat, and these are the words the server was shown */
const halvesOf = row => Array.isArray(row.halves) ? row.halves : [null, null];   /* A(3): the claims' half records (`row.claims` is the join's seat tokens) */
/* public by design: the commitments are what the two phones exchange anyway; whether each seat has recorded; how the check went */
const heroesOf = row => Array.isArray(commitsOf(row).heroes) ? commitsOf(row).heroes : [null, null];
const leanPub = row => ({lean: true, commits: {seedC: commitsOf(row).seedC, deckCs: commitsOf(row).deckCs.slice(), pks: pksOf(row).slice(), heroes: heroesOf(row).slice()},
  recorded: recsOf(row).map(r => !!r), claimed: halvesOf(row).map(r => !!r), ...(row.audit ? {audit: {checked: row.audit.checked, failed: row.audit.failed.slice()}} : {}), ...(row.disputed ? {disputed: true} : {})});
function leanSeat(req, got){
  const row = got.row, seat = req.seat;
  if((seat !== 0 && seat !== 1) || !keyEq(req.key, row.hub.keys[seat])) return {bad: authFail(row, seat, req.key)};
  return {row, seat};
}
function opCommit(req, got, deps){
  const z = leanSeat(req, got); if(z.bad) return z.bad;
  const {row, seat} = z;
  if(typeof req.deckC !== "string" || !C_RE.test(req.deckC)) return no("bad-request");
  if(seat === 0 ? (typeof req.seedC !== "string" || !C_RE.test(req.seedC)) : req.seedC !== undefined) return no("bad-request");
  if(typeof req.pk !== "string" || !L.PK_RE.test(req.pk)) return no("bad-request");
  if(!Array.isArray(req.heroes) || req.heroes.length !== 2 || !req.heroes.every(h => typeof h === "string" && /^[a-z0-9_-]{1,64}$/i.test(h))) return no("bad-request");
  const c = commitsOf(row), pks = pksOf(row), same = !c.heroes || JSON.stringify(c.heroes) === JSON.stringify(req.heroes);
  if(!same) return no("heroes");
  if(c.deckCs[seat] === req.deckC && pks[seat] === req.pk && (seat !== 0 || c.seedC === req.seedC)) return {ok: true, version: got.version, ...leanPub(row)};
  if(c.deckCs[seat] != null || (seat === 0 && c.seedC != null) || (pks[seat] != null && pks[seat] !== req.pk)) return no("committed");
  const put = () => {
    row.commits = {heroes: req.heroes.slice(), seedC: seat === 0 ? req.seedC : c.seedC, deckCs: c.deckCs.map((x, s) => s === seat ? req.deckC : x), pks: pks.map((x, s) => s === seat ? req.pk : x)};
    return save(row.id, row, got.version, deps, [[], []], [], leanPub(row));
  };
  if(!satOf(row).some(Boolean)) return put();      /* two programs that never sat down: nothing is judged before their deal */
  if(!wordsOf(row)) return no("unseated");
  if(row.result || row.disputed) return {ok: true, version: got.version, ...pub(row), ...leanPub(row)};
  return then(absorb(row, seat, req.words, deps), a => {
    if(a.refused) return no(a.refused, a.have ? {have: a.have} : {});
    if(a.foul != null) return walkover(row, got, deps, 1 - a.foul, [a.foul]);
    /* the heroes are what the two phones' own signed words say: both named them, or the draft did */
    if(JSON.stringify(a.lob.heroes) !== JSON.stringify(req.heroes) || a.lob.first == null) return no("heroes");
    row.first = a.lob.first;
    return put();
  });
}

/* ---- B7c: before the deal (the header; engine/parley.js) ---- */
function opSit(req, got, deps){
  const z = leanSeat(req, got); if(z.bad) return z.bad;
  const {row, seat} = z, pks = pksOf(row), sat = satOf(row).slice();
  if(typeof req.pk !== "string" || !L.PK_RE.test(req.pk)) return no("bad-request");
  if(sat[seat] && pks[seat] === req.pk) return {ok: true, version: got.version, ...pub(row), ...leanPub(row)};
  if(pks[seat] != null && pks[seat] !== req.pk) return no("committed");
  sat[seat] = true; row.sat = sat;
  row.commits = {...commitsOf(row), heroes: heroesOf(row)[0] == null ? undefined : heroesOf(row).slice(), pks: pks.map((x, s) => s === seat ? req.pk : x)};
  if(sat[0] && sat[1]) row.pre = {ws: [[], []]};
  return save(row.id, row, got.version, deps, poke(1 - seat), [], {...pub(row), ...leanPub(row)});
}
const lobbyOf = (row, ws, deps) => P.joined(ws, {code: row.id, pool: typeof deps.heroes === "function" ? deps.heroes() : deps.heroes});
/* a phone's words put beside what the server holds -> {lob, at, own: did the caller say something new} | {refused, have?} | {foul: seat}. The row is changed only when all of it holds */
function absorb(row, seat, raw, deps){
  const have = wordsOf(row), q = P.readWords(raw), now = have.map(l => l.length);
  if(!q) return {refused: "bad-request"};
  if(q.some((l, s) => l.from > now[s])) return {refused: "gap", have: now};
  const checks = [], two = [];
  q.forEach((l, s) => l.ws.forEach((w, k) => {
    const i = l.from + k, old = have[s][i];
    if(old && P.same(old.m, w.m)) return;
    checks.push([s, i, w]); if(old) two.push(s);
  }));
  return then(checks.length ? Promise.all(checks.map(([s, i, w]) => HD.verify(pksOf(row)[s], P.text(row.id, s, i, w.m), w.g))) : [], oks => {
    if(!oks.every(x => x === true)) return {refused: "bad-word"};
    if(two.length) return {foul: two[0]};
    const ws = have.map((l, s) => l.concat(q[s].ws.slice(Math.max(0, l.length - q[s].from)))), j = lobbyOf(row, ws, deps);
    if(!j.whole || !L.ranksTo(j.lob.rules || sheetOf(row), !!row.cup) || (row.cup && j.lob.heroes.some((h, s) => h != null && h !== row.cup.heroes[s]))) return {refused: "bad-word"};
    /* what the other phone was shown is what the server was given */
    const c = commitsOf(row), odd = [0, 1].find(s => (j.lob.pks[s] != null || j.lob.deckCs[s] != null) && (j.lob.pks[s] !== pksOf(row)[s] || (c.deckCs[s] != null && c.deckCs[s] !== j.lob.deckCs[s])));
    if(odd !== undefined) return {foul: odd};
    if(j.lob.seedC != null && c.seedC != null && j.lob.seedC !== c.seedC) return {foul: 0};
    row.pre = {ws};
    return {lob: j.lob, at: j.at};
  });
}
const sheetOf = row => row.cup ? L.CUP_RULES : L.RANKED_RULES;
const leanBegun = row => bothIn(row) || satOf(row).every(Boolean);
/* a game that is won without its record: the heroes are as far as the words had come */
const NO_HERO = "none";
function walkover(row, got, deps, winner, failed, how){
  const lob = lobbyOf(row, wordsOf(row) || [[], []], deps).lob;
  if(heroesOf(row)[0] == null) row.commits = {...commitsOf(row), heroes: lob.heroes.map((h, s) => h != null ? h : row.cup ? row.cup.heroes[s] : NO_HERO)};
  return leanResult(row.id, row, got, deps, {winner, how: how || "forfeit", turns: how ? Court.turnsSeen(Court.courtOf(row.court)) : 0}, deps.now ? deps.now() : 0, {checked: failed.length > 0, failed}, poke(0, 1));
}
function opSay(req, got, deps){
  const z = leanSeat(req, got); if(z.bad) return z.bad;
  const {row, seat} = z, foe = 1 - seat, now = deps.now ? deps.now() : 0, t = judgeT(deps);
  if(row.result || row.disputed) return {ok: true, version: got.version, ...pub(row), ...leanPub(row)};
  if(!wordsOf(row)) return no("unseated");
  if(req.quit === true) return walkover(row, got, deps, foe, []);
  const c = Court.courtOf(row.court), pre = row.ready !== true, seen = Array.isArray(req.have) && intIn(req.have[foe], 0, P.WORDS_MAX) ? req.have[foe] : 0;
  const say = (cc, extra) => { const ws = wordsOf(row); return {...leanPub(row), court: P.says(cc, now, t), have: ws.map(l => l.length), ...(row.ready === true ? {ready: true} : {}), ...(ws[foe].length > seen ? {foe: {from: seen, ws: ws[foe].slice(seen)}} : {}), ...(extra || {})}; };
  const gone = () => walkover(row, got, deps, 1 - c.on, []);
  if(req.words === undefined) return pre && Court.ranOut(c, now, t) ? gone() : {ok: true, version: got.version, ...say(c)};
  return then(absorb(row, seat, req.words, deps), a => {
    if(a.refused) return no(a.refused, a.have ? {have: a.have} : say(c));
    if(a.foul != null) return walkover(row, got, deps, 1 - a.foul, [a.foul]);
    if(!pre) return {ok: true, version: got.version, ...say(c)};
    /* too late is too late, unless the CALLER itself says the other one spoke */
    if(Court.ranOut(c, now, t) && !(c.on === foe && a.at[foe] > c.n)) return gone();
    if(L.stepOf(a.lob) === "ready" && bothIn(row)){ row.ready = true; row.first = a.lob.first; }
    const r = P.clockWord(row.court, {seat, owes: P.owing(a.lob, commitsOf(row)), at: a.at, call: req.call === true, left: intIn(req.left, 0, 86400) ? req.left : 0}, now, t);
    row.court = row.ready === true ? P.dealtClock(r.court) : r.court;
    return save(row.id, row, got.version, deps, poke(foe), [], say(row.court, r.early ? {early: r.early} : null));
  });
}
/* a record's `end` as a ranked result may hold it (a forfeit never comes in a record) */
const recEnd = e => e && typeof e === "object" && (e.winner === 0 || e.winner === 1 || e.winner === null) && ["life", "concession", "stalemate", "clock"].indexOf(e.how) >= 0 &&
  winnerFits(e.winner, e.how) && intIn(e.turns, 0, 100000) ? {winner: e.winner, how: e.how, turns: e.turns} : null;
/* what the function checks WITHOUT a replay: the record rebuilds a match, its commitments are the stored ones, its build is this table's */
function recordAnchored(rec, row){
  const c = commitsOf(row);
  let spec = null; try { spec = L.recordSpec(rec); } catch(_){ spec = null; }
  return !!spec && rec.seedC === c.seedC && Array.isArray(rec.deckCs) && rec.deckCs[0] === c.deckCs[0] && rec.deckCs[1] === c.deckCs[1] &&
    JSON.stringify(rec.pks) === JSON.stringify(pksOf(row)) && L.ranksTo(rec.rules, !!row.cup) &&
    JSON.stringify(rec.heroes) === JSON.stringify(heroesOf(row)) &&
    (row.first == null || rec.first === row.first) && (row.build == null || rec.build === row.build);
}
/* THE DISPUTE REPLAYER: net.js auditRecord against the stored commitments, over the caller's own deal (deps.deal answers {state}).
   The result is the replayed game's own ending, never the record's `end`. */
function replayRecord(rec, row, deps){
  if(!recordAnchored(rec, row)) return {ok: false, why: "the record does not stand on this table's commitments"};
  const r = N.auditRecord(rec, {L, deal: spec => deps.deal(spec).state, reduce: J.reduce, common: V.common, leanCopy: V.leanCopy, hash: W.hash, commits: commitsOf(row)});
  if(!r.ok) return {ok: false, why: r.why, ...(r.unfinished ? {unfinished: true, trail: r.trail} : {})};
  const o = r.truth && r.truth.over;
  const end = recEnd(o && {winner: o.winner, how: o.how, turns: r.truth.turn});
  if(!end) return {ok: false, why: "the replayed game ends in a way a ranked result cannot record"};
  /* a record that names an end the game did not reach is a false record, even when its log is honest */
  if(rec.end !== undefined && JSON.stringify(recEnd(rec.end)) !== JSON.stringify(end)) return {ok: false, why: "the record's end is not where its game ended"};
  return {ok: true, end, trail: r.trail};
}
function opRecord(req, got, deps){
  const z = leanSeat(req, got); if(z.bad) return z.bad;
  const {row, seat} = z, id = row.id;
  let text = null; try { text = JSON.stringify(req.record); } catch(_){ text = null; }
  if(typeof text !== "string" || text.length > RECORD_MAX) return no("too-big", {max: RECORD_MAX});
  if(row.result || row.disputed) return {ok: true, version: got.version, ...pub(row), ...leanPub(row)};
  if(!bothIn(row)) return no("uncommitted");
  const recs = recsOf(row).slice(), now = deps.now ? deps.now() : 0;
  if(recs[seat] && recs[seat].text !== text) return no("recorded");
  /* B4b: a phone that replayed the game and found it wrong says so. Its record is the same as the other's (both phones wrote down what was played), so
     without this word nine in ten such games would be settled unread */
  if(!recs[seat]) recs[seat] = {text, at: now, ...(req.check === true ? {check: true} : {})};
  row.records = recs;
  return settleLean(id, row, got, deps, seat, now);
}
/* A(3): a half record's seed for ITS OWN seat opens that seat's stored commitment, and its heroes are two names */
function halfOk(rec, row, seat){
  try {
    return !!rec && typeof rec === "object" && Array.isArray(rec.deckRs) && rec.deckRs.length === 2 && typeof rec.deckRs[seat] === "string" &&
      Array.isArray(rec.boards) && rec.boards.length === 2 && Array.isArray(rec.heroes) && rec.heroes.length === 2 &&
      JSON.stringify(rec.heroes) === JSON.stringify(heroesOf(row)) && L.ranksTo(rec.rules, !!row.cup) &&
      L.deckOpens({lean: true, deckCs: commitsOf(row).deckCs, boards: rec.boards}, seat, rec.deckRs[seat]);
  } catch(_){ return false; }
}
function leanClaim(req, got, deps){
  const z = leanSeat(req, got); if(z.bad) return z.bad;
  const {row, seat} = z, id = row.id;
  let text = null; try { text = JSON.stringify(req.record); } catch(_){ text = null; }
  if(typeof text !== "string" || text.length > RECORD_MAX) return no("too-big", {max: RECORD_MAX});
  if(row.result || row.disputed) return {ok: true, version: got.version, ...pub(row), ...leanPub(row)};
  if(!bothIn(row)) return no("claim-idle");
  if(wordsOf(row) && row.ready !== true) return no("not-dealt");      /* a lobby that never came to its deal is `say`'s to judge: a half record would time a phone that has no game yet */
  if(recsOf(row)[seat]) return no("recorded");
  if(!halfOk(req.record, row, seat)) return no("bad-request");
  const cls = halvesOf(row).slice(), now = deps.now ? deps.now() : 0;
  /* a seat that asks for the verdict in the middle of a game (the other has not): twice, no more */
  if(!cls[seat] && !cls[1 - seat] && !recsOf(row)[1 - seat] && req.record.end === undefined){
    const asked = Array.isArray(row.appeals) ? row.appeals.slice() : [0, 0];
    if(asked[seat] >= APPEALS) return no("claim-cap");
    asked[seat]++; row.appeals = asked;
  }
  /* a NEWER half (the link came back, then dropped again) replaces this seat's own, and its wait starts again */
  if(cls[seat] && cls[seat].text === text) return settleLean(id, row, got, deps, seat, now);
  return then(signedOver(req.record, row, seat), over => {
    cls[seat] = {text, at: now, turns: intIn(req.turns, 0, 100000) ? req.turns : 0, over};
    row.halves = cls;
    return settleLean(id, row, got, deps, seat, now);
  });
}
/* has the OTHER seat itself signed that this half's game is over? Without that a lone half is one phone's story, and the other phone may be asleep through its
   foe's turn, owing nothing: it is given a whole rope and both candles more before its silence loses */
function signedOver(rec, row, seat){
  const h = rec.end !== undefined && rec.proof ? Court.headFrom(rec.proof.head) : null;
  if(!h || h.on !== null || !Array.isArray(rec.log) || h.n !== rec.log.length || h.c !== rec.chain) return false;
  return HD.verify(pksOf(row)[1 - seat], HD.text(HD.tagOf({...commitsOf(row), pks: pksOf(row)}), h), h.g);
}
/* what the server can replay for each seat: its own full record, else its half FILLED with the other seat's own seed when the server holds it */
function leanTexts(row){
  const recs = recsOf(row), cls = halvesOf(row);
  const seedOf = s => { const e = recs[s] || cls[s]; if(!e) return null; try { const r = JSON.parse(e.text); return typeof r.deckRs[s] === "string" ? r.deckRs[s] : null; } catch(_){ return null; } };
  return [0, 1].map(s => {
    if(recs[s]) return recs[s].text;
    const other = cls[s] ? seedOf(1 - s) : null;
    if(other == null) return null;
    const r = JSON.parse(cls[s].text); r.deckRs = r.deckRs.slice(); r.deckRs[1 - s] = other;
    return JSON.stringify(r);
  });
}
/* both seats told to look at the table: no contents, so a listener on the channel learns nothing (engine/servertable.js `onPoke`) */
const POKE = {ch: "court"};
const poke = (...seats) => [0, 1].map(s => seats.indexOf(s) >= 0 ? [POKE] : []);
const judgeT = deps => ({...Court.T, ...((deps && deps.judge) || {})});      /* the drills' own numbers */
const bothIn = row => { const c = commitsOf(row); return c.seedC != null && c.deckCs[0] != null && c.deckCs[1] != null; };
const APPEALS = 2;
function settleLean(id, row, got, deps, seat, now){
  const recs = recsOf(row), cls = halvesOf(row), texts = leanTexts(row), mineAt = (recs[seat] || cls[seat]).at;
  const wait = left => save(id, row, got.version, deps, recs[seat] ? poke() : poke(1 - seat), [], {waiting: true, wait: left, ...leanPub(row)});
  if(texts[1 - seat] == null){
    if(recs[seat]){ if(now - mineAt < RECORD_WAIT_MS) return wait(RECORD_WAIT_MS - (now - mineAt)); }
    else {
      const t = judgeT(deps), left = t.TOTAL + (cls[seat].over ? 0 : t.GRACE) - (now - mineAt);
      if(left > 0) return wait(left);
      return leanResult(id, row, got, deps, {winner: seat, how: "forfeit", turns: cls[seat].turns | 0}, now, {checked: false, failed: []}, poke(0, 1));
    }
  }
  /* a half beside a full record: its own seat may still send the whole record (a link that dropped and came back) */
  const halfSeat = [0, 1].find(s => !recs[s] && cls[s] && recs[1 - s]);
  if(halfSeat !== undefined){ const t0 = Math.max(cls[halfSeat].at, recs[1 - halfSeat].at); if(now - t0 < RECORD_WAIT_MS) return wait(RECORD_WAIT_MS - (now - t0)); }
  const mine = JSON.parse(texts[seat]);
  const rate = Number.isFinite(deps.recordSpot) ? deps.recordSpot : RECORD_SPOT;
  const spot = (deps.rand ? deps.rand() : Math.random)() < rate || recs.some(r => !!r && r.check === true);
  const tell = cls[0] || cls[1] ? poke(0, 1) : poke();
  if(texts[1 - seat] != null && texts[1 - seat] === texts[seat] && !spot && recordAnchored(mine, row) && recEnd(mine.end)) return leanResult(id, row, got, deps, recEnd(mine.end), now, {checked: false, failed: []}, tell);
  return then(verdict(id, row, texts, deps), v => {
    if(!v.stands) return leanResult(id, row, got, deps, v.end || null, now, {checked: true, failed: v.failed}, tell);
    row.court = Court.standAt(row.court, v.stands); row.halves = [null, null];
    return save(id, row, got.version, deps, tell, [], {...leanPub(row), ...Court.courtSays(row.court, seat, now, judgeT(deps), 0)});
  });
}
/* THE VERDICT (the header above): -> {end, failed} | {stands: {n, c, on}, failed} | {failed}: no result. Async only when a signature has to say who is right. */
function verdict(id, row, texts, deps){
  const recs = recsOf(row), court = Court.courtOf(row.court), rec = texts.map(t => t == null ? null : JSON.parse(t)), outs = [null, null], why = ["", ""];
  for(const s of [0, 1]) if(texts[s] != null){
    if(s === 1 && texts[0] === texts[1]){ outs[1] = outs[0]; why[1] = why[0]; }
    else { let o; try { o = replayRecord(rec[s], row, deps); } catch(e){ o = {ok: false, why: String(e && e.message || e)}; }
      why[s] = o.why || ""; outs[s] = o.ok || o.unfinished ? o : null; }
  }
  for(const s of [0, 1]) if(outs[s]){
    /* a FULL record that stops early is a liar (both decks are opened only once the game is over); so is a half that names an end its log never reaches */
    if(outs[s].unfinished && (recs[s] || rec[s].end !== undefined)){ outs[s] = null; why[s] = "the record stops before the end it names"; continue; }
    /* …and so is a seat whose own signed head is not the game its own log makes */
    const p = court.posts[s], x = p && outs[s].trail[p.at.n];
    if(p && !recs[s] && (!x || x.c !== p.at.c || x.on !== p.at.on)){ outs[s] = null; why[s] = "its own signed head is not in its log"; }
  }
  const failed = [0, 1].filter(s => texts[s] != null && !outs[s]), good = [0, 1].filter(s => outs[s]);
  if(failed.length) try { if(deps.log) deps.log(new Error("lean record failed its replay on " + id + ": seat " + failed.join(",") + " — " + failed.map(s => why[s]).join("; "))); } catch(_){}
  if(!good.length) return {failed};
  const T = s => outs[s].trail, len = s => T(s).length - 1;
  if(good.length === 1) return outs[good[0]].ok ? {end: outs[good[0]].end, failed} : {end: {winner: good[0], how: "forfeit", turns: court.on === null ? 0 : Court.turnsSeen(court)}, failed};
  /* a full record beside a half that stopped: the seat that stopped had opened its deck, which it does only once the game is over for it */
  for(const s of [0, 1]) if(recs[s] && outs[s].ok && outs[1 - s].unfinished) return {end: outs[s].end, failed};
  const m = Math.min(len(0), len(1)), fork = T(0)[m].c !== T(1)[m].c;
  const long = len(1) > len(0) ? 1 : 0;
  const upTo = (s, from, vouched) => {      /* seat s's log, as far as the other seat's own moves in it are vouched for */
    let n = from; while(n < len(s) && (rec[s].log[n][0] === s || n + 1 <= vouched)) n++;
    return n === len(s) && outs[s].ok ? {end: outs[s].end, failed} : {stands: {n, c: T(s)[n].c, on: T(s)[n].on}, failed};
  };
  if(!fork && len(0) === len(1)) return upTo(long, m, m);
  if(!fork) return then(vouchedTo(row, long, rec[long], T(long), court), v => upTo(long, m, v));
  let at = 1; while(T(0)[at].c === T(1)[at].c) at++;
  return then(vouchedTo(row, 0, rec[0], T(0), court), v0 => then(vouchedTo(row, 1, rec[1], T(1), court), v1 => {
    if(v0 >= at && v1 >= at) return {failed: [0, 1]};
    if(v0 >= at || v1 >= at){ const w = v0 >= at ? 0 : 1; return outs[w].ok ? {end: outs[w].end, failed: [1 - w]} : {end: {winner: w, how: "forfeit", turns: Court.turnsSeen(court)}, failed: [1 - w]}; }
    const mover = T(0)[at - 1].on === 1 ? 1 : 0;
    return upTo(mover, at - 1, 0);
  }));
}
/* how far the OTHER seat's signatures vouch for seat s's log: the newest head of its own, signed with its key, that this log passes through */
function vouchedTo(row, s, rec, trail, court){
  const p = court.posts[s], his = court.posts[1 - s], tag = HD.tagOf({...commitsOf(row), pks: pksOf(row)});
  const hs = [rec.proof && rec.proof.head, p && p.known, his && his.at].map(h => h ? Court.headFrom(h) : null).filter(h => h && trail[h.n] && trail[h.n].c === h.c).sort((a, b) => b.n - a.n);
  const next = i => i >= hs.length ? 0 : then(HD.verify(pksOf(row)[1 - s], HD.text(tag, hs[i]), hs[i].g), ok => ok ? hs[i].n : next(i + 1));
  return next(0);
}
/* {op:"call"}: the header above and engine/court.js. A signature is checked, a clock is read, nothing is replayed. */
function opCall(req, got, deps){
  const z = leanSeat(req, got); if(z.bad) return z.bad;
  const {row, seat} = z, id = row.id, now = deps.now ? deps.now() : 0, t = judgeT(deps), c = Court.courtOf(row.court), foe = 1 - seat;
  if(row.result || row.disputed) return {ok: true, version: got.version, ...pub(row), ...leanPub(row)};
  if(!bothIn(row)) return no("uncommitted");
  if(wordsOf(row) && row.ready !== true) return no("not-dealt");
  const gone = () => leanResult(id, row, got, deps, {winner: 1 - c.on, how: "forfeit", turns: Math.max(Court.turnsSeen(c), intIn(req.turn, 0, 100000) ? req.turn : 0)}, now, {checked: false, failed: []}, poke(0, 1));
  const say = (cc, extra) => ({...leanPub(row), ...Court.courtSays(cc, seat, now, t, intIn(req.have, 0, 20000) ? req.have : 0), ...(extra || {})});
  if(req.at === undefined) return Court.ranOut(c, now, t) ? gone() : {ok: true, version: got.version, ...say(c)};
  const p = Court.wordOf(req);
  if(!p) return no("bad-request");
  const tag = HD.tagOf({...commitsOf(row), pks: pksOf(row)}), pks = pksOf(row), step = p.stepped ? JSON.parse(p.text).step : null;
  const sigs = [[pks[seat], HD.text(tag, p.at), p.at.g], ...(p.known ? [[pks[foe], HD.text(tag, p.known), p.known.g]] : []), ...(step ? [[pks[seat], HD.stepText(tag, p.at, step), step.g]] : [])];
  return then(Promise.all(sigs.map(x => HD.verify(...x))), oks => {
    if(!oks.every(x => x === true)) return no("bad-head");
    /* too late is too late, unless the CALLER itself says the game went on */
    if(Court.ranOut(c, now, t) && !(c.on === foe && p.at.n > c.n)) return gone();
    const r = Court.takeWord(c, seat, p, now, t);
    if(r.refused) return no(r.refused, say(c));
    row.court = r.court;
    return save(id, row, got.version, deps, poke(foe), [], say(r.court, r.early ? {early: r.early} : null));
  });
}
/* the settled game: the result recorded once (Elo), or no result (`disputed`) */
function leanResult(id, row, got, deps, end, now, audit, pushed){
  row.audit = audit; if(row.pre) row.pre = {ws: [[], []]};      /* the words have done their work */
  if(!end){ row.disputed = true; return save(id, row, got.version, deps, pushed, [], {...pub(row), ...leanPub(row)}); }
  if(typeof deps.record !== "function") throw new Error("a ranked table without a way to record its result");
  const owners = ownersOf(row);
  if(typeof owners[0] !== "string" || typeof owners[1] !== "string" || owners[0] === owners[1]) return no("internal");
  const res = {game: gameId(row), table: id, players: owners.slice(), names: namesOf(row).slice(), heroes: heroesOf(row).slice(), winner: end.winner, how: end.how,
    turns: end.turns, build: row.build || null, started: Number.isInteger(row.created) ? row.created : 0, ended: now};
  return then(deps.record(res), rec => {
    if(!rec || !Array.isArray(rec.ratings) || rec.ratings.length !== 2 || !rec.ratings.every(x => x && intIn(x.from, 0, 100000) && intIn(x.to, 0, 100000))) throw new Error("record answered something that is not a result");
    row.result = {winner: end.winner, how: end.how, turns: end.turns, heroes: res.heroes.slice(), change: rec.ratings.map(x => ({from: x.from, to: x.to}))};
    row.over = true;
    return save(id, row, got.version, deps, pushed, [], {...pub(row), ...leanPub(row)});
  });
}

/* ---- WHAT A RANKED TOURNAMENT ASKS OF THE TABLES (v9.94; cuproom.js `hear`) -------------------------------------------------------
   One of its games is a ranked table like any other, made here for two players who are known, under the sheet lobby.js calls CUP_RULES; `row.cup` {id, i, n, heroes} says which game it is and who plays which hero.
     who(req)                the signed-in player with their name and rating, or the refusal
     seat(hex, game, two)    the table of that game -> its code, read off `hex`: a room that is told twice to make it makes one
     stand(code)             {result} | {gone} (no result will come of it) | {begun}
     shut(code)              nobody may sit down there any more -> false: it has begun
     resign(code, seat)      that seat gives its game up */
const cupTools = deps => {
  const sync = f => { try { return Promise.resolve(f()); } catch(e){ return Promise.reject(e); } }, get = code => sync(() => deps.store.get(code)), AGAIN = 6;
  return {newId,
    who: req => sync(() => recoveryWho(req, deps, who => { const bad = readyFor(who, deps); return bad ? no(bad) : then(deps.rating(who.player), rt => ({player: who.player, name: validateName(who.name).name, rating: ratingOf(rt).rating})); })),
    async seat(hex, game, two){
      for(let k = 0; k + 24 <= hex.length; k += 8){
        let id = ""; for(let i = 0; i < 6; i++) id += CODE_CHARS[parseInt(hex.slice(k + i * 4, k + i * 4 + 4), 16) % CODE_CHARS.length];
        const row = {...newRow(id, null, deps), owners: two.map(p => p.player), names: two.map(p => p.name), ratings: two.map(p => p.rating), cup: {id: game.id, i: game.i, n: game.n, heroes: game.heroes.slice()}};
        const p = await deps.store.put(id, row, 0); if(p && p.ok) return id;
        const got = await get(id), c = got && got.row && got.row.cup; if(c && c.id === game.id && c.i === game.i && c.n === game.n) return id;
      }
      throw new Error("no code is free for a tournament's table");
    },
    async stand(code){ const got = await get(code), row = got && got.row; return !row || row.disputed || (row.closed && !row.result) ? {gone: true} : {...(row.result ? {result: row.result} : {}), begun: leanBegun(row)}; },
    async shut(code){
      for(let k = 0; k < AGAIN; k++){ const got = await get(code), row = got && got.row; if(!row || row.closed === true) return true; if(leanBegun(row) || row.result || row.disputed) return false;
        row.over = true; row.closed = true; const a = await save(code, row, got.version, deps, [[], []], []); if(a.ok) return true; }
      throw new Error("a tournament's table could not be shut");
    },
    async resign(code, seat){
      for(let k = 0; k < AGAIN; k++){ const got = await get(code), row = got && got.row; if(!row || row.closed === true || row.result || row.disputed || recsOf(row).some(Boolean)) return;
        const a = await walkover(row, got, deps, 1 - seat, [], bothIn(row) ? "concession" : "forfeit"); if(a.ok) return; if(a.refused !== "conflict") throw new Error("a tournament's table took no resignation: " + a.refused); }
    }};
};

/* ---- the entry ------------------------------------------------------- */
const AT_TABLE = {join, commit: opCommit, sit: opSit, say: opSay, submit: opRecord, call: opCall, claim: leanClaim};
function serve(req, deps){
  if(!req || typeof req !== "object" || !deps || !deps.store) return no("bad-request");
  if(req.op === "create") return create(req, deps);
  if(req.op === "me") return me(req, deps);
  if(req.op === "ladder") return opLadder(req, deps);
  if(req.op === "close") return opCloseTable(req, deps);
  if(req.op === "seek") return opSeek(req, deps);
  if(req.op === "looking") return opLooking(req, deps);
  if(req.op === "recovery-mint") return opMintCode(req, deps);
  if(req.op === "recovery-redeem") return opRedeemCode(req, deps);
  if(req.op === "report") return opReport(req, deps);
  if(req.op === "daily") return opDaily(req, deps);
  if(req.op === "cup") return Rooms.handle(req, deps, cupTools(deps));      /* a tournament between people: a file of its own (cuproom.js) */
  const fn = typeof req.op === "string" && Object.prototype.hasOwnProperty.call(AT_TABLE, req.op) ? AT_TABLE[req.op] : null;
  if(!fn || typeof req.table !== "string" || !ID_RE.test(req.table)) return no("bad-request");
  return then(deps.store.get(req.table), got => {
    if(!got || !got.row || got.row.closed === true) return no("no-table");       /* a closed table (S4.4) is gone for both seats */
    if(!rowOk(got.row.v) || got.row.wireV !== W.WIRE_V) return no("wire");
    return got.row.lean === true ? fn(req, got, deps) : no("no-table");
  });
}
/* a failure inside is logged for the operator and answered as a bare
   "internal": an error message must never carry a hidden card out */
const failed = (deps, e) => { try { if(deps && deps.log) deps.log(e); } catch(_){} return no("internal"); };
function handle(req, deps){
  return new Promise(res => {
    let v; try { v = serve(req, deps); } catch(e){ return res(failed(deps, e)); }
    if(isP(v)) v.then(res, e => res(failed(deps, e))); else res(v);
  });
}
/* the same body for synchronous deps (the drills' fakes): returns the response */
function handleNow(req, deps){
  let v; try { v = serve(req, deps); } catch(e){ return failed(deps, e); }
  if(isP(v)) throw new Error("server: handleNow needs synchronous deps");
  return v;
}

return {handle, handleNow, topic, JUDGE_MS: Court.T.TOTAL, RECORD_MAX, RECORD_WAIT_MS, RECORD_SPOT, REPORT_MAX, REPORT_NOTE, REPORT_KINDS, SEEK_TTL, SEEK_BEAT, OPEN_CAP, LADDER_FLOOR, LADDER_CAP, LADDER_RECENT, ROW_V, validateName, nameFold, recoveryNormal, recoveryHash, RECOVERY_DAYS, RECOVERY_CHARS, RECOVERY_LEN};
});
