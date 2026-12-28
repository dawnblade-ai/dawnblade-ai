/* ============================================================
   engine/heads.js — DawnHeads: SIGNED HEADS (docs/MULTIPLAYER.md 2.7, step B3).

   Each phone makes a key for ONE game. Its public half crosses in the lobby beside the deck commitment (lobby.js `deckc`,
   `s.pks`); its private half stays on this phone, in the game's own slot (ui/friend.js), and goes with it. After every move
   each phone signs the HEAD of the game, and the other keeps only the newest one:

       {n: the move's number, c: the chain of agreed hashes up to it, on: the seat the game waits on (null: over),
        k: per seat [match seconds left | null, seconds used, candles, defaults]}

   The chain covers everything before it, so one signature is its owner's word for the whole game up to there: a phone that
   comes back cannot be told a move it never made, nor take back one it did (net.js `createLeanSession`), and a server can
   read where a game stood without playing it (engine/court.js).

       mint(env?)            -> Promise {pk, jwk} | null where the page has no WebCrypto (the game plays on, unsigned)
       signer(jwk) -> async text -> signature: a word before the deal (engine/parley.js), and what `of` signs with
       of(lobby, seat, key)  -> what net.js takes as `o.heads`, or null unless BOTH seats showed a key
       chainStep / text / stepText / tagOf / verify(pk, text, g)     the pure parts, for a judge that holds neither key (server/referee.js `opCall`)

   ECDSA over P-256, the one curve every browser here has. `pk` is the raw point and `g` the raw pair, both base64url.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(require("./sha256.js"), require("./lobby.js"), root);
  else root.DawnHeads = factory(root.DawnSHA, root.DawnLobby, root);
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function(SHA, L, root){

const web = env => { const c = (env && env.crypto) || root.crypto; return c && c.subtle && typeof btoa === "function" && typeof TextEncoder === "function" ? c.subtle : null; };
const ALG = {name: "ECDSA", namedCurve: "P-256"}, SIG = {name: "ECDSA", hash: "SHA-256"};
const b64 = b => btoa(String.fromCharCode.apply(null, new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => { const t = atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), u = new Uint8Array(t.length); for(let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
const bytes = s => new TextEncoder().encode(s);

async function mint(env){
  const S = web(env);
  if(!S) return null;
  try {
    const k = await S.generateKey(ALG, true, ["sign", "verify"]), j = await S.exportKey("jwk", k.privateKey);
    return {pk: b64(await S.exportKey("raw", k.publicKey)), jwk: {kty: j.kty, crv: j.crv, d: j.d, x: j.x, y: j.y}};
  } catch(e){ return null; }
}
/* never throws: a key or a signature that is not one is simply not a signature */
async function verify(pk, text, g, env){
  try {
    const S = web(env), k = await S.importKey("raw", unb64(pk), ALG, false, ["verify"]);
    return await S.verify(SIG, k, unb64(g), bytes(text));
  } catch(e){ return false; }
}

/* the game a head belongs to: both keys, both decks and the seed, so no head fits another game */
const tagOf = s => SHA.sha256("dawnblade-heads|" + s.seedC + "|" + s.deckCs.join("|") + "|" + s.pks.join("|")).slice(0, 32);
const text = (tag, h) => "dawnblade-head|" + tag + "|" + JSON.stringify([h.n, h.c, h.on, h.k]);

/* a move its owner has made and the other phone has not taken: signed against the head it stands on (B4, engine/court.js) */
const stepText = (tag, h, x) => "dawnblade-step|" + tag + "|" + JSON.stringify([h.n, h.c, x.id, x.s || 0, x.d ? 1 : 0, SHA.sha256(JSON.stringify(x.action))]);

function signer(jwk, env){
  let mine = null;
  return async t => { const S = web(env); mine = mine || S.importKey("jwk", jwk, ALG, false, ["sign"]); return b64(await S.sign(SIG, await mine, bytes(t))); };
}
function of(lob, seat, key, env){
  if(!key || !lob || !Array.isArray(lob.pks) || !lob.pks[0] || !lob.pks[1] || lob.pks[seat] !== key.pk || !web(env)) return null;
  const tag = tagOf(lob);
  return {
    chain: L.chainStep, text: h => text(tag, h), stepText: (h, x) => stepText(tag, h, x),
    sign: signer(key.jwk, env),
    verify: (t, g) => verify(lob.pks[1 - seat], t, g, env),       /* did the OTHER phone sign this? */
    own: (t, g) => verify(lob.pks[seat], t, g, env)               /* did this phone, before it forgot? */
  };
}
return {mint, signer, of, verify, text, stepText, tagOf, chainStep: L.chainStep};
});
