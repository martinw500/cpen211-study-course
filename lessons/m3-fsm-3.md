# Next-state equations with K-maps

```video
NbON135lf60 | Design Procedure for Clocked Sequential Circuits · Neso Academy · 19 min
```

By the end of this lesson you can fill one K-map per next-state bit from an encoded state table, use unused codes as don't cares, read off minimal equations, and build the FSM from them.

This course builds every FSM from D flip-flops, so each next-state bit `Y` goes straight to a D pin. If the video uses other flip-flop types, skip those parts: the K-map step is the same.

## Step 1: One K-map per next-state bit

Step 7 of the 8 turns the encoded table into equations. Every next-state bit and every output bit is its own function, so each gets its own K-map. With 2 state bits and 1 input, each map has 3 variables. The course draws them with the state bits down the side and the input across the top. The rows must go in Gray order, 00, 01, 11, 10, as in [Karnaugh maps: combining on a grid](#/m2-kmap-1).

Take the 2-bit saturating up/down counter from [State tables and state encoding](#/m3-fsm-2) (A = 00, B = 01, C = 10, D = 11). Here is its encoded table, already in Gray row order:

```text
 y1 y0 |  u=0: Y1 Y0  |  u=1: Y1 Y0
  0  0 |       0  0   |       0  1
  0  1 |       0  0   |       1  0
  1  1 |       1  0   |       1  1
  1  0 |       0  1   |       1  1
```

The map for `Y1` takes only the `Y1` digit from each cell:

```text
Y1         u=0  u=1
y1y0=00     0    0
y1y0=01     0    1
y1y0=11     1    1
y1y0=10     0    1
```

In Lecture 8 (Oct 6) the instructor called this "the part most people screw up". The two usual slips:

- **Binary row order.** Rows 00, 01, 10, 11 put 01 next to 10, which differ in two bits, so circles read wrong.
- **Copying the wrong column.** Each cell of the table holds two bits. In Lecture 9 he filled the `Y0` map from the `Y1` digits himself, caught it, and said: "Common mistake to take the wrong column ... You've got to double check."

```quiz
Fill in the K-map for `Y0` of the same counter. Type the `u=0` column top to bottom (rows 00, 01, 11, 10), then the `u=1` column (8 bits).

= 00011011
= 0001 1011
hint: Take the **second** digit of each cell in the encoded table above.
hint: The `u=0` cells are 00, 00, 10, 01, so their `Y0` digits are 0, 0, 0, 1.

> The `u=0` cells are 00, 00, 10, 01, whose `Y0` digits are 0, 0, 0, 1. The `u=1` cells are 01, 10, 11, 11, giving 1, 0, 1, 1. These are the same columns the instructor wrote in Lecture 8: "0001" and "1011".
```

```quiz
Three students drew the `Y0` map for the counter:

~~~text
P (rows 00 01 10 11)   Q (rows 00 01 11 10)   R (rows 00 01 11 10)
     u=0  u=1               u=0  u=1               u=0  u=1
00    0    1           00    0    0           00    0    1
01    0    0           01    0    1           01    0    0
10    1    1           11    1    1           11    0    1
11    0    1           10    0    1           10    1    1
~~~

Which one can you circle to get `Y0`?

- [ ] P, because each value matches its row of the encoded table. :: The values match their labels, but rows 01 and 10 sit side by side and differ in two bits. A circle across them would be wrong.
- [ ] Q, because its rows are in the right Gray order for circling. :: The order is right, but these are the `Y1` digits. Compare with the `Y1` map above: they are identical.
- [x] R, which has Gray-order rows and the `Y0` digits.
- [ ] Any of them, because the circles give the same equation anyway. :: P's order breaks adjacency and Q holds a different function. Each gives a wrong `Y0`.

> R matches the column you typed. P has the right numbers in the wrong order, so neighbours on the page are not neighbours in the logic. Q is the instructor's own slip: a perfectly good map of the wrong function.
```

## Step 2: Circle and write the equations

Now circle as in Module 2. For `Y1` there is no block of four, but three pairs cover all the 1s, and each is needed:

```text
Y1         u=0  u=1
y1y0=00     0    0
y1y0=01     0    1a
y1y0=11     1c   1abc
y1y0=10     0    1b

a: u·y0     (rows 01 and 11, column u=1)
b: u·y1     (rows 11 and 10, column u=1)
c: y1·y0    (row 11, both columns)
```

So `Y1 = u·y0 + u·y1 + y1·y0`. In words: the high bit becomes 1 when counting up from 1 or more, or when sitting at 3. That is the instructor's answer in Lecture 8 too.

For `Y0` you need the wrap-around rule: the top row (00) and bottom row (10) are neighbours.

```code
title: The counter from its equations
lang: sv
hint: `Y0` map: 1s at row 10 (both columns), and at rows 00, 11, 10 in the `u=1` column. Three pairs cover them.
hint: Row 10 across both columns is `y1·y0'`. Rows 00 and 10 (wrapping) in column `u=1` is `u·y0'`. Rows 11 and 10 in column `u=1` is `u·y1`.
hint: `assign Y[0] = (y[1] & ~y[0]) | (u & ~y[0]) | (u & y[1]);`
From Lecture 8 (Oct 6): `Y[1]` is done. Write `Y[0]` from your map. The check runs the same inputs as the `case` version in the last lesson.

~~~starter
module sat2eq(input logic clk, reset, u, output logic [1:0] count);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = (u & y[0]) | (u & y[1]) | (y[1] & y[0]);
  assign Y[0] = u & ~y[0];
  assign count = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, u;
logic [1:0] count;
logic [1:12] us = 12'b011110100010;
logic [1:0] cs [1:12] = '{2'd0, 2'd1, 2'd2, 2'd3, 2'd3, 2'd2, 2'd3, 2'd2, 2'd1, 2'd0, 2'd1, 2'd0};
sat2eq dut(.clk(clk), .reset(reset), .u(u), .count(count));
initial begin
  reset = 1; u = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: count", count, 2'd0)
  for (int i = 1; i <= 12; i++) begin
    u = us[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (u=%b): count", i, us[i]), count, cs[i])
  end
  $finish;
end
~~~
~~~solution
module sat2eq(input logic clk, reset, u, output logic [1:0] count);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = (u & y[0]) | (u & y[1]) | (y[1] & y[0]);
  assign Y[0] = (y[1] & ~y[0]) | (u & ~y[0]) | (u & y[1]);
  assign count = y;
endmodule
~~~
```

## Step 3: Unused codes are don't cares

Lecture 8's Example 4: output `z = 1` when the input `w` was 1 at the last two edges. It is machine R from [What an FSM is](#/m3-fsm-1):

```text
                    w=1              w=1
 reset ─> (A*/0) ────────> (B/0) ────────> (C/1) ──┐
           │ ^ ^             │               │ ^   │ w=1
           └─┘ │             │ w=0           │ └───┘
           w=0 ├─────────────┘               │ w=0
               └─────────────────────────────┘
```

Three states need 2 bits. The class chose A = 00, B = 01, C = 11. Code 10 is never used: no arrow leads to it, and reset starts at 00. A code that never happens is a **don't care** (`x`), as in [Don't cares](#/m2-kmap-3): you may treat it as 0 or 1, whichever makes bigger circles.

```text
 y1 y0 |  w=0: Y1 Y0  |  w=1: Y1 Y0  | z
  0  0 |       0  0   |       0  1   | 0    A
  0  1 |       0  0   |       1  1   | 0    B
  1  1 |       0  0   |       1  1   | 1    C
  1  0 |       x  x   |       x  x   | x    unused
```

The `Y1` map has 1s only at rows 01 and 11 of the `w=1` column: one pair, `Y1 = w·y0`. The other two maps are yours, and the don't care helps both. Without it, `Y0` would need two terms (`w·y1' + w·y0`) and `z` would be `y1·y0`.

```code
title: Two 1s in a row (Moore)
lang: sv
hint: The `Y0` map's `w=1` column is 1, 1, 1, x. Treat the x as 1 and the whole column is one circle.
hint: The `z` column is 0, 0, 1, x. Treat the x as 1 and rows 11 and 10 form a pair: the rows where `y1 = 1`.
hint: `assign Y[0] = w;` and `assign z = y[1];`
From Lecture 8 (Oct 6): `Y[1]` is done. Write `Y[0]` and `z`, using the don't care.

~~~starter
module two_ones(input logic clk, reset, w, output logic z);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = w & y[0];
  assign Y[0] = 1'b0;
  assign z = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, w, z;
logic [1:11] ws = 11'b10111101100;
logic [1:11] zs = 11'b00011100100;
two_ones dut(.clk(clk), .reset(reset), .w(w), .z(z));
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: z", z, 1'b0)
  for (int i = 1; i <= 11; i++) begin
    w = ws[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (w=%b): z", i, ws[i]), z, zs[i])
  end
  $finish;
end
~~~
~~~solution
module two_ones(input logic clk, reset, w, output logic z);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = w & y[0];
  assign Y[0] = w;
  assign z = y[1];
endmodule
~~~
```

```quiz
Why is it safe to treat the code 10 as a don't care here?

- [ ] Because a don't care is always 0 in real hardware, so 10 just acts like A. :: The gates you build decide what a don't care becomes; it is not automatically 0. It is safe for another reason.
- [x] Because reset starts at 00 and no arrow leads to 10, so it never happens.
- [ ] Because the output `z` is 0 in state 10, so nobody sees it. :: State 10 has no output at all: it is not one of the machine's states.
- [ ] Because 10 sits between B and C in Gray order, so it copies their values. :: Gray order is only how the map is drawn. It doesn't give unused codes any value.

> The machine starts at 00 and only ever moves along arrows, which all lead to 00, 01 or 11. So the state bits are never 10, and whatever the equations would do there never happens. That is the same reason as the "codes that never happen" don't cares in Module 2.
```

The instructor's own notes used C = 10 instead (with 11 unused). The version worked out in class came out "way easier than the version I have in my notes", and a student pointed out that C = 11 is what lets the don't care remove so much. Try the notes version: same machine, different codes.

```code
title: The same detector with C = 10
lang: sv
hint: New table: A = 00, B = 01, C = 10, and 11 is a don't care. From B with `w=1` the next state is now 10; from C with `w=1` it stays 10.
hint: `Y1` map, `w=1` column, rows 00, 01, 11, 10: 0, 1, x, 1. Two pairs: `w·y0` and `w·y1`. `Y0` is 1 only for A with `w=1` (row 00): `w·y1'·y0'`. `z` is 1 in row 10 (and x in 11): `y1`.
hint: `assign Y[1] = (w & y[0]) | (w & y[1]);` `assign Y[0] = w & ~y[1] & ~y[0];` `assign z = y[1];`
Write `two_ones10`, the same machine with codes A = 00, B = 01, C = 10. Make your own table and maps first.

~~~starter
module two_ones10(input logic clk, reset, w, output logic z);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = w & y[0];
  assign Y[0] = w;
  assign z = y[1];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, w, z;
logic [1:0] state;
logic [1:11] ws = 11'b10111101100;
logic [1:11] zs = 11'b00011100100;
two_ones10 dut(.clk(clk), .reset(reset), .w(w), .z(z));
assign state = dut.y;
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: z", z, 1'b0)
  for (int i = 1; i <= 11; i++) begin
    w = ws[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (w=%b): z", i, ws[i]), z, zs[i])
    `CHECK_TRUE($sformatf("edge %0d: state code is 00, 01 or 10", i), state !== 2'b11, "the state reached 11, which is not one of the codes A = 00, B = 01, C = 10")
  end
  $finish;
end
~~~
~~~solution
module two_ones10(input logic clk, reset, w, output logic z);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = (w & y[0]) | (w & y[1]);
  assign Y[0] = w & ~y[1] & ~y[0];
  assign z = y[1];
endmodule
~~~
```

Same behaviour, more gates: the choice of codes in step 5 decides how big step 7's equations get.

## Step 4: The schematic

Step 8 draws the circuit. For the C = 11 version (`Y1 = w·y0`, `Y0 = w`, `z = y1`): two flip-flops, one AND gate, and the wires. The clock and reset go to both flip-flops (not drawn).

```text
                 +-----+   Y1     +--------+   y1
 w ───+─────────>|     |─────────>| D    Q |──────────> z
      |       +─>| AND |          |  FF1   |
      |       |  +-----+          +--------+
      |       |
      |       |              Y0   +--------+   y0
      +───────|──────────────────>| D    Q |───+
              |                   |  FF0   |   |
              |                   +--------+   |
              +────────────────────────────────+
```

Read it as a story: FF0 stores last cycle's `w`. FF1 becomes 1 when `w` is 1 now *and* was 1 last cycle. Lecture 9 compares this with a version that needs one flip-flop: that is [Moore and Mealy machines](#/m3-fsm-4).

```quiz
In the drawing, which wire is `Y0` and which is `y0`?

- [x] `Y0` runs from `w` into FF0's D pin; `y0` leaves FF0's Q pin.
- [ ] `y0` runs from `w` into FF0's D pin; `Y0` leaves FF0's Q pin. :: Lowercase `y` is the current state, which is what a flip-flop *holds*: its Q output. The D input is the next state, capital `Y`.
- [ ] They are the same wire, because `Y0 = w` makes the flip-flop transparent. :: `Y0` equals `w` right away, but `y0` changes only at the edge. Between edges they can differ.
- [ ] `Y0` is the wire into the AND gate, because that is where it is used. :: The wire into the AND gate comes from FF0's Q pin, so it is the current state `y0`.

> Capital `Y` = next state = flip-flop D inputs. Lowercase `y` = current state = flip-flop Q outputs. At each edge every flip-flop copies its `Y` to its `y`. Mixing them up is a common slip; even the instructor said "I always get the direction of these wrong" and checked his notes.
```

The schematic can be written as code too, one instance per flip-flop (instances are from [Building a module from modules](#/m2-hier-1)). That makes the `Y` (D pin) and `y` (Q pin) wires explicit.

```code
title: The schematic as instances
lang: sv
hint: FF1 is another `dffr` instance, with `.d(Y1)` and `.q(y1)`.
hint: `Y1` is the AND gate's output: `w` and the current state `y0`.
hint: `dffr f1(.clk(clk), .reset(reset), .d(Y1), .q(y1));` and `assign Y1 = w & y0;`
Finish `two_ones_sch`: add the second flip-flop and the AND gate from the drawing. FF0 is done.

~~~starter
module dffr(input logic clk, reset, d, output logic q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= d;
endmodule

module two_ones_sch(input logic clk, reset, w, output logic z);
  logic y1, y0, Y1, Y0;
  dffr f0(.clk(clk), .reset(reset), .d(Y0), .q(y0));
  // FF1 goes here
  assign Y0 = w;
  assign Y1 = 1'b0;
  assign z = y1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, w, z;
logic [1:11] ws = 11'b10111101100;
logic [1:11] zs = 11'b00011100100;
two_ones_sch dut(.clk(clk), .reset(reset), .w(w), .z(z));
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: z", z, 1'b0)
  for (int i = 1; i <= 11; i++) begin
    w = ws[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (w=%b): z", i, ws[i]), z, zs[i])
  end
  $finish;
end
~~~
~~~solution
module dffr(input logic clk, reset, d, output logic q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= d;
endmodule

module two_ones_sch(input logic clk, reset, w, output logic z);
  logic y1, y0, Y1, Y0;
  dffr f0(.clk(clk), .reset(reset), .d(Y0), .q(y0));
  dffr f1(.clk(clk), .reset(reset), .d(Y1), .q(y1));
  assign Y0 = w;
  assign Y1 = w & y0;
  assign z = y1;
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 3.22 (the textbook has no solution for it): "Describe in words what the state machine in Figure 3.69 does. Using binary state encodings, complete a state transition table and output table for the FSM. Write Boolean equations for the next state and output and sketch a schematic of the FSM."

Figure 3.69, redrawn. Inputs `A` and `B`, output `Q`. `A'` means `A = 0`. The arrow from S2 has no label: it is taken whatever the inputs are.

```text
                      A                B
 reset ─> (S0*/0) ───────> (S1/0) ───────> (S2/1)
           │ ^ ^             │               │
           └─┘ │             │ B'            │ (no label)
           A'  ├─────────────┘               │
               └─────────────────────────────┘
```

```quiz
What does this machine do, in words?

- [ ] `Q` is 1 whenever `A` and `B` are both 1 at the same edge. :: The machine never looks at `A` and `B` together. It checks `A` at one edge and `B` at the next.
- [x] `Q` is 1 for one cycle after `A` was 1 at one edge and `B` at the next.
- [ ] `Q` turns 1 once it has seen `A` and then `B`, and stays 1 until reset. :: S2 leaves for S0 at the very next edge, whatever the inputs, so `Q` is 1 for a single cycle.
- [ ] `Q` is 1 for one cycle after `B` was 1 at one edge and `A` at the next. :: The order is the other way round: S0 needs `A` to move on, then S1 needs `B`.

> S0 waits for `A`. In S1, `B` completes the pattern and the machine enters S2, whose output is 1; otherwise it goes back to S0. From S2 it always returns to S0. So `Q` pulses high for one cycle after the sequence "A, then B" on consecutive edges.
```

Now steps 5 to 7. Use S0 = 00, S1 = 01, S2 = 10, with 11 unused. The maps have 4 variables (`y1 y0` and `A B`), drawn the 4 × 4 way from [Minimizing with K-maps](#/m2-kmap-2). Most rows are simple: S2 always goes to 00, and each next-state bit has only one way to become 1.

```code
title: From DDCA Exercise 3.22
lang: sv
hint: `Y1` is 1 only when S1 (01) sees `B = 1`. `Y0` is 1 only when S0 (00) sees `A = 1`. `Q` is 1 only in S2 (10).
hint: Use the don't care 11: `Y1` = `y0·B` (no `y1'` needed). `Y0` = `A·y1'·y0'` (its neighbours 01 and 10 are 0, so it can't grow). `Q` = `y1`.
hint: `assign Y[1] = y[0] & b;` `assign Y[0] = a & ~y[1] & ~y[0];` `assign q = y[1];`
Write `ex3_22` with S0 = 00, S1 = 01, S2 = 10. Inputs are `a` and `b`.

~~~starter
module ex3_22(input logic clk, reset, a, b, output logic q);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = b;
  assign Y[0] = a;
  assign q = y[1];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, b, q;
logic [1:14] as = 14'b01011101111001;
logic [1:14] bs = 14'b00110010111101;
logic [1:14] qs = 14'b00100000100100;
ex3_22 dut(.clk(clk), .reset(reset), .a(a), .b(b), .q(q));
initial begin
  reset = 1; a = 0; b = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 1'b0)
  for (int i = 1; i <= 14; i++) begin
    a = as[i]; b = bs[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (a=%b b=%b): q", i, as[i], bs[i]), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module ex3_22(input logic clk, reset, a, b, output logic q);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = y[0] & b;
  assign Y[0] = a & ~y[1] & ~y[0];
  assign q = y[1];
endmodule
~~~
```

The schematic (step 8) is two flip-flops, a 2-input AND for `Y1`, and a 3-input AND for `Y0`, drawn the same way as in Step 4.

## Recap

- Each next-state bit and each output bit gets its own K-map. Rows go in Gray order (00, 01, 11, 10), and each map takes only its own digit from the table's cells.
- The two classic slips are binary row order and copying the wrong column. Check every map against the table.
- Codes that the machine never reaches are don't cares, and they can shrink the equations a lot.
- The encoding chosen in step 5 changes the equations (C = 11 gave `Y0 = w`; C = 10 needed more gates) but not the behaviour.
- In the schematic, capital `Y` is the wire into a flip-flop's D pin, and lowercase `y` comes out of its Q pin.
