/* ============================================================
   ui/story.js — DawnUIStory: THE OPENING (user, 2026-12-28: "Start the app with a tribute to LSS and the history of fab. Lay out our mission").
   Five moments over one sunrise: where Flesh and Blood came from, a thank-you to the people who made it, and what this place is for. It lies OVER
   the title, which loads behind it. Shown once to a phone that arrives by the front door; the sword on the title, and Settings, play it again.
   A friend's link, a sent game and a page with no time (`?pace=0`, the drives) go straight on.
     BEATS       {w: when and where, h: the line, p: under it}. EVERY FACT HERE HAS A SOURCE (`src`, never shown); no fact without one.
     due(env, q, owed) may it play by itself now?          told(env)  it has been seen
   A tap, Enter, Space or the right arrow goes on; Escape or Skip ends it; left alone it goes on by itself, but never past the last moment.
   With motion off nothing moves or goes on by itself.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIStory = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){
"use strict";
var KEY = "dawnui.story", STAY = 4600;
var BEATS = [
  {w: "Auckland, New Zealand", h: "Six people.\nOne small apartment.", p: "They were making a card game.", src: "cgccards.com/news/article/12478 (the team of six, December 2018)"},
  {w: "11 October 2019", h: "Welcome to Rathe", p: "The first cards reach the shops.", src: "cgccards.com/news/article/12478; wikipedia Flesh and Blood (card game)"},
  {w: "San Jose, November 2022", h: "The first\nWorld Championship", p: "364 players, face to face.", src: "icv2.com 52633; fabtcg.com crowning-first-world-champion"},
  {w: "In the flesh and blood", h: "Thank you,\nLegend Story Studios", p: "And everyone who ever brought a deck to a table.", src: "fabtcg.com, the studio's own mission: to bring people together in the flesh and blood"},
  {w: "Dawnblade", h: "Train here.\nFight face to face.", p: "Silver Age decks, a judge who knows the rules, an opponent that plays to win. Made by fans. No profit, no ads, ever.", src: "our own"}
];
function seen(env){ try { return (env || root).localStorage.getItem(KEY) === "1"; } catch(e){ return true; } }   /* a phone that keeps nothing would be told every time */
function told(env){ try { (env || root).localStorage.setItem(KEY, "1"); } catch(e){} }
/* `q` = the page's opening state (ui/app.js fromQuery); `owed` = a table or a saved game waits on this phone (v9.64: whoever came by a friend's link and
   had to open the page again met the opening on top of "Back to your table"). It plays another time */
function due(env, q, owed){ return !!q && q.screen === "f1" && q.pace == null && !owed && !seen(env); }
function still(){ try { return root.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e){ return false; } }

var P = root.htmPreact || {}, html = P.html;
function Story(p){
  var s = P.useState(0), at = s[0], b = BEATS[at], end = at === BEATS.length - 1, box = P.useRef(null), act = P.useRef(null);
  var close = function(){ told(); p.onEnd(); };
  act.current = {on: function(){ if(end) close(); else s[1](at + 1); }, close: close};
  P.useEffect(function(){
    var k = function(e){
      if(e.repeat || !/^(Enter| |ArrowRight|Escape|Tab)$/.test(e.key)) return;
      if(e.key === "Tab"){ e.preventDefault(); var all = box.current.querySelectorAll("button"), i = [].indexOf.call(all, root.document.activeElement); all[e.shiftKey ? (i > 0 ? i : all.length) - 1 : (i + 1) % all.length].focus(); return; }
      e.preventDefault(); e.stopImmediatePropagation(); var f = root.document.activeElement;
      if(e.key === "Escape" || (e.key !== "ArrowRight" && f && f.dataset && f.dataset.b === "story-skip")) act.current.close(); else act.current.on(); };
    root.addEventListener("keydown", k, true); if(box.current) box.current.focus({preventScroll: true});
    return function(){ root.removeEventListener("keydown", k, true); };
  }, []);
  P.useEffect(function(){ if(end || still()) return; var t = root.setTimeout(function(){ act.current.on(); }, STAY); return function(){ root.clearTimeout(t); }; }, [at]);
  return html`<div class="scr story" data-b="story" data-at=${at} role="dialog" aria-modal="true" aria-label="Dawnblade" tabindex="-1" ref=${box} onClick=${function(){ if(!end) act.current.on(); }}>
    <div class="sea" aria-hidden="true"><i class="glow"></i><i class="orb"></i><i class="edge"></i></div>
    <div class="say" key=${at} role="status"><span class="lab">${b.w}</span><h2>${b.h}</h2><p>${b.p}</p>${end ? html`<small>${root.DawnUIFlow.NOTICE}</small>` : null}</div>
    <div class="go"><span class="dots" aria-hidden="true">${BEATS.map(function(x, i){ return html`<i class=${i <= at ? "on" : ""}></i>`; })}</span>
      ${end ? html`<button class="btn" data-tap data-b="story-enter" onClick=${close}>Enter</button>` : html`<button class="link" data-tap data-b="story-skip" onClick=${function(e){ e.stopPropagation(); close(); }}>Skip</button>`}</div>
  </div>`;
}
return {KEY: KEY, BEATS: BEATS, STAY: STAY, due: due, seen: seen, told: told, Story: Story};
});
