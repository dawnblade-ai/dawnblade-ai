/* S6 (v8.68): tools/site.js copies exactly what the page loads, so the game can be hosted anywhere as a small static site. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), os = require("os"), path = require("path");
const site = require("../tools/site.js");
const weight = require("../tools/weight.js");

const ROOT = path.resolve(__dirname, "..");
function built() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dawnsite-"));
  const out = path.join(dir, "site");
  return { out, r: site.build(out) };
}
test("the site holds every <script src> / <link href> play.html names, and the files they pull in", () => {
  const { out, r } = built();
  const m = weight.measure("play.html");
  m.files.concat(m.later.files).forEach(f => assert.ok(fs.existsSync(path.join(out, f.file)), f.file + " is not in the site"));
  ["play.html", "sw.js", ".nojekyll", "index.html"].forEach(f => assert.ok(fs.existsSync(path.join(out, f)), f + " is not in the site"));
  assert.equal(r.count, r.files.length);
});
test("the site carries no tests, tools, docs, server code or markdown", () => {
  const { r } = built();
  const bad = r.files.filter(f => /^(test|tools|docs|server|\.github)\//.test(f) || /\.md$/.test(f) || f === "package.json");
  assert.deepEqual(bad, []);
});
test("every copied file is byte-for-byte the repo's (only index.html is generated)", () => {
  const { out, r } = built();
  r.files.filter(f => f !== "index.html").forEach(f =>
    assert.ok(fs.readFileSync(path.join(out, f)).equals(fs.readFileSync(path.join(ROOT, f))), f + " differs"));
  assert.equal(fs.readFileSync(path.join(out, "index.html"), "utf8"), site.INDEX);
  assert.ok(/location\.replace\("play\.html"\+location\.search\+location\.hash\)/.test(site.INDEX), "the redirect keeps query and hash");
});
test("the AI worker's engine list is inside the site", () => {
  const { out } = built();
  const src = fs.readFileSync(path.join(ROOT, "ui/worker/ai.js"), "utf8");
  const list = (src.match(/var ENGINE = \[([\s\S]*?)\];/) || [])[1] || "";
  const paths = [...list.matchAll(/"([^"]+)"/g)].map(x => path.posix.normalize(path.posix.join("min/ui/worker", x[1].replace("../../data/", "../../../data/"))));
  assert.ok(paths.length > 10, "found the worker's list");
  paths.forEach(p => assert.ok(fs.existsSync(path.join(out, p)), p + " is not in the site"));
});
test("a non-empty target is refused (it never overwrites)", () => {
  const { out } = built();
  assert.throws(() => site.build(out), /not empty/);
});
test("sabotage: a file play.html names that the plan leaves out fails the first drill", () => {
  const { out } = built();
  fs.unlinkSync(path.join(out, "min/ui/table.css"));
  const m = weight.measure("play.html");
  assert.ok(m.files.some(f => f.file === "min/ui/table.css" && !fs.existsSync(path.join(out, f.file))), "the check would see the gap");
});
