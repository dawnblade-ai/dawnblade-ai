/* V6, THE MATCH-UP LOOK-BACK (2026-12-24): what the 300-shot census showed and no other drill holds. The live halves are tools/ui-drive.js
   (--only change: the hand count and the cue; --only play: the thinking chip). */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const css = f => fs.readFileSync(path.join(__dirname, "..", "ui", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rule = (s, sel) => { const i = s.indexOf("\n" + sel + "{"); assert.ok(i >= 0, "no rule " + sel); return s.slice(i + sel.length + 2, s.indexOf("}", i)); };

test("the foe's art behind the play starts under the card's own title bar (their name was printed behind their hand)", () => {
  /* the picture is the hero's card at 128% of the width, 1.397 tall; the title bar ends 12.5% down. The half is 60% of the space over the hand */
  const y = +/background-position:50% (\d+)%/.exec(rule(css("table.css"), ".duel .d.o"))[1] / 100;
  for(const [w, h] of [[375, 548], [390, 699], [393, 852], [430, 932]]){ const img = w * 1.28 * 1.397, box = (h - 56 - 158 - 68) * .6; assert.ok(y * (img - box) / img >= .125, `${w}x${h}: ${(y * (img - box) / img * 100).toFixed(1)}% of the card is above the box`); }
});
test("the verdict has its own ground: the hand behind it does not run through its words", () => {
  const r = rule(css("flow.css"), ".stage.fl .f7 .word::before"); assert.match(r, /z-index:-1/);
  const stops = [...r.matchAll(/rgba\(5,8,10,([\d.]+)\)(?: (\d+)px)?/g)].map(m => +m[1]); assert.ok(stops[stops.length - 1] >= .9, "the ground under the verdict is " + stops);
});
test("while they think, the button's own words step aside, and only then", () => {
  const t = css("table.css"); assert.ok(t.includes('html:not(:has(.an-scrim.live)):has(.think) .hub .btn.primary.dis .chlab{visibility:hidden}'), "a held-up card hides the chip, so the words must come back");
  assert.ok(t.includes('html:has(.an-scrim.live) [data-b="thinking"]{visibility:hidden}'));
  assert.ok(!/box-shadow|background/.test(rule(css("flow.css"), ".stage.fl .think")), "the chip is no second pill in the button");
});
test("a long name on the button takes two lines, never an ellipsis", () => {
  const s = css("shell.css"); assert.match(rule(s, ".btn.fit15 .chlab"), /white-space:normal/); const r = rule(s, ".btn.fit15"); assert.ok(parseInt(/line-height:(\d+)px/.exec(r)[1]) * 2 <= 44, "two lines fit the shortest button");
});
