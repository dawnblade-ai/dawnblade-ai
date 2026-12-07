// M11 item 1 census: would an over-block (one more spare card when the foe likely holds a pump) pay?
const R = process.env.REPO || "/home/user/dawnblade-ai/";
const S = require(R + "tools/selfplay.js"), P = require(R + "engine/priority.js"), V = require(R + "engine/view.js");
const J = S.J, keys = S.W.HEROES.map(h => h.k);
const seeds = +(process.argv[2] || 1), only = process.argv[3] ? process.argv[3].split(",") : null;
const per = {}; const T = () => ({cand: 0, landed: 0, saved: 0, cost: 0, pumpedAll: 0, landedAll: 0, landedSpare: 0, killed: 0});
const tot = T();
const lid = g => g.pend && g.pend.card ? g.pend.card.uid : null;
for(const a of keys) for(const b of keys){ if(a >= b) continue; if(only && !only.includes(a) && !only.includes(b)) continue;
  for(let s = 1; s <= seeds; s++) for(const f of [0, 1]){
    const g = S.match(a, b, 7919 * s + f, f);
    let dS = null;
    const observe = (bf, af, act, seat) => {
      if(bf.pend && bf.pend.card && bf.step === "defend") dS = bf;
      if(!(bf.step === "reaction" && af.step !== "reaction" && bf.pend && bf.pend.card)) return;
      if(!dS || lid(dS) !== lid(bf)) return;
      const def = P.defendingPlayer(bf), hk = [a, b][def], st = per[hk] || (per[hk] = T());
      const l0 = J.linkNow(dS), l1 = J.linkNow(bf); if(!l0 || !l1) return;
      // wall at the end of the defend step = the close wall minus defence reactions; use the close's own wall
      const leak0 = l0.power - (l1.wall - 0), leak = l1.power - l1.wall;
      const pumped = l1.power > l0.power;
      if(pumped){ st.pumpedAll++; tot.pumpedAll++; }
      if(l0.power > l1.wall) return;               // not fully blocked at the defend step's power
      if(pumped && leak > 0){ st.landedAll++; tot.landedAll++; }
      const sd = dS.sides[def];
      const spare = (sd.hand || []).filter(c => c && (bf.sides[def].blockH || []).indexOf(c.uid) < 0 && J.legal(dS, {t: "defend", uid: c.uid}, def) === null)
        .map(c => J.defValueNow(dS, def, c.uid) || c.def || 0).filter(x => x > 0).sort((x, y) => x - y);
      if(!spare.length) return;
      if(pumped && leak > 0){ st.landedSpare++; tot.landedSpare++; }
      const o = J.foePumpOdds(V.view(dS, def), def, true);
      const odds = o.pumps.length ? 1 - Math.pow(1 - o.share, o.held) : 0;
      if(odds < +(process.env.ODDS || 0.5)) return;
      st.cand++; tot.cand++;
      st.cost++; tot.cost++;
      if(pumped && leak > 0){ st.landed++; tot.landed++; const sv = Math.min(leak, spare[spare.length - 1]); st.saved += sv; tot.saved += sv;
        if(af.sides[def].hp <= 0){ st.killed++; tot.killed++; } }
    };
    S.play(g, 4000, {observe});
  }
}
console.log("hero: candidates(fully blocked, spare card, foe pump odds>=0.5) | pump landed past wall | dmg an extra card saves | of which killed");
for(const k of Object.keys(per).sort()){ const x = per[k]; console.log(k.padEnd(10), x.cand, x.landed, x.saved, x.killed, "| all pumped", x.pumpedAll, "landed past full block", x.landedAll, "with spare", x.landedSpare); }
console.log("TOTAL", JSON.stringify(tot));
