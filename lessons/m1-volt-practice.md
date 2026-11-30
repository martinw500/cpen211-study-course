# Course practice: logic levels

Questions on everything in this unit: logic levels, noise margins, compatibility and transfer curves. Use the hints. Each question says whether it is official (from the textbook or a lecture) or new. Exercises 1.79 and 1.81 are in the lessons, so the textbook questions here are the two-input transfer surface (Exercise 1.83) and the other ideas from the lectures and Lab 1.

## From the textbook

**From DDCA Exercise 1.83** (figure redrawn): "Repeat Exercise 1.82 for Figure 1.50." Exercise 1.82 asks: "(a) What kind of logic gate did he find? (b) What are the approximate high and low logic levels?" The figure is a 3D surface of the output Y against inputs A and B. Its four corners, with the inputs held at 0 V or 3 V, are:

```text
 A (V)   B (V)   Y (V)
  0       0       0
  0       3       3
  3       0       3
  3       3       0
```

Y changes from one level to the other in a steep ramp whenever A or B crosses the middle, as in the one-input curves.

```quiz
From DDCA Exercise 1.83: which gate has these four corners of Y?

- [ ] NAND :: NAND gives 3 V on the first row (0 V, 0 V) and on the second and third. This table gives 0 V on the first row.
- [ ] OR :: OR gives 3 V on the last row. This table gives 0 V when both inputs are high.
- [x] XOR
- [ ] XNOR :: XNOR is the opposite: 1 when the inputs are equal. Here Y is high only when they differ.
- [ ] NOR :: NOR is 1 only when both inputs are 0. Here Y is 0 on the first row.

> Y is high when exactly one input is high, and low when the inputs are equal. That is an XOR gate.
```

```quiz
From DDCA Exercise 1.83: the solution reads the levels off the figure as VIL = 1.25 V, VIH = 2 V, VOL = 0 V and VOH = 3 V. What is the low noise margin NML, in volts?

= 1.25
hint: NML = VIL − VOL.
hint: 1.25 minus 0.

> NML = VIL − VOL = 1.25 − 0 = 1.25 V. The high margin is NMH = VOH − VIH = 3 − 2 = 1 V, so the 1 is the weaker side.
```

## From the lectures and Lab 1

Using the family table from Lecture 2 (Sep 15), slide 71 (a new question with the slide's numbers):

```quiz
A 5 V CMOS receiver has VIL = 1.35 V and VIH = 3.15 V. Select **every** driver family that is **not** guaranteed to be read correctly by it (on logic levels alone).

- [x] TTL (VOL = 0.4 V, VOH = 2.4 V)
- [ ] HCMOS (VOL = 0.1 V, VOH = 3.2 V) :: 3.2 V is above 3.15 V and 0.1 V is below 1.35 V, so it passes, with only 0.05 V of margin on a 1.
- [x] LVTTL (VOL = 0.4 V, VOH = 2.4 V)
- [x] LVCMOS (VOL = 0.36 V, VOH = 2.7 V)
- [ ] CMOS (VOL = 0.33 V, VOH = 3.84 V) :: Same family as the receiver, so it passes.

> The receiver needs VOH of at least 3.15 V. TTL (2.4 V), LVTTL (2.4 V) and LVCMOS (2.7 V) all fall short. HCMOS just reaches it (3.2 V). CMOS to CMOS is fine by design.
```

Lab 1, Step 1 builds a 3.3 V supply from a 9 V battery and an LM1117 regulator chip. The handout says the battery's "actual voltage varies slowly as the battery drains", while the logic chips "require a steady supply of 3.3 volts". A new question on that step:

```quiz
Why does Lab 1 step the 9 V battery down to 3.3 V instead of running the logic chips straight from the battery?

- [ ] The chips are made to run at 3.3 V, and 9 V would only make them run faster. :: Too much voltage does not speed a gate up. Past its allowed supply range it can damage it.
- [x] HCMOS chips accept only 2 V to 6 V, and a battery's voltage sags as it drains.
- [ ] A 9 V supply would make every output read as a 0, since it is above VIH. :: A voltage above VIH reads as a 1. The problem is the supply range of the chip, not the reading.
- [ ] A 3.3 V supply makes the forbidden zone disappear, so every voltage reads as 0 or 1. :: The forbidden zone is set by VIL and VIH, and it exists at any supply.

> A 9 V battery is outside the supply range of HCMOS chips, and its voltage drifts slowly as the battery drains. The LM1117 regulator gives a steady 3.3 V. In this course 3.3 V is a 1 and 0 V is a 0.
```

## New questions

```quiz
A new 1.8 V family has VIL = 0.63 V, VIH = 1.17 V, VOL = 0.45 V and VOH = 1.35 V. What is its high noise margin NMH, in volts?

= 0.18
hint: NMH = VOH − VIH.
hint: 1.35 minus 1.17.

> NMH = VOH − VIH = 1.35 − 1.17 = 0.18 V. NML = VIL − VOL = 0.63 − 0.45 = 0.18 V. Lower supply voltages mean smaller margins, which is why modern chips have to be so careful about noise.
```

```code
title: Pick a shared supply
lang: sv
hint: The lowest supply both chips accept is the larger of their two minimums.
hint: Use `?:` to pick the larger. Then the supply is fine if it is at most each chip's maximum.
hint: `assign vdd = (lo_a > lo_b) ? lo_a : lo_b;` and `assign ok = (vdd <= hi_a) & (vdd <= hi_b);`
Two chips share one supply. Chip A accepts a supply from `lo_a` to `hi_a` and chip B from `lo_b` to `hi_b` (millivolts, 13-bit buses). Write `shared_vdd`: `vdd` is the lowest supply both accept (the larger of the two minimums), and `ok` is 1 when that supply is also within both chips' maximums.

~~~starter
module shared_vdd(input logic [12:0] lo_a, hi_a, lo_b, hi_b, output logic [12:0] vdd, output logic ok);
  assign vdd = lo_a;
  assign ok = 1'b1;
endmodule
~~~
~~~check
logic [12:0] lo_a, hi_a, lo_b, hi_b, vdd;
logic ok;
shared_vdd dut(.lo_a(lo_a), .hi_a(hi_a), .lo_b(lo_b), .hi_b(hi_b), .vdd(vdd), .ok(ok));
initial begin
  lo_a = 2000; hi_a = 6000; lo_b = 3000; hi_b = 3600; #1
  `CHECK("HCMOS + LVTTL vdd", vdd, 13'd3000) `CHECK("HCMOS + LVTTL ok", ok, 1'b1)
  lo_a = 4750; hi_a = 5250; lo_b = 3000; hi_b = 3600; #1
  `CHECK("TTL + LVTTL vdd", vdd, 13'd4750) `CHECK("TTL + LVTTL ok", ok, 1'b0)
  lo_a = 4750; hi_a = 5250; lo_b = 4500; hi_b = 6000; #1
  `CHECK("TTL + CMOS vdd", vdd, 13'd4750) `CHECK("TTL + CMOS ok", ok, 1'b1)
  $finish;
end
~~~
~~~solution
module shared_vdd(input logic [12:0] lo_a, hi_a, lo_b, hi_b, output logic [12:0] vdd, output logic ok);
  assign vdd = (lo_a > lo_b) ? lo_a : lo_b;
  assign ok = (vdd <= hi_a) & (vdd <= hi_b);
endmodule
~~~
```

```code
title: The weaker noise margin
lang: sv
hint: First compute both margins of the link on internal wires.
hint: Pick the smaller one with `?:`, comparing `nmh` and `nml`.
hint: `assign margin = (nmh < nml) ? nmh : nml;`
Write `min_margin`. The driver's levels are `d_vol`, `d_voh` and the receiver's are `r_vil`, `r_vih` (millivolts). The check only uses links that work. `margin` is the smaller of `nmh = d_voh − r_vih` and `nml = r_vil − d_vol`.

~~~starter
module min_margin(input logic [11:0] d_vol, d_voh, r_vil, r_vih, output logic [11:0] margin);
  logic [11:0] nmh, nml;
  assign nmh = d_voh - r_vih;
  assign nml = r_vil - d_vol;
  assign margin = nmh;
endmodule
~~~
~~~check
logic [11:0] d_vol, d_voh, r_vil, r_vih, margin;
min_margin dut(.d_vol(d_vol), .d_voh(d_voh), .r_vil(r_vil), .r_vih(r_vih), .margin(margin));
initial begin
  d_vol = 400; d_voh = 2400; r_vil = 1000; r_vih = 2300; #1 `CHECK("LVTTL -> HCMOS", margin, 12'd100)
  d_vol = 100; d_voh = 3200; r_vil = 1000; r_vih = 2300; #1 `CHECK("HCMOS -> HCMOS", margin, 12'd900)
  d_vol = 360; d_voh = 2700; r_vil = 800;  r_vih = 2000; #1 `CHECK("LVCMOS -> LVTTL", margin, 12'd440)
  $finish;
end
~~~
~~~solution
module min_margin(input logic [11:0] d_vol, d_voh, r_vil, r_vih, output logic [11:0] margin);
  logic [11:0] nmh, nml;
  assign nmh = d_voh - r_vih;
  assign nml = r_vil - d_vol;
  assign margin = (nmh < nml) ? nmh : nml;
endmodule
~~~
```

```quiz
A wire between two gates is noisy, and the receiver sometimes reads a 1 when the driver was sending a 0. Which change makes the link **most** robust?

- [ ] Use a longer wire, so that the signal has more time to settle to its final value. :: A longer wire has more resistance and picks up more noise, which shrinks the margin.
- [x] Use a driver family with a lower VOL and a higher VOH, to widen both margins.
- [ ] Lower the receiver's VIH, so that more voltages count as a 1. :: A 0 that picks up noise would then reach a 1 reading sooner, and the forbidden zone that separates the two readings gets thinner.
- [ ] Remove the pull-down resistor, so that the wire is not held at 0. :: A floating wire can drift into the forbidden zone. Removing the resistor makes it worse.

> A 0 that picks up noise and is read as 1 means the noise exceeded NML. Lowering VOL widens NML = VIL − VOL, and raising VOH widens NMH = VOH − VIH. The other options do the opposite or add new problems.
```

## Recap

- Margins: NMH = VOH − VIH and NML = VIL − VOL. The smaller decides.
- A driver can drive a receiver when VOH ≥ VIH and VOL ≤ VIL, and the supply must be inside each chip's allowed range.
- A two-input gate such as XOR has a transfer surface with the same flat and steep regions, and the same logic levels as the one-input curves.
