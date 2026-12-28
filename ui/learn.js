/* ============================================================
   ui/learn.js — DawnUILearn: LEARNING THE GAME (v9.18, W3; J111, J114). Two pieces for someone who has never played:
     Corners({card})   a real card with its four numbers said in words, each beside the same mark the table stamps on every card. The tutorial's
                       first tip (ui/tips.js, key "card") shows it once with a card out of the player's own hand; the rules sheet shows it too.
     Rules({onClose, onTutorial, bare})   "Learn the rules in two minutes" and the menu's "How to play" (`bare`: the sheet alone, inside the menu's screen): HOW TO PLAY (the card, a turn, the signs) and KEYWORDS.
                       It used to open on 130 definitions out of the Comprehensive Rules, "A layer with the attack ability is an attack-proxy" first.
   The turn's sentences are the tutorial's own (`TIPS` in ui/tips.js), so there is one wording. GLOSS is the plain word for each keyword the decks
   here print, always beside the rule's own text, never in place of it; `test/ui-learn.test.js` fails when a deck prints a keyword with none.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUILearn = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {}, html = P.html;

/* ---- the four corners ---- */
/* the four rows are ui/tips.js CORNERS; the sheet's card is one of the deck this player last sat down with */
function sampleOf(){
  try { var F = root.DawnUIFlow, C = F.catalog, h = (F.readLast() || {}).hero, k = C.byKey(h) ? h : C.list()[0].k; return root.DawnUITips.sample(C.info(k).groups.map(function(g){ return g.card; })); } catch(e){ return null; }
}
function Corners(p){
  var K = root.DawnUICard, T = root.DawnUITips, c = p.card; if(!T.teaches(c)) return null;
  var st = function(x){ return html`<span class=${"st " + x.cls} aria-hidden="true">${c[x.k]}</span>`; };
  return html`<div class="cnr" data-b="corners">
    <${K.Face} card=${c} cls="cnr-cd" place="none" muid=${"cnr-" + (c.uid || c.name)} b="corners-card">${T.CORNERS.map(st)}</${K.Face}>
    <ul>${T.CORNERS.map(function(x){ return html`<li class=${K.pitchClass(c)} data-b=${"corner-" + x.k}>${st(x)}<span><b>${x.t}</b><i>${x.at}</i><em>${x.s}</em></span></li>`; })}</ul></div>`;
}

/* ---- the rules sheet ---- */
var TURN = ["ap", "pitch", "goagain", "defend", "equip", "reaction", "arsenal", "intellect"];   /* a turn, in the order you meet it: keys of ui/tips.js TIPS */
var GLOSS = {
  "Attack": "Written on weapons and allies: use it, and this card attacks.",
  "Battleworn": "After it blocks, its defense drops by 1.",
  "Blade Break": "After it blocks, it is destroyed. One use.",
  "Dominate": "You can block it with at most one card from your hand.",
  "Go again": "When it resolves you gain an action point, so you can play another.",
  "Legendary": "A deck may hold only one of it.",
  "Arcane Barrier": "When arcane damage would hit you, you may pay its number to prevent that much.",
  "Boost": "As you play it, you may banish the top card of your deck. If that was a Mechanologist card, this gets go again.",
  "Temper": "After it blocks, its defense drops by 1. At 0 it is destroyed.",
  "Blood Debt": "While it lies in your banished zone, you lose 1 life at the end of each of your turns.",
  "Phantasm": "Block it with a non-Illusionist attack action card of 6 or more power, and it is destroyed.",
  "Spectra": "It can be attacked, and it is destroyed the moment it is.",
  "Spellvoid": "When arcane damage would hit you, you may destroy it to prevent as much as its number.",
  "Essence": "Your deck may hold cards of the kind it names, as if your hero were one.",
  "Heave": "At the end of your turn, if it is in your hand, you may pay its number to put it face up in your arsenal and create that many Seismic Surges.",
  "Ward": "When damage would hit you, it is destroyed and prevents as much as its number.",
  "Overpower": "You can block it with at most one action card.",
  "Piercing": "Block it with equipment, and it gets as much more power as its number.",
  "Stealth": "Does nothing by itself. Other cards look for it.",
  "Crank": "As it enters the table, you may take a steam counter off it to gain an action point.",
  "Guardwell": "After it blocks, its defense is used up: it drops to 0.",
  "Cloaked": "You put it on face down.",
  "Meld": "Pay its cost twice and you may play both halves.",
  "Unlimited": "A deck may hold any number of it.",
  "Watery Grave": "When it goes from the table to your graveyard, it lies there face down.",
  "Suspense": "It enters with 2 suspense counters and loses one at the start of each of your turns. With none left, it is destroyed.",
  "Usurp": "As you play it, destroy a Runechant if you can. If you do, it gets +2 power.",
  "Crush": "The effect after it happens if the attack deals 4 or more damage.",
  "Reprise": "The effect after it happens if the defender blocked with a card from hand.",
  "Rupture": "The effect after it happens if it is the fourth attack of its chain or later.",
  "Surge": "The effect after it happens if it deals the damage it names.",
  "Solflare": "The effect after it happens when you charge it to your hero's soul.",
  "Unity": "The effect after it happens when it blocks together with a card from hand.",
  "High Tide": "The effect after it happens if there are 2 or more blue cards in your pitch zone.",
  "Quickstrike": "The effect after it happens if it has go again.",
  "Intimidate": "They banish a random card from their hand, face down. It comes back at the end of the turn.",
  "Opt": "Look at that many cards on top of your deck. Put each back on the top or the bottom, in any order.",
  "Reload": "If your arsenal is empty, you may put a card from your hand there, face down.",
  "Charge": "Put a card from your hand into your hero's soul.",
  "Freeze": "It cannot be played or used until it thaws.",
  "Awaken": "Turn a double-faced card to its back.",
  "Clash": "Both players show the top card of their deck. The higher power wins.",
  "Amp": "Your next arcane damage this turn is that much bigger.",
  "Transcend": "The card goes to its owner's hand, turned to its other side.",
  "Mark": "That hero is marked until the next time an opponent hits them. Some cards look for it.",
  "Retrieve": "You may pay 1 resource to equip that card.",
  "Steal": "You take control of it.",
  "Sharpen": "Put a +1 power counter on it. At the end of the turn, all of its +1 power counters come off.",
  "Traverse": "Turn a double-faced card to its other side.",
  "Fusion": "As you play it, you may show a card of the kind it names from your hand. Doing so fuses it, and the card says what that adds.",
  "Specialization": "Only the hero it names may have it in their deck.",
  "Material": "The effect after it works while this card lies under another.",
  "Transform": "Put the card under a permanent, which takes its place.",
  "Ephemeral": "It cannot start in your deck, and it leaves the game instead of going to a graveyard.",
  "Flow": "The effect after it happens if you have played a card of that element this turn.",
  "The Crowd Cheers / The Crowd Boos": "A cheer or a boo does nothing by itself. Other cards look for it."
};
function Glyphs(p){ var G = root.DawnUIPanels && root.DawnUIPanels.Glyphs; return G ? html`<${G} s=${p.s}/>` : String(p.s == null ? "" : p.s).replace(/\{([a-z])\}/gi, "$1"); }
/* the marks a player meets that are not on a card's corner, each drawn with the table's own piece */
function signs(){
  return [
    [html`<svg class="ico"><use href="#i-ap"/></svg>`, "An action point. One attack or action spends it."],
    [html`<span class="coin">1</span>`, "A resource you have pitched and not spent yet."],
    [html`<span class="lit"></span>`, "A green edge: you can play this card now."],
    [html`<span class="duo"><i></i><i></i></span>`, "Green is you, purple is them. The half that glows has the move."],
    [html`<${Glyphs} s="{r}"/>`, "In a card's text: one resource."],
    [html`<${Glyphs} s="{d}"/>`, "In a card's text: defense."]
  ];
}
function Row(p){ var r = p.r, g = GLOSS[r.n]; return html`<div class="rl"><b>${r.n}</b><i>CR ${r.r}</i>${g ? html`<p class="say">${g}</p>` : null}<p class=${g ? "cr" : ""}><${Glyphs} s=${r.t == null ? "" : r.t}/></p></div>`; }
function Rules(p){
  var F = root.DawnUIFlow, T = root.DawnUITips, rows = (root.DAWN_CRKW && root.DAWN_CRKW.rows) || [];
  var st = P.useState("play"), tab = st[0], setTab = st[1], list = P.useRef(null);
  P.useEffect(function(){ var k = function(e){ if(e.key === "Escape"){ e.preventDefault(); p.onClose(); } }; root.addEventListener("keydown", k); return function(){ root.removeEventListener("keydown", k); }; }, []);
  var go = function(t){ return function(){ setTab(t); if(list.current) list.current.scrollTop = 0; }; };
  var card = tab === "play" ? sampleOf() : null, by = {}; ((T && T.TIPS) || []).forEach(function(t){ by[t.key] = t; });
  var here = rows.filter(function(r){ return GLOSS[r.n]; }).sort(function(a, b){ return a.n < b.n ? -1 : 1; }), rest = rows.filter(function(r){ return !GLOSS[r.n]; });
  var sheet = html`<div class="sheet mn" data-b="rules-sheet" role="dialog" aria-modal="true" aria-label="How to play" ref=${(root.DawnUIMenu || {}).dlg}>
      <div class="mh"><h2>The rules</h2><button class="ib dk" aria-label="Close" data-tap data-b="rules-close" onClick=${p.onClose}><${F.Ico} n="x"/></button></div>
      <div class="seg rltabs" role="tablist" aria-label="The rules" onKeyDown=${(root.DawnUIMenu || {}).tabKeys}>${[["play", "How to play"], ["words", "Keywords"]].map(function(x){ return html`<button role="tab" class=${tab === x[0] ? "on" : ""} aria-selected=${tab === x[0] ? "true" : "false"} data-tap data-b=${"rules-" + x[0]} onClick=${go(x[0])}>${x[1]}</button>`; })}</div>
      <div class="mb rl-list" data-b="rules-list" ref=${list}>
        ${tab === "play" ? html`
          <p class="rl-goal">Two heroes fight. Bring theirs to 0 life and you win.</p>
          ${card ? html`<h3>A card</h3><${Corners} card=${card}/>` : null}
          <h3>A turn</h3><ol class="rl-turn">${TURN.map(function(k){ var t = by[k]; return t ? html`<li data-b=${"turn-" + k}><b>${t.title}</b><p>${t.line}</p></li>` : null; })}</ol>
          <h3>The signs</h3><ul class="rl-signs" data-b="signs">${signs().map(function(s){ return html`<li><span class="sg" aria-hidden="true">${s[0]}</span><span>${s[1]}</span></li>`; })}</ul>`
        : html`<p class="rl-intro">First the ${here.length} the decks here print, in plain words with the rule under them. Then the rest, as the Comprehensive Rules write them.</p>
          ${here.map(function(r){ return html`<${Row} r=${r}/>`; })}<h3>The rest</h3>${rest.map(function(r){ return html`<${Row} r=${r}/>`; })}
          ${rows.length ? null : html`<p class="rl-intro">The rules are not loaded.</p>`}`}
      </div>${p.onTutorial ? html`<div class="foot rl-foot"><button class="btn w100" data-tap data-b="rules-tutorial" onClick=${p.onTutorial}>Play the tutorial</button></div>` : null}</div>`;
  return p.bare ? sheet : html`<div class="scr f8" data-b="rules"><div class="frame"><div class="scrim" onClick=${p.onClose}></div>${sheet}</div></div>`;
}

return {Rules: Rules, Corners: Corners, TURN: TURN, GLOSS: GLOSS};
});
