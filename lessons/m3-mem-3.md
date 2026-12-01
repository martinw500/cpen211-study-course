# The D flip-flop

```video
YW-_GkUguMM | D flip-flop · Ben Eater · 16 min
```

By the end of this lesson you can explain how two D latches make a flip-flop that copies D only at the rising edge of the clock, and tell a latch from a flip-flop on the same waveform.

Ben Eater makes the edge with a resistor and capacitor instead of two latches. The result is the same edge-triggered behaviour, but the circuit in this course is the two-latch one, called master-slave.

## Step 1: Q changes only at the rising edge

A latch ([The D latch](#/m3-mem-2)) is open for the whole time CLK is 1. A **flip-flop** is **edge-triggered**: it looks at D at the instant CLK goes from 0 to 1 (the rising edge, from [Clock signals](#/m1-time-3)) and copies it to Q. At all other times Q ignores D. The lecture's picture is a rowing crew: nothing happens between strokes, and everyone moves together on the stroke.

Another way to see it: the rising edge is the moment a photo is taken of D. Q shows that photo until the next edge.

Here Q starts at 0. The rising edges are at units 2, 10 and 18.

```text
unit 000000000011111111112222
     012345678901234567890123
CLK  __‾‾‾‾____‾‾‾‾____‾‾‾‾__
D    _‾‾‾___‾‾___‾‾‾‾‾‾‾‾‾___
Q    __‾‾‾‾‾‾‾‾________‾‾‾‾‾‾    changes only at a rising edge
```

At unit 2, D is 1, so Q becomes 1. D falls at unit 4 and pulses at units 7-8, but Q ignores both. At unit 10, D is 0, so Q becomes 0. D rises at unit 12, but Q waits for the edge at unit 18 to pick it up.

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

From DDCA Exercise 3.5 (the textbook has a solution): "Given the input waveforms shown in Figure 3.63, sketch the output, Q, of a D flip-flop." These are the same waveforms as for the latch in Exercise 3.3, redrawn on the same grid as last lesson (edges moved onto whole units, D never changing at a clock edge). CLK is high at units 2-7, 14-17, 20-23 and 28-31, so the rising edges are at units 2, 14, 20 and 28.

```text
unit  0         1         2         3
      01234567890123456789012345678901
CLK   __‾‾‾‾‾‾______‾‾‾‾__‾‾‾‾____‾‾‾‾
D     ____‾‾____‾‾____‾‾‾‾‾‾___‾‾‾‾‾‾‾
```

The flip-flop only looks at D at each rising edge, and holds that value until the next one.

```quiz
Type the flip-flop's Q at units 5, 10, 16, 22, 26 and 29, the same units you used for the latch: six characters, no spaces.

= 000111
hint: First find D at each rising edge: units 2, 14, 20 and 28.
hint: D is 0 at unit 2, 0 at unit 14, 1 at unit 20 and 1 at unit 28. Q holds each value until the next edge.
hint: Units 5 and 10 come after edge 2, unit 16 after edge 14, units 22 and 26 after edge 20, unit 29 after edge 28.

> D is 0 at the edges at units 2 and 14, and 1 at the edges at 20 and 28. So Q is 0 at units 5, 10 and 16, and 1 at units 22, 26 and 29. Set it beside the latch's answer from Exercise 3.3, 101001. The latch let the pulse at units 4-5 through, and it followed D down at unit 22. The flip-flop ignored both, because neither happened at a rising edge.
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

Two flip-flops in a row show this twice. The first copies `d` into `q1`. The second copies `q1` into `q2`. Trace it with D=1 the whole time:

| moment | q1 | q2 |
| --- | --- | --- |
| power-up | x | x |
| after edge 1 | 1 (copied D) | x (copied q1, which was still x) |
| after edge 2 | 1 | 1 (copied q1) |

So `q2` needs **two** edges to hold a known value. Each flip-flop takes a photo of its input at the edge, and at edge 1 the second one photographs an unknown.

```code
title: Two flip-flops in a row
lang: sv
hint: You need two `dff` instances and the wire `q1` between them.
hint: The first takes `.d(d)` and drives `.q(q1)`. The second takes `.d(q1)` and drives `.q(q2)`. Both share `clk`.
hint: `dff f1(.clk(clk), .d(d), .q(q1)); dff f2(.clk(clk), .d(q1), .q(q2));`
Write `chain2`: two `dff`s in a row, with outputs `q1` and `q2`. The check expects `q2` to be `x` after the first edge and to hold the first edge's D after the second. The starter has only the first flip-flop.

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

module chain2(input logic clk, d, output logic q1, q2);
  dff f1(.clk(clk), .d(d), .q(q1));
  assign q2 = q1;
endmodule
~~~
~~~check
logic clk, d, q1, q2;
chain2 dut(.clk(clk), .d(d), .q1(q1), .q2(q2));
initial begin
  clk = 0; d = 1; #3
  `CHECK("before any edge: q1", q1, 1'bx)
  `CHECK("before any edge: q2", q2, 1'bx)
  clk = 1; #2 `CHECK("after edge 1, d=1: q1", q1, 1'b1)
  `CHECK("after edge 1: q2 copied an unknown", q2, 1'bx)
  d = 0; #2 `CHECK("clk high, d changed to 0: q1 holds 1", q1, 1'b1)
  clk = 0; #2 `CHECK("clk low again: q2 still unknown", q2, 1'bx)
  clk = 1; #2 `CHECK("after edge 2, d=0: q1", q1, 1'b0)
  `CHECK("after edge 2: q2 has edge 1's value", q2, 1'b1)
  clk = 0; #2 clk = 1; #2 `CHECK("after edge 3: q2", q2, 1'b0)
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

module chain2(input logic clk, d, output logic q1, q2);
  dff f1(.clk(clk), .d(d), .q(q1));
  dff f2(.clk(clk), .d(q1), .q(q2));
endmodule
~~~
```

From DDCA Question 3.3 (the textbook has a solution): "What is the difference between a latch and a flip-flop? Under what circumstances is each one preferable?"

```quiz
Answer it in your own words first, then pick the option closest to yours.

- [ ] A latch copies D only at the clock edge; a flip-flop passes D while CLK is 1. Use latches with one clock. :: That has the two the wrong way round. The latch is the one that is open for the whole high phase.
- [x] A latch passes D while CLK is 1; a flip-flop copies D only at the edge. Use flip-flops with one clock.
- [ ] They behave the same, but a flip-flop needs more gates, so use latches wherever you can. :: They behave differently: a latch is open for the whole high phase, a flip-flop for an instant.
- [ ] A flip-flop stores two bits and a latch stores one, so use flip-flops when you need more. :: Each stores one bit. The difference is when they copy D.

> The textbook's answer: a latch lets D flow through to Q while the clock is high, and a flip-flop lets D through only at the clock edge. With a single clock, flip-flops are preferred: data moves exactly one step per edge. Latches are preferred in "two-phase" systems, which use two separate clocks. The textbook says the two clocks are there to avoid a kind of timing failure that the Timing unit covers later.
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
