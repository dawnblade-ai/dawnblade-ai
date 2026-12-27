/* ============================================================
   ui-sound.test.js — THE SOUND OF A MATCH (v9.17, W2, J97; ui/audio.js, docs/crescendo/MOTION.md 6.4)

   Three promises: a chain is heard climbing, link by link; a lost game never sounds like a won one; no two touches in a row are the same.
   Here the NOTES are read as they are laid down (frequency, time, peak), and whole self-played games say which link and which ending each
   blow is told with. What reaches the speaker is measured in a real browser by tools/ui-sound-drive.js.
   ============================================================ */
const test = require("node:test"), assert = require("node:assert/strict");
const A = require("../ui/audio.js"), S = require("../ui/strike.js"), D = require("../ui/director.js"), AV = require("../ui/announce-view.js"), RES = require("../ui/result.js"), TOY = require("./helpers/toydom.js");

/* an audio device that writes down every note: {type, f0, f1, at, peak, bus} (a noise has type "noise") */
function rig(opts){
  const notes = [], clock = {t: 0};
  const param = () => ({value: 0, pts: [], setValueAtTime(v, t){ this.pts.push([t, v]); }, linearRampToValueAtTime(v, t){ this.pts.push([t, v]); }, exponentialRampToValueAtTime(v, t){ this.pts.push([t, v]); }, setTargetAtTime(){}});
  const node = o => Object.assign({connect(to){ this.to = to; }}, o);
  const src = type => node({type, frequency: param(), start(t){ this.at = t; if(t) notes.push(this); }, stop(){}});
  class Ctx {
    constructor(){ this.state = "running"; this.sampleRate = 8000; this.destination = {}; }
    get currentTime(){ return clock.t; }
    createGain(){ return node({gain: param()}); }
    createDynamicsCompressor(){ return node({threshold: {}, ratio: {}}); }
    createOscillator(){ return src("sine"); }
    createBufferSource(){ return src("noise"); }
    createBiquadFilter(){ return node({frequency: param(), Q: {}}); }
    createBuffer(c, n){ return {getChannelData: () => new Float32Array(n)}; }
  }
  const a = A.create({AudioContext: Ctx, storage: null, window: null}); if(!(opts && opts.locked)) a.unlock();
  /* the notes of one cue: what the source plays, how loud its own envelope gets, and the gain of the bus under it */
  const read = n => { let g = n.to; while(g && !g.gain) g = g.to; return {type: n.type, f0: n.type === "noise" ? 0 : n.frequency.pts[0][1], at: n.at, peak: Math.max(...g.gain.pts.map(p => p[1])), bus: g.to.gain.value}; };
  return {a, clock, play(name, o){ notes.length = 0; clock.t += 10; const ok = a.cue(name, o), t0 = clock.t; return Object.assign(notes.map(read).map(n => ({...n, at: +(n.at - t0).toFixed(3)})), {ok}); }};
}
const loud = ns => Math.max(...ns.map(n => n.peak * n.bus));
const RECIPE = {bell: .3, tap: .16, select: .18, slap: .5, pitch: .22, thud: .8, hit1: .5, hit3: .7, hit7: .9, block: .4, prevent: .16, goagain: .22, turn: .3, draw: .18, ko: 1, coin: .2, fell: .7, drawn: .7, rope: .2, candle: .24};

test("a chain is heard climbing: from the second link a note rings, each above the last, and it says whose run it is", () => {
  for(const dark of [false, true]) for(const hit of ["hit1", "hit3", "hit7"]){
    const r = rig(), base = r.play(hit, {link: 1, dark}).length, rings = [], body = [];
    for(let k = 1; k <= 8; k++){ const ns = r.play(hit, {link: k, dark}), plain = ns.slice(0, base); assert.equal(ns.length, k < 2 ? base : base + 2, hit + " link " + k); body.push(plain.find(n => n.type !== "noise").f0); if(k > 1) rings.push(ns[base]); }
    rings.forEach((n, i) => { assert.ok(!i || n.f0 > rings[i - 1].f0, `link ${i + 2} rings ${n.f0}`); assert.equal(n.type, "triangle"); assert.ok(n.peak <= RECIPE.tap, "the ring is quieter than any blow"); });
    body.slice(1, 7).forEach((f, i) => assert.ok(f > body[i], `${hit}: the blow of link ${i + 2} (${f}) is not struck above link ${i + 1} (${body[i]})`));
    assert.deepEqual(rings.map(n => n.f0), A.LADDER[dark ? "dark" : "bright"], "a touch's wander never moves the note");
    const top = r.play(hit, {link: 40, dark}); assert.equal(top[base].f0, rings[6].f0, "the ladder has a top"); assert.ok(A.lift(40) < 1.3, "a blow stays a blow");
  }
  const L = A.LADDER; assert.ok(L.bright.every((f, i) => f > L.dark[i] || i === 0), "being hit rings lower than hitting"); assert.equal(L.bright.length, L.dark.length);
  /* no link said, or a link that makes no sense, is the plain blow */
  const r = rig(), n = r.play("hit3").length; for(const link of [0, 1, null, undefined, NaN, -3, "x"]) assert.equal(r.play("hit3", {link}).length, n, String(link));
});

test("how it ended is heard: a win rises, a fall falls, a draw stands level, and nothing of the dawn is in a fall", () => {
  const r = rig(), tune = n => r.play(n).filter(x => x.type === "triangle").sort((a, b) => a.at - b.at), up = tune("ko"), down = tune("fell"), flat = tune("drawn");
  up.forEach((n, i) => assert.ok(!i || n.f0 > up[i - 1].f0 && n.at > up[i - 1].at)); assert.equal(up.length, 4);
  down.forEach((n, i) => assert.ok(!i || n.f0 < down[i - 1].f0 && n.at > down[i - 1].at)); assert.equal(down.length, 3);
  assert.equal(new Set(flat.map(n => n.at)).size, 1, "both notes of a draw at once"); assert.ok(flat.length === 2);
  assert.ok(!down.some(n => up.some(u => Math.abs(u.f0 - n.f0) < 12)));
  assert.ok(loud(r.play("fell")) < loud(r.play("ko")) && loud(r.play("drawn")) < loud(r.play("ko")), "a loss is not shouted");
  assert.deepEqual(["win", "fell", "draw"].map(RES.endCue), ["ko", "fell", "drawn"]); for(const k of ["win", "fell", "draw"]) assert.ok(A.CUES[RES.endCue(k)], k);
  /* and the director plays the one the result asked for, moving or not; one that asks for none gets the dawn, as before */
  for(const rm of [false, true]) for(const [end, want] of [["fell", "fell"], ["drawn", "drawn"], ["ko", "ko"], [undefined, "ko"]]){
    const cues = D.plan({kind: "ko", side: 0, dmg: 0, after: true, from: 0, to: 0, end, pose: {}}, {rm}).flatMap(p => p.cues.map(c => c.name)); assert.deepEqual(cues, [want]); }
});

test("no two touches in a row are alike, none is louder than its recipe, and the chimes that mean something keep their tune", () => {
  for(const n of Object.keys(A.CUES)){
    const r = rig(), runs = Array.from({length: 60}, () => r.play(n)), of = x => x.map(q => [q.f0.toFixed(2), q.bus.toFixed(4)].join("@")).join();
    assert.ok(RECIPE[n] && runs.every(x => x.ok && loud(x) <= RECIPE[n] + 1e-9), n + " is louder than its recipe");
    const alike = runs.filter((x, i) => i && of(x) === of(runs[i - 1])).length;
    if(!A.VARY[n]){ assert.equal(new Set(runs.map(of)).size, 1, n + " wanders"); continue; }
    assert.equal(alike, 0, n); const tuned = x => x.filter(q => q.type !== "noise").map(q => q.f0).join(); assert.ok(n === "draw" || runs.every((x, i) => !i || tuned(x) !== tuned(runs[i - 1])), n + ": the pitch stands still"); assert.ok(new Set(runs.map(of)).size > 40, n + " repeats itself");
    /* a difference the ear can take: the neighbours' gain or pitch is a real step apart */
    for(let k = 1; k < 60; k++){ const a = A.vary(n, k), b = A.vary(n, k + 1); assert.ok(Math.abs(a.pitch - b.pitch) >= A.VARY[n][0] * .7, `${n} ${k}: ${a.pitch} ${b.pitch}`); assert.ok(a.gain > .7 && a.gain <= 1); }
  }
  for(const n of ["turn", "goagain", "prevent", "ko", "fell", "drawn", "thud", "coin"]) assert.ok(!A.VARY[n], n);
  for(const n of ["hit1", "hit3", "hit7"]) assert.ok((1 + A.VARY[n][0]) / (1 - A.VARY[n][0]) < A.lift(3) / A.lift(2) && A.lift(2) > 1.03, n + " wanders as far as a link climbs");
  /* the caller's own gain still counts (five cards dealt are not five loud sounds) */
  const r = rig(); r.play("draw"); assert.ok(loud(r.play("draw", {gain: .25})) <= RECIPE.draw * .25 + 1e-9);
});

test("silence is still silence: before the first touch and with Sound off, whatever is asked", () => {
  for(const n of Object.keys(A.CUES)){ const r = rig({locked: true}), x = r.play(n, {link: 5}); assert.equal(x.ok, false); assert.equal(x.length, 0); const q = rig(); q.a.setMuted(true); assert.equal(q.play(n, {link: 5}).length, 0, n); }
});

test("a ring is counted while it sounds: six voices, no more", () => {
  const r = rig(); r.clock.t = 50; for(let i = 0; i < 9; i++) r.a.cue("hit1", {link: 4}); assert.equal(r.a.voices(), 6);
  assert.equal(r.a.voices(50.25), 6, "the note outlives the slap it rides on"); assert.equal(r.a.voices(50.6), 0);
});

/* ---- over whole games: which link, and whose ---- */
const G = require("./helpers/uigames.js"), LAY = AV.defaultLayout({w: 393, h: 700});
const beat = (d, viewer) => S.beat(d, {doc: TOY.doc, layer: TOY.mk("layer"), size: {w: 393, h: 700}, viewer, R: (k, a, b) => LAY.rect(k, a, b), elOf: role => ({role}), onLife(){}, land(){}, drop(){}, clone: c => ({card: c, el: TOY.mk("an-card")})});
test("over whole games: a blow is told with its own link of its own chain, on the side it fell on", {skip: G.skip}, () => {
  let ran = 0, runs = 0, deep = 0, none = 0;
  for(const g of G.games()) for(const viewer of [0, 1]){
    let links = 0;   /* counted here off the attacks declared, apart from the engine's own list */
    for(const st of g.steps){
      const ds = AV.beatsFor(st, viewer, {names: g.names});
      if(!(st.prev.chain || []).length && !st.prev.pend) links = 0;
      let mine = false;
      for(const d of ds) if(["hit", "ko", "tell", "prevent"].includes(d.kind)){
        if(!d.attacker){ assert.ok(!d.link, "an effect is no link"); none++; continue; }
        if(!mine){ links++; mine = true; } ran++;
        assert.equal(d.link, links, `${d.attacker.name}: said link ${d.link}, the ${links}th blow of its chain`);
        const cues = D.plan(beat(d, viewer)).flatMap(p => p.cues), hit = cues.find(c => /^hit/.test(c.name));
        if(d.kind === "tell" || d.kind === "prevent"){ assert.ok(!cues.some(c => c.link > 1), "what did not land does not ring"); continue; }
        assert.equal(hit.link > 1 ? hit.link : 1, d.link); if(d.link > 1){ runs++; assert.equal(!!hit.dark, d.side === viewer); } deep = Math.max(deep, d.link);
      }
    }
  }
  assert.ok(ran > 150 && runs > 30 && deep >= 4 && none > 5, JSON.stringify({ran, runs, deep, none}));
});

test("an arcane chip on the strip is no link: the blow after it rings as if it were not there", {skip: G.skip}, () => {
  const at = s => { const d = AV.beatsFor(s, 0, {names: ["You", "They"]}).find(x => x.link); return d ? d.link : 0; }, st = G.games().flatMap(g => g.steps).find(s => (s.prev.chain || []).length === 1 && at(s));
  assert.equal(at(st), 2); const zap = g => ({...g, chain: [{kind: "arc", n: "Zap"}, ...g.chain]}); assert.equal(at({...st, prev: zap(st.prev), next: zap(st.next)}), 2);
});
