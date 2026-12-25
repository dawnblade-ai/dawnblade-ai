/* ============================================================
   CRESCENDO — ui/about.js  ·  DawnUIAbout: WHAT IS THIS? (the front door, v9.22). One page for a person who was sent a link and has never
   heard of Dawnblade: what it is, what it costs (nothing), where to start, how to pass it on and how to tell us what was unclear.
   Loaded when it is asked for (ui/lazy.js, group "about"): the title's "What is this?" on a first visit, Settings > About Dawnblade after.
     facts(n)            the four things a stranger asks, in their order; `n` = how many heroes the page really has
     share(env, url)     -> Promise "shared" | "copied" | "shown" | "closed": the phone's own share sheet, else the clipboard, else the address is shown
     LINK(env)           the address to pass on: the page's own og:url, so a link made on any copy opens the front door and never a game
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIAbout = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){
"use strict";
var P = root.htmPreact || {}, html = P.html, HOME = "https://dawnblade-ai.github.io/dawnblade-ai/";
function facts(n){
  return [
    {k: "decks", i: "deck", h: n + " heroes, ready to play", p: "Each one comes with a real Silver Age deck, card for card. Nothing to build or buy."},
    {k: "foe", i: "power", h: "An opponent that plays to win", p: "The computer plays those same decks against you. A coach can say what it would do, and why."},
    {k: "rules", i: "judge", h: "The real rules", p: "The table knows the game\u2019s rulebook and only lets you make plays that are allowed, so you can learn by trying."},
    {k: "free", i: "check", h: "Free, and no account", p: "It runs in this browser, and without a connection after the first visit. Your wins are kept on this device."}
  ];
}
function LINK(env){ var m = env && env.document && env.document.querySelector && env.document.querySelector('meta[property="og:url"]'); return (m && m.getAttribute("content")) || HOME; }
function share(env, url){
  var nav = (env && env.navigator) || {}, copy = function(){
    if(!nav.clipboard || !nav.clipboard.writeText) return Promise.resolve("shown");
    try { return nav.clipboard.writeText(url).then(function(){ return "copied"; }, function(){ return "shown"; }); } catch(e){ return Promise.resolve("shown"); }
  };
  if(!nav.share) return copy();
  /* AbortError = the person closed the sheet: nothing to say. Any other refusal still leaves them a link */
  try { return nav.share({title: "Dawnblade", text: "Play the card game Flesh and Blood against the computer. Free, in your browser.", url: url}).then(function(){ return "shared"; }, function(e){ return e && e.name === "AbortError" ? "closed" : copy(); }); }
  catch(e){ return copy(); }
}
var SAID = {shared: "Thank you for passing it on.", copied: "Link copied. Paste it to a friend.", closed: ""};
function About(p){
  var F = root.DawnUIFlow, st = P.useState(""), said = st[0], setSaid = st[1], link = LINK(root);
  var pass = function(){ share(root, link).then(function(r){ setSaid(r === "shown" ? link : SAID[r]); }); };
  var row = function(b, i, t, small, on){ return html`<button class="mrow" data-tap data-b=${b} onClick=${on}><${F.Ico} n=${i}/><span class="t">${t}<small>${small}</small></span><${F.Ico} n="next"/></button>`; };
  return html`<div class="scr ab" data-b="about-page"><div class="frame">
    <div class="abs" data-b="about-body">
      <h1>What is Dawnblade?</h1>
      <p class="lead">A free place to play <b>Flesh and Blood</b>, the trading card game, against the computer.</p>
      <ul class="facts">${facts(F.catalog.list().length).map(function(f){ return html`<li data-b=${"fact-" + f.k}><${F.Ico} n=${f.i}/><div><h2>${f.h}</h2><p>${f.p}</p></div></li>`; })}</ul>
      <div class="doors">
        ${row("about-share", "share", "Send it to a friend", "A link to the front page, nothing about you", pass)}
        ${said ? html`<p class="said" role="status" data-b="about-said">${said}</p>` : null}
        ${row("about-ask", "log", "Tell us what was unclear", "A word, a button, a rule. Every note is read", p.onAsk)}
        ${row("about-rules", "book", "How to play", "A card, a turn, and what the signs mean", p.onRules)}
      </div>
      <div class="fine"><${F.Alpha} b="alpha-about"/><p><b>Alpha</b> means it is still being built: things change, and some of them will be wrong.</p><p>${F.NOTICE}</p></div>
    </div>
    <div class="foot"><${F.Thumb} onBack=${p.onBack}><button class="btn sec" data-tap data-b="about-play" onClick=${p.onPlay}>Pick a hero</button><button class="btn" data-tap data-b="about-tut" onClick=${p.onTutorial}>Tutorial</button></${F.Thumb}></div>
  </div></div>`;
}
return {About: About, facts: facts, share: share, LINK: LINK};
});
