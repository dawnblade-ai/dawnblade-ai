/* THE CACHE (S2, v8.56): sw.js precaches what play.html names, keyed by APP_VER, and boot.js registers it on https only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const sw = require("../sw.js");
const boot = require("../ui/boot.js");
const html = fs.readFileSync(path.join(ROOT, "play.html"), "utf8");

test("every play.html script and stylesheet is in the precache, in order", () => {
  const want = [];
  for(const m of html.matchAll(/<script src="([^"]+)"/g)) want.push(m[1]);
  const pre = sw.assetsOf(html);
  assert.ok(want.length > 40, "the scan found play.html's scripts");
  for(const s of want) assert.ok(pre.includes(s), s + " is not precached");
  const order = pre.filter(s => want.includes(s));
  assert.deepEqual(order, want, "the precache keeps the page's script order");
  for(const m of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) assert.ok(pre.includes(m[1]), m[1] + " is not precached");
});

test("a preconnect is not a file; every local file the precache names exists", () => {
  const pre = sw.assetsOf(html);
  assert.ok(!pre.some(s => /^https:\/\/fonts\.(googleapis|gstatic)\.com\/?$/.test(s)), "a preconnect host was precached");
  const local = pre.filter(s => !/^https?:/.test(s));
  assert.deepEqual(local.filter(s => !fs.existsSync(path.join(ROOT, s))), []);
});

test("S3: the files play.html loads on demand (rel=dawn-later: the multiplayer modules, the AI worker) are precached too", () => {
  const later = [...html.matchAll(/<link rel="dawn-later" data-group="[a-z]+" href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(later.includes("min/engine/net.js") && later.includes("min/ui/worker/ai.js"), "the scan found the later files");
  const pre = sw.assetsOf(html);
  for(const s of later) assert.ok(pre.includes(s), s + " is not precached");
});

test("the font files a Google Fonts stylesheet names are read for the precache", () => {
  const css = "@font-face{src:url(https://fonts.gstatic.com/s/caveat/v18/a.woff2) format('woff2')}\n@font-face{src:url('https://fonts.gstatic.com/s/x/b.woff2')}" +
    "@font-face{src:url(https://fonts.gstatic.com/s/caveat/v18/a.woff2)}@font-face{src:url(https://evil.example/c.woff2)}";
  assert.deepEqual(sw.fontsOf(css), ["https://fonts.gstatic.com/s/caveat/v18/a.woff2", "https://fonts.gstatic.com/s/x/b.woff2"]);
});
test("only the alphabet the game is written in is kept for offline play", () => {
  const face = (f, r) => "/* x */\n@font-face {\n  font-family: 'Noto Serif';\n  src: url(https://fonts.gstatic.com/s/notoserif/v33/" + f + ".woff2) format('woff2');\n  unicode-range: " + r + ";\n}\n";
  const css = face("cyr", "U+0301, U+0400-045F, U+0490-0491") + face("ext", "U+0100-02BA, U+1E00-1E9F") + face("lat", "U+0000-00FF, U+0131, U+2000-206F");
  assert.deepEqual(sw.fontsOf(css), ["https://fonts.gstatic.com/s/notoserif/v33/lat.woff2"]);
});

test("the cache is keyed by APP_VER (stamped from data/site.js)", () => {
  const ver = /window\.APP_VER = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "data", "site.js"), "utf8"))[1];
  assert.equal(sw.VER, ver);
  assert.equal(sw.CACHE, "dawnblade-" + ver);
});

test("only same-origin files and the exact-version CDNs are cached; the referee and card images are not", () => {
  const o = "https://dawnblade-ai.github.io";
  const ok = u => sw.cacheable(new URL(u), o);
  assert.ok(ok(o + "/dawnblade-ai/engine/judge.js"));
  assert.ok(ok("https://cdn.jsdelivr.net/npm/htm@3.1.1/preact/standalone.umd.js"));
  assert.ok(ok("https://fonts.gstatic.com/s/caveat/v18/x.woff2"));
  assert.ok(!ok("https://fokcpzplomjsraquaaid.supabase.co/functions/v1/table"));
  assert.ok(!ok("https://legendstory-production-s3-public.s3.amazonaws.com/media/cards/normal/x.png"));
});

test("boot registers the worker on https only (file:// never; local http only with ?sw=1)", () => {
  assert.equal(boot.swWanted({protocol: "https:", hostname: "dawnblade-ai.github.io", search: ""}), true);
  assert.equal(boot.swWanted({protocol: "file:", hostname: "", search: "?sw=1"}), false);
  assert.equal(boot.swWanted({protocol: "http:", hostname: "localhost", search: ""}), false);
  assert.equal(boot.swWanted({protocol: "http:", hostname: "localhost", search: "?hero=kayo&sw=1"}), true);
  assert.equal(boot.swWanted({protocol: "http:", hostname: "example.com", search: "?sw=1"}), false);
});

test("the classic board never registers the worker", () => {
  assert.ok(!/serviceWorker|sw\.js/.test(fs.readFileSync(path.join(ROOT, "index.html"), "utf8")));
});

test("V7: an install asks the server about every file but never downloads one it already holds, and it waits for the page", () => {
  const src = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.equal((src.match(/cache: "no-cache"/g) || []).length, 2, "the page and its files are revalidated (a 304 has no body)");
  assert.ok(!/cache: "(reload|force-cache|default)"/.test(src), "reload downloads the game twice on a first visit; default can keep old bytes");
  const b = fs.readFileSync(path.join(ROOT, "ui/boot.js"), "utf8");
  assert.match(b, /addEventListener\("load", \(\) => register\(/);
});
