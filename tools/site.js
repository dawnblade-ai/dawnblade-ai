#!/usr/bin/env node
/* tools/site.js - S6, hosting-ready: copy exactly the files play.html needs into ONE folder, so the game can be hosted
   anywhere as a small static site (any web server, any bucket; the repo itself is never needed).
   Usage: node tools/site.js --out <dir> [--json]      (the folder is created; it must be empty or new)
   WHAT GOES IN (one list, from tools/weight.js's reader, so a new <script>/<link> is carried by construction):
     play.html + every file a first visit loads (scripts, styles, icons, the CSS's own url()s)
     + the rel="dawn-later" files ui/lazy.js loads on demand (multiplayer modules, the AI worker) and app.webmanifest with the icons it names
     + sw.js (ui/boot.js registers it; it is not a tag) + .nojekyll
     + a generated index.html: a 1 KB redirect to play.html, query and hash kept. (The repo's index.html is the CLASSIC
       board, 790 KB, a regression harness the site does not ship.)
   NEVER: test/ tools/ docs/ server/ data other than the pool, or any markdown. Prints the file count and bytes.
   Check it: serve the folder and `node tools/livecheck.js --url http://localhost:<port>/` (the load rows; the server-table
   rows need the live function, so they are the live site's). Point it at the folder's play.html with `--load-only`:
   `node tools/livecheck.js --url http://localhost:<port>/play.html --load-only` (the page answers, its version, every
   <script src> answers, and the live function's build equals the page's; the two-phone drive plays the classic board and is
   the live site's). */
"use strict";
var fs = require("fs"), path = require("path"), zlib = require("zlib");
var weight = require("./weight.js");
var ROOT = path.resolve(__dirname, "..");
var PAGE = "play.html", EXTRA = ["sw.js", ".nojekyll"];
var INDEX = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Dawnblade</title>' +
  '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#11171A">' +
  '<script>location.replace("play.html"+location.search+location.hash);</script>' +
  '<noscript><meta http-equiv="refresh" content="0; url=play.html"></noscript></head>' +
  '<body><p><a href="play.html">Dawnblade</a></p></body></html>\n';

/* the served paths, in a stable order: [{file, from}] (from = the repo path, null = generated) */
function plan() {
  var m = weight.measure(PAGE), seen = {}, out = [];
  function add(file, from) { if (!seen[file]) { seen[file] = 1; out.push({ file: file, from: from === undefined ? file : from }); } }
  add(PAGE);
  m.files.forEach(function (f) { add(f.file); });
  m.later.files.forEach(function (f) { add(f.file);
    /* the install manifest names its own icons (play.html does not) */
    if (/\.webmanifest$/.test(f.file)) JSON.parse(fs.readFileSync(path.join(ROOT, f.file), "utf8")).icons.forEach(function (i) { add(i.src); }); });
  EXTRA.forEach(function (f) { add(f); });
  add("index.html", null);
  return out;
}
function build(dir) {
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) throw new Error("site: " + dir + " is not empty");
  var files = plan(), raw = 0, gz = 0;
  files.forEach(function (x) {
    var buf = x.from === null ? Buffer.from(INDEX) : fs.readFileSync(path.join(ROOT, x.from));
    var to = path.join(dir, x.file);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, buf);
    raw += buf.length; gz += zlib.gzipSync(buf).length;
  });
  return { dir: dir, count: files.length, raw: raw, gz: gz, files: files.map(function (x) { return x.file; }) };
}
module.exports = { plan: plan, build: build, INDEX: INDEX };
if (require.main === module) {
  var args = process.argv.slice(2), oi = args.indexOf("--out");
  if (oi < 0 || !args[oi + 1]) { console.error("usage: node tools/site.js --out <dir> [--json]"); process.exit(2); }
  var r;
  try { r = build(path.resolve(args[oi + 1])); } catch (e) { console.error(e.message); process.exit(1); }
  if (args.indexOf("--json") >= 0) console.log(JSON.stringify(r, null, 1));
  else console.log("site: " + r.count + " files, " + r.raw + " bytes raw, " + r.gz + " bytes gzip -> " + r.dir);
}
