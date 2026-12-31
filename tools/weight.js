#!/usr/bin/env node
/* tools/weight.js - what play.html costs a first-time visitor: every local <script src> / <link href> it loads
   (plus local @import / url() files its CSS pulls), raw bytes and gzip bytes, per file and in total.
   S3: <link rel="dawn-later"> files (ui/lazy.js loads them when asked) are listed apart as ON DEMAND.
   Usage: node tools/weight.js [--json] [--page play.html]   (CDN and data: URLs are not ours and are skipped). */
"use strict";
var fs = require("fs"), path = require("path"), zlib = require("zlib");
var ROOT = path.resolve(__dirname, "..");

function localRefs(html) {
  var out = [], re = /<(?:script|link)\b[^>]*?\b(?:src|href)="([^"#?]+)[^"]*"[^>]*>/g, m;
  while ((m = re.exec(html))) {
    var u = m[1];
    if (/^(?:[a-z]+:)?\/\//i.test(u) || /^data:/i.test(u)) continue;
    if (/\brel="(?:preconnect|dns-prefetch)"/.test(m[0])) continue;
    if (/\brel="dawn-later"/.test(m[0])) continue;   /* S3: loaded on demand (ui/lazy.js), not by a first visit */
    out.push(u);
  }
  return out;
}
function cssRefs(css, dir) {
  css = css.replace(/url\(\s*(["'])data:[\s\S]*?\1\s*\)/g, "");   /* inline SVGs hold url(%23id) fragments */
  var out = [], re = /(?:@import\s+(?:url\()?|url\()\s*["']?([^"')\s]+)["']?/g, m;
  while ((m = re.exec(css))) {
    var u = m[1];
    if (/^(?:[a-z]+:)?\/\//i.test(u) || /^data:/i.test(u) || u[0] === "#" || /^%23/.test(u)) continue;
    out.push(path.posix.normalize(path.posix.join(dir, u.split(/[?#]/)[0])));
  }
  return out;
}
function measure(page) {
  var html = fs.readFileSync(path.join(ROOT, page), "utf8");
  var seen = {}, files = [], queue = localRefs(html);
  while (queue.length) {
    var f = queue.shift();
    if (seen[f]) continue; seen[f] = 1;
    var p = path.join(ROOT, f);
    if (!fs.existsSync(p)) { files.push({ file: f, raw: 0, gz: 0, missing: true }); continue; }
    var buf = fs.readFileSync(p);
    files.push({ file: f, raw: buf.length, gz: zlib.gzipSync(buf).length });
    if (/\.css$/.test(f)) queue = queue.concat(cssRefs(buf.toString("utf8"), path.posix.dirname(f)));
  }
  var sum = function (k) { return files.reduce(function (a, x) { return a + x[k]; }, 0); };
  /* S3: what waits for the player to ask (<link rel="dawn-later">): counted apart, never in the first visit */
  var later = [], lre = /<link rel="dawn-later"[^>]*?\bhref="([^"#?]+)"/g, lm;
  while ((lm = lre.exec(html))) {
    var lb = fs.existsSync(path.join(ROOT, lm[1])) ? fs.readFileSync(path.join(ROOT, lm[1])) : null;
    later.push({ file: lm[1], raw: lb ? lb.length : 0, gz: lb ? zlib.gzipSync(lb).length : 0, missing: !lb });
  }
  var lsum = function (k) { return later.reduce(function (a, x) { return a + x[k]; }, 0); };
  /* V7: what stands between a first visit and a title it can tap: the page itself, its sheets and the script tags without `defer` */
  var late = {}, dre = /<script src="([^"]+)" defer>/g, dm;
  while ((dm = dre.exec(html))) late[dm[1]] = 1;
  /* a sheet for a wide window (`media="(min-width:…)"`, v9.20): a phone fetches it last and draws without waiting for it. It still counts in the total */
  var wre = /<link rel="stylesheet" href="([^"]+)" media="\(min-width:\d+px\)">/g;
  while ((dm = wre.exec(html))) late[dm[1]] = 1;
  /* a sheet that waits for the engine's screens (`data-late`, v9.80) */
  var lre2 = /<link rel="stylesheet" href="([^"]+)" media="print" data-late /g;
  while ((dm = lre2.exec(html))) late[dm[1]] = 1;
  var early = files.filter(function (x) { return /\.(js|css)$/.test(x.file) && !late[x.file]; }), esum = function (k) { return early.reduce(function (a, x) { return a + x[k]; }, 0); };
  var title = { files: early, raw: esum("raw") + Buffer.byteLength(html), gz: esum("gz") + zlib.gzipSync(html).length };
  return { page: page, title: title, files: files, count: files.length, raw: sum("raw"), gz: sum("gz"), later: { files: later, raw: lsum("raw"), gz: lsum("gz") } };
}
module.exports = { measure: measure };
if (require.main === module) {
  var args = process.argv.slice(2), pi = args.indexOf("--page");
  var r = measure(pi >= 0 ? args[pi + 1] : "play.html");
  if (args.indexOf("--json") >= 0) console.log(JSON.stringify(r, null, 1));
  else {
    r.files.slice().sort(function (a, b) { return b.raw - a.raw; }).forEach(function (x) {
      console.log(String(x.raw).padStart(9), String(x.gz).padStart(9), x.file + (x.missing ? "  MISSING" : ""));
    });
    console.log(String(r.raw).padStart(9), String(r.gz).padStart(9), "TOTAL (" + r.count + " files, " + r.page + ")");
    console.log(String(r.title.raw).padStart(9), String(r.title.gz).padStart(9), "BEFORE THE TITLE (" + r.title.files.length + " files and the page; the rest arrives behind it)");
    console.log(String(r.later.raw).padStart(9), String(r.later.gz).padStart(9), "ON DEMAND (" + r.later.files.length + " files, not in the first visit)");
  }
}
