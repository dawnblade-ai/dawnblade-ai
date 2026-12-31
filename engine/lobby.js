/* ============================================================
   Dawnblade engine — lobby.js (Phase 2)

   THE PRE-GAME NEGOTIATION.

   Between "two phones have a channel" and "two phones have a game" there
   are four agreements to reach, and until now there were none: the table
   screen connected and dropped straight into `actions.js`'s blank decks.

     1. do both clients run the same RULES over the same cards?
                                                  (APP_VER + DATA_VER, v4.69)
     2. which hero is each seat piloting?
     3. who takes the first turn?                 (the throw, CR-adjacent)
     4. what did each seat sideboard?
     5. the SEED, by commit-reveal (HIDDEN HANDS H2): the host commits
        H(seedH), the guest answers seedG, and the match seed is
        H(seedH|seedG). The host cannot bias a shuffle (it committed
        first); the guest cannot predict a draw (seedH stays on the host's
        phone, outside this shared state, until the game is over).

   Then both peers build the SAME two decks from the SAME seed and hand
   them to `judge.newMatch`. What crosses the wire is the CHOICE, never
   the deck: a hero key, a gear index list and a cut map — a few dozen
   bytes — and each peer runs `build.js` over its own card database to
   arrive at an identical state. That is rng.js's own stated goal applied
   one level up, and it is what makes the opening hands agree without
   ever shipping a card.

   ---- WHY THIS IS NOT net.js ------------------------------------------

   `net.js` exists for one reason: CR 7.3.2 makes declaring defenders free
   and simultaneous, so in the defend step both seats can legally act at
   the same instant and SOMEBODY has to assign an order. That is what the
   sequencer, the journal and the sequence numbers are all for.

   Nothing in the lobby has that problem. Every message writes only its
   own seat's slot, and every slot is WRITE-ONCE. So the reducer is a
   monotone accumulator: the writes commute, replaying one changes
   nothing, and two peers applying the same set of messages in different
   orders land in the same state. There is no sequencer here and there
   does not need to be. `test/lobby.test.js` drills both properties over
   every permutation rather than trusting the argument.

   WRITE-ONCE IS THE LOAD-BEARING PART, and it is not fussiness. Make a
   hero pick overwritable and this diverges: seat 0 changes its mind at
   the same moment seat 1 confirms, so seat 0 applies the change locally
   while it is still choosing and seat 1 refuses it for arriving after the
   step closed. Two peers, two heroes, no error anywhere. A slot that can
   only be filled once cannot do that — the second write is refused on
   BOTH phones or neither. The UI holds the unconfirmed pick in local
   state and sends nothing until a seat commits.

   ---- THE STEP IS DERIVED, NEVER STORED -------------------------------

   `stepOf(state)` reads the slots. Storing a step would mean a
   transition, a transition has an order, and an order is the thing this
   module is built not to need.

   ---- IT DEALS NO CARDS AND READS NO CARD TEXT ------------------------

   Same discipline that keeps `actions.js` free of the parser and
   `sparring.js` free of `fxParse`: a negotiation bug and a card being
   read wrong must never be confusable. This module moves four small
   values between two phones and answers one question — are we ready. The
   caller builds the decks.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./rps.js"), require("./sha256.js"), require("./house.js"), require("./draft.js"));
  else root.DawnLobby = factory(root.DawnRPS, root.DawnSHA, root.DawnHouse, root.DawnDraft);
})(typeof self!=="undefined" ? self : this, function(RPS, SHA, HS, DR){

/* Bumped when the message set or the match spec changes. Two clients on
   different lobby versions must not negotiate: they would agree on a
   spec one of them cannot build. Same discipline as room.js's ROOM_V
   keying the table id and DATA_VER keying the card cache. */
/* 1 -> 2 AT HIDDEN HANDS H2: the throw is SEALED then OPENED (commit-reveal),
   so a modified client can no longer wait for the other throw and answer it;
   and the seed is committed (`seedc`/`seedg`), no longer the table code. */
/* 2 -> 3 AT HIDDEN HANDS H3: JUDGE MODE. A third device (the judge's) sits
   at the table as seat 2: it says hello with its build and commits to the
   seed, and BOTH players answer it (`seedGs`). A judge-mode message and a
   plain one cannot be told apart by a v2 lobby, so the version moves. */
/* 3 -> 4 AT M13 S3b: THE LEAN LOBBY (`newLobby({lean: true})`). Each seat
   commits to its OWN deck seed (`deckc`), and the seed's committer REVEALS its
   half (`seedr`) once the answer is in, so both seats know the shared seed
   during play. New messages, a new spec field (`seeds`): the version moves. */
/* 5 -> 6 AT B3 (docs/MULTIPLAYER.md): a lean lobby agrees the game's CLOCK (the host's hello carries `clock`) and each seat shows the
   public half of its key for this game beside its deck commitment (`pk`; null from a page that cannot sign). */
/* 6 -> 7 AT B6a: the hello carries the table's whole RULE SHEET (`rules`, engine/house.js) and no `clock`: the clock is read off the sheet. A sheet
   can seat the players without a throw, bar a hero, or give both the same one, so an old lobby would wait for a throw that never comes. */
/* 7 -> 8 AT B6c: the sheet says how many games, who may change heroes, whether hands lie open and whether a move may be taken back; a further round opens with its
   chooser named and the heroes that stay (`chooser`, `held`), which each phone knows from the game before (ui/round.js) and neither sends. */
/* 8 -> 9 AT B7b: A TABLE MAY DRAFT ITS HEROES (`heroes: "draft"`). Its order is throw, draft, board: nobody names a hero, and `heroes` and `first` are set in one
   move by engine/draft.js. THE LOBBY'S PROMISE, THAT WORDS COMMUTE, IS NOT A DRAFT'S: a word before its turn is refused and not kept. Each phone therefore keeps its own words
   and says them all again, in their order, on every new line (ui/nettable.js): what it said after hearing the other's word can only be missing where that word is known. */
/* 9 -> 10 AT v9.77 (J473): a board may say which card its hero starts the game with (`start`). */
const LOBBY_V = 10;
/* A RANKED TABLE IS PLAYED BY THE STANDARD SHEET (B4b, B6a), or by the same with its heroes drafted (B7c; B9 makes that the only one): the host says it, the guest and the server take nothing else. A friends' table plays by
   whatever its host says, in one of the known spellings; a sheet this page cannot read refuses the table. */
const RANKED_RULES = HS.STANDARD, RANKED_DRAFT = HS.DRAFTED, ranksTo = r => HS.sameRules(r, RANKED_RULES) || HS.sameRules(r, RANKED_DRAFT);
const NO_RULES = "the host's page sent table rules this page does not know. Reload the page on both phones.";
const PK_RE = /^[A-Za-z0-9_-]{87}$/;                 /* a P-256 point, base64url (engine/heads.js) */
/* The judge's seat in the lobby. It never sits in a game seat: it only says
   hello (its build must match both players') and commits to the seed. */
const JUDGE = 2;

const MSG = {
  HELLO: "hello",   /* seat -> seat: this is the card data I hold   */
  HERO:  "hero",    /* seat -> seat: I am piloting this hero        */
  THROW: "throw",   /* seat -> seat: my SEALED throw for round N (a commitment) */
  OPEN:  "open",    /* seat -> seat: my throw and its nonce, once both are sealed */
  SEAT:  "seat",    /* winner -> loser: this is who goes first      */
  BOARDC: "boardc", /* seat -> seat: my SEALED sideboard (a commitment) */
  BOARD: "board",   /* seat -> seat: what I sideboarded and its nonce, once both are sealed */
  SEEDC: "seedc",   /* host (or judge) -> guest(s): my commitment to my half of the seed */
  SEEDG: "seedg",   /* guest (or each player) -> host (or judge): my half, answered after the commitment */
  DECKC: "deckc",   /* LEAN: seat -> seat: my commitment to my own deck seed (and my board) */
  SEEDR: "seedr",   /* LEAN: host (or judge) -> all: my half of the seed, opened once the answer is in */
  DRAFT: "draft",   /* LEAN (B7b): seat -> seat: a word of the hero draft (engine/draft.js) */
  DECKR: "deckr"    /* LEAN (M13 S4): seat -> seat: my deck seed, opened after the game's end (the audit replays it) */
};

const STEPS = ["fault", "hero", "throw", "draft", "seat", "board", "seed", "ready"];

/* ---- the state --------------------------------------------------------
   Nine fields, and every one of them is either write-once per seat or
   derived from ones that are. `ties` and `round` only ever count up. */
function newLobby(o){
  o = o || {};
  const judge = !!o.judge;
  return {
    v: LOBBY_V,
    code: o.code || null,          /* the table number — also the match seed */
    /* JUDGE MODE (H3): a third device holds the deck. It is seat 2 here,
       and both players answer its seed commitment (`seedGs`). */
    judge,
    builds: judge ? [null, null, null] : [null, null],   /* each seat's build (the judge's third) */
    heroes: [null, null],          /* hero keys                              */
    round: 0,                      /* which throw round is live              */
    seals: [null, null],           /* this round's commitments, H(nonce|throw) */
    throws: [null, null],          /* this round's throws, once opened       */
    rounds: [],                    /* every resolved round, for the log      */
    ties: 0,
    winner: isSeat(o.chooser) ? o.chooser : null,   /* who won the throw; in a further round, who chooses without one */
    held: o.held ? o.held.map(k => k == null ? null : String(k)) : undefined,   /* a further round: the hero a seat keeps */
    first: null,                   /* who takes the first turn               */
    boardCs: [null, null],         /* each seat's sealed board, H(nonce|board) */
    boards: [null, null],          /* {gearIdx, cuts, start?}, opened once both are sealed */
    seedC: null,                   /* the host's commitment, H(seedH)        */
    seedG: null,                   /* the guest's half, in the clear (judge mode: both players' halves, joined) */
    seedGs: judge ? [null, null] : undefined,   /* judge mode: each player's half */
    fault: null,                   /* set once; the lobby cannot continue    */
    /* THE LEAN LOBBY (M13 S3b). Each seat shuffles its OWN deck: it commits
       H(deckSeed|seat|board) (`deckCs`), and the deck is shuffled by
       H(deckSeed|shared seed) — the owner could not grind it (the shared
       seed was unknown when it committed: the answer waits on both deck
       commits) and the foe cannot know it (deckSeed never leaves the phone
       until the game is over, S4). The shared seed itself is PUBLIC during
       play: its committer opens it (`seedH`) after the answer. */
    lean: !!o.lean || undefined,
    deckCs: o.lean ? [null, null] : undefined,
    deckRs: o.lean ? [null, null] : undefined,
    seedH: o.lean ? null : undefined,
    rules: o.lean ? null : undefined,            /* the table's rule sheet: the host's hello says it (B6a) */
    pks: o.lean ? [null, null] : undefined,      /* each seat's public key for this game (B3) */
    /* B7b, a table that drafts: the heroes this page can deal (the same build has the same), the draft once the flip is won, and what the two opened throws
       hid, joined: only these two phones saw it, so the line's secrets can be made of it before there is a deck (`draftKeys`) */
    pool: o.lean && o.pool ? o.pool.map(String) : undefined, draft: o.lean ? null : undefined, salt: undefined
  };
}

/* THE STEP IS A READ, NOT A FIELD. Everything above is monotone, so this
   only ever moves forwards, and it moves at the same moment on both
   phones because it is a function of the same slots. */
function stepOf(s){
  if(!s) return "fault";
  if(s.fault) return "fault";
  if(s.heroes[0] == null || s.heroes[1] == null) return !drafts(s) ? "hero" : s.draft ? "draft" : "throw";
  /* a rule may seat the players at once (B6a): then nobody throws, and there is no winner */
  if(s.first == null) return s.winner == null ? "throw" : "seat";
  if(s.boards[0] == null || s.boards[1] == null) return "board";
  if(s.seedC == null || s.seedG == null) return "seed";
  if(s.lean && (s.deckCs[0] == null || s.deckCs[1] == null || s.seedH == null)) return "seed";
  return "ready";
}

const isSeat = i => i === 0 || i === 1;
const drafts = s => !!(s.rules && s.rules.heroes === "draft");
const NO_DRAFT = "This table's rules leave too few heroes for a draft. It needs " + DR.MIN_POOL + ".";
/* the draft begins with the flip's winner, over the heroes the table allows */
const drafted = (s, winner) => DR.newDraft({pool: s.pool.filter(h => s.rules.ban.indexOf(h) < 0), winner});

/* ---- the reducer ------------------------------------------------------
   `{state, error}` — the state is returned UNCHANGED on a refusal, which
   is the same contract judge.reduce keeps and for the same reason: a
   malformed message off a wire must cost the caller nothing.

   A refusal here is not always a bug. A duplicate delivery replays a
   write-once slot and is refused, and that is the mechanism working. The
   caller distinguishes them by `error.dup`. */
function reduce(s, m){
  const no = (why, dup) => ({state: s, error: dup ? {why, dup: true} : {why}});
  if(!s) return {state: s, error: {why: "no lobby state"}};
  if(!m || typeof m !== "object") return no("not a message");
  if(m.v != null && m.v !== s.v) return no("lobby version mismatch: " + m.v + " vs " + s.v);
  /* the judge's seat speaks twice: its hello and its seed commitment */
  const judgeMsg = s.judge && m.seat === JUDGE && (m.t === MSG.HELLO || m.t === MSG.SEEDC || m.t === MSG.SEEDR);
  if(!isSeat(m.seat) && !judgeMsg) return no("no such seat: " + m.seat);
  if(s.fault && m.t !== MSG.HELLO) return no("the lobby has faulted: " + s.fault);

  switch(m.t){

    /* THE CARD-DATA CHECK, AND IT BELONGS HERE RATHER THAN AT net.js's
       HANDSHAKE. net.js compares builds too, but by then both peers have
       already built two decks from the same spec — and if the databases
       differ those decks differ, silently and consistently, which is the
       one failure a state hash cannot describe usefully. Refusing before
       a card is resolved is the difference between "your opponent is on
       older card data" and "/sides/1/deck/17/uid". */
    /* AND THE RULES, NOT ONLY THE CARDS (v4.69). Until then both callers
       handed this `DATA_VER` alone, while net.js's own refusal message said
       "check APP_VER / DATA_VER" — so two phones one release apart paired
       up, agreed on every card, and desynced on the first rule that
       differed. Measured by replaying sixteen v4.68 self-play logs on v4.67
       from the same opening: 2 of 16 diverge, both at Fai's one-card pick,
       which one build confirms on the spot and the other shows as a sheet.
       Every release changes a rule, so the identity is `buildId`: both
       halves, one spelling. */
    case MSG.HELLO: {
      if(s.builds[m.seat] != null) return no("seat " + m.seat + " has already said hello", true);
      const builds = s.builds.slice();
      builds[m.seat] = m.build == null ? null : String(m.build);
      const rules = s.lean && m.seat === 0 ? HS.readRules(m.rules) : null;
      let n = {...s, builds, ...(rules ? {rules, ...(rules.first === "host" || rules.first === "guest" ? {first: rules.first === "host" ? 0 : 1} : {})} : {})};
      /* LEAN (M13 S3c): a lean room and a plain one (the classic board's) share the room codes but not the protocol */
      if(!!m.lean !== !!s.lean)
        n = {...n, fault: "the two phones play different table protocols (one is the classic board's room). Open the room on the same page on both phones."};
      else if(builds[0] != null && builds[1] != null && builds[0] !== builds[1])
        n = {...n, fault: "the two phones run different builds — seat 0 runs " + builds[0] +
                          ", seat 1 runs " + builds[1] + ". Reload the page on both."};
      else if(s.lean && m.seat === 0 && !rules) n = {...n, fault: NO_RULES};
      /* the count of heroes is asked here, where the rules and the page's own heroes are both known (B7b). In a further round nobody throws: the draft begins at once */
      else if(rules && drafts(n)){ const d = n.pool ? drafted(n, isSeat(n.winner) ? n.winner : 0) : null; n = !d ? {...n, fault: NO_DRAFT} : isSeat(n.winner) ? {...n, draft: d} : n; }
      /* judge mode: the judge's device runs the rules, so it must match both */
      else if(s.judge && builds[JUDGE] != null && [0, 1].some(i => builds[i] != null && builds[i] !== builds[JUDGE]))
        n = {...n, fault: "a phone runs a different build from the judge's device — the judge runs " + builds[JUDGE] +
                          ", seat 0 runs " + builds[0] + ", seat 1 runs " + builds[1] + ". Reload the page on every device."};
      return {state: n, error: null};
    }

    case MSG.HERO: {
      if(drafts(s)) return no("the heroes of this table are drafted");
      if(stepOf(s) !== "hero") return no("heroes are settled", true);
      if(s.heroes[m.seat] != null) return no("seat " + m.seat + " has already chosen", true);
      if(!m.key) return no("no hero");
      if(s.pool && s.pool.indexOf(String(m.key)) < 0) return no("this page has no such hero: " + m.key);      /* nothing could be dealt with it (B7c) */
      /* THE TABLE'S RULES (B6a). The guest has heard them before it can choose, and a table of two alike waits for the host's hero: each phone sends
         its own only after it holds what it answers, so both apply them in one order, as the seed's answer does */
      if(s.lean){
        if(!s.rules) return no("too early: a hero is chosen under the table's rules, and the host has not said them");
        if(s.rules.ban.indexOf(String(m.key)) >= 0) return no("that hero is not allowed at this table: " + m.key);
        if(s.rules.heroes === "same" && m.seat === 1 && s.heroes[0] !== String(m.key)) return no("both play the same hero at this table");
      }
      if(s.held && s.held[m.seat] != null && s.held[m.seat] !== String(m.key)) return no("seat " + m.seat + " keeps its hero in this round: " + s.held[m.seat]);
      const heroes = s.heroes.slice();
      heroes[m.seat] = String(m.key);
      return {state: {...s, heroes}, error: null};
    }

    /* ROUND-STAMPED, because a tie replays. The stamp is what makes a
       late throw from the previous round refusable instead of landing in
       the next one — and it is causally safe: a seat cannot know a round
       tied until it holds the other seat's throw for that round, so the
       two peers can never be more than one round apart.

       SEALED, THEN OPENED (HIDDEN HANDS H2). Until LOBBY_V 2 a throw crossed
       the wire in the clear, so a modified client could hold its own throw,
       read the other one off the channel, and answer it (HIDDEN-HANDS.md §1).
       Now a seat first sends a COMMITMENT (sha256.js: H(nonce|throw)) and
       opens it only once BOTH seats have sealed. An OPEN before both seals
       is refused, so no honest phone ever shows its throw to a seat that has
       not committed; an OPEN with no seal is refused (an uncommitted throw);
       an OPEN that does not match its seal is refused (a changed throw).
       Causally safe on an ordered channel: a seat opens only after it holds
       the other seal, and its own seal went out before its open. */
    case MSG.THROW: {
      if(stepOf(s) !== "throw") return no("the throw is settled", true);
      if(m.round !== s.round) return no("throw for round " + m.round + ", we are on " + s.round, true);
      if(s.seals[m.seat] != null) return no("seat " + m.seat + " has already thrown this round", true);
      if(m.pick != null) return no("an uncommitted throw is refused: seal it first");
      if(typeof m.c !== "string" || !/^[0-9a-f]{64}$/.test(m.c)) return no("a throw is sealed with a commitment");
      const seals = s.seals.slice();
      seals[m.seat] = m.c;
      return {state: {...s, seals}, error: null};
    }

    case MSG.OPEN: {
      if(stepOf(s) !== "throw") return no("the throw is settled", true);
      if(m.round !== s.round) return no("throw for round " + m.round + ", we are on " + s.round, true);
      if(s.seals[m.seat] == null) return no("an uncommitted throw is refused: seat " + m.seat + " never sealed one");
      if(s.seals[1 - m.seat] == null) return no("too early: seat " + (1 - m.seat) + " has not sealed its throw, and a throw shown now could be answered");
      if(s.throws[m.seat] != null) return no("seat " + m.seat + " has already opened this round", true);
      /* `pick`, NOT `v`. Every message carries `v` as the LOBBY VERSION,
         and naming the throw the same thing shadowed it in the object
         literal — so the version guard read "paper" and refused every
         throw in the game. Same-name-different-meaning, caught by the
         drills rather than at the table this time. */
      if(RPS.RPS_THROWS.indexOf(m.pick) < 0) return no("not a throw: " + m.pick);
      if(!SHA.opens(s.seals[m.seat], throwValue(m.round, m.seat, m.pick), m.nonce))
        return no("seat " + m.seat + "'s throw does not open its seal — a throw cannot change once sealed");
      const throws = s.throws.slice(), salt = drafts(s) ? (s.salt || [null, null]).slice() : null;
      throws[m.seat] = m.pick; if(salt){ salt[m.seat] = String(m.nonce); s = {...s, salt}; }
      if(throws[0] == null || throws[1] == null) return {state: {...s, throws}, error: null};

      /* Both are in. Resolve — symmetric, so both phones agree. */
      const v = RPS.rpsResolve(throws[0], throws[1]);
      const rounds = [...s.rounds, [throws[0], throws[1]]];
      if(v === 0) return {state: {...s, rounds, throws: [null, null], seals: [null, null],
                                  round: s.round + 1, ties: s.ties + 1}, error: null};
      /* a table that draws who starts: nobody chose the throws (ui/session.js), and whoever won them starts */
      const winner = v === 1 ? 0 : 1;
      return {state: {...s, rounds, throws, winner, ...(s.rules && s.rules.first === "random" ? {first: winner} : {}), ...(salt ? {draft: drafted(s, winner)} : {})}, error: null};
    }

    /* THE HERO DRAFT (B7b): the word is engine/draft.js's; its last one gives both heroes and who starts in one move */
    case MSG.DRAFT: {
      if(!s.draft) return no(drafts(s) ? "too early: nobody has won the flip" : "nobody drafts at this table");
      const r = DR.reduce(s.draft, m); if(r.error) return no(r.error.why, r.error.dup);
      return {state: {...s, draft: r.state, ...(DR.result(r.state) || {})}, error: null};
    }

    /* THE WINNER CHOOSES; THEY ARE NOT HANDED THE FIRST TURN. rps.js's
       whole point — going first buys initiative and costs a card, and
       which side of that trade you want is the matchup's question. */
    case MSG.SEAT: {
      if(stepOf(s) !== "seat") return no("seating is settled", true);
      if(m.seat !== s.winner) return no("seat " + m.seat + " did not win the throw");
      const first = RPS.rpsSeat(s.winner, m.choice);
      if(first == null) return no("not a seating call: " + m.choice);
      return {state: {...s, first}, error: null};
    }

    /* The sideboard comes AFTER the throw on purpose: you sideboard
       knowing the matchup and knowing whether you are on the play.
       SEALED, LIKE THE THROW (RULING, user, 2026-12-10: "we shouldn't see
       our opponent's sideboard choices before the game starts"): each seat
       first sends a commitment, and a board is opened only once BOTH are
       sealed — so no seat can answer the other's board with its own.
       CR 4.1.4b, 4.1.5, 4.1.5a: selected face down and private, then presented face up, and no change after
       selecting (an open must match its own seal), for the arena-cards (`gearIdx`), the deck (`cuts`) and the card that starts outside it (`start`) alike. */
    case MSG.BOARDC: {
      if(stepOf(s) !== "board") return no("the boards are settled", true);
      if(s.boardCs[m.seat] != null) return no("seat " + m.seat + " has already sealed its sideboard", true);
      if(typeof m.c !== "string" || !/^[0-9a-f]{64}$/.test(m.c)) return no("a sealed sideboard is a sha256");
      const boardCs = s.boardCs.slice();
      boardCs[m.seat] = m.c;
      return {state: {...s, boardCs}, error: null};
    }
    case MSG.BOARD: {
      if(stepOf(s) !== "board") return no("the boards are settled", true);
      if(s.boards[m.seat] != null) return no("seat " + m.seat + " has already sideboarded", true);
      if(s.boardCs[0] == null || s.boardCs[1] == null) return no("too early: a sideboard is opened only once both are sealed");
      if(!Array.isArray(m.gearIdx)) return no("a board needs a gearIdx list");
      const b = normBoard(m);
      if(!SHA.opens(s.boardCs[m.seat], boardValue(m.seat, b), m.nonce)) return no("that sideboard does not open seat " + m.seat + "'s seal");
      const boards = s.boards.slice();
      boards[m.seat] = b;
      return {state: {...s, boards}, error: null};
    }

    /* THE SEED. Exchanged from the first moment (it waits on nothing), and
       it closes the negotiation only when everything else has: `seed` is
       the last step before `ready`. ORDER IS THE SECURITY: the guest's half
       is refused before the host's commitment, because a host that saw
       seedG first could pick seedH to stack its own deck. */
    case MSG.SEEDC: {
      if(s.judge ? m.seat !== JUDGE : m.seat !== 0) return no(s.judge ? "only the judge commits to the seed" : "only the host commits to the seed");
      if(s.seedC != null) return no("the host has already committed to the seed", true);
      if(typeof m.c !== "string" || !/^[0-9a-f]{64}$/.test(m.c)) return no("a seed commitment is a sha256");
      return {state: {...s, seedC: m.c}, error: null};
    }
    case MSG.SEEDG: {
      /* LEAN: the answer fixes the shared seed, and the shared seed salts
         every deck. So both decks are committed FIRST: a seat that saw the
         answer could otherwise grind its own deck seed against it (the host
         knows its own half; the guest learns it at the reveal, after). */
      if(s.lean && (s.deckCs[0] == null || s.deckCs[1] == null))
        return no("too early: the seed is answered only once both seats have committed to their decks");
      /* JUDGE MODE: both players answer, each once, and the seed's public
         half is the two answers joined (seat 0's first). Neither player can
         bias it alone, and the judge committed before seeing either. */
      if(s.judge){
        if(s.seedC == null) return no("too early: a player answers the judge's seed commitment, never before it");
        if(s.seedGs[m.seat] != null) return no("seat " + m.seat + " has already answered the seed", true);
        if(typeof m.g !== "string" || !/^[0-9a-f]{16,64}$/.test(m.g)) return no("a player's half of the seed is hex");
        const seedGs = s.seedGs.slice();
        seedGs[m.seat] = m.g;
        return {state: {...s, seedGs, seedG: seedGs[0] != null && seedGs[1] != null ? seedGs[0] + seedGs[1] : null}, error: null};
      }
      if(m.seat !== 1) return no("only the guest answers the seed");
      if(s.seedC == null) return no("too early: the guest answers the host's seed commitment, never before it");
      if(s.seedG != null) return no("the guest has already answered the seed", true);
      if(typeof m.g !== "string" || !/^[0-9a-f]{16,128}$/.test(m.g)) return no("the guest's half of the seed is hex");
      return {state: {...s, seedG: m.g}, error: null};
    }
    /* LEAN: a seat's commitment to its own deck. After its board, because it
       binds the board too (the record's "board hash"); write-once. */
    case MSG.DECKC: {
      if(!s.lean) return no("a deck commitment belongs to a lean lobby");
      if(s.boards[m.seat] == null) return no("too early: a seat commits to its deck after it sideboards");
      if(s.deckCs[m.seat] != null) return no("seat " + m.seat + " has already committed to its deck", true);
      if(typeof m.c !== "string" || !/^[0-9a-f]{64}$/.test(m.c)) return no("a deck commitment is a sha256");
      if(m.pk != null && !(typeof m.pk === "string" && PK_RE.test(m.pk))) return no("a game key is a P-256 point");
      const deckCs = s.deckCs.slice(), pks = s.pks.slice();
      deckCs[m.seat] = m.c; pks[m.seat] = m.pk || null;
      return {state: {...s, deckCs, pks}, error: null};
    }
    /* LEAN: the committer opens its half once the answer is in. Refused
       unless it opens the commitment — a wrong reveal is not a duplicate. */
    case MSG.SEEDR: {
      if(!s.lean) return no("a seed reveal belongs to a lean lobby (the plain host keeps its half to the end)");
      if(s.judge ? m.seat !== JUDGE : m.seat !== 0) return no("only the seed's committer reveals it");
      if(s.seedG == null) return no("too early: the seed is revealed after it is answered");
      if(s.seedH != null) return no("the seed is already revealed", true);
      if(typeof m.h !== "string" || SHA.seedCommit(m.h) !== s.seedC) return no("that reveal does not open the seed commitment");
      return {state: {...s, seedH: m.h}, error: null};
    }
    /* LEAN (M13 S4): a seat opens its own deck seed once the game is over (the SESSION decides when: the lobby does
       not know the game). Refused unless it opens that seat's commitment — a wrong seed is a refusal the audit
       reads as no reveal at all, never a duplicate. */
    case MSG.DECKR: {
      if(!s.lean) return no("a deck reveal belongs to a lean lobby");
      if(stepOf(s) !== "ready") return no("too early: a deck is revealed after the match is dealt");
      if(m.seat !== 0 && m.seat !== 1) return no("only a player reveals a deck");
      if(s.deckRs[m.seat] != null) return no("seat " + m.seat + " has already revealed its deck", true);
      if(typeof m.deckSeed !== "string" || !deckOpens(s, m.seat, m.deckSeed)) return no("that deck seed does not open seat " + m.seat + "'s commitment");
      const deckRs = s.deckRs.slice();
      deckRs[m.seat] = m.deckSeed;
      return {state: {...s, deckRs}, error: null};
    }
  }
  return no("unknown lobby message: " + m.t);
}

/* A board, normalised, so the two peers hold structurally identical specs
   and `matchSpec` is a read rather than a repair. The cut map is rebuilt
   key by key: an object off a wire can carry anything, and a stray key
   would build a different deck on one phone than the other. The seal is
   over this spelling, so a seat seals exactly what the lobby will hold. */
function normBoard(m){
  const cuts = {};
  Object.keys(m.cuts || {}).forEach(k => {
    const q = Math.max(0, Math.floor(Number((m.cuts || {})[k]) || 0));
    if(q > 0 && /^\d+$/.test(String(k))) cuts[String(k)] = q;
  });
  /* `start` (engine/build.js `startOf`) is there only when a seat chose: a board without it is spelled, sealed and hashed as it always was */
  return {gearIdx: (m.gearIdx || []).map(Number).filter(n => Number.isFinite(n)).sort((a, b) => a - b), cuts, ...(Number.isInteger(m.start) && m.start >= -1 ? {start: m.start} : {})};
}
const copyBoard = b => ({...b, gearIdx: b.gearIdx.slice(), cuts: {...b.cuts}});
const boardValue = (seat, b) => "board|" + seat + "|" + boardKey(b);
/* THE DECK COMMITMENT (lean). The board rides inside in a canonical
   spelling (the lobby's normalised one), so the record can hold one hash
   per seat that binds the shuffle AND the sideboard. */
const boardKey = b => b ? JSON.stringify({gearIdx: (b.gearIdx || []).slice(),
  cuts: Object.keys(b.cuts || {}).sort((x, y) => Number(x) - Number(y)).map(k => [k, b.cuts[k]]), ...(b.start === undefined ? {} : {start: b.start})}) : "null";
const deckCommit = (seat, deckSeed, board) => SHA.sha256("dawnblade-deckc|" + seat + "|" + String(deckSeed) + "|" + boardKey(board));
/* The seed that actually shuffles a seat's deck: its private seed salted
   with the shared one (which nobody knew when the decks were committed). */
const deckSeedOf = (deckSeed, seed) => SHA.sha256("dawnblade-deck|" + String(deckSeed) + "|" + String(seed));
/* Does `deckSeed` open seat's commitment in this lobby? (S4's audit.) */
const deckOpens = (s, seat, deckSeed) => !!(s && s.lean && s.deckCs && s.deckCs[seat] &&
  deckCommit(seat, deckSeed, s.boards[seat]) === s.deckCs[seat]);

/* ---- the handoff ------------------------------------------------------
   What both peers feed to build.js and judge.newMatch. Null until every
   slot is filled, so a caller cannot half-start a match.

   THIS IS THE WHOLE CONTRACT WITH THE CARD LAYER, and it is deliberately
   small: two hero keys, two loadouts, one seat index and one seed. Both
   peers derive everything else. */
/* THE SEED IS NOT IN THE SHARED STATE (H2). The host hands in its secret
   half: the spec carries the real seed only if seedH opens the commitment.
   The guest calls it without one and gets `seed: null` (it builds a BLIND
   match for the card catalog only; the host's referee deals the game). */
/* LEAN (`s.lean`): the shared seed is public (`s.seedH`), so both seats get
   it; `seedH` is instead `{seat, deckSeed}` — the caller's OWN deck seed —
   and the spec's `seeds` names that seat's shuffle and nothing else
   (`[own, null]`): the foe's deck is built from the table seed, a stranger's
   order its view masks (test/privateseed.test.js). The auditor at the
   reveal passes `{deckSeeds: [a, b]}` and gets both. A seed that does not
   open its commitment gives null. */
function matchSpec(s, seedH){
  if(stepOf(s) !== "ready") return null;
  if(s.lean) return leanSpec(s, seedH);
  let seed = null;
  if(seedH != null){
    if(SHA.seedCommit(seedH) !== s.seedC) return null;
    seed = SHA.seedOf(seedH, s.seedG);
  }
  return {heroes: s.heroes.slice(), boards: s.boards.map(copyBoard),
          first: s.first, seed, seedC: s.seedC, seedG: s.seedG, build: s.builds[0]};
}

/* The lean branch of matchSpec, on any object holding the lobby's public fields (the lobby itself, or a RECORD's rebuild). */
function leanSpec(s, seedH){
  const seed = SHA.seedOf(s.seedH, s.seedG);
  const own = seedH || {};
  const given = own.deckSeeds ? own.deckSeeds : [0, 1].map(i => i === own.seat ? own.deckSeed : null);
  const seeds = [null, null];
  for(const i of [0, 1]){
    if(given[i] == null) continue;
    if(!deckOpens(s, i, given[i])) return null;
    seeds[i] = deckSeedOf(given[i], seed);
  }
  return {heroes: s.heroes.slice(), boards: s.boards.map(copyBoard),
          first: s.first, seed, seeds, seedC: s.seedC, seedG: s.seedG, seedH: s.seedH, deckCs: s.deckCs.slice(),
          rules: HS.readRules(s.rules), build: s.builds[0]};
}

/* ---- THE RECORD (M13 S5, SERVER-LEAN.md "What the server does") ------
   What each phone submits once a lean game has ended and both decks are
   open: the COMMITMENTS (seedC, deckCs) and their OPENINGS (seedH, seedG,
   both deck seeds) — the commitments are the anchor: recomputed from the
   openings they would let one record forge a whole consistent game (its
   own board, its own shuffle), so the server checks them against the copy
   it relayed (net.js `auditRecord`'s `commits`) — the heroes,
   boards and seating, the table's rules and both phones' public keys, the log as clock entries ([seat, action], [seat, action, seconds] or
   [seat, action, seconds, 1] when the clock played it) with each revealed card
   (`rv`) and session id dropped (the whole game ignores `rv`: it holds the
   cards), and ONE chain over the hashes both lean copies agreed at every
   commit (`chainStep`). Two honest phones send byte-equal records; the
   dispute replayer (net.js `auditRecord`) rebuilds the whole game from it
   and must reach the same chain — a FALSE REVEAL breaks it there.
   Measured (v7.85, self-play, 371-624 commits): 565-769 bytes gzipped
   for the log, ~1.1-1.2 KB for the whole record (SERVER-LEAN.md). */
/* 1 -> 2 at B3: the seconds, the clock's options and the keys; the chain covers the clock. A record of version 1 is refused in words. */
/* 2 -> 3 at B6a: the whole rule sheet (`rules`) in place of the clock's options. 3 -> 4 at B6c: four more keys in it. */
/* 4 -> 5 at v9.77: a board may hold `start`, which an older reader would drop and then call the seal broken. */
const RECORD_V = 5;
const chainStep = (chain, h) => SHA.sha256("dawnblade-chain|" + (chain || "") + "|" + (h || "")).slice(0, 32);
/* A(3), v7.94: `o.half` (a seat) asks for that seat's HALF record — its own deck seed (`o.deckSeed` when the lobby has not applied its
   reveal yet), the foe's left as the lobby holds it (null: the foe never opened it, or the link dropped mid-game). The server's `claim`. */
function leanRecord(s, log, o){
  const half = o && (o.half === 0 || o.half === 1) ? o.half : null;
  const deckRs = s && s.deckRs ? s.deckRs.map((x, i) => i === half && x == null && o.deckSeed != null ? String(o.deckSeed) : x) : null;
  if(!s || !s.lean || !HS.readRules(s.rules) || !deckRs || (half === null ? deckRs.some(x => x == null) : deckRs[half] == null)) return null;
  let chain = "", seq = 0;
  const out = [];
  for(const c of (log || [])){
    if(!c || c.seq !== seq + 1) return null;
    seq = c.seq; chain = chainStep(chain, c.h);
    const {rv, ...a} = c.action || {};
    out.push(c.d ? [c.seat, a, c.s || 0, 1] : c.s ? [c.seat, a, c.s] : [c.seat, a]);
  }
  return {rec: RECORD_V, match: (o && o.match) || null, build: s.builds[0], heroes: s.heroes.slice(),
          boards: s.boards.map(copyBoard), first: s.first,
          seedC: s.seedC, seedG: s.seedG, deckCs: s.deckCs.slice(), seedH: s.seedH, deckRs, rules: HS.readRules(s.rules), pks: s.pks.slice(), log: out, chain,
          /* a half also shows what only this phone holds: the other's newest signed head, and where their two clocks disagreed (net.js `proof`) */
          ...(half !== null && o.proof ? {proof: o.proof} : {}),
          /* S5b: the game's end as this phone's own copy has it (common knowledge, so two honest phones still write the same bytes); the
             server takes it only when both records are equal and no spot check is drawn, else it replays (server/referee.js opRecord) */
          ...(o && o.over ? {end: {winner: o.over.winner, how: o.over.how, turns: Number.isInteger(o.turns) ? o.turns : 0}} : {})};
}
/* A record (untrusted: it may come from anyone) -> the auditor's spec, or null when it is malformed. */
function recordSpec(r){
  const str = v => typeof v === "string" && v.length > 0 && v.length <= 128;
  if(!r || r.rec !== RECORD_V || !Array.isArray(r.heroes) || r.heroes.length !== 2 || !r.heroes.every(str)) return null;
  if(!Array.isArray(r.boards) || r.boards.length !== 2 || !Array.isArray(r.deckRs) || r.deckRs.length !== 2) return null;
  if(!(r.first === 0 || r.first === 1) || !str(r.seedH) || !str(r.seedG) || !str(r.seedC) || !r.deckRs.every(str) || !Array.isArray(r.log)) return null;
  if(!Array.isArray(r.deckCs) || r.deckCs.length !== 2 || !r.deckCs.every(str) || SHA.seedCommit(r.seedH) !== r.seedC) return null;
  const rules = HS.readRules(r.rules);
  if(!rules || JSON.stringify(rules) !== JSON.stringify(r.rules) || !Array.isArray(r.pks) || r.pks.length !== 2 || !r.pks.every(k => k === null || (typeof k === "string" && PK_RE.test(k)))) return null;
  let boards;
  try { boards = r.boards.map(b => normBoard(b)); } catch(e){ return null; }
  const s = {lean: true, heroes: r.heroes, boards, first: r.first, seedH: r.seedH, seedG: r.seedG,
             seedC: r.seedC, deckCs: r.deckCs.slice(), rules, builds: [r.build || null]};
  return leanSpec(s, {deckSeeds: r.deckRs});
}


/* Messages, built here so the two phones cannot spell them differently.
   Each carries `v` so a version skew is refused rather than misread.

   `sideboard`, NOT `board`. Everywhere else in this project `board` is
   the ARENA — the zone auras, items and allies sit in — and an export
   called `board` beside `sd.board` is the same-name-different-meaning
   trap test/sync.test.js pins. It caught this one on the first run,
   exactly as it caught `mySeat` and `tapTwice`'s `act`. The message type
   string stays "board" because that is what it is on the wire. */
/* `lean`: this seat plays the lean protocol (its lobby is `newLobby({lean: true})`); a mismatch faults the table */
/* `rules`: the host's word on this table (lean only, engine/house.js); none said is a table without a clock, Standard in everything else */
const hello = (seat, build, lean, rules) => ({t: MSG.HELLO, v: LOBBY_V, seat, build, ...(lean ? {lean: true} : {}), ...(lean && seat === 0 ? {rules: rules || HS.QUIET} : {})});

/* WHAT "THE SAME BUILD" MEANS AT A TABLE (v4.69) — the release AND the card
   data, in one spelling both handshakes are handed. `DATA_VER` alone keys the
   card cache and says nothing about the rules the cards run inside. */
const buildId = (appVer, dataVer) => "v" + appVer + " · " + dataVer;
const hero  = (seat, key)   => ({t: MSG.HERO,  v: LOBBY_V, seat, key});
/* The host's half: keep `seedH` on the phone, send `msg`. */
/* `seat`: 0 (the host) by default, JUDGE at a judged table. */
function seedCommitMsg(rand, seat){ const seedH = SHA.nonce(rand); return {seedH, msg: {t: MSG.SEEDC, v: LOBBY_V, seat: seat == null ? 0 : seat, c: SHA.seedCommit(seedH)}}; }
/* `seat`: 1 (the guest) by default; at a judged table each player answers. */
const seedAnswer = (rand, seat) => ({t: MSG.SEEDG, v: LOBBY_V, seat: seat == null ? 1 : seat, g: SHA.nonce(rand)});
/* LEAN: the committer's reveal, once the answer is in. */
const seedReveal = (seedH, seat) => ({t: MSG.SEEDR, v: LOBBY_V, seat: seat == null ? 0 : seat, h: seedH});
/* LEAN: a seat's own deck seed. Keep `deckSeed` on the phone (until S4's
   reveal), send `msg`. `board` is the seat's normalised board as the lobby
   holds it (`s.boards[seat]`). */
const deckReveal = (seat, deckSeed) => ({t: MSG.DECKR, v: LOBBY_V, seat, deckSeed});
/* `pk`: the public half of this phone's key for the game (engine/heads.js `mint`), or none */
function deckCommitMsg(rand, seat, board, pk){ const deckSeed = SHA.nonce(rand); return {deckSeed, msg: {t: MSG.DECKC, v: LOBBY_V, seat, c: deckCommit(seat, deckSeed, board), ...(pk ? {pk} : {})}}; }
/* What a throw seal commits to: the round and seat ride inside, so a seal
   from one round or seat cannot be opened as another's. */
const throwValue = (round, seat, pick) => "throw|" + round + "|" + seat + "|" + pick;
/* A sealed throw: send `seal` now and keep `open` until both seats have
   sealed (`canOpen`). `rand` is for drills; the page uses crypto. */
/* B2: what the two phones of a dealt game say to each other on a new line (room.js `hold`): made from the lobby's opened secrets, which only these
   two have seen, and one for each chair, so neither can be said back by a stranger. `newToken`: a phone's own name at the rendezvous */
function lineKeys(s, seat){ const k = i => SHA.sha256("dawnblade-line|" + i + "|" + s.seedH + "|" + s.seedG + "|" + s.deckCs.join("|")); return {mine: k(seat), theirs: k(1 - seat)}; }
/* the same before the deal, at a table that drafts: a draft takes minutes, and a phone call must not cost it (B7b) */
function draftKeys(s, seat){ const k = i => SHA.sha256("dawnblade-line|draft|" + i + "|" + s.salt.join("|")); return {mine: k(seat), theirs: k(1 - seat)}; }
const draftWord = m => ({...m, v: LOBBY_V});
const newToken = () => SHA.nonce().slice(0, 24);
function throwSeal(seat, round, pick, rand){
  const k = SHA.makeCommit(throwValue(round, seat, pick), rand);
  return {seal: {t: MSG.THROW, v: LOBBY_V, seat, round, c: k.c},
          open: {t: MSG.OPEN,  v: LOBBY_V, seat, round, pick, nonce: k.nonce}};
}
/* May `seat` open now? Both seals in, its own throw not yet shown. */
const canOpen = (s, seat) => !!s && stepOf(s) === "throw" && s.seals[0] != null && s.seals[1] != null && s.throws[seat] == null;
const seating = (seat, choice)   => ({t: MSG.SEAT,  v: LOBBY_V, seat, choice});
/* A sealed sideboard: send `seal` now, keep `open` until both seats have
   sealed (`canOpenBoard`). `board` = the normalised board, for `deckCommitMsg`. */
function sideboard(seat, gearIdx, cuts, rand, start){
  const board = normBoard({gearIdx, cuts, start});
  const k = SHA.makeCommit(boardValue(seat, board), rand);
  return {board, seal: {t: MSG.BOARDC, v: LOBBY_V, seat, c: k.c},
          open: {t: MSG.BOARD, v: LOBBY_V, seat, ...copyBoard(board), nonce: k.nonce}};
}
const canOpenBoard = (s, seat) => !!s && stepOf(s) === "board" && s.boardCs[0] != null && s.boardCs[1] != null && s.boards[seat] == null;

/* Has this seat already committed at the current step? The UI asks so it
   can show "waiting on them" rather than offering a button whose message
   its own reducer would refuse. */
function waitingOn(s){
  switch(stepOf(s)){
    case "hero":  return [s.heroes[0] == null ? 0 : null, s.heroes[1] == null ? 1 : null].filter(x => x != null);
    case "throw": return [s.seals[0] == null ? 0 : null, s.seals[1] == null ? 1 : null].filter(x => x != null);
    case "draft": return DR.waitingOn(s.draft);
    case "seat":  return s.winner == null ? [] : [s.winner];
    case "board": {
      const unsealed = [0, 1].filter(i => s.boardCs[i] == null);
      return unsealed.length ? unsealed : [0, 1].filter(i => s.boards[i] == null);
    }
    case "seed": {
      const who = s.lean ? [0, 1].filter(i => s.deckCs[i] == null) : [];
      if(who.length) return who;
      if(s.lean && s.seedC != null && s.seedG != null) return [s.judge ? JUDGE : 0];   /* the reveal */
      return s.judge ? (s.seedC == null ? [JUDGE] : [0, 1].filter(i => s.seedGs[i] == null))
                     : [s.seedC == null ? 0 : 1];
    }
    default: return [];
  }
}

return {LOBBY_V, JUDGE, MSG, STEPS, newLobby, stepOf, reduce, matchSpec,
        waitingOn, hello, buildId, hero, throwSeal, throwValue, canOpen, seating, sideboard, canOpenBoard,
        seedCommitMsg, seedAnswer, seedReveal, deckCommitMsg, deckCommit, deckReveal, lineKeys, draftKeys, draftWord, newToken, deckSeedOf, deckOpens, boardKey,
        RECORD_V, leanRecord, recordSpec, chainStep, RANKED_RULES, RANKED_DRAFT, ranksTo, clockOf: HS.clockOf, PK_RE};
});
