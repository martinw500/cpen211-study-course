# Blocking and nonblocking assignment

```video
kwgvU2MIq1I | Verilog Tutorial 6 -- Blocking and Nonblocking Assignments · EDA Playground · 13 min
```

By the end of this lesson you can predict what `<=` and `=` do inside an `always_ff` block, edge by edge, and follow the course's rules for which one goes where.

## Step 1: `<=` reads everything first, then updates together

So far every `always_ff` block used `<=`, the **nonblocking assignment**. With two lines in one block, it matters exactly what `<=` does. The rule:

1. At the edge, work out every right side using the values from **before** the edge.
2. Then update every left side, all together.

The Lecture 7 (Oct 1) example is a **synchronizer**, two flip-flops in a row (DDCA HDL Example 4.20, `syncgood`):

```systemverilog
always_ff @(posedge clk) begin
  n1 <= d;
  q  <= n1;
end
```

```figure
circuit
Two flip-flops on the same clock. Press Clock edge twice and watch the 1 move.
in d=1
n1 = REG d
q = REG n1
label q ""
out q
```

In the second line, `n1` means the *old* `n1`, the value stored at the last edge, not the one the first line just computed. As the instructor said: "Q is getting the old n1." So the code describes two flip-flops: `n1` copies `d`, and `q` copies the old `n1`.

Trace: `n1 = 0` and `q = 0`, and `d` goes to 1 just after edge 1 and stays 1.

| edge | d at the edge | right sides read (old values) | n1 after | q after |
| --- | --- | --- | --- | --- |
| 2 | 1 | `d` = 1, `n1` = 0 | 1 | 0 |
| 3 | 1 | `d` = 1, `n1` = 1 | 1 | 1 |

The 1 takes two edges to reach `q`, one per flip-flop. (Why a circuit would want this is in [Metastability and synchronizers](#/m3-time-4).)

```quiz
In `syncgood`, `n1 = 0` and `q = 0`. Then `d` is 1 at edge 2 only, and 0 at edges 3 and 4. Type `q` after edges 2, 3 and 4 as three bits, for example `011`.

= 010
hint: At each edge, `q` takes the value `n1` had *before* that edge.
hint: `n1` after edges 2, 3, 4 is 1, 0, 0. `q` after each edge is the `n1` from one edge earlier.

> After edge 2: `n1` = 1, but `q` took the old `n1` = 0. After edge 3: `n1` = 0 (d is 0 again), and `q` took the old `n1` = 1. After edge 4: `q` took `n1` = 0. So `q` reads 0, 1, 0: the same one-cycle pulse as `d`, one edge later.
```

The same rule builds a register that keeps the *previous* sample next to the current one. Both lines read old values, so `prev` gets the `cur` from before the edge.

```code
title: Sum of the last two samples
lang: sv
hint: Press Check. With the starter, `prev` copies `x` too, so it is never the previous sample.
hint: `prev` should take the old `cur`, the sample stored at the last edge.
hint: `cur <= x;` and `prev <= cur;`
Fix `pair_sum`: at each edge `cur` stores the input `x`, and `prev` stores what `cur` held before. The output `sum` is `cur + prev` (8 bits).

~~~starter
module pair_sum(input logic clk, input logic [7:0] x,
                output logic [7:0] cur, prev, sum);
  always_ff @(posedge clk) begin
    cur  <= x;
    prev <= x;
  end
  assign sum = cur + prev;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [7:0] x, cur, prev, sum;
pair_sum dut(.clk(clk), .x(x), .cur(cur), .prev(prev), .sum(sum));
initial begin
  x = 8'd10;
  @(posedge clk); #1  x = 8'd3;
  @(posedge clk); #1
  `CHECK("edge 2 (x=3, before it x=10): prev", prev, 8'd10)
  `CHECK("edge 2 (x=3, before it x=10): sum", sum, 8'd13)
  x = 8'd20;
  @(posedge clk); #1
  `CHECK("edge 3 (x=20, before it x=3): prev", prev, 8'd3)
  `CHECK("edge 3 (x=20, before it x=3): sum", sum, 8'd23)
  x = 8'd20;
  @(posedge clk); #1
  `CHECK("edge 4 (x=20, before it x=20): sum", sum, 8'd40)
  $finish;
end
~~~
~~~solution
module pair_sum(input logic clk, input logic [7:0] x,
                output logic [7:0] cur, prev, sum);
  always_ff @(posedge clk) begin
    cur  <= x;
    prev <= cur;
  end
  assign sum = cur + prev;
endmodule
~~~
```

## Step 2: `=` updates at once, line by line

The other kind is `=`, the **blocking assignment**. It is the one you used in `always_comb` ([always_comb and if](#/m2-proc-1)): each line finishes, and its new value is visible to the next line, like a line of C. Lecture 7's example: `z = 1; w = z; z = 2; y = z; z = 3; x = z;` gives w = 1, y = 2, x = 3.

Now write the synchronizer with `=` (DDCA HDL Example 4.29, `syncbad`):

```systemverilog
always_ff @(posedge clk) begin
  n1 = d;
  q  = n1;
end
```

At the edge, the first line sets `n1` to `d` right away. The second line reads that *new* `n1`, so `q` gets `d` at the same edge. As the instructor put it: "N1 equals D, Q equals N1, therefore Q equals D. That's a C program." The hardware is **one** flip-flop from `d` to `q`. `n1` is just a temporary name for `d`, not a register.

Same trace as Step 1 (`n1 = q = 0`, `d` becomes 1 after edge 1):

| edge | `n1 = d` gives | `q = n1` gives | `<=` version, q after |
| --- | --- | --- | --- |
| 2 | 1 | 1 | 0 |
| 3 | 1 | 1 | 1 |

One character per line changed, and the circuit lost a flip-flop.

```quiz
`d` goes from 0 to 1 just after edge 1 (before it, all signals are 0). After edge 2, what is `q` in `syncgood` (with `<=`) and in `syncbad` (with `=`)?

- [ ] Both 1: the two blocks run the same two lines in the same order. :: The lines are in the same order, but `<=` reads the old `n1` while `=` reads the new one.
- [ ] Both 0: `q` is two lines down, so it always lags `d`. :: Line position does not create a delay. Only a register does, and `syncbad` has just one.
- [x] `syncgood`: 0. `syncbad`: 1.
- [ ] `syncgood`: 1. `syncbad`: 0. :: Swapped. With `<=`, `q` gets the old `n1` (0). With `=`, `q` gets the `n1` just set from `d` (1).

> With `<=`, every right side is read before anything updates, so `q` gets the old `n1` = 0, and the 1 reaches `q` one edge later. With `=`, `n1` becomes 1 at once and the next line copies it, so `q` = 1 at edge 2: one flip-flop, not two.
```

From DDCA Exercise 4.47 (solution in the book): "Rewrite the syncbad module from HDL Example 4.29. Use nonblocking assignments, but change the code to produce a correct synchronizer with two flip-flops."

```code
title: From DDCA Exercise 4.47: fix syncbad
lang: sv
hint: Press Check. After edge 4, `q` is already 1: the 1 got through in one edge.
hint: Change both `=` to `<=`, so the second line reads the old `n1`.
hint: `n1 <= d;` and `q <= n1;`
This is `syncbad`. Make it a correct two-flip-flop synchronizer: `d` must take two edges to reach `q`.

~~~starter
module syncbad(input logic clk, d, output logic q);
  logic n1;
  always_ff @(posedge clk) begin
    n1 = d;
    q  = n1;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic d, q;
syncbad dut(.clk(clk), .d(d), .q(q));
initial begin
  d = 0;
  @(posedge clk); #1
  @(posedge clk); #1
  @(posedge clk); #1 `CHECK("edge 3 (d=0 for three edges): q", q, 1'b0)
  d = 1;
  @(posedge clk); #1 `CHECK("edge 4 (d just became 1): q still 0", q, 1'b0)
  d = 0;
  @(posedge clk); #1 `CHECK("edge 5 (d back to 0): q shows the 1 from edge 4", q, 1'b1)
  @(posedge clk); #1 `CHECK("edge 6 (d=0): q", q, 1'b0)
  $finish;
end
~~~
~~~solution
module syncbad(input logic clk, d, output logic q);
  logic n1;
  always_ff @(posedge clk) begin
    n1 <= d;
    q  <= n1;
  end
endmodule
~~~
```

## Step 3: Does line order matter?

With `<=`, every right side is read before anything changes. So the order of the lines in the block does not matter. The book's own answer to Exercise 4.47 writes `q <= n1;` above `n1 <= d;`, and it is still two flip-flops. With `=`, each line sees the lines above it, so order can change the hardware.

From DDCA Exercise 4.48: "Consider the following two SystemVerilog modules. Do they have the same function? Sketch the hardware each one implies."

~~~systemverilog
module code1(input logic clk, a, b, c,
             output logic y);
  logic x;
  always_ff @(posedge clk) begin
    x <= a & b;
    y <= x | c;
  end
endmodule

module code2(input logic a, b, c, clk,
             output logic y);
  logic x;
  always_ff @(posedge clk) begin
    y <= x | c;
    x <= a & b;
  end
endmodule
~~~

```quiz
From DDCA Exercise 4.48 (no solution in the book): do `code1` and `code2` have the same function?

- [x] Yes. Both: an AND into register `x`, then `x` OR `c` into register `y`.
- [ ] No. In `code2`, `y` reads `x` before `x` is updated, so it gets one more register. :: With `<=`, `code1` also reads the old `x`. Both blocks read every right side before updating, so both have the same two registers.
- [ ] No. In `code1`, `y` gets the new `x`, so `x` is not a register at all. :: That is what `=` would do. With `<=`, the second line of `code1` reads the `x` from before the edge.
- [ ] Yes, but only because the port lists are in a different order. :: Port order never changes the hardware. They match because `<=` makes line order irrelevant.

> With `<=`, the edge reads all right sides first (old `a & b`, old `x | c`), then updates `x` and `y` together. Swapping the two lines changes nothing. Each block builds an AND gate feeding flip-flop `x`, and an OR gate (of `x` and `c`) feeding flip-flop `y`.
```

```quiz
From DDCA Exercise 4.49 (solution in the book): "Repeat Exercise 4.48 if the <= is replaced by = in every assignment." Which statement is right?

- [ ] They still match, because `always_ff` forces every line to act like `<=`. :: `always_ff` only states that you want flip-flops. It does not change what `=` means, so line order matters again.
- [ ] In both, `y` now skips register `x`, because `=` never makes a register. :: In `code2`, `y = x | c` reads `x` before the next line updates it, so that `x` comes from the last edge: `y` still goes through register `x`.
- [x] They differ: in `code1`, `y` skips register `x`; in `code2` it doesn't.
- [ ] They differ: in `code2`, `y` skips register `x`; in `code1` it doesn't. :: Swapped. `code1` sets `x` first and the next line reads the new value. `code2` reads `x` before it is set.

> In `code1`, `x = a & b` runs first and `y = x | c` reads the new `x`, so `y` gets `(a & b) | c` in one edge, with no `x` register in between (the book's drawing still shows a flip-flop for `x`, but `y` no longer reads it). In `code2`, `y = x | c` runs first and reads the `x` stored at the last edge, so `x` stays a register. Same lines, different order, different hardware. That is the danger of `=` in `always_ff`.
```

```code
title: Based on DDCA Exercise 4.49: put register x back in y's path
lang: sv
hint: Press Check. At edge 2, `y` already uses the new `a & b`: it skipped register `x`.
hint: Use `<=` in both lines, so `y` reads the `x` stored at the last edge.
hint: `x <= a & b;` and `y <= x | c;`
This is `code1` with `=` (so `y` skips register `x`). Fix it to build the two-register hardware of Exercise 4.48: `y` uses the `x` from one edge earlier.

~~~starter
module code1(input logic clk, a, b, c,
             output logic y);
  logic x;
  always_ff @(posedge clk) begin
    x = a & b;
    y = x | c;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic a, b, c, y;
code1 dut(.clk(clk), .a(a), .b(b), .c(c), .y(y));
initial begin
  a = 1; b = 1; c = 0;
  @(posedge clk); #1  a = 0; b = 1; c = 0;
  @(posedge clk); #1 `CHECK("edge 2 (a=0 b=1 c=0; x from edge 1 is 1): y", y, 1'b1)
  a = 0; b = 0; c = 1;
  @(posedge clk); #1 `CHECK("edge 3 (c=1): y", y, 1'b1)
  a = 1; b = 1; c = 0;
  @(posedge clk); #1 `CHECK("edge 4 (a=1 b=1 c=0; x from edge 3 is 0): y", y, 1'b0)
  a = 0; b = 0; c = 0;
  @(posedge clk); #1 `CHECK("edge 5 (a=0 b=0 c=0; x from edge 4 is 1): y", y, 1'b1)
  $finish;
end
~~~
~~~solution
module code1(input logic clk, a, b, c,
             output logic y);
  logic x;
  always_ff @(posedge clk) begin
    x <= a & b;
    y <= x | c;
  end
endmodule
~~~
```

## Step 4: The course's rules

From the Lecture 7 slides ("Rules for Signal Assignment"):

- Flip-flops: `always_ff @(posedge clk)` with `<=` only.
- Simple combinational logic: `assign`.
- More complicated combinational logic: `always_comb` with `=` only (that `=` lines run in order there, and why that helps, was in [always_comb and if](#/m2-proc-1)).
- Assign each signal in only **one** `always` block or `assign`.

Why is `=` wrong in `always_ff`? You just saw it: it makes the hardware depend on line order, and it can silently remove a register, as in `syncbad`. Mixing the two in one block (`n1 <= d; q = n1;`) is also against the rule, even when the result happens to come out right: the next person to reorder the lines gets different hardware. With `<=`, every flip-flop loads at the same instant from values that were already there, which is what real flip-flops sharing a clock do. The instructor's rule: "If it's always flip-flop, I want you to use this operator", meaning `<=`.

The classic example is a **swap**. With `<=`, `a <= b; b <= a;` reads both old values first, so the two registers trade places. With `=`, `a = b` overwrites `a` first, and then `b = a` copies the new `a`, so both end up equal.

```code
title: Swap two registers
lang: sv
hint: Press Check. After a swap edge, `a` and `b` hold the same value: the first `=` overwrote `a` before the second line read it.
hint: Use `<=` everywhere in the `always_ff`.
hint: `if (load) begin a <= ain; b <= bin; end else begin a <= b; b <= a; end`
`swapper` loads `ain` and `bin` when `load` is 1. Otherwise, at each edge, `a` and `b` trade values. Fix it so the swap really swaps.

~~~starter
module swapper(input logic clk, load, input logic [3:0] ain, bin,
               output logic [3:0] a, b);
  always_ff @(posedge clk)
    if (load) begin
      a = ain;
      b = bin;
    end else begin
      a = b;
      b = a;
    end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic load;
logic [3:0] ain, bin, a, b;
swapper dut(.clk(clk), .load(load), .ain(ain), .bin(bin), .a(a), .b(b));
initial begin
  load = 1; ain = 4'd3; bin = 4'd9;
  @(posedge clk); #1
  `CHECK("edge 1 (load a=3 b=9): a", a, 4'd3)
  `CHECK("edge 1 (load a=3 b=9): b", b, 4'd9)
  load = 0;
  @(posedge clk); #1
  `CHECK("edge 2 (swap): a", a, 4'd9)
  `CHECK("edge 2 (swap): b", b, 4'd3)
  @(posedge clk); #1
  `CHECK("edge 3 (swap back): a", a, 4'd3)
  `CHECK("edge 3 (swap back): b", b, 4'd9)
  $finish;
end
~~~
~~~solution
module swapper(input logic clk, load, input logic [3:0] ain, bin,
               output logic [3:0] a, b);
  always_ff @(posedge clk)
    if (load) begin
      a <= ain;
      b <= bin;
    end else begin
      a <= b;
      b <= a;
    end
endmodule
~~~
```

The same idea with three registers: at each edge, `a` takes `b`, `b` takes `c`, and `c` takes `a`, so the three values go round in a circle.

```code
title: Rotate three registers
lang: sv
hint: Press Check. With `=`, the value of `a` is gone by the time the last line reads it.
hint: With `<=`, each right side is the value from before the edge, so `c <= a` gets the old `a`.
hint: `a <= b; b <= c; c <= a;` (and `<=` in the load branch too).
`rot3` loads 1, 2 and 3 into `a`, `b`, `c` when `load` is 1. Otherwise, at each edge, `a` takes `b`, `b` takes `c`, and `c` takes `a`. Fix it.

~~~starter
module rot3(input logic clk, load, output logic [1:0] a, b, c);
  always_ff @(posedge clk)
    if (load) begin
      a = 2'd1;
      b = 2'd2;
      c = 2'd3;
    end else begin
      a = b;
      b = c;
      c = a;
    end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic load;
logic [1:0] a, b, c;
rot3 dut(.clk(clk), .load(load), .a(a), .b(b), .c(c));
initial begin
  load = 1;
  @(posedge clk); #1  load = 0;
  @(posedge clk); #1
  `CHECK("edge 2 (rotate once): a", a, 2'd2)
  `CHECK("edge 2 (rotate once): b", b, 2'd3)
  `CHECK("edge 2 (rotate once): c", c, 2'd1)
  @(posedge clk); #1
  `CHECK("edge 3 (rotate twice): a", a, 2'd3)
  `CHECK("edge 3 (rotate twice): b", b, 2'd1)
  `CHECK("edge 3 (rotate twice): c", c, 2'd2)
  $finish;
end
~~~
~~~solution
module rot3(input logic clk, load, output logic [1:0] a, b, c);
  always_ff @(posedge clk)
    if (load) begin
      a <= 2'd1;
      b <= 2'd2;
      c <= 2'd3;
    end else begin
      a <= b;
      b <= c;
      c <= a;
    end
endmodule
~~~
```

```quiz
The last rule, one signal in one block, is taught by a quiz rather than a code block for an honest reason: iverilog, the simulator behind the Check button, accepts two blocks that assign the same signal without any error. Quartus does not: in Lecture 7 the instructor said "this will get flagged by the compiler". So no check on this page could catch the mistake; you have to catch it yourself.

A design has two blocks that both assign `q`:

~~~systemverilog
always_ff @(posedge clk) if (reset) q <= 0;
always_ff @(posedge clk) if (en)    q <= d;
~~~

What is wrong?

- [ ] Nothing: the second block runs after the first, so `en` simply wins. :: Blocks are separate pieces of hardware that all act at the same edge. There is no "after".
- [ ] Only the order: swap the two blocks so that reset wins. :: Order between blocks means nothing. The fix is one block with reset first.
- [x] Two blocks drive the same register. Put both in one block.
- [ ] It needs `=` so that the two blocks update `q` in order. :: `=` doesn't order separate blocks either, and it is the wrong operator for `always_ff`.

> A register has one D input, so one block must decide what it loads. Two blocks are like two gates wired to the same flip-flop input. Quartus rejects the design with an error. iverilog accepts it, and at each edge whichever block happens to run last wins, so the result depends on the simulator, not on your design. The rule: assign each signal in only one `always` block or one `assign`. The fix is one block: `if (reset) q <= 0; else if (en) q <= d;`
```

## Step 5: Put it together

A **delay line** passes a value along a chain of flip-flops, one step per edge: `d → q1 → q2 → q3`. With `<=`, three lines in one block build three flip-flops, whatever their order. With `=`, the same three lines (in this order) collapse into one flip-flop, and all three outputs copy `d` at the same edge. (Written backwards, `q3 = q2; q2 = q1; q1 = d;` happens to work, because each line reads its neighbour before that neighbour changes. One reorder breaks it again. With `<=` the order never matters, so use `<=`.)

```code
title: A 3-stage delay line
lang: sv
hint: Press Check. After one edge, `q1`, `q2` and `q3` all equal `d`: the `=` lines pass the value straight through.
hint: Use `<=` in all three lines, so each stage takes the value its neighbour had before the edge.
hint: `q1 <= d; q2 <= q1; q3 <= q2;`
Fix `delay3` so a value on `d` reaches `q1` after one edge, `q2` after two and `q3` after three. Use `<=` on every line. (The check can only test behaviour, so it can't tell `<=` from a lucky order of `=`.)

~~~starter
module delay3(input logic clk, d, output logic q1, q2, q3);
  always_ff @(posedge clk) begin
    q1 = d;
    q2 = q1;
    q3 = q2;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic d, q1, q2, q3;
delay3 dut(.clk(clk), .d(d), .q1(q1), .q2(q2), .q3(q3));
initial begin
  d = 0;
  @(posedge clk); #1
  @(posedge clk); #1
  @(posedge clk); #1
  d = 1;
  @(posedge clk); #1
  `CHECK("edge 4 (d=1): q1", q1, 1'b1)
  `CHECK("edge 4 (d=1): q2", q2, 1'b0)
  `CHECK("edge 4 (d=1): q3", q3, 1'b0)
  d = 0;
  @(posedge clk); #1
  `CHECK("edge 5 (d=0): q1", q1, 1'b0)
  `CHECK("edge 5 (d=0): q2", q2, 1'b1)
  `CHECK("edge 5 (d=0): q3", q3, 1'b0)
  @(posedge clk); #1
  `CHECK("edge 6 (d=0): q2", q2, 1'b0)
  `CHECK("edge 6 (d=0): q3", q3, 1'b1)
  @(posedge clk); #1
  `CHECK("edge 7 (d=0): q3", q3, 1'b0)
  $finish;
end
~~~
~~~solution
module delay3(input logic clk, d, output logic q1, q2, q3);
  always_ff @(posedge clk) begin
    q1 <= d;
    q2 <= q1;
    q3 <= q2;
  end
endmodule
~~~
```

```quiz
From DDCA Question 4.2 (no solution in the book): "Explain the difference between blocking and nonblocking assignments in SystemVerilog. Give examples." Which answer would get full marks?

- [ ] `=` is for `assign` lines and `<=` is for `always` blocks, which is why they look different. Example: `assign y = a;` versus `always_ff @(posedge clk) q <= d;` :: Both can appear inside `always` blocks. The question is what each one does there, which this answer never says.
- [ ] `<=` means "less than or equal" and `=` sets a value, so only `=` changes a signal. Example: `if (a <= b)` compares two values, while `q = d` assigns one. :: Inside a comparison `<=` is less-or-equal, but as a statement `q <= d;` it is an assignment. The answer misses the timing difference.
- [x] `=` updates at once, so later lines see the new value; `<=` reads all right sides first, then updates together. Example: `n1 <= d; q <= n1;` is two flip-flops, with `=` it is one.
- [ ] `<=` waits one clock cycle before updating, and `=` updates immediately. Example: `q <= d;` changes `q` one full cycle after the edge, but `q = d;` changes it at the edge. :: `<=` doesn't add a cycle of delay. It updates at the same edge, just after every right side has been read.

> A full answer names the timing and shows it. Blocking `=` acts like a line of C: it finishes before the next line runs, so later lines see the new value, and line order matters. Nonblocking `<=` evaluates every right side first, using the values from before, then updates all left sides together, so order doesn't matter. Example: `n1 <= d; q <= n1;` is two flip-flops in a row; `n1 = d; q = n1;` is one. Rule: `<=` in `always_ff`, `=` in `always_comb`.
```

## Recap

- Nonblocking `<=`: at the edge, read every right side (old values), then update all left sides together. Line order doesn't matter.
- Blocking `=`: each line updates at once, and later lines see the new value, like C. Line order matters.
- `n1 <= d; q <= n1;` is two flip-flops. `n1 = d; q = n1;` is one: `=` in `always_ff` can silently remove a register.
- With `<=`, a swap `a <= b; b <= a;` really swaps.
- Course rules: `always_ff` with `<=`, `always_comb` with `=`, `assign` for simple logic, and each signal assigned in only one block.
