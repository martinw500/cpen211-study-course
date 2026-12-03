# Pipelined performance, and why not 100 stages

```video
iPyoRxOaWOE | DDCA Ch7 = Part 16: Pipelined Processor Performance · Sarah Harris · 6 min
```

By the end of this lesson you can work out the pipelined processor's CPI from its stall and misprediction rates, find its clock period from the slowest stage, compare all three processors, and explain why adding more and more stages stops helping.

[How long does a program take?](#/m7-ctrl-5) gave the formula: time = instructions × CPI × Tc. [Multicycle performance](#/m7-multi-6) used it to show the multicycle processor is about twice as *slow* as the single-cycle one: 154.5 s against 75 s for 100 billion instructions. Now the pipeline:

```text
                  CPI      Tc        100 billion instructions
 single-cycle     1        750 ps    75 s
 multicycle       4.12     375 ps    154.5 s
 pipelined        1.23     350 ps    43.05 s     <- this lesson
```

## Step 1: CPI from stalls and flushes

An ideal pipeline finishes one instruction per cycle: CPI = 1. Every lost cycle raises it. From the last three lessons, only two things lose cycles (with forwarding):

- a `lw` whose result the very next instruction reads: 1 stall, so that `lw` effectively takes 2 cycles;
- a taken (mispredicted) branch: 2 flushed instructions, so that branch takes 3 cycles.

Slide 39 uses the SPECINT2000 mix: 25% loads, 10% stores, 13% branches, 52% R-type. It assumes 40% of loads are used by the next instruction and 50% of branches are mispredicted.

```text
 CPI of a load    = 0.6 × 1 + 0.4 × 2 = 1.4
 CPI of a branch  = 0.5 × 1 + 0.5 × 3 = 2
 average CPI      = 0.25 × 1.4 + 0.10 × 1 + 0.13 × 2 + 0.52 × 1
                  = 0.35 + 0.10 + 0.26 + 0.52 = 1.23
```

The textbook (Example 7.9) splits the 13% into 11% branches and 2% jumps, and a jump always costs 3 cycles, so it gets 1.25. Same method, slightly different mix.

```code
title: The pipelined CPI
lang: c
hint: Press Check. The starter returns the ideal CPI of 1.00 (100).
hint: Work in percents, then CPI × 100 = (sum over types of percent × cycles × 100) / 100. A load costs 100 + use_pct (in hundredths), a branch 100 + 2 × mis_pct, a jump 300, anything else 100.
hint: `int other = 100 - lw - br - j; return (lw * (100 + use_pct) + br * (100 + 2 * mis_pct) + j * 300 + other * 100) / 100;`
Write `int pipe_cpi_x100(int lw, int br, int j, int use_pct, int mis_pct)`: the pipelined CPI times 100. The mix is `lw` % loads, `br` % branches and `j` % jumps; everything else takes 1 cycle. `use_pct` % of loads are used by the next instruction, and `mis_pct` % of branches are mispredicted. All inputs are whole percents.

~~~starter
int pipe_cpi_x100(int lw, int br, int j, int use_pct, int mis_pct) {
  return 100;
}
~~~
~~~check
CHECK("slide 39: 25% lw (40% used), 13% branches (50% wrong)", 123, pipe_cpi_x100(25, 13, 0, 40, 50));
CHECK("textbook Example 7.9: 25% lw, 11% branches, 2% jumps", 125, pipe_cpi_x100(25, 11, 2, 40, 50));
CHECK("30% lw (40% used), 20% branches (30% wrong)", 124, pipe_cpi_x100(30, 20, 0, 40, 30));
CHECK("no loads used next, no branches wrong: ideal", 100, pipe_cpi_x100(25, 13, 0, 0, 0));
CHECK("every load used next, every branch wrong", 151, pipe_cpi_x100(25, 13, 0, 100, 100));
CHECK("only jumps", 300, pipe_cpi_x100(0, 0, 100, 0, 0));
~~~
~~~solution
int pipe_cpi_x100(int lw, int br, int j, int use_pct, int mis_pct) {
  int other = 100 - lw - br - j;
  return (lw * (100 + use_pct)        // a load: 1 cycle, +1 when the next instruction uses it
        + br * (100 + 2 * mis_pct)    // a branch: 1 cycle, +2 when it is mispredicted
        + j * 300                     // a jump always flushes 2
        + other * 100) / 100;
}
~~~
```

```quiz
A program is 30% loads, 20% branches and 50% other instructions. 40% of the loads are used by the next instruction, and 30% of the branches are mispredicted. What is the pipelined CPI? Type a decimal number.

= 1.24
hint: CPI of a load: 0.6 × 1 + 0.4 × 2. CPI of a branch: 0.7 × 1 + 0.3 × 3.
hint: 0.30 × 1.4 + 0.20 × 1.6 + 0.50 × 1.

> Loads: 1.4. Branches: 0.7 + 0.9 = 1.6. Average: 0.42 + 0.32 + 0.50 = 1.24. A common slip is a branch penalty of 1 instead of 2, which gives a branch CPI of 1.3 and an average of 1.18.
```

## Step 2: The clock period is set by the slowest stage

Every stage gets the same clock period, so Tc is the delay of the *slowest* stage, plus its register overhead ([How fast can the clock go?](#/m3-time-2)). Slide 40 lists the five stages:

```text
 stage       path                                     with the slides' delays            ps
 Fetch       tpcq + tmem + tsetup                     40 + 200 + 50                     290
 Decode      2 (tRFread + tsetup)                     2 (100 + 50)                      300
 Execute     tpcq + 4 tmux + tALU + tAND-OR + tsetup  40 + 4(30) + 120 + 20 + 50        350   <- slowest
 Memory      tpcq + tmem + tsetup                     40 + 200 + 50                     290
 Writeback   2 (tpcq + tmux + tRFsetup)               2 (40 + 30 + 60)                  260
```

So Tc = 350 ps. Two stages are doubled. The register file is written in the first half of each cycle and read in the second ([Data hazards](#/m7-haz-1)), so a register-file read in Decode and a write in Writeback each get only half the period: their work must fit twice into Tc. Execute's four muxes are the Result mux (inside Writeback, feeding a forward), the forwarding mux, the SrcB mux and the PC mux; the textbook's worst case is a branch that needs a value forwarded from Writeback.

```quiz
Why does the Decode stage count as 2 (tRFread + tsetup) instead of tRFread + tsetup?

- [ ] Decode reads two registers, rs1 and rs2, and the register file reads them one after the other. :: The register file has two read ports, so rs1 and rs2 are read at the same time.
- [x] The register file is written in the first half of the cycle, so the read gets only the second half.
- [ ] In Decode the control unit runs first and the register file second, so their delays add up twice. :: The control unit and the register-file read happen side by side, not one after the other.
- [ ] The register file is slower than the memories, so the textbook doubles its delay as a safety margin. :: It is no margin. Half a period has to hold one full read, so the period must hold two.

> The half-cycle trick makes the write in the first half and the read in the second. That leaves the read 0.5 Tc, so Tc must be at least twice the read path: 2 × (100 + 50) = 300 ps. Here that's still below Execute's 350 ps, so the trick costs nothing in this design.
```

```code
title: The pipelined clock period
lang: c
hint: Press Check. The starter returns only the Execute stage, so a slow memory or register file doesn't change Tc.
hint: Compute all five stage delays from the table above and return the largest.
hint: `int f = tpcq + tmem + tsetup; int d = 2 * (trfread + tsetup); int e = tpcq + 4 * tmux + talu + tandor + tsetup; int w = 2 * (tpcq + tmux + trfsetup);` then the largest of f, d, e, f (Memory equals Fetch here) and w.
Write `int tc_pipe(int tpcq, int tsetup, int tmux, int tandor, int talu, int tmem, int trfread, int trfsetup)`: the pipelined clock period in ps, the largest of the five stage delays.

~~~starter
int tc_pipe(int tpcq, int tsetup, int tmux, int tandor, int talu, int tmem, int trfread, int trfsetup) {
  return tpcq + 4 * tmux + talu + tandor + tsetup;
}
~~~
~~~check
CHECK("slides' delays: Execute 350", 350, tc_pipe(40, 50, 30, 20, 120, 200, 100, 60));
CHECK("memory 300 ps: Fetch and Memory 390", 390, tc_pipe(40, 50, 30, 20, 120, 300, 100, 60));
CHECK("register file read 160 ps: Decode 2(160 + 50) = 420", 420, tc_pipe(40, 50, 30, 20, 120, 200, 160, 60));
CHECK("register file setup 200 ps: Writeback 2(40 + 30 + 200) = 540", 540, tc_pipe(40, 50, 30, 20, 120, 200, 100, 200));
CHECK("ALU 60 ps: Decode 300 is now the slowest", 300, tc_pipe(40, 50, 30, 20, 60, 200, 100, 60));
~~~
~~~solution
int tc_pipe(int tpcq, int tsetup, int tmux, int tandor, int talu, int tmem, int trfread, int trfsetup) {
  int f = tpcq + tmem + tsetup;                         // Fetch (and Memory)
  int d = 2 * (trfread + tsetup);                       // Decode: half a cycle
  int e = tpcq + 4 * tmux + talu + tandor + tsetup;     // Execute
  int w = 2 * (tpcq + tmux + trfsetup);                 // Writeback: half a cycle
  int tc = f;
  if (d > tc) tc = d;
  if (e > tc) tc = e;
  if (w > tc) tc = w;
  return tc;
}
~~~
```

## Step 3: All three processors

The time for 100 billion instructions:

```text
 pipelined:     100 × 10^9 × 1.23 × 350 ps  = 43.05 s   (the slides say 43)
 single-cycle:  100 × 10^9 × 1    × 750 ps  = 75 s
 multicycle:    100 × 10^9 × 4.12 × 375 ps  = 154.5 s   (the slides say 155)

 speedup over single-cycle = 75 / time:   single 1,   multicycle 0.485 (slides 0.5),   pipelined 1.74 (slides 1.7)
```

The pipeline wins, but by 1.74, not the 5 you might hope for from five stages. Three things eat the gain. Hazards push the CPI up from 1 to 1.23. The stages are unequal: Execute needs 350 ps while Writeback needs only 260. And each stage pays the register overhead tpcq + tsetup = 90 ps on its own, where the single-cycle processor paid it once.

The code below uses `exec_ps` from [Multicycle performance](#/m7-multi-6), given.

```code
title: Speedup of one design over another
lang: c
hint: Press Check. The starter compares the clock periods only and ignores the CPI.
hint: Compute both times with `exec_ps`, then base time × 100 / new time.
hint: `return exec_ps(n, cpi_base, tc_base) * 100 / exec_ps(n, cpi_new, tc_new);`
Write `long long speedup_x100(long long n, int cpi_base, int tc_base, int cpi_new, int tc_new)`: how many times faster the new design runs `n` instructions than the base design, times 100 (rounded down). CPIs are given times 100, periods in ps.

~~~starter
long long exec_ps(long long n, int cpi_x100, int tc_ps) {
  return n * cpi_x100 * tc_ps / 100;
}

long long speedup_x100(long long n, int cpi_base, int tc_base, int cpi_new, int tc_new) {
  return (long long)tc_base * 100 / tc_new;
}
~~~
~~~check
CHECK("pipelined over single-cycle (slides: 1.7)", 174LL, speedup_x100(100000000000LL, 100, 750, 123, 350));
CHECK("multicycle over single-cycle (slides: 0.5)", 48LL, speedup_x100(100000000000LL, 100, 750, 412, 375));
CHECK("pipelined over multicycle", 358LL, speedup_x100(100000000000LL, 412, 375, 123, 350));
CHECK("an ideal pipeline (CPI 1.00, 350 ps) over single-cycle", 214LL, speedup_x100(100000000000LL, 100, 750, 100, 350));
CHECK("same design: 1.00", 100LL, speedup_x100(1000LL, 123, 350, 123, 350));
~~~
~~~solution
long long exec_ps(long long n, int cpi_x100, int tc_ps) {
  return n * cpi_x100 * tc_ps / 100;
}

long long speedup_x100(long long n, int cpi_base, int tc_base, int cpi_new, int tc_new) {
  return exec_ps(n, cpi_base, tc_base) * 100 / exec_ps(n, cpi_new, tc_new);
}
~~~
```

```quiz
Suppose a better branch predictor cuts the mispredicted branches from 50% to 10%, with everything else as on slide 39 (Tc still 350 ps). How many seconds do 100 billion instructions take now? Type a decimal number.

= 39.41
= 39.410
hint: First the new CPI. A branch now costs 0.9 × 1 + 0.1 × 3 = 1.2.
hint: CPI = 0.25 × 1.4 + 0.10 + 0.13 × 1.2 + 0.52 = 1.126. Time = 100 × 10^9 × 1.126 × 350 ps.

> Branches: 1.2 instead of 2. CPI = 0.35 + 0.10 + 0.156 + 0.52 = 1.126. Time = 100 × 10^9 × 1.126 × 350 × 10^-12 s = 39.41 s.
```

## Step 4: Why not 100 stages?

If five stages beat one, why not cut the work into many more? A shorter stage means a faster clock. With N equal stages, each one holds 1/N of the logic, but each still pays the full register overhead:

```text
 Tc(N) = path / N + overhead        (path = 700 ps of logic, overhead = tpcq + tsetup = 90 ps)

 N:       1     2     5    10    20    50   100
 Tc:    790   440   230   160   125   104    97      (whole ps, rounded down)
```

Going from 1 to 10 stages cuts Tc from 790 to 160 ps. Going from 10 to 100 cuts it only from 160 to 97: the logic part shrinks towards 0, but the 90 ps overhead never does. Slide 47 gives four limits: **pipeline hazards** (more stages means more instructions in flight, so more stalls, and a branch decided later flushes more instructions), **sequencing overhead** (the 90 ps per stage), **power** (more registers, clocked faster) and **cost** (more registers and hazard logic). Real designs use 10 to 20 stages.

```code
title: Clock period for N stages
lang: c
hint: Press Check. The starter divides the overhead between the stages as well, but every stage has its own registers.
hint: Only the logic is split N ways. Each stage adds the whole overhead. C's integer division rounds down, which is fine here.
hint: `return path / n + overhead;`
Write `int tc_nstage(int path, int overhead, int n)`: the clock period in ps when `path` ps of logic is split into `n` equal stages, each with `overhead` ps of register overhead. Round down to whole ps.

~~~starter
int tc_nstage(int path, int overhead, int n) {
  return (path + overhead) / n;
}
~~~
~~~check
CHECK("700 ps, 90 ps, 1 stage (single-cycle)", 790, tc_nstage(700, 90, 1));
CHECK("700 ps, 90 ps, 5 stages", 230, tc_nstage(700, 90, 5));
CHECK("700 ps, 90 ps, 10 stages", 160, tc_nstage(700, 90, 10));
CHECK("700 ps, 90 ps, 100 stages", 97, tc_nstage(700, 90, 100));
CHECK("750 ps, 90 ps, 8 stages (Example 7.11)", 183, tc_nstage(750, 90, 8));
~~~
~~~solution
int tc_nstage(int path, int overhead, int n) {
  return path / n + overhead;   // the logic splits, the overhead doesn't
}
~~~
```

```quiz
From DDCA Question 7.2 (the textbook gives no solution; compare with the model answer below): "If additional pipeline stages allow a processor to go faster, why don't processors have 100 pipeline stages?" Select every reason that is true.

- [x] Every stage adds its own register overhead, so Tc can never drop below tpcq + tsetup.
- [x] With more stages a branch is decided later, so each misprediction flushes more instructions.
- [x] More pipeline registers switching at a faster clock use more power.
- [ ] Each stage needs its own copy of the instruction memory, so 100 stages would need 100 memories. :: Only the Fetch stage reads instruction memory. More stages split the logic further; they don't copy the memories.
- [x] More stages need more registers and a bigger hazard unit, which cost chip area.

> Model answer: more stages shorten the logic per stage, but (1) each stage pays the full sequencing overhead (tpcq + tsetup), so Tc approaches that floor and stops improving; (2) more instructions are in flight, so more of them depend on unfinished results and stall, and a later branch decision flushes more, raising the CPI; (3) more registers clocked faster burn more power; (4) the extra registers and hazard logic cost area. Time per instruction is CPI × Tc, and past about 10 to 20 stages the rising CPI outweighs the shrinking Tc.
```

## Step 5: Put it together

Example 7.11 in the textbook combines both effects. Split a 750 ps path into N stages with 90 ps overhead each. Start from the 5-stage CPI, and say each extra stage adds 0.1 to the CPI (more stalls and longer flushes). The time per instruction is CPI × Tc.

One note on the numbers. The textbook's wording starts from a CPI of 1.25, but its answers (295 ps at 5 stages, 281 ps at 8) only come out with 1.23, the slides' CPI. With 1.25 they would be 300 ps and 285 ps. The best N is 8 either way. This page uses 1.23 so its table matches the textbook's answers:

```text
 N:          5      6      7      8      9     10     12
 Tc (ps):  240    215    197.1  183.8  173.3  165    152.5
 CPI:      1.23   1.33   1.43   1.53   1.63   1.73   1.93
 CPI × Tc: 295.2  286.0  281.9  281.1  282.5  285.5  294.3   <- best at N = 8
```

The best is 8 stages, and it is only 5% better than 5 stages. The curve is almost flat from 7 to 10.

```code
title: The best number of stages
lang: c
hint: Press Check. The starter always answers 5.
hint: Loop n from 5 to `max_n`. For each, the time is (path + overhead × n) / n × (cpi5_x100 + add_x100 × (n - 5)). Keep the n with the smallest time. Multiply before you divide, in `long long`.
hint: `long long t = (long long)(path + overhead * n) * (cpi5_x100 + add_x100 * (n - 5)) * 1000 / n;` and keep `best` and `best_t`, updating when `t < best_t`.
Write `int best_stages(int path, int overhead, int cpi5_x100, int add_x100, int max_n)`: the number of stages n, from 5 to `max_n`, with the smallest time per instruction. The CPI is `cpi5_x100` / 100 at 5 stages and grows by `add_x100` / 100 per extra stage.

~~~starter
int best_stages(int path, int overhead, int cpi5_x100, int add_x100, int max_n) {
  return 5;
}
~~~
~~~check
CHECK("Example 7.11: 750 ps, 90 ps, CPI 1.23 + 0.1 per stage", 8, best_stages(750, 90, 123, 10, 20));
CHECK("a 1000 ps path", 9, best_stages(1000, 90, 123, 10, 20));
CHECK("CPI grows by only 0.05 per stage", 13, best_stages(750, 90, 123, 5, 30));
CHECK("CPI doesn't grow at all: the deepest wins", 20, best_stages(750, 90, 123, 0, 20));
CHECK("CPI grows by 0.2 per stage: 5 is best", 5, best_stages(750, 90, 123, 20, 20));
~~~
~~~solution
int best_stages(int path, int overhead, int cpi5_x100, int add_x100, int max_n) {
  int best = 5;
  long long best_t = -1;
  for (int n = 5; n <= max_n; n++) {
    long long t = (long long)(path + overhead * n) * (cpi5_x100 + add_x100 * (n - 5)) * 1000 / n;
    if (best_t < 0 || t < best_t) {
      best = n;
      best_t = t;
    }
  }
  return best;
}
~~~
```

```quiz
With the same model (90 ps overhead, CPI 1.23 at 5 stages, +0.1 per extra stage) but a longer 1000 ps path, which number of stages is fastest? Type a number.

= 9
hint: A longer path means each extra stage saves more logic delay before the overhead takes over.
hint: Compare CPI × Tc for 8, 9 and 10 stages: (1000/n + 90) × (1.23 + 0.1(n - 5)).

> n = 8: 215 × 1.53 = 329.0 ps. n = 9: 201.1 × 1.63 = 327.8 ps. n = 10: 190 × 1.73 = 328.7 ps. So 9 is best, one more than for 750 ps: the more logic there is to split, the deeper the best pipeline. Still, the three are within about 1 ps of each other: past a point, more stages buy almost nothing.
```

## Recap

- Pipelined CPI = 1 plus the lost cycles: a used-next `lw` costs 1 extra, a mispredicted branch or a jump 2 extra. Slide 39's mix gives 1.4 for loads, 2 for branches, 1.23 overall.
- Tc is the slowest stage. Decode and Writeback count double because the register file is written and read in halves of one cycle. With the slides' delays Execute wins: Tc = 350 ps.
- 100 billion instructions: 43 s pipelined, 75 s single-cycle, 155 s multicycle. A speedup of 1.7, not 5, because of hazards, unequal stages and per-stage overhead.
- More stages shorten Tc only down to the register overhead, while hazards raise the CPI, and power and cost grow. The best is usually around 10 to 20 stages; in Example 7.11 it is 8.
