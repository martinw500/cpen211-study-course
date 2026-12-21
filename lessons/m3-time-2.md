# How fast can the clock go?

```video
0C_7RK7g4uY | DDCA Ch3 - Part 15: Setup Time Constraint · Sarah Harris · 4 min
```

By the end of this lesson you can find the shortest clock period a circuit allows and the highest clock frequency that goes with it.

[Setup, hold and clock-to-Q](#/m3-time-1) taught `tsetup`, `tpcq` and `tpd`. This lesson puts them into one rule.

## Step 1: A budget for one clock period

Take two registers with logic between them, as in [Setup, hold and clock-to-Q](#/m3-time-1). Data leaves R1 at one rising edge. It must reach R2 early enough to be captured at the *next* edge, one period `Tc` later. "Early enough" means `tsetup` before that edge. So the period is a budget with three costs:

```figure
bars
One clock period, with the numbers of the worked example below
unit ps
tpcq 0-50; tpd, the critical path 50-155; tsetup 155-215; slack 215-250
at 0 edge
at 250 next edge
```

That gives the **setup constraint**: `Tc >= tpcq + tpd + tsetup`. The `tpd` here is the critical path from [Contamination delay and the critical path](#/m2-block-4), the slowest way through the logic, because the slowest path decides when D2 is surely settled. The part `tpcq + tsetup` is paid on every period whatever the logic is. It is called the **sequencing overhead**.

Worked example, the numbers from Lecture 6 (Sep 29): `tpcq` = 50 ps, `tsetup` = 60 ps, and a critical path of three gates at 35 ps each, so `tpd` = 105 ps. The spent time is 50 + 105 + 60 = 215 ps. With `Tc` = 250 ps, 35 ps are left over. That left-over time is the **slack**.

```quiz
Same circuit (`tpcq` = 50, `tpd` = 105, `tsetup` = 60 ps). The clock period is `Tc` = 230 ps. How much slack is there, in ps?

= 15
hint: Slack is `Tc` minus everything the budget spends.
hint: 230 - (50 + 105 + 60).

> The budget spends 50 + 105 + 60 = 215 ps, so the slack is 230 - 215 = 15 ps. A negative slack would mean the data arrives after the setup deadline: the setup constraint is violated.
```

The C checks in this unit work as in [Setup, hold and clock-to-Q](#/m3-time-1): write the function the way you would in Java, with no class around it. Every time is a whole number of picoseconds (`int`).

```code
title: Slack in a clock period
lang: c
hint: Add up the three costs, then subtract them from the period.
hint: Slack is `tc_ps - (tpcq_ps + tpd_ps + tsetup_ps)`.
hint: `return tc_ps - (tpcq_ps + tpd_ps + tsetup_ps);`
Write `int slack_ps(int tc_ps, int tpcq_ps, int tpd_ps, int tsetup_ps)`. A negative result means the setup constraint is violated.

~~~starter
int slack_ps(int tc_ps, int tpcq_ps, int tpd_ps, int tsetup_ps) {
  return tc_ps;
}
~~~
~~~check
CHECK("Tc = 250", 35, slack_ps(250, 50, 105, 60));
CHECK("Tc = 215 (no slack)", 0, slack_ps(215, 50, 105, 60));
CHECK("Tc = 200 (violated)", -15, slack_ps(200, 50, 105, 60));
~~~
~~~solution
int slack_ps(int tc_ps, int tpcq_ps, int tpd_ps, int tsetup_ps) {
  return tc_ps - (tpcq_ps + tpd_ps + tsetup_ps);
}
~~~
```

## Step 2: The fastest clock, and how much logic fits

The smallest period that works has zero slack: `Tc = tpcq + tpd + tsetup`. For the Lecture 6 example that is 50 + 105 + 60 = **215 ps**.

The fastest clock is the frequency for that period. [Clock signals, and why a button is a bad clock](#/m1-time-3) gave `f = 1/T`. With `T` in picoseconds, `f` in MHz is `1,000,000 / T`, because 1 MHz is a period of 1,000,000 ps. For 215 ps that is 4651 MHz, or 4.65 GHz.

```code
title: The shortest clock period
lang: c
hint: This is the same sum as the slack, with zero slack.
hint: Add `tpcq_ps`, `tpd_ps` and `tsetup_ps`.
hint: `return tpcq_ps + tpd_ps + tsetup_ps;`
Write `int min_period_ps(int tpcq_ps, int tpd_ps, int tsetup_ps)`. The check uses Lecture 6's numbers and the textbook's Example 3.10 (flip-flop `tpcq` = 80 ps and `tsetup` = 50 ps, three gates of 40 ps each).

~~~starter
int min_period_ps(int tpcq_ps, int tpd_ps, int tsetup_ps) {
  return tpd_ps;
}
~~~
~~~check
CHECK("Lecture 6: 50 + 105 + 60", 215, min_period_ps(50, 105, 60));
CHECK("DDCA Example 3.10: 80 + 120 + 50", 250, min_period_ps(80, 3 * 40, 50));
CHECK("no logic: 50 + 0 + 60", 110, min_period_ps(50, 0, 60));
~~~
~~~solution
int min_period_ps(int tpcq_ps, int tpd_ps, int tsetup_ps) {
  return tpcq_ps + tpd_ps + tsetup_ps;
}
~~~
```

```quiz
Example 3.10's circuit needs `Tc` = 250 ps. What is its highest clock frequency in MHz? Use `f = 1,000,000 / T` with `T` in ps.

= 4000
hint: 1,000,000 divided by 250.

> 1,000,000 / 250 = 4000 MHz = 4 GHz, as the textbook says.
```

You can also turn the rule around: given a clock period, how much logic fits? If the logic is a row of identical blocks, each with delay `tblock`, then `tpd = N × tblock`, and `N` must satisfy `tpcq + N × tblock + tsetup <= Tc`. `N` is a whole number, so round down.

```code
title: How many blocks fit?
lang: c
hint: Subtract the sequencing overhead (`tpcq + tsetup`) from the period. What remains is for logic.
hint: Divide what remains by `tblock_ps`. `/` between two `int`s drops the fraction, as in Java, so it already rounds down.
hint: `return (tc_ps - tpcq_ps - tsetup_ps) / tblock_ps;`
From DDCA Exercise 3.35 (solution in the book): "A field programmable gate array (FPGA) uses configurable logic blocks (CLBs) rather than logic gates to implement combinational logic. The Xilinx Spartan 3 FPGA has propagation and contamination delays of 0.61 and 0.30 ns, respectively, for each CLB. It also contains flip-flops with propagation and contamination delays of 0.72 and 0.50 ns, and setup and hold times of 0.53 and 0 ns, respectively. (a) If you are building a system that needs to run at 40 MHz, how many consecutive CLBs can you use between two flip-flops? Assume that there is no clock skew and no delay through wires between CLBs."

The flip-flop's propagation delay is its `tpcq`. The check gives every time in ps: 0.61 ns is 610 ps, and 40 MHz is a period of 25 ns = 25,000 ps. Write `int max_blocks(int tc_ps, int tpcq_ps, int tsetup_ps, int tblock_ps)`.

~~~starter
int max_blocks(int tc_ps, int tpcq_ps, int tsetup_ps, int tblock_ps) {
  return tc_ps / tblock_ps;
}
~~~
~~~check
CHECK("Exercise 3.35(a): 40 MHz = 25000 ps", 38, max_blocks(25000, 720, 530, 610));
CHECK("exact fit: 3 blocks of 100", 3, max_blocks(560, 100, 160, 100));
CHECK("one ps short of 3 blocks", 2, max_blocks(559, 100, 160, 100));
~~~
~~~solution
int max_blocks(int tc_ps, int tpcq_ps, int tsetup_ps, int tblock_ps) {
  return (tc_ps - tpcq_ps - tsetup_ps) / tblock_ps;
}
~~~
```

The book's answer is 38: (25 - 0.72 - 0.53) / 0.61 = 38.9, rounded down.

## Step 3: Fixing a setup problem

Suppose the data arrives after the setup deadline. The instructor's line: "We can always fix setup problems by slowing the clock speed." A longer `Tc` gives the data more time. You can also make the critical path shorter, with faster gates or fewer of them, or use flip-flops with a smaller `tpcq + tsetup`.

```quiz
From Lecture 6 (Sep 29): "If the signal is arriving too late and violating the setup requirement, what can you do to fix the circuit?" A critical path misses setup by 20 ps. Which changes help? Select all.

- [x] Make the clock slower, so `Tc` is at least 20 ps longer.
- [x] Replace gates on the critical path with faster ones.
- [ ] Add delay buffers on the short paths. :: Buffers on short paths change `tcd`, not `tpd`. The critical path stays exactly as slow as before.
- [ ] Make the clock faster, so the next edge comes sooner. :: A sooner edge shrinks the budget. The data would be even later compared with the deadline.

> Setup is about the *slowest* path against the *length* of the period. Lengthening the period or shortening the slowest path both add slack. Buffers on short paths are the fix for the other problem, a path that is too *fast*, which the next lesson covers.
```

Here the fix is made in simulation. The check builds R1, a logic path and R2 around your clock. R1 has a clock-to-Q of 2, the logic takes 7, and R2 is an ideal register that simply captures what it sees at the edge. The period must be long enough for the new value to reach R2 before the next edge, so 2 + 7 = 9 time units at least. The clock in the starter has a period of 6, too short. The `always #3` line flips the clock every 3 units, so the period is twice that number.

```code
title: Slow the clock until setup is met
lang: sv
hint: Press Check. The starter's period is 6, which is less than the 2 + 7 = 9 the data needs, so R2 captures old data.
hint: The period is twice the number after `#`. The data needs 9, so use a number of at least 5.
hint: `always #5 clk = ~clk;` gives a period of 10. Any number from 5 to 10 passes.
Write the module `clkgen`, which drives `clk`. Make its period long enough for the path to meet setup, but no longer than 20.

~~~starter
module clkgen(output logic clk);
  initial clk = 0;
  always #3 clk = ~clk;
endmodule
~~~
~~~check
logic clk, d, q1, y, q2;
clkgen g(.clk(clk));
always_ff @(posedge clk) q1 <= #2 d;
assign #7 y = ~q1;
always_ff @(posedge clk) q2 <= y;
time t1, t2;
int period;
initial begin
  d = 0;
  @(posedge clk); t1 = $time;
  @(posedge clk); t2 = $time;
  period = t2 - t1;
  @(posedge clk);
  #1 `CHECK("d=0 reached R2 (y = NOT 0 = 1)", q2, 1'b1)
  d = 1;
  repeat (2) @(posedge clk);
  #1 `CHECK("d=1 reached R2 one period later", q2, 1'b0)
  `CHECK_TRUE("period is at most 20", period <= 20, "the clock is slower than it needs to be")
  $finish;
end
~~~
~~~solution
module clkgen(output logic clk);
  initial clk = 0;
  always #5 clk = ~clk;
endmodule
~~~
```

## Step 4: Put it together

From DDCA Exercise 3.33 (solution in the book): "Ben Bitdiddle has designed the circuit in Figure 3.74 to compute a registered four-input XOR function. Each two-input XOR gate has a propagation delay of 100 ps and a contamination delay of 55 ps. Each flip-flop has a setup time of 60 ps, a hold time of 20 ps, a clock-to-Q maximum delay of 70 ps, and a clock-to-Q minimum delay of 50 ps. (a) If there is no clock skew, what is the maximum operating frequency of the circuit?" Part (d): "Alyssa P. Hacker points out that she can redesign the combinational logic between the registers to be faster ... Her improved circuit also uses three two-input XORs, but they are arranged differently. What is her circuit? What is its maximum frequency if there is no clock skew?"

The "clock-to-Q maximum delay" is `tpcq`, and the minimum is `tccq`. Figure 3.74 chains the XORs: `((a ^ b) ^ c) ^ d`. The critical path goes through three XORs. Alyssa pairs them: `(a ^ b) ^ (c ^ d)`.

```figure
circuit
Ben's circuit (Figure 3.74, redrawn): the XORs in a chain
ra = REG "a" {reg}
rb = REG "b" {reg}
rc = REG "c" {reg}
rd = REG "d" {reg}
x1 = XOR ra rb
x2 = XOR x1 rc
x3 = XOR x2 rd
y = REG x3 {reg}
out y
```

```figure
circuit
Alyssa's circuit: the same three XORs, paired
ra = REG "a" {reg}
rb = REG "b" {reg}
rc = REG "c" {reg}
rd = REG "d" {reg}
x1 = XOR ra rb
x2 = XOR rc rd
x3 = XOR x1 x2
y = REG x3 {reg}
out y
```

```quiz
Why is Alyssa's arrangement faster, even though both circuits have three XOR gates?

- [ ] Three gates in a row cost less delay than three gates spread out. :: Gates in a row add up their delays. A row of three costs 3 × 100 ps.
- [ ] A pair like `(a ^ b)` can be skipped when `a` equals `b`, which saves time. :: Gates cannot skip work. Every XOR computes on every input, and the delay is the same for any value.
- [x] The first two XORs work at once, so the longest path has two gates.
- [ ] XOR gates run faster when both of their inputs come from other gates. :: A gate's delay does not depend on where its inputs come from.

> Delays add along a path, but gates side by side work in parallel. A balanced tree of four inputs has depth 2, so `tpd` = 200 ps. The chain has depth 3, so `tpd` = 300 ps.
```

```code
title: Highest clock frequency
lang: c
hint: First the period: `tpcq + tpd + tsetup`.
hint: Then the frequency in MHz is `1000000 / period`. Integer division drops the fraction.
hint: `return 1000000 / (tpcq_ps + tpd_ps + tsetup_ps);`
Write `int fmax_mhz(int tpcq_ps, int tpd_ps, int tsetup_ps)`, with no clock skew. Return whole MHz. Rounding down or to the nearest both pass. The check has Exercise 3.33 (a) and (d), and Lecture 6's example.

~~~starter
int fmax_mhz(int tpcq_ps, int tpd_ps, int tsetup_ps) {
  return 1000000 / tpd_ps;
}
~~~
~~~check
int fa = fmax_mhz(70, 300, 60);
CHECK_TRUE("Exercise 3.33(a): chain, 70 + 3*100 + 60 = 430 ps", fa == 2325 || fa == 2326, "expected 2325 or 2326 (1,000,000 / 430 = 2325.6)");
CHECK("Exercise 3.33(d): tree, 70 + 2*100 + 60 = 330 ps", 3030, fmax_mhz(70, 200, 60));
CHECK("Lecture 6: 215 ps", 4651, fmax_mhz(50, 105, 60));
CHECK("Example 3.10: 250 ps", 4000, fmax_mhz(80, 120, 50));
~~~
~~~solution
int fmax_mhz(int tpcq_ps, int tpd_ps, int tsetup_ps) {
  return 1000000 / (tpcq_ps + tpd_ps + tsetup_ps);
}
~~~
```

The book's answers are 2.33 GHz for (a) and 3.03 GHz for (d). Parts (b) and (c) ask about clock skew, which [Hold time and clock skew](#/m3-time-3) covers.

## Recap

- The setup constraint is `Tc >= tpcq + tpd + tsetup`, with `tpd` the critical path.
- `tpcq + tsetup` is the sequencing overhead. Whatever is left of `Tc` is the slack.
- The fastest clock has zero slack. Its frequency is `1/Tc`, which is `1,000,000 / Tc` MHz for `Tc` in ps.
- A setup problem is always fixable by slowing the clock, or by making the critical path faster.
- A balanced tree of gates has a shorter critical path than a chain of the same gates.
