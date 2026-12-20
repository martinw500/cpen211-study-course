# Crash 4: The parts of a computer from zero

```video
1I5ZMmrOfnA | How Computers Calculate - the ALU: Crash Course Computer Science #5 · CrashCourse · 11 min
nm_laES9rKk | Binary Arithmetic Shifts · MrBrownCS · 3 min
bbkcEiUjehk | How Floating-Point Numbers Are Represented · Spanning Tree · 10 min
H85sfjE2stU | DDCA Ch5 - Part 16: SystemVerilog Memories · Sarah Harris · 7 min
```

This lesson covers Module 4, assuming you know none of it: the circuits a processor is built from. That means adders, subtraction, the ALU and its flags, shifters and multipliers, fixed and floating point numbers, counters, and memories (RAM, ROM and register files).

## Step 1: Adders

Adding binary by hand, each column adds up to three bits: a, b, and the carry coming in from the right. It produces a sum bit and a carry out to the left.

**Full adder** (one column):

- sum = a XOR b XOR cin (1 when an odd number of the three are 1)
- cout = majority(a, b, cin) = ab + a·cin + b·cin (1 when two or more are 1)

Worked column: a = 1, b = 1, cin = 1 → three 1s → sum = 1, cout = 1 (1 + 1 + 1 = 3 = binary 11).

**Ripple-carry adder:** N full adders in a row, each cout wired to the next column's cin.

```figure
ripple
Click any bit. It starts at 7 + 1, where the carry goes through three columns.
```

- It's slow for wide numbers: the top column can't finish until the carry has rippled through every column. Delay = N × t_FA. 32 bits × 300 ps = 9.6 ns.
- Faster designs (carry-lookahead, carry-select) spend more gates to avoid the wait.
- In SystemVerilog: `assign {cout, s} = a + b + cin;`.

**Subtraction:** a − b = a + (NOT b) + 1. Put an XOR on each b input (XOR with 1 flips a bit), and feed the same `sub` signal into cin for the +1. One adder now adds (sub = 0) or subtracts (sub = 1).

## Step 2: The ALU and its flags

The **ALU** (arithmetic logic unit) is the calculator of a processor. It computes all its operations at once (add, subtract, AND, OR, ...) and a mux picks one, chosen by the **ALUControl** signal.

Besides the result it outputs four **flags**, one bit each:

- **N** (negative): the result's top bit.
- **Z** (zero): 1 if the result is all zeros.
- **C** (carry): the adder's carry out. After a subtraction, **C = 1 means no borrow** (a ≥ b as unsigned numbers).
- **V** (overflow): signed overflow happened.

**Comparing with flags.** To compare a and b, compute a − b and look at the flags:

- a == b: Z = 1.
- a < b, unsigned: C = 0 (there was a borrow).
- a < b, signed: **N XOR V**. Not just N: if the subtraction overflowed, the sign bit came out flipped.

**SLT** ("set if less than") puts the answer to "a < b?" into the result as 1 or 0, because programs can read results but not flags.

Worked example in 4 bits: 3 − 5. 0011 + 1010 + 1 = 1110. Result −2: N = 1, Z = 0, no carry out so C = 0 (borrow, 3 < 5), V = 0 (−2 fits).

```quiz
A 4-bit ALU computes −8 − 1 (`1000` − `0001`). The result is `0111`. Is −8 < 1 according to the signed test N XOR V?

- [ ] No: N = 0 because the result is positive, and a positive difference means a ≥ b. :: The difference only looks positive because it overflowed: −9 doesn't fit in 4 bits. That's why the test includes V.
- [ ] No: Z = 0, so the two numbers differ, and since C = 1 the first number is the larger one. :: C answers the *unsigned* question (1000 = 8 ≥ 1). For signed numbers you need N and V.
- [x] Yes: N = 0 but V = 1 (−9 doesn't fit, so the sign flipped), and N XOR V = 1.
- [ ] Yes: N = 1, because −8 is negative, and a negative first number is always less than a positive one. :: N is the top bit of the *result* (0111), which is 0. The test needs V to correct it.

> −8 − 1 = −9, below −8, so it overflows and wraps to 0111 (+7). N = 0, V = 1. N XOR V = 1: yes, −8 < 1. Using N alone would get this wrong.
```

## Step 3: Shifters and multipliers

- **Logical shift left** (`<<`): bits move left, 0s come in on the right. Shifting left by n multiplies by 2^n (if it fits).
- **Logical shift right** (`>>`): 0s come in on the left. Divides an *unsigned* number by 2^n.
- **Arithmetic shift right** (`>>>` on a signed value): copies the sign bit into the gap, so it divides a *signed* number by 2^n (rounding down). `1100` (−4) >>> 1 = `1110` (−2).
- A shift by a fixed amount is just wiring. A shift by a variable amount uses layers of muxes: stage k shifts by 2^k or not, so log2(N) stages.
- **Multiplying** is shift-and-add, like long multiplication: for each 1 bit of b, add a copy of a shifted left by that bit's position. Multiplying two N-bit numbers gives up to a 2N-bit result. Each partial-product bit is an AND gate.

```quiz
Skill drill. In 8-bit two's complement, what is `1111 0000` arithmetic-shifted right by 2? Type the 8 bits.

= 11111100
hint: Arithmetic right shift copies the sign bit (here 1) into the new bits on the left.

> 1111 0000 is −16. Shift right 2 places and fill with the sign bit: 1111 1100 = −4. That's −16 ÷ 4.
```

## Step 4: Fixed point and floating point

**Fixed point:** we *agree* that the binary point sits at a certain place; the hardware just stores an integer. In U4.4 (unsigned, 4 integer bits, 4 fraction bits), `0110.1000` = 6.5. The fraction columns are worth 1/2, 1/4, 1/8, 1/16. Adding fixed-point numbers is plain integer addition.

**Floating point** is binary scientific notation: ± 1.fraction × 2^exponent. The 32-bit IEEE 754 format:

```text
 bit 31     bits 30–23         bits 22–0
 sign (1)   exponent (8)       fraction (23)
            stored as E + 127  the bits after "1."; the leading 1 is not stored
```

Worked example: encode −6.5.

1. 6.5 in binary = 110.1
2. Move the point after the first 1: 1.101 × 2^2
3. Sign = 1. Exponent field = 2 + 127 = 129 = `1000 0001`. Fraction = `101` then twenty 0s.
4. Bits: `1 10000001 10100000000000000000000` = **0xC0D00000**.

- Special codes: exponent all 0s with fraction 0 = zero. Exponent all 1s = infinity (fraction 0) or **NaN** ("not a number", fraction ≠ 0).
- A float keeps only 24 significant bits (the hidden 1 + 23), so adding a tiny number to a huge one can do nothing at all.
- To add floats: line up the exponents (shift the smaller number right), add, then normalize back to 1.xxx.

```quiz
Skill drill. A float has sign 0, exponent field `1000 0000` (128), and fraction `0100...0`. What number is it? Type it in decimal.

= 2.5
hint: Exponent = 128 − 127 = 1. The value is 1.fraction × 2^1, with the fraction bits after the point.

> Exponent 128 − 127 = 1. Mantissa = 1.01 (binary) = 1.25. Value = 1.25 × 2 = 2.5. Sign 0 means positive.
```

## Step 5: Counters

- A **counter** is a register plus an adder: `q <= q + 1;` every edge. It wraps to 0 after its maximum.
- With a **load**: `if (reset) q <= 0; else if (load) q <= d; else q <= q + 1;`.
- **Clock divider:** bit k of a counter flips every 2^k cycles. The top bit of a 24-bit counter on a 50 MHz clock flips about 3 times per second (50,000,000 / 2^24 ≈ 3 Hz). Good for blinking an LED you look at.
- But never use a counter bit as another register's clock. To make something happen slowly, keep one clock and generate a one-cycle `tick` pulse every M cycles, used as an enable: `if (tick) ...`.

## Step 6: Memories

A **memory array** is a grid of storage cells: 2^N rows (each row is one **word**) and M columns (bits per word).

- An **address** goes into a decoder, which turns on one row's **wordline**; that row's cells then drive the **bitlines**, which are the data output.
- **SRAM** stores each bit in a loop of two inverters (fast, ~6 transistors per bit). **DRAM** stores each bit as charge on a tiny capacitor (dense and cheap, but leaks, so it must be refreshed).
- **RAM** is read/write and loses data without power. **ROM** is read-only and keeps it.
- In SystemVerilog: `logic [7:0] mem [0:255];` is 256 words of 8 bits. Read: `assign rd = mem[a];`. Write at the clock edge: `always_ff @(posedge clk) if (we) mem[a] <= wd;`.

**Register file:** the small, fast memory inside a processor that holds its registers. It has **two read ports** and **one write port**, so in one cycle it can read two operands and write one result. Register 0 always reads 0. Reads happen at any time (combinational); the write happens at the clock edge. If one cycle reads and writes the same register, the read shows the old value until the edge.

**Lookup table (LUT):** any memory can compute any function: the inputs are the address and the stored word is the output. An FPGA (like the DE10-Lite's chip) is a big array of small LUTs (4 inputs → 16 stored bits) plus flip-flops, connected by programmable wiring. That's how your SystemVerilog becomes real hardware on the board.

```quiz
A memory has a 10-bit address and stores 32-bit words. How big is it?

- [ ] 10 × 32 = 320 bits, because each address bit selects one row of 32 bits in the array. :: Address bits aren't rows; they're a binary number. 10 bits can name 2^10 different rows.
- [ ] 2^32 words of 10 bits, because the data width sets how many words there are and the address sets their size. :: Backwards. The address width sets the number of words (2^10); the data width sets bits per word.
- [x] 2^10 = 1024 words × 32 bits = 32,768 bits (4 KiB).
- [ ] 1024 bits, because a 10-bit address can reach 1024 locations and each location holds a single bit. :: Each location holds a whole word: 32 bits here.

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
Extra practice: an 8 x 4 RAM has rising edges at t = 5, 15, 25 and 35. Its inputs are set as follows, and they stay at those values until the next row:

~~~text
t = 1:   we = 1, a = 2, wd = 9
t = 11:  we = 1, a = 5, wd = 3
t = 21:  we = 0, a = 2, wd = 7
t = 31:  we = 1, a = 2, wd = 12
~~~

The read is `assign rd = RAM[a];`. What does `rd` show at t = 33? Type one decimal number.

= 9
hint: Which edges wrote to address 2? Remember that a write is stored at the rising edge, not when the inputs are set.
hint: The edge at t = 25 has `we = 0`, so it stores nothing. The write of 12 happens at t = 35, after the question.

> Address 2 was written at the edge at t = 5 with 9. The edge at t = 25 had `we = 0`, so the 7 was never stored. The write of 12 comes at t = 35, so at t = 33 the word is still 9. At t = 36 it would show 12.
```

## Recap

- Full adder: sum = XOR of three bits, cout = majority. Ripple-carry delay = N × t_FA. Subtract = add NOT b, with cin = 1.
- ALU flags N, Z, C, V. After a − b: C = 1 means no borrow; signed a < b is N XOR V. SLT writes the answer as 1 or 0.
- `<<` multiplies by 2^n; `>>>` on signed copies the sign bit. N×N multiply → 2N bits.
- Float: sign | exponent + 127 | 23 fraction bits, hidden leading 1. −6.5 = 0xC0D00000.
- Counters: slow things down with a `tick` enable, not a new clock.
- Memory: 2^(address bits) words. Register file: 2 read ports, 1 write port, x0 = 0, writes at the edge. FPGAs are LUTs + flip-flops.
- Next: [Crash 5: RISC-V assembly](#/m8-crash-5).
