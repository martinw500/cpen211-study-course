# Multicycle performance

```video
UTUOhh2uQzM | DDCA Ch7 - Part 12: Multicycle Processor Performance · Sarah Harris · 5 min
```

By the end of this lesson you can work out how long a program takes on the multicycle processor: count its cycles, average them into a CPI, find the clock period from the slowest single cycle, and compare the result with the single-cycle processor.

The plan from [Why break an instruction into steps?](#/m7-multi-1) was short cycles, and fewer of them for simple instructions. Now the design is finished, so the hope can be measured. The measure is the one from [How long does a program take?](#/m7-ctrl-5):

```text
 execution time = (number of instructions) x CPI x Tc
```

**CPI** (cycles per instruction) is the average number of clock cycles one instruction takes, and **Tc** is the clock period. The single-cycle processor has CPI = 1 and Tc = 750 ps. The multicycle processor makes Tc smaller and CPI bigger. Which effect wins?

## Step 1: Count the cycles

Each instruction takes one cycle per FSM state it visits, from Fetch until the FSM is back at Fetch. From the complete FSM in [Adding I-type and jal to the FSM](#/m7-multi-5):

```text
 instruction        states                                      cycles
 beq                Fetch Decode BEQ                             3
 R-type (add, or)   Fetch Decode ExecuteR ALUWB                  4
 I-type (addi)      Fetch Decode ExecuteI ALUWB                  4
 sw                 Fetch Decode MemAdr MemWr                    4
 jal                Fetch Decode JAL ALUWB                       4
 lw                 Fetch Decode MemAdr MemRead MemWB            5
```

A program's total time in cycles is the sum over every instruction it *runs*. Here is the first pass through Lecture 19's example program, cycle numbers counted from the `lw`'s Fetch:

```text
 PC       instruction          cycles   runs in cycles
 0x1000   lw  x6, -4(x9)       5        1-5
 0x1004   sw  x6, 8(x9)        4        6-9
 0x1008   or  x4, x5, x6       4        10-13
 0x100C   beq x4, x4, L7       3        14-16
```

The edge at the end of cycle 16 loads 0x1000 into the PC (the `beq` is taken), so cycle 17 is the `lw`'s Fetch again.

```code
title: Total cycles for a mix
lang: c
hint: Press Check. The starter gives every instruction 4 cycles. That is right for `sw`, ALU instructions and `jal`, but `lw` takes 5 and `beq` takes 3.
hint: One term per instruction type: its count times its cycles from the table.
hint: `return 5 * lw + 4 * sw + 4 * alu + 3 * beq + 4 * jal;`
Write `multicycles(lw, sw, alu, beq, jal)`: the total number of cycles the multicycle processor takes to run `lw` loads, `sw` stores, `alu` R-type or I-type ALU instructions, `beq` branches and `jal` jumps.

~~~starter
int multicycles(int lw, int sw, int alu, int beq, int jal) {
  return 4 * (lw + sw + alu + beq + jal);
}
~~~
~~~check
CHECK("Lecture 19 program, one pass: 1 lw, 1 sw, 1 or, 1 beq", 16, multicycles(1, 1, 1, 1, 0));
CHECK("2 lw, 1 sw, 3 addi, 2 beq", 32, multicycles(2, 1, 3, 2, 0));
CHECK("one lw alone", 5, multicycles(1, 0, 0, 0, 0));
CHECK("one beq alone", 3, multicycles(0, 0, 0, 1, 0));
CHECK("one jal alone (Fetch Decode JAL ALUWB)", 4, multicycles(0, 0, 0, 0, 1));
CHECK("6 addi, 6 branches, 5 jal", 62, multicycles(0, 0, 6, 6, 5));
~~~
~~~solution
int multicycles(int lw, int sw, int alu, int beq, int jal) {
  return 5 * lw + 4 * sw + 4 * alu + 3 * beq + 4 * jal;
}
~~~
```

## Step 2: CPI is a weighted average

Total cycles divided by instructions run gives the CPI. For a big program, nobody counts instructions one by one. They measure the **mix**: what fraction of the instructions are loads, stores, branches and so on. The slides use the SPECINT2000 benchmark, a set of real integer programs:

```text
 type        fraction   cycles   contribution
 lw          0.25       5        1.25
 sw          0.10       4        0.40
 beq         0.13       3        0.39
 R-type      0.52       4        2.08
                                 ----
                        CPI  =   4.12
```

Each type adds (its fraction) × (its cycles). That is an average where each cycle count counts as much as the instruction is used: a **weighted average**. The plain average of 3, 4 and 5 would be 4, but this mix runs more 4- and 5-cycle instructions than 3-cycle ones, so the CPI is a little above 4. (The textbook's Example 7.7 splits the same programs into 11% branches and 2% jumps, which gives 4.14. Both round to the same execution time below.)

The mix must be the **dynamic** mix: the instructions the CPU actually runs, counted at run time. The lecture put it this way: "it's the dynamic mix not the static mix. The static mix is what you print out on your program listing." A loop body written once in the listing may run a thousand times.

```quiz
A program listing has 20 instructions. 3 of them are `lw` instructions before a loop. The loop body is 4 `add` instructions and 1 `beq`, and it runs 1000 times. Which instructions decide this program's CPI?

- [ ] All 20 equally, because each one is written once in the program listing. :: That is the static mix, the listing. The CPU runs the loop's instructions 1000 times each and most of the others once.
- [x] Mostly the 5 loop instructions, since nearly every instruction run is one of them.
- [ ] Mostly the 3 `lw` instructions, because at 5 cycles each they are the slowest ones. :: Each `lw` runs once: 15 cycles. The loop runs 5000 instructions and about 19000 cycles, so the `lw`s barely move the average.
- [ ] Only the `beq`, because the branch decides how many times the loop runs. :: The branch decides how many instructions run, but the 4 `add`s run just as often and take more cycles each.

> CPI is total cycles over the instructions that actually run. Of the 5000-plus instructions run, 5000 are loop instructions (4 `add` at 4 cycles, 1 `beq` at 3), so the CPI is close to (4 × 4 + 3) / 5 = 3.8. That is why speeding up instructions inside loops matters most.
```

```code
title: CPI from a mix
lang: c
hint: Press Check. The starter averages 3, 4 and 5 and ignores the mix, so it always says 4.00.
hint: Each type contributes (its percent) × (its cycles). Percent × cycles is already CPI × 100 when the percents add up to 100.
hint: `return 5 * lw + 4 * (sw + alu + jal) + 3 * beq;`
The mix is given in whole percents that add up to 100. Write `cpi_x100(lw, sw, alu, beq, jal)`: the multicycle CPI times 100, so 4.12 is returned as 412. (Integers keep the arithmetic exact.)

~~~starter
int cpi_x100(int lw, int sw, int alu, int beq, int jal) {
  return (3 + 4 + 5) * 100 / 3;
}
~~~
~~~check
CHECK("slides' SPECINT2000 mix: 25 lw, 10 sw, 52 R, 13 beq", 412, cpi_x100(25, 10, 52, 13, 0));
CHECK("textbook mix: 25 lw, 10 sw, 52 ALU, 11 beq, 2 jal", 414, cpi_x100(25, 10, 52, 11, 2));
CHECK("branch-heavy: 20 lw, 10 sw, 40 ALU, 30 beq", 390, cpi_x100(20, 10, 40, 30, 0));
CHECK("only lw", 500, cpi_x100(100, 0, 0, 0, 0));
CHECK("only beq", 300, cpi_x100(0, 0, 0, 100, 0));
CHECK("only jal (4 cycles, not 3)", 400, cpi_x100(0, 0, 0, 0, 100));
~~~
~~~solution
int cpi_x100(int lw, int sw, int alu, int beq, int jal) {
  return 5 * lw + 4 * (sw + alu + jal) + 3 * beq;
}
~~~
```

## Step 3: A whole program: DDCA Exercise 7.23

From DDCA Exercise 7.23:

> How many cycles are required to run the following program on the multicycle RISC-V processor? What is the CPI of this program?

```asm
      addi s0, zero, 5       # result = 5
L1:
      bge  zero, s0, Done    # if result <= 0, exit loop
      addi s0, s0, -1        # result = result - 1
      j    L1
Done:
```

Two notes before counting. `j L1` is a pseudoinstruction for `jal x0, L1`: a `jal` that throws away its return address, so it takes `jal`'s 4 cycles. `bge` is not one of the instructions the FSM in this unit handles, but it is a branch like `beq`: compare in the ALU, then maybe load the target into the PC. Count it as 3 cycles, as the official solution does.

Now trace the dynamic instruction stream. The `bge` runs once for each value of s0 that is tested: 5, 4, 3, 2, 1 (not taken) and 0 (taken, exit).

```text
 s0 tested   instructions run           cycles
 (start)     addi                        4
 5           bge (not taken) addi j      3 + 4 + 4 = 11
 4           bge addi j                  11
 3           bge addi j                  11
 2           bge addi j                  11
 1           bge addi j                  11
 0           bge (taken, to Done)        3
```

```quiz
How many clock cycles does the Exercise 7.23 program take, from the first `addi`'s Fetch to the last cycle of the final `bge`? Type a number.

= 62
hint: Use the table: 4 for the first `addi`, then five passes of 11, then one last `bge`.
hint: 4 + 5 × 11 + 3.

> 4 + 55 + 3 = 62 cycles. The official solution counts it by type: 6 `addi` × 4 + 6 `bge` × 3 + 5 `jal` × 4 = 24 + 18 + 20 = 62. A common slip is to stop at five `bge`s. The sixth one, the test that finds s0 = 0, still runs and still takes 3 cycles.
```

```code
title: Cycles for any starting value
lang: c
hint: Press Check. The starter counts only five passes of the loop body and forgets the `addi` before the loop and the final `bge` that exits.
hint: The first `addi` is 4 cycles. Each pass where s0 > 0 is `bge` + `addi` + `j` = 11 cycles. The last `bge` is 3. If `start` ≤ 0, there are no passes at all.
hint: `int passes = start > 0 ? start : 0; return 4 + 11 * passes + 3;`
Change the 5 in the program's first line to `start`. Write `countdown_cycles(start)`: the number of cycles the program takes on the multicycle processor. Remember what `bge zero, s0, Done` does when s0 starts at 0 or below.

~~~starter
int countdown_cycles(int start) {
  return 11 * start;
}
~~~
~~~check
CHECK("start = 5 (Exercise 7.23)", 62, countdown_cycles(5));
CHECK("start = 1: addi, one pass, final bge", 18, countdown_cycles(1));
CHECK("start = 0: addi, bge taken at once", 7, countdown_cycles(0));
CHECK("start = -3: 0 >= -3, so bge is taken at once", 7, countdown_cycles(-3));
CHECK("start = 100", 1107, countdown_cycles(100));
~~~
~~~solution
int countdown_cycles(int start) {
  int passes = start > 0 ? start : 0;
  return 4 + 11 * passes + 3;
}
~~~
```

The second question in the exercise is the CPI. The program runs 17 instructions (6 `addi`, 6 `bge`, 5 `j`) in 62 cycles, so CPI = 62 / 17 = 3.65. It is below 4 because a third of the instructions run are 3-cycle branches and there are no 5-cycle loads.

## Step 4: The clock period: the slowest single cycle

Now the other factor, Tc. It is the same rule as in [How fast can the clock go?](#/m3-time-2): Tc ≥ tpcq + tpd + tsetup, where tpd is the longest combinational path from one register to the next. The difference is that the multicycle processor runs a new path every cycle. Tc must fit the slowest path of *any* state.

Each state was designed to use at most one slow part: the memory, the register file or the ALU. The textbook assumes the register file is faster than the memory, and writing the memory is faster than reading it. That leaves two candidates, both drawn on slide 52:

```figure
circuit
Path 1, Fetch's PC + 4
a = [PC / register]
b = [SrcA / mux] a
c = [ALU] b
d = [Result / mux] c
e = [PC / register] d
```

```figure
circuit
Path 2, MemRead's memory read
a = [ALUOut / register]
b = [Result / mux] a
c = [Adr / mux] b
d = [memory] c
e = [Data / register] d
```

There is one more delay on both. At the clock edge, the FSM's state register changes too. Its output logic needs **tdec** to produce the new mux selects and ALUControl. The data reaches the first mux after only tpcq, but it can't pass through until the select is right, which is at tpcq + tdec. So both paths start with tpcq + tdec, then go through two muxes:

```text
 Tc_multi = tpcq + tdec + 2 tmux + max(tALU, tmem) + tsetup
```

With the course's delay table (tpcq 40, tdec 25, tmux 30, tALU 120, tmem 200, tsetup 50, all in ps):

```text
 Path 1 (ALU):     40 + 25 + 30 + 120 + 30 + 50 = 295 ps
 Path 2 (memory):  40 + 25 + 30 + 30 + 200 + 50 = 375 ps   <- the slowest: Tc = 375 ps
```

So every cycle is 375 ps, even a Decode cycle that only reads the register file.

```quiz
Why is it max(tALU, tmem) in the formula, and not tALU + tmem as in the single-cycle `lw` path?

- [x] No state uses both: ALUOut catches the address, and the memory uses it a cycle later.
- [ ] The ALU and the memory work at the same time on one path, so their two delays overlap. :: They are on two different paths in two different states. On one path they would add.
- [ ] The memory delay already includes the time the ALU took to compute the address. :: tmem is just the memory's own read delay. The address comes from ALUOut, which was loaded at an earlier edge.
- [ ] Writing memory is faster than reading it, so the ALU's delay can hide inside the write. :: That assumption only rules out MemWr as the slowest state. It says nothing about adding the ALU.

> In the single-cycle `lw`, one path runs register file, then ALU, then memory, all in one period, so their delays add. In the multicycle design, MemAdr ends with the address caught in ALUOut, and MemRead starts from that register. A register on the path cuts it in two. Each cycle pays for only one of the slow parts, so Tc is set by the slower one alone.
```

```code
title: The multicycle clock period
lang: c
hint: Press Check. The starter adds the ALU and the memory delay, as if both were on one path, and has only one mux.
hint: Two muxes on each path, and only the slower of the ALU or the memory: `talu > tmem ? talu : tmem`.
hint: `return tpcq + tdec + 2 * tmux + (talu > tmem ? talu : tmem) + tsetup;`
Write `tc_multi(tpcq, tdec, tmux, talu, tmem, tsetup)`: the multicycle clock period in ps, from the formula above.

~~~starter
int tc_multi(int tpcq, int tdec, int tmux, int talu, int tmem, int tsetup) {
  return tpcq + tdec + tmux + talu + tmem + tsetup;
}
~~~
~~~check
CHECK("course table: 40, 25, 30, 120, 200, 50", 375, tc_multi(40, 25, 30, 120, 200, 50));
CHECK("a slow ALU (250 ps) sets the period", 425, tc_multi(40, 25, 30, 250, 200, 50));
CHECK("a fast memory (100 ps): the ALU path wins", 295, tc_multi(40, 25, 30, 120, 100, 50));
CHECK("slower muxes (50 ps) count twice", 415, tc_multi(40, 25, 50, 120, 200, 50));
CHECK("a slower decoder (60 ps)", 410, tc_multi(40, 60, 30, 120, 200, 50));
~~~
~~~solution
int tc_multi(int tpcq, int tdec, int tmux, int talu, int tmem, int tsetup) {
  return tpcq + tdec + 2 * tmux + (talu > tmem ? talu : tmem) + tsetup;
}
~~~
```

## Step 5: Put it together: was it worth it?

The slides' example: a program of 100 billion instructions with the SPECINT2000 mix.

```text
 multicycle:    100 x 10^9 x 4.12 x 375 ps = 154.5 s   (the slides round to 155 s)
 single-cycle:  100 x 10^9 x 1    x 750 ps =  75 s
```

The multicycle processor is about **twice as slow**. The clock is twice as fast (375 ps against 750), but each instruction takes about four cycles instead of one. The instructor's verdict at the end of Lecture 20: "Although our clock speed is twice as fast, it ends up being twice as slow because it's four cycles per instruction on average instead of one." All that work, he added, only let the design share one adder three ways. "I'm disappointed."

Why didn't splitting `lw` into five steps make the period five times shorter?

- **The steps aren't equal.** The memory step needs 200 ps, the ALU step 120 ps. Every cycle gets the memory's time, even one that only uses the ALU.
- **Overhead is paid every cycle.** tpcq + tsetup = 90 ps, plus tdec and two muxes, come with every one of the four or five cycles. In the single-cycle design they came once per instruction.

What the multicycle design did buy is cheaper hardware: one memory instead of two, and one ALU instead of an ALU plus two adders. It pays for that with six nonarchitectural registers and bigger muxes.

```code
title: Execution time in picoseconds
lang: c
hint: Press Check. The starter assumes one cycle per instruction, which is the single-cycle CPI, not the multicycle one.
hint: Time = n × CPI × Tc, and the CPI is given times 100. Multiply everything first and divide by 100 last, so no fraction is lost to integer division.
hint: `return n * cpi_x100 * tc_ps / 100;`
Write `exec_ps(n, cpi_x100, tc_ps)`: the execution time in ps of `n` instructions at a CPI of `cpi_x100` / 100 and a clock period of `tc_ps` ps. `n` is a `long long` because 100 billion doesn't fit in an `int`.

~~~starter
long long exec_ps(long long n, int cpi_x100, int tc_ps) {
  return n * tc_ps;
}
~~~
~~~check
CHECK("multicycle: 100e9 instr, CPI 4.12, 375 ps = 154.5 s", 154500000000000LL, exec_ps(100000000000LL, 412, 375));
CHECK("single-cycle: 100e9 instr, CPI 1.00, 750 ps = 75 s", 75000000000000LL, exec_ps(100000000000LL, 100, 750));
CHECK("textbook CPI 4.14: 155.25 s", 155250000000000LL, exec_ps(100000000000LL, 414, 375));
CHECK("Exercise 7.23: 17 instr at CPI 3.65 is about 62 cycles x 375", 23268LL, exec_ps(17, 365, 375));
CHECK("7 instr, CPI 4.12, 375 ps (divide last)", 10815LL, exec_ps(7, 412, 375));
~~~
~~~solution
long long exec_ps(long long n, int cpi_x100, int tc_ps) {
  return n * cpi_x100 * tc_ps / 100;
}
~~~
```

```quiz
Keep the CPI at 4.12. What is the longest clock period, in whole ps, at which the multicycle processor would beat the single-cycle processor's 750 ps per instruction? Type a number.

= 182
= 182 ps
hint: The multicycle processor wins when 4.12 × Tc < 750.
hint: 750 ÷ 4.12 = 182.04, and Tc must be a whole number of ps below that.

> 4.12 × 182 = 749.8 ps per instruction, just under 750. 183 ps would give 754 ps, slower. That is less than half of today's 375 ps, and the memory read alone takes 200 ps. With this memory, no amount of FSM tuning gets there.
```

```quiz
The 200 ps memory read sets Tc = 375 ps. Which change would make the multicycle processor faster than the single-cycle one?

- [ ] Give the multicycle processor a faster ALU, so the PC + 4 cycle in Fetch gets shorter. :: The ALU path (295 ps) is already not the slowest. Tc stays 375 ps, set by the memory path.
- [ ] Merge MemRead and MemWB into one state, so `lw` takes only 4 cycles. :: Then one cycle has the memory and the register-file write in a row, and Tc grows. Even at a CPI of 3.87 and 375 ps it's about 145 s.
- [ ] Remove the decoder delay by computing the control signals one cycle early. :: That saves 25 ps, giving 350 ps × 4.12 = 1442 ps per instruction, still worse than 750.
- [x] Fetch the next instruction while this one is still in a later step.

> To beat 750 ps per instruction at Tc ≈ 375 ps, the processor needs a CPI near 1, not near 4. Tweaking the delays or merging states can't get there. Having several instructions in flight at once, each in a different step, can: that is pipelining, the next unit ([Overlapping instructions](#/m7-pipe-1)). It keeps the short cycle and still finishes about one instruction per cycle.
```

## Recap

- Execution time = instructions × CPI × Tc. The multicycle design lowers Tc and raises CPI.
- Cycles per instruction come from the FSM: `beq` 3; R-type, I-type, `sw` and `jal` 4; `lw` 5.
- CPI is a weighted average over the **dynamic** mix (instructions actually run, loops counted every time): SPECINT2000 gives 4.12. Exercise 7.23 runs 17 instructions in 62 cycles, CPI 3.65.
- Tc_multi = tpcq + tdec + 2tmux + max(tALU, tmem) + tsetup = 375 ps. The max is there because each state uses only one slow part, and the memory read is the slowest.
- 100 billion instructions: 154.5 s (about 155 s) against 75 s single-cycle. Unequal steps and the per-cycle overhead eat the gain. The win is cheaper hardware, not speed.
