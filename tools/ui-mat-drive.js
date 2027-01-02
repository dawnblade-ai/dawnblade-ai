#!/usr/bin/env node
/* ============================================================
   tools/ui-mat-drive.js — THE TWO BOARDS AT EVERY PHONE SIZE (v9.13; user, 2026-12-24: "review the layout at every phone size and make
   sure the cards are perfectly spaced. Use the faded hero art for the playmat, make sure it is orientated in the correct way as it would
   be irl"). play.html, a real table with every zone staged full (piles, a pitch of three, an arsenal, the Marked card, a soul or Arakni's
   Agents, two counters on a weapon, their weapon spent), both boards at each size of SIZES, asserted on element boxes, never a picture:
     SPACING  down the mat all six gaps between rows are one number, and the margins at both ends (header to first row, last row to the mat's
              edge) are that number too; across it the same; never tighter than the least gap; every card one size
     CLEAR    every zone on the mat, the mat on the page, nothing off the screen (the life bar above included), no two zones on each other, and no
              stamp, count, counter or tag on another one; a label fits its zone; no text under 11 px; every tap 44 px or more
     FACING   going first your board is the page on the left and its outer column (legs, arsenal, banished) is the screen's left edge; going
              second it is the page on the right and the outer column is the right edge (J604). Your head is always at the top, theirs at the foot
     TURNED   the art lies the way the cards on it lie: on the left a quarter turn clockwise (feet toward the screen's left edge, where its player
              sits), on the right a quarter turn the other way; it covers the mat from edge to edge
     FACE     for every hero of the format, the face lies in the open strip between Head and Graveyard: on the mat, and not under the middle row
   RUN      node tools/ui-mat-drive.js [--engine chromium|webkit] [--vp 360x740] [--part 1/4] [--first 0|1] [--shots <dir>] [--art]      DEPS as tools/ui-drive.js
            WebKit is slow here: run its four parts side by side (--engine webkit --part 1/4 ... 4/4), --first 0 and then --first 1
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path");
const { pathToFileURL } = require("url");
const D = require("./ui-drive.js");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
/* the visible page, in CSS px: small and old phones, the 360 px Androids, folded phones, every iPhone width, each with the browser's bars and
   (the taller of a pair) as the whole screen; then the largest phones, a small tablet and a desktop window, where the mat stays a mat */
const SIZES = ["320x568", "344x780", "360x560", "360x640", "360x740", "360x800", "375x548", "375x629", "375x667", "375x812", "384x740", "390x664", "390x699",
  "390x844", "393x660", "393x852", "402x681", "402x874", "412x732", "412x915", "414x719", "414x896", "420x912", "430x740", "430x932", "440x763", "440x956", "768x1024", "1180x620", "1280x800"]
  .filter((s, i) => (!arg("--vp") || arg("--vp").split(",").includes(s)) && (!arg("--part") || i % +arg("--part").split("/")[1] === +arg("--part").split("/")[0] - 1)).map(s => s.split("x").map(Number));
const PAIRS = [["boltyn", "arakni", 0], ["arakni", "dash", 0], ["boltyn", "arakni", 1], ["arakni", "dash", 1]].filter(x => !arg("--first") || x[2] === +arg("--first"));   /* a soul facing the Agents; two weapons; each going first and going second */

/* runs in the page: fill both sides (a drive's staging of real cards from each deck, no rule), then one real move so the page draws it */
const STAGE = () => { const st = DawnUIApp.session().state();
  [0, 1].forEach(i => { const sd = st.sides[i], take = n => sd.deck.splice(0, n);
    sd.grave = (sd.grave || []).concat(take(12)); sd.banish = (sd.banish || []).concat(take(2)); sd.pitch = (sd.pitch || []).concat(take(3));
    if(!sd.arsenal) sd.arsenal = take(1)[0];
    if(sd.heroKey === "boltyn" || sd.heroKey === "prism") sd.soul = take(2);
    sd.marked = true;
    const w = sd.gear.find(g => !["head", "chest", "arms", "legs"].includes(DawnGame.slotOf(g).z));
    sd.counters = Object.assign({}, sd.counters, { [w.uid]: { rust: 1, steam: 2 } }); if(i === 1) w.used = true; }); };

/* runs in the page: every measure of one board */
const LOOK = ([who, second]) => {
  const pg = document.querySelector(".mat-page." + who), q = s => pg.querySelector(s), bad = [], W = innerWidth, H = innerHeight;
  const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const name = e => (e.getAttribute("data-b") || e.className || e.tagName).toString().replace("mat-" + who + "-", "");
  const cross = (a, b) => Math.min(Math.min(a.r, b.r) - Math.max(a.l, b.l), Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const f = x => +x.toFixed(1), one = a => Math.max(...a) - Math.min(...a) <= 0.7;
  const cloth = R(q(".cloth")), head = R(q(".mh")), page = R(pg), zone = {};
  pg.querySelectorAll(".mz").forEach(e => { zone[name(e)] = R(e); });
  /* SPACING */
  const G = DawnUIMat, at = k => { const p = G.place(k, who, !!second); return zone[k] && { ...p, box: zone[k] }; }, all = G.CELLS.map(at);
  const rows = [], cols = []; all.forEach(z => { rows[z.row] = z.box; cols[z.col] = z.box; });
  const down = [rows[0].t - head.b].concat(rows.slice(1).map((r, i) => r.t - rows[i].b), [cloth.b - rows[6].b]);
  const side = [cols[0].l - cloth.l].concat(cols.slice(1).map((c, i) => c.l - cols[i].r), [cloth.r - cols[2].r]);
  if(!one(down)) bad.push("the gaps down the mat differ: " + down.map(f)); if(!one(side)) bad.push("the gaps across the mat differ: " + side.map(f));
  if(Math.min(...down) < 6.4) bad.push("the rows are " + f(Math.min(...down)) + " px apart"); if(Math.min(...side) < 9.4) bad.push("the columns are " + f(Math.min(...side)) + " px apart");
  if(!one(all.map(z => z.box.w)) || !one(all.map(z => z.box.h))) bad.push("the zones are not one size");
  all.forEach(z => { if(Math.abs(z.box.t - rows[z.row].t) > 0.6 || Math.abs(z.box.l - cols[z.col].l) > 0.6) bad.push("a zone is off its row or column"); });
  /* FACING: the outer column is the screen's edge the player sits at, whoever went first (J604); your own rows never move */
  const left = (who === "you") !== !!second, mid = z => (z.l + z.r) / 2, out = (a, b) => left ? mid(zone[a]) < mid(zone[b]) : mid(zone[a]) > mid(zone[b]);
  if(!pg.classList.contains(left ? "l" : "r")) bad.push("the board is drawn for the other side");
  if(!out("arsenal", "hero") || !out("legs", "head") || !out("banish", "gy") || !out("hero", "mark")) bad.push("the arsenal, the legs and the banished zone are not at the outer edge");
  if((zone.head.t < zone.gy.t) !== (who === "you")) bad.push("the board stands on its head");
  /* CLEAR */
  if(cloth.l < page.l - .1 || cloth.r > page.r + .1 || cloth.b > page.b + .1 || cloth.t < page.t - .1) bad.push("the mat leaves its page");
  const zs = Object.entries(zone);
  zs.forEach(([k, z], i) => { if(z.l < cloth.l || z.r > cloth.r || z.b > cloth.b || z.t < head.b - .1) bad.push(k + " leaves the mat");
    zs.slice(i + 1).forEach(([n, y]) => { if(cross(z, y) > 0.5 && !(k + n).includes("soul")) bad.push(k + " lies on " + n); }); });
  const marks = [...pg.querySelectorAll(".vis .st,.cnt,.ctr,.fd,.zl.bl")];
  marks.forEach((e, i) => { const a = R(e); if(a.l < 0 || a.r > W || a.b > H) bad.push(name(e) + " leaves the screen");
    marks.slice(i + 1).forEach(o => { const c = cross(a, R(o)); if(c > 1) bad.push(`"${e.textContent}" (${name(e.closest(".mz"))}) lies on "${o.textContent}" (${name(o.closest(".mz"))}) by ${f(c)} px`); }); });
  document.querySelectorAll(".bout .side, .bout .por, .bout .life, .bout .opp-hn, .bout [data-b]").forEach(e => { const a = R(e); if(a.w && (a.l < -.5 || a.r > W + .5)) bad.push("the bout's " + name(e) + " leaves the screen: " + f(a.l) + ".." + f(a.r)); });
  pg.querySelectorAll(".zl,.fd,.ctr,.cnt,.mt h2,.mn span,.st").forEach(e => { const fs = parseFloat(getComputedStyle(e).fontSize); if(fs < 11) bad.push(name(e) + " is set in " + fs + " px"); });
  pg.querySelectorAll(".zl:not(.bl)").forEach(e => { const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), z = R(e); if(t.width > z.w - 3) bad.push(`"${e.textContent}" fills its zone`); });
  pg.querySelectorAll("[data-tap]").forEach(e => { const a = R(e); if(!a.w && matchMedia("(min-width:1180px) and (min-height:600px)").matches && e.closest(".dots,[data-b^=dot-]")) return; if(a.w < 43.9 || a.h < 43.9) bad.push("the tap on " + name(e) + " is " + f(a.w) + "x" + f(a.h)); });
  /* TURNED: a quarter turn, the same as the cards'. The matrix sends the picture's "up" to the right (yours) or to the left (theirs) */
  const cart = q(".cart"), want = left ? 1 : -1, up = e => { const m = new DOMMatrix(getComputedStyle(e).transform), k = Math.hypot(m.a, m.b); return [Math.round(-m.c / k * 100) / 100 + 0, Math.round(-m.d / k * 100) / 100 + 0]; };
  if(!cart) bad.push("no art on the mat"); else {
    if(up(cart).join() !== [want, 0].join()) bad.push("the art's up points " + up(cart) + ", wanted " + [want, 0]);
    [...pg.querySelectorAll(".mc:not(.spent) .cd")].forEach(e => { if(up(e).join() !== up(cart).join()) bad.push("a card lies another way than the mat"); });
    const a = R(cart); if(a.l > cloth.l + .6 || a.r < cloth.r - .6 || a.t > cloth.t + .6 || a.b < cloth.b - .6) bad.push("the art does not cover the mat");
    /* FACE */
    const seen = cart.style.getPropertyValue("--face"), mw = cloth.w, strip = [side[0] * .3, side[0] + cols[0].w + side[1]], out = [];
    HEROES.map(h => h.k).forEach(k => { cart.style.setProperty("--face", G.clothOf(k, "x").face); const cs = getComputedStyle(cart), bh = parseFloat(cs.backgroundSize.split(" ")[1]), bw = parseFloat(cs.backgroundSize), m = /(-?[\d.]+)px\)?$/.exec(cs.backgroundPositionY || cs.backgroundPosition), y = m ? +m[1] : NaN;
      const at = G.clothOf(k, "x").face * bh + y; if(!(at > strip[0] && at < strip[1])) out.push(k + " " + f(at));
      if(!(y <= 0 && bh + y >= mw && bw >= cloth.h)) out.push(k + ": the picture ends on the mat"); });
    cart.style.setProperty("--face", seen); if(out.length) bad.push("a face under the cards (open strip " + strip.map(f) + "): " + out.join(", "));
  }
  return { bad: [...new Set(bad)], card: f(all[0].box.w) + "x" + f(all[0].box.h), down: f(down[1]), side: f(side[1]) };
};

(async () => {
  const pw = require("playwright"), engines = arg("--engine") ? [arg("--engine")] : ["chromium", "webkit"], shots = arg("--shots"), art = process.argv.includes("--art");
  if(shots) fs.mkdirSync(shots, { recursive: true });
  let fails = 0;
  for(const engine of engines){
    const browser = await D.launch(pw, engine);
    await Promise.all(PAIRS.map(async ([hero, foe, first]) => {
      const errors = [], { page: P, context } = await D.openPage(pw, browser, engine, SIZES[0], pathToFileURL(D.PLAY).href + `?hero=${hero}&foe=${foe}&seed=2&first=${first}&pace=0&pitch=0`, errors, art);
      await P.waitForSelector(".stage .bout", { timeout: 20000 }); await D.settle(P); await P.evaluate(STAGE);
      for(let k = 0; k < 40; k++){ if(await P.evaluate(() => { const s = DawnUIApp.session(), a = s.suggest(); return !!a && !s.submit(a); })) break; await P.waitForTimeout(80); }
      await P.waitForTimeout(200); await P.evaluate(() => { try { DawnUIApp.director().tapThrough(); } catch(e){} }); await D.settle(P);
      for(const [w, h] of SIZES){
        await P.setViewportSize({ width: w, height: h });
        for(const who of ["you", "opp"]){
          await P.evaluate(x => DawnUIApp.pager().go(x), who);   /* on a computer both boards stand beside the table and nothing turns (v9.97) */
          await P.waitForFunction(x => (matchMedia("(min-width:1180px) and (min-height:600px)").matches || Math.abs(document.querySelector('[data-b="page-' + x + '"]').getBoundingClientRect().left) < .3) && document.querySelector(".stage").clientWidth === innerWidth, who, { timeout: 8000 });
          await P.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
          const o = await P.evaluate(LOOK, [who, first]), tag = `${engine} ${w}x${h} ${who === "you" ? hero : foe} (${who}${first ? ", going second" : ""})`;
          if(shots) await P.screenshot({ path: path.join(shots, `mat-${engine}-${who === "you" ? hero : foe}-${w}x${h}-${who}${first ? "-2nd" : ""}.png`) });
          if(o.bad.length){ fails++; console.log("FAIL " + tag + "\n     " + o.bad.join("\n     ")); }
          else console.log(`ok   ${tag}: cards ${o.card}, ${o.down} apart down, ${o.side} across`);
        }
      }
      if(errors.length){ fails++; console.log("FAIL " + engine + " " + hero + (first ? " second" : "") + ": " + errors.slice(0, 3).join(" | ")); }
      await context.close();
    }));
    await browser.close();
  }
  console.log(fails ? `ui-mat-drive: ${fails} FAILED` : "ui-mat-drive: all PASS"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
