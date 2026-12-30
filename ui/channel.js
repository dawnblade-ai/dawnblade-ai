/* ============================================================
   ui/channel.js — DawnUIChannel: THE CHANNEL BUTTON (Alpha M4, docs/ALPHA.md §1; user rulings 2026-12-03/04).
   A press on a weighty button is a CHANNEL: hold it while a charge fills (a fill in the button's own colour, `.chan`), and it
   fires when the charge completes; let go early and nothing happens. The weight is the caller's (the table's model says it in
   ms: `primary.hold`). A plain tap never fires a channel; a keyboard press (Enter / Space: a click with no pointer behind it)
   fires at once, because a key is already a deliberate act.

   `root.DAWN_CHANNEL` scales every charge (default 1). A drive sets it to 0 (tools/ui-drive.js openPage) so its clicks act as
   they always did; the channel's own drive section sets it back to 1 and holds.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIChannel = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {};
const html = P.html, useRef = P.useRef, useEffect = P.useEffect, useState = P.useState;

/* the charge a hold needs, in ms, after the page's scale (a drive's 0 makes every channel a tap) */
function scaled(ms){
  const G = typeof globalThis !== "undefined" ? globalThis : root, v = root.DAWN_CHANNEL != null ? root.DAWN_CHANNEL : G.DAWN_CHANNEL;
  const k = v == null ? 1 : +v;
  return ms > 0 && k > 0 ? Math.round(ms * k) : 0;
}

/* THE FIRE CUE: a short haptic where the phone has one, and the audio module's tick when it is loaded */
function cue(){
  try { if(root.navigator && root.navigator.vibrate) root.navigator.vibrate(12); } catch(e){}
  try { const A = root.DawnUIAudio, au = A && (A.cue ? A : A.shared); if(au && au.cue) au.cue("select", {gain: .8}); } catch(e){}
}

/* THE RELEASE AFTER A FIRE (J42, v7.79): a charge fires while the finger is still down, and what it answers often closes the sheet
   under it; the finger's lift then makes a click wherever it lands (iOS aims it at the element now under the point) — a pay sheet's
   DON'T PAY opened the menu beneath it. The first pointer click (detail > 0) after a fire, if it comes within SWALLOW_MS of the lift, is that lift's: it is eaten in
   the capture phase, once. A keyboard click (detail 0) is never eaten. */
const SWALLOW_MS = 500;
let firedAt = 0, liftAt = 0;
function lift(){ if(firedAt && !liftAt) liftAt = Date.now(); }
function swallow(e){
  if(!firedAt || e.detail === 0) return;
  const now = Date.now(), ours = now - firedAt < 8000 && (!liftAt || now - liftAt < SWALLOW_MS);
  firedAt = liftAt = 0;
  if(ours){ e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); }
}
function armSwallow(){ firedAt = Date.now(); liftAt = 0; }
if(root.document && root.document.addEventListener){
  root.document.addEventListener("click", swallow, true);
  ["pointerup", "pointercancel"].forEach(n => root.document.addEventListener(n, lift, true));
}

/* <ChannelButton ms tone cls b label say sub disabled armKey onFire/> (`tone`: the color it wears, "go" or "careful", each with its own time (ui/tune.js `actMs`); `say`: its spoken name, else "Hold to <label>"; `sub`: J45's small second line, what comes next): `armKey` names what the button would do; when it changes mid-hold
   (the state moved under the finger) the charge is dropped, never fired at the new action */
function ChannelButton(p){
  const r = useRef({t: 0, id: null, el: null, fired: 0});
  const R = r.current;
  /* J59: a quick tap on a hold button answers "Hold" for a moment, so a first-time player learns the gesture (the tap still does nothing) */
  const [hint, setHint] = useState(false);
  useEffect(() => () => { if(R.ht) root.clearTimeout(R.ht); }, []);
  /* the clock of a timed game counts to the press (ui/rope.js `press`), and only for as long as this finger is down */
  const RP = () => root.DawnUIRope || {press: () => null, within: (d, f) => f()};
  const stop = () => { if(R.p){ R.p = null; RP().press(0); } if(R.t){ root.clearTimeout(R.t); R.t = 0; } R.id = null; if(R.el){ R.el.classList.remove("charging"); R.el.style.removeProperty("--ch-ms"); } };
  useEffect(() => stop, [p.armKey]);
  useEffect(() => stop, []);
  /* the player's own weight for this color (0 = a tap); `fixed` keeps the printed one: Concede, the shuffle */
  const T = root.DawnUITune, ms = scaled(T && !p.fixed ? T.actMs(p.ms || 0, p.tone) : p.ms || 0);
  const down = e => {
    if(p.disabled || !ms || (e.button != null && e.button > 0)) return;
    stop();
    R.el = e.currentTarget; R.id = e.pointerId;
    R.el.style.setProperty("--ch-ms", ms + "ms");
    /* restart the fill from empty (a class removed and added in one frame does not restart a CSS animation) */
    void R.el.offsetWidth; R.el.classList.add("charging");
    const fire = p.onFire; R.p = RP().press(ms);
    R.t = root.setTimeout(() => { R.t = 0; const el = R.el, d = R.p; stop(); R.fired = Date.now(); armSwallow(); if(el){ el.classList.add("fired"); root.setTimeout(() => el.classList.remove("fired"), 260); } cue(); RP().within(d, fire); }, ms);
  };
  const up = e => { if(R.id != null && e.pointerId === R.id) stop(); };
  const click = e => {
    if(p.disabled) return;
    /* no channel at all (a scale of 0, a weightless button): the click is the act */
    if(!ms) return p.onFire();
    /* a keyboard activation has no pointer behind it (detail 0): it is deliberate, it fires */
    if(e.detail === 0 && Date.now() - R.fired > 400) return p.onFire();
    /* a pointer click that did not fire (a tap, not a hold): say how */
    if(e.detail > 0 && Date.now() - R.fired > 800){ setHint(true); if(R.ht) root.clearTimeout(R.ht); R.ht = root.setTimeout(() => { R.ht = 0; setHint(false); }, 1100); }
  };
  const word = typeof p.label === "string" ? p.label : "";
  const say = p.say ? p.say : ms && word ? "Hold to " + word : undefined;
  return html`<button class=${p.cls + (ms ? " chan" : "")} data-tap data-b=${p.b} data-hold=${ms || undefined} title=${say} aria-label=${say} disabled=${p.disabled} aria-disabled=${p.ariaDisabled}
    onPointerDown=${down} onPointerUp=${up} onPointerCancel=${up} onPointerLeave=${up} onClick=${click} onContextMenu=${e => e.preventDefault()}>
    <i class="chfill" aria-hidden="true"></i><span class=${"chlab" + (p.sub && !hint ? " two" : "")}>${hint ? "Hold" : p.label}${p.sub && !hint ? html`<small class="chsub">${p.sub}</small>` : null}</span></button>`;
}

return {ChannelButton, scaled, cue};
});
