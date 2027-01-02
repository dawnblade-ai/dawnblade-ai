#!/usr/bin/env node
/* tools/ui-walk-drive.js — THE WALK (B12, v9.90): EVERY RULE A FRIENDS' TABLE CAN HAVE THAT NO OTHER DRIVE PLAYS, AND AN IPHONE WITH AN ANDROID. docs/MULTIPLAYER.md "The walk" is the table of
   every way in against every mode, and names the drive that plays each; what stood there without one is played here, on two real pages over a real line (tools/ui-link-drive.js's
   own phones and rendezvous). Each evening is made by tapping the host's page, read on the friend's, sat down to, and its first game is played out to the last point of life by both pages.
     mirror    30 life and 5 more for the host, no clock at all, the host starts, both play the host's hero, and nobody changes it afterwards
     dealt     fast turns and 10 minutes each, the friend starts, no sideboards, heroes dealt by chance
     loser     25 minutes each, chance says who starts, one hero is not allowed, and only the loser may bring another: who loses does
     asleep    (by name only, four minutes) fast turns, and the friend's phone lies on the table: the clock plays for them, and the third time it has lost the game for them; both read why
   DEPS as ui-link-drive.   node tools/ui-walk-drive.js [--engine mixed|mixed2|chromium|webkit] [--pipe] [--vp 393x852] [--only mirror,dealt] [--shots <dir>]     exit 1 on any failure */
"use strict";
const LK = require("./ui-link-drive.js"), { pw, D, engine, PIPE } = LK, fs = require("fs"), path = require("path"), H = require("../engine/house.js"), INV = require("../engine/invariants.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, shots = arg("--shots"), only = arg("--only");
const VPS = arg("--vp") ? [arg("--vp").split("x").map(Number)] : [[393, 852], [320, 568]], b_ = x => `[data-b="${x}"]`; let good = 0; const bad = [];

const EVENINGS = {
  mirror: { rules: { life: 30, head: 5, headTo: 0, rope: "off", match: 0, first: "host", heroes: "same", next: "same" }, host: "kayo", heroes: "kayo,kayo", starts: 0, life: "35,30",
    reads: [/^You both play Kayo\.$/, /^You both start at 30 life\.$/, /^Your friend starts with 5 more life\.$/, /^No clock\. Take all the time you need\.$/, /^Your friend goes first\.$/, /^You both keep your hero in every round\.$/], change: [false, false] },
  dealt: { rules: { rope: "fast", match: 10, first: "guest", boards: false, heroes: "random" }, host: null, starts: 1, clock: 10,
    reads: [/^Each of you is dealt a hero by chance\.$/, /^40 seconds for a turn, 25 to block and 20 for the rest\. And 10 minutes each for the whole game\.$/, /^No sideboards\./, /^You go first\.$/], change: null },
  loser: { rules: { match: 25, first: "random", next: "loser", ban: ["fai"] }, host: "iyslander", guest: "viserai", heroes: "iyslander,viserai", starts: null, clock: 25,
    reads: [/And 25 minutes each for the whole game\.$/, /^Who goes first is drawn by chance\.$/, /^After a game only the loser may change heroes\.$/, /^Not allowed: Fai\.$/], change: "loser" },
  asleep: { rules: { rope: "fast", first: "guest" }, host: "dorinthea", guest: "briar", heroes: "dorinthea,briar", starts: 1, clock: 15, reads: [/^40 seconds for a turn/, /^You go first\.$/], sleeps: true }
};

async function evening(browser, vp, web, id){
  const E = EVENINGS[id], n = engine + " " + vp[0] + "x" + vp[1] + " " + id, errors = [], open = [], Bus = LK.bus(), R = LK.relay(), port = await R.up(), base = "http://127.0.0.1:" + web.address().port + "/play.html"; let at = "the host's page"; const t0 = Date.now(), step = m => { at = m; if(process.argv.includes("--steps")) console.log("      " + n + " " + ((Date.now() - t0) / 1000).toFixed(0) + " s: " + m); };
  const ok = (c, m, more) => { if(c) good++; else bad.push(n + ": " + m + (more ? " (" + more + ")" : "")); };
  const go = async u => { const a = await LK.phone(browser, vp, u, port, errors, false, Bus), me = { page: a.page, ctx: a.context, see: (x, ms) => me.page.waitForSelector(b_(x), { state: "attached", timeout: ms || 20000 }), has: async x => !!(await me.page.locator(b_(x)).count()), text: x => me.page.locator(b_(x)).first().innerText(),
      tap: async x => { await me.page.locator(b_(x)).first().click(); await me.page.waitForTimeout(160); }, shot: async k => { if(shots){ fs.mkdirSync(shots, { recursive: true }); await me.page.screenshot({ path: path.join(shots, `walk-${id}-${k}-${open.indexOf(me) ? "friend" : "host"}-${engine}-${vp[0]}.png`) }).catch(() => {}); } },
      fits: async (q, m) => { const o = await me.page.evaluate(q => [...document.querySelectorAll(q)].map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width && (r.left < -.5 || r.right > innerWidth + .5 || e.scrollWidth > e.clientWidth + 1 || e.tagName === "BUTTON" && r.height < 43.5)).map(([e]) => (e.dataset.b || e.className || e.textContent.slice(0, 30)) + ""), q); ok(!o.length, m, o.join("; ")); },
      on: f => me.page.evaluate(f) }; open.push(me); return me; };
  const both = f => Promise.all([A, B].map(f)); let A, B;
  const sides = X => X.on(() => { const s = window.DawnUIApp.session(), g = s.state(); return { life: g.sides.map(x => x.hp).join(), heroes: g.sides.map(x => x.heroKey).join(), first: g.firstPlayer, rules: JSON.stringify(s.rules()), cord: !!document.querySelector('[data-b="rope-clock"]') }; });
  const ready = async () => { for(const X of [A, B]){ await X.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 45000 }); ok(!(await X.has("pick-rock")) && !(await X.has("pick-first")), "nobody throws where the table says who starts"); await X.tap("shuffle"); await X.see("bout"); } };
  /* both pages play themselves to the end; 40 s without a move is a hang, and it says where */
  const out = async () => { await both(X => X.on(() => { const t = setInterval(() => { const s = window.DawnUIApp.session(), g = s && s.state(); if(!g || g.over) return clearInterval(t); if(s.holder() !== s.seat || s.session().pending() || s.session().status() !== "ready") return; try { s.submit(window.DawnSparring.act(g, s.seat, { search: false })); } catch(e){} }, 15); }));
    const ends = await both(async X => { let last = -1, since = Date.now(); for(;;){ const p = await X.on(() => { const s = window.DawnUIApp.session(), g = s.state(); return { over: g.over ? JSON.stringify(g.over) : null, seq: s.session().seq(), hash: s.session().hash(), life: g.sides.map(x => x.hp).join(), turn: g.turn, holder: s.holder(), status: s.session().status() }; });
      if(p.over) return p; if(p.seq !== last){ last = p.seq; since = Date.now(); } if(Date.now() - since > 40000) throw new Error("the game stands still: " + JSON.stringify(p)); await X.page.waitForTimeout(400); } });
    ok(ends[0].hash === ends[1].hash && ends[0].seq === ends[1].seq, "the two phones end on the same board", JSON.stringify(ends)); return ends; };
  try {
    A = await go(base + "?screen=doors&pace=0"); await A.tap("door-link"); await A.see("house-create"); await A.tap("rules-change"); await A.see("house-rules");
    for(const [k, v] of Object.entries(E.rules)) if(k === "ban"){ await A.tap("rule-ban"); for(const h of v) await A.tap("ban-" + h); } else await A.tap("rule-" + k + "-" + (v === true ? "on" : v === false ? "off" : v));
    await A.fits(".hs-page button,.hs-page .hl span,.hs-page h1,.hs-page h2", "the rules fit as they are set"); await A.tap("rules-use"); await A.see("house-create");
    { const r = await A.on(() => JSON.parse(localStorage.getItem("dawnui.table.rules") || "null")); if(r) ok(H.sameRules(r, H.makeRules(E.rules)), "the page holds the rules that were tapped", JSON.stringify(r)); }
    await A.tap("house-open"); if(E.host){ await A.see("heroes"); await A.tap("tile-" + E.host); await A.tap("sit"); } await A.see("waiting-phone"); await A.shot("wait"); await A.page.waitForFunction(() => window.DawnRoom); await A.page.waitForTimeout(600);
    await A.tap("share"); const link = await A.on(() => (window.__shared[0] || {}).url);
    step("the friend reads"); B = await go(link); await B.see("house-invite", 45000); { const l = await B.page.locator(b_("rules-list") + " .on").allInnerTexts(); E.reads.forEach(re => ok(l.some(x => re.test(x)), "the friend reads " + re, l.join(" / "))); } await B.fits(".hs-page button,.hs-page li,.hs-page h1,.hs-page p", "the invitation fits"); await B.shot("invite");
    step("sitting down"); await B.tap("house-sit"); if(E.guest){ await B.see("heroes"); for(const h of E.rules.ban || []) ok(await B.page.evaluate(h => { const e = document.querySelector(`[data-b="tile-${h}"]`); return !e || e.disabled || e.getAttribute("aria-disabled") === "true"; }, h), "a hero that is not allowed cannot be picked"); await B.tap("tile-" + E.guest); await B.tap("sit"); } else ok(!(await B.page.waitForSelector(b_("heroes"), { state: "attached", timeout: 1500 }).catch(() => null)), "nobody asks the friend for a hero they cannot choose");
    await both(X => X.page.waitForSelector(b_("shuffle"), { state: "attached", timeout: 45000 }));
    await both(X => X.shot("seat")); if(E.rules.boards === false) ok(!(await A.has("gear")) && !(await B.has("gear")), "no Deck button where there are no sideboards");
    await ready(); await LK.level(A, B); { const s = await both(sides); ok(JSON.stringify(s[0]) === JSON.stringify(s[1]), "the same table on both phones", JSON.stringify(s)); if(E.heroes) ok(s[0].heroes === E.heroes, "the heroes the table asked for", s[0].heroes); else ok(new Set(s[0].heroes.split(",")).size >= 1, ""); if(E.life) ok(s[0].life === E.life, "the life the table gave", s[0].life);
      if(E.starts != null) ok(s[0].first === E.starts, "who starts", s[0].first); ok(H.sameRules(JSON.parse(s[0].rules), H.makeRules(E.rules)), "the rules are the table's", s[0].rules); ok(s[0].cord === !!E.clock, E.clock ? "the minutes stand under the life" : "no clock is drawn where there is none"); }
    if(E.clock) ok((await both(X => X.page.locator(b_("rope-clock")).first().getAttribute("aria-label"))).every(x => x.includes(" " + E.clock + " minutes")), "the minutes the table asked for", String(await both(X => X.page.locator(b_("rope-clock")).first().getAttribute("aria-label")))); await both(X => X.shot("table"));

    if(E.sleeps){ step("the friend's phone lies on the table"); /* the host plays on whenever it is the host's turn; the friend touches nothing */
      await A.on(() => { const t = setInterval(() => { const s = window.DawnUIApp.session(), g = s && s.state(); if(!g || g.over) return clearInterval(t); if(s.holder() !== s.seat || s.session().pending() || s.session().status() !== "ready") return; try { s.submit(window.DawnSparring.act(g, s.seat, { search: false })); } catch(e){} }, 200); });
      await both(X => X.page.waitForFunction(() => { const s = window.DawnUIApp.session(), g = s && s.state(); return g && g.over; }, null, { timeout: 420000, polling: 500 })); const o = await both(X => X.on(() => JSON.stringify(window.DawnUIApp.session().state().over))); ok(o[0] === o[1] && /clock/.test(o[0]), "the clock has lost it for who slept", o.join(" / ")); for(const X of [A, B]) await X.see("continue", 45000); const why = [/Briar ran out of time/, /You ran out of time/], told = await both(X => X.page.waitForFunction(r => new RegExp(r).test(document.body.innerText), why[X === A ? 0 : 1].source, { timeout: 8000 }).then(() => 1, () => 0)); ok(told.every(Boolean), "both are told why at the dawnbreak", told.join()); await both(X => X.shot("clock")); for(const X of [A, B]){ await X.tap("continue"); await X.see("rematch", 20000); } const w = await both(X => X.text("paper")); ok(w.every((x, i) => why[i].test(x)), "and the sheet says it too", w.map(x => x.slice(0, 80)).join(" / ")); await both(X => X.shot("clock-sheet"));
    } else {
      step("the game is played out"); const ends = await out(), won = JSON.parse(ends[0].over).winner; for(const X of [A, B]){ await X.see("continue", 45000); await X.tap("continue"); await X.see("rematch", 20000); await X.see("round"); } await both(X => X.shot("result"));
      for(const X of [A, B]) await X.fits(b_("rematch") + "," + b_("leave") + "," + b_("round"), "the result fits");
      step("who may change heroes"); const may = await both(X => X.has("round-hero")); if(E.change) ok(JSON.stringify(may) === JSON.stringify(E.change === "loser" ? [won === 1, won === 0] : E.change), "another hero is offered to those the table allows", JSON.stringify([may, won])); ok(!ends[0].over.includes("draw") || won == null, "");
      step("another round"); if(E.change === "loser" && won != null){ const L = won === 0 ? B : A, k = "bravo"; await L.tap("round-hero"); await L.see("heroes"); await L.tap("tile-" + k); await L.tap("sit"); await L.see("rematch"); await (L === A ? B : A).page.waitForFunction(() => /wants another round/.test(document.querySelector('[data-b="round"]').textContent), null, { timeout: 20000 }); await (L === A ? B : A).tap("rematch"); }
      else { await A.tap("rematch"); await B.page.waitForFunction(() => /wants another round/.test(document.querySelector('[data-b="round"]').textContent), null, { timeout: 20000 }); await B.tap("rematch"); }
      /* a table whose own rule says who starts keeps it in every round (ui/round.js): nobody throws and nobody is asked */
      await ready(); await LK.level(A, B);
      { const s = await both(sides); ok(JSON.stringify(s[0]) === JSON.stringify(s[1]) && H.sameRules(JSON.parse(s[0].rules), H.makeRules(E.rules)), "the second round has the table's rules too", JSON.stringify(s)); if(E.life) ok(s[0].life === E.life, "and its life", s[0].life); if(E.change === "loser" && won != null) ok(s[0].heroes.split(",")[1 - won] === "bravo", "and the loser's new hero", s[0].heroes); if(id === "mirror") ok(s[0].heroes === E.heroes, "and both keep theirs", s[0].heroes); if(E.starts != null) ok(s[0].first === E.starts, "and who starts", s[0].first); }
      await LK.moves(A, B, 12);
    }
    { const v = (await A.on(() => window.DawnInvariants.errors(window.DawnUIApp.session().state()).map(e => e.code || e))); ok(!v.length, "the board is a legal one", JSON.stringify(v)); void INV; }
    const r = LK.readable(Bus.log, /deckSeed|"t":|kayo|iyslander|viserai|bravo/); ok(!r && Bus.log.join("").length > 20000, "and nothing of it is readable on the server's channel", r);
  } catch(e){ bad.push(n + ": " + at + ": " + String(e.message || e).split("\n")[0]); for(const [i, X] of open.entries()) if(!X.page.isClosed()){ await X.shot("failed"); bad.push("   phone " + i + ": " + await X.on(() => { const s = window.DawnUIApp && window.DawnUIApp.session(); return JSON.stringify([[...document.querySelectorAll("[data-b]")].slice(0, 14).map(e => e.dataset.b), s && s.phase && s.phase(), s && s.link && s.link(), s && s.fault && s.fault()]); }).catch(() => "?")); } }
  errors.filter(e => !/WebSocket|ERR_CONNECTION|Could not connect|PeerJS|peerjs|status of 404/i.test(e)).forEach(e => bad.push(n + ": " + e));
  for(const X of open) await X.ctx.close(); await R.down();
}

(async () => {
  const browser = await D.launch(pw, engine), web = await LK.site(), ids = only ? only.split(",") : Object.keys(EVENINGS).filter(k => !EVENINGS[k].sleeps), todo = VPS.flatMap(vp => ids.map(id => [vp, id]));
  if(ids.some(k => !EVENINGS[k])) throw new Error("no such evening: " + only);
  await Promise.all([0, 1].map(async () => { while(todo.length){ const [vp, id] = todo.shift(); await evening(browser, vp, web, id); } })); await browser.close(); web.close();
  bad.forEach(b => console.log("FAIL  " + b)); console.log((bad.length ? "FAIL" : "PASS") + "  " + engine + " walk" + (PIPE ? " (no direct line)" : "") + "  " + good + " checks" + (bad.length ? ", " + bad.length + " failed" : "")); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
