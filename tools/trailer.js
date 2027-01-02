#!/usr/bin/env node
/* tools/trailer.js — THE GAME, FILMED (v9.97): the clips for docs/ALPHA-ANNOUNCE.md, taken from the real page (a still is a frame of one: ffmpeg -ss).

   HOW IT FILMS. A screen recorder on a slow machine drops frames. Here the browser owns no clock: this tool does. Chromium's headless shell
   draws one frame when it is asked to (HeadlessExperimental.beginFrame) and its time moves by one frame and no more (virtual time), so the
   film is as smooth as the page on a good computer, however long a frame takes to draw. Timers, transitions and the announcer all go by it.
   The mouse in the wide film is drawn by this tool (a headless browser shows none) and is a real mouse to the page: what it hovers, opens.

   WHO PLAYS. The engine, on both sides (sparring.js): the hand goes to the card the AI is about to play, then the move is sent.

   THE PICTURES SHOW LEGEND STORY STUDIOS' CARD ART. They go to the user and are never committed.

   RUN   node tools/trailer.js --out <dir> [--film wide|tall] [--scene front,game,words,end] [--hero dorinthea --foe kayo --seed 12 --turns 1,2,24,25] [--fps 30]
   DEPS  as tools/ui-drive.js, and ffmpeg */
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process"), { pathToFileURL } = require("url");
const pw = require("playwright"), D = require("./ui-drive.js");
const ROOT = path.join(__dirname, ".."), argv = process.argv.slice(2);
const arg = (n, d) => argv.includes(n) ? argv[argv.indexOf(n) + 1] : d;
const OUT = path.resolve(arg("--out", ".")), FPS = +arg("--fps", 30), FILM = arg("--film", "wide");
const SIZE = { wide: { vp: [1440, 810], px: 1920, mouse: true }, tall: { vp: [405, 720], px: 1080, mouse: false } }[FILM];
const shell = () => { const base = "/opt/pw-browsers"; const d = fs.readdirSync(base).filter(x => /^chromium_headless_shell-\d+$/.test(x)).sort().pop(); return path.join(base, d, "chrome-headless-shell-linux64", "chrome-headless-shell"); };

/* ---------- the camera ---------- */
async function camera(){
  const browser = await pw.chromium.launch({ executablePath: process.env.TRAILER_SHELL || shell(), args: ["--enable-begin-frame-control", "--run-all-compositor-stages-before-draw", "--disable-threaded-animation", "--disable-threaded-scrolling", "--disable-checker-imaging", "--disable-image-animation-resync"] });
  const root = await browser.newBrowserCDPSession(), errors = [];
  /* ui-drive's openPage asks a browser for a context and a page; the page has to be born with its frames in our hands */
  const fake = { newContext: async o => {
    const scale = SIZE.px / SIZE.vp[0], known = new Set((await root.send("Target.getBrowserContexts")).browserContextIds);
    const c = await browser.newContext({ ...o, deviceScaleFactor: scale, ...(SIZE.mouse ? {} : { isMobile: true, hasTouch: true }) });
    const id = (await root.send("Target.getBrowserContexts")).browserContextIds.find(x => !known.has(x));
    const make = async () => { const born = c.waitForEvent("page"); await root.send("Target.createTarget", { url: "about:blank", browserContextId: id, width: SIZE.vp[0], height: SIZE.vp[1], enableBeginFrameControl: true }); return born; };
    return new Proxy(c, { get: (t, k) => k === "newPage" ? make : typeof t[k] === "function" ? t[k].bind(t) : t[k] });
  } };
  const cam = { errors, n: 0, on: null, base: null, t: 0, page: null, at: [SIZE.vp[0] * .5, SIZE.vp[1] * 1.1], close: () => browser.close() };
  cam.open = async (query, init) => {
    cam.at = [SIZE.vp[0] * .5, SIZE.vp[1] * 1.1];
    const opened = await D.openPage(pw, fake, "chromium", SIZE.mouse ? [...SIZE.vp, "desktop"] : SIZE.vp, "about:blank", errors, true, "try{" + (init || "") + "}catch(e){};(" + hand + ")(" + SIZE.mouse + ")");
    cam.page = opened.page; cam.cdp = await opened.context.newCDPSession(opened.page); cam.t = 0;
    const r = await cam.cdp.send("Emulation.setVirtualTimePolicy", { policy: "pause" }); cam.base = r.virtualTimeTicksBase;
    cam.page.goto(pathToFileURL(path.join(ROOT, "play.html")).href + query).catch(e => errors.push(String(e)));
  };
  /* one frame: time moves by 1/fps, then the picture is drawn; with the film rolling it is kept */
  cam.frame = async ms => {
    const step = ms || 1000 / FPS, spent = new Promise(r => cam.cdp.once("Emulation.virtualTimeBudgetExpired", r));
    await cam.cdp.send("Emulation.setVirtualTimePolicy", { policy: "pauseIfNetworkFetchesPending", budget: step, maxVirtualTimeTaskStarvationCount: 100000 }); await spent;
    cam.t += step; cam.n++;
    const r = await cam.cdp.send("HeadlessExperimental.beginFrame", { frameTimeTicks: cam.base + cam.t, interval: step, ...(cam.on || cam.want ? { screenshot: { format: "jpeg", quality: 96 } } : {}) });
    if(r.screenshotData) cam.last = Buffer.from(r.screenshotData, "base64");
    if(cam.on && cam.last && !cam.on.stdin.write(cam.last)) await new Promise(ok => cam.on.stdin.once("drain", ok));
  };
  cam.leap = async s => { for(let t = 0; t < s; t += .25) await cam.frame(250); };   /* off camera: time in big steps */
  cam.run = async (s, each) => { const n = Math.max(1, Math.round(s * FPS)); for(let i = 0; i < n; i++){ if(each) await each((i + 1) / n); await cam.frame(); } };
  cam.until = async (fn, a, max = 20) => { for(let i = 0; i < max * FPS; i++){ const v = await cam.page.evaluate(fn, a).catch(() => null); if(v) return v; await cam.frame(); } throw new Error("waited " + max + " s of film for " + String(fn).slice(0, 120)); };
  cam.roll = name => { cam.on = cp.spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-vf", "scale=" + (FILM === "wide" ? "1920:1080" : "1080:1920") + ":flags=lanczos", "-r", String(FPS), path.join(OUT, name)], { stdio: ["pipe", "inherit", "inherit"] }); };
  cam.cut = async () => { const f = cam.on; cam.on = null; if(f){ f.stdin.end(); await new Promise(r => f.on("close", r)); } };
  cam.still = async name => { cam.want = true; cam.last = null; for(let i = 0; i < 40 && !cam.last; i++) await cam.frame(); cam.want = false; if(cam.last) fs.writeFileSync(path.join(OUT, name + ".jpg"), cam.last); };
  /* the hand: it goes to a place in a soft line, and the page's own mouse with it */
  cam.go = async (to, s = .55) => {
    const a = cam.at.slice(), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    await cam.run(s, async k => { const e = ease(k); cam.at = [a[0] + (to[0] - a[0]) * e, a[1] + (to[1] - a[1]) * e]; await cam.hand(); });
  };
  cam.hand = async kind => { if(SIZE.mouse) cam.page.mouse.move(cam.at[0], cam.at[1]).catch(() => {}); await cam.page.evaluate(([x, y, k]) => window.__hand && window.__hand(x, y, k), [...cam.at, kind || ""]).catch(() => {}); };
  cam.box = q => cam.page.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getBoundingClientRect().width > 4); if(!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
  cam.tap = async (q, s) => {
    const b = await cam.box(q); if(!b) return false;
    await cam.go(b, s); await cam.hand("down"); await cam.run(.1); await cam.page.evaluate(q => [...document.querySelectorAll(q)].find(x => x.getBoundingClientRect().width > 4).click(), q); await cam.hand("up"); return true;
  };
  return cam;
}
/* runs in the page: the drawn mouse (wide) or the touch ring (tall), over everything, in nobody's way */
function hand(mouse){
  let el = null;
  window.__hand = (x, y, kind) => {
    if(!el){
      el = document.createElement("div"); el.setAttribute("aria-hidden", "true"); el.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;will-change:transform";
      el.innerHTML = mouse ? '<svg width="26" height="30" viewBox="0 0 26 30" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))"><path d="M2 2 L2 23 L7.6 18.2 L11.4 27 L15.4 25.3 L11.6 16.7 L19 16.2 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'
        : '<i style="position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.28);box-shadow:0 0 0 2px rgba(255,255,255,.7);opacity:0;transform:scale(1.3);transition:opacity .16s,transform .16s"></i>';
      document.documentElement.appendChild(el);
    }
    el.style.transform = "translate(" + x + "px," + y + "px)";
    if(!mouse && kind){ const i = el.firstChild; i.style.opacity = kind === "down" ? 1 : 0; i.style.transform = kind === "down" ? "scale(1)" : "scale(1.3)"; }
  };
}

/* ---------- the scenes ---------- */
const HERO = arg("--hero", "dorinthea"), FOE = arg("--foe", "kayo"), SEED = arg("--seed", "12"), FIRST = arg("--first", "0");
const SCENES = {
  /* one take: the title, two heroes, the versus screen, the first hand. The deal is the one the game below is played with */
  async front(c){
    await c.open("", 'localStorage.setItem("dawnui.story","1");Math.random=function(){return ' + (+SEED + .5) + '/1e9}'); await c.until(() => !!document.querySelector('[data-b="play"]')); await c.run(.6);
    c.roll(FILM + "-1-front.mp4"); await c.run(1.9); await c.tap('[data-b="play"]', .8); await c.until(() => !!document.querySelector('[data-b="sel-grid"]')); await c.run(.5);
    if(SIZE.mouse) for(const h of ["viserai", "enigma", "briar"]) { await c.go(await c.box('[data-b="sel-' + h + '"]'), .42); await c.run(.12); }
    await c.tap('[data-b="sel-' + HERO + '"]', .5); await c.run(.7); await c.tap('[data-b="sel-' + FOE + '"]', .6); await c.run(.6); await c.tap('[data-b="sel-fight"]', .6);
    await c.until(() => !!document.querySelector('[data-b="shuffle"]:not([disabled])')); await c.run(1.9); await c.tap('[data-b="shuffle"]', .6);
    await c.until(() => document.querySelectorAll('.handrow [data-uid]').length > 3); await c.run(2.2); await c.cut();
  },
  /* one game between two engines: the turns in --turns are filmed, the others are played with the camera off */
  async game(c){
    const turns = arg("--turns", "1,2,24,25").split(",").map(Number);
    await c.open("?hero=" + HERO + "&foe=" + FOE + "&seed=" + SEED + "&first=" + FIRST + "&search=0", 'localStorage.setItem("dawnui.speed","' + arg("--speed", "quick") + '")'); await c.until(() => window.DawnUIApp && DawnUIApp.session && DawnUIApp.session() && DawnUIApp.session().state(), null, 30);
    let over = false, shot = -1;
    for(let guard = 0; guard < 4000 && !over; guard++){
      const r = await c.page.evaluate(() => {
        const s = DawnUIApp.session(), st = s.state(), busy = !!DawnUIApp.director().depth(); if(st.over) return { over: true, turn: st.turn };
        if(busy || DawnJudge.waitingOn(st) !== 0) return { turn: st.turn };
        const a = DawnSparring.act(st, 0, {}); window.__next = a; if(!a) return { turn: st.turn };
        const uid = a.uid != null ? a.uid : a.card && a.card.uid != null ? a.card.uid : Array.isArray(a.uids) ? a.uids[0] : null;
        const e = uid != null && [...document.querySelectorAll('.stage [data-uid="' + uid + '"]')].find(x => x.getBoundingClientRect().width > 4) || document.querySelector('[data-b="primary"]');
        const b = e ? e.getBoundingClientRect() : null; return { turn: st.turn, t: a.t, uid, at: b ? [b.left + b.width / 2, b.top + b.height / 2] : null };
      });
      const want = turns.includes(r.turn) || r.over;
      if(want && !c.on && !r.over){ shot = r.turn; c.roll(FILM + "-" + (r.turn < 9 ? "2" : "4") + "-turn" + String(r.turn).padStart(2, "0") + ".mp4"); } else if(c.on && !r.over && r.turn !== shot) { await c.cut(); continue; }
      if(r.over){ await c.run(arg("--tail", 6)); await c.cut(); over = true; break; }
      if(r.t){
        if(c.on && r.at){ await c.go(r.at, r.uid != null ? .5 : .3); if(r.uid != null) await c.run(.35); await c.hand("down"); await c.run(.08); }
        await c.page.evaluate(() => { DawnUIApp.session().submit(window.__next); }); await c.hand("up"); if(c.on) await c.run(.3); else await c.leap(.25);
      } else await c.frame(c.on ? 0 : 250);
      if(guard % 200 === 0) console.log("   turn " + r.turn + ", " + c.n + " frames");
    }
    await c.still(FILM + "-after");
  },
  /* what the cut left out, on a dark page */
  async words(c){
    await c.open("", 'localStorage.setItem("dawnui.story","1")'); await c.until(() => !!document.querySelector('[data-b="play"]')); await c.run(.8);
    await c.page.evaluate(([t, big]) => { const e = document.createElement("div"); e.textContent = t; e.style.cssText = "position:fixed;inset:0;z-index:9999;display:grid;place-content:center;text-align:center;background:radial-gradient(90% 70% at 50% 45%,#16262b,#0b1215);color:#F4EFE3;text-transform:uppercase;letter-spacing:.02em;font:800 " + big + "px 'Big Shoulders Display',sans-serif"; document.documentElement.appendChild(e); },
      [arg("--later", "Twenty-three turns later"), SIZE.mouse ? 64 : 40]);
    c.roll(FILM + "-3-later.mp4"); await c.run(1.5); await c.cut();
  },
  /* the last picture: the title, and where its doors were, where to find it */
  async end(c){
    await c.open("", 'localStorage.setItem("dawnui.story","1");localStorage.setItem("dawnblade.crescendo.last",\'{"hero":"' + HERO + '","foe":"' + FOE + '"}\')'); await c.until(() => !!document.querySelector('[data-b="play"]'));
    await c.page.evaluate(wide => { const r = [...document.querySelectorAll('[data-b="lead-tut"],[data-b="play"]')].map(e => e.getBoundingClientRect()).sort((a, b) => a.top - b.top)[0], stage = document.querySelector(".stage");
      stage.querySelectorAll('button,a,[data-b="version"],.foot,.links,.fan').forEach(e => { if(!e.matches('[data-b="band"]') && !e.closest(".wm")) e.style.visibility = "hidden"; });
      const e = document.createElement("div"); e.style.cssText = "position:fixed;z-index:9999;left:" + (wide ? r.left : 0) + "px;top:" + (r.top + 4) + "px;" + (wide ? "" : "width:100vw;text-align:center;") + "color:#F4EFE3;font-family:'Big Shoulders Display',sans-serif";
      e.innerHTML = '<b style="display:block;font-size:' + (wide ? 44 : 38) + 'px;line-height:1.1;text-transform:uppercase">Play it in your browser</b><b style="display:block;font-size:' + (wide ? 32 : 29) + 'px;color:#E9B44C;margin-top:8px">dawnblade-ai.github.io/dawnblade-ai</b><span style="display:block;font:' + (wide ? 17 : 15) + "px/1.5 'Spline Sans',sans-serif;opacity:.85;margin-top:14px" + '">Free. No account, no ads.<br>Fan-made, not affiliated with Legend Story Studios.</span>';
      document.documentElement.appendChild(e); }, SIZE.mouse);
    await c.run(.5); c.roll(FILM + "-5-end.mp4"); await c.run(5); await c.cut(); await c.still(FILM + "-end");
  }
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(), c = await camera();
  for(const s of arg("--scene", "front,game,words,end").split(",")){ console.log(s); await SCENES[s](c); console.log("  done, " + c.n + " frames, " + ((Date.now() - t0) / 1000).toFixed(0) + " s"); }
  /* one film out of the takes, in the order of their numbers, with a breath of cross-fade between them */
  const takes = fs.readdirSync(OUT).filter(f => new RegExp("^" + FILM + "-\\d-.*\\.mp4$").test(f)).sort();
  if(takes.length > 1){
    const len = f => +cp.execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(OUT, f)]), X = .35; let at = 0, last = "0:v", fl = "";
    takes.forEach((f, i) => { if(!i){ at = len(f); return; } fl += "[" + last + "][" + i + ":v]xfade=transition=fade:duration=" + X + ":offset=" + (at - X).toFixed(3) + "[v" + i + "];"; last = "v" + i; at += len(f) - X; });
    cp.execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...takes.flatMap(f => ["-i", path.join(OUT, f)]), "-filter_complex", fl.slice(0, -1), "-map", "[" + last + "]", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(OUT, "dawnblade-" + FILM + ".mp4")]);
    console.log("dawnblade-" + FILM + ".mp4, " + at.toFixed(1) + " s");
  }
  if(c.errors.length) console.log("page errors:", c.errors.slice(0, 5));
  await c.close();
})().catch(e => { console.error(e); process.exit(1); });
