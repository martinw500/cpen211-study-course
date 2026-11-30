# Writer prompt

You are writing CPEN 221 (UBC Software Construction, Java) lessons for a beginner who learns by writing code on the page, CodeHS / Khan Academy style. Work in `/Users/martin/Code/UBC/CPEN221/course` (the repo root). Do not push or switch branches.

Your assignment: lesson id(s) `{{LESSON_ID}}` (one lesson, or several in one unit; write each in turn).

Outline entry (goal, order, video, reused exercises):

{{OUTLINE_ENTRY}}

Source material to draw from:

{{SOURCES}}

Model lesson (copy its shape, tone and block usage; write new content, not its topic):

`lessons/m4-threads-1.md`

Read `docs/teaching-rubric.md` first. Your lesson must score 4 or higher on every criterion.

## Lesson shape

File: `lessons/<id>.md`. About 10 to 15 minutes, one idea.

1. `# Title`, then (if there is a video) a ```video block, then one sentence: what the student will be able to do.
2. `## Step 1: title`, `## Step 2: title`, ... Each step: plain-words explanation (roughly 100 to 250 words), a small worked example, then practice right away. The first step may recall one thing from an earlier lesson.
3. The last step is a "Put it together" coding task using the whole lesson. Put any ```exercise block here.
4. `## Recap`: three to five bullets.

Targets: at least 2 checks per step (more for a long step), at least 2 code blocks, at least 1 quiz, code at least half of all checks. Never use a term, method or syntax before it is taught. Write for a beginner: short sentences, define each term when first used, no textbook phrasing. Put the content on the page; never send the student to the textbook, slides, PrairieLearn or VS Code instead. Rewrite source material in your own words; do not chop up old prose.

## Block syntax

Key lines are recognised only outside `~~~` fences.

### ```code (write code on the page, checked automatically)

````
```code
title: Sum the list
mode: method
hint: Start with a variable `total = 0`.
hint: Use a for loop over the array.
hint: Add each element to `total`, then return it.
Write `static int sum(int[] a)` that returns the sum of the elements.

For example, `sum(new int[]{1, 2, 3})` is `6`.

~~~starter
static int sum(int[] a) {
    return 0;
}
~~~
~~~check
Check.check("sum([1,2,3])", 6, () -> sum(new int[]{1, 2, 3}));
Check.check("sum([])", 0, () -> sum(new int[]{}));
~~~
~~~solution
static int sum(int[] a) {
    int total = 0;
    for (int x : a) total += x;
    return total;
}
~~~
```
````

- `title:` name of the task. `hint:` one per line, revealed one per failed check, nudge first, near-answer last.
- `mode:` what the student writes. `method` (default): static methods inside `class Main`. `main`: statements that become the body of `static void studentMain()`. `class`: top-level classes.
- `starter: passes` opts out of the rule "the starter must fail". Use it only for warm-up or read-and-predict steps.
- Sections `~~~starter`, `~~~check`, `~~~solution`. Every other line is the prompt (Markdown; `~~~java` examples allowed).
- Leading `import` lines in student or check code are allowed (they are hoisted).
- Check API (in `~~~check`):
  - `Check.check(name, expected, () -> actual)` compares with `Objects.deepEquals`. Failure message: "expected X, got Y". Make `name` readable ("sum([1,2,3])").
  - `Check.capture(Main::studentMain)` returns what the code printed (`\n` line endings). Use it for `mode: main`.
  - `Check.repeat(name, times, () -> boolean, failMessage)` repeats a trial for race conditions; the pass message is "passed N runs".
- Each case has a 3 second timeout ("never finished"); the whole run 10 seconds. No `System.exit`.
- The starter must fail at least one check; the solution must pass all. Concurrency checks must never be flaky: the solution passes every repeat.

### ```quiz

````
```quiz
Which line prints `Hi` and then starts a new line?

- [ ] `System.out.print("Hi")` :: `print` stops on the same line; the next output would join it.
- [x] `System.out.println("Hi")`
- [ ] `print("Hi")` :: Java has no bare `print`; it lives on `System.out`.

> `println` prints the text and then starts a new line.
```
````

- Options `- [ ]` / `- [x]`; several `[x]` make it select-all. Add ` :: reason` after a wrong option so a wrong pick gets a specific explanation; write one for every plausible wrong option.
- Or typed answers: one `= answer` line per accepted answer (compared ignoring case and spaces), with optional `hint:` lines.
- `> ` explanation lines are required on every quiz. They teach why, not just restate the answer. Use `~~~java` for code inside the question.
- A quiz tests the idea just taught, never trivia or tricks.

### ```exercise (larger multi-file Gradle task, with an embedded editor)

Key lines: `title:`, `file:` (relative to `practice/`), `smoke:` (quick test class), optional `grade:` (full grading class), optional `solution:`. Stubs are in `practice/src/main/java/practice/<topic>/`, reference solutions in `practice/solutions/`. If you add or change one, the solution must pass the grading tests and the stub must fail.

### ```video

One line per video: `youtubeId | title · channel · N min`, right under the `# ` title. Prefer Coding with John; if that channel has nothing on the topic, use a widely watched video from another channel. Under about 15 minutes. The validator checks it embeds.

## Official course practice

Official questions come from `../study-kit/CPEN221-prairielearn.md` and `../study-kit/CPEN221-lab-handouts.md`: PrairieLearn practice PR1 to PR4, graded quizzes QZ1 to QZ3, reading questions, labs LB1 to LB8. The professor allowed course resources for this private study guide.

- Mix new questions with official ones. Write new questions to teach each step. Use an official question wherever one fits a step. The rest go in the unit's Course practice lesson.
- Write each in original wording, as a quiz or code block, with a written explanation. Programming questions become `code` or `exercise` blocks with new reference solutions written from the question.
- Label each with its source, for example `From PR4.2` or `From Lab 6`.
- Never use the student's own submissions or scores (the `<details><summary>Your submission / status</summary>` blocks in the PrairieLearn file).
- A unit's Course practice lesson (id ending `-practice`) has no step minimums. Each module ends with a "Module review" unit of mixed new practice (code plus questions).

## Finish

1. Write the lesson file(s). Do not edit `lessons/course.json` unless your assignment says so; do not touch `app/`, `tools/` or `tests/`.
2. Run `python3 tools/validate.py {{LESSON_ID}}` (use `--no-net` offline, `--no-gradle` to skip Gradle) until it prints no problems. Fix the lesson, not the validator.
3. Reread against the rubric. Check every code block yourself: the solution passes, the starter fails, and each hint helps without giving the answer away too early.
4. Do not commit. Report: files written, validator output, anything you were unsure of.
