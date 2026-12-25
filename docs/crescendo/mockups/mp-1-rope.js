/* mp-1-rope.html's four states, drawn over the snapshot (a mock: nothing here ships) */
(function(){
  var v = new URLSearchParams(location.search).get("v") || "you";
  var S = {you: {side: "you", left: .52, n: 8, me: "11m", opp: "9m"}, foe: {side: "opp", left: .7, n: 11, me: "11m", opp: "9m"},
    last: {side: "you", left: .2, n: 3, me: "0:42", opp: "3m", hot: 1, strike: 1}, away: {side: "opp", left: 0, n: 0, me: "11m", opp: "8m", away: 1}}[v];
  var q = function(s){ return document.querySelector(s); }, el = function(c, h){ var e = document.createElement("div"); e.className = c; e.innerHTML = h || ""; return e; };
  [["you", S.me], ["opp", S.opp]].forEach(function(x){ var e = el("mpclk" + (x[0] === S.side && !S.away ? " run" : "") + (S.hot && x[0] === "you" ? " hot" : ""), x[1]); q('[data-b="bout-' + x[0] + '"] .life').appendChild(e); });
  if(!S.away){ var r = el("rope " + S.side, '<i class="cord"></i><i class="ash"></i><i class="head"><b></b><b></b><b></b></i>'); r.style.setProperty("--left", S.left);
    r.setAttribute("data-b", "rope"); q(S.side === "you" ? '[data-b="you-half"]' : '[data-b="opp-half"]').appendChild(r); }
  var band = q('[data-b="pband"]');
  if(S.side === "you" && band) band.insertAdjacentHTML("beforeend", '<em class="mpn' + (S.n < 6 ? " hot" : "") + '">' + S.n + "</em>" + (S.strike ? '<em class="mps" aria-label="One candle spent"><i class="x"></i><i></i></em>' : ""));
  if(S.side === "opp"){ if(band) band.style.display = "none"; document.body.setAttribute("data-foe", "1"); q(".hub .primary .chlab").innerHTML = "Waiting<small class=\"chsub\">Viserai decides</small>"; if(!S.away) q('[data-b="opp-half"]').appendChild(el("mpfoe", "Viserai decides<em class=\"mpn\">" + S.n + "</em>")); }
  if(S.away) q(".stage").appendChild(el("mpaway", '<div class="card"><span class="k">The other phone has gone quiet</span><h2>The judge is on the way</h2><p>If they are not back in time, you win this game. Nothing you do is needed.</p><div class="big">1:24</div><button class="mpbtn">Leave the table</button></div>'));
})();
