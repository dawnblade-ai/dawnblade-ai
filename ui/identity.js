/* ============================================================
   ui/identity.js — DawnUIIdentity: who this player is, kept on this phone (Alpha M7b, docs/ALPHA.md §3, SERVER-LEAN.md "Identity").

     SECRET ID    made on a raw first visit (128 bits from engine/sha256.js's `nonce`, i.e. crypto.getRandomValues) and kept under KEY.
                  It is NEVER shown, and nothing in this file sends it anywhere. RULING (user, 2026-12-03): it is sent ONLY with a ranked
                  result, ONLY to the server, which stores a hash — that wiring is M14 (ALPHA-TIMELINE); until then ranked play keeps the
                  server's own anonymous sign-in + recovery code (engine/servertable.js), and this id is local.
     PUBLIC ID    `publicId(secret)`: eight Crockford base-32 characters of SHA-256("dawnblade-public|" + secret), shown "XXXX-XXXX". One-way:
                  it can be shown and shared, and the secret cannot be read back from it.
     NAME         any text up to 24 characters (NAME_MAX), changed as often as the player likes; `cleanName` strips control and invisible
                  characters, folds runs of white space, trims and cuts at 24 code points. No policing of duplicates or words (the ruling).
                  The only guard is injection: a name is rendered as TEXT only (Preact escapes it; never innerHTML or a URL).
     BACKUP       ui/backup.js (DawnUIBackup): the one file that carries this identity and all a player builds alone.
   API: KEY · NAME_MAX · cleanName(s) · publicId(secret) · fmtId(id) · load(storage) -> rec|null · ensure(storage) -> rec (made if missing) ·
        save(rec, storage) · setName(storage, name) -> rec · welcome(storage) -> rec (the opening was seen) · cleanRec(raw) -> rec|null
   storage = a Storage (localStorage) or () => Storage; every read/write is in try/catch (private mode answers from memory).
   ============================================================ */
(function(root, factory){
  var api = factory(root);
  if(typeof module === "object" && module.exports) module.exports = api;
  root.DawnUIIdentity = api;
})(typeof self !== "undefined" ? self : this, function(root){

var KEY = "dawnblade.id", V = 1, NAME_MAX = 24;
var CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
var SECRET_RE = /^[0-9a-f]{32}$/;
var memory = null;   /* storage refused (private mode): this visit's identity lives here */

function sha(){ return root.DawnSHA || (typeof require === "function" ? require("../engine/sha256.js") : null); }
function st(storage){ try { var s = typeof storage === "function" ? storage() : storage; return s || (root.localStorage || null); } catch(e){ return null; } }

/* strip Cc (controls), Cf (format: zero-width, bidi overrides), Co/Cn (private/unassigned), line/paragraph separators and the
   blank "letters" (Hangul fillers, the braille blank) that render as nothing; one space between words; at most 24 code points */
var INVIS = /[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}ᅟᅠㅤﾠ⠀]/gu;
function cleanName(s){
  var t = String(s == null ? "" : s);
  try { t = t.normalize("NFC"); } catch(e){}
  t = t.replace(/\s+/g, " ").replace(INVIS, "").replace(/\s+/g, " ").trim();
  return Array.from(t).slice(0, NAME_MAX).join("").trim();
}

function publicId(secret){
  var hex = sha().sha256("dawnblade-public|" + secret), bits = "";
  for(var i = 0; i < 10; i++) bits += parseInt(hex[i], 16).toString(2).padStart(4, "0");
  var out = "";
  for(var j = 0; j < 40; j += 5) out += CROCK[parseInt(bits.slice(j, j + 5), 2)];
  return out;
}
function fmtId(id){ return id ? String(id).slice(0, 4) + "-" + String(id).slice(4) : ""; }

function cleanRec(raw){
  if(!raw || typeof raw !== "object" || raw.v !== V || !SECRET_RE.test(raw.secret)) return null;
  return {v: V, secret: raw.secret, name: cleanName(raw.name), created: typeof raw.created === "number" ? raw.created : Date.now(),
    welcomed: raw.welcomed === true, id: publicId(raw.secret)};
}
function load(storage){
  var s = st(storage), raw = null;
  try { raw = s ? JSON.parse(s.getItem(KEY)) : null; } catch(e){ raw = null; }
  return cleanRec(raw) || (memory ? cleanRec(memory) : null);
}
function save(rec, storage){
  var keep = {v: V, secret: rec.secret, name: cleanName(rec.name), created: rec.created, welcomed: !!rec.welcomed};
  memory = keep;
  var s = st(storage);
  try { if(s){ s.setItem(KEY, JSON.stringify(keep)); return true; } } catch(e){}
  return false;
}
function ensure(storage){
  var r = load(storage);
  if(r) return r;
  r = cleanRec({v: V, secret: sha().nonce(), name: "", created: Date.now(), welcomed: false});
  save(r, storage);
  return r;
}
function renameTo(storage, name){ var r = ensure(storage); r.name = cleanName(name); save(r, storage); return r; }
function welcome(storage){ var r = ensure(storage); r.welcomed = true; save(r, storage); return r; }

return {KEY: KEY, NAME_MAX: NAME_MAX, cleanName: cleanName, publicId: publicId, fmtId: fmtId, load: load, save: save, ensure: ensure,
  setName: renameTo, welcome: welcome, cleanRec: cleanRec};
});
