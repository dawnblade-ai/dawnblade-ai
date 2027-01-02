#!/usr/bin/env node
/* tools/ui-ends-drive.js — EVERY WAY A TABLE BETWEEN TWO PHONES ENDS, AND WHAT THE OTHER ONE READS (LB, v9.50). The table in docs/MULTIPLAYER.md "How a table ends" is
   this file's list: at each stage of an evening one player gets up, closes the page or is another version, and the player who stays must read a true sentence and
   have a button that leads on. Two real pages over a real line (tools/ui-link-drive.js's phones), a third where a third one knocks; a ranked pair over the real
   server module (tools/ui-ranked-drive.js's world).
     node tools/ui-ends-drive.js [--only friend|pub|ranked|<id>] [--vp 390x664] [--engine webkit] [--pipe] [--shots <dir>] [--tell]     exit 1 on any failure
     --tell prints everything that stood on the screen on the way, with the second it came    DEPS as ui-link-drive */
"use strict";
const LK = require("./ui-link-drive.js"), RK = require("./ui-ranked-drive.js"), { pw, D, engine } = LK, fs = require("fs"), path = require("path");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, only = arg("--only"), shots = arg("--shots"), TELL = process.argv.includes("--tell"), b_ = x => `[data-b="${x}"]`;
const VP = (arg("--vp") || "390x664").split("x").map(Number), bad = []; let good = 0;

/* what stands on the glass now: the sheet that lies over all, else the panel, else the page */
const LOOK = () => { const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, t = e => e.innerText.replace(/\s+/g, " ").trim();
  const top = [...document.querySelectorAll('[data-b="bell"],[data-b="takeback"],[data-b="waiting-link"],[data-b="waiting-quiet"],[data-b="result-pad"],[data-b="result-ko"],.scr')].filter(vis), pick = k => top.find(e => e.matches(k)), box = pick('[data-b="bell"]') || pick('[data-b="takeback"]') || pick('[data-b="waiting-link"],[data-b="waiting-quiet"]') || pick('[data-b="result-pad"],[data-b="result-ko"]') || top[0] || document.body;
  const words = [...box.querySelectorAll('h1,h2,p,[data-b="round"],.slab,.word,[role="status"]')].filter(vis).filter(e => !e.parentElement.closest("h1,h2,p,.slab,.word")).map(t).filter(Boolean);
  return JSON.stringify({ at: box.dataset.b || (document.querySelector(".stage") || { dataset: {} }).dataset.screen || (document.querySelector('[data-b="bout"]') ? "table" : "?"), words: [...new Set(words)].slice(0, 7), can: [...box.querySelectorAll("button")].filter(vis).filter(b => !b.disabled).map(b => t(b) || b.getAttribute("aria-label")).filter(Boolean).slice(0, 7) }); };

async function world(browser, web, errors){
  const R = LK.relay(), port = await R.up(), Bus = LK.bus(), base = "http://127.0.0.1:" + web.address().port + "/play.html", open = [];
  const dress = (page, ctx) => { const X = { page, ctx, see: (x, ms) => page.waitForSelector(b_(x), { state: "attached", timeout: ms || 30000 }), has: x => page.locator(b_(x)).count(), tap: async x => { await page.locator(b_(x)).first().click(); await page.waitForTimeout(150); },
    back: async () => { await page.locator('.scr [aria-label="Back"]').last().click(); }, /* the page is put away, as a thumb does it: it may still say its goodbye. `die`: the battery is empty, and nothing is said */
    close: () => page.goto("about:blank").then(() => ctx.close()), die: () => ctx.close(), look: () => page.evaluate(LOOK).then(JSON.parse) }; return X; };
  const go = async (u, name, old) => { const a = await LK.phone(browser, VP, "about:blank", port, errors, false, Bus);
    if(old) await a.context.route(/lobby\.js/, async r => { const x = await r.fetch(), s = await x.text(); await r.fulfill({ response: x, body: s.replace(/LOBBY_V\s*=\s*\d+/, "LOBBY_V = 3") }); });
    if(name){ await a.page.goto(base + "?pace=0"); await a.page.evaluate(x => { const I = window.DawnUIIdentity; I.setName(null, x); I.welcome(null); }, name); }
    await a.page.goto(u); const X = dress(a.page, a.context); open.push(X); return X; };
  const deal = async (A, B) => { for(const X of [A, B]){ await X.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 40000 }); await X.tap("shuffle"); await X.see("bout"); } await LK.level(A, B); };
  const W = { base, go, open, deal, Bus, R,
    /* a friends' table: the host waits, the link in hand */
    async host(rules){ const A = await go(base + "?screen=doors&pace=0"); await A.tap("door-link"); await A.see("house-create"); if(rules){ await A.tap("rules-change"); await A.see("house-rules"); for(const r of rules) await A.tap(r); await A.tap("rules-use"); }
      await A.tap("house-open"); await A.see("heroes"); await A.tap("tile-iyslander"); await A.tap("sit"); await A.see("waiting-phone"); await A.page.waitForFunction(() => window.DawnRoom); await A.page.waitForTimeout(600); await A.tap("share"); A.link = await A.page.evaluate(() => (window.__shared[0] || {}).url); return A; },
    async rules(o){ const A = await W.host(o); const B = await go(A.link); await B.see("house-invite", 45000); return [A, B]; },
    async throw_(o){ const [A, B] = await W.rules(o); await B.tap("house-sit"); await B.see("heroes"); await B.tap("tile-viserai"); await B.tap("sit"); await Promise.all([A, B].map(X => X.see("pick-rock", 45000))); return [A, B]; },
    /* a hero draft (B7b) in its first bans: both have the board */
    async draft(){ const A = await go(base + "?screen=doors&pace=0"); await A.tap("door-link"); await A.see("house-create"); await A.tap("set-draft"); await A.tap("house-open"); await A.see("waiting-phone"); await A.page.waitForFunction(() => window.DawnRoom); await A.page.waitForTimeout(600); await A.tap("share");
      const B = await go(await A.page.evaluate(() => (window.__shared[0] || {}).url)); await B.see("house-invite", 45000); await B.tap("house-sit"); await Promise.all([A, B].map(X => X.see("draft", 45000)));
      for(let i = 0; i < 3; i++){ let X = null; while(!X){ for(const Y of [A, B]) if(await Y.page.evaluate(n => { const e = document.querySelector('[data-b="draft"]'); return e.dataset.mine === "1" && +/\d+$/.exec(e.dataset.step)[0] === n; }, i)) X = Y; } await X.page.locator('[data-b="draft"] .drbody button:not(:disabled)').first().click(); await X.tap("draft-say"); }
      return [A, B]; },
    async up(X){ await X.back(); await X.tap("draft-leave"); },
    async play(o){ const [A, B] = await W.throw_(o); await A.tap("pick-rock"); await B.tap("pick-scissors"); await A.tap("pick-first"); await deal(A, B); await LK.moves(A, B, 2); return [A, B]; },
    async result(o){ const [A, B] = await W.play(o); await W.quit(B, A, B); for(const X of [A, B]){ await X.tap("continue"); await X.see("rematch", 20000); await X.see("round"); } return [A, B]; },
    async quit(X, A, B){ for(let i = 0; i < 60; i++){ const can = await X.page.evaluate(() => { const s = window.DawnUIApp.session(); return s.legal({ t: "concede" }) || s.submit({ t: "concede" }) || true; }); if(can === true) break; await LK.moves(A, B, 1); } for(const Y of [A, B]) await Y.see("continue", 45000); },
    /* the seating of game 2: B lost, so B is asked who starts and A waits */
    async second(o){ const [A, B] = await W.result(o); await A.tap("rematch"); await B.page.waitForTimeout(400); await B.tap("rematch"); await B.see("pick-first", 45000); await A.see("sitdown"); return [A, B]; },
    /* two strangers: Ada's table on the list, Cy knocks */
    async pub(yes){ const A = await go(base + "?pub=1&pace=0", "Ada"); await A.tap("multi"); await A.see("doors"); await A.tap("door-create"); await A.see("house-create"); await A.tap("house-open"); await A.see("heroes"); await A.tap("tile-iyslander"); await A.tap("sit"); await A.page.waitForFunction(() => /Your table is open/i.test((document.querySelector('[data-b="pub-standing"] h1') || {}).textContent || ""));
      const C = await go(base + "?pub=1&pace=0", "Cy"); await C.tap("multi"); await C.see("doors"); await C.tap("door-join"); await C.see("pub-row"); await C.tap("pub-row"); await C.see("house-invite"); await C.tap("house-sit"); await C.see("heroes"); await C.tap("tile-viserai"); await C.tap("sit"); await A.see("bell"); await A.page.waitForTimeout(700); if(yes) await A.tap("bell-yes"); return [A, C]; },
    async pubThrow(){ const [A, C] = await W.pub(true); await Promise.all([A, C].map(X => X.see("pick-rock", 60000))); return [A, C]; },
    /* a ranked pair that has sat down (B7c) and stands in the draft (v9.83: ranked is the draft); A is not always the host. The judge gives a silence six seconds here, not two minutes */
    async rankers(first){ const E = require("../test/helpers/extract.js").loadData(), Y = await RK.world(require("../engine/lobby.js").buildId(E.APP_VER, E.DATA_VER)), out = []; Y.wd.deps.judge = { TOTAL: 6000 }; W.server = Y;
      for(const i of [0, 1]){ const a = await LK.phone(browser, VP, "about:blank", port, errors, false, Bus); await Y.join(a.context, i); await a.page.addInitScript(RK.SRV(Y.tok[i])); await a.page.goto(base + "?screen=doors&pace=0"); const X = dress(a.page, a.context); open.push(X); out.push(X);
        await X.tap("door-ranked"); await X.page.waitForTimeout(700); if(!i && first) await first(X); }
      return out; },
    async ranked(){ const out = await W.rankers(); await Promise.all(out.map(X => X.see("draft", 45000))); await out[0].page.waitForFunction(() => window.DawnUIApp && document.querySelector('[data-b="draft"]')); await out[0].page.waitForTimeout(400); return out; },
    /* the first one drafts against the computer while the search runs; the second one is found, and the bell rings on the first one's phone */
    async rbell(){ const out = await W.rankers(async X => { await X.tap("play-ai"); await X.see("draft"); }); await out[0].see("bell", 45000); await out[0].page.waitForTimeout(700); return out; },
    /* a ranked draft up to word `n`: -> [who is asked for it, who waits] */
    async rdraft(n){ const P = await W.ranked(), turn = async () => { for(;;) for(const Y of P){ const st = await Y.page.evaluate(() => { const e = document.querySelector('[data-b="draft"]'); return e ? [e.dataset.mine, e.dataset.step] : ["", "gone0"]; }); if(st[0] === "1") return [Y, st[1]]; await Y.page.waitForTimeout(40); } };
      for(let i = 0; i < n; i++){ const [X, at] = await turn(); await X.page.locator('[data-b="draft"] .drbody button:not(:disabled)').first().click(); await X.tap("draft-say"); await X.page.waitForFunction(a => (document.querySelector('[data-b="draft"]') || { dataset: {} }).dataset.step !== a, at); }
      const [X] = await turn(); return [X, P[1 - P.indexOf(X)]]; },
    /* Back asks first; staying changes nothing; leaving is said to the server at once */
    async getUp(X){ const p = await X.has("draft") ? "draft-" : "rk-"; await X.back(); await X.see(p + "leave"); await X.tap(p + "stay"); await X.back(); await X.tap(p + "leave"); await X.see("title"); },
    end: async () => { for(const X of open) await X.ctx.close().catch(() => {}); await R.down().catch(() => {}); } };
  return W;
}

const Bo3 = ["rule-rounds-3"];
/* [id, how it comes to that (-> the phone that stays), what stands there in the end, a button it has, seconds] */
const ENDS = [
  ["friend-rules-back", async W => { const [A, B] = await W.rules(); await B.back(); return A; }, /YOUR FRIEND HAS LEFT .*same link opens it/i, /send the link/i],
  ["friend-rules-close", async W => { const [A, B] = await W.rules(); await B.close(); return A; }, /YOUR FRIEND HAS LEFT .*same link opens it/i, /send the link/i],
  ["friend-rules-host-back", async W => { const [A, B] = await W.rules(); await A.back(); return B; }, /not ready right now.*new link/i, /play the computer/i],
  ["friend-rules-host-close", async W => { const [A, B] = await W.rules(); await A.close(); return B; }, /finding your friend again/i, /back/i],
  ["friend-grid-host-back", async W => { const [A, B] = await W.rules(); await B.tap("house-sit"); await B.see("heroes"); await A.back(); return B; }, /not ready right now.*new link/i, /play the computer/i],
  ["friend-rules-die", async W => { const [A, B] = await W.rules(); await B.die(); return A; }, /YOUR FRIEND HAS LEFT .*same link opens it/i, /send the link/i, 50],
  ["friend-rules-host-die", async W => { const [A, B] = await W.rules(); await A.die(); return B; }, /finding your friend again/i, /back/i, 50],
  ["friend-throw-host-die", async W => { const [A, B] = await W.throw_(); await A.die(); return B; }, /finding your friend again/i, /back/i, 50],
  ["friend-throw-die", async W => { const [A, B] = await W.throw_(); await B.die(); return A; }, /YOUR FRIEND HAS LEFT .*same link opens it/i, /send the link/i, 50],
  ["friend-throw-back", async W => { const [A, B] = await W.throw_(); await B.back(); return A; }, /YOUR FRIEND HAS LEFT .*same link opens it/i, /send the link/i],
  ["friend-throw-close", async W => { const [A, B] = await W.throw_(); await B.close(); return A; }, /YOUR FRIEND HAS LEFT .*same link opens it/i, /send the link/i],
  ["friend-throw-host-back", async W => { const [A, B] = await W.throw_(); await A.back(); return B; }, /not ready right now.*new link/i, /play the computer/i],
  ["friend-throw-host-close", async W => { const [A, B] = await W.throw_(); await A.close(); return B; }, /finding your friend again/i, /back/i],
  ["friend-thrown-back", async W => { const [A, B] = await W.throw_(); await A.tap("pick-rock"); await B.back(); return A; }, /YOUR FRIEND HAS LEFT .*same link opens it/i, /send the link/i],
  ["draft-leave", async W => { const [A, B] = await W.draft(); await W.up(B); return A; }, /your friend has left the table/i, /new table/i],
  ["draft-host-leave", async W => { const [A, B] = await W.draft(); await W.up(A); return B; }, /your friend has left the table/i, /new table/i],
  ["draft-close", async W => { const [A, B] = await W.draft(); await B.close(); return A; }, /your friend.s phone is away\. the draft waits/i, null],
  ["draft-host-close", async W => { const [A, B] = await W.draft(); await A.close(); return B; }, /your friend.s phone is away\. the draft waits/i, null],
  ["draft-die", async W => { const [A, B] = await W.draft(); await B.die(); return A; }, /your friend.s phone is away\. the draft waits/i, null, 50],
  ["friend-play-close", async W => { const [A, B] = await W.play(); await B.close(); return A; }, /waiting for viserai.*connection dropped.*kept on both phones/i, /leave for now/i],
  ["friend-play-host-close", async W => { const [A, B] = await W.play(); await A.close(); return B; }, /waiting for iyslander.*connection dropped.*kept on both phones/i, /leave for now/i],
  ["friend-result-leave", async W => { const [A, B] = await W.result(); await B.tap("leave"); return A; }, /viserai has left the table/i, /new table/i],
  ["friend-result-close", async W => { const [A, B] = await W.result(); await B.close(); return A; }, /viserai.s phone is away\. the table waits/i, /another round/i],
  ["friend-asking-leave", async W => { const [A, B] = await W.result(); await A.tap("rematch"); await B.tap("leave"); return A; }, /viserai has left the table/i, /new table/i],
  ["friend-asking-close", async W => { const [A, B] = await W.result(); await A.tap("rematch"); await B.close(); return A; }, /viserai.s phone is away\. the table waits/i, /not yet/i],
  ["friend-second-back", async W => { const [A, B] = await W.second(); await B.back(); return A; }, /viserai has left the table/i, /new table/i],
  ["friend-second-close", async W => { const [A, B] = await W.second(); await B.close(); return A; }, /viserai.s phone is away/i, /back/i],
  ["friend-second-host-back", async W => { const [A, B] = await W.second(Bo3); await A.back(); return B; }, /leads 1 to 0.*iyslander has left the table/i, /new table/i],
  ["friend-second-host-close", async W => { const [A, B] = await W.second(Bo3); await A.close(); return B; }, /iyslander.s phone is away/i, /back/i],
  ["friend-third", async W => { const [A] = await W.rules(); return W.go(A.link); }, /that table is taken/i, /play the computer/i],
  /* once a game runs the host listens on the direct line alone; the second pipe has moved to the game's own key (engine/room.js `hold`), so without a direct line nobody answers the third phone */
  ["friend-third-playing", async W => { const [A] = await W.play(); return W.go(A.link); }, LK.PIPE || engine !== "chromium" ? /that table is taken|could not reach the other phone.*ask for a new link/i : /that table is taken/i, /play the computer/i],
  ["friend-nobody", async W => { const A = await W.host(); await A.close(); return W.go(A.link); }, /could not reach the other phone.*ask for a new link/i, /try again/i],
  ["friend-cut", async W => { const A = await W.host(); return W.go(A.link.replace(/(join=...)./, "$1")); }, /that link is not whole.*send it again/i, /play the computer/i],
  ["friend-full-stop", async W => { const A = await W.host(); return W.go(A.link + "."); }, /your friend.s table.*standard table/i, /choose your hero/i],
  ["friend-old-guest", async W => { const A = await W.host(); return W.go(A.link, null, true); }, /two different versions/i, /load the page again/i],
  ["friend-old-host", async W => { const A = await W.host(); await W.go(A.link, null, true); return A; }, /two different versions/i, /load the page again/i],
  ["pub-no", async W => { const [A, C] = await W.pub(false); await A.tap("bell-no"); return C; }, /not this time/i, /see the tables/i],
  ["pub-bell-host-close", async W => { const [A, C] = await W.pub(false); await A.close(); return C; }, /nobody answered/i, /see the tables/i],
  ["pub-bell-guest-stop", async W => { const [A, C] = await W.pub(false); await C.tap("pub-stop"); return A; }, /your table is open/i, /play the computer/i],
  ["pub-yes-guest-close", async W => { const [A, C] = await W.pub(true); await C.close(); return A; }, /cy (has left|did not come)/i, /open the table again/i, 50],
  ["pub-throw-back", async W => { const [A, C] = await W.pubThrow(); await C.back(); return A; }, /cy has left.*can stand again/i, /open the table again/i],
  ["pub-throw-close", async W => { const [A, C] = await W.pubThrow(); await C.close(); return A; }, /cy has left/i, /open the table again/i],
  ["pub-throw-host-back", async W => { const [A, C] = await W.pubThrow(); await A.back(); return C; }, /ada has left/i, /see the tables/i],
  ["pub-throw-host-close", async W => { const [A, C] = await W.pubThrow(); await A.close(); return C; }, /did not meet/i, /see the tables/i, 80],
  /* somebody was found while one of them drafted against the computer (v9.83): whoever has not answered the bell has not sat down, and no game counts */
  ["ranked-bell-no", async W => { const [A, B] = await W.rbell(); await A.tap("bell-no"); return B; }, /looking again.*nobody gains or loses anything/i, /stop looking/i],
  ["ranked-bell-missed", async W => { const [, B] = await W.rbell(); return B; }, /looking again.*nobody gains or loses anything/i, /stop looking/i],
  /* and it is a search like the first one: whoever comes next is found (J550) */
  ["ranked-bell-next", async W => { const [A, B] = await W.rbell(); await A.tap("bell-no"); await B.page.waitForFunction(() => /looking again/i.test(document.body.innerText)); await W.up(A); await A.page.goto(W.base + "?screen=doors&pace=0"); await A.tap("door-ranked"); return B; }, /\bchoose(s| one)\b|ban a hero|drafts? (first|second)/i, null, 60],
  ["ranked-bell-missed-2", async W => { const [A] = await W.rbell(); return A; }, /you missed somebody.*the search has ended/i, /all right/i],
  ["ranked-bell-gone", async W => { const [A, B] = await W.rbell(); await B.tap("stop"); return A; }, /the other player is gone.*the search goes on/i, /all right/i],
  ["ranked-bell-gone-next", async W => { const [A, B] = await W.rbell(); await B.tap("stop"); await A.page.waitForFunction(() => /the search goes on/i.test(document.body.innerText)); await A.page.waitForTimeout(700); await A.tap("bell-no"); await B.tap("door-ranked"); return A; }, /an opponent is here.*ranked game/i, /sit down/i, 60],
  /* three times by itself, and then it asks: a phone in a pocket does not search for ever. (A's own search asks late, as on a slow line, or the two are sat down before A is at the practice draft) */
  ["ranked-bell-four", async W => { const [A, B] = await W.rbell(); for(let i = 0; ; i++){ await A.tap("bell-no"); if(i === 3) return B; await B.page.waitForFunction(() => /looking again/i.test(document.body.innerText)); await A.page.goto(W.base + "?screen=doors&pace=0"); await A.page.evaluate(() => { const f = window.__srv; window.__srv = (w, a, b) => /"op":"seek"/.test(a || "") ? new Promise(r => setTimeout(r, 2500)).then(() => f(w, a, b)) : f(w, a, b); }); await A.tap("door-ranked"); await A.tap("play-ai"); await A.see("bell", 45000); await A.page.waitForTimeout(700); } }, /the other player is gone.*nobody gains or loses anything/i, /look again/i, 60],
  ["ranked-sat-back", async W => { const [A, B] = await W.ranked(); await W.getUp(B); return A; }, /they left, so you win.*1200 → 12/i, /look again/i],
  ["ranked-sat-back-2", async W => { const [A, B] = await W.ranked(); await W.getUp(A); return B; }, /they left, so you win.*1200 → 12/i, /look again/i],
  ["ranked-sat-die-2", async W => { const [A, B] = await W.ranked(); await A.die(); return B; }, /they left, so you win.*1200 → 12/i, /look again/i, 110],
  ["ranked-draft-back", async W => { const [X, Y] = await W.rdraft(1); await W.getUp(X); return Y; }, /they left, so you win.*1200 → 12/i, /look again/i],
  ["ranked-draft-waiting-back", async W => { const [X, Y] = await W.rdraft(4); await W.getUp(Y); return X; }, /they left, so you win.*1200 → 12/i, /look again/i],
  ["ranked-draft-ban-die", async W => { const [X, Y] = await W.rdraft(3); await X.die(); return Y; }, /they left, so you win.*1200 → 12/i, /look again/i, 80],
  ["ranked-draft-pick-close", async W => { const [X, Y] = await W.rdraft(8); await X.close(); return Y; }, /they left, so you win.*1200 → 12/i, /look again/i, 80],
  ["ranked-draft-choice-die", async W => { const [X, Y] = await W.rdraft(12); await X.die(); await Y.page.locator('[data-b="draft"] .drbody button:not(:disabled)').first().click(); await Y.tap("draft-say"); return Y; }, /they left, so you win.*1200 → 12/i, /look again/i, 80]
];

async function one(browser, web, [id, how, want, can, secs]){
  const errors = []; let W = null;
  try {
    W = await world(browser, web, errors); const X = await how(W), t0 = Date.now(), seen = []; let last = "", x = null; const limit = (secs || 40) * 1000;
    for(;;){ const s = await X.page.evaluate(LOOK); if(s !== last){ last = s; x = JSON.parse(s); seen.push([((Date.now() - t0) / 1000).toFixed(1), x]); }
      if(Date.now() - t0 > (want ? limit : (+arg("--for") || 20) * 1000) || (want && want.test(x.words.join(" / ")) && (!can || x.can.some(c => can.test(c))))) break; await X.page.waitForTimeout(250); }
    if(TELL || !want) console.log(id + "\n" + seen.map(([t, y]) => "   " + t.padStart(5) + "s  [" + y.at + "] " + y.words.join(" / ") + "   {" + y.can.join(", ") + "}").join("\n"));
    if(want){ await X.page.waitForTimeout(1500); x = JSON.parse(await X.page.evaluate(LOOK));   /* and it is no flash */
      if(want.test(x.words.join(" / ")) && (!can || x.can.some(c => can.test(c)))) good++; else bad.push(id + ": reads \"" + x.words.join(" / ") + "\" with {" + x.can.join(", ") + "}"); }
    /* nothing on that page is printed over something else: the paper's columns and its facts, the coin (its ring is 7 px more) and the words under it */
    const over = await X.page.evaluate(() => [[".paper.res .cols", ".paper.res .sum"], [".f4 .coin", ".f4 .slab .lab"]].filter(p => { const [a, c] = p.map(q => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && r.height ? r : null; }); return a && c && a.bottom + (/coin/.test(p[0]) ? 7 : -2) > c.top; }).map(p => p.join(" over ")));
    if(over.length) bad.push(id + ": " + over.join(", "));
    if(shots){ fs.mkdirSync(shots, { recursive: true }); await X.page.waitForTimeout(400); await X.page.screenshot({ path: path.join(shots, id + "-" + VP[0] + ".png") }); }
  } catch(e){ bad.push(id + ": " + String(e.message || e).split("\n")[0]); if(W) for(const [i, X] of W.open.entries()) bad.push("   phone " + i + ": " + await X.page.evaluate(LOOK).catch(() => "gone")); }
  errors.filter(e => !/WebSocket|ERR_CONNECTION|Could not connect|PeerJS|peerjs|status of 404/i.test(e)).forEach(e => bad.push(id + ": " + e));
  if(W) await W.end();
}
(async () => {
  const browser = await D.launch(pw, engine), web = await LK.site(), todo = ENDS.filter(e => !only || only.split(",").some(o => e[0] === o || e[0].startsWith(o + "-"))), n = todo.length;
  await Promise.all([0, 1, 2].map(async () => { while(todo.length) await one(browser, web, todo.shift()); }));
  await browser.close(); web.close();
  bad.forEach(b => console.log("FAIL  " + b)); console.log((bad.length ? "FAIL" : "PASS") + "  " + engine + " ends  " + good + " of " + n); process.exit(bad.length ? 1 : 0);
})();
