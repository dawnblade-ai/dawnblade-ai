/* ============================================================
   ui/house.js — DawnUIHouse: A FRIENDS' TABLE AND ITS RULES (B6a, docs/MULTIPLAYER.md 4.2 and "B6a as built"). On demand, with the two-phone modules
   (ui/lazy.js, group "net"). engine/house.js holds the sheet and reads it; this file says it in words and lets a host choose it.

     Create {rules, pub, any, welcome, word, onOpen(sheet, {any, welcome, word}), onBack}   the host's page: five ready-made sets, and every rule behind "Change the rules"; `pub`: the table may
                                                   stand on the Pub's list (B6b), so who can sit down is asked too
     Invite {rules, foe, code, who, locked, wrong, word, onSit(word), onBack} the friend's page, or a stranger's (`who`: the host's name): the whole of the table in words, BEFORE
                                                   they sit down; a `locked` one asks for its password first, and says so when it was `wrong`
     Word {b, name, say, bad, value, onWord, onDone}   the one field a password is written in: plain letters, because it is read out across a room
     Brief {rules, seat}                           one line of what is not Standard (the waiting page)
     lines(sheet, seat, foe, who) -> [{k, t, on}]  every rule as a sentence to the player in `seat`; `on`: it is not Standard's. What changed comes first. `who` is the other one
     brief(sheet, seat, who) -> [words]            only what is not Standard's
     last() · keep(sheet)                          the table opened last on this phone ("dawnui.table.rules"), read as a stranger's text
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/house.js"), require("../engine/clock.js"), require("../engine/draft.js"));
  else root.DawnUIHouse = factory(root, root.DawnHouse, root.DawnClock, root.DawnDraft);
})(typeof self !== "undefined" ? self : this, function(root, H, K, DR){

var P = root.htmPreact || {}, html = P.html, useState = P.useState;
var KEY = "dawnui.table.rules";
var F = function(){ return root.DawnUIFlow; };
/* a password that is only spaces or marks nobody can see is none, on the host's own page as on the list (J369) */
var passOf = function(w){ return root.DawnPub && !root.DawnPub.plainWord(w) ? "" : w.trim(); };
/* THE READY-MADE TABLES (**CEO**; the user may overrule any of them) */
var SETS = [
  {id: "standard", name: "Standard", text: "As ranked plays it", rules: H.makeRules()},
  {id: "quick", name: "Quick", text: "10 life, fast turns", rules: H.makeRules({life: 10, rope: "fast"})},
  {id: "first", name: "First game", text: "Open hands, moves taken back", rules: H.makeRules({rope: "off", match: 0, open: true, back: true})},
  {id: "draft", name: "Hero draft", text: "Ban four, pick three each, play one", rules: H.makeRules({heroes: "draft"})},
  {id: "chaos", name: "Chaos", text: "Random heroes, no sideboards", rules: H.makeRules({heroes: "random", boards: false})}
];
var setOf = function(r){ return SETS.filter(function(s){ return H.sameRules(s.rules, r); })[0] || null; };
function last(){ try { var x = JSON.parse(F().store(KEY)); return H.readRules(x) || H.readRules(H.makeRules(x)) || H.makeRules(); } catch(e){ return H.makeRules(); } }
function keep(r){ if(H.readRules(r)) F().store(KEY, JSON.stringify(H.readRules(r))); }

var list = function(ks){ return ks.length < 2 ? ks.join("") : ks.slice(0, -1).join(", ") + " and " + ks[ks.length - 1]; };
var nameOf = function(k){ return F() ? F().fullName(k) : k; };
var times = function(c){
  var o = K.ROPES[c.rope], a = o ? o.turn + " seconds for a turn, " + o.block + " to block and " + o.other + " for the rest" : null, b = c.match ? c.match + " minutes each for the whole game" : null;
  return a && b ? a + ". And " + b + "." : a ? a + "." : b ? b[0].toUpperCase() + b.slice(1) + ", and no limit on one turn." : "No clock. Take all the time you need.";
};
function lines(r, seat, foe, who){
  r = H.readRules(r); if(!r) return []; who = who || "Your friend";
  var ch = H.notStandard(r), is = function(){ return Array.prototype.some.call(arguments, function(k){ return ch.indexOf(k) >= 0; }); }, me = r.headTo === seat, out = [];
  out.push({k: "heroes", on: is("heroes"), t: r.heroes === "same" ? (seat === 0 ? "You both play the hero you choose." : foe ? "You both play " + foe + "." : "You both play the same hero. " + who + " chooses it.") : r.heroes === "random" ? "Each of you is dealt a hero by chance." : r.heroes === "draft" ? "You draft your heroes: four are banned, you pick three each, and you each play one of yours." : "You each bring your own hero."});
  if(r.ban.length) out.push({k: "ban", on: true, t: "Not allowed: " + list(r.ban.map(nameOf)) + "."});
  out.push({k: "life", on: is("life"), t: r.life ? "You both start at " + r.life + " life." : "Each hero starts at its printed life."});
  if(r.head) out.push({k: "head", on: true, t: (me ? "You start" : who + " starts") + " with " + r.head + " more life."});
  out.push({k: "time", on: is("rope", "match"), t: times(r)});
  out.push({k: "boards", on: is("boards"), t: r.boards ? "You may use your sideboard." : "No sideboards. Both decks are set up for you."});
  out.push({k: "first", on: is("first"), t: r.heroes === "draft" ? "Who goes first is chosen before the draft." : r.first === "throw" ? "Rock, paper, scissors. The winner picks who goes first." : r.first === "random" ? "Who goes first is drawn by chance." : (r.first === "host") === (seat === 0) ? "You go first." : who + " goes first."});
  if(is("open")) out.push({k: "open", on: true, t: "Both hands lie open. You see each other\u2019s cards."});
  if(is("back")) out.push({k: "back", on: true, t: "You may ask to take a move back, until a card is drawn or shown."});
  out.push({k: "rounds", on: is("rounds"), t: r.rounds === 3 ? "Best of three. The first to win two games wins the match." : "One game, and another round if you both want one."});
  if(is("next")) out.push({k: "next", on: true, t: r.next === "same" ? "You both keep your hero in every round." : "After a game only the loser may change heroes."});
  if(H.houseRules(r)) out.push({k: "worth", on: true, t: "This game goes in your history. It counts toward nothing else."});
  return out.filter(function(x){ return x.on; }).concat(out.filter(function(x){ return !x.on; }));
}
function brief(r, seat, who){
  who = who || "Your friend"; var go = who === "They" ? " go first" : " goes first";
  r = H.readRules(r); if(!r) return [];
  var o = [], c = H.notStandard(r), has = function(k){ return c.indexOf(k) >= 0; };
  if(has("life")) o.push(r.life + " life");
  if(has("head")) o.push((r.headTo === seat ? "You" : who) + " +" + r.head + " life");
  if(r.rope === "off" && !r.match) o.push("No clock");
  else { if(has("rope")) o.push({off: "No limit on a turn", slow: "Slow turns", fast: "Fast turns"}[r.rope]); if(has("match")) o.push(r.match ? r.match + " minutes each" : "No limit on the game"); }
  if(has("heroes")) o.push(r.heroes === "same" ? "The same hero" : r.heroes === "draft" ? "Hero draft" : "Random heroes");
  if(has("ban")) o.push(r.ban.length + (r.ban.length === 1 ? " hero" : " heroes") + " not allowed");
  if(has("boards")) o.push("No sideboards");
  if(has("open")) o.push("Open hands");
  if(has("back")) o.push("Moves can be taken back");
  if(has("rounds")) o.push("Best of three");
  if(has("next")) o.push(r.next === "same" ? "Heroes stay" : "Only the loser changes heroes");
  if(has("first")) o.push(r.first === "random" ? "Chance picks who starts" : (r.first === "host") === (seat === 0) ? "You go first" : who + go);
  return o;
}
function Brief(p){
  var b = brief(p.rules, p.seat || 0, p.who);
  return html`<p class="hbrief" data-b="rules-brief">${b.length ? b.join(" \u00b7 ") : "Standard rules"}</p>`;
}

function Word(p){
  return html`<label class=${"hword" + (p.bad ? " bad" : "")}><b>${p.name}</b><span role=${p.bad ? "alert" : null}>${p.say}</span>
    <input type="text" data-b=${p.b} maxlength="24" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder=${p.hint || ""} value=${p.value}
      onInput=${function(e){ p.onWord(e.target.value); }} onKeyDown=${function(e){ if(e.key === "Enter"){ e.target.blur(); if(p.onDone) p.onDone(); } }}/></label>`;
}

/* ---------------- the host's page ---------------- */
var plural = function(n){ return n === 0 ? "Standard" : n === 1 ? "1 change from Standard" : n + " changes from Standard"; };
/* one rule: its name, what it means as it stands, and its answers */
function Pick(p){
  return html`<div class=${"hr" + (p.on ? " on" : "")} data-b=${"rule-" + p.id}><div class="hl"><b>${p.name}</b><span>${p.say}</span></div>
    <div class="seg hs" style=${"--n:" + p.opts.length} role="radiogroup" aria-label=${p.name}>${p.opts.map(function(o){
      var on = p.at === o[0]; return html`<button class=${on ? "on" : ""} role="radio" aria-checked=${on ? "true" : "false"} disabled=${!!o[2]} data-tap data-b=${"rule-" + p.id + "-" + o[0]} onClick=${function(){ p.onPick(o[0]); }}>${o[1]}</button>`; })}</div>${p.children}</div>`;
}
/* two heroes always stay: a table nobody can sit down at is not one. A draft needs nine (engine/draft.js) */
var room = function(){ return F().catalog.list().length - DR.MIN_POOL; };
function Bans(p){
  var all = F().catalog.list(), full = p.ban.length >= (p.draft ? room() : all.length - 2);
  return html`<div class="hbans" data-b="bans">${all.map(function(h){
    var off = p.ban.indexOf(h.k) >= 0;
    return html`<button class=${off ? "off" : ""} aria-pressed=${off ? "true" : "false"} disabled=${!off && full} data-tap data-b=${"ban-" + h.k} onClick=${function(){ p.onBan(off ? p.ban.filter(function(k){ return k !== h.k; }) : p.ban.concat(h.k)); }}>${F().firstName(h.n)}${/ Between Worlds$/.test(h.n) ? html`<small>Between Worlds</small>` : null}</button>`; })}</div>`;
}
function Rules(p){
  var st = useState(p.rules), r = st[0], setR = st[1], op = useState(p.rules.ban.length > 0), bans = op[0], setBans = op[1];
  /* J463: Escape closes the open hero list first; the screen's Back (ui/fullscreen.js) stands down for a key already answered */
  P.useEffect(function(){ if(!bans) return; var k = function(e){ if(e.key !== "Escape" || e.repeat) return; e.preventDefault(); setBans(false); }; root.addEventListener("keydown", k); return function(){ root.removeEventListener("keydown", k); }; }, [bans]);
  var n = H.notStandard(r).length, put = function(x){ setR(H.makeRules(Object.assign({}, r, x))); }, is = function(k){ return H.notStandard(r).indexOf(k) >= 0; };
  var ro = K.ROPES[r.rope], T = F().Thumb, who = p.any ? "The other player" : "Your friend", dr = r.heroes === "draft";
  return html`<div class="scr hs-page" data-b="house-rules"><div class="frame">
    <div class="hdr"><h1><span class="sub">Create a table</span>The rules</h1></div>
    <div class="hbody">
      <h2>The match</h2>
      ${dr ? html`<p class="hnote" data-b="draft-note">In a hero draft a coin is tossed. Its winner chooses who drafts first or who plays first, and the other player chooses the rest. One game at a time.</p>` : html`
      <${Pick} id="first" name="Who goes first" on=${is("first")} at=${r.first} onPick=${function(v){ put({first: v}); }} opts=${[["throw", "Throw"], ["host", "You"], ["guest", p.any ? "Them" : "Friend"], ["random", "Chance"]]}
        say=${{throw: "Rock, paper, scissors: the winner picks", host: "You do", guest: who + " does", random: "Drawn by chance"}[r.first]}/>
      <${Pick} id="rounds" name="How many games" on=${is("rounds")} at=${String(r.rounds)} onPick=${function(v){ put({rounds: +v}); }} opts=${[["1", "One"], ["3", "Best of 3"]]}
        say=${r.rounds === 3 ? "Two wins take the match" : "Ask for another round after it"}/>
      <${Pick} id="next" name="The next round" on=${is("next")} at=${r.next} onPick=${function(v){ put({next: v}); }} opts=${[["any", "Any hero"], ["loser", "Loser\u2019s"], ["same", "Same"]]}
        say=${r.next === "same" ? "You both keep your hero" : r.next === "loser" ? "Only the loser may change heroes" : r.rounds === 3 ? "Heroes change after the match, not in it" : "You may both change heroes"}/>`}
      <h2>Heroes and decks</h2>
      <${Pick} id="heroes" name="Heroes" on=${is("heroes")} at=${r.heroes} onPick=${function(v){ put({heroes: v}); }} opts=${[["own", "Your own"], ["same", "The same"], ["random", "Random"], ["draft", "Draft", !dr && r.ban.length > room()]]}
        say=${!dr && r.ban.length > room() ? "A draft needs nine heroes. Allow some again below" : {own: "You each bring one", same: "You both play the one you choose", random: "You are each dealt one by chance", draft: "Four are banned, and you pick three each"}[r.heroes]}/>
      <div class=${"hr" + (r.ban.length ? " on" : "")}><button class="hopen" data-tap data-b="rule-ban" aria-expanded=${bans ? "true" : "false"} onClick=${function(){ setBans(!bans); }}><span class="hl"><b>Heroes not allowed</b><span>${r.ban.length ? list(r.ban.map(nameOf)) : "None. Everybody may play"}</span></span><em>${bans ? "Close" : "Choose"}</em></button>
        ${bans ? html`<${Bans} ban=${r.ban} draft=${dr} onBan=${function(b){ put({ban: b}); }}/>` : null}</div>
      <${Pick} id="boards" name="Sideboards" on=${is("boards")} at=${r.boards ? "on" : "off"} onPick=${function(v){ put({boards: v === "on"}); }} opts=${[["on", "On"], ["off", "Off"]]}
        say=${r.boards ? "You may each bring your own" : "Both decks are set up for you"}/>
      <h2>Time</h2>
      <${Pick} id="rope" name="Each turn" on=${is("rope")} at=${r.rope} onPick=${function(v){ put({rope: v}); }} opts=${[["off", "Off"], ["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]]}
        say=${ro ? ro.turn + " seconds, " + ro.block + " to block, " + ro.other + " for the rest" : "No limit on a turn"}/>
      <${Pick} id="match" name="The whole game" on=${is("match")} at=${String(r.match)} onPick=${function(v){ put({match: +v}); }} opts=${[["0", "Off"], ["10", "10"], ["15", "15"], ["25", "25"]]}
        say=${r.match ? r.match + " minutes each. Out of time is a loss" : "No limit on the game"}/>
      <h2>House rules</h2>
      <${Pick} id="life" name="Starting life" on=${is("life")} at=${String(r.life)} onPick=${function(v){ put({life: +v}); }} opts=${[["0", "Printed"], ["10", "10"], ["30", "30"], ["40", "40"]]}
        say=${r.life ? "Both of you start at " + r.life : "Each hero's own number"}/>
      <${Pick} id="head" name="Head start" on=${is("head")} at=${String(r.head)} onPick=${function(v){ put({head: +v, headTo: +v ? (r.head ? r.headTo : 1) : 1}); }} opts=${[["0", "None"], ["2", "+2"], ["5", "+5"], ["10", "+10"]]}
        say=${r.head ? (r.headTo ? who + " starts" : "You start") + " with " + r.head + " more life" : "For a newer player"}>
        ${r.head ? html`<div class="seg hs" style="--n:2" role="radiogroup" aria-label="Who gets it">${[[1, who], [0, "You"]].map(function(o){ var on = r.headTo === o[0];
          return html`<button class=${on ? "on" : ""} role="radio" aria-checked=${on ? "true" : "false"} data-tap data-b=${"rule-headTo-" + o[0]} onClick=${function(){ put({headTo: o[0]}); }}>${o[1]}</button>`; })}</div>` : null}</${Pick}>
      <${Pick} id="open" name="Open hands" on=${is("open")} at=${r.open ? "on" : "off"} onPick=${function(v){ put({open: v === "on"}); }} opts=${[["off", "Off"], ["on", "On"]]}
        say=${r.open ? "You see each other\u2019s hand" : "Each hand is its player\u2019s own"}/>
      <${Pick} id="back" name="Take back a move" on=${is("back")} at=${r.back ? "on" : "off"} onPick=${function(v){ put({back: v === "on"}); }} opts=${[["off", "Never"], ["on", "Ask first"]]}
        say=${r.back ? "If the other one says yes, until a card is drawn or shown" : "A move played is played"}/>
      <p class="hnote" data-b="house-note">Any of these four is for practice. The game goes in your history and counts toward nothing else.</p>
    </div>
    <div class="hfoot"><${T} onBack=${p.onBack}><button class="btn sec" disabled=${n === 0} data-tap data-b="rules-standard" onClick=${function(){ setR(H.makeRules()); }}>Standard</button><button class="btn" data-tap data-b="rules-use" onClick=${function(){ p.onUse(r); }}>Use these</button></${T}></div>
  </div></div>`;
}
function Create(p){
  var st = useState(H.readRules(p.rules) || last()), r = st[0], setR = st[1], pg = useState(p.page === "rules"), all = pg[0], setAll = pg[1], T = F().Thumb, set = setOf(r), n = H.notStandard(r).length;
  var sa = useState(!!p.pub && !!p.any), any = sa[0], setAny = sa[1], sw = useState(!!p.welcome), wel = sw[0], setWel = sw[1], sp = useState(p.word || ""), word = sp[0], setWord = sp[1];
  if(all) return html`<${Rules} rules=${r} any=${any} onBack=${function(){ setAll(false); }} onUse=${function(x){ setR(x); setAll(false); }}/>`;
  return html`<div class="scr hs-page" data-b="house-create"><div class="frame">
    <div class="hdr"><h1><span class="sub">${any ? "The Pub · Never rated" : "You and a friend"}</span>Create a table</h1></div>
    <div class="hbody">
      ${p.pub ? html`<h2>Who can sit down</h2><div class="seg hs" style="--n:2;margin-top:0" role="radiogroup" aria-label="Who can sit down">${[[true, "Anyone"], [false, "By link only"]].map(function(o){
          return html`<button class=${any === o[0] ? "on" : ""} role="radio" aria-checked=${any === o[0] ? "true" : "false"} data-tap data-b=${"who-" + (o[0] ? "any" : "link")} onClick=${function(){ setAny(o[0]); }}>${o[1]}</button>`; })}</div>
        ${any ? html`<${Word} b="table-word" name="Password" hint="None. Anyone may knock" value=${word} onWord=${setWord} say="If you want one, make it up. Never use a real password of yours."/>
        <button class=${"hmore" + (wel ? " on" : "")} role="switch" aria-checked=${wel ? "true" : "false"} data-tap data-b="welcome" onClick=${function(){ setWel(!wel); }}><span class="hl"><b>New players welcome</b><span>Your row on the list says so</span></span><${F().Switch} on=${wel}/></button>` : null}` : null}
      <h2>The rules</h2>
      <div class="hsets" role="radiogroup" aria-label="The rules">${SETS.map(function(s){ var on = set === s;
        return html`<button class=${on ? "on" : ""} role="radio" aria-checked=${on ? "true" : "false"} data-tap data-b=${"set-" + s.id} onClick=${function(){ setR(s.rules); }}><b>${s.name}</b><small>${s.text}</small></button>`; })}</div>
      <button class=${"hmore" + (set ? "" : " on")} data-tap data-b="rules-change" onClick=${function(){ setAll(true); }}><span class="hl"><b>${set ? "Change the rules" : "Your own rules"}</b><span>${set ? "Life, time, heroes and who starts" : plural(n)}</span></span><${F().Ico} n="next"/></button>
      <h2>How this table plays</h2>
      <${Facts} rules=${r} seat=${0} who=${any ? "The other player" : null}/>
    </div>
    <div class="hfoot"><${T} onBack=${p.onBack}><button class="btn" data-tap data-b="house-open" onClick=${function(){ keep(r); p.onOpen(r, {any: any, welcome: any && wel, word: any ? passOf(word) : ""}); }}>${H.heroless(r) ? "Open the table" : "Choose your hero"}</button></${T}></div>
  </div></div>`;
}
function Facts(p){
  return html`<ul class="hfacts" data-b="rules-list">${lines(p.rules, p.seat, p.foe, p.who).map(function(x){ return html`<li class=${x.on ? "on" : ""} data-b=${"fact-" + x.k}>${x.t}</li>`; })}</ul>`;
}

/* ---------------- the friend's page ---------------- */
function Invite(p){
  var r = H.readRules(p.rules), n = r ? H.notStandard(r).length : 0, T = F().Thumb, st = useState(p.word || ""), word = st[0], setWord = st[1], who = p.who || "Your friend";
  var dumb = !!p.locked && !(root.DawnPub && root.DawnPub.plainWord(word)), sit = function(){ if(!p.wait && !dumb) p.onSit(p.locked ? word : ""); };
  return html`<div class="scr hs-page" data-b="house-invite"><div class="frame">
    <div class="hdr"><h1><span class="sub">${p.who ? "The Pub · Never rated" : "Table " + p.code}</span>${(p.who || "Your friend") + "\u2019s table"}</h1></div>
    <div class="hbody">
      ${p.locked ? html`<${Word} b="sit-word" name=${p.wrong ? "That is not the password" : "This table has a password"} bad=${!!p.wrong} value=${word} onWord=${setWord} onDone=${sit} hint="Password"
        say=${p.wrong ? "Ask " + who + " for it, then try again." : "Only players who know it can sit down. Ask " + who + " for it."}/>` : null}
      <p class="hlead" data-b="invite-lead">${n ? "This table has its own rules. Read them, then sit down." : "A standard table."}</p>
      <${Facts} rules=${r} seat=${1} foe=${p.foe} who=${p.who}/>
    </div>
    <div class="hfoot"><${T} onBack=${p.onBack}><button class="btn" disabled=${!!p.wait || dumb} data-tap data-b="house-sit" onClick=${sit}>${p.wrong ? "Try again" : p.wait ? (p.who || "Your friend") + " is choosing" : r && r.heroes === "own" ? "Choose your hero" : "Sit down"}</button></${T}></div>
  </div></div>`;
}

return {KEY: KEY, SETS: SETS, setOf: setOf, last: last, keep: keep, lines: lines, brief: brief, Brief: Brief, Create: Create, Rules: Rules, Invite: Invite, Word: Word, passOf: passOf};
});
