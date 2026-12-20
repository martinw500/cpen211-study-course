# CPEN 211 course build: roadmap and state

Read this first when resuming. Keep it current: update "Running now" and the module table at every milestone, and commit it. The full history up to 2026-12-01 is in `docs/build-log.md`.

## Goal
A CPEN 211 study course like `../../CPEN221/course`, built from Prof. Lemieux's pack in `../study-kit/` (permission given). Martin is treated as new to everything, labs included. Site: `start.command`, http://localhost:8211. Remote: private GitHub repo `martinw500/cpen211-study-course` (created 2026-12-01 at Martin's request); push after commits so his other computer (Windows) can pull. Windows install: `setup-windows.bat` + `start.bat` (start pulls on launch); after changing either or `app/runner.py`, run `gh workflow run windows-check.yml` (installs on a Windows runner and validates every lesson; passed 2026-12-01 with Icarus 14). Commit as `git -c user.name="Martin Wu"`, no Co-Authored-By line.

## Roadmap

| Module | Lessons | State |
| --- | --- | --- |
| 1. Numbers, gates and transistors | 35 | done |
| 2. Combinational logic and SystemVerilog | 33 | done |
| 3. Sequential logic and FSMs | 28 | done |
| 4. Digital building blocks | 30 | done |
| 5. Stored-program computer, RISC-V assembly | 41 | done |
| 6. C, memory, devices, interrupts | 35 | done (all 7 units reviewed) |
| 7. Microarchitecture | 33 | done (all 6 units reviewed) |

Order of work from here:
1. Done: M5 Units 1-2, **M6 Units 1-2 early** (Martin asked 2026-12-01; Lab 9 is C): `m6-c-*` (Sonnet) and `m6-ptr-*` (Opus). M5 isn't written yet, so tell those writers: wherever the outline recalls an `m5-*` lesson, teach the idea in two sentences on the page (keep the link).
2. Rest of M6 (Units 3-7, Opus for Unit 6 irq), each reviewed. Units 3 (C to RISC-V) and 6 (interrupts) need M5 done.
3. Done: M7 (all 6 units written and reviewed, Dec 3).

All 7 modules (235 lessons) are written and reviewed. The course is complete as of 2026-12-03.

Module 8 "Crash course" (Dec 4): `m8-crash-1`..`7`, one per module, teaching from zero with traces, 3-4 videos each (reused from module lessons), shape-exempt unit "Crash course". Module 9 "Course review" (Dec 4, Martin asked for one place to review everything briefly): `m9-big-1` (how the modules stack, one C line traced down to transistors) and `m9-rev-1`..`m9-rev-7` (each module's core ideas, one concept quiz per unit, links to every lesson). Unit title "Course review" is shape-exempt in `tools/validate.py` like "Module review". Quiz balance checked: correct answer strictly longest in 10/46, positions 8/12/16/10.

Module 10 "Final exam practice" (Dec 19; final is Dec 22): `m10-start-1` (what is known about the final, study plan, links to the public exams), `m10-past-1`..`3` (E85 and EECS 151 exam questions, this term's Test 3), `m10-mock-1`..`2` (timed practice final: 16 short answers, 4 programs). Unit is shape-exempt. The same day the last three assigned textbook problems went in (Ex 2.25, Q3.8, Q6.2), so all 173 in the problem sets are covered. The "complete pack" zip of Dec 19 is identical to `../study-kit/pack`.

## Site (2026-12-08)
Same shell as CPEN 221 and MATH 220 (keep them in step): Reference panel (`app/reference.md`, one section per `## `) and Ask panel open beside the lesson, alone or side by side (Ask at the right edge), resizable by their left-edge grip (widths in localStorage); the lesson list hides with ‹ or `[`; modules and units fold and remember it (`toc-open`); lessons reopen at their scroll position; Ask sends the step and the quiz/code nearest mid-screen with the student's current code. **Ask** opens from its button at the bottom right, **Reference** from a tab on the right edge (both move to the open panels' edge); Ask chats are saved in localStorage (`ask-chats`, newest first, 50 at most) and reopen from History, resuming the Claude session (the server starts a fresh one if Claude Code has cleaned it up); text boxes grow as you type (Ask up to half the window); code blocks get Copy buttons; the open lesson's steps are listed under it in the sidebar with the current one marked. Code editors wrap lines; Tab/Shift+Tab indent a selection; Cmd/Ctrl+Enter runs the check.

## Running now (2026-12-03)
- Second chat (Dec 2-3): M7 finished Dec 3 (all 6 units written and reviewed; full offline validation 235 lessons ok). Unit 2 review settled the R-type path at 580 ps; Unit 4 review settled `flopenrc` (clear only acts when en = 1). Nothing running. If this chat is gone, rerun them from the recipe in a new chat. C checks must pass the same on Windows gcc without sanitizers. New runner check `expect exited = yes` (program mode).

## How to do one unit
1. **Writer** (Agent, background): Sonnet, or Opus where the outline says so. Prompt: "Follow `docs/pipeline/writer.md` exactly", fill LESSON_ID (the unit's ids), OUTLINE_ENTRY ("in `docs/outlines/mN.md` read Notes for every writer and Unit X"), MODEL_LESSON (`lessons/m3-reg-1.md`). Add what earlier written lessons already cover (grep them), so the writer recalls instead of re-teaching; and the lab-distance rule for any lab-based item. Two writers at a time.
2. When it reports: `python3 tools/validate.py --no-net <ids>`, flip `coming` off in course.json, drop now-stale "coming soon" next to links to those ids (`grep -n 'coming soon' lessons/*.md`) (python load / pop('coming') / dump indent=2 ensure_ascii=False + newline), commit "content: module N unit K (...), not yet reviewed".
3. **Reviewer** (Agent, background): Opus, effort high. Prompt: "Follow `docs/pipeline/reviewer.md`", no fresh-student report (it reads cold as the student), shape rules in `docs/spec.md` / `writer.md` / `sources.md`; ask it to run mutant (wrong) solutions through `app/runner.py`, check re-teaching against named earlier lessons, verify the writer's "unsure" items against `../study-kit/`, and keep scratch files in its own scratchpad subfolder.
4. When it reports: validate, commit "content: review fixes for ...", update this file.
5. Module prep (before a module's writers): one Opus-high agent reconciles the outline with what earlier modules actually teach (per-module concept lists, syntax table, one-line recalls), rechecks videos (oEmbed, under ~20 min, prefer well-known channels), and appends the module to course.json as `coming` in one load/append/dump step.

If the 5-hour limit stops agents: SendMessage each one "Resume ..." with its agent id from the same chat. Trying right away has usually worked.

## Rules learned the hard way
- Checks: clocked checks sample at `@(posedge clk); #1`; Moore checks change inputs mid-cycle and expect no output change until the edge; Mealy outputs read mid-cycle; delay checks look before and after the change or record `$time`; reset checks raise reset between edges (catches async reset).
- iverilog: primitives need `wire`; no SV keywords as names (`join`, `table`, `priority`, `final`, ...); `?:` between enum states fails (use if/else); `~b` inline in a wider sum widens first (use a separate wire); a signed reference inside `CHECK` becomes unsigned (compute it into a variable first); `$readmemb` can't read a file the check writes.
- RARS: `call` (auipc+jalr) changes `t1` (and checks saw `t0` change too), so riscv checks read `a`/`s` registers after a call, never `t0`/`t1`.
- RARS: registers compare as 32-bit (`0xFFFFFFFF` matches -1); no absolute addresses; u-mode CSRs only.
- Lab distance: no graded lab piece with names changed or bits cut; Lab 11 students type the textbook CPU themselves, so never a full CPU or the lab's own modules on a page.
- The site doesn't shuffle quiz options: writers keep putting the right answer first (m5-mem had it in position 1 in all 14). Tell writers to vary positions; reviewers check.
- Slide numbers: one numbering per lecture across units. L14 = unannotated L14B deck (blinky slide 12, 211 slide 15); L16 = annotated deck (slides 36, 38, 42); L18 as m6-time-2 (slides 30-31).
- Device stand-ins in C: plain registers are a `volatile uint32_t *const` into a fake array; a register whose access makes the device act (FIFO pop, timer START) is a stand-in function, with one line showing the real board pointer line.
- Runner gap (optional): `expect exited = yes` can't tell `a7 = 10` from `a7 = 93` (RARS prints the same message); RARS's process return code could.
- Review lessons must not copy or resize unit questions (grep first).
- Official questions are quoted word for word and labelled; a question with new values is "Based on ...", not "From ...".

## Carry-over notes
- m5-cpu-3's `simplecpu` is Lab 7's datapath minus flags and board I/O (different module name, one `instr` bus, active-high reset; shares `dataA`/`dataB`/`outReg`/`result`). Reviewer judged it acceptable (the course hands out the reference HDL; the lab marks programs). Practice warm-up now R2=5, R3=3; cpu-4 shows 3×7 (3×4 led to 4!, Lab 7 step 17). Never add the flag equations to it.
- M5: M6 owns DDCA Ex 6.43; Ex 6.47(c) official solution uses ImmSrc 11 for B (wrong). Several Harris RISC-V videos have empty descriptions; small-channel enc videos are droppable.
- M6: Ex 1.69 is in m6-ptr-practice. Unit 1 assumes Java from CPEN 221. Writers should watch the new video picks (Ben Eater's is x86).
- m4-mem-3 builds an 8x8 `regs8` and `regbank #(AW,DW)` (ports wen, wsel, din, asel, bsel, qa, qb), NOT the textbook 32x32 `regfile` (Lab 11 may have students type it). M5 and M7 lessons that recall 'the register file from m4-mem-3' must use that, not the slide's port names. Slide 46: Data1 = A1' + A0 (outline lost the bar).
- M7: check the `extend` ImmSrc encoding matches m5-enc-4 (00 I, 01 S, 10 B, 11 J).
- m3-review-1 has no SR-latch waveform quiz (the outline wanted one); "The accidental latch" block is close to m3-reg-1. Optional later pass.
- Open question for Martin: a failed check prints the expected value, so a "write this constant" block can be passed by copying it. Same as 221.

## Pictures and textbook sections (Dec 19, 2026)

All seven Crash lessons have interactive pictures and a "Test yourself with textbook questions" step. Every text drawing in Modules 1-7 is now a `figure` block, drawn by `app/draw.js`. `tools/figcheck.js` draws every picture in many states and runs inside `tools/validate.py`.
