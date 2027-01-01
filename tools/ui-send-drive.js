#!/usr/bin/env node
/* ============================================================
   tools/ui-send-drive.js — A GAME AS A LINK, IN THE REAL PAGE (A6, v9.41): ui/send.js on the sender's phone and on the phone of somebody who never saw Dawnblade.
     1. the sender: Look back, a highlight and the replay each give a link; the share sheet gets the game's name and an address with nothing private in it
     2. the guest: a fresh phone opens it on one page that says who played and how it ended; every control is on the screen, 44 px, uncovered
     3. Watch it plays the sender's own game and Back is that page; the numbers are the count's own, told by name (nobody is "You")
     4. Play it yourself seats the guest at the first choice; its end leads back; not one byte of a game, a sum, a record or a save is written
     5. a moment's link says which, and Watch plays that stretch; a place's link stands there
     6. a link cut short, one this version plays out differently and one from a newer Dawnblade each say so; a page already open takes a link too
     7. Play Dawnblade is the title, and the link is spent; with no share sheet and no clipboard the address stands in a box
   RUN  node tools/ui-send-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>] [--verbose]   (exit 1 on a finding)
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright"), R = require("./reports.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const VPS = (arg("--vp") ? arg("--vp").split(",").map(v => v.split("x").map(Number)) : [[393, 852], [375, 548], [320, 568], [1280, 800]]).map(v => v[0] >= 1000 ? [v[0], v[1], "desktop"] : v);
const ENG = arg("--engine") || "chromium", SHOTS = arg("--shots"), URL0 = "file://" + path.join(__dirname, "..", "play.html") + "?pace=0";
globalThis.self = globalThis;
const S = require("../ui/session.js"), AG = require("../ui/again.js"), TL = require("../ui/tally.js"), L = require("../ui/look.js"), M = require("../ui/moments.js"), H = require("../ui/shelf.js"), PAD = require("../ui/pad.js"), RP = require("../ui/replay.js"), X = require("../ui/send.js");
globalThis.DawnUITally = TL; globalThis.DawnUIAgain = AG;
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUITally: TL, DawnUIShelf: H, DawnUIMoments: M, DawnUIPad: PAD, APP_VER: (/APP_VER = "([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, "../data/site.js"), "utf8")) || [])[1], CompressionStream, Response}), J = env.DawnJudge;
const REC = (() => { const SP = env.DawnSparring, rec = {hero: "bravo", foe: "dorinthea", seed: "look-1", first: 0, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env); while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push({s, a}); g = J.reduce(g, a, s).state; } return rec; })();
const CUT = REC.actions.map((x, i) => [x, i]).filter(([x]) => x.s === 0).pop()[1], C = TL.count(REC, env), LEFT = [0, 1].map(i => TL.left(C.end, i, env)), T = RP.tape(REC, env), CH = AG.choices(REC, env);
const NAMES = ["Bravo", "Dorinthea"], MS = M.momentsOf(C, NAMES[1], NAMES[0]), LAST = T.stops.length - 1;

async function drive(b, vp){
  const bad = [], steps = [], ok = (c, m) => (c ? steps : bad).push(m), q = x => `[data-b="${x}"]`, ctxs = [];
  /* a phone: its page and its hands */
  const phone = async (url, init) => { const errors = [], a = await D.openPage(pw, b, ENG, vp, url, errors, !!SHOTS, init), p = a.page, wait = ms => p.waitForTimeout(ms); ctxs.push(a.context);
    const h = {p, errors, wait, has: x => p.evaluate(x => !!document.querySelector(x), q(x)), need: (x, ms) => p.waitForSelector(q(x), {timeout: ms || 15000}), text: x => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, q(x)),
      tap: async (x, n0) => { for(let n = 0; n < 200; n++){ if(await p.evaluate(([sel, k]) => { const e = document.querySelectorAll(sel)[k || 0]; if(!e || e.disabled) return false; e.scrollIntoView({block: "nearest"}); const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if(!t || !(e === t || e.contains(t))) return false; e.click(); return true; }, [q(x), n0])) return wait(120); await wait(60); } throw new Error("nothing to tap: " + x); },
      shot: async n => { if(SHOTS){ fs.mkdirSync(SHOTS, {recursive: true}); await wait(700); await p.screenshot({path: path.join(SHOTS, `send-${n}-${ENG}-${vp[0]}x${vp[1]}.png`)}); } },
      stand: () => p.evaluate(() => { const e = document.querySelector('[data-b="replay"]'); return e ? {at: +e.dataset.at, playing: e.dataset.playing === "1"} : null; }),
      keys: () => p.evaluate(() => Object.keys(localStorage).sort().filter(k => /shelf|\.sum\.|circuit|crescendo\.save|\.save|friend|last/i.test(k)).join()) }; return h; };
  const SHARE = `Object.defineProperty(navigator,"share",{configurable:true,value:x=>{(window.__sent=window.__sent||[]).push(x);return Promise.resolve()}});`;
  /* every control of a screen on the glass, 44 px, uncovered, words inside; what scrolls is brought into view first */
  const fit = async (h, root, what) => { const out = await h.p.evaluate(root => { const out = [], W = innerWidth, HH = innerHeight; document.querySelectorAll(root + " button").forEach(e => { e.scrollIntoView({block: "nearest"}); const r = e.getBoundingClientRect(), n = e.dataset.b || e.className, t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if(getComputedStyle(e).display === "none") return; if(r.width < 43.5 || r.height < 43.5) out.push(n + " is " + Math.round(r.width) + "x" + Math.round(r.height)); if(r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > HH + 1) out.push(n + " is off the screen"); if(!t || !(e === t || e.contains(t))) out.push(n + " is covered by " + (t && (t.dataset.b || t.className)));
      if(e.scrollWidth > e.clientWidth + 1 && e.dataset.b !== "look-face") out.push(n + "'s words spill"); }); if(document.documentElement.scrollWidth > W + 1) out.push("the page is wider than the screen"); return out; }, root); ok(!out.length, what + (out.length ? ": " + out.join("; ") : ": every control fits")); };
  const hashOf = u => u.slice(u.indexOf("#"));
  try {
    /* 1 */
    const save = JSON.stringify({v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec: {...AG.cut(REC, CUT), actions: REC.actions.slice(0, CUT).map(x => ({...x, n: 1234}))}});
    /* a slow phone: what the page takes off the history lands a third of a second later (v9.90: the replay shut by itself) */
    const a = await phone(URL0, SHARE + `(() => { const go = history.go.bind(history); history.go = n => setTimeout(() => go(n), 300); })(); localStorage.getItem("a6") || (localStorage.setItem("a6", "1"), localStorage.setItem(${JSON.stringify(S.SAVE_KEY)}, ${JSON.stringify(save)}), localStorage.setItem("dawnui.speed", "instant"))`), sent = () => a.p.evaluate(() => window.__sent[window.__sent.length - 1]);
    await a.need("resume", 20000); await a.tap("resume"); await a.need("hub-left", 20000); await a.p.waitForFunction(() => window.DawnUIApp.session(), null, {timeout: 9000});
    const w = await a.p.evaluate(rest => { const s = window.DawnUIApp.session(); for(const x of rest) if(x.s === 0){ const w = s.submit(x.a); if(w) return w; } return s.state().over ? null : "the game goes on"; }, REC.actions.slice(CUT)); ok(!w, "a game is finished" + (w ? ": " + w : ""));
    await a.tap("continue"); await a.tap("look-open"); await a.need("look-stats"); await a.tap("look-send"); await a.need("send-said"); const whole = await sent(), code = hashOf(whole.url); await a.shot("1-sent"); await fit(a, '[data-b="look"]', "Look back, just sent");
    ok(/^https?:\/\/\S+play\.html#g=[01][\w-]+$/.test(whole.url) && whole.url.length < 2000, "the address, " + whole.url.length + " characters"); ok(whole.text === `Bravo against Dorinthea in Dawnblade, ${C.turn} turns. Watch it, or play it yourself.`, "and its words: " + whole.text);
    const opened = X.read(code.slice(3), env); ok(!opened.why && opened.rec.actions.every(x => Object.keys(x).join() === "s,a") && JSON.stringify(opened.rec.actions) === JSON.stringify(REC.actions), "the moves and nothing else are in it" + (opened.why || ""));
    await a.tap("send-ok"); ok(!await a.has("send-said"), "the note is put away"); await a.tap("look-tab-moments"); await a.need("look-moments"); await fit(a, '[data-b="look"]', "Highlights"); await a.shot("1-moments");
    const nth = MS.length - 1; await a.tap("look-moment-send", nth); await a.wait(200); const mom = await sent(); ok(mom.text.startsWith(MS[nth].title + ", on turn " + MS[nth].turn + ". ") && mom.url.endsWith(`.${MS[nth].turn}.${MS[nth].at.from}.${MS[nth].at.to}`), "a highlight's link: " + mom.text);
    await a.tap("look-tab-replay"); await a.need("replay"); await a.wait(900); ok(await a.has("replay"), "a replay opened on a slow phone stays open"); await a.tap("replay-play"); let place = null;
    if(vp[0] > 340){ await a.p.evaluate(x => { const e = document.querySelector(".rp-plot").getBoundingClientRect(), l = document.querySelector('[data-b="replay-line"]'), o = {bubbles: true, pointerId: 1, clientX: e.left + x * e.width, clientY: e.top + 9}; l.dispatchEvent(new PointerEvent("pointerdown", o)); l.dispatchEvent(new PointerEvent("pointerup", o)); }, T.xs[9]); await a.wait(400);
      await fit(a, '[data-b="replay-bar"]', "the replay's bar"); await a.tap("replay-send"); await a.need("send-said"); await a.shot("1-replay"); place = await sent(); const st = await a.stand(); ok(place.url.endsWith(`.${T.turns[RP.turnAt(T, T.stops[st.at])].turn}.${T.stops[st.at]}`), "the replay sends the place it stands at: stop " + st.at); }
    a.errors.forEach(e => bad.push("sender: " + e));
    /* 2 */
    const g = await phone(URL0 + code, SHARE + `localStorage.getItem("dawnui.speed") || localStorage.setItem("dawnui.speed", "instant")`); await g.need("shared-title", 25000); const before = await g.keys();
    ok(await g.text("shared-title") === "Bravo against Dorinthea", "the guest reads " + await g.text("shared-title")); ok(await g.text("shared-end") === AG.ending(C, NAMES[1], NAMES[0]).line + ".", await g.text("shared-end")); await g.shot("2-door"); await fit(g, '[data-b="shared"]', "the guest's page");
    ok(await g.p.evaluate(() => { const c = document.querySelector(".sg-col"); return c.scrollHeight <= c.clientHeight + 1; }), "and all of it at once"); ok(!await g.p.evaluate(() => /\byou won|\byour (?!browser)/i.test(document.querySelector(".sg-col").textContent)), "nobody is told that they won");
    /* 3 */
    await g.tap("shared-watch"); await g.need("replay"); await g.p.waitForFunction(() => +document.querySelector('[data-b="replay"]').dataset.at > 1, null, {timeout: 20000}); ok(true, "Watch it plays from the first move"); await g.tap("replay-back"); await g.need("shared-title"); ok(true, "Back is the guest's page");
    await g.tap("shared-look"); await g.need("look-stats"); for(const r of L.STATS){ const got = await g.p.evaluate(s => [...document.querySelectorAll(s + " > b")].map(e => e.textContent), q("stat-" + r.k)), want = [0, 1].map(i => r.num(C.seats[i], LEFT[i])); ok(got.join() === want.join(), r.label + ": " + got.join(" to ") + (got.join() === want.join() ? "" : ", not " + want.join(" to "))); }
    await g.shot("3-look"); const you = []; for(const tab of ["stats", "cards", "moments"]){ await g.tap("look-tab-" + tab); if(tab === "stats") for(const r of L.STATS) await g.tap("stat-" + r.k); await g.wait(100); (await g.p.evaluate(() => { const o = []; document.querySelectorAll('[data-b="look"] *').forEach(e => { [...e.childNodes].forEach(n => { if(n.nodeType === 3 && /\byou(rs?)?\b/i.test(n.data)) o.push(n.data.trim()); }); const l = e.getAttribute("aria-label"); if(l && /\byou(rs?)?\b/i.test(l)) o.push(l); }); return o; })).filter(s => !/^Damage sent, damage stopped/.test(s)).forEach(s => you.push(tab + ": " + s)); }
    ok(!you.length, "told by name on every tab" + (you.length ? ", but " + you.slice(0, 4).join(" | ") : "")); await g.shot("3-moments"); await g.p.keyboard.press("Escape"); await g.need("shared-title"); ok(true, "Escape is the guest's page again");
    /* 4 */
    await g.tap("shared-try"); await g.need("hub-left"); await g.wait(500); const seat = await g.p.evaluate(() => { const s = window.DawnUIApp.session(); return {n: s.replay().actions.length, hero: s.heroKeys[0], hand: s.state().sides[0].hand.map(c => c.name).join()}; });
    ok(seat.n === CH[0].i && seat.hero === "bravo" && seat.hand === CH[0].state.sides[0].hand.map(c => c.name).join(), "the guest sits at the first choice, with the same hand: " + seat.hand); ok(/bravo chose/i.test(await g.p.evaluate(() => document.body.textContent)), "and reads what Bravo chose"); await g.shot("4-try");
    await g.p.evaluate(() => window.DawnUIApp.session().submit({t: "concede"})); await g.tap("continue"); await g.need("result-pad"); await g.wait(300); await g.shot("4-end"); await g.tap("rematch"); await g.need("shared-title"); ok(true, "its end leads back to the guest's page");
    ok(await g.keys() === before, "nothing of a game is written on the guest's phone: " + (await g.keys() || "none") + (await g.keys() === before ? "" : ", before " + before));
    /* 7 */
    await g.tap("shared-play"); await g.need("hero", 9000).catch(() => {}); ok(!await g.has("shared") && !/#g=/.test(g.p.url()), "Play Dawnblade is the title, and the link is spent"); await g.shot("7-title");
    /* 5, in a page that is open already (6) */
    await g.p.evaluate(h => { location.hash = h; }, hashOf(mom.url)); await g.need("shared-moment", 25000); ok((await g.text("shared-moment")).includes(MS[nth].title), "a page already open takes a link: " + await g.text("shared-moment")); await g.shot("5-moment"); await fit(g, '[data-b="shared"]', "a moment's page");
    const win = RP.windowOf(T, T.turns.findIndex(x => x.turn === MS[nth].turn), MS[nth].at); await g.tap("shared-watch"); await g.need("replay"); const from = (await g.stand()).at; await g.p.waitForFunction(k => { const e = document.querySelector('[data-b="replay"]'); return +e.dataset.at === k && e.dataset.playing === "0"; }, win[1], {timeout: 60000}); ok(from >= win[0] && from <= win[1], "Watch plays its stretch: stops " + win.join(" to "));
    await g.tap("replay-back"); await g.need("shared-moment");
    if(place){ await g.p.evaluate(h => { location.hash = h; }, hashOf(place.url)); await g.need("shared-at", 25000); await g.tap("shared-watch"); await g.need("replay"); const s0 = (await g.stand()).at; ok(s0 >= 8, "a place's link starts there: stop " + s0); }
    g.errors.forEach(e => bad.push("guest: " + e));
    /* 6 */
    const other = await X.pack(REC, {...C, life: [C.life[0] + 1, C.life[1]]}, {}, env), newer = await X.pack(REC, {...C, turn: C.turn + 1}, {}, {...env, APP_VER: "99.01"});
    for(const [n, h, re] of [["cut", code.slice(0, -40), /lost on the way/], ["other", "#g=" + other, /another version/], ["newer", "#g=" + newer, /newer Dawnblade/]]){ const x = await phone(URL0 + h); await x.need("shared-why", 25000); ok(re.test(await x.text("shared-why")) && !await x.has("shared-watch") && await x.has("shared-play"), n + ": " + await x.text("shared-why")); if(n !== "cut") ok(await x.text("shared-title") === "Bravo against Dorinthea", n + ": who played is still said"); await x.shot("6-" + n); await fit(x, '[data-b="shared"]', n); x.errors.forEach(e => bad.push(n + ": " + e)); }
    const bare = await phone(URL0 + code, `for(const k of ["share","clipboard"]) Object.defineProperty(navigator,k,{configurable:true,value:undefined});`); await bare.need("shared-look", 25000); await bare.tap("shared-look"); await bare.need("look-stats"); await bare.tap("look-send"); await bare.need("send-url"); ok(hashOf(await bare.p.evaluate(() => document.querySelector('[data-b="send-url"]').value)) === code, "no share sheet, no clipboard: the address stands in a box, and is the same link"); await bare.shot("7-box"); bare.errors.forEach(e => bad.push("bare: " + e));
  } catch(e){ bad.push(e.message.split("\n").slice(0, 6).join(" ")); }
  await Promise.all(ctxs.map(c => c.close()));
  return {bad, steps};
}
(async () => {
  const b = await D.launch(pw, ENG); let n = 0;
  /* each size is its own set of phones: side by side */
  const all = await Promise.all(VPS.map(v => drive(b, v)));
  VPS.forEach((v, i) => { const x = all[i]; console.log((x.bad.length ? "FAIL " : "ok   ") + ENG + " " + v.slice(0, 2).join("x") + " (" + x.steps.length + " held)"); if(process.argv.includes("--verbose")) x.steps.forEach(s => console.log("     " + s)); x.bad.forEach(s => { n++; console.log("  !! " + s); }); });
  await b.close(); process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
