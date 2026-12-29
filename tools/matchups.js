/* ============================================================
   tools/matchups.js — M10, THE MATCHUP ANALYSIS (v7.48; answers J29)

       node tools/matchups.js                       # the full grid, 2 seeds, both turn orders
       node tools/matchups.js '' '' 3               # 3 seeds a cell-order
       node tools/matchups.js kayo,fai lyath 2      # a slice
       node tools/matchups.js '' '' 3 --write       # also write MATCHUPS.md (GENERATED: rerun, never hand-edit)
       node tools/matchups.js '' '' 3 --json <file> # the raw per-cell numbers
       node tools/matchups.js kayo,bravo '' 1 --sharp  # the search pilot (~1 s a game), the PILOT/DECK cross-check
       node tools/matchups.js '' '' 3 --from 4 --json <file>   # seeds 4 to 6: a grid is split over the cores this way
       node tools/matchups.js --table <a.json>,<b.json>        # no games: those files' grids as data/matchups.js, what the computer drafts from (engine/draft.js)
       node tools/matchups.js '' '' 1 --sharp --write  # the whole grid under Sharp -> MATCHUPS-SHARP.md (~5 min)

   `npm run play` answers WHO wins. This answers WHY, per cell: the win rate in each turn order, then for each seat
   the damage it dealt BY KIND (combat, arcane, other), the reactions and instants it played and the ones it ended the
   game holding, its over-blocks and its under-blocks, its pitch-starved turns, and the cards it drew and never played.
   From those it names the loser's weakness as PILOT (the AI misplayed more than the winner) or DECK (out-damaged on
   clean play) or VARIANCE. That verdict is a HEURISTIC over the counters below, and the report says so.

   IT IS A MEASURING INSTRUMENT (like tourney.js): nothing asserts. It drives `selfplay.play` — the ONE drive loop —
   through its `observe` hook, and reads only judge readers (`linkNow`, `defValueNow`, `moves`) and state.

   THE MEASURES, EXACTLY (each is a reading of one transition, `before` -> `after`):
   - DAMAGE BY KIND: a fall in a hero's life. ARCANE when the other seat's `hist.arc` rose on that transition (the
     dealer's arcane record, effects.js `arcaneHit`); COMBAT when the transition closed a reaction step on an open link
     aimed at that hero; OTHER otherwise (life loss, effect damage, a seat's own costs).
   - A LINK'S CLOSE: `before.step === "reaction"` and `after.step` is not, with `before.pend` open. `linkNow(before)`
     gives the power and the wall; the declared hand blockers are `blockH`, valued by `defValueNow`.
     OVER-BLOCK: some declared HAND card could have stayed home and the wall would still stop the link
     (wall - its value >= power > 0). WASTED = wall - power on those links.
     UNDER-BLOCK (lethal): the hit killed (the life it really took, on that transition) and the defender's undeclared cards that
     `judge.legal` would have taken (a hand card at its defend step, a defense reaction at its reaction step) defend for enough
     to have lived. GEAR (PILOT-6, Gemini round 3's #2: OVER-BLOCK reads HAND cards only, so an iron dump was invisible):
     `gearBlocks` = equipment pieces declared; `gearWorn` = those the block wears (`game.gearBlockApply` lowers their
     defence: blade break, battleworn, temper, guardwell); `gearWornSafe` = worn pieces on a link the hand alone would
     have survived (power - the hand wall < life); `gearOver` = links where a declared PIECE could have stayed home and
     the wall still stops it, `gearOverWorn` = those where that spare piece wears. Shown, never scored (yet).
     HIT HOLDING: any hit taken while an undeclared hand card could have blocked it whole — a count, not
     an error by itself (FaB keeps cards to attack with), so it is reported, never scored.
   - PITCH-STARVED TURN: the turn player ends its turn holding an ACTION point and a non-blue action card, and
     `judge.moves` offers it no play at all (it cannot pay). STARVED-SAFE (PILOT-4) when, since its own last end of
     turn, it blocked a link with hand cards that would have KILLED it without them (`savedBy`): the empty turn was the
     price of living, not a misplay — shown, never scored. Only `starved` counts in `errRate`.
   - REACTIONS: attack reactions, defense reactions and instants PLAYED (a `play` of that card); STRANDED = held in hand
     or arsenal when the game ended.
   - CARD FATES: every card that entered a seat's hand: played, pitched, blocked with, other (discarded, banished, …),
     or still held at the end. "Unplayed" ranks non-blue cards by the share that were never played or blocked with.
   ============================================================ */
const S = require("./selfplay.js");
const P = require("../engine/priority.js");
const PR = require("../engine/parser.js");
const GM = require("../engine/game.js");
const {W, J} = S;

/* ---------- pure pieces (a drill may hand them synthetic numbers) ---------- */

function freshSeat(){
  return {games: 0, wins: 0, draws: 0, first: {g: 0, w: 0}, second: {g: 0, w: 0}, turns: 0,
          dmg: {combat: 0, arcane: 0, other: 0}, rx: {ar: 0, dr: 0, inst: 0}, stranded: 0,
          over: 0, wasted: 0, underLethal: 0, hitHolding: 0, starved: 0, starvedSafe: 0,
          gearBlocks: 0, gearWorn: 0, gearWornSafe: 0, gearOver: 0, gearOverWorn: 0, cards: {}};
}
function addSeat(a, b){
  ["games", "wins", "draws", "turns", "stranded", "over", "wasted", "underLethal", "hitHolding", "starved", "starvedSafe",
   "gearBlocks", "gearWorn", "gearWornSafe", "gearOver", "gearOverWorn"].forEach(k => a[k] += b[k] || 0);
  ["first", "second"].forEach(k => { a[k].g += b[k].g; a[k].w += b[k].w; });
  Object.keys(a.dmg).forEach(k => a.dmg[k] += b.dmg[k]);
  Object.keys(a.rx).forEach(k => a.rx[k] += b.rx[k]);
  Object.entries(b.cards).forEach(([nm, f]) => {
    const t = a.cards[nm] || (a.cards[nm] = {drawn: 0, played: 0, pitched: 0, blocked: 0, other: 0, held: 0, blue: f.blue});
    ["drawn", "played", "pitched", "blocked", "other", "held"].forEach(k => t[k] += f[k]);
  });
  return a;
}
/* the errors a pilot made, per game: a lethal under-block is the costliest single misplay there is */
const errRate = s => s.games ? (s.over + 3 * s.underLethal + s.starved + s.stranded * 0.5) / s.games : 0;
/* a SURVIVAL block: the hand blockers (their summed live value `blockVal`) were all that stood between the link and
   the defender's death — without them the hit would have taken `hp` or more */
const savedBy = (power, wall, blockVal, hp) => blockVal > 0 && power > 0 && power - (wall - blockVal) >= hp;
const dmgOf = s => s.dmg.combat + s.dmg.arcane + s.dmg.other;
const dmgPerTurn = s => s.turns ? dmgOf(s) / s.turns : 0;

/* PILOT, DECK or VARIANCE for the LOSING side of a cell (a = the loser, b = the winner). Pilot: it erred a full
   misplay a game more than the winner. Deck: on comparable play it dealt under 80% of the winner's damage a turn.
   Otherwise the result is inside the noise this project measures (tourney.js: a hero's count moves by a median of 6). */
function verdict(a, b){
  const de = errRate(a) - errRate(b), dr = dmgPerTurn(b) ? dmgPerTurn(a) / dmgPerTurn(b) : 1;
  if(de >= 1) return {k: "PILOT", why: `misplays ${errRate(a).toFixed(1)}/game vs ${errRate(b).toFixed(1)}`};
  if(dr < 0.8) return {k: "DECK", why: `deals ${dmgPerTurn(a).toFixed(1)} a turn vs ${dmgPerTurn(b).toFixed(1)} on comparable play`};
  return {k: "VARIANCE", why: `misplays ${errRate(a).toFixed(1)} vs ${errRate(b).toFixed(1)}, damage ${(dr * 100).toFixed(0)}% of the winner's`};
}
/* the cards a hero draws and does not use: non-blue, drawn at least `min` times, by the share never played/blocked */
function unplayed(seat, min){
  return Object.entries(seat.cards).filter(([, f]) => !f.blue && f.drawn >= (min || 4))
    .map(([nm, f]) => ({nm, drawn: f.drawn, idle: (f.pitched + f.held + f.other) / f.drawn, held: f.held / f.drawn,
                        played: f.played / f.drawn}))
    .sort((x, y) => y.idle - x.idle || x.nm.localeCompare(y.nm));
}

/* ---------- one game, observed ---------- */

const isRx = c => PR.isAR(c) ? "ar" : PR.isDR(c) ? "dr" : PR.isInstantT(c) ? "inst" : null;
const heldOf = sd => { const m = new Map(); (sd.hand || []).forEach(c => c && m.set(c.uid, c));
  if(sd.arsenal) m.set(sd.arsenal.uid, sd.arsenal); return m; };

function observeGame(k0, k1, seed, first, sharp, onUnder){
  const g = S.match(k0, k1, seed, first);
  const st = [freshSeat(), freshSeat()];
  const fate = (s, c, k) => { const t = st[s].cards[c.name] || (st[s].cards[c.name] =
    {drawn: 0, played: 0, pitched: 0, blocked: 0, other: 0, held: 0, blue: c.pitch === 3}); t[k]++; };
  [0, 1].forEach(s => heldOf(g.sides[s]).forEach(c => fate(s, c, "drawn")));

  /* the LAST state at which the defender could still have added to the wall: its defend step (a card from hand) and
     its own reaction-step decision (a defense reaction from hand or arsenal), for the link in flight. A card counts as
     spare only if `judge.legal` would have taken it THERE — a defense reaction is not a defend-step card, Dominate
     caps the wall, and a reaction nobody can pay for is not spare. */
  let atDef = null, atRx = [null, null], playing = [null, null], saved = [false, false];
  const linkId = g => g.pend && g.pend.card ? g.pend.card.uid : null;
  const observe = (b, a, act, seat) => {
    if(b.pend && b.pend.card){
      if(b.step === "defend") atDef = b;
      if(b.step === "reaction") atRx[seat] = b;
    }
    /* damage by kind */
    [0, 1].forEach(v => {
      const d = (b.sides[v].hp || 0) - (a.sides[v].hp || 0);
      if(d <= 0) return;
      const u = 1 - v, ha = (a.sides[u].hist || {}).arc || 0, hb = (b.sides[u].hist || {}).arc || 0;
      const kind = (a.turn === b.turn && ha > hb) ? "arcane"
        : (b.step === "reaction" && b.pend && b.pend.card && P.defendingPlayer(b) === v) ? "combat" : "other";
      st[u].dmg[kind] += d;
    });
    /* a link's close: over- and under-blocks */
    if(b.step === "reaction" && a.step !== "reaction" && b.pend && b.pend.card){
      const ln = J.linkNow(b), def = P.defendingPlayer(b), sd = b.sides[def], id = linkId(b);
      if(ln && ln.power > 0){
        const bh = (sd.blockH || []).filter(u => (sd.hand || []).some(c => c && c.uid === u));
        const val = u => J.defValueNow(b, def, u) || 0;
        if(savedBy(ln.power, ln.wall, bh.reduce((x, u) => x + val(u), 0), sd.hp || 0)) saved[def] = true;
        if(bh.some(u => ln.wall - val(u) >= ln.power)){ st[def].over++; st[def].wasted += ln.wall - ln.power; }
        const bg = (sd.blockG || []).map(u => (sd.gear || []).find(c => c && c.uid === u)).filter(Boolean);
        if(bg.length){
          const worn = c => GM.gearDef(GM.gearBlockApply(c, 0)) < GM.gearDef(c);
          const handWall = bh.reduce((x, u) => x + val(u), 0);
          const nWorn = bg.filter(worn).length;
          st[def].gearBlocks += bg.length; st[def].gearWorn += nWorn;
          if(ln.power - handWall < (sd.hp || 0)) st[def].gearWornSafe += nWorn;
          const spareG = bg.filter(c => ln.wall - val(c.uid) >= ln.power);
          if(spareG.length){ st[def].gearOver++; if(spareG.some(worn)) st[def].gearOverWorn++; }
        }
        if(ln.n > 0){
          const dS = atDef && linkId(atDef) === id ? atDef : null, rS = atRx[def] && linkId(atRx[def]) === id ? atRx[def] : null;
          const held = [...(sd.hand || []), ...(sd.arsenal ? [sd.arsenal] : [])].filter(c => c && bh.indexOf(c.uid) < 0 && c.def > 0);
          const spare = held.filter(c => isRx(c) === "dr"
              ? !!rS && J.legal(rS, {t: "play", uid: c.uid, from: sd.arsenal && sd.arsenal.uid === c.uid ? "arsenal" : "hand"}, def) === null
              : !!dS && (sd.hand || []).indexOf(c) >= 0 && J.legal(dS, {t: "defend", uid: c.uid}, def) === null)
            .map(c => J.defValueNow(b, def, c.uid) || c.def).sort((x, y) => y - x);
          const spareSum = spare.reduce((x, y) => x + y, 0);
          if(spare.length && spare[0] >= ln.n) st[def].hitHolding++;
          /* the life the hit ACTUALLY took on this transition (prevention, a late pump), never the reader's forecast */
          const took = (sd.hp || 0) - (a.sides[def].hp || 0);
          if(a.sides[def].hp <= 0 && took > 0 && took - spareSum < sd.hp){
            st[def].underLethal++;
            if(onUnder) onUnder({def, k: [k0, k1][def], foe: [k0, k1][1 - def], seed, first, turn: b.turn, hp: sd.hp, took,
              powerAtDef: dS ? (J.linkNow(dS) || {}).power : null, power: ln.power, wall: ln.wall, n: ln.n,
              spare: held.map(c => ({name: c.name, dr: isRx(c) === "dr", def: c.def, legalDef: !!dS && J.legal(dS, {t: "defend", uid: c.uid}, def) === null,
                legalRx: isRx(c) === "dr" && !!rS && J.legal(rS, {t: "play", uid: c.uid, from: sd.arsenal && sd.arsenal.uid === c.uid ? "arsenal" : "hand"}, def) === null})),
              blocked: bh.length, card: b.pend.card.name, dSeen: !!dS, rSeen: !!rS, atDef: dS});
          }
        }
      }
    }
    /* pitch starvation at the turn player's own end of turn */
    if(act.t === "endTurn" && seat === b.turnPlayer){
      const sd = b.sides[seat];
      const wants = (sd.hand || []).some(c => c && c.pitch !== 3 && /\baction\b/i.test(c.tt || "") && !isRx(c));
      if((sd.ap || 0) > 0 && wants && !J.moves(b, seat).some(m => m.t === "play")) st[seat][saved[seat] ? "starvedSafe" : "starved"]++;
      saved[seat] = false;
    }
    /* reactions played */
    if(act.t === "play"){
      const c = heldOf(b.sides[seat]).get(act.uid), r = c && isRx(c);
      if(r) st[seat].rx[r]++;
    }
    /* card fates: entering and leaving hand + arsenal. A played card leaves the hand when its cost is PAID (the
       `payConfirm` after the `play`), so the play is remembered per seat until the card goes. */
    if((act.t === "play" || act.t === "activate") && act.uid != null) playing[seat] = act.uid;
    [0, 1].forEach(s => {
      const hb = heldOf(b.sides[s]), ha = heldOf(a.sides[s]);
      ha.forEach((c, u) => { if(!hb.has(u)) fate(s, c, "drawn"); });
      hb.forEach((c, u) => {
        if(ha.has(u)) return;
        const pz = (a.sides[s].pitch || []).some(x => x && x.uid === u);
        const blk = (b.sides[s].blockH || []).indexOf(u) >= 0;
        fate(s, c, pz ? "pitched" : blk ? "blocked" : playing[s] === u ? "played" : "other");
      });
    });
  };
  /* `--sharp`: the search pilot (`{search: true}`, what the Circuit plays) in both seats — the PILOT/DECK cross-check:
     a cell that turns when the pilot sharpens was a pilot weakness */
  const r = S.play(g, 4000, sharp ? {observe, act: (n, s) => S.SP.act(n, s, {search: true})} : {observe});
  const n = r.game, w = n.over ? n.over.winner : null;
  [0, 1].forEach(s => {
    const x = st[s];
    x.games = 1; x.turns = Math.ceil((n.turn || 1) / 2);
    if(w === s) x.wins = 1; if(n.over && w == null) x.draws = 1;
    const ord = (n.firstPlayer != null ? n.firstPlayer : first) === s ? "first" : "second";
    x[ord].g = 1; if(w === s) x[ord].w = 1;
    heldOf(n.sides[s]).forEach(c => { fate(s, c, "held"); if(isRx(c)) x.stranded++; });
  });
  return {st, verdict: r.verdict, refusals: r.errs.length, viols: r.viols.length};
}

/* ---------- the grid ---------- */

function runGrid(A, B, seeds, onGame, sharp, from){
  const cells = {}, totals = {}, faults = {refusals: 0, viols: 0, stalls: 0, games: 0};
  const done = new Set();
  A.forEach(a => B.forEach(b => {
    if(a === b) return;                               /* a mirror measures the chair, not a matchup */
    const key = [a, b].sort().join("|");
    if(done.has(key)) return; done.add(key);
    const [x, y] = key.split("|");
    const cell = cells[key] = {a: x, b: y, sa: freshSeat(), sb: freshSeat()};
    for(let s = from || 1; s < (from || 1) + seeds; s++) for(const first of [0, 1]){
      const seed = 7919 * s + first;
      const o = observeGame(x, y, seed, first, sharp);
      addSeat(cell.sa, o.st[0]); addSeat(cell.sb, o.st[1]);
      faults.games++; faults.refusals += o.refusals; faults.viols += o.viols; if(o.verdict === "STALL") faults.stalls++;
      if(onGame) onGame(faults.games);
    }
    addSeat(totals[x] || (totals[x] = freshSeat()), cell.sa);
    addSeat(totals[y] || (totals[y] = freshSeat()), cell.sb);
  }));
  return {cells, totals, faults};
}

const pct = (w, g) => g ? Math.round(100 * w / g) + "%" : "—";
const per = (v, g) => g ? (v / g).toFixed(1) : "—";
const name = k => (W.HEROES.find(h => h.k === k) || {}).n || k;
function mix(s){
  const t = dmgOf(s) || 1;
  return `${Math.round(100 * s.dmg.combat / t)}/${Math.round(100 * s.dmg.arcane / t)}/${Math.round(100 * s.dmg.other / t)}`;
}

function report(res, meta){
  const {cells, totals, faults} = res, L = [];
  const heroes = Object.keys(totals).sort((x, y) => totals[y].wins / totals[y].games - totals[x].wins / totals[x].games);
  L.push("# MATCHUPS — M10, the matchup analysis (GENERATED by `node tools/matchups.js " + meta.args + "`; rerun, never hand-edit)");
  L.push("");
  L.push(`v${meta.ver} · ${faults.games} games · ${meta.seeds} seed(s) per cell per turn order · mirrors skipped · pilot: ${meta.sharp ? "the search AI (Sharp)" : "the rule AI (Steady)"} in both seats.`);
  L.push(`Health: refusals ${faults.refusals} · invariant violations ${faults.viols} · stalls ${faults.stalls}.`);
  L.push("");
  L.push("Every number is a COUNT over these games; a cell holds " + (2 * meta.seeds) + " games, so a cell's win rate moves by");
  L.push("a game or two between seeds (tourney.js's band). Read a cell's WHY, not its decimals. The PILOT/DECK/VARIANCE verdict is");
  L.push("a heuristic (`verdict()` in the tool): PILOT = the loser misplayed a full error a game more than the winner; DECK =");
  L.push("on comparable play the loser dealt under 80% of the winner's damage a turn.");
  L.push("");
  L.push("## Heroes");
  L.push("");
  L.push("| hero | win | first | second | dmg/turn | combat/arcane/other % | over-blocks/g | lethal under-blocks | hits holding/g | starved/g | starved after a survival block/g | reactions/g | stranded/g | gear worn/g (on a survivable hit) | gear over-blocks/g (spare piece worn) |");
  L.push("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  heroes.forEach(k => { const s = totals[k];
    L.push(`| ${name(k)} | ${pct(s.wins, s.games)} | ${pct(s.first.w, s.first.g)} | ${pct(s.second.w, s.second.g)} | ${dmgPerTurn(s).toFixed(1)} | ${mix(s)} | ${per(s.over, s.games)} | ${s.underLethal} | ${per(s.hitHolding, s.games)} | ${per(s.starved, s.games)} | ${per(s.starvedSafe, s.games)} | ${per(s.rx.ar + s.rx.dr + s.rx.inst, s.games)} | ${per(s.stranded, s.games)} | ${per(s.gearWorn, s.games)} (${per(s.gearWornSafe, s.games)}) | ${per(s.gearOver, s.games)} (${per(s.gearOverWorn, s.games)}) |`); });
  L.push("");
  L.push("## The grid (row hero's win rate against the column hero)");
  L.push("");
  const ab = k => k;   /* the key: two Viserais share a first name */
  L.push("| | " + heroes.map(ab).join(" | ") + " |");
  L.push("|---|" + heroes.map(() => "---").join("|") + "|");
  heroes.forEach(r => L.push(`| ${name(r)} | ` + heroes.map(c => {
    if(r === c) return "·";
    const cell = cells[[r, c].sort().join("|")]; if(!cell) return "";
    const s = cell.a === r ? cell.sa : cell.sb;
    return pct(s.wins, s.games);
  }).join(" | ") + " |"));
  L.push("");
  L.push("## Lopsided cells — WHY (a side winning 70% or more)");
  L.push("");
  const lop = Object.values(cells).map(c => {
    const aw = c.sa.wins / c.sa.games, win = aw >= 0.5 ? [c.a, c.sa, c.b, c.sb] : [c.b, c.sb, c.a, c.sa];
    return {c, wk: win[0], w: win[1], lk: win[2], l: win[3], rate: Math.max(aw, c.sb.wins / c.sb.games)};
  }).filter(x => x.rate >= 0.7).sort((x, y) => y.rate - x.rate || x.wk.localeCompare(y.wk));
  const tally = {PILOT: 0, DECK: 0, VARIANCE: 0};
  lop.forEach(x => {
    const v = verdict(x.l, x.w); tally[v.k]++;
    L.push(`- **${name(x.wk)} over ${name(x.lk)} ${pct(x.w.wins, x.w.games)}** (first ${pct(x.w.first.w, x.w.first.g)}, second ${pct(x.w.second.w, x.w.second.g)}) — ${v.k}: ${v.why}. ` +
      `Damage a turn ${dmgPerTurn(x.w).toFixed(1)} (${mix(x.w)}) vs ${dmgPerTurn(x.l).toFixed(1)} (${mix(x.l)}); ` +
      `loser over-blocks ${x.l.over}, lethal under-blocks ${x.l.underLethal}, starved ${x.l.starved} (+${x.l.starvedSafe} after a survival block, unscored), reactions ${x.l.rx.ar + x.l.rx.dr + x.l.rx.inst} played / ${x.l.stranded} stranded.`);
  });
  if(!lop.length) L.push("- none at this sample size.");
  L.push("");
  L.push(`Verdicts over the lopsided cells: PILOT ${tally.PILOT} · DECK ${tally.DECK} · VARIANCE ${tally.VARIANCE}.`);
  L.push("");
  L.push("## Cards drawn and not used (non-blue, drawn 4+ times; idle = pitched, discarded or still held)");
  L.push("");
  heroes.forEach(k => {
    const u = unplayed(totals[k]).slice(0, 4);
    if(!u.length) return;
    L.push(`- **${name(k)}**: ` + u.map(c => `${c.nm} ${Math.round(100 * c.idle)}% idle of ${c.drawn} (${Math.round(100 * c.held)}% stuck in hand)`).join(" · "));
  });
  L.push("");
  return L.join("\n");
}

/* THE DRAFT'S TABLE: one number for each pair, my win rate against yours. A cell is a handful of games and lies by a game or two, so each is drawn toward what the two
   heroes' records say of them (as if `LEAN` more games had gone that way). A draw is half a win. w[a][b] + w[b][a] = 100, a mirror is 50 */
const LEAN = 6;
function tableOf(grids, heroes){
  const n = {}, tot = {}, F = {g: 0, w: 0}; heroes.forEach(h => { tot[h] = {g: 0, w: 0}; });
  grids.forEach(r => Object.values(r.cells).forEach(c => { const k = c.a + "|" + c.b, x = n[k] || (n[k] = {g: 0, w: 0}), w = c.sa.wins + c.sa.draws / 2; x.g += c.sa.games; x.w += w;
    [[c.a, w, c.sa], [c.b, c.sa.games - w, c.sb]].forEach(([h, won, s]) => { tot[h].g += s.games; tot[h].w += won; F.g += s.first.g; F.w += s.first.w; }); }));
  const rate = h => tot[h].g ? tot[h].w / tot[h].g : .5, w = heroes.map(() => heroes.map(() => 50));
  heroes.forEach((a, i) => heroes.forEach((b, j) => { if(j <= i) return; const flip = !n[a + "|" + b], x = n[a + "|" + b] || n[b + "|" + a]; if(!x) throw new Error("no games of " + a + " against " + b);
    const won = flip ? x.g - x.w : x.w, lean = Math.min(.9, Math.max(.1, .5 + (rate(a) - rate(b)) / 2)); w[i][j] = Math.round(100 * (won + LEAN * lean) / (x.g + LEAN)); w[j][i] = 100 - w[i][j]; }));
  return {heroes: heroes.slice(), w, first: F.g ? Math.round(100 * F.w / F.g) : 50, games: grids.reduce((s, r) => s + r.faults.games, 0)};
}
const tableFile = (t, ver) => `/* WHAT THE COMPUTER DRAFTS FROM (engine/draft.js) — GENERATED by \`node tools/matchups.js --table <grids>\`; never edit by hand.
   w[i][j]: how often heroes[i] beats heroes[j], in a hundred, when the computer plays both (${t.games} games at v${ver}); first: how often whoever starts wins.
   It is about how the computer's own hand plays these decks, and no page shows it to a player. */
(function(root, rec){
  if(typeof module === "object" && module.exports) module.exports = rec;
  else root.DAWN_MATCHUPS = rec;
})(typeof window !== "undefined" ? window : this, {ver: "${ver}", games: ${t.games}, first: ${t.first},
heroes: ${JSON.stringify(t.heroes)},
w: [
${t.w.map(r => JSON.stringify(r)).join(",\n")}
]});
`;

module.exports = {tableOf, tableFile, freshSeat, addSeat, errRate, savedBy, dmgPerTurn, verdict, unplayed, observeGame, runGrid, report};
if(require.main !== module) return;

const argv = process.argv.slice(2), flags = new Set(argv.filter(x => x.startsWith("--")));
const pos = argv.filter((x, i) => !x.startsWith("--") && !(i > 0 && /^--(json|from|table)$/.test(argv[i - 1])));
const keys = W.HEROES.map(h => h.k);
const list = a => (a && a.trim()) ? a.split(",").map(x => x.trim()).filter(Boolean) : keys;
const A = list(pos[0]), Bk = list(pos[1]), seeds = +(pos[2] || 2);
[...A, ...Bk].forEach(k => { if(!keys.includes(k)) { console.error("unknown hero " + k + " (one of " + keys.join(",") + ")"); process.exit(2); } });
const fs = require("fs"), path = require("path");
const ver = (fs.readFileSync(path.join(__dirname, "..", "data", "site.js"), "utf8").match(/APP_VER = "([^"]+)"/) || [])[1];
const valueOf = f => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : null; };
if(flags.has("--table")){
  const t = tableOf(valueOf("--table").split(",").map(f => JSON.parse(fs.readFileSync(f, "utf8"))), keys); fs.writeFileSync(path.join(__dirname, "..", "data", "matchups.js"), tableFile(t, ver));
  console.log("data/matchups.js: " + t.games + " games, whoever starts wins " + t.first + "%"); process.exit(0);
}
const t0 = Date.now(), from = +(valueOf("--from") || 1);
const sharp = flags.has("--sharp");
const res = runGrid(A, Bk, seeds, n => { if(n % (sharp ? 5 : 50) === 0) process.stderr.write(`  ${n} games, ${Math.round((Date.now() - t0) / 1000)} s\n`); }, sharp, from);
const out = report(res, {ver, seeds, sharp, args: [pos[0] ? `'${pos[0]}'` : "''", pos[1] ? `'${pos[1]}'` : "''", seeds].join(" ") + (sharp ? " --sharp" : "") + (flags.has("--write") ? " --write" : "")});
console.log(out);
/* the search pilot's grid is its own generated file: the Steady report stays the one `--write` keeps */
if(flags.has("--write")) fs.writeFileSync(path.join(__dirname, "..", sharp ? "MATCHUPS-SHARP.md" : "MATCHUPS.md"), out + "\n");
const ji = argv.indexOf("--json"); if(ji >= 0 && argv[ji + 1]) fs.writeFileSync(argv[ji + 1], JSON.stringify(res));
console.error(`done: ${res.faults.games} games in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(res.faults.refusals || res.faults.viols || res.faults.stalls ? 1 : 0);
