// Revision scheduling and stats. Pure functions, no DOM, so they can be unit-tested in Node.
// Dates are "YYYY-MM-DD" strings in the user's local time zone.
(function (root) {
  // Days until the next revision after each correct answer. Get it right 5 times in a row = mastered.
  const INTERVALS = [1, 3, 7, 21, 60];
  const TYPES = ["Concept unclear", "Formula forgot", "Calculation", "Misread question", "Time pressure"];
  const SUBJECTS = ["Physics", "Chemistry", "Maths"];

  function addDays(iso, n) {
    const d = new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function today(now = new Date()) {
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function newMistake(fields, on) {
    return {
      id: fields.id || Math.random().toString(36).slice(2) + Date.now().toString(36),
      subject: fields.subject, chapter: fields.chapter.trim(), source: (fields.source || "").trim(),
      type: fields.type, note: (fields.note || "").trim(),
      created: on, stage: 0, due: addDays(on, INTERVALS[0]), mastered: null, reviews: [],
    };
  }

  // correct=true moves it one step further out; wrong sends it back to tomorrow.
  function review(m, correct, on) {
    const reviews = m.reviews.concat({ on, correct });
    if (!correct) return { ...m, stage: 0, due: addDays(on, INTERVALS[0]), mastered: null, reviews };
    const stage = m.stage + 1;
    if (stage >= INTERVALS.length) return { ...m, stage, due: null, mastered: on, reviews };
    return { ...m, stage, due: addDays(on, INTERVALS[stage]), reviews };
  }

  function dueList(ms, on) {
    return ms.filter((m) => m.due && m.due <= on).sort((a, b) => a.due.localeCompare(b.due));
  }

  function countBy(ms, key) {
    const out = {};
    for (const m of ms) out[m[key]] = (out[m[key]] || 0) + 1;
    return Object.entries(out).sort((a, b) => b[1] - a[1]);
  }

  function stats(ms, on) {
    const open = ms.filter((m) => !m.mastered);
    const reviews = ms.flatMap((m) => m.reviews);
    return {
      total: ms.length,
      mastered: ms.length - open.length,
      due: dueList(ms, on).length,
      recallRate: reviews.length ? reviews.filter((r) => r.correct).length / reviews.length : null,
      byType: countBy(ms, "type"),
      bySubject: countBy(ms, "subject"),
      // Weakest chapters = most mistakes not yet mastered.
      weakChapters: countBy(open.map((m) => ({ ch: m.subject + " · " + m.chapter })), "ch").slice(0, 5),
    };
  }

  // Imported backups are untrusted: keep only well-formed records.
  function validate(data) {
    if (!Array.isArray(data)) throw new Error("Backup file must contain a list of mistakes.");
    const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
    return data.filter((m) =>
      m && typeof m.id === "string" && SUBJECTS.includes(m.subject) && typeof m.chapter === "string" &&
      TYPES.includes(m.type) && isDate(m.created) && Number.isInteger(m.stage) &&
      (m.due === null || isDate(m.due)) && Array.isArray(m.reviews)
    );
  }

  const SRS = { INTERVALS, TYPES, SUBJECTS, addDays, today, newMistake, review, dueList, stats, validate };
  if (typeof module !== "undefined") module.exports = SRS;
  else root.SRS = SRS;
})(this);
