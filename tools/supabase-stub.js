#!/usr/bin/env node
/* ============================================================
   tools/supabase-stub.js — LOCAL STAND-INS FOR THE TWO SUPABASE SERVICES THE FUNCTION CALLS (SERVER S3)

   Exactly the REST calls server/supabase/entry.template.ts makes, nothing more, over plain HTTP on 127.0.0.1:

     GET  /rest/v1/tables?id=eq.<id>&select=version,row     PostgREST: [] or [{version, row}]
     POST /rest/v1/rpc/table_put {p_id, p_row, p_expected}  server/supabase/001_tables.sql's table_put(): the new version, or 0
     POST /realtime/v1/api/broadcast {messages:[{topic,event,payload,private}]}   202, 422 on a payload over the limit
                                                           (the real endpoint's observed limit: 250,000 bytes)

   S4.1 adds the two calls entry.template.ts's `identify` makes (a stand-in for GoTrue's and for 002_players.sql's function):
     GET  /auth/v1/user                                     apikey + Bearer <user token> -> {id, is_anonymous} or 401
     POST /rest/v1/rpc/identity_resolve {p_provider, p_subject, p_name}   -> [{player_id, display_name}] (same sign-in, same player)
   S4.3 adds recovery_mint / recovery_redeem (a stand-in for 004_recovery.sql: one live code per player, spend + move the identity + drop the
   throwaway player, 8 refusals an hour); `recovery` (hash -> {player, used, expires}) and `attempts` are readable.
   S4.4 adds table_create_capped {p_id, p_row, p_creator, p_cap} (a stand-in for 005_table_cap.sql: ONE jsonb answer, {version} | {version:0, exists} |
   {version:0, capped, open:[ids]}; open = the creator's rows not over, idle under 48 hours; a row also keeps an `at` time the rehearsal may age).
   S5.2 adds the forfeit ending to result_record and 007's footprint rule to recovery_redeem (a throwaway that played, or sits at an unfinished ranked table, is kept orphaned).
   S5.1 adds rating_get {p_player} -> [{rating, games, wins, losses, draws}] (the starting rating and no games for an unrated player) and result_record
   {p_game, p_table, p_p0, p_p1, p_n0, p_n1, p_h0, p_h1, p_winner, p_how, p_turns, p_build, p_started, p_ended} -> {recorded, ratings:[{from,to},{from,to}]}
   (a stand-in for 006_ratings.sql: once per game id, Elo with K 32 from 1200, both ratings in one step; `ratings`, `results` are readable). Its Elo is
   checked against the very table (test/fixtures/elo-vectors.json) the SQL is checked against in tools/sql-pglite.js.
   S5.3 adds ladder_get {p_floor, p_limit, p_recent, p_player} -> ONE jsonb {ladder, recent, you?} (a stand-in for 008_ladder.sql: floor, names, sign-in, order rating/games/name fold,
   the top p_limit, the last p_recent results, the caller's line; read-only: `stats.ladders` counts calls and the stub's stores are never touched by it).
   `issueUser(id, anon?)` hands out a token; `users`, `players`, `identities` are readable; stats.auths / stats.resolves count calls.

   It checks the headers the real services need (apikey; bearer unless the key is "sb_…"), keeps rows as JSON text like
   a jsonb column, and hands every broadcast to `onBroadcast(topic, payload)` so a driver can fan it out to subscribers.
   `serve(port?)` -> {url, port, close, rows, broadcasts, stats}. Not a Supabase emulator: it checks the calls this
   repo makes, which is the point of the rehearsal (tools/supabase-rehearse.js). */
"use strict";
const http = require("http");

function makeStub(o){
  o = o || {};
  const rows = new Map(), broadcasts = [], stats = {gets: 0, puts: 0, conflicts: 0, casts: 0, bad: [], largestPut: 0};
  const KEY = o.key || "stub-service-key";
  const subs = [], users = new Map(), players = new Map(), identities = new Map(), recovery = new Map(), attempts = new Map(), ratings = new Map(), results = new Map();
  const seekQ = require(require("path").join(__dirname, "..", "test", "helpers", "serverfakes.js")).withSeek({rate: p => (ratings.get(p) || {}).rating});   /* S6.1: 009_seek.sql stands in as the drills' fake queue; 010_rating_window.sql's window reads the stub's ratings */
  stats.auths = 0; stats.resolves = 0; let seq = 0, born = 0, authDown = false;
  const handler = (req, res) => {
    const chunks = [];
    req.on("data", c => chunks.push(c));
    req.on("end", () => {
      const body = Buffer.concat(chunks).toString("utf8");
      const url = new URL(req.url, "http://stub");
      const reply = (code, obj) => { const t = obj === undefined ? "" : JSON.stringify(obj); res.writeHead(code, {"content-type": "application/json"}); res.end(t); };
      if(req.headers.apikey !== KEY){ stats.bad.push("no apikey " + url.pathname); return reply(401, {message: "No API key found in request"}); }
      if(req.method === "GET" && url.pathname === "/auth/v1/user"){
        stats.auths++;
        if(authDown) return reply(503, {msg: "auth is down"});
        const u = users.get(String(req.headers.authorization || "").replace(/^Bearer /, ""));
        return u ? reply(200, {id: u.id, is_anonymous: !!u.anon, aud: "authenticated", role: "authenticated"}) : reply(401, {code: 401, error_code: "bad_jwt", msg: "invalid JWT"});
      }
      if(!KEY.startsWith("sb_") && req.headers.authorization !== "Bearer " + KEY){ stats.bad.push("no bearer " + url.pathname); return reply(401, {message: "bad bearer"}); }
      try {
        if(req.method === "GET" && url.pathname === "/rest/v1/tables"){
          stats.gets++;
          const id = (url.searchParams.get("id") || "").replace(/^eq\./, "");
          if(url.searchParams.get("select") !== "version,row"){ stats.bad.push("select " + url.search); return reply(400, {message: "unexpected select"}); }
          const e = rows.get(id);
          return reply(200, e ? [{version: e.version, row: JSON.parse(e.json)}] : []);
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/table_put"){
          const {p_id, p_row, p_expected} = JSON.parse(body);
          if(typeof p_id !== "string" || !/^[A-Za-z0-9_-]{1,32}$/.test(p_id) || typeof p_row !== "object" || !Number.isInteger(p_expected)){ stats.bad.push("table_put args"); return reply(400, {message: "bad args"}); }
          const e = rows.get(p_id);
          let v = 0;
          if(p_expected === 0){ if(!e){ rows.set(p_id, {version: 1, json: JSON.stringify(p_row), at: Date.now(), n: ++born}); v = 1; } }
          else if(e && e.version === p_expected){ e.version++; e.json = JSON.stringify(p_row); e.at = Date.now(); v = e.version; }
          stats.puts++; if(!v) stats.conflicts++; stats.largestPut = Math.max(stats.largestPut, Buffer.byteLength(body));
          return reply(200, v);
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/table_create_capped"){   /* 005_table_cap.sql: the count and the insert are one step (this process is single-threaded) */
          stats.capped = (stats.capped || 0) + 1;
          const {p_id, p_row, p_creator, p_cap} = JSON.parse(body);
          if(typeof p_id !== "string" || !/^[A-Za-z0-9_-]{1,32}$/.test(p_id) || !p_row || typeof p_row !== "object" || typeof p_creator !== "string" || !p_creator || !Number.isInteger(p_cap) || p_cap < 1 || p_row.creator !== p_creator){ stats.bad.push("table_create_capped args"); return reply(400, {message: "bad args"}); }
          for(const [k, e] of rows) if(e.at < Date.now() - 48 * 3600000) rows.delete(k);
          if(rows.has(p_id)) return reply(200, {version: 0, exists: true});
          const open = [...rows.entries()].map(([id, e]) => ({id, n: e.n || 0, r: JSON.parse(e.json)})).filter(x => x.r.creator === p_creator && x.r.over !== true).sort((a, b) => a.n - b.n).map(x => x.id);
          if(open.length >= p_cap) return reply(200, {version: 0, capped: true, open: open.slice(0, 10)});
          rows.set(p_id, {version: 1, json: JSON.stringify(p_row), at: Date.now(), n: ++born});
          return reply(200, {version: 1});
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/rating_get"){        /* 006_ratings.sql: one row; 1200 and no games when unrated */
          stats.ratingGets = (stats.ratingGets || 0) + 1;
          const {p_player} = JSON.parse(body);
          if(typeof p_player !== "string" || !p_player){ stats.bad.push("rating_get args"); return reply(400, {message: "bad args"}); }
          const r = ratings.get(p_player) || {rating: 1200, games: 0, wins: 0, losses: 0, draws: 0};
          return reply(200, [{rating: r.rating, games: r.games, wins: r.wins, losses: r.losses, draws: r.draws}]);
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/result_record"){     /* 006_ratings.sql: once per game id; Elo, K 32, both ratings together */
          stats.records = (stats.records || 0) + 1;
          const a = JSON.parse(body);
          const okArgs = typeof a.p_game === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(a.p_game) && typeof a.p_table === "string" && typeof a.p_p0 === "string" && typeof a.p_p1 === "string"
            && a.p_p0 && a.p_p1 && a.p_p0 !== a.p_p1 && ["life", "concession", "stalemate", "forfeit", "clock"].includes(a.p_how) && (a.p_winner === null || a.p_winner === 0 || a.p_winner === 1)
            && (a.p_how === "clock" || (a.p_how === "stalemate") === (a.p_winner === null)) && typeof a.p_h0 === "string" && typeof a.p_h1 === "string" && Number.isInteger(a.p_turns) && a.p_turns >= 0;
          if(!okArgs){ stats.bad.push("result_record args"); return reply(400, {message: "bad args"}); }
          const ex = results.get(a.p_game);
          if(ex) return reply(200, {recorded: false, ratings: [{from: ex.b0, to: ex.a0}, {from: ex.b1, to: ex.a1}]});
          if(!players.has(a.p_p0) || !players.has(a.p_p1)){ stats.bad.push("result_record unknown player"); return reply(400, {message: "a player is unknown"}); }
          const get = id => { if(!ratings.has(id)) ratings.set(id, {rating: 1200, games: 0, wins: 0, losses: 0, draws: 0}); return ratings.get(id); };
          const r0 = get(a.p_p0), r1 = get(a.p_p1), K = 32, ra = r0.rating, rb = r1.rating;
          const sa = a.p_winner === null ? 0.5 : a.p_winner === 0 ? 1 : 0, ea = 1 / (1 + Math.pow(10, (rb - ra) / 400));
          r0.rating = Math.round(ra + K * (sa - ea)); r1.rating = Math.round(rb + K * ((1 - sa) - (1 - ea)));
          for(const [r, w] of [[r0, a.p_winner === 0], [r1, a.p_winner === 1]]){ r.games++; if(a.p_winner === null) r.draws++; else if(w) r.wins++; else r.losses++; }
          results.set(a.p_game, {b0: ra, a0: r0.rating, b1: rb, a1: r1.rating, ended: a.p_ended > 0 ? a.p_ended : Date.now(), ...a});
          return reply(200, {recorded: true, ratings: [{from: ra, to: r0.rating}, {from: rb, to: r1.rating}]});
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/ladder_get"){        /* 008_ladder.sql: ONE read-only answer, {ladder, recent, you?}; writes nothing, makes no row */
          stats.ladders = (stats.ladders || 0) + 1;
          const {p_floor, p_limit, p_recent, p_player} = JSON.parse(body);
          if(!Number.isInteger(p_floor) || p_floor < 1 || p_floor > 1000 || !Number.isInteger(p_limit) || p_limit < 1 || p_limit > 100 || !Number.isInteger(p_recent) || p_recent < 0 || p_recent > 50 || (p_player !== null && typeof p_player !== "string")){
            stats.bad.push("ladder_get args"); return reply(400, {message: "bad args"}); }
          const signed = new Set(identities.values());
          const listed = id => { const p = players.get(id), r = ratings.get(id); return !!(p && r && r.games >= p_floor && p.display_name && p.name_fold && signed.has(id)); };
          const byC = (x, y) => Buffer.compare(Buffer.from(x), Buffer.from(y));
          const cmp = (x, y) => y.r.rating - x.r.rating || y.r.games - x.r.games || byC(x.p.name_fold, y.p.name_fold);
          const all = [...ratings.keys()].filter(listed).map(id => ({id, r: ratings.get(id), p: players.get(id)})).sort(cmp);
          const out = {ladder: all.slice(0, p_limit).map((x, i) => ({rank: i + 1, name: x.p.display_name, rating: x.r.rating, games: x.r.games, wins: x.r.wins, losses: x.r.losses, draws: x.r.draws})),
            recent: [...results.values()].sort((x, y) => y.ended - x.ended || byC(y.p_game, x.p_game)).slice(0, p_recent)
              .map(x => ({names: [x.p_n0, x.p_n1], heroes: [x.p_h0, x.p_h1], winner: x.p_winner, how: x.p_how, at: x.ended}))};
          if(p_player !== null && players.has(p_player)){
            const pl = players.get(p_player), r = ratings.get(p_player) || {rating: 1200, games: 0, wins: 0, losses: 0, draws: 0}, ok = listed(p_player), at = all.findIndex(x => x.id === p_player);
            out.you = {name: pl.display_name || null, rating: r.rating, games: r.games, wins: r.wins, losses: r.losses, draws: r.draws, listed: ok, rank: ok ? at + 1 : null};
            if(pl.display_name){      /* 012_my_games.sql: the caller's own last games, from the caller's seat, newest first, at most 10 */
              out.mine = [...results.values()].filter(x => x.p_p0 === p_player || x.p_p1 === p_player).sort((x, y) => y.ended - x.ended || byC(y.p_game, x.p_game)).slice(0, 10).map(x => {
                const s = x.p_p0 === p_player ? 0 : 1, f = 1 - s;
                return {hero: s ? x.p_h1 : x.p_h0, foeHero: s ? x.p_h0 : x.p_h1, foe: (s ? x.p_n0 : x.p_n1) || null, result: x.p_winner === null ? "drew" : x.p_winner === s ? "won" : "lost", how: x.p_how, change: s ? x.a1 - x.b1 : x.a0 - x.b0, at: x.ended};
              });
            }
          }
          if(stub.season){ out.season = stub.season; if(out.you) out.you.finishes = [{n: 0, rank: 1}]; }      /* 016_seasons.sql, once it is run (tools/supabase-rehearse.js turns it on) */
          return reply(200, out);
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/season_ladder" && stub.season){   /* 016: one season's standings by its number, null for one that has not begun; before 016 there is no such function (404, below) */
          const a = JSON.parse(body); if(!Number.isInteger(a.p_season) || !Number.isInteger(a.p_floor) || !Number.isInteger(a.p_limit) || Object.keys(a).length !== 3){ stats.bad.push("season_ladder args"); return reply(400, {message: "bad args"}); }
          return reply(200, a.p_season > stub.season.n ? null : {season: a.p_season === stub.season.n ? stub.season : {n: a.p_season, from: null, to: stub.season.from}, ladder: [{rank: 1, name: "Old Hand", rating: 1400, games: 9, wins: 9, losses: 0, draws: 0}]});
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/report_put"){   /* 013_reports.sql: one row into the judge's inbox, answered {id} */
          const a = JSON.parse(body), r = a && a.p_row;
          if(!r || typeof r !== "object" || !r.body || typeof r.body !== "object" || Array.isArray(r.body)){ stats.bad.push("report_put args"); return reply(400, {message: "bad args"}); }
          stats.reports = (stats.reports || []); stats.reports.push(r);
          return reply(200, {id: stats.reports.length});
        }
        if(req.method === "POST" && /^\/rest\/v1\/rpc\/daily_(put|facts)$/.test(url.pathname)){   /* 017_daily.sql: a day's nameless results, each key once */
          const a = JSON.parse(body), put = /put$/.test(url.pathname), keys = Object.keys(a).sort().join(), rows = stats.daily = stats.daily || new Map();
          if(keys !== (put ? "p_day,p_key,p_r,p_turns" : "p_day")){ stats.bad.push("daily args " + keys); return reply(400, {message: "bad args"}); }
          if(put && a.p_day < "2027") return reply(200, {late: true});
          if(put && !rows.has(a.p_day + a.p_key)) rows.set(a.p_day + a.p_key, {day: a.p_day, r: a.p_r, turns: a.p_turns});
          const day = [...rows.values()].filter(x => x.day === a.p_day), won = day.filter(x => x.r === "w");
          return reply(200, {n: day.length, won: won.length, turns: won.length ? Math.round(won.reduce((n, x) => n + x.turns, 0) / won.length) : null});
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/seek_wait_stats"){   /* 011_seek_wait.sql: the usual wait (the drills' fake queue's log) */
          stats.seekWaits = (stats.seekWaits || 0) + 1; seekQ.clock = Date.now();
          return reply(200, seekQ.wait(JSON.parse(body).p_ranked));
        }
        if(req.method === "DELETE" && url.pathname === "/rest/v1/seeks"){   /* v9.85: a player's own taken seek, turned down; anything wider is refused here */
          const g = k => url.searchParams.get(k) || "", p = /^eq\.(.+)$/.exec(g("player_id")), t = /^eq\.(.+)$/.exec(g("table_id"));
          if(!p || !t || g("taken_at") !== "not.is.null"){ stats.bad.push("seeks: a DELETE that is not one player's own taken seek"); return reply(400, {message: "bad delete"}); }
          stats.forgets = (stats.forgets || 0) + 1; seekQ.seek({player: p[1], forget: t[1]}); return reply(204, null);
        }
        if(req.method === "POST" && /^\/rest\/v1\/rpc\/seek_(step|cancel|count)$/.test(url.pathname)){   /* 009_seek.sql: the queue (the drills' fake queue, on this process's clock) */
          stats.seeks = (stats.seeks || 0) + 1;
          const a = JSON.parse(body), fn = url.pathname.split("_").pop();
          seekQ.clock = Date.now();
          if(!Number.isInteger(a.p_ttl) || a.p_ttl < 5 || a.p_ttl > 3600 || (fn !== "count" && (typeof a.p_player !== "string" || !a.p_player)) || (fn === "step" && (typeof a.p_ranked !== "boolean" || (a.p_lean !== undefined && (a.p_lean !== true || a.p_ranked !== true)) || (a.p_table !== null && !/^[A-Za-z0-9_-]{1,32}$/.test(a.p_table))))){
            stats.bad.push("seek_" + fn + " args"); return reply(400, {message: "bad args"}); }
          if(fn === "count") return reply(200, seekQ.count(a.p_ttl));
          if(fn === "cancel") return reply(200, seekQ.seek({player: a.p_player, cancel: true, ttl: a.p_ttl}));
          return reply(200, seekQ.seek({player: a.p_player, ranked: a.p_ranked, ...(a.p_lean === true ? {lean: true} : {}), table: a.p_table, ttl: a.p_ttl}));   /* 014_seek_lean.sql */
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/identity_resolve"){
          stats.resolves++;
          const {p_provider, p_subject, p_name} = JSON.parse(body);
          if(typeof p_provider !== "string" || !/^[a-z][a-z0-9_-]{0,31}$/.test(p_provider) || typeof p_subject !== "string" || !p_subject || p_subject.length > 256){ stats.bad.push("identity_resolve args"); return reply(400, {message: "bad args"}); }
          const k = p_provider + "\u0000" + p_subject;
          if(!identities.has(k)){ const id = "pl-" + (++seq) + "-" + Math.random().toString(36).slice(2, 8); players.set(id, {id, display_name: p_name || null}); identities.set(k, id); }
          const p = players.get(identities.get(k));
          return reply(200, [{player_id: p.id, display_name: p.display_name}]);
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/player_rename"){     /* 003_names.sql: one holder per fold */
          stats.renames = (stats.renames || 0) + 1;
          const {p_player, p_name, p_fold} = JSON.parse(body);
          if(typeof p_player !== "string" || typeof p_name !== "string" || typeof p_fold !== "string" || !p_fold){ stats.bad.push("player_rename args"); return reply(400, {message: "bad args"}); }
          if(!players.has(p_player)) return reply(200, "unknown");
          for(const p of players.values()) if(p.id !== p_player && p.name_fold === p_fold) return reply(200, "taken");
          Object.assign(players.get(p_player), {display_name: p_name, name_fold: p_fold});
          return reply(200, "ok");
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/recovery_mint"){      /* 004_recovery.sql: one live code per player */
          stats.mints = (stats.mints || 0) + 1;
          const {p_player, p_hash, p_days} = JSON.parse(body);
          if(typeof p_hash !== "string" || !/^[0-9a-f]{64}$/.test(p_hash) || !Number.isInteger(p_days) || p_days < 1 || p_days > 3650 || typeof p_player !== "string"){ stats.bad.push("recovery_mint args"); return reply(400, {message: "bad args"}); }
          if(!players.has(p_player)) return reply(200, "unknown");
          for(const [h, e] of recovery) if(e.player === p_player && !e.used) recovery.delete(h);
          recovery.set(p_hash, {player: p_player, used: false, expires: Date.now() + p_days * 86400000, days: p_days});
          return reply(200, "ok");
        }
        if(req.method === "POST" && url.pathname === "/rest/v1/rpc/recovery_redeem"){   /* 004_recovery.sql: spend, move the identity, drop the throwaway, brake */
          stats.redeems = (stats.redeems || 0) + 1;
          const {p_provider, p_subject, p_hash} = JSON.parse(body);
          if(typeof p_provider !== "string" || typeof p_subject !== "string" || !p_subject || typeof p_hash !== "string"){ stats.bad.push("recovery_redeem args"); return reply(400, {message: "bad args"}); }
          const out = (status, name) => reply(200, [{status, display_name: name || null}]);
          if(!/^[0-9a-f]{64}$/.test(p_hash)) return out("refused");
          const k = p_provider + "\u0000" + p_subject, cur = identities.get(k);
          if(!cur) return out("unknown");
          const tries = (attempts.get(k) || []).filter(t => t > Date.now() - 3600000);
          if(tries.length >= 8) return out("limited");
          const e = recovery.get(p_hash);
          if(!e || e.used || e.expires <= Date.now()){ tries.push(Date.now()); attempts.set(k, tries); return out("refused"); }
          e.used = true;
          if(e.player !== cur){
            identities.set(k, e.player);
            if(![...identities.values()].includes(cur)){
              /* 007_forfeit.sql: a throwaway with a ranked footprint (a rated game, a result naming it, a seat at an unfinished ranked table) is KEPT, orphaned but
                 intact, its name freed and its codes gone; with none it is deleted as in v6.30 */
              const fp = (ratings.get(cur) || {games: 0}).games > 0 || [...results.values()].some(x => x.p_p0 === cur || x.p_p1 === cur)
                || [...rows.values()].some(e => { const r = JSON.parse(e.json); return r.ranked === true && r.over !== true && Array.isArray(r.owners) && r.owners.includes(cur); });
              for(const [h, x] of recovery) if(x.player === cur) recovery.delete(h);
              if(fp){ const pl = players.get(cur); if(pl){ pl.display_name = null; pl.name_fold = null; } } else players.delete(cur);
            }
          }
          attempts.delete(k);
          return out("ok", (players.get(e.player) || {}).display_name);
        }
        if(req.method === "POST" && url.pathname === "/realtime/v1/api/broadcast"){
          const {messages} = JSON.parse(body);
          if(!Array.isArray(messages) || !messages.length) return reply(422, {errors: {messages: ["can't be blank"]}});
          for(const m of messages){
            if(!m.topic || !m.event || m.payload === undefined) return reply(422, {errors: {messages: [{event: ["can't be blank"]}]}});
            if(Buffer.byteLength(JSON.stringify(m.payload)) > 250000) return reply(422, {errors: {messages: [{payload: ["Payload size exceeds tenant limit"]}]}});
          }
          for(const m of messages){ stats.casts++; broadcasts.push({topic: m.topic, event: m.event, private: m.private, payload: m.payload}); for(const f of subs.slice()) f(m.topic, m.event, m.payload); }
          res.writeHead(202); return res.end();
        }
        stats.bad.push(req.method + " " + url.pathname); reply(404, {message: "not found"});
      } catch(e){ stats.bad.push("exception " + e.message); reply(500, {message: String(e.message)}); }
    });
  };
  const server = http.createServer(handler);
  const stub = {season: null, server, rows, broadcasts, stats, key: KEY, users, players, identities, recovery, attempts, ratings, results, authDown: down => { authDown = down !== false; },
    issueUser: (id, anon) => { const t = "stub.jwt." + (++seq) + "." + Math.random().toString(36).slice(2); users.set(t, {id, anon: anon !== false}); return t; }, subscribe: f => { subs.push(f); return () => { const i = subs.indexOf(f); if(i >= 0) subs.splice(i, 1); }; },
    row: id => rows.has(id) ? JSON.parse(rows.get(id).json) : null, version: id => rows.has(id) ? rows.get(id).version : 0,
    listen: port => new Promise(res => server.listen(port || 0, "127.0.0.1", () => res({port: server.address().port}))),
    close: () => new Promise(res => { server.closeAllConnections && server.closeAllConnections(); server.close(() => res()); })};
  return stub;
}
module.exports = {makeStub};
if(require.main === module) makeStub().listen(+process.env.PORT || 0).then(r => console.log("stub on 127.0.0.1:" + r.port));
