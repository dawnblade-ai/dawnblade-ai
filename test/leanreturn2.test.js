/* test/leanreturn2.test.js — the other half of test/leanreturn.test.js (its header), in a file of its own so the two run side by side */
const test = require("node:test");
const {haunted} = require("./helpers/leanreturn.js");
test("either phone, or both at once", () => haunted(["blaze", "viserai"], d => [[0], [1], [0, 1]][d % 3]));
test("only the link dies", () => haunted(["fai", "boltyn"], () => []));
test("a hosting phone that lost its last writes with the page is brought up to date by its friend", () => haunted(["iyslander", "bravo"], () => [0], 3));
