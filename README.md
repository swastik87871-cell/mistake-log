# Mistake Log: stop losing marks on the same questions twice

A free web app for JEE students. Log every question you get wrong, and it brings each one back for re-attempt after 1, 3, 7, 21 and 60 days until you get it right every time. It also shows which chapters and which *kinds* of mistakes cost you the most.

**Live:** https://swastik87871-cell.github.io/mistake-log/ · No sign-up, works on a phone, data stays on your device. Press "Try it with an example" to see how it works.

## Problem

Every JEE teacher says "maintain a mistake notebook". In practice (my own experience as a JEE student):

- The notebook gets written and never re-read. The questions that need revising are the ones you never look at again.
- There is no answer to "which chapter am I actually weak in?" or "am I losing marks to concepts or to silly calculation errors?" without counting pages by hand.
- Generic flashcard apps (Anki etc.) are built for facts, not for "re-solve HC Verma Ch 10 Q23 and check you don't flip the torque sign again".

## Approach

| Decision | Why |
|---|---|
| Plain HTML + JavaScript, no framework, no backend | Hosts free on GitHub Pages, loads instantly on cheap phones, nothing to maintain. |
| Data in the browser (`localStorage`) + JSON backup/restore | No accounts or server means no personal data to protect, and nothing that can go down. The trade-off is that clearing browser data wipes the log, so backup is a first-class feature. |
| Fixed revision ladder 1 → 3 → 7 → 21 → 60 days; a wrong answer resets to tomorrow | A simplified spaced-repetition schedule (the idea behind Anki/SM-2) that is easy to explain to students and to test. Five correct revisions in a row = mastered. |
| Mistake *type* is required (concept, formula, calculation, misread, time pressure) | This is what turns a list into a diagnosis: "60% of my mistakes are calculation errors" calls for a different fix than "Rotation is weak". |
| Scheduling and stats live in `srs.js` as pure functions | Logic is unit-tested in Node without a browser. `app.js` is only the UI. |
| Imported backups are validated, all text is rendered with `textContent` | A backup file is untrusted input: malformed records are dropped and nothing can inject HTML. |

```
index.html   page + styles
app.js       UI: forms, revision queue, charts, backup
srs.js       scheduling, stats, import validation (no DOM)
srs.test.js  unit tests
```

## Run it

Open `index.html` in any browser. That's it.

Tests (needs Node 18+):

```
node --test
```

## Result

Version 1 works end to end: logging, the daily revision queue, the weak-spot charts and backup/restore were tested in a headless browser, and the scheduling logic has 6 passing unit tests (including month and leap-year boundaries).

Real-use results, to be filled in honestly after people use it:

- I used it for `[N]` weeks and logged `[N]` mistakes. `[N]%` were answered right on revision.
- What the data told me: `[e.g. most of my Physics mistakes were calculation errors, not concepts]`
- Used by `[N]` classmates. Feedback: `[what they said / what changed because of it]`

## Limitations and next steps

- Data lives in one browser. Sync across devices would need accounts and a backend, which is not worth it until people ask.
- No photo of the question yet (images would quickly fill `localStorage`'s ~5 MB).
- The chapter field is free text, so "Rotation" and "Rotational motion" count separately. A fixed JEE syllabus chapter list would fix this.

## What I learned

`[Fill in after building and using it: e.g. why pure functions made testing easy, what users actually did vs what I expected.]`
