const KEY = "mistake-log-v1";
let mistakes = load();

function load() {
  try { return SRS.validate(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { return []; }
}
const own = () => mistakes.filter((m) => !m.example);  // the example is only there to try the app: never saved, never in a backup
function save() { localStorage.setItem(KEY, JSON.stringify(own())); render(); }
const $ = (id) => document.getElementById(id);
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  Object.assign(e, attrs);
  e.append(...kids);
  return e;
}

for (const s of SRS.SUBJECTS) $("subject").append(el("option", { value: s, textContent: s }));
for (const t of SRS.TYPES) $("type").append(el("option", { value: t, textContent: t }));

document.querySelectorAll("nav button").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll("nav button").forEach((x) => x.setAttribute("aria-selected", x === b));
    document.querySelectorAll("main > section").forEach((s) => (s.hidden = s.id !== b.dataset.tab));
  })
);

$("addForm").addEventListener("submit", (e) => {
  e.preventDefault();
  mistakes.push(SRS.newMistake({
    subject: $("subject").value, type: $("type").value, chapter: $("chapter").value,
    source: $("source").value, note: $("note").value,
  }, SRS.today()));
  save();
  ["source", "note"].forEach((id) => ($(id).value = ""));
  $("addMsg").textContent = "Saved. It will come back for revision tomorrow.";
});

function answer(id, correct) {
  mistakes = mistakes.map((m) => (m.id === id ? SRS.review(m, correct, SRS.today()) : m));
  save();
}

function renderReview() {
  const due = SRS.dueList(mistakes, SRS.today());
  $("dueCount").textContent = due.length;
  const list = $("reviewList");
  list.replaceChildren();
  if (!due.length) {
    list.append(el("p", { textContent: mistakes.length
      ? "Nothing to revise today. Log new mistakes as you practise."
      : "No mistakes logged yet. After your next practice session, log every question you got wrong." }));
    if (!mistakes.length) list.append(el("button", { className: "btn", type: "button", textContent: "Try it with an example", onclick: () => {
      mistakes = [{ example: true, ...SRS.newMistake({ subject: "Physics", type: SRS.TYPES[0], chapter: "Rotational motion (example)", source: "HC Verma Ch 10, Q 23", note: "Check the sign of the torque before writing the equation" }, SRS.addDays(SRS.today(), -1)) }];
      render();
    } }));
    return;
  }
  list.append(el("p", { className: "meta", textContent: "Re-attempt each question without looking at the solution, then be honest:" }));
  for (const m of due) {
    list.append(el("div", { className: "card" },
      el("b", { textContent: `${m.subject} · ${m.chapter}` }),
      el("div", { className: "meta", textContent: `${m.type} · logged ${m.created} · revision ${m.stage + 1} of ${SRS.INTERVALS.length}` }),
      m.source ? el("div", { textContent: "Question: " + m.source }) : "",
      m.note ? el("div", { textContent: "Your note: " + m.note }) : "",
      el("button", { className: "btn ok", type: "button", textContent: "Got it right", onclick: () => answer(m.id, true) }),
      " ",
      el("button", { className: "btn bad", type: "button", textContent: "Still wrong", onclick: () => answer(m.id, false) }),
    ));
  }
}

function bars(title, rows) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return el("div", {}, el("h3", { textContent: title }),
    ...(rows.length ? rows.map(([k, v]) => el("div", { className: "bar" },
      el("span", { textContent: k }), el("i", { style: `width:${(v / max) * 45}%` }), el("span", { textContent: v })))
      : [el("p", { className: "meta", textContent: "Nothing yet." })]));
}

function renderInsights() {
  const s = SRS.stats(mistakes, SRS.today());
  const tile = (n, label) => el("div", { className: "tile" }, el("b", { textContent: n }), label);
  $("insightBody").replaceChildren(
    el("div", { className: "tiles" },
      tile(s.total, "logged"), tile(s.mastered, "mastered"), tile(s.due, "due today"),
      tile(s.recallRate === null ? "–" : Math.round(s.recallRate * 100) + "%", "right on revision")),
    bars("Chapters with the most open mistakes", s.weakChapters),
    bars("Why you lose marks", s.byType),
    bars("By subject", s.bySubject),
  );
  $("chapters").replaceChildren(...[...new Set(mistakes.map((m) => m.chapter))].map((c) => el("option", { value: c })));
}

function render() { renderReview(); renderInsights(); }

$("exportBtn").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(own(), null, 1)], { type: "application/json" }));
  el("a", { href: url, download: `mistake-log-${SRS.today()}.json` }).click();
  URL.revokeObjectURL(url);
});

$("importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    const good = SRS.validate(raw);
    if (!confirm(`Replace your current ${own().length} mistakes with ${good.length} from this backup?`)) return;
    mistakes = good;
    save();
    $("backupMsg").textContent = `Restored ${good.length} mistakes` + (good.length < raw.length ? ` (skipped ${raw.length - good.length} damaged entries).` : ".");
  } catch (err) {
    $("backupMsg").textContent = "Could not read that file: " + err.message;
  } finally { e.target.value = ""; }
});

$("inapp").hidden = !/Instagram/.test(navigator.userAgent);
render();
// Another tab saved something: take it over, or the next save here would undo it.
addEventListener("storage", (e) => { if (e.key === KEY) { mistakes = load(); render(); } });
// A tab left open since yesterday shows today's revisions when you come back to it.
document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
