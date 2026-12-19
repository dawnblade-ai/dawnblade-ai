#!/usr/bin/env node
/* ============================================================
   THE CR CENSUS (P3) — every numbered Comprehensive Rule, one verdict each.

   data/cr.js (tools/pin-cr.js) holds the whole book verbatim. This walks it
   and asks two questions of every numbered rule:

   1. IS IT RELEVANT to a Dawnblade game? A rule is NOT relevant only for a
      reason this file names, read from the rule's own number and text or from
      the pinned pool — never from memory:
        · a chapter-8 keyword (type, subtype, ability, label, effect, token)
          no pool card prints (a whole-word scan of the pool's names, types,
          traits, keyword arrays, type lines and rules text);
        · a chapter-9 card form no pool card has (`FORMS` below);
        · a rule about tournament rules, which sit outside a game;
        · a rule about more than two players (Dawnblade seats two);
        · Living Legend (9.4) is a format's legality, outside a game.
   2. FOR A RELEVANT RULE, WHO STANDS BEHIND IT? Citations come from
      tools/crindex.js (one scanner, never a second): its engine, trainer,
      drill and docs sites. The ledger is tools/approx.js's `cr` field.
        approx-ledger   tools/approx.js records it as an approximation
        guarded         cited in engine/trainer code AND in a drill
        cited-only      cited in code, no drill (crindex's UNGUARDED)
        drill-only      a drill cites it, no code comment does
        GAP             nothing in code, drills or the ledger cites it
                        (a docs mention is shown beside it, not counted)
      A rule borrows its PARENT rule's citation (4.4.3c ← "CR 4.4.3") and a
      parent borrows its subrules' (4.4.3 ← "CR 4.4.3c"), marked `via`; a
      section pointer ("CR 4.4") lends to no rule.

   A GAP IS A LEAD, NOT A FINDING (crindex.js's lesson): many are definitions
   the engine obeys without naming. P4 (chapters 4 + 7) and P5 (the rest) work
   the GAP list: a drill, a fix, or an honest approx.js entry for each.

     node tools/cr-census.js           # write CR-COVERAGE.md, print the summary
     node tools/cr-census.js --check   # exit 1 if CR-COVERAGE.md is stale
     node tools/cr-census.js --json    # the rows
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const cp = require("child_process");
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "CR-COVERAGE.md");

/* chapter-9 card forms, each with the pool test that makes it relevant */
const FORMS = {
  "9.1": {why: "a double-faced card (Transcend)", has: c => /\btranscend\b/i.test(corpusOf(c))},
  "9.2": {why: "a split-card (a name with \" // \")", has: c => / \/\/ /.test(c.name || "")},
  "9.3": {why: "the marked condition", has: c => /\bmark(ed)?\b/i.test(require("../engine/cards.js").plainText(c))},
};
/* the rule numbers the tutorial's TIPS table cites (docs/TUTORIAL.md §3), quoted verbatim below */
const TIPS = {
  pitch: ["1.14.3", "1.13.3a", "4.4.3c"],
  ap: ["4.3.2", "1.13.2", "1.13.2a"],
  equip: ["8.1.4", "8.1.4b"],
};

function corpusOf(c){
  return [c.name, c.type_text, require("../engine/cards.js").plainText(c)].concat(c.types || [], c.traits || [], c.card_keywords || [],
    c.ability_and_effect_keywords || [], c.granted_keywords || [], c.interacts_with_keywords || []).join(" \n ");
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function census(){
  const CR = require("../data/cr.js");
  const POOL = require("../data/pool.js").filter(c => c && c.name);
  const corpus = POOL.map(corpusOf).join(" \n ");
  /* A keyword's name as the pool would print it. "(1H)" is "1H"; "Pairs [with CARD]" is "Pairs"; "Arcane
     Barrier N" is "Arcane Barrier"; "Gets / Is" is either; "Deal (damage)" is the verb with its noun close
     after it ("deals 2 damage"), unless the noun is a rules word no card prints ("asset", "object",
     "numerical property"), when the verb alone stands. */
  const RULES_WORDS = /^(asset|object|numerical property|non-numerical property)$/;
  const inPool = name => name.split(/\s+\/\s+/).some(alt => {
    const pm = alt.match(/^(.*?)\s*\(([^)]*)\)$/);
    let head = (pm && pm[1] ? pm[1] : alt).replace(/^\((.*)\)$/, "$1").replace(/\s*\[[^\]]*\]/g, "").replace(/\s+[NX]$/, "").trim();
    if(!head) head = alt.replace(/[()]/g, "").trim();
    if(!head) return false;
    let re = "(^|[^A-Za-z0-9])" + esc(head) + (pm && pm[1] ? "[a-z]*" : "") + "($|[^A-Za-z0-9])";
    if(pm && pm[1] && !RULES_WORDS.test(pm[2].trim())) re += "[^.\\n]{0,60}" + esc(pm[2].trim().slice(0, 5));
    return new RegExp(re, "i").test(corpus);
  });
  const forms = {};
  for(const k of Object.keys(FORMS)) forms[k] = POOL.some(FORMS[k].has);

  /* citations, from the one scanner */
  const out = cp.execFileSync(process.execPath, [path.join(__dirname, "crindex.js"), "--json"], {cwd: ROOT, maxBuffer: 1 << 26});
  const cites = new Map();
  for(const r of JSON.parse(out).rules) cites.set(r.rule, r);
  const {APPROX} = require("./approx.js");
  const ledger = new Map();
  for(const [id, a] of Object.entries(APPROX)) for(const m of String(a.cr || "").matchAll(/\d+\.\d+\.\d+[a-z]?/g)){
    if(!ledger.has(m[0])) ledger.set(m[0], []);
    ledger.get(m[0]).push(id);
  }

  const rules = CR.rows.filter(r => !r.h);
  const byNum = new Map(rules.map(r => [r.r, r]));
  const parentOf = n => { const m = n.match(/^(\d+\.\d+\.\d+)[a-z]+$/); return m ? m[1] : null; };
  const childrenOf = n => rules.filter(r => parentOf(r.r) === n).map(r => r.r);
  /* the chapter-8 entry (n) a rule belongs to: itself or its parent */
  const entryOf = r => r.n != null ? r : (parentOf(r.r) && byNum.get(parentOf(r.r)) && byNum.get(parentOf(r.r)).n != null ? byNum.get(parentOf(r.r)) : null);

  function relevance(r){
    const sec = r.r.split(".").slice(0, 2).join(".");
    if(/^8\./.test(r.r)){
      const e = entryOf(r);
      if(e && e.n && !inPool(e.n)) return "keyword no pool card prints: " + e.n;
    }
    if(sec === "9.4") return "Living Legend: a format's legality, outside a game";
    if(FORMS[sec] && !forms[sec]) return "no pool card is " + FORMS[sec].why;
    if(/\btournament rules?\b/i.test(r.t) && !/\bmetatype/i.test(r.t)) return "a tournament rule, outside a game";
    if(/more than two players|multiplayer|teammate|\bteams?\b/i.test(r.t)) return "more than two players";
    return null;
  }
  function sitesFor(n){
    const c = cites.get(n), l = ledger.get(n);
    if(!c && !l) return null;
    return {code: c ? c.engine.length + c.trainer.length : 0, drill: c ? c.drill.length : 0, docs: c ? c.docs.length : 0,
      ledger: l || [], where: c ? c.engine.concat(c.trainer, c.drill).slice(0, 2) : []};
  }
  function verdictOf(s){
    if(!s) return "GAP";
    if(s.ledger.length) return "approx-ledger";
    if(s.code && s.drill) return "guarded";
    if(s.code) return "cited-only";
    if(s.drill) return "drill-only";
    return "GAP";
  }
  const RANK = {"approx-ledger": 4, guarded: 3, "cited-only": 2, "drill-only": 1, GAP: 0};

  const rows = rules.map(r => {
    const why = relevance(r);
    if(why) return {r: r.r, relevant: false, why, t: r.t};
    let s = sitesFor(r.r), v = verdictOf(s), via = null;
    if(v === "GAP"){
      const cand = [parentOf(r.r)].concat(childrenOf(r.r)).filter(Boolean);
      for(const n of cand){
        const vs = verdictOf(sitesFor(n));
        if(RANK[vs] > RANK[v]){ v = vs; via = n; s = sitesFor(n); }
      }
    }
    return {r: r.r, relevant: true, verdict: v, via, where: s ? s.where : [], ledger: s ? s.ledger : [],
      docs: !!(s && s.docs), t: r.t, n: r.n};
  });
  const heads = new Map(CR.rows.filter(r => r.h).map(r => [r.r, r.t]));
  const tips = {};
  for(const k of Object.keys(TIPS)) tips[k] = TIPS[k].map(n => ({r: n, t: (byNum.get(n) || {}).t || null}));
  return {rows, heads, tips, src: CR.src};
}

const VERDICTS = ["guarded", "approx-ledger", "cited-only", "drill-only", "GAP"];
const cell = s => s.replace(/\|/g, "\\|");

function render(c){
  const {rows, heads, tips} = c;
  const ch = r => r.r.split(".")[0];
  const L = [];
  L.push("# CR coverage — every Comprehensive Rule, one verdict", "",
    "*Generated by `node tools/cr-census.js` from `data/cr.js` (`node tools/pin-cr.js`, verbatim from " + c.src + "),",
    "`tools/crindex.js`'s citation scan and `tools/approx.js`'s ledger. Do not hand-edit — regenerate it.*", "",
    "A rule is **relevant** unless a named reason says otherwise (a keyword no pool card prints, a card form the pool lacks,",
    "tournament rules, more than two players, a format's legality). Each relevant rule gets ONE verdict:", "",
    "| verdict | meaning |", "|---|---|",
    "| guarded | cited in engine/trainer code **and** a drill |",
    "| approx-ledger | `tools/approx.js` records it as an approximation |",
    "| cited-only | cited in code, no drill |",
    "| drill-only | a drill cites it, no code comment does |",
    "| **GAP** | nothing in code, drills or the ledger cites it — **a lead, not a finding**: many are definitions the engine obeys without naming them |", "",
    "`via N`: the verdict is borrowed from the parent rule or a subrule N. The full verbatim text of every rule is in `data/cr.js`.", "");
  const chs = [...new Set(rows.map(ch))];
  L.push("## Summary", "", "| chapter | rules | not relevant | " + VERDICTS.join(" | ") + " |", "|---|" + "---|".repeat(VERDICTS.length + 2));
  const tot = {all: 0, nr: 0};
  for(const k of chs){
    const rs = rows.filter(r => ch(r) === k), rel = rs.filter(r => r.relevant);
    tot.all += rs.length; tot.nr += rs.length - rel.length;
    L.push("| " + k + " " + (heads.get(k) || "") + " | " + rs.length + " | " + (rs.length - rel.length) + " | " +
      VERDICTS.map(v => { const n = rel.filter(r => r.verdict === v).length; tot[v] = (tot[v] || 0) + n; return n; }).join(" | ") + " |");
  }
  L.push("| **all** | " + tot.all + " | " + tot.nr + " | " + VERDICTS.map(v => tot[v] || 0).join(" | ") + " |", "");

  L.push("## The tutorial's rules (docs/TUTORIAL.md §3, the TIPS table)", "",
    "Each verbatim from `data/cr.js`; T3 cites these numbers.", "", "| tip | rule | text |", "|---|---|---|");
  for(const k of Object.keys(tips)) for(const q of tips[k]) L.push("| `" + k + "` | " + q.r + " | " + cell(q.t || "(NOT IN THE PIN)") + " |");
  L.push("");

  for(const k of chs){
    const rs = rows.filter(r => ch(r) === k), rel = rs.filter(r => r.relevant);
    L.push("## Chapter " + k + " — " + (heads.get(k) || ""), "");
    for(const v of VERDICTS.filter(v => v !== "GAP")){
      const xs = rel.filter(r => r.verdict === v);
      if(xs.length) L.push("**" + v + " (" + xs.length + "):** " + xs.map(r => r.r + (r.via ? " (via " + r.via + ")" : "")).join(", "), "");
    }
    const gaps = rel.filter(r => r.verdict === "GAP");
    if(gaps.length){
      L.push("**GAP (" + gaps.length + "):**", "", "| rule | docs | text (first 160 characters) |", "|---|---|---|");
      for(const r of gaps){
        const t = (r.n ? r.n + ": " : "") + r.t;
        L.push("| " + r.r + " | " + (r.docs ? "yes" : "") + " | " + cell(t.length > 160 ? t.slice(0, 159) + "…" : t) + " |");
      }
      L.push("");
    }
    const nr = rs.filter(r => !r.relevant);
    if(nr.length){
      const by = new Map();
      for(const r of nr){ const key = r.why.replace(/: .*/, ""); if(!by.has(key)) by.set(key, []); by.get(key).push(r.r + (/: /.test(r.why) && !/^Living/.test(r.why) ? " " + r.why.replace(/^[^:]*: /, "") : "")); }
      L.push("**Not relevant (" + nr.length + "):**", "");
      for(const [key, xs] of by) L.push("- " + key + " — " + xs.join(", "));
      L.push("");
    }
  }
  return L.join("\n");
}

if(require.main === module){
  const c = census();
  if(process.argv.includes("--json")){ fs.writeSync(1, JSON.stringify(c.rows, null, 1) + "\n"); process.exit(0); }
  const md = render(c);
  if(process.argv.includes("--check")){
    const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
    if(old !== md){ console.log("CR-COVERAGE.md is stale — rerun node tools/cr-census.js"); process.exit(1); }
    console.log("CR-COVERAGE.md is current"); process.exit(0);
  }
  fs.writeFileSync(OUT, md);
  const rel = c.rows.filter(r => r.relevant);
  console.log("wrote CR-COVERAGE.md: " + c.rows.length + " rules, " + rel.length + " relevant — " +
    VERDICTS.map(v => v + " " + rel.filter(r => r.verdict === v).length).join(", "));
}
module.exports = {census, render, FORMS, TIPS};
