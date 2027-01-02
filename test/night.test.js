/* TABLE NIGHT IN A PLAYER'S OWN CALENDAR (v9.96): table-night.ics, the one file behind the hour on the door, the search page, the tournament's
   waiting room and the Pub's empty list (ui/pub.js `Hour`, `Night`). The file is written by hand and served as it stands, so this drill is what
   holds it to the page: the same day and hour as `window.PUB.night`, and the same New Zealand clock as engine/nz.js, in every year and through
   both changes of it. A phone that reads the file must ring at the moment the door names. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), NZ = require("../engine/nz.js"), PB = require("../engine/pub.js");
const ICS = fs.readFileSync(path.join(ROOT, "table-night.ics"), "utf8");
const W = {}; new Function("window", fs.readFileSync(path.join(ROOT, "data", "site.js"), "utf8"))(W);
const H = 3600000, D = 24 * H, DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const part = n => { const m = new RegExp("BEGIN:" + n + "\\r\\n([^]*?)\\r\\nEND:" + n).exec(ICS); assert.ok(m, "no " + n); return m[1]; };
const line = (txt, k) => { const m = new RegExp("^" + k + "(?:;[^:\\r\\n]*)?:(.*)$", "m").exec(txt); assert.ok(m, "no " + k); return m[1].trim(); };

test("the file is a calendar: CRLF everywhere, short lines, one event, every BEGIN closed", () => {
  assert.ok(!/[^\r]\n/.test(ICS) && ICS.endsWith("END:VCALENDAR\r\n"), "RFC 5545 3.1: lines end in CRLF");
  ICS.split("\r\n").forEach(l => assert.ok(Buffer.byteLength(l) <= 75, "a line over 75 octets: " + l));
  const open = []; ICS.split("\r\n").forEach(l => { if(/^BEGIN:/.test(l)) open.push(l.slice(6)); if(/^END:/.test(l)) assert.equal(open.pop(), l.slice(4)); });
  assert.equal(open.length, 0); assert.equal(ICS.match(/BEGIN:VEVENT/g).length, 1);
  const attr = fs.readFileSync(path.join(ROOT, ".gitattributes"), "utf8"); assert.ok(/^\*\.ics -text$/m.test(attr), "git may not touch its line ends");
  assert.equal(line(part("VEVENT"), "URL"), "https://dawnblade-ai.github.io/dawnblade-ai/");
});

test("it rings at the hour the page names, every week of three years, on the file's own rules for New Zealand", () => {
  const ev = part("VEVENT").replace(/BEGIN:VALARM[^]*END:VALARM/, ""), night = W.PUB.night;
  assert.ok(/^DTSTART;TZID=Pacific\/Auckland:/m.test(ev) && ICS.includes("TZID:Pacific/Auckland\r\n"), "the hour stands on New Zealand's clock");
  assert.equal(line(ev, "RRULE"), "FREQ=WEEKLY;BYDAY=" + DAYS[night.day]);
  const s = /^(\d{4})(\d\d)(\d\d)T(\d\d)0000$/.exec(line(ev, "DTSTART")); assert.ok(s, "a full hour"); assert.equal(+s[4], night.hour);
  assert.equal(new Date(Date.UTC(+s[1], +s[2] - 1, +s[3])).getUTCDay(), night.day, "the first evening is the day the rule names");
  assert.equal(line(ev, "DURATION"), "PT1H", "as long as the page says that it is now");
  /* the offset from the file's two rules alone: "nth Sunday of the month, at that local hour" */
  const rule = n => { const t = part(n), r = /^FREQ=YEARLY;BYMONTH=(\d+);BYDAY=(-?1)SU$/.exec(line(t, "RRULE")), z = k => { const m = /^([+-])(\d\d)00$/.exec(line(t, k)); return (m[1] === "-" ? -1 : 1) * +m[2]; };
    return {m: +r[1], nth: +r[2], h: +/T(\d\d)0000$/.exec(line(t, "DTSTART"))[1], from: z("TZOFFSETFROM"), to: z("TZOFFSETTO")}; };
  const on = rule("DAYLIGHT"), off = rule("STANDARD"), at = (r, y) => { let d = r.nth > 0 ? 1 : new Date(Date.UTC(y, r.m, 0)).getUTCDate(); while(new Date(Date.UTC(y, r.m - 1, d)).getUTCDay() !== 0) d += r.nth; return Date.UTC(y, r.m - 1, d, r.h) - r.from * H; };
  const offset = t => { const y = new Date(t).getUTCFullYear(); return t >= at(on, y) || t < at(off, y) ? on.to : off.to; };
  let n = 0;
  for(let w = 0; w < 156; w++){
    const wall = Date.UTC(+s[1], +s[2] - 1, +s[3] + 7 * w, +s[4]), t = [on.to, off.to].map(o => wall - o * H).find(t => offset(t) * H === wall - t);
    assert.equal(t, PB.nextNight(night, t - 3 * D).at, "week " + w + ": " + new Date(t).toISOString()); assert.equal(NZ.offset(t), offset(t)); n += t % D === 6 * H ? 1 : 0;
  }
  assert.ok(n > 60 && n < 130, "both clocks were asked (" + n + " of 156 in summer time)");
});

test("every place that names the hour leads to the file, and the file goes out with the game", () => {
  const pub = fs.readFileSync(path.join(ROOT, "ui", "pub.js"), "utf8"), name = /CAL = "([^"]+)"/.exec(pub)[1];
  assert.ok(fs.existsSync(path.join(ROOT, name)));
  ["flow.js", "cuphall.js"].forEach(f => assert.ok(/DawnUIPub\.Hour|PB\.Hour/.test(fs.readFileSync(path.join(ROOT, "ui", f), "utf8")), f));
});
