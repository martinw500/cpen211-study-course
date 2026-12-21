# Contamination delay and the critical path

By the end of this lesson you can find the longest and the shortest path through a circuit, say when its output is guaranteed to be settled and when it may first start to move, and explain what the simulator's `#` delay does and does not model.

## Step 1: Slowest and fastest

[Gates take time](#/m1-time-1) showed that a gate's output arrives a little after its input changes, and that delays add along a path. There, one gate had one delay. A real gate has a range:

- Its output voltage does not jump. It ramps, and the delay is measured between the 50% points of the input and output swings.
- Rising and falling outputs take different times.
- Different inputs of the same gate are different speeds.
- A hot chip is slower. A higher supply voltage is faster.

So the course keeps two numbers for any gate or circuit:

- **Propagation delay, `tpd`**: the *longest* time from an input change until the output has finished changing. After `tpd` the output is stable.
- **Contamination delay, `tcd`**: the *shortest* time until the output *starts* to change. Before `tcd`, the old output is still safe to read.

Between `tcd` and `tpd` the output may be anywhere: that is when it is "contaminated". Both are measured from an input change.

```text
input change at t = 0
 |----- tcd -----|------ in between ------|
                 output may start moving    |
                                            tpd: output is final
```

```quiz
Why can the same gate have a `tcd` smaller than its `tpd`?

- [ ] Because `tcd` is measured on a different kind of signal, one with a smaller voltage swing. :: Both numbers measure the same thing, an input change to an output change. They are the fastest and slowest cases.
- [ ] Because a gate gets faster the longer it stays switched on and warms up. :: Nothing speeds up with time. The two numbers come from different conditions.
- [x] Because rising or falling, the input used, heat and voltage all change its speed.
- [ ] Because `tcd` is measured before the input finishes changing. :: Both are measured from the same input change. The difference is how fast the output reacts.

> The delay is not one number. It is a range, and `tcd` is the fast end (best case) while `tpd` is the slow end (worst case). Designers need both: `tpd` to know when to read the output, `tcd` to know how long the old value is safe.
```

```quiz
A gate has `tpd = 30` ps and `tcd = 20` ps. Its input changes at time 0. After how many ps is its output certain to be final? Type the number.

= 30
hint: The output is final once the slowest case is over.
hint: That is the propagation delay.

> The output is guaranteed settled after `tpd = 30` ps. It may start to change from 20 ps (`tcd`), so the old value is certain to last only until then.
```

## Step 2: Longest and shortest path

A circuit has many paths from inputs to the output. The path through the most gates is slowest. So:

- `tpd` of the circuit is the sum of the `tpd`s along the **longest** (critical) path.
- `tcd` of the circuit is the sum of the `tcd`s along the **shortest** path.

Why the shortest for `tcd`? The output may start to move as soon as the *fastest* path delivers a change. For `tpd` you wait for the *slowest* path.

Here is a small circuit (a new example, not a textbook exercise). The gate delays, in picoseconds (ps), are taken from the textbook's Table 2.8:

```figure
circuit
Under each gate: its tpd and tcd in ps
in A=1 B=1 C D
n1 = AND A B {30, 25}
n2 = NOT C {15, 10}
n3 = AND n2 D {30, 25}
Y = OR n1 n3 {40, 30}
out Y
```

| gate | tpd (ps) | tcd (ps) |
|---|---|---|
| NOT | 15 | 10 |
| 2-input AND | 30 | 25 |
| 2-input OR | 40 | 30 |

`Y = AB + C'D`. Add up each path:

```text
path               tpd              tcd
A or B → AND → OR  30 + 40 = 70     25 + 30 = 55
D → AND → OR       30 + 40 = 70     25 + 30 = 55
C → NOT → AND → OR 15+30+40 = 85    10+25+30 = 65
```

The longest path is the one from `C`, so `tpd = 85` ps. The shortest paths are 55, so `tcd = 55` ps. Notice that `tcd` is **not** the tcd of the critical path (65).

The module below is a calculator, not a circuit. Two new words in it:

- `localparam NOT_P = 15;` gives the number 15 a name, `NOT_P`, inside this module. It is a fixed value, not a wire. (`P` for `tpd`, `C` for `tcd`.)
- `int` is a whole number, like `85`, instead of a few bits.

You write each answer as a sum of the names, and the check reads the two numbers.

```code
title: Add up the path delays
lang: sv
hint: `tpd` follows the longest path. Add the three `tpd` values on it: NOT, AND, OR.
hint: `tcd` follows the shortest path, which has only an AND and an OR. Use their `tcd` values.
hint: `assign tpd = NOT_P + AND_P + OR_P;` and `assign tcd = AND_C + OR_C;`
Complete `bounds1` for the circuit above. Replace the two zeros with sums of the gate delays.

~~~starter
module bounds1(output int tpd, tcd);
  localparam NOT_P = 15, NOT_C = 10;
  localparam AND_P = 30, AND_C = 25;
  localparam OR_P = 40, OR_C = 30;
  assign tpd = 0;
  assign tcd = 0;
endmodule
~~~
~~~check
int tpd, tcd;
bounds1 dut(.tpd(tpd), .tcd(tcd));
initial begin
  #1;
  `CHECK("tpd (critical path C -> NOT -> AND -> OR)", tpd, 85)
  `CHECK("tcd (shortest path A -> AND -> OR)", tcd, 55)
  $finish;
end
~~~
~~~solution
module bounds1(output int tpd, tcd);
  localparam NOT_P = 15, NOT_C = 10;
  localparam AND_P = 30, AND_C = 25;
  localparam OR_P = 40, OR_C = 30;
  assign tpd = NOT_P + AND_P + OR_P;
  assign tcd = AND_C + OR_C;
endmodule
~~~
```

```quiz
In the circuit above, which input's path is the critical path? Type the letter.

= C
hint: Count the gates on each path. One input goes through three gates.
hint: Three gates in a row: NOT, then AND, then OR.

> The path from `C` goes through the NOT, the AND and the OR. That is 15 + 30 + 40 = 85 ps, longer than the 70 ps of every other path.
```

## Step 3: The same, with different gates

Gates have different delays, so always add the numbers instead of just counting gates. Here is a new circuit (not from the textbook), with two more gates from Table 2.8:

```figure
circuit
Under each gate: its tpd and tcd in ps
in A B C D=1 E=1
n1 = NOR A B {30, 25}
n2 = NAND n1 C {20, 15}
n3 = NAND D E {20, 15}
Y = NOR n2 n3 {30, 25}
out Y
```

| gate | tpd (ps) | tcd (ps) |
|---|---|---|
| 2-input NAND | 20 | 15 |
| 2-input NOR | 30 | 25 |

There are three kinds of path. From `A` or `B`: NOR, NAND, NOR. From `C`: NAND, NOR. From `D` or `E`: NAND, NOR. Sum the `tpd` column along each to find the longest, and the `tcd` column along each to find the shortest.

```code
title: Bounds of a new circuit
lang: sv
hint: List every input-to-output path and sum both columns for each.
hint: The longest path is through the NOR, NAND and NOR. The shortest paths have two gates: a NAND and the last NOR.
hint: `assign tpd = NOR_P + NAND_P + NOR_P;` and `assign tcd = NAND_C + NOR_C;`
Complete `bounds2` for the circuit above, with the delays in the table.

~~~starter
module bounds2(output int tpd, tcd);
  localparam NAND_P = 20, NAND_C = 15;
  localparam NOR_P = 30, NOR_C = 25;
  assign tpd = 0;
  assign tcd = 0;
endmodule
~~~
~~~check
int tpd, tcd;
bounds2 dut(.tpd(tpd), .tcd(tcd));
initial begin
  #1;
  `CHECK("tpd (A or B -> NOR -> NAND -> NOR)", tpd, 80)
  `CHECK("tcd (C, D or E through two gates)", tcd, 40)
  $finish;
end
~~~
~~~solution
module bounds2(output int tpd, tcd);
  localparam NAND_P = 20, NAND_C = 15;
  localparam NOR_P = 30, NOR_C = 25;
  assign tpd = NOR_P + NAND_P + NOR_P;
  assign tcd = NAND_C + NOR_C;
endmodule
~~~
```

Now write the circuit itself with `#` delays (units are ps here) and let the check measure the real timing. In the check, `t_change` records when `y` last changed, as in [Gates take time](#/m1-time-1).

```code
title: Build the circuit with its delays
lang: sv
hint: Each gate gets its own `assign #delay`. The delays are the `tpd` column.
hint: n1 is an AND (30). n2 is a NOT (15). n3 is an AND (30). `y` is an OR (40).
hint: `assign #30 n1 = a & b;` `assign #15 n2 = ~c;` `assign #30 n3 = n2 & d;` `assign #40 y = n1 | n3;`
Write `circ1` for `Y = AB + C'D` from Step 2, using `assign #` with each gate's `tpd`. Use the internal signals `n1`, `n2` and `n3`. The check measures how long `y` takes to change after `a` changes and after `c` changes.

~~~starter
module circ1(input logic a, b, c, d, output logic y);
  logic n1, n2, n3;
  assign n1 = a & b;
  assign n2 = ~c;
  assign n3 = n2 & d;
  assign y = n1 | n3;
endmodule
~~~
~~~check
logic a, b, c, d, y;
integer t_change = 0;
integer t0;
circ1 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
always @(y) t_change = $time;
initial begin
  a = 0; b = 1; c = 1; d = 1; #300;
  t0 = $time; a = 1;
  #60 `CHECK("60 ps after a rises (still old)", y, 1'b0)
  #20 `CHECK("80 ps after a rises (new)", y, 1'b1)
  `CHECK("delay from a to y", t_change - t0, 70)
  a = 0; #300;
  t0 = $time; c = 0;
  #80 `CHECK("80 ps after c falls (still old)", y, 1'b0)
  #10 `CHECK("90 ps after c falls (new)", y, 1'b1)
  `CHECK("delay from c to y (critical path)", t_change - t0, 85)
  $finish;
end
~~~
~~~solution
module circ1(input logic a, b, c, d, output logic y);
  logic n1, n2, n3;
  assign #30 n1 = a & b;
  assign #15 n2 = ~c;
  assign #30 n3 = n2 & d;
  assign #40 y = n1 | n3;
endmodule
~~~
```

## Step 4: What the simulator's `#` does

Two facts about `#` that [Gates take time](#/m1-time-1) did not need yet.

**Delays are for simulation only.** `assign #4 y = a;` makes the simulator wait. It does not make real hardware slower or faster. When the circuit is built on a chip (this is called synthesis), the `#4` is ignored. The real delay comes from the transistors. So never use `#` to *design* timing. Use it to see and test timing.

**Delays are inertial.** An input pulse shorter than the gate's delay is swallowed: it never reaches the output. A real gate also cannot respond to a spike that is shorter than it takes to switch. With `assign #3 y = a;`:

| time | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 |  |
|---|---|---|---|---|---|---|---|---|---|
| a | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | a is 1 for only 2 units |
| y | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | the pulse never shows up |

If `a` stayed 1 for 5 units instead, `y` would pulse high, 3 units late.

```quiz
Given `assign #4 y = a;`, `a` is 0, then it rises to 1 at time 20 and falls back to 0 at time 22. What does `y` do?

- [ ] It rises at 24 and falls at 26, a copy of the pulse. :: That would copy the pulse. A pulse of 2 units is shorter than the 4-unit delay, so the gate never lets it through.
- [x] It never changes.
- [ ] It rises at 24 and stays high. :: The input has gone back to 0 by time 22. When the delay ends at 24, the input is again 0, so there is nothing to show.
- [ ] It becomes `x` for a while. :: The simulator does not model "unknown" here. The short pulse is simply ignored.

> A pulse shorter than the delay is filtered out. The output only changes if the input holds its new value for the whole delay. [Glitches](#/m2-block-5) uses this: a glitch narrower than the last gate's delay does not appear.
```

Now use the two paths from different inputs. In the circuit below, `a` reaches the XOR through a short path (just the XOR), and `b` goes through a NOT first.

```figure
circuit
Under each gate: its delay
in a b
nb = NOT b {#4}
y = XOR a nb {#3}
label nb ""
out y
```

```code
title: Two inputs, two different delays
lang: sv
hint: Each gate gets its own delay. The NOT is 4 and the XOR is 3.
hint: A change on `a` passes only the XOR. A change on `b` passes the NOT and then the XOR.
hint: `assign #4 nb = ~b;` and `assign #3 y = a ^ nb;`
Write `two_paths`: `nb = ~b` after 4 time units, and `y = a ^ nb` after 3. So `y` follows `a` after 3 (this is `tcd`) and follows `b` after 7 (this is `tpd`). The check measures both times.

~~~starter
module two_paths(input logic a, b, output logic y);
  logic nb;
  assign nb = ~b;
  assign y = a ^ nb;
endmodule
~~~
~~~check
logic a, b, y;
integer t_change = 0;
integer t0;
two_paths dut(.a(a), .b(b), .y(y));
always @(y) t_change = $time;
initial begin
  a = 0; b = 0; #50;
  t0 = $time; a = 1;
  #2 `CHECK("2 after a changes (still old)", y, 1'b1)
  #2 `CHECK("4 after a changes (new)", y, 1'b0)
  `CHECK("a to y delay (short path)", t_change - t0, 3)
  #50;
  t0 = $time; b = 1;
  #6 `CHECK("6 after b changes (still old)", y, 1'b0)
  #2 `CHECK("8 after b changes (new)", y, 1'b1)
  `CHECK("b to y delay (long path)", t_change - t0, 7)
  $finish;
end
~~~
~~~solution
module two_paths(input logic a, b, output logic y);
  logic nb;
  assign #4 nb = ~b;
  assign #3 y = a ^ nb;
endmodule
~~~
```

## Step 5: Put it together

A designer says: "after any input change, `Y` must be final within 85 ps." Here is the circuit from Step 2 again, but one of its gates is a bad part that is slower than the Step 2 table says it should be:

```text
 n1 = A AND B    30 ps
 n2 = NOT C      15 ps
 n3 = n2 AND D   60 ps
 Y  = n1 OR n3   40 ps
```

Add up each path first. Only a gate on a path that is too long can help: speeding up a gate on some other path changes nothing. Then look for the gate on that path that is slower than its normal delay (NOT 15, AND 30, OR 40).

```code
title: Meet the 85 ps deadline
lang: sv
hint: Add up each path. The path from `c` is 15 + 60 + 40 = 115 ps, so it must lose 30 ps.
hint: The NOT and the OR on that path already have their normal delays. A normal 2-input AND takes 30, not 60.
hint: Change `assign #60 n3` to `assign #30 n3`.
Change one delay in `circ2` so `y` is final within 85 ps of any input change. Give the bad gate its normal delay from the table; no gate may be faster than the table says. The check measures the time from a change on `c`, then from a change on `a`.

~~~starter
module circ2(input logic a, b, c, d, output logic y);
  logic n1, n2, n3;
  assign #30 n1 = a & b;
  assign #15 n2 = ~c;
  assign #60 n3 = n2 & d;
  assign #40 y = n1 | n3;
endmodule
~~~
~~~check
logic a, b, c, d, y;
integer t_change = 0;
integer t0;
circ2 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
always @(y) t_change = $time;
initial begin
  a = 0; b = 1; c = 1; d = 1; #400;
  t0 = $time; c = 0;
  #300;
  `CHECK("y after c falls", y, 1'b1)
  `CHECK_TRUE("y final within 85 ps of c", t_change - t0 <= 85, "the path from c is still longer than 85 ps")
  `CHECK_TRUE("no gate faster than the table", t_change - t0 >= 85, "the path from c is now under 85 ps, so a gate on it is faster than its normal delay (NOT 15, AND 30, OR 40)")
  c = 1; #400;
  t0 = $time; a = 1;
  #300;
  `CHECK("y after a rises", y, 1'b1)
  `CHECK("delay from a to y (should still be AND 30 + OR 40)", t_change - t0, 70)
  $finish;
end
~~~
~~~solution
module circ2(input logic a, b, c, d, output logic y);
  logic n1, n2, n3;
  assign #30 n1 = a & b;
  assign #15 n2 = ~c;
  assign #30 n3 = n2 & d;
  assign #40 y = n1 | n3;
endmodule
~~~
```

```quiz
After your fix, the circuit has `tpd = 85` ps. Now think about `tcd`. Which input changes can make `Y` start to move after only 55 ps?

- [ ] Only `C`, because it has the most gates. :: `C` has the longest path, and so the *longest* time. The earliest move comes from a shorter path.
- [x] `A`, `B` or `D`, through an AND and the OR.
- [ ] None. `tcd` always equals `tpd`. :: They are equal only if every path takes the same time. Here the paths are 85, 70 and 70 ps for `tpd`.
- [ ] Only `D`, because it enters at the last AND. :: `A` and `B` also reach the OR through only two gates, with the same 30 + 40 total for `tpd`.

> The shortest path decides `tcd`. The AND then OR paths take 25 + 30 = 55 ps at their fastest. That is why one circuit has two numbers: the output is settled after 85 ps, but may start to change after 55 ps.
```

## Recap

- `tpd` is the longest time for an output to settle, and `tcd` is the shortest time before it may start to change. A gate's delay is a range, so both are needed.
- A circuit's `tpd` is the sum of `tpd`s along its **longest** path (the critical path). Its `tcd` is the sum of `tcd`s along its **shortest** path.
- To make a circuit faster, speed up a gate on the critical path. Speeding up other gates does nothing for `tpd`.
- In SystemVerilog, `assign #d` delays are for simulation only. Synthesis ignores them.
- Simulator delays are inertial: a pulse shorter than the delay does not get through.
