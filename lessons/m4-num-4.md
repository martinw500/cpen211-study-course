# Zero, infinity, NaN, precision and rounding

```video
aPsSAEmwhgA | IEEE Floating Point Representation | Representation of Denormalised Numbers and Special Numbers · ALL ABOUT ELECTRONICS · 9 min
```

By the end of this lesson you can recognise zero, infinity and NaN from a float's bits, compare single and double precision, and round a binary fraction with each rounding mode. All three are about the edges of the format: values a float cannot write as ±1.fraction × 2^E, how far its range and precision reach, and what happens to the bits that don't fit.

The video also covers "denormalised" numbers. The course slides skip them, and so does this lesson, except to name them once in Step 5.

## Step 1: Zero needs a special code

From [Floating point: sign, exponent, fraction](#/m4-num-3), every float means ±1.fraction × 2^E. The hidden 1 is always there. So what bits give 0? None: 1.something × 2^E is never 0, however small E gets.

IEEE 754 fixes this by giving up a few codes. The two extreme exponent fields, all 0s and all 1s, are **reserved**: they don't mean 2^−127 or 2^128.

```text
value     sign   exponent    fraction
 0        0/1    00000000    000...0     (+0 and -0)
 +inf     0      11111111    000...0
 -inf     1      11111111    000...0
 NaN      0/1    11111111    anything but 0
```

- **Zero** has every exponent and fraction bit 0. The sign bit can be either, so there is a +0 (`0x00000000`) and a −0 (`0x80000000`). They compare as equal.
- **Infinity** (∞) is what an overflow gives, instead of wrapping. In Lecture 11 the instructor added that 1 / 0 also gives ∞.
- **NaN** means "not a number". It is the answer to questions with no answer, like ∞ − ∞.

So zero and infinity differ only in the exponent, and infinity and NaN differ only in the fraction. A circuit has to look at both fields.

```code
title: Classify a float
lang: sv
hint: Press Check. The starter only checks for the bits `0x00000000`, so it misses −0, and it looks at the exponent alone for infinity.
hint: Zero ignores the sign bit. Infinity and NaN both have the exponent all 1s; the fraction tells them apart.
hint: `assign is_zero = (x[30:0] == 0);`, `assign is_inf = (x[30:23] == 8'hFF) & (x[22:0] == 0);`, `assign is_nan = (x[30:23] == 8'hFF) & (x[22:0] != 0);`
Write `fp_class`: three outputs, each 1 when the 32-bit float `x` is zero (either sign), infinity (either sign) or NaN.

~~~starter
module fp_class(input logic [31:0] x, output logic is_zero, is_inf, is_nan);
  assign is_zero = (x == 32'h00000000);
  assign is_inf  = (x[30:23] == 8'hFF);
  assign is_nan  = (x[22:0] != 0);
endmodule
~~~
~~~check
logic [31:0] x;
logic is_zero, is_inf, is_nan;
fp_class dut(.x(x), .is_zero(is_zero), .is_inf(is_inf), .is_nan(is_nan));
initial begin
  x = 32'h00000000; #1 `CHECK("x=+0: is_zero", is_zero, 1'b1)
  x = 32'h80000000; #1 `CHECK("x=-0 (0x80000000): is_zero", is_zero, 1'b1)
  x = 32'h7F800000; #1
  `CHECK("x=+inf: is_inf", is_inf, 1'b1)
  `CHECK("x=+inf: is_nan", is_nan, 1'b0)
  x = 32'hFF800000; #1 `CHECK("x=-inf: is_inf", is_inf, 1'b1)
  x = 32'h7FC00000; #1
  `CHECK("x=0x7FC00000 (NaN): is_nan", is_nan, 1'b1)
  `CHECK("x=0x7FC00000 (NaN): is_inf", is_inf, 1'b0)
  x = 32'h43640000; #1
  `CHECK("x=228: is_zero", is_zero, 1'b0)
  `CHECK("x=228: is_inf", is_inf, 1'b0)
  `CHECK("x=228: is_nan", is_nan, 1'b0)
  x = 32'h3F800001; #1 `CHECK("x=0x3F800001 (just above 1.0): is_nan", is_nan, 1'b0)
  x = 32'h00000001; #1 `CHECK("x=0x00000001 (exponent 0, fraction 1): is_zero", is_zero, 1'b0)
  $finish;
end
~~~
~~~solution
module fp_class(input logic [31:0] x, output logic is_zero, is_inf, is_nan);
  assign is_zero = (x[30:0] == 0);
  assign is_inf  = (x[30:23] == 8'hFF) & (x[22:0] == 0);
  assign is_nan  = (x[30:23] == 8'hFF) & (x[22:0] != 0);
endmodule
~~~
```

```quiz
A program computes 1 / 0 in floating point. What comes back, and why is that better than the fixed-point behaviour from [Fixed-point arithmetic and saturation](#/m4-num-2)?

- [ ] The largest normal float, the same as saturating. :: Saturating gives a real number that looks like a valid answer. IEEE 754 gives a code that says "this overflowed".
- [ ] NaN, because dividing by zero has no answer at all. :: The lecture's rule is 1 / 0 = ∞. NaN is for cases like ∞ − ∞ or 0 / 0.
- [x] +∞, a code that marks the overflow.
- [ ] A wrapped-around value, the same as a plain adder. :: Floats never wrap. Overflow goes to ∞, which keeps the sign and the meaning.

> 1 / 0 gives +∞ (`0x7F800000`). It keeps the right sign and the right meaning, "too big", and it carries through later steps: ∞ + 5 is still ∞. A wrapped value would look like a normal number and silently be wrong.
```

## Step 2: How many numbers?

Counting codes shows what the special values cost.

```quiz
**From DDCA Exercise 5.45:** "Consider IEEE 754 single-precision floating-point numbers. (a) How many numbers can be represented by the IEEE 754 single-precision floating-point format? You need not count ±∞ or NaN. (b) How many additional numbers could be represented if ±∞ and NaN were not represented? (c) Explain why ±∞ and NaN are given special representations."

Answer part **(b)**. Type a whole number (no commas), or a power of 2 like `2^10`.

= 16777216
= 2^24
hint: ±∞ and NaN are exactly the codes whose exponent field is all 1s.
hint: With the exponent fixed at `11111111`, the sign bit (1 bit) and the fraction (23 bits) can be anything.

> Every code with exponent `11111111` is ∞ or NaN: 2 sign values × 2^23 fractions = 2^24 = 16,777,216 codes. Freed up, they could be normal numbers. For part (a), the official solution counts the non-zero numbers: for each sign, 2^31 codes, minus the 2^23 with exponent all 1s, minus zero: 2 × (2^31 − 1 − 2^23) = 4,278,190,078. That is about 0.4% of the codes spent on ∞ and NaN. Careful if you compare with the official solution: for (b) it prints 2(2^31 − 1) = 4,294,967,294, which is the new *total* with no codes reserved. The *additional* numbers the question asks for are the difference, 4,294,967,294 − 4,278,190,078 = 2^24.
```

```quiz
Part **(c)**: why give ±∞ and NaN their own codes instead of using those 2^24 codes for more numbers?

- [ ] To make floats easier to compare as integers. :: The special codes have nothing to do with comparing. The bias (last lesson) is what helps comparison.
- [ ] Because hardware cannot store an exponent of all 1s. :: An exponent of all 1s is just eight wires at 1. It is reserved by agreement, not by any hardware limit.
- [x] So bad results get a clear code, not a wrong one.
- [ ] Because 2^24 extra codes would need a 33rd bit. :: The codes already exist in 32 bits. The question is what they mean.

> Without them, an overflow or a 1/0 would have to return some ordinary number, and later steps would use it as if it were right. ∞ and NaN carry the news along: anything involving NaN stays NaN, so the program can tell at the end that something went wrong. The cost, 2^24 of 2^32 codes, is tiny.
```

## Step 3: Single and double precision

The 32-bit format is called **single precision**. A 64-bit **double precision** format follows the same rules with wider fields:

```text
format   bits   sign   exponent   fraction   bias
single   32     1      8          23         127
double   64     1      11         52         1023
```

The bias is always 2^(k−1) − 1 for k exponent bits: 2^7 − 1 = 127, and 2^10 − 1 = 1023. As the instructor said, you never choose it; the format fixes it.

The two kinds of bits buy different things:
- More **exponent** bits give more **range**: bigger and tinier numbers. Single tops out near 3.4 × 10^38, double near 1.8 × 10^308.
- More **fraction** bits give more **precision**: more significant digits, so smaller gaps between neighbouring numbers. Single keeps about 7 decimal digits, double about 16.

In Lecture 11 the instructor noted that double did not double the exponent bits (only 8 to 11), because "you don't need really, really enormous numbers much".

**From Lecture 11 (Oct 15):** machine learning stores trillions of numbers, so it wants floats of 16, 8 or even 4 bits. The instructor sits on the IEEE P3109 committee, which spent years writing a standard for these small formats. Industry would not wait: in 2023 the Open Compute Project shipped its own FP8, FP6 and FP4 formats.

```quiz
A physics simulation needs numbers from 10^−300 to 10^300 but only 3 significant digits. A graphics shader needs 7 significant digits but all its values lie between 0.001 and 1000. Which field matters most for each?

- [ ] Fraction bits for the physics, exponent bits for the shader. :: It is the other way round. Range comes from the exponent; digits come from the fraction.
- [x] Exponent bits for the physics, fraction bits for the shader.
- [ ] Exponent bits for both, since both span several powers of 10. :: The shader's range is small (about 2^−10 to 2^10), so 8 exponent bits are plenty. It needs digits.
- [ ] Fraction bits for both, since precision is what floats are for. :: The physics range, 10^±300, is beyond single precision's 10^±38. Only more exponent bits reach it.

> The exponent sets how far the point can float: range. The fraction sets how many significant bits sit after the hidden 1: precision. The physics needs range (double's 11 exponent bits reach 10^±308). The shader needs digits (single's 23 fraction bits give about 7).
```

```code
title: Split a double
lang: sv
hint: Press Check. The starter uses the single-precision field widths and bias.
hint: Double: bit 63 is the sign, bits 62 to 52 are the 11-bit exponent, bits 51 to 0 the fraction. The bias is 1023.
hint: `assign e = x[62:52];`, `assign f = x[51:0];`, `assign ex = {1'b0, e} - 12'd1023;`
Write `dp_fields`: split the 64-bit double `x` into the sign `s`, the stored exponent `e`, the fraction `f`, and the true exponent `ex` (12-bit two's complement).

~~~starter
module dp_fields(input logic [63:0] x, output logic s, output logic [10:0] e,
                 output logic [51:0] f, output logic [11:0] ex);
  assign s = x[63];
  assign e = x[62:55];
  assign f = x[54:0];
  assign ex = {1'b0, e} - 12'd127;
endmodule
~~~
~~~check
logic [63:0] x;
logic s;
logic [10:0] e;
logic [51:0] f;
logic [11:0] ex;
dp_fields dut(.x(x), .s(s), .e(e), .f(f), .ex(ex));
initial begin
  x = 64'h3FF8000000000000; #1
  `CHECK("x=1.5 (double): e", e, 11'd1023)
  `CHECK("x=1.5 (double): f", f, 52'h8000000000000)
  `CHECK("x=1.5 (double): ex", ex, 12'd0)
  x = 64'h406C800000000000; #1
  `CHECK("x=228 (double): e", e, 11'd1030)
  `CHECK("x=228 (double): ex", ex, 12'd7)
  x = 64'hC004000000000000; #1
  `CHECK("x=-2.5 (double): s", s, 1'b1)
  `CHECK("x=-2.5 (double): ex", ex, 12'd1)
  `CHECK("x=-2.5 (double): f", f, 52'h4000000000000)
  $finish;
end
~~~
~~~solution
module dp_fields(input logic [63:0] x, output logic s, output logic [10:0] e,
                 output logic [51:0] f, output logic [11:0] ex);
  assign s = x[63];
  assign e = x[62:52];
  assign f = x[51:0];
  assign ex = {1'b0, e} - 12'd1023;
endmodule
~~~
```

## Step 4: Rounding

Adding or multiplying floats makes more fraction bits than the format holds. The extra bits must go, and **rounding** decides how. Two words first: **overflow** means a number too large to represent (it becomes ∞), and **underflow** means a number too close to 0 to represent.

The slides list four rounding modes. Their example rounds 1.100101 (1.578125) to 3 fraction bits. The two candidates are 1.100 (1.5) and 1.101 (1.625):

```text
mode            rule                                  1.100101 ->
to nearest      pick the closer one                   1.101  (0.047 away vs 0.078)
toward zero     drop the extra bits                   1.100
down            toward minus infinity                 1.100
up              toward plus infinity                  1.101
```

For a positive number, "toward zero" and "down" agree. For a negative number they differ: down moves *away* from zero. −1.100101 rounds down to −1.101 but toward zero to −1.100.

If the number is exactly halfway, "to nearest" breaks the tie **to even**: it picks the candidate whose last bit is 0. 1.0111 is halfway between 1.011 and 1.100, so it goes to 1.100.

**From Lecture 11 (Oct 15):** machine learning added new modes. In stochastic rounding, a value 0.75 of the way to the next number rounds up with probability 75% and down with probability 25%.

```quiz
Round −1.010110 to 3 fraction bits with the mode **down** (toward minus infinity). Type the result, like `-1.xxx`.

= -1.011
hint: The candidates are −1.010 and −1.011. Which one is further toward minus infinity?
hint: −1.011 is the more negative one.

> The extra bits `110` are not zero, so the value lies strictly between −1.011 and −1.010. Down means toward −∞, which is the more negative candidate: −1.011. Toward zero would give −1.010. For negative numbers those two modes differ.
```

In hardware, rounding is a small adder. Take a positive number 1.xxxxxx as 7 bits, `m[6]` being the leading 1. The top four bits `m[6:3]` are the value truncated to 3 fraction bits. Rounding toward zero keeps them. Rounding up adds 1 at the last kept bit whenever any dropped bit `m[2:0]` is 1. One case grows a bit: 1.111111 rounds up to 10.000, so the output has 5 bits.

```code
title: Round toward zero and up
lang: sv
hint: Press Check. The starter rounds up always, even when the dropped bits are all 0.
hint: Toward zero: just the top four bits. Up: add 1 only if any of `m[2:0]` is 1. The reduction OR `|m[2:0]` from [Operators on whole buses](#/m2-gates-4) says exactly that.
hint: `assign rz = {1'b0, m[6:3]};` and `assign ru = {1'b0, m[6:3]} + (|m[2:0]);`
Write `round3`: `m` is a positive number 1.xxxxxx (bit 6 is the leading 1, then 6 fraction bits). `rz` and `ru` are `m` rounded to 3 fraction bits, toward zero and up. Both are 5 bits with 3 fraction bits (so 1.101 is `5'b01101`).

~~~starter
module round3(input logic [6:0] m, output logic [4:0] rz, ru);
  assign rz = {1'b0, m[6:3]};
  assign ru = {1'b0, m[6:3]} + 5'd1;
endmodule
~~~
~~~check
logic [6:0] m;
logic [4:0] rz, ru;
round3 dut(.m(m), .rz(rz), .ru(ru));
initial begin
  m = 7'b1100101; #1
  `CHECK("m=1.100101: rz", rz, 5'b01100)
  `CHECK("m=1.100101: ru", ru, 5'b01101)
  m = 7'b1011000; #1
  `CHECK("m=1.011000 (exact): rz", rz, 5'b01011)
  `CHECK("m=1.011000 (exact): ru", ru, 5'b01011)
  m = 7'b1000001; #1
  `CHECK("m=1.000001: ru", ru, 5'b01001)
  m = 7'b1111111; #1
  `CHECK("m=1.111111: rz", rz, 5'b01111)
  `CHECK("m=1.111111: ru grows to 10.000", ru, 5'b10000)
  $finish;
end
~~~
~~~solution
module round3(input logic [6:0] m, output logic [4:0] rz, ru);
  assign rz = {1'b0, m[6:3]};
  assign ru = {1'b0, m[6:3]} + (|m[2:0]);
endmodule
~~~
```

Round to nearest looks at the dropped bits as a fraction of one step. `m[2]` is worth half a step. If `m[2]` is 0, the dropped part is under half: keep. If `m[2]` is 1 and `m[1]` or `m[0]` is also 1, it is over half: add 1. If `m[2:0]` is exactly `100`, it is a tie: add 1 only if the kept value is odd (`m[3]` is 1), which lands on even.

```code
title: Round to nearest, ties to even
lang: sv
hint: Press Check. The starter adds 1 whenever `m[2]` is 1, so it rounds ties up instead of to even.
hint: Add 1 when `m[2]` is 1 and at least one of `m[1]`, `m[0]` or `m[3]` is 1.
hint: `assign rn = {1'b0, m[6:3]} + (m[2] & (m[1] | m[0] | m[3]));`
Write `round_near`: same input as `round3`, and `rn` is `m` rounded to 3 fraction bits, to nearest, ties to even.

~~~starter
module round_near(input logic [6:0] m, output logic [4:0] rn);
  assign rn = {1'b0, m[6:3]} + m[2];
endmodule
~~~
~~~check
logic [6:0] m;
logic [4:0] rn;
round_near dut(.m(m), .rn(rn));
initial begin
  m = 7'b1100101; #1 `CHECK("m=1.100101 (over half)", rn, 5'b01101)
  m = 7'b1100011; #1 `CHECK("m=1.100011 (under half)", rn, 5'b01100)
  m = 7'b1011100; #1 `CHECK("m=1.011100 (tie, 1.011 is odd)", rn, 5'b01100)
  m = 7'b1010100; #1 `CHECK("m=1.010100 (tie, 1.010 is even)", rn, 5'b01010)
  m = 7'b1111100; #1 `CHECK("m=1.111100 (tie, odd, grows)", rn, 5'b10000)
  $finish;
end
~~~
~~~solution
module round_near(input logic [6:0] m, output logic [4:0] rn);
  assign rn = {1'b0, m[6:3]} + (m[2] & (m[1] | m[0] | m[3]));
endmodule
~~~
```

## Step 5: Put it together

Two more labels finish the classifier. A float is **normal** when its exponent field is neither all 0s nor all 1s: it is an ordinary ±1.fraction × 2^E. The codes with exponent all 0s and a non-zero fraction are not normal either. The video calls them denormalised numbers; this course leaves them out.

**Negative** here means "below zero". The sign bit alone is not enough: −0 has sign bit 1 but is not below zero, and a NaN with sign bit 1 is not a number at all. −∞ is below zero.

```code
title: A fuller float classifier
lang: sv
hint: Press Check. The starter uses the sign bit alone for `is_neg`, and calls everything that isn't zero normal.
hint: `is_neg` is the sign bit AND not zero AND not NaN. `is_normal` needs the exponent field to be neither `8'h00` nor `8'hFF`.
hint: `assign is_neg = x[31] & ~is_zero & ~is_nan;` and `assign is_normal = (x[30:23] != 8'h00) & (x[30:23] != 8'hFF);`
Write `fp_class2`: the three outputs of `fp_class`, plus `is_neg` (the value is below zero) and `is_normal` (the exponent field is not all 0s and not all 1s).

~~~starter
module fp_class2(input logic [31:0] x,
                 output logic is_zero, is_inf, is_nan, is_neg, is_normal);
  assign is_zero = (x[30:0] == 0);
  assign is_inf  = (x[30:23] == 8'hFF) & (x[22:0] == 0);
  assign is_nan  = (x[30:23] == 8'hFF) & (x[22:0] != 0);
  assign is_neg  = x[31];
  assign is_normal = ~is_zero;
endmodule
~~~
~~~check
logic [31:0] x;
logic is_zero, is_inf, is_nan, is_neg, is_normal;
fp_class2 dut(.x(x), .is_zero(is_zero), .is_inf(is_inf), .is_nan(is_nan),
              .is_neg(is_neg), .is_normal(is_normal));
initial begin
  x = 32'h00000000; #1 `CHECK("x=+0: is_normal", is_normal, 1'b0)
  x = 32'h80000000; #1
  `CHECK("x=-0: is_zero", is_zero, 1'b1)
  `CHECK("x=-0: is_neg", is_neg, 1'b0)
  x = 32'h7F800000; #1
  `CHECK("x=+inf: is_inf", is_inf, 1'b1)
  `CHECK("x=+inf: is_normal", is_normal, 1'b0)
  x = 32'hFF800000; #1 `CHECK("x=-inf: is_neg", is_neg, 1'b1)
  x = 32'h7FC00000; #1 `CHECK("x=0x7FC00000 (NaN): is_nan", is_nan, 1'b1)
  x = 32'hFFC00000; #1 `CHECK("x=0xFFC00000 (NaN, sign 1): is_neg", is_neg, 1'b0)
  x = 32'h43640000; #1
  `CHECK("x=228: is_normal", is_normal, 1'b1)
  `CHECK("x=228: is_neg", is_neg, 1'b0)
  x = 32'hC2690000; #1
  `CHECK("x=-58.25: is_neg", is_neg, 1'b1)
  `CHECK("x=-58.25: is_normal", is_normal, 1'b1)
  x = 32'h00000001; #1
  `CHECK("x=0x00000001 (exponent 0, fraction not 0): is_normal", is_normal, 1'b0)
  `CHECK("x=0x00000001: is_zero", is_zero, 1'b0)
  $finish;
end
~~~
~~~solution
module fp_class2(input logic [31:0] x,
                 output logic is_zero, is_inf, is_nan, is_neg, is_normal);
  assign is_zero = (x[30:0] == 0);
  assign is_inf  = (x[30:23] == 8'hFF) & (x[22:0] == 0);
  assign is_nan  = (x[30:23] == 8'hFF) & (x[22:0] != 0);
  assign is_neg  = x[31] & ~is_zero & ~is_nan;
  assign is_normal = (x[30:23] != 8'h00) & (x[30:23] != 8'hFF);
endmodule
~~~
```

## Recap

- The exponent fields all 0s and all 1s are reserved. All 0s with fraction 0 is zero (+0 and −0). All 1s is ∞ when the fraction is 0, and NaN otherwise.
- Overflow and 1/0 give ∞; questions with no answer, like ∞ − ∞, give NaN. These cost 2^24 of the 2^32 codes.
- Double precision is 1 + 11 + 52 bits with bias 1023. Exponent bits buy range; fraction bits buy precision.
- Rounding modes: to nearest (ties to even), toward zero, down, up. Down and toward zero differ only for negative numbers.
