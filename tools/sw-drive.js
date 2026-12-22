#!/usr/bin/env node
/* tools/sw-drive.js — THE CACHE's drive (S2, v8.56). Serves the repo on a local http server (play.html?sw=1, the one
   non-https place ui/boot.js registers sw.js) and asserts, in Chromium:
     1. the first visit installs the worker and fills dawnblade-<APP_VER>;
     2. a later load asks the local server for sw.js only (the update check) and the CDNs for nothing
        (card images are the browser's own cache's, by design);
     3. a new VER (served in place of the file's) installs, takes over and drops the old cache;
     4. offline, the page still mounts;
     5. Chromium reads app.webmanifest and finds nothing that stops an install (its icons fetched and measured).
   Exit 1 on any failure.   NODE_PATH=/opt/node22/lib/node_modules node tools/sw-drive.js */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..");
let hits = [], verOverride = null;
const TYPES = {".js":"text/javascript",".css":"text/css",".html":"text/html",".png":"image/png",".svg":"image/svg+xml",".json":"application/json",".webmanifest":"application/manifest+json"};
const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split("?")[0]); hits.push(p);
  const f = path.join(ROOT, p === "/" ? "play.html" : p);
  if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  let body = fs.readFileSync(f);
  if(p === "/sw.js" && verOverride) body = Buffer.from(body.toString().replace(/const VER = "[^"]*";/, `const VER = "${verOverride}";`));
  r.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); r.end(body);
});
(async () => {
  await new Promise(ok => srv.listen(0, "127.0.0.1", ok));
  const URL0 = `http://localhost:${srv.address().port}/play.html?sw=1`;
  const browser = await chromium.launch({proxy: process.env.HTTPS_PROXY ? {server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1"} : undefined});
  const ctx = await browser.newContext({viewport: {width: 393, height: 852}, ignoreHTTPSErrors: true});
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", e => errs.push(String(e)));
  const net = []; ctx.on("requestfinished", async rq => { if(/^http:\/\/localhost/.test(rq.url())) return; const r = await rq.response(); if(r && r.fromServiceWorker()) return; net.push((rq.serviceWorker() ? "SW " : "PAGE ") + rq.url().slice(0, 90)); });
  const mounted = () => page.waitForFunction(() => document.querySelector("#app") && document.querySelector("#app").children.length > 0, null, {timeout: 30000});
  const out = {};
  await page.goto(URL0); await mounted();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout: 30000});
  out.first = {local: hits.length, cdn: net.length, caches: await page.evaluate(() => caches.keys())};
  const cdp = await ctx.newCDPSession(page), am = await cdp.send("Page.getAppManifest"), ie = await cdp.send("Page.getInstallabilityErrors");
  out.app = {url: (am.url || "").split("/").pop(), errors: am.errors, install: (ie.installabilityErrors || []).map(e => e.errorId).filter(e => e !== "in-incognito")};   /* a drive's context is always incognito */
  // let first-visit runtime fills (fonts) settle, then a second load to warm, then the measured one
  await page.reload(); await mounted(); await page.waitForTimeout(1500);
  hits = []; net.length = 0;
  await page.reload(); await mounted(); await page.waitForTimeout(1500);
  out.second = {local: hits.slice(), cdn: net.slice()};
  // a new version
  verOverride = "9.99"; hits = [];
  await page.reload(); await mounted();
  for(let i = 0; i < 60; i++){   /* a plain poll: waitForFunction on a promise returned at once here, and the check measured too early */
    const k = await page.evaluate(() => caches.keys()).catch(() => []);
    if(k.length === 1 && k[0] === "dawnblade-9.99") break;
    await page.waitForTimeout(1000);
  }
  out.newver = {caches: await page.evaluate(() => caches.keys()), localHits: hits.length, reg: await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); const st = w => w && (w.state + " " + w.scriptURL.slice(-6)); return [st(r.active), st(r.waiting), st(r.installing)]; }), entries: await page.evaluate(async () => (await (await caches.open("dawnblade-9.99")).keys()).length)};
  // offline
  await ctx.setOffline(true); hits = [];
  await page.reload(); await mounted(); await page.waitForTimeout(800);
  out.offline = {mounted: true, app: await page.evaluate(() => typeof DawnUIApp), text: (await page.evaluate(() => document.body.innerText)).slice(0, 80).replace(/\n/g," | ")};
  await ctx.setOffline(false);
  out.errors = errs;
  console.log(JSON.stringify(out, null, 1));
  const ver = require("../sw.js").VER, fails = [];
  if(String(out.first.caches) !== "dawnblade-" + ver) fails.push("first visit: caches " + out.first.caches);
  if(out.second.local.some(p => p !== "/sw.js")) fails.push("second load asked the server for " + out.second.local.filter(p => p !== "/sw.js"));
  if(out.second.cdn.some(u => !/legendstory/.test(u))) fails.push("second load asked a CDN for " + out.second.cdn.filter(u => !/legendstory/.test(u)));
  if(String(out.newver.caches) !== "dawnblade-9.99") fails.push("a new VER left caches " + out.newver.caches);
  if(out.app.url !== "app.webmanifest" || out.app.errors.length || out.app.install.length) fails.push("the install manifest: " + JSON.stringify(out.app));
  if(out.offline.app !== "object") fails.push("offline: the page did not mount");
  if(out.errors.length) fails.push("page errors: " + out.errors.join(" | "));
  console.log(fails.length ? "SW-DRIVE FAIL\n  " + fails.join("\n  ") : "SW-DRIVE PASS (second load: " + out.second.local.length + " sw.js check(s), 0 CDN; offline mounts; a new VER drops the old cache)");
  await browser.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error("DRIVE FAIL", e.message); process.exit(1); });
