#!/usr/bin/env node
/* ============================================================
   tools/ui-sound-drive.js — THE SOUND OF A MATCH, RENDERED (v9.17, W2, J97): ui/audio.js in a real browser, into an OfflineAudioContext.
   A sound cannot be looked at in a screenshot, so it is measured: every cue is played through the module's own graph (volume .5 and the
   compressor included) and the samples that would reach the speaker are read.
     EVERY CUE   is heard, starts and ends at rest (a jump is a click), and never clips
     THE CLIMB   link by link the ringing note is the ladder's, above the link before it, on both sides of the table; the first link rings none
     THE ENDS    a win's notes go up, a fall's go down, a draw's stand level; none of the three is louder than the win was
     A TOUCH     twenty in a row: no two neighbours are the same samples, none louder than the plain recipe
     THE WORST   a heavy blow on the eighth link with a dawn on top of it still does not clip
   RUN      node tools/ui-sound-drive.js [--engine chromium|webkit] [--wav <dir>]     --wav writes every sound as a file to listen to
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path");
const D = require("./ui-drive.js"), A = require("../ui/audio.js");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const RATE = 44100, LEAD = 1;   /* a compressor just switched on holds the first third of a second far down: everything is played a second in, as in a real game */

/* runs in the page: `plays` = [[atSec, name, opts]] on one table -> the samples. */
const RENDER = async ({ src, plays, secs, rate }) => {
  const m = { exports: {} }; new Function("module", "self", src)(m, window);
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, off = new Off(1, Math.ceil(secs * rate), rate);
  /* the module asks for a context, resumes it and reads its clock: the offline one stands at 0 while everything is laid down */
  const a = m.exports.create({ AudioContext: function(){ return off; }, storage: null, window: null });
  try { off.resume = null; } catch(e){}
  /* the noise is one random strip a page makes for itself: the same strip every time, or two renders of one recipe differ by a fifth */
  let z = 7; Math.random = () => ((z = z * 16807 % 2147483647) - 1) / 2147483646;
  a.unlock();
  const said = plays.map(([at, name, o]) => a.cue(name, Object.assign({}, o, { delayMs: at * 1000 })));
  const buf = await off.startRendering(), d = buf.getChannelData(0);
  let bin = ""; const u = new Uint8Array(new Float32Array(d).buffer); for(let i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
  return { said, pcm: btoa(bin) };
};
const pcm = r => { const b = Buffer.from(r.pcm, "base64"); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const peak = (d, a, b) => { let p = 0; for(let i = Math.max(0, a | 0); i < Math.min(d.length, b == null ? d.length : b | 0); i++) p = Math.max(p, Math.abs(d[i])); return p; };
/* how much of frequency f there is in a window (Goertzel, a Hann window) */
function tone(d, f, from, len){
  const n = Math.floor(len * RATE), s = Math.floor(from * RATE), w = 2 * Math.PI * f / RATE, c = 2 * Math.cos(w); let a = 0, b = 0;
  for(let i = 0; i < n; i++){ const x = (d[s + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / n)) + c * a - b; b = a; a = x; }
  return Math.sqrt(a * a + b * b - c * a * b) / n * 4;
}
/* the note standing in a window, of the ones it might be */
const loudest = (d, notes, from, len) => notes.map(f => [f, tone(d, f, from, len)]).sort((x, y) => y[1] - x[1])[0];
function wav(d){
  const b = Buffer.alloc(44 + d.length * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + d.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(d.length * 2, 40);
  for(let i = 0; i < d.length; i++) b.writeInt16LE(Math.max(-1, Math.min(1, d[i])) * 32767 | 0, 44 + i * 2);
  return b;
}

async function main(){
  const { chromium, webkit } = require("playwright"), pw = { chromium, webkit };
  const src = fs.readFileSync(path.join(__dirname, "..", "ui", "audio.js"), "utf8"), out = arg("--wav");
  if(out) fs.mkdirSync(out, { recursive: true });
  let bad = 0; const say = (ok, what) => { if(!ok) bad++; console.log((ok ? "  ok    " : "  FAIL  ") + what); };
  for(const engine of ["chromium", "webkit"].filter(e => !arg("--engine") || e === arg("--engine"))){
    console.log(engine);
    const browser = await D.launch(pw, engine), page = await browser.newPage();
    const play = async (name, plays, secs, code) => { const r = await page.evaluate(RENDER, { src: code || src, plays: plays.map(([t, n, o]) => [t + LEAD, n, o]), secs: secs + LEAD, rate: RATE }), d = pcm(r).subarray(LEAD * RATE); if(out) fs.writeFileSync(path.join(out, engine + "-" + name + ".wav"), wav(d)); return Object.assign(d, { said: r.said }); };

    const lv = {};
    for(const n of Object.keys(A.CUES)){
      const len = A.CUES[n].len / 1000, d = await play("cue-" + n, [[0, n, {}]], len + .5), p = lv[n] = peak(d), tail = peak(d, (len + .2) * RATE);
      if(!(p > .01 && p < 1 && tail < .004)) say(false, `${n}: peak ${p.toFixed(3)}, ${tail.toFixed(4)} left after it`);
    }
    say(true, "every cue: " + Object.keys(lv).map(n => n + " " + lv[n].toFixed(2)).join(" · "));

    for(const [who, dark] of [["yours", false], ["theirs", true]]){
      const L = A.LADDER[dark ? "dark" : "bright"], got = [], plays = [];
      for(let k = 1; k <= 8; k++) plays.push([(k - 1) * .6, k % 3 ? "hit3" : "hit7", { link: k, dark }]);
      const d = await play("chain-" + who, plays, 5.4);
      for(let k = 1; k <= 8; k++) got.push(loudest(d, L, (k - 1) * .6 + .05, .2));
      const notes = got.slice(1).map(x => x[0]);
      say(notes.join() === L.join(), `the climb (${who}): ${notes.join(" ")}`);
      const plain = await play("plain", [[0, "hit3", {}]], .6);
      say(L.every(f => tone(plain, f, .05, .2) < got[1][1] * .75), `the first link rings no note (${who})`);
      const clipped = peak(d); say(clipped < 1, `a chain of eight peaks at ${clipped.toFixed(2)}`);
    }

    /* where each of the ending's notes comes in: the first 40 ms window in which it reaches half of what it will */
    const enter = (d, f) => { const xs = []; for(let t = .3; t < 2; t += .02) xs.push([t, tone(d, f, t, .08)]); const top = Math.max(...xs.map(x => x[1])); return +xs.find(x => x[1] >= top * .5)[0].toFixed(2); };
    const win = await play("end-win", [[0, "ko", {}]], 2.8), fell = await play("end-fell", [[0, "fell", {}]], 3), drawn = await play("end-drawn", [[0, "drawn", {}]], 2.8);
    const up = [523, 659, 784, 1047].map(f => enter(win, f)), down = [494, 392, 330].map(f => enter(fell, f)), flat = [294, 440].map(f => enter(drawn, f));
    say(up.every((t, i) => !i || t >= up[i - 1]) && up[3] > up[0], "a win's notes go up: " + up.join(" "));
    say(down[0] + .15 < down[1] && down[1] + .15 < down[2], "a fall's go down: " + down.join(" "));
    say(Math.abs(flat[0] - flat[1]) <= .04, "a draw's stand level: " + flat.join(" "));
    say(peak(fell) <= peak(win) && peak(drawn) <= peak(win), `none louder than the win: ${[win, fell, drawn].map(d => peak(d).toFixed(2)).join(" ")}`);
    say([523, 659, 784, 1047].every(f => tone(fell, f, .9, .3) < tone(win, f, .9, .3) / 4), "nothing of the dawn's chord is in a fall");

    const still = src.replace(/var VARY = \{[^\n]*\};/, "var VARY = {};"); if(still === src) say(false, "the unvaried recipe could not be made (VARY moved)");
    for(const n of ["tap", "select", "slap", "block", "hit3"]){
      const row = Array.from({ length: 20 }, (_, i) => [i * .2, n, {}]), d = await play("twenty-" + n, row, 4.1), p = await play("plain-" + n, row, 4.1, still), was = peak(p), cut = (i, x) => (x || d).subarray(Math.round((i * .2 + .005) * RATE), Math.round((i * .2 + .1) * RATE));
      let same = 0; for(let i = 1; i < 20; i++){ const a = cut(i - 1), b = cut(i); let diff = 0; for(let k = 0; k < a.length; k++) diff = Math.max(diff, Math.abs(a[k] - b[k])); if(diff < was * .02) same++; }
      /* the variation only turns a sound DOWN (`vary`). Judged by the middle one of the twenty: the loudest is where a burst of noise happened to meet a wave */
      const mid = x => Array.from({ length: 20 }, (_, i) => peak(cut(i, x))).sort((a, b) => a - b)[10], now = mid(d), plain = mid(p);
      say(!same && now <= plain * 1.02, `twenty of ${n}: ${same} alike, the middle one peaks at ${now.toFixed(3)} (unvaried ${plain.toFixed(3)})`);
    }
    const worst = await play("worst", [[0, "hit7", { link: 8 }], [.02, "thud", {}], [.26, "ko", {}]], 3);
    say(peak(worst) < 1, "the worst pile-up peaks at " + peak(worst).toFixed(2));
    await browser.close();
  }
  console.log(bad ? bad + " finding(s)" : "clean"); process.exit(bad ? 1 : 0);
}
if(require.main === module) main().catch(e => { console.error(e); process.exit(2); });
