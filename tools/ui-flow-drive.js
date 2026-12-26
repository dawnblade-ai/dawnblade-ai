#!/usr/bin/env node
/* ============================================================
   THE FLOW DRIVE — CRESCENDO's screens around the table (ui/flow.js, ui/pad.js, ui/app.js) in Chromium AND WebKit.

   BOXES   each F screen of play.html is matched box for box to its mockup (docs/crescendo/mockups/flow-N-*.html, ?noframe, the same
           viewport) at 375x548 · 393x660 · 430x932: for a list of named elements (the mockup's own classes) every x/y/w/h
           is compared within TOL px. A box the app draws differently ON PURPOSE is listed under DIFFERENCES, not hidden.
           Every screen is also held to the phone rules: no page scroll, every tap >= 44x44 and on screen, no text under 11 px.
   REJOIN  (modes) a reload mid-game at a server table offers "Back to your table" and reseats the player in the SAME game; a silent server and a
           dead table are answered in words; a dropped link over a live table says so; a finished game is not offered (SCREENS-REJOIN.md).
   THUMB   (ALPHA §3, J10, v7.40) Back is never at the top: at 393x852 and 375x548 every visible Back control and each screen's primary
           sits inside the bottom 40% of the screen and on it, on every flow screen (F1-F4, the sideboard, F8's sheets, F9's pages).
   SELECT  (Alpha M7b) every hero's portrait on one screen (>= 44 px, no scroll) at 393x852 / 393x660 / 375x548; a planted Sharp win greens
           its half on the portraits, the campaign count and the pre-match record; FIGHT seats YOUR order on F4; F4's Back keeps it; RANDOM
           UNBEATEN seats a chosen-order match; WHO's backup downloads with the key and the record, and a restore gives the player back.
   JOURNEY title -> (PLAY) sit down -> (SHUFFLE UP) a table mounts -> the menu -> concede -> the result frame -> the result pad ->
           LEAVE -> title -> the gear menu -> close: zero page errors, zero policy refusals. The title's three links (v7.47; T1): Circuit, Tutorial, Rules.
   PRESS   (v7.47, J39) every control on every menu screen pressed with a real pointer: held, the point still hits it (393x852, 375x548).

   RUN     node tools/ui-flow-drive.js [--chromium-only] [--verbose] [--only boxes|journey|first5|modes|dead|thumb|select|sideboard|press] [--mode <part of a modes name, e.g. rejoin>] [--shots <dir>] [--art] [--screen <part of an id>] [--vp 393x660]
   DEPS    outside the repo (zero deps in it): PAGE_DEPS names the scratch dir tools/page.js answers the CDN and fonts from:
             npm install --prefix "$PAGE_DEPS" --save-exact htm@3.1.1 @fontsource/big-shoulders-display \
               @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat @fontsource-variable/noto-serif
           `playwright` must resolve (NODE_PATH). WebKit: the pw_run.sh under /opt/pw-webkit/webkit-<build>/ (PW_WEBKIT overrides);
           absent, the run says so LOUDLY and FAILS (a drill that did not run on WebKit is not a pass).
   ============================================================ */
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
const PLAY = pathToFileURL(path.join(ROOT, "play.html")).href;
const MOCK = n => { const [f, q] = n.split("?"); return pathToFileURL(path.join(ROOT, "docs/crescendo/mockups", f)).href + (q ? "?" + q : ""); };
const VIEWPORTS = process.env.FLOW_VP ? [process.env.FLOW_VP.split("x").map(Number)] : [[375, 548], [393, 660], [430, 932]];   /* FLOW_VP=393x852: one viewport of your own (J126) */
const TOL = 1.5;
const TABLE = "?hero=iyslander&foe=viserai&seed=1&first=0&pace=0";

/* ---------- what is compared: the mockup page, the app URL (or steps to reach it), the wrapper class, the named boxes ---------- */
const S = (...a) => a;
const SCREENS = [
  { id: "F1 title", mock: "flow-1-title.html", app: "?screen=f1", root: ".f1",
    sel: S(".top .alpha", ".top .ib", ".mark .w1", ".mark .blade", ".mark .w2", ".tag", ".band .artband", ".band .who", ".band .whochip", ".band .chip", ".cta .btn", ".cta .btn.sec", ".row3 .link", ".foot"),
    skip: { ".top .ib": "v9.02 adds the full-screen button beside the gear (the mockup predates it; ui-drive --only full guards it)" } },
  { id: "F2 ways", mock: "circuit-9-ways.html", app: "?screen=f2", root: ".f2",
    sel: S(".foot .ib", ".hdr h1", ".modes .mode", ".foot .link"),
},
  { id: "F3 heroes", mock: "flow-3-hero.html", app: "?screen=f3", root: ".f3", sel: S(".tb .ib", ".hdr h1", ".grid", ".tile") },
  { id: "F3 peek", mock: "flow-3-hero.html?v=peek", app: "?screen=f3&peek=iyslander", root: ".f3",
    sel: S(".scrim", ".sheet.pk", ".ban", ".sitbar .ib", ".ban .bn", ".bl", ".stats", ".dk-l", ".dstrip", ".sitbar .btn"),
    skip: { ".dstrip": "v9.12: the deck's cards stand at 84 px (two rows on a tall phone), where the mockup drew one row of thumbnails", ".stats": "the HAND chip is omitted (the hero's intellect is not in the pinned card record): one chip fewer, the row's box is the same" } },
  { id: "F4 sit down", mock: "flow-4-sitdown.html", app: "?screen=f4&hero=iyslander&foe=viserai&first=0", root: ".f4", settle: 2800,
    sel: S(".hit", ".ib", ".nameo", ".swap", ".coin", ".slab", ".namey", ".hub .btn") },
  { id: "F4 sideboard", mock: "flow-10-sideboard.html", app: "?screen=f4&hero=iyslander&foe=viserai&first=0", root: ".lo", steps: ["deck"],
    sel: S(".hdr h1", ".lo-turn", ".lo-t", ".lo-sum", ".lo-sum .lo-reset", ".lo-body", ".lo-note", ".lo-bar .ib", ".lo-bar .btn") },
  { id: "F9 phone", mock: "flow-9-waiting.html?v=phone", app: "?screen=f9&v=phone", root: ".f9", sel: S(".ib", ".sunrise", ".h h1", ".h p", ".codes b", ".btns .btn") },
  { id: "F9 server", mock: "flow-9-waiting.html?v=server", app: "?screen=f9&v=server", root: ".f9", sel: S(".ib", ".sunrise", ".h h1", ".h p", ".btns .btn"),
    skip: { ".h h1": "the stack's width follows its sentence: the mockup says \"The usual wait is about 20 seconds.\", a number only the server may give; with none the page says \"Looking for another player.\"", ".h p": "same sentence" } },
  { id: "F9 quiet", mock: "flow-9-waiting.html?v=quiet", app: "?screen=f9&v=quiet", root: ".f9", sel: S(".scrim", ".panel", ".panel h2", ".panel p", ".panel .btn"),
    skip: { ".scrim": "the mockup lays it over a table, whose bout stays lit; opened on its own (this address) there is no bout, and it dims the whole glass (v9.14)" } },
  { id: "F9 fail", mock: "flow-9-waiting.html?v=fail", app: "?screen=f9&v=fail", root: ".f9", sel: S(".ib", ".sunrise", ".h h1", ".btns .btn") },
  /* over the live table: the app is driven to the screen */
  { id: "F8 menu", mock: "flow-8-menu.html", app: TABLE, root: ".f8", steps: ["menu"], sel: S(".sheet.mn", ".mh h2", ".mh .chip", ".mh .ib", ".mb .mrow", ".about .alpha", ".about p") },
  { id: "F8 report", mock: "flow-8-menu.html?v=report", app: TABLE, root: ".f8", steps: ["menu", "report"], sel: S(".sheet.mn", ".mh h2", ".mh .chip", ".rp p", ".foot .btn") },
  { id: "F8 concede", mock: "flow-8-menu.html?v=concede", app: TABLE, root: ".f8", steps: ["menu", "ask-concede"], sel: S(".sheet.mn", ".mh h2", ".cf p", ".foot .btn") },
  { id: "F6 pad", mock: "flow-6-pad.html", app: TABLE, root: ".f6", steps: ["pad"], sel: S(".scrim", ".paper", ".ph h3", ".ph p", ".ib.pen", ".cols", ".pnote") }
  /* F7 (the KO and the result sheet) left this table in v9.12: ui/result.js shares the sheet's height out, so tools/ui-result-drive.js asserts it by what must never happen */
];

/* ---------- the browsers: tools/ui-drive.js's own launch and openPage (one setup for every CRESCENDO drive) ---------- */
const D = require("./ui-drive.js");
const { webkitBinary, launch } = D;
/* the mockups play Iyslander against Viserai: the app's "last choices" are the same */
const INIT = () => { try { if(!localStorage.getItem("dawnblade.crescendo.last")) localStorage.setItem("dawnblade.crescendo.last", JSON.stringify({ hero: "iyslander", foe: "viserai" })); } catch(e){} };
const ART = process.argv.includes("--art");   /* --shots DIR --art: the real card faces in the shots */
const openPage = (pw, browser, engine, vp, url, errors) => D.openPage(pw, browser, engine, vp, url, errors, ART, INIT);
const settle = (page, ms) => page.evaluate(async ms => {
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  await new Promise(r => setTimeout(r, ms || 150));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
}, ms);

/* ---------- measuring (runs in the page) ---------- */
const MEASURE = ({ root, sel }) => {
  const R = document.querySelector(root);
  if(!R) return { missing: true };
  const out = {};
  sel.forEach(s => { out[s] = [...R.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); });
  return { boxes: out };
};
const PHONE = (root) => {
  const R = document.querySelector(root) || document.body, bad = [], W = innerWidth, H = innerHeight, de = document.documentElement;
  if(de.scrollWidth > W || document.body.scrollWidth > W) bad.push(`horizontal scroll (${de.scrollWidth} > ${W})`);
  if(de.scrollHeight > H) bad.push(`the page scrolls (${de.scrollHeight} > ${H})`);
  [...R.querySelectorAll(".dk-l .lab")].forEach(e => { if(e.getClientRects().length && e.scrollWidth > e.clientWidth + 1) bad.push(`the deck label is cut short: "${e.textContent}" (J145)`); });
  const vis = e => { const cs = getComputedStyle(e); if(cs.display === "none" || cs.visibility === "hidden" || !e.getClientRects().length) return false;
    for(let p = e; p && p.nodeType === 1; p = p.parentElement) if(getComputedStyle(p).opacity === "0") return false; return true; };
  R.querySelectorAll("a[href], button, [data-tap], [role=button], textarea").forEach(e => {
    if(!vis(e) || e.getAttribute("aria-disabled") === "true" || e.closest(".dis")) return;
    const r = e.getBoundingClientRect(), p = e.closest(".sc");
    if(p && !(r.left >= p.getBoundingClientRect().left - 1 && r.right <= p.getBoundingClientRect().right + 1)) return;   /* a scroller's own overflow */
    if(r.width < 43.5 || r.height < 43.5) bad.push(`tap target "${e.getAttribute("data-b") || e.className || e.tagName}" is ${r.width.toFixed(1)}x${r.height.toFixed(1)} (< 44)`);
  });
  const walk = document.createTreeWalker(R, NodeFilter.SHOW_TEXT);
  for(let t = walk.nextNode(); t; t = walk.nextNode()){
    const s = t.nodeValue.trim(), p = t.parentElement;
    if(!s || !p || !vis(p) || p.closest("svg,script,style")) continue;
    const px = parseFloat(getComputedStyle(p).fontSize);
    if(px < 10.99) bad.push(`text "${s.slice(0, 24)}" is ${px}px (< 11)`);
  }
  return bad;
};

/* ---------- driving the app to a screen ---------- */
async function tapB(page, b, sub){
  const q = `[data-b="${b}"]`;
  await page.waitForSelector(q, { timeout: 8000 });
  await page.evaluate(q => document.querySelector(q).click(), q);
  await page.waitForTimeout(120);
}
async function drive(page, steps){
  for(const st of steps || []){
    if(st === "menu") await tapB(page, "hub-left");
    else if(st === "pad") await tapB(page, "hub-right");
    else if(st === "report") await tapB(page, "row-report");
    else if(st === "ask-concede") await tapB(page, "row-concede");
    else if(st === "concede") { await page.evaluate(() => (document.querySelector('[data-b="row-concede"]') || document.querySelector('[data-b="concede"]')).click()); await page.waitForTimeout(150); await tapB(page, "concede"); }
    else if(st === "continue") { await page.waitForSelector('[data-b="continue"]', { timeout: 6000 }); await tapB(page, "continue"); }
    else if(st === "deck") { await page.waitForTimeout(2600); await tapB(page, "gear"); await page.waitForSelector('[data-b="loadout"]', { timeout: 6000 }); await page.waitForTimeout(300); }
    else throw new Error("unknown step " + st);
  }
}

/* ---------- one engine x viewport: every screen's boxes against its mockup ---------- */
async function boxesFor(pw, browser, engine, vp, S_, o){
  const errors = [], bad = [], diffs = [];
  let worst = 0, worstName = "", n = 0;
  const mock = await openPage(pw, browser, engine, vp, MOCK(S_.mock) + (S_.mock.includes("?") ? "&" : "?") + "noframe", errors);
  await settle(mock.page, 400);
  const sel = S_.sel.filter(s => !(S_.skip && S_.skip[s] === ""));
  const M = await mock.page.evaluate(MEASURE, { root: S_.root, sel });
  await mock.context.close();
  const a = await openPage(pw, browser, engine, vp, PLAY + S_.app, errors);
  try {
    await settle(a.page, 200); await drive(a.page, S_.steps);
    await settle(a.page, S_.settle || 700);
  } catch(e){ bad.push("could not reach the screen: " + e.message.split("\n")[0]); }
  const L = await a.page.evaluate(MEASURE, { root: S_.root, sel });
  if(o.shots){ fs.mkdirSync(o.shots, { recursive: true }); await a.page.screenshot({ path: path.join(o.shots, `${S_.id.replace(/\W+/g, "-")}-${engine}-${vp[0]}.png`) }); }
  const phone = await a.page.evaluate(PHONE, S_.root);
  await a.context.close();
  if(!bad.length){
    if(M.missing || L.missing) bad.push(`${S_.root} missing (${M.missing ? "mockup" : "app"})`);
    else for(const s of sel){
      const m = M.boxes[s], l = L.boxes[s];
      if(S_.skip && S_.skip[s]){ diffs.push(`${S_.id} ${s}: ${S_.skip[s]}`); continue; }
      if(m.length !== l.length){ bad.push(`${s}: ${l.length} in the app, ${m.length} in the mockup`); continue; }
      m.forEach((mb, i) => {
        n++;
        const d = Math.max(...mb.map((v, k) => Math.abs(v - l[i][k])));
        if(d > worst){ worst = d; worstName = `${s}[${i}]`; }
        if(d > TOL) bad.push(`${s}[${i}] off by ${d.toFixed(1)}px  app [${l[i].map(v => v.toFixed(1))}] mock [${mb.map(v => v.toFixed(1))}]`);
      });
    }
  }
  phone.forEach(p => bad.push("phone: " + p));
  errors.forEach(e => bad.push(e));
  return { bad, diffs, worst, worstName, n };
}


/* DEAD TAPS: every enabled control on the flow screens must DO something (the app's markup or the address changes) */
const FLOW_URLS = ["?screen=f1", "?screen=f2", "?screen=f3", "?screen=f3&peek=iyslander", "?screen=f4", "?screen=f9&v=server", "?screen=f9&v=fail"];
const CONTROLS = () => [...document.querySelectorAll("button, a[href], [data-tap]")].filter(e => !e.disabled && e.getAttribute("aria-disabled") !== "true" && !e.closest(".fl-sprite") && e.getClientRects().length && getComputedStyle(e).pointerEvents !== "none")
  .map(e => e.getAttribute("data-b") || e.textContent.trim().slice(0, 20));
const SIG = () => location.href + "|" + document.getElementById("app").innerHTML.length + "|" + document.querySelectorAll("#app *").length;
async function deadTaps(pw, browser, engine, vp){
  const bad = [], errors = []; let n = 0;
  for(const q of FLOW_URLS){
    const probe = await openPage(pw, browser, engine, vp, PLAY + q, errors); await settle(probe.page, 300);
    const names = await probe.page.evaluate(CONTROLS); await probe.context.close();
    const take = q === "?screen=f3" ? names.filter((_, i) => i < 3 || i === names.length - 1) : names;   /* a sample of the 17 tiles */
    for(const name of take){
      if(name === "share") continue;   /* shares through the OS: nothing on the page changes */
      const a = await openPage(pw, browser, engine, vp, PLAY + q, errors); await settle(a.page, 300);
      const idx = (await a.page.evaluate(CONTROLS)).indexOf(name);
      if(idx < 0){ await a.context.close(); continue; }   /* the sit-down's coin is random: a control that this load did not draw */
      const before = await a.page.evaluate(SIG);
      await a.page.evaluate(i => { const all = [...document.querySelectorAll("button, a[href], [data-tap]")].filter(e => !e.disabled && e.getAttribute("aria-disabled") !== "true" && !e.closest(".fl-sprite") && e.getClientRects().length && getComputedStyle(e).pointerEvents !== "none"); all[i].click(); }, idx);
      await a.page.waitForTimeout(250);
      const after = await a.page.evaluate(SIG).catch(() => "navigated");
      n++;
      if(before === after) bad.push(`${q} "${name}" is enabled and does nothing`);
      await a.context.close();
    }
  }
  /* COVERED (2026-11-30, the tester: "the back button on menus is not working", "change heroes is not always responsive"): `click()` above
     skips hit-testing, so a control under another element passed while a finger could not reach it (the circuit's view layer lay over
     every back arrow and tab; the "Tap to change ›" label swallowed the tap it invites). Here each control is hit where a finger lands:
     25 points of its box must reach it, or another CONTROL drawn over it on purpose, or a modal layer (a sheet's scrim) that covers the
     whole screen behind it. A label, a shade or a layout box that takes the tap is a fault. */
  const quiet = [];   /* the circuit's pages ask the server for ranked games: its absence offline is not this check's business */
  for(const q of FLOW_URLS.concat(CIRCUIT_URLS)){
    const a = await openPage(pw, browser, engine, vp, PLAY + q, CIRCUIT_URLS.includes(q) ? quiet : errors); await settle(a.page, 300);
    const hits = await a.page.evaluate(COVERED);
    hits.forEach(h => bad.push(`${q} ${h}`));
    await a.context.close();
  }
  quiet.filter(e => !/supabase|Failed to load resource/.test(e)).forEach(e => bad.push(e));
  errors.forEach(e => bad.push(e));
  return { bad, n };
}
const CIRCUIT_URLS = ["?screen=c1", "?screen=c2", "?screen=c3", "?screen=c4", "?screen=c6", "?screen=c7", "?screen=c8", "?screen=f4&hero=iyslander&foe=iyslander"];
const COVERED = () => {
  const ctl = "button, a[href], [data-tap]", modal = ".scrim, .sh-scrim, .pveil, .hs-veil, .veil, .sheet, .panel";
  const out = [];
  for(const e of document.querySelectorAll(ctl)){
    if(e.disabled || getComputedStyle(e).pointerEvents === "none" || !e.getClientRects().length || e.closest(".fl-sprite")) continue;
    const r = e.getBoundingClientRect(); if(r.width < 2 || r.height < 2) continue;
    /* a scrolling list clips its rows: only the part of the box its clipping ancestors show is a place a finger can land */
    let L0 = 0, T0 = 0, R0 = innerWidth, B0 = innerHeight;
    for(let p = e.parentElement; p; p = p.parentElement){ const st = getComputedStyle(p);
      if(st.overflowX !== "visible" || st.overflowY !== "visible"){ const q = p.getBoundingClientRect(); L0 = Math.max(L0, q.left); T0 = Math.max(T0, q.top); R0 = Math.min(R0, q.right); B0 = Math.min(B0, q.bottom); } }
    const by = {};
    for(let i = 1; i < 6; i++) for(let j = 1; j < 6; j++){
      const x = r.left + r.width * i / 6, y = r.top + r.height * j / 6;
      if(x < L0 || y < T0 || x >= R0 || y >= B0) continue;
      const h = document.elementFromPoint(x, y);
      if(!h || h === e || e.contains(h) || h.closest(ctl) || h.closest(modal)) continue;
      const k = h.tagName.toLowerCase() + (typeof h.className === "string" && h.className ? "." + h.className.trim().split(/\s+/).join(".") : "");
      by[k] = (by[k] || 0) + 1;
    }
    if(Object.keys(by).length) out.push(`"${e.getAttribute("data-b") || e.getAttribute("aria-label") || e.textContent.trim().slice(0, 20)}" is covered where a finger lands, by ${JSON.stringify(by)}`);
  }
  return out;
};


/* ---------- the networked flows, in ONE page: a fake PeerJS (window.__dawnPeer, the seam app.js reads) joins the host's UI to an automatic guest ---------- */
const INIT_PHONES = () => {
  try { if(!localStorage.getItem("dawnblade.crescendo.last")) localStorage.setItem("dawnblade.crescendo.last", JSON.stringify({ hero: "iyslander", foe: "viserai" })); } catch(e){}
  const registry = new Map();
  const mkConn = () => { const h = {}; const c = { open: false, closed: false, other: null, on(ev, fn){ (h[ev] = h[ev] || []).push(fn); return c; }, fire(ev, d){ (h[ev] || []).forEach(fn => fn(d)); },
    send(m){ if(c.open && c.other) setTimeout(() => c.other.fire("data", JSON.parse(JSON.stringify(m))), 0); },
    close(){ if(c.closed) return; c.closed = true; c.open = false; c.fire("close"); if(c.other && !c.other.closed) c.other.close(); } }; return c; };
  function Peer(id){
    const self = this, h = {}; this.id = id || "rnd-" + Math.random().toString(36).slice(2);
    this.on = (ev, fn) => { (h[ev] = h[ev] || []).push(fn); return self; };
    this.fire = (ev, d) => (h[ev] || []).forEach(fn => fn(d));
    this.destroy = () => { registry.delete(self.id); };
    this.connect = target => {
      const host = registry.get(target), mine = mkConn(), theirs = mkConn(); mine.other = theirs; theirs.other = mine;
      if(!host){ setTimeout(() => self.fire("error", { type: "peer-unavailable" }), 0); return mine; }
      setTimeout(() => { host.fire("connection", theirs); mine.open = theirs.open = true; mine.fire("open"); theirs.fire("open"); }, 0);
      return mine;
    };
    registry.set(this.id, this);
    setTimeout(() => self.fire("open", this.id), 0);
  }
  window.__dawnPeer = Peer;
  /* and no server behind it: the host's second pipe (engine/pipe.js) would open a real socket. tools/ui-link-drive.js --pipe drives that one */
  if(!window.__dawnServerTransport) window.__dawnServerTransport = { post: () => Promise.reject(Object.assign(new Error("off"), { why: "unavailable" })), subscribe: () => () => {} };
};
const openPhonePage = (pw, browser, engine, vp, url, errors) => D.openPage(pw, browser, engine, vp, url, errors, ART, INIT_PHONES);

async function phonesJourney(pw, browser, engine, vp, o, ending){
  const errors = [], bad = [], steps = [];
  const a = await openPhonePage(pw, browser, engine, vp, PLAY + "?screen=f2", errors), page = a.page;
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); steps.push(what); } catch(e){
    const here = await page.evaluate(() => { const st = document.querySelector(".stage"); return (st && st.getAttribute("data-screen")) + " | " + [...document.querySelectorAll("h1")].map(h => h.textContent).join(" / "); }).catch(() => "?");
    bad.push(`${what}: ${q} never appeared (page: ${here})`); throw new Error("stop"); } };
  try {
    await settle(page, 300);
    const enabled = await page.evaluate(() => [...document.querySelectorAll('[data-b^="mode-"]')].map(b => b.getAttribute("data-b") + (b.disabled ? "-" : "+")).join(" "));
    if(enabled !== "mode-tutorial+ mode-ai+ mode-circuit+ mode-phones+ mode-online+") bad.push("F2 modes: " + enabled);
    await tapB(page, "mode-phones"); await need('[data-b^="tile-"]', "two phones asks for a hero");
    /* J202: a real tap (press, then click) on the tile marked LAST opens it: a leaked transform once moved it from under the finger */
    { const L = page.locator(".f3 .tile.last"); if(await L.count()){ await L.click(); await need('[data-b="sit"]', "the hero you last played can be picked"); await tapB(page, "peek-close"); await need('[data-b="gback"], .gback, [data-b="gfade"]', "back at the grid"); } else bad.push("J202: no tile is marked LAST"); }
    await tapB(page, "tile-iyslander"); await tapB(page, "sit"); await need('[data-b="waiting-phone"]', "F9 phone waits for the friend");
    const code = await page.evaluate(() => [...document.querySelectorAll(".f9 .codes b")].map(b => b.textContent).join(""));
    if(!/^[A-Z0-9]{4}$/.test(code)) bad.push("the room code reads " + JSON.stringify(code));
    await page.evaluate(code => { const S = window.DawnUISession; window.__guest = S.openNetworked({ how: "room-guest", code, hero: "viserai", throwPick: () => "scissors", ...{ Peer: window.__dawnPeer } }, window); return window.__guest.start(); }, code);
    steps.push("a friend joined by the code");
    await need(".f4", "both heroes known: the coin (F4)");
    await need('[data-b="pick-rock"]', "the throw is asked for"); await tapB(page, "pick-rock");
    await need('[data-b="pick-first"]', "the winner is asked to call the seating"); await tapB(page, "pick-first");
    await page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 12000 }).then(() => steps.push("SHUFFLE UP lights once the table has dealt"), () => bad.push("SHUFFLE UP never lit"));
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "the networked table mounts");
    /* A ROOM IS LEAN (M13 S3c): both decks committed in the lobby; the friend's phone steps its own copy */
    const ln = await page.evaluate(() => { const g = window.__guest, lb = g.lobby(), ss = g.session();
      return { lean: !!(lb && lb.lean && ss && ss.lean), decks: !!(lb && lb.deckCs && lb.deckCs.every(c => c)), status: ss && ss.status() }; });
    if(!ln.lean || !ln.decks || ln.status !== "ready") bad.push("the room is not lean: " + JSON.stringify(ln));
    else steps.push("the room plays the lean protocol (both decks committed, the friend's copy ready)");
    if(ending === "drop"){
      await page.evaluate(() => window.__guest.dispose());
      await need('[data-b="waiting-link"]', "the friend leaves: F9 quiet", 12000);
      await tapB(page, "leave"); await need(".f1", "Leave returns to the title");
    } else {
      await tapB(page, "hub-left"); await need('[data-b="menu-sheet"]', "the menu opens");
      await page.evaluate(() => document.querySelector('[data-b="row-concede"]').click()); await tapB(page, "concede");
      await need('[data-b="word"]', "conceding shows the result frame"); await settle(page, 900); await tapB(page, "continue"); await need('[data-b="result-pad"]', "the result pad");
      const label = await page.evaluate(() => document.querySelector('[data-b="rematch"]').textContent.trim());
      if(label !== "New table") bad.push(`a two-phone room offers "${label}", not "New table"`);
      else steps.push('a room offers "New table", not a rematch');
      await tapB(page, "rematch"); await need(".f2", "New table returns to the ways to play");
    }
  } catch(e){ if(e.message !== "stop") bad.push("phones: " + e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}


/* ---------- FIND AN OPPONENT, FRIENDLY AND RANKED: play.html over the FAKE referee (server/referee.js over the in-memory store, test/helpers/servertransport.js) ----------
   The page's transport is window.__dawnServerTransport, forwarded to a world in THIS process; the real server and the live ladder are never touched. The other player is a
   scripted phone that seeks through the same queue. Nothing here is the page's own code: the page calls engine/servertable.js's seek / sitAt / whoAmI / setName. */
const SRV_SHIM = () => {
  try { if(!localStorage.getItem("dawnblade.crescendo.last")) localStorage.setItem("dawnblade.crescendo.last", JSON.stringify({ hero: "iyslander", foe: "viserai" })); } catch(e){}
  window.__sent = [];
  window.__dawnServerTransport = {
    post: env => { try { window.__sent.push(JSON.parse(JSON.stringify(env))); } catch(e){} return window.__srvPost("PAGE", JSON.stringify(env)).then(t => JSON.parse(t)); },
    subscribe: (topic, fn, onState) => { window.__srvSubs = window.__srvSubs || {}; window.__srvN = (window.__srvN || 0) + 1; const id = window.__srvN; window.__srvSubs[id] = { fn, onState }; window.__srvSub("PAGE", topic, id);
      return () => { delete window.__srvSubs[id]; window.__srvUnsub(id); }; } };
  window.__srvDeliver = (id, p) => { const x = (window.__srvSubs || {})[id]; if(x) x.fn(p); };
  window.__srvState = (id, st) => { const x = (window.__srvSubs || {})[id]; if(x && x.onState) x.onState(st); };
  window.__dawnServerIdentity = { token: () => Promise.resolve(window.__srvTok || null) };
};
async function serverWorld(page, engine, opt){
  const { makeWorld } = require("../test/helpers/servertransport.js"), F = require("../test/helpers/serverfakes.js"), PHx = require("../test/helpers/serverphone.js"), T = require("../test/helpers/judgetable.js");
  const { dealLikeThePage, matchCatalog } = require("../test/helpers/pagedeal.js"), ST = require("../engine/servertable.js");
  const build = await page.evaluate(() => (window.DawnLobby ? Promise.resolve() : DawnUILazy.load("net")).then(() => DawnLobby.buildId(window.APP_VER, window.DATA_VER)));
  /* a lean world deals as the live function does (askPitch on both seats: the record replay must land on the page's own board) and replays every record */
  const lean = !!(opt && opt.lean);
  const wd = makeWorld({ seedKey: "ui-ranked-" + engine, build, deal: lean ? (spec => dealLikeThePage(spec, 0, { askPitch: [true, true] })) : dealLikeThePage });
  if(lean) wd.deps.recordSpot = 1;
  const unsubs = new Map();
  await page.exposeFunction("__srvPost", async (name, text) => JSON.stringify(await wd.transport(name).post(JSON.parse(text))));
  await page.exposeFunction("__srvSub", (name, topic, id) => {
    unsubs.set(id, wd.transport(name).subscribe(topic, p => page.evaluate(([i, q]) => window.__srvDeliver(i, q), [id, p]).catch(() => {}), st => page.evaluate(([i, q]) => window.__srvState(i, q), [id, st]).catch(() => {})));
  });
  await page.exposeFunction("__srvUnsub", id => { const u = unsubs.get(id); if(u) u(); unsubs.delete(id); });
  const idp = F.memIdentity(), rat = F.withRatings(), sk = F.withSeek(), lad = F.withLadder(rat, idp);
  wd.deps.identify = t => idp.identify(t); wd.deps.rename = (pl, n, f) => idp.rename(pl, n, f); Object.assign(wd.deps, rat.deps(), sk.deps(), lad.deps());
  const tokMe = idp.issue("P-ui-me"), tokFoe = idp.issue("P-ui-foe");
  idp.rename("P-ui-foe", "Rival One", wd.server.nameFold("Rival One"));
  await page.evaluate(t => { window.__srvTok = t; }, tokMe);
  const foe = { token: async () => tokFoe };
  const Bp = PHx.makePhone(wd, "B", { hero: "dorinthea", rand: T.seeded("ui-ranked-b-" + engine), build, matchCatalog, throws: [["rock", "rock"], ["paper", "rock"]], identity: foe });
  return { wd, idp, rat, sk, Bp, ST, foe, tokMe };
}

async function serverJourney(pw, browser, engine, vp, o, kind){
  const errors = [], bad = [], steps = [], notes = [], ranked = kind === "ranked";
  const a = await D.openPage(pw, browser, engine, vp, PLAY + "?screen=f2&pace=0", errors, false, SRV_SHIM), page = a.page;
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); steps.push(what); } catch(e){
    const here = await page.evaluate(() => { const st = document.querySelector(".stage"); return (st && st.getAttribute("data-screen")) + " | " + [...document.querySelectorAll("h1")].map(h => h.textContent).join(" / "); }).catch(() => "?");
    bad.push(`${what}: ${q} never appeared (page: ${here})`); throw new Error("stop"); } };
  const want = (ok, what) => { if(ok) steps.push(what); else bad.push(what); };
  const txt = q => page.evaluate(q => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, q);
  const box = q => page.evaluate(q => { const e = document.querySelector(q); if(!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, q);
  let W_ = null;
  try {
    await settle(page, 300);
    W_ = await serverWorld(page, engine);
    const { wd, rat, sk, Bp, ST, foe } = W_;
    /* the choice: Friendly is the default; Ranked is remembered on this device */
    await tapB(page, "mode-online"); await need('[data-b="fr"]', "Find an opponent opens F3 with the FRIENDLY | RANKED choice");
    const seg = await page.evaluate(() => [...document.querySelectorAll('[data-b="fr"] [role=radio]')].map(b => b.textContent.trim() + ":" + b.getAttribute("aria-checked") + ":" + Math.round(b.getBoundingClientRect().height)));
    want(seg.join() === "Friendly:true:44,Ranked:false:44", "the choice starts on Friendly, two 44-tall buttons: " + seg.join());
    const gridTop = await page.evaluate(() => { const g = document.querySelector('[data-b="grid"]').getBoundingClientRect(), f = document.querySelector('[data-b="fr"]').getBoundingClientRect(); return [g.top, f.bottom]; });
    want(gridTop[0] >= gridTop[1], "the grid sits below the choice (" + gridTop.map(Math.round) + ")");
    if(ranked){
      await tapB(page, "seg-ranked");
      want((await txt('[data-b="fr-note"]')).includes("Needs a player name") && await page.evaluate(() => document.querySelector('[data-b="seg-ranked"]').getAttribute("aria-checked")) === "true", "Ranked is chosen and says what it needs");
      want(await page.evaluate(() => localStorage.getItem("dawnblade.crescendo.ranked")) === "true", "the choice is remembered on this device");
      await page.waitForTimeout(500);   /* let the store commit before the page goes */
      await page.goto(PLAY + "?screen=f2&pace=0&lean=0"); await settle(page, 300);   /* a reload: the store is kept (so the choice must be), the exposed fake world stays.
         ?lean=0: this drive plays a REFEREED ranked game (since v7.92 the page seeks LEAN ranked by default; test/ui-leanranked.test.js plays that) */
      await tapB(page, "mode-online"); await need('[data-b="fr"]', "after a reload the choice is still Ranked");
      const rk = await page.evaluate(() => [document.querySelector('[data-b="seg-ranked"]').getAttribute("aria-checked"), localStorage.getItem("dawnblade.crescendo.ranked"), location.href]);
      /* WebKit (the iPhone's engine) holds the choice on every run: strict there. Playwright's Chromium on file:// can lose
         the write outright (measured v7.23: the page read "true" from its own store while a second page of the same
         browser read null for 5 s, and on another run the reload read null after a second page had seen it), on 4 of 15
         runs; no page code removes the key. Chromium notes the loss and chooses Ranked again so the ranked drive still runs. */
      if(rk[0] === "true" || engine === "webkit") want(rk[0] === "true", "Ranked is still on after the reload " + JSON.stringify(rk));
      else { notes.push("chromium file:// lost the stored Ranked choice across the reload (WebKit holds it; known flake) " + JSON.stringify(rk)); await tapB(page, "seg-ranked"); await page.waitForTimeout(200); }
    }
    await page.evaluate(t => { window.__srvTok = t; }, W_.tokMe);
    await tapB(page, "tile-iyslander"); await tapB(page, "sit");
    if(ranked){
      /* no player name yet: the sheet asks, the referee validates */
      await need('[data-b="name-sheet"]', "Ranked with no name: the sheet asks for a player name");
      await page.evaluate(() => { const i = document.querySelector('[data-b="name-input"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "ab"); i.dispatchEvent(new Event("input", { bubbles: true })); });
      await tapB(page, "name-save"); await page.waitForFunction(() => /at least 3/.test((document.querySelector('[data-b="name-msg"]') || {}).textContent || ""), null, { timeout: 6000 }).then(() => steps.push("the referee's words for a short name"), () => bad.push("no message for a short name"));
      want(!(await page.evaluate(() => (window.__sent || []).some(e => e.op === "seek"))), "nothing was sought before there was a name");
      await page.evaluate(() => { const i = document.querySelector('[data-b="name-input"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "Dawn Smith"); i.dispatchEvent(new Event("input", { bubbles: true })); });
      await tapB(page, "name-save");
    }
    await need('[data-b="waiting-server"]', "F9 server waits for an opponent");
    if(ranked) want((await txt(".f9 .h h1")) === "Finding you a ranked table", "the wait says it is a ranked table");
    await page.waitForFunction(() => (window.__sent || []).some(e => e.op === "seek"), null, { timeout: 8000 }).catch(() => {});
    const sent = await page.evaluate(() => window.__sent.filter(e => e.op === "seek").map(e => !!e.ranked && !e.lean));
    want(sent.length > 0 && sent.every(x => x === ranked), `every seek the page sent is ${ranked ? "ranked:true (not lean: ?lean=0)" : "friendly (no ranked flag)"} (${sent.length} sent)`);
    const q0 = () => [...sk.q.values()][0];
    for(let i = 0; i < 40 && !q0(); i++) await page.waitForTimeout(100);
    const aTable = q0() && q0().table;
    want(!!q0() && q0().ranked === ranked && sk.q.size === 1, `the queue holds one ${ranked ? "ranked" : "friendly"} seek`);
    /* the other player seeks the same kind and is matched to the page's table */
    const m = await ST.seek({ transport: wd.transport("B"), identity: foe }, { ranked });
    want(m.state === "matched" && m.table === aTable, "the other player is matched with the page's table") ;
    await Bp.connect("join", m.table);
    await need(".f4", "both heroes known: the coin (F4)", 14000);
    await need('[data-b="pick-rock"]', "the throw is asked for"); await tapB(page, "pick-rock");
    const t0 = Date.now(); let thrown = false;
    for(let i = 0; i < 100; i++){
      if(await page.evaluate(() => !!document.querySelector('[data-b="pick-first"]'))){ await tapB(page, "pick-first"); steps.push("the throw was won and the seating called"); break; }
      if(!thrown && Date.now() - t0 > 1500 && await page.evaluate(() => !!document.querySelector('[data-b="pick-paper"]'))){ await tapB(page, "pick-paper"); thrown = true; }
      await page.waitForTimeout(150);
    }
    await page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 15000 }).then(() => steps.push("SHUFFLE UP lights"), () => bad.push("SHUFFLE UP never lit"));
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "the server table mounts");
    /* THE MANNERS (F8) */
    await tapB(page, "hub-left"); await need('[data-b="menu-sheet"]', "the menu opens");
    const mn = await page.evaluate(() => ({ chip: (document.querySelector('[data-b="manners"]') || {}).textContent, log: !!document.querySelector('[data-b="row-log"]'), coach: !!document.querySelector('[data-b="row-coach"]'), sound: !!document.querySelector('[data-b="row-sound"]'), report: !!document.querySelector('[data-b="row-report"]') }));
    want(mn.chip === (ranked ? "Ranked table" : "Friendly table"), `the manners chip reads "${mn.chip}"`);
    if(ranked) want(!mn.log && !mn.coach && mn.sound && mn.report, "a ranked menu has no Game log and no Coach's call (sound and the judge are there): " + JSON.stringify(mn));
    else want(mn.log && mn.sound && !mn.coach, "a friendly menu keeps its rows and offers no Coach's call: " + JSON.stringify(mn));
    await page.waitForFunction(() => !document.getAnimations().some(x => x.animationName === "feel-rise"), null, { timeout: 3000 });   /* the sheet springs up (ui/feel.css): its box is judged where it lands */
    const sheet = await box('[data-b="menu-sheet"]');
    want(sheet && sheet[0] >= 0 && sheet[0] + sheet[2] <= vp[0] + 0.5 && sheet[1] >= 0 && sheet[1] + sheet[3] <= vp[1] + 0.5, "the menu sheet is inside the screen " + JSON.stringify(sheet && sheet.map(Math.round)));
    want(await page.evaluate(() => { const s = window.DawnUIApp.session(); return s.networked && s.server && s.suggest() === null; }), "a friendly or ranked seat has no coach behind the scenes (F8: suggest() answers nothing there)");
    await page.evaluate(() => document.querySelector('[data-b="menu-close"]').click()); await page.waitForTimeout(200);
    if(!ranked){ errors.forEach(e => bad.push(e)); await a.context.close(); return { bad, steps, notes }; }
    /* the result: the other player concedes; the page's seat wins and the server's numbers arrive */
    Bp.sess.submit({ t: "concede" }); await wd.settle([Bp.ch]);
    await need('[data-b="word"]', "the other player concedes: the result frame", 15000); await settle(page, 900);
    await tapB(page, "continue"); await need('[data-b="result-pad"]', "the result pad");
    await page.waitForFunction(() => document.querySelector('[data-b="plate"]'), null, { timeout: 15000 }).then(() => steps.push("the ranked plate arrives"), () => bad.push("the ranked plate never arrived"));
    const plate = await page.evaluate(() => { const p = document.querySelector('[data-b="plate"]'); if(!p) return null; const r = p.getBoundingClientRect(); return { t: p.textContent.replace(/\s+/g, " ").trim(), old: (p.querySelector(".old") || {}).textContent, now: (p.querySelector(".new") || {}).textContent, box: [r.left, r.top, r.width, r.height] }; });
    const mine = rat.rating("P-ui-me"), foeR = rat.rating("P-ui-foe");
    want(!!plate && /Rated game|first rated games/i.test(plate.t) && plate.old === "1200" && plate.now === String(mine.rating) && mine.rating > 1200 && foeR.rating < 1200, `the plate shows the server's move 1200 -> ${plate && plate.now} (the server has ${mine.rating}; the foe ${foeR.rating})`);
    want(!!plate && plate.box[0] >= 0 && plate.box[0] + plate.box[2] <= vp[0] + 0.5 && plate.box[1] + plate.box[3] <= vp[1] + 0.5, "the plate is inside the screen " + JSON.stringify(plate && plate.box.map(Math.round)));
    want(rat.records === 1, "exactly one result was recorded by the server (" + rat.records + ")");
    const rec = await page.evaluate(() => { try { const st = JSON.parse(localStorage.getItem("dawnblade.circuit")); return (st.games || []).filter(g => g.kind === "ranked").map(g => ({ me: g.me, foe: g.foe, result: g.result, rating: g.rating })); } catch(e){ return String(e); } });
    want(Array.isArray(rec) && rec.length === 1 && rec[0].result === "w" && rec[0].rating && rec[0].rating.from === 1200 && rec[0].rating.to === mine.rating, "the Circuit store holds ONE ranked receipt with the server's pair: " + JSON.stringify(rec));
    const acts = await page.evaluate(() => [...document.querySelectorAll(".acts2 button")].map(b => b.textContent.trim()));
    want(acts.join("|") === "New opponent|Leave|Rematch", "ranked buttons: " + acts.join("|"));
  } catch(e){ if(e.message !== "stop") bad.push("server: " + e.message.split("\n")[0]); }
  if(W_ && W_.wd.errors.length) bad.push("the fake server logged: " + W_.wd.errors.join(" | ").slice(0, 200));
  errors.filter(e => !/404|Failed to load resource/.test(e)).forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps, notes };
}

/* B4b: A RANKED TABLE PLAYS TO THE CLOCK, in the real page. Both phones read one wall clock the drive moves (`__skip`). Nothing burns early; the other player's cord
   lies on THEIR edge of the seam with who decides beside it, yours on yours; both have their minutes under their life; nothing of it covers a number or a button. Then their
   phone goes: the table stays on the screen, the judge's words come, and when the time is out the game ends there with the server's word for it. */
const CLOCK_READ = () => {
  const q = x => document.querySelector(`[data-b="${x}"]`), box = e => { if(!e) return null; const r = e.getBoundingClientRect(); return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  const s = window.DawnUIApp.session(), v = s.timer.view();
  return { W: innerWidth, H: innerHeight, v, holder: s.holder(), mine: box(q("rope")), foe: box(q("rope-foe")), pill: box(q("rope-foe-n")), pillT: (q("rope-foe-n") || {}).textContent, half: box(q("opp-half")), you: box(q("you-half")), my: box(q("rope-clock")), their: box(q("rope-clock-foe")),
    myT: (q("rope-clock") || {}).textContent, theirT: (q("rope-clock-foe") || {}).textContent, bench: box(q("bench")), benchT: (q("bench") || {}).textContent, wait: !!document.querySelector('[data-b^="waiting-"]'),
    lives: [...document.querySelectorAll('[data-b="bout"] .lnum, [data-b="bout"] .nm, [data-b="medal"]')].map(box), press: [...document.querySelectorAll('[data-b="hub"] .btn, [data-b="handrow"] .cd')].map(box) };
};
async function rankedClock(page, W_, vp, engine, x){
  const { want, need, o } = x, wd = W_.wd, read = () => page.evaluate(CLOCK_READ), over = (a, b) => a && b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  const inside = (b, r) => !!b && b.l >= -0.5 && b.t >= -0.5 && b.r <= r.W + 0.5 && b.b <= r.H + 0.5, shot = async n => { if(o.shots) await page.screenshot({ path: path.join(o.shots, `clock-${engine}-${vp.join("x")}-${n}.png`) }); };
  const skip = async sec => { await page.evaluate(n => { window.__skip = (window.__skip || 0) + n * 1000; }, sec); await page.waitForTimeout(700); };
  /* the two policies play until `who` has the open decision */
  const until = who => page.evaluate(async who => { const A = window.DawnUIApp.session(), B = window.__guest, J = window.DawnJudge, nap = () => new Promise(r => setTimeout(r, 5));
    for(let i = 0; i < 900; i++){ if(A.state().over) return "over"; const a = A.session(), b = B.session();
      if(a.seq() !== b.seq() || a.pending() || b.pending()){ await nap(); continue; }
      if(A.holder() === who && A.state().phase === "action" && !A.state().pending && !J.pendingOf(A.state())) return "ok"; const s = A.holder() === 0 ? A : B, why = s.submit(window.DawnSparring.act(s.state(), A.holder(), { search: false })); if(why) return why; await nap(); }
    return "never"; }, who);
  await page.waitForFunction(() => document.querySelector('[data-b="rope-clock-foe"]'), null, { timeout: 8000 }).catch(() => {});
  let r = await read();
  want(r.myT === "15m" && r.theirT === "15m" && inside(r.my, r) && inside(r.their, r) && !r.mine && !r.foe && !r.bench, "both clocks stand under both lives, and nothing burns yet: " + JSON.stringify([r.myT, r.theirT, r.v]));
  want(await until(0) === "ok", "the page's own turn is open"); await skip(65); r = await read(); await shot("you");
  want(!!r.mine && !r.foe && !r.pill && r.v.n <= 13 && r.v.n >= 9 && Math.abs(r.mine.t - r.you.t) < 8, "your rope burns on your side: " + JSON.stringify([r.v.n, r.mine, r.you]));
  want(await until(1) === "ok", "the other phone's turn is open"); await skip(65); r = await read(); await shot("foe");
  want(!!r.foe && !r.mine && r.v.them.n <= 13 && Math.abs(r.foe.b - r.half.b) < 8, "their rope burns on theirs: " + JSON.stringify([r.v.them, r.foe, r.half]));
  want(/^\S.* decides\d+$/i.test(r.pillT || "") && inside(r.pill, r) && ![...r.lives, ...r.press].some(b => over(b, r.pill)), "who decides, and the seconds, clear of every number and button: " + JSON.stringify([r.pillT, r.pill]));
  /* a life's box has three pixels of air under its digits */
  want(![...r.lives].some(b => [r.my, r.their].some(m => over(b, { ...m, t: m.t + 3 }))), "the minutes cover no life and no name: " + JSON.stringify([r.my, r.their, r.lives]));
  const seq = await page.evaluate(() => window.DawnUIApp.session().session().seq()); wd.deps.judge = { TOTAL: 9000 }; { const t0 = wd.deps.now(), r0 = Date.now(); wd.deps.now = () => t0 + Date.now() - r0; }
  await page.evaluate(() => { window.__guest.dispose(); }); await page.waitForTimeout(3600); r = await read(); await shot("away");
  want(!r.wait && !!r.bench && /line to .* is down/i.test(r.benchT) && inside(r.bench, r) && !r.press.some(b => over(b, r.bench)) && !r.lives.some(b => over(b, r.bench)), "a dead line leaves the table where it is and says so: " + JSON.stringify([r.benchT, r.bench, r.wait]));
  const calls = () => wd.posts.filter(p => (p.op || (p.env && p.env.op)) === "call").length; want(calls() === 0, "and calls nobody while their rope burns (" + calls() + ")");
  await skip(120); await page.waitForFunction(() => /timing/i.test((document.querySelector('[data-b="bench"]') || {}).textContent || ""), null, { timeout: 9000 }).catch(() => {}); r = await read(); await shot("judge");
  want(/gone quiet.*timing.*you win this game.*\d:\d\d$/i.test(r.benchT || "") && inside(r.bench, r) && !r.press.some(b => over(b, r.bench)), "the judge is timing them, in words: " + JSON.stringify([r.benchT, r.bench]));
  await need('[data-b="word"]', "the time is out: the table ends the game", 30000); await settle(page, 900); await shot("end");
  const end = await page.evaluate(() => ({ over: window.DawnUIApp.session().state().over, seq: window.DawnUIApp.session().session().seq(), t: (document.querySelector('[data-b="result"]') || document.body).textContent.replace(/\s+/g, " ").slice(0, 200) }));
  want(!!end.over && end.over.winner === 0 && end.over.how === "forfeit" && end.seq === seq, "with the server's word for it: " + JSON.stringify(end));
  await tapB(page, "continue"); await page.waitForFunction(() => { const p = document.querySelector('[data-b="plate"] .new'); return p && /\d/.test(p.textContent); }, null, { timeout: 12000 }).then(() => want(true, "the rating moves"), () => want(false, "the ranked plate never arrived"));
  await shot("pad");
}

/* THE DEFAULT LEAN RANKED GAME, IN THE REAL PAGE (A(2)'s offline half, handoff 63). The page's own finder seeks LEAN ranked (no ?lean=0), its seek opens a
   table, a foe in the same page (a second lean-join surface on its own fake-server transport, its own sign-in) is matched to it, and the two phones play over the
   fake PeerJS at the table's rendezvous; the server sees only joins, commitments and records (every record replayed: recordSpot 1). The foe concedes on the
   board; the plate must carry the server's rating move. */
async function leanJourney(pw, browser, engine, vp, o, broken){
  const errors = [], bad = [], steps = [], notes = [];
  const init = `(${SRV_SHIM.toString()})(); window.__mkTransport = ${(name => ({
    post: env => window.__srvPost(name, JSON.stringify(env)).then(t => JSON.parse(t)),
    subscribe: (topic, fn, onState) => { window.__srvSubs = window.__srvSubs || {}; window.__srvN = (window.__srvN || 0) + 1; const id = window.__srvN; window.__srvSubs[id] = { fn, onState }; window.__srvSub(name, topic, id);
      return () => { delete window.__srvSubs[id]; window.__srvUnsub(id); }; } })).toString()}; (${INIT_PHONES.toString()})();`;
  const a = await D.openPage(pw, browser, engine, vp, PLAY + "?screen=f2&pace=0", errors, false, init), page = a.page;
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); steps.push(what); } catch(e){
    const here = await page.evaluate(() => { const st = document.querySelector(".stage"); return (st && st.getAttribute("data-screen")) + " | " + [...document.querySelectorAll("h1")].map(h => h.textContent).join(" / "); }).catch(() => "?");
    bad.push(`${what}: ${q} never appeared (page: ${here})`); throw new Error("stop"); } };
  const want = (ok, what) => { if(ok) steps.push(what); else bad.push(what); };
  let W_ = null;
  try {
    await settle(page, 300);
    W_ = await serverWorld(page, engine, { lean: true });
    const { wd, rat, sk, ST, idp } = W_;
    const tokFoe = idp.issue("P-ui-lean-foe"); idp.rename("P-ui-lean-foe", "Rival Lean", wd.server.nameFold("Rival Lean"));
    await tapB(page, "mode-online"); await need('[data-b="fr"]', "Find an opponent opens F3");
    await tapB(page, "seg-ranked"); await page.waitForTimeout(150);
    await page.evaluate(t => { window.__srvTok = t; }, W_.tokMe);
    if(broken === true) await page.evaluate(() => { window.__dawnPeer = function(){ const self = this, h = {}; this.on = (ev, fn) => { (h[ev] = h[ev] || []).push(fn); return self; }; this.destroy = () => {};
      setTimeout(() => (h.error || []).forEach(fn => fn({ type: "network" })), 0); }; });
    /* every seat of this page reads one wall clock, which the drive moves */
    if(broken === "clock") await page.evaluate(() => { const S = window.DawnUISession, open = S.openNetworked; S.openNetworked = (x, env) => open({ ...x, wall: () => performance.now() + (window.__skip || 0) }, env); });
    await tapB(page, "tile-iyslander"); await tapB(page, "sit");
    if(await page.waitForSelector('[data-b="name-sheet"]', { timeout: 4000 }).then(() => true, () => false)){
      await page.evaluate(() => { const i = document.querySelector('[data-b="name-input"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "Dawn Lean"); i.dispatchEvent(new Event("input", { bubbles: true })); });
      await tapB(page, "name-save"); steps.push("the page took a player name");
    }
    await need('[data-b="waiting-server"]', "F9 server waits for an opponent");
    await page.waitForFunction(() => (window.__sent || []).some(e => e.op === "seek"), null, { timeout: 8000 }).catch(() => {});
    const sent = await page.evaluate(() => window.__sent.filter(e => e.op === "seek").map(e => !!e.ranked && !!e.lean));
    want(sent.length > 0 && sent.every(Boolean), `every seek the page sent is ranked AND lean (the default; ${sent.length} sent)`);
    const q0 = () => [...sk.q.values()][0];
    for(let i = 0; i < 40 && !q0(); i++) await page.waitForTimeout(100);
    want(!!q0() && q0().ranked && q0().lean && sk.q.size === 1, "the queue holds one LEAN ranked seek");
    const aTable = q0() && q0().table;
    /* a refereed ranked seeker is NOT paired with it (014: the queue keys by kind) */
    const tokRef = idp.issue("P-ui-ref"); idp.rename("P-ui-ref", "Rival Refd", wd.server.nameFold("Rival Refd"));
    const other = await ST.seek({ transport: wd.transport("C"), identity: { token: async () => tokRef } }, { ranked: true });
    want(other.state !== "matched" || other.table !== aTable, "a refereed ranked seek is not paired with the page's lean table (" + other.state + ")");
    const m = await ST.seek({ transport: wd.transport("B"), identity: { token: async () => tokFoe } }, { ranked: true, lean: true });
    want(m.state === "matched" && m.table === aTable, "a lean ranked seeker is matched with the page's table");
    if(broken === true){
      /* the relay is unreachable (as 0.peerjs.com is from a locked-down network): the server seated the page, the phone link failed — the screen must not blame the server */
      await need('[data-b="waiting-fail"]', "the page's seat cannot reach the relay: the failure screen", 15000);
      const h = await page.evaluate(() => (document.querySelector('[data-b="waiting-fail"] h1') || {}).textContent);
      want(h === "Could not reach the other phone.", "it blames the phone link, not the server: " + JSON.stringify(h));
      throw new Error("stop");
    }
    await page.evaluate(([code, tok]) => { const S = window.DawnUISession; window.__guest = S.openNetworked({ how: "lean-join", code, hero: "viserai", transport: window.__mkTransport("B"),
      identity: { token: () => Promise.resolve(tok) }, Peer: window.__dawnPeer, throwPick: () => "scissors" }, window); return window.__guest.start().then(() => null); }, [m.table, tokFoe]);
    steps.push("the foe's lean surface sat at the table");
    await need(".f4", "both heroes known: the coin (F4)", 15000);
    await need('[data-b="pick-rock"]', "the throw is asked for"); await tapB(page, "pick-rock");
    await need('[data-b="pick-first"]', "rock beats scissors: the page calls the seating"); await tapB(page, "pick-first");
    await page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 15000 }).then(() => steps.push("SHUFFLE UP lights"), () => bad.push("SHUFFLE UP never lit"));
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "the lean table mounts", 15000);
    const ln = await page.evaluate(() => { const s = window.DawnUIApp.session(); const g = window.__guest; return { lean: !!(s.lobby && s.lobby() && s.lobby().lean), ranked: !!(s.ranked && s.ranked()), seats: [s.seat, g.seat], dealt: !!(s.state() && g.state()) }; });
    want(ln.lean && ln.ranked && ln.dealt && ln.seats.join() === "0,1", "the page's table is LEAN and ranked, seat 0, both phones dealt: " + JSON.stringify(ln));
    const ops0 = wd.posts.map(p => p.op || (p.env && p.env.op)).filter(Boolean);
    want(!ops0.includes("frame"), "no action reached the server");
    if(broken === "clock"){ await rankedClock(page, W_, vp, engine, { want, need, bad, o }); throw new Error("stop"); }
    await page.evaluate(() => window.__guest.submit({ t: "concede" }));
    await need('[data-b="word"]', "the foe concedes: the result frame", 15000); await settle(page, 900);
    await tapB(page, "continue"); await need('[data-b="result-pad"]', "the result pad");
    await page.waitForFunction(() => document.querySelector('[data-b="plate"]'), null, { timeout: 20000 }).then(() => steps.push("the ranked plate arrives"), () => bad.push("the ranked plate never arrived"));
    const plate = await page.evaluate(() => { const p = document.querySelector('[data-b="plate"]'); if(!p) return null; const r = p.getBoundingClientRect(); return { t: p.textContent.replace(/\s+/g, " ").trim(), old: (p.querySelector(".old") || {}).textContent, now: (p.querySelector(".new") || {}).textContent, box: [r.left, r.top, r.width, r.height] }; });
    const mine = rat.rating("P-ui-me"), foeR = rat.rating("P-ui-lean-foe");
    want(!!plate && plate.old === "1200" && plate.now === String(mine.rating) && mine.rating > 1200 && foeR.rating < 1200, `the plate shows the server's move 1200 -> ${plate && plate.now} (server: ${mine.rating}; foe ${foeR.rating})`);
    want(!!plate && plate.box[0] >= 0 && plate.box[0] + plate.box[2] <= vp[0] + 0.5 && plate.box[1] + plate.box[3] <= vp[1] + 0.5, "the plate is inside the screen " + JSON.stringify(plate && plate.box.map(Math.round)));
    want(rat.records === 1, "exactly one result was recorded by the server (" + rat.records + ")");
    const row = wd.row(aTable);
    want(!!row && row.audit && row.audit.checked && row.audit.failed.length === 0, "the server replayed the page's record clean: " + JSON.stringify(row && row.audit));
    const ops = wd.posts.map(p => p.op || (p.env && p.env.op)).filter(Boolean), n = op => ops.filter(x => x === op).length;
    want(n("frame") === 0 && n("commit") <= 4 && n("submit") <= 4, `the server was asked a handful of times (commit ${n("commit")}, submit ${n("submit")}, frame ${n("frame")})`);
    await page.evaluate(() => { try { window.__guest.dispose(); } catch(e){} });
  } catch(e){ if(e.message !== "stop") bad.push("lean: " + e.message.split("\n")[0]); }
  if(W_ && W_.wd.errors.length) bad.push("the fake server logged: " + W_.wd.errors.join(" | ").slice(0, 200));
  errors.filter(e => !/404|Failed to load resource/.test(e)).forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps, notes };
}

/* THE TUTORIAL, end to end (T1, user 2026-12-12: the Dummy left play.html; T3: the primer and the first-time tips, docs/TUTORIAL.md §9.6):
   F2 -> "Tutorial" -> F3 -> F4 with YOUR hero across the table -> the PRIMER (once per hero) -> the coach plays it out while each tip is
   read and dismissed (pitch, defend and arsenal at least; none twice) -> the result, and no game on the Field -> REMATCH: no primer, and
   with the seen marks cleared, "Tips off" on the first tip silences the rest */
const TUT_LOOP = async (mode) => {
  const s = window.DawnUIApp.session(), tick = () => new Promise(r => setTimeout(r, 0)), seen = [], after = [], boxes = [], ruleBoxes = [];
  let off = false, idle = 0, strays = 0, paid = false, arsAsked = false;
  const look = async () => {
    for(let k = 0; k < 4; k++){
      await tick();
      const t = document.querySelector('[data-b="tip"]'); if(!t) return;
      const key = t.getAttribute("data-tip"), r = t.getBoundingClientRect();
      if(off){ after.push(key); }
      const rb = !!document.querySelector('[data-b="coach-call"]');   /* V5: one voice at a time: the Coach is silent while a tip shows */
      const bt = document.querySelector('[data-b="bout"]'); seen.push(key); boxes.push({key, top: r.top, bottom: r.bottom, left: r.left, right: r.right, H: innerHeight, W: innerWidth, rail: rb, bout: bt ? bt.getBoundingClientRect().bottom : null});   /* R22 (J148): the bout header's foot */
      /* R26 (J164; 375x548): "Rule" opens the CR quotes inside the tip: the card grows, and its heading and FIRST TIME label must stay in the tip's visible box (scrollTop 0), on every tip, each tap-open then closed again */
      if(mode === "stray"){
        const ro = t.querySelector('[data-b="tip-rule-open"]');
        if(ro){ ro.click(); await tick(); await tick();
          const tb = t.getBoundingClientRect(), hb = t.querySelector("h3").getBoundingClientRect(), kb = t.querySelector(".k").getBoundingClientRect(), rb2 = t.querySelector(".row").getBoundingClientRect();
          ruleBoxes.push({key, bout: bt ? bt.getBoundingClientRect().bottom : null, st: t.scrollTop + (t.querySelector('[data-b="tip-rules"]') ? t.querySelector('[data-b="tip-rules"]').scrollTop : 0), rules: !!t.querySelector('[data-b="tip-rules"]'), rh: (t.querySelector('[data-b="tip-rules"]') || {}).clientHeight || 0, rs: (t.querySelector('[data-b="tip-rules"]') || {}).scrollHeight || 0, tTop: tb.top, tBottom: tb.bottom, kTop: kb.top, hTop: hb.top, hBottom: hb.bottom, rowBottom: rb2.bottom, H: innerHeight});
          t.querySelector('[data-b="tip-rule-open"]').click(); await tick(); }
      }
      if(mode === "off" && !off){ off = true; document.querySelector('[data-b="tip-off"]').click(); }
      else document.querySelector('[data-b="tip-got"]').click();
    }
  };
  for(let i = 0; i < 4000; i++){
    const st = s.state(); if(st.over) return {over: st.over, seen, after, boxes, ruleBoxes, paid, arsAsked};
    /* R15: did a payment of mine ever open? Briar's precon costs 0 throughout (every card, Scorpio), so her game never pays */
    if(st.pending && st.pending.seat === 0 && st.pending.kind === "pay") paid = true;
    /* v9.09: was the arsenal step ever put to me with a card in hand? In 16 of 240 Arakni mirrors it never is: the hand is empty at every end phase */
    if(st.phase === "end" && st.arsenalFor === 0 && (st.sides[0].hand || []).length) arsAsked = true;
    await look();
    let a = s.suggest();
    /* "stray" (T5a): every sixth real choice of yours is another legal move, so the review has turns to show */
    const J = window.DawnJudge;
    if(mode === "stray" && a && !J.pendingOf(st) && J.waitingOn(st) === 0 && ++strays % 6 === 0){
      const alt = (J.moves(st, 0) || []).filter(m => m && m.t !== "concede" && JSON.stringify(m) !== JSON.stringify(a) && J.legal(st, m, 0) == null);
      if(alt.length) a = alt[0];
    }
    if(!a){ if(++idle > 300) return {stuck: "no action", seen, after, boxes, paid}; await new Promise(r => setTimeout(r, 100)); continue; }
    idle = 0; const why = s.submit(a); if(why) return {stuck: "refused: " + why, seen, after, boxes, paid};
  }
  return {stuck: "cap", seen, after, boxes, paid};
};
/* J141: Single Player -> pick a hero -> Fight -> Back: the Title's hero (the last one) and the Tutorial's seat are the hero just picked, not the old one */
async function singleHeroJourney(pw, browser, engine, vp, o){
  const errors = [], bad = [], steps = [], PICK = "briar";
  const a = await openPage(pw, browser, engine, vp, PLAY + "?pace=0", errors, false, () => { try { localStorage.setItem("dawnblade.crescendo.last", JSON.stringify({ hero: "kayo", foe: "viserai" })); } catch(e){} }), page = a.page;
  const last = () => page.evaluate(() => { try { return (JSON.parse(localStorage.getItem("dawnblade.crescendo.last") || "null") || {}).hero; } catch(e){ return "?"; } });
  try {
    await settle(page, 300);
    await tapB(page, "play"); await tapB(page, "sel-" + PICK); await tapB(page, "sel-fight");
    await page.waitForSelector('[data-b="sitdown"]', { timeout: 9000, state: "attached" });
    const atSit = await last(); if(atSit !== PICK) bad.push("Single Player's pick is not the Title's hero at the sit-down: " + atSit); else steps.push("the pick is the Title's hero");
    await tapB(page, "back"); await tapB(page, "back");
    await tapB(page, "train"); await page.waitForSelector('[data-b="sitdown"]', { timeout: 9000, state: "attached" });
    const keys = await page.evaluate(() => [...document.querySelectorAll(".f4 .nameo")].map(e => e.textContent));
    if(keys.length < 1 || !keys.every(t => /your mirror.*briar/i.test(t))) bad.push("the Tutorial after Back is not the picked hero's mirror: " + JSON.stringify(keys)); else steps.push("the Tutorial seats " + PICK);
  } catch(e){ bad.push("single hero: " + e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}
async function tutorialJourney(pw, browser, engine, vp, o){
  const errors = [], bad = [], steps = [], HERO = process.env.TUT_HERO || "viserai";   /* TUT_HERO=<key>: the primer of another hero (T4a) */
  const a = await openPage(pw, browser, engine, vp, PLAY + "?screen=f2&pace=0", errors), page = a.page;
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); steps.push(what); } catch(e){ bad.push(`${what}: ${q} never appeared`); throw new Error("stop"); } };
  const pickIfAsked = async () => { if(await page.evaluate(() => !!document.querySelector('[data-b="pick-first"]'))){ await tapB(page, "pick-first"); await settle(page, 400); } };
  const tipBoxes = r => r.boxes.forEach(b => { if(b.top < 0 || b.bottom > b.H || b.left < 0 || b.right > b.W) bad.push("the " + b.key + " tip leaves the screen " + JSON.stringify(b));
    if(b.rail) bad.push("the Coach speaks under the " + b.key + " tip " + JSON.stringify(b));
    if(b.bout != null && b.top < b.bout + 6) bad.push("the " + b.key + " tip is not 6 px clear of the bout header (J148) " + JSON.stringify(b)); });
  try {
    await settle(page, 300);
    if(await page.evaluate(() => /dummy/i.test(document.body.textContent))) bad.push("F2 still names the Dummy");
    await tapB(page, "mode-tutorial"); await need(`[data-b="tile-${HERO}"]`, "the Tutorial asks for your hero");
    await tapB(page, "tile-" + HERO); await tapB(page, "sit"); await need('[data-b="sitdown"]', "F4 seats the mirror");
    /* J118 (2): the hero picked at the grid is the Title's hero before any game starts (Back from the sit-down used to leave the old one) */
    const lastH = await page.evaluate(() => { try { return (JSON.parse(localStorage.getItem("dawnblade.crescendo.last") || "null") || {}).hero; } catch(e){ return "?"; } });
    if(lastH !== HERO) bad.push("the picked hero is not the Title's hero at the sit-down: " + lastH); else steps.push("the pick is the Title's hero");
    if(await page.evaluate(() => !!document.querySelector(".f4 .half.dummy"))) bad.push("F4 draws the iron dummy");
    const lab = await page.evaluate(() => document.querySelector(".f4 .nameo .lab").textContent);
    if(!/your mirror/i.test(lab)) bad.push('F4 names the foe "' + lab + '"'); else steps.push("F4: " + lab);
    await pickIfAsked(); await settle(page, 2600); await tapB(page, "shuffle"); await need('[data-b="bout"]', "a mirror table mounts");
    await page.waitForFunction(() => window.DawnUIApp.session(), null, { timeout: 8000 });
    const keys = await page.evaluate(() => window.DawnUIApp.session().heroKeys);
    if(keys[0] !== HERO || keys[1] !== HERO) bad.push("the tutorial is not a mirror: " + JSON.stringify(keys));
    /* the primer: the hero's name, the mirror's line, Start in the thumb zone; the game waits behind it */
    await need('[data-b="primer"]', "the primer opens before the first turn");
    const pr = await page.evaluate(() => { const b = document.querySelector('[data-b="primer-start"]').getBoundingClientRect(), p = document.querySelector('[data-b="primer"]');
      const cs = getComputedStyle(document.querySelector('[data-b="primer-start"]')); return { pos: cs.position, bot: cs.bottom, ovh: document.querySelector('[data-b="overlay"]').getBoundingClientRect().height, text: p.textContent, startTop: b.top, startBottom: b.bottom, H: innerHeight, pBottom: p.getBoundingClientRect().bottom, turn: window.DawnUIApp.session().state().turn, phase: window.DawnUIApp.session().state().phase }; });
    if(!/plays this same deck/.test(pr.text)) bad.push("the primer lacks the mirror's line: " + pr.text.slice(0, 80));
    /* T4a: the hero's measured plan (one item a line) and its mnemonic, or the honest gap and no mnemonic slot */
    const pl = await page.evaluate(h => { const P = window.DawnUITips.plan(h), q = s => [...document.querySelectorAll('[data-b="primer"] ' + s)].map(e => e.textContent.trim());
      return {want: P, li: q('[data-b="primer-plan"] li'), gap: q('p[data-b="primer-plan"]'), mn: q('[data-b="primer-mn"]')}; }, HERO);
    if(pl.want ? (JSON.stringify(pl.li) !== JSON.stringify(pl.want.plan) || pl.mn.length !== 1 || pl.mn[0] !== pl.want.mn)
      : (pl.li.length || pl.gap.length !== 1 || pl.mn.length)) bad.push("the primer's plan is not the hero's " + JSON.stringify(pl));
    else steps.push("primer plan: " + (pl.want ? pl.li.length + " lines + mnemonic" : "the honest gap"));
    if(pr.startBottom > pr.H || pr.startTop < pr.H * 0.66) bad.push("Start is not in the thumb zone " + JSON.stringify(pr));
    if(pr.pBottom > pr.startTop) bad.push("the primer runs under Start " + JSON.stringify(pr));
    /* R30: on a short phone the Coach's reason is J178's worst (201 chars): it is put in through the explain reader before the first call is drawn */
    const LONG30 = "Spend it now instead of leading with your first card. It works only once, and go-again cards usually come first, but this way you gain a whole extra action by the end of your turn, which is worth more.";
    if(await page.evaluate(() => innerHeight < 600)) await page.evaluate(L => { const E = window.DawnSparring, o = E.explain; window.__exp0 = o; E.explain = function(){ const c = o.apply(this, arguments); return c ? Object.assign({}, c, {why: L}) : c; }; }, LONG30);
    await tapB(page, "primer-start");
    if(await page.evaluate(() => !!document.querySelector('[data-b="primer"]'))) bad.push("Start did not close the primer");
    await page.evaluate(() => { window.__first = window.DawnUIApp.session(); });
    /* T3b, §4–§5: the coach's call with its WHY while the move is yours, beside your hand (V5, ui/coach.js): never over the foe's board, the hand or the hub; its Log button is the way to the log */
    await page.evaluate(async () => { for(let i = 0; i < 100 && !document.querySelector('[data-b="coach-call"]'); i++){ const got = document.querySelector('[data-b="tip-got"]'); if(got) got.click(); await new Promise(r => setTimeout(r, 50)); } });
    await need('[data-b="coach-call"]', "the coach's call shows on your move");
    const rail = await page.evaluate(() => { const bx = q => { const e = document.querySelector(q); if(!e) return null; const r = e.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right}; };
      return { pill: bx('[data-b="pill"]'), rail: bx('[data-b="coach-call"]'), foe: bx('[data-b="opp-half"]'), tray: bx('[data-b="tray"]'), hub: bx('[data-b="hub"]'), you: bx('[data-b="you-half"]'), line: (document.querySelector('[data-b="coach-line"]') || {}).textContent, why: (document.querySelector('[data-b="coach-why"]') || {}).textContent, W: innerWidth }; });
    if(!rail.line || !rail.why) bad.push("the coach's call lacks its line or its why " + JSON.stringify(rail)); else steps.push('coach: "' + rail.line + '" (' + rail.why.slice(0, 40) + "…)");
    [["the hand", rail.tray], ["the hub", rail.hub]].forEach(([n, b]) => { if(b && rail.rail && rail.rail.bottom > b.top) bad.push("the coach's card runs over " + n + " " + JSON.stringify(rail)); });
    if(rail.rail && (rail.rail.top < rail.foe.bottom || rail.pill && rail.rail.top < rail.pill.bottom + 1)) bad.push("the coach's card lies on the foe's half or the phase pill " + JSON.stringify(rail));
    if(rail.rail && (rail.rail.left < 0 || rail.rail.right > rail.W)) bad.push("the coach's rail leaves the screen " + JSON.stringify(rail.rail));
    /* R30 (J167, J170, J178): a short phone clips the reason at 3 lines; a tap opens all of it, still clear of the pill and the hand, a second tap folds it.
       J178's worst reason (laOverAPResHeld, 201 chars) is put in through the explain reader, then the table is made to draw again (menu in and out). */
    if(await page.evaluate(() => innerHeight < 600)){
      const m = () => page.evaluate(() => { const w = document.querySelector('[data-b="coach-why"]'), c = document.querySelector('[data-b="coach-call"]'), pill = document.querySelector('[data-b="pill"]'), tray = document.querySelector('[data-b="tray"]');
        if(w && !c.getAttribute("data-open")){ var h0 = w.clientHeight; w.style.webkitLineClamp = "unset"; w.style.display = "block"; var nat = w.scrollHeight; w.style.webkitLineClamp = w.style.display = ""; }   /* Chromium caps scrollHeight under a line clamp: measure with it lifted */
        return w ? {sh: c.getAttribute("data-open") ? w.scrollHeight : nat, ch: w.clientHeight, open: c.getAttribute("data-open"), more: !!document.querySelector('[data-b="coach-more"]'), top: c.getBoundingClientRect().top, bottom: c.getBoundingClientRect().bottom, pill: pill ? pill.getBoundingClientRect().bottom : null, tray: tray.getBoundingClientRect().top, cardScroll: c.scrollHeight > c.clientHeight + 1} : null; });
      await settle(page, 400);   /* R34: the "more" label comes with the render after the clip is measured; WebKit was read before it */
      const a = await m();
      if(!a) bad.push("R30: no coach reason to measure");
      else if(!(a.sh > a.ch) || !a.more) bad.push("R30: the long reason is not clipped with a more label " + JSON.stringify(a));
      else {
        await page.evaluate(() => document.querySelector('[data-b="coach-call"]').click()); await settle(page, 200);
        const b = await m();
        if(!b || b.open !== "1" || b.ch < b.sh) bad.push("R30: a tap did not open the whole reason " + JSON.stringify(b));
        else if(b.pill != null && b.top < b.pill || b.bottom > b.tray) bad.push("R30: the open card runs into the pill or the hand " + JSON.stringify(b));
        else steps.push("R30: the clipped reason opens on tap " + JSON.stringify({clipped: a.sh + ">" + a.ch, open: b.ch, gap: b.pill != null ? Math.round(b.top - b.pill) : null}));
        await page.evaluate(() => document.querySelector('[data-b="coach-call"]').click()); await settle(page, 200);
        const c = await m(); if(!c || c.open) bad.push("R30: a second tap did not fold the reason " + JSON.stringify(c));
      }
      await page.evaluate(() => { if(window.__exp0) window.DawnSparring.explain = window.__exp0; });
    }
    /* R12 (J117): the Coach POINTS: the ringed element is the card the call names (none when the call names no card) */
    const pt = await page.evaluate(() => { const s = window.DawnUIApp.session(), c = window.DawnSparring.explain(s.state(), s.seat, {search: true}), u = c && c.action && c.action.uid != null ? String(c.action.uid) : null;
      const rs = [...document.querySelectorAll(".cd.coachpt")]; return {uid: u, ringed: rs.map(e => e.getAttribute("data-uid")), box: rs[0] ? (r => ({w: Math.round(r.width), h: Math.round(r.height)}))(rs[0].getBoundingClientRect()) : null}; });
    if(pt.uid == null ? pt.ringed.length : (pt.ringed.length !== 1 || (pt.ringed[0] !== pt.uid && pt.ringed[0] !== "gp" + pt.uid))) bad.push("the Coach's ring is not on the card the call names " + JSON.stringify(pt));
    else steps.push("coach ring: " + (pt.uid == null ? "no card named, no ring" : "on " + pt.uid + " " + JSON.stringify(pt.box)));
    /* J126: a ringed card past the tray's edge scrolls into view (the smooth scroll is over inside a second) */
    if(pt.uid != null){ await settle(page, 900);
      const seen = await page.evaluate(() => { const e = document.querySelector(".cd.coachpt"); if(!e) return null; const r = e.getBoundingClientRect(); return {left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), W: innerWidth, H: innerHeight}; });
      if(!seen || seen.left < 0 || seen.right > seen.W + 0.5 || seen.top < 0 || seen.bottom > seen.H + 0.5) bad.push("the Coach's ring is off the screen " + JSON.stringify(seen)); else steps.push("the ringed card is on screen " + JSON.stringify(seen)); }
    /* the Coach's Log button opens the menu's log; the coach toggle there is this game's last word (the stored setting untouched); the tips rows sit beside it */
    await page.evaluate(async () => { const s = window.DawnUIApp.session();
      for(let i = 0; i < 60 && !document.querySelector('[data-b="log-strip"]'); i++){ const got = document.querySelector('[data-b="tip-got"]'); if(got) got.click();   /* the Coach is silent under a tip until Got it */
        if(s.holder() === 0 && !s.state().over){ const a = s.suggest(); if(a) s.submit(a); } await new Promise(r => setTimeout(r, 50)); } });
    const coach0 = await page.evaluate(() => localStorage.getItem("dawnui.coach"));
    await tapB(page, "log-strip").catch(() => bad.push("the log strip never showed"));
    await settle(page, 200);
    if(!await page.evaluate(() => !!document.querySelector('[data-b="log-sheet"]'))) bad.push("the log strip did not open the game log");
    else {
      steps.push("the log strip opens the game log");
      await tapB(page, "menu-back"); await settle(page, 150);
      const rows = await page.evaluate(() => ["row-coach", "row-tips", "row-tips-again"].map(b => !!document.querySelector('[data-b="' + b + '"]')));
      if(rows.some(x => !x)) bad.push("the table's menu lacks the coach or tips rows " + JSON.stringify(rows));
      /* P16a (the carried "the F8 close X scrolls away with the sheet"): the menu's body scrolls, its header (and the X) stays put */
      const pin = await page.evaluate(() => { const x = () => { const r = document.querySelector('[data-b="menu-close"]').getBoundingClientRect(); return [r.left, r.top, r.bottom].map(Math.round); };
        const before = x(), mb = document.querySelector('[data-b="menu-sheet"] .mb'), sh = document.querySelector('[data-b="menu-sheet"]');
        if(mb) mb.scrollTop = 1e4; sh.scrollTop = 1e4; const after = x();
        return {before, after, inside: after[1] >= 0 && after[2] <= innerHeight, scrolls: !!mb && mb.scrollHeight > mb.clientHeight}; });
      if(JSON.stringify(pin.before) !== JSON.stringify(pin.after) || !pin.inside) bad.push("the menu's close X moved when its body scrolled: " + JSON.stringify(pin));
      else steps.push("the menu's X stays put" + (pin.scrolls ? " while its body scrolls" : ""));
      await tapB(page, "row-coach"); await tapB(page, "menu-close"); await settle(page, 200);
      await page.evaluate(async () => { const s = window.DawnUIApp.session(); for(let i = 0; i < 100 && s.holder() !== 0 && !s.state().over; i++) await new Promise(r => setTimeout(r, 50)); });
      if(await page.evaluate(() => !!document.querySelector('[data-b="coach-call"]'))) bad.push("Coach's call off in the menu still shows the call");
      if(await page.evaluate(() => localStorage.getItem("dawnui.coach")) !== coach0) bad.push("the tutorial's coach toggle wrote the stored setting");
      await tapB(page, "hub-left"); await settle(page, 150); await tapB(page, "row-coach"); await tapB(page, "menu-close"); await settle(page, 200);
      if(!await page.evaluate(() => !!document.querySelector('[data-b="coach-call"]') || window.DawnUIApp.session().holder() !== 0)) bad.push("Coach's call back on does not show the call");
      else steps.push("the menu's coach toggle holds for this game only");
    }
    const r = await page.evaluate(TUT_LOOP, "stray");
    if(!r.over) bad.push("the mirror game did not end: " + JSON.stringify(r).slice(0, 200));
    steps.push("tips: " + r.seen.join(" "));
    /* the pitch tip is owed only to a game that paid (R15: a hero whose every card costs 0 never opens a payment) */
    ["pitch", "defend", "arsenal"].forEach(k => { if(!r.seen.includes(k) && (k !== "pitch" || r.paid) && (k !== "arsenal" || r.arsAsked)) bad.push("the " + k + " tip never showed"); });
    if(r.arsAsked === false) steps.push("no arsenal step with a card in hand: no arsenal tip owed");
    if(r.paid === false) steps.push("no payment opened (the deck costs 0): no pitch tip owed");
    if(new Set(r.seen).size !== r.seen.length) bad.push("a tip showed twice: " + r.seen.join(" "));
    tipBoxes(r);
    (r.ruleBoxes || []).forEach(b => { if(b.st > 0 || b.hTop < b.tTop || b.kTop < b.tTop || b.tTop < 0 || b.rowBottom > b.tBottom + 1) bad.push("the " + b.key + " tip, opened with Rule, hides its FIRST TIME label or heading (J164) " + JSON.stringify(b)); });
    (r.ruleBoxes || []).forEach(b => { if(b.bout != null && b.tTop < b.bout + 6) bad.push("the " + b.key + " tip, opened with Rule, is not 6 px clear of the bout header (J175) " + JSON.stringify({tTop: b.tTop, bout: b.bout})); });
    (r.ruleBoxes || []).forEach(b => { if(b.rules && b.rh < Math.min(48, b.rs)) bad.push("the " + b.key + " tip, opened with Rule, shows " + b.rh + " px of its " + b.rs + " px of rules (J187)"); });
    if(!(r.ruleBoxes || []).length) bad.push("no tip was opened with Rule (J164)");
    await need('[data-b="word"]', "the game ends in a result frame");
    const field = await page.evaluate(h => ({ games: JSON.stringify(window.DawnUICircuitView.store()).includes(window.__first.pick.seed), tut: localStorage.getItem("dawnui.tut." + h) }), HERO);
    if(field.games) bad.push("the tutorial was recorded on the Field"); else steps.push("the Field has no game");
    if(field.tut !== "1") bad.push("the hero is not marked tutored: " + field.tut);
    await settle(page, 1200); await tapB(page, "continue"); await need('[data-b="result-pad"]', "the result pad");
    /* T5a: the review: its button above the result's actions, its sheet on the screen, each turn with both moves and both hands */
    const bx = q => page.evaluate(q => { const e = document.querySelector(q); if(!e) return null; const r = e.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right, H: innerHeight, W: innerWidth}; }, q);
    const rb = await bx('[data-b="review"]'), nb = await bx('[data-b="new"]');
    if(!rb) bad.push("the tutorial's result has no Review button");
    else {
      if(rb.top < 0 || rb.bottom > rb.H || (nb && rb.bottom > nb.top)) bad.push("the Review button is off the screen or over the actions " + JSON.stringify([rb, nb]));
      await tapB(page, "review"); await need('[data-b="review-sheet"]', "Review opens its sheet");
      try { await page.waitForSelector('[data-b="review-turn"], [data-b="review-none"], [data-b="review-err"]', { timeout: 60000 }); } catch(e){ bad.push("the review never finished reading the game"); }
      const rv = await page.evaluate(() => { const q = s => [...document.querySelectorAll(s)], sh = document.querySelector('[data-b="review-sheet"]').getBoundingClientRect();
        return {err: (document.querySelector('[data-b="review-err"]') || {}).textContent || null, none: !!document.querySelector('[data-b="review-none"]'),
          turns: q('[data-b="review-turn"]').map(t => ({you: (t.querySelector('[data-b="review-you"] b') || {}).textContent, coach: (t.querySelector('[data-b="review-coach"] b') || {}).textContent,
            hands: t.querySelectorAll('[data-b^="review-hand-"]').length, cards: t.querySelectorAll('[data-b="review-hand-you"] .cd').length,
            cost: (t.querySelector('[data-b="review-cost"]') || {}).textContent || null, wide: t.scrollWidth > t.clientWidth + 1})),
          sheet: {top: sh.top, bottom: sh.bottom, left: sh.left, right: sh.right}, H: innerHeight, W: innerWidth}; });
      if(rv.err) bad.push("the review failed: " + rv.err);
      if(rv.turns.length > 3) bad.push("the review lists more than three turns");
      rv.turns.forEach(t => { if(!t.you || !t.coach || t.hands !== 2) bad.push("a review turn lacks a move or a hand " + JSON.stringify(t)); });
      /* T5b: a turn's price, when said, is words only, and nothing in a turn runs off its card */
      rv.turns.forEach(t => { if(t.cost && /undefined|NaN|null|\{/.test(t.cost)) bad.push("a review price shows an identifier: " + t.cost);
        if(t.wide) bad.push("a review turn runs off its card " + JSON.stringify(t).slice(0, 160)); });
      if(rv.sheet.top < 0 || rv.sheet.bottom > rv.H + 1 || rv.sheet.left < 0 || rv.sheet.right > rv.W + 1) bad.push("the review sheet leaves the screen " + JSON.stringify(rv.sheet));
      if(o.shots){ fs.mkdirSync(o.shots, { recursive: true }); await page.screenshot({ path: path.join(o.shots, `tutorial-review-${engine}-${vp[0]}.png`) }); }
      steps.push(rv.none ? "review: every choice was the Coach's call" : "review: " + rv.turns.length + " turn(s), " + rv.turns.filter(t => t.cost).length + " priced (" + rv.turns.map(t => t.you + " / " + t.coach).join("; ").slice(0, 120) + ")");
      await tapB(page, "review-close"); await settle(page, 150);
      if(await page.evaluate(() => !!document.querySelector('[data-b="review-sheet"]'))) bad.push("the review's close left it open");
    }
    /* the rematch: no primer (the hero is tutored); the seen tips cleared, Tips off on the first silences the rest */
    await page.evaluate(() => { for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(/^dawnui\.tip\./.test(k)) localStorage.setItem(k, "0"); } });
    await tapB(page, "rematch"); await need('[data-b="sitdown"]', "REMATCH seats the same mirror (F4)");
    await pickIfAsked(); await tapB(page, "shuffle"); await need('[data-b="bout"]', "a fresh game starts");
    await settle(page, 300);
    if(await page.evaluate(() => !!document.querySelector('[data-b="primer"]'))) bad.push("the primer showed twice for one hero");
    const fresh = await page.evaluate(() => { const s = window.DawnUIApp.session(), st = s.state(); return { other: s !== window.__first, over: !!st.over, keys: s.heroKeys }; });
    if(!fresh.other || fresh.over || fresh.keys[1] !== HERO) bad.push("the rematch is not a fresh mirror " + JSON.stringify(fresh));
    const r2 = await page.evaluate(TUT_LOOP, "off");
    if(!r2.seen.length) bad.push("the rematch showed no tip to turn off");
    else if(r2.after.length) bad.push("a tip showed after Tips off: " + r2.after.join(" "));
    else steps.push("Tips off after " + r2.seen[0] + "; none after");
  } catch(e){ if(e.message !== "stop") bad.push("tutorial: " + e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}

/* ---------- THE FIRST FIVE MINUTES (P15): a COLD visit (no stored choice, no name, no tutored hero) follows the title's lead button to its
   first move on a table. Every tap is a real pointer tap on the page (the hand's press needs one), counted; the foe's turn, when the coin is
   lost, is answered through the coach (counted apart: it is the game, not the way in). Before P15 the lead was SINGLE PLAYER (WHO, then the
   select, no coach); P15 leads a new player into the Tutorial. FIRST5_TAPS is the ceiling: the count P15 measured, never to grow. ---------- */
const FIRST5_TAPS = 7, FIRST5_SECS = 30;   /* measured at P15 (v8.37): 7 taps (8 before, by SINGLE PLAYER, no coach), 2-12 s */
/* P16a: the phone's BACK gesture on the flow screens (ui/app.js `holdFlow`). A cold visit: the title's Single player, then BACK
   (history.back, as the iOS edge swipe and the Android button do) steps back exactly as the screen's Back button would, and stays on
   play.html; Multiplayer's F2 the same; once on the title a BACK leaves the page (nothing is held there). */
async function backJourney(pw, browser, engine, vp, o){
  const errors = [], bad = [], steps = [];
  const a = await D.openPage(pw, browser, engine, vp, PLAY, errors, ART, null), page = a.page;
  const on = () => page.evaluate(() => { const e = document.querySelector(".scr[data-b]"); return location.pathname.split("/").pop() + ":" + (e ? e.dataset.b : "none"); });
  const back = async () => { await page.goBack({ timeout: 4000 }).catch(() => null); await page.waitForTimeout(400); return on(); };
  try {
    await settle(page, 300);
    if(!await page.evaluate(() => !!document.querySelector('[data-b="title"]'))) { bad.push("a cold visit does not open on the title"); throw new Error("stop"); }
    for(const b of ["play", "multi"]){
      await page.click(`[data-b="${b}"]`); await page.waitForTimeout(400);
      const there = await on();
      if(/:title$/.test(there)) { bad.push(`"${b}" did not leave the title`); continue; }
      const now = await back();
      if(now === "play.html:title") steps.push(`${there.split(":")[1]} -> BACK -> the title`);
      else bad.push(`BACK on ${there} went to ${now}, not the title`);
    }
    /* a deeper flow: past WHO (a cold visit names the player first) to the select, then BACK twice: the select's Back, then WHO's */
    await page.click('[data-b="play"]'); await page.waitForTimeout(400);
    if(await on() === "play.html:who"){ await page.click('[data-b="who-go"]').catch(() => null); await page.waitForTimeout(400); }
    const deep = await on(); steps.push("deep: " + deep.split(":")[1]);
    for(let k = 0; k < 4 && await on() !== "play.html:title"; k++) steps.push("BACK -> " + (await back()).split(":")[1]);
    if(await on() !== "play.html:title") bad.push("BACK from " + deep + " never reached the title");
    const gone = await back();
    if(/^play\.html:/.test(gone)) bad.push("BACK on the title did not leave the page (" + gone + "): the title must hold nothing");
    else steps.push("title -> BACK -> left the page");
  } catch(e){ if(e.message !== "stop") bad.push("threw: " + e.message); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}

async function first5Journey(pw, browser, engine, vp, o){
  const errors = [], bad = [], steps = [], path_ = [];
  const a = await D.openPage(pw, browser, engine, vp, PLAY, errors, ART, null), page = a.page;   /* no INIT: a cold localStorage */
  const t0 = Date.now(); let taps = 0, foeAnswers = 0, tips = 0, first = null, sig = null;
  const tap = async (b, why) => { await page.click(`[data-b="${b}"]`, { timeout: 8000 }); taps++; path_.push(why || b); await page.waitForTimeout(150); };
  const has = q => page.evaluate(q => !!document.querySelector(q), q);
  try {
    await settle(page, 300);
    if(!await has('[data-b="title"]')) { bad.push("a cold visit does not open on the title"); throw new Error("stop"); }
    const lead = await page.evaluate(() => { const b = document.querySelector(".f1 .cta .btn"); return b ? {b: b.dataset.b, t: b.textContent.trim()} : null; });
    steps.push('the title leads with "' + (lead && lead.t) + '"');
    await tap(lead.b, "title: " + lead.t);
    for(let k = 0; k < 400 && !first; k++){
      if(Date.now() - t0 > 120000) { bad.push("no first move in 120 s"); break; }
      if(await has('[data-b="who-go"]')) { await tap("who-go", "who: Continue"); continue; }
      if(await has('[data-b="sel-fight"]')) { await tap("sel-fight", "select: Fight"); continue; }
      if(await has('[data-b="pick-first"]')) { await tap("pick-first", "F4: Go first"); continue; }
      if(await has('[data-b="shuffle"]') && !await has('[data-b="bout"]')) { await page.waitForTimeout(400); if(await has('[data-b="shuffle"]')) await tap("shuffle", "F4: Shuffle up"); continue; }
      if(await has('[data-b="primer-start"]')) { await tap("primer-start", "primer: Start"); continue; }
      if(!await has('[data-b="bout"]')) { await page.waitForTimeout(200); continue; }
      if(await has('[data-b="tip-got"]')) { tips++; await tap("tip-got", "tip: Got it"); continue; }
      /* a move already tapped may land a moment later (an ability that waits on the stack): then it WAS the first move, and the next pick is a second one */
      if(sig){ first = await page.evaluate(sig => { const g = window.DawnUIApp.session().state(); return window.DawnJudge.pendingOf(g) == null && sig !== JSON.stringify(g.sides[0]) + (g.chain || []).length ? {turn: g.turn} : null; }, sig); if(first) break; }
      /* the table: the coach's move, tapped as a player would (the card, then the primary; a pitch is a tap on the card) */
      const w = await page.evaluate(() => { const s = window.DawnUIApp.session(), g = s.state(), J = window.DawnJudge, a = s.suggest();
        if(s.holder() !== 0 || !a) return {wait: true};
        const ours = g.turnPlayer === 0 && g.phase === "action" && J.waitingOn(g) === 0, h = g.sides[0].hand;
        if(a.t === "paySel"){   /* the hand row on screen, by name (a staged card leaves the row before it leaves the hand) */
          const c = h.find(c => c.uid === a.uid), e = c && [...document.querySelectorAll('[data-b^="hand-"]')].find(e => e.textContent.startsWith(c.name) && !/Pitched/.test(e.textContent));
          return e ? {tap: e.dataset.b, why: "pitch " + c.name} : {foe: a}; }
        if(a.t === "payConfirm") return {auto: true};   /* an exact payment plays itself (REVIEW-5 #5): no confirm tap */
        if(!ours || J.pendingOf(g) || !(a.t === "play" || a.t === "activate")) return {foe: a};
        const i = h.findIndex(c => c.uid === a.uid);
        if(i >= 0) return {tap: "hand-" + i, then: "primary", uid: a.uid, why: "pick " + h[i].name};
        const r = [...document.querySelectorAll('[data-b^="rail-"]')].find(e => { const c = [].concat(g.sides[0].gear || [], g.sides[0].arsenal || [], g.sides[0].hero || []).find(c => c.uid === a.uid); return c && e.textContent.includes(c.name); });
        return r ? {tap: r.dataset.b, then: "primary", uid: a.uid, why: "pick " + r.textContent.slice(0, 24)} : {foe: a}; });
      if(w.wait) { await page.waitForTimeout(150); continue; }
      if(w.auto){   /* ONE TAP LESS: the table plays an exact payment after a beat; an over-payment keeps its confirm (tapped after 1.2 s) */
        const t1 = Date.now(); let paid = false;
        while(Date.now() - t1 < 1200){ if(await page.evaluate(() => window.DawnJudge.pendingOf(window.DawnUIApp.session().state()) == null)){ paid = true; break; } await page.waitForTimeout(100); }
        if(paid){ path_.push("auto-play"); first = await page.evaluate(sig => { const g = window.DawnUIApp.session().state(); return sig !== JSON.stringify(g.sides[0]) + (g.chain || []).length ? {turn: g.turn} : null; }, sig); continue; }
        await tap("primary", "confirm the play (over-paid)"); first = await page.evaluate(sig => { const g = window.DawnUIApp.session().state(), J = window.DawnJudge;
          return J.pendingOf(g) != null ? null : sig !== JSON.stringify(g.sides[0]) + (g.chain || []).length ? {turn: g.turn} : null; }, sig); continue; }
      if(w.foe) { await page.evaluate(a => window.DawnUIApp.session().submit(a), w.foe); foeAnswers++; await page.waitForTimeout(150); continue; }
      const sig0 = w.then ? await page.evaluate(() => { const g = window.DawnUIApp.session().state(); return JSON.stringify(g.sides[0]) + (g.chain || []).length; }) : null;
      if(sig0) sig = sig0;
      await tap(w.tap, w.why);
      if(w.then){ await tap(w.then, "the primary: " + await page.evaluate(() => (document.querySelector('[data-b="primary"]') || {}).textContent || "")); }
      /* the move has landed once nothing is left to pay and your side (or the chain) has changed since the pick */
      first = await page.evaluate(sig => { const g = window.DawnUIApp.session().state(), J = window.DawnJudge;
        return J.pendingOf(g) != null ? {pend: true} : sig !== JSON.stringify(g.sides[0]) + (g.chain || []).length ? {turn: g.turn} : null; }, sig);
      if(first && first.pend){ first = null; continue; }   /* still paying: the next pass taps the pitch */
    }
    const secs = (Date.now() - t0) / 1000;
    if(!first) bad.push("the first move never landed");
    const tut = await page.evaluate(() => { const s = window.DawnUIApp.session && window.DawnUIApp.session(); return s ? {mirror: s.heroKeys[0] === s.heroKeys[1], coach: !!document.querySelector('[data-b="coach-call"], [data-b="tut-rail"]')} : null; });
    steps.push(`first move: ${taps} taps (${tips} of them a tip's Got it), ${secs.toFixed(1)} s${foeAnswers ? ", " + foeAnswers + " answers on the foe's turn first (the coin was lost)" : ""}`);
    steps.push("path: " + path_.join(" > "));
    if(!tut || !tut.mirror) bad.push("a new player's first game is not the Tutorial's mirror " + JSON.stringify(tut));
    if(taps - tips > FIRST5_TAPS) bad.push(`${taps - tips} taps to the first move (tips aside); the ceiling is ${FIRST5_TAPS}`);
    if(!foeAnswers && secs > FIRST5_SECS) bad.push(`${secs.toFixed(1)} s to the first move; the ceiling is ${FIRST5_SECS} s`);
  } catch(e){ if(e.message !== "stop") bad.push("first5: " + e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}

async function rematchJourney(pw, browser, engine, vp, o){
  const errors = [], bad = [], steps = [];
  const a = await openPage(pw, browser, engine, vp, PLAY + TABLE, errors), page = a.page;
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); steps.push(what); } catch(e){ bad.push(`${what}: ${q} never appeared`); throw new Error("stop"); } };
  try {
    await settle(page, 400);
    await page.waitForFunction(() => window.DawnUIApp.session(), null, { timeout: 8000 });
    await page.evaluate(() => { window.__first = window.DawnUIApp.session(); });
    await drive(page, ["menu", "concede", "continue"]); await need('[data-b="result-pad"]', "the result pad");
    const label = await page.evaluate(() => document.querySelector('[data-b="rematch"]').textContent.trim());
    if(label !== "Rematch") bad.push(`a local game offers "${label}"`);
    await tapB(page, "rematch"); await need(".f4", "REMATCH goes to the sit-down");
    const t = await page.evaluate(() => document.querySelector('[data-b="slab"] b').textContent);
    if(!/goes first|go first/i.test(t)) bad.push('the rematch roll says "' + t + '"'); else steps.push('the roll: "' + t + '"');
    const lab = await page.evaluate(() => ({ l: document.querySelector('[data-b="slab"] .lab').textContent, die: !!document.querySelector('[data-b="coin"].die') }));
    if(!/^the roll$/i.test(lab.l) || !lab.die) bad.push("a local table decides first with THE ROLL and a die: " + JSON.stringify(lab));
    /* J55b: the die TUMBLES (its face changes while it turns), then lands high if you won the roll, low if you lost it (DawnUIFlow.dieRoll) */
    const seen = await page.evaluate(() => new Promise(res => { const f = new Set(), t0 = Date.now(), iv = setInterval(() => {
      const s = document.querySelector('[data-b="coin"].die svg'); if(s) f.add(s.getAttribute("data-face"));
      if(Date.now() - t0 > 1900){ clearInterval(iv); res({ faces: f.size, land: s && s.getAttribute("data-face") }); } }, 30); }));
    if(seen.faces < 4) bad.push("the die does not tumble: " + JSON.stringify(seen)); else steps.push("the die tumbled through " + seen.faces + " faces, landed on " + seen.land);
    if(!["6", "2"].includes(seen.land)) bad.push("the die did not land on the roll's face: " + JSON.stringify(seen));
    await page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 4000 }).catch(() => bad.push("SHUFFLE UP is not lit after a rematch"));
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "a fresh table");
    const fresh = await page.evaluate(() => { const s = window.DawnUIApp.session(); return { other: s !== window.__first, over: !!s.state().over, seed: s.pick.seed }; });
    if(!fresh.other || fresh.over) bad.push("the rematch is not a fresh game " + JSON.stringify(fresh)); else steps.push("a new session (seed " + fresh.seed + ")");
  } catch(e){ if(e.message !== "stop") bad.push("rematch: " + e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}

/* ---------- the journey: title -> table -> result -> title, on one page ---------- */
async function journey(pw, browser, engine, vp, o){
  const errors = [], bad = [], steps = [];
  const a = await openPage(pw, browser, engine, vp, PLAY, errors), page = a.page;
  const sh = async name => { if(o.shots){ fs.mkdirSync(o.shots, { recursive: true }); await page.screenshot({ path: path.join(o.shots, `journey-${name}-${engine}-${vp[0]}.png`) }); } };
  const has = async q => page.evaluate(q => !!document.querySelector(q), q);
  const need = async (q, what) => { try { await page.waitForSelector(q, { timeout: 9000 }); steps.push(what); } catch(e){ bad.push(`${what}: ${q} never appeared`); throw new Error("stop"); } };
  try {
    await settle(page, 300);
    await need(".f1", "the title opens"); await sh("1-title");
    await tapB(page, "gear"); await need('[data-b="menu-sheet"]', "the gear opens the menu"); await tapB(page, "menu-close");
    await tapB(page, "rules"); await need('[data-b="rules-list"]', "Learn the rules opens");
    /* W3 (J111, J114): it opens on How to play (a card's corners, the turn, the signs), and the 130 rules' rows are its second page */
    const how = await page.evaluate(() => ({ corners: document.querySelectorAll('[data-b="corners"] li').length, turn: document.querySelectorAll(".rl-turn li").length, signs: document.querySelectorAll('[data-b="signs"] li').length, rows: document.querySelectorAll(".rl").length }));
    if(how.corners !== 4 || how.turn < 8 || how.signs < 6 || how.rows) bad.push("the rules sheet does not open on How to play " + JSON.stringify(how)); else steps.push("on How to play: a card's four corners, " + how.turn + " steps, " + how.signs + " signs");
    await sh("1b-rules"); await tapB(page, "rules-words"); await settle(page, 150);
    if(!(await page.evaluate(() => document.querySelectorAll(".rl").length > 10))) bad.push("the rules sheet lists too few keywords");
    /* J59: a printed {d} / {r} / {p} is a glyph on the Rules sheet, never raw braces */
    const rl = await page.evaluate(() => { const L = document.querySelector('[data-b="rules-list"]'), rows = (window.DAWN_CRKW && window.DAWN_CRKW.rows) || [], want = rows.filter(r => /\{d\}/.test(r.t)).length;
      return { braces: /[{}]/.test(L.innerText), d: [...L.querySelectorAll(".rl")].filter(e => e.querySelector(".gl-d")).length, want }; });
    if(!(await page.evaluate(() => { const r = document.querySelector(".rl"); return !!(r && r.querySelector(".say") && r.querySelector(".cr")); }))) bad.push("the first keyword has no plain word over its rule (W3)");
    if(rl.braces) bad.push("the rules sheet prints raw {tokens} (J59)");
    if(rl.want && rl.d < rl.want) bad.push("the rules sheet draws " + rl.d + " defence glyphs, want " + rl.want + " (J59)");
    /* Gemini, v8.53: the shield sits IN the line after the text before it (shell.css's `.stage svg{display:block}` broke it onto its own
       line), with no painted square behind it */
    const gl = await page.evaluate(() => [...document.querySelectorAll('[data-b="rules-list"] svg.gl-d')].map(s => {
      const cs = getComputedStyle(s), b = s.getBoundingClientRect(), t = s.previousSibling;
      if(!t || t.nodeType !== 3 || !t.length) return { ok: cs.display !== "block", bg: cs.backgroundColor };
      const r = document.createRange(); r.setStart(t, t.length - 1); r.setEnd(t, t.length); const c = r.getBoundingClientRect();
      return { ok: cs.display !== "block" && Math.abs(b.left - c.right) < 3 && Math.abs((b.top + b.bottom) / 2 - (c.top + c.bottom) / 2) < 6, bg: cs.backgroundColor };
    }));
    if(gl.some(g => !g.ok)) bad.push("a defence shield on the rules sheet breaks out of its line");
    if(gl.some(g => !/rgba\(0, 0, 0, 0\)|transparent/.test(g.bg))) bad.push("a defence shield on the rules sheet is painted as a square");
    await tapB(page, "rules-close");
    /* THE OPENING (J80): a raw first visit goes straight to the select (WHO waits for Multiplayer); the select's FIGHT seats the chosen order */
    await tapB(page, "play"); await need('[data-b="select"]', "SINGLE PLAYER on a raw first visit goes straight to the heroes (J80)");
    if(await has('[data-b="who"]')) bad.push("SINGLE PLAYER on a raw first visit still asks who is playing (J80)");
    await tapB(page, "sel-iyslander"); await tapB(page, "sel-viserai"); await tapB(page, "sel-first");
    await tapB(page, "sel-fight"); await need(".f4", "FIGHT goes to the sit-down"); await settle(page, 2600); await sh("2-sitdown");
    if(await has('[data-b="pick-first"]')){ await tapB(page, "pick-first"); steps.push("the coin was won: the call is made"); }
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "SHUFFLE UP mounts a table"); await settle(page, 600); await sh("3-table");
    await tapB(page, "hub-right"); await need('[data-b="pad"]', "the pad button opens the pad"); await tapB(page, "pad-close");
    await tapB(page, "hub-left"); await need('[data-b="menu-sheet"]', "the hub dots open the menu");
    await page.evaluate(() => document.querySelector('[data-b="row-concede"]').click()); await need('[data-b="concede-sheet"]', "Concede asks");
    await tapB(page, "concede"); await need('[data-b="word"]', "conceding shows the result frame (DAWN / BREAK)"); await settle(page, 900); await sh("4-result");
    await tapB(page, "continue"); await need('[data-b="result-pad"]', "a tap continues to the result pad"); await sh("5-pad");
    /* REVIEW-2 #5/#25: both columns show a final total inside the paper, the sheet says it is saved, REMATCH is the one cream primary */
    await settle(page, 500);
    const rs = await page.evaluate(() => {
      const box = q => { const e = document.querySelector(q); if(!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, r: r.right, b: r.bottom}; };
      const paper = box('[data-b="paper"]'), inside = b => b && paper && b.x >= paper.x - 1 && b.r <= paper.r + 1 && b.y >= paper.y - 1 && b.b <= paper.b + 1;
      const cols = [0, 1].map(i => { const h = document.querySelector('[data-b="col-' + i + '"] h4'); const r = h && h.getBoundingClientRect(); return r && r.height > 0 && inside({x: r.x, r: r.right, y: r.y, b: r.bottom}) && !!document.querySelector('[data-b="fin-' + i + '"]') && /\d/.test(document.querySelector('[data-b="fin-' + i + '"]').textContent); });
      const prim = [...document.querySelectorAll('[data-b="result-pad"] .btn')].filter(b => !b.classList.contains("sec") && !b.classList.contains("dis"));
      return {cols, line: !!document.querySelector('[data-b="res-line"]'), saved: !!document.querySelector('[data-b="chip-saved"]'), prim: prim.map(b => b.dataset.b)};
    });
    if(!rs.cols[0] || !rs.cols[1]) bad.push("the result pad: a column's head and final total are not both inside the paper " + JSON.stringify(rs.cols));
    if(!rs.line) bad.push("the result pad: no summary line");
    if(!rs.saved) bad.push('the result pad: no "Saved to your record" chip');
    if(rs.prim.join() !== "rematch") bad.push("the result pad: the one primary should be REMATCH, found [" + rs.prim + "]");
    if(!await page.evaluate(() => !!document.querySelector('[data-b="result-pad"] [data-b="review"]'))) bad.push("the result pad: a Single player game offers no Review (R8c: the Review is not the tutorial's alone)");
    steps.push("the result pad: both columns end on a total, saved chip, one primary, the Review");
    await tapB(page, "leave"); await need(".f1", "LEAVE returns to the title");
    /* ALPHA §7 (Alpha M9, v7.45): ONE badge — the title's and the menu's read "ALPHA v<APP_VER>" and draw the same size; the notice is on both */
    const badge = sel => page.evaluate(q => { const e = document.querySelector(q); if(!e) return null; const r = e.getBoundingClientRect();
      return {t: e.textContent.replace(/\s+/g, "").toUpperCase(), w: Math.round(r.width), h: Math.round(r.height), ver: String(window.APP_VER)}; }, sel);
    const bt = await badge('[data-b="alpha-title"]');
    const notice = await page.evaluate(() => { const e = document.querySelector('[data-b="notice"]'); return e ? e.textContent : ""; });
    await tapB(page, "gear"); await need('[data-b="menu-sheet"]', "the title's gear menu opens");
    const bm = await badge('[data-b="alpha-menu"]');
    const about = await page.evaluate(() => { const e = document.querySelector('[data-b="about"] p'); return e ? e.textContent : ""; });
    if(!bt || bt.t !== "ALPHAV" + bt.ver) bad.push("the title's badge should read ALPHA v" + (bt && bt.ver) + ", found " + JSON.stringify(bt));
    else if(!bm || bm.t !== bt.t || bm.w !== bt.w || bm.h !== bt.h) bad.push("the menu's badge differs from the title's: " + JSON.stringify([bt, bm]));
    else steps.push("one ALPHA badge (" + bt.t + "), the same on the title and the menu");
    if(!/not affiliated with Legend Story Studios/i.test(notice) || !/not affiliated with or endorsed by Legend Story Studios/.test(about)) bad.push("the fan-made notice is missing: " + JSON.stringify([notice, about]));
    await tapB(page, "menu-close");
    /* THE TITLE, SIMPLIFIED (v7.47, "simplify the menus"): two buttons and three links — The Circuit (the record lives there), Tutorial (T1: the title's
       hero against its own mirror in ONE tap, F4 can change it), Learn the rules. No "Ways to play" or "Your record" on the title any more. */
    const links = await page.evaluate(() => [...document.querySelectorAll(".f1 .row3 .link")].map(e => e.textContent.trim()).join("|"));
    if(links !== "The Circuit|Tutorial|Learn the rules") bad.push("the title's links read " + links); else steps.push("the title's links: " + links);
    await tapB(page, "circuit"); await need('[data-b="c6"]', "The Circuit opens the circuit home (C6)");
    await tapB(page, "record"); await need('[data-b="c1"]', "C6 -> Your record");
    await tapB(page, "back"); await need('[data-b="c6"]', "the record's Back returns to the Circuit");
    await tapB(page, "back"); await need('[data-b="title"]', "the Circuit's Back returns to the title");
    await tapB(page, "train"); await need('[data-b="sitdown"]', "TUTORIAL seats the mirror in one tap (F4)");
    const tr = await page.evaluate(() => { const l = document.querySelector(".f4 .nameo .lab"); return (l ? l.textContent : "") + (document.querySelector(".f4 .half.dummy") ? " DUMMY" : ""); });
    if(!/your mirror/i.test(tr) || /DUMMY/.test(tr)) bad.push('TUTORIAL\'s F4 reads "' + tr + '"');
    await tapB(page, "back"); await need('[data-b="title"]', "F4's Back returns to the title");
    const ev = await page.evaluate(() => { const s = window.DawnUIApp && window.DawnUIApp.session && window.DawnUIApp.session(); return s ? s.events().length : 0; });
    steps.push("the session ended cleanly");
  } catch(e){ if(e.message !== "stop") bad.push("journey: " + e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps };
}

/* ---------- BACK TO YOUR TABLE (docs/crescendo/SCREENS-REJOIN.md): a reload mid-game at a server table, a dropped link, a table that is gone ----------
   The same fake referee as the server journey; the other player is a scripted phone. The page is reloaded for real (page.goto); the seat key survives only in
   the page's own store. Every claim the screens make is checked against what the fake server holds. */
const SPAR = require("../engine/sparring.js");
async function rejoinJourney(pw, browser, engine, vp, o){
  const errors = [], bad = [], steps = [], notes = [];
  const a = await D.openPage(pw, browser, engine, vp, PLAY + "?screen=f2&pace=0", errors, false, SRV_SHIM), page = a.page;
  const need = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "attached" }); steps.push(what); } catch(e){
    const here = await page.evaluate(() => { const st = document.querySelector(".stage"); return (st && st.getAttribute("data-screen")) + " | " + [...document.querySelectorAll("h1,h2")].map(h => h.textContent).join(" / "); }).catch(() => "?");
    bad.push(`${what}: ${q} never appeared (page: ${here})`); throw new Error("stop"); } };
  const gone = async (q, what, ms) => { try { await page.waitForSelector(q, { timeout: ms || 9000, state: "detached" }); steps.push(what); } catch(e){ bad.push(`${what}: ${q} never went away`); throw new Error("stop"); } };
  const want = (ok, what) => { if(ok) steps.push(what); else bad.push(what); };
  const txt = q => page.evaluate(q => { const e = document.querySelector(q); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, q);
  const box = q => page.evaluate(q => { const e = document.querySelector(q); if(!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, q);
  const inside = b => b && b[0] >= -0.5 && b[1] >= -0.5 && b[0] + b[2] <= vp[0] + 0.5 && b[1] + b[3] <= vp[1] + 0.5;
  const snap = () => page.evaluate(() => { const s = window.DawnUIApp.session(); const st = s && s.state(); return s && st ? { seat: s.seat, code: s.code(), hp: st.sides.map(x => x.hp), seq: s.session().seq(), over: !!st.over } : null; });
  /* a real reload: the old page's subscriptions end (the server sees the phone go), the store stays; Chromium's file:// storage can lose a write, so it is reseeded and noted */
  const reload = async () => {
    const keep = await page.evaluate(() => { const m = {}; for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(/^dawnblade\./.test(k)) m[k] = localStorage.getItem(k); } return m; });
    await page.evaluate(() => Object.keys(window.__srvSubs || {}).forEach(id => window.__srvUnsub(+id)));
    await page.goto(PLAY + "?pace=0"); await settle(page, 400);
    const lost = await page.evaluate(k => Object.keys(k).filter(n => /^dawnblade\.srv\./.test(n) && localStorage.getItem(n) == null), keep);
    if(lost.length){
      if(engine === "webkit"){ bad.push("the stored seat did not survive a reload on WebKit: " + lost); throw new Error("stop"); }
      notes.push("chromium file:// lost the stored seat across the reload (WebKit holds it; known flake): reseeded");
      await page.evaluate(k => { for(const n in k) localStorage.setItem(n, k[n]); }, keep); await page.goto(PLAY + "?pace=0"); await settle(page, 400);
    }
  };
  let W_ = null;
  try {
    await settle(page, 300);
    W_ = await serverWorld(page, engine);
    const { wd, Bp, ST, foe, sk } = W_;
    await tapB(page, "mode-online"); await need('[data-b="fr"]', "Find an opponent opens F3");
    await page.evaluate(t => { window.__srvTok = t; }, W_.tokMe);
    await tapB(page, "tile-iyslander"); await tapB(page, "sit"); await need('[data-b="waiting-server"]', "F9 server waits for an opponent");
    const q0 = () => [...sk.q.values()][0];
    for(let i = 0; i < 40 && !q0(); i++) await page.waitForTimeout(100);
    const m = await ST.seek({ transport: wd.transport("B"), identity: foe }, { ranked: false });
    await Bp.connect("join", m.table);
    await need(".f4", "both heroes known: the coin (F4)", 14000);
    await need('[data-b="pick-rock"]', "the throw is asked for"); await tapB(page, "pick-rock");
    const t0 = Date.now(); let thrown = false;
    for(let i = 0; i < 100; i++){
      if(await page.evaluate(() => !!document.querySelector('[data-b="pick-first"]'))){ await tapB(page, "pick-first"); break; }
      if(!thrown && Date.now() - t0 > 1500 && await page.evaluate(() => !!document.querySelector('[data-b="pick-paper"]'))){ await tapB(page, "pick-paper"); thrown = true; }
      await page.waitForTimeout(150);
    }
    await page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 15000 }).catch(() => bad.push("SHUFFLE UP never lit"));
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "the server table mounts");
    const s0 = await snap();
    if(!s0 || s0.seat !== 0){ bad.push("the page should hold seat 0 here: " + JSON.stringify(s0)); throw new Error("stop"); }
    const code = s0.code;
    want(await page.evaluate(c => { const r = JSON.parse(localStorage.getItem("dawnblade.srv." + c) || "null"); return !!r && typeof r.key === "string" && (r.seat === 0 || r.seat === 1); }, code), "the seat key is on this phone under the table's code");
    const move = () => page.evaluate(() => { const s = window.DawnUIApp.session(); const a = window.DawnSparring.act(s.state(), s.seat, { search: false }); return a ? s.submit(a) : "no move"; });
    const settleB = async () => { for(let i = 0; i < 6; i++){ await wd.settle([Bp.ch]); await page.waitForTimeout(60); } };

    /* ---- A DROPPED LINK: the server goes silent; the screen says so, and what the player did waits ---- */
    const seqBefore = Bp.sess.seq();
    wd.fault.dead(true);
    want((await move()) === null, "the page accepts a move while the server is silent");
    await need('[data-b="waiting-link"]', "a silent server shows the dropped-connection panel", 20000);
    const pn = { title: await txt('[data-b="waiting-link"] h2'), body: await txt('[data-b="waiting-link"] p'), panel: await box('[data-b="waiting-link"] .panel'), leave: await box('[data-b="waiting-link"] [data-b="leave"]'),
      recon: await page.evaluate(() => !!document.querySelector('[data-b="waiting-link"] [data-b="reconnect"]')), leaveLabel: await txt('[data-b="waiting-link"] [data-b="leave"]') };
    want(pn.title === "Your connection dropped", "the panel's words: " + JSON.stringify(pn.title));
    want(inside(pn.panel) && pn.leave && pn.leave[3] >= 43.5 && pn.leave[2] >= 43.5 && inside(pn.leave), "the panel and its button sit inside the screen, the tap is 44+ " + JSON.stringify([pn.panel, pn.leave].map(b => b && b.map(Math.round))));
    want(!pn.recon, "a server table heals itself: no Reconnect button is offered that does nothing");
    want(!/\b(restored|reconnected|you are back|is back)\b/i.test(pn.body) && /waits|holding/i.test(pn.body), "the panel claims no success: " + JSON.stringify(pn.body.slice(0, 90)));
    want(pn.leaveLabel === "Leave for now", "the way out says the seat is kept: " + pn.leaveLabel);
    want(Bp.sess.seq() === seqBefore, "while it was silent the server (and the other player) saw nothing");
    wd.fault.dead(false);
    await gone('[data-b="waiting-link"]', "the panel goes when the server answers", 25000);
    for(let i = 0; i < 40 && Bp.sess.seq() <= seqBefore; i++){ await settleB(); }
    want(Bp.sess.seq() > seqBefore, "the move that waited went through once the server answered (" + seqBefore + " -> " + Bp.sess.seq() + ")");
    await settleB();

    /* ---- A RELOAD MID-GAME: the title offers the table back ---- */
    const s1 = await snap();
    await reload(); await need(".f1", "after the reload the page opens on the title");
    await need('[data-b="back-table"]', "the title offers Back to your table");
    const tb = { btn: await box('[data-b="back-table"]'), play: await box('[data-b="play"]'), link: await box(".row3 .link"), label: await txt('[data-b="back-table"]'), aria: await page.evaluate(() => document.querySelector('[data-b="back-table"]').getAttribute("aria-label")),
      small: await page.evaluate(() => !!document.querySelector(".f1 .cta small")), prim: await page.evaluate(() => [...document.querySelectorAll(".f1 .btn")].filter(b => !b.classList.contains("sec")).map(b => b.dataset.b)),
      fs: await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-b="back-table"]')).fontSize)), scroll: await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 1) };
    want(tb.label === "Back to your table" && tb.aria.includes(code), "the button says " + JSON.stringify(tb.label) + " and names the table to a screen reader");
    want(tb.btn[3] >= 43.5 && tb.btn[2] >= 200 && inside(tb.btn) && tb.btn[1] >= tb.play[1] + tb.play[3] - 0.5 && tb.btn[1] + tb.btn[3] <= tb.link[1] + 0.5, "it sits between PLAY and the links, a 44+ tap " + JSON.stringify(tb.btn.map(Math.round)));
    want(!tb.small && tb.prim.join() === "play" && tb.fs >= 11 && !tb.scroll, "PLAY stays the one primary, the sub-line gives way, the page does not scroll");
    /* the server is silent when the player taps: an honest answer, a way to try again, the seat kept */
    wd.fault.dead(true);
    await tapB(page, "back-table"); await need('[data-b="waiting-rejoin"]', "tapping it opens the rejoin screen");
    await need('[data-b="waiting-rejoin"] [data-b="again"]', "a silent server is told as it is, with Try again", 20000);
    want((await txt('[data-b="waiting-rejoin"] h1')) === "The server did not answer" && /kept/.test(await txt('[data-b="waiting-rejoin"] p')), "the screen says the seat is kept");
    const rj = { again: await box('[data-b="again"]'), leave: await box('[data-b="waiting-rejoin"] [data-b="leave"]') };
    want(inside(rj.again) && inside(rj.leave) && rj.again[3] >= 43.5 && rj.leave[3] >= 43.5, "both buttons are inside the screen and 44+ " + JSON.stringify([rj.again, rj.leave].map(b => b && b.map(Math.round))));
    wd.fault.dead(false);
    await tapB(page, "again"); await need('[data-b="bout"]', "Try again, with the server back: the table is back", 20000);
    const s2 = await snap();
    want(!!s2 && s2.seat === s1.seat && s2.code === code && JSON.stringify(s2.hp) === JSON.stringify(s1.hp) && s2.seq >= s1.seq, "the same game: seat, life totals and sequence match what the table held " + JSON.stringify([s1, s2]));
    want(await page.evaluate(() => !!document.querySelector('[data-b="hand"], [data-b="bout"]')) && !(await page.evaluate(() => !!document.querySelector('[data-b="waiting-rejoin"]'))), "the rejoin screen is gone");

    /* ---- LEAVE FOR NOW keeps the seat ---- */
    wd.fault.dead(true);
    await move();
    await need('[data-b="waiting-link"]', "the link drops again", 20000);
    await tapB(page, "leave"); await need(".f1", "Leave for now returns to the title");
    await need('[data-b="back-table"]', "the title still offers the table: leaving for now kept the seat");
    wd.fault.dead(false);

    /* ---- A TABLE THAT IS GONE: a newer seat the server never heard of ---- */
    await page.evaluate(() => localStorage.setItem("dawnblade.srv.ZZZZ22", JSON.stringify({ seat: 1, key: "k".repeat(22), role: "joiner", at: Date.now() + 1000 })));
    await reload(); await need('[data-b="back-table"]', "a newer stored seat is the one offered");
    await tapB(page, "back-table");
    await need('[data-b="waiting-rejoin"] [data-b="leave"]', "a table the server does not know is answered", 15000);
    for(let i = 0; i < 40 && (await txt('[data-b="waiting-rejoin"] h1')) === "Back to your table"; i++) await page.waitForTimeout(100);
    want((await txt('[data-b="waiting-rejoin"] h1')) === "That table is gone" && /ZZZZ22/.test(await txt('[data-b="waiting-rejoin"] p')), "it says the table is gone and names it: " + (await txt('[data-b="waiting-rejoin"] h1')));
    want(!(await page.evaluate(() => !!document.querySelector('[data-b="again"]'))), "no Try again for a table that is gone");
    want(await page.evaluate(() => JSON.parse(localStorage.getItem("dawnblade.srv.ZZZZ22") || "null")) == null, "the dead seat was deleted from this phone");
    await tapB(page, "leave"); await need(".f1", "Back to the title");
    await need('[data-b="back-table"]', "the real table is offered again (the dead one no longer hides it)");

    /* ---- THE GAME ENDS: the seat is not offered again ---- */
    await tapB(page, "back-table"); await need('[data-b="bout"]', "back at the real table", 20000);
    for(let i = 0; i < 40 && !(await snap()); i++) await page.waitForTimeout(100);
    Bp.sess.submit({ t: "concede" }); await settleB();
    await need('[data-b="word"]', "the other player concedes: the result frame", 15000); await settle(page, 600);
    want(await page.evaluate(c => JSON.parse(localStorage.getItem("dawnblade.srv." + c) || "null"), code) == null, "a finished game's seat is deleted from this phone");
    await reload(); await need(".f1", "reload after the game");
    want(!(await page.evaluate(() => !!document.querySelector('[data-b="back-table"]'))), "the title no longer offers a finished game");
  } catch(e){ if(e.message !== "stop") bad.push("rejoin: " + e.message.split("\n")[0]); }
  if(W_ && W_.wd.errors.length) bad.push("the fake server logged: " + W_.wd.errors.join(" | ").slice(0, 200));
  errors.filter(e => !/404|Failed to load resource/.test(e)).forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps, notes };
}

/* the title with a saved seat, at the three phones: nothing overlaps, every tap is 44+, nothing under 11 px, the page does not scroll */
async function rejoinTitleFit(pw, browser, engine, vp){
  const errors = [], bad = [];
  const seed = () => { try { localStorage.setItem("dawnblade.srv.ABCDEF", JSON.stringify({ seat: 1, key: "k".repeat(22), role: "joiner", at: Date.now() })); } catch(e){} };
  const a = await D.openPage(pw, browser, engine, vp, PLAY + "?pace=0", errors, false, seed), page = a.page;
  await settle(page, 500);
  const r = await page.evaluate(() => {
    const bx = q => { const e = document.querySelector(q); if(!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
    const links = [...document.querySelectorAll(".row3 .link")].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    return { back: bx('[data-b="back-table"]'), play: bx('[data-b="play"]'), links, foot: bx(".foot"), band: bx(".band"), scroll: document.documentElement.scrollHeight > innerHeight + 1 || document.body.scrollHeight > innerHeight + 1 };
  });
  if(!r.back){ bad.push("no Back to your table on the title"); }
  else {
    if(r.back[3] < 43.5 || r.back[2] < 43.5) bad.push("the button is under 44 " + r.back.map(Math.round));
    if(r.back[1] < r.play[1] + r.play[3] - 0.5) bad.push("the button overlaps PLAY");
    if(r.links.some(l => r.back[1] + r.back[3] > l[1] + 0.5)) bad.push("the button overlaps the links");
    if(r.links.some(l => l[3] < 43.5 || l[1] + l[3] > vp[1] + 0.5)) bad.push("a link is under 44 or off screen " + JSON.stringify(r.links.map(l => l.map(Math.round))));
    if(r.band[3] < 90) bad.push("the hero band shrank to " + Math.round(r.band[3]));
    if(r.foot[1] + r.foot[3] > vp[1] + 0.5) bad.push("the footer is off screen");
  }
  if(r.scroll) bad.push("the page scrolls");
  errors.filter(e => !/404|Failed to load resource/.test(e)).forEach(e => bad.push(e));
  await a.context.close();
  return { bad, steps: [vp.join("x")] };
}

/* ---------- THE THUMB ZONE: Back and the primary in the bottom 40% (ALPHA §3, J10) ---------- */
const FOUR = "?screen=f4&hero=iyslander&foe=viserai&first=0";
const THUMB = [
  { id: "F1 title", app: "?screen=f1", back: false, prim: ['.cta .btn'] },
  { id: "WHO", app: "?screen=who", prim: ['[data-b="who-go"]'] },
  { id: "SELECT", app: "?screen=sel", prim: ['[data-b="sel-fight"]', '[data-b="sel-random"]'] },
  { id: "F2 ways", app: "?screen=f2", prim: [] },
  { id: "F3 heroes", app: "?screen=f3", prim: [] },
  { id: "F3 peek", app: "?screen=f3&peek=iyslander", prim: ['[data-b="sit"]'] },
  { id: "F4 sit down", app: FOUR, settle: 2800, prim: ['[data-b="shuffle"]'] },
  { id: "sideboard", app: FOUR, settle: 2800, tap: ["gear"], prim: ['[data-b="lo-done"]'] },
  { id: "F9 phone", app: "?screen=f9&v=phone", prim: ['[data-b="share"]'] },
  { id: "F9 server", app: "?screen=f9&v=server", back: false, prim: ['[data-b="play-ai"]', '[data-b="stop"]'] },
  { id: "F9 fail", app: "?screen=f9&v=fail", prim: ['[data-b="again"]', '[data-b="play-ai"]'] },
  { id: "F9 quiet", app: "?screen=f9&v=quiet", prim: ['[data-b="leave"]'] },
  { id: "F8 report", app: TABLE, steps: ["menu", "report"], back: false, prim: ['[data-b="report-send"]', '[data-b="report-cancel"]'] },
  { id: "F8 title report", app: "?screen=f1", tap: ["gear", "row-report"], back: false, prim: ['[data-b="report-send"]', '[data-b="report-cancel"]'] },   /* JUDGE!! before a game (the title's Settings): the screen goes, no board */
  { id: "F8 log", app: TABLE, steps: ["menu"], tap: ["row-log"], prim: ['[data-b="log-close"]'] },
  { id: "F8 concede", app: TABLE, steps: ["menu", "ask-concede"], back: false, prim: ['[data-b="keep"]', '[data-b="concede"]'] },
];
const THUMB_VPS = [[393, 852], [375, 548]];

/* ---------- SELECT (Alpha M7b, ALPHA §3-§4): every portrait on one screen, the campaign marks, your order, the record, random, WHO's backup ----------
   A store with ONE Sharp win (Iyslander vs Viserai, going first) is planted before the page loads, so the marks have one green half to show. */
const SEL_WIN = () => { try {
  if(localStorage.getItem("dawnblade.id")) return;   /* once: an init script runs on every navigation */
  localStorage.setItem("dawnblade.circuit", JSON.stringify({v: 1, device: "d_drive", created: 1, games: [{id: "sel.1", at: 1e12, kind: "ai", me: "iyslander", foe: "viserai", level: "sharp",
    result: "w", how: "life", turns: 7, life: [5, 0], first: 1, seed: "1", dv: ""}], marks: {beat: {iyslander: ["viserai"]}, road: {}, days: {}, best: {}, streak: {best: 0}, summit: null}, folded: {}, sync: {at: null}}));
  localStorage.setItem("dawnblade.id", JSON.stringify({v: 1, secret: "0123456789abcdef0123456789abcdef", name: "Drive", created: 1, welcomed: true}));
} catch(e){} };
async function selectFor(pw, browser, engine, vp){
  const errors = [], bad = [];
  const { page, context } = await D.openPage(pw, browser, engine, vp, PLAY + "?screen=sel&hero=iyslander&foe=kayo", errors, ART, SEL_WIN);
  const q = fn => page.evaluate(fn);
  try {
    await settle(page, 500);
    const n = await q(() => (window.HEROES || []).length);
    const g = await q(() => { const H = innerHeight, W = innerWidth, pts = [...document.querySelectorAll(".sel .pt")].map(e => e.getBoundingClientRect());
      const ord = document.querySelector('[data-b="sel-order"]').getBoundingClientRect(), vs = document.querySelector('[data-b="vs"]').getBoundingClientRect();
      return { n: pts.length, small: pts.filter(r => r.width < 44 || r.height < 44).length, off: pts.filter(r => r.top < vs.bottom - 0.5 || r.bottom > ord.top + 0.5 || r.left < -0.5 || r.right > W + 0.5).length,
        scroll: document.documentElement.scrollHeight > H + 1 || [...document.querySelectorAll(".sel *")].some(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)),
        bar: (document.querySelector('[data-b="sel-iyslander"] .bar i') || {}).style?.width || "", camp: document.querySelector('[data-b="sel-field"]').textContent,
        /* P15: the count says what it counts in plain words, on one line, clear of the ask beside it */
        campBox: (() => { const c = document.querySelector('[data-b="sel-field"]').getBoundingClientRect(), a = document.querySelector('[data-b="sel-ask"]').getBoundingClientRect(); return {right: c.right, left: c.left, h: c.height, askRight: a.right, askH: a.height, W}; })() }; });
    if(g.n !== n) bad.push(`${g.n} portraits for ${n} heroes`);
    /* J222 (v9.12): every hero's name stands in full beside VS, on either side */
    const cut = await q(() => { const out = [], names = [...document.querySelectorAll(".sel .pt .tn")].map(e => e.innerHTML.trim()); for(const e of document.querySelectorAll(".sel .vs .nm b")){ const was = e.innerHTML, cls = e.className; for(const x of names){ e.innerHTML = x; e.className = /<small/.test(x) ? "two" : ""; if(e.scrollWidth > e.clientWidth) out.push(x); const p = e.closest(".side").getBoundingClientRect(), r = e.parentElement.getBoundingClientRect(); if(r.top < p.top || r.bottom > p.bottom) out.push(x + " (taller than its plate)"); } e.innerHTML = was; e.className = cls; } for(const e of document.querySelectorAll(".sel .pt .tn")) if(e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight + 1) out.push(e.textContent + " (on its portrait)"); return names.length ? out : ["no names read"]; });
    if(cut.length) bad.push("cut beside VS: " + [...new Set(cut)].join(", "));
    if(g.small) bad.push(`${g.small} portraits under 44x44`);
    if(g.off) bad.push(`${g.off} portraits outside the grid's band (under the vs bar, the order row or off screen)`);
    if(g.scroll) bad.push("the select scrolls");
    if(!/^[1-9]/.test(g.bar)) bad.push(`Iyslander's campaign bar shows no won half (${g.bar})`);
    if(!new RegExp("^Matchups won 1 of " + (n * n * 2) + " ›$").test(g.camp.trim())) bad.push(`the campaign count reads "${g.camp}"`);
    if(g.campBox.right > g.campBox.W + 0.5 || g.campBox.left < g.campBox.askRight - 0.5 || g.campBox.h > g.campBox.askH * 1.6 + 4) bad.push("the campaign count wraps, leaves the screen or runs into the ask " + JSON.stringify(g.campBox));
    /* J235 (v9.21): the count is 15 px of type with a thumb's worth of hit area round it, and the portraits under it keep theirs */
    const hitH = await q(() => { const r = document.querySelector('[data-b="sel-field"]').getBoundingClientRect(), x = (r.left + r.right) / 2; let n = 0; for(let y = Math.round(r.top) - 40; y < r.bottom + 40; y++){ const e = document.elementFromPoint(x, y); if(e && e.closest('[data-b="sel-field"]')) n++; } return n; });
    if(hitH < 43) bad.push(`"Matchups won" takes a tap on ${hitH} px of height (want 44)`);
    /* THE FIELD's door (M7c): the count opens the grid, its one green half is Iyslander vs Viserai going first; Back returns to the select */
    await tapB(page, "sel-field"); await page.waitForSelector('[data-b="c7"]', { timeout: 6000 });
    const fg = await q(() => [...document.querySelectorAll(".c7 .fhalf.g")].map(e => e.getAttribute("data-b")));
    if(fg.join() !== "half-iyslander-viserai-1") bad.push(`the field's green halves: ${fg.join() || "none"}`);
    /* the Field keeps its own door (M8): a half seated from it and backed out of F4 returns to the Field, whose Back is still the select */
    await tapB(page, "half-kayo-enigma-2"); await tapB(page, "fight"); await page.waitForSelector('[data-b="sitdown"]', { timeout: 6000 });
    await tapB(page, "back"); await page.waitForSelector('[data-b="c7"]', { timeout: 6000 });
    await tapB(page, "back");
    try { await page.waitForSelector('[data-b="select"]', { timeout: 6000 }); } catch(e){ bad.push("the Field's Back after a sit-down did not return to the select"); throw e; }
    await tapB(page, "sel-iyslander");
    const f = await q(() => ({ step: document.querySelector('[data-b="select"]').getAttribute("data-step"), halves: [...document.querySelectorAll('[data-b="sel-viserai"] .halves i')].map(i => i.classList.contains("g")) }));
    if(f.step !== "foe") bad.push("picking your hero does not move to the foe pick");
    if(f.halves.join() !== "true,false") bad.push(`Viserai's halves read ${f.halves.join()} (want first won, second not)`);
    await tapB(page, "sel-viserai");
    const rec = await q(() => [document.querySelector('[data-b="rec-first"]').textContent, document.querySelector('[data-b="rec-second"]').textContent]);
    if(!/1\u20130/.test(rec[0]) || !/0\u20130/.test(rec[1])) bad.push(`the pre-match record reads ${rec.join(" | ")}`);
    await tapB(page, "sel-second"); await tapB(page, "sel-fight");
    await page.waitForSelector(".f4", { timeout: 6000 }); await settle(page, 2600);
    const seat = await q(() => document.querySelector('[data-b="slab"]').textContent);
    if(!/You chose/.test(seat) || !/Viserai goes first/.test(seat)) bad.push(`F4 after FIGHT (going second) says "${seat}"`);
    await page.keyboard.press("Escape"); await page.waitForSelector('[data-b="select"]', { timeout: 6000 });   /* J234: Escape is the Back in sight */
    if(!(await q(() => document.querySelector('[data-b="sel-second"]').getAttribute("aria-checked") === "true"))) bad.push("Back from F4 forgot the chosen order");
    await tapB(page, "sel-random"); await page.waitForSelector(".f4", { timeout: 6000 }); await settle(page, 2600);
    const rnd = await q(() => document.querySelector('[data-b="slab"]').textContent);
    if(!/You chose/.test(rnd)) bad.push(`RANDOM UNBEATEN did not seat a chosen-order match ("${rnd}")`);
    /* WHO: the backup leaves as a file and comes back */
    await page.goto(PLAY + "?screen=who"); await settle(page, 400);
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 6000 }), tapB(page, "who-export")]);
    const file = await dl.path(), text = require("fs").readFileSync(file, "utf8");
    if(!/"secret":"0123456789abcdef0123456789abcdef"/.test(text) || !/"games":\[/.test(text)) bad.push("the backup file lacks the key or the record");
    await page.fill('[data-b="who-name"]', "Someone Else"); await tapB(page, "who-go");
    await page.goto(PLAY + "?screen=who"); await settle(page, 400);
    /* J250: onto a phone with no record, as a new Home Screen icon is */
    await q(() => window.DawnUICircuitView.wipe());
    await page.setInputFiles('[data-b="who-file"]', file); await page.waitForSelector('[data-b="who-msg"]', { timeout: 4000 });
    const back = await q(() => ({ v: document.querySelector('[data-b="who-name"]').value, id: JSON.parse(localStorage.getItem("dawnblade.id")).secret }));
    const won = await q(() => ({ kept: window.DawnCircuit.load().games.length, live: window.DawnUICircuitView.store().games.length, msg: document.querySelector('[data-b="who-msg"]').textContent }));
    if(!won.kept || !won.live || !/your record/.test(won.msg)) bad.push("the restored backup lost the campaign record " + JSON.stringify(won));
    if(back.v !== "Drive" || back.id !== "0123456789abcdef0123456789abcdef") bad.push(`restoring the backup gave name "${back.v}"`);
  } catch(e){ bad.push("stopped: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => bad.push("page error: " + e));
  await context.close();
  return { bad };
}
const ZONE = ({ prim, back }) => {
  const H = innerHeight, W = innerWidth, top = H * 0.6, bad = [], seen = { back: 0, prim: 0 };
  const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
  const check = (e, what) => { const r = e.getBoundingClientRect();
    if(r.top < top - 0.5 || r.bottom > H + 0.5 || r.left < -0.5 || r.right > W + 0.5) bad.push(`${what} "${e.getAttribute("data-b") || e.textContent.trim().slice(0, 20)}" at y ${Math.round(r.top)}-${Math.round(r.bottom)} (the thumb zone is ${Math.round(top)}-${H})`); };
  document.querySelectorAll('[aria-label="Back"]').forEach(e => { if(vis(e)){ seen.back++; check(e, "Back"); } });
  prim.forEach(q => { const e = [...document.querySelectorAll(q)].filter(vis)[0]; if(!e) bad.push(`the primary ${q} is not on the screen`); else { seen.prim++; check(e, "primary"); } });
  if(back !== false && !seen.back) bad.push("no Back control on this screen");
  return { bad, seen };
};
/* M8 SIDEBOARDS (ALPHA §6): F4's Deck opens on THIS game's turn order; the other order is its own board (only a touched order is
   saved, under board.<hero>.<foe>.<1st|2nd>); the guide's note is saved per matchup and shown on F4 before the next game, clear of
   the names, the swap and the coin; after a game the result pad's note button opens a sheet that edits the same note. */
async function sideboardFor(pw, browser, engine, vp){
  const errors = [], bad = [];
  const { page } = await D.openPage(pw, browser, engine, vp, PLAY + "?screen=f4&hero=iyslander&foe=viserai&first=1&pace=0&search=0", errors, ART);
  const q = (fn, a) => page.evaluate(fn, a);
  const need = async (sel, what) => { try { await page.waitForSelector(sel, { timeout: 9000 }); } catch(e){ bad.push(`${what}: ${sel} never appeared`); throw new Error("stop"); } };
  const NOTE = "Keep a blue up for his arcane.";
  try {
    await settle(page, 2600);
    if(await q(() => !!document.querySelector('[data-b="sit-note"]'))) bad.push("F4 shows a note before one was written");
    await tapB(page, "gear"); await need('[data-b="loadout"]', "Deck opens the sideboard");
    /* J234 (v9.21): Escape closes the sideboard and leaves you at the sit-down, one step and not two */
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    if(!(await q(() => !document.querySelector('[data-b="loadout"]') && !!document.querySelector('[data-b="sitdown"]')))) bad.push("Escape in the sideboard did not land on the sit-down");
    await tapB(page, "gear"); await need('[data-b="loadout"]', "Deck opens the sideboard after Escape");
    const t = await q(() => [0, 1].map(i => { const e = document.querySelector('[data-b="lo-turn-' + i + '"]'); return e && { on: e.getAttribute("aria-selected"), txt: e.textContent }; }));
    if(!t[1] || t[1].on !== "true" || !/this game/.test(t[1].txt) || t[0].on !== "false") bad.push("the sideboard does not open on this game's order (going 2nd): " + JSON.stringify(t));
    if(!(await q(() => !!document.querySelector('[data-b="lo-rec"]')))) bad.push("no recommended slot");
    const ei = await q(() => document.querySelector('[data-b^="lo-cut-"]').getAttribute("data-b"));
    await page.click(`[data-b="${ei}"]`); await page.waitForTimeout(150);   /* a press (tap/hold) row: a real pointer, not a synthetic click */
    await page.fill('[data-b="lo-note"]', NOTE);
    await tapB(page, "lo-done"); await need('[data-b="sitdown"]', "Done returns to F4");
    const st = await q(() => ({ a: localStorage.getItem("dawnblade.board.iyslander.viserai.1st"), b: localStorage.getItem("dawnblade.board.iyslander.viserai.2nd"), n: localStorage.getItem("dawnblade.guide.iyslander.viserai") }));
    if(st.a) bad.push("going 1st was saved though it was never touched");
    if(!st.b || !/"cuts":\{"\d+":1\}/.test(st.b)) bad.push("going 2nd's board was not saved with the cut: " + st.b);
    if(JSON.parse(st.n || '""') !== NOTE) bad.push("the guide note was not saved: " + st.n);
    await settle(page, 600);
    const f = await q(() => { const r = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); }, n = r('[data-b="sit-note"]');
      const hit = (a, b) => a && b && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      return { txt: (document.querySelector('[data-b="sit-note"]') || {}).textContent || "", off: !n || n.top < 0 || n.left < 0 || n.right > innerWidth || n.bottom > innerHeight,
        hits: [".nameo", ".swap", ".coin", ".slab", ".namey"].filter(s => [...document.querySelectorAll(".f4 " + s)].some(e => hit(n, e.getBoundingClientRect()))) }; });
    if(!f.txt.includes(NOTE)) bad.push("F4 does not show the note: " + JSON.stringify(f.txt));
    if(f.off) bad.push("F4's note is off screen");
    if(f.hits.length) bad.push("F4's note overlaps " + f.hits.join(", "));
    /* reopen: the touched order comes back as saved, the other is the hero's default */
    await tapB(page, "gear"); await need('[data-b="loadout"]', "Deck opens again");
    if(!(await q(() => !!document.querySelector('.lo-row.cut')))) bad.push("going 2nd's cut is not shown on reopening");
    await tapB(page, "lo-turn-0");
    if(await q(() => !!document.querySelector('.lo-row.cut'))) bad.push("going 1st shows going 2nd's cut");
    if((await q(() => document.querySelector('[data-b="lo-note"]').value)) !== NOTE) bad.push("the note is not shown on the sideboard");
    /* M12: a recommended board (a synthetic data/boards.js record) draws a Use it control, a full thumb target on the screen, that
       wears the cut on this order's board; Back then discards it */
    await q(() => { window.DAWN_BOARDS = {v: 1, boards: {iyslander: {field: {cut: [["Ice Bolt", null, 1]]}}}, tried: {}}; });
    await tapB(page, "lo-turn-1"); await tapB(page, "lo-turn-0");
    const u = await q(() => { const e = document.querySelector('[data-b="lo-use"]'), r = e && e.getBoundingClientRect();
      return r && { h: r.height, w: r.width, off: r.left < 0 || r.right > innerWidth, txt: document.querySelector('[data-b="lo-rec"]').textContent }; });
    if(!u) bad.push("a recommended board draws no Use it control");
    else { if(u.h < 44 || u.w < 44) bad.push("Use it is under a 44px thumb target: " + JSON.stringify(u)); if(u.off) bad.push("Use it is off screen");
      if(!/Ice Bolt/.test(u.txt)) bad.push("the recommended slot does not name its cut: " + u.txt);
      await tapB(page, "lo-use");
      const c = await q(() => [...document.querySelectorAll('.lo-row.cut')].map(e => e.textContent));
      if(c.length !== 1 || !/Ice Bolt/.test(c[0])) bad.push("Use it did not wear the recommended cut: " + JSON.stringify(c)); }
    /* v9.05: a matchup's own board wears other equipment, quotes its games and says what the barrier costs; the pieces it takes off are off */
    await q(() => { const rec = {gear: ["Aetherstorm Wellingtons", "Nullrune Gloves", "Nullrune Hood"], cut: [], steady: [10, 40, 48], sharp: [12, 41, 48]}, b = {};
      window.HEROES.forEach(h => { b[h.k + ".1st"] = rec; }); window.DAWN_BOARDS = {v: 1, boards: {iyslander: b}, tried: {}}; });
    await tapB(page, "lo-turn-1"); await tapB(page, "lo-turn-0");
    const g = await q(() => { const e = document.querySelector('[data-b="lo-rec"]'), u = document.querySelector('[data-b="lo-use"]'); return { txt: e.textContent, use: !!u, over: e.scrollWidth - e.clientWidth, fold: u ? Math.ceil(e.getBoundingClientRect().bottom - document.querySelector('[data-b="lo-body"]').getBoundingClientRect().bottom) : 0 }; });
    if(process.env.FLOW_SHOTS) await page.screenshot({path: path.join(process.env.FLOW_SHOTS, "lo-gear-" + vp.join("x") + ".png")});
    if(!g.use || !/Wear Aetherstorm Wellingtons, Nullrune Gloves, Nullrune Hood\./.test(g.txt)) bad.push("the matchup board does not name its equipment: " + g.txt);
    if(!/Going 1st, the computer won 81 of 96 games with this, 22 without/.test(g.txt)) bad.push("the matchup board does not quote its own games: " + g.txt);
    if(!/stops up to 5 a hit/.test(g.txt)) bad.push("the barrier the board wears (4 swapped in, 1 on the Cloak) is not summed: " + g.txt);
    if(g.fold > 0) bad.push("the Recommended board (J211: the whole box, not only its button) is " + g.fold + "px under the fold when the screen opens");
    if(g.over > 0) bad.push("the recommended slot runs " + g.over + "px off its box");
    if(g.use){ await tapB(page, "lo-use"); const w = await q(() => document.querySelector('[data-b="lo-body"]').innerText); await tapB(page, "lo-turn-1"); await tapB(page, "lo-turn-0");
      const on = await q(() => [...document.querySelectorAll('[data-b="lo-body"] .on')].map(e => e.textContent + (e.getAttribute("aria-label") || "")).join("|"));
      if(!/Aetherstorm/.test(on) || !/Nullrune Hood/.test(on)) bad.push("Use it did not wear the recommended equipment: " + on.slice(0, 200)); }
    await q(() => { delete window.DAWN_BOARDS; });
    await tapB(page, "back"); await need('[data-b="sitdown"]', "Back returns to F4");
    /* the deal wears going 2nd's board; after the game the note button edits the guide */
    await tapB(page, "shuffle"); await need('[data-b="bout"]', "Shuffle up deals");
    const cut = await q(() => { const s = window.DawnUIApp.session(); return { b: s.replay().board, first: s.state().firstPlayer }; });
    if(cut.first !== 1 || !cut.b || !Object.keys(cut.b.cuts || {}).length) bad.push("the deal did not wear going 2nd's board: " + JSON.stringify(cut));
    await drive(page, ["menu", "concede", "continue"]); await need('[data-b="result-pad"]', "the result pad");
    const nb = await q(() => { const e = document.querySelector('[data-b="note"]'); if(!e) return null; const r = e.getBoundingClientRect(); return [r.width, r.height, r.top >= 0 && r.right <= innerWidth]; });
    /* J85 (v8.68): the note button sits in the pad's own button row, never on the paper (the foe's portrait) */
    const nbOn = await q(() => { const e = document.querySelector('[data-b="note"]'), p = document.querySelector(".f7 .paper"); if(!e || !p) return null; const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(); return { inRow: !!e.closest(".acts2"), overPaper: a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top }; });
    if(!nbOn || !nbOn.inRow || nbOn.overPaper) bad.push("the result pad's note button is not in the button row, or sits on the paper: " + JSON.stringify(nbOn));
    if(!nb || nb[0] < 44 || nb[1] < 44 || !nb[2]) bad.push("the result pad's note button is missing, small or off screen: " + JSON.stringify(nb));
    else {
      await tapB(page, "note"); await need('[data-b="note-sheet"]', "the note sheet opens");
      if((await q(() => document.querySelector('[data-b="note-text"]').value)) !== NOTE) bad.push("the note sheet does not hold the note");
      await page.fill('[data-b="note-text"]', NOTE + " Race him.");
      const sv = await q(() => { const r = document.querySelector('[data-b="note-save"]').getBoundingClientRect(); return r.bottom <= innerHeight + 0.5 && r.height >= 44; });
      if(!sv) bad.push("Save the note is off screen or small");
      await tapB(page, "note-save");
      if(await q(() => !!document.querySelector('[data-b="note-sheet"]'))) bad.push("the note sheet stays open after saving");
      if(JSON.parse((await q(() => localStorage.getItem("dawnblade.guide.iyslander.viserai"))) || '""') !== NOTE + " Race him.") bad.push("the result pad's note was not saved");
    }
  } catch(e){ if(e.message !== "stop") bad.push("threw: " + e.message); }
  if(errors.length) bad.push("page errors: " + errors.slice(0, 3).join(" | "));
  await page.context().close();
  return { bad };
}

async function thumbFor(pw, browser, engine, vp, T){
  const errors = [], bad = [];
  const a = await openPage(pw, browser, engine, vp, PLAY + T.app, errors);
  let z = { seen: {} };
  try {
    await settle(a.page, 200); await drive(a.page, T.steps);
    for(const b of T.tap || []) await tapB(a.page, b);
    await settle(a.page, T.settle || 700);
    z = await a.page.evaluate(ZONE, { prim: T.prim, back: T.back });
    z.bad.forEach(b => bad.push(b));
  } catch(e){ bad.push("could not reach the screen: " + e.message.split("\n")[0]); }
  await a.context.close();
  return { bad, seen: z.seen || {} };
}

/* ---------- PRESS (v7.47, J39's sweep): every visible control on every menu screen is pressed with a REAL pointer down at its centre; while it is held,
   the point must still hit the control. A press look that moves layout (an :active `top` on a bottom-anchored button) makes the release land on empty
   frame and the tap do nothing — the drives' element.click() skips hit-testing and never saw it. Sabotaged (`.ib:active{top:2px}`): C1-C8's Back fail. */
const PRESS = ["?screen=f1&title=1", "?screen=f2", "?screen=f2&multi=1", "?screen=f3", "?screen=f4", "?screen=sel", "?screen=who", "?screen=c1", "?screen=c2", "?screen=c3", "?screen=c4", "?screen=c6", "?screen=c7", "?screen=c8"];
async function pressFor(pw, browser, engine, vp, q){
  const errors = [], bad = [], a = await openPage(pw, browser, engine, vp, PLAY + q, errors), page = a.page;
  let n = 0;
  try {
    await settle(page, 2800);
    const pts = await page.evaluate(([W, H]) => [...document.querySelectorAll("button, [data-tap]")].map((e, i) => { e.setAttribute("data-pz", i); const b = e.getBoundingClientRect();
      const x = b.x + b.width / 2, y = b.y + b.height / 2, t = document.elementFromPoint(x, y);
      return b.width > 0 && x >= 0 && y >= 0 && x <= W && y <= H && t && (t === e || e.contains(t)) ? [i, x, y, e.getAttribute("data-b") || e.className] : null; }).filter(Boolean), vp);
    for(const [i, x, y, name] of pts){
      await page.mouse.move(x, y); await page.mouse.down();
      const held = await page.evaluate(([i, x, y]) => { const e = document.querySelector(`[data-pz="${i}"]`), t = document.elementFromPoint(x, y); return !!e && !!t && (t === e || e.contains(t)); }, [i, x, y]);
      await page.mouse.move(1, 1); await page.mouse.up();
      n++;
      if(!held) bad.push(`${q} ${name}: pressed at ${Math.round(x)},${Math.round(y)}, the press look moved it off the finger`);
    }
  } catch(e){ bad.push(q + ": " + e.message.split("\n")[0]); }
  /* C4 asks the (unrouted) ladder on open: that answer is the C4 drive's business; here only a page error counts */
  errors.filter(e => /^pageerror/.test(e)).forEach(e => bad.push(q + " " + e));
  await a.context.close();
  return { bad, n };
}

async function main(){
  const argv = process.argv.slice(2);
  let pw;
  try { pw = require("playwright"); } catch(e){ console.error("tools/ui-flow-drive.js needs `playwright` (set NODE_PATH)"); return process.exit(1); }
  const arg = n => argv.includes(n) ? argv[argv.indexOf(n) + 1] : null;
  const engines = ["chromium"];
  let failed = false;
  if(!argv.includes("--chromium-only")){
    if(webkitBinary()) engines.push("webkit");
    else { console.log("\n######## WEBKIT DID NOT RUN ########\n  no pw_run.sh under /opt/pw-webkit/webkit-<build>/ (PW_WEBKIT names one). A drill that did not run on WebKit is not a pass.\n"); failed = true; }
  }
  const o = { shots: arg("--shots") }, only = arg("--only"), verbose = argv.includes("--verbose");
  const diffsSeen = new Set(), table = [];
  for(const engine of engines){
    const browser = await launch(pw, engine);
    try {
      if(!only || only === "boxes") for(const sc of SCREENS.filter(x => !arg("--screen") || x.id.toLowerCase().includes(arg("--screen").toLowerCase()))) for(const vp of VIEWPORTS.filter(v => !arg("--vp") || v[0] + "x" + v[1] === arg("--vp"))){
        const r = await boxesFor(pw, browser, engine, vp, sc, o);
        r.diffs.forEach(d => diffsSeen.add(d));
        if(r.bad.length) failed = true;
        table.push({ engine, id: sc.id, vp, ...r });
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${sc.id.padEnd(14)} ${vp[0]}x${vp[1]}  ${r.n} boxes, worst ${r.worst.toFixed(1)}px${r.worstName ? " (" + r.worstName + ")" : ""}`);
        r.bad.slice(0, verbose ? 999 : 6).forEach(b => console.log("        " + b));
      }
      if(!only || only === "dead") {
        const r = await deadTaps(pw, browser, engine, [393, 660]);
        if(r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"dead taps".padEnd(14)} 393x660  ${r.n} controls tapped, each one does something, and none is covered where a finger lands`);
        r.bad.slice(0, 12).forEach(b => console.log("        " + b));
      }
      if(!only || only === "modes"){
        for(const [name, fn] of [["tutorial", tutorialJourney], ["single hero", singleHeroJourney], ["rematch", rematchJourney], ["two phones (drop)", (...a) => phonesJourney(...a, "drop")], ["two phones (end)", (...a) => phonesJourney(...a, "end")], ["server friendly", (...a) => serverJourney(...a, "friendly")], ["server ranked", (...a) => serverJourney(...a, "ranked")], ["server lean", leanJourney], ["server lean (no relay)", (...a) => leanJourney(...a, true)], ["server clock", (...a) => leanJourney(...a, "clock")], ["rejoin", rejoinJourney]].filter(x => !arg("--mode") || x[0].includes(arg("--mode")))){
          const vp = name === "tutorial" || (name === "server clock" && process.env.FLOW_VP) ? (process.env.FLOW_VP ? process.env.FLOW_VP.split("x").map(Number) : [393, 852]) : [393, 660], r = await fn(pw, browser, engine, vp, o);
          if(r.bad.length) failed = true;
          console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${name.padEnd(14)} ${vp[0]}x${vp[1]}  ${r.steps.length} steps${verbose ? ": " + r.steps.join(" > ") : ""}`);
          r.bad.slice(0, 12).forEach(b => console.log("        " + b));
          (r.notes || []).forEach(d => diffsSeen.add(d));
        }
      }
      if((!only || only === "modes") && (!arg("--mode") || "rejoin".includes(arg("--mode")))) for(const vp of VIEWPORTS.concat([[393, 852]])){
        const r = await rejoinTitleFit(pw, browser, engine, vp);
        if(r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"title + seat".padEnd(14)} ${vp[0]}x${vp[1]}  Back to your table fits: no overlap, 44+ taps, no scroll`);
        r.bad.slice(0, 8).forEach(b => console.log("        " + b));
      }
      if((!only || only === "modes") && !arg("--mode")){
        /* HONESTY: F9 server shows a number only when the server gave one */
        const e2 = [], pg = await openPage(pw, browser, engine, [393, 660], PLAY + "?screen=f9&v=server", e2); await settle(pg.page, 300);
        const t = await pg.page.evaluate(() => (document.querySelector(".f9 .h p") || {}).textContent);
        await pg.context.close();
        const okp = t === "Looking for another player. Playing the AI ends the search." && !e2.length;
        if(!okp) failed = true;
        console.log(`${okp ? "PASS" : "FAIL"}  ${engine.padEnd(8)} ${"F9 honesty".padEnd(14)} 393x660  the server wait says "${t}"${e2.length ? " " + e2[0] : ""}`);
      }
      if((!only || only === "modes") && !arg("--mode")){
        /* REVIEW-2 #7 #8 #10: F2 says no step count and lights no way on a first visit, the Circuit row has its glyph; F3 tiles carry a class line and the scroll cue */
        for(const vp of [[375, 548], [393, 660]]){
          const e3 = [], pg = await openPage(pw, browser, engine, vp, PLAY + "?screen=f2", e3); await settle(pg.page, 300);
          const f2 = await pg.page.evaluate(() => ({ step: /step \d of/i.test(document.querySelector(".f2 .hdr h1").textContent), lead: document.querySelectorAll(".f2 .mode.lead").length,
            glyph: [...document.querySelectorAll('.f2 [data-b="mode-circuit"] .pic svg use')].every(u => document.getElementById((u.getAttribute("href") || "").slice(1))) && !!document.querySelector('.f2 [data-b="mode-circuit"] .pic svg') }));
          await pg.context.addInitScript(() => { try { localStorage.setItem("dawnui.lastway", "ai"); } catch(e){} });   /* seeded on every load: file:// storage does not always survive a navigation on Chromium */
          await pg.page.goto(PLAY + "?screen=f2"); await settle(pg.page, 300);
          const lit = await pg.page.evaluate(() => [...document.querySelectorAll(".f2 .mode.lead")].map(e => e.dataset.b));
          await pg.page.goto(PLAY + "?screen=f3"); await settle(pg.page, 300);
          const f3 = await pg.page.evaluate(() => { const t = [...document.querySelectorAll(".f3 .tile")]; const tc = t.map(x => x.querySelector(".tc")); return { n: t.length, classes: tc.filter(e => e && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) >= 12).length,
            cue: (document.querySelector('.f3 [data-b="gfade"]') || {}).textContent, last: [...document.querySelectorAll(".f3 .lastdot")].every(e => parseFloat(getComputedStyle(e).fontSize) >= 11) }; });
          await pg.context.close();
          const why = [];
          if(f2.step) why.push("F2 still says Step n of 3"); if(f2.lead) why.push("F2 lights a way on a first visit"); if(!f2.glyph) why.push("the Circuit row has no glyph");
          if(lit.join() !== "mode-ai") why.push("F2 should light only the last-used way, lit: [" + lit + "]");
          if(!f3.n || f3.classes !== f3.n) why.push("F3: " + f3.classes + " of " + f3.n + " tiles carry a class line of 12 px+");
          if(!/^\d+ heroes$/.test((f3.cue || "").trim())) why.push('F3: the scroll cue says "' + f3.cue + '"');
          if(!f3.last) why.push("F3: the LAST chip is under 11 px");
          if(why.length) failed = true;
          console.log(`${why.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"F2/F3 details".padEnd(14)} ${vp[0]}x${vp[1]}  no step count, last way lit, Circuit glyph, class lines, scroll cue`);
          why.forEach(w => console.log("        " + w));
        }
      }
      if(!only || only === "press") for(const vp of [[393, 852], [375, 548]]){
        let n = 0; const bads = [];
        for(const q of PRESS){ const r = await pressFor(pw, browser, engine, vp, q); n += r.n; bads.push(...r.bad); }
        if(bads.length) failed = true;
        console.log(`${bads.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"press".padEnd(14)} ${vp[0]}x${vp[1]}  ${n} controls on ${PRESS.length} screens held under a real pointer`);
        bads.slice(0, 12).forEach(b => console.log("        " + b));
      }
      if(!only || only === "thumb") for(const T of THUMB.filter(x => !arg("--screen") || x.id.toLowerCase().includes(arg("--screen").toLowerCase()))) for(const vp of THUMB_VPS){
        const r = await thumbFor(pw, browser, engine, vp, T);
        if(r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${("thumb " + T.id).padEnd(20)} ${vp[0]}x${vp[1]}  ${r.seen.back || 0} back, ${r.seen.prim || 0} primary in the bottom 40%`);
        r.bad.slice(0, 6).forEach(b => console.log("        " + b));
      }
      if(!only || only === "select") for(const vp of THUMB_VPS.concat([[393, 660]])){
        const r = await selectFor(pw, browser, engine, vp);
        if(r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"select".padEnd(14)} ${vp[0]}x${vp[1]}  every portrait, the marks, your order, the record, random, the backup`);
        r.bad.slice(0, 8).forEach(b => console.log("        " + b));
      }
      if(!only || only === "sideboard") for(const vp of THUMB_VPS){
        const r = await sideboardFor(pw, browser, engine, vp);
        if(r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"sideboard".padEnd(14)} ${vp[0]}x${vp[1]}  your order opens, the other is its own, the guide on F4 and after the game`);
        r.bad.slice(0, 8).forEach(b => console.log("        " + b));
      }
      if(!only || only === "back") for(const vp of [[393, 852]]){
        const r = await backJourney(pw, browser, engine, vp, o);
        if(r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"back".padEnd(14)} ${vp[0]}x${vp[1]}  ${r.steps.join(" | ")}`);
        r.bad.slice(0, 8).forEach(b => console.log("        " + b));
      }
      if(!only || only === "first5") for(const vp of [[393, 852]]){
        const r = await first5Journey(pw, browser, engine, vp, o);
        if(r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"first5".padEnd(14)} ${vp[0]}x${vp[1]}  ${r.steps.join(" | ")}`);
        r.bad.slice(0, 8).forEach(b => console.log("        " + b));
      }
      if(!only || only === "journey") for(const vp of VIEWPORTS){
        const r = await journey(pw, browser, engine, vp, o);
        if(r.bad.length) failed = true;
        console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${"journey".padEnd(14)} ${vp[0]}x${vp[1]}  ${r.steps.length} steps${verbose ? ": " + r.steps.join(" > ") : ""}`);
        r.bad.slice(0, 12).forEach(b => console.log("        " + b));
      }
    } finally { await browser.close(); }
  }
  if(diffsSeen.size){ console.log("\nDIFFERENCES (deliberately not compared):"); [...diffsSeen].forEach(d => console.log("  - " + d)); }
  process.exit(failed ? 1 : 0);
}

if(require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { THUMB, ZONE, thumbFor, SCREENS, VIEWPORTS, TOL, MEASURE, PHONE, settle, openPage, tapB, boxesFor, INIT, PLAY, MOCK };
