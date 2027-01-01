/* ============================================================
   ui/tablescreen.js — DawnUITableScreen: THE TABLE AS A SCREEN (out of ui/app.js at v9.45, when that file reached its size; word for word).
   DawnUITable.Live on a session, and everything that lies over it: the menu, the pad, the tutorial's tips, the thinking chip, the panels of a
   lost line, the result. The one place a finished game is recorded from (DawnUICircuitPlay.finish).

     TableScreen     {query|session, ctx, again?, ended?, pace, held, onExit(patch)}     drawn by ui/app.js for its screen "table"; `held`: the bell is over it (B6b), so the game waits
     session()       the live session, pager() its pager (drives reach them through DawnUIApp)
     holdHistory · pageHistory     the phone's back gesture at the table

   `defer`: the title is drawn without it. It reads DawnUIApp (director, told, newSeed, Failed) only while it draws.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUITableScreen = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

let current = null, curPager = null;

/* ---- BACK NEVER DROPS A LIVE GAME (docs/crescendo/MAT.md "The system") ----
   The table keeps one SENTINEL entry on the history stack, and a mat page (the side pages of the pager) pushes one more. A back
   gesture (the iOS edge swipe, the Android button) then pops the mat page, home, or pops the sentinel and has it put back; it never
   leaves play.html mid-game. Once the game is over the sentinel is not re-armed, and leaving the table unwinds what it pushed.
   `h` is {sentinel, mat, skip, over}. Pure of React: a drive and a node drill may call it with a fake `root`. */
function holdHistory(r, h, pager){
  const H = r.history;
  if(!H || !H.pushState) return () => {};
  const push = kind => { try { H.pushState({dawn: kind}, ""); return true; } catch(e){ return false; } };
  h.sentinel = push("table");
  const pop = () => {
    if(h.skip > 0){ h.skip--; return; }
    if(h.mat){ h.mat = false; if(pager.go) pager.go("table", "pop"); return; }   /* the mat's own entry went: the table, the sentinel stays */
    if(h.sentinel && !h.over) push("table");                                     /* the sentinel went: put it back, stay */
    else h.sentinel = false;
  };
  r.addEventListener("popstate", pop);
  return () => {
    r.removeEventListener("popstate", pop);
    const n = (h.sentinel ? 1 : 0) + (h.mat ? 1 : 0);
    h.sentinel = h.mat = false;
    if(n && H.state && H.state.dawn){ r.dawnGoing = Date.now(); try { H.go(-n); } catch(e){ r.dawnGoing = 0; } }   /* it lands a moment later: ui/fullscreen.js `holdFlow` waits for it */
  };
}
/* the pager chose a page (not a back gesture): going onto a mat page pushes its entry, coming home pops it */
function pageHistory(r, h, id, how){
  const H = r.history;
  if(!H || !h.sentinel) return;
  if(id !== "table" && !h.mat){ try { H.pushState({dawn: "mat"}, ""); h.mat = true; } catch(e){} }
  else if(id === "table" && h.mat && how !== "pop"){ h.mat = false; h.skip++; try { H.back(); } catch(e){ h.skip--; } }
}

/* ---- the table and what lies over it ---- */
function TableScreen(p){
  const P = root.htmPreact, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
  const K = root.DawnUIFlow, Pad = root.DawnUIPad, A = root.DawnAnnounce;
  const made = useState(() => { try { return {s: root.DawnUIRope.sit(p.session || root.DawnUISession.openLocal({query: p.query}), p.ctx)}; } catch(e){ return {err: e}; } })[0];
  const s = made.s;
  const pad = useRef(null), log = useRef([]), conceded = useRef(!!(p.ended && p.ended.conceded)), aq = useState(null), unclear = aq[0], setUnclear = aq[1];   /* unclear: the "what was unclear" sheet over the result (null = closed) */
  const tick = useState(0), bump = () => tick[1](n => n + 1);
  const ov = useState({menu: false, pad: false}), over = ov[0], setOver = ov[1];
  const st = useState({over: p.ended ? p.ended.over : null, think: false}), live = st[0], setLive = st[1];
  const dr = useState(false), dropped = dr[0], setDropped = dr[1];
  /* this phone's OWN link to a networked table (server: connecting | waiting | seated | reconnecting | unavailable | closed) */
  const lk = useState(null), link = lk[0], setLink = lk[1];
  const ask = useState(null), asking = ask[0], setAsking = ask[1];
  const rk = useState(p.ended ? p.ended.saved : null), rec = rk[0], setRec = rk[1], recorded = useRef(!!p.ended), cancelRec = useRef(null);
  const ctx = p.ctx || null, CP = root.DawnUICircuitPlay;
  /* another round (B6c): the hero grid over the result, and the hero chosen there until both have said yes */
  const pg = useState(false), picking = pg[0], setPicking = pg[1], want = useRef(null);
  /* THE TUTORIAL (T3, docs/TUTORIAL.md): the primer before the first turn (once per hero), a first-time tip per mechanic */
  const TP = root.DawnUITips, tut = !!(ctx && ctx.kind === "tutorial" && TP && s && !s.networked);
  const tutHero = tut ? (s.heroKeys && s.heroKeys[0]) || ctx.hero : null;
  const pr = useState(() => tut && !(s && s.resumed) && !TP.tutored(tutHero)), primer = pr[0], setPrimer = pr[1];
  const tq = useRef(null), tmem = useRef({}), tk = useState(null), tipK = tk[0], setTipK = tk[1];
  if(tut && !tq.current) tq.current = TP.queue({off: ctx.tips === false, hero: s.heroCard ? s.heroCard(s.seat === 1 ? 1 : 0) : null});
  /* THE COACH IS THE TUTORIAL'S ALONE (RULING, user, 2026-12-26, v9.33): on from its first turn; the menu's switch is that game's last word */
  const cs = useState(tut), coachOn = cs[0], setCoachOn = cs[1];
  /* a tip comes up when the table has finished saying what just happened, never over a notice still on screen; the foe waits from the moment it is
     queued until it is read (s.waitWhile below). A drill's table (pace 0) shows it at once. */
  const tt = useRef(null), covered = useRef(false);
  const showTip = now => {
    clearTimeout(tt.current); const h = tq.current.head(), d = root.DawnUIApp.director();
    if(h && s.pick && s.pick.pace < 0 && (now !== true || (d && d.depth && d.depth() > 0))){ tt.current = setTimeout(() => showTip(true), 120); return; }
    setTipK(x => !h || x === h || !(s.pick && s.pick.pace < 0) ? h : tq.current.fresh(TP.detect(s.state(), me, {})));
  };
  /* J507, J522: a move you hand over under an open tip reads it: the foe was waiting on the tip, and nothing said so. The MOVE, not the turn: End turn
     first asks the foe for its pass, and a foe that waits on the tip never gives it */
  const upTip = useRef(null);
  useEffect(() => { upTip.current = tipK ? s.holder() : null; }, [tipK]);
  const tipsNow = () => { if(!tut || !tq.current) return; if(upTip.current === me && s.holder() !== me){ upTip.current = null; tq.current.done(); } try { tq.current.feed(TP.detect(s.state(), me, tmem.current)); } catch(e){} showTip(); };
  /* both tries laid side by side, once the table has finished telling the turn; the foe waits from the moment it is owed until it is read */
  const bt = useRef(null), telling = useRef(false), f1 = useRef(null);
  const showBoth = told => { const d = root.DawnUIApp.director(); telling.current = true; clearTimeout(bt.current);
    if(s.pick.pace < 0 && (!told || (d && d.depth && d.depth() > 0))){ bt.current = setTimeout(() => showBoth(true), 120); return; }
    setBoth(true); };
  const timer = useRef(null);
  const pager = useRef({}).current, hist = useRef({sentinel: false, mat: false, skip: 0, over: false}).current;
  /* THE SHEETS ARE TOLD FROM THIS PHONE'S SIDE (v7.24): a networked table can seat this phone as seat 1, and the pad, the result and
     "who went first" read seat 0 as "you". Every engine seat they are handed goes through `rel` here, once. */
  const jot = step => { try { A.say(step, s.seat).forEach(l => { if(l.k !== "life" && l.k !== "again") log.current.push({head: l.head, sub: l.sub || ""}); }); } catch(e){} };
  const cu = useRef(undefined); if(cu.current === undefined && s) cu.current = ctx && ctx.kind === "cup" ? ctx : s.kept && s.kept() ? root.DawnUIFriend.cupOf(root, s.code()) : null;
  const cup = cu.current || null; useEffect(() => cup && cup.lead && root.DawnUIFriend ? root.DawnUIFriend.cupBeat(root) : undefined, []);
  const me = s && s.seat === 1 ? 1 : 0, rel = i => i == null ? null : i === me ? 0 : 1;
  /* a move taken back (engine/back.js) takes its lines back too: what stood in the notepad and the log at each board is kept beside it */
  const marks = useRef(null); if(!marks.current) marks.current = new Map();
  const hearStep = x => { if(x.action && x.action.t === "back"){ const m = marks.current.get(x.next); if(m){ pad.current = m.pad; log.current = log.current.slice(0, m.n); } log.current.push({head: x.seat === me ? "You let them take a move back" : "Your move is taken back", sub: ""}); return; }
    if(!marks.current.size) marks.current.set(x.prev, {pad: pad.current, n: log.current.length});
    pad.current = Pad.record(pad.current, x, me); jot(x); if(s.takeback && s.takeback()) marks.current.set(x.next, {pad: pad.current, n: log.current.length}); };
  if(s && !pad.current){
    /* a game picked up part way (a save, a second try) has its notepad and its log written from its first turn */
    const was = s.past ? s.past() : [], g = was.length ? was[0].prev : s.state();
    pad.current = Pad.empty([g.sides[me].hp, g.sides[1 - me].hp]);
    was.forEach(x => hearStep(x));
  }
  /* TRY IT AGAIN (W4, ui/again.js): `p.again` = {d: the choice (ui/again.js `choiceOf`), home: the finished game it came from}; `doors` (the file comes with
     Look back, after this table was drawn) lead to it, to the replay and back, at this table's own pace and policy */
  const AG = root.DawnUIAgain, ag = ctx && ctx.kind === "again" && AG && p.again ? p.again : null, tr = useRef(null), bo = useState(false), both = bo[0], setBoth = bo[1];
  if(ag && !tr.current) tr.current = AG.track(ag.d);
  const doors = () => root.DawnUIAgain.doors(exit, p.pace), tryAgain = (home, d) => doors().again(home, d);
  const goBack = () => { const h = ag.home, line = AG.triedLine(tr.current, ag.d, s.state(), names[1]);
    doors().back(h, {at: ag.d.i, turn: null, tab: null, tries: {...h.tries, ...(line ? {[ag.d.i]: line} : {})}}); };
  useEffect(() => {
    if(!s) return;
    current = s; curPager = pager;
    if(s.kept && s.kept()) root.DawnUIFriend.mark(root, s.code());
    const off1 = s.onStep(step => {
      hearStep(step);
      /* J57: a single-player game saves itself after every accepted step (the session clears the slot once the game is over) */
      if(s.save) try { s.save(ctx); } catch(e){}
      if(ag) tr.current.step(step);
      bump();
    });
    if(s.timer){ s.timer.onSay(x => { log.current.push({head: "The clock", sub: x.text}); }); s.timer.cut = () => { const d = root.DawnUIApp.director(); if(d && d.depth() > 0) d.tapThrough(); }; }
    const off2 = s.subscribe(state => {
      clearTimeout(timer.current);
      if(!state) return;
      if(state.over){
        /* a finished game's seat is not offered again from the title */
        try { if(s.forget) s.forget(); } catch(e){}
        if(s.save) root.DawnUISession.clearSave(root);
        setLive({over: state.over, think: false});
        if(tut){ try { tq.current.commit(); TP.markTutored(tutHero); } catch(e){} setTipK(null); }
        /* THE ONE RECORD: a finished game enters the Circuit's store once, here (ranked: a receipt, when the server's numbers arrive) */
        if(!recorded.current && CP && root.DawnCircuit){
          recorded.current = true;
          /* a tournament hears how its game ended (ui/cup.js), and takes it from the store: this page may be gone before anybody looks at the bracket */
          if(cup && cup.room) root.DawnUIFriend.cupEnd(root, cup, state, s.seat, !s.networked && s.replay ? s.replay() : null);
          else if(cup) root.DawnUISession.pageStore(root).set("cup.end", {id: cup.id, i: cup.i, n: cup.n, win: state.over.winner == null ? null : state.over.winner === s.seat ? "w" : "l", how: state.over.how || "", life: [state.sides[0].hp | 0, state.sides[1].hp | 0], turn: state.turn | 0, rec: s.replay ? s.replay() : null});
          try { const m = CP.finish(s, state.over, ctx, {update: setRec}); cancelRec.current = m.cancel || null; setRec(m); } catch(e){}
        }
        return;
      }
      setLive(x => x.think || x.over ? {over: null, think: false} : x);
      if(ag && tr.current.see(state)) showBoth(false);
      tipsNow();
      /* a beat of silence while the other seat holds the move: the quiet chip (F9 ai) */
      timer.current = setTimeout(() => { if(!s.state().over && s.holder() === 1 - s.seat) setLive(x => ({...x, think: true})); }, 600);
    });
    /* a networked table: the other phone going quiet mid-game is F9 "quiet" (the table keeps the place). A ranked one plays on: the judge carries it (ui/rope.js `Bench`) */
    const gone = () => K.netStage(s) === "drop" && !(s.timer && s.timer.judged && !s.stuck());
    /* a further round the other phone never got (its page was loaded again): back between the two games */
    const undone = () => { if(s.phase() === "between"){ exit({screen: "again", net: s.pause(), kind: "phones", hero: s.pick.hero}); return true; } };
    const off3 = s.onPhase ? s.onPhase(() => undone() || setDropped(gone())) : null;
    const look = () => { setDropped(gone()); setLink(s.link ? s.link() : null); };
    const poll = s.networked ? setInterval(look, 500) : null;
    if(tut) TP.loadCR(bump);
    if(s.waitWhile) s.waitWhile(() => covered.current || telling.current || !!(tut && tq.current && tq.current.head()));
    if(!s.networked && !primer && !p.ended) s.start();
    const unhold = holdHistory(root, hist, pager);
    const pr = s.pair && s.pair(), off4 = pr ? pr.on(() => { if(pr.ready()){ const next = s.next(want.current); if(next) exit({screen: "f4", net: next, kind: "phones", hero: want.current || s.pick.hero}); } else bump(); }) : null;
    return () => { unhold(); if(off4) off4(); off1(); off2(); if(off3) off3(); if(poll) clearInterval(poll); clearTimeout(timer.current); clearTimeout(tt.current); clearTimeout(bt.current); if(s.waitWhile) s.waitWhile(null); if(cancelRec.current) cancelRec.current(); s.dispose(); if(current === s){ current = null; curPager = null; } };
  }, []);
  if(!s) return html`<${root.DawnUIApp.Failed} why=${String(made.err && made.err.message || made.err)}/>`;

  hist.over = !!live.over; covered.current = !!(over.menu || over.pad || p.held);
  const heroName = k => K.catalog.byKey(k) ? K.firstName(K.catalog.byKey(k).n) : null;
  const names = ["You", heroName(s.heroKeys[1 - me]) || s.names[1 - me] || "They"];   /* by side: at a friend's table this phone may be seat 1 (J252) */
  const first = rel(s.state().firstPlayer != null ? s.state().firstPlayer : s.pick && s.pick.first != null ? s.pick.first : 0);   /* the engine's field (makeGame), from this phone's side */
  const turn = s.state().turn | 0;
  const firstOf = () => f1.current || (f1.current = AG.firstMark(ag.home.rec, AG.untilOf(ag.d)));
  const endOf = (o, q) => ({over: o, turn: q.turn, life: Pad.finals(q)}), firstEnd = h => h.pad ? endOf(h.over, h.pad) : h.res;   /* a kept game, or one sent as a link, has its count and no notepad */
  const shut = () => setOver({menu: false, pad: false});
  const openMenu = () => { if(!live.over) setOver({menu: true, pad: false}); };
  const openPad = () => { if(!live.over) setOver({menu: false, pad: true}); };
  const concede = () => { conceded.current = true; shut(); s.submit({t: "concede"}); };
  /* THE COACH (T3b, docs/TUTORIAL.md §4–§5; V5): while the move is yours, the call with its WHY (`DawnSparring.explain`: `act`'s own answer, memoized on
     the state; the AI reads no hidden card). The table draws it beside your hand (ui/coach.js); in the tutorial it carries the way to the game log */
  const railOn = (tut || ag) && !primer && !live.over && !over.menu && !over.pad;
  let call = null;
  /* a second try: where the Coach would stand is what the player did the last time, until they have chosen */
  const open = !!(ag && !tr.current.act && s.holder() === me);
  if(railOn && tut && coachOn && root.DawnSparring && s.holder() === me){ try { call = root.DawnSparring.explain(s.state(), me, {search: true}); } catch(e){ call = null; } }
  const clockLine = (p.ended && p.ended.clk) || (live.over && s.timer ? s.timer.line() : null);
  const exit = to => { p.onExit(to); }, homeOf = res => ({ctx, rec: (p.ended && p.ended.rec) || s.replay(), res, over: live.over, conceded: conceded.current, clk: clockLine, saved: rec, steady: !s.pick.search, pad: pad.current, tries: (p.ended && p.ended.tries) || {}});
  /* HONEST LINK STATES. Over a server table: its own link failing (the table keeps the seat and sends what waits the moment it answers), or the
     seat/table gone for good. Between two phones the line calls back by itself (ui/line.js). Nothing here says "back" until the channel did. */
  const srvLive = !!(s.networked && s.server && !live.over);
  const linkGone = srvLive && link === "closed";
  const linkBad = srvLive && !linkGone && (link === "reconnecting" || link === "unavailable");
  /* REMATCH (F7): local — the session deals a fresh game and F4 seats it; server — both ask, the referee opens a table; a room has none */
  const kind = K.rematchKind(s);
  const rematch = () => {
    if(kind === "local"){ try { const next = s.rematch(); exit({screen: "f4", pre: next, kind: "ai", hero: s.pick.hero, foe: s.pick.foe, ctx: ctx && (ctx.kind === "camp" || ctx.kind === "tutorial") ? ctx : null, fixedFoe: null}); } catch(e){ exit({screen: "f1"}); } return; }
    if(kind === "none" || (kind === "pair" && s.pair().gone())) return exit({screen: "doors"});
    if(kind === "pair") return s.pair().ask(true);
    setAsking(true);
    const go = () => s.again().then(next => exit({screen: "f4", net: next, kind: "online", hero: s.pick.hero}), () => setAsking(false));
    const r = s.rematch && s.rematch();
    if(r && r.table) return go();
    s.onRematch(x => { if(x && x.table) go(); });
    s.askRematch().then(x => { if(x && x.state === "ready") go(); }, () => setAsking(false));
  };
  /* ANOTHER ROUND (B6c, ui/round.js): both said yes, so the line goes to the next game's own surface */
  const RD = kind === "pair" && live.over ? root.DawnUIRound : null, ri = RD ? s.pair().info() : null, ra = RD ? RD.acts(ri, names[1]) : null;
  /* after a draft against the computer (J550): another evening, or the same three against the same three; the old two heroes again are one of its nine games */
  const bracket = () => exit({screen: "cup", room: !!cup.room}), drafted = !!ctx && ctx.kind === "draft", redraft = ctx => exit({screen: "draft", seed: root.DawnUIApp.newSeed(), kind: "ai", ctx, pre: null});
  const again = hero => { s.pair().ask(true); if(hero) want.current = hero; };
  return html`<div class=${"tablewrap" + (over.menu ? " mopen" : "")} style="display:contents">
    <${root.DawnUITable.Live} session=${s} tutor=${tut} director=${root.DawnUIApp.director()} onMenu=${openMenu} onPad=${openPad} point=${call && call.action && call.action.uid != null ? call.action.uid : null} coach=${railOn && open ? {call: AG.asCall(ag.d, ag.home.me)} : call && !tipK ? {call, log: tut ? () => setOver({menu: "log", pad: false}) : null} : null} pager=${pager} onPage=${(id, how) => pageHistory(root, hist, id, how)} paused=${!!(p.held || over.menu || over.pad || live.over || dropped || linkBad || linkGone || (tut && primer) || both)}/>
    <div class="stage fl ov" data-b="overlay"><${K.Sprite}/>
      ${tut && primer ? html`<${TP.Primer} goal=${TP.firstEver()} name=${(K.catalog.byKey(tutHero) || {}).n || names[0]} cls=${(K.catalog.byKey(tutHero) || {}).cls || ""} plan=${(TP.plan(tutHero) || {}).plan} mn=${(TP.plan(tutHero) || {}).mn} onStart=${() => { setPrimer(false); s.start(); }}/>` : null}
      ${tut && !primer && tipK && !live.over && !over.menu && !over.pad ? html`<${TP.TipCard} key=${tipK} k=${tipK} hero=${s.heroCard ? s.heroCard(me) : null} hand=${s.state().sides[me].hand} onDone=${() => { tq.current.done(); showTip(true); }} onOff=${() => { tq.current.off(); setTipK(null); }}/>` : null}
      ${over.menu && !live.over ? html`<${K.Menu} session=${s} director=${root.DawnUIApp.director()} daily=${!!(ctx && ctx.kind === "daily")} again=${ag ? {back: goBack} : null} log=${log.current} view=${over.menu === "log" ? "log" : null}
        coach=${tut ? {on: coachOn, set: setCoachOn} : null} tips=${tut ? {off: () => { tq.current.off(); setTipK(null); }} : null} onClose=${shut} onConcede=${concede}/>` : null}
      ${over.pad && !live.over ? html`<${Pad.PadSheet} pad=${pad.current} names=${names} first=${first} turn=${turn} onClose=${shut}/>` : null}
      ${both && !live.over ? html`<${AG.Both} me=${ag.home.me} d=${ag.d} t=${tr.current} foe=${names[1]} first=${firstOf()} onOn=${() => { telling.current = false; setBoth(false); }} onAgain=${() => tryAgain(ag.home, ag.d)} onBack=${goBack}/>` : null}
      ${live.think && !tipK && !both && !live.over && !over.menu && !over.pad ? html`<${K.Thinking} name=${names[1]}/>` : null}
      ${linkGone ? html`<${K.Waiting} v="quiet" busy=${false} title="The table closed" text="The table or this phone's seat at it is gone. Nothing more can be played here." leaveLabel="Back to the title" onLeave=${() => exit({screen: "f1"})}/>`
        : linkBad ? html`<${K.Waiting} v="quiet" title="Your connection dropped" busyLabel="Reconnecting" text="The table is holding your seat. What you do now waits on this phone and goes through the moment the table answers. If it does not come back, leave for now: your table is offered again from the title." leaveLabel="Leave for now" onLeave=${() => exit({screen: "f1"})}/>`
        : dropped && !live.over ? (s.kept && s.kept() ? html`<${root.DawnUIFriend.Gone} name=${names[1]} why=${s.stuck()} onLeave=${cup ? bracket : () => exit({screen: "f1"})}/>`
          : html`<${K.Waiting} v="quiet" name=${names[1]} onLeave=${() => exit({screen: "f1"})}/>`) : null}
      ${s.takeback && s.takeback() && !live.over ? html`<${root.DawnUITakeBack.Ask} t=${s.takeback()} name=${names[1]} clock=${!!s.timer}/>` : null}
      ${live.over ? html`<${K.Result} key="result" director=${root.DawnUIApp.director()} pad=${pad.current} names=${names} first=${first} turn=${turn} winner=${rel(live.over.winner)} heroes=${s.heroKeys ? [s.heroKeys[me], s.heroKeys[1 - me]] : null} how=${live.over.how} light=${!!live.over.light} conceded=${conceded.current} clock=${clockLine} saved=${rec} back=${!!p.ended} beside=${ag ? ag.home.pad : null} fork=${ag ? ag.d.turn : null}
        cap=${cup && cup.say ? cup.say[live.over.winner == null ? "d" : rel(live.over.winner) === 0 ? "w" : "l"] : ra ? [RD.score(ri, names[1]), RD.stand(ri, names[1])].filter(Boolean).join(" ") : null} alt=${cup ? {none: true} : ra ? {none: !ra.alt, ...(ra.alt || {}), onClick: () => ra.alt.id === "hero" ? setPicking(true) : s.pair().ask(false)} : drafted ? {none: !ctx.was, label: "Same three", onClick: () => redraft(ctx)} : null}
        rematchLabel=${cup ? "Tournament" : drafted ? "New draft" : ra ? ra.main : kind === "none" ? "New table" : asking ? "Asking " + names[1] + "…" : "Rematch"} rematchBusy=${ra ? ra.busy : !!asking}
        extra=${ag ? AG.kit({me: ag.home.me, first: firstEnd(ag.home), now: endOf(live.over, pad.current), foe: names[1], onAgain: () => tryAgain(ag.home, ag.d), onBack: goBack, onLeave: () => exit({screen: "f1"})}) : rec && CP ? CP.resultKit({...rec, hooks: {
          onLadder: () => exit({screen: "c4", from: "f1", ctx: null}), onSolo: () => exit({screen: "sel", ctx: null}),
          onPractice: () => exit({screen: "f4", mode: "hero", seed: ctx.seed, urlFirst: ctx.first, hero: s.heroKeys[0], foe: s.heroKeys[1], kind: "ai", ctx, pre: null}),
          onShare: t => { try { root.navigator.clipboard.writeText(t); } catch(e){} },
          onNext: ctx && ctx.kind === "camp" ? pk => exit({screen: "f4", mode: "hero", hero: pk.me, foe: pk.foe, kind: "ai", ctx: {kind: "camp", first: !!pk.first, from: ctx && ctx.from || null}, selFirst: !!pk.first, urlFirst: pk.first ? 0 : 1, fixedFoe: null, pre: null, seed: root.DawnUIApp.newSeed(), choice: null}) : null,
          onRematch: rematch, onLeave: () => exit({screen: "f1"})}}) : null}
        look=${(tut || kind === "local") && s.replay && !ag ? {rec: (p.ended && p.ended.rec) || s.replay(), foe: names[1], steady: !s.pick.search, ...(p.ended ? {res: p.ended.res, at: p.ended.at, turn: p.ended.turn, tab: p.ended.tab, tries: p.ended.tries} : {}), onTry: (d, res) => tryAgain(homeOf(res), d), onWatch: (t, res, span) => doors().watch(homeOf(res), t, span)} : s.kept && s.kept() ? {story: s.story, foe: names[1]} : null}
        guide=${kind === "local" && s.heroKeys && root.DawnUISession ? {foe: root.DawnUILoadout ? root.DawnUILoadout.foeName(s.heroKeys[1]) : s.heroKeys[1], text: root.DawnUISession.guideNote(root, s.heroKeys[0], s.heroKeys[1]), onSave: t => root.DawnUISession.setGuide(root, s.heroKeys[0], s.heroKeys[1], t)} : null}
        onRematch=${cup ? bracket : drafted ? () => redraft(null) : rematch} onNew=${() => exit({screen: "f3", mode: "foe", ctx: null, fixedFoe: null})} onLeave=${() => exit({screen: "f1"})} onAsk=${(tut || kind === "local") && !ag && !p.ended ? done => setUnclear(() => done) : null}/>` : null}
      ${live.over && unclear ? html`<${K.Menu} session=${s} view="ask" director=${root.DawnUIApp.director()} onTold=${() => { root.DawnUIApp.told(); unclear(); }} onClose=${() => setUnclear(null)}/>` : null}
    </div>${RD && picking && ri.hero ? html`<div class="stage fl" style="z-index:101" data-b="hero-over"><${K.Heroes} key="again" mode="hero" current=${s.heroKeys[me]} sub="Another round" ban=${s.rules().ban} onBack=${() => setPicking(false)} onPick=${k => { setPicking(false); again(k); }}/></div>` : null}</div>`;
}

return {TableScreen, holdHistory, pageHistory, session: () => current, pager: () => curPager};
});
