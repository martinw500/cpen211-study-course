# Crash 4: The parts of a computer from zero

```video
1I5ZMmrOfnA | How Computers Calculate - the ALU: Crash Course Computer Science #5 · CrashCourse · 11 min
nm_laES9rKk | Binary Arithmetic Shifts · MrBrownCS · 3 min
bbkcEiUjehk | How Floating-Point Numbers Are Represented · Spanning Tree · 10 min
H85sfjE2stU | DDCA Ch5 - Part 16: SystemVerilog Memories · Sarah Harris · 7 min
```

This lesson covers Module 4 from zero: the circuits a processor is built from. That means adders, subtraction, the ALU and its flags, shifters and multipliers, fixed and floating point numbers, counters, and memories (RAM, ROM and register files).

## Step 1: Adders

**One column at a time.** When you add binary numbers by hand, each column adds up to three bits: a bit from a, a bit from b, and the carry coming in from the column to its right. It gives a sum bit, and a carry out to the next column on the left.

The circuit for one column is a **full adder**:

- sum = a XOR b XOR cin. That's 1 when an odd number of the three bits are 1.
- cout = ab + a·cin + b·cin. That's 1 when two or more of them are 1.

Example: a = 1, b = 1, cin = 1. Three 1s make 3, which is binary 11, so sum = 1 and cout = 1. Click the inputs:

```figure
circuit
A full adder: one column of an addition
in a=1 b=1 cin=1
s = XOR a b cin
t1 = AND a b
t2 = AND a cin
t3 = AND b cin
cout = OR t1 t2 t3
out s cout
```

**Your turn: the full adder in code.** Two `assign` lines, one per output, straight from the two equations above.

```code
title: From scratch: a full adder
lang: sv
hint: `^` is XOR, `&` is AND, `|` is OR. The sum is the XOR of all three inputs.
hint: The carry is 1 when at least two inputs are 1: `(a & b) | (a & cin) | (b & cin)`.
hint: `module fulladder(input logic a, b, cin, output logic s, cout);` then `assign s = a ^ b ^ cin;` and `assign cout = (a & b) | (a & cin) | (b & cin);` then `endmodule`.
Write `fulladder` with inputs `a`, `b`, `cin` and outputs `s` and `cout`. The check tries all 8 rows.

~~~starter
// Write the module fulladder here, from scratch.
// Inputs: a, b, cin.  Outputs: s, cout.
~~~
~~~check
logic a, b, cin, s, cout;
fulladder dut(.a(a), .b(b), .cin(cin), .s(s), .cout(cout));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, cin} = i[2:0]; #1
    `CHECK($sformatf("%b+%b+%b: sum", a, b, cin), s, (a + b + cin) % 2 == 1)
    `CHECK($sformatf("%b+%b+%b: carry", a, b, cin), cout, (a + b + cin) >= 2)
  end
  $finish;
end
~~~
~~~solution
module fulladder(input  logic a, b, cin,
                 output logic s, cout);
  assign s    = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule
~~~
```

**Adding whole numbers.** Put N full adders in a row, and wire each column's carry out to the next column's carry in. This is a **ripple-carry adder**:

```figure
ripple
Click any bit. It starts at 7 + 1, where the carry goes through three columns.
```

- It's slow for wide numbers. The top column can't finish until the carry has rippled through every column below it. The delay is N × t_FA, so 32 bits at 300 ps per full adder take 9.6 ns.
- Faster designs, such as carry-lookahead and carry-select, spend extra gates to avoid that wait.
- In SystemVerilog: `assign {cout, s} = a + b + cin;`.

**Subtraction with the same adder.** a − b = a + (NOT b) + 1 (Crash 1, Step 3). So put an XOR on each bit of b, with a signal `sub` as the other input. XOR with 1 flips a bit and XOR with 0 keeps it. Also feed `sub` into the carry in, for the + 1. Now one adder adds when sub = 0 and subtracts when sub = 1.

**Your turn: one adder that also subtracts.** In code you don't need N full adders: `+` builds the adder for you. Two tricks you'll need:

- `{cout, s}` glues a 1-bit and a 4-bit signal into one 5-bit value. Writing `assign {cout, s} = a + b;` puts the 5-bit answer there, so the carry out lands in `cout`.
- `{4{sub}}` repeats `sub` four times, so `b ^ {4{sub}}` flips all four bits of b when sub = 1 and keeps them when sub = 0.

Example: a = 3, b = 5, sub = 1. NOT b = `1010`, and 3 + 10 + 1 = 14 = `1110`, which is −2 in 4 bits. Correct: 3 − 5 = −2.

```code
title: From scratch: a 4-bit adder/subtractor
lang: sv
hint: The module line: `module addsub(input logic [3:0] a, b, input logic sub, output logic [3:0] s, output logic cout);`
hint: Flip b when subtracting: `b ^ {4{sub}}`. Then add `sub` itself for the + 1.
hint: `assign {cout, s} = a + (b ^ {4{sub}}) + sub;`
Write `addsub`. When `sub` = 0, `s` = a + b. When `sub` = 1, `s` = a − b (in two's complement). `cout` is the adder's carry out in both cases.

~~~starter
// Write the module addsub here, from scratch.
// Inputs: a, b (4 bits each), sub.  Outputs: s (4 bits), cout.
~~~
~~~check
logic [3:0] a, b, s; logic sub, cout; logic [4:0] want;
addsub dut(.a(a), .b(b), .sub(sub), .s(s), .cout(cout));
initial begin
  for (int i = 0; i < 16; i += 3)
    for (int j = 0; j < 16; j += 5)
      for (int k = 0; k < 2; k++) begin
        a = i[3:0]; b = j[3:0]; sub = k[0]; #1
        want = sub ? ({1'b0, a} + {1'b0, ~b} + 5'd1) : ({1'b0, a} + {1'b0, b});
        `CHECK($sformatf("%0d %s %0d: s", a, sub ? "-" : "+", b), s, want[3:0])
        `CHECK($sformatf("%0d %s %0d: cout", a, sub ? "-" : "+", b), cout, want[4])
      end
  $finish;
end
~~~
~~~solution
module addsub(input  logic [3:0] a, b,
              input  logic       sub,
              output logic [3:0] s,
              output logic       cout);
  assign {cout, s} = a + (b ^ {4{sub}}) + sub;
endmodule
~~~
```

## Step 2: The ALU and its flags

**What it's for.** The **ALU** (arithmetic logic unit) is the processor's calculator. It works out all its operations at once (add, subtract, AND, OR, ...), and a mux picks the one you want. A control input called **ALUControl** drives that mux.

**Flags.** Besides the result, the ALU gives four one-bit **flags** that describe it:

- **N** (negative): the result's top bit.
- **Z** (zero): 1 if the result is all zeros.
- **C** (carry): the adder's carry out. After a subtraction, **C = 1 means there was no borrow**, so a ≥ b as unsigned numbers. (A **borrow** is what happens in school subtraction when a column is too small and takes 1 from the next column. If the top column has to borrow, b was bigger than a.)
- **V** (overflow): 1 if signed overflow happened (Crash 1, Step 3).

**Comparing two numbers.** Work out a − b and look at the flags:

- a = b: Z = 1, because the difference is zero.
- a < b as unsigned numbers: C = 0 (there was a borrow).
- a < b as signed numbers: **N XOR V**. Not just N, because if the subtraction overflowed, the sign bit came out flipped.

Example in 4 bits: 3 − 5 = 0011 + 1010 + 1 = 1110, which is −2. N = 1, Z = 0, and there's no carry out, so C = 0 (3 < 5). V = 0, because −2 fits in 4 bits.

**Your turn: a small ALU.** It works out all four answers and picks one with `f`, using a `case` in `always_comb` (Crash 2, Step 5). Then it makes two flags from the result: Z (all zeros) and N (the top bit).

```code
title: From scratch: a 4-bit ALU with two flags
lang: sv
hint: In `always_comb`, `case (f)` with four lines: `2'b00: y = a + b;` `2'b01: y = a - b;` `2'b10: y = a & b;` `2'b11: y = a | b;`. Every case is covered, so no latch.
hint: The flags are plain `assign`s from `y`: `assign z = (y == 4'b0000);` and `assign n = y[3];`.
hint: The module line: `module alu4(input logic [3:0] a, b, input logic [1:0] f, output logic [3:0] y, output logic z, n);`
Write `alu4`. `f` picks the operation: `00` add, `01` subtract, `10` AND, `11` OR. Output `y` is the 4-bit result, `z` is 1 when `y` is 0, and `n` is the top bit of `y`.

~~~starter
// Write the module alu4 here, from scratch.
// Inputs: a, b (4 bits), f (2 bits).  Outputs: y (4 bits), z, n.
~~~
~~~check
logic [3:0] a, b, y; logic [1:0] f; logic z, n; logic [3:0] want;
alu4 dut(.a(a), .b(b), .f(f), .y(y), .z(z), .n(n));
initial begin
  for (int i = 0; i < 16; i += 3)
    for (int j = 0; j < 16; j += 3)
      for (int k = 0; k < 4; k++) begin
        a = i[3:0]; b = j[3:0]; f = k[1:0]; #1
        case (f)
          2'b00: want = a + b;
          2'b01: want = a - b;
          2'b10: want = a & b;
          2'b11: want = a | b;
        endcase
        `CHECK($sformatf("a=%b b=%b f=%b: y", a, b, f), y, want)
        `CHECK($sformatf("a=%b b=%b f=%b: z", a, b, f), z, want == 4'b0000)
        `CHECK($sformatf("a=%b b=%b f=%b: n", a, b, f), n, want[3])
      end
  $finish;
end
~~~
~~~solution
module alu4(input  logic [3:0] a, b,
            input  logic [1:0] f,
            output logic [3:0] y,
            output logic       z, n);
  always_comb
    case (f)
      2'b00: y = a + b;
      2'b01: y = a - b;
      2'b10: y = a & b;
      2'b11: y = a | b;
    endcase
  assign z = (y == 4'b0000);
  assign n = y[3];
endmodule
~~~
```

**SLT** ("set if less than") writes the answer to "is a < b?" into the result as 1 or 0. Programs can read results, but not flags, so this is how they compare.

```quiz
A 4-bit ALU computes −8 − 1 (`1000` − `0001`). The result is `0111`. Is −8 < 1 according to the signed test N XOR V?

- [ ] No: N = 0 because the result is positive, and a positive difference means a ≥ b. :: The difference only looks positive because it overflowed: −9 doesn't fit in 4 bits. That's why the test includes V.
- [ ] No: Z = 0, so the two numbers differ, and since C = 1 the first number is the larger one. :: C answers the *unsigned* question (1000 = 8 ≥ 1). For signed numbers you need N and V.
- [x] Yes: N = 0 but V = 1, since −9 doesn't fit in 4 bits and the sign flipped, so N XOR V = 1.
- [ ] Yes: N = 1, because −8 is negative, and a negative first number is always less than a positive one. :: N is the top bit of the *result* (0111), which is 0. The test needs V to correct it.

> −8 − 1 = −9, below −8, so it overflows and wraps to 0111 (+7). N = 0, V = 1. N XOR V = 1: yes, −8 < 1. Using N alone would get this wrong.
```

## Step 3: Shifters and multipliers

**Shifting** moves all the bits sideways:

- **Shift left** (`<<`): bits move left and 0s come in on the right. Shifting left by n multiplies by 2^n, if the answer fits. Example: `0011` (3) << 1 = `0110` (6).
- **Logical shift right** (`>>`): 0s come in on the left. This divides an *unsigned* number by 2^n.
- **Arithmetic shift right** (`>>>` on a signed value): copies the sign bit into the gap, so it divides a *signed* number by 2^n, rounding down. Example: `1100` (−4) >>> 1 = `1110` (−2).

A shift by a fixed amount needs no gates at all, just wires moved over. A shift by a variable amount uses layers of muxes. Each layer either shifts by one power of two or doesn't, so N-bit numbers need log2(N) layers.

**Your turn: shifts in code.** One catch: SystemVerilog treats a plain `logic` bus as unsigned, so `>>>` on it fills with 0s like `>>`. To copy the sign bit, first say the number is signed: `$signed(a) >>> 1`.

```code
title: Three shifts
lang: sv
hint: Press Check. Two outputs are still just `a`.
hint: Logical right shift by 1 is `a >> 1`. Arithmetic right shift needs `$signed(a)` first.
hint: `assign srl1 = a >> 1;` and `assign sra1 = $signed(a) >>> 1;`
`sll2` (shift left by 2) is done. Finish `srl1` (logical shift right by 1) and `sra1` (arithmetic shift right by 1). Example: a = `1001_0110` gives sll2 = `0101_1000`, srl1 = `0100_1011`, sra1 = `1100_1011`.

~~~starter
module shifts(input  logic [7:0] a,
              output logic [7:0] sll2, srl1, sra1);
  assign sll2 = a << 2;     // done
  assign srl1 = a;          // logical shift right by 1
  assign sra1 = a;          // arithmetic shift right by 1 (copy the sign bit)
endmodule
~~~
~~~check
logic [7:0] a, sll2, srl1, sra1;
shifts dut(.a(a), .sll2(sll2), .srl1(srl1), .sra1(sra1));
initial begin
  a = 8'b1001_0110; #1
  `CHECK("1001_0110 << 2", sll2, 8'b0101_1000)
  `CHECK("1001_0110 >> 1 (0 comes in)", srl1, 8'b0100_1011)
  `CHECK("1001_0110 >>> 1 (the sign bit 1 is copied)", sra1, 8'b1100_1011)
  a = 8'b0110_0001; #1
  `CHECK("0110_0001 >> 1", srl1, 8'b0011_0000)
  `CHECK("0110_0001 >>> 1 (the sign bit 0 is copied)", sra1, 8'b0011_0000)
  $finish;
end
~~~
~~~solution
module shifts(input  logic [7:0] a,
              output logic [7:0] sll2, srl1, sra1);
  assign sll2 = a << 2;
  assign srl1 = a >> 1;
  assign sra1 = $signed(a) >>> 1;
endmodule
~~~
```

**Multiplying** works like long multiplication on paper. For each 1 bit of b, take a copy of a shifted left to that bit's position, and add up all the copies. Multiplying two N-bit numbers can give a 2N-bit answer. Each bit of each copy is one AND gate (a bit of a AND a bit of b).

```quiz
Skill drill. In 8-bit two's complement, what is `1111 0000` arithmetic-shifted right by 2? Type the 8 bits.

= 11111100
hint: Arithmetic right shift copies the sign bit (here 1) into the new bits on the left.

> 1111 0000 is −16. Shift right 2 places and fill with the sign bit: 1111 1100 = −4. That's −16 ÷ 4.
```

## Step 4: Fixed point and floating point

**Fixed point.** To store fractions, we *agree* where the binary point sits. The hardware just stores and adds plain integers. In U4.4 (unsigned, 4 bits before the point and 4 after), `0110.1000` is 6.5. The columns after the point are worth 1/2, 1/4, 1/8 and 1/16. Adding fixed-point numbers is plain integer addition.

**Floating point** is scientific notation in binary: ± 1.something × 2^exponent. It can hold huge and tiny numbers in the same 32 bits. The IEEE 754 format splits the bits into three fields:

```figure
fields
A 32-bit float
31 sign, 30:23 exponent (E + 127), 22:0 fraction (the bits after "1.")
```

- **sign:** 0 for positive, 1 for negative.
- **exponent:** the power of two E, stored with 127 added, so negative powers fit too.
- **fraction:** the bits after the point. The leading "1." is not stored, since it's always there.

Example: encode −6.5.

1. 6.5 in binary is 110.1.
2. Move the point to just after the first 1: 1.101 × 2^2.
3. Sign = 1. Exponent field = 2 + 127 = 129 = `1000 0001`. Fraction = `101`, followed by twenty 0s.
4. All together: **0xC0D00000**.

```figure
fields
−6.5 as a float
31 sign, 30:23 exponent, 22:0 fraction
value 0xC0D00000
```

- Special codes: an exponent of all 0s with a fraction of 0 means zero. An exponent of all 1s means infinity (fraction 0) or **NaN**, "not a number" (fraction not 0).
- A float keeps only 24 significant bits (the hidden 1 plus 23), so adding a tiny number to a huge one can change nothing at all.
- To add two floats: line up the exponents by shifting the smaller number right, add, then shift back to the 1.something form.

```quiz
Skill drill. A float has sign 0, exponent field `1000 0000` (128), and fraction `0100...0`. What number is it? Type it in decimal.

= 2.5
hint: Exponent = 128 − 127 = 1. The value is 1.fraction × 2^1, with the fraction bits after the point.

> Exponent 128 − 127 = 1. The fraction bits are 01, so with the hidden 1 in front the number is 1.01 (binary) = 1.25. Value = 1.25 × 2 = 2.5. Sign 0 means positive.
```

## Step 5: Counters

- A **counter** is a register plus an adder: `q <= q + 1;` at every edge. After its biggest value it wraps around to 0.
- With a **load**: `if (reset) q <= 0; else if (load) q <= d; else q <= q + 1;`.

**Your turn: a counter with load.** This is the `if` line above, inside a module.

```code
title: From scratch: a 4-bit counter with reset and load
lang: sv
hint: The module line: `module count4(input logic clk, reset, load, input logic [3:0] d, output logic [3:0] q);`
hint: In `always_ff @(posedge clk)`: `if (reset) q <= 4'd0; else if (load) q <= d; else q <= q + 1;`
hint: You don't need to do anything special for the wrap: 15 + 1 doesn't fit in 4 bits, so it becomes 0 by itself.
Write `count4`. At each rising edge: reset gives 0, otherwise load copies `d`, otherwise `q` goes up by 1. After 15 it wraps to 0.

~~~starter
// Write the module count4 here, from scratch.
// Inputs: clk, reset, load, d (4 bits).  Output: q (4 bits).
~~~
~~~check
logic clk = 0, reset, load; logic [3:0] d, q;
count4 dut(.clk(clk), .reset(reset), .load(load), .d(d), .q(q));
always #5 clk = ~clk;
initial begin
  reset = 1; load = 0; d = 4'd13;
  @(posedge clk); #1 `CHECK("reset", q, 4'd0)
  reset = 0;
  @(posedge clk); #1 `CHECK("count to 1", q, 4'd1)
  @(posedge clk); #1 `CHECK("count to 2", q, 4'd2)
  load = 1;
  @(posedge clk); #1 `CHECK("load 13", q, 4'd13)
  load = 0;
  @(posedge clk); #1 `CHECK("14", q, 4'd14)
  @(posedge clk); #1 `CHECK("15", q, 4'd15)
  @(posedge clk); #1 `CHECK("wraps to 0", q, 4'd0)
  $finish;
end
~~~
~~~solution
module count4(input  logic       clk, reset, load,
              input  logic [3:0] d,
              output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset)     q <= 4'd0;
    else if (load) q <= d;
    else           q <= q + 1;
endmodule
~~~
```

**Slowing things down.** Bit k of a counter flips every 2^k clock cycles, so the high bits change slowly. The top bit of a 24-bit counter on a 50 MHz clock flips about 3 times a second (50,000,000 / 2^24 ≈ 3), slow enough to watch an LED blink.

But never use a counter bit as the clock of another register. To make something happen slowly, keep the one clock, and make a `tick` signal that is 1 for one cycle every M cycles. Use it as an enable: `if (tick) ...`.

```quiz
A student wants an LED register to update about 3 times a second, so they write `always_ff @(posedge q[23])`, where `q` is a counter on the 50 MHz clock. Why is this a bad idea?

- [ ] `q[23]` changes too often, about 3 million times a second, so the register would update far too fast. :: Bit 23 changes about 3 times a second (50,000,000 / 2^24). The speed is right; the method is wrong.
- [x] `q[23]` changes a little after the real clock edge, so this register is out of step with the rest.
- [ ] A clock input must be an input port of the module, so a signal from inside the design can't be used there. :: The tools would accept it. It's a timing problem, not a syntax rule.
- [ ] Counter bits glitch while they count, so `q[23]` would make a burst of edges every time it changes. :: Each counter bit comes straight from a flip-flop, so it changes cleanly once. The problem is *when* it changes.

> A clock made from logic arrives a little after the real edge (skew), and the timing tools can't check paths between the two clock domains. Keep one clock everywhere and use a one-cycle `tick` as an enable instead.
```

**Your turn: a tick.** A counter that goes 0, 1, 2, 3, 4, then back to 0, with `tick` = 1 while it's at 4. That gives one tick every 5 cycles. On the board you'd count to 5 million or so instead of 5.

```code
title: From scratch: a tick every 5 cycles
lang: sv
hint: Inside, a 3-bit counter: `logic [2:0] c;`. Counting to 4 needs 3 bits.
hint: At each edge: if `reset`, or `c` is already 4, then `c <= 0`; otherwise `c <= c + 1`. The output: `assign tick = (c == 3'd4);`
hint: `module tick5(input logic clk, reset, output logic tick); logic [2:0] c; always_ff @(posedge clk) if (reset || c == 3'd4) c <= 3'd0; else c <= c + 1; assign tick = (c == 3'd4); endmodule`
Write `tick5` with inputs `clk` and `reset`, and output `tick`. After a reset, `tick` must be 1 for exactly one cycle out of every 5.

~~~starter
// Write the module tick5 here, from scratch.
// Inputs: clk, reset.  Output: tick.
~~~
~~~check
logic clk = 0, reset, tick; int n, last, gap_ok;
tick5 dut(.clk(clk), .reset(reset), .tick(tick));
always #5 clk = ~clk;
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  n = 0; last = -1; gap_ok = 1;
  for (int i = 0; i < 25; i++) begin
    @(posedge clk); #1
    if (tick === 1'b1) begin
      if (last >= 0 && i - last != 5) gap_ok = 0;
      last = i; n++;
    end
  end
  `CHECK("ticks in 25 cycles", n, 5)
  `CHECK_TRUE("ticks are exactly 5 cycles apart", gap_ok, "two ticks were not 5 cycles apart")
  $finish;
end
~~~
~~~solution
module tick5(input  logic clk, reset,
             output logic tick);
  logic [2:0] c;
  always_ff @(posedge clk)
    if (reset || c == 3'd4) c <= 3'd0;
    else                    c <= c + 1;
  assign tick = (c == 3'd4);
endmodule
~~~
```

## Step 6: Memories

**What a memory is.** A memory is a grid of storage cells. Each row holds one **word**, and each column is one bit of the word. With 2^N rows, an N-bit **address** says which row you want.

A memory you can both read and write, any word in any order, is a **RAM** (random-access memory). One that is filled once and then only read is a **ROM** (read-only memory).

How a read works: the address goes into a decoder (Crash 2, Step 4), which turns on exactly one row's **wordline**. The cells of that row then drive their values onto the column wires, called **bitlines**, which are the data output. Click the address bits:

```figure
memarr
A memory with 4 rows of 3 bits. Click the address bits.
```

**Your turn: a small RAM.** The memory and the read are done. Add the write: at a rising edge, if `we` (write enable) is 1, store `wd` in word number `a`.

```code
title: An 8 × 4 RAM: add the write
lang: sv
hint: Press Check. Nothing is ever stored, so every read gives x.
hint: The write is clocked: an `always_ff @(posedge clk)` with `if (we)`.
hint: `always_ff @(posedge clk) if (we) mem[a] <= wd;`
`mem` holds 8 words of 4 bits. Reading is a plain `assign`, with no clock. Add the clocked write.

~~~starter
module ram8x4(input  logic       clk, we,
              input  logic [2:0] a,
              input  logic [3:0] wd,
              output logic [3:0] rd);
  logic [3:0] mem [0:7];      // 8 words, 4 bits each

  assign rd = mem[a];         // read: any time, no clock
  // write: at the clock edge, when we = 1
endmodule
~~~
~~~check
logic clk = 0, we; logic [2:0] a; logic [3:0] wd, rd;
ram8x4 dut(.clk(clk), .we(we), .a(a), .wd(wd), .rd(rd));
always #5 clk = ~clk;
initial begin
  we = 1; a = 3'd2; wd = 4'd9;
  @(posedge clk); #1
  a = 3'd5; wd = 4'd4;
  @(posedge clk); #1
  we = 0; a = 3'd2; wd = 4'd1; #1 `CHECK("word 2 holds 9", rd, 4'd9)
  a = 3'd5; #1 `CHECK("word 5 holds 4", rd, 4'd4)
  @(posedge clk); #1 `CHECK("we=0: word 5 still 4", rd, 4'd4)
  we = 1; wd = 4'd7; #2 `CHECK("before the edge, still the old 4", rd, 4'd4)
  @(posedge clk); #1 `CHECK("after the edge, 7", rd, 4'd7)
  $finish;
end
~~~
~~~solution
module ram8x4(input  logic       clk, we,
              input  logic [2:0] a,
              input  logic [3:0] wd,
              output logic [3:0] rd);
  logic [3:0] mem [0:7];

  assign rd = mem[a];
  always_ff @(posedge clk)
    if (we) mem[a] <= wd;
endmodule
~~~
```

**Kinds of memory:**

- **SRAM** stores each bit in a loop of two inverters. It's fast and uses about 6 transistors per bit.
- **DRAM** stores each bit as charge on a tiny capacitor. It's dense and cheap, but the charge leaks away, so it must be refreshed.
- **RAM** can be read and written, and loses its data without power. **ROM** is read-only and keeps its data.

In SystemVerilog, `logic [7:0] mem [0:255];` is 256 words of 8 bits. Read with `assign rd = mem[a];`. Write at the clock edge with `always_ff @(posedge clk) if (we) mem[a] <= wd;`.

**The register file** is the small, fast memory inside a processor that holds its registers. A **port** is one way in or out: its own address wires plus its own data wires. The register file has **two read ports** and **one write port**, so in one cycle it can read two numbers and write one result. That's what an instruction like add needs: two numbers in, one answer out. Register 0 always reads 0. Reads happen at any time, with no clock. The write happens at the clock edge. So if one cycle reads and writes the same register, the read shows the old value until the edge.

**Your turn: a register file from scratch.** It's the RAM again, with two read addresses instead of one, and register 0 always reading 0.

```code
title: From scratch: a 4 × 8 register file
lang: sv
hint: Store the registers as `logic [7:0] r [0:3];` and write with `always_ff @(posedge clk) if (we) r[wa] <= wd;`
hint: Two reads, each with the register-0 rule: `assign rd1 = (ra1 == 2'd0) ? 8'd0 : r[ra1];` and the same for `rd2` with `ra2`.
hint: The module line: `module regfile(input logic clk, we, input logic [1:0] ra1, ra2, wa, input logic [7:0] wd, output logic [7:0] rd1, rd2);`
Write `regfile`: four 8-bit registers. Read ports: `ra1` gives `rd1`, and `ra2` gives `rd2`, at any time. Write port: at a rising edge, if `we` is 1, register `wa` gets `wd`. Register 0 always reads 0, even after a write to it.

~~~starter
// Write the module regfile here, from scratch.
// Inputs: clk, we, ra1, ra2, wa (2 bits each), wd (8 bits).
// Outputs: rd1, rd2 (8 bits each).
~~~
~~~check
logic clk = 0, we; logic [1:0] ra1, ra2, wa; logic [7:0] wd, rd1, rd2;
regfile dut(.clk(clk), .we(we), .ra1(ra1), .ra2(ra2), .wa(wa), .wd(wd), .rd1(rd1), .rd2(rd2));
always #5 clk = ~clk;
initial begin
  we = 1; wa = 2'd1; wd = 8'd5;  @(posedge clk); #1
  wa = 2'd2; wd = 8'd9;          @(posedge clk); #1
  wa = 2'd0; wd = 8'd77;         @(posedge clk); #1
  we = 0; ra1 = 2'd1; ra2 = 2'd2; #1
  `CHECK("rd1 reads register 1", rd1, 8'd5)
  `CHECK("rd2 reads register 2", rd2, 8'd9)
  ra1 = 2'd0; #1 `CHECK("register 0 reads 0 even after a write", rd1, 8'd0)
  ra2 = 2'd0; #1 `CHECK("register 0 reads 0 on port 2 too", rd2, 8'd0)
  we = 1; wa = 2'd1; wd = 8'd200; ra1 = 2'd1; #1
  `CHECK("before the edge: the old value", rd1, 8'd5)
  @(posedge clk); #1 `CHECK("after the edge: the new value", rd1, 8'd200)
  $finish;
end
~~~
~~~solution
module regfile(input  logic       clk, we,
               input  logic [1:0] ra1, ra2, wa,
               input  logic [7:0] wd,
               output logic [7:0] rd1, rd2);
  logic [7:0] r [0:3];

  always_ff @(posedge clk)
    if (we) r[wa] <= wd;

  assign rd1 = (ra1 == 2'd0) ? 8'd0 : r[ra1];
  assign rd2 = (ra2 == 2'd0) ? 8'd0 : r[ra2];
endmodule
~~~
```

**Lookup tables (LUTs).** A memory can compute any function: the inputs are the address, and the stored word is the output. An **FPGA** (field-programmable gate array), like the chip on the DE10-Lite, is a big array of small LUTs (4 inputs, 16 stored bits) plus flip-flops, joined by programmable wiring. That's how your SystemVerilog becomes real hardware on the board.

```quiz
A memory has a 10-bit address and stores 32-bit words. How big is it?

- [ ] 10 × 32 = 320 bits: each address bit selects one row of 32 bits in the array. :: Address bits aren't rows; they're a binary number. 10 bits can name 2^10 different rows.
- [ ] 2^32 words of 10 bits: the data width sets how many words there are and the address sets their size. :: Backwards. The address width sets the number of words (2^10); the data width sets bits per word.
- [x] 2^10 = 1024 words × 32 bits = 32,768 bits: the address picks a word, the width sizes it.
- [ ] 1024 bits: a 10-bit address can reach 1024 locations and each location holds a single bit. :: Each location holds a whole word: 32 bits here.

> Depth = 2^(address bits) = 1024 words. Width = 32 bits. Total = 32,768 bits = 4096 bytes.
```

## Step 7: Test yourself with textbook questions

These come from your textbook (DDCA) unless the label says otherwise. Try each one before you open a hint. If you get most of them, move on to the next Crash lesson.

```quiz
Extra practice: a 4-bit ALU runs ADD with A = 1000, B = 1000. Type the four flags in the order NZCV.

= 0111
hint: 1000 + 1000 = 1 0000. What is Result, and what fell off the top?
hint: Read as signed, −8 + −8 = −16.

> 1000 + 1000 = 10000. Result = 0000, so N = 0 and Z = 1. The carry out is 1, so C = 1. Two negatives gave a non-negative result, so V = 1 (−16 doesn't fit). NZCV = `0111`.
```

```quiz
Extra practice: the same ALU runs SUBTRACT (A − B) with A = 0110, B = 1011. Type the four flags in the order NZCV.

= 1001
hint: The adder computes 0110 + ~1011 + 1, and ~1011 = 0100.
hint: 0110 + 0100 + 1 = 0 1011. For V: different signs, and Sum's sign differs from A's?

> 0110 + 0100 + 1 = 01011: Result = 1011, so N = 1, Z = 0, and the carry out is 0, so C = 0 (unsigned 6 − 11 needs a borrow). A and B have different signs and Sum's sign (1) differs from A's (0), so V = 1: signed, 6 − (−5) = 11 doesn't fit. NZCV = `1001`.
```

From DDCA Exercise 5.10: "Modify the N-bit signed comparator of Figure 5.12 to correctly compute A < B for all N-bit signed inputs A and B."

Figure 5.12 subtracts and takes the sign bit of the difference. It's wrong when the subtraction overflows.

```code
title: From DDCA Exercise 5.10: a signed comparator that is always right
lang: sv
hint: Press Check. The starter is Figure 5.12 itself. It fails on pairs where `a − b` overflows.
hint: One fix: compute the overflow `v` of the subtraction and flip the sign bit with it, as in [Comparing with flags, and SLT](#/m4-alu-4). (Another fix: sign-extend both inputs to N + 1 bits first, so the difference can't overflow.)
hint: `assign v = (a[N-1] ^ b[N-1]) & (d[N-1] ^ a[N-1]);` and `assign lt = d[N-1] ^ v;`
Fix `scomp` so that `lt` is 1 exactly when `a < b` as signed numbers, for every pair, at any width `N`. Don't use `<`. The check places it with `#(4)` and `#(8)` and tries every pair.

~~~starter
module scomp #(parameter N = 8)
  (input logic [N-1:0] a, b, output logic lt);
  logic [N-1:0] d;
  assign d = a - b;
  assign lt = d[N-1];
endmodule
~~~
~~~check
logic [3:0] a4, b4;
logic [7:0] a8, b8;
logic lt4, lt8;
scomp #(4) dut4(.a(a4), .b(b4), .lt(lt4));
scomp #(8) dut8(.a(a8), .b(b8), .lt(lt8));
int errs4 = 0, errs8 = 0;
initial begin
  a4 = 4'b0111; b4 = 4'b1000; #1 `CHECK("#(4): 7 < -8", lt4, 1'b0)
  a4 = 4'b1101; b4 = 4'b0110; #1 `CHECK("#(4): -3 < 6", lt4, 1'b1)
  a8 = 8'd100; b8 = 8'h9C; #1 `CHECK("#(8): 100 < -100", lt8, 1'b0)
  a8 = 8'h80; b8 = 8'd1; #1 `CHECK("#(8): -128 < 1", lt8, 1'b1)
  for (int i = 0; i < 256; i++) begin
    {a4, b4} = i[7:0]; #1
    if (lt4 !== ($signed(a4) < $signed(b4))) errs4 = errs4 + 1;
  end
  for (int i = 0; i < 65536; i++) begin
    {a8, b8} = i[15:0]; #1
    if (lt8 !== ($signed(a8) < $signed(b8))) errs8 = errs8 + 1;
  end
  `CHECK_TRUE("#(4): all 256 pairs", errs4 == 0, "lt is wrong for some 4-bit pair")
  `CHECK_TRUE("#(8): all 65536 pairs", errs8 == 0, "lt is wrong for some 8-bit pair")
  $finish;
end
~~~
~~~solution
module scomp #(parameter N = 8)
  (input logic [N-1:0] a, b, output logic lt);
  logic [N-1:0] d;
  logic v;
  assign d = a - b;
  assign v = (a[N-1] ^ b[N-1]) & (d[N-1] ^ a[N-1]);
  assign lt = d[N-1] ^ v;
endmodule
~~~
```

From DDCA Exercise 5.20: "Build a signed comparison unit that compares two signed numbers A and B. The unit's input is the Flags signal (N, Z, C, V) from the ALU of Figure 5.16, with the ALU performing subtraction: A − B. The unit's outputs are GE, LE, GT, and LT, which indicate that A is greater than or equal to (GE), less than or equal to (LE), greater than (GT), or less than (LT) B. (a) Write minimal equations for GE, LE, GT, and LT in terms of N, Z, C, and V."

```code
title: From DDCA Exercise 5.20: signed comparisons
lang: sv
hint: Press Check. The starter treats N as "less than", which is wrong whenever V = 1.
hint: Signed less-than is `n ^ v`. The other three follow from it and `z`.
hint: `assign lt = n ^ v; assign ge = ~(n ^ v); assign le = z | (n ^ v); assign gt = ~z & ~(n ^ v);`
Write `scmp`: from `flags = {N, Z, C, V}` of A − B, output `ge`, `le`, `gt` and `lt` for signed A and B. The check makes the flags with a real subtraction.

~~~starter
module scmp(input logic [3:0] flags, output logic ge, le, gt, lt);
  logic n, z, c, v;
  assign {n, z, c, v} = flags;
  assign lt = n;
  assign ge = ~n;
  assign le = z | n;
  assign gt = ~z & ~n;
endmodule
~~~
~~~check
logic [3:0] a, b, d, flags;
logic cout, ge, le, gt, lt;
int errs = 0;
assign {cout, d} = {1'b0, a} + {1'b0, ~b} + 5'd1;
assign flags = {d[3], d == 4'b0000, cout, (a[3] ^ b[3]) & (d[3] ^ a[3])};
scmp dut(.flags(flags), .ge(ge), .le(le), .gt(gt), .lt(lt));
initial begin
  a = 4'b0110; b = 4'b1011; #1 `CHECK("6 vs -5 (overflows): {ge, le, gt, lt}", {ge, le, gt, lt}, 4'b1010)
  a = 4'b1001; b = 4'b0100; #1 `CHECK("-7 vs 4 (overflows): {ge, le, gt, lt}", {ge, le, gt, lt}, 4'b0101)
  a = 4'b1110; b = 4'b1110; #1 `CHECK("-2 vs -2: {ge, le, gt, lt}", {ge, le, gt, lt}, 4'b1100)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if ({ge, le, gt, lt} !== {$signed(a) >= $signed(b), $signed(a) <= $signed(b),
                              $signed(a) > $signed(b), $signed(a) < $signed(b)}) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "an output is wrong for some pair")
  $finish;
end
~~~
~~~solution
module scmp(input logic [3:0] flags, output logic ge, le, gt, lt);
  logic n, z, c, v;
  assign {n, z, c, v} = flags;
  assign lt = n ^ v;
  assign ge = ~(n ^ v);
  assign le = z | (n ^ v);
  assign gt = ~z & ~(n ^ v);
endmodule
~~~
```

```quiz
From Lecture 10 (Oct 13): a student asked, "What is SLT good for?" Explain it in your own words first, then pick every point that belongs in a good answer.

- [x] A program doesn't get to read the ALU's flags directly.
- [x] SLT puts the comparison result into an ordinary register, where later instructions can use it.
- [x] Flags in a special register describe only the last instruction, which made running instructions in parallel hard.
- [ ] SLT is faster than a subtraction, because it doesn't use the adder. :: SLT makes the adder subtract (its low bits are `01`) and reads the result's sign.
- [ ] SLT lets the ALU drop its overflow logic. :: The correct SLT needs V: its result is `sum[N-1] ^ V`.

> Model answer: a program needs comparison results to make decisions, but the CPU builds the flags inside its logic without exposing them to the programmer. Older processors kept flags in a special register that programs could read, but those flags only described the last instruction, and that bookkeeping got in the way of running several instructions at once. So designers turned the comparison into an instruction: SLT writes 1 or 0 into a normal register, and the next instructions use it like any other value.
```

```code
title: From DDCA Exercise 5.29: sign extension
lang: sv
hint: Press Check. The starter puts zeros in the top four bits.
hint: The top four bits are all copies of the sign bit, `a[3]`.
hint: `assign y = {{4{a[3]}}, a};`
Copy the sign bit into every new bit on the left, so −8 stays −8. Write `signext4_8`. `y` is the 8-bit sign extension of the 4-bit `a`.

~~~starter
module signext4_8(input logic [3:0] a, output logic [7:0] y);
  assign y = {4'b0000, a};
endmodule
~~~
~~~check
logic [3:0] a;
logic [7:0] y;
signext4_8 dut(.a(a), .y(y));
initial begin
  a = 4'b0111; #1 `CHECK("a=0111 (+7)", y, 8'b0000_0111)
  a = 4'b1000; #1 `CHECK("a=1000 (-8)", y, 8'b1111_1000)
  a = 4'b1111; #1 `CHECK("a=1111 (-1)", y, 8'b1111_1111)
  a = 4'b0000; #1 `CHECK("a=0000", y, 8'b0000_0000)
  $finish;
end
~~~
~~~solution
module signext4_8(input logic [3:0] a, output logic [7:0] y);
  assign y = {{4{a[3]}}, a};
endmodule
~~~
```

```quiz
**From DDCA Exercise 5.38:** "Express the base 10 numbers in Exercise 5.34 in IEEE 754 single-precision floating-point format. Express your answer in hexadecimal." Exercise 5.34's numbers are (a) −30.5, (b) 16.25, (c) −8.078125.

Give part **(a)**, −30.5.

= C1F40000
= 0xC1F40000
hint: 30.5 = 11110.1 in binary = 1.11101 × 2^4.
hint: Sign 1, exponent 4 + 127 = 131 = `10000011`, fraction `11101` then zeros.

> 1.11101 × 2^4 gives `1 10000011 11101000...` = `1100 0001 1111 0100 0000 ...` = 0xC1F40000. The other parts: (b) 16.25 = 1.000001 × 2^4 = 0x41820000, (c) −8.078125 = −1.000000101 × 2^3 = 0xC1014000.
```

```quiz
Extra practice: an 8 x 4 RAM has rising edges at t = 5, 15, 25 and 35. Its inputs change at t = 1, 11, 21 and 31, as drawn:

~~~figure
wave
-
axis 0 5
clk: 0*5 1*5 0*5 1*5 0*5 1*5 0*5 1*5
we: x*1 1*20 0*10 1*9
a: [?]1 [2]10 [5]10 [2]19
wd: [?]1 [9]10 [3]10 [7]10 [12]9
mark 33 t = 33
~~~

The read is `assign rd = RAM[a];`. What does `rd` show at t = 33? Type one decimal number.

= 9
hint: Which edges wrote to address 2? Remember that a write is stored at the rising edge, not when the inputs are set.
hint: The edge at t = 25 has `we = 0`, so it stores nothing. The write of 12 happens at t = 35, after the question.

> Address 2 was written at the edge at t = 5 with 9. The edge at t = 25 had `we = 0`, so the 7 was never stored. The write of 12 comes at t = 35, so at t = 33 the word is still 9. At t = 36 it would show 12.
```

## Recap

- Full adder: sum is the XOR of three bits, cout is 1 when two or more are 1. A ripple-carry adder takes N × t_FA. To subtract, add NOT b with carry in = 1.
- ALU flags N, Z, C, V. After a − b, C = 1 means no borrow, and signed a < b is N XOR V. SLT writes the answer as 1 or 0.
- `<<` multiplies by 2^n. `>>>` on a signed value copies the sign bit. An N × N multiply gives up to 2N bits.
- Float: sign, exponent + 127, 23 fraction bits, with a hidden leading 1. −6.5 is 0xC0D00000.
- Counters: slow things down with a `tick` enable, never a new clock.
- Memory: 2^(address bits) words. Register file: 2 read ports, 1 write port, register 0 is always 0, writes at the edge. FPGAs are LUTs plus flip-flops.
- Next: [Crash 4½: RISC-V assembly from zero](#/m8-crash-asm), then [Crash 5](#/m8-crash-5).
