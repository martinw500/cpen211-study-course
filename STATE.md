# CPEN 211 course build: state

Read this first when resuming. Update it at every milestone.

## Goal (Martin, 2026-11-29)
Build a CPEN 211 study course like `../../CPEN221/course` (same site, stepped lessons, on-page checks, quizzes, videos), from the pack in `../study-kit/`. Prof Guy Lemieux gave Martin the material and permission to use all of it. **Assume Martin has done nothing in the class**: teach everything from zero, even though his own lab work exists in `../lab*`.
Also update the CLAUDE.md files. Don't push anywhere (no remote yet).

## Schedule
Usage resets 4:20 am (Nov 30, laptop local time). A cron job resumes at ~4:22 am. Mac sleeps at 6:30 am (caffeinate + pmset in the background). Before stopping, update this file.

## Done
- 2026-11-29 23:30: pack extracted to `../study-kit/` (layout and lecture table in `docs/sources.md`); every PDF also as text in `../study-kit/text/`.
- Site copied from CPEN 221 with three check languages (`app/runner.py`: sv via iverilog, riscv via RARS, c via clang+ASan). Self-check `python3 app/runner.py` passes, and a smoke lesson passed in the validator and in the browser (port 8211). Commit 8b880bd.
- Docs: `CLAUDE.md`, `CLAUDE.local.md`, `docs/spec.md` (modules 1-7, check formats), `docs/sources.md`, `docs/pipeline/{writer,reviewer,fresh-student,outliner}.md`, rubric. `../CLAUDE.md` points to the course.
- CPEN 221: Module 3 review fixes committed and pushed (67f3873). Nothing left there.

## In flight (updated 2026-11-30 04:25)
- DONE 04:3x: M2 outline `docs/outlines/m2.md` (34 lessons, 7 units; Opus writers for Units 1 bool, 3 kmap, 5 proc). It took DDCA 4.5.1-4.5.3, 4.8, 4.9 and Ex 4.21, 4.23, 4.50(b)(f), Q4.1, Q4.3 from Module 3's share: when M3 writers run, tell them to skip those (m3-review-1 warm-up) and recall instead. Its Module 1 recall lines were written before m1.md existed: check them against m1.md when M2 writers start.
- 00:00-ish: the 5-hour limit hit; every running agent died mid-task (work so far is on disk). 04:22: all six resumed via SendMessage (M1 Unit 3 writer, M1 Unit 2 writer, M1 Unit 1 reviewer, M2/M5/M6 outliners). The limit message said 4:20 America/Vancouver = 5:20 on this Mac (MST), so they may fail again until then; if so, resume them again after 5:20. Partial files committed by accident in the state commits: m1-sign-1/2 and m2.md may be unfinished.
- DONE: M1 outline `docs/outlines/m1.md` (35 lessons, 7 units; Opus writers for Unit 3 sign and Unit 5 cmos) and model lesson `m1-gate-1` (validated, commit 6a3b915). `course.json` holds Module 1, rest `coming`.
- DONE: M3 outline `docs/outlines/m3.md` (29 lessons, 6 units; Opus writers for Units 2 reg, 3 fsm, 4 hdl). BEFORE M3 writers: re-check every video's length/views (YouTube rate-limited the outliner; ids pass oEmbed only), drop long or little-watched ones; check Lab 3 overlap with M1 (spec gave Lab 3 to M1, M3 outline also uses its SR latch/shift register ideas); Ex 4.21/4.23/Q4.1/Q4.3 sit in m3-review-1 unless M2 used them.
- Running: M6 outline (Opus, resumed), M5 outline (resumed), M7 outline (started 04:4x).
- M1 Unit 1 (`m1-gate-*`): written, validated, not `coming` any more, commit 9c437f5. Reviewed (all ship), commit c8cb28a.
- M1 Units 2 (`m1-num-*`) and 3 (`m1-sign-*`): written, validated, not `coming`, commit 921b4d2. Unit 2 reviewed (all ship; fixes commit b51bc0b). Unit 3 reviewed (all ship).
- Open question for Martin (not urgent): a failed check prints the expected value, so a "write this constant" block can be passed by copying it from the message. Same as 221. Fix later in the runner if he wants (e.g. hide the expected value for constant-only blocks).
- M1 Unit 4 (`m1-volt-*`): written, validated, not `coming`; reviewed (all ship).
- M1 Unit 5 (`m1-cmos-*`): written, validated, not `coming`; reviewed (all ship).
- M1 Unit 6 (`m1-time-*`): written, validated, not `coming`; reviewed (all ship).
- M1 Unit 7 (`m1-review-1/2`): written, validated, not `coming`; reviewed (all ship; reviewer replaced 11 of 21 checks that copied unit questions).
- **MODULE 1 DONE** (35 lessons, all reviewed), 12:5x.
- M2 Unit 2 (`m2-gates-*`): written, validated, not `coming`; reviewed (all ship; gate drawings redrawn as boxes with separate pins).
- Gotcha: after editing `app/runner.py`, restart the 8211 server (it keeps the old module). When done: validate, flip `coming` off in course.json, then one Opus reviewer per unit, commit.
- M1: all units written once Unit 7 lands; then its review (give Unit 7 to an Opus reviewer).
- Opus agent: Module 1 outline `docs/outlines/m1.md` + model lesson (first m1 lesson) + real `lessons/course.json` (deletes smoke-1).
- Opus agent: Module 2 outline `docs/outlines/m2.md`.
- Opus agent: Module 3 outline `docs/outlines/m3.md`.
- Opus agent: Module 5 outline `docs/outlines/m5.md`.
- DONE: Module 4 outline `docs/outlines/m4.md` (33 lessons, 7 units; Opus writers for Units 2 ALU and 4 FP). To check later: several videos run 18-25 min (over the ~15 min rule) and two come from small channels.
If a resume finds these files missing or half-written (an agent died at the usage limit), rerun that agent with `docs/pipeline/outliner.md`.

- DONE 04:3x: M5 outline `docs/outlines/m5.md` (42 lessons, 8 units; Opus writers for Units 1 cpu and 6 fn). Its "Notes for every writer" lists RARS limits; one is now fixed: `expect a0 = 0xFFFFFFFF` matches -1 (runner compares 32-bit values). It also lists errors in the official slides (Ch6B slides 76, 81; L14 slide 9) and in the official solutions to Ex 6.23, 6.33 and Q6.5: writers fix them rather than copy. Encoding is in the Ch6B deck (L15 slides 51-85), not Ch6C. Several RISC-V videos are from small channels (marked droppable).
- 04:45: the 5-hour limit hit again; every running agent stopped. 11:44: resumed all five via SendMessage (M1 Unit 5 cmos writer, M1 Unit 6 time writer, M1 Unit 4 reviewer, M6 and M7 outliners). M7 hadn't written `docs/outlines/m7.md` yet; m6.md and m1-cmos-* are partial on disk.
- DONE 11:5x: M6 outline `docs/outlines/m6.md` (38 lessons, 7 units; Opus writers for Units 2 ptr and 6 irq). Devices are simulated (C `fake_io` array via volatile pointers; RARS `.data` words); interrupts use RARS u-mode CSRs (table in the outline); timer interrupts in C only. It takes all of DDCA Ex 6.43 (M5 never mapped it): tell the M5 reviewers not to add it. Ex 1.69 is in m6-c-practice (may move to m6-ptr-practice). 8 lessons have no video; several picked videos are long or small-channel.
- DONE 12:1x: M2 outline reconciled with M1 (33 lessons now; m2-gates-3 refocused on contention/tristates, old gates-4/5 merged into a bitwise/reduction lesson, block-1 and block-4 refocused). Module 2 is in course.json, all `coming`. m1-time-3/4 also teach `initial`, `always begin..end`, `repeat`, `/`, `real`: tell M2 writers.
- M2 Unit 1 (`m2-bool-*`): written, validated, not `coming`; reviewed (all ship). For the reviewer: m2-bool-4 is long (~4000 words, 14 checks; 'Prove T10' block is the easiest cut); 2.13(b) recalls T12 before m2-bool-6; checks prove equality not minimality (minimal form tested by typed quizzes). `tools/boolchk.py` (parse A'B notation, `eq`, `tt`, `sigma`, `minsop`) and `tools/lenchk.py` (right-answer length) are there for writers and reviewers.
- DONE 12:2x: M7 outline `docs/outlines/m7.md` (33 lessons, 6 units; Opus writers for Units 3 multi and 5 haz; model lesson m7-dp-2, write it first with Opus). Never a full CPU on a page (Lab 11 policy: students type the textbook CPU themselves). Control hazards/prediction taught from slides only (no lecture after Nov 24). Videos: Sarah Harris's official DDCA Ch7 series (small view counts but exact match). iverilog rejects `?:` between enum states: FSM next-state uses if/else. m7 recalls `extend` from m5-enc-4: check ImmSrc encoding matches (00 I, 01 S, 10 B, 11 J) when M5 is written. Outline lists source typos (Ex 7.3 srl row, Ex 7.5 ALUSrc, Ex 7.31 stage).
- All 7 outlines done. Before each module's writers: reconcile its outline with what earlier modules actually teach (as done for M2), then add it to course.json.
- Usage gate hook removed from ~/.claude/settings.json at Martin's OK (backup settings.json.bak-usage-gate): this account may hit the 5-hour limit; resume agents with SendMessage after the reset.
- Running: M2 Unit 5 writer (`m2-proc-*`, Opus).
- M2 Unit 3 (`m2-kmap-*`): written, validated, not `coming`; reviewed (all ship). Course.json also holds Module 3 (28 lessons, `coming`) from the M3 prep agent.
- M2 Unit 5 (`m2-proc-*`): written, validated, not `coming`; reviewed (all ship).
- M2 Unit 6 (`m2-hier-*`): written, validated, not `coming`; reviewed (all ship; testbench-grading checks now probe `dut` and catch early `$finish`). Unit 7 (`m2-review-1/2`): written, validated, not `coming`; reviewed (all ship).
- **MODULE 2 DONE** (33 lessons, all reviewed), 22:3x Nov 30.
- M2 Unit 4 (`m2-block-*`): written, validated, not `coming`; reviewed (all ship; m2-block-4 now explains `localparam` and `int`). Unit 6 writer (`m2-hier-*`, Sonnet) running.
- DONE: M3 outline reconciled with M1/M2 (28 lessons; m3-mem-1 merged loop + SR latch; videos rechecked, many replaced with Harris DDCA series / Neso / Ben Eater). Module 3 in course.json, `coming`. Unsure: `q <= #2 d;` in always_ff untested; Neso fsm videos may use JK flip-flops.
- M3 Unit 1 (`m3-mem-*`): written, validated, not `coming`; reviewed (all ship).
- DONE 23:xx: M4 prep. m4.md reconciled (30 lessons: add-1/2 merged, old add-5 cut, seq-1/3 merged); Module 4 in course.json, `coming` (commit 5c9c652). Caveats: m4-shift-1 video GjmiiLzDzHI may be a Short (fallback nm_laES9rKk, not oEmbed-checked); m4-mem-3 video (Doug Shook) unwatched, check it matches slide 55's ports; m4-seq-1 must teach 'later `<=` wins' in two sentences.
- M4 Unit 1 (`m4-add-*`): written, validated, not `coming`; reviewed (all ship; `geu` kept in m4-add-3, so m4-alu-3 recalls C = no borrow; Lab 4 item now accumulating scores).
- M4 Unit 2 (`m4-alu-*`): written, validated, not `coming`; reviewed (all ship; 72 mutants, all real ones fail).
- M4 Unit 3 (`m4-shift-*`): written, validated, not `coming`; reviewed (all ship; Ex 5.26 = t_AND + (3N-4) t_FA verified against Fig 5.21; mulcost N(N-1) consistent). Video for shift-1 is nm_laES9rKk.
- M4 Unit 5 (`m4-seq-*`): written, validated, not `coming` (911374e); Opus reviewer running. Outline's 'slide-43 bug fixed in lecture' was wrong (slide nests else-if); page treats the two-if form as an easy mistake.
- Writer running: M4 Unit 6 (`m4-mem-*`, Sonnet; told to check Lab 11 before building the 32x32 regfile).
- Running: M6 prep (Opus high; appends Module 6 to course.json at the very end).
- DONE: M5 prep. m5.md reconciled (41 lessons: old rv-2 + rv-4 merged into m5-rv-2; cpu-1 no longer builds a regfile; enc-3/4 build `extend` with ImmSrc 00 I/01 S/10 B/11 J); Module 5 in course.json, `coming`. Caveats: several Harris RISC-V videos have empty descriptions, writers check on first watch; small-channel enc videos are droppable; it cites planned M4 lessons (alu-4, shift, seq-1, mem, review-2), so M5 writers start after M4 is written. Ex 6.47(c) official solution uses ImmSrc 11 for B (wrong; (d) moves it to 10).
- M3 Unit 2 (`m3-reg-*`): written, validated, not `coming`; reviewed (all ship). I replaced m3-reg-3's put-together (it was Lab 5's own password/attempt register block at 4 bits) with a generic score-register task; writer guide now forbids lab pieces with names changed.
- M3 Unit 5 (`m3-time-*`): written, validated, not `coming`; reviewed (all ship; C blocks kept with a 'C reads like Java' note). Later: m3-time-4 Step 4 could also link m3-hdl-3 once it exists.
- M3 Unit 3 (`m3-fsm-*`): written, validated, not `coming`; reviewed (all ship; ~90 mutants run, checks tightened; Ex 3.29(a) moved from fsm-4 to practice).
- M3 Unit 4 (`m3-hdl-*`): written, validated, not `coming`; reviewed (all ship; 114 mutants; Moore checks now change inputs mid-cycle; m3-time-4 Step 4 recalls hdl-4's scale_rx). Note: 4.39 uses the 2-state PREV0/PREV1 machine from m3-fsm-4, textbook uses 4 states.
- M3 Unit 6 (`m3-review-*`): written, validated, not `coming` (62615f9); Opus reviewer running. After it + Unit 4 review, MODULE 3 is done.
- Writer running: M4 Unit 4 (`m4-num-*`, Opus).
- Next: reviewers per unit; then M3 writers.
- 17:4x Nov 30: 5-hour limit hit (resets 9:40 pm Vancouver = 10:40 pm MST). Stopped mid-task, resume each with SendMessage (resumed 17:5x, requests work): M2 Unit 6 writer (`m2-hier-*`),  Partial lesson files may be on disk (uncommitted).
- 19:xx Nov 30: 5-hour limit again; all resumed 22:3x: M3 Unit 3 writer (`m3-fsm-*`), M4 prep.
- ~22:0x Vancouver Nov 30: 5-hour limit hit (resets 3:20 am Vancouver). Resumed via SendMessage at once: M3 Unit 4 writer (`m3-hdl-*`), M4 Unit 2 writer (`m4-alu-*`), M5 prep. If they fail again, resume after 3:20 am.
- ~01:xx Vancouver Dec 1: 5-hour limit hit (resets 4 am Vancouver). Resumed all five at once via SendMessage: M4 Unit 4 writer (`m4-num-*`), M4 Unit 5 writer (`m4-seq-*`), M4 Unit 3 reviewer, M3 Unit 6 reviewer, M6 prep. If they fail again, resume after 4 am.
- Deferred: DDCA Exercise 1.69 (binary-to-decimal program): placed in m6-c-practice.

## Next
1. Review the M1 outline and model lesson (validate, read it). Then M1 writers: one per unit, two at a time (`docs/pipeline/writer.md`, MODEL_LESSON = the model lesson), then one Opus reviewer per unit (`docs/pipeline/reviewer.md`). Commit when M1 validates.
2. Outlines for M3-M7 (two at a time, `docs/pipeline/outliner.md`), then their writers and reviewers, in module order. Add each module to `lessons/course.json` (lessons `coming` until written).
3. Before 6:25 am: update this file.
