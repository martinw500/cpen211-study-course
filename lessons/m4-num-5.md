# Adding two floating-point numbers

```video
mKJiD2ZAlwM | HOW TO: Adding IEEE-754 Floating Point Numbers · Steven · 5 min
```

By the end of this lesson you can add two positive floats by hand with the slides' eight steps, explain why the *smaller* number is the one that gets shifted, and build a simple float adder in SystemVerilog.

## Step 1: The eight steps, and the hidden 1

Two floats can't go straight into an integer adder. Their points are in different places, the same problem as adding a U4.4 to a U6.2 in [Fixed-point arithmetic and saturation](#/m4-num-2). In decimal you would never add 2.73 × 10² and 1.02 × 10⁰ digit by digit. You first rewrite one so the exponents match.

The slides list eight steps for positive floats:

```text
1. Extract the exponent and fraction bits
2. Prepend the leading 1 to form the mantissa
3. Compare the exponents
4. Shift the smaller mantissa right if necessary
5. Add the mantissas
6. Normalize the mantissa and adjust the exponent if necessary
7. Round the result
8. Assemble the exponent and fraction back into a float
```

In Lecture 11 the instructor said it is "pretty involved but it's all mechanical". The slide example is `0x3FC00000` + `0x40500000`. Steps 1 and 2:

```text
0x3FC00000 = 0 01111111 10000000000000000000000   S=0, E=127, F=.1
0x40500000 = 0 10000000 10100000000000000000000   S=0, E=128, F=.101
mantissas (put the hidden 1 back):  N1 = 1.1   N2 = 1.101
```

Step 2 matters. The fraction field leaves out the leading 1 ([Floating point: sign, exponent, fraction](#/m4-num-3)), but the adder must add the whole number, 1.1 and not .1. In hardware the mantissa is 24 bits: a 1, then the 23 fraction bits.

```quiz
What is the mantissa of the float `0x40A00000`? Type it in binary, like `1.xxx`, without trailing zeros.

= 1.01
hint: `0x40A00000` = `0100 0000 1010 0000 ...`. Skip the sign bit and the 8 exponent bits.
hint: The fraction field is `0100...`. Put the hidden 1 in front.

> The bits are `0 10000001 0100...`, so the fraction field is `01` and the exponent is 129 (E = 2). The mantissa is 1.01, and the number is 1.01 × 2^2 = 5.
```

```code
title: Extract the exponent and mantissa
lang: sv
hint: Press Check. The starter forgets the hidden 1.
hint: The mantissa is 24 bits: a 1 on top, then the 23 fraction bits.
hint: `assign m = {1'b1, x[22:0]};`
Write `fp_mant`: for a positive normal float `x`, output its stored exponent `e` and its 24-bit mantissa `m` (the hidden 1, then the fraction).

~~~starter
module fp_mant(input logic [31:0] x, output logic [7:0] e, output logic [23:0] m);
  assign e = x[30:23];
  assign m = {1'b0, x[22:0]};
endmodule
~~~
~~~check
logic [31:0] x;
logic [7:0] e;
logic [23:0] m;
fp_mant dut(.x(x), .e(e), .m(m));
initial begin
  x = 32'h3FC00000; #1
  `CHECK("x=0x3FC00000 (1.5): e", e, 8'd127)
  `CHECK("x=0x3FC00000 (1.5): m = 1.1", m, 24'hC00000)
  x = 32'h40500000; #1
  `CHECK("x=0x40500000 (3.25): e", e, 8'd128)
  `CHECK("x=0x40500000 (3.25): m = 1.101", m, 24'hD00000)
  x = 32'h3F800000; #1 `CHECK("x=0x3F800000 (1.0): m = 1.0", m, 24'h800000)
  $finish;
end
~~~
~~~solution
module fp_mant(input logic [31:0] x, output logic [7:0] e, output logic [23:0] m);
  assign e = x[30:23];
  assign m = {1'b1, x[22:0]};
endmodule
~~~
```

## Step 2: Line up the points

Steps 3 and 4 make the exponents equal. N1 = 1.1 × 2^0 (E = 127) and N2 = 1.101 × 2^1 (E = 128). The exponents differ by 127 − 128 = −1, so N1 is the smaller one. Shift N1's mantissa right by 1 and give it N2's exponent:

```text
N1 = 1.1  × 2^0  =  0.11 × 2^1      (shifted right by 1)
N2 = 1.101 × 2^1
```

Both now have exponent 1, so their points line up, and the mantissas can be added like fixed-point numbers.

Why shift the smaller one *right*, and not the bigger one *left*? The mantissa register is 24 bits wide. Shifting right pushes bits off the bottom, the least significant end. Shifting left would push the bigger number's *top* bits off, its most important bits. Shifting the smaller number loses only the bits that matter least.

```quiz
**From DDCA Exercise 5.41:** "When adding two floating-point numbers, the number with the smaller exponent is shifted. Why is this? Explain in words and give an example to justify your explanation."

Pick the best explanation. (Then compare your own words with the model answer below.)

- [ ] Shifting right is faster in hardware than shifting left. :: Both shifts are the same mux network. The reason is which bits fall off.
- [ ] The larger number cannot be shifted because its exponent is fixed. :: Either exponent could be changed. Shifting the larger one left just throws away its top bits.
- [x] Bits that fall off then come from the least significant end.
- [ ] Shifting the smaller one makes the sum's exponent smaller, so it fits. :: The sum takes the *larger* exponent. Fitting the exponent is not the issue.

> Model answer: the mantissa has a fixed width (24 bits), so a shift always pushes some bits out. Shifting the smaller number right pushes out its lowest bits, the least significant part of the sum. Example (from the official solution): 1.0 × 2^0 + 1.0 × 2^−27. Shift the second right by 27: its 1 falls off the 24-bit mantissa, and the sum is 1.0 × 2^0, off by only 2^−27. Shifting the first number left by 27 instead would push its leading 1 off the top, and the sum would be completely wrong.
```

In hardware: compare the two exponents, keep the bigger one, and shift the other mantissa right by the difference. An `if` in `always_comb` ([always_comb and if](#/m2-proc-1)) picks which one. If the difference is 24 or more, the shift makes the smaller mantissa all 0s: it vanishes.

```code
title: Align the mantissas
lang: sv
hint: Press Check. The starter always shifts `b`, even when `b` is the bigger number.
hint: If `ea >= eb`, keep `ea` and shift `b`'s mantissa right by `ea - eb`. Otherwise keep `eb` and shift `a`'s mantissa.
hint: In the `else` branch: `e = eb; ma = ({1'b1, a[22:0]}) >> (eb - ea); mb = {1'b1, b[22:0]};`
Write `fp_align`: for two positive normal floats, output the larger exponent `e`, and both 24-bit mantissas `ma` and `mb` lined up to it (the one with the smaller exponent shifted right by the difference).

~~~starter
module fp_align(input logic [31:0] a, b,
                output logic [7:0] e, output logic [23:0] ma, mb);
  logic [7:0] ea, eb;
  assign ea = a[30:23];
  assign eb = b[30:23];
  always_comb begin
    e  = ea;
    ma = {1'b1, a[22:0]};
    mb = {1'b1, b[22:0]} >> (ea - eb);
  end
endmodule
~~~
~~~check
logic [31:0] a, b;
logic [7:0] e;
logic [23:0] ma, mb;
fp_align dut(.a(a), .b(b), .e(e), .ma(ma), .mb(mb));
initial begin
  a = 32'h3FC00000; b = 32'h40500000; #1
  `CHECK("a=1.5 b=3.25: e", e, 8'd128)
  `CHECK("a=1.5 b=3.25: ma = 0.11", ma, 24'h600000)
  `CHECK("a=1.5 b=3.25: mb = 1.101", mb, 24'hD00000)
  a = 32'h40E00000; b = 32'h40400000; #1
  `CHECK("a=7.0 b=3.0: e", e, 8'd129)
  `CHECK("a=7.0 b=3.0: ma = 1.11", ma, 24'hE00000)
  `CHECK("a=7.0 b=3.0: mb = 0.11", mb, 24'h600000)
  a = 32'h3F400000; b = 32'h40000000; #1
  `CHECK("a=0.75 b=2.0: ma = 0.011 (shifted by 2)", ma, 24'h300000)
  a = 32'h4B800000; b = 32'h3F800000; #1
  `CHECK("a=2^24 b=1.0: mb shifted out to 0", mb, 24'h000000)
  $finish;
end
~~~
~~~solution
module fp_align(input logic [31:0] a, b,
                output logic [7:0] e, output logic [23:0] ma, mb);
  logic [7:0] ea, eb;
  assign ea = a[30:23];
  assign eb = b[30:23];
  always_comb begin
    if (ea >= eb) begin
      e  = ea;
      ma = {1'b1, a[22:0]};
      mb = ({1'b1, b[22:0]}) >> (ea - eb);
    end else begin
      e  = eb;
      ma = ({1'b1, a[22:0]}) >> (eb - ea);
      mb = {1'b1, b[22:0]};
    end
  end
endmodule
~~~
```

## Step 3: Add, normalise, round, assemble

Step 5 adds the lined-up mantissas:

```text
   0.11   × 2^1
 + 1.101  × 2^1
 ---------------
  10.011  × 2^1
```

Two 1.xxx numbers can add up to 10.xxx, so the sum needs one extra bit on the left: 25 bits for two 24-bit mantissas, the carry out from [Adding binary numbers, and overflow](#/m1-num-5).

Step 6, **normalise**: a float must look like 1.xxx. 10.011 has two digits before the point, so move the point one place left and add 1 to the exponent: 10.011 × 2^1 = 1.0011 × 2^2. (For positive numbers that is the only fix-up ever needed. If the sum is already 1.xxx, nothing changes.)

Step 7, **round**: 1.0011 fits in 23 fraction bits, so nothing to do. When bits do fall off, this lesson simply drops them (round toward zero, from [Zero, infinity, NaN, precision and rounding](#/m4-num-4)).

Step 8, **assemble**: S = 0, E = 2 + 127 = 129 = `10000001`, fraction `0011` (drop the leading 1 again):

```text
0 10000001 00110000000000000000000  =  0x40980000   (= 4.75 = 1.5 + 3.25)
```

```quiz
Add the floats `0x40E00000` (7.0) and `0x40400000` (3.0) with the eight steps. Type the result in hex.

= 41200000
= 0x41200000
hint: 7 = 1.11 × 2^2 and 3 = 1.1 × 2^1. Shift 3's mantissa right by 1: 0.11 × 2^2.
hint: 1.11 + 0.11 = 10.10. Normalise: 1.010 × 2^3, so the stored exponent is 130.

> 1.11 × 2^2 + 0.11 × 2^2 = 10.10 × 2^2 = 1.01 × 2^3. Stored exponent 3 + 127 = 130 = `10000010`, fraction `01`: `0 10000010 0100...` = 0x41200000, which is 10.0. If you got 0x40A00000 (5.0), you moved the point but forgot to add 1 to the exponent.
```

In hardware, normalising is a mux on the sum's top bit, bit 24. If it is 1, the sum is 1x.xxx: take bits 23 to 1 as the fraction (shift right by 1) and add 1 to the exponent. If it is 0, the sum is already 1.xxx: bit 23 is the hidden 1, so the fraction is bits 22 to 0.

```code
title: Normalise and assemble
lang: sv
hint: Press Check. The starter never shifts or bumps the exponent, so a sum of 10.xxx comes out wrong.
hint: If `sum[24]` is 1, the fraction is `sum[23:1]` and the exponent is `e + 1`. Otherwise the fraction is `sum[22:0]` and the exponent stays `e`.
hint: `assign y = sum[24] ? {1'b0, e + 8'd1, sum[23:1]} : {1'b0, e, sum[22:0]};`
Write `fp_norm`: `sum` is the 25-bit sum of two lined-up mantissas (point between bits 23 and 22 of a 1.xxx mantissa) and `e` is their shared stored exponent. Output the positive float `y`.

~~~starter
module fp_norm(input logic [24:0] sum, input logic [7:0] e, output logic [31:0] y);
  assign y = {1'b0, e, sum[22:0]};
endmodule
~~~
~~~check
logic [24:0] sum;
logic [7:0] e;
logic [31:0] y;
fp_norm dut(.sum(sum), .e(e), .y(y));
initial begin
  sum = 25'h1300000; e = 8'd128; #1 `CHECK("sum=10.011 e=128 (1.5+3.25)", y, 32'h40980000)
  sum = 25'h1400000; e = 8'd129; #1 `CHECK("sum=10.10 e=129 (7+3)", y, 32'h41200000)
  sum = 25'h0B00000; e = 8'd128; #1 `CHECK("sum=1.011 e=128 (2+0.75), no shift", y, 32'h40300000)
  sum = 25'h1000003; e = 8'd127; #1 `CHECK("sum=10.0...011 e=127: lowest bit dropped", y, 32'h40000001)
  $finish;
end
~~~
~~~solution
module fp_norm(input logic [24:0] sum, input logic [7:0] e, output logic [31:0] y);
  assign y = sum[24] ? {1'b0, e + 8'd1, sum[23:1]} : {1'b0, e, sum[22:0]};
endmodule
~~~
```

## Step 4: Put it together

Now join the pieces into a float adder. It has the limits that DDCA Exercise 5.47 allows: positive normal inputs only, no special cases (zero, ∞, NaN), and truncation instead of rounding.

```text
a, b --> fp_align --> e, ma, mb
                       ma + mb (25 bits) --> sum
                                  sum, e --> fp_norm --> y
```

`fp_align` and `fp_norm` from Steps 2 and 3 are already in the editor. The top module needs the 25-bit add in the middle and the two instances around it ([Building a module from modules](#/m2-hier-1)).

```code
title: A float adder
lang: sv
hint: Press Check. The starter adds 24-bit mantissas, so the carry into bit 24 is lost and every sum of 10.xxx comes out wrong.
hint: Make `sum` 25 bits wide and widen both mantissas with a 0 on top before adding.
hint: `assign sum = {1'b0, ma} + {1'b0, mb};` with `logic [24:0] sum;`, then `fp_norm n(.sum(sum), .e(e), .y(y));`
Write `fp_add_pos`: `y` = a + b for positive normal floats, truncating extra bits. Use the `fp_align` and `fp_norm` instances.

~~~starter
module fp_align(input logic [31:0] a, b,
                output logic [7:0] e, output logic [23:0] ma, mb);
  logic [7:0] ea, eb;
  assign ea = a[30:23];
  assign eb = b[30:23];
  always_comb begin
    if (ea >= eb) begin
      e  = ea;
      ma = {1'b1, a[22:0]};
      mb = ({1'b1, b[22:0]}) >> (ea - eb);
    end else begin
      e  = eb;
      ma = ({1'b1, a[22:0]}) >> (eb - ea);
      mb = {1'b1, b[22:0]};
    end
  end
endmodule

module fp_norm(input logic [24:0] sum, input logic [7:0] e, output logic [31:0] y);
  assign y = sum[24] ? {1'b0, e + 8'd1, sum[23:1]} : {1'b0, e, sum[22:0]};
endmodule

module fp_add_pos(input logic [31:0] a, b, output logic [31:0] y);
  logic [7:0] e;
  logic [23:0] ma, mb;
  logic [23:0] sum;
  fp_align al(.a(a), .b(b), .e(e), .ma(ma), .mb(mb));
  assign sum = ma + mb;
  fp_norm n(.sum({1'b0, sum}), .e(e), .y(y));
endmodule
~~~
~~~check
logic [31:0] a, b, y;
fp_add_pos dut(.a(a), .b(b), .y(y));
initial begin
  a = 32'h3FC00000; b = 32'h40500000; #1 `CHECK("a=1.5 b=3.25 -> 4.75", y, 32'h40980000)
  a = 32'h40E00000; b = 32'h40400000; #1 `CHECK("a=7.0 b=3.0 -> 10.0", y, 32'h41200000)
  a = 32'h3F800000; b = 32'h3F800000; #1 `CHECK("a=1.0 b=1.0 -> 2.0", y, 32'h40000000)
  a = 32'h3F400000; b = 32'h40000000; #1 `CHECK("a=0.75 b=2.0 -> 2.75", y, 32'h40300000)
  a = 32'h43640000; b = 32'h3F400000; #1 `CHECK("a=228 b=0.75 -> 228.75", y, 32'h4364C000)
  a = 32'h41200000; b = 32'h41A00000; #1 `CHECK("a=10 b=20 -> 30", y, 32'h41F00000)
  a = 32'h3F800003; b = 32'h3F800000; #1 `CHECK("a=0x3F800003 b=1.0 -> 0x40000001 (truncated)", y, 32'h40000001)
  $finish;
end
~~~
~~~solution
module fp_align(input logic [31:0] a, b,
                output logic [7:0] e, output logic [23:0] ma, mb);
  logic [7:0] ea, eb;
  assign ea = a[30:23];
  assign eb = b[30:23];
  always_comb begin
    if (ea >= eb) begin
      e  = ea;
      ma = {1'b1, a[22:0]};
      mb = ({1'b1, b[22:0]}) >> (ea - eb);
    end else begin
      e  = eb;
      ma = ({1'b1, a[22:0]}) >> (eb - ea);
      mb = {1'b1, b[22:0]};
    end
  end
endmodule

module fp_norm(input logic [24:0] sum, input logic [7:0] e, output logic [31:0] y);
  assign y = sum[24] ? {1'b0, e + 8'd1, sum[23:1]} : {1'b0, e, sum[22:0]};
endmodule

module fp_add_pos(input logic [31:0] a, b, output logic [31:0] y);
  logic [7:0] e;
  logic [23:0] ma, mb;
  logic [24:0] sum;
  fp_align al(.a(a), .b(b), .e(e), .ma(ma), .mb(mb));
  assign sum = {1'b0, ma} + {1'b0, mb};
  fp_norm n(.sum(sum), .e(e), .y(y));
endmodule
~~~
```

```quiz
Feed `fp_add_pos` the floats `0x4B800000` (2^24 = 16,777,216) and `0x3F800000` (1.0). What does it output?

- [ ] `0x4B800001`, which is 16,777,217. :: 16,777,217 needs 25 significant bits. The mantissa has 24, so the 1 cannot be kept.
- [x] `0x4B800000`: the 1.0 is shifted out completely.
- [ ] `0x4C000000`, because the sum overflows the mantissa. :: Nothing overflows: the smaller mantissa became 0, so the sum is just the larger mantissa.
- [ ] `0x3F800000`, because the smaller number is kept. :: The bigger number sets the exponent. The smaller one is the one shifted.

> The exponents are 151 and 127, a difference of 24. Shifting 1.0's 24-bit mantissa right by 24 leaves all 0s, so the sum is 2^24 unchanged. A float has 24 significant bits, so above 2^24 it cannot tell n from n + 1. DDCA Exercise 5.43(a) is the same effect on a bigger scale (it is in the practice page).
```

## Recap

- To add two floats: extract the fields, put the hidden 1 back, line up the exponents, add, normalise, round, assemble.
- Shift the mantissa with the *smaller* exponent right. The bits that fall off are then the least significant ones.
- Two 1.xxx mantissas can sum to 10.xxx. Keep a 25-bit sum; if its top bit is 1, shift right by 1 and add 1 to the exponent.
- A float has 24 significant bits, so a number more than 2^24 times smaller simply vanishes when added.
