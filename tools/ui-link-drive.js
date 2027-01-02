#!/usr/bin/env node
/* tools/ui-link-drive.js — A FRIEND TAPS A LINK (v9.23), on two phones that share nothing: two browser contexts, the REAL PeerJS library and a real
   rendezvous (the `peer` package, on this machine), so the wire between them is WebRTC and not a stand-in.
     the rules    (B6a) the host opens a table by its own rules on two of the four sizes (10 life, a head start for the friend, slow turns, one hero not allowed): the
                  friend reads them before anything is asked, both sit at 10 and 15 life, a page loaded again has them still, and the game's story starts there
     the host     Two phones, a hero, "Send the link": what leaves the phone is this page's own address with ?join=CODE, and the screen says so
     Messages     the rendezvous is taken away while the host's page waits (an iPhone does that to a page in the background) and comes back: the
                  same code is claimed again by itself, and nothing on the host's screen claims a failure
     the friend   a first visit, an empty phone: the link opens the table's rules (never the title, the tutorial or a name), then the hero grid, and one
                  hero later both are throwing for the first turn; both reach the table; the spent link leaves the address bar
     a phone call (B2, v9.25) six moves in, the host's page is loaded again: it goes straight back to the table and the friend's panel leaves by itself;
                  the friend's page is closed for good and Dawnblade opened anew: "Back to your table"; the friend's link tapped again: the same
                  game, and the older window lets go; the host's page is frozen until its friend gives it up, then woken. After each, both copies agree and the game plays on
     the time     (B3, v9.28) a move that took five seconds says so on both phones, and each holds the other's signature on the newest move
     after it     (A6, v9.42) the game is played out and both phones Look back: `after`
     --pipe       (B2b, v9.26) the whole of the above with the direct line REFUSED (relay-only ICE and no relay: two networks that cannot reach each other):
                  the game opens over the second pipe (engine/pipe.js) across a stand-in for the server's broadcast channel, and nothing it carries can
                  be read. Without the flag the direct line carries it and not one message crosses the channel. WebKit here has no WebRTC, so it always
                  goes over the pipe. --live: over the REAL service instead (one short game; counts its messages)
     turned down  Back from the rules is the title, and the link is spent; the host waits on, and the next friend at the same link sits down; so does one whose
                  page was loaded again while they read
     nobody home  a link to a table that is not there says whose page to open, and Try again asks for the same table as the friend, not as a host
   DEPS    PAGE_DEPS as every ui drive, plus the rendezvous: npm install --prefix "$PAGE_DEPS" --save-exact peer@1.0.2
     NODE_PATH=/opt/node22/lib/node_modules PAGE_DEPS=<deps> node tools/ui-link-drive.js [--engine chromium|webkit] [--pipe] [--live] [--shots <dir>] [--vp 393x852]     exit 1 on any failure */
"use strict";
const pw = require("playwright"), D = require("./ui-drive.js"), fs = require("fs"), path = require("path"), http = require("http"), { depsDir } = require("./page.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, engine = arg("--engine") || "chromium", shots = arg("--shots"), LIVE = process.argv.includes("--live"), PIPE = LIVE || process.argv.includes("--pipe");
const ROOT = path.join(__dirname, ".."), dep = n => path.join(depsDir(), "node_modules", n), PEERJS = fs.readFileSync(path.join(dep("peerjs"), "dist/peerjs.min.js"), "utf8");
const VPS = arg("--vp") ? [arg("--vp").split("x").map(Number).concat(arg("--vp") === "1366x650" ? ["desktop"] : [])] : [[375, 548], [390, 664], [393, 852], [1366, 650, "desktop"]], bad = []; let good = 0;
let RTC = true;   /* can this engine open a data channel to itself? The WebKit build in the sandbox cannot (its ICE never gathers), so there they meet over the pipe */
const CAN = async () => { try { const a = new RTCPeerConnection(), b = new RTCPeerConnection(); a.onicecandidate = e => e.candidate && b.addIceCandidate(e.candidate); b.onicecandidate = e => e.candidate && a.addIceCandidate(e.candidate);
  const c = a.createDataChannel("x"), up = new Promise(r => { c.onopen = () => r(true); setTimeout(() => r(false), 4000); }); await a.setLocalDescription(await a.createOffer()); await b.setRemoteDescription(a.localDescription);
  await b.setLocalDescription(await b.createAnswer()); await a.setRemoteDescription(b.localDescription); return await up; } catch(e){ return false; } };
const b_ = x => `[data-b="${x}"]`;

/* the rendezvous, which can be taken away and given back on the same port */
function relay(){
  const { ExpressPeerServer } = require(dep("peer")), express = require(require.resolve("express", { paths: [dep("peer")] })); let srv = null, port = 0; const socks = new Set();
  return { up: () => new Promise(res => { const app = express(); srv = http.createServer(app); app.use("/", ExpressPeerServer(srv, { path: "/" })); srv.on("connection", s => { socks.add(s); s.on("close", () => socks.delete(s)); }); srv.listen(port, "127.0.0.1", () => { port = srv.address().port; res(port); }); }),
    down: () => new Promise(res => { srv.close(() => res()); socks.forEach(s => s.destroy()); }), port: () => port };
}
/* the page over http, as a phone gets it: a link's address is the page's own */
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", webp: "image/webp", json: "application/json", webmanifest: "application/json" };
const site = () => new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[f.split(".").pop()] || "application/octet-stream" }); r.end(fs.readFileSync(f)); }).listen(0, "127.0.0.1", () => res(s)); });

/* the server's broadcast channel, in this process: what a page says reaches every other page in the same room; `log` is what the service sees */
function bus(){
  const rooms = new Map(), rows = new Map(), B = { log: [], n: 0 };
  /* the hall of the Pub (B6b): what each page tracks, told whole to everybody in it, as the service's presence is; a page that dies takes its row with it */
  const tell = topic => { const st = {}; (rows.get(topic) || new Map()).forEach((s, id) => { st[id] = [JSON.parse(s)]; }); (rooms.get(topic) || new Map()).forEach((p, k) => { if(!p.isClosed()) p.evaluate(([i, x]) => window.__busHall && window.__busHall(i, x), [k, JSON.stringify(st)]).catch(() => {}); }); };
  B.join = ctx => ctx.exposeBinding("__bus", ({ page }, what, topic, id, s) => {
    if(!rooms.has(topic)) rooms.set(topic, new Map()); const r = rooms.get(topic);
    const L = rows.get(topic) || rows.set(topic, new Map()).get(topic);
    if(what === "in"){ r.set(id, page); page.once("close", () => { r.delete(id); if(L.delete(id)) tell(topic); }); return tell(topic); } if(what === "out"){ r.delete(id); if(L.delete(id)) tell(topic); return; }
    if(what === "row"){ if(s) L.set(id, s); else L.delete(id); return tell(topic); }
    if(B.off) return; B.n++; B.log.push(topic + s); r.forEach((p, k) => { if(k === id) return; if(p.isClosed()) return r.delete(k); p.evaluate(([t, i, x]) => window.__busHear && window.__busHear(i, x), [topic, k, s]).catch(() => {}); });
  });
  return B;
}
/* WHAT THE SERVICE COULD READ of everything that crossed its channel: -> the first place one of `words` stands, or null. The words in the clear are searched as they are; a sealed
   box travels as base64, so it is OPENED as far as anybody can (decoded, never decrypted) and its bytes are searched: a text that was only packed and not sealed is found too. Never
   search the base64 itself: four letters stand in a megabyte of it by chance once in sixteen games ("kayo", in v9.96's gate) */
function readable(log, words){
  const re = new RegExp(words.source, words.flags.replace("g", "")), near = (w, t, m) => w + ": " + JSON.stringify(t.slice(Math.max(0, m.index - 30), m.index + 50));
  for(const line of log){ const clear = line.replace(/"i":"[^"]{16}"/, '"i":"~"').replace(/[A-Za-z0-9+\/]{24,}={0,2}/g, "~"), m = re.exec(clear); if(m) return near("in the clear", clear, m);
    for(const box of line.match(/[A-Za-z0-9+\/]{24,}={0,2}/g) || []){ const t = Buffer.from(box, "base64").toString("latin1"), n = re.exec(t); if(n) return near("packed, not sealed", t, n); } }
  return null;
}
const BUS = `(()=>{const on=new Map();window.__busHear=(i,s)=>{const f=on.get(i);if(f)f(JSON.parse(s));};
  const no=()=>Promise.reject(Object.assign(new Error("off"),{why:"unavailable"}));
  const hall=new Map();window.__busHall=(i,s)=>{const f=hall.get(i);if(f)f(JSON.parse(s));};const id=()=>Math.random().toString(36).slice(2);
  window.__dawnServerTransport={hall:(t,sync,st)=>{const i=id();let up=false,row=null;hall.set(i,x=>up&&sync(x));window.__bus("in",t,i).then(()=>{if(!hall.has(i))return;up=true;st("joined");if(row)window.__bus("row",t,i,row);else window.__bus("row",t,i,"");});
    return {track:x=>{row=JSON.stringify(x);if(up)window.__bus("row",t,i,row);},untrack:()=>{row=null;if(up)window.__bus("row",t,i,"");},close:()=>{hall.delete(i);window.__bus("out",t,i);},
      door:(n,f)=>{const k=id();let on_=false;on.set(k,f);window.__bus("in",n,k).then(()=>{on_=true;});return {send:p=>{if(on_)window.__bus("say",n,k,JSON.stringify(p));},close:()=>{on.delete(k);window.__bus("out",n,k);}};}};},
    post:no,subscribe:()=>()=>{},channel:(t,f,st)=>{const i=Math.random().toString(36).slice(2);on.set(i,f);window.__bus("in",t,i).then(()=>on.has(i)&&st("joined"));
    return {send:p=>{window.__said=(window.__said||0)+1;window.__bus("say",t,i,JSON.stringify(p));},close:()=>{on.delete(i);window.__bus("out",t,i);}};}};})();`;
/* two networks that cannot reach each other: only a relay would do, and there is none */
const DEAF = `(()=>{const R=window.RTCPeerConnection;if(!R)return;window.RTCPeerConnection=function(c,x){return new R({...(c||{}),iceServers:[],iceTransportPolicy:"relay"},x);};window.RTCPeerConnection.prototype=R.prototype;})();`;
async function phone(browser, vp, url, port, errors, clip, B){
  const init = `window.__shared=[];${PIPE ? DEAF : ""}${LIVE ? "" : BUS}${PEERJS}
    window.__dawnPeer=class extends window.peerjs.Peer{constructor(id,o){super(id,{...(o||{}),host:"127.0.0.1",port:${port},path:"/",secure:false,config:{iceServers:[]}});}};
    ${clip === "none" ? "for(const k of ['share','clipboard'])Object.defineProperty(navigator,k,{configurable:true,value:undefined});" : clip ? "Object.defineProperty(navigator,'share',{configurable:true,value:undefined});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>{window.__shared.push({url:t});return Promise.resolve();}}});"
      : "Object.defineProperty(navigator,'share',{configurable:true,value:x=>{window.__shared.push(x);return Promise.resolve();}});"}`;
  const a = await D.openPage(pw, browser, engine, vp, "about:blank", errors, false, init); await B.join(a.context);
  await a.context.route(u => u.hostname === "127.0.0.1", r => r.continue());   /* our own two servers, past the drive's offline answers */
  await a.page.addInitScript(() => { window.DAWN_CHANNEL = 0; }); a.page.setDefaultTimeout(15000);
  a.init = init; await a.page.goto(url); return a;
}
/* A PHONE CALL: each page dies in turn, and the game goes on */
const peek = X => X.page.evaluate(() => { const s = window.DawnUIApp.session(), n = s && s.session && s.session(); return n ? { seq: n.seq(), hash: n.hash(), up: s.link() === "connected" && n.status() === "ready" && !n.pending(), hold: s.holder(), seat: s.seat, hand: s.view().sides[s.seat].hand.map(c => c.name).join(), via: s.channel() && s.channel().via() } : null; });
async function level(A, B, ms){ let a, b; for(const end = Date.now() + (ms || 20000); Date.now() < end;){ [a, b] = await Promise.all([peek(A), peek(B)]); if(a && b && a.up && b.up && a.seq === b.seq) return a.hash === b.hash ? a : null; await A.page.waitForTimeout(150); } throw new Error("the phones never agreed: " + JSON.stringify([a, b])); }
async function moves(A, B, n){ for(let i = 0; i < n; i++){ const at = await level(A, B), X = at.hold === 0 ? A : B; await X.page.evaluate(() => { const s = window.DawnUIApp.session(); s.submit(window.DawnSparring.act(s.state(), s.seat, { search: false })); }); await X.page.waitForTimeout(60); } return level(A, B); }
async function calls(A, B, ok, R, base, link, WAY){
  const was = await moves(A, B, 6);
  const gone = X => X.page.waitForFunction(() => !document.querySelector('[data-b="waiting-link"]') && document.querySelector('[data-b="bout"]'), null, { timeout: 30000 });
  await A.page.reload(); let now = await level(A, B);
  ok(now.seq === was.seq && now.hash === was.hash, "the host's page loaded again: the same game, untouched", JSON.stringify([was, now])); await Promise.all([gone(A), gone(B)]);
  ok(await A.page.evaluate(() => document.querySelector(".stage") && !document.querySelector('[data-b="title"]')), "straight back to the table"); await A.shot("host-back");
  now = await moves(A, B, 4); ok(now.seq > was.seq, "and it plays on");
  /* the friend's phone closes the page; the host is told, and nothing is asked of it */
  await B.page.close(); await A.see("waiting-link", PIPE ? 45000 : 30000); await A.page.waitForTimeout(400);
  ok(/Waiting for Viserai/i.test(await A.text('[data-b="waiting-link"] h2')) && !(await A.page.locator(b_("reconnect")).count()), "the host reads who it waits for, with nothing to press but leave"); await A.shot("gone");
  const over = await A.page.evaluate(() => [...document.querySelectorAll('[data-b="waiting-link"] h2,[data-b="waiting-link"] p,[data-b="waiting-link"] button')].filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || e.scrollWidth > e.clientWidth + 1; }).length); ok(!over, "the panel fits");
  const kept = await peek(A), again = async u => { const p = await B.ctx.newPage(); await p.addInitScript(B.init); await p.addInitScript(() => { window.DAWN_CHANNEL = 0; }); p.setDefaultTimeout(15000); await p.goto(u); return p; };
  B.page = await again(base); await B.see("back-table"); await B.shot("title-back"); await B.tap("back-table"); now = await level(A, B);
  ok(now.hash === kept.hash && (await peek(B)).seat === 1, "Back to your table: the same game, the same chair"); await Promise.all([gone(A), gone(B)]);
  now = await moves(A, B, 4); ok(now.seq > kept.seq, "and it plays on");
  /* the link in Messages tapped again, while the first window still stands */
  const old = B.page; B.page = await again(link); now = await level(A, B); await gone(B); ok((await peek(B)).seat === 1 && !/join=/.test(B.page.url()), "the same link leads back to the same game", B.page.url());
  await old.waitForFunction(() => /another window/.test((document.querySelector('[data-b="waiting-link"] h2') || {}).textContent || "")); ok(true, "the older window says so"); await old.close();
  now = await moves(A, B, 4); ok(!!now, "and it plays on once more");
  ok((await peek(A)).via === WAY && (await peek(B)).via === WAY, "still over the same way: " + WAY);
  /* B3: the seconds a player takes travel with the move, and each phone holds the other's signature on the newest one, whoever died in between */
  { const X = now.hold === 0 ? A : B; await X.page.waitForTimeout(6400); const at = (await level(A, B)).seq; now = await moves(A, B, 1);
    const told = await Promise.all([A, B].map(Y => Y.page.evaluate(async n => { const s = window.DawnUIApp.session().session(), end = Date.now() + 5000; while(Date.now() < end && !(s.proof().head && s.proof().head.n === s.seq())) await new Promise(r => setTimeout(r, 50));
      const h = s.proof().head, e = s.log()[n]; return { signed: !!h && h.n === s.seq(), s: e.s, used: JSON.stringify(s.clock().seats), drift: s.proof().drift.length }; }, at)));
    ok(told.every(x => x.signed), "each phone holds the other's signature on the newest move", JSON.stringify(told)); ok(told[0].s >= 3 && told[0].s === told[1].s && told[0].used === told[1].used, "the seconds of a slow move reach both phones", JSON.stringify(told)); }
  if(engine !== "chromium") return;
  /* the hosting phone sleeps: its page is frozen where it stands, the rendezvous forgets it, and then somebody picks it up again */
  const cdp = await A.ctx.newCDPSession(A.page); await cdp.send("Debugger.enable"); await cdp.send("Debugger.pause");   /* every timer and message of the page stops; its half of the line still looks open */ await R.down(); await R.up();
  await B.see("waiting-link", PIPE ? 45000 : 25000); ok(/Waiting for Iyslander/i.test(await B.text('[data-b="waiting-link"] h2')), "a phone that sleeps is noticed without a word from it, by its own hero's name (J252)", await B.text('[data-b="waiting-link"] h2'));
  await cdp.send("Debugger.resume"); await cdp.send("Debugger.disable"); await level(A, B); await Promise.all([gone(A), gone(B)]); const end = await moves(A, B, 4); ok(end.seq > now.seq, "and it wakes into the same game");
}
/* LOOK BACK AFTER A FRIEND'S GAME (A6, v9.42): the game is played out by both pages, and each looks back at it: the same figures the other way round, the same
   cards for the same player, and nothing the other phone kept to itself: no replay, no second try, no link of it, no count of their deck */
async function after(A, B, ok, OWN){
  /* as long as moves keep coming the game may take its time (the second pipe on a busy machine is slow); 30 s without one is a hang, and it says where */
  const over = async X => { let last = -1, since = Date.now(); const began = since;
    for(;;){ const at = await X.page.evaluate(() => { const s = window.DawnUIApp.session(), g = s && s.state(); return g ? { over: !!g.over, seq: s.session().seq(), turn: g.turn, holder: s.holder(), seat: s.seat, status: s.session().status(), pending: !!s.session().pending() } : { seq: -2 }; });
      if(at.over) return; if(at.seq !== last){ last = at.seq; since = Date.now(); }
      if(Date.now() - since > 30000 || Date.now() - began > 600000) throw new Error("the game played out stands still: " + JSON.stringify(at)); await X.page.waitForTimeout(500); } };
  for(const X of [A, B]) await X.page.evaluate(() => { const go = () => { const s = window.DawnUIApp.session(), g = s && s.state(); if(!g || g.over) return clearInterval(t); if(s.holder() !== s.seat || s.session().pending() || s.session().status() !== "ready") return; try { s.submit(window.DawnSparring.act(g, s.seat, { search: false })); } catch(e){} }, t = setInterval(go, 15); });
  await Promise.all([over(A), over(B)]);
  if(OWN) for(const X of [A, B]) ok((await X.page.evaluate(() => window.DawnUIApp.session().story().start.sides.map(s => s.hp).join())) === "10,15", "Look back starts from the life the table gave");
  const all = (X, q) => X.page.evaluate(q => [...document.querySelectorAll(q)].map(e => e.textContent.replace(/\s+/g, " ").trim()), q), got = [];
  for(const X of [A, B]){
    await X.see("continue", 45000); await X.tap("continue"); await X.see("look-open", 20000); await X.tap("look-open"); await X.see("look-stats", 20000); await X.shot("look");
    const rows = await X.page.evaluate(() => [...document.querySelectorAll('[data-b^="stat-"]')].map(e => [...e.querySelectorAll("b")].map(b => b.textContent)));
    ok(rows.length === 5 && rows[4][1] === "–" && /^\d+$/.test(rows[4][0]), "your deck is counted, theirs is not", JSON.stringify(rows));
    ok(/stays on the other phone/.test(await X.text(b_("look-friend"))), "and the page says why there is no replay");
    ok(!(await X.page.locator([b_("look-tab-replay"), b_("look-send"), b_("look-try"), b_("look-watch"), b_("look-err")].join(",")).count()), "no replay, no link, no second try");
    ok(!(await X.page.evaluate(() => [...document.querySelectorAll('[data-b="look"] *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).length)), "it fits");
    await X.tap("look-tab-cards"); const mine = await all(X, b_("look-card-row")); await X.tap("cards-1"); const theirs = await all(X, b_("look-card-row")); await X.shot("look-cards");
    await X.tap("look-tab-moments"); const ms = await all(X, b_("look-moment") + " .k"); await X.shot("look-moments"); ok(!(await X.page.locator(b_("look-moment-watch") + "," + b_("look-moment-send")).count()), "a highlight is read, not played");
    await X.tap("look-close"); got.push({ rows: rows.slice(0, 4), mine, theirs, ms });
    if(OWN){ const g = await X.page.evaluate(() => JSON.parse(localStorage.getItem(window.DawnCircuit.KEY)).games.slice(-1)[0]); ok(g && g.house === 1 && g.kind === "friend", "the game is in the history as one by house rules", JSON.stringify(g)); }
    ok(!(await X.page.evaluate(() => Object.keys(localStorage).some(k => /^dawnblade\.(shelf|sum)\./.test(k)))), "nothing of it is kept"); }
  const nums = []; for(const X of [A, B]) nums.push(await X.page.waitForFunction(() => { const g = JSON.parse(localStorage.getItem(window.DawnCircuit.KEY) || "{}").games; return g && g.length && g[g.length - 1].num || null; }, null, { timeout: 20000 }).then(h => h.jsonValue(), () => null));
  const whole = []; for(const X of [A, B]) whole.push(await X.page.evaluate(() => window.DawnUITally.brief(window.DawnUILook.counted(window.DawnUIApp.session().story(), window))));
  ok(JSON.stringify(nums) === JSON.stringify(whole), "the four numbers a phone keeps are the whole game's, its last blow too", JSON.stringify([nums, whole]));
  ok(nums.every(Boolean) && nums[0].b === +got[0].rows[2][0] && nums[1].b === +got[1].rows[2][0] && nums.every(x => x.d > 0 && x.h > 0 && x.h <= 60 && x.by), "four numbers of its own side are what each phone keeps (v9.92)", JSON.stringify([nums, got.map(x => x.rows[2])]));
  const said = r => r.map(x => x.replace(/lost to [^,.]+?( once| twice| \d+ times)/, "lost$1")), [a, b] = got;
  ok(JSON.stringify(a.rows) === JSON.stringify(b.rows.map(r => r.slice().reverse())), "the two phones count the same", JSON.stringify([a.rows, b.rows]));
  ok(a.mine.length > 5 && JSON.stringify(said(a.mine)) === JSON.stringify(said(b.theirs)) && JSON.stringify(said(a.theirs)) === JSON.stringify(said(b.mine)), "and name the same cards", JSON.stringify([a.mine, b.theirs]).slice(0, 600)); /* the closest call is each reader's own (ui/moments.js: yours first), so the two phones may name different ones */
  /* what one phone names and the other does not: only where the other's five are full (its own closest call took the last place; "Biggest block" beside it, 2026-12-28) */
  const each = ms => ms.flatMap(x => { const p = x.split(" · "), t = p.pop(); return p.filter(k => k !== "Closest call").map(k => k + " · " + t); }), fits = (x, y) => y.length >= 5 ? each(x).filter(k => !each(y).includes(k)).length <= 1 : each(x).every(k => each(y).includes(k));
  /* one card is enough: in a game whose last hit was its biggest, two picks are one moment (v9.96) */
  ok(a.ms.length > 0 && fits(a.ms, b.ms) && fits(b.ms, a.ms), "and the same highlights, but for each reader's own closest call", JSON.stringify([a.ms, b.ms]));
}
async function run(browser, vp, web, R){
  const n = engine + " " + vp[0] + "x" + vp[1], errors = [], ok = (c, m, more) => { if(c) good++; else bad.push(n + ": " + m + (more ? " (" + more + ")" : "")); };
  const Bus = bus(), WAY = PIPE || !RTC ? "pipe" : "direct";
  const base = "http://127.0.0.1:" + web.address().port + "/play.html", port = await R.up(), open = [];
  const go = async (u, clip) => { const a = await phone(browser, vp, u, port, errors, clip, Bus); open.push(a); const me = { ctx: a.context, init: a.init, page: a.page, tap: async x => { await me.page.locator(b_(x)).first().click(); await me.page.waitForTimeout(250); }, see: (x, ms) => me.page.waitForSelector(b_(x), { state: "attached", timeout: ms || 15000 }), text: q => me.page.locator(q).first().innerText(),
      shot: async k => { if(shots){ fs.mkdirSync(shots, { recursive: true }); await me.page.screenshot({ path: path.join(shots, `link-${k}-${engine}-${vp[0]}.png`) }); } },
      fits: m => me.page.evaluate(() => [...document.querySelectorAll(".f9 h1,.f9 .h p,.f9 .hbrief,.f9 button,.f3 h1,.f3 .hdr .sub,.f4 .slab .lab,.lo .hdr .sub")].map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width && (r.left < -.5 || r.right > innerWidth + .5 || r.top < -.5 || r.bottom > innerHeight + .5 || (e.tagName === "BUTTON" && r.height < 43.5) || e.scrollWidth > e.clientWidth + 1)).map(([e, r]) => e.textContent.slice(0, 40) + " [" + [r.left, r.top, r.right, r.bottom].map(Math.round) + "]").concat(
        (() => { const p = document.querySelector(".f9 .h p"), t = document.querySelector(".f9 .btns"); return p && t && p.getBoundingClientRect().bottom > t.getBoundingClientRect().top ? ["the words lie under the button"] : []; })())).then(o => ok(!o.length, m, o.join("; "))),
      /* a rules page: one column that scrolls; nothing is cut on either side, no word runs out of its box, every control is a thumb wide */
      page_: m => me.page.evaluate(() => { const b = document.querySelector(".hbody"), f = document.querySelector(".hfoot").getBoundingClientRect(), h = document.querySelector(".hs-page .hdr").getBoundingClientRect(); return [...document.querySelectorAll(".hs-page h1,.hs-page h2,.hs-page p,.hs-page li,.hs-page button,.hs-page .hl span")].map(e => [e, e.getBoundingClientRect()])
        .filter(([e, r]) => r.width && (r.left < -.5 || r.right > innerWidth + .5 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" || (e.tagName === "BUTTON" && r.height < 43.5))).map(([e]) => e.textContent.slice(0, 40)).concat(b.scrollWidth > b.clientWidth ? ["the column scrolls sideways"] : [], f.bottom > innerHeight + .5 || h.top < -.5 || f.top < h.bottom + 200 ? ["the page does not stand"] : []); }).then(o => ok(!o.length, m, o.join("; "))) }; return me; };
  try {
    const A = await go(base + "?screen=doors&pace=0", vp[0] !== 393);
    /* B6a: a table by its own rules on two of the sizes, the Standard one on the others */
    const OWN = !LIVE && (vp[0] === 390 || vp[0] === 393);
    await A.tap("door-link"); await A.see("house-create"); await A.page_("the host's page fits"); await A.shot("create");
    ok(await A.page.locator(b_("set-standard") + '[aria-checked="true"]').count() === 1 && !(await A.page.locator(b_("rules-list") + " .on").count()), "a first table is Standard, and nothing in it is lit");
    for(const [s, n] of [["quick", 3], ["first", 4], ["chaos", 2], ["standard", 0]]){ await A.tap("set-" + s); const l = await A.page.locator(b_("rules-list") + " .on").allInnerTexts(); ok(l.length === n, s + " says what it changes", l.join(" / ")); }
    await A.tap("rules-change"); await A.see("house-rules"); await A.page_("the rules fit"); await A.shot("rules");
    if(OWN){
      await A.tap("rule-ban"); await A.tap("ban-fai"); await A.tap("rule-rope-slow"); await A.tap("rule-life-10"); await A.tap("rule-head-5"); ok(await A.page.locator(b_("rule-headTo-1") + '[aria-checked="true"]').count() === 1, "a head start is the friend's until it is said otherwise");
      await A.page_("and with everything open"); await A.shot("rules-own"); await A.tap("rules-use"); ok(!(await A.page.locator(".hsets .on").count()) && /4 changes/.test(await A.text(b_("rules-change"))), "the table is nobody's ready-made one now", await A.text(b_("rules-change"))); await A.page_("the host's page, its own rules"); await A.shot("create-own");
    } else { await A.tap("rule-life-40"); await A.page.locator('.hs-page [aria-label="Back"]').click(); await A.see("house-create"); ok(await A.page.locator(b_("set-standard") + '[aria-checked="true"]').count() === 1, "Back from the rules keeps the table as it was"); }
    await A.tap("house-open"); await A.see("heroes");
    if(OWN) ok(await A.page.locator(b_("tile-fai") + ":disabled").count() === 1 && await A.page.locator(".f3 .tile:disabled").count() === 1, "the hero the rules leave out cannot be chosen");
    await A.page.locator('.f3 [aria-label="Back"]').first().click(); await A.see("house-create"); ok(await A.page.locator(b_("set-standard") + '[aria-checked="true"]').count() === (OWN ? 0 : 1), "Back from the heroes is the same table"); await A.tap("house-open"); await A.see("heroes");
    await A.tap("tile-iyslander"); await A.tap("sit"); await A.see("waiting-phone");
    ok(OWN ? /10 life/.test(await A.text(b_("rules-brief"))) && /Your friend \+5 life/.test(await A.text(b_("rules-brief"))) : /Standard rules/.test(await A.text(b_("rules-brief"))), "the wait names the rules", await A.text(b_("rules-brief")));
    ok(/link/.test(await A.text(b_("share-said"))) && /Keep Dawnblade open/.test(await A.text(b_("share-said"))), "the wait says what to send, and to stay");
    await A.fits("the host's wait fits"); await A.shot("host");
    await A.page.waitForFunction(() => window.DawnRoom); await A.page.waitForTimeout(600);
    await A.tap("share"); const link = await A.page.evaluate(() => (window.__shared[0] || {}).url);
    ok(link.startsWith(base + "?join=") && /\?join=[A-Z0-9]{4}#k=[0-9a-f]{32}$/.test(link), "the link is this page with the table in it"); const letters = new URL(link).searchParams.get("join"), bare = async X => !(await X.page.evaluate(() => document.body.innerText)).includes(letters); ok(await bare(A), "the table's letters are nowhere on the host's page: no screen takes them");
    ok(/^(Sent|Link copied)/.test(await A.text(b_("share-said"))), "sending it is answered", await A.text(b_("share-said"))); await A.fits("the answer fits");

    /* the host is in Messages; the rendezvous lets go, and comes back */
    await R.down(); await A.page.waitForTimeout(900);
    ok(await A.page.locator(b_("waiting-phone")).count() === 1, "a lost rendezvous is not shown as a dead table"); await R.up(); await A.page.waitForTimeout(3500);

    const B = await go(OWN ? link.replace("/play.html?", "/index.html?") : link);   /* an old link names index.html, which sends it on whole (R5a) */
    if(WAY === "pipe"){ await B.see("waiting-guest"); ok(/Joining your friend/i.test(await B.text(".f9 h1")), "the friend's own wait"); await B.fits("the friend's wait fits"); await B.shot("friend-wait"); }
    const t0 = Date.now(); await B.see("house-invite", 45000); await B.page_("the invitation fits"); await B.shot("invite"); if(WAY === "pipe") console.log("      " + n + ": the friend waited " + ((Date.now() - t0) / 1000).toFixed(1) + " s for the pipe");
    { const on = await B.page.locator(b_("rules-list") + " .on").allInnerTexts(), all = (await B.page.locator(b_("rules-list") + " li").allInnerTexts()).join(" ");
      ok(OWN ? on.length === 5 && on.some(x => x === "You both start at 10 life.") && on.some(x => x === "You start with 5 more life.") && on.some(x => /^Not allowed: Fai\.$/.test(x)) && on.some(x => /120 seconds for a turn/.test(x)) : !on.length && /printed life/.test(all) && /15 minutes each/.test(all), "the friend reads the table's rules, from their own chair", all); }
    await A.page.waitForFunction(() => /Your friend is here/i.test((document.querySelector(".f9 h1") || {}).textContent || "")); ok(true, "the host is told they are here"); await A.fits("the host's wait fits, a friend at the table"); await A.shot("host-here");
    await B.tap("house-sit"); await B.see("heroes"); if(OWN) ok(await B.page.locator(b_("tile-fai") + ":disabled").count() === 1, "nor can the friend choose it");
    ok(!(await B.page.locator(".f3 .tile.last").count()), "no hero is marked LAST for a person who never played");
    ok(await B.page.evaluate(() => !localStorage.getItem("dawnblade.crescendo.last")), "the friend's phone is empty");
    ok(/^your friend is waiting$/i.test(await B.text(".f3 .hdr .sub")) && await bare(B), "the grid says who waits", await B.text(".f3 .hdr .sub")); await B.fits("the grid's words fit"); await B.shot("friend-grid");
    await B.tap("tile-viserai"); await B.tap("sit");
    { await Promise.all([A, B].map(X => X.see("pick-rock", 45000))); for(const X of [A, B]){ const hit = await X.page.evaluate(() => { const r = q => [...document.querySelectorAll(q)].map(e => [q, e.getBoundingClientRect()]), a = r('.f4 .seatpick .btn').concat(r('.f4 .coin'), r('.f4 .slab')), o = r('.f4 .namey>*').concat(r('.f4 .nameo>*'), r('.f4 .swap'), r('.f4 .hub'));
      const f = document.querySelector('.f4 .face'), x = document.createRange(); x.selectNodeContents(f); const t = x.getBoundingClientRect(), c = document.querySelector('.f4 .coin').getBoundingClientRect();
      return a.flatMap(([m, p], i) => o.concat(a.slice(i + 1)).filter(([, q]) => p.left < q.right - .5 && q.left < p.right - .5 && p.top < q.bottom - .5 && q.top < p.bottom - .5).map(([n]) => m + " on " + n)).concat(Math.abs(t.left + t.right - c.left - c.right) > 4 || Math.abs(t.top + t.bottom - c.top - c.bottom) > 8 ? ["the ? is off the coin's middle"] : []); }); ok(!hit.length, "the throw's buttons, coin and names stand clear of each other", hit.join("; ")); }
    await B.shot("throw"); if(OWN) for(const [X, me, foe] of [[A, 10, 15], [B, 15, 10]]){ const l = [await X.text(".f4 .namey .lab:last-child"), await X.text(".f4 .nameo .lab:last-child")]; ok(new RegExp("life " + me + "$", "i").test(l[0]) && new RegExp("life " + foe + "$", "i").test(l[1]), "the sit-down says the table's life", l.join(" / ")); } ok(true, "both phones are at the table");
    ok(!/join=|#k=/.test(B.page.url()), "the link is spent, and its key", B.page.url());
    await A.tap("pick-rock"); await B.tap("pick-scissors"); await A.see("pick-first", 45000);
    /* the friend is in the Sideboard while the seats are called (J530): the game waits for it, both phones say so, and the card they cut then is cut in this game */
    await B.tap("gear"); await B.see("loadout"); await A.tap("pick-first");
    await A.page.waitForFunction(() => /^Waiting for /.test((document.querySelector('[data-b="slab"] .lab') || {}).textContent || ""), null, { timeout: 15000 }).then(() => ok(true, "the host is told"), () => ok(false, "the host is told who is waited for"));
    ok(/is waiting/i.test(await B.text(".lo .hdr .sub")), "the friend is told in the Sideboard", await B.text(".lo .hdr .sub")); ok(await A.page.evaluate(() => document.querySelector('[data-b="gear"]').disabled && document.querySelector('[data-b="shuffle"]').disabled), "the host's own board is sent, and nothing is dealt");
    const at = await A.page.evaluate(() => { const r = document.querySelector('[data-b="slab"]').getBoundingClientRect(); return Math.round(r.left); });
    await A.page.waitForFunction(() => { const w = window, x = document.querySelector('[data-b="slab"]').getBoundingClientRect().left, t = performance.now(); if(w.__x !== x){ w.__x = x; w.__xt = t; } return x > -.5 && t - w.__xt > 400; }, null, { timeout: 15000 }).then(() => ok(true, "the slab comes to rest on the screen"), () => ok(false, "the slab comes to rest on the screen", at));   /* it slides in as the coin lands: judged where it stands */
    await A.fits("the wait fits"); await B.fits("the Sideboard's words fit"); await A.shot("waiting-side"); await B.shot("side-waited"); await B.page.locator('[data-b^="lo-cut-"]').first().scrollIntoViewIfNeeded(); await B.page.locator('[data-b^="lo-cut-"]').first().click(); await B.tap("lo-done"); await B.see("sitdown");
    for(const X of [A, B]){ await X.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 30000 }); await X.tap("shuffle"); await X.see("bout"); }
    const st = await Promise.all([A, B].map(X => X.page.evaluate(() => { const s = window.DawnUIApp.session(); return [s.seat, s.phase()]; })));
    ok(JSON.stringify(st) === '[[0,"playing"],[1,"playing"]]', "both play, a seat each", JSON.stringify(st)); await B.shot("friend-table");
    if(OWN) ok((await A.page.evaluate(() => window.DawnUIApp.session().state().sides.map(s => s.hp).join())) === "10,15" && (await B.page.evaluate(() => window.DawnUIApp.session().state().sides.map(s => s.hp).join())) === "10,15", "both sit at the table's life");
    await calls(A, B, ok, R, base, link, WAY);
    if(OWN){ const r = await Promise.all([A, B].map(X => X.page.evaluate(() => JSON.stringify(window.DawnUIApp.session().rules())))); ok(r[0] === r[1] && /"life":10,"head":5,"headTo":1,"rope":"slow"/.test(r[0]), "after every page died once, the same rules", r.join(" / ")); }
    if(!LIVE) await after(A, B, ok, OWN);
    if(!LIVE){ const said = Bus.log.join("\n"); if(WAY === "direct") ok(Bus.log.every(x => /"k":"(up|hi)"/.test(x)), "nothing of the game crossed the server's channel", Bus.n + " messages");
      else { const r = readable(Bus.log, /deckSeed|"t":|iyslander|viserai/); ok(Bus.n > 20 && !r && !said.includes(link.slice(-32)), "what crossed can not be read", r); console.log("      " + n + ": " + Bus.n + " messages, " + Math.round(said.length / 1024) + " KB, " + (await peek(A)).seq + " moves"); } } }

    /* a table of drawn heroes: the first friend turns it down, the second loads the page again while they read, and sits down */
    if(!LIVE){ const H = await go(base + "?screen=doors&pace=0"); await H.tap("door-link"); await H.see("house-create"); await H.tap("set-chaos"); await H.tap("house-open"); await H.see("waiting-phone"); await H.page.waitForFunction(() => window.DawnRoom); await H.page.waitForTimeout(600); await H.tap("share");
      const l2 = await H.page.evaluate(() => (window.__shared[0] || {}).url), empty = () => H.page.waitForFunction(() => /Your friend has left/i.test((document.querySelector(".f9 h1") || {}).textContent || ""), null, { timeout: 45000 }); /* a goodbye that was lost is made up for after 30 s of silence (ui/line.js STILL) */ ok(!(await H.page.locator(".f9 .seat .hero").count()), "a hero nobody has drawn yet is not shown"); await H.fits("the chaos wait fits"); await H.shot("chaos-wait");
      const C = await go(l2); await C.see("house-invite", 45000); await C.shot("chaos-invite"); await C.page.locator('.hs-page [aria-label="Back"]').first().click(); await C.see("title"); await C.page.waitForTimeout(300);
      ok(!/join=/.test(C.page.url()), "turning it down spends the link", C.page.url()); await empty(); ok(true, "and the host's table stands"); await C.page.close();   /* a title that stands idle eats three cores of a browser without a graphics chip: what is done with is closed */
      /* J333: a friend who sat down closes the page before the deal: the host is told, and the table stands for the next one */
      const Q = await go(l2); await Q.see("house-invite", 45000); await Q.tap("house-sit"); await Promise.all([H, Q].map(X => X.see("pick-rock", 45000))); await H.tap("pick-rock"); await Q.page.close(); await empty(); await H.see("waiting-phone"); ok(true, "a friend who closes the page before the deal leaves an open table");
      const C2 = await go(l2); await C2.see("house-invite", 45000); await C2.page.reload(); await C2.see("house-invite", 45000); ok(true, "a page loaded again while they read is let back in");
      await C2.tap("house-sit"); await Promise.all([H, C2].map(X => X.see("pick-rock", 45000))); ok(!(await C2.page.locator(b_("gear")).count()), "no Deck button where there are no sideboards");
      await H.tap("pick-rock"); await C2.tap("pick-scissors"); await H.tap("pick-first"); for(const X of [H, C2]){ await X.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 30000 }); await X.tap("shuffle"); await X.see("bout"); }
      const names = await Promise.all([H, C2].map(X => X.page.evaluate(() => window.DawnUIApp.session().state().sides.map(s => s.heroKey).join()))); ok(names[0] === names[1], "two drawn heroes, the same to both", names.join(" / "));
      await H.page.evaluate(() => 0); for(const X of [H, C2]) ok(await X.page.evaluate(() => JSON.parse(localStorage.getItem("dawnui.table.rules") || "null") == null || JSON.parse(localStorage.getItem("dawnui.table.rules")).heroes === "random"), "the last table is the host's to remember"); }
    const E = await go(base + "?join=zzzz"); await E.see("waiting-fail", 30000);
    ok(/ask your friend to open Dawnblade/i.test(await E.text(".f9 .h p")), "nobody home is said plainly", await E.text(".f9 .h p")); await E.fits("nobody home fits"); await E.shot("nobody");
    await E.tap("again"); await E.see("waiting-fail", 30000); ok(!(await E.page.locator(b_("waiting-phone")).count()), "Try again asks as the friend"); 
    await E.page.locator('.f9 [aria-label="Back"]').first().click(); await E.see("title"); await E.page.waitForTimeout(300); ok(!/join=/.test(E.page.url()), "Back lets it go"); await E.page.close();
    /* a phone that can neither share nor copy: the address stands on a line of its own, whole, and nothing runs into it (J248) */
    const N = await go(base + "?screen=doors&pace=0", "none"); await N.tap("door-link"); await N.tap("house-open"); await N.tap("tile-fai"); await N.tap("sit"); await N.see("waiting-phone"); await N.page.waitForFunction(() => window.DawnRoom); await N.page.waitForTimeout(400); await N.tap("share");
    ok(/^http\S+\?join=[A-Z0-9]{4}#k=[0-9a-f]{32}$/.test((await N.text(b_("share-url"))).trim()) && /Keep Dawnblade open/.test(await N.text(b_("share-said"))), "the bare address stands alone", await N.text(b_("share-said"))); await N.fits("and fits"); await N.shot("bare");
    const X = await go(base + "?join=nothing-here"); await X.see("waiting-fail"); ok(/^That link is not whole$/i.test(await X.text(".f9 .h h1")), "a broken link says so (J580)", await X.text(".f9 .h h1")); await X.fits("and fits"); await X.page.locator('.f9 [aria-label="Back"]').first().click(); await X.see("title"); await X.page.waitForTimeout(300); ok(!/join=/.test(X.page.url()), "and Back lets it go");
  } catch(e){ bad.push(n + ": " + String(e.message || e).replace(/\u001b\[\d+m/g, "").split("\n").slice(0, 14).map(x => x.trim()).filter(Boolean).join(" | ").slice(0, 900)); for(const [i, a] of open.entries()) if(!a.page.isClosed()) bad.push("   phone " + i + ": " + await a.page.evaluate(() => (document.querySelector(".stage") || {}).dataset?.screen + " | " + [...document.querySelectorAll("h1")].map(h => h.textContent).join(" / ")).catch(() => "?")); }
  /* the browser itself logs a line for a socket the drive cut and for a table that is not there; the page's own errors still count */
  errors.filter(e => !/WebSocket|ERR_CONNECTION|Could not connect|PeerJS|peerjs|status of 404/i.test(e)).forEach(e => bad.push(n + ": " + e));
  for(const a of open) await a.context.close(); await R.down();
}
/* tools/ui-ranked-drive.js drives a ranked pair over the same rendezvous, pages and channel */
if(require.main !== module) module.exports = { pw, D, engine, PIPE, DEAF, PEERJS, CAN, relay, site, bus, BUS, readable, peek, level, phone, moves };
else (async () => {
  /* --live: the page's own supabase-js and a real socket, through this machine's proxy where it has one */
  const via = LIVE && process.env.HTTPS_PROXY, browser = via && engine === "chromium" ? await pw.chromium.launch({ proxy: { server: via, bypass: "127.0.0.1,localhost" } }) : await D.launch(pw, engine), web = await site();
  { const c = await browser.newContext(), p = await c.newPage(); await p.goto("http://127.0.0.1:" + web.address().port + "/404.html"); RTC = await p.evaluate(CAN); await c.close();
    if(!RTC) console.log("      " + engine + " here has no WebRTC: the two phones meet over the second pipe"); }
  await Promise.all(VPS.map(vp => run(browser, vp, web, relay())));   /* side by side, a rendezvous each */
  await browser.close(); web.close();
  bad.forEach(b => console.log("FAIL  " + b)); console.log((bad.length ? "FAIL" : "PASS") + "  " + engine + " link" + (LIVE ? " (the real channel)" : PIPE ? " (no direct line)" : "") + "  " + good + " checks" + (bad.length ? ", " + bad.length + " failed" : "")); process.exit(bad.length ? 1 : 0);
})();
