#!/usr/bin/env node
/* ============================================================
   tools/livecheck.js — THE CEO'S POST-DEPLOY CHECK (v6.28). Run it after a push of `main`, or any time.

     node tools/livecheck.js [--url <page>] [--actions 20] [--throttle 1] [--json] [--load-only]

   Nothing is served locally: the LIVE page, its scripts and its CDNs, the live function, the real Realtime socket.
   (a) fetches the live page: its APP_VER and DATA_VER; index.html must send you on, and every <script src> play.html names must answer 200; table night's calendar file too;
   (b) GETs the server table function's health and compares its build with the page's  v<APP_VER> · <DATA_VER>;
   (c) A PAIR of phones (393x852, two Chromium contexts) on the live play.html, by the page's own buttons (R2 of docs/archive/RELICS.md): "Send a friend the link"
       on one, that very link opened on the other, the rules, the heroes, the throw, the shuffle, then at least --actions moves from EACH seat (default 20).
       It says which way they met (direct = WebRTC, pipe = the sealed second line; a machine that cannot reach unpkg.com or a UDP road always gets the
       pipe); at the end both copies must be one game. Neither is ever told its line is gone, and no page or console error is allowed.
   (d) two phones sign in, one takes a name and a recovery code. Over plain HTTPS with their sign-ins: a ranked table is refused, accepted, asked before its time and
       closed (nothing recorded); the public ladder is well formed and carries no id; the queue takes one search in and lets it go, and only while nobody is really
       looking. NO RANKED GAME IS PLAYED AND NOBODY IS MET THERE: both would be a stranger's evening. The ladder's floor is 3, its cap 50.
   (e) a fresh phone opens the page's own Ladder (?screen=c4) and is not signed in by looking.
   (f) recovery: the host's code (d), redeemed on that fresh phone, makes it the same player; typed again from another it is refused. play.html has
       no recovery sheet, so these go through its own server module (DawnServerTable). The host's one-run name ("Lc" + the clock in base 36)
       is the only mark a run leaves; the throwaway player of the redeeming phone is deleted by the redeem.
   (g) a tournament's room: opened, sat down at, begun, a secret ban, left again.
   Exit 0 only when every check passes; otherwise 1 (and the line that failed says why).

   NEEDS: `playwright` (NODE_PATH, as tools/page.js; PW_CHROMIUM = a browser binary, optional). Behind an egress proxy it uses
   HTTPS_PROXY for the browser and re-runs itself with NODE_USE_ENV_PROXY=1 for Node's own fetches. Zero repo dependencies. */
"use strict";
const { spawnSync } = require("child_process");
if(require.main === module && process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY){
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" } });
  process.exit(r.status == null ? 1 : r.status);
}
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const PAGE_URL = arg("--url", "https://dawnblade-ai.github.io/dawnblade-ai/"), N_EACH = +arg("--actions", 20), THR = +arg("--throttle", 1), JSON_OUT = process.argv.includes("--json");
const wait = ms => new Promise(r => setTimeout(r, ms));
const pct = (a, p) => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))]) : null; };
/* `makeRow` gives a PASS/FAIL printer with its own failure count; this script's own is `row`. */
const makeRow = () => { const st = { failed: 0 }; return { st, row: (ok, name, detail) => { if(!ok) st.failed++; console.log((ok ? "PASS  " : "FAIL  ") + name + (detail ? "  " + detail : "")); return ok; } }; };
const R = makeRow(), row = R.row, out = {};
const fetchT = (u, o) => fetch(u, { ...(o || {}), signal: AbortSignal.timeout(30000) });

/* the version, the server switch and the lists: data/site.js, in the copy play.html loads (v9.64; a folder tools/site.js made has only that one) */
const siteText = async url => { try { const d = await fetchT(new URL("min/data/site.js", url).href + "?livecheck=" + Date.now()); return d.status === 200 ? "\n" + await d.text() : ""; } catch(_){ return ""; } };

/* ---------------- (a) the live page and every script it names ---------------- */
async function pageAndScripts(){
  const res = await fetchT(PAGE_URL + (PAGE_URL.includes("?") ? "&" : "?") + "livecheck=" + Date.now());
  let html = await res.text();
  if(res.status === 200) html += await siteText(PAGE_URL);
  if(!row(res.status === 200 && html.length > 1000, "live page answers 200", PAGE_URL + " " + res.status + ", " + html.length + " bytes")) return null;
  const app = (html.match(/window\.APP_VER\s*=\s*"([^"]+)"/) || [])[1], data = (html.match(/window\.DATA_VER\s*=\s*"([^"]+)"/) || [])[1];
  const cfgSrc = (html.match(/window\.SERVER_TABLE\s*=\s*(\{[^}]*\});/) || [])[1];
  let cfg = null; try { cfg = cfgSrc && new Function("return " + cfgSrc)(); } catch(_){}
  out.page = { app, data, build: "v" + app + " · " + data, serverTableOn: cfg && cfg.on };
  row(!!app && !!data && !!cfg, "live page reports its version", "APP_VER " + app + ", DATA_VER " + data + ", server table switch " + (cfg && cfg.on ? "OPEN" : "closed"));
  /* v9.66: the bare address is a small page that sends every link on; the game and its scripts are play.html's */
  const playUrl = new URL("play.html", PAGE_URL).href, ph = playUrl === PAGE_URL ? html : await fetchT(playUrl + "?livecheck=" + Date.now()).then(r => r.text()).catch(() => "");
  if(playUrl !== PAGE_URL) row(/location\.replace\("play\.html"\s*\+\s*location\.search\s*\+\s*location\.hash\)/.test(html), "the bare address sends you to play.html, link and all", "");
  const srcs = [...new Set([...ph.matchAll(/<script\b[^>]*?\ssrc=["']([^"']+)["']/g)].map(m => new URL(m[1], playUrl).href))];
  const bad = []; let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while(i < srcs.length){ const u = srcs[i++]; try { const r = await fetchT(u); await r.arrayBuffer(); if(r.status !== 200) bad.push(u + " -> " + r.status); } catch(e){ bad.push(u + " -> " + (e.cause && e.cause.code || e.message)); } } }));
  row(srcs.length > 0 && !bad.length, "every <script src> answers 200", srcs.length + " scripts" + (bad.length ? "; BAD: " + bad.join(", ") : ""));
  out.scripts = srcs.length;
  /* v9.11: the page a player gets, and every file it names (min/, the light copies) */
  const named = require("./strip.js").list(ph).map(f => "min/" + f), gone = [];
  await Promise.all(named.map(async f => { try { const r = await fetchT(new URL(f, playUrl).href + "?livecheck=" + Date.now()), t = await r.text(); if(r.status !== 200) gone.push(f + " -> " + r.status); else if(f === "min/data/site.js" && !t.includes('APP_VER="' + app + '"')) gone.push(f + " is not v" + app); } catch(e){ gone.push(f + " -> " + e.message); } }));
  row(named.length > 60 && !gone.length, "every light copy play.html names answers 200, and carries this version", named.length + " files" + (gone.length ? "; BAD: " + gone.join(", ") : ""));
  /* v9.96: table night's file is opened by the phone's calendar only when it is sent as one */
  { const r = await fetchT(new URL("table-night.ics", PAGE_URL).href + "?livecheck=" + Date.now()), t = await r.text(); row(r.status === 200 && /^text\/calendar/.test(r.headers.get("content-type") || "") && /^BEGIN:VCALENDAR\r\n/.test(t), "table night goes into a calendar", r.status + " " + r.headers.get("content-type")); }
  return { app, data, cfg };
}

/* ---------------- (b) the function's build against the page's ---------------- */
async function health(p){
  const cfg = (p && p.cfg) || { url: "https://fokcpzplomjsraquaaid.supabase.co", key: "sb_publishable_E-p8S8CA_F2C-RD25nLiuw_xPZttEAu", fn: "table" };
  let h = null, status = null;
  try { const r = await fetchT(cfg.url + "/functions/v1/" + cfg.fn, { headers: { apikey: cfg.key } }); status = r.status; h = await r.json(); } catch(e){ status = "error " + (e.cause && e.cause.code || e.message); }
  out.health = h;
  const want = p && "v" + p.app + " · " + p.data;
  row(status === 200 && h && h.service === "dawnblade-table", "function health answers", "HTTP " + status + " " + JSON.stringify(h));
  row(!!h && !!want && h.build === want, "function build equals the live page's", "function " + (h && h.build) + " | page " + want);
  return cfg;
}

/* ---------------- (c) two pairs of real phones on the live page ---------------- */
/* before the page's own scripts: a clock on every push, every call to the function, every step of the game and every bad word on the screen; weighty
   buttons answer a tap; the phone's share sheet keeps what it was handed */
const RECORD = `
  window.DAWN_CHANNEL = 0; window.__shared = [];
  Object.defineProperty(navigator, "share", {configurable: true, value: x => { window.__shared.push(x); return Promise.resolve(); }});
  window.__net = () => { const A = window.DawnUIApp, s = A && A.session && A.session(); return s && s.session && s.session() ? s : null; };
  window.__rec = {seq: [], bad: []};
  setInterval(() => { const s = window.__net();
    if(s){ const q = s.session().seq(), l = window.__rec.seq; if(!l.length || l[l.length - 1][1] !== q) l.push([Date.now(), q]); }
    for(const el of document.querySelectorAll('[data-b="waiting-link"], [data-b="waiting-fail"], .failbox')){ const t = el.innerText.replace(/\\s+/g, " ").trim(); if(t && !window.__rec.bad.includes(t)) window.__rec.bad.push(t); } }, 5);
`;

/* ---------------- (d) the public ladder, read-only ---------------- */
const LADDER_ROW = "draws,games,losses,name,rank,rating,wins", LADDER_GAME = "at,heroes,how,names,winner", LADDER_YOU = "draws,games,listed,losses,name,rank,rating,toGo,wins", LADDER_YOU_S = "draws,finishes,games,listed,losses,name,rank,rating,toGo,wins", /* with 016 */ LADDER_MINE = "at,change,foe,foeHero,hero,how,result";
/* the HTTP half, also run offline by tools/supabase-rehearse.js against the Deno-run function (one copy of the checks). `toks`: sign-ins to scan for and to use as "the host". */
async function ladderOverHttp(cfg, toks, row){
  const post = functionPost(cfg);
  const keys = o => Object.keys(o).sort().join();
  const check = (what, a, tokens) => {
    const okShape = a && a.ok === true && a.floor === 3 && a.cap === 50 && Array.isArray(a.ladder) && Array.isArray(a.recent) && a.ladder.length <= 50 && a.recent.length <= 10
      && a.ladder.every((x, i) => keys(x) === LADDER_ROW && x.rank === i + 1 && x.games >= 3 && typeof x.name === "string" && Number.isInteger(x.rating))
      && a.ladder.every((x, i) => i === 0 || a.ladder[i - 1].rating > x.rating || (a.ladder[i - 1].rating === x.rating && a.ladder[i - 1].games >= x.games))
      && a.recent.every(x => keys(x) === LADDER_GAME && Array.isArray(x.names) && Array.isArray(x.heroes) && ["life", "concession", "stalemate", "forfeit", "clock"].includes(x.how))
      && (a.you === undefined || keys(a.you) === LADDER_YOU || (!!a.season && keys(a.you) === LADDER_YOU_S))
      && (a.mine === undefined || (!!a.you && Array.isArray(a.mine) && a.mine.length <= 10 && a.mine.every(x => keys(x) === LADDER_MINE))) && Object.keys(a).every(k => ["ok", "floor", "cap", "ladder", "recent", "you", "mine", "season"].includes(k)) && (a.season === undefined || (keys(a.season) === "from,n,to" && a.season.n >= 0 && a.season.to > Date.now()));
    row(okShape, "ladder: " + what + " answers a well-formed list (floor 3, cap 50, public fields only, in order)", okShape ? a.ladder.length + " ranked player(s), " + a.recent.length + " recent game(s)" + (a.you ? ", with its own line" : "") : JSON.stringify(a).slice(0, 160));
    const hay = JSON.stringify(a); row(!tokens.filter(Boolean).some(t => hay.indexOf(t) >= 0) && !/"(id|player|subject|token|table|game)"/.test(hay), "ladder: " + what + " carries no id, token or table code");
  };
  const pub = await post({ op: "ladder" });
  check("the public read (no sign-in)", pub, toks); row(pub.ok === true && pub.you === undefined, "ladder: with no sign-in there is no line of 'you'");
  const host = await post({ op: "ladder", identity: { token: toks[0] } });
  check("the host's read", host, toks); row(host.ok === true && !!host.you && host.you.listed === false && host.you.toGo === 3 && host.you.games === 0, "ladder: the host's own line says no games, three to go", JSON.stringify(host.you));
  check("a forged token", await post({ op: "ladder", identity: { token: "x".repeat(60) } }), toks);
  return { pub, host };
}
/* S6.1 — THE QUEUE over HTTPS: one search goes in, is counted, asks again and is called off. It is the live queue real players stand in, so the probe looks first and leaves it
   alone when somebody is there; the second it stands in it itself is as short as four requests. Called off, it leaves no wait in the log of 011_seek_wait.sql. */
async function seekOverHttp(cfg, toks, row){
  const post = functionPost(cfg), [named, nameless] = toks, ask = (t, x) => post({ op: "seek", identity: { token: t }, ranked: true, lean: true, ...x });
  const lk = await post({ op: "looking" }), dd = new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(new Date()), dy = await post({ op: "daily", day: dd }), dx = await post({ op: "daily", day: "2027-01-01", key: "0".repeat(32), r: "w", turns: 0 });
  row(dy.ok === true && dy.day === dd && Number.isInteger(dy.n) && dy.won <= dy.n && dx.refused === "bad-request", "the Daily Challenge: today's facts are read, and a game of no turns is refused", JSON.stringify([dy, dx]));
  row(lk.ok === true && Number.isInteger(lk.ranked) && Object.keys(lk).sort().join() === "ok,ranked", "seek: the public count answers a number only", JSON.stringify(lk));
  const no = await ask(nameless); row(no.ok === false && no.refused === "ranked-name", "seek: nobody looks without a name", JSON.stringify(no));
  if(lk.ranked > 0){ row(true, "seek: somebody is really looking right now, so the queue was left alone"); return; }
  const a = await ask(named), hb = a.ok && a.state === "waiting" ? await ask(named, { table: a.table }) : null, n = await post({ op: "looking" }), off = await ask(named, { cancel: true });
  if((a.ok && a.state === "matched") || (hb && hb.state === "taken") || off.state === "taken"){ row(true, "seek: a player came looking in that very second; the probe got up at once, and their phone looks on"); return; }
  row(a.ok === true && a.state === "waiting" && /^[A-Z0-9]{6}$/.test(a.table || "") && Number.isInteger(a.beat), "seek: a search waits at a table the function opened", JSON.stringify(a));
  row(!!hb && hb.ok === true && hb.state === "waiting" && hb.table === a.table && n.ranked >= 1, "seek: asked again it is the same table, and it is counted", JSON.stringify([hb, n]));
  const gone = await post({ op: "join", table: a.table, identity: { token: named } });
  row(off.ok === true && off.state === "cancelled" && gone.refused === "no-table", "seek: called off, its table is gone with it", JSON.stringify([off, gone.refused]));
  const hay = JSON.stringify([a, hb, off]); row(!toks.some(t => hay.indexOf(t) >= 0) && !/"(id|player|subject|token)"/.test(hay), "seek: no id or token rides an answer");
}
/* a fresh phone reads the page's own Ladder, and is nobody still */
async function ladderScreen(ph){
  await ph.page.waitForFunction(() => { const e = document.querySelector('[data-b="c4"]'); return !!e && !e.querySelector('[data-b="loading"]') && /Ranked tables only/.test(e.innerText); }, null, { timeout: 60000 }).catch(() => {});
  const said = await ph.page.evaluate(() => { const e = document.querySelector('[data-b="c4"]'); return { t: (e ? e.innerText : "").replace(/\s+/g, " ").trim(), rows: e ? e.querySelectorAll('[data-b="row"]').length : 0, fail: !e || !!e.querySelector('[data-b="fail"],[data-b="loading"]') }; });
  row(!said.fail && (said.rows > 0 || /No one is on the ladder yet/i.test(said.t)), "ladder: the page's own Ladder opens and reads (a list, or the honest empty state)", said.t.slice(0, 90));
  row(!(await phoneToken(ph.page)), "ladder: looking at the Ladder did not sign the phone in");
}
/* ---------------- (d) S5.1: a ranked table is accepted, refused and closed on live — without playing it ---------------- */
async function rankedLight(cfg, toks){
  const post = functionPost(cfg), [named, nameless] = toks;
  if(!row(!!named && !!nameless, "ranked: both phones hold a sign-in to check with")) return;
  const me = await post({ op: "me", identity: { token: named } });
  row(me.ok === true && me.rating === 1200 && me.games === 0, "ranked: `me` carries the host player's rating (1200, no ranked games)", JSON.stringify({ rating: me.rating, games: me.games, refused: me.refused }));
  const no = await post({ op: "create", identity: { token: nameless }, ranked: true, lean: true });
  row(no.ok === false && no.refused === "ranked-name", "ranked: a nameless player's ranked create is refused 'ranked-name'", JSON.stringify(no));
  const bad = await post({ op: "create", identity: { token: named }, ranked: "yes" });
  row(bad.ok === false && bad.refused === "bad-request", "ranked: a ranked flag that is not true is refused", JSON.stringify(bad));
  const free = await post({ op: "create", identity: { token: named } });
  row(free.ok === false && free.refused === "unavailable", "ranked: the refereed table of before v9.91 is gone", JSON.stringify(free));
  const made = await post({ op: "create", identity: { token: named }, ranked: true, lean: true });
  row(made.ok === true && /^[A-Z0-9]{6}$/.test(made.table || ""), "ranked: the host's ranked create is accepted", JSON.stringify(made));
  if(!made.ok) return;
  const anon = await post({ op: "join", table: made.table });
  row(anon.ok === false && anon.refused === "ranked-signin", "ranked: an anonymous join of the ranked table is refused 'ranked-signin'", JSON.stringify(anon).slice(0, 120));
  const mine = await post({ op: "join", table: made.table, identity: { token: named } });
  row(mine.ok === true && mine.ranked === true && Array.isArray(mine.ratings) && mine.ratings.includes(1200) && /^[0-9a-f]{32}$/.test(mine.line || ""), "ranked: the host's own join says the table is ranked, shows the rating and hands over the phones' own line", JSON.stringify({ ranked: mine.ranked, ratings: mine.ratings, refused: mine.refused }));
  /* the lightest honest check of the judge: on the table just made, with the host alone at it, nothing is committed, so neither a record nor a word about the clock is taken
     (`uncommitted`; a forged key `auth`); nothing is written and no game is played or recorded */
  const hostKey = ((mine.frames || []).find(f => f && f.ch === "judge" && f.key) || {}).key;
  if(hostKey && (mine.seat === 0 || mine.seat === 1)){
    for(const op of ["submit", "call"]){
      const idle = await post({ op, table: made.table, seat: mine.seat, key: hostKey, ...(op === "submit" ? { record: {} } : {}) });
      row(idle.ok === false && idle.refused === "uncommitted", "ranked: before a game there is nothing to " + (op === "submit" ? "record" : "call the judge for"), JSON.stringify(idle).slice(0, 120));
      const forged = await post({ op, table: made.table, seat: mine.seat, key: "x".repeat(hostKey.length), ...(op === "submit" ? { record: {} } : {}) });
      row(forged.ok === false && forged.refused === "auth", "ranked: `" + op + "` with a forged seat key is refused 'auth'", JSON.stringify(forged).slice(0, 120));
    }
  } else row(false, "ranked: the host's seat key was in the join answer", JSON.stringify({ seat: mine.seat }));
  const closed = await post({ op: "close", table: made.table, identity: { token: named } });
  const gone = await post({ op: "join", table: made.table, identity: { token: named } });
  row(closed.ok === true && gone.refused === "no-table", "ranked: the host closes the table (nothing was recorded), and it is gone", JSON.stringify({ closed: closed.ok, after: gone.refused }));
}

/* ---- a browser and a phone ---- */
async function launchBrowser(){
  const pw = require("playwright");
  const proxy = process.env.HTTPS_PROXY;
  const browser = await pw.chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), ...(proxy ? { proxy: { server: proxy } } : {}) });
  return { browser, proxy };
}
/* one fresh phone (its own context, so its own sign-in) on the live play.html; its errors are kept as they happen */
async function openPhone(browser, name, o){
  const ctx = await browser.newContext({ ...(o.proxy ? { ignoreHTTPSErrors: true } : {}), viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(), ph = { name, ctx, page, errors: [], consoleErrors: [] };
  page.on("pageerror", e => ph.errors.push(String(e && e.message || e).slice(0, 200)));
  page.on("console", m => { if(m.type() === "error") ph.consoleErrors.push(m.text().slice(0, 200) + (m.location().url ? " @ " + m.location().url.slice(0, 80) : "")); });
  page.on("dialog", d => { ph.errors.push("dialog: " + d.message()); d.dismiss().catch(() => {}); });
  page.setDefaultTimeout(30000);
  await page.addInitScript(RECORD);
  await page.goto(o.url, { waitUntil: "load", timeout: 120000 });
  ph.see = (b, ms) => page.waitForSelector(`[data-b="${b}"]`, { state: "attached", timeout: ms || 30000 });
  ph.tap = b => page.locator(`[data-b="${b}"]:not([disabled])`).first().click();
  return ph;
}
/* S4.2: the access token a phone holds for its own sign-in (kept in its localStorage under the page's own key) */
const phoneToken = pg => pg.evaluate(() => { try { return JSON.parse(window.localStorage.getItem("dawnblade.who.id") || "null").a || null; } catch(_){ return null; } });
const functionPost = cfg => async body => { try { const r = await fetchT(cfg.url + "/functions/v1/" + cfg.fn, { method: "POST", headers: { apikey: cfg.key, "content-type": "application/json" }, body: JSON.stringify(body) }); return await r.json(); } catch(e){ return { ok: false, refused: "network " + (e.cause && e.cause.code || e.message) }; } };

const PLAY = q => new URL("play.html", PAGE_URL).href + (q || "");
/* from the heroes to the table: the same buttons whoever found whom. A throws rock, B scissors, A goes first */
async function toTheTable(A, B){
  await Promise.all([A, B].map(ph => ph.see("pick-rock", 45000)));
  await A.tap("pick-rock"); await B.tap("pick-scissors"); await A.tap("pick-first");
  await Promise.all([A, B].map(async ph => {
    /* "Shuffle up" is a two-second hold under a hand and a tap here (DAWN_CHANNEL): the two seconds are waited out, for the server's deal lands in them */
    await ph.page.waitForSelector('[data-b="shuffle"]:not([disabled])'); await wait(2000);
    await ph.tap("shuffle"); await ph.see("bout"); await ph.page.waitForFunction(() => { const s = window.__net(); return !!s && s.state() != null; }); }));
}
/* whichever phone holds the move plays it, through the page's own session; then both phones' counters must have moved */
async function play(A, B, label){
  const phones = [A, B], rows = []; let idle = 0;
  const count = ph => rows.filter(r => r.who === ph.name).length, seqs = () => Promise.all(phones.map(ph => ph.page.evaluate(() => ({ seq: window.__net().session().seq() }))));
  const move = ph => ph.page.evaluate(() => { const s = window.__net(), n = s.session(), g = s.state(); if(!g || g.over || n.status() !== "ready" || (n.pending && n.pending()) || s.holder() !== s.seat) return null;
    const a = window.DawnSparring.act(g, s.seat, { search: false }), t = Date.now(); return a && s.submit(a) == null ? t : null; });
  const since = (ph, s0, t) => ph.page.waitForFunction(([s0, t]) => { const x = window.__rec.seq.find(x => x[1] !== s0 && x[0] >= t - 5); return x ? x[0] : null; }, [s0, t], { timeout: 20000, polling: 10 }).then(h => h.jsonValue(), () => null);
  while((count(A) < N_EACH || count(B) < N_EACH) && rows.length < 600 && idle < 400){
    const was = await seqs(); let i = -1, ts = null;
    for(const k of rows.length % 2 ? [1, 0] : [0, 1]){ ts = await move(phones[k]); if(ts != null){ i = k; break; } }
    if(i < 0){ idle++; await wait(60); continue; } idle = 0;
    const o = 1 - i, [own, oth] = await Promise.all([since(phones[i], was[i].seq, ts), since(phones[o], was[o].seq, ts)]);
    rows.push({ who: phones[i].name, ms: own == null || oth == null ? null : oth - ts });
    if(own == null || oth == null) break;   /* a lost move: nothing after it means anything */
  }
  const lost = rows.filter(r => r.ms == null).length, ms = rows.map(r => r.ms), sm = { a: count(A), b: count(B), lost, median: pct(ms, .5), p95: pct(ms, .95), max: pct(ms, 1) };
  row(sm.a >= N_EACH && sm.b >= N_EACH, label + "at least " + N_EACH + " moves each way", "host " + sm.a + ", guest " + sm.b);
  row(rows.length > 0 && !lost, label + "every move reached the other phone", lost + " lost; tap to other seat (ms): median " + sm.median + ", p95 " + sm.p95 + ", max " + sm.max);
  return { sm, rows };
}
/* what a pair may never have seen or logged */
async function quiet(phones, label){
  const bad = [], errs = [];
  for(const ph of phones){
    (await ph.page.evaluate(() => { const s = window.__net(); return (window.__rec ? window.__rec.bad : []).concat(s ? s.events().map(e => e.t).filter(t => /^(fault|desync|diverged|start-mismatch|bad-head|judge-parted|clock-fault)$/.test(t)) : []); }).catch(e => [String(e.message || e).split("\n")[0]])).forEach(t => bad.push(ph.name + ": " + t.slice(0, 120)));
    ph.errors.concat(ph.consoleErrors.filter(e => !/Failed to load resource/.test(e))).forEach(e => errs.push(ph.name + ": " + e));
  }
  row(!bad.length, label + "nobody was told a line was gone, and the two copies never parted", bad.slice(0, 3).join(" | "));
  row(!errs.length, label + "no page error, no console error beyond failed resource loads", errs.slice(0, 3).join(" | "));
}
/* one step of a pair: a throw anywhere in it is a FAIL with the screen each phone stood on */
async function pair(label, phones, f){
  try { await f(); } catch(e){
    const at = await Promise.all(phones.map(ph => ph.page.evaluate(() => [...document.querySelectorAll("h1,h2")].map(h => h.innerText.trim()).filter(Boolean).slice(0, 2).join(" / ")).catch(() => "?")));
    row(false, label + "the walk", String(e && e.message || e).split("\n")[0] + "; the phones stood at: " + at.join(" | "));
  }
  await quiet(phones, label);
}
async function linkPair(mk){
  const phones = [], L = "link: ";
  await pair(L, phones, async () => {
    const A = await mk(phones, "host", PLAY("?screen=doors&pace=0"));
    await A.tap("door-link"); await A.tap("house-open"); await A.tap("tile-iyslander"); await A.tap("sit"); await A.see("waiting-phone");
    await A.page.waitForFunction(() => { const b = document.querySelector('[data-b="share"]'); return !!window.DawnRoom && !!b && !b.disabled; });
    /* the table is up at the rendezvous a moment after its code is shown; a friend who is quicker is told nobody is home */
    await wait(1500); await A.tap("share");
    const link = await A.page.waitForFunction(() => (window.__shared[0] || {}).url || null).then(h => h.jsonValue());
    row(link.indexOf(PLAY("?join=")) === 0 && /\?join=[A-Z0-9]{4}#k=[0-9a-f]{32}$/.test(link), L + "the page hands over a link to itself, with the table in it");   /* the link holds the table's key: it is never printed */
    const t0 = Date.now(), B = await mk(phones, "guest", link);
    await B.tap("house-sit"); await B.tap("tile-viserai"); await B.tap("sit");
    await toTheTable(A, B);
    row(true, L + "a friend's tap on the link ends with both at the table", (Date.now() - t0) + " ms");
    const p = await play(A, B, L), end = await Promise.all(phones.map(ph => ph.page.evaluate(async () => { const s = window.__net(), n = s.session(); for(let i = 0; i < 100 && n.pending(); i++) await new Promise(r => setTimeout(r, 50)); return { seq: n.seq(), hash: n.hash(), seat: s.seat, via: s.channel().via() }; })));
    out.link = { ...p.sm, via: end.map(x => x.via) };
    row(end[0].seat === 0 && end[1].seat === 1 && end[0].seq === end[1].seq && !!end[0].hash && end[0].hash === end[1].hash, L + "both phones hold the same game", end[0].seq + " and " + end[1].seq + " moves, met " + end.map(x => x.via).join(" and "));
  });
}
/* the page's own server module, as the page itself opens it */
const DOOR = `async () => { const ST = window.DawnServerTable, keep = window.DawnUISession.pageStore(window); return {ST, o: {transport: ST.defaultTransport(window.SERVER_TABLE, window), identity: ST.defaultIdentity(window.SERVER_TABLE, keep, window)}}; }`;
const atDoor = (ph, body, x) => ph.page.evaluate(`(async x => { const {ST, o} = await (${DOOR})(); ${body} })(${JSON.stringify(x === undefined ? null : x)})`);
const moduleUp = ph => ph.page.waitForFunction(() => !!window.DawnServerTable && !!window.DawnUISession && !!window.SERVER_TABLE);
/* two phones sign in by the page's own module; the first is named and mints a code */
async function signIn(A, B, liveName, got){
  await Promise.all([A, B].map(moduleUp));
  const named = await atDoor(A, "return (await ST.setName(o, x)).name;", liveName);
  got.code = (await atDoor(A, "return (await ST.recoveryMint(o)).code;")).trim();
  row(named === liveName && /^[A-HJ-KM-NP-Z2-9]{5}(-[A-HJ-KM-NP-Z2-9]{5}){2}$/.test(got.code), "players: one took a name and got a recovery code (three groups of five)", "name " + liveName);
  const second = await atDoor(B, "return o.identity.token();");
  got.tokens = [await phoneToken(A.page), second || await phoneToken(B.page)];
  row(!!got.tokens[0] && !!got.tokens[1] && got.tokens[0] !== got.tokens[1], "players: both phones signed in (no email, no password)");
}
/* (g) A TOURNAMENT'S ROOM (B10, server/cuproom.js) over HTTPS, no sign-in: two sit down, it begins, a ban stays secret, a wrong key hears nothing, and both leave. One shut room stays behind for two days, as a closed table does. */
async function cupOverHttp(cfg, row){
  const post = q => functionPost(cfg)({ op: "cup", v: 1, ...q }), claim = () => require("crypto").randomBytes(16).toString("hex");
  const a = await post({ do: "open", n: 4, name: "Livecheck A", claim: claim(), secs: 0 }); row(a.ok === true && a.seat === 0 && !!a.key, "tournament: a room of four opens", a.ok ? "" : JSON.stringify(a)); if(!a.ok) return;
  const b = await post({ do: "sit", cup: a.cup, name: "Livecheck B", claim: claim() }), A = { cup: a.cup, seat: 0, key: a.key }, B = { cup: a.cup, seat: b.seat, key: b.key }; row(b.ok === true && b.seat === 1 && !!b.key && b.key !== a.key, "tournament: the link's code brings a second player to a chair");
  const no = await post({ do: "start", ...B }), go = await post({ do: "start", ...A }); row(no.refused === "host" && go.ok === true && go.room.chairs.filter(c => c && c.bot).length === 2, "tournament: only the host begins, and the computer takes the empty chairs", JSON.stringify([no.refused, go.refused]));
  const hero = go.ok && go.room.state.pool[0], w = await post({ do: "say", ...A, w: { k: "ban", x: hero } }), l = await post({ do: "look", ...B }); row(w.ok === true && w.mine.ban && w.mine.ban.x === hero && l.ok === true && !!l.room.state.bans.c[0] && l.room.state.bans.o[0] == null && !l.mine.ban, "tournament: a ban is heard, and stays secret until all are in");
  const bad = await post({ do: "look", ...A, key: b.key }), out1 = await post({ do: "say", ...B, w: { k: "out" } }), out2 = await post({ do: "say", ...A, w: { k: "out" } }), end = await post({ do: "look", ...A }); row(bad.refused === "auth" && out1.ok === true && end.refused === "no-cup", "tournament: another chair's key opens nothing, and the room shuts behind the last one", JSON.stringify([bad.refused, out1.ok, out2.ok, end.refused]));
  const line = await post({ do: "line" }), nobody = await post({ do: "enter", claim: claim() }); row(line.ok === true && Number.isInteger(line.n) && line.n >= 0 && line.n <= 8 && Object.keys(line).sort().join() === "n,ok" && !nobody.ok && !nobody.key, "tournament, ranked: the door is told how many wait and no more, and nobody sits down without a sign-in", JSON.stringify([line, nobody.refused]));
}
async function recovery(C, D, liveName, got){
  const redeem = ph => atDoor(ph, "try { return {name: (await ST.recoveryRedeem(o, x)).name}; } catch(e){ return {why: e.why || String(e)}; }", got.code.toLowerCase().replace(/-/g, " "));
  await moduleUp(C);
  const back = await redeem(C), tok = await phoneToken(C.page);
  row(back.name === liveName, "recovery: a third fresh phone redeemed the host's code and is that player", JSON.stringify(back));
  row(!!tok && tok !== got.tokens[0] && (await atDoor(C, "return (await ST.whoAmI(o)).name;")) === liveName, "recovery: it keeps a sign-in of its own, and the server knows it by that name");
  const no = await redeem(D);
  row(no.why === "recovery", "recovery: the same code typed again is refused, and the server says no more than that", JSON.stringify(no));
}

async function twoPhones(cfg){
  try { require("playwright"); } catch(e){ return row(false, "playwright resolves", "set NODE_PATH to a playwright install"); }
  const { browser, proxy } = await launchBrowser(), got = { tokens: [], code: null }, liveName = "Lc" + Date.now().toString(36).slice(-8);
  const mk = async (list, name, url) => { const ph = await openPhone(browser, name, { proxy, url }); list.push(ph);
    if(THR > 1) await (await ph.ctx.newCDPSession(ph.page)).send("Emulation.setCPUThrottlingRate", { rate: THR }); return ph; };
  const tried = (what, f) => f().catch(e => row(false, what, String(e && e.message || e).split("\n")[0]));
  try {
    await tried("tournament check", () => cupOverHttp(cfg, row));
    const late = [], ours = [];
    await Promise.all([linkPair(mk), (async () => { const [A, B] = await Promise.all(["named", "nameless"].map(n => mk(ours, n, PLAY("?screen=c4&pace=0")))); await tried("sign-in", () => signIn(A, B, liveName, got)); })()]);
    const [C, D] = await Promise.all(["third", "fourth"].map(n => mk(late, n, PLAY("?screen=c4&pace=0")))); await moduleUp(D);
    if(row(got.tokens.length === 2 && got.tokens.every(Boolean), "two sign-ins to ask the function with")){
      await tried("ranked check", () => rankedLight(cfg, got.tokens));
      await tried("ladder check", () => ladderOverHttp(cfg, got.tokens, row));
      await tried("seek check", () => seekOverHttp(cfg, got.tokens, row));
    }
    await tried("ladder: the page's Ladder", () => ladderScreen(C));
    if(got.code && got.tokens[0]) await tried("recovery check", () => recovery(C, D, liveName, got));
    await quiet(late.concat(ours), "the four single phones: ");
  } finally { await browser.close().catch(() => {}); }
}

module.exports = { ladderOverHttp, seekOverHttp, cupOverHttp, makeRow, wait, fetchT, launchBrowser, phoneToken, functionPost, pageAndScripts, health, PAGE_URL, siteText };
if(require.main === module) (async () => {
  const t0 = Date.now();
  console.log("livecheck " + PAGE_URL + "  (" + new Date().toISOString() + ")");
  const p = await pageAndScripts().catch(e => { row(false, "live page fetch", String(e && e.message || e)); return null; });
  const cfg = await health(p).catch(e => { row(false, "function health", String(e && e.message || e)); return null; });
  if(process.argv.includes("--load-only")) console.log("      (--load-only: the phones are skipped: they need the live function)");
  else if(p) await twoPhones(cfg).catch(e => row(false, "two-phone check", String(e && e.stack || e).split("\n").slice(0, 3).join(" | ")));
  else row(false, "two-phone check", "skipped: no live page");
  console.log((R.st.failed ? "FAILED: " + R.st.failed + " check(s)" : "ALL PASS") + "  in " + Math.round((Date.now() - t0) / 1000) + " s");
  if(JSON_OUT) console.log("JSON " + JSON.stringify(out));
  setTimeout(() => process.exit(R.st.failed ? 1 : 0), 200);
})();
