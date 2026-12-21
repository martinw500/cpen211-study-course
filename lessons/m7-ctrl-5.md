# How long does a program take?

```video
AgpW0SDtqC8 | Iron Law of Performance - Georgia Tech - HPCA: Part 1 · Udacity · 3 min
```

By the end of this lesson you can compute a program's run time from the number of instructions, the cycles per instruction and the clock period, count the instructions a loop really executes, and say why a faster clock does not always mean a faster computer.

Lecture 19 (Nov 17) says that in the end the goal of a processor design is performance, and performance means "how long does it take to run?" Wall-clock time, start to finish. The rest of Module 7 compares three designs by this one number.

## Step 1: The formula

Run time comes from three factors multiplied together:

**Execution time = (number of instructions) × (cycles / instruction) × (seconds / cycle)**

| Factor | Unit | Name |
|---|---|---|
| number of instructions | instructions | |
| cycles / instruction | cycles per instruction | CPI |
| seconds / cycle | seconds | clock period, Tc |

Check the units: instructions cancel instructions, cycles cancel cycles, and seconds are left. **CPI** is the average number of clock cycles one instruction takes. **IPC** = 1/CPI is the same thing upside down, like period and frequency are inverses: Tc = 1 / f, so a 750 ps period is f = 1 / 750 ps = 1.33 GHz (as in [How fast can the clock go?](#/m3-time-2), f in MHz is 1,000,000 divided by Tc in ps). In [Delay loops and counting cycles](#/m6-time-1) you used "one instruction takes about one clock period": that was CPI = 1 without the name.

Example: 100 billion instructions, CPI = 1, Tc = 750 ps. Time = (100 x 10^9)(1)(750 x 10^-12 s) = 75 seconds.

```code
title: From period to frequency
lang: c
hint: Press Check. The starter returns the period unchanged.
hint: f in MHz = 1,000,000 / Tc in ps. Integer division is fine here.
hint: `return 1000000 / tc_ps;`
Write `long long mhz(long long tc_ps)`: the clock frequency in MHz for a period in picoseconds. (Integer division drops the fraction: 750 ps gives 1333 MHz.)

~~~starter
long long mhz(long long tc_ps) { return tc_ps; }
~~~
~~~check
CHECK("1000 ps = 1 GHz", 1000, mhz(1000));
CHECK("2000 ps = 500 MHz", 500, mhz(2000));
CHECK("500 ps = 2 GHz", 2000, mhz(500));
CHECK("400 ps = 2500 MHz", 2500, mhz(400));
CHECK("750 ps = 1333 MHz (the single-cycle processor)", 1333, mhz(750));
~~~
~~~solution
long long mhz(long long tc_ps) { return 1000000 / tc_ps; }
~~~
```

```quiz
A processor has CPI = 4 and a clock period of 500 ps. How long does one instruction take, on average, in picoseconds? Type a number.

= 2000
hint: Time per instruction = cycles per instruction x seconds per cycle.
hint: 4 x 500.

> One instruction takes 4 cycles and each cycle lasts 500 ps, so 4 x 500 = 2000 ps. The cycles cancel: (cycles / instruction) x (ps / cycle) = ps / instruction.
```

## Step 2: A faster clock isn't always a faster computer

The lecture's aside: you may have bought a CPU by looking at one number. "Oh this is 3.6 and that's 2.8. I'm going to buy the 3.6. That's gigahertz. That's faster. Right? Maybe. Maybe not."

Here is a concrete case. Machine A runs at 3.6 GHz but needs CPI = 2 for a program. Machine B runs at only 2.8 GHz but has CPI = 1. The same program (the same number of instructions, say 10^9):

```text
 A:  10^9 instr x 2 cycles/instr / 3.6 x 10^9 cycles/s = 0.556 s
 B:  10^9 instr x 1 cycle/instr  / 2.8 x 10^9 cycles/s = 0.357 s    <- faster
```

Time per instruction is CPI / f. Comparing two machines on the same program means comparing CPI_A / f_A against CPI_B / f_B. To avoid fractions, cross-multiply: A is faster when CPI_A x f_B < CPI_B x f_A.

```code
title: Which machine wins?
lang: c
hint: Press Check. The starter picks the faster clock, which is wrong when A's CPI is high.
hint: A wins when cpiA x mhzB < cpiB x mhzA. The CPIs come multiplied by 100 (150 means 1.5).
hint: `return cpiA_x100 * mhzB < cpiB_x100 * mhzA;`
Write `long long a_wins(cpiA_x100, mhzA, cpiB_x100, mhzB)`: 1 if machine A takes strictly less time than B on the same program, else 0.

~~~starter
long long a_wins(long long cpiA_x100, long long mhzA, long long cpiB_x100, long long mhzB) {
  return mhzA > mhzB;
}
~~~
~~~check
CHECK("A 3.6 GHz CPI 2.0 vs B 2.8 GHz CPI 1.0: B wins", 0, a_wins(200, 3600, 100, 2800));
CHECK("same CPI, A has the faster clock: A wins", 1, a_wins(100, 3600, 100, 2800));
CHECK("A 3.6 GHz CPI 1.5 vs B 2.8 GHz CPI 1.0: B wins", 0, a_wins(150, 3600, 100, 2800));
CHECK("same CPI, A has the slower clock: B wins", 0, a_wins(100, 2800, 100, 3600));
CHECK("A 3.6 GHz CPI 1.3 vs B 2.8 GHz CPI 1.0: B wins by a hair", 0, a_wins(130, 3600, 100, 2800));
CHECK("A 3.6 GHz CPI 1.25 vs B 2.8 GHz CPI 1.0: A wins by a hair", 1, a_wins(125, 3600, 100, 2800));
CHECK("identical machines: A is not strictly faster", 0, a_wins(100, 2800, 100, 2800));
~~~
~~~solution
long long a_wins(long long cpiA_x100, long long mhzA, long long cpiB_x100, long long mhzB) {
  return cpiA_x100 * mhzB < cpiB_x100 * mhzA;
}
~~~
```

```quiz
Machine A has a 3.6 GHz clock and machine B a 2.8 GHz clock. Why might B still run the same program sooner?

- [ ] A faster clock makes each instruction need more cycles, so A loses. :: The clock rate and the cycles per instruction are independent. A faster clock doesn't add cycles by itself.
- [x] B may need fewer cycles per instruction, so each slower cycle does more work.
- [ ] Frequency is measured in a different way on each machine, so the numbers can't be compared. :: Hertz means cycles per second on every machine. The numbers compare fine. They just aren't the whole story.
- [ ] A 2.8 GHz clock has a shorter period than a 3.6 GHz one. :: It is the other way round: 1 / 2.8 GHz = 357 ps is longer than 1 / 3.6 GHz = 278 ps.

> Time = instructions x CPI x period. A has the shorter period, but if its CPI is high enough (2 against 1 here), B's product is smaller. Frequency is one of three factors, which is why the lecture says "maybe, maybe not".
```

## Step 3: Count the instructions that run

The first factor is the number of instructions the processor *executes*, not the number written in the program. A loop of 3 instructions run 10 times executes 30 of them. The count in the program text is **static**, the count that actually runs is **dynamic**. Here is a loop that adds n + (n-1) + ... + 1:

```text
 sumto:  li   a1, 0          # 1 time
 loop:   add  a1, a1, a0     # n times
         addi a0, a0, -1     # n times
         bnez a0, loop       # n times
         mv   a0, a1         # 1 time
         ret                 # 1 time
```

Static count: 6 instructions. Dynamic count for n = 4: 1 + 3 x 4 + 2 = 15. In general, 3n + 3. So the run time of a function is not fixed: it grows with the size of the input, and with CPI = 1 each of those instructions costs one clock period.

```code
title: A loop to count
lang: riscv
hint: Press Check. The starter returns 0 without looping.
hint: Keep the answer in `a2`. Each pass adds `a0` to it and counts `a1` down by 1. Stop when `a1` reaches 0.
hint: `loop: add a2, a2, a0` then `addi a1, a1, -1` then `bnez a1, loop`.
Write `times`: it returns `a0 * a1` in `a0` by adding `a0` to a running total `a1` times (assume `a1` is at least 1). Use a loop of three instructions, like `sumto`: the add, the count down, and the branch back.

~~~starter
times:
  li a2, 0
  mv a0, a2
  ret
~~~
~~~check
case: times(5, 10)
  li a0, 5
  li a1, 10
  call times
expect a0 = 50
case: times(7, 1)
  li a0, 7
  li a1, 1
  call times
expect a0 = 7
case: times(3, 4)
  li a0, 3
  li a1, 4
  call times
expect a0 = 12
case: times(-2, 6)
  li a0, -2
  li a1, 6
  call times
expect a0 = -12
~~~
~~~solution
times:
  li   a2, 0
loop:
  add  a2, a2, a0
  addi a1, a1, -1
  bnez a1, loop
  mv   a0, a2
  ret
~~~
```

```quiz
Your `times` has six instructions: the `li`, the three in the loop, the `mv` and the `ret`. A caller runs `times(9, 6)`. How many instructions does the processor execute, counting the `li`, every pass of the loop, the `mv` and the `ret`? Type a number.

= 21
hint: The loop runs a1 = 6 times, 3 instructions each time.
hint: 1 + 3 x 6 + 2.

> The `li` runs once (1), the loop body runs 6 times (3 x 6 = 18), and the `mv` and `ret` run once each (2). Total 1 + 18 + 2 = 21, although the program text has only 6 lines. A program with a loop executes far more instructions than it contains.
```

## Step 4: Single-cycle: only two factors left

A single-cycle processor runs every instruction in exactly one clock cycle, so CPI = 1 and the formula becomes: time = instructions x Tc. You can't improve CPI, because it is already one cycle per instruction. As the lecture says, you can make the instruction count smaller (a better program or compiler), or make Tc shorter (faster parts). Comparing two versions of a single-cycle design is one ratio: the old time divided by the new time.

```code
title: How much faster?
lang: c
hint: Press Check. The starter always says there is no change.
hint: Time = instructions x Tc, because CPI = 1. Speedup = old time / new time. Multiply by 100 first, so 1.11 is reported as 111.
hint: `return n_old * tc_old * 100 / (n_new * tc_new);`
Write `long long speedup_x100(n_old, tc_old, n_new, tc_new)`: how many times faster the new version is, times 100 (rounded down), for a single-cycle processor (CPI = 1). Instruction counts are in billions and periods in ps.

~~~starter
long long speedup_x100(long long n_old, long long tc_old, long long n_new, long long tc_new) {
  return 100;
}
~~~
~~~check
CHECK("10% fewer instructions, same Tc: 100/90 = 1.11", 111, speedup_x100(100, 750, 90, 750));
CHECK("same instructions, Tc 750 -> 730 ps: 1.02", 102, speedup_x100(100, 750, 100, 730));
CHECK("half the instructions but twice the Tc: no gain", 100, speedup_x100(100, 750, 50, 1500));
CHECK("a third of the instructions at the same Tc: 3.00", 300, speedup_x100(90, 750, 30, 750));
~~~
~~~solution
long long speedup_x100(long long n_old, long long tc_old, long long n_new, long long tc_new) {
  return n_old * tc_old * 100 / (n_new * tc_new);
}
~~~
```

```quiz
A single-cycle processor has CPI = 1. Which change makes a program run faster on it?

- [ ] Lower the CPI to 0.5 by finishing two instructions per cycle on the same hardware. :: One instruction per cycle is what "single-cycle" means here. Going below 1 needs different hardware, not a change of setting.
- [ ] Add more registers to the register file, so more values stay in the processor. :: The formula has no place for that. More registers can lower the instruction count of some programs, but the processor itself is no faster.
- [ ] Add a second ALU, since the ALU is the biggest item on the path. :: The memories are the biggest items, and a second ALU doesn't shorten the one path that sets Tc.
- [x] Shorten the clock period by speeding up the slowest parts, such as the memories.

> With CPI fixed at 1, time = instructions x Tc. Tc is set by the longest path through the processor (the next lesson), so speeding up the parts on that path shortens it. Fewer instructions help too, but that is the program's side.
```

## Step 5: Put it together: execution time

Now the whole formula in one function. Because C works in whole numbers, give CPI multiplied by 100 (CPI 1.23 is 123), and the period in picoseconds. The result is in picoseconds. (A side note from the lecture: power is the energy used per second, and a faster clock draws more power. The energy a program uses is power x time.)

```code
title: The iron law
lang: c
hint: Press Check. The starter ignores CPI and the period.
hint: Time = n x CPI x Tc. With CPI x 100, divide by 100 at the end.
hint: `return n * cpi_x100 * tc_ps / 100;`
Write `long long exec_ps(long long n, long long cpi_x100, long long tc_ps)`: the execution time in picoseconds. The check includes the lecture's example: 100 billion instructions, CPI 1, Tc = 750 ps is 75 seconds.

~~~starter
long long exec_ps(long long n, long long cpi_x100, long long tc_ps) {
  return n * tc_ps;
}
~~~
~~~check
CHECK("100 billion x CPI 1 x 750 ps = 75 s", 75000000000000LL, exec_ps(100000000000LL, 100, 750));
CHECK("100 billion x CPI 1 x 730 ps = 73 s", 73000000000000LL, exec_ps(100000000000LL, 100, 730));
CHECK("50 billion x CPI 2 x 1000 ps = 100 s", 100000000000000LL, exec_ps(50000000000LL, 200, 1000));
CHECK("2 billion x CPI 1 x 500 ps = 1 s", 1000000000000LL, exec_ps(2000000000LL, 100, 500));
CHECK("1 instruction x CPI 1.5 x 400 ps = 600 ps", 600, exec_ps(1, 150, 400));
~~~
~~~solution
long long exec_ps(long long n, long long cpi_x100, long long tc_ps) {
  return n * cpi_x100 * tc_ps / 100;
}
~~~
```

```quiz
A program of 2 billion instructions runs on a processor with CPI = 1 and a 500 ps clock period. How many seconds does it take? Type a number.

= 1
hint: 2 x 10^9 x 500 x 10^-12 s.
hint: 2 x 500 = 1000, and 10^9 x 10^-12 = 10^-3.

> Time = (2 x 10^9)(1)(500 x 10^-12 s) = 1000 x 10^-3 s = 1 second. Watch the prefixes: pico is 10^-12 and giga is 10^9, so they combine to 10^-3.
```

## Recap

- Execution time = instructions x CPI x clock period. The units cancel to seconds. IPC = 1/CPI and f = 1/Tc.
- Clock frequency is one factor of three. A 3.6 GHz machine with CPI = 2 loses to a 2.8 GHz one with CPI = 1.
- Count the instructions that *run* (dynamic), loops included, not the lines in the program: `times(9, 6)` runs 21 instructions.
- A single-cycle processor has CPI = 1, so only the instruction count and Tc matter. Tc comes from the longest path: [The single-cycle critical path](#/m7-ctrl-6).
