#!/usr/bin/env node
/* ============================================================
   THE RECORD DRIVE — CRESCENDO's meta layer (ui/circuit-view.js, ui/circuit-play.js, the hooks in ui/select.js, ui/flow.js and ui/app.js) in Chromium AND
   WebKit, at 375x548 · 393x660 · 430x932 · 393x852.

   BOXES   each Circuit screen of play.html is matched box for box to its mockup (docs/crescendo/mockups/circuit-N-*.html?v=…&noframe, the same
           viewport): the named elements (the mockup's own classes) compared within TOL px. The app is fed a FIXTURE the way a phone would be: a
           Circuit store written by ui/circuit.js's own `record`, the server cache, and a fake server transport (window.__dawnServerTransport,
           the seam engine/servertable.js reads). A box the app draws differently ON PURPOSE is listed under DIFFERENCES.
           The record's two sides (J563, v9.89) were never drawn as mockups: C1 and C3 are counted (`has`) and held to the phone's rules.
   PHONE   every screen: no page scroll, taps >= 44x44, no text under 11 px; every Back in the bottom 40% (ALPHA §3, v7.40).
   FLOWS   the real thing, by taps: the daily (the select's tile -> C8 -> F4 fixed -> table -> concede -> F7 + plate -> the store holds the official loss, the
           record and C8 show it), PEOPLE (the doors -> their record -> the ladder, and back), THE FIELD (C7 -> a half -> F4 "You chose" -> table), a Dummy game recorded as "plain", erase, and the
           result plate's ranked / beats variants mounted through the real F7 Result component with a model (the plate's own pure kit).
   RUN     node tools/ui-circuit-drive.js [--chromium-only] [--verbose] [--only boxes|flows] [--screen C1] [--shots DIR] [--art]
   DEPS    as tools/ui-flow-drive.js (PAGE_DEPS, NODE_PATH, /opt/pw-webkit).
   ============================================================ */
const path = require("path");
const F = require("./ui-flow-drive.js");
const D = require("./ui-drive.js");
const { MEASURE, PHONE, settle, tapB, PLAY, MOCK } = F;
const { webkitBinary, launch } = D;
const ROOT = path.join(__dirname, "..");
const VIEWPORTS = [[375, 548], [393, 660], [430, 932], [393, 852]];
const TOL = 1.5;
const OPT = { shots: null, art: false };   /* --shots DIR --art: a PNG of every screen the box run reaches, with the real card faces */

/* ---------- the fixtures: a store the Circuit's own rules wrote, the server's cache, a fake server ---------- */
const W = require("../test/helpers/extract").loadData();
global.window = global; Object.assign(global, { DawnRNG: require("../engine/rng.js") });
const CC = require("../ui/circuit.js");
const H = W.HEROES;
const NOW = Date.now(), DAY = 86400000, M0 = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
function mk(i, kind, me, foe, result, turns, life, at, extra){
  return Object.assign({ id: "fx" + i, at, kind, me, foe, level: kind === "dummy" || kind === "friend" || kind === "ranked" ? null : "sharp", result, how: "life", turns, life, first: i % 2, seed: kind === "friend" || kind === "ranked" ? null : String(100 + i), dv: "sage-v19" }, extra || {});
}
function fixtureStore(){
  let s = CC.empty("d_fixture");
  const gs = [
    mk(1, "ai", "iyslander", "kayo", "w", 6, [11, 0], M0 + DAY - 12 * 3600e3 - 5 * 60e3 > NOW ? NOW - 60e3 : NOW - 60e3),
    mk(2, "ai", "gravy", "fai", "w", 9, [7, 0], NOW - 120e3),
    mk(3, "road", "viserai", "enigma", "l", 8, [0, 4], NOW - 180e3),
    mk(4, "ai", "kayo", "dash", "w", 12, [4, 0], M0 - 3 * 3600e3),
    mk(5, "ranked", "iyslander", "blaze", "w", 11, [3, 0], M0 - 4 * 3600e3, { rating: { from: 1234, to: 1248 } }),
    mk(6, "dummy", "iyslander", "dummy", "w", 5, [20, 0], M0 - 5 * 3600e3),
    mk(7, "ai", "dorinthea", "bravo", "d", 31, [4, 4], M0 - 6 * 3600e3, { how: "stalemate" }),
    mk(8, "friend", "blaze", "arakni", "w", 9, [5, 0], M0 - DAY - 3 * 3600e3),
    mk(9, "ai", "viserai", "viserai", "w", 14, [1, 0], M0 - DAY - 4 * 3600e3),   /* a mirror (T1: the tutorial), the C1 "Mirror, fastest win" tile */
    mk(10, "ai", "iyslander", "viserai", "l", 10, [0, 6], M0 - DAY - 5 * 3600e3)
  ];
  gs.forEach(g => { const r = CC.record(s, g, H); if (r) s = r.store; });
  return JSON.stringify(Object.assign({}, s, { flag: undefined }));
}
/* the phone's own receipt (game 5) stands at a time of the DAY, the server's ten at times before NOW: at 16:00 two of them met, and the page rightly told one game (v9.96) */
const apart = t => Math.abs(t - (M0 - 4 * 3600e3)) < 600e3 ? t - 1200e3 : t;
const mineRows = [14, -12, 16, 13, -15, 15, -9, 14, -13, 17].map((c, i) => ({ hero: "iyslander", foeHero: "blaze", foe: "Orrin K.", result: c > 0 ? "won" : "lost", how: "life", change: c, at: apart(NOW - (i + 1) * 7200e3) }));
const sum = mineRows.reduce((a, x) => a + x.change, 0);
const YOU = { name: "Kestrel", rating: 1248, games: 21, wins: 7, losses: 4, draws: 0, listed: true, rank: 12, toGo: 0 };
const CACHE = JSON.stringify({ v: 1, at: NOW, you: YOU, mine: mineRows, above: { rank: 11, rating: 1255 } });
const rowsL = [["Marrowgate", 1411, 14, 3, 0], ["Wren Ashby", 1388, 22, 11, 1], ["Quillon", 1371, 9, 2, 0], ["Halloran", 1342, 17, 9, 0], ["Tamsin Vale", 1330, 12, 8, 2], ["Brannock", 1311, 10, 7, 0], ["Ysolde", 1296, 8, 4, 0], ["Orrin K.", 1281, 15, 12, 1], ["Dunmore", 1275, 6, 3, 0], ["Ketterick", 1262, 11, 9, 0], ["Pell", 1255, 5, 3, 0], ["Kestrel", 1248, 7, 4, 0], ["Fenwick", 1239, 6, 6, 0], ["Sorrel", 1226, 4, 3, 0], ["Aldous Reed", 1214, 5, 5, 0], ["Maren", 1201, 3, 4, 0]]
  .map((r, i) => ({ rank: i + 1, name: r[0], rating: r[1], games: r[2] + r[3] + r[4], wins: r[2], losses: r[3], draws: r[4] }));
const recent = [[["Orrin K.", "Kestrel"], ["blaze", "iyslander"], 0, "life", 3], [["Marrowgate", "Halloran"], ["viserai", "dash"], 0, "life", 11], [["Pell", "Sorrel"], ["kayo", "fai"], null, "stalemate", 40],
  [["Wren Ashby", "Tamsin Vale"], ["enigma", "bravo"], 0, "concession", 60], [["Quillon", "Fenwick"], ["dorinthea", "gravy"], 0, "life", 120]].map(r => ({ names: r[0], heroes: r[1], winner: r[2], how: r[3], at: NOW - r[4] * 60e3 }));
function ladderAnswer(v){
  const base = { ok: true, floor: 3, cap: 50, ladder: rowsL, recent };
  if (v === "empty") return { ...base, ladder: [], recent: [] };
  if (v === "signedout") return base;
  if (v === "provisional") return { ...base, you: { name: "Kestrel", rating: 1216, games: 2, wins: 2, losses: 0, draws: 0, listed: false, rank: null, toGo: 1 } };
  if (v === "season") { const day = 864e5, one = { n: 1, from: NOW - 50 * day, to: NOW + 39.5 * day };   /* B9: the second season ran out of nothing yet; Season 0 is over */
    return { ...base, season: one, you: { ...YOU, finishes: [{ n: 0, rank: 2 }] }, mine: mineRows, past: { 0: { ok: true, floor: 3, cap: 50, ladder: rowsL.slice(3, 6).map((r, i) => ({ ...r, rank: i + 1 })), recent: [], season: { n: 0, from: null, to: one.from } } } }; }
  return { ...base, you: YOU, mine: mineRows };
}
/* runs in the page BEFORE its scripts: the store, the cache, the last choices, and the fake server (mode: ok | signedout | empty | provisional | fail | hang) */
const INIT = ({ store, cache, mode, ans, crowd }) => {
  try {
    localStorage.clear();
    localStorage.setItem("dawnblade.crescendo.last", JSON.stringify({ hero: "iyslander", foe: "viserai" }));
    if (store) localStorage.setItem("dawnblade.circuit", store);
    if (cache) localStorage.setItem("dawnblade.circuit.cache", cache);
  } catch (e) {}
  window.__dawnServerTransport = { post: env => mode === "fail" ? Promise.reject(new Error("down")) : mode === "hang" ? new Promise(() => {}) : Promise.resolve(env.op === "ladder" ? (window.__asked = (window.__asked || []).concat([env.season]), env.season != null && ans.past ? ans.past[env.season] || { ok: false, refused: "no-season" } : ans) : env.op === "daily" && crowd ? ((window.__daily = window.__daily || []).push(env), { ok: true, day: env.day, n: crowd + (env.key ? 1 : 0), won: 12, turns: 11 }) : { ok: false, refused: "x" }), subscribe: () => () => {} };
};
const initFor = (o) => ({ crowd: o.crowd || 0, store: o.store || null, cache: o.cache || null, mode: o.mode || "ok", ans: o.mode === "fail" || o.mode === "hang" ? null : ladderAnswer(o.mode === "ok" || !o.mode ? "you" : o.mode) });

/* ---------- what is compared ---------- */
const S = (...a) => a;
const FULL = { store: fixtureStore(), cache: CACHE };
const ONE = JSON.stringify(Object.assign({}, CC.record(CC.empty("d_one"), mk(1, "ai", "iyslander", "kayo", "w", 6, [11, 0], NOW - DAY), H).store, { flag: undefined }));   /* a phone that has played: the daily and the record are there from the first game on */
const dayStore = (r, how) => { const t = CC.dailyDeal(CC.dayOf(NOW), H); return JSON.stringify(Object.assign({}, CC.record(CC.empty("d_day"), mk(1, "daily", t.me, t.foe, r, 14, r === "w" ? [3, 0] : [0, 6], NOW - 60e3, { day: t.day, ...(how ? { how } : {}) }), H).store, { flag: undefined })); };   /* a phone that has played today's deal */
const TOP = S(".cx-seg", ".cx-seg button");   /* Back names its door since v9.92: peopleFlow holds it */   /* the head's own words changed with the two sides */
const PEOPLE = "&side=people";
const SCREENS = [
  { id: "C1 solo", app: "?screen=c1", root: ".c1", fx: FULL, has: { ".cx-seg button": 3, ".cx-card": 3, '[data-b="field-door"]': 1, ".dots17 i": H.length, ".rowl": 2, ".tile2": 6, '.sides button': 2, ".cx-back.to": 1, ".gm": 5, '[data-b="erase"]': 1, '[data-b="see-ladder"],[data-b="ladder"]': 0, ".mv": 0 } },
  { id: "C1 people", app: "?screen=c1" + PEOPLE, root: ".c1", fx: FULL, has: { ".cx-seg button": 2, ".cx-card": 2, '[data-b="ranked-card"]': 1, '[data-b="ladder"]': 1, '[data-b="field-door"]': 0, ".rowl": 2, ".tile2": 6, '.sides button': 2, ".cx-back.to": 1, ".gm": 2, '[data-b="erase"]': 0 } },
  { id: "C1 new", app: "?screen=c1", root: ".c1", fx: {}, has: { ".empty": 1, '[data-b="field-door"]': 1, ".hub .btn": 1, ".tile2": 0 } },
  { id: "C1 new people", app: "?screen=c1" + PEOPLE, root: ".c1", fx: {}, has: { ".empty": 1, '[data-b="see-ladder"]': 1, ".hub .btn": 1, ".tile2": 0 } },
  { id: "C1 signedout", app: "?screen=c1" + PEOPLE, root: ".c1", fx: { store: FULL.store }, has: { ".empty": 0, '[data-b="see-ladder"]': 1, '[data-b="ladder"]': 0 } },
  { id: "C1 manage", mock: "circuit-1-record.html?v=manage", app: "?screen=c1", root: ".c1", fx: FULL, steps: [["save"]], sel: S(".scrimf", ".sheet.cs", ".sheet .ttl2", ".sheet .btn") },
  { id: "C1 erase", mock: "circuit-1-record.html?v=erase", app: "?screen=c1", root: ".c1", fx: FULL, steps: [["erase"]], sel: S(".scrimf", ".sheet.cs", ".sheet .ttl2", ".sheet .btn") },
  { id: "C2 list", mock: "circuit-2-heroes.html?v=list", app: "?screen=c2", root: ".c2", fx: FULL, sel: S(...TOP, ".hrow", ".pips", ".dayh") },
  { id: "C2 sheet", mock: "circuit-2-heroes.html?v=sheet", app: "?screen=c2", root: ".c2", fx: FULL, steps: [["hero-iyslander"]], sel: S(".scrimf", ".sheet.cs", ".ban", ".ban .ib", ".thr", ".fg .f", ".sitbar .btn") },
  { id: "C2 empty", mock: "circuit-2-heroes.html?v=empty", app: "?screen=c2", root: ".c2", fx: {}, sel: S(...TOP, ".cx-card", ".hrow") },
  { id: "C3 solo", app: "?screen=c3", root: ".c3", fx: FULL, has: { ".fc": 4, ".gm": 8 } },   /* All, Daily, and from before: a Road and a Dummy game are kept */
  { id: "C3 people", app: "?screen=c3" + PEOPLE, root: ".c3", fx: FULL, has: { ".fc": 3, ".gm": 2 } },
  { id: "C3 friends", app: "?screen=c3" + PEOPLE, root: ".c3", fx: FULL, steps: [["chip-friend"]], has: { ".gm": 1 } },
  { id: "C3 ranked", app: "?screen=c3" + PEOPLE, root: ".c3", fx: FULL, steps: [["chip-ranked"]], has: { ".note": 1, ".gm": 11 } },   /* the server's ten and this phone's own receipt */
  { id: "C3 empty", app: "?screen=c3", root: ".c3", fx: {}, has: { ".fc": 2, ".empty": 1, ".hub .btn": 1 } },
  { id: "C3 detail", mock: "circuit-3-games.html?v=detail", app: "?screen=c3", root: ".c3", fx: FULL, steps: [["game"]], sel: S(".scrimf", ".sheet.cs", ".sheet .rs", ".sheet .btn"), skip: { ".sheet.cs": "the app's detail sheet is as tall as the game's own lines (an AI game with a deal to replay has the mockup's five lines and two buttons; the first row is a different game)" } },
  { id: "C4 you", mock: "circuit-4-ladder.html?v=you", app: "?screen=c4", root: ".c4", fx: { mode: "ok" }, sel: S(".cx-back", ".hdr h1", ".cx-seg", ".cx-card", ".nn", ".lr") },
  { id: "C4 provisional", mock: "circuit-4-ladder.html?v=provisional", app: "?screen=c4", root: ".c4", fx: { mode: "provisional" }, sel: S(".cx-seg", ".cx-card", ".lr") },
  { id: "C4 signedout", mock: "circuit-4-ladder.html?v=signedout", app: "?screen=c4", root: ".c4", fx: { mode: "signedout" }, sel: S(".cx-seg", ".cx-card", ".cx-card .btn", ".lr") },
  { id: "C4 latest", mock: "circuit-4-ladder.html?v=latest", app: "?screen=c4", root: ".c4", fx: { mode: "ok" }, steps: [["tab-latest"]], sel: S(".cx-seg", ".cx-card", ".lg") },
  { id: "C4 empty", mock: "circuit-4-ladder.html?v=empty", app: "?screen=c4", root: ".c4", fx: { mode: "empty" }, sel: S(".cx-seg", ".cx-card", ".empty", ".hub .btn") },
  { id: "C4 loading", mock: "circuit-4-ladder.html?v=loading", app: "?screen=c4", root: ".c4", fx: { mode: "hang" }, sel: S(".cx-seg", ".lr", ".skel") },
  { id: "C4 fail", mock: "circuit-4-ladder.html?v=fail", app: "?screen=c4", root: ".c4", fx: { mode: "fail" }, sel: S(".cx-seg", ".note", ".hub .btn") },
  { id: "C7 field", mock: "circuit-7-field.html?v=fresh", app: "?screen=c7", root: ".c7", fx: {}, sel: S(".hdr h1", ".bar2", ".bar2 .tr", ".fsc", ".fq.corner", ".fq.fhd", ".fq.frw", ".fhalf", ".fsel", ".hub .btn") },
  { id: "C8 open", mock: "circuit-8-daily.html?v=open", app: "?screen=c8", root: ".c8", fx: {}, sel: S(".hdr h1", ".faces", ".face", ".vsm", ".rl", ".week", ".wd", ".hub .btn"), skip: { ".rl": "the first-player sentence wraps with the day's heroes' names" } },
  /* how everybody did (v9.95): the longest sentence each face of the page can carry, in five figures */
  { id: "C8 crowd", app: "?screen=c8", root: ".c8", fx: { crowd: 48212 }, has: { '[data-b="crowd"]': 1, ".rl": 3, ".wd": 7, ".hub .btn": 1 } },
  { id: "C8 crowd, lost", app: "?screen=c8", root: ".c8", fx: { crowd: 48212, store: dayStore("l") }, has: { '[data-b="crowd"]': 0, ".rs": 1, ".wd": 7, ".hub .btn": 2 }, says: { ".lead .mono": / won$/ } },
  { id: "C8 conceded", app: "?screen=c8", root: ".c8", fx: { crowd: 48212, store: dayStore("l", "concession") }, has: { ".rs": 1 }, says: { ".lead .mono": /^You conceded$/ } },
  { id: "C8 crowd, won", app: "?screen=c8", root: ".c8", fx: { crowd: 48212, store: dayStore("w") }, has: { '[data-b="crowd"]': 0, ".rs": 1, ".wd": 7, ".hub .btn": 2 } }
];

async function openApp(pw, browser, engine, vp, url, fx, errors){
  const arg = initFor(fx || {});
  const wrapped = `(${INIT.toString()})(${JSON.stringify(arg)})`;
  return D.openPage(pw, browser, engine, vp, PLAY + url, errors, OPT.art, new Function(wrapped));
}
async function runBoxes(pw, browser, engine, vp, sc, diffsSeen){
  const errors = [], bad = [], sel = (sc.sel || []).filter(s => !(sc.skip && sc.skip[s] === ""));
  let M = null;
  if (sc.mock) {
    const mk0 = await D.openPage(pw, browser, engine, vp, MOCK(sc.mock) + (sc.mock.includes("?") ? "&" : "?") + "noframe", errors, false, null);
    await settle(mk0.page, 400); M = await mk0.page.evaluate(MEASURE, { root: sc.root, sel }); await mk0.context.close();
  }
  const a = await openApp(pw, browser, engine, vp, sc.app, sc.fx, errors);
  let L = null, phone = [], n = 0;
  try {
    await settle(a.page, 500);
    for (const st of sc.steps || []) { await tapB(a.page, st[0]); await a.page.waitForTimeout(150); }
    await settle(a.page, 400);
    if (sc.mock) L = await a.page.evaluate(MEASURE, { root: sc.root, sel });
    for (const k of Object.keys(sc.says || {})) { n++; const t = await a.page.evaluate(q => (document.querySelector(q) || {}).textContent || "", sc.root + " " + k); if (!sc.says[k].test(t.trim())) bad.push(`${k} says "${t}"`); }
    for (const k of Object.keys(sc.has || {})) { n++; const c = await a.page.evaluate(([r, k]) => document.querySelectorAll(k.split(",").map(x => r + " " + x).join()).length, [sc.root, k]); if (c !== sc.has[k]) bad.push(`${k}: ${c}, want ${sc.has[k]}`); }
    phone = await a.page.evaluate(PHONE, sc.root);
    (await a.page.evaluate(F.ZONE, { prim: [], back: false })).bad.forEach(b => phone.push("thumb zone (ALPHA §3): " + b));   /* Back never at the top */
    if (OPT.shots) { require("fs").mkdirSync(OPT.shots, { recursive: true }); await a.page.screenshot({ path: path.join(OPT.shots, `${sc.id.replace(/\W+/g, "-")}-${engine}-${vp[0]}.png`) }); }
  } catch (e) { bad.push("could not reach the screen: " + e.message.split("\n")[0]); }
  await a.context.close();
  let worst = 0, wn = "";
  if (L) {
    if (M.missing || L.missing) bad.push(`${sc.root} missing (${M.missing ? "mockup" : "app"})`);
    else for (const s of sel) {
      const m = M.boxes[s], l = L.boxes[s];
      if (sc.skip && sc.skip[s]) { diffsSeen.add(`${sc.id} ${s}: ${sc.skip[s]}`); continue; }
      if (m.length !== l.length) { bad.push(`${s}: ${l.length} in the app, ${m.length} in the mockup`); continue; }
      m.forEach((mb, i) => { n++; const d = Math.max(...mb.map((v, k) => Math.abs(v - l[i][k]))); if (d > worst) { worst = d; wn = `${s}[${i}]`; }
        if (d > TOL) bad.push(`${s}[${i}] off by ${d.toFixed(1)}px  app [${l[i].map(v => v.toFixed(1))}] mock [${mb.map(v => v.toFixed(1))}]`); });
    }
  }
  phone.forEach(p => bad.push("phone: " + p));
  errors.forEach(e => bad.push(e));
  return { bad, n, worst, wn };
}

/* ---------- FLOWS: by taps, the real games ---------- */
const STORE = page => page.evaluate(() => { try { return JSON.parse(localStorage.getItem("dawnblade.circuit") || "null"); } catch (e) { return null; } });
async function flows(pw, browser, engine, vp){
  const errors = [], bad = [], steps = [], ok = s => steps.push(s);
  const a = await openApp(pw, browser, engine, vp, "?screen=sel", { store: ONE, crowd: 31 }, errors), page = a.page, says = (q, re, what) => page.waitForFunction(([q, re]) => { const e = document.querySelector(q); return e && new RegExp(re).test(e.textContent); }, [q, re], { timeout: 6000 }).then(() => ok(what), async () => bad.push(what + ": " + JSON.stringify(await page.evaluate(q => (document.querySelector(q) || {}).textContent, q))));
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); ok(what); } catch (e) { bad.push(`${what}: ${q} never appeared`); throw new Error("stop"); } };
  try {
    await settle(page, 300);
    await need('[data-b="sel-daily"]', "today's challenge is a tile among the portraits");
    const daily = await page.evaluate(() => { const D = window.DawnCircuit; return D.dailyDeal(D.dayOf(), window.HEROES); });
    const tile = await page.evaluate(() => { const e = document.querySelector('[data-b="sel-daily"]'), r = e.getBoundingClientRect(); return { say: e.getAttribute("aria-label"), faces: e.querySelectorAll("i.hero").length, w: r.width, h: r.height, mark: !!e.querySelector(".rs") }; });
    if (tile.faces !== 2 || tile.w < 44 || tile.h < 44 || tile.mark || !/^Today's challenge: .+ against .+[^,]$/.test(tile.say)) bad.push("the daily's tile: " + JSON.stringify(tile));
    await tapB(page, "sel-daily"); await need('[data-b="c8"]', "the tile -> Today's challenge (C8)");
    await tapB(page, "back"); await need('[data-b="select"]', "C8's Back -> the select"); await tapB(page, "sel-daily"); await need('[data-b="c8"]', "and in again");
    await says('[data-b="crowd"]', "^ 31 have played today\\. 12 won\\.$", "before you play: how many have, and how many won");
    /* left is whoever goes first (RULING, user, 2027-01-02): today's deal, and the same page with the coin the other way */
    const stands = () => page.evaluate(() => { const x = q => document.querySelector(".c8 .face." + q).getBoundingClientRect().left; return x("me") < x("them"); });
    if ((await stands()) !== (daily.first === 0)) bad.push("the daily's faces stand on the wrong sides");
    await page.evaluate(() => { const C = window.DawnCircuit, f = C.dailyDeal; C.dailyDeal = (...a) => { const d = f(...a); return { ...d, first: 1 - d.first }; }; window.__undeal = () => { C.dailyDeal = f; }; });
    await tapB(page, "back"); await need('[data-b="select"]', "back once more"); await tapB(page, "sel-daily"); await need('[data-b="c8"]', "the other coin");
    if ((await stands()) !== (daily.first !== 0)) bad.push("the coin the other way, and the faces stay where they are"); else ok("the faces stand by who goes first");
    await page.evaluate(() => window.__undeal()); await tapB(page, "back"); await need('[data-b="select"]', "and back"); await tapB(page, "sel-daily"); await need('[data-b="c8"]', "to today's deal");
    await tapB(page, "play"); await need('[data-b="sitdown"]', "C8 -> F4 (fixed)");
    const f4 = await page.evaluate(() => ({ hits: document.querySelectorAll(".f4 .hit").length, gear: !!document.querySelector('[data-b="gear"]'), label: (document.querySelector('[data-b="sit-label"]') || {}).textContent, slab: (document.querySelector('[data-b="slab"]') || {}).textContent, swap: document.querySelectorAll(".f4 .swap").length }));
    if (f4.hits || f4.swap) bad.push("the daily's F4 is not fixed: " + JSON.stringify(f4));
    if (!f4.gear) bad.push("the daily's F4 offers no Deck: sideboarding is on at the Daily (M8, J8)");
    if (!/Today/.test(f4.label || "")) bad.push("F4 label is " + JSON.stringify(f4.label));
    if (!/goes first|You go first/.test(f4.slab || "")) bad.push("F4 slab is " + JSON.stringify(f4.slab));
    await page.waitForTimeout(2600);
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "F4 -> the table", 15000);
    const heroes = await page.evaluate(() => { const s = window.DawnUIApp.session(); return { me: s.heroKeys[0], foe: s.heroKeys[1], seed: s.pick.seed, first: s.state().firstPlayer, search: s.pick.search }; });
    if (heroes.me !== daily.me || heroes.foe !== daily.foe || heroes.seed !== daily.seed || heroes.first !== daily.first || !heroes.search) bad.push("the table is not the deal: " + JSON.stringify({ heroes, daily }));
    else ok("the table is today's deal (" + daily.me + " vs " + daily.foe + ", seed, first, Sharp)");
    await tapB(page, "hub-left"); await need('[data-b="row-concede"]', "menu opens");
    if (await page.evaluate(() => !!document.querySelector('[data-b="row-coach"]'))) bad.push("Coach's call is offered at the daily");
    if (!/official try/.test(await page.evaluate(() => { document.querySelector('[data-b="row-concede"]').click(); return new Promise(r => setTimeout(() => r(document.body.textContent), 150)); }))) bad.push("the concede copy does not say it counts");
    await tapB(page, "concede"); await need('[data-b="continue"]', "concede -> the KO frame", 12000);
    await tapB(page, "continue"); await need('[data-b="plate"]', "the pad shows the plate");
    await says('[data-b="plate"]', "32 have played today\\. 12 won\\. Winning took 11 turns on average\\.", "the plate says how everybody did, this phone among them");
    const sent = await page.evaluate(() => window.__daily.filter(q => "key" in q)); if (sent.length !== 1 || Object.keys(sent[0]).sort().join() !== "day,key,op,r,turns" || sent[0].r !== "l" || !/^[0-9a-f]{32}$/.test(sent[0].key)) bad.push("the official try goes out once, with no name on it: " + JSON.stringify(sent)); else ok("the official try went out once, with no name on it");
    const rec = await STORE(page);
    const day = await page.evaluate(() => window.DawnCircuit.dayOf());
    if (!rec || rec.games.length !== 2 || rec.games[1].kind !== "daily" || rec.games[1].result !== "l" || rec.games[1].how !== "concession" || !rec.marks.days[day] || rec.games[1].seed !== daily.seed) bad.push("the store did not take the official loss: " + JSON.stringify(rec && rec.games));
    else ok("the store holds ONE game more: the daily, lost by concession, official, with the deal's seed");
    if (!(await page.waitForFunction(() => JSON.parse(localStorage.getItem("dawnblade.circuit")).games[1].num, null, { timeout: 15000 }).then(() => true, () => false))) bad.push("the game's own numbers never came into the record"); else ok("its four numbers follow a moment later");
    const bt = await page.evaluate(() => [...document.querySelectorAll('.acts2 .btn')].map(b => b.textContent.trim()).join("|"));
    if (!/^Look back\|Share\|Leave\|Practice this deal$/.test(bt)) bad.push("daily-loss buttons: " + bt);
    await tapB(page, "leave"); await need('[data-b="title"]', "LEAVE -> title");
    await tapB(page, "play"); await need('[data-b="select"]', "title -> Single player");
    const lost = await page.evaluate(() => { const e = document.querySelector('[data-b="sel-daily"]'); return [e.getAttribute("aria-label").split(", ")[1], (e.querySelector(".rs") || {}).textContent]; });
    if (lost.join() !== "lost,L") bad.push("the played daily's tile says " + lost.join());
    await tapB(page, "sel-record"); await need('[data-b="c1"][data-side="solo"]', "the select -> Your record (C1)");
    if ((await page.evaluate(() => document.querySelectorAll(".c1 .gm").length)) !== 2) bad.push("C1 does not list the game just recorded");
    await tapB(page, "tab-c3"); await need('[data-b="c3"]', "C1 -> Games (C3)");
    await tapB(page, "game"); await need('[data-b="detail-sheet"]', "C3 -> the game's detail");
    await tapB(page, "replay"); await need('[data-b="sitdown"]', "PLAY THIS DEAL AGAIN -> F4");
    await tapB(page, "back"); await need('[data-b="c8"]', "F4 back -> C8 (the daily's own door)");
    await says('[data-b="foot"]', "have played today\\. 12 won\\. Winning took 11 turns on average\\.$", "and the day's own page says it too");
    if (await page.evaluate(() => window.__daily.filter(q => "key" in q).length) !== 1) bad.push("the official try was sent again");
    /* a win's third button is the way on: the select it came from */
    const on = await page.evaluate(() => { let went = 0; const D = window.DawnCircuit, s = D.load(), d = D.dayOf(), g = { id: "k", kind: "daily", day: d, me: "kayo", foe: "fai", result: "w", turns: 7, life: [5, 0] };
      s.marks.days[d] = { r: "w", turns: 7, life: 5, me: "kayo", foe: "fai" }; const k = window.DawnUICircuitPlay.resultKit({ kind: "daily", game: g, store: s, events: [{ t: "daily", r: "w", turns: 7 }], hooks: { onSolo: () => went++ } }); k.acts.c.onClick(); return [k.acts.c.label, went]; });
    if (on.join() !== "Single player,1") bad.push("a won daily's way on: " + on.join()); else ok("a won daily goes back to Single player");
  } catch (e) { if (e.message !== "stop") bad.push(String(e.message).split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}
/* THE FIELD (M7c): C7 -> a half (Kayo vs Enigma, going second) -> FIGHT -> F4 ("You chose", no coin) -> the table; a Dummy game kept as
   "plain", then ERASE */
async function fieldFlow(pw, browser, engine, vp){
  const errors = [], bad = [], steps = [], ok = s => steps.push(s);
  const a = await openApp(pw, browser, engine, vp, "?screen=c7", {}, errors), page = a.page;
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); ok(what); } catch (e) { bad.push(`${what}: ${q} never appeared`); throw new Error("stop"); } };
  try {
    await settle(page, 300);
    const n = await page.evaluate(() => (window.HEROES || []).length);
    const g = await page.evaluate(() => ({ halves: document.querySelectorAll(".c7 .fhalf").length, green: document.querySelectorAll(".c7 .fhalf.g").length,
      fight: document.querySelector('[data-b="fight"]').disabled }));
    if (g.halves !== n * n * 2) bad.push(`${g.halves} halves for ${n} heroes (want ${n * n * 2}, mirrors in)`); else ok(`${g.halves} halves`);
    if (g.green !== 0) bad.push(`${g.green} green halves on a fresh phone`);
    if (!g.fight) bad.push("FIGHT is live before a half is picked");
    /* J39: Back pressed like a finger (real pointer down/up at its box, :active and all), not element.click() — the press nudge once
       set top:2px on the bottom-anchored Back, which leapt to the top and lost its own tap. Sabotaged (the rule restored): this fails. */
    const bb = await page.$eval('.c7 [data-b="back"]', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.mouse.move(bb[0], bb[1]); await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up();
    await need('[data-b="c1"][data-side="solo"]', "C7 Back pressed for real -> the record (J39)", 4000);
    await tapB(page, "field-door"); await need('[data-b="c7"]', "the record -> the field again");
    await tapB(page, "half-kayo-enigma-2");
    const pick = await page.evaluate(() => document.querySelector('[data-b="field-pick"]').textContent);
    if (!/Kayo/.test(pick) || !/Enigma/.test(pick) || !/go second/i.test(pick)) bad.push(`the pick line reads "${pick}"`);
    await tapB(page, "fight"); await need('[data-b="sitdown"]', "C7 -> F4");
    await page.waitForTimeout(2600);
    const seat = await page.evaluate(() => (document.querySelector('[data-b="slab"]') || {}).textContent || "");
    if (!/You chose/.test(seat) || !/Enigma goes first/.test(seat)) bad.push(`F4 seating "${seat}"`);
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "F4 -> table");
    await page.waitForFunction(() => !!window.DawnUIApp.session(), null, { timeout: 9000 });   /* the board paints a moment before the session is named (an effect) */
    const t = await page.evaluate(() => { const s = window.DawnUIApp.session(); return [s.heroKeys[0], s.heroKeys[1]]; });
    if (t[0] !== "kayo" || t[1] !== "enigma") bad.push("the field table is " + t.join(" vs "));
    /* v9.22: a device's first three results ask "Was anything unclear?" in the plain line's place (tools/ui-front-drive.js holds that); this one has answered */
    await page.evaluate(() => localStorage.setItem("dawnui.asked", "told"));
    await tapB(page, "hub-left"); await need('[data-b="row-concede"]', "menu"); await page.evaluate(() => document.querySelector('[data-b="row-concede"]').click());
    await page.waitForTimeout(150); await tapB(page, "concede"); await need('[data-b="continue"]', "concede -> KO", 12000); await tapB(page, "continue"); await need('[data-b="cap"]', "a loss: nothing earned, the plain line");
    const rec = await STORE(page);
    if (!rec || rec.games.length !== 1 || rec.games[0].kind !== "ai" || rec.games[0].foe !== "enigma" || rec.games[0].first !== 0 || rec.games[0].level !== "sharp") bad.push("field game record: " + JSON.stringify(rec && rec.games));
    else ok("the store holds the field game (Sharp, going second, a loss)");
    /* ERASE */
    await page.evaluate(() => { const E = window.DawnUIApp; });
    await tapB(page, "leave"); await need('[data-b="title"]', "leave");
    await tapB(page, "play"); await need('[data-b="sel-record"]', "title -> Single player");
    await tapB(page, "sel-record"); await need('[data-b="c1"]', "C1"); await tapB(page, "erase"); await tapB(page, "erase-all");
    await page.waitForTimeout(200);
    const after = await page.evaluate(() => [localStorage.getItem("dawnblade.circuit"), document.querySelectorAll(".c1 .empty").length]);
    if (after[0] !== null || after[1] !== 1) bad.push("erase left " + JSON.stringify(after)); else ok("ERASE cleared the store; C1 reads 'starts here'");
    await tapB(page, "back"); await need('[data-b="select"]', "the record's Back -> the select");
    if (await page.evaluate(() => !!document.querySelector('[data-b="sel-daily"],[data-b="sel-record"]'))) bad.push("a phone with no game yet is offered a record or a daily"); else ok("with no game yet the select is heroes alone");
  } catch (e) { if (e.message !== "stop") bad.push(String(e.message).split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}

/* PEOPLE (J563): the record against people stands behind Multiplayer: the doors -> C1 -> Games -> the ladder, and every Back goes the way it came; a game against the computer is on neither page */
async function peopleFlow(pw, browser, engine, vp){
  const errors = [], bad = [], steps = [], ok = s => steps.push(s);
  const a = await openApp(pw, browser, engine, vp, "?screen=doors&pub=0", FULL, errors), page = a.page;
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); ok(what); } catch (e) { bad.push(`${what}: ${q} never appeared`); throw new Error("stop"); } };
  const kinds = () => page.evaluate(() => [...document.querySelectorAll(".cx .gm .ss")].map(e => /AI|Training|Daily|Road/.test(e.textContent) ? "solo" : "people").join());
  try {
    await settle(page, 300); await need('[data-b="door-record"]', "the doors name the record");
    const r = await page.evaluate(() => { const e = document.querySelector('[data-b="door-record"]').getBoundingClientRect(), h = document.querySelector(".doors h1").getBoundingClientRect(); return { h: e.height, w: e.width, right: innerWidth - e.right, off: Math.abs((e.top + e.bottom) / 2 - (h.top + h.bottom) / 2) }; });
    if (r.h < 44 || r.w < 44 || r.right < 0 || r.off > 2) bad.push("the record's word at the doors: " + JSON.stringify(r));
    await tapB(page, "door-record"); await need('[data-b="c1"][data-side="people"]', "the doors -> the record against people");
    if (await kinds() !== "people,people") bad.push("C1's games: " + await kinds());
    await tapB(page, "tab-c3"); await need('[data-b="c3"][data-side="people"]', "-> their games"); if (await kinds() !== "people,people") bad.push("C3's games: " + await kinds());
    /* THE SWITCH (v9.92, the user's wish): one tap between the two sides, the same page on the other one where there is one; and Back says where it goes, and goes there */
    const head = () => page.evaluate(() => { const e = document.querySelector(".cx-back"), r = e.getBoundingClientRect(), on = document.querySelector(".sides button.on"); return [e.textContent.trim(), e.getAttribute("aria-label"), on.textContent, r.right <= innerWidth && r.height >= 44 && e.scrollWidth <= e.clientWidth + 1].join("|"); });
    if (await head() !== "Multiplayer|Back to Multiplayer|Multiplayer|true") bad.push("the head of their side: " + await head());
    await tapB(page, "side-solo"); await need('[data-b="c3"][data-side="solo"]', "the switch keeps the page"); if (await page.evaluate(() => [...document.querySelectorAll(".cx .gm .ss")].some(e => /Friendly|Ranked/.test(e.textContent))) || await head() !== "Single player|Back to Single player|Single player|true") bad.push("after the switch: " + await kinds() + " " + await head());
    await tapB(page, "tab-c2"); await need('[data-b="c2"]', "-> Heroes, which one side has"); await tapB(page, "side-people"); await need('[data-b="c1"][data-side="people"]', "-> the other side's first page"); await tapB(page, "side-solo"); await need('[data-b="c1"][data-side="solo"]', "-> and over again");
    await tapB(page, "back"); await need('[data-b="select"]', "Back follows the switch -> Single player"); await tapB(page, "sel-record"); await need('[data-b="c1"][data-side="solo"]', "-> in again"); await tapB(page, "side-people"); await tapB(page, "tab-c3"); await need('[data-b="c3"][data-side="people"]', "-> their games");
    await tapB(page, "tab-c1"); await need('[data-b="c1"][data-side="people"]', "-> and back"); await tapB(page, "ladder"); await need('[data-b="c4"]', "-> the ladder");
    await tapB(page, "back"); await need('[data-b="c1"][data-side="people"]', "the ladder's Back -> the record it was opened from");
    await tapB(page, "back"); await need('[data-b="doors"]', "the record's Back -> the doors");
    await tapB(page, "back"); await need('[data-b="title"]', "the doors' Back -> the title");
    const links = await page.evaluate(() => [...document.querySelectorAll(".f1 .row3 .link")].map(e => e.textContent.trim()).join("|")); if (links !== "Learn") bad.push("the title's links: " + links);
    await tapB(page, "play"); await need('[data-b="sel-record"]', "-> Single player"); await tapB(page, "sel-record"); await need('[data-b="c1"][data-side="solo"]', "-> the record against the computer");
    if (/people/.test(await kinds())) bad.push("C1 solo's games: " + await kinds());
  } catch (e) { if (e.message !== "stop") bad.push(String(e.message).split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}

/* SEASONS (B9): the ladder names the running season and its days, the one before is read when it is looked at and shows nobody's own place, and a finish stays on the player's line */
async function seasonFlow(pw, browser, engine, vp){
  const errors = [], bad = [], steps = [], want = (c, m, more) => c ? steps.push(m) : bad.push(m + (more ? ": " + JSON.stringify(more) : ""));
  for (const size of [[320, 568], [375, 548], vp]) {
    const a = await openApp(pw, browser, engine, size, "?screen=c4", { mode: "season", cache: CACHE }, errors), page = a.page, n = size.join("x") + " ";
    const read = () => page.evaluate(() => { const q = x => document.querySelector('.c4 [data-b="' + x + '"]'), t = e => e ? e.textContent.replace(/\s+/g, " ").trim() : null, bx = e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.width, r.height].map(Math.round); };
      const l = q("lnote"); return { line: t(l), cut: l && l.scrollWidth > l.clientWidth, back: q("season-back") && !q("season-back").disabled, on: q("season-on") && !q("season-on").disabled, rows: [...document.querySelectorAll('.c4 .lr .nm2')].map(t), place: !!document.querySelector(".c4 .cx-card"), fins: t(q("finishes")), taps: [...document.querySelectorAll(".c4 .lnote button")].map(bx), W: innerWidth, asked: window.__asked }; });
    try {
      await page.waitForSelector('.c4 [data-b="season"]', { timeout: 6000 }); await settle(page, 300); let r = await read();
      want(r.line === "Alpha season · 40 days left" && !r.cut && r.back && !r.on && r.place && r.fins === "2nd in Season 0", n + "the running season, its days, a place and a finish", r);
      want(r.taps.length === 3 && r.taps.every(b => b[2] >= 44 && b[3] >= 44 && b[0] >= 0 && b[1] <= r.W), n + "three buttons a thumb can hit", r.taps); if (OPT.shots) await page.screenshot({ path: require("path").join(OPT.shots, `season-now-${engine}-${size[0]}.png`) });
      await tapB(page, "season-back"); await page.waitForTimeout(300); const o = await read();
      want(o.line === "Season 0 · final" && !o.back && o.on && !o.place && o.rows.length === 3 && o.rows[0] !== r.rows[0] && JSON.stringify(o.asked.slice(-1)) === "[0]", n + "the season before: its own list, final, and nobody's place", o); if (OPT.shots) await page.screenshot({ path: require("path").join(OPT.shots, `season-was-${engine}-${size[0]}.png`) });
      await tapB(page, "tab-latest"); await page.waitForTimeout(150); const l = await read(); want(l.line === r.line && l.on === false, n + "the latest games are the running season's", l);
      await tapB(page, "tab-standings"); await page.waitForTimeout(100); await tapB(page, "season-back"); await page.waitForTimeout(150); await tapB(page, "season-on"); await page.waitForTimeout(150); const b = await read(), k = b.asked.filter(x => x === 0).length; want(b.line === r.line && b.rows[0] === r.rows[0] && k === 1, n + "and back; what is over is read once", [b.line, b.asked]);
      await tapB(page, "info"); await page.waitForTimeout(250); want(/three months.*halfway between where it stood and 1200/.test(await page.evaluate(() => document.body.innerText.replace(/\s+/g, " "))), n + "the rule is behind the i");
    } catch (e) { bad.push(n + String(e.message).split("\n")[0]); }
    await a.context.close();
  }
  errors.forEach(e => bad.push(e)); return { bad, steps };
}

async function main(){
  const argv = process.argv.slice(2);
  let pw;
  try { pw = require("playwright"); } catch (e) { console.error("tools/ui-circuit-drive.js needs `playwright` (set NODE_PATH)"); return process.exit(1); }
  const arg = n => argv.includes(n) ? argv[argv.indexOf(n) + 1] : null, only = arg("--only"), verbose = argv.includes("--verbose");
  OPT.shots = arg("--shots"); OPT.art = argv.includes("--art");
  const engines = argv.includes("--webkit-only") ? [] : ["chromium"]; let failed = false;
  if (!argv.includes("--chromium-only")) {   /* --webkit-only: the same, without the Chromium pass */
    if (webkitBinary()) engines.push("webkit");
    else { console.log("\n######## WEBKIT DID NOT RUN ########\n  no pw_run.sh under /opt/pw-webkit/webkit-<build>/ (PW_WEBKIT names one). A drill that did not run on WebKit is not a pass.\n"); failed = true; }
  }
  const diffsSeen = new Set(), flt = arg("--screen");
  for (const engine of engines) {
    const browser = await launch(pw, engine);
    try {
      if (!only || only === "boxes") for (const sc of SCREENS) {
        if (flt && !sc.id.startsWith(flt)) continue;
        for (const vp of VIEWPORTS) {
          const r = await runBoxes(pw, browser, engine, vp, sc, diffsSeen);
          if (r.bad.length) failed = true;
          console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${sc.id.padEnd(15)} ${vp[0]}x${vp[1]}  ${r.n} boxes, worst ${r.worst.toFixed(1)}px${r.wn ? " (" + r.wn + ")" : ""}`);
          r.bad.slice(0, verbose ? 999 : 5).forEach(b => console.log("        " + b));
        }
      }
      if (!only || only === "flows") for (const [nm, fn] of [["daily flow", flows], ["field flow", fieldFlow], ["people flow", peopleFlow], ["season flow", seasonFlow]].filter(x => !flt || x[0].startsWith(flt))) {
        const r = await fn(pw, browser, engine, [393, 660]);
        if (r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${nm.padEnd(15)} 393x660  ${r.steps.length} steps${verbose ? ": " + r.steps.join(" > ") : ""}`);
        r.bad.slice(0, 12).forEach(b => console.log("        " + b));
      }
    } finally { await browser.close(); }
  }
  if (diffsSeen.size) { console.log("\nDIFFERENCES (deliberately not compared):"); [...diffsSeen].forEach(d => console.log("  - " + d)); }
  process.exit(failed ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { SCREENS, VIEWPORTS };
