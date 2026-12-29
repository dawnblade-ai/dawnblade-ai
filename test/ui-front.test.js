/* THE FRONT DOOR (v9.22): what a stranger meets before the first tap. The link's card is on BOTH pages and true, a link with an app's own mark on
   it opens the game, a page that cannot start says so, and the note about what was unclear reaches the inbox in a shape it takes.
   tools/ui-front-drive.js does the same in a browser, at four sizes. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const play = read("play.html"), front = read("index.html"), M = require("../ui/menu.js"), F = require("../ui/flow.js"), R = require("../ui/result.js"), Circuit = require("../tools/selfplay.js");
const cards = h => Object.fromEntries([...h.matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)"\/?>/g)].map(m => [m[1], m[2]]));

test("a shared link shows the same card from both pages (the address bar says play.html)", () => {
  const a = cards(play), b = cards(front);
  assert.ok(Object.keys(a).length >= 10, "play.html carries the card");
  assert.deepEqual(a, b);
  assert.equal(a["og:url"], "https://dawnblade-ai.github.io/dawnblade-ai/");
  assert.equal(M.HOME({document: {querySelector: () => ({getAttribute: () => a["og:url"]})}}), a["og:url"]);
  assert.equal(M.HOME({}), a["og:url"], "and the page passes on that address with no page to read it from");
});
test("the card's picture is there, is the size it says, and is light enough for a messenger", () => {
  const c = cards(play), f = c["og:image"].replace(c["og:url"], "").replace(/\?.*$/, ""), b = fs.readFileSync(path.join(ROOT, f));
  assert.match(c["og:image"], /^https:\/\/.*\?v=\d+$/, "an absolute address, with the mark that makes a messenger fetch a new picture");
  assert.ok(b.length < 300 * 1024, "WhatsApp drops a picture over about 300 KB: " + b.length);
  let i = 2, wh = null;   /* JPEG: walk the segments to the frame header */
  while(i < b.length && !wh){ const k = b[i + 1]; if(k >= 0xC0 && k <= 0xC2) wh = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); }
  assert.deepEqual(wh, [+c["og:image:width"], +c["og:image:height"]]);
});
test("the number of heroes it promises is the number there are", () => {
  const n = Circuit.W.HEROES.length, WORDS = {16: "Sixteen", 17: "Seventeen", 18: "Eighteen", 19: "Nineteen", 20: "Twenty"};
  assert.ok(cards(play)["og:description"].startsWith(WORDS[n] + " heroes"), n + " heroes");
});

test("the old address sends every visit on, its query and its hash whole, before the page asks for anything", () => {
  const js = [...front.matchAll(/<script>([\s\S]*?)<\/script>/g)]; assert.equal(js.length, 1, "one script, and nothing else runs"); assert.doesNotMatch(front, /<script[^>]+src=/);
  const door = (search, hash) => { const to = []; vm.runInNewContext(js[0][1], {location: {search, hash: hash || "", replace: x => to.push(x)}}); return to; };
  for(const q of ["", "?ui=classic", "?ui=crescendo", "?title=0", "?talk=1", "?drill=1", "?server=1", "?fbclid=IwAR0x", "?hero=fai&foe=kano&seed=7"]) assert.deepEqual(door(q), ["play.html" + q], q || "(none)");
  assert.deepEqual(door("?join=K7QM", "#k=0123"), ["play.html?join=K7QM#k=0123"], "a friend's table keeps its key"); assert.deepEqual(door("", "#g=abc"), ["play.html#g=abc"], "a game someone sent");
  const at = front.indexOf("<script>"); for(const later of ["<link", "<style", "<title", "<meta property"]) assert.ok(at > 0 && at < front.indexOf(later), "it runs before " + later);
  assert.match(front, /<noscript>[\s\S]*href="play\.html"[\s\S]*<\/noscript>/, "with no script there is a link"); assert.ok(front.length < 4096, "it is a small page: " + front.length);
  assert.doesNotMatch(js[0][1], /console|Storage|cookie|fetch|sendBeacon/, "the hash is a secret: it is passed on and never kept");
  const ui = fs.readdirSync(path.join(ROOT, "ui")).filter(f => /\.js$/.test(f)).map(f => read("ui/" + f)).join("\n") + play;
  assert.doesNotMatch(ui, /(?:href=|location(?:\.href)?\s*=\s*|replace\(|assign\()["']index\.html/, "and the game never links back to it: that would loop");
});

const last = /<script src="min\/ui\/boot\.js"><\/script>\s*(?:<!--[\s\S]*?-->\s*)?<script>([\s\S]*?)<\/script>/.exec(play);
test("a page that could not start says so where the loading line stood, and says nothing once the app has it", () => {
  assert.ok(last, "the last script on the page is the one that looks");
  const w = {setAttribute(k, v){ this[k] = v; }, innerHTML: "Shuffling"};
  vm.runInNewContext(last[1], {document: {querySelector: () => w}});
  assert.match(w.innerHTML, /could not start here/); assert.match(w.innerHTML, /href="play\.html"/); assert.equal(w.role, "alert");
  vm.runInNewContext(last[1], {document: {querySelector: () => null}});
  assert.doesNotMatch(last[1], /=>|`|\blet\b|\bconst\b/, "it is read by the browsers that cannot read the rest");
  assert.match(play, /<noscript>[\s\S]*JavaScript[\s\S]*<\/noscript>/);
});
test("the second library host is asked only when the first did not answer, for the same file", () => {
  const a = /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/([^"]+)"><\/script>/.exec(play)[1], s = /<script>(window\.htmPreact\|\|[\s\S]*?)<\/script>/.exec(play);
  assert.ok(s && play.indexOf(s[0]) > play.indexOf(a));
  const run = have => { const out = []; const g = {document: {write: x => out.push(x)}, ...(have ? {htmPreact: {}} : {})}; g.window = g; vm.runInNewContext(s[1], g); return out; };
  assert.deepEqual(run(true), []); assert.deepEqual(run(false), ['<script src="https://unpkg.com/' + a + '"></script>']);
  assert.ok(!require("../sw.js").assetsOf(play).some(u => /unpkg/.test(u)), "the offline copy keeps one of the two");
});
test("an address that is not there answers with a way in", () => { const h = read("404.html"); assert.match(h, /<a href="\/dawnblade-ai\/">/); assert.doesNotMatch(h, /<(script|link)\b/, "it needs nothing else to load"); });

test("passing it on: the phone's sheet, else the clipboard, else the address itself; a closed sheet says nothing", async () => {
  const no = n => () => Promise.reject(Object.assign(new Error(n), {name: n})), yes = seen => x => { seen.push(x); return Promise.resolve(); };
  let s = []; assert.equal(await F.share({navigator: {share: yes(s)}}, "U", "words"), "shared"); assert.equal(s[0].url, "U", "words"); assert.equal(s[0].text, "words");
  assert.equal(await F.share({navigator: {share: no("AbortError"), clipboard: {writeText: yes([])}}}, "U", "words"), "closed");
  s = []; assert.equal(await F.share({navigator: {share: no("NotAllowedError"), clipboard: {writeText: yes(s)}}}, "U", "words"), "copied"); assert.deepEqual(s, ["U"]);
  assert.equal(await F.share({navigator: {clipboard: {writeText: no("NotAllowedError")}}}, "U", "words"), "shown");
  assert.equal(await F.share({}, "U", "words"), "shown");
});
test("a friend's link names this copy of the page and the table, or the public page from a file", () => {
  const at = u => ({location: new URL(u)});
  assert.equal(F.tableLink(at("https://x.example/d/play.html?hero=fai#a"), "K7QM"), "https://x.example/d/play.html?join=K7QM");
  assert.equal(F.tableLink(at("file:///home/me/play.html"), "K7QM"), "https://dawnblade-ai.github.io/dawnblade-ai/play.html?join=K7QM");
  assert.equal(F.tableLink(null, "K7QM"), "https://dawnblade-ai.github.io/dawnblade-ai/play.html?join=K7QM");
  /* the second pipe's key rides after the #, which no server is sent, and leaves the address with the invitation */
  const k = "0123456789abcdef".repeat(2), u = F.tableLink(at("https://x.example/d/play.html"), "K7QM", k); assert.equal(u, "https://x.example/d/play.html?join=K7QM#k=" + k);
  const e = {...at(u), addEventListener(){}, history: {state: 1, replaceState: (s, t, x) => { e.now = x; }}}; F.spendLink(e); assert.equal(e.now, "/d/play.html");
});
test("the first three finished games ask what was unclear; once told, never again; a phone that keeps nothing is not nagged", () => {
  const mem = () => { const m = {}; return {m, localStorage: {getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }}}; };
  let e = mem(); assert.deepEqual([1, 2, 3, 4, 5].map(() => R.askNow(e)), [true, true, true, false, false]);
  e = mem(); assert.equal(R.askNow(e), true); R.told(e); assert.equal(R.askNow(e), false);
  assert.equal(R.askNow({get localStorage(){ throw new Error("no"); }}), false);
});
