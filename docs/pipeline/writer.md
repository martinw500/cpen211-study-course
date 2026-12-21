# Writer prompt

You are writing CPEN 211 (UBC Introduction to Microcomputers: digital logic, SystemVerilog, RISC-V assembly, C) lessons for a beginner who learns by writing code on the page and answering concept questions. Work in `/Users/martin/Code/UBC/CPEN211/course`. Do not commit or push.

Your assignment: lesson id(s) `{{LESSON_ID}}` (one lesson, or several in one unit; write each in turn).

Outline entry (goal, steps, sources, video):

{{OUTLINE_ENTRY}}

Model lesson (copy its shape, tone and block usage; write new content, not its topic): `{{MODEL_LESSON}}`

Read first: `docs/teaching-rubric.md` (score 4 or higher on every criterion), `docs/spec.md` (check languages), `docs/sources.md` (where the sources are and how to label them), and the "Teaching" and "Practice problems and quizzes" sections of `../CLAUDE.md` (how this student learns).

## The student

Martin, learning CPEN 211 from zero. Assume he has done none of the course or its labs. He learns best when:
- the physical mechanism comes first (what voltage is on which wire, what a flip-flop physically does), then the abstraction;
- there is a concrete trace with real values ("A=1, B=0 → the top transistor is off → Y is pulled to 0");
- every "why not just X?" gets a real answer.

Quizzes ask concept questions (what happens if, why is it built this way, predict the output), never trivia. Wrong options are real misconceptions that sound true, about the same length as the right answer. The right answer must not be the longest option more than about a quarter of the time across the lesson: check that with a script before you finish. Write every option in the same shape: if the wrong options give a reason ("because ..."), so does the right one, and never show the working only in the right one. A question about a circuit, diagram, map or table shows it (a figure or a table), never only a description in words. `tools/lenchk.py` flags the right answer being the longest or the shortest too often, and these style tells.

## Lesson shape

File: `lessons/<id>.md`. About 10 to 15 minutes, one idea.

1. `# Title`, then (if there is a video) a ```video block, then one sentence: what the student will be able to do.
2. `## Step 1: title`, ... Each step: a plain-words explanation (about 100 to 250 words), a small worked example with real values, then practice right away. A step may recall one thing from an earlier lesson in a sentence, with a link `[title](#/id)`.
3. The last step is a "Put it together" coding task using the whole lesson.
4. `## Recap`: three to five bullets.

Targets: at least 2 checks per step, at least 2 code blocks, at least 1 quiz, code at least half of all checks. Never use a term or syntax before it is taught. Short sentences, each term defined when first used, no textbook phrasing. Put the content on the page; never send the student to the textbook, slides or transcripts. Rewrite source material in your own words.

Never draw a diagram with text characters. Circuits, transistors, waveforms, state machines, bit fields, memory maps, the stack, the datapath and the pipeline get a ```figure block, described in a few words (syntax and examples: "Pictures" in `docs/spec.md`). If a picture would explain an idea faster than a paragraph, draw it and cut the paragraph. Prefer one the student can click or step through. Tables go in markdown tables: truth tables, FSM state tables, register and memory tables.

## Teach before use, and keep it simple

- Never use a term, symbol or piece of syntax before this lesson or an earlier one (in `lessons/course.json` order) has taught it. That covers everything the student reads: examples, starters, hints, quiz options and their feedback. A new piece of syntax never appears for the first time inside an exercise.
- Don't overcomplicate. If an example needs something not yet taught, pick a simpler example, or teach the new piece first with its own short explanation, example and check. Don't add extras (a parameter, a cast, a library call, a second idea) to an example that doesn't need them.
- The first time a new line of code appears, explain it piece by piece: a small table, one row per piece, saying what it means.
- Run `python3 tools/firstuse.py <the earlier lesson ids and yours>` and fix every line it reports in your lessons. Then run it with `--all` and read the code list for your lessons, asking of each name: was this taught before here?

## Block syntax

Key lines are recognised only outside `~~~` fences.

### ```code with `lang: sv` (SystemVerilog, iverilog)

````
```code
title: A 2-input AND gate
lang: sv
hint: The output is 1 only when both inputs are 1.
hint: Use the `&` operator in a continuous assignment.
hint: `assign y = a & b;`
Write the module `and2`: `y` is 1 only when `a` and `b` are both 1.

~~~starter
module and2(input logic a, b, output logic y);
  assign y = a | b;
endmodule
~~~
~~~check
logic a, b, y;
and2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module and2(input logic a, b, output logic y);
  assign y = a & b;
endmodule
~~~
```
````

- The check is the **body** of a testbench module. Declare signals, instantiate the student's module by name, drive inputs, wait `#1`, then `` `CHECK("name", got, expected) `` (compares with `===`, so an `x` or `z` fails). `` `CHECK_TRUE("name", cond, "message") `` for anything else. End the `initial` with `$finish;`.
- Clocked designs: `logic clk = 0; always #5 clk = ~clk;` in the check, then check after `@(posedge clk); #1`.
- Delay tasks (`assign #d`): a check at the exact moment the output changes can read either value, so an off-by-one delay passes. Check just before *and* just after the expected change (or record `$time` when the output changes) and test a wrong delay against your check.
- Several modules may sit in one editor (a full adder and the ripple adder built from it).
- Use SystemVerilog the way the course does: `logic`, `assign`, `always_comb`, `always_ff @(posedge clk)`, nonblocking `<=` in `always_ff`, `case`, `typedef enum` for FSM states.
- Don't name a module or signal after a SystemVerilog keyword (`join`, `implies`, `priority`, `unique`, `table`, `final`, `ref`, `do`, ... ); iverilog fails with a bare "syntax error".
- Failure messages print `expected N (binary B), got N (binary B)`, so name each case by its inputs ("a=1 b=0").

### ```code with `lang: riscv` (RISC-V RV32 assembly, RARS)

````
```code
title: Add one
lang: riscv
hint: The argument arrives in `a0`, and the result goes back in `a0`.
hint: `addi` adds a constant to a register.
hint: `addi a0, a0, 1` and then `ret`.
Write a function `inc` that returns its argument plus one.

~~~starter
inc:
  ret
~~~
~~~check
case: inc(4)
  li a0, 4
  call inc
expect a0 = 5
case: inc(-1)
  li a0, -1
  call inc
expect a0 = 0
~~~
~~~solution
inc:
  addi a0, a0, 1
  ret
~~~
```
````

- Default `mode: function`: each `case:` runs its driver lines in the check's own `main` (so the student must not use the label `main`), then checks registers with `expect reg = value` (decimal or `0x..`).
- `mode: program`: the student writes the whole program from `main:` and ends it with an exit ecall; cases hold only `expect` lines. `expect out = Hello\n` checks printed output.
- Data the driver needs can be built by the student's code in `.data`, or set up in driver lines with `li`/`la`/`sw`.
- 2 million instruction limit per case (an endless loop fails with "never finished").

### ```code with `lang: c` (C11, clang with AddressSanitizer)

````
```code
title: Square a number
lang: c
hint: Multiply `x` by itself.
hint: `return x * x;`
Write `int sq(int x)`.

~~~starter
int sq(int x) { return x; }
~~~
~~~check
CHECK("sq(3)", 9, sq(3));
CHECK("sq(-4)", 16, sq(-4));
~~~
~~~solution
int sq(int x) { return x * x; }
~~~
```
````

- The check is the body of `main`. `CHECK("name", expected, got)` for integers and pointers-as-integers, `CHECK_STR("name", "expected", got)`, `CHECK_TRUE("name", cond, "message")`. `<stdio.h>`, `<string.h>`, `<stdint.h>`, `<stdbool.h>`, `<stdlib.h>` are already included.
- `mode: main`: the student writes `int main(void)`; it is renamed `student_main`, so the check can call it.
- Out-of-bounds or null-pointer access crashes with a clear message, which is good for teaching pointers.

### Common keys

- `title:`, `hint:` (one per line, revealed one per failed check, nudge first, near-answer last), `starter: passes` (only for read-and-predict warm-ups).
- Sections `~~~starter`, `~~~check`, `~~~solution`. Every other line is the prompt (Markdown, `~~~systemverilog` / `~~~asm` / `~~~c` examples allowed).
- The starter must fail at least one check; the solution must pass all.

### ```quiz

````
```quiz
A NAND gate has inputs A=1 and B=1. What is its output?

- [ ] 1 :: That is AND's output. NAND is AND followed by NOT, so it flips the 1.
- [x] 0
- [ ] It depends on the previous output. :: A gate has no memory. Its output depends only on the inputs right now.

> NAND gives 0 only when every input is 1. Here both are 1, so the output is 0.
```
````

- Options `- [ ]` / `- [x]`; several `[x]` make it select-all. Put ` :: reason` after every plausible wrong option.
- Or typed answers: `= answer` lines (compared ignoring case and spaces), with `hint:` lines. Good for binary/hex conversions, truth-table columns ("0110"), register values.
- `> ` explanation lines are required. They teach why.

### ```video

`youtubeId | title · channel · N min`, right under the `# ` title. The outline gives the verified id; don't change it.

## Review lessons

A Module review lesson (`-review-N`) must not copy or lightly resize a question from the units. Grep the unit lessons for each module or quiz you plan, and change what the student must reason about (combine two ideas, new numbers that change the answer's shape, predict instead of compute).

## Official practice

Sources and labels are in `docs/sources.md`: DDCA problem-set exercises (Canvas lists them per chapter; odd ones have solutions), lecture examples and questions (slides and transcripts), and lab tasks. Use an official question wherever one fits a step, quoted in its original wording and labelled with its source (`From DDCA Exercise 2.13`, `From Lecture 5 (Sep 24)`, `From Lab 4`). The rest go in the unit's Course practice lesson (id ending `-practice`, no step minimums). Never present a new question as an official one. Lab tasks become smaller practice tasks; never write a full lab solution. A practice task must not be a graded lab piece with its names changed or cut to fewer bits: use a different circuit that teaches the same idea (different signals, purpose and values), and never the lab's own module, signal names and reset values together.

## Finish

1. Write the lesson file(s). Do not edit `lessons/course.json` unless told to; do not touch `app/` or `tools/`.
2. Run `python3 tools/validate.py {{LESSON_ID}}` until it prints no problems. Fix the lesson, not the validator.
3. Check every computed answer (conversions, truth tables, register values) with a script or the simulator, and check the right-answer-length rule with a script.
4. Do not commit. Report: files written, validator output, anything you were unsure of.

- Code blocks: the button is **Check** (not "Run").
