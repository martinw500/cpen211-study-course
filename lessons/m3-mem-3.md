# The D flip-flop

```video
YW-_GkUguMM | D flip-flop · Ben Eater · 16 min
```

By the end of this lesson you can explain how two D latches make a flip-flop that copies D only at the rising edge of the clock, and tell a latch from a flip-flop on the same waveform.

Ben Eater makes the edge with a resistor and capacitor instead of two latches. The result is the same edge-triggered behaviour, but the circuit in this course is the two-latch one, called master-slave.

## Step 1: Q changes only at the rising edge

A latch ([The D latch](#/m3-mem-2)) is open for the whole time CLK is 1. A **flip-flop** is **edge-triggered**: it looks at D at the instant CLK goes from 0 to 1 (the rising edge, from [Clock signals](#/m1-time-3)) and copies it to Q. At all other times Q ignores D. The lecture's picture is a rowing crew: nothing happens between strokes, and everyone moves together on the stroke.

Another way to see it: the rising edge is the moment a photo is taken of D. Q shows that photo until the next edge.

```text
CLK  ___‾‾‾‾____‾‾‾‾____
D    _‾‾___‾‾‾‾‾____‾‾‾_
Q    ____‾‾‾‾‾‾‾‾‾‾‾____    only changes just after a rising edge
```

The symbol of a flip-flop has a small triangle on the clock input to show it is edge-triggered.

```quiz
A D flip-flop has Q = 0. D is 1 for a long time and then goes back to 0, but CLK stays 0 throughout. What is Q?

- [ ] 1, because D was 1 for a long time. :: A flip-flop does not copy D at all unless the clock rises.
- [x] 0, because there was no rising edge.
- [ ] 1 for as long as D is 1, like a latch. :: That is what a latch does while CLK=1. A flip-flop only reacts to the edge.
- [ ] `x`, because D changed without the clock. :: Q holds 0. It simply was not told to change.

> No rising edge, no copy. Q keeps its 0 however D moves.
```

The flip-flop is built from two latches whose clocks are opposite. Start by making those two clocks.

```code
title: The two clock phases
lang: sv
hint: The master latch is open when CLK is 0, so its clock is the opposite of `clk`.
hint: The slave latch is open when CLK is 1, so its clock is `clk` itself.
hint: `assign mclk = ~clk; assign sclk = clk;`
Write `phases`: output `mclk` is the opposite of `clk`, and `sclk` is the same as `clk`. The starter has both the same.

~~~starter
module phases(input logic clk, output logic mclk, sclk);
  assign mclk = clk;
  assign sclk = clk;
endmodule
~~~
~~~check
logic clk, mclk, sclk;
phases dut(.clk(clk), .mclk(mclk), .sclk(sclk));
initial begin
  clk = 0; #1 `CHECK("clk=0: mclk", mclk, 1'b1)
  `CHECK("clk=0: sclk", sclk, 1'b0)
  clk = 1; #1 `CHECK("clk=1: mclk", mclk, 1'b0)
  `CHECK("clk=1: sclk", sclk, 1'b1)
  $finish;
end
~~~
~~~solution
module phases(input logic clk, output logic mclk, sclk);
  assign mclk = ~clk;
  assign sclk = clk;
endmodule
~~~
```

## Step 2: Inside the flip-flop

Chain two D latches. The first is the **master**, open when CLK=0. The second is the **slave**, open when CLK=1. The master's Q (call it `qm`) is the slave's D.

Trace D=1 through one rising edge. Before it, Q = 0.

| moment | CLK | master (open when 0) | qm | slave (open when 1) | Q |
| --- | --- | --- | --- | --- | --- |
| CLK = 0, D=1 | 0 | open: copies D | 1 | closed | 0 |
| rising edge | 0 to 1 | closes, keeps 1 | 1 | opens | 1 |
| CLK = 1, D changes to 0 | 1 | closed: ignores D | 1 | open: passes qm | 1 |

When CLK=0 the master follows D and the slave holds the old Q. At the rising edge the master freezes and the slave opens, so Q gets the frozen value. While CLK=1 the master is closed, so changes on D cannot reach Q. There is never a moment when both are open, so D never flows straight to Q.

```quiz
CLK=1, and D changes from 1 to 0. Which latch stops that change from reaching Q?

- [ ] The slave, because it is closed when CLK=1. :: The slave is open when CLK=1. It passes whatever the master holds.
- [x] The master, because it is closed when CLK=1.
- [ ] Neither. The change reaches Q a moment later. :: That is how one latch behaves. Two latches on opposite phases are how the flip-flop avoids it.
- [ ] The inverter on CLK, which blocks D. :: The inverter only flips the clock for the master. It does not touch D.

> The master latch is open only when CLK=0. At CLK=1 it is closed, so it holds the value it had at the edge, and the new D never reaches the slave.
```

The latches from the last lesson are in the editor. Build the flip-flop from two `dlatch` instances. You need the wire `qm` between them ([Building a module from modules](#/m2-hier-1)).

```code
title: Build a D flip-flop
lang: sv
hint: The master takes `.clk(~clk)` and `d`, and outputs `qm`.
hint: The slave takes `.clk(clk)` and `qm`, and outputs `q`.
hint: `dlatch master(.clk(~clk), .d(d), .q(qm), .qb()); dlatch slave(.clk(clk), .d(qm), .q(q), .qb());`
Write `dff` from two `dlatch` instances: master on `~clk`, slave on `clk`. The starter has only a latch, so Q follows D during the whole high phase.

~~~starter
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dff(input logic clk, d, output logic q);
  logic qm;
  dlatch slave(.clk(clk), .d(d), .q(q), .qb());
endmodule
~~~
~~~check
logic clk, d, q;
dff dut(.clk(clk), .d(d), .q(q));
initial begin
  clk = 0; d = 1; #2
  clk = 1; #2 `CHECK("edge 1, d=1: q", q, 1'b1)
  d = 0; #2 `CHECK("clk high, d changed to 0: q holds 1", q, 1'b1)
  clk = 0; #2 `CHECK("clk low, d=0: q still 1", q, 1'b1)
  clk = 1; #2 `CHECK("edge 2, d=0: q", q, 1'b0)
  d = 1; #2 `CHECK("clk high, d changed to 1: q holds 0", q, 1'b0)
  clk = 0; #2 d = 0; #2
  clk = 1; #2 `CHECK("edge 3, d=0: q", q, 1'b0)
  $finish;
end
~~~
~~~solution
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dff(input logic clk, d, output logic q);
  logic qm;
  dlatch master(.clk(~clk), .d(d), .q(qm), .qb());
  dlatch slave(.clk(clk), .d(qm), .q(q), .qb());
endmodule
~~~
```

## Step 3: A latch and a flip-flop on the same waveform

From DDCA Exercise 3.5 (the textbook has a solution): sketch Q of a D flip-flop for the waveforms of Figure 3.63, the same ones as for the latch in Exercise 3.3. Here is the redrawn figure (CLK is high at units 2-7, 14-17, 20-23, 28-31, and the rising edges are at units 2, 14, 20 and 28):

```text
unit  0         1         2         3
      01234567890123456789012345678901
CLK   __‾‾‾‾‾‾______‾‾‾‾__‾‾‾‾____‾‾‾‾
D     ____‾‾____‾‾____‾‾‾‾‾‾___‾‾‾‾‾‾‾
```

The flip-flop only looks at D at each rising edge. At unit 2, D is 0. At unit 14, D is 0. At unit 20, D is 1. At unit 28, D is 1.

```quiz
Type the value Q takes after each of the four rising edges (units 2, 14, 20, 28), four characters in a row.

= 0011
hint: Read D at each edge: unit 2, 14, 20, 28.
hint: D is 0 at unit 2, 0 at unit 14, 1 at unit 20, 1 at unit 28.
hint: 0, 0, 1, 1.

> D is 0 at the first two edges and 1 at the last two, so Q is 0, 0, 1, 1. Compare the latch (Exercise 3.3, last lesson): it follows D whenever CLK is high, so it showed 001100 in units 2-7. The flip-flop ignores the pulse on D at units 4-5, and it also ignores D's rise at unit 25. After unit 20 the flip-flop's Q is 1 all the way to unit 27, while the latch's Q fell back to 0 at unit 22.
```

Now do it in code: feed the same inputs to a latch and a flip-flop and watch where they differ. `dlatch` and `dff` are in the editor.

```code
title: Latch and flip-flop side by side
lang: sv
hint: Instance `dlatch` with `.q(ql)` and `dff` with `.q(qf)`.
hint: Both get the same `clk` and `d`. The latch also has a `.qb()`.
hint: `dlatch l(.clk(clk), .d(d), .q(ql), .qb()); dff f(.clk(clk), .d(d), .q(qf));`
Write `pair`: a latch output `ql` and a flip-flop output `qf` with the same `clk` and `d`. The starter makes both outputs the same latch.

~~~starter
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dff(input logic clk, d, output logic q);
  logic qm;
  dlatch master(.clk(~clk), .d(d), .q(qm), .qb());
  dlatch slave(.clk(clk), .d(qm), .q(q), .qb());
endmodule

module pair(input logic clk, d, output logic ql, qf);
  logic qb;
  dlatch l(.clk(clk), .d(d), .q(ql), .qb(qb));
  assign qf = ql;
endmodule
~~~
~~~check
logic clk, d, ql, qf;
pair dut(.clk(clk), .d(d), .ql(ql), .qf(qf));
initial begin
  clk = 0; d = 0; #2
  clk = 1; #2 `CHECK("edge, d=0: latch", ql, 1'b0)
  `CHECK("edge, d=0: flip-flop", qf, 1'b0)
  d = 1; #2 `CHECK("clk high, d rose: latch follows", ql, 1'b1)
  `CHECK("clk high, d rose: flip-flop holds", qf, 1'b0)
  d = 0; #2 `CHECK("clk high, d fell: latch follows", ql, 1'b0)
  clk = 0; d = 1; #2
  clk = 1; #2 `CHECK("next edge, d=1: latch", ql, 1'b1)
  `CHECK("next edge, d=1: flip-flop", qf, 1'b1)
  $finish;
end
~~~
~~~solution
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dff(input logic clk, d, output logic q);
  logic qm;
  dlatch master(.clk(~clk), .d(d), .q(qm), .qb());
  dlatch slave(.clk(clk), .d(qm), .q(q), .qb());
endmodule

module pair(input logic clk, d, output logic ql, qf);
  dlatch l(.clk(clk), .d(d), .q(ql), .qb());
  dff f(.clk(clk), .d(d), .q(qf));
endmodule
~~~
```

## Step 4: Before the first edge

When the circuit powers up, Q has no known value. Until the first rising edge copies D, Q is "0 or 1", and the simulator shows `x`. The lecture draws Q as an unknown until the first edge. A real flip-flop with no reset starts at a random value.

```code
title: Q is unknown until the first edge
lang: sv
hint: Instance the `dff` from the editor.
hint: Connect `.clk(clk)`, `.d(d)` and `.q(q)`.
hint: `dff f(.clk(clk), .d(d), .q(q));`
Write `power_up`: a wrapper around a `dff`. The check expects `x` before the first edge, and the value of D after it. The starter drives Q from D, so it is never unknown.

~~~starter
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dff(input logic clk, d, output logic q);
  logic qm;
  dlatch master(.clk(~clk), .d(d), .q(qm), .qb());
  dlatch slave(.clk(clk), .d(qm), .q(q), .qb());
endmodule

module power_up(input logic clk, d, output logic q);
  assign q = d;
endmodule
~~~
~~~check
logic clk, d, q;
power_up dut(.clk(clk), .d(d), .q(q));
initial begin
  clk = 0; d = 1; #3
  `CHECK("before the first edge", q, 1'bx)
  clk = 1; #2 `CHECK("after the first edge", q, 1'b1)
  $finish;
end
~~~
~~~solution
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dff(input logic clk, d, output logic q);
  logic qm;
  dlatch master(.clk(~clk), .d(d), .q(qm), .qb());
  dlatch slave(.clk(clk), .d(qm), .q(q), .qb());
endmodule

module power_up(input logic clk, d, output logic q);
  dff f(.clk(clk), .d(d), .q(q));
endmodule
~~~
```

From DDCA Question 3.3 (the textbook has a solution): "What is the difference between a latch and a flip-flop? Under what circumstances is each one preferable?"

```quiz
Which is the best answer?

- [ ] A latch copies D only at the rising edge, and a flip-flop copies D for the whole time CLK is 1. :: That has them the wrong way round.
- [x] A latch passes D to Q while CLK is high. A flip-flop copies D only at the edge.
- [ ] They behave the same way, but a flip-flop is made from more gates than a latch is. :: They behave differently: a latch is transparent for the whole high phase, a flip-flop for an instant.
- [ ] A flip-flop stores two bits at once, while a latch only stores a single bit. :: Each stores one bit. The difference is when they copy D.

> A latch is transparent while CLK is high, so D flows through to Q. A flip-flop samples D only at the clock edge. With a single clock, flip-flops give clean one-step-per-clock behaviour, so they are preferred. Latches are used in two-phase clocking systems, which use two clocks to avoid hold-time problems.
```

## Step 5: Put it together: a 4-bit register

Four flip-flops that share one clock hold four bits at once. This is a **register**. All bits update on the same edge. Use `dff` four times. The `dff` is in the editor.

```code
title: A 4-bit register
lang: sv
hint: One `dff` per bit: bit 0 takes `d[0]` and drives `q[0]`, and so on.
hint: All four share the same `clk`.
hint: `dff b0(.clk(clk), .d(d[0]), .q(q[0]));` and the same for b1, b2, b3.
Write `reg4` from four `dff` instances. The starter has only bit 0.

~~~starter
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dff(input logic clk, d, output logic q);
  logic qm;
  dlatch master(.clk(~clk), .d(d), .q(qm), .qb());
  dlatch slave(.clk(clk), .d(qm), .q(q), .qb());
endmodule

module reg4(input logic clk, input logic [3:0] d, output logic [3:0] q);
  dff b0(.clk(clk), .d(d[0]), .q(q[0]));
endmodule
~~~
~~~check
logic clk;
logic [3:0] d, q;
reg4 dut(.clk(clk), .d(d), .q(q));
initial begin
  clk = 0; d = 4'b1010; #2
  clk = 1; #2 `CHECK("edge 1, d=1010", q, 4'b1010)
  d = 4'b0101; #2 `CHECK("clk high, d=0101: holds", q, 4'b1010)
  clk = 0; #2 `CHECK("clk low, d=0101: holds", q, 4'b1010)
  clk = 1; #2 `CHECK("edge 2, d=0101", q, 4'b0101)
  clk = 0; d = 4'b1111; #2
  clk = 1; #2 `CHECK("edge 3, d=1111", q, 4'b1111)
  clk = 0; d = 4'b0000; #2
  `CHECK("clk low before edge 4, d=0000: holds", q, 4'b1111)
  clk = 1; #2 `CHECK("edge 4, d=0000", q, 4'b0000)
  $finish;
end
~~~
~~~solution
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dff(input logic clk, d, output logic q);
  logic qm;
  dlatch master(.clk(~clk), .d(d), .q(qm), .qb());
  dlatch slave(.clk(clk), .d(qm), .q(q), .qb());
endmodule

module reg4(input logic clk, input logic [3:0] d, output logic [3:0] q);
  dff b0(.clk(clk), .d(d[0]), .q(q[0]));
  dff b1(.clk(clk), .d(d[1]), .q(q[1]));
  dff b2(.clk(clk), .d(d[2]), .q(q[2]));
  dff b3(.clk(clk), .d(d[3]), .q(q[3]));
endmodule
~~~
```

## Recap

- A flip-flop is edge-triggered: it copies D to Q only at the rising edge of CLK, and holds the rest of the time.
- A master-slave flip-flop is two D latches: the master is open when CLK=0, the slave when CLK=1, so D never flows straight to Q.
- A latch follows D for the whole high phase, glitches included. A flip-flop ignores D between edges.
- Q is unknown until the first rising edge copies D.
- Four flip-flops sharing one clock make a 4-bit register.
