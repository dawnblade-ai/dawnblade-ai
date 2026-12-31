/* ============================================================
   CRESCENDO — ui/select.js · DawnUISelect: the Alpha opening's two new screens (M7b, docs/ALPHA.md §3–§4).

     WHO      (screen "who")  who is playing: the public player id (ui/identity.js, from the secret id made on this phone's first visit),
              the display name (any text, ≤ 24), and the local backup — "Save a backup" writes one file with the id, the campaign record
              and all else a player builds alone (ui/backup.js KEEPS); "Restore a backup" reads one back. A raw first visit passes here once on its way to Single or Multiplayer.
     SELECT   (screen "sel")  the matchup select, Smash-style (the user's 2026-11-27 bar: Melee's character select): EVERY hero's portrait
              on ONE screen, no scroll (ALPHA §3; the count is the pool's, `HEROES` = data/formats.json's heroes, never a number here).
              Pick your hero, then the foe, on the same board; the vs bar on top says whose pick is live and switches it. The portraits
              wear your campaign marks (THE FIELD's halves, ui/circuit.js `campaign`): on your hero pick, a bar of the halves that hero
              has won; on the foe pick, two halves (going first | going second) green once won. YOU choose the turn order (single
              player never flips a coin, ALPHA §4). Below it, your record in this matchup in both orders (`matchRecord`). "Random
              unbeaten" picks one half that is not green yet (`pickUnbeaten`) and starts it; "Fight" starts the chosen one. Both go to
              F4 with the order fixed (ctx {kind: "camp"}); F4's Back returns here.
   Loads after ui/circuit-view.js (it reads the page's one store handle, DawnUICircuitView.useStore) and before ui/app.js.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUISelect = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {};
var html = P.html, useState = P.useState, useRef = P.useRef;
var F = function(){ return root.DawnUIFlow || {}; };
var I = function(){ return root.DawnUIIdentity; };
var BK = function(){ return root.DawnUIBackup; };   /* deferred: null for a moment on a slow first visit */
var CC = function(){ return root.DawnCircuit; };
var CV = function(){ return root.DawnUICircuitView; };
function Ico(p){ return F().Ico(p); }
var bg = function(url){ return url ? "background-image:url(" + url + ")" : ""; };
/* the one hero whose first name is taken wears its second name under it */
var second = function(h){ var m = /, (Between Worlds)$/.exec(h.n || ""); return m ? m[1] : ""; };
function label(h){ return h.k === "viseraibw" || /Between Worlds/.test(h.n) ? "Viserai BW" : F().firstName(h.n); }
function wl(c){ return c.w + "–" + c.l + (c.d ? "–" + c.d : ""); }

/* ============================================================ WHO ============================================================ */
/* `p.brief` (L4, v9.63): on the way to a table it asks one thing, the name; the ID and the backup stand behind the name on the title */
function Who(p){
  var Id = I(), rec = p.rec || {};
  var d = useState(rec.name || ""), draft = d[0], setDraft = d[1];
  var m = useState(""), msg = m[0], setMsg = m[1];
  var file = useRef(null), off = BK() ? "" : " dis";
  var count = Array.from(Id.cleanName(draft)).length;
  var done = function(){ p.onSave(draft); p.onContinue(); };
  var pickFile = function(e){
    var f = e.target.files && e.target.files[0]; if(!f) return;
    var rd = new root.FileReader();
    rd.onload = function(){ var r = BK().importText(rd.result); if(!r.ok){ setMsg(r.why); return; } var back = p.onImport(r), had = BK().contents(r.circuit && CV() ? CV().store() : r.circuit, r.kept);   /* the record as it stands here now, not as the file promised */ setDraft(back.name || ""); setMsg("Restored: you are " + (back.name || "player " + Id.fmtId(back.id)) + " again" + (had ? ", with " + had : "") + "."); };
    rd.onerror = function(){ setMsg("That file could not be read."); };
    rd.readAsText(f); e.target.value = "";
  };
  return html`<div class="scr who" data-b="who"><div class="frame">
    <div class="hdr"><h1>Who's playing?</h1></div>
    <div class="body">
      ${p.brief ? null : html`<div class="idcard" data-b="who-id"><span class="lab">Your player ID</span><b class="mono">${Id.fmtId(rec.id)}</b></div>`}
      <label class="lab" for="who-name">Your name</label>
      <input id="who-name" class="ta" data-b="who-name" maxlength="48" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Your name"
        value=${draft} onInput=${function(e){ setDraft(e.target.value); }} onKeyDown=${function(e){ if(e.key === "Enter") done(); }}/>
      <div class="meta"><span class="lab" data-b="who-count">${count ? count + " / " + Id.NAME_MAX : ""}</span></div>
      ${p.brief ? null : html`<div class="bk"><button class=${"btn sec" + off} disabled=${!!off} data-tap data-b="who-export" onClick=${function(){ var had = p.onExport(); setMsg(had === false ? "The backup could not be saved here." : "Backup saved" + (had ? ", with " + had : "") + ". Keep the file somewhere safe: it holds your key."); }}>Save a backup</button>
        <button class=${"btn sec" + off} disabled=${!!off} data-tap data-b="who-import" onClick=${function(){ if(file.current) file.current.click(); }}>Restore a backup</button>
        <input ref=${file} type="file" accept=".json,application/json" style="display:none" data-b="who-file" onChange=${pickFile}/></div>`}
      ${msg ? html`<p class="msg" role="status" data-b="who-msg">${msg}</p>` : p.brief ? null : html`<p class="bknote" data-b="who-note">A backup is one file: your ID, your key and everything you play.</p>`}
    </div>
    <div class="foot"><div class="tb" data-b="thumb">${p.onBack ? html`<button class="ib dk" aria-label="Back" data-tap data-b="back" onClick=${p.onBack}><${Ico} n="back"/></button>` : null}
      <button class="btn" data-tap data-b="who-go" onClick=${done}>${p.first ? "Continue" : "Done"}</button></div></div>
  </div></div>`;
}

/* ============================================================ SELECT ============================================================ */
function Select(p){
  var cat = F().catalog, heroes = cat.list(), keys = heroes.map(function(h){ return h.k; });
  var has = function(k){ return keys.indexOf(k) >= 0; };
  var s0 = useState(function(){ return {step: p.step || "hero", hero: has(p.hero) ? p.hero : keys[0], foe: has(p.foe) ? p.foe : keys[1 % keys.length], first: p.first !== false}; });
  var s = s0[0], set = function(x){ s0[1](function(o){ return Object.assign({}, o, x); }); };
  var store = CV() && CV().useStore ? CV().useStore() : (CC() ? CC().load() : null);
  var C = CC(), camp = C && store ? C.campaign(store, heroes) : null, field = C && store ? C.field(store) : {};
  var rec = C && store ? C.matchRecord(store, s.hero, s.foe, field) : {first: {w: 0, l: 0, d: 0}, second: {w: 0, l: 0, d: 0}};
  var begun = !!(camp && camp.green) || !!(store && store.games && store.games.length);   /* L4 (v9.63): a phone with no game yet is shown heroes, not a wall of zeros */
  /* J563: the Circuit's own page is gone. The record against the computer is a word up here; today's challenge is a tile among the portraits */
  /* this page stands before the calendar and the dice are here: the tile keeps its place, and its faces come with them */
  var day = begun && root.DawnNZ && root.DawnRNG ? C.dayOf() : null, deal = day ? C.dailyDeal(day, heroes) : null, today = day ? store.marks.days[day] : null;
  var cols = heroes.length > 12 ? 5 : 4, rows = Math.ceil(heroes.length / cols);
  /* the tournament's door takes the places the heroes leave free, or a row of its own */
  var free = cols * rows - heroes.length - (begun ? 1 : 0); if(free < 2){ rows++; free = cols - (begun ? 1 : 0); }
  var tap = function(k){ if(s.step === "hero") set({hero: k, step: "foe"}); else set({foe: k}); };
  var cell = function(k, first){ var c = field[C ? C.cellKey(s.hero, k, first) : ""]; return !!(c && c.w > 0); };
  var random = function(){ var pk = C && store ? C.pickUnbeaten(store, heroes) : null; if(pk) p.onFight(pk); };
  var nm = function(k){ return label(cat.byKey(k) || {k: k, n: k}); };
  var name = function(k){ var h = cat.byKey(k) || {k: k, n: k}; return second(h) ? html`<b class="two">${F().firstName(h.n)}<small>${second(h)}</small></b>` : html`<b>${nm(k)}</b>`; };
  return html`<div class="scr sel" data-b="select" data-step=${s.step}><div class="frame">
    <div class="vs" data-b="vs">
      <button class=${"side me" + (s.step === "hero" ? " live" : "")} data-tap data-b="vs-me" aria-label=${"Your hero: " + nm(s.hero) + ". Tap to change"} onClick=${function(){ set({step: "hero"}); }}>
        <span class="por hero" style=${bg(cat.art(s.hero))}></span><span class="nm"><span class="lab">You</span>${name(s.hero)}</span></button>
      <span class="v">vs</span>
      <button class=${"side foe" + (s.step === "foe" ? " live" : "")} data-tap data-b="vs-foe" aria-label=${"Your opponent: " + nm(s.foe) + ". Tap to change"} onClick=${function(){ set({step: "foe"}); }}>
        <span class="nm"><span class="lab">Foe</span>${name(s.foe)}</span><span class="por hero" style=${bg(cat.art(s.foe))}></span></button>
    </div>
    <div class="ask"><span class="lab" data-b="sel-ask">${s.step === "hero" ? "Pick your hero" : "Pick your opponent"}</span>
      ${begun ? html`<button class="lab cp" data-tap data-b="sel-record" onClick=${p.onRecord}>Your record ›</button>` : null}</div>
    <div class="grid" data-b="sel-grid" style=${"grid-template-columns:repeat(" + cols + ",minmax(0,1fr));grid-template-rows:repeat(" + rows + ",minmax(0,148px))"}>
      ${heroes.map(function(h){
        var on = s.step === "hero" ? h.k === s.hero : h.k === s.foe, mark = null;
        if(camp && s.step === "hero"){
          var c = camp.hero[h.k] || {green: 0, total: 1}, pct = Math.round(100 * c.green / Math.max(1, c.total));
          mark = html`<span class=${"bar" + (c.green === c.total ? " full" : "")} role="img" aria-label=${c.green + " of " + c.total + " matchups won"}><i style=${"width:" + pct + "%"}></i></span>`;
        } else if(camp){
          var a = cell(h.k, true), b = cell(h.k, false);
          mark = html`<span class="halves" role="img" aria-label=${"Going first " + (a ? "won" : "not won") + ", going second " + (b ? "won" : "not won")}><i class=${a ? "g" : ""}></i><i class=${b ? "g" : ""}></i></span>`;
        }
        return html`<button class=${"pt hero" + (on ? " on " + (s.step === "hero" ? "me" : "foe") : "")} data-tap data-b=${"sel-" + h.k} aria-label=${h.n} aria-pressed=${on ? "true" : "false"}
          style=${bg(cat.art(h.k))} onClick=${function(){ tap(h.k); }}><span class="tn">${second(h) ? html`${F().firstName(h.n)}<small>${second(h)}</small>` : label(h)}</span>${mark}</button>`;
      })}
      <button class="cupdoor" style=${"grid-column:span " + free} data-tap data-b="sel-cup" onClick=${p.onCup}><b>Tournament</b>${cupAt() ? html`<span>${cupAt()}</span>` : null}</button>
      ${begun ? html`<button class="daydoor" data-tap data-b="sel-daily" aria-label=${"Today's challenge" + (deal ? ": " + nm(deal.me) + " against " + nm(deal.foe) : "") + (today ? today.r === "w" ? ", won" : today.r === "l" ? ", lost" : ", drawn" : "")} onClick=${p.onDaily}>
        ${deal ? [html`<i class="hero" style=${bg(cat.art(deal.me))}></i>`, html`<i class="hero b" style=${bg(cat.art(deal.foe))}></i>`] : null}${today ? html`<span class=${"rs " + today.r}>${today.r.toUpperCase()}</span>` : null}<b>Daily</b></button>` : null}
    </div>
    <div class="order">
      <div class="seg two" role="radiogroup" aria-label="Turn order" data-b="sel-order">${[[true, "Go first"], [false, "Go second"]].map(function(x){
        var on = s.first === x[0];
        return html`<button class=${on ? "on" : ""} role="radio" aria-checked=${on ? "true" : "false"} data-tap data-b=${x[0] ? "sel-first" : "sel-second"} onClick=${function(){ set({first: x[0]}); }}>${x[1]}</button>`; })}</div>
      ${begun ? html`<div class="rec" data-b="sel-rec"><span class="lab" aria-label=${nm(s.hero) + " against " + nm(s.foe)}>vs ${nm(s.foe)}</span>
        <span class=${"r" + (s.first ? " cur" : "") + (rec.first.w ? " g" : "")} data-b="rec-first">First ${wl(rec.first)}</span>
        <span class=${"r" + (!s.first ? " cur" : "") + (rec.second.w ? " g" : "")} data-b="rec-second">Second ${wl(rec.second)}</span></div>` : null}
    </div>
    <div class="foot"><div class="tb" data-b="thumb"><button class="ib dk" aria-label="Back" data-tap data-b="back" onClick=${p.onBack}><${Ico} n="back"/></button>
      <button class=${"btn sec" + (camp && camp.open.length ? "" : " dis")} disabled=${!(camp && camp.open.length)} data-tap data-b="sel-random" aria-label="A random matchup you have not won" onClick=${random}>Random</button>
      <button class="btn sec" data-tap data-b="sel-draft" aria-label="Draft against the computer: four bans, three heroes each, one of them to play" onClick=${p.onDraft}>Draft</button>
      <button class="btn" data-tap data-b="sel-fight" onClick=${function(){ p.onFight({me: s.hero, foe: s.foe, first: s.first}); }}>Fight</button></div></div>
  </div></div>`;
}

/* where a tournament that is still running stands (ui/cupdesk.js wrote the word); its files need not be here to say so */
function cupAt(which){ try { var k = JSON.parse(root.localStorage.getItem("dawnblade.cup" + (which || "")) || "null"); return k && typeof k.at === "string" ? k.at : null; } catch(e){ return null; } }

/* F4's seating for a campaign match: the player chose the order, so there is no coin to call. `label`: a draft did (B8) */
function campSeating(first, foeName, label){
  return {label: label || "You chose", text: first ? "You go first" : foeName + " goes first", first: first ? 0 : 1, choices: null, ready: true, coin: true};
}
/* the backup file, downloaded (iPhone Safari offers it to Files) */
function download(text, name){
  try {
    var b = new root.Blob([text], {type: "application/json"}), u = root.URL.createObjectURL(b), a = root.document.createElement("a");
    a.href = u; a.download = name || "dawnblade-backup.json"; root.document.body.appendChild(a); a.click();
    setTimeout(function(){ try { root.URL.revokeObjectURL(u); a.remove(); } catch(e){} }, 1500);
    return true;
  } catch(e){ return false; }
}
/* the player's one backup file: the id's key, the campaign record and all else a player builds alone (ui/backup.js KEEPS). Used by the
   Who screen and the full-screen steps (ui/fullscreen.js). -> false when no file was made, else the words for what it holds ("" = only the id) */
function backup(who){
  var rec = who || I().ensure(null), store = CV() ? CV().store() : null, more = BK().kept(null);
  return download(BK().exportText(rec, store, more), "dawnblade-" + rec.id + ".json") && BK().contents(store, more);
}

return {Who: Who, Select: Select, cupAt: cupAt, campSeating: campSeating, download: download, backup: backup};
});
