# Crash 1½: SystemVerilog from zero

This lesson teaches you to write SystemVerilog, the language this course uses to describe circuits. It goes one piece at a time, and each piece has a small exercise. Do it before Crash 2: every coding exercise after this one uses these pieces. It ends with Crash 1's number exercises, in code.

You need Crash 1 Step 4 first (what AND, OR, XOR and NOT do).

## Step 1: What SystemVerilog is, and a module

**What it's for.** Drawing a circuit with thousands of gates by hand is impossible. Instead you *describe* the circuit in text, and a tool builds the gates for you. On the lab computers, Quartus turns your text into a circuit on the board's chip. On this page, a simulator pretends to be the circuit and checks it.

**It is not a program.** A program runs one line, then the next. SystemVerilog lines describe wires and gates that all exist at the same time. Keep picturing a circuit board, not a list of steps.

**A module is one chip.** It has a name, and pins: **inputs** coming in and **outputs** going out. Here is the smallest useful one, a NOT gate:

```systemverilog
module inverter(input logic a, output logic y);   // the chip's name and its pins
  assign y = ~a;                                    // y is always the opposite of a
endmodule                                           // end of the chip
```

Reading it piece by piece:

- `module inverter( ... );` starts a chip called `inverter`. The pins go inside the brackets, separated by commas.
- `input logic a` is an input pin called `a`. `logic` means "a wire that carries 0 or 1".
- `assign y = ~a;` is a permanent connection: `y` is always NOT `a`. Every `assign` ends with `;`.
- `//` starts a comment, a note for people. The tool ignores the rest of the line.
- `endmodule` ends the chip.

```code
title: Your first module
lang: sv
hint: Press Check. Right now `y` just copies `a`, so the row a = 1, b = 0 fails.
hint: Copy the inverter above, but with two inputs: `input logic a, b`. Then `assign y = a & b;`.
hint: `module and2(input logic a, b, output logic y); assign y = a & b; endmodule`
Fix the module so that it is a 2-input AND gate called `and2`: inputs `a` and `b`, output `y`. `&` is AND.

~~~starter
module and2(input logic a, b, output logic y);
  assign y = a;
endmodule
~~~
~~~check
logic a, b, y;
and2 dut(.a(a), .b(b), .y(y));
initial begin
  for (int i = 0; i < 4; i++) begin
    {a, b} = i[1:0]; #1
    `CHECK($sformatf("a=%b b=%b", a, b), y, a & b)
  end
  $finish;
end
~~~
~~~solution
module and2(input logic a, b, output logic y);
  assign y = a & b;
endmodule
~~~
```

**How the page checks your code.** It places your module in a test circuit, sets the inputs, and compares the outputs with the right answers. A failed row shows what it expected and what it got. If the code has a typo, you get "It did not compile" with a line number instead.

## Step 2: Buses: many wires with one name

**What it's for.** A number like 9 needs 4 wires (`1001`). Writing `x3, x2, x1, x0` every time is tiring, so you can give a group of wires one name. That group is called a **bus**.

- `logic [3:0] x` is 4 wires: `x[3]`, `x[2]`, `x[1]` and `x[0]`. The left number is the top bit, the right one the bottom bit.
- `x[0]` is one wire, the bottom bit.
- `x[3:2]` is a smaller bus: the top two wires.

Example: x = `1001` (9). Then `x[3]` = 1, `x[0]` = 1, and `x[3:2]` = `10`.

**Writing numbers.** A number in the code says how many bits it is, which base, then the digits:

| Written | Bits | Base | Value |
|---|---|---|---|
| `4'b1010` | 4 | binary (b) | 10 |
| `4'd9` | 4 | decimal (d) | 9 |
| `8'hFF` | 8 | hex (h) | 255 |
| `1'b0` | 1 | binary | 0 |

The `_` in `8'b1010_0101` is only there to help you read, like a comma in 1,000.

```code
title: Pick out bits
lang: sv
hint: Press Check. The starter connects the wrong bits.
hint: The top two bits are `x[3:2]`, the bottom bit is `x[0]`. Ten in 4-bit decimal is `4'd10` (or `4'b1010`).
hint: `assign top = x[3:2];`, `assign low = x[0];`, `assign ten = 4'd10;`
`x` is 4 bits. Make `top` the top two bits of `x`, `low` the bottom bit, and `ten` always the number 10.

~~~starter
module bits(input  logic [3:0] x,
            output logic [1:0] top,
            output logic       low,
            output logic [3:0] ten);
  assign top = x[1:0];
  assign low = x[3];
  assign ten = 4'd0;
endmodule
~~~
~~~check
logic [3:0] x, ten; logic [1:0] top; logic low;
bits dut(.x(x), .top(top), .low(low), .ten(ten));
initial begin
  for (int v = 0; v < 16; v += 3) begin
    x = v[3:0]; #1
    `CHECK($sformatf("x=%b: top", x), top, x[3:2])
    `CHECK($sformatf("x=%b: low", x), low, x[0])
    `CHECK($sformatf("x=%b: ten", x), ten, 4'd10)
  end
  $finish;
end
~~~
~~~solution
module bits(input  logic [3:0] x,
            output logic [1:0] top,
            output logic       low,
            output logic [3:0] ten);
  assign top = x[3:2];
  assign low = x[0];
  assign ten = 4'd10;
endmodule
~~~
```

## Step 3: Operators: doing things with buses

**Bit by bit.** On buses, `&`, `|`, `^` and `~` work on each pair of wires separately: one gate per bit. Example: `4'b1100 & 4'b1010` = `4'b1000`.

**Arithmetic.** `a + b` builds an adder and `a - b` a subtractor. The answer is cut to the width of the wire it goes into, so with 4 bits, 9 + 9 = 18 comes out as 2 (18 − 16).

**Comparisons** give one bit, 1 for true and 0 for false:

| Written | Means |
|---|---|
| `a == b` | equal (two `=` signs) |
| `a != b` | not equal |
| `a < b`, `a > b` | less, greater |
| `a <= b`, `a >= b` | less or equal, greater or equal |

Watch out: one `=` means "connect", two `==` means "compare". Writing `(a = b)` where you mean `(a == b)` is the most common typo.

```code
title: Five operators
lang: sv
hint: Press Check. `both` is done; the other four are placeholders.
hint: OR is `|`. The sum is `a + b`. Comparisons go in brackets: `(a == b)`, `(a > b)`.
hint: `assign either = a | b;` `assign sum = a + b;` `assign same = (a == b);` `assign bigger = (a > b);`
Finish the module. `either` is the bit-by-bit OR, `sum` is a + b (4 bits, so it wraps past 15), `same` is 1 when a equals b, and `bigger` is 1 when a is greater than b.

~~~starter
module ops(input  logic [3:0] a, b,
           output logic [3:0] both, either, sum,
           output logic       same, bigger);
  assign both   = a & b;     // done
  assign either = 4'd0;
  assign sum    = 4'd0;
  assign same   = 1'b0;
  assign bigger = 1'b0;
endmodule
~~~
~~~check
logic [3:0] a, b, both, either, sum; logic same, bigger;
ops dut(.a(a), .b(b), .both(both), .either(either), .sum(sum), .same(same), .bigger(bigger));
initial begin
  for (int i = 0; i < 16; i += 3)
    for (int j = 0; j < 16; j += 4) begin
      a = i[3:0]; b = j[3:0]; #1
      `CHECK($sformatf("a=%0d b=%0d: both", a, b), both, a & b)
      `CHECK($sformatf("a=%0d b=%0d: either", a, b), either, a | b)
      `CHECK($sformatf("a=%0d b=%0d: sum", a, b), sum, 4'(a + b))
      `CHECK($sformatf("a=%0d b=%0d: same", a, b), same, a == b)
      `CHECK($sformatf("a=%0d b=%0d: bigger", a, b), bigger, a > b)
    end
  a = 4'd6; b = 4'd6; #1 `CHECK("a=6 b=6: same", same, 1'b1)
  $finish;
end
~~~
~~~solution
module ops(input  logic [3:0] a, b,
           output logic [3:0] both, either, sum,
           output logic       same, bigger);
  assign both   = a & b;
  assign either = a | b;
  assign sum    = a + b;
  assign same   = (a == b);
  assign bigger = (a > b);
endmodule
~~~
```

## Step 4: Joining and repeating wires

**What it's for.** Sometimes you need to rearrange wires: put two buses side by side, or move bits around. Curly brackets do that, and they cost no gates. It's just wiring.

- `{a, b}` puts `a` on the left (top) and `b` on the right. If a = `11` and b = `00`, then `{a, b}` = `1100`.
- `{4{s}}` repeats `s` four times: if s = 1, it's `1111`.

Example: swapping the two halves of an 8-bit number. x = `1010_0011` gives `{x[3:0], x[7:4]}` = `0011_1010`.

Two more uses you'll meet soon:

- **Repeat inside a join.** `{{4{x[3]}}, x}` is 4 copies of `x[3]`, then the 4 bits of `x`: 8 bits in all. With x = `1011` it gives `1111_1011`.
- **A join on the left of `=` splits a result.** With 4-bit `a` and `b`, the sum `a + b` can need 5 bits. `assign {cout, s} = a + b;` sends the 5-bit answer into the 1-bit `cout` (the top bit, the **carry out**) and the 4-bit `s`. With a = `1001` (9) and b = `1000` (8), the sum is 17 = `1_0001`, so `cout` = 1 and `s` = `0001`.

```code
title: From scratch: rearrange wires
lang: sv
hint: The module line: `module rearrange(input logic [7:0] x, output logic [7:0] swapped, doubled);`
hint: Swapped: the bottom half goes on top: `{x[3:0], x[7:4]}`. Doubled: shifting left by one is the bottom 7 bits with a 0 glued on the right.
hint: `assign swapped = {x[3:0], x[7:4]};` and `assign doubled = {x[6:0], 1'b0};`
Write `rearrange` with an 8-bit input `x` and two 8-bit outputs. `swapped` is `x` with its two halves swapped. `doubled` is `x` moved one place left with a 0 coming in on the right (that's x × 2), using `{ }`, not `<<` or `*`.

~~~starter
// Write the module rearrange here, from scratch.
// Input: x (8 bits).  Outputs: swapped, doubled (8 bits each).
~~~
~~~check
logic [7:0] x, swapped, doubled;
rearrange dut(.x(x), .swapped(swapped), .doubled(doubled));
initial begin
  x = 8'b1010_0011; #1
  `CHECK("swap 1010_0011", swapped, 8'b0011_1010)
  `CHECK("double 1010_0011", doubled, 8'b0100_0110)
  x = 8'd5; #1
  `CHECK("double 5 = 10", doubled, 8'd10)
  `CHECK("swap 0000_0101", swapped, 8'b0101_0000)
  $finish;
end
~~~
~~~solution
module rearrange(input  logic [7:0] x,
                 output logic [7:0] swapped, doubled);
  assign swapped = {x[3:0], x[7:4]};
  assign doubled = {x[6:0], 1'b0};
endmodule
~~~
```

## Step 5: Choosing with ? :

**What it's for.** "If this, use that one, otherwise the other one." In hardware that's a **mux** (short for multiplexer): a switch with two data inputs and one select wire, which passes one of the two inputs to its output. Crash 2 Step 4 shows how it's built. In code it's `? :`.

`assign y = s ? d1 : d0;` reads "if s, then d1, else d0". The test before the `?` can be a comparison too.

Example: the bigger of two numbers is `(a > b) ? a : b`. With a = 3 and b = 7: is 3 > 7? No, so the answer is b, 7.

```code
title: From scratch: the bigger number
lang: sv
hint: The module line: `module max2(input logic [3:0] a, b, output logic [3:0] m);`
hint: One `assign` with a comparison before the `?`.
hint: `assign m = (a > b) ? a : b;`
Write `max2` with two 4-bit inputs `a` and `b`, and a 4-bit output `m` that is the bigger of the two (either one if they're equal).

~~~starter
// Write the module max2 here, from scratch.
// Inputs: a, b (4 bits each).  Output: m (4 bits).
~~~
~~~check
logic [3:0] a, b, m;
max2 dut(.a(a), .b(b), .m(m));
initial begin
  for (int i = 0; i < 16; i += 3)
    for (int j = 0; j < 16; j += 2) begin
      a = i[3:0]; b = j[3:0]; #1
      `CHECK($sformatf("max of %0d and %0d", a, b), m, (a > b) ? a : b)
    end
  $finish;
end
~~~
~~~solution
module max2(input  logic [3:0] a, b,
            output logic [3:0] m);
  assign m = (a > b) ? a : b;
endmodule
~~~
```

## Step 6: always_comb: if, else and case

**What it's for.** With more than two choices, `? :` gets hard to read. `always_comb` lets you write `if`, `else` and `case` like normal code. The tool still builds gates (muxes) from it.

```systemverilog
always_comb
  if (x > 4'd9)      y = 2'd2;    // first test that is true wins
  else if (x > 4'd4) y = 2'd1;
  else               y = 2'd0;
```

The rules inside `always_comb`:

- Use a single `=`.
- If you need more than one line inside an `if`, wrap them in `begin` and `end`.
- **Give the output a value on every path**: an `else` for every `if`, and a `default` for every `case`. If some path sets nothing, the tool has to build memory to keep the old value (a **latch**, a kind of memory you didn't ask for: Crash 2 Step 5 shows it), and the circuit is wrong.

Example: x = 7. Is 7 > 9? No. Is 7 > 4? Yes, so y = 1.

```code
title: From scratch: a grade
lang: sv
hint: The module line: `module grade(input logic [6:0] score, output logic [1:0] g);` Then `always_comb`, then an `if` / `else if` chain.
hint: Test the highest band first: `if (score >= 7'd80) g = 2'd3; else if (score >= 7'd65) g = 2'd2; ...` and end with a plain `else g = 2'd0;`.
hint: `always_comb if (score >= 7'd80) g = 2'd3; else if (score >= 7'd65) g = 2'd2; else if (score >= 7'd50) g = 2'd1; else g = 2'd0;`
Write `grade`. Input `score` (0 to 100, 7 bits). Output `g` (2 bits): 3 for 80 or more, 2 for 65 to 79, 1 for 50 to 64, and 0 below 50.

~~~starter
// Write the module grade here, from scratch.
// Input: score (7 bits).  Output: g (2 bits).
~~~
~~~check
logic [6:0] score; logic [1:0] g; logic [1:0] want;
grade dut(.score(score), .g(g));
initial begin
  for (int v = 0; v <= 100; v++) begin
    score = v[6:0]; #1
    want = (v >= 80) ? 2'd3 : (v >= 65) ? 2'd2 : (v >= 50) ? 2'd1 : 2'd0;
    `CHECK($sformatf("score %0d", v), g, want)
  end
  $finish;
end
~~~
~~~solution
module grade(input  logic [6:0] score,
             output logic [1:0] g);
  always_comb
    if (score >= 7'd80)      g = 2'd3;
    else if (score >= 7'd65) g = 2'd2;
    else if (score >= 7'd50) g = 2'd1;
    else                     g = 2'd0;
endmodule
~~~
```

## Step 7: Wires inside a module

**What it's for.** Bigger circuits have wires between their gates that aren't pins. You declare them inside the module, after the port list, then use them like any other signal.

```systemverilog
module between(input logic [3:0] x, lo, hi, output logic y);
  logic above, below;          // two inside wires
  assign above = (x >= lo);
  assign below = (x <= hi);
  assign y = above & below;    // x is in the range lo to hi
endmodule
```

Example: lo = 3, hi = 8, x = 5. above = 1, below = 1, so y = 1. With x = 9, below = 0, so y = 0.

```code
title: From scratch: a cooling fan
lang: sv
hint: Declare two inside wires after the port list: `logic hot, override;`.
hint: `assign hot = (temp > 7'd40);` and `assign override = button & ~lock;`. Then the fan is `hot | override`.
hint: `module fan(input logic [6:0] temp, input logic button, lock, output logic on); logic hot, override; assign hot = (temp > 7'd40); assign override = button & ~lock; assign on = hot | override; endmodule`
Write `fan` with inputs `temp` (7 bits), `button` and `lock`, and output `on`. Use two inside wires: `hot` is 1 when temp is above 40, and `override` is 1 when the button is pressed and the lock is off. The fan is on when it's hot or when there's an override.

~~~starter
// Write the module fan here, from scratch.
// Inputs: temp (7 bits), button, lock.  Output: on.
~~~
~~~check
logic [6:0] temp; logic button, lock, on;
fan dut(.temp(temp), .button(button), .lock(lock), .on(on));
initial begin
  for (int t = 30; t <= 50; t += 5)
    for (int i = 0; i < 4; i++) begin
      temp = t[6:0]; {button, lock} = i[1:0]; #1
      `CHECK($sformatf("temp=%0d button=%b lock=%b", t, button, lock), on, (t > 40) | (button & ~lock))
    end
  $finish;
end
~~~
~~~solution
module fan(input  logic [6:0] temp,
           input  logic       button, lock,
           output logic       on);
  logic hot, override;
  assign hot      = (temp > 7'd40);
  assign override = button & ~lock;
  assign on       = hot | override;
endmodule
~~~
```

## Step 8: always_ff: circuits that remember

**What it's for.** Everything so far reacts straight away: change an input and the output follows. A counter or a score must *remember* a value, and change it only at set moments.

**The clock.** Those moments come from a **clock**: a wire, usually called `clk`, that flips 0, 1, 0, 1 at a steady rate, millions of times a second, like a metronome. The instant it goes from 0 up to 1 is a **rising edge** (`posedge`, short for positive edge). Memory circuits update only at rising edges, and hold still in between.

`always_ff @(posedge clk)` means "do this at every rising edge of `clk`". Inside it you use `<=` instead of `=`. Crash 3 explains why. For now:

```systemverilog
module dff(input logic clk, d, output logic q);   // a flip-flop
  always_ff @(posedge clk)     // at every rising edge of clk...
    q <= d;                    // ...q takes the value of d, and holds it until the next edge
endmodule
```

This one-bit memory is called a **flip-flop** (D for data, so `dff`). Crash 3 shows what is inside it.

Example: d is 1 just before an edge, so q becomes 1. Then d changes to 0, but q stays 1 until the next edge:

```figure
wave
q copies d only at a rising edge, then holds
clk: 0*5 1*5 0*5 1*5 0*5 1*5
d: 1*7 0*13 1*10
q: x*5 1*10 0*10 1*5
axis 0 5 ns
mark 5 edge 1
mark 15 edge 2
mark 25 edge 3
```

At edge 1, d is 1, so q becomes 1. Just after, d drops to 0, but q holds 1. At edge 2, d is 0, so q becomes 0. d rises again at 20, and q holds 0 until edge 3, when it copies the 1.

```code
title: From scratch: a flip-flop that can be cleared
lang: sv
hint: Copy `dff` above and add an input `clear`. Inside the `always_ff`, test `clear` first.
hint: `if (clear) q <= 1'b0; else q <= d;`
hint: `module dffc(input logic clk, clear, d, output logic q); always_ff @(posedge clk) if (clear) q <= 1'b0; else q <= d; endmodule`
Write `dffc` with inputs `clk`, `clear` and `d`, and output `q`. At each rising edge: if `clear` is 1, `q` becomes 0. Otherwise `q` becomes `d`.

~~~starter
// Write the module dffc here, from scratch.
// Inputs: clk, clear, d.  Output: q.
~~~
~~~check
logic clk = 0, clear, d, q;
dffc dut(.clk(clk), .clear(clear), .d(d), .q(q));
always #5 clk = ~clk;
initial begin
  clear = 1; d = 1;
  @(posedge clk); #1 `CHECK("clear wins", q, 1'b0)
  clear = 0; d = 1;
  @(posedge clk); #1 `CHECK("takes d = 1", q, 1'b1)
  d = 0; #2 `CHECK("between edges q holds 1", q, 1'b1)
  @(posedge clk); #1 `CHECK("takes d = 0 at the edge", q, 1'b0)
  $finish;
end
~~~
~~~solution
module dffc(input  logic clk, clear, d,
            output logic q);
  always_ff @(posedge clk)
    if (clear) q <= 1'b0;
    else       q <= d;
endmodule
~~~
```

## Step 9: Reading error messages

When the page says "It did not compile", the message names a line. The usual causes:

| Message says | Usual cause |
|---|---|
| `syntax error` | a missing `;`, or a missing `endmodule` / `end` |
| `Unknown module type` | the module's name doesn't match what the page asked for |
| `Unable to bind wire/reg/memory` | a name used but never declared, or a typo in it |
| `is not a valid l-value` | assigning to an input, or `assign` to a signal set in `always` |

And the silent one: `(x = 7)` where you meant `(x == 7)`.

```code
title: Fix three typos
lang: sv
hint: Press Check and read the line number. The first problem is at the end of the port list.
hint: The port list ends with `);`. One comparison uses a single `=`.
hint: Add `;` after the `)` of the port list, change `(x = 4'd7)` to `(x == 4'd7)`, and add `;` at the end of the `plus1` line.
`is7` is 1 when `x` is 7, and `plus1` is x + 1. The idea is right, but there are three typos. Fix them.

~~~starter
module check7(input logic [3:0] x, output logic is7, output logic [3:0] plus1)
  assign is7   = (x = 4'd7);
  assign plus1 = x + 4'd1
endmodule
~~~
~~~check
logic [3:0] x, plus1; logic is7;
check7 dut(.x(x), .is7(is7), .plus1(plus1));
initial begin
  for (int v = 0; v < 16; v++) begin
    x = v[3:0]; #1
    `CHECK($sformatf("x=%0d: is7", v), is7, v == 7)
    `CHECK($sformatf("x=%0d: plus1", v), plus1, 4'(v + 1))
  end
  $finish;
end
~~~
~~~solution
module check7(input logic [3:0] x, output logic is7, output logic [3:0] plus1);
  assign is7   = (x == 4'd7);
  assign plus1 = x + 4'd1;
endmodule
~~~
```

## Step 10: Crash 1's numbers, in code

Now that you have buses, numbers and `{ }`, here are Crash 1's number exercises written in SystemVerilog.

**Negating and sign-extending** (Crash 1 Step 3). To negate a two's complement number, flip every bit and add 1: `~x + 4'd1`. To widen a negative number without changing its value, copy its top bit into the new bits: `{{4{x[3]}}, x}`.

```code
title: Negate and sign-extend
lang: sv
hint: Press Check. `neg` is still just `x`, and `wide` fills the new bits with 0s.
hint: Negate: flip every bit, then add 1: `~x + 1`. Sign-extend: copy `x[3]` into all four new bits.
hint: `assign neg = ~x + 4'd1;` and `assign wide = {x[3], x[3], x[3], x[3], x};` (or `{{4{x[3]}}, x}`).
`x` is a 4-bit two's complement number. Make `neg` equal to −x (4 bits), and `wide` equal to x widened to 8 bits with the same value. Example: x = `1011` (−5) gives neg = `0101` (+5) and wide = `1111_1011` (still −5).

~~~starter
module negext(input  logic [3:0] x,
              output logic [3:0] neg,
              output logic [7:0] wide);
  assign neg  = x;                   // make this -x
  assign wide = {4'b0000, x};        // zero extension: wrong for negative x
endmodule
~~~
~~~check
logic [3:0] x, neg; logic [7:0] wide;
negext dut(.x(x), .neg(neg), .wide(wide));
initial begin
  for (int v = -8; v < 8; v++) begin
    x = v[3:0]; #1
    `CHECK($sformatf("neg of %0d", v), neg, 4'(-v))
    `CHECK($sformatf("wide of %0d", v), wide, 8'(v))
  end
  $finish;
end
~~~
~~~solution
module negext(input  logic [3:0] x,
              output logic [3:0] neg,
              output logic [7:0] wide);
  assign neg  = ~x + 4'd1;
  assign wide = {{4{x[3]}}, x};
endmodule
~~~
```

```code
title: From DDCA Exercise 1.9
lang: sv
hint: The largest unsigned number is all 1s. In both signed systems the largest number has sign bit 0.
hint: For both signed systems, the largest is 0 followed by fifteen 1s. In hex that is `16'h7FFF`.
hint: `u = 16'hFFFF`, `tc = 16'h7FFF`, `sm = 16'h7FFF`.
"What is the largest 16-bit binary number that can be represented with (a) unsigned numbers? (b) two's complement numbers? (c) sign/magnitude numbers?"

Write the module `ex1_9` whose 16-bit outputs are those three bit patterns: `u` for (a), `tc` for (b), `sm` for (c). You may write them in binary or hex. (Sign/magnitude: the top bit is only the sign, 0 for + and 1 for −, and the other 15 bits are the size.)

~~~starter
module ex1_9(output logic [15:0] u, tc, sm);
  assign u  = 16'h0000;
  assign tc = 16'h0000;
  assign sm = 16'h0000;
endmodule
~~~
~~~check
logic [15:0] u, tc, sm;
ex1_9 dut(.u(u), .tc(tc), .sm(sm));
initial begin
  #1
  `CHECK("(a) unsigned", u, 16'hFFFF)
  `CHECK("(b) two's complement", tc, 16'h7FFF)
  `CHECK("(c) sign/magnitude", sm, 16'h7FFF)
  $finish;
end
~~~
~~~solution
module ex1_9(output logic [15:0] u, tc, sm);
  assign u  = 16'hFFFF;
  assign tc = 16'h7FFF;
  assign sm = 16'h7FFF;
endmodule
~~~
```

```code
title: Based on DDCA Exercises 1.53 and 1.55: one adder, two kinds of overflow
lang: sv
hint: `{cout, s} = a + b` gives the sum and carry out. For signed overflow, look only at the sign bits, bit 7: the inputs' signs match, but the answer's sign is different.
hint: `cout` answers Exercise 1.53 (unsigned overflow). `ovf` answers Exercise 1.55 (signed overflow).
hint: `assign {cout, s} = a + b;` and `assign ovf = ~(a[7] ^ b[7]) & (s[7] ^ a[7]);`
Write the module `add8f`: the 8-bit sum `s`, the carry out `cout` (1 when the unsigned answer doesn't fit in 8 bits), and `ovf` (1 when the signed two's complement answer doesn't fit). The same adder does both; only the overflow test is different. The checks use the book's two additions, `10011001 + 01000100` and `11010010 + 10110110`.

~~~starter
module add8f(input logic [7:0] a, b, output logic [7:0] s, output logic cout, ovf);
  assign {cout, s} = a + b;
  assign ovf = cout;
endmodule
~~~
~~~check
logic [7:0] a, b, s;
logic cout, ovf;
add8f dut(.a(a), .b(b), .s(s), .cout(cout), .ovf(ovf));
initial begin
  a = 8'b1001_1001; b = 8'b0100_0100; #1
  `CHECK("(a) s", s, 8'b1101_1101) `CHECK("(a) cout", cout, 1'b0) `CHECK("(a) ovf", ovf, 1'b0)
  a = 8'b1101_0010; b = 8'b1011_0110; #1
  `CHECK("(b) s", s, 8'b1000_1000) `CHECK("(b) cout", cout, 1'b1) `CHECK("(b) ovf", ovf, 1'b0)
  $finish;
end
~~~
~~~solution
module add8f(input logic [7:0] a, b, output logic [7:0] s, output logic cout, ovf);
  assign {cout, s} = a + b;
  assign ovf = ~(a[7] ^ b[7]) & (s[7] ^ a[7]);
endmodule
~~~
```

## Recap: the cheat sheet

| You want | You write |
|---|---|
| a chip | `module name(input logic a, output logic y); ... endmodule` |
| a 4-wire bus | `logic [3:0] x` |
| one wire of it, or a few | `x[0]`, `x[3:2]` |
| a number | `4'b1010`, `4'd10`, `8'hFF` |
| a permanent connection | `assign y = ...;` |
| gates, bit by bit | `~` NOT, `&` AND, `\|` OR, `^` XOR |
| arithmetic and comparing | `+`, `-`, `==`, `!=`, `<`, `>=` |
| glue or repeat wires | `{a, b}`, `{4{s}}` |
| pick one of two | `s ? d1 : d0` |
| if / case | `always_comb` with `=`, every path sets the output |
| an inside wire | `logic name;` after the port list |
| remember at the clock edge | `always_ff @(posedge clk)` with `<=` |

Next: [Crash 2: Combinational logic from zero](#/m8-crash-2).
