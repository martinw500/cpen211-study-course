# The single-cycle critical path

```video
w82mNGranjA | DDCA Ch7 - Part 6: RISC-V Single-Cycle Performance · Sarah Harris · 6 min
```

By the end of this lesson you can find the longest path through the single-cycle processor, add its delays to get the clock period (750 ps), and say which part to speed up to make the processor faster.

The [last lesson](#/m7-ctrl-5) said a single-cycle processor's time is instructions x Tc, with CPI = 1. The only number left to find is Tc. It is set by the slowest path, as you saw in [Contamination delay and the critical path](#/m2-block-4).

## Step 1: One clock for every instruction

There is one clock, and every instruction gets exactly one period of it. So the period must be long enough for the *slowest* instruction. [How fast can the clock go?](#/m3-time-2) gave the rule for one register-to-register path: Tc is at least tpcq + tpd + tsetup (clock-to-Q of the first register, the logic in between, and the setup time of the next register). The whole processor is one such path: it starts at the PC register and ends at a register that is written at the next edge, the register file (or the PC itself).

```text
 instruction   path it needs                                 length (found in the next steps)
 lw            PC > IMem > RF > ALU > DMem > mux > RF              750 ps
 R-type        PC > IMem > RF > SrcB mux > ALU > mux > RF          580 ps
 beq           PC > IMem > RF > SrcB mux > ALU > AND-OR > mux > PC  shorter than lw (you add it up in the practice)
```

If the clock used 580 ps, a `lw` would not have finished when the edge came, and the register file would store a value that was still changing. So Tc = 750 ps for all of them: the longest path.

```code
title: The slowest path sets the clock
lang: c
hint: Press Check. The starter returns the first path every time.
hint: The clock period is the largest of the three lengths.
hint: `long long m = a; if (b > m) m = b; if (c > m) m = c; return m;`
Write `long long slowest(long long a, long long b, long long c)`: the clock period for a processor whose three kinds of instruction need paths of `a`, `b` and `c` picoseconds.

~~~starter
long long slowest(long long a, long long b, long long c) { return a; }
~~~
~~~check
CHECK("750, 580, 600: 750", 750, slowest(750, 580, 600));
CHECK("580, 750, 600: 750", 750, slowest(580, 750, 600));
CHECK("580, 600, 750: 750", 750, slowest(580, 600, 750));
CHECK("all equal: 100", 100, slowest(100, 100, 100));
~~~
~~~solution
long long slowest(long long a, long long b, long long c) {
  long long m = a;
  if (b > m) m = b;
  if (c > m) m = c;
  return m;
}
~~~
```

```quiz
Why can't the clock period be short for an R-type instruction and long for a `lw`?

- [ ] The register file can only be written at one speed, and it was designed for the `lw`. :: The register file accepts a write at any edge. The problem is when the edge arrives relative to the data.
- [x] The clock can't know which instruction comes next, so its period can't change from cycle to cycle.
- [ ] A shorter period would work for R-type, but the instruction memory is only fast enough for `lw` instructions, which sets the limit. :: The instruction memory is read the same way for every instruction. Its delay is one of the terms in both paths.
- [ ] The control unit needs the same time for every instruction, and it is the longest part. :: The control unit's decoder (25 ps here) is hidden behind the register file read for `lw`. It isn't the longest part.

> The clock is a fixed, steady signal. It isn't paused to see what instruction is running, and the next edge arrives after one period whatever happened. So the period has to be enough for the longest instruction, and shorter instructions just wait.
```

## Step 2: The lw path, term by term

Here are the delays the lecture uses (Table 7.7):

```text
 part                          symbol     delay
 register clock-to-Q (PC)      tpcq        40 ps
 memory read                   tmem       200 ps
 register file read            tRFread    100 ps
 register file setup           tRFsetup    60 ps
 ALU                           tALU       120 ps
 multiplexer                   tmux        30 ps
 decoder (control unit)        tdec        25 ps
 extend unit                   text        35 ps
 AND-OR gate                   tAND-OR     20 ps
 register setup                tsetup      50 ps
```

Follow a `lw` from the clock edge, adding as it goes:

```text
 time    what has just settled
   0     rising edge: the PC register starts to change
  40     PC is valid                       (+ tpcq 40)
 240     Instr is valid                    (+ instruction memory 200)
 340     RD1 is valid: register file read  (+ tRFread 100)
   (at the same time the extend path:  240 + tdec 25 + text 35 + tmux 30 = 330, it finishes first)
 460     ALUResult is valid                (+ tALU 120)
 660     ReadData is valid                 (+ data memory 200)
 690     Result is valid                   (+ result mux 30)
 750     the register file has seen it long enough to store it   (+ tRFsetup 60)
```

Two things in this chain need care. The memory delay appears *twice*, once to fetch the instruction and once to read the data. And two paths run side by side after the instruction arrives: the register file read (100 ps), and the immediate's path through the decoder, `extend` and the ALUSrc mux (25 + 35 + 30 = 90 ps). The ALU must wait for both, so only the longer one counts. 100 beats 90, so the register file read stays in the sum and the immediate's path drops out.

```code
title: The longer of two parallel paths
lang: c
hint: Press Check. The starter always returns the register file read time.
hint: The ALU waits for the slower of the two paths: the register file read, and tdec + text + tmux.
hint: `long long other = tdec + text + tmux; return trf > other ? trf : other;`
Write `long long rf_or_ext(long long trf, long long tdec, long long text, long long tmux)`: the time until both the register file output and the immediate are ready.

~~~starter
long long rf_or_ext(long long trf, long long tdec, long long text, long long tmux) {
  return trf;
}
~~~
~~~check
CHECK("Table 7.7: RF read 100 beats 25 + 35 + 30 = 90", 100, rf_or_ext(100, 25, 35, 30));
CHECK("a faster register file (80): the immediate path, 90, is the limit", 90, rf_or_ext(80, 25, 35, 30));
CHECK("a tie at 90", 90, rf_or_ext(90, 25, 35, 30));
CHECK("a slow decoder (60): 60 + 35 + 30 = 125 beats 100", 125, rf_or_ext(100, 60, 35, 30));
~~~
~~~solution
long long rf_or_ext(long long trf, long long tdec, long long text, long long tmux) {
  long long other = tdec + text + tmux;
  return trf > other ? trf : other;
}
~~~
```

```quiz
Add up the `lw` path from the table above. The terms are tpcq + tmem + tRFread + tALU + tmem + tmux + tRFsetup. What is Tc in picoseconds? Type a number.

= 750
hint: 40 + 200 + 100 + 120 + 200 + 30 + 60.
hint: Two memory delays, one for the instruction and one for the data: 400 in all.

> 40 + 200 + 100 + 120 + 200 + 30 + 60 = 750 ps. That is 1 / 750 ps = 1.33 GHz. (The lecture's recording says "about 1.2 GHz", but 1.33 is what the arithmetic gives.) For a program of 100 billion instructions: 100 x 10^9 x 750 ps = 75 s.
```

## Step 3: Other instructions are shorter

An R-type instruction doesn't use the data memory at all. Its path skips the second memory read: PC, instruction memory, register file read, ALU, result mux, register file setup. But look at the ALU's second input. For a `lw` it was the immediate, and the register file's RD1 went straight to SrcA. For an R-type, SrcB is RD2, and RD2 reaches the ALU *through the SrcB mux* (ALUSrc = 0 picks it). So the R-type path has one mux more before the ALU than you might expect.

The book and the slides add up only the `lw` path, so this R-type number is the lesson's own sum from Table 7.7. If you leave out the SrcB mux you get 550 ps, which is a common slip (and happens to equal the answer to Exercise 7.7 below, which is about something else).

```quiz
Add up the R-type path: tpcq + tmem + tRFread + tmux (the SrcB mux) + tALU + tmux (the result mux) + tRFsetup, with the values from the table. What is it, in picoseconds? Type a number.

= 580
hint: Seven terms: clock-to-Q, one memory read, the register file read, two muxes, the ALU and the register file setup.
hint: 40 + 200 + 100 + 30 + 120 + 30 + 60. (550 means you skipped the SrcB mux that RD2 passes through.)

> 40 + 200 + 100 + 30 + 120 + 30 + 60 = 580 ps. Compared with the `lw` (750), it loses the data memory read (200) but gains the SrcB mux (30), because for `lw` that mux was on the shorter, hidden immediate path. An R-type instruction would be happy with a 580 ps clock, but the clock is set by the `lw`.
```

So how much time does the single clock waste? Suppose a program is 25 `lw` and 75 R-type instructions. A processor that could give each instruction exactly its own period would take 25 x 750 + 75 x 580 = 62250 ps. The real single-cycle processor gives every instruction 750 ps: 100 x 750 = 75000 ps. The difference is time spent waiting.

```code
title: Time wasted by one clock
lang: c
hint: Press Check. The starter reports no waste.
hint: Single clock: every instruction takes the longer period. Ideal: each takes its own. The waste is the difference.
hint: `long long big = tc_lw > tc_r ? tc_lw : tc_r; return (n_lw + n_r) * big - (n_lw * tc_lw + n_r * tc_r);`
Write `long long wasted_ps(long long n_lw, long long n_r, long long tc_lw, long long tc_r)`: the time a single clock wastes compared with giving each instruction its own period.

~~~starter
long long wasted_ps(long long n_lw, long long n_r, long long tc_lw, long long tc_r) {
  return 0;
}
~~~
~~~check
CHECK("25 lw (750) + 75 R-type (580): 75000 - 62250", 12750, wasted_ps(25, 75, 750, 580));
CHECK("only lw: nothing wasted", 0, wasted_ps(40, 0, 750, 580));
CHECK("only R-type: each of 40 waits 170 ps", 6800, wasted_ps(0, 40, 750, 580));
CHECK("10 lw + 10 R-type: 20 x 750 - (7500 + 5800)", 1700, wasted_ps(10, 10, 750, 580));
~~~
~~~solution
long long wasted_ps(long long n_lw, long long n_r, long long tc_lw, long long tc_r) {
  long long big = tc_lw > tc_r ? tc_lw : tc_r;
  return (n_lw + n_r) * big - (n_lw * tc_lw + n_r * tc_r);
}
~~~
```

## Step 4: Which part to speed up?

To shorten Tc you speed up a part that is on the longest path. Speeding up a part that isn't on it changes nothing. Doubling the speed of a part removes half of its delay from the path. A part that appears twice on the path, like the memory, is removed twice.

```code
title: Halve one part
lang: c
hint: Press Check. The starter never halves anything.
hint: Start from the full path, `tpcq + 2 * tmem + trf + talu + tmux + tsetup`. Halving a part subtracts half its delay. The memory is in the sum twice, so halving it subtracts tmem.
hint: `unit` is 0 for tpcq, 1 for the memory, 2 for the register file, 3 for the ALU, 4 for the mux, 5 for the setup. Use a `switch (unit)` and subtract the saving.
Write `long long tc_halved(int unit, long long tpcq, long long tmem, long long trf, long long talu, long long tmux, long long tsetup)`: the `lw` path after halving the delay of the chosen part (both memories are halved together).

~~~starter
long long tc_halved(int unit, long long tpcq, long long tmem, long long trf,
                    long long talu, long long tmux, long long tsetup) {
  return tpcq + 2 * tmem + trf + talu + tmux + tsetup;
}
~~~
~~~check
CHECK("halve tpcq (40): 750 - 20", 730, tc_halved(0, 40, 200, 100, 120, 30, 60));
CHECK("halve the memories (200 -> 100, twice): 550", 550, tc_halved(1, 40, 200, 100, 120, 30, 60));
CHECK("halve the register file read: 750 - 50", 700, tc_halved(2, 40, 200, 100, 120, 30, 60));
CHECK("halve the ALU: 750 - 60", 690, tc_halved(3, 40, 200, 100, 120, 30, 60));
CHECK("halve the mux: 750 - 15", 735, tc_halved(4, 40, 200, 100, 120, 30, 60));
CHECK("halve the setup: 750 - 30", 720, tc_halved(5, 40, 200, 100, 120, 30, 60));
~~~
~~~solution
long long tc_halved(int unit, long long tpcq, long long tmem, long long trf,
                    long long talu, long long tmux, long long tsetup) {
  long long full = tpcq + 2 * tmem + trf + talu + tmux + tsetup;
  switch (unit) {
    case 0: return full - tpcq / 2;
    case 1: return full - tmem;        // two memory reads on the path, each loses half
    case 2: return full - trf / 2;
    case 3: return full - talu / 2;
    case 4: return full - tmux / 2;
    default: return full - tsetup / 2;
  }
}
~~~
```

From DDCA Exercise 7.7 (the delays are the ones in the table above, DDCA's Table 7.7):

```quiz
From DDCA Exercise 7.7: "Your friend is a crack circuit designer. She has offered to redesign one of the units in the single-cycle RISC-V processor to have half the delay. Using the delays from Table 7.7 on page 415, which unit should she work on to obtain the greatest speedup of the overall processor, and what would the cycle time of the improved machine be? Explain why."

- [ ] The ALU, because it does the actual computing. The cycle time becomes 690 ps. :: Halving the ALU saves only 60 ps. Doing the real work doesn't make a part longest.
- [ ] The register file, because it is read in every instruction. The cycle time becomes 700 ps. :: Halving its read saves 50 ps. The memory saves more.
- [ ] The clock-to-Q of the PC, because it starts every path. The cycle time becomes 730 ps. :: It is only 40 ps, so halving it saves 20.
- [x] The memory, because it appears twice on the longest path. The cycle time becomes 550 ps.

> The memory read is 200 ps and is on the path twice (instruction fetch and data read), so halving it takes 200 ps off the 750: 550 ps. That matches the book's solution ("the memory"). Speed up the biggest part, counting each time it appears.
```

```quiz
From DDCA Exercise 7.8: "Consider the delays given in Table 7.7 on page 415. Ben Bitdiddle builds a prefix adder that reduces the ALU delay by 20 ps. If the other element delays stay the same, find the new cycle time of the single-cycle RISC-V processor and determine how long it takes to execute a benchmark with 100 billion instructions." What is the new cycle time in picoseconds? Type a number.

= 730
hint: The ALU is on the lw path once. 120 ps becomes 100 ps.
hint: 750 - 20.

> The ALU is on the critical path once, so the path shrinks by exactly 20 ps: 730 ps. A benchmark of 100 billion instructions then takes (100 x 10^9)(1)(730 x 10^-12 s) = 73 seconds, 2 seconds less than before.
```

## Step 5: Put it together: the full formula

Now the whole formula from the lecture (slide 48), including the choice between the register file and the immediate path. Write `tc_single`: tpcq + tmem + max(tRFread, tdec + text + tmux) + tALU + tmem + tmux + tRFsetup.

```code
title: The single-cycle clock period
lang: c
hint: Press Check. The starter adds only the simple terms and the memory once.
hint: There are two memory reads. The part after the first memory is the larger of `trf` and `tdec + text + tmux`.
hint: `long long mid = trf > tdec + text + tmux ? trf : tdec + text + tmux;` then `return tpcq + tmem + mid + talu + tmem + tmux + trfsetup;`
Write `long long tc_single(tpcq, tmem, trf, tdec, text, tmux, talu, trfsetup)`: the `lw` path, in ps.

~~~starter
long long tc_single(long long tpcq, long long tmem, long long trf, long long tdec,
                    long long text, long long tmux, long long talu, long long trfsetup) {
  return tpcq + tmem + trf + talu + tmux + trfsetup;
}
~~~
~~~check
CHECK("Table 7.7: 750", 750, tc_single(40, 200, 100, 25, 35, 30, 120, 60));
CHECK("Exercise 7.8: ALU 100 ps gives 730", 730, tc_single(40, 200, 100, 25, 35, 30, 100, 60));
CHECK("Exercise 7.7: memory 100 ps gives 550", 550, tc_single(40, 100, 100, 25, 35, 30, 120, 60));
CHECK("a faster register file (60): the immediate path, 90, is longer, so 740", 740, tc_single(40, 200, 60, 25, 35, 30, 120, 60));
CHECK("a slow decoder (60): 60 + 35 + 30 = 125 > 100, so 775", 775, tc_single(40, 200, 100, 60, 35, 30, 120, 60));
~~~
~~~solution
long long tc_single(long long tpcq, long long tmem, long long trf, long long tdec,
                    long long text, long long tmux, long long talu, long long trfsetup) {
  long long imm = tdec + text + tmux;
  long long mid = trf > imm ? trf : imm;
  return tpcq + tmem + mid + talu + tmem + tmux + trfsetup;
}
~~~
```

## Recap

- One clock serves every instruction, so its period is the longest path: for the single-cycle processor that is the `lw`, PC > instruction memory > register file > ALU > data memory > mux > register file setup.
- Tc = 40 + 200 + 100 + 120 + 200 + 30 + 60 = 750 ps (1.33 GHz). The memory read counts twice, and the immediate path (90 ps) loses to the register file read (100 ps).
- An R-type path is 580 ps (no data memory, but RD2 goes through the SrcB mux). A shorter instruction can't make the clock shorter. It just waits.
- To go faster, speed up a part on the longest path, counting each time it appears: halving the memory gives 550 ps, a 20 ps faster ALU gives 730 ps.
- Next, the course practice for this unit: [Course practice: single-cycle control](#/m7-ctrl-practice).
