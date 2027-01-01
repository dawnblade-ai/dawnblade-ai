/* ============================================================
   ui/look.js — DawnUILook: LOOK BACK (A1, v9.33; docs/AFTER-THE-GAME.md). The page behind the result's "Look back": what the game came to in
   numbers, both sides, and what each card did. It took the place of the Coach's Review.
   FACTS, NEVER VERDICTS (RULING, user, 2026-12-26: "back off of the 'coaching' beyond the tutorial and give people the tools to figure things out
   on their own"): no grade, no "you should have", and the AI is never asked. Every number is ui/tally.js's; this file only draws and says them.
     Sheet({rec, foe, onClose, onTry(d, res), onWatch(turn | null, res, span?), res?, at?, turn?, tab?, tries?})     the last five: back from a second try or the replay, as it was
                                                   left. `span` {from, to}: one moment of that turn (ui/moments.js), and the way back is Highlights.
                                                   `me`: seat 0's name when the reader is a guest (ui/send.js); `steady`: the computer it was, for the link
                                                   `old`: a kept game this version plays out differently (ui/shelf.js): its numbers, no replay
     voice(me) · rowWords(r, foe) · hitWords(h, foe) · giftWords(h) · grouped(hits) · STATS      the words, held by test/ui-look.test.js
   Loaded when it is asked for, with ui/tally.js, ui/again.js and ui/look.css (ui/lazy.js, group "review").
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUILook = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var P = root.htmPreact || {}, html = P.html;
var TL = function(){ return root.DawnUITally; }, AG = function(){ return root.DawnUIAgain; };

/* ---- words ---- */
function times(n){ return n === 1 ? "once" : n === 2 ? "twice" : n + " times"; }
function one(x){ return x == null ? "–" : (Math.round(x * 10) / 10).toFixed(1); }
function many(n, w){ return n + " " + w + (n === 1 ? "" : "s"); }
function list(xs){ return xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]; }
function up(s){ return s.charAt(0).toUpperCase() + s.slice(1); }

/* a guest reads the player's name where the player reads "you" */
function voice(me){ var s = me + "'s"; return me ? {You: me, you: me, Your: s, your: s, Yours: s, yours: s} : {You: "You", you: "you", Your: "Your", your: "your", Yours: "Yours", yours: "yours"}; }

/* a number never stands alone on a line (J408, J418, J444): the space before "(3)" and before the last word, when it is one, does not break.
   Only where it is drawn: the sentences themselves stay plain (a link's words and the drills read them) */
function near(t){ return t.replace(/ (?=\(\d+\))/g, "\u00a0").replace(/ (\d+\.?)$/, "\u00a0$1"); }

/* THE FIVE ROWS (docs/AFTER-THE-GAME.md §2, the user's own list): {k, label, small, say(foe, left, me?), num(seat, other, left)} */
var STATS = [
  {k: "through", label: "Damage a turn", small: "", num: function(s){ return one(TL().per(s.through, s.turns)); },
    say: function(foe, l, me){ return me ? "The life each one lost to the other, divided by the turns the other took." : "The life " + foe + " lost to you, divided by the turns you took. Theirs is the life you lost to them, by their turns."; }},
  {k: "sent", label: "Sent a turn", small: "", num: function(s){ return one(TL().per(s.sent, s.turns)); },
    say: function(){ return "Everything that was threatened: the power of each attack as it landed, bonuses included, and damage from effects. Divided by turns taken."; }},
  {k: "blocked", label: "Damage blocked", small: "", num: function(s){ return String(s.blocked); },
    say: function(){ return "What the defenders stopped over the whole game. Never more than the attack had: 6 defense against 4 power counts as 4."; }},
  {k: "worth", label: "Value per card", small: "", num: function(s){ return one(TL().per(TL().worth(s), s.used)); },
    say: function(){ return "Damage sent, damage stopped and life gained, divided by the cards used: played, blocked with, pitched, or spent as a cost. Weapons and equipment use up no card, but what they did counts, because the cards you pitched paid for it."; }},
  {k: "left", label: "Damage left in deck", small: null, num: function(s, l){ return l ? String(l.damage) : "–"; },
    say: function(foe, l, me){
      var w = function(x){ return x.weapons.length ? list(x.weapons.map(function(y){ return y.name + " (" + y.power + ")"; })) : null; }, a = w(l[0]), b = l[1] && w(l[1]);
      if(!l[1]) return "The printed power and arcane damage of the cards you had not drawn yet." + (a ? " Weapons come on top: " + a + "." : "") + " What was left in " + foe + "'s deck stays with " + foe + ".";
      return "The printed power and arcane damage of the cards nobody had drawn yet." + (a || b ? " Weapons come on top" + (a ? ": " + voice(me).yours + ", " + a : "") + (b ? (a ? "; " : ": ") + foe + "'s, " + b : "") + "." : ""); }}
];

/* the folded rest: only what happened in this game, on either side */
function moreRows(c){
  var s = c.seats, mm = function(n){ n = Math.round(n / 10); return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"); };
  return [
    ["Cards used", function(x){ return x.used; }], ["Played", function(x){ return x.played; }], ["Blocked with", function(x){ return x.blockedWith; }], ["Pitched", function(x){ return x.pitched; }],
    ["Spent as a cost", function(x){ return x.spent; }], ["Lost to the other side", function(x){ return x.lost; }],
    ["Resources pitched", function(x){ return x.pitch; }], ["Resources left unspent", function(x){ return x.floated; }], ["Attacks", function(x){ return x.attacks; }],
    ["Arcane damage sent", function(x){ return x.arcane; }], ["Damage prevented", function(x){ return x.prevented; }], ["Damage taken by allies", null],
    ["Life gained", function(x){ return x.gained; }], ["Life paid or lost to your own cards", function(x){ return x.own; }], ["Thinking time", function(x){ return x.secs; }, mm]
  ].map(function(r){
    var v = r[1] ? [r[1](s[0]), r[1](s[1])] : [s[1].ally, s[0].ally];
    return v[0] || v[1] ? {label: r[0], v: v.map(r[2] || String)} : null;
  }).filter(Boolean);
}

/* what became of a card's copies, in one line */
function rowWords(r, thief){
  var out = [];
  if(r.attacks) out.push("attacked " + times(r.attacks));
  else if(r.played) out.push("played " + times(r.played));
  if(r.hits && !r.attacks) out.push("dealt damage " + times(r.hits));
  if(r.blocks) out.push("blocked " + times(r.blocks));
  if(r.pitched) out.push("pitched " + times(r.pitched));
  if(r.spent) out.push("spent as a cost " + times(r.spent));
  if(r.lost) out.push("lost to " + thief + " " + times(r.lost));
  if(!out.length && !total(r) && (r.gave || r.took)) return [r.gave ? "Gave " + r.gave + " to other cards' damage." : "", r.took ? "Took " + r.took + " off " + (thief === "you" ? "your" : "their") + " attacks." : ""].join(" ").trim();   /* a Might token, a hero's own line */
  if(!out.length) out.push(r.prevented ? "prevented damage" : r.blocked ? "stopped damage" : r.gained ? "gained life" : "dealt damage");   /* a token's ward, a hero's ability */
  var s = up(out.join(", ")) + ".";
  /* who gave what (A5): what came from other cards, and what this one gave them. A game kept before v9.37 knows only that there was a bonus */
  var got = r.got == null ? r.extra : r.got;
  if(r.sent && got) s += " " + (got >= r.sent ? "All of its damage" : got + " of its damage") + " came from " + (r.got == null ? "bonuses." : "other cards.");
  if(r.gave) s += " Gave " + r.gave + " to other cards' damage.";
  if(r.took) s += " Took " + r.took + " off " + (thief === "you" ? "your" : "their") + " attacks.";
  if(!total(r) && r.played && !r.attacks && !r.gave && !r.took) s += r.gave == null ? " Its help shows on other cards." : " It added no damage.";
  return s.trim();
}
function total(r){ return r.sent + r.blocked + r.prevented + r.gained; }
/* what it did through other cards: shown beside the total, never in it, because the attack that carried it has counted it already */
function lent(r){ return (r.gave | 0) + (r.took | 0); }
/* a card that did its work through others has no number of its own: never a 0 for it (docs/AFTER-THE-GAME.md §3) */
function valueOf(r){ return total(r) || r.attacks || r.blocks ? String(total(r)) : "–"; }
/* "+3 Nimblism, +1 Might, −2 Drag Down": who else is in one hit */
function giftWords(h){ return (h.gifts || []).map(function(g){ return (g.n > 0 ? "+" : "−") + Math.abs(g.n) + " " + g.name; }).join(", "); }

/* one thing that was sent in a turn: "4 power, 3 blocked, 1 got through" */
function hitWords(h){
  var parts = [], put = function(n, w){ if(n) parts.push(n + " " + w); };
  put(h.blocked, "blocked"); put(h.prevented, "prevented"); put(h.ally, "taken by an ally"); put(h.through, "got through"); put(h.past, "more than was needed");
  var head = h.attack ? "Attacked for " + h.sent : up((h.arcane ? "arcane damage " : "damage ") + h.sent);
  if(!h.sent) return head;
  if(h.through === h.sent) return head + ", all of it through";
  if(h.blocked === h.sent) return head + ", all blocked";
  return head + ": " + parts.join(", ");
}
function merged(a, b){
  var out = (a || []).map(function(g){ return Object.assign({}, g); });
  b.forEach(function(g){ var was = out.filter(function(x){ return x.name === g.name && x.by === g.by && x.n > 0 === g.n > 0; })[0]; if(was) was.n += g.n; else out.push(Object.assign({}, g)); });
  return out;
}
/* three Runechants in one turn are one line */
function grouped(hits){
  var out = [];
  hits.forEach(function(h){
    var was = out.filter(function(x){ return !h.attack && !x.attack && x.name === h.name && x.by === h.by; })[0];
    if(!was){ out.push(Object.assign({n: 1}, h)); return; }
    was.n++; ["sent", "through", "blocked", "prevented", "past", "ally"].forEach(function(k){ was[k] += h[k]; }); if(h.gifts) was.gifts = merged(was.gifts, h.gifts);
  });
  return out;
}

/* ---- drawing ---- */
/* TURN BY TURN. One column a turn, in the colour of whoever sent it: solid got through, pale was stopped. Both, side by side, when both did. */
var BOX = {w: 345, plot: 327, h: 158, base: 138, top: 122};   /* the scale has the last 18 to itself */
function chartOf(c){
  var cols = c.turns.map(function(t){ return t.seat.map(function(x){ return {hit: x.through, off: x.blocked + x.prevented + x.ally}; }); });
  var max = Math.max.apply(null, [10].concat(cols.map(function(q){ return Math.max(q[0].hit + q[0].off, q[1].hit + q[1].off); }))), step = max > 40 ? 20 : max > 20 ? 10 : 5;
  max = Math.ceil(max / step) * step;
  var k = BOX.top / max, w = BOX.plot / cols.length, bw = Math.min(20, w - Math.min(4, w * .25)), every = Math.ceil(cols.length / 14);
  var bars = [];
  cols.forEach(function(q, i){
    var on = [0, 1].filter(function(s){ return q[s].hit + q[s].off > 0; }), b = bw / Math.max(1, on.length);
    on.forEach(function(s, j){ var a = q[s].hit * k, d = q[s].off * k, x = i * w + (w - bw) / 2 + j * b;
      bars.push({turn: c.turns[i].turn, seat: s, x: x, w: on.length > 1 ? b - 1 : b, y: BOX.base - a - d, hit: a, off: d, n: q[s].hit + q[s].off}); });
  });
  return {max: max, step: step, w: w, every: every, bars: bars, grid: [0, 1, 2, 3, 4].map(function(i){ return i * step; }).filter(function(v){ return v <= max; }), k: k};
}
function Chart(p){
  var c = p.c, q = chartOf(c), at = c.turns.findIndex(function(t){ return t.turn === p.turn; }), big = [0, 1].map(function(s){ return q.bars.filter(function(b){ return b.seat === s; }).reduce(function(a, b){ return !a || b.n > a.n ? b : a; }, null); });
  var pick = function(e){ var r = e.currentTarget.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / r.width * BOX.w / BOX.plot * c.turns.length); p.onTurn(c.turns[Math.max(0, Math.min(c.turns.length - 1, i))].turn); };
  return html`<svg class="lk-ch" data-b="look-chart" data-tap viewBox=${"0 0 " + BOX.w + " " + BOX.h} role="img" aria-label=${"Damage sent each turn, " + c.turns.length + " turns. The buttons below step through them."} onClick=${pick}>
    ${at >= 0 ? html`<rect class="sel" x=${at * q.w} y="2" width=${q.w} height=${BOX.h - 4} rx="5"/>` : null}
    ${q.grid.map(function(v){ var y = BOX.base - v * q.k; return html`<g><line x1="0" x2=${BOX.plot} y1=${y} y2=${y}/>${v ? html`<text x=${BOX.w} y=${y + 4} text-anchor="end">${v}</text>` : null}</g>`; })}
    ${q.bars.map(function(b){ return html`<g class=${b.seat ? "o" : "y"}>${b.hit ? html`<rect class="hit" x=${b.x} y=${BOX.base - b.hit} width=${b.w} height=${b.hit}/>` : null}${b.off ? html`<rect class="off" x=${b.x} y=${b.y} width=${b.w} height=${Math.max(.5, b.off - (b.hit ? 2 : 0))}/>` : null}
      ${big.indexOf(b) >= 0 ? html`<text class="v" x=${b.x + b.w / 2} y=${Math.max(10, b.y - 4)} text-anchor="middle">${b.n}</text>` : null}</g>`; })}
    ${c.turns.map(function(t, i){ return i % q.every === 0 ? html`<text x=${i * q.w + q.w / 2} y="153" text-anchor="middle">${t.turn}</text>` : null; })}</svg>`;
}
function Face(p){
  var c = p.c;
  return html`<button class=${"lk-face" + (c.hz && c.img ? " hzt" : "")} data-tap data-b="look-face" aria-label=${"Read " + c.name} onClick=${function(){ p.onRead(c); }}>${c.img ? html`<img alt="" src=${c.img} loading="lazy" decoding="async"/>` : html`<span>${c.name}</span>`}</button>`;
}
function Turn(p){
  var v = voice(p.me), c = p.c, i = c.turns.findIndex(function(t){ return t.turn === p.turn; }), t = c.turns[i], foe = p.foe, hits = grouped(t.hits), tried = t.at && (p.tries || {})[t.at.i];
  var own = (t.own || [0, 0]), gained = (t.gained || [0, 0]), notes = [];
  [0, 1].forEach(function(s){ var who = s ? foe : v.You; if(gained[s]) notes.push(who + " gained " + gained[s] + " life."); if(own[s]) notes.push(who + " lost " + own[s] + " life to " + (s || p.me ? "their" : "your") + " own cards."); });
  var go = function(d){ return function(){ p.onTurn(c.turns[i + d].turn); }; };
  return html`<div class="lk-turn" data-b="look-turn" data-turn=${t.turn} data-i=${t.at ? t.at.i : undefined}>
    <div class="lk-th"><button class="lk-st" data-tap data-b="turn-back" aria-label="The turn before" disabled=${i === 0} onClick=${go(-1)}>‹</button><h3 aria-live="polite">Turn ${t.turn}<small>${t.who === 0 ? v.Your + " turn" : foe + "'s turn"}</small></h3><button class="lk-st" data-tap data-b="turn-on" aria-label="The next turn" disabled=${i === c.turns.length - 1} onClick=${go(1)}>›</button></div>
    ${hits.length ? html`<ul>${hits.map(function(h){ return html`<li class=${h.by ? "o" : "y"} data-b="look-hit"><${Face} c=${h.face} onRead=${p.onRead}/><div><b>${h.name}${h.n > 1 ? " ×" + h.n : ""}</b><small>${h.by ? foe : v.You} · ${hitWords(h)}</small>${h.gifts ? html`<small class="gf" data-b="look-gifts">${giftWords(h)}</small>` : null}</div></li>`; })}</ul>` : html`<p class="lk-p">Nobody sent any damage.</p>`}
    ${notes.length ? html`<p class="lk-p" data-b="look-notes">${notes.join(" ")}</p>` : null}
    ${t.life ? html`<p class="lk-p" data-b="look-life">${i === c.turns.length - 1 ? "At the end" : "After it"}: ${v.you} ${t.life[0]} life, ${foe} ${t.life[1]}.</p>` : null}
    ${tried ? html`<p class="lk-tried" data-b="look-tried"><span class="k">Second try</span>${tried}</p>` : null}
    ${p.onTry && !t.at ? html`<p class="lk-p" data-b="look-nochoice">${v.You} had no choice to make in this turn.</p>` : null}
    <div class="lk-two">${p.onWatch ? html`<button class="btn sec lk-go" data-tap data-b="look-watch" aria-label=${"Watch turn " + t.turn} onClick=${function(){ p.onWatch(t.turn, c); }}>Watch it</button>` : null}
      ${p.onTry && t.at ? html`<button class="btn sec lk-go" data-tap data-b="look-try" aria-label=${"Play from here: turn " + t.turn} onClick=${function(){ p.onTry(t.at, c); }}>Play from here</button>` : null}</div></div>`;
}
function Stats(p){
  var v = voice(p.me), c = p.c, foe = p.foe, left = p.left, op = P.useState(null), open = op[0], setOpen = op[1], mo = P.useState(false), more = mo[0], setMore = mo[1];
  var next = c.next || (c.end.sides[0].deck || []).slice(0, c.end.sides[0].int || 4);
  return html`<div class="lk-card lk-tab" data-b="look-stats"><div class="lk-hd" aria-hidden="true"><span></span><b><i class="y"></i><u>${v.You}</u></b><b><i class="o"></i><u>${foe}</u></b></div>
      ${STATS.map(function(r){ var on = open === r.k, a = r.num(c.seats[0], left[0]), b = r.num(c.seats[1], left[1]);
        var small = r.small != null ? r.small : v.yours + " in " + many(left[0].cards, "card") + (left[1] ? ", " + foe + "'s\u00a0in\u00a0" + left[1].cards : "");
        return html`<button class="lk-row" data-tap data-b=${"stat-" + r.k} aria-expanded=${on} aria-label=${r.label + ": " + v.you + " " + a + ", " + foe + " " + b} onClick=${function(){ setOpen(on ? null : r.k); }}><span>${r.label}${small ? html`<small>${small}</small>` : null}</span><b>${a}</b><b>${b}</b></button>${on ? html`<p class="lk-say" data-b="look-say">${near(r.say(foe, left, p.me))}</p>` : null}`; })}
      ${more ? moreRows(c).map(function(r){ return html`<div class="lk-row thin" data-b="look-more-row"><span>${r.label}</span><b>${r.v[0]}</b><b>${r.v[1]}</b></div>`; }) : null}
      <button class="lk-more" data-tap data-b="look-more" aria-expanded=${more} onClick=${function(){ setMore(!more); }}>${more ? "Fewer numbers" : "More numbers"}</button></div>
    <div class="lk-card"><span class="k">Turn by turn</span><${Chart} c=${c} turn=${p.turn} onTurn=${p.onTurn}/>
      <div class="lk-lg"><span><i class="y"></i>${v.Yours}, got through</span><span><i class="y off"></i>stopped</span><span><i class="o"></i>${foe}'s, got through</span><span><i class="o off"></i>stopped</span></div>
      <${Turn} c=${c} turn=${p.turn} foe=${foe} me=${p.me} tries=${p.tries} onTurn=${p.onTurn} onTry=${p.onTry} onWatch=${p.onWatch} onRead=${p.onRead}/></div>
    ${next.length ? html`<div class="lk-card" data-b="look-next"><span class="k">${v.Your} next cards</span><div class="lk-fan">${next.map(function(x){ return html`<${Face} c=${{name: x.name, pitch: x.pitch | 0, img: x.img || null, hz: x.hz}} onRead=${p.onRead}/>`; })}</div></div>` : null}
    ${c.end && c.end.lean ? html`<p class="lk-p" data-b="look-friend">What ${foe} held and what was left in ${foe}'s deck stays on the other phone, so a game between two players has no replay. Everything here happened on the table.</p>` : null}
    ${c.loose[0] || c.loose[1] ? html`<p class="lk-p" data-b="look-loose">Some life changed in a way this count cannot name.</p>` : null}`;
}
function Cards(p){
  var op = P.useState(null), open = op[0], setOpen = op[1];   /* NUMBERS FIRST (less is more, v9.62): a row is its name, its bar and its total; a touch says what it did */
  var c = p.c, foe = p.foe, s = p.who, rows = Object.keys(c.seats[s].rows).map(function(k){ return c.seats[s].rows[k]; }).filter(function(r){ return total(r) || lent(r) || r.attacks || r.played || r.blocks || r.pitched || r.spent || r.lost; })
    .sort(function(a, b){ return total(b) + lent(b) - total(a) - lent(a) || (valueOf(a) === "–") - (valueOf(b) === "–") || a.name.localeCompare(b.name); }), top = Math.max.apply(null, [1].concat(rows.map(function(r){ return total(r) + lent(r); })));
  var any = function(k){ return rows.some(function(r){ return r[k]; }); }, bar = function(n, cls){ return n ? html`<i class=${cls} style=${"width:" + 100 * n / top + "%"}></i>` : null; };
  var seg = function(i, label){ return html`<button class=${s === i ? "on" : ""} data-tap data-b=${"cards-" + i} aria-pressed=${s === i} onClick=${function(){ p.onWho(i); }}>${label}</button>`; };
  return html`<div class="lk-seg">${seg(0, voice(p.me).Your + " cards")}${seg(1, foe + "'s cards")}</div>
    <div class="lk-lg"><span><i class=${s ? "o" : "y"}></i>Damage sent</span><span><i class="blk"></i>Damage stopped</span>${any("gained") ? html`<span><i class="heal"></i>Life gained</span>` : null}${rows.some(lent) ? html`<span><i class="lent"></i>Done through other cards</span>` : null}<span class="r">Total</span></div>
    <div data-b="look-cards">${rows.map(function(r){ return html`<div class="lk-c" data-b="look-card-row" key=${r.name}><${Face} c=${r.face} onRead=${p.onRead}/><button class="lk-cw" data-tap data-b="look-card-say" aria-expanded=${open === s + r.name} onClick=${function(){ setOpen(open === s + r.name ? null : s + r.name); }}><b>${r.name}</b><small>${rowWords(r, s ? p.me || "you" : foe)}</small><span class="lk-bar" aria-hidden="true">${bar(r.sent, s ? "o" : "y")}${bar(r.blocked + r.prevented, "blk")}${bar(r.gained, "heal")}${bar(lent(r), "lent")}</span></button><span class="val">${lent(r) && valueOf(r) === "–" ? null : valueOf(r)}${lent(r) ? html`<small>+${lent(r)}</small>` : null}</span></div>`; })}</div>
    <p class="lk-p" data-b="look-note">${c.unnamed ? "An attack is counted with every bonus it had when it landed. What a card gave to others, or took off an attack, stands beside its total and is not in it." : "An attack is counted with every bonus it had when it landed. This game was kept before Look back could say which card gave it."}${c.unnamed && c.unnamed[s] ? " " + c.unnamed[s] + " of the power here came from somewhere this count cannot name." : ""}</p>`;
}

/* a game between two phones (ui/session.js `story`), counted on this phone's own copy; `over`: the server's word, when it ended the game */
function counted(x, env){ var c = TL().count({actions: x.actions}, env, x.start); if(!c.over && x.over) c.over = x.over; return x.seat ? TL().mine(c) : c; }
function Sheet(p){
  var env = p.env || root, st = P.useState({res: p.res || null, err: null}), s = st[0], set = st[1];
  var tb = P.useState(p.tab || "stats"), tab = tb[0], setTab = tb[1], wh = P.useState(0), who = wh[0], setWho = wh[1], tn = P.useState(p.turn != null ? p.turn : null), turn = tn[0], setTurn = tn[1];
  var rd = P.useState(null), read = rd[0], setRead = rd[1], body = P.useRef(null), esc = P.useRef(null), foe = p.foe || "They";
  var c = s.res, back = p.res && p.at != null ? p.at : null;
  /* the page is drawn first, then the game is counted (tens of milliseconds on a phone): the tap that opened it is answered at once */
  P.useEffect(function(){
    if(c) return;
    var t = setTimeout(function(){ try { set({res: p.story ? counted(p.story(), env) : TL().count(p.rec, env), err: null}); } catch(e){ set({res: null, err: String(e && e.message || e)}); } }, 30);
    return function(){ clearTimeout(t); };
  }, []);
  P.useEffect(function(){
    var el = (back != null || p.turn != null) && body.current && body.current.querySelector(p.tab === "moments" ? '[data-b="look-moment"][data-turn="' + p.turn + '"]' : '[data-b="look-turn"]'); if(el) body.current.scrollTop = el.getBoundingClientRect().top - body.current.getBoundingClientRect().top - 8;
  }, []);
  var sent = root.DawnUISend.useSend({rec: p.rec, end: c && !p.old ? c : null, steady: p.steady});
  esc.current = function(){ if(read) setRead(null); else p.onClose(); };
  P.useEffect(function(){
    var k = function(e){ if(e.key !== "Escape") return; e.preventDefault(); e.stopImmediatePropagation(); esc.current(); };
    root.addEventListener("keydown", k, true); return function(){ root.removeEventListener("keydown", k, true); };
  }, []);
  var go = function(x){ setTab(x); if(body.current) body.current.scrollTop = 0; };
  var at = c ? turn != null ? turn : back != null ? (c.turns.filter(function(t){ return t.at && t.at.i === back; })[0] || c.turns[c.turns.length - 1]).turn : c.turns[c.turns.length - 1].turn : null;
  var left = P.useMemo(function(){ return c ? c.left || [0, 1].map(function(i){ return TL().left(c.end, i, env); }) : null; }, [c]);
  var tabs = [["stats", "Stats"], ["cards", "Cards"], ["moments", "Highlights"]].concat(p.onWatch && !s.err ? [["replay", "Replay"]] : []);   /* the last is a door: the replay is the table itself (ui/replay.js). It has its place from the first moment and opens once the game is counted: it used to come in late and push the other three aside (J584) */
  return html`<div class="lk" data-b="look" role="dialog" aria-modal="true" aria-label="Look back">
    <div class="lk-top"><div><h2>Look back</h2><p data-b="look-line">${c ? (p.me ? p.me + " against " + foe + ". " : "") + AG().ending({over: c.over, turn: c.turn, life: c.life}, foe, p.me).line + "." : (p.me ? p.me + " against " + foe : "Against " + foe) + "."}</p></div>${sent.go ? html`<${root.DawnUISend.Button} label="Send this game to a friend" onClick=${function(){ sent.go(null); }}/>` : null}</div>${sent.said}
    <div class="lk-bd" data-b="look-body" ref=${body}>${p.old && c ? html`<p class="lk-p" data-b="look-old">Played on an older version of Dawnblade: the numbers are kept, the replay is not.</p>` : null}${s.err ? html`<p class="lk-p" data-b="look-err">This game could not be counted: ${s.err}.</p>` : !c ? null
      : tab === "cards" ? html`<${Cards} c=${c} foe=${foe} me=${p.me} who=${who} onWho=${setWho} onRead=${setRead}/>`
      : tab === "moments" ? html`<${root.DawnUIMoments.List} c=${c} foe=${foe} me=${p.me} onWatch=${p.onWatch} onSend=${sent.go && function(m, i){ sent.go({turn: m.turn, from: m.at.from, to: m.at.to}, i); }} onRead=${setRead}/>`
      : html`<${Stats} c=${c} foe=${foe} me=${p.me} left=${left} turn=${at} tries=${p.tries} onTurn=${setTurn} onTry=${p.onTry} onWatch=${p.onWatch} onRead=${setRead}/>`}</div>
    <div class="lk-tabs"><button class="bk" data-tap data-b="look-close" aria-label=${p.closeLabel || "Back to the result"} onClick=${p.onClose}>‹</button>${tabs.map(function(t){ return html`<button class=${tab === t[0] ? "on" : ""} data-tap data-b=${"look-tab-" + t[0]} disabled=${t[0] === "replay" && !c} aria-pressed=${tab === t[0]} onClick=${function(){ if(t[0] === "replay") p.onWatch(null, c); else go(t[0]); }}>${t[1]}</button>`; })}</div>
  </div><${AG().Read} c=${read} onClose=${function(){ setRead(null); }}/>`;
}

return {Sheet: Sheet, counted: counted, near: near, Face: Face, voice: voice, STATS: STATS, moreRows: moreRows, rowWords: rowWords, giftWords: giftWords, lent: lent, valueOf: valueOf, total: total, hitWords: hitWords, grouped: grouped, chartOf: chartOf, BOX: BOX, times: times};
});
