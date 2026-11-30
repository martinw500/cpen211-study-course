# CPEN 211 course build: state

Read this first when resuming. Update it at every milestone.

## Goal (Martin, 2026-11-29)
Build a CPEN 211 study course like `../../CPEN221/course` (same site, stepped lessons, on-page checks, quizzes, videos), from the pack in `../study-kit/`. Prof Guy Lemieux gave Martin the material and permission to use all of it. **Assume Martin has done nothing in the class**: teach everything from zero, even though his own lab work exists in `../lab*`.
Also update the CLAUDE.md files. Don't push anywhere (no remote yet).

## Schedule
Usage resets 4:20 am (Nov 30, laptop local time). A cron job resumes at ~4:22 am. Mac sleeps at 6:30 am (caffeinate + pmset in the background). Before stopping, update this file.

## Done
- 2026-11-29 23:30: pack extracted to `../study-kit/` (slides L01-L20 annotated, slides-unannotated, textbook DDCA RISC-V + solutions, labs 1-8 handouts, references, transcripts 21 lectures .srt/.txt + INDEX.tsv, canvas text, piazza, lab9-template). Raw extraction is in `../study-kit/pack/`.
- Tools on this Mac: iverilog/vvp (SystemVerilog), `../tools/rars.jar` + `../tools/rv.sh` (RISC-V), clang (C), Java 25.

## Next
1. Inventory: syllabus, schedule, module map, lecture-by-date topics → `docs/sources.md`.
2. Infrastructure: copy the 221 app (`app/`, `tools/validate.py`, `start.command`), port 8211. Add on-page check runners for `sv` (iverilog), `riscv` (RARS) and `c` (clang).
3. Design spec in `docs/spec.md`, then `lessons/course.json` with modules and units.
4. Outline per module (verified videos), then writers and one Opus reviewer per unit, as in 221 (`docs/pipeline/`).
