#!/usr/bin/env node
/* ============================================================
   tools/supabase-rehearse.js — THE REAL FUNCTION, UNDER DENO, AGAINST LOCAL STAND-INS (SERVER S3; the table people play at since v9.91)

   The closest offline rehearsal of the deploy. It
     1. cuts the bundle (tools/supabase-bundle.js),
     2. starts tools/supabase-stub.js (the REST calls the function makes: PostgREST, the HTTP Broadcast endpoint, sign-in) on a local port,
     3. runs the GENERATED entry — table.single.ts and then the folder variant — with a Deno binary, pointed at the stub
        through SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY, exactly as the platform would,
     4. THE GAME   two of the page's own surfaces (ui/session.js, how "lean-join") look for an opponent, sit down and play a whole ranked game: every word to the
                   server goes through engine/servertable.js's own `post` (real fetch, real HTTP, the publishable-key `apikey` header, path /functions/v1/table),
                   the moves cross a pretend PeerJS. The game is recorded once, both ratings move, and no secret is in any answer or push;
     5. THE DOOR   the refusals, names, the cap, one player's two phones, a recovery code;
     6. THE JUDGE  signatures, the clock, a claim replayed in this runtime, the lobby's signed words;
     7. THE LADDER the public list, the queue, a tournament's room, JUDGE!!, seasons (the very checks tools/livecheck.js runs on live: one copy).
   DENO=<path to deno> node tools/supabase-rehearse.js [--variant single|folder] [--hero a,b]   (npm install --prefix <scratch> deno)
   Needs no account, no key, no network beyond 127.0.0.1. Exits non-zero on any failure. NOT part of `npm test`. */
"use strict";
const path = require("path");
const net = require("net");
const {spawn, execSync, spawnSync} = require("child_process");
const {makeStub} = require("./supabase-stub.js");
const B = require("./supabase-bundle.js");
const ST = require("../engine/servertable.js");
const SHA = require("../engine/sha256.js");
const ROOT = path.join(__dirname, "..");
const OUT = path.join(require("os").tmpdir(), "dawnblade-rehearse-" + process.pid);

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const denoBin = () => { if(process.env.DENO) return process.env.DENO; try { return execSync("command -v deno", {encoding: "utf8"}).trim() || null; } catch(_){ return null; } };
const freePort = () => new Promise(res => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => res(p)); }); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const HEROES = (arg("--hero", "") || "iyslander,viserai").split(",");
let failed = 0;
const row = (ok, name, detail) => { if(!ok) failed++; console.log((ok ? "PASS  " : "FAIL  ") + name + (detail ? "  " + detail : "")); };
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const errLines = log => log.join("").split("\n").filter(l => /error|exception|panick/i.test(l));

async function rehearse(label, entry, deno){
  const stub = makeStub({key: "rehearsal-service-key"});
  const {port: stubPort} = await stub.listen(0);
  const port = await freePort();
  const log = [];
  const child = spawn(deno, ["run", "--allow-net", "--allow-env", "--no-check", entry], {
    env: {...process.env, SUPABASE_URL: "http://127.0.0.1:" + stubPort, SUPABASE_SERVICE_ROLE_KEY: "rehearsal-service-key", DENO_SERVE_ADDRESS: "tcp:127.0.0.1:" + port},
    stdio: ["ignore", "pipe", "pipe"]});
  child.stdout.on("data", d => log.push(String(d))); child.stderr.on("data", d => log.push(String(d)));
  const base = "http://127.0.0.1:" + port;
  try {
    /* ---- cold start: the first request builds the card database ---- */
    let health = null; const t0 = Date.now();
    for(let i = 0; i < 100 && !health; i++){ try { const r = await fetch(base + "/"); if(r.ok) health = await r.json(); } catch(_){ await wait(150); } }
    row(!!health && health.service === "dawnblade-table", label + ": the entry serves (health line)", health ? health.build + ", first answer after " + (Date.now() - t0) + " ms (process start + card database)" : log.join("").slice(0, 300));
    if(!health) return;
    row(health.build === B.cut().build, label + ": its build id is the page's (DawnLobby.buildId of this tree's APP_VER / DATA_VER)", health.build);
    await gamePhase(label, base, stub, log, health.build);
    await doorPhase(label, base, stub, log);
    await ladderPhase(label, base, stub, log);
    await judgePhase(label, base, stub, log, health.build);
    await rcupPhase(label, base, stub, log);
  } finally { child.kill(); await stub.close(); }
}

/* THE GAME: the whole road a player walks, with the function for a server. `stub.subscribe` stands in for Realtime's fan-out (the real service re-encodes a
   broadcast with its object keys sorted, observed live; so does this). */
async function gamePhase(label, base, stub, log, build){
  const TP = require("../test/helpers/twophones.js"), T = require("../test/helpers/dealer.js"), SP = require("../engine/sparring.js");
  const real = ST.supabaseTransport({url: base, key: "sb_publishable_rehearsal", fn: "table", fetch: (u, i) => fetch(u, i)});
  const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v;
  const subs = new Map(), heard = [], said = [], timings = [];
  const off = stub.subscribe((topic, event, payload) => { const text = JSON.stringify(sorted(payload)); for(const f of [...(subs.get(topic) || [])]) setImmediate(() => f(JSON.parse(text))); });
  const transport = name => ({
    /* the server draws one record in ten for a replay; here every one is, or a replay that fails shows once in ten rehearsals (v9.91) */
    async post(q){ if(q.op === "submit" && q.record) q = {...q, check: true}; const t = Date.now(), a = await real.post(q); timings.push(Date.now() - t); said.push({name, q}); heard.push({name, op: q.op, a}); return JSON.parse(JSON.stringify(a)); },
    subscribe(topic, fn, onState){ if(!subs.has(topic)) subs.set(topic, new Set()); subs.get(topic).add(fn); if(onState) Promise.resolve().then(() => onState("joined")); return () => subs.get(topic).delete(fn); }});
  const SUBS = ["sub-game-aaaa-1111", "sub-game-bbbb-2222"], toks = SUBS.map(x => stub.issueUser(x)), names = ["Rank Ann", "Rank Bob"], id = toks.map(t => ({token: async () => t})), wire = ["ann", "bob"].map(transport);
  const o = i => ({transport: wire[i], identity: id[i]});
  const fresh = await ST.whoAmI(o(0)), early = await ST.seek(o(0)).then(() => "seated", e => e.why);
  row(fresh.rating === 1200 && fresh.games === 0 && early === "ranked-name", label + ": game: a new player reads 1200 and no games, and cannot look before they have a name", JSON.stringify([fresh.rating, early]));
  for(const i of [0, 1]) await ST.setName(o(i), names[i]);
  const a = await ST.seek(o(0)), b = await ST.seek(o(1)), taken = await ST.seek({...o(0), table: a.table});
  row(a.state === "waiting" && b.state === "matched" && b.table === a.table && taken.state === "taken" && taken.table === a.table, label + ": game: the first looks, the second is sent to their table, the first hears it", JSON.stringify([a, b.state, taken.state]));
  const Peer = TP.fakePeerLib(), env = {...TP.env, DawnHeads: require("../engine/heads.js"), DawnParley: require("../engine/parley.js"), DawnUIParley: require("../ui/parley.js"), DawnUISettle: require("../ui/settle.js"), DawnHouse: require("../engine/house.js")};
  const mk = (i, pick) => TP.S.openNetworked({how: "lean-join", code: a.table, hero: HEROES[i], build, transport: wire[i], identity: id[i], Peer, rand: T.seeded("rehearse|" + label + i), throwPick: () => pick, dialMs: 5}, env);
  const A = mk(0, "rock"); await A.start(); const Bp = mk(1, "scissors"); await Bp.start(); const ph = [A, Bp];
  try {
    for(let i = 0; i < 1500 && !ph.every(x => x.state() && x.phase() === "playing"); i++) await wait(10);
    const r0 = stub.row(a.table);
    row(ph.every(x => x.phase() === "playing") && !!r0.commits && JSON.stringify(r0.commits.deckCs) === JSON.stringify(A.lobby().deckCs), label + ": game: both sit, name a hero, throw and are dealt; the function holds both commitments", ph.map(x => x.phase()).join("/"));
    const pinned = said.length; let n = 0; const tg = Date.now();
    for(let i = 0; i < 4000 && !ph.every(x => x.state() && x.state().over); i++){
      for(let k = 0; k < 400 && !(A.session().seq() === Bp.session().seq() && !A.session().pending() && !Bp.session().pending()); k++) await wait(1);
      let moved = false; for(const x of ph){ const st = x.state(); if(!st || st.over) continue; const m = SP.act(st, x.seat, {search: false}); if(m && x.submit(m) == null){ moved = true; n++; break; } }
      if(!moved) await wait(5);
    }
    const quiet = said.slice(pinned).map(x => x.q.op).filter(op => op !== "submit");
    for(let i = 0; i < 1000 && !ph.every(x => x.channel().rank().result); i++) await wait(10);
    const res = ph.map(x => x.channel().rank().result), over = A.state().over;
    row(!!over && res.every(r => r && r.winner === over.winner && r.change), label + ": game: played to its end, and both end screens read the function's result", n + " moves, " + ((Date.now() - tg) / 1000).toFixed(1) + " s, asked in between: " + (quiet.join() || "nothing"));
    const rt = [...stub.players.keys()].map(p => stub.ratings.get(p)).filter(Boolean);
    row(stub.results.size === 1 && (stub.stats.records || 0) === 1 && rt.map(x => x.rating).sort().join() === "1184,1216" && rt.every(x => x.games === 1), label + ": game: recorded once, and both ratings moved (1216 / 1184)", JSON.stringify(rt.map(x => x.rating)));
    for(const i of [0, 1]) await ST.reclaim({...o(i), code: a.table, keep: {get: () => null, set(){}}}).catch(() => {});
    row(stub.results.size === 1 && (stub.stats.records || 0) === 1, label + ": game: coming back after it records nothing again");
    const bad = heard.filter(x => x.a.ok !== true && !["conflict", "ranked-name", "no-table", "auth"].includes(x.a.refused)); row(bad.length === 0, label + ": game: nothing was refused but version races", JSON.stringify([...new Set(bad.map(x => x.op + ":" + x.a.refused))]));
    const rowv = stub.row(a.table), tops = [0, 1].map(s => SHA.seatTopic(a.table, s, rowv.hub.keys[s])), bc = stub.broadcasts.filter(x => x.topic.startsWith("table:" + a.table));
    row(bc.length > 0 && bc.every(x => x.event === "frame" && x.private === false && /^table:[A-Z0-9]{6}:[0-9a-f]+$/.test(x.topic)) && bc.some(x => tops.includes(x.topic)), label + ": game: every push is a public 'frame' event on a topic made of a seat's key", bc.length + " pushes");
    row(bc.filter(x => tops.includes(x.topic)).every(x => x.payload.mac === SHA.frameMac(rowv.hub.keys[tops.indexOf(x.topic)], a.table, tops.indexOf(x.topic), x.payload.ver, x.payload.frames)), label + ": game: each is sealed under that seat's own key (after the HTTP + JSON round trips)");
    const out = JSON.stringify(bc), hay = JSON.stringify(heard.map(x => x.a)) + out, secrets = [...SUBS, ...toks, ...stub.players.keys()];
    row(secrets.every(x => !hay.includes(x)) && rowv.hub.keys.every(k => !out.includes(k)), label + ": game: no token, provider user id or player id in any answer or push, and no seat's key in a push");
    row(stub.stats.bad.length === 0, label + ": game: the stub saw no malformed call", stub.stats.bad.slice(0, 3).join("; "));
    row(errLines(log).length === 0, label + ": game: the function logged no error", errLines(log).slice(0, 2).join(" | "));
    console.log("      " + label + " numbers: median request " + median(timings) + " ms (HTTP + function + stub), " + timings.length + " requests in a whole game, largest stored row " + stub.stats.largestPut.toLocaleString("en-US") + " bytes");
  } finally { off(); ph.forEach(x => x.dispose()); }
}

/* THE DOOR: who may open a table and sit at one, in plain fetches of the page's own request shape (the stub stands in for /auth/v1/user and the SQL of 002-007) */
async function doorPhase(label, base, stub, log){
  const post = async body => { const r = await fetch(base + "/functions/v1/table", {method: "POST", headers: {apikey: "sb_publishable_rehearsal", "content-type": "application/json"}, body: JSON.stringify(body)}); const text = await r.text(); return {text, ...JSON.parse(text)}; };
  const texts = [], go = async b => { const r = await post(b); texts.push(r.text); return r; }, keyOf = r => ((r.frames || []).find(f => f.ch === "judge" && f.key) || {}).key, LEAN = {ranked: true, lean: true};
  const subs = [], sign = (s, name) => { const sub = "sub-door-" + s + "-1111", tok = stub.issueUser(sub); subs.push(sub, tok); return (name ? go({op: "me", identity: {token: tok}, name}) : Promise.resolve()).then(() => tok); };
  const A = await sign("aaaa", "Door Ann"), Bb = await sign("bbbb", "Door Bob"), C = await sign("cccc", "Door Cee"), N = await sign("nnnn"), make = tok => go({op: "create", ...(tok ? {identity: {token: tok}} : {}), ...LEAN});
  const clash = await go({op: "me", identity: {token: N}, name: "door ann"}); row(clash.refused === "name-taken", label + ": door: a name is one player's, however it is written", clash.refused);
  const n0 = stub.rows.size, no = [await make(null), await make(N), await go({op: "create", identity: {token: A}, ranked: "yes"}), await go({op: "create"}), await go({op: "create", identity: {token: A}, ranked: true})];
  row(no.map(r => r.refused).join() === "ranked-signin,ranked-name,bad-request,unavailable,unavailable" && stub.rows.size === n0, label + ": door: no sign-in, no name, a bent flag and the kind of table that is gone are refused, nothing written", no.map(r => r.refused).join());
  const code = (await make(A)).table, sit = (tok, x) => go({op: "join", table: code, ...(tok ? {identity: {token: tok}} : {}), ...x}), a = await sit(A), kA = keyOf(a);
  row(a.ok && !!kA && a.ranked === true, label + ": door: a named player opens a table and sits at it", "seat " + a.seat);
  const before = JSON.stringify([stub.version(code), stub.row(code)]), bad = [await sit(null), await sit(N), await sit("stub.jwt.forged")];
  row(bad.map(r => r.refused).join() === "ranked-signin,ranked-name,identity" && before === JSON.stringify([stub.version(code), stub.row(code)]), label + ": door: nobody, a nameless player and a forged token are refused their own word, nothing written", bad.map(r => r.refused).join());
  const b = await sit(Bb), third = await sit(C); row(b.ok && b.seat === 1 - a.seat && third.refused === "full", label + ": door: the other chair goes to the second player, and a third is told it is full");
  const re = await sit(A), kA2 = keyOf(re), old = await go({op: "call", table: code, seat: a.seat, key: kA});
  row(re.ok && re.seat === a.seat && !!kA2 && kA2 !== kA && old.refused === "auth" && old.taken === true && JSON.stringify(stub.row(code)).indexOf(kA) < 0, label + ": door: another phone of the same player takes the chair with a fresh key; the old one is told", JSON.stringify([old.refused, old.taken]));
  const cast = stub.broadcasts.filter(x => x.topic === SHA.seatTopic(code, a.seat, kA) && (x.payload.frames || []).some(f => f.taken));
  row(cast.length === 1 && cast[0].payload.mac === SHA.frameMac(kA, code, a.seat, cast[0].payload.ver, cast[0].payload.frames), label + ": door: and hears it at once, sealed under the key it still holds");
  /* a recovery code, minted by one player and redeemed on a brand-new phone */
  const R0 = await sign("rrrr", "Door Throwaway"), players = stub.players.size, minted = await post({op: "recovery-mint", identity: {token: C}}), plain = String(minted.code || "").replace(/-/g, "");
  row(minted.ok && /^[A-HJ-KM-NP-Z2-9]{5}(-[A-HJ-KM-NP-Z2-9]{5}){2}$/.test(minted.code) && minted.days === 730 && stub.recovery.size === 1 && !stub.recovery.has(plain), label + ": recovery: a mint answers the code once, and the database holds only a hash");
  const wrong = await go({op: "recovery-redeem", identity: {token: R0}, code: "ABCDE-FGHJK-MNPQR"}), back = await go({op: "recovery-redeem", identity: {token: R0}, code: plain.toLowerCase().replace(/(.{4})/g, "$1 ")}), twice = await go({op: "recovery-redeem", identity: {token: stub.issueUser("sub-door-zzzz-1111")}, code: minted.code});
  row(wrong.refused === "recovery" && back.ok && back.name === "Door Cee" && stub.players.size === players && twice.text === wrong.text, label + ": recovery: a wrong code moves nothing; the right one makes the phone that player and its throwaway goes; a spent one answers as a wrong one", JSON.stringify([wrong.refused, back.name, twice.refused, stub.players.size - players]));
  const m2 = await post({op: "recovery-mint", identity: {token: C}}), m3 = await post({op: "recovery-mint", identity: {token: C}}), stale = await go({op: "recovery-redeem", identity: {token: stub.issueUser("sub-door-yyyy-1111")}, code: m2.code});
  row(m2.ok && m3.ok && stale.refused === "recovery" && [...stub.recovery.values()].filter(e => !e.used).length === 1, label + ": recovery: a new code ends the one before it");
  const held = await go({op: "recovery-redeem", identity: {token: Bb}, code: m3.code, tables: [code]}); row(held.refused === "recovery-seated", label + ": recovery: not on a phone whose player holds a chair", held.refused);
  /* at most five open tables each (005_table_cap.sql) */
  const K = await sign("kkkk", "Door Kay"), L = await sign("llll", "Door Ell"), five = []; for(let i = 0; i < 5; i++) five.push(await make(K));
  const nK = stub.rows.size, six = await make(K); row(five.every(r => r.ok) && six.refused === "table-cap" && six.cap === 5 && JSON.stringify(six.open) === JSON.stringify(five.map(r => r.table)) && stub.rows.size === nK && (await make(L)).ok, label + ": cap: five open tables, the sixth refused with the five named, and nobody else is held to it");
  const close = (tok, t) => go({op: "close", table: t, identity: {token: tok}}), cl = [await close(L, five[0].table), await close("stub.jwt.forged", five[0].table), await close(K, five[0].table)];
  row(cl[0].refused === "not-creator" && cl[1].refused === "identity" && cl[2].ok && stub.row(five[0].table).closed === true && (await go({op: "join", table: five[0].table, identity: {token: L}})).refused === "no-table" && (await make(K)).ok && (await make(K)).refused === "table-cap", label + ": cap: only its opener puts a table away; then it is gone, and one more may be opened", cl.map(r => r.refused || "ok").join());
  const M = await sign("mmmm", "Door Emm"); for(let i = 0; i < 4; i++) await make(M); const race = await Promise.all(Array.from({length: 6}, () => make(M)));
  row(race.filter(r => r.ok).length === 1 && race.filter(r => r.refused === "table-cap").length === 5, label + ": cap: six at once with four open make exactly one", race.map(r => r.refused || "ok").join());
  const errs = errLines(log).length; stub.authDown(true); const down = await sit(Bb); stub.authDown(false); await wait(100); const after = errLines(log);
  row(down.refused === "internal" && down.text.indexOf("auth is down") < 0 && after.length > errs && after.every(l => subs.every(x => l.indexOf(x) < 0)), label + ": door: a sign-in service that is down is 'internal', written down for the operator without a token", down.refused);
  const hay = texts.join("\n") + JSON.stringify(stub.broadcasts); row([...subs, ...stub.players.keys(), ...stub.recovery.keys(), minted.code, plain, m2.code, m3.code].every(x => hay.indexOf(x) < 0), label + ": door: no token, id, code or hash in any answer or push");
  row(stub.stats.bad.length === 0, label + ": door: the stub saw no malformed call", stub.stats.bad.slice(0, 3).join("; ")); stub.recovery.clear();
}

/* B4: the judge's clock of a LEAN ranked table (server/referee.js opCall, engine/court.js, engine/heads.js): two phones' real signatures, checked by the Deno runtime's own
   WebCrypto; a word that does not fit refused; a silence aged in the stub's store; the verdict on two halves. The phones are the drills' (test/helpers/leanreturn.js). */
async function judgePhase(label, base, stub, log, build){
  const H = require("../engine/heads.js"), L = require("../engine/lobby.js"), {table} = require("../test/helpers/leanreturn.js"), J = require("../engine/judge.js");
  const go = async b => (await fetch(base + "/functions/v1/table", {method: "POST", headers: {apikey: "sb_publishable_rehearsal", "content-type": "application/json"}, body: JSON.stringify(b)})).json();
  const toks = ["sub-jd-aaaa-1111", "sub-jd-bbbb-2222"].map(x => stub.issueUser(x)), k = [await H.mint(), await H.mint()], errs = log.length;
  for(const i of [0, 1]) await go({op: "me", identity: {token: toks[i]}, name: "Judge " + "AB"[i]});
  Object.assign(require("../test/helpers/leanplay.js"), {ASK: true, CTR0: 0});   /* dealt as the function deals: the same questions */
  const sit = async () => {
    const T = table(["enigma", "azalea"], {rules: L.RANKED_RULES, pks: k.map(x => x.pk), heads: (lob, s) => H.of(lob, s, k[s])}), keys = [], at = (await go({op: "create", identity: {token: toks[0]}, ranked: true, lean: true})).table;
    for(const tok of toks){ const a = await go({op: "join", table: at, identity: {token: tok}}); keys[a.seat] = a.frames.find(f => f.ch === "judge" && f.key).key; }
    for(const seat of [0, 1]) await go({op: "commit", table: at, seat, key: keys[seat], heroes: T.lob.heroes, deckC: T.lob.deckCs[seat], pk: T.lob.pks[seat], ...(seat ? {} : {seedC: T.lob.seedC})});
    for(let i = 0; i < 30; i++){ T.step(); T.pump(-1); await new Promise(r => setTimeout(r, 2)); T.pump(-1); }
    const foe = J.waitingOn(T.truth()), me = 1 - foe, req = async (seat, x) => go({op: "call", table: at, seat, key: keys[seat], ...JSON.parse(JSON.stringify(await T.ss[seat].stand())), ...x});
    return {T, keys, at, foe, me, req};
  };
  const a = await sit(), st = await a.T.ss[a.me].stand();
  const bad = await a.req(a.me, {at: {...st.at, on: a.me}, call: true}), called = await a.req(a.me, {call: true});
  row(bad.refused === "bad-head" && called.ok === true && called.court && called.court.on === a.foe && called.court.left === 120000, label + ": judge: a real signature passes in this runtime, a bent head does not, and the silence is timed", JSON.stringify([bad.refused, called.refused, called.court]));
  row(stub.broadcasts.some(b => b.topic.startsWith("table:" + a.at) && JSON.stringify(b).indexOf('"court"') >= 0), label + ": judge: the silent phone is told to look");
  const e = stub.rows.get(a.at), r = JSON.parse(e.json); r.court.at -= 121000; e.json = JSON.stringify(r);
  const lost = await go({op: "call", table: a.at, seat: a.me, key: a.keys[a.me]});
  row(lost.ok === true && lost.result && lost.result.how === "forfeit" && lost.result.winner === a.me, label + ": judge: two minutes of silence lose the game, recorded once", JSON.stringify([lost.refused, lost.result]));
  const b = await sit(), t0 = Date.now(), half = s => { const x = b.T.ss[s]; return go({op: "claim", table: b.at, seat: s, key: b.keys[s], record: {...L.leanRecord({...b.T.lob, builds: [build, build], deckRs: [null, null]}, x.log(), {half: s, deckSeed: b.T.deckSeeds[s], proof: x.proof()})}}); };
  await half(0); const v = await half(1);
  row(v.ok === true && !!v.stands && v.stands.n === b.T.ss[0].seq() && v.stands.on === b.foe && !v.result, label + ": judge: two halves are replayed here in " + (Date.now() - t0) + " ms, and a game in the middle has no result", JSON.stringify([v.refused, v.stands, v.disputed, v.audit]));
  /* B7c: before the deal. Two hellos signed word by word, a bent one refused, two minutes of silence at the throw, and the way out */
  const PL = require("../engine/parley.js"), signs = k.map(x => H.signer(x.jwk));
  const early = async () => { const at = (await go({op: "create", identity: {token: toks[0]}, ranked: true, lean: true})).table, keys = [];
    for(const tok of toks){ const a = await go({op: "join", table: at, identity: {token: tok}}); keys[a.seat] = a.frames.find(f => f.ch === "judge" && f.key).key; }
    const hi = [0, 1].map(i => L.hello(i, build, true, L.RANKED_RULES)), words = [0, 1].map(async i => ({from: 0, ws: [{m: hi[i], g: await signs[i](PL.text(at, i, 0, hi[i]))}]}));
    const w = await Promise.all(words), say = (i, x) => go({op: "say", table: at, seat: i, key: keys[i], words: w, have: [1, 1], ...x}), sat = [];
    for(const i of [0, 1]) sat.push(await go({op: "sit", table: at, seat: i, key: keys[i], pk: k[i].pk}));
    return {at, w, say, sat}; };
  const c = await early(), bent = JSON.parse(JSON.stringify(c.w)); bent[1].ws[0].m.build = "another"; const lie = await c.say(0, {words: bent}), told = await c.say(0, {});
  row(c.sat.every(x => x.ok) && !lie.ok && told.ok && !told.result, label + ": parley: both sit, a signed word is heard, a bent one is refused", JSON.stringify([c.sat.map(x => x.refused), lie.refused, told.refused]));
  const gone = await c.say(1, {quit: true});
  row(gone.ok && gone.result && gone.result.how === "forfeit" && gone.result.winner === 0 && gone.result.turns === 0, label + ": parley: getting up before the first card loses the game, recorded once", JSON.stringify([gone.refused, gone.result]));
  row(log.slice(errs).filter(x => /error/i.test(String(x))).length === 0, label + ": judge: the function logged no error", log.slice(errs, errs + 2).join(" ").slice(0, 200));
}

/* v9.94: THE RANKED TOURNAMENT (server/cuproom.js "THE RANKED ONE") through the real function: four signed-in players, the wait aged in the stub's store, the draft word by word, and a game of it at a table the function
   makes by itself. What the rules are is test/cuprank.test.js's; here it is this runtime, its WebCrypto and a store reached over HTTP. */
async function rcupPhase(label, base, stub, log){
  const H = require("../engine/heads.js"), C = require("../engine/cup.js"), ROOM = require("../server/cuproom.js"), errs = log.length, R = (ok, m, more) => row(ok, label + ": ranked tournament: " + m, more);
  const go = async b => (await fetch(base + "/functions/v1/table", {method: "POST", headers: {apikey: "sb_publishable_rehearsal", "content-type": "application/json"}, body: JSON.stringify(b)})).json(), cup = q => go({op: "cup", v: 1, ...q});
  const P = []; for(const i of [0, 1, 2, 3]){ const tok = stub.issueUser("sub-rcup-" + i); await go({op: "me", identity: {token: tok}, name: "Cup " + "ABCD"[i]}); P.push({tok, claim: "rehearse-claim-00" + i}); }
  for(const p of P) Object.assign(p, await cup({do: "enter", identity: {token: p.tok}, claim: p.claim})); R(P.every((p, i) => p.ok && p.seat === i && p.cup === P[0].cup), "four players, four chairs, one room", JSON.stringify(P.map(p => p.refused || p.seat))); if(!P.every(p => p.ok)) return;
  const me = p => ({cup: P[0].cup, seat: p.seat, key: p.key}), e = stub.rows.get(ROOM.rowId(P[0].cup)), r = JSON.parse(e.json); r.since -= ROOM.FILL + 1000; e.json = JSON.stringify(r);
  let a = await cup({do: "look", ...me(P[1])}); R(a.ok && !!a.room.ready && a.room.ready.yes === 0, "the wait is over and everybody is asked", JSON.stringify([a.refused, a.room && a.room.ready])); for(const p of P) a = await cup({do: "say", ...me(p), w: {k: "ready"}}); R(a.ok && !!a.room.state, "everybody is there, and it begins", JSON.stringify([a.refused, a.room && a.room.ready]));
  for(let i = 0; i < 40 && a.ok && a.room.state && !a.room.state.tree; i++){ const s = a.room.state, st = C.stepOf(s), p = P[C.waitingOn(s)[0]], can = C.legal(s, p.seat).filter(x => x != null); a = await cup({do: "say", ...me(p), w: st.k === "pick" ? {k: "pick", n: s.picks.length, x: can.slice(0, st.take)} : {k: st.k, x: can[0]}}); }
  R(a.ok && !!a.room.state && !!a.room.state.tree, "drafted, word by word", JSON.stringify(a.refused)); if(!a.ok || !a.room.state || !a.room.state.tree) return;
  const g = C.bracket(a.room.state).find(x => x.live), two = [g.seats[g.first], g.seats[1 - g.first]].map(s => P[s]), seen = await Promise.all(two.map(p => cup({do: "look", ...me(p)}))), code = seen[0].mine.table && seen[0].mine.table.code;
  R(!!code && seen[1].mine.table.code === code, "the function makes their table by itself", JSON.stringify(seen.map(x => x.mine.table))); const keys = [], sat = []; for(const [i, p] of two.entries()){ const j = await go({op: "join", table: code, identity: {token: p.tok}}); sat.push(j.seat); keys.push((j.frames || []).filter(f => f.key).map(f => f.key)[0]); const k = await H.mint(); await go({op: "sit", table: code, seat: i, key: keys[i], pk: k.pk}); }
  const no = await go({op: "join", table: code, identity: {token: P.find(p => two.indexOf(p) < 0).tok}}), end = await go({op: "say", table: code, seat: 1, key: keys[1], quit: true}), told = C.bracket((await cup({do: "look", ...me(P[0])})).room.state)[g.i];
  R(sat.join() === "0,1" && no.refused === "full" && end.ok && end.result && end.result.winner === 0 && told.win === g.seats[g.first] && told.how === "forfeit", "whoever begins has the first chair, nobody else sits down, and the judge's word is in the bracket", JSON.stringify([sat, no.refused, end.refused, told]));
  for(const p of P) await cup({do: "say", ...me(p), w: {k: "out"}}); R(log.slice(errs).filter(x => /error/i.test(String(x))).length === 0, "the function logged no error", log.slice(errs, errs + 2).join(" ").slice(0, 200));
}

/* S5.3: the PUBLIC LADDER through the real function (the stub stands in for 008_ladder.sql's ladder_get: UNVERIFIED against the real SQL over PostgREST). Runs last: it adds
   players and ratings directly to the stub's store (a ladder of 55, an orphan, a nameless player), reads over plain HTTP with NO sign-in, with a sign-in, with a forged one,
   and proves the answers well-formed (the very checks tools/livecheck.js runs on live: one copy), ordered, floored, capped, one statement per request, and read-only. */
async function ladderPhase(label, base, stub, log){
  const LC = require("./livecheck.js");
  const cfg = {url: base, key: "sb_publishable_rehearsal", fn: "table"};
  const R = (ok, name, detail) => row(ok, label + ": " + name, detail);
  const post = LC.functionPost(cfg), errLines = () => log.join("").split("\n").filter(l => /error|exception|panick/i.test(l)).length, logged0 = errLines();
  const mkPlayer = (sub, name, rating, games, o) => { const id = "pl-lad-" + sub, o2 = o || {};
    stub.players.set(id, {id, display_name: name || null, name_fold: name ? name.toLowerCase().replace(/ /g, "") : null});
    if(!o2.orphan) stub.identities.set("supabase-anon\u0000" + sub, id);
    if(games !== undefined) stub.ratings.set(id, {rating, games, wins: games, losses: 0, draws: 0});
    return {id, sub}; };
  const keyed = (sub) => { const tok = stub.issueUser(sub); return tok; };
  /* what the earlier phases left, whatever it is, must already be a well-formed ladder */
  const hostSub = "sub-lad-host", hostTok = keyed(hostSub), hostMe = await post({op: "me", identity: {token: hostTok}, name: "Ladder Host"});
  R(hostMe.ok === true, "ladder: a player to call with (named through `me`)");
  const calls0 = stub.stats.ladders || 0;
  await LC.ladderOverHttp(cfg, [hostTok], R);
  await LC.cupOverHttp(cfg, R);   /* a tournament's room (v9.88) */
  {
    const guestTok = keyed("sub-seek-guest"); await post({op: "me", identity: {token: guestTok}});      /* no name: refused */
    const seeks0 = stub.stats.seeks || 0;
    await LC.seekOverHttp(cfg, [hostTok, guestTok], R);
    R((stub.stats.seeks || 0) - seeks0 >= 4, "seek: the queue was reached through seek_count / seek_step on the stub", String((stub.stats.seeks || 0) - seeks0));
    R((stub.stats.seekWaits || 0) >= 1, "seek: a waiting answer asked seek_wait_stats (011_seek_wait.sql); the stub had too little to say, and the seek still answered", String(stub.stats.seekWaits || 0));
  }
  R((stub.stats.ladders || 0) - calls0 === 3, "ladder: each of the three requests (public, signed in, forged) was exactly ONE ladder_get call (no call per row)", String((stub.stats.ladders || 0) - calls0));
  /* a ladder of 55 players, and the cases that must not appear */
  const crowd = []; for(let i = 0; i < 55; i++) crowd.push(mkPlayer("crowd" + i, "Crowd " + String(i).padStart(2, "0"), 1300 + i, 3 + (i % 4)));
  mkPlayer("prov", "Provisional One", 1900, 2); mkPlayer("nameless", null, 1950, 9); mkPlayer("orphan", "Orphan Rated", 1960, 9, {orphan: true});
  const two = mkPlayer("tie-a", "Tie Aaa", 1250, 5), tie2 = mkPlayer("tie-b", "Tie Bbb", 1250, 5); void two; void tie2;
  const nowCalls = stub.stats.ladders;
  /* v7.26: JUDGE!! — a report goes into the inbox (013_reports.sql's report_put) and is answered with its reference */
  const rep = await post({op: "report", report: {note: "rehearsal", kind: "rules", turn: 2, feed: ["x"]}});
  R(rep && rep.ok === true && /^J[0-9]+$/.test(rep.ref) && (stub.stats.reports || []).length === 1 && stub.stats.reports[0].kind === "rules", "report: stored once through report_put and answered with its reference", JSON.stringify(rep));
  /* v9.95: the Daily Challenge — a nameless result through daily_put, once a key; the day read back through daily_facts */
  const dk = i => String(i).repeat(32), dq = q => post({op: "daily", day: "2027-01-02", ...q}), d0 = await dq({}), d1 = await dq({key: dk(1), r: "w", turns: 9}), d2 = await dq({key: dk(1), r: "l", turns: 3}), d3 = await dq({key: dk(2), r: "l", turns: 30}), d4 = await dq({}), d5 = await post({op: "daily", day: "2026-12-30", key: dk(3), r: "w", turns: 5});
  R(JSON.stringify([d0, d1, d2, d3, d4].map(x => [x.ok, x.n, x.won, x.turns])) === "[[true,0,0,null],[true,1,1,9],[true,1,1,9],[true,2,1,9],[true,2,1,9]]" && d5.refused === "late", "daily: each key once, the facts with it, and a day that is over is late", JSON.stringify([d0, d1, d2, d3, d4, d5]));
  const pub = await post({op: "ladder"});
  R(pub.ok === true && pub.ladder.length === 50 && pub.cap === 50 && pub.floor === 3, "ladder: 55 players listed, the top 50 are shown (cap 50, floor 3)", String(pub.ladder && pub.ladder.length));
  R(pub.ladder[0].name === "Crowd 54" && pub.ladder[0].rating === 1354 && pub.ladder.every((x, i) => i === 0 || pub.ladder[i - 1].rating >= x.rating), "ladder: the best is first and the list is in rating order");
  R(!pub.ladder.some(x => /Provisional One|Orphan Rated/.test(x.name)) && pub.ladder.every(x => x.name && x.games >= 3), "ladder: the provisional, the nameless and the orphan are not listed");
  const t51 = keyed("sub-lad-fifty-first"); const p51 = mkPlayer("fifty-first", "Fifty First", 1299, 3); void p51;
  stub.identities.set("supabase-anon\u0000sub-lad-fifty-first", "pl-lad-fifty-first");
  const lowest = await post({op: "ladder", identity: {token: t51}});
  R(lowest.ok && lowest.you && lowest.you.listed === true && lowest.you.rank > 50 && lowest.ladder.length === 50 && !lowest.ladder.some(x => x.name === "Fifty First"), "ladder: a listed player below the cap is told their rank and is not in the top 50", JSON.stringify(lowest.you));
  const provTok = keyed("sub-lad-prov"); stub.identities.set("supabase-anon\u0000sub-lad-prov", "pl-lad-prov");
  const prov = await post({op: "ladder", identity: {token: provTok}});
  R(prov.ok && prov.you && prov.you.listed === false && prov.you.toGo === 1 && prov.you.games === 2 && prov.you.rating === 1900, "ladder: a provisional player is told how many games are left", JSON.stringify(prov.you));
  const orphTok = keyed("sub-lad-orphan");           /* a brand-new sign-in: the function makes it a new, unrated player; the orphan seeded above (no sign-in) is still not listed */
  const orph = await post({op: "ladder", identity: {token: orphTok}});
  R(orph.ok && !orph.ladder.some(x => x.name === "Orphan Rated") && orph.you && orph.you.games === 0 && orph.you.toGo === 3 && orph.you.name === null, "ladder: a brand-new sign-in is told it has no name and no games; the orphan is still not listed", JSON.stringify(orph.you));
  const tieA = await post({op: "ladder", identity: {token: keyed("sub-lad-tie-a")}}); void tieA;
  const forged = await post({op: "ladder", identity: {token: "x".repeat(80)}}), bad = await post({op: "ladder", identity: "nope"}), pub2 = await post({op: "ladder"});
  R(forged.ok === true && forged.you === undefined && bad.ok === true && JSON.stringify(forged.ladder) === JSON.stringify(pub2.ladder), "ladder: a forged or malformed identity still gets the public list");
  const reads = [pub, lowest, prov, orph, forged, bad, pub2];
  const snap0 = JSON.stringify([stub.rows.size, stub.stats.puts, stub.players.size, stub.ratings.size, stub.results.size, stub.identities.size, stub.stats.records || 0, stub.broadcasts.length, [...stub.ratings.entries()]]);
  for(let i = 0; i < 5; i++) await post({op: "ladder", identity: {token: hostTok}});
  R(snap0 === JSON.stringify([stub.rows.size, stub.stats.puts, stub.players.size, stub.ratings.size, stub.results.size, stub.identities.size, stub.stats.records || 0, stub.broadcasts.length, [...stub.ratings.entries()]]) && !stub.ratings.has([...stub.players.values()].find(p => p.display_name === "Ladder Host").id),
    "ladder: five more reads (signed in, never rated) wrote nothing: no table row, no put, no rating row, no result, no broadcast");
  R((stub.stats.ladders - nowCalls) >= reads.length, "ladder: every read reached the one ladder_get statement");
  const hay = JSON.stringify(reads) + JSON.stringify(await post({op: "ladder", identity: {token: hostTok}}));
  const secretsAll = [...stub.players.keys(), ...[...stub.identities.keys()].map(k => k.split("\u0000")[1]), hostTok, t51, provTok, orphTok];
  R(secretsAll.every(x => hay.indexOf(x) < 0), "ladder: no player id, provider user id or token in any ladder answer");
  R(stub.stats.bad.length === 0, "ladder: the stub saw no malformed call (ladder_get args)", stub.stats.bad.slice(0, 3).join("; "));
  R(errLines() === logged0, "ladder: the function logged no error while the ladder was read", String(errLines() - logged0));
  /* B9: the function meets a database WITHOUT seasons first (016 not run), then one with them */
  const s0 = await post({op: "ladder", season: 0}); R(!("season" in pub2) && s0.ok === false && s0.refused === "internal", "seasons: before 016 the ladder names none, and asking for one is a plain refusal", JSON.stringify(s0)); R(stub.stats.bad.splice(0).every(x => /season_ladder/.test(x)), "seasons: and that ask was the one unknown call");
  stub.season = {n: 1, from: Date.now() - 864e5, to: Date.now() + 80 * 864e5};
  const s1 = await post({op: "ladder", identity: {token: provTok}}), s2 = await post({op: "ladder", season: 0}), s3 = await post({op: "ladder", season: 2}), s4 = await post({op: "ladder", season: "0"});
  R(s1.ok && s1.season.n === 1 && s1.season.to === stub.season.to && s1.you.finishes[0].rank === 1, "seasons: after it the ladder says which one runs, and the caller's finishes", JSON.stringify(s1.season));
  R(s2.ok && s2.season.n === 0 && s2.season.from === null && s2.ladder[0].name === "Old Hand" && !("you" in s2), "seasons: one that is over is read by its number, nobody's own line with it", JSON.stringify(s2).slice(0, 160));
  R(s3.refused === "no-season" && s4.refused === "bad-request", "seasons: one to come is no season, and a word is no number", JSON.stringify([s3, s4])); stub.season = null;
  R(stub.stats.bad.length === 0, "seasons: the stub saw no malformed call", stub.stats.bad.slice(0, 3).join("; "));
}

(async () => {
  const deno = denoBin();
  if(!deno){ console.log("DENO      SKIPPED — no deno binary (set DENO=…); nothing rehearsed"); process.exit(0); }
  console.log("DENO      " + spawnSync(deno, ["--version"], {encoding: "utf8"}).stdout.split("\n")[0]);
  const bundle = spawnSync(process.execPath, [path.join(__dirname, "supabase-bundle.js"), "--out", OUT], {encoding: "utf8"});
  console.log(bundle.stdout.trim().split("\n").map(l => "BUNDLE    " + l).join("\n"));
  if(bundle.status !== 0){ console.log(bundle.stderr); process.exit(1); }
  const which = arg("--variant", "both");
  if(which !== "folder") await rehearse("single", path.join(OUT, "table.single.ts"), deno);
  if(which !== "single") await rehearse("folder", path.join(OUT, "supabase/functions/table/index.ts"), deno);
  require("fs").rmSync(OUT, {recursive: true, force: true});
  console.log(failed ? "FAILED: " + failed : "ALL PASS");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log("FAIL  rehearsal crashed: " + (e && e.stack || e)); process.exit(1); });
