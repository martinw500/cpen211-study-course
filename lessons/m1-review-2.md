# Review: gates, transistors and timing

By the end of this lesson you can pick the right gate for a truth table, build a gate from transistors, judge whether a voltage is a valid logic level, and reason about delay and power. The steps mix the units on purpose, so each question asks you to choose the tool.

## Step 1: Which gate, and writing it

A truth table lists every input case ([AND, OR and the truth table](#/m1-gate-2)). To name a gate from its table, look at the rows where the output is 1. Worked example:

```text
A B | Y
0 0 | 0
0 1 | 1
1 0 | 1
1 1 | 0
```

Y is 1 exactly when A and B **differ**: that is XOR. If Y were 1 when they were **equal**, it would be XNOR.

```quiz
This question is new. A circuit puts a NOT on each input and then feeds both into an AND gate: `y = ~a & ~b`. Which single two-input gate has the same truth table? Type its name.

= NOR
hint: Write the four rows. For `a = 0, b = 0`, both NOTs give 1, and the AND gives 1. Now try the other three rows.
hint: Y is 1 only in the row 00. Which gate is the opposite of OR?

> Work the rows: 00 gives 1 & 1 = 1, and every other row has a 1 input, whose NOT is 0, so the AND gives 0. The column is 1, 0, 0, 0. That is OR flipped: OR is 0 only for 00. OR followed by NOT is NOR. Two circuits with the same truth table are the same gate, however they are built.
```

Gates with more inputs work the same way ([Gates with three or more inputs](#/m1-gate-4)). To build a gate from a description, list the input rows that give 1, write each row as an AND term, and join the terms with OR. Worked example: "y is 1 when exactly one input is 1" has three such rows: 100, 010 and 001. The row 010 is `~a & b & ~c`. It is 1 only for that one row.

```code
title: Exactly two inputs are 1
lang: sv
hint: List the rows with exactly two 1s: 110, 101 and 011. Row 111 has three 1s, so it is not on the list.
hint: Row 110 is `a & b & ~c`. Write the other two the same way and join the three with `|`.
hint: `assign y = (a & b & ~c) | (a & ~b & c) | (~a & b & c);`
Write the module `two_of3`: `y` is 1 when **exactly two** of `a`, `b`, `c` are 1. The starter is the majority gate (two **or more**), which is also 1 when all three are 1.

~~~starter
module two_of3(input logic a, b, c, output logic y);
  assign y = (a & b) | (a & c) | (b & c);
endmodule
~~~
~~~check
logic a, b, c, y;
two_of3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b0)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b0)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b0)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b1)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b0)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b1)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b1)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module two_of3(input logic a, b, c, output logic y);
  assign y = (a & b & ~c) | (a & ~b & c) | (~a & b & c);
endmodule
~~~
```

## Step 2: Gates from transistors

In CMOS, a pMOS (closed when its gate is 0) pulls the output up to VDD, and an nMOS (closed when its gate is 1) pulls it down to GND ([CMOS NAND and NOR](#/m1-cmos-3)). The recipe from [Designing bigger CMOS gates](#/m1-cmos-4):

1. Write when `Y` should be **0**. Build that with nMOS: AND is **series**, OR is **parallel**.
2. The pull-up uses pMOS with every series swapped for parallel, and every parallel for series.

Worked example, Figure 1.52 from that lesson: `Y = ~((A & B) | C)`. Pull-down: A and B in series (the AND), and that chain in parallel with C (the OR). Pull-up, swapped: A and B in parallel, and that pair in series with C. The key lines for the pull-down are `nmos nb(md, gnd, b); nmos na(y, md, a);` (the series chain through `md`) and `nmos nc(y, gnd, c);` (the parallel path).

Now the same recipe one size up: `Y = ~((A & B) | (C & D))`, an AND-OR-INVERT gate with two pairs.

```text
pull-down (Y = 0 when A&B or C&D):     pull-up (swapped):

    Y ---+--------+                          VDD
         |        |                       +---+---+
    A ---[   C ---[                   A -o[   B -o[      A, B in parallel
         | m1     | m2                    +---+---+
    B ---[   D ---[                           | u
         |        |                       +---+---+
   GND --+--------+                   C -o[   D -o[      C, D in parallel
                                          +---+---+
                                              |
                                              Y
```

```code
title: A CMOS AND-OR-INVERT gate with two pairs
lang: sv
hint: The pull-down is right. The starter's pull-up copies the pull-down's shape (two series pairs side by side). The recipe swaps it.
hint: Pull-up: pMOS `a` and `b` both join `vdd` to `u` (parallel). Then pMOS `c` and `d` both join `u` to `y` (parallel). The two pairs are in series through `u`.
hint: `pmos pa(u, vdd, a); pmos pb(u, vdd, b); pmos pc(y, u, c); pmos pd(y, u, d);`
Write the module `cmos_aoi22`: `y = ~((a & b) | (c & d))`, eight transistors, one stage. The check tries all 16 rows. In the starter, some rows have no path at all (`z`), and two have both paths closed (`x`).

~~~starter
module cmos_aoi22(input logic a, b, c, d, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2, u, u2;
  // pull-down: (a series b) parallel (c series d)
  nmos na(y, m1, a);
  nmos nb(m1, gnd, b);
  nmos nc(y, m2, c);
  nmos nd(m2, gnd, d);
  // pull-up: copied the pull-down's shape (wrong)
  pmos pa(u, vdd, a);
  pmos pb(y, u, b);
  pmos pc(u2, vdd, c);
  pmos pd(y, u2, d);
endmodule
~~~
~~~check
logic a, b, c, d; wire y;
cmos_aoi22 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
integer i;
initial begin
  for (i = 0; i < 16; i = i + 1) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b", a, b, c, d), y, 1'(~((a & b) | (c & d))))
  end
  $finish;
end
~~~
~~~solution
module cmos_aoi22(input logic a, b, c, d, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2, u;
  nmos na(y, m1, a);
  nmos nb(m1, gnd, b);
  nmos nc(y, m2, c);
  nmos nd(m2, gnd, d);
  pmos pa(u, vdd, a);
  pmos pb(u, vdd, b);
  pmos pc(y, u, c);
  pmos pd(y, u, d);
endmodule
~~~
```

```quiz
This question is new. In a 2-input CMOS NAND gate (pMOS P1 and P2 in parallel to VDD, nMOS N1 and N2 in series to GND), the transistor N2 breaks open and never conducts. With A = 1 and B = 1, what does the output `y` show?

- [ ] 0, because both inputs are 1 and a NAND gives 0 for that row. :: The truth table assumes the path to GND is complete. With N2 gone, the series path is cut.
- [ ] 1, because the broken transistor leaves the pull-up in charge. :: With A = B = 1 both pMOS are open, so the pull-up has no path to VDD either.
- [ ] x, because the two networks fight over the output. :: A fight needs both networks closed. Here neither is.
- [x] z, because neither VDD nor GND is connected to `y`.

> A = B = 1 opens both pMOS, so there is no path to VDD. The series nMOS path to GND is cut at N2, so there is no path to GND either. Nothing drives `y`, so it floats, shown as z. A short between VDD and GND would show as x.
```

## Step 3: Valid levels and noise

A wire carries a voltage, and the receiver turns it into a bit only if it is outside the forbidden zone ([Logic levels](#/m1-volt-1)). For HCMOS (3.3 V): VIL = 1.0 V, VIH = 2.3 V, VOL = 0.1 V, VOH = 3.2 V. A voltage at or below VIL is a valid 0, at or above VIH a valid 1, and in between is forbidden. The noise margins are NMH = VOH − VIH = 0.9 V and NML = VIL − VOL = 0.9 V ([Noise margins](#/m1-volt-2)). Example: a worst-case 1 at 3.2 V that loses 0.5 V on the wire arrives at 2.7 V, still at or above VIH, so it is a valid 1.

```quiz
This question is new. An HCMOS gate drives a 1 at its worst-case output, VOH = 3.2 V. Along a long wire the signal picks up noise that lowers it by 1.0 V. What does the receiver see?

- [ ] A valid 1, because 2.2 V is still more than half of 3.3 V. :: The receiver's rule is VIH = 2.3 V, not half of VDD. Anything between VIL and VIH is forbidden.
- [x] A forbidden level: 2.2 V is below VIH = 2.3 V and above VIL = 1.0 V.
- [ ] A valid 0, because the voltage went down. :: A 0 needs the voltage at or below VIL = 1.0 V. Falling to 2.2 V is not enough.
- [ ] A valid 1, because the noise margin is there to protect the signal from any amount of noise. :: The margin is 0.9 V. Noise of 1.0 V is bigger than the margin, so it is not protected.

> The 1 starts at 3.2 V and loses 1.0 V, so it arrives at 2.2 V. That is below VIH = 2.3 V (the limit for a valid 1) and above VIL = 1.0 V (the limit for a valid 0), so it is in the forbidden zone. The noise margin is 0.9 V, and this noise is 1.0 V.
```

A gate also **repairs** a signal ([Why gates clean up signals](#/m1-volt-3)): any valid input gives a fresh output, at least as good as VOL for a 0 or VOH for a 1. So noise does not add up across a gate. Each wire between two gates gets its own budget of 0.9 V. Worked example, a 1 sent through a buffer in the middle:

```text
driver --wire 1--> buffer --wire 2--> receiver
3.2 V   -0.6 V     2.6 V in (valid 1)
                   3.2 V out  -0.7 V   2.5 V in (valid 1)
```

The total noise is 1.3 V, more than the 0.9 V margin, but each wire alone is under 0.9 V, so the 1 arrives safely. Without the buffer, 3.2 − 1.3 = 1.9 V would be forbidden.

```code
title: Noise on each side of a buffer
lang: sv
hint: The buffer sends out a fresh 3200 mV. So wire 2 starts from 3200 mV, not from what wire 1 delivered.
hint: Wire 1 is fine when `3200 - n1 >= 2300`. Write the same test for wire 2 and join them with `&`.
hint: `assign ok = (12'd3200 - n1 >= 12'd2300) & (12'd3200 - n2 >= 12'd2300);`
Write the module `two_hops`. A worst-case HCMOS 1 (3200 mV) crosses wire 1, which takes off `n1` mV, then a buffer, then wire 2, which takes off `n2` mV. `ok` is 1 when every gate along the way reads a valid 1 (VIH = 2300 mV). The starter adds up both noises as if there were no buffer.

~~~starter
module two_hops(input logic [11:0] n1, n2, output logic ok);
  assign ok = (12'd3200 - n1 - n2 >= 12'd2300);
endmodule
~~~
~~~check
logic [11:0] n1, n2;
logic ok;
two_hops dut(.n1(n1), .n2(n2), .ok(ok));
initial begin
  n1 = 12'd600; n2 = 12'd700; #1 `CHECK("n1=600 n2=700 mV", ok, 1'b1)
  n1 = 12'd900; n2 = 12'd900; #1 `CHECK("n1=900 n2=900 mV", ok, 1'b1)
  n1 = 12'd200; n2 = 12'd300; #1 `CHECK("n1=200 n2=300 mV", ok, 1'b1)
  n1 = 12'd1000; n2 = 12'd0;  #1 `CHECK("n1=1000 n2=0 mV", ok, 1'b0)
  n1 = 12'd100; n2 = 12'd950; #1 `CHECK("n1=100 n2=950 mV", ok, 1'b0)
  $finish;
end
~~~
~~~solution
module two_hops(input logic [11:0] n1, n2, output logic ok);
  assign ok = (12'd3200 - n1 >= 12'd2300) & (12'd3200 - n2 >= 12'd2300);
endmodule
~~~
```

## Step 4: Delay and power

Every gate takes time to change its output ([Propagation delay](#/m1-time-1)). In a ring of an odd number of inverting gates, the signal goes around the loop, flips each time, and the output oscillates. One full period needs the edge to go round the ring **twice**: once for the rising half and once for the falling half ([The ring oscillator](#/m1-time-2)). So the period is 2 × (the total delay of one trip round the loop). When every gate has the same delay, that is 2 × (number of gates) × (delay per gate).

Worked example: the three-gate ring with the enable NAND, every gate `#1`. One trip is 1 + 1 + 1 = 3, so the period is 6. Make the NAND `#2` and the trip is 2 + 1 + 1 = 4, so the period becomes 8. The key idea: add up the delays round the loop, then double.

```code
title: A ring with different gate delays
lang: sv
hint: One trip round the loop is the NAND's delay plus both NOT delays. The period is twice that.
hint: The NAND is `#1` and the first NOT is `#2`, so the trip so far is 3. The trip must be 6 for a period of 12.
hint: Change the last line to `assign #3 out = ~n2;`
Fix `ring_mixed`: the NAND has delay 1 and the first NOT has delay 2. Choose the delay of the second NOT so the period is 12. The starter gives it delay 1.

~~~starter
module ring_mixed(input logic en, output logic out);
  logic n1, n2;
  assign #1 n1 = ~(en & out);
  assign #2 n2 = ~n1;
  assign #1 out = ~n2;
endmodule
~~~
~~~check
logic en, out;
ring_mixed dut(.en(en), .out(out));
integer t0 = 0, period = 0;
always @(posedge out) begin period = $time - t0; t0 = $time; end
initial begin
  en = 0; #20;
  `CHECK("en=0: ring held at 1", out, 1'b1)
  en = 1;
  #5 `CHECK("5 after en=1", out, 1'b1)
  #2 `CHECK("7 after en=1", out, 1'b0)
  #6 `CHECK("13 after en=1", out, 1'b1)
  #40;
  `CHECK("period", period, 12)
  $finish;
end
~~~
~~~solution
module ring_mixed(input logic en, output logic out);
  logic n1, n2;
  assign #1 n1 = ~(en & out);
  assign #2 n2 = ~n1;
  assign #3 out = ~n2;
endmodule
~~~
```

```quiz
This question is new. A ring of 5 identical NOT gates has a period of 20 ns. You add two more of the same NOT gates to the ring. What is the new period, in ns? Type the number.

= 28
hint: First find one gate's delay: 20 = 2 x 5 x (delay).
hint: Each gate takes 2 ns. Now use 7 gates.

> 20 = 2 × 5 × t, so t = 2 ns. With 7 gates the period is 2 × 7 × 2 = 28 ns. Adding gates in pairs keeps the count odd, so the ring still oscillates, just more slowly.
```

Power also depends on voltage and frequency ([Where the power goes](#/m1-time-4)). Dynamic power is ½ × a × C × VDD² × f. With the same activity a and capacitance C, power goes with the **square** of VDD and in **direct proportion** to f. Example: a chip uses 1 W at 3.3 V and 100 MHz. At 1.65 V (half), it uses a quarter, 0.25 W. If the clock also drops to 50 MHz (half), it halves again: 0.125 W.

```code
title: Lower the supply and the clock
lang: sv
hint: Two ratios change the power: the voltage ratio, which counts twice (squared), and the frequency ratio, which counts once.
hint: The voltage ratio is `v_new / v_old` and the frequency ratio is `f_new / f_old`. Multiply `p_old` by the voltage ratio twice and the frequency ratio once.
hint: `assign p_new = p_old * (v_new / v_old) * (v_new / v_old) * (f_new / f_old);`
Write the module `scale_power`: the chip uses `p_old` watts at `v_old` volts and clock `f_old` MHz. Output its dynamic power `p_new` at `v_new` volts and `f_new` MHz, with a and C the same. The starter doesn't scale at all.

~~~starter
module scale_power(input real p_old, v_old, v_new, f_old, f_new, output real p_new);
  assign p_new = p_old;
endmodule
~~~
~~~check
real p_old, v_old, v_new, f_old, f_new, p_new;
scale_power dut(.p_old(p_old), .v_old(v_old), .v_new(v_new), .f_old(f_old), .f_new(f_new), .p_new(p_new));
initial begin
  p_old = 1.0; v_old = 3.3; v_new = 1.65; f_old = 100.0; f_new = 100.0; #1
  `CHECK_TRUE("3.3 V to 1.65 V, same clock", p_new > 0.249 && p_new < 0.251, "expected about 0.25 W")
  p_old = 1.0; v_old = 3.3; v_new = 1.65; f_old = 100.0; f_new = 50.0; #1
  `CHECK_TRUE("3.3 V to 1.65 V, 100 MHz to 50 MHz", p_new > 0.1249 && p_new < 0.1251, "expected about 0.125 W")
  p_old = 2.0; v_old = 1.0; v_new = 0.8; f_old = 1000.0; f_new = 1500.0; #1
  `CHECK_TRUE("1.0 V to 0.8 V, 1000 MHz to 1500 MHz", p_new > 1.919 && p_new < 1.921, "expected about 1.92 W")
  $finish;
end
~~~
~~~solution
module scale_power(input real p_old, v_old, v_new, f_old, f_new, output real p_new);
  assign p_new = p_old * (v_new / v_old) * (v_new / v_old) * (f_new / f_old);
endmodule
~~~
```

## Step 5: Put it together

Last, the whole Lab 1 NOR circuit, then a ring. In Lab 1, each switch (with its pull-down resistor) feeds a NOT gate from the 7404 chip, the two NOT outputs feed a NAND from the 7400 chip (that much is an OR, node n1), and the CD4007 transistor NOT turns n1 into the LED wire ([The CMOS NOT gate](#/m1-cmos-2)). Delays add along a path: a change has to pass each gate in turn, and each gate waits for its input to change before it starts.

```text
switch A --> NOT (7404) --\
                           NAND (7400) --> n1 --> NOT (CD4007) --> LED
switch B --> NOT (7404) --/
```

```quiz
This question is new, based on the Lab 1 circuit (the delays are made up). Each 7404 NOT and the 7400 NAND take 10 ns, and the CD4007 NOT takes 20 ns. Both switches are open and the LED is on. Switch A closes. How long after that does the LED wire change?

- [ ] 20 ns: only the CD4007 NOT drives the LED, so only its own delay counts. :: The CD4007 can't start until n1 changes, and n1 waits for A's NOT and the NAND first.
- [ ] 80 ns: the edge has to pass each gate twice, the way it does in a ring. :: The factor of 2 belongs to a loop, which needs a rising and a falling trip. This path has no loop, so the edge passes once.
- [x] 40 ns: the edge passes A's NOT, the NAND and the CD4007 NOT in turn.
- [ ] 50 ns: the edge passes both 7404 NOTs, the NAND and the CD4007 NOT. :: Only switch A changed. B's NOT output stays at 1 the whole time, so its delay is not on the path.

> The change starts at switch A and moves forward one gate at a time: A's NOT (10 ns), the NAND (10 ns), the CD4007 NOT (20 ns). That is 40 ns. B's NOT is not on the path, because its input never changed. The ring's "twice round" rule only applies to a loop.
```

Now build a ring where two of the gates are transistor-level NOTs. A real transistor gate reacts after a delay, so here each stage's delay is a delayed wire: `assign #1 n2 = w2;` copies `w2` onto `n2` one time unit later. The first gate is the NAND with the enable. The starter forgot the delay on the last stage, so its period is 4 instead of 6.

```code
title: A ring with transistor-level NOTs
lang: sv
hint: Press Check first and read the period row. A stage is missing its one-unit delay.
hint: The last NOT drives `w3`, and `out` should follow `w3` one unit later.
hint: Replace `assign out = w3;` with `assign #1 out = w3;`
Fix `ring_cmos` so its period is 6. Keep the module `cmos_not` as it is.

~~~starter
module cmos_not(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
  nmos n1(y, gnd, a);
endmodule

module ring_cmos(input logic en, output wire out);
  logic n1;
  wire w2, n2, w3;
  assign #1 n1 = ~(en & out);
  cmos_not u2(n1, w2);
  assign #1 n2 = w2;
  cmos_not u3(n2, w3);
  assign out = w3;
endmodule
~~~
~~~check
logic en; wire out;
ring_cmos dut(.en(en), .out(out));
integer t0 = 0, period = 0;
always @(posedge out) begin period = $time - t0; t0 = $time; end
initial begin
  en = 0; #10;
  `CHECK("en=0: ring held at 1", out, 1'b1)
  en = 1;
  #2 `CHECK("2 after en=1", out, 1'b1)
  #2 `CHECK("4 after en=1", out, 1'b0)
  #3 `CHECK("7 after en=1", out, 1'b1)
  #30;
  `CHECK("period", period, 6)
  $finish;
end
~~~
~~~solution
module cmos_not(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
  nmos n1(y, gnd, a);
endmodule

module ring_cmos(input logic en, output wire out);
  logic n1;
  wire w2, n2, w3;
  assign #1 n1 = ~(en & out);
  cmos_not u2(n1, w2);
  assign #1 n2 = w2;
  cmos_not u3(n2, w3);
  assign #1 out = w3;
endmodule
~~~
```

## Recap

- Name a gate from its truth table. To build one from words, write an AND term for each row that gives 1 and join them with OR.
- CMOS: in the pull-down, AND is series and OR is parallel; the pull-up swaps them. A cut path makes `z`, and two closed paths make `x`.
- A voltage is a valid 0 at or below VIL and a valid 1 at or above VIH. Noise bigger than the noise margin can push a signal into the forbidden zone, but each gate starts the budget again.
- Delays add along a path. A ring needs an odd number of inverting gates, and its period is 2 × the delay round the loop.
- Dynamic power goes with VDD squared and with f, so a lower supply saves the most.
