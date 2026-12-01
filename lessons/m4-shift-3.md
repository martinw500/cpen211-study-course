# Multiplication: shift and add

```video
7Bz9IgFNhDo | 2-Bit Multiplier Using Half Adders · Neso Academy · 10 min
```

By the end of this lesson you can multiply two unsigned binary numbers by forming partial products with AND gates and adding the shifted rows, build small multipliers from AND gates and adders, and say how wide the product is and how fast the cost grows.

## Step 1: Binary long multiplication

Multiply on paper the way you learned in school: take one digit of the bottom number at a time, multiply the whole top number by it, shift the row one place left for each digit, and add the rows. Each row is a **partial product**. In binary a digit is 0 or 1, so each partial product is either the whole top number (digit 1) or all zeros (digit 0). Here is 0101 x 0111 (5 x 7), with the bits of the bottom number `B` taken from the right:

```text
          0101     A = 5   (multiplicand)
        x 0111     B = 7   (multiplier)
        ------
          0101     B0 = 1: A
         0101      B1 = 1: A shifted left 1
        0101       B2 = 1: A shifted left 2
       0000        B3 = 0: zero
     ---------
       0100011     = 35
```

A row for bit `Bj` is `A << j` if `Bj` is 1, else 0. So a multiplication is **shifts and additions**, which you have both. The shifted rows never need any logic: shifting is only wires ([Building a shifter from muxes](#/m4-shift-2)).

A multiplier with a few 1s in it needs few rows. Multiply by 6: `0110` has 1s at bits 1 and 2, so `A x 6 = (A << 1) + (A << 2)`.

```quiz
Multiply 0110 x 0101 (6 x 5) in binary, the long way. Type the 8-bit product.

= 00011110
hint: `B = 0101` has 1s at bits 0 and 2. Those two rows are `A` and `A << 2`.
hint: `0110` + `011000` = `011110`.

> Rows: B0 = 1 gives `0110`, B1 = 0 gives zero, B2 = 1 gives `0110` shifted left 2 = `011000`, B3 = 0 gives zero. Their sum is `011110` = 30. Written in 8 bits: `00011110`.
```

```code
title: Multiply by 6 with two shifts
lang: sv
hint: Press Check. The starter returns `a` unchanged.
hint: 6 = 2 + 4, the 1s in `0110`. `a << 1` is A times 2 and `a << 2` is A times 4.
hint: `assign y = (a << 1) + (a << 2);`
Write `times6`: `y` is the 4-bit `a` times 6, as 8 bits. Use shifts and `+`. (Because `y` is 8 bits, the whole right side is computed in 8 bits, so no bit is lost before the shift.)

~~~starter
module times6(input logic [3:0] a, output logic [7:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [3:0] a;
logic [7:0] y;
times6 dut(.a(a), .y(y));
initial begin
  a = 4'd0;  #1 `CHECK("a=0", y, 8'd0)
  a = 4'd1;  #1 `CHECK("a=1", y, 8'd6)
  a = 4'd11; #1 `CHECK("a=11", y, 8'd66)
  a = 4'd15; #1 `CHECK("a=15", y, 8'd90)
  $finish;
end
~~~
~~~solution
module times6(input logic [3:0] a, output logic [7:0] y);
  assign y = (a << 1) + (a << 2);
endmodule
~~~
```

## Step 2: A partial product bit is an AND gate

When the multiplier is not a fixed constant, each row must switch between "A" and "zero" by itself, depending on a bit of `B`. Look at one bit times one bit:

```text
a  b | a x b
0  0 |   0
0  1 |   0
1  0 |   0
1  1 |   1
```

That is the truth table of AND. So a partial-product bit is `a[i] & b[j]`, and one row is four AND gates sharing a single `b[j]`. The row for bit `B1` is `A3&B1  A2&B1  A1&B1  A0&B1`.

Smallest example: 2 x 2. Four partial-product bits, then add them (a column with two bits needs a half adder, from [Full adders and the ripple-carry adder](#/m4-add-1)):

```text
              a1b0  a0b0         row for B0
        a1b1  a0b1               row for B1, one place left
        ------------------
  p3  p2  p1  p0
```

Column 0 has one bit: `p0 = a0b0`. Column 1 has two bits, `a1b0` and `a0b1`: a half adder gives `p1` and a carry `c`. Column 2 has `a1b1` and `c`: another half adder gives `p2` and the carry out `p3`.

```code
title: A 2x2 multiplier
lang: sv
hint: Press Check. The starter outputs zero.
hint: Four AND gates make the partial products. Half adder 1 adds `a[1]&b[0]` and `a[0]&b[1]`; half adder 2 adds `a[1]&b[1]` and the carry from half adder 1.
hint: `halfadder h1(.a(a[1]&b[0]), .b(a[0]&b[1]), .s(p[1]), .cout(c));` then `halfadder h2(.a(a[1]&b[1]), .b(c), .s(p[2]), .cout(p[3]));` and `assign p[0] = a[0]&b[0];`
Write `mul2`: `p` is the 4-bit product of the 2-bit numbers `a` and `b`. Use AND gates and two `halfadder` instances (already written for you).

~~~starter
module halfadder(input logic a, b, output logic s, cout);
  assign s = a ^ b;
  assign cout = a & b;
endmodule

module mul2(input logic [1:0] a, b, output logic [3:0] p);
  assign p = 4'b0000;
endmodule
~~~
~~~check
logic [1:0] a, b;
logic [3:0] p;
integer i, j;
mul2 dut(.a(a), .b(b), .p(p));
initial begin
  for (i = 0; i < 4; i = i + 1)
    for (j = 0; j < 4; j = j + 1) begin
      a = i; b = j; #1 `CHECK($sformatf("a=%0d b=%0d", i, j), p, i * j)
    end
  $finish;
end
~~~
~~~solution
module halfadder(input logic a, b, output logic s, cout);
  assign s = a ^ b;
  assign cout = a & b;
endmodule

module mul2(input logic [1:0] a, b, output logic [3:0] p);
  logic c;
  assign p[0] = a[0] & b[0];
  halfadder h1(.a(a[1] & b[0]), .b(a[0] & b[1]), .s(p[1]), .cout(c));
  halfadder h2(.a(a[1] & b[1]), .b(c), .s(p[2]), .cout(p[3]));
endmodule
~~~
```

For 4 x 4 the same pattern grows. There are 4 rows of 4 AND gates (the partial products), and the rows are added by 3 rows of 4 adders, each adder a full adder ([Full adders](#/m4-add-1)). This is the **array multiplier** of the textbook, Figure 5.21. Count: 16 AND gates and 3 x 4 = 12 full adders.

```text
row 0:  a3b0 a2b0 a1b0 a0b0
row 1:  a3b1 a2b1 a1b1 a0b1       <- added to row 0 by adder row 1 (4 full adders)
row 2:  a3b2 a2b2 a1b2 a0b2       <- added by adder row 2 (4 full adders)
row 3:  a3b3 a2b3 a1b3 a0b3       <- added by adder row 3 (4 full adders)
```

```quiz
A 32 x 32 array multiplier forms every partial-product bit with its own AND gate. How many AND gates is that? Type a number.

= 1024
hint: A 4 x 4 multiplier has 4 rows of 4 AND gates.
hint: Rows times gates per row: 32 x 32.

> One AND gate for every pair (a[i], b[j]) is 32 x 32 = 1024. An N x N multiplier has N x N AND gates, so doubling N makes the multiplier four times as big.
```

## Step 3: How many bits is the product?

Two 4-bit numbers can give a product bigger than 4 bits: 15 x 15 = 225, and 4 bits stop at 15. The textbook asks how big the product can get:

**From DDCA Question 5.1:** "What is the largest possible result of multiplying two unsigned N-bit numbers?"

The largest N-bit number is 2^N - 1, so the largest product is (2^N - 1)(2^N - 1) = 2^(2N) - 2^(N+1) + 1. That is less than 2^(2N), and 2^(2N) is exactly the number of values that 2N bits can hold. So **2N bits are enough, and fewer are not**: for N = 4, the largest product is 225 = `1110 0001`, which needs 8 bits. If the two numbers have different widths, M bits and N bits, the product needs M + N bits.

The product of 15 x 15 in only 4 bits would be 225 mod 16 = 1, with no warning. This is the same lost-carry problem as in [Adding binary numbers, and overflow](#/m1-num-5), now for `*` ([Transfer characteristics](#/m1-volt-3)).

```code
title: Make the product wide enough
lang: sv
hint: Press Check. The starter's `p` is too narrow, so large products wrap around.
hint: A 6-bit number times a 5-bit number needs 6 + 5 bits.
hint: Change the port to `output logic [10:0] p`.
Fix `mul65`: `a` is 6 bits, `b` is 5 bits, and `p` must hold any product of them.

~~~starter
module mul65(input logic [5:0] a, input logic [4:0] b, output logic [5:0] p);
  assign p = a * b;
endmodule
~~~
~~~check
logic [5:0] a;
logic [4:0] b;
logic [10:0] p;
mul65 dut(.a(a), .b(b), .p(p));
initial begin
  a = 6'd63; b = 5'd31; #1 `CHECK("a=63 b=31", p, 11'd1953)
  a = 6'd10; b = 5'd3;  #1 `CHECK("a=10 b=3", p, 11'd30)
  a = 6'd40; b = 5'd25; #1 `CHECK("a=40 b=25", p, 11'd1000)
  $finish;
end
~~~
~~~solution
module mul65(input logic [5:0] a, input logic [4:0] b, output logic [10:0] p);
  assign p = a * b;
endmodule
~~~
```

```quiz
Two unsigned numbers, one 12 bits wide and one 20 bits wide, are multiplied. How many bits does the product need so that no product can overflow?

- [ ] 20, the width of the wider number. :: 4095 x 1,048,575 is far above 2^20, so the product needs more bits than the wider input.
- [ ] 24, because the narrower number's width is doubled. :: The doubling rule is for two numbers of equal width N. Here the other number is wider.
- [x] 32
- [ ] 240, since 12 x 20 counts all pairs of bits. :: 240 is the number of AND gates. The width is the number of bits in the product, not the number of gates.

> The largest product is less than 2^12 x 2^20 = 2^32, so 32 bits (12 + 20) always hold it. With equal widths N it is 2N bits.
```

## Step 4: Build the array in code

Write the four rows as vectors and add them. Row `j` is `A` (made 8 bits wide) ANDed with `B[j]`, then shifted left `j` places. Replication ([Sign extension and zero extension](#/m1-sign-5)) copies one bit to all 8 places so a single `AND` does the whole row:

```systemverilog
logic [7:0] x;
assign x = {4'b0000, a};                  // A made 8 bits wide
assign row1 = ({8{b[1]}} & x) << 1;       // A if b[1] is 1, else 0; then shifted
```

`{8{b[1]}}` is eight copies of `b[1]`. ANDing it with `x` keeps all of `x` when `b[1]` is 1, and gives all 0s when `b[1]` is 0.

```code
title: One partial-product row
lang: sv
hint: Press Check. The starter returns zero.
hint: Make `a` 8 bits wide, AND with eight copies of `b[2]`, then shift left 2.
hint: `assign row2 = (({8{b[2]}}) & {4'b0000, a}) << 2;`
Write `pprow2`: `row2` is the partial product of `a` for bit `b[2]`, already shifted into place (8 bits).

~~~starter
module pprow2(input logic [3:0] a, b, output logic [7:0] row2);
  assign row2 = 8'd0;
endmodule
~~~
~~~check
logic [3:0] a, b;
logic [7:0] row2;
pprow2 dut(.a(a), .b(b), .row2(row2));
initial begin
  a = 4'b0101; b = 4'b0100; #1 `CHECK("a=0101 b=0100 (b2=1)", row2, 8'b0001_0100)
  a = 4'b0101; b = 4'b1011; #1 `CHECK("a=0101 b=1011 (b2=0)", row2, 8'd0)
  a = 4'b1111; b = 4'b1111; #1 `CHECK("a=1111 b=1111", row2, 8'b0011_1100)
  $finish;
end
~~~
~~~solution
module pprow2(input logic [3:0] a, b, output logic [7:0] row2);
  assign row2 = ({8{b[2]}} & {4'b0000, a}) << 2;
endmodule
~~~
```

Now all four rows, added. This is a multiplier without `*`.

```code
title: A 4x4 multiplier from partial products
lang: sv
hint: Press Check. The starter outputs zero. The check tries every pair of 4-bit numbers.
hint: Rows 0 and 1 are written for you. Write rows 2 and 3 the same way, shifted by 2 and 3. Then add all four.
hint: `assign p = row0 + row1 + row2 + row3;` with `row2 = ({8{b[2]}} & x) << 2` and `row3 = ({8{b[3]}} & x) << 3`.
Write `mul4`: `p` is the 8-bit product of `a` and `b`, made by adding four partial-product rows. Do not use `*`.

~~~starter
module mul4(input logic [3:0] a, b, output logic [7:0] p);
  logic [7:0] x, row0, row1, row2, row3;
  assign x = {4'b0000, a};
  assign row0 = {8{b[0]}} & x;
  assign row1 = ({8{b[1]}} & x) << 1;
  assign p = 8'd0;
endmodule
~~~
~~~check
logic [3:0] a, b;
logic [7:0] p, ref_p;
integer i, j;
mul4 dut(.a(a), .b(b), .p(p));
initial begin
  for (i = 0; i < 16; i = i + 1)
    for (j = 0; j < 16; j = j + 1) begin
      a = i; b = j; ref_p = i * j; #1 `CHECK($sformatf("a=%0d b=%0d", i, j), p, ref_p)
    end
  $finish;
end
~~~
~~~solution
module mul4(input logic [3:0] a, b, output logic [7:0] p);
  logic [7:0] x, row0, row1, row2, row3;
  assign x = {4'b0000, a};
  assign row0 = {8{b[0]}} & x;
  assign row1 = ({8{b[1]}} & x) << 1;
  assign row2 = ({8{b[2]}} & x) << 2;
  assign row3 = ({8{b[3]}} & x) << 3;
  assign p = row0 + row1 + row2 + row3;
endmodule
~~~
```

In real designs you write `p = a * b;` and the tools build an array like this one (or a faster one) for you. You wrote it out so that you know what `*` costs.

```quiz
Use the rows from this step on A = 0011 (3) and B = 1001 (9). Type the 8-bit product.

= 00011011
hint: `B = 1001` has 1s at bits 0 and 3. Row 0 is `A`, row 3 is `A << 3`.
hint: `00000011` + `00011000`.

> Rows 1 and 2 are zero (B1 = B2 = 0). Row 0 is `0000_0011` and row 3 is `0000_0011 << 3 = 0001_1000`. The sum is `0001_1011` = 27 = 3 x 9.
```

## Step 5: What a multiplier costs, and why division is not here

Count the hardware in an N x N array: N x N AND gates for the partial products, and N - 1 rows of N full adders, N x (N - 1) in all. Compare an N-bit adder, with N full adders. The multiplier has about N times as many adders, and a carry that must ripple along each of the N - 1 rows one after another. The instructor said a multiplier is about "n times more complicated than an adder".

```code
title: Count the hardware in a multiplier
lang: sv
hint: Press Check. The starter outputs zero for both.
hint: AND gates: one per pair of bits, N x N. Full adders: N - 1 rows of N.
hint: `assign ands = N * N;` and `assign fas = (N - 1) * N;`
Write `mulcost`: for an N x N array multiplier, `ands` is the number of AND gates and `fas` is the number of full adders (counted like the 4 x 4 example: 16 and 12).

~~~starter
module mulcost #(parameter N = 4)(output int ands, fas);
  assign ands = 0;
  assign fas = 0;
endmodule
~~~
~~~check
int a4, f4, a8, f8, a32, f32;
mulcost #(4)  c4 (.ands(a4),  .fas(f4));
mulcost #(8)  c8 (.ands(a8),  .fas(f8));
mulcost #(32) c32(.ands(a32), .fas(f32));
initial begin
  #1
  `CHECK("N=4: ands", a4, 16)
  `CHECK("N=4: fas", f4, 12)
  `CHECK("N=8: ands", a8, 64)
  `CHECK("N=8: fas", f8, 56)
  `CHECK("N=32: ands", a32, 1024)
  `CHECK("N=32: fas", f32, 992)
  $finish;
end
~~~
~~~solution
module mulcost #(parameter N = 4)(output int ands, fas);
  assign ands = N * N;
  assign fas = (N - 1) * N;
endmodule
~~~
```

**Division.** Division on paper is long division: subtract the divisor from the top of the number, see whether it fit, bring down the next digit, repeat. In hardware that is one subtraction per quotient bit. This course does not build a divider (the instructor said he had "struck dividers off the list"), so there are no questions on it. You only need the idea: it is repeated subtraction, spread over many clock cycles.

```quiz
A CPU can multiply in a few cycles but divide takes dozens. Which reason fits what you have seen?

- [ ] Division needs many more AND gates than multiplication does, so it is far bigger. :: Gate count is not the cause. A divider is mostly subtractors and muxes, not more ANDs.
- [x] Each divide step waits for the step before it.
- [ ] Division works on much larger numbers than multiplication does, so each step takes longer. :: The numbers have the same width. The difference is in how the steps depend on each other.
- [ ] Multiplication uses shifts and division cannot use shifts. :: Both use shifts. A divider shifts the remainder left at every step.

> In a multiplier every partial product depends only on the inputs, so all rows are made at the same time and one pass of adders sums them. In a divider, quotient bit i is decided by the remainder that step i - 1 left behind, so the steps run one after another.
```

## Step 6: Put it together

Long multiplication also works with bigger "digits". Split each 8-bit number into two 4-bit halves, a high half and a low half: `A = {ah, al}`, `B = {bh, bl}`. Then A = ah x 16 + al and B = bh x 16 + bl, and

```text
A x B = (ah x bh) x 256  +  (ah x bl + al x bh) x 16  +  (al x bl)
```

Four 4 x 4 multipliers make the four products. Shifting by 16 or 256 is just shifting by 4 or 8 bits, so the final add is the shifted-row addition again, with 4-bit "digits".

```code
title: An 8x8 multiplier from four 4x4 blocks
lang: sv
hint: Press Check. The starter outputs zero. The check compares with `a * b` on many pairs.
hint: Four `mul4` instances: low x low, low x high, high x low, high x high. Make each term 16 bits wide before you shift it.
hint: `assign p = {8'b0, ll} + ({4'b0, lh, 4'b0}) + ({4'b0, hl, 4'b0}) + {hh, 8'b0};`
Write `mul8`: `p` is the 16-bit product of `a` and `b`, made from four `mul4` instances (written for you) and one sum of shifted terms.

~~~starter
module mul4(input logic [3:0] a, b, output logic [7:0] p);
  assign p = a * b;
endmodule

module mul8(input logic [7:0] a, b, output logic [15:0] p);
  logic [7:0] ll, lh, hl, hh;
  assign p = 16'd0;
endmodule
~~~
~~~check
logic [7:0] a, b;
logic [15:0] p, ref_p;
integer i, j;
mul8 dut(.a(a), .b(b), .p(p));
initial begin
  for (i = 0; i < 256; i = i + 17)
    for (j = 0; j < 256; j = j + 13) begin
      a = i; b = j; ref_p = i * j; #1 `CHECK($sformatf("a=%0d b=%0d", i, j), p, ref_p)
    end
  a = 8'd255; b = 8'd255; #1 `CHECK("a=255 b=255", p, 16'd65025)
  a = 8'd16;  b = 8'd16;  #1 `CHECK("a=16 b=16", p, 16'd256)
  $finish;
end
~~~
~~~solution
module mul4(input logic [3:0] a, b, output logic [7:0] p);
  assign p = a * b;
endmodule

module mul8(input logic [7:0] a, b, output logic [15:0] p);
  logic [7:0] ll, lh, hl, hh;
  mul4 u_ll(.a(a[3:0]), .b(b[3:0]), .p(ll));
  mul4 u_lh(.a(a[3:0]), .b(b[7:4]), .p(lh));
  mul4 u_hl(.a(a[7:4]), .b(b[3:0]), .p(hl));
  mul4 u_hh(.a(a[7:4]), .b(b[7:4]), .p(hh));
  assign p = {8'b0, ll} + {4'b0, lh, 4'b0} + {4'b0, hl, 4'b0} + {hh, 8'b0};
endmodule
~~~
```

```quiz
The `mul8` you just built contains four 4 x 4 multipliers of 16 AND gates each. How many AND gates is that, and how does it compare with an 8 x 8 array multiplier? Type the number of AND gates in the four blocks.

= 64
hint: 4 blocks times 16 AND gates per block.
hint: An 8 x 8 array has 8 x 8 AND gates. Compare the two.

> 4 x 16 = 64 AND gates, the same as 8 x 8 = 64. Every pair of bits (a[i], b[j]) still gets exactly one AND. Splitting the multiplier changes how the rows are added, not how many partial-product bits there are.
```

## Recap

- Binary long multiplication: each bit of B gives a row that is A (if the bit is 1) or zero, shifted left by the bit's position. Add the rows.
- A partial-product bit is an AND gate, `a[i] & b[j]`. An N x N array has N x N ANDs and about N x (N - 1) full adders.
- The product of two N-bit unsigned numbers needs 2N bits (M + N for different widths). The largest is (2^N - 1)^2, below 2^(2N).
- You can write `p = a * b` and the tools build the array. You built one with shifts and adds to know what it costs.
- Division is repeated subtraction over many cycles, and each step waits for the one before. This course does not build it.
