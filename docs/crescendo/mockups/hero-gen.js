#!/usr/bin/env node
/* ============================================================
   hero-gen.js — writes hero-1-yours.html and hero-2-theirs.html: the hero sheet is the REAL `DawnUIHero.Sheet` rendered to static
   HTML (preact-render-to-string) from the pinned pool's real decks, laid over the finished mat mockups (mat-1-yours.html,
   mat-2-theirs.html), so a mockup and the live page cannot drift. hero.css is a byte copy of ui/hero.css.
   USE   NODE_PATH=<deps>/node_modules node docs/crescendo/mockups/hero-gen.js          (deps: preact, preact-render-to-string, htm)
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..", "..");
const { h } = require("preact");
const renderToString = require("preact-render-to-string").render || require("preact-render-to-string");
const htm = require("htm");
const W = require(path.join(ROOT, "test/helpers/extract")).loadData();
const env = { ...W, DAWN_POOL: require(path.join(ROOT, "data/pool.js")), DAWN_CRKW: require(path.join(ROOT, "data/crkw.js")) };
Object.entries({ DawnParser: "parser", DawnCards: "cards", DawnGame: "game" }).forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
env.DawnCards.setCDN(env.CDN);
const html = htm.bind(h);
const SELF = { htmPreact: { html, h, useState: require("preact/hooks").useState } };
global.self = SELF;
SELF.DawnUICard = require(path.join(ROOT, "ui/card.js"));
SELF.DawnUIPanels = require(path.join(ROOT, "ui/panels.js"));
const H = require(path.join(ROOT, "ui/hero.js"));

fs.copyFileSync(path.join(ROOT, "ui/hero.css"), path.join(__dirname, "hero.css"));
function make(out, base, key, title) {
  let s = fs.readFileSync(path.join(__dirname, base), "utf8");
  s = s.replace(/<title>[^<]*<\/title>/, `<title>Dawnblade — ${title}</title>`).replace('<link rel="stylesheet" href="mat.css">', '<link rel="stylesheet" href="mat.css">\n<link rel="stylesheet" href="hero.css">');
  const sheet = renderToString(html`<${H.Sheet} m=${H.model(key, env)} onClose=${() => {}}/>`);
  const at = s.lastIndexOf("</div>\n</body>");
  if (at < 0) throw new Error(base + ": no stage end");
  s = s.slice(0, at) + `<div class="hs-layer">${sheet}</div>\n` + s.slice(at);
  fs.writeFileSync(path.join(__dirname, out), s); console.log("wrote", out, (s.length / 1024).toFixed(0) + " KB");
}
make("hero-1-yours.html", "mat-1-yours.html", "iyslander", "Hero 1 · your hero, from your board");
make("hero-2-theirs.html", "mat-2-theirs.html", "viserai", "Hero 2 · their hero, from their board");
