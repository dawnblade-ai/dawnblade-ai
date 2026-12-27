/* test/nz.test.js — the game's own clock is New Zealand's (engine/nz.js), held against the time-zone tables Node ships. */
const test = require("node:test");
const assert = require("node:assert/strict");
const NZ = require("../engine/nz.js");
const H = 3600000;
const F = new Intl.DateTimeFormat("en-GB", {timeZone: "Pacific/Auckland", hourCycle: "h23", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"});
const book = ms => { const o = {}; F.formatToParts(ms).forEach(p => { o[p.type] = p.value; }); return o; };
const two = n => String(n).padStart(2, "0"), DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

test("every hour of fifteen years reads as the tables say, the two nights the clocks move included", () => {
  let seen = {};
  for(let t = Date.UTC(2025, 0, 1, 0, 30); t < Date.UTC(2040, 0, 1); t += H){
    const p = NZ.clockAt(t), b = book(t);
    const mine = p.y + "-" + two(p.m + 1) + "-" + two(p.d) + " " + two(p.h) + ":" + two(p.min) + " " + DOW[p.dow];
    if(mine !== b.year + "-" + b.month + "-" + b.day + " " + b.hour + ":" + b.minute + " " + b.weekday) assert.fail(new Date(t).toISOString() + ": " + mine);
    if(NZ.day(t) !== mine.slice(0, 10)) assert.fail("day " + new Date(t).toISOString());
    seen[NZ.offset(t)] = 1;
  }
  assert.deepEqual(Object.keys(seen), ["12", "13"]);
});
test("the way back: a wall clock's hour is the moment it is shown, and midnight is the next one", () => {
  for(let t = Date.UTC(2025, 0, 1); t < Date.UTC(2030, 0, 1); t += 7 * H){
    const p = NZ.clockAt(t), a = NZ.at(p.y, p.m, p.d, p.h), q = NZ.clockAt(a);
    assert.deepEqual([q.y, q.m, q.d, q.h, q.min], [p.y, p.m, p.d, p.h, 0], new Date(t).toISOString());
    const m = NZ.midnight(t), z = NZ.clockAt(m);
    assert.ok(m > t && m - t <= 25 * H && z.h === 0 && z.min === 0 && NZ.day(m) !== NZ.day(t) && NZ.day(m - 1) === NZ.day(t), new Date(t).toISOString());
  }
  assert.equal(NZ.at(2026, 11, 31 + 2, 19), Date.UTC(2027, 0, 2, 6), "the days run over the year's end");
});
