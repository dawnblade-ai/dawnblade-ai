/* ============================================================
   THE PAGE, OFFLINE. Every ui drive (tools/ui-*.js) opens the REAL play.html in a real browser; a sandbox whose proxy blocks the CDNs
   would show it a blank page. `makeAnswer(depsDir())` answers what the page asks other servers for, out of npm packages, by `page.route`:
   the page itself is not changed by a byte.

   WHAT IS ANSWERED
     cdnjs react / react-dom, unpkg htm / peerjs, jsdelivr supabase-js   the npm package, at the version the URL names (another one is an error)
     fonts.googleapis.com css2, fonts.gstatic.com                       generated @font-face over the @fontsource files
     any picture or font from any other host                            a 5:7 grey PNG / an empty 200
   Anything ELSE that leaves the page is a 404 and an error, so a new external dependency fails a drive by its name.

   DEPS (outside the repo, which keeps ZERO dependencies)
     npm install --prefix "$PAGE_DEPS" --save-exact htm@3.1.1 react@18.2.0 \
       react-dom@18.2.0 peerjs@1.5.4 @supabase/supabase-js@2.115.0 \
       @fontsource/big-shoulders-display @fontsource/spline-sans \
       @fontsource/spline-sans-mono @fontsource/caveat @fontsource-variable/noto-serif
   Without the fonts the page falls back to system fonts, and a row that measures a width can FAIL for the sandbox's reason.
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

/* play.html loads min/ (tools/strip.js): a drive always plays the sources as they stand now */
{ const was = require("./strip.js").write().stale; if(was.length) console.error("min/ was stale; rewrote " + was.length + " (commit them)"); }
const DEFAULT_DEPS = "/tmp/claude-0/-home-user-dawnblade-ai/0e392574-df59-5e28-9290-d593d0b10def/scratchpad/pagedeps";
const depsDir = () => process.env.PAGE_DEPS || DEFAULT_DEPS;

/* ---------- the stand-ins ---------- */

/* A flat grey PNG at card proportions (5:7), so a card image takes the
   room a real one would. Built by hand: CRC and deflate are all a PNG needs. */
function grayPng(w, h){
  const T = new Uint32Array(256).map((_, n) => { let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = ~0; for(const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const chunk = (type, data) => {
    const t = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), s = Buffer.alloc(4);
    n.writeUInt32BE(data.length); s.writeUInt32BE(crc(t));
    return Buffer.concat([n, t, s]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 0;
  const raw = Buffer.alloc((w + 1) * h, 0x55); for(let y = 0; y < h; y++) raw[y * (w + 1)] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

/* ---------- the routing table ---------- */

const FONT_FAMILIES = {   // Google family -> [npm package, file slug]
  "Big Shoulders Display": ["@fontsource/big-shoulders-display", "big-shoulders-display"],
  "Spline Sans":           ["@fontsource/spline-sans", "spline-sans"],
  "Spline Sans Mono":      ["@fontsource/spline-sans-mono", "spline-sans-mono"],
  "Caveat":                ["@fontsource/caveat", "caveat"],   /* the pad of games won */
  /* the hand's names: play.html asks Google for the 87.5% wide cut, which only the VARIABLE package holds (one file, every width and weight) */
  "Noto Serif":            ["@fontsource-variable/noto-serif", "noto-serif", "noto-serif-latin-wdth-normal.woff2"],
};
const CDN_PKG = { "react": "react", "react-dom": "react-dom" };

/* Returns answer(url, resourceType) -> {status, contentType, body} | {error}. */
function makeAnswer(deps){
  const nm = (...p) => path.join(deps, "node_modules", ...p);
  const png = grayPng(50, 70);
  const read = f => fs.readFileSync(f);
  const ok = (contentType, body) => ({ status: 200, contentType, body });
  const TYPES = { ".js": "text/javascript", ".woff2": "font/woff2", ".css": "text/css", ".json": "application/json" };

  /* a package file, after checking the version the page asked for is the one installed */
  const pkgFile = (pkg, want, rel) => {
    const pj = nm(pkg, "package.json");
    if(!fs.existsSync(pj)) return { error: `${pkg} is not installed under ${deps} (see the header of tools/page.js)` };
    const have = JSON.parse(read(pj)).version;
    if(want && have !== want) return { error: `the page asks for ${pkg}@${want} but ${deps} holds ${have}` };
    const f = nm(pkg, rel);
    if(!fs.existsSync(f)) return { error: `${pkg}@${have} has no file ${rel}` };
    return ok(TYPES[path.extname(f)] || "application/octet-stream", read(f));
  };

  const fontCss = url => {
    const q = new URL(url).searchParams, out = [];
    for(const fam of q.getAll("family")){
      const [name, spec] = fam.split(":"), meta = FONT_FAMILIES[name];
      const weights = ((spec || "").match(/wght@([\d;]+)/) || [, "400"])[1].split(";");
      if(!meta || !fs.existsSync(nm(meta[0], "package.json"))) continue;
      if(meta[2]){ out.push(`@font-face{font-family:'${name}';font-style:normal;font-weight:100 900;font-stretch:62.5% 100%;font-display:swap;src:url(https://fonts.gstatic.com/s/${meta[2]}) format('woff2');}`); continue; }
      for(const w of weights)
        out.push(`@font-face{font-family:'${name}';font-style:normal;font-weight:${w};font-display:swap;` +
          `src:url(https://fonts.gstatic.com/s/${meta[1]}-latin-${w}-normal.woff2) format('woff2');}`);
    }
    return ok("text/css", Buffer.from(out.join("\n")));
  };

  return function answer(url, type, body){
    const u = new URL(url), h = u.hostname;
    let m;
    if(h === "cdnjs.cloudflare.com" && (m = u.pathname.match(/^\/ajax\/libs\/([^/]+)\/([\d.]+)\/(.+)$/)) && CDN_PKG[m[1]]){
      return pkgFile(CDN_PKG[m[1]], m[2], m[3]);
    }
    if(h === "unpkg.com" && (m = u.pathname.match(/^\/((?:@[^/]+\/)?[^@/]+)@([\d.]+)\/(.+)$/))) return pkgFile(m[1], m[2], m[3]);
    if(h === "cdn.jsdelivr.net" && (m = u.pathname.match(/^\/npm\/((?:@[^/]+\/)?[^@/]+)@([\d.]+)\/(.+)$/))) return pkgFile(m[1], m[2], m[3]);
    if(h === "fonts.googleapis.com") return fontCss(url);
    if(h === "fonts.gstatic.com"){
      const file = path.basename(u.pathname), slug = file.replace(/-latin-.*$/, "");
      const meta = Object.values(FONT_FAMILIES).find(x => x[1] === slug);
      const f = meta && nm(meta[0], "files", file);
      return f && fs.existsSync(f) ? ok("font/woff2", read(f)) : ok("font/woff2", Buffer.alloc(0));
    }
    /* a picture by its name too: WebKit labels one asked for while the page is closing "ping", not "image" (a reload under the art preloader) */
    if(type === "image" || /\.(webp|png|jpe?g)$/i.test(u.pathname)) return ok("image/png", png);
    if(type === "font") return ok("font/woff2", Buffer.alloc(0));
    /* the Ranked door asks who is looking while it is on the glass (v9.91): nobody is. Every other question to the server is a drive's own to answer */
    if(/\/functions\/v1\/table$/.test(u.pathname) && /"op":"looking"/.test(body || "")) return ok("application/json", Buffer.from('{"ok":true,"ranked":0}'));
    if(/\/functions\/v1\/table$/.test(u.pathname) && /"op":"cup".*"do":"line"/.test(body || "")) return ok("application/json", Buffer.from('{"ok":true,"n":0}'));      /* and nobody waits for a ranked tournament (v9.94) */
    if(/\/functions\/v1\/table$/.test(u.pathname) && /"op":"daily"/.test(body || "")) return ok("application/json", Buffer.from('{"ok":false,"refused":"unavailable"}'));      /* nor does anybody count the Daily (v9.95) */
    return { status: 404, contentType: "text/plain", body: Buffer.from("offline harness: unrouted"),
             error: `unrouted external request: ${url}` };
  };
}

module.exports = { makeAnswer, depsDir };
