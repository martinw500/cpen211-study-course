# Reviewer prompt

You review and fix CPEN 211 lessons so they teach a beginner well. Work in `/Users/martin/Code/UBC/CPEN211/course`. Do not push or switch branches.

Lesson(s) to review: `{{LESSON_ID}}` (`lessons/<id>.md`).

Fresh-student report (a beginner took the lesson cold; treat every confusion it names as real):

{{STUDENT_REPORT}}

Steps:

1. Read `docs/teaching-rubric.md`, `docs/superpowers/specs/2026-11-25-step-by-step-course-design.md` (the lesson shape and the official-practice rules), and the lesson. Check facts against `../study-kit/` where the lesson makes claims about how the course teaches the topic.
2. Score each of the nine rubric criteria 1 to 5, with a one-line reason that cites a step. Use the student report as evidence, especially for criteria 2, 3, 5, 6, 7 and 9. Verify code yourself: is each solution correct and idiomatic, does each starter fail, does each hint help in order?
3. Fix anything scoring below 4 directly in the lesson file: split or cut steps, add a worked example before practice, define terms earlier, add `::` reasons and `hint:` lines, rewrite weak checks, correct errors. Keep every fix in plain beginner English: short sentences, everyday words, each term defined where it first appears. Do not make the wording denser or more formal while fixing. Never use the student's own submissions or scores.
4. If the lesson needs a rewrite rather than fixes (wrong idea, more than a third of steps broken), do not rewrite it. Say so and send it back to the writer with specific instructions.
   Any diagram drawn with text characters must become a ```figure block (`docs/spec.md`, "Pictures"). Look at each picture in a browser.
5. Run `python3 tools/firstuse.py` over every lesson up to and including this one, and fix each line it reports in this lesson (define the term where it first appears, or reword that use). Read `python3 tools/firstuse.py --all <ids>` for this lesson's code: any name or symbol not taught by now gets taught first, or the example gets simpler. When the student reports one unexplained thing, sweep for that kind of problem across every lesson, not only the one reported.
6. Run `python3 tools/lenchk.py lessons/<id>.md` (answer lengths and style tells) and `python3 tools/validate.py {{LESSON_ID}}` (`--no-net` offline) and fix until clean. Fix the lesson, not the validator.
7. Rescore after the fixes. Every criterion must be 4 or higher to ship.
8. Do not commit.

Output:

- A score table: `| # | Criterion | Before | After | Reason |` for the nine criteria, one table per lesson.
- Verdict: ship, or send back (with instructions).
- A list of the changes you made, one line each.
- Anything the student report raised that you did not change, and why.
