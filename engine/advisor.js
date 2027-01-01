/* ============================================================
   Dawnblade engine — advisor.js (Phase 1 extraction)
   the Coach's call — pure move evaluation, extracted verbatim
   from index.html. No DOM, no React: state in, coaching out.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports)
    module.exports = factory(require("./parser.js"), require("./priority.js"));
  else root.DawnAdvisor = factory(root.DawnParser, root.DawnPriority);
})(typeof self!=="undefined" ? self : this, function(P, PRI){

const {fxParse, effCost, isAttack, isArrow, isWeapon, isAR, isRx, isInstantT, costsAP, hasKw, runeCount} = P;

/* Side accessors, declared locally so this module keeps its own dependencies.
   The trainer defines the same two names globally, which is what lets the
   sync guard compare the function bodies below character for character. */
const you = s => s.sides[0];
const opp = s => s.sides[1];

function advPitchPotential(hand, excl){ return hand.reduce((a,c,i)=> i===excl ? a : a+(c.pitch||0), 0); }
/* A SWING IS A CARD THAT MAKES AN ATTACK. `parser.isAttack` reads the type line
   for attack + action, so a weapon ("Weapon - Sword (2H)") is never one — its
   "Attack" is the activated ability. The table's seat policy values a weapon
   swing too (it asks the judge's readers); this is the advisor's reading of the
   same fact: `parser.isWeapon` is a weapon TYPE that prints a weapon attack
   (not Cosmo's or the Crucible's quoted grants), so a swing is priced by its
   power plus the pending next-attack grants. */
const swings = c => isAttack(c) || (isWeapon(c) && (c.power||0) > 0);
/* A RUNECHANT DEALS 1 (its printed token), unless the caller says otherwise. No build has carried `runeDmg` for a long time, so every caller in
   effects.js handed `undefined`, and the worth of EVERY attack card was NaN: a sort with a NaN in it is each browser's own answer (Safari 16 and
   today's pitched different cards for the same Cold Snap), and the card given up was not the cheapest (v9.90; test/samegame.test.js). */
const runeDmgOf = ctx => ctx && ctx.runeDmg != null ? ctx.runeDmg : 1;
function advCardOut(c, g, ctx){
  const fx = fxParse(c);
  let dmg = 0;
  if(swings(c)){
    dmg = (c.power||0) + (fx.self||0) + you(g).buffNext + runeCount(you(g))*runeDmgOf(ctx);
    fx.conds.forEach(cd=>{ if(cd.op[0]==="self" && ((cd.cond==="atk"&&you(g).hist.atk>0)||(cd.cond==="non"&&you(g).hist.non>0))) dmg += cd.op[1]; });
    /* USURP (v6.43): +2 when a Runechant is there to destroy, and that
       Runechant is the cost, so it deals no arcane on this swing. A hand
       card is a card played, so the cost site's weapon/ally exclusion holds. */
    if(P.usurps(c) && P.usurpTarget(you(g))) dmg += 2 - runeDmgOf(ctx);
    /* THE CARD'S OWN ON-ATTACK BOO (SPXBOOSELF's reader, `ctx.effPowerNow` = judge.effPowerNow):
       Mocking Blow ahead on life swings booed, so its own "+N if booed" applies. Only the boo's
       share is added (the reader with `selfBoo` minus without), so nothing else here moves. */
    if(ctx.effPowerNow && c.uid != null){
      const z = you(g).arsenal && you(g).arsenal.uid === c.uid ? "arsenal" : (you(g).hand || []).some(h => h && h.uid === c.uid) ? "hand" : null;
      const a1 = z && ctx.effPowerNow(g, 0, c.uid, z, {selfBoo: true}), a0 = z && ctx.effPowerNow(g, 0, c.uid, z);
      if(a1 && a0 && a1.power > a0.power) dmg += a1.power - a0.power;
    }
    if((ctx.dBlk||0)>0 && dmg>=4) dmg = Math.max(0, dmg-(ctx.dDef||1));
  }
  fx.ops.concat(swings(c)?fx.onHit:[]).forEach(op=>{ if(op[0]==="arcane") dmg += op[1] + you(g).amp; });
  return dmg;
}
function advValue(c, g, ctx){
  const fx = fxParse(c);
  let v = advCardOut(c,g,ctx);
  fx.ops.concat(swings(c)?fx.onHit:[]).forEach(op=>{
    if(op[0]==="draw") v += 1.6*op[1];
    else if(op[0]==="res") v += op[1];
    else if(op[0]==="rune") v += runeDmgOf(ctx)*op[1]*0.9;
    else if(op[0]==="buffNext") v += op[1]*0.6;
    else if(op[0]==="life") v += op[1]*0.4;
    /* A "this turn" prevention is worth nothing in YOUR action phase: the
       dummy only hits on its own turn, so it expires unspent (QA-C COACH-4). */
    else if(op[0]==="ward") v += ctx.window==="act" ? 0 : op[1]*0.4;
    else if(op[0]==="awd") v += op[1]*0.1;
    else if(op[0]==="amp") v += op[1]*0.7;
    /* `rot` RETIRED in v3.09 — Bloodrot Pox is a real token now, so it is
       valued by the generic `token` branch like every other one. */
  });
  if(fx.perm==="ally") v += (c.power||0)*1.5;
  if(hasKw(c,"boost") && ctx.boostOn!==false) v += 0.8;
  return v - effCost(c, you(g))*0.15;
}
function advBestPitch(hand, need, exclIdx, valueOf){
  if(need<=0) return {idxs:[],gain:0,waste:0,loss:0};
  const n = hand.length; let best=null;
  for(let m=1;m<(1<<n);m++){
    if(exclIdx!=null && (m>>exclIdx&1)) continue;
    let gain=0, loss=0, idxs=[];
    for(let i=0;i<n;i++) if(m>>i&1){ gain+=hand[i].pitch||0; loss+=valueOf(hand[i]); idxs.push(i); }
    if(gain<need) continue;
    const waste = gain-need;
    if(!best || waste<best.waste || (waste===best.waste && loss<best.loss) || (waste===best.waste && loss===best.loss && idxs.length<best.idxs.length))
      best = {idxs,gain,waste,loss};
  }
  return best;
}
/* ---- WHICH WINDOW IS THIS SEAT IN (v2.83) ---------------------------
   THE ADVISOR IS TOLD WHICH WINDOW IT IS IN. IT NEVER SNIFFS, and the
   reason is specific rather than stylistic.

   `advise` was written against the trainer's `mode`. `judge.js` seeds
   `mode` into its opening state — every game carries both vocabularies,
   deliberately, so that neither being present says which engine is
   driving — and then never writes it again. So a table game carries
   `mode:"act"` from the first draw to the last point of life.

   Handing `advise` a judge state unchanged therefore does NOT fail. It
   coaches, confidently, off a frozen field: action-phase advice while
   you are being attacked, in every step of every turn. That is the
   "displayed value is wrong" category — sev-2, the one the player
   TRUSTS — and no drill that checks the advisor returns a line could
   see it.

   So the window is a parameter, and this derives it for a judge state
   off the CR machine and the fields judge actually maintains. The
   trainer passes its own `mode`, which is live and authoritative there
   and retires with `Battle`. */
function advView(g, seat){
  const me = seat || 0;
  /* A payment is an INTERACTION belonging to one seat (judge's `pending`):
     while it is set that seat may only finish or abandon it. */
  if(g.pending && g.pending.seat === me) return {window:"pay", incoming:0};
  /* CR 4.4.3b — the arsenal set is an END-PHASE step, and judge names the
     seat it is asking rather than leaving it to be inferred from turn. */
  if(g.arsenalFor === me) return {window:"arsenal", incoming:0};
  /* CR 7.3.2 — declaring defenders is free and simultaneous, which is why
     it is a different question from holding priority (CR 7.3.3 gives that
     to the TURN player in the very same step). Ask priority.js rather than
     restating it: five hand-rolled copies of "may this be played here"
     once disagreed (v2.40). */
  if(PRI.canDeclareDefenders(g, me))
    return {window:"block", incoming: g.pend ? (g.pend.total || 0) : 0};
  /* Your own attack is on the chain and the reaction window is open. The
     attacker decides which KIND of reaction is legal, which is a different
     question from who holds the window — so this asks who controls the
     attack, exactly as CR 8.1.2a does. */
  if(g.step === "reaction" && (g.attacker != null ? g.attacker : g.turnPlayer) === me)
    return {window:"stack", incoming:0};
  /* Everything else is the action phase, including their turn — where the
     honest coaching is about instants and blocks, which the act branch
     already filters to by asking `legal`-shaped questions of the hand. */
  return {window:"act", incoming:0};
}

function advise(g, ctx){
  const V = c => advValue(c,g,ctx);
  const PV = c => (isAttack(c)&&isArrow(c)) ? V(c)*0.3 : V(c);
  const nm = c => c.name;
  /* NO FALLBACK TO `g.mode`. A missing window would otherwise fall through
     every branch below and land on the action-phase advice, which reads as
     a real answer — the same silent-wrongness this parameter exists to
     stop, just relocated. It says so on screen instead. */
  const win = ctx.window;
  if(win == null) return {line:"(the advisor was not told which step this is)",
    why:"advise() reads ctx.window — see advView. Without it, every step of the game would be coached as an action phase."};
  const incoming = ctx.incoming != null ? ctx.incoming : 0;
  if(win==="pay" && g.pending){
    const need = effCost(g.pending.card, you(g))-you(g).res;
    const set = advBestPitch(you(g).hand, need, g.pending.from==="hand"?g.pending.idx:null, PV);
    if(!set) return {line:"Cancel — you can't cover this cost.", why:"Not enough pitch in hand. Pick a cheaper line."};
    const names = set.idxs.map(i=>nm(you(g).hand[i])).join(" + ");
    /* "(2 floats: spend it …)" — one noun for any count (1.0 polish audit) */
    const left = set.waste ? ` (${set.waste} left floating — spend ${set.waste>1?"them":"it"} before end of turn)` : "";
    return {line:`Pitch ${names} — exactly ${set.gain}${left}.`,
            why:"Fodder first — feed the fire with the cards you'd least like to swing."};
  }
  /* A PIECE THAT PAYS ON THEIR TURN PAYS INSTEAD OF A CARD (SPXCLOAK's reader, `ctx.cloakFor` =
     judge.cloakFor, the one `sparring.cloakFirst` asks). Off your own turn a pitched card is one
     missing from the hand you only draw back up at YOUR end step. When the card you could cast now
     from the arsenal (a reaction or instant: the reaction step, or their action phase) costs more
     than your pool and Spellfire Cloak-type gear covers the difference, say so: activate it first,
     then play the card with nothing pitched. `cloak` / `then` carry the uids as data. */
  const offTurn = (g.turnPlayer != null && g.turnPlayer !== 0) || g.mode === "foeturn" || (g.mode === "block" && g.bphase === "react");
  const ac = you(g).arsenal;
  if(offTurn && ctx.cloakFor && ac && (isRx(ac) || isInstantT(ac)) && win !== "pay" && win !== "arsenal"){
    const owed = effCost(ac, you(g)) - (you(g).res || 0), pc = owed > 0 ? ctx.cloakFor(g, 0, owed, ac.uid) : null;
    if(pc) return {line:`If you play ${nm(ac)} from your arsenal, activate ${pc.name} first — it pays the ${owed} and nothing gets pitched.`,
      why:"Off your turn a pitched card is gone until your own end step; the piece pays so the hand stays full.",
      cloak: pc.uid, then: ac.uid};
  }
  if(win==="stack"){
    const rx = you(g).hand.map(c=>({c,fx:fxParse(c)})).filter(x=>(isAR(x.c)||(isInstantT(x.c)&&x.fx.ops.length>0)) && (x.c.cost||0)<=you(g).res)
      .map(x=>({...x,p:(x.fx.self||0)+x.fx.ops.filter(o=>o[0]==="buffNext").reduce((a,o)=>a+o[1],0)}))
      .sort((a,b)=>b.p-a.p)[0];
    if(rx && rx.p>0) return {line:`React with ${rx.c.name} (+${rx.p}), then pass.`, why:"Reactions land before the iron — every point punches through."};
    return {line:"Pass — let it resolve.", why:"No profitable reaction in hand; keep your cards for the swing back."};
  }
  if(win==="arsenal"){
    /* NEVER A CARD NEXT TURN COULD NOT PAY FOR (SPXARSPAY's reader, `ctx.arsenalPayable` =
       judge.arsenalPayable, the table policy's own maxPitch rule): Macho Grande (cost 7) was
       coached into the arsenal, where it then sat. */
    const payable = c => !ctx.arsenalPayable || ctx.arsenalPayable(g, 0, c.uid, 2);
    if(ctx.arsenalPayable && you(g).hand.length && !you(g).hand.some(payable))
      return {line:"Skip — nothing in hand could be paid for from there next turn.", why:"A card you can't pay for blocks the slot until you can."};
    const arrows = you(g).hand.map((c,i)=>({c,i})).filter(x=>payable(x.c)).filter(x=>isAttack(x.c)&&isArrow(x.c));
    if(arrows.length){ const b=arrows.sort((a,z)=>V(z.c)-V(a.c))[0]; return {line:`Arsenal ${nm(b.c)} — arrows only fire from there.`, why:"Ranger law: the arsenal is your bowstring."}; }
    if(!you(g).hand.length) return {line:"Skip — nothing to stash.", why:""};
    const b = you(g).hand.map((c,i)=>({c,i})).filter(x=>payable(x.c)).sort((a,z)=>V(z.c)-V(a.c))[0];
    return {line:`Arsenal ${nm(b.c)} — it swings again tomorrow.`, why:"Bank your best card; you'll draw back to full anyway."};
  }
  if(win==="block"){
    const inc = incoming, hp = you(g).hp;
    const atkEsts = you(g).hand.filter(isAttack).map(c=>advCardOut(c,g,ctx)).sort((a,b)=>b-a);
    const est = Math.max(3, ((atkEsts[0]||0)+(atkEsts[1]||0)) / (atkEsts.length>1?1.4:1));
    const myTTK = Math.max(1, Math.ceil(opp(g).hp/Math.max(3,est)));
    const dTTK = Math.max(1, Math.ceil(hp/4.2));
    const target = hp<=8 ? 0 : hp<=14 ? 1 : 2;
    const cards = you(g).hand.map((c,i)=>({t:"h",i,d:c.def||0,v:V(c),n:nm(c)})).filter(x=>x.d>0).sort((a,b)=>(a.v-b.v)||(b.d-a.d));
    /* an attack that can't be defended by equipment gets no iron advice (CR 1.0.2, `parser.noEquipDefendWhy`) */
    const noIron = !!P.noEquipDefendWhy(g.pend && g.pend.card);
    const gearB = noIron ? [] : you(g).gear.map((c,i)=>({t:"g",i,d:c.def||0,used:c.used,n:nm(c)})).filter(x=>x.d>0&&!x.used);
    const pool = hp<=14 ? gearB.concat(cards) : cards.concat(gearB);
    let sum=0, picks=[];
    for(const p of pool){ if(inc-sum<=target) break; picks.push(p); sum+=p.d; }
    if(inc-sum>target && sum===0) picks=[], sum=0;
    if(!picks.length) return {line:`Take the ${inc} on the chin.`, why:`Race math: you fell the dummy in ~${myTTK} turns; it needs ~${dTTK} to fell you. Cards hit harder than they block.`};
    return {line:`Block with ${picks.map(p=>p.n).join(" + ")} (${sum}) — take ${Math.max(0,inc-sum)}.`,
            why: hp<=8 ? "You're deep in the red — armor up, survive the round." : `Race math: ~${myTTK} turns to kill, ~${dTTK} to die. Shed the cheap defense, keep the damage.`};
  }
  // act mode
  /* CR 8.1.6 — an instant may be played "any time the player has priority",
     so an empty action point pool ends your ACTIONS, not your turn. This used
     to return here unconditionally and coach "end turn" over a live instant.
     The candidates are still built; `live` below is what survives. */
  const apOut = you(g).ap<1;
  const cands=[];
  you(g).hand.forEach((c,i)=>{
    const fx=fxParse(c); const atk=isAttack(c);
    /* WHERE A CARD MAY BE PLAYED FROM, AND WHETHER ITS ADDITIONAL COST CAN
       BE PAID, are the shared readers both boards ask (v4.91). This was a
       third private copy of the arrow rule, and it never asked the cost —
       so it coached Savage Feast into a hand that could not pay it. */
    if(P.playZoneWhy(c, "hand", {})) return;
    if(P.addCostWhy(you(g), c, effCost(c, you(g)))) return;
    /* CR 8.1.2a / 8.1.3a — a reaction belongs to the reaction step, so it is
       not a candidate in the action phase. tryPlay refuses one; coaching a
       play the game then refuses is worse than not coaching it. */
    if(isRx(c)) return;
    if(!atk&&!fx.playable) return;
    if(effCost(c, you(g)) > you(g).res + advPitchPotential(you(g).hand,i)) return;
    cands.push({c,from:"hand",idx:i,excl:i});
  });
  /* The arsenal card is the same card as one in hand: a reaction waits for its
     step (CR 8.1.2a / 8.1.3a), so it is no action-phase candidate there either. */
  if(you(g).arsenal && !isRx(you(g).arsenal) && (isAttack(you(g).arsenal)||fxParse(you(g).arsenal).playable) && (you(g).arsenal.cost||0)<=you(g).res+advPitchPotential(you(g).hand,null)
     && !P.playZoneWhy(you(g).arsenal, "arsenal", {}) && !P.addCostWhy(you(g), you(g).arsenal, effCost(you(g).arsenal, you(g))))
    cands.push({c:you(g).arsenal,from:"arsenal",idx:0,excl:null});
  /* A CARD THE RULES LET YOU PLAY FROM THE GRAVEYARD IS COACHED TOO (v6.50) — Gravy
     Bones' watery grave today. The same reader both boards ask (`playZoneWhy`), handed
     the hero's flag (`ctx.wateryGrave`, the trainer's build) and this turn's graveyard. */
  const zo = {wateryGrave: !!ctx.wateryGrave, blueGY: (you(g).hist||{}).blueGY||0, grave: you(g).grave, turn: g.turn};
  (you(g).grave||[]).forEach((c,i)=>{
    if(!c || P.playZoneWhy(c, "grave", zo) || isRx(c)) return;
    if(!isAttack(c) && !fxParse(c).playable) return;
    if(P.addCostWhy(you(g), c, effCost(c, you(g)))) return;
    if(effCost(c, you(g)) > you(g).res + advPitchPotential(you(g).hand,null)) return;
    cands.push({c,from:"grave",idx:i,excl:null});
  });
  you(g).gear.forEach((w,i)=>{ if(isWeapon(w)&&!you(g).weaponUsed[w.uid]&&(w.cost||0)<=you(g).res+advPitchPotential(you(g).hand,null)) cands.push({c:w,from:"weapon",idx:i,excl:null}); });
  /* `ctx.noOpWhy` is effects.arsNoOpWhy — the reader the trainer's own door asks
     (it cannot be required here: effects requires this module). A power that
     would do nothing now (Azalea with an empty arsenal) is not coached. */
  if(ctx.hpow && !you(g).weaponUsed["hpow"] && (ctx.hpow.cost||0)<=you(g).res+advPitchPotential(you(g).hand,null)
     && !(ctx.noOpWhy && ctx.noOpWhy(you(g), ctx.hpow, effCost(ctx.hpow, you(g))))
     /* AN ARSENAL TURN THAT PAYS NOTHING IS NOT COACHED (SPXFLIPCRUSH's reader, `ctx.arsTurnPays` =
        judge.arsTurnPays): Bravo's turn on a card without crush is {r}{r} for nothing. */
     && !(ctx.arsTurnPays && (t => t && !t.pays)(ctx.arsTurnPays(g, 0, "hpow"))))
    cands.push({c:ctx.hpow,from:"hero",idx:0,excl:null});
  you(g).board.forEach((b,i)=>{ if(b.kind==="ally"&&!b.spent&&b.card.power>0) cands.push({c:b.card,from:"ally",idx:i,excl:null,free:true}); });
  /* With the action point gone, only the instants are still legal — plus the
     ally swing, which the trainer models as free and says so in the log. */
  const live = apOut ? cands.filter(cd => cd.free || !costsAP(cd.c)) : cands;
  if(!live.length){
    if(apOut) return {line:"End turn — action point spent.", why:"Set your arsenal on the way out and draw back up."};
    return {line: you(g).res>0 ? `End turn — but ${you(g).res} will fizzle. If anything costs ≤${you(g).res}, squeeze it in.` : "End turn. Nothing profitable left — don't force it.",
            why:"Wasted resources scar your score; empty swings scar your hand."};
  }
  let best=null;
  /* GO AGAIN IS PRINTED OR GATED-AND-TRUE-NOW (SPXCONDGA's reader, `ctx.condGaNow` = judge.condGaNow):
     Scar for a Scar behind on life, a drac2 card on a Draconic chain. */
  const gaOf = cd => fxParse(cd.c).ga || !!(ctx.condGaNow && (cd.from==="hand"||cd.from==="arsenal") && ctx.condGaNow(g, 0, cd.c.uid, cd.from));
  live.forEach(cd=>{
    const fx=fxParse(cd.c);
    cd.ga = gaOf(cd);
    const need=Math.max(0,(cd.c.cost||0)-you(g).res);
    const set = need>0 ? advBestPitch(you(g).hand,need,cd.excl,PV) : {idxs:[],gain:0,waste:0,loss:0};
    if(!set) return;
    let v = advValue(cd.c,g,ctx);
    if(cd.ga){
      const rest = you(g).hand.filter((c,i)=> i!==cd.idx || cd.from!=="hand").filter(c=>!set.idxs.includes(you(g).hand.indexOf(c)));
      const next = rest.filter(c=>(isAttack(c)&&!isArrow(c)) || fxParse(c).ops.concat(fxParse(c).onHit).some(o=>o[0]==="arcane"))
        .map(c=>advCardOut(c,g,ctx)).sort((a,b)=>b-a)[0]||0;
      v += 0.9 + next*0.5;
      cd.next = next;
    }
    if(cd.free) v += 0.5;
    v -= 0.55*set.loss + 0.9*set.waste;
    cd.v=v; cd.set=set;
    if(!best || v>best.v) best=cd;
  });
  if(!best || best.v < 0.4) return {line:"End turn — save the hand for blocks and tomorrow.", why:"Every play from here trades down."};
  const fx=fxParse(best.c);
  const out = advCardOut(best.c,g,ctx);
  const pitchTxt = best.set.idxs.length ? ` (pitch ${best.set.idxs.map(i=>nm(you(g).hand[i])).join(" + ")})` : "";
  /* THE HERO POWER IS ALREADY NAMED (1.0 polish audit). Its card is built
     as "<Hero> — hero power" (build.js), so the source tag read "Play Bravo —
     hero power — hero power". Tag it only when the name does not say it. */
  const srcTxt = best.from==="arsenal" ? " from arsenal" : best.from==="grave" ? " from your graveyard" : best.from==="hero" ? (/hero power$/i.test(nm(best.c)) ? "" : " — hero power") : best.from==="weapon" ? " — weapon swing" : best.from==="ally" ? " — send the ally in" : "";
  const bits=[]; if(out>0) bits.push(out+" dmg"); if(best.ga) bits.push("go again");
  fx.ops.forEach(op=>{ if(op[0]==="draw") bits.push("draw "+op[1]); if(op[0]==="rune") bits.push("+"+op[1]+" runechant"); if(op[0]==="amp") bits.push("amp "+op[1]); });
  const why = best.ga ? `Chain it: go again keeps your action point${best.next?` — ${Math.round(best.next)} more damage is waiting behind it`:""}.`
    : runeCount(you(g))>0 && swings(best.c) ? `Your ${runeCount(you(g))} runechant${runeCount(you(g))>1?"s":""} pop on this swing — cash them in.`
    : out>=5 ? "Biggest clean hit on the table; anything smaller wastes the turn."
    : "Best value line available right now.";
  return {line:`Play ${nm(best.c)}${srcTxt}${pitchTxt} → ${bits.join(", ")||"effect"}.`, why};
}

return {advPitchPotential, advCardOut, advValue, advBestPitch, advView, advise};
});
