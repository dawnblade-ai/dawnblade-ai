#!/usr/bin/env node
/* ============================================================
   THE HOME-SCREEN ICON — icons/icon.svg rasterized to the PNGs the page
   names in its <head> (apple-touch-icon 180x180, favicon 32x32) and
   app.webmanifest names (192, 512, maskable 512) — and the
   LINK PREVIEW (v6.57): icons/share.jpg, 1200x630, the card a messenger
   shows under a shared link (og:image; change its ?v= in both pages when the
   picture changes, or the messengers keep the old one). Its fonts are the page's own,
   read from PAGE_DEPS' @fontsource files (tools/page.js's deps); without
   them it refuses rather than ship a card in a fallback face.

   The art is ORIGINAL (decision C, CEO 2026-11-02): a blade in a rising
   sun, drawn in the page's own palette. No Legend Story Studios art or
   logos. The PNGs are committed, so the page needs no build step; rerun
   this only when icon.svg changes. Needs `playwright` resolvable by
   require (NODE_PATH=$(npm root -g)), like tools/page.js.
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const DIR = path.join(__dirname, "..", "icons");
/* the last three are app.webmanifest's: Android's icon and splash; `mask` shrinks the art into the circle a launcher may cut (its safe
   zone is the middle 80%) on the same ground */
const OUT = [["apple-touch-icon.png", 180], ["favicon-32.png", 32], ["icon-192.png", 192], ["icon-512.png", 512], ["icon-mask-512.png", 512, .84]];

(async () => {
  const svg = fs.readFileSync(path.join(DIR, "icon.svg"), "utf8");
  const browser = await chromium.launch();
  for(const [name, size, mask] of OUT){
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<html><body style="margin:0;background:#14100E">${mask ? `<style>svg{transform:scale(${mask})}</style>` : ""}${svg.replace(/width="180" height="180"/, `width="${size}" height="${size}"`)}</body></html>`);
    await page.screenshot({ path: path.join(DIR, name), clip: { x: 0, y: 0, width: size, height: size } });
    await page.close();
    console.log(`icons/${name} ${size}x${size}`);
  }
  /* THE LINK PREVIEW */
  const deps = process.env.PAGE_DEPS || "";
  const font = (pkg, file) => path.join(deps, "node_modules", "@fontsource", pkg, "files", file);
  const faces = [["Big Shoulders Display", 800, font("big-shoulders-display", "big-shoulders-display-latin-800-normal.woff2")],
                 ["Big Shoulders Display", 900, font("big-shoulders-display", "big-shoulders-display-latin-900-normal.woff2")],
                 ["Spline Sans", 500, font("spline-sans", "spline-sans-latin-500-normal.woff2")]];
  if(!deps || faces.some(f => !fs.existsSync(f[2]))){
    console.log("icons/share.jpg NOT written: set PAGE_DEPS to tools/page.js's deps (the @fontsource files)");
  } else {
    const css = faces.map(([fam, w, f]) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(f).toString("base64")}) format('woff2')}`).join("");
    /* THE FRONT DOOR (v9.22): the title's own poster (the name over a blade, the sun behind it), between two hands of cards that face each
       other. Everything drawn here is original: the cards are plain frames, never a printed card. The name and the line under it stay inside the
       middle 630 px, because half the messengers cut a preview to a square */
    const COL = {r: "#C8322B", y: "#FFD12E", b: "#2A6FD0"};
    const SIGN = {
      sword: '<path d="M50 6 L58 20 V66 H42 V20Z" fill="#F5F0E4"/><rect x="26" y="66" width="48" height="8" rx="3" fill="#D8A23E"/><rect x="46" y="74" width="8" height="18" fill="#8A6420"/><circle cx="50" cy="95" r="5" fill="#D8A23E"/>',
      shield: '<path d="M50 8 L88 20 V50 C88 74 70 88 50 95 C30 88 12 74 12 50 V20Z" fill="#26343a" stroke="#F5F0E4" stroke-width="5"/><path d="M50 22 V80 M26 44 H74" stroke="#D8A23E" stroke-width="5"/>',
      sun: '<circle cx="50" cy="52" r="20" fill="#F2C66E"/><g stroke="#F2C66E" stroke-width="6" stroke-linecap="round"><path d="M50 8V20M50 84V96M6 52H18M82 52H94M19 21L27 29M73 75L81 83M81 21L73 29M27 75L19 83"/></g>',
      bolt: '<path d="M58 4 L22 56 H46 L38 96 L80 40 H54Z" fill="#F2C66E"/>'};
    const card = (x, y, rot, pitch, sign, cost, pow, def, edge) => `<div class="c" style="left:${x}px;top:${y}px;transform:rotate(${rot}deg);--e:${edge}"><i style="background:${COL[pitch]}"></i><u>${cost}</u><svg viewBox="0 0 100 100">${SIGN[sign]}</svg><b>${pow}</b><s>${def}</s></div>`;
    const YOU = "#4FD8A4", OPP = "#B794FF";
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.setContent(`<html><head><style>${css}
      *{box-sizing:border-box} body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;background:radial-gradient(620px 460px at 50% 40%,#2b332c,#182226 55%,#0d1316)}
      .sun{position:absolute;left:664px;top:112px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#FFE7A8,#F2C66E 45%,#D8A23E 80%);box-shadow:0 0 90px 20px rgba(242,198,110,.4)}
      .rays{position:absolute;left:439px;top:-113px;width:600px;height:600px;opacity:.5}
      .w{position:absolute;left:0;right:0;text-align:center;font:900 214px/180px 'Big Shoulders Display';letter-spacing:.012em}
      .w1{top:34px;color:#F5F0E4;text-shadow:0 5px 0 rgba(0,0,0,.5)}
      .w2{top:244px;filter:drop-shadow(0 5px 0 rgba(0,0,0,.5))} .w2 span{background:linear-gradient(to bottom,#F2C66E 0 32%,#D8A23E 32% 70%,#8A6420);-webkit-background-clip:text;color:transparent}
      .bl{position:absolute;left:326px;top:213px;width:556px;height:32px;filter:drop-shadow(0 0 10px rgba(242,198,110,.7))}
      .s{position:absolute;left:0;right:0;top:452px;text-align:center;font:500 35px/44px 'Spline Sans';color:#F5F0E4}
      .f{position:absolute;left:0;right:0;top:560px;text-align:center;font:500 25px/30px 'Spline Sans';color:#B9B4A6}
      .c{position:absolute;width:216px;height:302px;border-radius:16px;background:linear-gradient(160deg,#2a383f,#151e22);border:4px solid #0a0e10;box-shadow:0 0 0 3px var(--e),0 18px 40px rgba(0,0,0,.6)}
      .c i{position:absolute;left:14px;right:14px;top:12px;height:10px;border-radius:5px}
      .c u{position:absolute;right:12px;top:32px;width:40px;height:40px;border-radius:50%;background:#0a0e10;color:#F5F0E4;text-decoration:none;font:800 28px/40px 'Big Shoulders Display';text-align:center}
      .c svg{position:absolute;left:48px;top:74px;width:112px;height:112px}
      .c b,.c s{position:absolute;bottom:14px;width:50px;height:50px;border-radius:12px;font:800 36px/50px 'Big Shoulders Display';text-align:center;text-decoration:none}
      .c b{left:14px;background:#D8A23E;color:#0a0e10}.c s{right:14px;background:#BFD0DB;color:#0a0e10;border-radius:12px 12px 25px 25px}
      </style></head><body>
      <svg class="rays" viewBox="-210 -210 420 420"><g stroke="#F2C66E" stroke-width="1.6" stroke-linecap="round"><path d="M0 -76V-196M0 76V196M54 -54L138 -138M-54 -54L-138 -138M54 54L138 138M-54 54L-138 138"/></g></svg>
      ${card(-96, 330, -34, "b", "sun", 0, 3, 3, YOU)}${card(4, 236, -20, "y", "shield", 1, 5, 3, YOU)}${card(108, 318, -5, "r", "sword", 2, 7, 3, YOU)}
      ${card(1080, 330, 34, "b", "bolt", 0, 3, 3, OPP)}${card(980, 236, 20, "y", "sword", 1, 5, 3, OPP)}${card(876, 318, 5, "r", "sun", 2, 7, 3, OPP)}
      <div class="sun"></div><div class="w w1">DAWN</div>
      <svg class="bl" viewBox="0 0 393 22" preserveAspectRatio="none"><circle cx="12" cy="11" r="4.5" fill="#D8A23E"/><rect x="14" y="9" width="30" height="4" rx="1.5" fill="#8A6420"/><rect x="42" y="2.5" width="7" height="17" rx="2.5" fill="#F2C66E"/><path d="M49 7H356L388 11L356 15H49Z" fill="#F5F0E4"/><path d="M52 11H352" stroke="#0A0E10" stroke-opacity=".28"/></svg>
      <div class="w w2"><span>BLADE</span></div>
      <div class="s">Play Flesh and Blood<br>against the computer</div><div class="f">Free · fan-made · no ads</div>
      </body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(DIR, "share.jpg"), type: "jpeg", quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630 } });
    await page.close();
    console.log("icons/share.jpg 1200x630");
  }
  await browser.close();
})();
