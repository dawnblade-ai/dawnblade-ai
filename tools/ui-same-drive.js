#!/usr/bin/env node
/* tools/ui-same-drive.js — THE SAME GAME IN EVERY BROWSER (v9.90; the quick half is test/samegame.test.js, which says what this protects and what once broke it).
   The real page is opened in Chromium (English) and WebKit (Czech), plays the same seeds with nobody at the table, and every position of every game must be the same.
     node tools/ui-same-drive.js [--seeds 1] [--only chromium:en-US,webkit:cs-CZ,old] [--part 0/3]      exit 1 on any difference
   AN OLD IPHONE. Where OLD_WEBKIT names a folder with WPEWebDriver and MiniBrowser in it, Safari 16.0's own engine plays them too, and is walked from the title to a table (it speaks WebDriver; today's
   Playwright cannot drive it). Fetch it once, outside the repo: https://cdn.playwright.dev/builds/webkit/1724/webkit-ubuntu-22.04.zip (`unzip`: it holds links),
   OLD_WEBKIT = its minibrowser-wpe folder; what `ldd` misses there comes from Ubuntu 22.04's packages (libicu70, libpcre3, libvpx7, libsoup-2.4-1) into sys/lib.
   DEPS as tools/page.js. */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), cp = require("child_process"), D = require("./ui-drive.js"), { makeAnswer, depsDir } = require("./page.js"), ROOT = path.join(__dirname, "..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; }, OLD = process.env.OLD_WEBKIT, SEEDS = +arg("--seeds", 1), [PI, PN] = arg("--part", "0/1").split("/").map(Number);
const WHO = arg("--only") ? arg("--only").split(",") : ["chromium:en-US", "webkit:cs-CZ"].concat(OLD ? ["old"] : []), bad = [];
const T = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", webp: "image/webp", json: "application/json", webmanifest: "application/json" };
const FAR = /https:\/\/(fonts\.gstatic\.com|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|legendstory-production-s3-public\.s3\.amazonaws\.com)\//g, NEAR = s => String(s).replace(FAR, "/x/$1/");
const EARS = '<script>window.__errs=[];addEventListener("error",function(e){__errs.push((e.message||(e.target&&(e.target.src||e.target.href)))+" "+(e.filename||"").split("/").pop()+":"+(e.lineno||0))},true);addEventListener("unhandledrejection",function(e){__errs.push("rejected: "+(e.reason&&e.reason.message||e.reason))});</script>';

/* the page over http, what it asks of other hosts answered from the offline copies under /x/: an old browser has no route to intercept */
function site(){ const answer = makeAnswer(depsDir()); return new Promise(res => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url);
  if(u.startsWith("/x/")){ const a = answer("https://" + u.slice(3), /\.(png|webp|jpg)/.test(u) ? "image" : ""); r.writeHead(a.status || 200, { "content-type": a.contentType || "text/plain", "access-control-allow-origin": "*" }); return r.end(/css|javascript/.test(a.contentType || "") ? NEAR(a.body) : a.body); }
  const f = path.join(ROOT, u.split("?")[0]), t = T[f.split(".").pop()] || "application/octet-stream"; if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if(/html|javascript/.test(t)) b = NEAR(b); if(/play\.html$/.test(f)) b = b.replace(/<head>/, "<head>" + EARS); r.writeHead(200, { "content-type": t }); r.end(b); }).listen(0, "127.0.0.1", () => res(s)); }); }

/* a page that answers `run(fn, ...args)`: today's engines by Playwright, the old one by its own driver */
async function today(eng, locale){ const b = await D.launch(require("playwright"), eng), p = await (await b.newContext({ locale })).newPage();
  return { go: u => p.goto(u), run: (f, ...a) => p.evaluate(([f, a]) => (0, eval)("(" + f + ")")(...a), [String(f), a]), close: () => b.close() }; }
async function old(){ const port = await new Promise(r => { const s = require("net").createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); }), drv = cp.spawn(OLD + "/WPEWebDriver", ["--port=" + port, "--host=127.0.0.1"], { stdio: "ignore" });
  const q = async (m, p, b) => { const j = await (await fetch("http://127.0.0.1:" + port + p, { method: m, headers: { "content-type": "application/json" }, body: b ? JSON.stringify(b) : undefined })).json(); if(j.value && j.value.error) throw new Error(JSON.stringify(j.value).slice(0, 400)); return j.value; };
  let s; for(let i = 0; !s; i++) try { s = await q("POST", "/session", { capabilities: { alwaysMatch: { "wpe:browserOptions": { binary: OLD + "/MiniBrowser", args: ["--headless", "--automation"] } } } }); } catch(e){ if(i > 40){ drv.kill(); throw e; } await new Promise(r => setTimeout(r, 250)); }
  const S = "/session/" + s.sessionId; return { go: url => q("POST", S + "/url", { url }), run: (f, ...args) => q("POST", S + "/execute/sync", { script: "return (" + f + ").apply(null,arguments)", args }), close: async () => { await q("DELETE", S).catch(() => {}); drv.kill(); } }; }
const until = async (X, f, what, ...a) => { for(const end = Date.now() + 25000;;){ if(await X.run(f, ...a)) return; if(Date.now() > end) throw new Error("never: " + what + " (" + JSON.stringify(await X.run(() => window.__errs)) + ")"); await new Promise(r => setTimeout(r, 100)); } };

/* one game with nobody at the table, in the page: every move and every position into one number. In every third game a fifth of the moves are drawn from the legal ones by chance */
const GAME = (a, b, seed, eps) => { const W = window; let g = W.DawnUISession.deal({ hero: a, foe: b, seed, first: 0, wear: 2 }, W).state, n = 0, h = 5381, r = W.DawnRNG.make(seed + "walk"), m = true; const mix = s => { for(let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; }; mix(W.DawnWire.hash(g));
  for(let i = 0; m && i < (eps ? 120 : 4000) && !g.over; i++){ m = false; for(const s of [0, 1]){ let act = null; const x = W.DawnRNG.next(r); r = x.rng; if(eps && x.v < eps){ const ms = W.DawnJudge.moves(g, s); if(ms.length){ const y = W.DawnRNG.next(r); r = y.rng; act = ms[Math.floor(y.v * ms.length)]; } }
    act = act || W.DawnSparring.act(g, s); const o = act && W.DawnJudge.reduce(g, act, s); if(!o || o.error) continue; g = o.state; n++; m = true; mix(JSON.stringify(act) + W.DawnWire.hash(g)); } }
  return a + " against " + b + ", " + seed + ": " + n + " moves, " + (g.over ? "played out" : "stopped") + ", " + h.toString(16); };

(async () => {
  const web = await site(), base = "http://127.0.0.1:" + web.address().port + "/play.html", told = {};
  await Promise.all(WHO.map(async w => { let X; try { const [eng, lang] = w.split(":"); X = eng === "old" ? await old() : await today(eng, lang);
    await X.go(base + "?story=0"); await until(X, () => !!(window.DawnUISession && window.DawnSparring && window.DAWN_POOL && window.DawnWire && document.querySelector('[data-b="play"]')), "the title");
    const keys = await X.run(() => window.HEROES.map(h => h.k)), out = told[w] = []; let i = 0;
    for(let s = 1; s <= SEEDS; s++) for(let x = 0; x < keys.length; x++) if(i++ % PN === PI) out.push(await X.run(GAME, keys[x], keys[(x + s * 5 + 3) % keys.length], "same" + s, (s + x) % 3 ? 0 : .2));
    if(eng === "old"){ await X.run(() => { document.querySelector('[data-b="play"]').click(); return 1; }); await until(X, () => !!document.querySelector('[data-b="select"]'), "the heroes"); await X.go(base + "?hero=viserai&foe=kayo&seed=7&first=0&pace=0"); await until(X, () => document.querySelectorAll('.hand .hc,[data-b^="hand"]').length > 0, "a hand at the table"); }
    const e = await X.run(() => window.__errs); if(e.length) bad.push(w + ": " + e.slice(0, 3).join(" / ")); } catch(e){ bad.push(w + ": " + String(e.message || e).split("\n")[0]); } finally { if(X) await X.close(); } }));
  const first = told[WHO[0]] || []; for(const w of WHO.slice(1)) first.forEach((g, i) => { if((told[w] || [])[i] !== g) bad.push(w + " plays another game: " + (told[w] || [])[i] + " | " + WHO[0] + ": " + g); });
  web.close(); bad.slice(0, 20).forEach(b => console.log("FAIL  " + b)); console.log((bad.length ? "FAIL" : "PASS") + "  the same game in " + WHO.join(", ") + "  " + first.length + " games" + (OLD || arg("--only") ? "" : " (no old iPhone here: OLD_WEBKIT)")); process.exit(bad.length || !first.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
