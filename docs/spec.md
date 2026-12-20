# CPEN 211 study course: design

Same site and lesson shape as the CPEN 221 course (`../../CPEN221/course`, spec in its `docs/superpowers/specs/`). Only the differences are written here.

## Who it's for

Martin, learning all of CPEN 211 from zero. His own lab files exist in `../lab*`, but assume he has done none of it: every lesson teaches from the ground up and never assumes a lab was done. How he learns best is in `../CLAUDE.md` (Teaching and Practice problems sections): the physical mechanism first, concrete traces with real values, concept questions rather than trivia, and distractors that are real misconceptions of similar length.

## Lesson shape

As in 221: `## Step N:` headings, a worked example before each check, at least 2 checks per step, code at least half of all checks, and a closing "Put it together" step. Each unit ends with a Course practice lesson built from official questions (see `docs/sources.md`), and each module ends with a Module review unit. Quality bar: `docs/teaching-rubric.md`.

## Code blocks

A ` ```code ` block takes `lang:` (`sv`, `riscv` or `c`; default `sv`). The runner is `app/runner.py`; run `python3 app/runner.py` for its self-check.

- **`lang: sv`** (iverilog -g2012). The student's code is one or more modules. The `~~~check` is the *body* of a testbench module: declare signals, instantiate the student's module, then `initial begin ... $finish; end`. Use `` `CHECK("name", got, expected) `` after a `#1` delay (it compares with `===`, so `x` fails), and `` `CHECK_TRUE("name", cond, "message") ``. For clocked designs, make the clock in the check (`always #5 clk = ~clk;`) and check after edges.
- **`lang: riscv`** (RARS, RV32). Default `mode: function`: the student writes labelled functions, and the check is a list of cases:
  ```
  case: sumto(5)
    li a0, 5
    call sumto
  expect a0 = 15
  ```
  Driver lines run in the check's own `main`, so the student must not use the label `main`. `mode: program`: the student writes a whole program starting at `main:`, and cases hold only `expect` lines. `expect out = text\n` checks what the program printed (RARS ecalls 1/4/11 or Linux `write` a7=64, `exit` a7=93/10). `expect exited = yes` (program mode) fails unless the program ended with an exit `ecall` rather than running off the end of its code. Each case gets 2 million instructions before it is stopped.
- **`lang: c`** (clang, C11, with AddressSanitizer and UBSan, so out-of-bounds and null pointers crash with a clear message). The student writes functions; the check is the body of `main`: `CHECK("name", expected, got)` for integers, `CHECK_STR`, `CHECK_TRUE("name", cond, "message")`. `mode: main` renames the student's `main` to `student_main` so the check can call it. Memory-mapped I/O can't run on a laptop, so teach it with a plain array standing in for the device registers.

There are no Gradle `exercise` blocks in 211. Bigger builds (an ALU, SimpleCPU) are code blocks with several modules in one editor.

## Modules

| # | Module | Lectures | DDCA | Labs |
| --- | --- | --- | --- | --- |
| 1 | Numbers, gates and transistors | L01-L02 | Ch1 | 1, 3 |
| 2 | Combinational logic and SystemVerilog | L03-L05, L07 (4B) | Ch2, Ch4.1-4.3 | 2, 4 |
| 3 | Sequential logic and FSMs | L06, L08, L09 | Ch3, Ch4.4-4.6 | 5, 6 |
| 4 | Digital building blocks | L07 (5A), L10, L11 | Ch5 | 4 |
| 5 | The stored-program computer and RISC-V assembly | L12-L15, L17 | Ch6 | 7, 8 |
| 6 | C, memory, devices and interrupts | L14B, L16, L18 | Ch6, Ch9, App. C | 9, 10 |
| 7 | Microarchitecture | L19-L21 | Ch7 | 11 |

Ids: `m1-*` ... `m7-*`, units as in 221 (`m2-sv-1`, `m3-fsm-2`, ...).

## Pipeline

Per module, as in 221 (`docs/pipeline/`, and the memory note on the cut-down pipeline): an outline with verified videos (Coding with John has nothing here; prefer well-known channels such as Ben Eater, Branch Education, Neso Academy, ...), then one writer per unit (two at a time) and one Opus reviewer (effort high) per unit, then `python3 tools/validate.py`. Commit when a module validates.

## Pictures (```figure blocks)

Interactive drawings live in `app/figures.js`, one entry in `FIGS` per picture. A lesson shows one with a `figure` fence: the first line is its name, the rest is the caption. Names: `gates`, `cmos`, `kmap`, `mux`, `dff`, `fsm`, `setup`, `ripple`, `stack`, `memmap`, `mmio`, `datapath`, `pipeline`. Blue and thick means 1 (or the path in use), grey means 0. To add one, write `init`, `ctl` and `draw(state)`, then look at it in a browser in several states.
