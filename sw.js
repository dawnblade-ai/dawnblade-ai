/* ============================================================
   sw.js — THE CACHE (S2, v8.56): a service worker, so a return visit downloads only what changed and the game
   plays offline. Served as authored (no build). Registered by ui/boot.js on https only — never on file://, never by
   index.html, which only sends an old link on.

   HOW A VERSION MOVES. VER below is STAMPED from data/site.js's APP_VER by tools/strip.js (one hand-kept copy;
   test/strip.test.js fails a stale stamp). The browser re-checks this file on every visit, byte for byte; a new
   VER is a new worker: it installs beside the old one, fills its own cache from the network, takes over
   (skipWaiting + clients.claim) and drops every older cache. The page that was open keeps the files it started
   with (one version, never a mix); the NEXT visit runs the new one.

   WHAT IT KEEPS. Install reads play.html itself and caches every <script src> and <link href> it names (the rel="dawn-later" files ui/lazy.js loads on
   demand and the AI worker included, and the font files the Google Fonts CSS names) — no hand list, so a new script tag is cached by construction (test/sw.test.js). Requests:
     a page (navigation)        cached play.html (the query string ignored); the network only when nothing is cached
     same-origin GET            cache first; a miss goes to the network and is kept in this version's cache
     the exact-version CDNs     cache first, kept (jsdelivr, unpkg, Google Fonts): their URLs never change content
     anything else              untouched: the Supabase referee, the card images (opaque, the browser's own cache
                                keeps them), every POST
   A FORCED RELOAD on a phone: close the tab (or the home-screen app) and open it twice; or Settings > Safari >
   Advanced > Website Data, remove the site.
   ============================================================ */
"use strict";
const VER = "9.96"; /* STAMPED by tools/strip.js from APP_VER — do not edit by hand */
const PREFIX = "dawnblade-";
const CACHE = PREFIX + VER;
const CDN_HOSTS = ["cdn.jsdelivr.net", "unpkg.com", "fonts.googleapis.com", "fonts.gstatic.com"];

/* every file a page names in <script src> / <link href> (stylesheets and icons), in order, without duplicates.
   Pure: test/sw.test.js runs it on play.html. A #fragment is never part of the file. */
function assetsOf(html){
  const out = [], re = /<(?:script|link)\b[^>]*?\b(?:src|href)="([^"#]+)[^"]*"[^>]*>/g;
  let m;
  while((m = re.exec(html))){
    const tag = m[0];
    if(/^<link/.test(tag) && /\brel="(?:preconnect|dns-prefetch)"/.test(tag)) continue;
    if(out.indexOf(m[1]) < 0) out.push(m[1]);
  }
  return out;
}

/* a CDN that hangs must not hold an install open forever: 10 s, then it is skipped like a refusal */
function cdnFetch(href){
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  const t = ac ? setTimeout(() => ac.abort(), 10000) : 0;
  return fetch(href, {mode: "cors", credentials: "omit", signal: ac ? ac.signal : undefined})
    .catch(() => null).then(r => { clearTimeout(t); return r; });
}

/* the font files a Google Fonts stylesheet names (url(https://fonts.gstatic.com/...)), without duplicates. Pure (test/sw.test.js).
   The page asks for them only after the CSS arrives, before this worker controls it: without this an offline second visit has no fonts.
   Google names every alphabet it holds (Greek, Cyrillic, Vietnamese ...) as a face of its own with a unicode-range, and a page downloads only
   the ones it draws. The game is in English, so only a face that holds the basic letters is kept, or one that says no range. */
function fontsOf(css){
  const out = [];
  String(css).split("@font-face").slice(1).forEach(face => {
    const range = /unicode-range:([^;}]*)/i.exec(face), m = /url\((["']?)(https:\/\/fonts\.gstatic\.com\/[^"')\s]+)\1\)/.exec(face);
    if(m && (!range || /U\+0000-00FF/i.test(range[1])) && out.indexOf(m[2]) < 0) out.push(m[2]);
  });
  return out;
}

const cacheable = (url, origin) => url.origin === origin || CDN_HOSTS.indexOf(url.hostname) >= 0;

if(typeof module === "object" && module.exports){
  module.exports = { VER, CACHE, CDN_HOSTS, assetsOf, fontsOf, cacheable };
} else {
  self.addEventListener("install", e => {
    e.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      /* cache: "no-cache" ASKS THE SERVER about every file (Pages serves max-age=600, and a new version must never be filled with old
         bytes), but a file this phone already holds comes back as a 304 with no body. It was "reload", which downloaded the whole game a
         second time on a first visit, and every unchanged file again at every release (V7). */
      const page = await fetch("play.html", {cache: "no-cache"});
      if(!page.ok) throw new Error("sw: play.html " + page.status);
      const html = await page.clone().text();
      await cache.put("play.html", page);
      const base = new URL("play.html", self.location.href);
      await Promise.all(assetsOf(html).map(async src => {
        const url = new URL(src, base);
        if(!cacheable(url, self.location.origin)) return;
        const same = url.origin === self.location.origin;
        /* a same-origin file must arrive (else this version does not install and the old one stays); a CDN that
           refuses (a network that blocks Google Fonts) is skipped: the page asks for it again, live */
        const res = same ? await fetch(url.href, {cache: "no-cache"})
                         : await cdnFetch(url.href);
        if(!res || !res.ok){ if(same) throw new Error("sw: " + url.href + " " + (res && res.status)); return; }
        if(url.hostname === "fonts.googleapis.com"){
          const css = await res.clone().text();
          await Promise.all(fontsOf(css).map(async f => { const r = await cdnFetch(f); if(r && r.ok) await cache.put(f, r); }));
        }
        await cache.put(url.href, res);
      }));
      await self.skipWaiting();
    })());
  });

  self.addEventListener("activate", e => {
    e.waitUntil((async () => {
      for(const k of await caches.keys()) if(k.indexOf(PREFIX) === 0 && k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })());
  });

  self.addEventListener("fetch", e => {
    const req = e.request;
    if(req.method !== "GET") return;
    const url = new URL(req.url);
    if(req.mode === "navigate"){
      if(url.origin !== self.location.origin) return;
      /* play.html from the cache (any query); any other page (index.html, 404.html) from the network,
         falling back to play.html offline */
      const isPlay = /\/play\.html$/.test(url.pathname);
      e.respondWith((async () => {
        const cache = await caches.open(CACHE);
        if(isPlay){
          const hit = await cache.match("play.html");
          if(hit) return hit;
        }
        try { return await fetch(req); }
        catch(err){ const hit = await cache.match("play.html"); if(hit) return hit; throw err; }
      })());
      return;
    }
    if(!cacheable(url, self.location.origin)) return;
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, {ignoreVary: true});
      if(hit) return hit;
      const res = await fetch(req);
      if(res.ok && res.type !== "opaque") cache.put(req, res.clone()).catch(() => {});
      return res;
    })());
  });
}
