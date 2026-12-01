# The D latch

```video
peCh_859q7Q | D latch · Ben Eater · 9 min
```

By the end of this lesson you can build a D latch from an SR latch and two AND gates, and predict its output: Q follows D while CLK is 1 and holds while CLK is 0.

## Step 1: Making S and R from a clock and data

The SR latch ([A loop that remembers](#/m3-mem-1)) has a trap: S=R=1 is invalid, and the user must remember to pulse S or R. We want something friendlier. One data wire **D** says what to store, and a clock wire **CLK** says *when* to store it.

Put two AND gates in front of the latch:

```text
S = CLK AND D
R = CLK AND (NOT D)
```

| CLK | D | S | R | what the latch does |
| --- | --- | --- | --- | --- |
| 0 | 0 | 0 | 0 | holds |
| 0 | 1 | 0 | 0 | holds |
| 1 | 0 | 0 | 1 | reset: Q = 0 |
| 1 | 1 | 1 | 0 | set: Q = 1 |

Look at the last two rows. S and R are never both 1, because D and NOT D are never both 1. The invalid input cannot happen. And when CLK=0 both are 0, so the latch holds, whatever D does.

```quiz
CLK = 1 and D = 0. The latch was holding Q = 1. What are S, R and the new Q?

- [ ] S=0, R=0, and Q stays 1. :: That is the CLK=0 row. With CLK=1 the AND gates let D through.
- [ ] S=1, R=0, and Q becomes 1. :: S is CLK AND D. D is 0, so S is 0.
- [x] S=0, R=1, and Q becomes 0.
- [ ] S=1, R=1, which is invalid. :: D and NOT D are never both 1, so S and R are never both 1.

> S = 1 AND 0 = 0. R = 1 AND NOT 0 = 1 AND 1 = 1. R=1 resets the latch, so Q becomes 0.
```

```code
title: S and R from CLK and D
lang: sv
hint: `s` is 1 only when `clk` and `d` are both 1.
hint: `r` is 1 only when `clk` is 1 and `d` is 0.
hint: `assign s = clk & d;` and `assign r = clk & ~d;`
Write the module `sr_gates` that makes `s` and `r` from `clk` and `d`, as in the table. The starter ignores the clock.

~~~starter
module sr_gates(input logic clk, d, output logic s, r);
  assign s = d;
  assign r = ~d;
endmodule
~~~
~~~check
logic clk, d, s, r;
sr_gates dut(.clk(clk), .d(d), .s(s), .r(r));
initial begin
  clk = 0; d = 0; #1 `CHECK("clk=0 d=0: s", s, 1'b0)
  `CHECK("clk=0 d=0: r", r, 1'b0)
  clk = 0; d = 1; #1 `CHECK("clk=0 d=1: s", s, 1'b0)
  `CHECK("clk=0 d=1: r", r, 1'b0)
  clk = 1; d = 0; #1 `CHECK("clk=1 d=0: s", s, 1'b0)
  `CHECK("clk=1 d=0: r", r, 1'b1)
  clk = 1; d = 1; #1 `CHECK("clk=1 d=1: s", s, 1'b1)
  `CHECK("clk=1 d=1: r", r, 1'b0)
  $finish;
end
~~~
~~~solution
module sr_gates(input logic clk, d, output logic s, r);
  assign s = clk & d;
  assign r = clk & ~d;
endmodule
~~~
```

## Step 2: The D latch

Put the pieces together. The `srlatch` from the last lesson is in the editor. Your `dlatch` makes `s` and `r` inside it, and feeds them to an `srlatch` instance ([Building a module from modules](#/m2-hier-1)).

Trace it. Start with Q = 0.

| step | CLK | D | S | R | Q |
| --- | --- | --- | --- | --- | --- |
| a | 1 | 1 | 1 | 0 | 1 |
| b | 0 | 1 | 0 | 0 | 1 (held) |
| c | 0 | 0 | 0 | 0 | 1 (D changed, but CLK is 0, so held) |
| d | 1 | 0 | 0 | 1 | 0 |

The latch is **transparent** when CLK=1 (Q follows D) and **opaque** when CLK=0 (Q ignores D). In the simulator the latch starts as `x`, so the check sets it first with CLK=1.

```code
title: Build a D latch
lang: sv
hint: Declare two internal wires `s` and `r`.
hint: Make them with `assign`, then connect them to an `srlatch` instance.
hint: `srlatch core(.s(s), .r(r), .q(q), .qb(qb));`
Write `dlatch` using `srlatch`. The starter drives `q` straight from `d`, so it never holds.

~~~starter
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  assign q = d;
  assign qb = ~d;
endmodule
~~~
~~~check
logic clk, d, q, qb;
dlatch dut(.clk(clk), .d(d), .q(q), .qb(qb));
initial begin
  clk = 1; d = 1; #1 `CHECK("clk=1 d=1: q", q, 1'b1)
  `CHECK("clk=1 d=1: qb", qb, 1'b0)
  clk = 0; #1 `CHECK("clk=0 d=1: q held", q, 1'b1)
  d = 0; #1 `CHECK("clk=0 d=0: q still held", q, 1'b1)
  clk = 1; #1 `CHECK("clk=1 d=0: q follows", q, 1'b0)
  d = 1; #1 `CHECK("clk=1 d=1 again: q follows", q, 1'b1)
  clk = 0; #1 d = 0; #1 `CHECK("clk=0 d=0: q held at 1", q, 1'b1)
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
~~~
```

```quiz
CLK = 0 and Q = 1. D goes from 1 to 0, and back to 1, and to 0 again. What is Q at the end?

- [ ] 0, because the last value that D had was 0, so Q copies it. :: Q only copies D while CLK is 1. CLK is 0 the whole time.
- [ ] It flips each time D changes, three flips in all. :: A D latch never toggles. It copies D or it holds.
- [x] 1: CLK = 0 makes S = R = 0, so it holds.
- [ ] `x`, because D changed with no clock edge to tell Q what to do. :: Q has a value from before. Holding a value is exactly what the latch does.

> With CLK=0, both AND gates output 0, so S=R=0, which is hold. D can do anything and Q keeps its 1.
```

## Step 3: Transparent means glitches pass through

While CLK is 1 the latch is a window: every change on D shows up on Q. That includes a short glitch. The lecture calls this a "flow-through" latch.

From DDCA Exercise 3.3 (the textbook has a solution): "Given the input waveforms shown in Figure 3.63, sketch the output, Q, of a D latch." Here is the figure redrawn on a grid, one character per time unit. The edges are moved a little so they land on whole units and D never changes at the same moment as CLK, but the pattern is the book's. CLK is high at units 2-7, 14-17, 20-23 and 28-31.

```text
unit  0         1         2         3
      01234567890123456789012345678901
CLK   __‾‾‾‾‾‾______‾‾‾‾__‾‾‾‾____‾‾‾‾
D     ____‾‾____‾‾____‾‾‾‾‾‾___‾‾‾‾‾‾‾
```

While CLK is high, Q equals D. While CLK is low, Q holds the value it had at the moment CLK fell. For example, in the first high period (units 2 to 7) D is 0, then 1 at units 4-5, then 0, and Q does exactly the same. CLK falls at unit 8, when Q is 0, so Q stays 0 through units 8-13, even though D pulses to 1 at units 10-11.

```quiz
Type Q at units 5, 10, 16, 22, 26 and 29: six characters, with no spaces.

= 101001
hint: Units 5, 16, 22 and 29 are while CLK is high, so Q is whatever D is there.
hint: Units 10 and 26 are while CLK is low. Q keeps the value it had when CLK last fell (at units 8 and 24).
hint: D at units 5, 16, 22, 29 is 1, 1, 0, 1. Q when CLK fell at units 8 and 24 was 0 and 0.

> Unit 5: CLK high, D=1, so Q=1. Unit 10: CLK low, and Q kept the 0 it had when CLK fell at unit 8, so the pulse on D at units 10-11 never reaches Q. Unit 16: CLK high, D just rose, so Q=1. Unit 22: CLK still high and D just fell, so Q falls with it: 0. Unit 26: CLK low, Q kept 0, and D's rise at unit 25 has no effect yet. Unit 29: CLK is high again, so Q catches up with D: 1. The pulse at units 4-5 went straight through to Q. That is what transparent means.
```

Lab 3 builds its latch from NAND gates, with active-low inputs `sn` and `rn` ([A loop that remembers](#/m3-mem-1)). You can make a D latch from that one too. The NAND latch sets when `sn` is **0**, so each AND gate from Step 1 needs a NOT after it, which makes it a NAND. Worked row: CLK=1, D=1. Then CLK AND D = 1, which would set a NOR latch, so the NAND latch needs `sn` = NOT 1 = 0. That sets it, and Q=1.

```code
title: A D latch from the NAND latch
lang: sv
hint: The NAND latch acts on a 0. So `sn` must be 0 exactly when CLK AND D is 1.
hint: `sn` is the NOT of `clk & d`, and `rn` is the NOT of `clk & ~d`.
hint: `assign sn = ~(clk & d);` and `assign rn = ~(clk & ~d);`
Write `dlatch_nand`: make `sn` and `rn` from `clk` and `d`, and feed them to the `srlatch_n` in the editor. The check puts a short pulse on D while CLK is 1 (Q must follow it up and down) and another while CLK is 0 (Q must not move). The starter uses the AND gates from Step 1, which are right for the NOR latch but backwards for an active-low one.

~~~starter
module srlatch_n(input logic sn, rn, output logic q, qb);
  assign q  = ~(sn & qb);
  assign qb = ~(rn & q);
endmodule

module dlatch_nand(input logic clk, d, output logic q);
  logic sn, rn, qb;
  assign sn = clk & d;
  assign rn = clk & ~d;
  srlatch_n core(.sn(sn), .rn(rn), .q(q), .qb(qb));
endmodule
~~~
~~~check
logic clk, d, q;
dlatch_nand dut(.clk(clk), .d(d), .q(q));
integer changes = 0;
always @(q) changes = changes + 1;
initial begin
  clk = 1; d = 0; #2 `CHECK("clk=1 d=0: q", q, 1'b0)
  changes = 0;
  d = 1; #1 `CHECK("clk=1, pulse on d starts: q goes up", q, 1'b1)
  d = 0; #1 `CHECK("clk=1, pulse on d ends: q comes back down", q, 1'b0)
  `CHECK("clk=1: q changed twice (up, then down)", changes, 2)
  clk = 0; #2 changes = 0;
  d = 1; #1 `CHECK("clk=0, pulse on d starts: q holds 0", q, 1'b0)
  d = 0; #1 `CHECK("clk=0, pulse on d ends: q never changed", changes, 0)
  d = 1; #1 clk = 1; #1 `CHECK("clk=1 d=1: q follows", q, 1'b1)
  clk = 0; #1 d = 0; #1 `CHECK("clk=0 d=0: q holds 1", q, 1'b1)
  $finish;
end
~~~
~~~solution
module srlatch_n(input logic sn, rn, output logic q, qb);
  assign q  = ~(sn & qb);
  assign qb = ~(rn & q);
endmodule

module dlatch_nand(input logic clk, d, output logic q);
  logic sn, rn, qb;
  assign sn = ~(clk & d);
  assign rn = ~(clk & ~d);
  srlatch_n core(.sn(sn), .rn(rn), .q(q), .qb(qb));
endmodule
~~~
```

## Step 4: Why a latch is not enough

Every wire that comes out of a latch changes while CLK is high. Suppose the latch's Q feeds logic, and that logic feeds more latches on the same clock. During the high phase, a change races from latch to latch to latch, with no way to say which clock "tick" it belongs to. We want to move data **one step per clock**. A glitch on D, like the ones in [Glitches](#/m2-block-5), would also get through the open window.

The fix, in the next lesson, is to make the window almost zero long: copy D only at the instant CLK rises.

A latch is still good for one job: a bit with an enable. Here is a small one: `q` follows `a ^ b` while `clk` is 1, and holds otherwise. The `dlatch` is in the editor.

```code
title: A latch with logic in front
lang: sv
hint: The latch's `d` input should be `a ^ b`.
hint: Make a wire `x = a ^ b`, then instance `dlatch` with `.d(x)`.
hint: `logic x; assign x = a ^ b; dlatch l(.clk(clk), .d(x), .q(q), .qb());`
Write `latched_xor`: a D latch whose data is `a ^ b`. The starter just wires `q` to `a`.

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

module latched_xor(input logic clk, a, b, output logic q);
  assign q = a;
endmodule
~~~
~~~check
logic clk, a, b, q;
latched_xor dut(.clk(clk), .a(a), .b(b), .q(q));
initial begin
  clk = 1; a = 1; b = 0; #1 `CHECK("clk=1 a=1 b=0", q, 1'b1)
  a = 1; b = 1; #1 `CHECK("clk=1 a=1 b=1", q, 1'b0)
  clk = 0; #1 a = 0; b = 1; #1 `CHECK("clk=0, a^b changed: q held", q, 1'b0)
  clk = 1; #1 `CHECK("clk=1 a=0 b=1", q, 1'b1)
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

module latched_xor(input logic clk, a, b, output logic q);
  logic x;
  assign x = a ^ b;
  dlatch l(.clk(clk), .d(x), .q(q), .qb());
endmodule
~~~
```

```quiz
CLK = 1, and a short glitch appears on D (0, then 1 for a moment, then 0). What does Q do?

- [ ] Nothing: the latch only looks at D at the instant when CLK rises. :: That describes a flip-flop, the next lesson. A latch is open for the whole high phase.
- [x] Q follows it: up to 1 for a moment, then back to 0.
- [ ] Q goes to 1 and stays there, because S was set by the glitch. :: When D returns to 0, R=1 resets the latch again, so Q follows D back down.
- [ ] Q goes to `x`, because S and R changed at the same moment. :: S and R never change in the invalid way. D and NOT D are never both 1.

> With CLK=1 the latch is transparent, so Q copies every change on D, glitches included. That is why a latch cannot be the clocked memory of a synchronous circuit.
```

## Step 5: Put it together: a 2-bit latch

Two latches sharing one CLK hold two bits. Both are open together and closed together. Use two `dlatch` instances.

```code
title: A 2-bit latch
lang: sv
hint: Use two instances of `dlatch`, one per bit.
hint: Give them the same `clk`. Bit 0 takes `d[0]`, bit 1 takes `d[1]`.
hint: `dlatch b0(.clk(clk), .d(d[0]), .q(q[0]), .qb()); dlatch b1(.clk(clk), .d(d[1]), .q(q[1]), .qb());`
Write `latch2`: a 2-bit latch. The 2-bit input is `d` and the output is `q`.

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

module latch2(input logic clk, input logic [1:0] d, output logic [1:0] q);
  dlatch b0(.clk(clk), .d(d[0]), .q(q[0]), .qb());
endmodule
~~~
~~~check
logic clk;
logic [1:0] d, q;
latch2 dut(.clk(clk), .d(d), .q(q));
initial begin
  clk = 1; d = 2'b10; #1 `CHECK("clk=1 d=10", q, 2'b10)
  d = 2'b01; #1 `CHECK("clk=1 d=01", q, 2'b01)
  clk = 0; #1 d = 2'b11; #1 `CHECK("clk=0 d=11: held 01", q, 2'b01)
  d = 2'b10; #1 `CHECK("clk=0 d=10: held 01", q, 2'b01)
  clk = 1; #1 `CHECK("clk=1 d=10", q, 2'b10)
  clk = 0; #1 d = 2'b00; #1 `CHECK("clk=0 d=00: held 10", q, 2'b10)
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

module latch2(input logic clk, input logic [1:0] d, output logic [1:0] q);
  dlatch b0(.clk(clk), .d(d[0]), .q(q[0]), .qb());
  dlatch b1(.clk(clk), .d(d[1]), .q(q[1]), .qb());
endmodule
~~~
```

## Recap

- A D latch is an SR latch with `S = CLK & D` and `R = CLK & ~D`, so S and R are never both 1.
- CLK=1: transparent, Q follows D. CLK=0: opaque, Q holds.
- Glitches on D pass straight through while CLK is 1.
- A latch cannot move data one step per clock, because the whole high phase is open. The flip-flop (next lesson) fixes that.
