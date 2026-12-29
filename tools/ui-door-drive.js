#!/usr/bin/env node
/* tools/ui-door-drive.js — THE OLD ADDRESS (R5a, v9.66): index.html was the classic board and is a small page now, that sends every visit to play.html.
   Every link this project ever handed out is opened on a phone, over http (as Pages serves it, `/` too) and from a file:
     1. it lands on play.html with its query and its hash whole: nothing is sent back, and the back button never meets the old address
     2. the game is there: the title, the table of a dealt link, the friend's screen of a ?join= link, the page of a sent game
     3. with JavaScript off there is a link, big enough to tap, and it works
   That two phones still MEET through an old link is tools/ui-link-drive.js: its friend opens the old address.
     NODE_PATH=/opt/node22/lib/node_modules PAGE_DEPS=<deps> node tools/ui-door-drive.js [--engine chromium|webkit]     exit 1 on any failure */
"use strict";
const pw = require("playwright"), D = require("./ui-drive.js"), fs = require("fs"), path = require("path"), http = require("http"), { pathToFileURL } = require("url");
const at = process.argv.indexOf("--engine"), engine = at > 0 ? process.argv[at + 1] : "chromium", ROOT = path.join(__dirname, ".."), VP = [393, 852], bad = [];
let good = 0; const ok = (c, m, more) => { if(c) good++; else bad.push(m + (more ? " (" + more + ")" : "")); };
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", webp: "image/webp", webmanifest: "application/json" };
const site = () => new Promise(res => { const s = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if(f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if(!f.startsWith(ROOT) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[f.split(".").pop()] || "application/octet-stream" }); r.end(fs.readFileSync(f)); }).listen(0, "127.0.0.1", () => res(s)); });
const KEY = "0123456789abcdef".repeat(2), TITLE = '[data-b="title"], [data-b="story"]', TABLE = '[data-b="hub-left"], .hand';
/* [the query and hash, what must be on the screen]. Nobody keeps that table and nothing is in that game: each screen says so, and it is that screen */
const LINKS = [["", TITLE], ["?ui=classic", TITLE], ["?ui=crescendo", TITLE], ["?title=0", TITLE], ["?talk=1", TITLE], ["?drill=1", TITLE], ["?fbclid=IwAR0x&utm_source=reddit", TITLE],
  ["?hero=fai&foe=kano&seed=7&pace=0", TABLE], ["?join=K7QM#k=" + KEY, '[data-b="waiting"]'], ["#g=notagame", '[data-b="shared"]']];

async function one(browser, base, tail, want){
  const name = (base.startsWith("file") ? "file " : base.endsWith("/") ? "/ " : "http ") + (tail.replace(KEY, "KEY") || "(plain)"), errors = [], a = await D.openPage(pw, browser, engine, VP, "about:blank", errors, false, "window.DAWN_CHANNEL = 0;"), p = a.page;
  const seen = []; p.on("framenavigated", f => { if(f === p.mainFrame()) seen.push(f.url()); });
  await a.context.route(u => u.hostname === "127.0.0.1", r => r.continue());
  try {
    await p.goto(base + tail, { waitUntil: "commit" }).catch(() => {});                        /* the page leaves while it loads: Playwright may call that an interrupted visit */
    await p.waitForURL(u => /\/play\.html$/.test(u.pathname), { timeout: 15000 });
    const first = seen.find(u => /\/play\.html/.test(u)) || p.url(); ok(first.endsWith("/play.html" + tail), name + ": lands with its query and hash whole", first.replace(KEY, "KEY"));
    await p.waitForSelector(want, { timeout: 12000 }); ok(true, name); await p.waitForTimeout(400);
    ok(seen.slice(seen.indexOf(first)).every(u => /\/play\.html/.test(u)), name + ": and stays", seen.map(u => u.replace(KEY, "KEY")).join(" -> ")); const said = errors.filter(e => !/join=/.test(tail) || !/0\.peerjs\.com|status of 404/.test(e)); ok(!said.length, name + ": no error", said.join(" | "));   /* a join asks a rendezvous this drive has not got */
    /* a table, a wait and a sent game put a step of their own under themselves (the back button asks first), so this is asked of the title */
    if(want === TITLE) ok(await p.evaluate(() => history.length) <= 2, name + ": no step of the old address stays behind", String(await p.evaluate(() => history.length)));
  } catch(e){ ok(false, name + ": " + String(e.message).split("\n")[0], p.url().replace(KEY, "KEY") + " " + await p.evaluate(() => [...document.querySelectorAll("[data-b]")].slice(0, 14).map(x => x.dataset.b).join(",")).catch(() => "")); }
  await a.context.close();
}
(async () => {
  const s = await site(), b = await D.launch(pw, engine), at = "http://127.0.0.1:" + s.address().port + "/", jobs = [];
  LINKS.forEach(l => { jobs.push([at, l]); if(!/join=/.test(l[0])) jobs.push([pathToFileURL(path.join(ROOT, "index.html")).href, l]); }); jobs.push([at + "index.html", LINKS[0]], [at + "index.html", LINKS[8]]);
  await Promise.all([0, 1, 2, 3].map(async () => { let j; while((j = jobs.shift())) await one(b, j[0], ...j[1]); }));
  const c = await b.newContext({ viewport: { width: VP[0], height: VP[1] }, javaScriptEnabled: false }), p = await c.newPage(); await p.goto(at);
  const r = await p.locator("a").boundingBox(); ok(r && r.height >= 44 && r.width >= 44, "with no script: a link to tap", JSON.stringify(r)); await p.locator("a").click(); await p.waitForURL(/play\.html$/); ok(/JavaScript/.test(await p.locator("noscript").first().innerText().catch(() => "JavaScript")), "and it leads to the game's own word about it");
  await b.close(); s.close(); bad.forEach(x => console.log("BAD   " + x)); console.log("door " + engine + ": " + good + " good, " + bad.length + " bad"); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
