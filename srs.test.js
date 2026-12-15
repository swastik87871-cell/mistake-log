const test = require("node:test");
const assert = require("node:assert");
const S = require("./srs.js");

const m0 = () => S.newMistake({ subject: "Physics", chapter: " Rotation ", type: "Concept unclear" }, "2026-12-15");

test("new mistake is due tomorrow", () => {
  const m = m0();
  assert.equal(m.due, "2026-12-16");
  assert.equal(m.chapter, "Rotation");
});

test("correct answers push the next revision out 1,3,7,21,60 days then master", () => {
  let m = m0(), on = "2026-12-16";
  const expected = ["2026-12-19", "2026-12-26", "2027-01-16", "2027-03-17"];
  for (const want of expected) { m = S.review(m, true, on); assert.equal(m.due, want); on = m.due; }
  m = S.review(m, true, on);
  assert.equal(m.due, null);
  assert.equal(m.mastered, "2027-03-17");
});

test("wrong answer resets to tomorrow", () => {
  let m = S.review(S.review(m0(), true, "2026-12-16"), false, "2026-12-19");
  assert.equal(m.stage, 0);
  assert.equal(m.due, "2026-12-20");
  assert.equal(m.reviews.length, 2);
});

test("addDays crosses month and leap-year boundaries", () => {
  assert.equal(S.addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(S.addDays("2026-12-31", 1), "2027-01-01");
});

test("due list and stats", () => {
  const a = m0(), b = { ...m0(), id: "b", subject: "Maths", chapter: "Limits", type: "Calculation", due: "2026-12-30" };
  const c = S.review(a, true, "2026-12-16");
  const st = S.stats([c, b, m0()], "2026-12-16");
  assert.equal(st.total, 3);
  assert.equal(st.due, 1);
  assert.equal(st.recallRate, 1);
  assert.deepEqual(st.weakChapters[0], ["Physics · Rotation", 2]);
});

test("validate drops malformed imported records", () => {
  const good = m0();
  const out = S.validate([good, { id: 1 }, null, { ...good, subject: "<img onerror=x>" }]);
  assert.deepEqual(out, [good]);
  assert.throws(() => S.validate({}));
});
