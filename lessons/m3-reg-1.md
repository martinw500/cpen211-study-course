# Flip-flops in SystemVerilog

```video
9bgTIwAdj70 | DDCA Ch4 - Part 4: Sequential Logic in SystemVerilog · Sarah Harris · 9 min
```

By the end of this lesson you can write a flip-flop and a multi-bit register with `always_ff @(posedge clk)`, and read a clocked check: what changes at each rising edge, and why the check looks one time unit after it.

The video also shows a reset that uses `posedge reset`. This course uses a different reset, which [Enable and reset](#/m3-reg-3) teaches. Skip that part for now.

## Step 1: A block that runs only at the rising edge

The D flip-flop from [The D flip-flop](#/m3-mem-3) copies D to Q at the rising edge of the clock, and holds Q at every other moment. Building it from latches took two modules. SystemVerilog has a shorter way to say the same thing.

Recall that `always @(a)` runs its block only when `a` changes ([always_comb and if](#/m2-proc-1)). Between changes, nothing runs, and the outputs keep their old values. In combinational code that was a bug. Here it is exactly what we want. Put an **edge** in the list instead of a signal:

```systemverilog
module dff(input logic clk, d, output logic q);
  always_ff @(posedge clk)
    q <= d;
endmodule
```

- `posedge clk` means "the moment `clk` goes from 0 to 1", the rising edge.
- `always_ff @(posedge clk)` runs the line below it once per rising edge, and never in between.
- `q <= d;` is read "q gets d". At the edge, Q takes whatever D is at that moment.

Between edges no line runs, so nothing changes Q. That *not running* is the memory. In Lecture 7 (Oct 1) the instructor put it this way: on the rising edge of clock, copy D to Q; on every other value of clock, don't change Q.

Use `<=` (not `=`) in every `always_ff` block. [Blocking and nonblocking assignment](#/m3-reg-4) shows why.

Worked trace, rising edges at t = 5, 15, 25:

| time | what happens | d | q |
| --- | --- | --- | --- |
| t = 2 | d set to 1 | 1 | x (no edge yet) |
| t = 5 | rising edge: q gets d | 1 | 1 |
| t = 8 | d set to 0 | 0 | 1 (no edge, holds) |
| t = 15 | rising edge: q gets d | 0 | 0 |

Before the first edge, Q has never been loaded, so the simulator shows `x`. A real flip-flop powers up as some 0 or 1, but you can't know which.

```code
title: A wire is not a flip-flop
lang: sv
hint: Press Check. The row "between edges" fails, because a wire copies `d` the instant it changes.
hint: Replace the `assign` with a block that runs only at rising edges of `clk`.
hint: `always_ff @(posedge clk) q <= d;`
Someone wrote this "flip-flop" with an `assign`. Fix `dff` so that `q` changes only at rising edges of `clk`.

~~~starter
module dff(input logic clk, d, output logic q);
  assign q = d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic d, q;
dff dut(.clk(clk), .d(d), .q(q));
initial begin
  d = 0;
  @(posedge clk); #1 `CHECK("edge 1 (d=0): q", q, 1'b0)
  d = 1; #2 `CHECK("d changed to 1 between edges: q holds 0", q, 1'b0)
  @(posedge clk); #1 `CHECK("edge 2 (d=1): q", q, 1'b1)
  d = 0; #2 `CHECK("d changed to 0 between edges: q holds 1", q, 1'b1)
  @(posedge clk); #1 `CHECK("edge 3 (d=0): q", q, 1'b0)
  $finish;
end
~~~
~~~solution
module dff(input logic clk, d, output logic q);
  always_ff @(posedge clk)
    q <= d;
endmodule
~~~
```

```quiz
A flip-flop has rising edges at t = 5, 15 and 25. D is 0 until t = 8, goes to 1 at t = 8, and goes back to 0 at t = 12. What is Q at t = 20?

- [ ] 1, because D was 1 during the cycle before. :: Q does not remember what D did during a cycle. It only looks at D at the rising edge.
- [x] 0, because D was 0 at the edge at t = 15.
- [ ] `x`, because D changed twice in one cycle. :: Q got a value at t = 5 and keeps a value from then on. Two changes on D between edges are simply never seen.
- [ ] 1 from t = 8 to t = 12, and 0 after that. :: That is what a wire would do. A flip-flop changes only at a rising edge.

> At t = 15, D is 0 (the 1 lasted only from t = 8 to t = 12, between edges). So Q gets 0 at t = 15 and holds it until t = 25. The pulse on D was never seen. A flip-flop takes a "photo" of D at each edge and ignores everything in between.
```

## Step 2: A register is many flip-flops on one clock

A **register** is several flip-flops that share one clock, one per bit ([The D flip-flop](#/m3-mem-3) built one from four `dff` instances). In SystemVerilog you get one by making `d` and `q` buses. The line inside does not change:

```systemverilog
module flop4(input logic clk, input logic [3:0] d, output logic [3:0] q);
  always_ff @(posedge clk)
    q <= d;
endmodule
```

At each rising edge, all four bits of `q` load all four bits of `d` at once. This is the `flop` module from the course slides (Lecture 7).

```code
title: An 8-bit register
lang: sv
hint: The body is the same single line as the 1-bit flip-flop. Only the port widths change.
hint: Make `d` and `q` both `logic [7:0]`.
hint: `module reg8(input logic clk, input logic [7:0] d, output logic [7:0] q);` with `always_ff @(posedge clk) q <= d;` inside.
Write `reg8`: an 8-bit register. At each rising edge of `clk`, `q` loads `d`. The starter has the ports but the wrong body.

~~~starter
module reg8(input logic clk, input logic [7:0] d, output logic [7:0] q);
  assign q = d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [7:0] d, q;
reg8 dut(.clk(clk), .d(d), .q(q));
initial begin
  d = 8'hA5;
  @(posedge clk); #1 `CHECK("edge 1 (d=A5): q", q, 8'hA5)
  d = 8'h3C; #2 `CHECK("d changed to 3C between edges: q holds A5", q, 8'hA5)
  @(posedge clk); #1 `CHECK("edge 2 (d=3C): q", q, 8'h3C)
  d = 8'hFF;
  @(posedge clk); #1 `CHECK("edge 3 (d=FF): q", q, 8'hFF)
  $finish;
end
~~~
~~~solution
module reg8(input logic clk, input logic [7:0] d, output logic [7:0] q);
  always_ff @(posedge clk)
    q <= d;
endmodule
~~~
```

The right side of `<=` can be any expression, not just a plain input. Then the circuit is some combinational logic feeding a register. Below, the logic is an AND gate. The gate works all the time; the register takes a photo of its output at each edge.

```systemverilog
always_ff @(posedge clk)
  y <= a & b;    // an AND gate, then a register
```

```code
title: A registered adder
lang: sv
hint: Same shape as the register, but the right side of `<=` is the sum.
hint: A 4-bit sum drops the carry out, so 9 + 9 = 18 shows as 2.
hint: `always_ff @(posedge clk) s <= a + b;`
Write `addreg`: at each rising edge, `s` loads `a + b` (4 bits, carry dropped). Between edges, `s` must hold.

~~~starter
module addreg(input logic clk, input logic [3:0] a, b, output logic [3:0] s);
  assign s = a + b;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [3:0] a, b, s;
addreg dut(.clk(clk), .a(a), .b(b), .s(s));
initial begin
  a = 4'd2; b = 4'd3;
  @(posedge clk); #1 `CHECK("edge 1 (a=2 b=3): s", s, 4'd5)
  a = 4'd9; b = 4'd9; #2 `CHECK("a=9 b=9 set between edges: s holds 5", s, 4'd5)
  @(posedge clk); #1 `CHECK("edge 2 (a=9 b=9): s", s, 4'd2)
  a = 4'd7; b = 4'd1;
  @(posedge clk); #1 `CHECK("edge 3 (a=7 b=1): s", s, 4'd8)
  $finish;
end
~~~
~~~solution
module addreg(input logic clk, input logic [3:0] a, b, output logic [3:0] s);
  always_ff @(posedge clk)
    s <= a + b;
endmodule
~~~
```

## Step 3: Reading a clocked check

Every clocked check in this course starts with the clock line from [Clock signals](#/m1-time-3): `logic clk = 0; always #5 clk = ~clk;`. That gives rising edges at t = 5, 15, 25, ... Then it repeats one pattern:

```systemverilog
d = 4'h3;
@(posedge clk); #1 `CHECK("edge 1 (d=3): q", q, 4'h3)
d = 4'h9;
@(posedge clk); #1 `CHECK("edge 2 (d=9): q", q, 4'h9)
```

`@(posedge clk);` used as a line on its own means "wait here until the next rising edge". Then `#1` waits one more time unit, and the check looks.

```text
time     0    5    10   15   20   25
clk      _____‾‾‾‾‾_____‾‾‾‾‾_____‾‾‾‾‾
              ^edge 1   ^edge 2   ^edge 3
d        =3====|=9===================
               ^ t=6: check edge 1, then set d=9
q        x====|=3=======|=9==========
                         ^ t=16: check edge 2
```

Why one unit *after* the edge, and not at it? At t = 15 two things happen in the same instant: the flip-flop loads, and the check would look. The simulator may do them in either order, so the check could read the old Q or the new one. One unit later, Q has surely settled. For the same reason, the check changes inputs one unit after an edge, far from the next one. A real circuit has the same rule: D must be steady around the edge, which [Setup, hold and clock-to-Q](#/m3-time-1) turns into numbers.

```quiz
In the diagram above, what is `q` at t = 12?

- [ ] 9, because `d` became 9 at t = 6. :: `d` became 9, but `q` loads only at a rising edge. The next one is at t = 15.
- [x] 3, loaded at the edge at t = 5.
- [ ] `x`, because `q` is only defined right after an edge. :: `q` holds its value for the whole cycle. It is 3 from t = 5 until t = 15.
- [ ] 0, because the clock is low at t = 12. :: The clock level does not set `q`. A flip-flop holds its last loaded value while the clock is low.

> The edge at t = 5 loaded `d = 3`. The check then set `d = 9` at t = 6, but no edge comes until t = 15. So from t = 5 to t = 15, `q` stays 3.
```

```quiz
A check for a 4-bit register `flop4` runs these lines (edges at t = 5, 15, 25, 35):

~~~systemverilog
d = 4'h1;
@(posedge clk); #1  d = 4'h2;
@(posedge clk); #1  d = 4'h4;
#2                  d = 4'h8;
@(posedge clk); #1
~~~

What is `q` after the third edge, at t = 26? Type one hex digit.

= 8
= 4'h8
hint: Work out what `d` is at the moment of each edge, t = 5, 15 and 25.
hint: `d` became 4 at t = 16 and 8 at t = 18. Which value is there at t = 25?

> At t = 5, `d` = 1. At t = 15, `d` = 2. After that, `d` changes twice before the next edge: 4 at t = 16 and 8 at t = 18. At t = 25 it is 8, so `q` loads 8. The 4 was never captured, because it was gone before the edge came.
```

## Step 4: Why `always_ff` and not plain `always`

Older Verilog writes `always @(posedge clk)`. It simulates the same way. So why the `_ff`?

`always_ff` tells the tools what you *meant*: "this block is flip-flops". If the code inside doesn't describe a flip-flop, Quartus stops with an error, instead of quietly building something else. Plain `always` can turn into flip-flops, plain gates or a latch, depending on small details. In Lecture 7 (Oct 1) the instructor said that with plain `always` there is "about a 40% chance you're going to get it wrong", and he marks it wrong on tests.

You saw the latch trap in [case statements and inferred latches](#/m2-proc-2): a missing `else` or `default` in combinational code builds a latch. The course never wants a latch from SystemVerilog code (the slides say "We don't use latches in this course"). So only two kinds of block are allowed: `always_ff @(posedge clk)` for flip-flops and `always_comb` for logic. The course also says: never `negedge`.

A common slip is leaving out `posedge`. Then `@(clk)` wakes the block on *both* edges, rising and falling, so Q updates twice per cycle. That is not a D flip-flop. iverilog only prints a warning for it, which the check page hides, so the check has to catch it.

```code
title: The missing posedge
lang: sv
hint: Press Check. The row that looks just after a falling edge fails: `q` already changed.
hint: The block wakes on every change of `clk`. It should wake only on the rising edge.
hint: `always_ff @(posedge clk) q <= d;`
This register updates too often. Fix `flop4` so it loads only at rising edges.

~~~starter
module flop4(input logic clk, input logic [3:0] d, output logic [3:0] q);
  always_ff @(clk)
    q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [3:0] d, q;
flop4 dut(.clk(clk), .d(d), .q(q));
initial begin
  d = 4'h6;
  @(posedge clk); #1 `CHECK("edge 1 (d=6): q", q, 4'h6)
  d = 4'hB; #6 `CHECK("d=B set at t=6, falling edge at t=10, t=12: q holds 6", q, 4'h6)
  @(posedge clk); #1 `CHECK("edge 2 (d=B): q", q, 4'hB)
  d = 4'h0; #6 `CHECK("d=0 set at t=16, falling edge at t=20, t=22: q holds B", q, 4'hB)
  @(posedge clk); #1 `CHECK("edge 3 (d=0): q", q, 4'h0)
  $finish;
end
~~~
~~~solution
module flop4(input logic clk, input logic [3:0] d, output logic [3:0] q);
  always_ff @(posedge clk)
    q <= d;
endmodule
~~~
```

```quiz
You write a block as `always_ff @(posedge clk)`, but by mistake the code inside does not describe a flip-flop. What does the `_ff` buy you?

- [x] Quartus stops with an error, so you find the mistake at compile time.
- [ ] It makes the flip-flop faster than one built with plain `always`. :: Both build the same flip-flop when the code is right. `_ff` changes what the tool checks, not the hardware's speed.
- [ ] It turns your code into a flip-flop anyway, whatever you wrote. :: The tool cannot guess what you meant. It refuses code that does not match a flip-flop.
- [ ] Nothing in hardware. It only changes how the simulator prints. :: Its whole point is the hardware check: it states your intent, so a mismatch becomes an error.

> `always_ff` states your intent: "flip-flops here". When the code doesn't match, the tool stops you with an error message, instead of building a latch or plain gates that you then debug for hours on the board.
```

## Step 5: Put it together

Logic can sit *after* a register too. Here the register holds a value, and an `assign` computes from its output all the time:

```systemverilog
always_ff @(posedge clk) q <= d;    // register
assign qx2 = q << 1;                // logic on the register's output
```

`qx2` changes right after `q` changes, which is right after an edge. Changing `d` between edges changes neither `q` nor `qx2`.

```code
title: A register and its next value
lang: sv
hint: Two parts: an `always_ff` that loads `q` from `d`, and an `assign` for `qplus1` that reads `q`.
hint: `qplus1` must read `q` (the stored value), not `d`, so it also holds still between edges.
hint: `always_ff @(posedge clk) q <= d;` and `assign qplus1 = q + 1;`
Write `hold_next`: a 4-bit register `q` that loads `d` at each rising edge, and an output `qplus1` that is always `q + 1` (4 bits, so 15 + 1 shows as 0).

~~~starter
module hold_next(input logic clk, input logic [3:0] d,
                 output logic [3:0] q, qplus1);
  assign q = d;
  assign qplus1 = d + 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [3:0] d, q, qplus1;
hold_next dut(.clk(clk), .d(d), .q(q), .qplus1(qplus1));
initial begin
  d = 4'd4;
  @(posedge clk); #1
  `CHECK("edge 1 (d=4): q", q, 4'd4)
  `CHECK("edge 1 (d=4): qplus1", qplus1, 4'd5)
  d = 4'd9; #2
  `CHECK("d=9 set between edges: q holds 4", q, 4'd4)
  `CHECK("d=9 set between edges: qplus1 holds 5", qplus1, 4'd5)
  @(posedge clk); #1
  `CHECK("edge 2 (d=9): q", q, 4'd9)
  `CHECK("edge 2 (d=9): qplus1", qplus1, 4'd10)
  d = 4'd15;
  @(posedge clk); #1
  `CHECK("edge 3 (d=15): q", q, 4'd15)
  `CHECK("edge 3 (d=15): qplus1 wraps to 0", qplus1, 4'd0)
  d = 4'd0;
  @(posedge clk); #1
  `CHECK("edge 4 (d=0): qplus1", qplus1, 4'd1)
  d = 4'd7;
  @(posedge clk); #1
  `CHECK("edge 5 (d=7): q", q, 4'd7)
  `CHECK("edge 5 (d=7): qplus1", qplus1, 4'd8)
  $finish;
end
~~~
~~~solution
module hold_next(input logic clk, input logic [3:0] d,
                 output logic [3:0] q, qplus1);
  always_ff @(posedge clk)
    q <= d;
  assign qplus1 = q + 1;
endmodule
~~~
```

```quiz
Two designs both use a register and a "+1" adder:

~~~systemverilog
// design A
always_ff @(posedge clk) q <= d + 1;

// design B
always_ff @(posedge clk) q <= d;
assign y = q + 1;
~~~

`d` changes to 6 between edges. At the next edge, what do the two registers store?

- [ ] Both store 7: the adder is the same in both. :: The adder is the same, but it sits in a different place. In B it comes after the register.
- [ ] A stores 6 and B stores 7. :: It is the other way round. In A the adder sits in front of the register, so the register loads the sum.
- [x] A stores 7, and B stores 6 (its output `y` shows 7).
- [ ] Both store 6, because the adder only runs after the edge. :: An adder is combinational and works all the time. In A its output, 7, is waiting at D when the edge comes.

> In A, the adder is in front of the register: D sees 6 + 1 = 7, and the edge stores 7. In B, the register stores `d` itself, 6, and the adder after it shows `y` = 7. Where the logic sits, before or after the register, decides what gets stored.
```

## Recap

- `always_ff @(posedge clk) q <= d;` is a D flip-flop: the line runs once per rising edge, and between edges nothing changes `q`.
- Make `d` and `q` buses and the same line is a register. The right side can be any logic, which then feeds the register.
- Before the first edge, a flip-flop reads `x` in simulation.
- A clocked check waits `@(posedge clk); #1`: one unit after the edge, never at it, because at the edge either value can be read.
- Use `always_ff` (never plain `always`, never `negedge`) so the tool can catch a block that isn't really a flip-flop.
