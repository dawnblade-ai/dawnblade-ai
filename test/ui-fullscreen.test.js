/* ============================================================
   ui-fullscreen.test.js — THE WHOLE SCREEN (ui/fullscreen.js, app.webmanifest; user, 2026-12-22: "is full screen mode possible?")

   Properties: a device is offered the road it really has, and nothing when there is none or nothing left to do; the player's choice comes
   back on the first tap of a later visit; the player leaving ends it, the page leaving does not; and a refusal is never an error. The
   real browsers are held by tools/ui-drive.js --only full (Chromium's switch, WebKit's steps) and tools/sw-drive.js (the install).
   ============================================================ */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const make = new Function("self", "module", read("ui/fullscreen.js") + "\nreturn self.DawnUIFull;");

const IPHONE = {userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X)", platform: "iPhone", maxTouchPoints: 5};
const IPAD = {userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", platform: "MacIntel", maxTouchPoints: 5};
const MAC = {...IPAD, maxTouchPoints: 0}, ANDROID = {userAgent: "Mozilla/5.0 (Linux; Android 16)", platform: "Linux armv8l", maxTouchPoints: 5};

/* a device: what it is, whether its browser has the API, what display mode it opened in, whether it says no */
function device(o){
  const on = {}, box = new Map(Object.entries(o.stored || {})), log = [], add = (n, f) => (on[n] = on[n] || []).push(f);
  const doc = {visibilityState: "visible", fullscreenElement: null, addEventListener: add, querySelector: () => null, documentElement: {}};
  const fire = (n, e) => (on[n] || []).forEach(f => f(e || {}));
  if(o.api){ doc.fullscreenEnabled = true;
    doc.documentElement.requestFullscreen = () => { log.push("enter"); if(o.refuse) return Promise.reject(new Error("no gesture")); doc.fullscreenElement = doc.documentElement; fire("fullscreenchange"); return Promise.resolve(); };
    doc.exitFullscreen = () => { log.push("leave"); doc.fullscreenElement = null; fire("fullscreenchange"); return Promise.resolve(); }; }
  const root = {document: doc, navigator: o.nav, location: {protocol: "file:"}, addEventListener: add, screen: {width: 393, height: 852, orientation: {lock: d => { log.push("lock " + d); return Promise.reject(new Error("unsupported")); }}},
    localStorage: {getItem: k => box.has(k) ? box.get(k) : null, setItem: (k, v) => box.set(k, String(v))},
    matchMedia: q => ({matches: (o.media || []).some(m => q.includes(m))})};
  root.document = doc;
  const U = make(root, undefined); U.start();
  return {U, fire, log, box, doc, tick: () => new Promise(r => setImmediate(r)), kept: () => box.get(U.KEY)};
}

test("each device is offered the road it has", () => {
  const at = o => device(o).U.state();
  assert.equal(at({nav: ANDROID, api: true}), "off"); assert.equal(at({nav: MAC, api: true}), "off", "a desktop has the switch");
  assert.equal(at({nav: IPHONE}), "steps");
  assert.equal(at({nav: IPAD, api: true}), "steps", "an iPad's own full screen ends on a swipe down, so it gets the steps though it has the API");
  assert.equal(at({nav: {...IPHONE, standalone: true}}), "app"); assert.equal(at({nav: IPHONE, media: ["display-mode: standalone"]}), "app");
  assert.equal(at({nav: ANDROID, api: true, media: ["display-mode: fullscreen"]}), "app", "opened from its icon");
  assert.equal(at({nav: ANDROID, api: true, media: ["display-mode: standalone"]}), "off", "a window without tabs can still be made whole");
  assert.equal(at({nav: ANDROID}), "none", "a built-in browser without the API is offered nothing it cannot do");
});

test("the switch goes on and off, holds a phone upright, and is kept", async () => {
  const d = device({nav: ANDROID, api: true, media: ["pointer: coarse"]}), told = []; d.U.onChange(s => told.push(s));
  assert.equal(await d.U.toggle(), true); assert.equal(d.U.state(), "on"); assert.equal(d.kept(), "1"); assert.deepEqual(d.log, ["enter", "lock portrait"]);
  await d.U.toggle(); assert.equal(d.U.state(), "off"); assert.equal(d.kept(), "0"); assert.deepEqual(told, ["on", "off"]);
  const m = device({nav: MAC, api: true}); await m.U.toggle(); assert.deepEqual(m.log, ["enter"], "a desktop's screen is not turned");
});

test("a kept choice comes back on the first tap of the next visit, and only a kept one", async () => {
  const d = device({nav: ANDROID, api: true, stored: {"dawnui.full": "1"}});
  assert.equal(d.U.state(), "off", "a page may not go full screen by itself"); d.fire("click"); await d.tick(); assert.equal(d.U.state(), "on");
  d.fire("click"); await d.tick(); assert.deepEqual(d.log, ["enter"], "the next taps ask nothing");
  for(const stored of [{}, {"dawnui.full": "0"}]){ const n = device({nav: ANDROID, api: true, stored}); n.fire("click"); await n.tick(); assert.deepEqual(n.log, []); }
  const i = device({nav: IPAD, api: true, stored: {"dawnui.full": "1"}}); i.fire("click"); await i.tick(); assert.deepEqual(i.log, [], "never an iPad's own full screen");
});

test("the player leaving ends it; the page leaving or hiding does not", async () => {
  const gone = async f => { const d = device({nav: ANDROID, api: true}); await d.U.toggle(); f(d); d.doc.fullscreenElement = null; d.fire("fullscreenchange"); return d.kept(); };
  assert.equal(await gone(() => {}), "0", "Escape, or Android's back");
  assert.equal(await gone(d => d.fire("pagehide")), "1", "a reload"); assert.equal(await gone(d => { d.doc.visibilityState = "hidden"; }), "1", "another app came forward");
});

test("a refusal is a quiet no", async () => {
  const d = device({nav: ANDROID, api: true, refuse: true}); assert.equal(await d.U.toggle(), false); assert.equal(d.U.state(), "off"); assert.equal(d.kept(), undefined);
  const n = device({nav: ANDROID}); assert.equal(await n.U.enter(), false);
});

test("Android's install offer is held off the table and given back once, on a touch device only", async () => {
  let stopped = 0, asked = 0; const ev = {preventDefault: () => stopped++, prompt: () => { asked++; return Promise.resolve(); }};
  const d = device({nav: ANDROID, api: true, media: ["pointer: coarse"]}); assert.equal(d.U.installable(), false);
  d.fire("beforeinstallprompt", ev); assert.equal(stopped, 1, "Chrome's own bar would cover the buttons"); assert.equal(d.U.installable(), true);
  assert.equal(await d.U.install(), true); assert.equal(asked, 1); assert.equal(d.U.installable(), false); assert.equal(await d.U.install(), false);
  const m = device({nav: MAC, api: true}); m.fire("beforeinstallprompt", ev); assert.equal(m.U.installable(), false);
});

/* ---------------- the icon's road: what an install reads ---------------- */
const html = read("play.html"), man = JSON.parse(read("app.webmanifest"));
test("play.html opens without browser bars from a Home Screen icon, and names the manifest where file:// does not read it", () => {
  for(const n of ["apple-mobile-web-app-capable", "mobile-web-app-capable"]) assert.ok(html.includes(`<meta name="${n}" content="yes">`), n);
  assert.ok(!/<link rel="manifest"/.test(html), "WebKit calls a manifest on file:// a cross-origin error");
  assert.ok(html.includes('<link rel="dawn-later" data-group="app" href="app.webmanifest">'));
  assert.ok(require("../sw.js").assetsOf(html).includes("app.webmanifest"), "kept for offline");
  const site = require("../tools/site.js").plan().map(x => x.file); for(const f of ["app.webmanifest", ...man.icons.map(i => i.src)]) assert.ok(site.includes(f), "a hosted copy carries " + f);
});
test("the manifest is attached on http(s) and never on file://", () => {
  for(const [protocol, n] of [["https:", 1], ["http:", 1], ["file:", 0]]){
    const put = [], doc = {addEventListener(){}, querySelector: () => ({getAttribute: () => "app.webmanifest"}), createElement: () => ({}), head: {appendChild: e => put.push(e)}};
    make({document: doc, navigator: ANDROID, location: {protocol}, addEventListener(){}}, undefined).start(); assert.equal(put.length, n, protocol); if(n) assert.deepEqual(put[0], {rel: "manifest", href: "app.webmanifest"});
  }
});
test("the manifest: the game's page, full screen where a phone can and standalone where it cannot, icons of the size they claim", () => {
  assert.ok(fs.existsSync(path.join(ROOT, man.start_url))); assert.equal(man.start_url, "play.html", "never index.html, the redirect");
  assert.equal(man.display, "standalone", "iOS reads this one"); assert.equal(man.display_override[0], "fullscreen", "Android reads this one");
  assert.match(html, new RegExp(`name="theme-color" content="${man.theme_color}"`)); assert.ok(man.icons.some(i => i.purpose === "maskable"));
  for(const s of ["192x192", "512x512"]) assert.ok(man.icons.some(i => i.sizes === s && i.purpose === "any"), s + " (Chrome's install rule)");
  for(const i of man.icons){ const b = fs.readFileSync(path.join(ROOT, i.src)); assert.equal(b.readUInt32BE(16) + "x" + b.readUInt32BE(20), i.sizes, i.src); }
});
