# Floating point: sign, exponent, fraction

```video
bbkcEiUjehk | How Floating-Point Numbers Are Represented · Spanning Tree · 10 min
```

By the end of this lesson you can encode a decimal number as a 32-bit IEEE 754 float, give it in hex, decode a float back to decimal, and split one into its fields in SystemVerilog.

## Step 1: Scientific notation, in binary

Fixed point has a weakness: the point never moves. U4.4 cannot hold 300, or 0.001. A 32-bit fixed-point format can reach big numbers *or* fine fractions, but not both.

Scientific notation solves this in decimal. 273 is written 2.73 × 10². In general a number is **±M × B^E**: a sign, a **mantissa** M (the significant digits), a **base** B and an **exponent** E. The exponent says where the point goes, so the point "floats". That is **floating point**. It covers a huge range, from tiny to enormous, in the same number of bits. The cost is harder hardware: before adding two numbers you must line up their points (the last lesson of this unit). So, from the slides: floating point wins in general-purpose computing, where programmer time matters most, and fixed point wins in signal processing (audio, video, images), where power and hardware cost matter most.

A computer uses base 2. Write the number in binary first, then move the point to just after the leading 1:

```text
228 = 11100100        (binary, 8 bits)
    = 1.1100100 × 2^7   (point moved 7 places left)
    = 1.11001 × 2^7     (trailing 0s dropped)
```

The exponent is the number of places the point moved. It is also the position of the leading 1 (bit 7 here).

The slides call out a **common error**: writing the number in *decimal* scientific notation first (228 = 2.28 × 10²) and then converting 2.28 and 2 to binary. A float has no 10s in it. Convert the whole number to binary first, then normalise in powers of 2.

```quiz
Write 44 in binary scientific notation, 1.xxx × 2^E. What is E?

= 5
hint: First write 44 in binary.
hint: 44 = 101100. How many places must the point move left to sit just after the leading 1?

> 44 = 101100 = 1.01100 × 2^5 = 1.011 × 2^5. The leading 1 is in bit 5, so the point moves 5 places.
```

```quiz
A student encodes 228 by writing 228 = 2.28 × 10², then stores the exponent 2. Why is that wrong?

- [ ] The exponent is right, but 2.28 must be rounded to 2.3 first. :: Rounding is not the problem. The exponent 2 is a power of 10, and a float has no 10s in it.
- [x] A float means × 2^E, so the exponent must be 7, not 2.
- [ ] The exponent should be 3, since 228 has 3 decimal digits. :: That still counts in powers of 10. The hardware multiplies by powers of 2.
- [ ] Nothing: decimal and binary exponents give the same value. :: 1.something × 2² is under 8. The stored number would be far from 228.

> The hardware reads the exponent as a power of 2. 228 = 1.11001 × 2^7, so the exponent is 7. Starting from decimal scientific notation is the slides' "common error": convert to binary first, then move the binary point.
```

The exponent of a whole number is the position of its leading 1. A priority `casez` from [casez and priority](#/m2-proc-3) finds it: the first label that matches wins.

```code
title: Find the leading 1
lang: sv
hint: Press Check. The starter only tests the top bit.
hint: List the patterns from the top bit down: `8'b1???????` gives 7, `8'b01??????` gives 6, and so on.
hint: Eight labels, `8'b1???????: e = 3'd7;` down to `8'b00000001: e = 3'd0;`, plus `default: e = 3'd0;`.
Write `lead1`: `e` is the position of the highest 1 in `x` (1 to 255), which is the exponent E of x = 1.xxx × 2^E. Use `casez` inside `always_comb`.

~~~starter
module lead1(input logic [7:0] x, output logic [2:0] e);
  always_comb
    casez (x)
      8'b1???????: e = 3'd7;
      default:     e = 3'd0;
    endcase
endmodule
~~~
~~~check
logic [7:0] x;
logic [2:0] e;
lead1 dut(.x(x), .e(e));
initial begin
  x = 8'd228; #1 `CHECK("x=228 (11100100)", e, 3'd7)
  x = 8'd44;  #1 `CHECK("x=44 (00101100)", e, 3'd5)
  x = 8'd1;   #1 `CHECK("x=1", e, 3'd0)
  x = 8'd3;   #1 `CHECK("x=3 (00000011)", e, 3'd1)
  x = 8'd127; #1 `CHECK("x=127 (01111111)", e, 3'd6)
  x = 8'd20;  #1 `CHECK("x=20 (00010100)", e, 3'd4)
  $finish;
end
~~~
~~~solution
module lead1(input logic [7:0] x, output logic [2:0] e);
  always_comb
    casez (x)
      8'b1???????: e = 3'd7;
      8'b01??????: e = 3'd6;
      8'b001?????: e = 3'd5;
      8'b0001????: e = 3'd4;
      8'b00001???: e = 3'd3;
      8'b000001??: e = 3'd2;
      8'b0000001?: e = 3'd1;
      default:     e = 3'd0;
    endcase
endmodule
~~~
```

## Step 2: Two tricks: the hidden 1 and the bias

A 32-bit float has three **fields** (groups of bits):

```text
bit  31   30 ......... 23   22 ......................... 0
     s  | e e e e e e e e | f f f f f f f f f f f f f f f f f f f f f f f
   sign   exponent (8)      fraction (23)
```

The slides build the IEEE 754 standard in two improvements.

**The hidden 1.** In binary scientific notation the digit before the point is *always* 1 (we moved the point to sit right after the leading 1). Storing a bit that is always 1 wastes it. So it is not stored. Only the bits *after* the point go into the 23-bit **fraction** field. This is the **implicit leading 1**, or hidden bit.

**The bias.** The exponent can be negative (0.25 = 1.0 × 2^−2). Instead of two's complement, IEEE 754 adds a **bias** of 127 and stores E + 127 as an unsigned number. Then a bigger exponent always looks like a bigger unsigned number. In Lecture 11 the instructor stressed that "you don't choose it, it's defined by the format": 8 exponent bits means bias 127.

Worked example, 228 = 1.11001 × 2^7 (from Lecture 11, slide 16):

```text
sign      0                      (positive)
exponent  7 + 127 = 134 = 10000110
fraction  11001 then 18 zeros    (the leading 1 is NOT stored)

0 10000110 11001000000000000000000
0100 0011 0110 0100 0000 ... 0000  =  0x43640000
```

Group the 32 bits in fours, from the left, to read off the hex.

```quiz
Encode 20 as a 32-bit IEEE 754 float. Type it in hex (8 hex digits).

= 41A00000
= 0x41A00000
hint: 20 = 10100 = 1.01 × 2^4. The stored exponent is 4 + 127.
hint: 131 = 10000011, and the fraction is `01` followed by 21 zeros. So the bits are 0 10000011 0100000... Group them in fours.

> 20 = 1.01 × 2^4. Sign 0, exponent 4 + 127 = 131 = `10000011`, fraction `0100...0`. The bits `0100 0001 1010 0000 ...` give 0x41A00000. If you got 0x41D00000, you stored the hidden 1 (`101` instead of `01`). If you got 0x02200000, you forgot the bias.
```

In SystemVerilog the three fields are joined with a concatenation ([Bytes, words and big powers of two](#/m1-num-4)).

```code
title: Pack the fields
lang: sv
hint: Press Check. The starter stores the exponent without the bias.
hint: The exponent field holds E + 127.
hint: `assign x = {s, ex + 8'd127, frac};`
Write `fp_pack`: `s` is the sign, `ex` is the true exponent E (a signed number, −126 to 127), and `frac` is the 23 bits after the point. `x` is the 32-bit float.

~~~starter
module fp_pack(input logic s, input logic [7:0] ex, input logic [22:0] frac,
               output logic [31:0] x);
  assign x = {s, ex, frac};
endmodule
~~~
~~~check
logic s;
logic [7:0] ex;
logic [22:0] frac;
logic [31:0] x;
fp_pack dut(.s(s), .ex(ex), .frac(frac), .x(x));
initial begin
  s = 0; ex = 8'd7; frac = 23'b11001 << 18; #1 `CHECK("228 = +1.11001 x 2^7", x, 32'h43640000)
  s = 0; ex = 8'd4; frac = 23'b01 << 21;    #1 `CHECK("20 = +1.01 x 2^4", x, 32'h41A00000)
  s = 0; ex = -8'sd2; frac = 23'd0;         #1 `CHECK("0.25 = +1.0 x 2^-2", x, 32'h3E800000)
  s = 1; ex = 8'd0; frac = 23'b1 << 22;     #1 `CHECK("-1.5 = -1.1 x 2^0", x, 32'hBFC00000)
  $finish;
end
~~~
~~~solution
module fp_pack(input logic s, input logic [7:0] ex, input logic [22:0] frac,
               output logic [31:0] x);
  assign x = {s, ex + 8'd127, frac};
endmodule
~~~
```

## Step 3: Negative numbers and fractions

A float stores its sign the **sign/magnitude** way from [Sign/magnitude](#/m1-sign-1): one sign bit, then the size of the number. It is not two's complement. −228 has exactly the same exponent and fraction as 228; only bit 31 changes.

Fractions work because the binary conversion handles them. The slide example, −58.25:

```text
1. magnitude in binary:  58.25 = 111010.01        (32+16+8+2 . 1/4)
2. scientific notation:  1.1101001 × 2^5
3. fields:  sign 1,  exponent 5 + 127 = 132 = 10000100,
            fraction 1101001 then 16 zeros
   1 10000100 11010010000000000000000  =  0xC2690000
```

```quiz
**From DDCA Exercise 5.37:** "Express the base 10 numbers in Exercise 5.33 in IEEE 754 single-precision floating-point format. Express your answer in hexadecimal." Exercise 5.33's numbers are (a) −13.5625, (b) 42.3125, (c) −17.15625.

Give part **(a)**, −13.5625.

= C1590000
= 0xC1590000
hint: 13.5625 = 1101.1001 in binary (8 + 4 + 1 + 1/2 + 1/16).
hint: 1101.1001 = 1.1011001 × 2^3. Sign 1, exponent 130 = `10000010`, fraction `1011001` then zeros.

> 13.5625 = 1101.1001 = 1.1011001 × 2^3. The bits are `1 10000010 1011001 0000...`: `1100 0001 0101 1001 0000 ...` = 0xC1590000.
```

```quiz
Part **(c)** of the same exercise: −17.15625. (17.15625 = 10001.00101 in binary.)

= C1894000
= 0xC1894000
hint: 10001.00101 = 1.000100101 × 2^4.
hint: Sign 1, exponent 4 + 127 = 131 = `10000011`, fraction `000100101` then zeros.

> 1.000100101 × 2^4 gives `1 10000011 000100101 00000000000000`, which groups as `1100 0001 1000 1001 0100 0000 ...` = 0xC1894000. Part (b), 42.3125 = 1.010100101 × 2^5, is 0x42294000.
```

Because the sign is a separate bit, negating a float is much easier than negating a two's complement number.

```code
title: Negate a float
lang: sv
hint: Press Check. The starter uses invert-and-add-1, which is the two's complement rule.
hint: A float is sign/magnitude. Only the sign bit changes.
hint: `assign y = {~x[31], x[30:0]};`
Write `fp_neg`: `y` is −x, both 32-bit floats.

~~~starter
module fp_neg(input logic [31:0] x, output logic [31:0] y);
  assign y = ~x + 32'd1;
endmodule
~~~
~~~check
logic [31:0] x, y;
fp_neg dut(.x(x), .y(y));
initial begin
  x = 32'h43640000; #1 `CHECK("x=228 -> -228", y, 32'hC3640000)
  x = 32'hC2690000; #1 `CHECK("x=-58.25 -> 58.25", y, 32'h42690000)
  x = 32'h3F800000; #1 `CHECK("x=1.0 -> -1.0", y, 32'hBF800000)
  $finish;
end
~~~
~~~solution
module fp_neg(input logic [31:0] x, output logic [31:0] y);
  assign y = {~x[31], x[30:0]};
endmodule
~~~
```

## Step 4: Decoding a float

Decoding runs the steps backwards: split the fields, subtract the bias, put the hidden 1 back.

```text
0x43640000 = 0100 0011 0110 0100 0000 ...
sign 0 | exponent 10000110 = 134 | fraction 11001000...
E = 134 - 127 = 7
value = +1.11001 × 2^7 = 11100100 = 228
```

Don't forget the hidden 1. The fraction field `11001000...` alone is 0.78125. The value is 1.78125 × 2^7 = 228.

```quiz
What decimal number is the float 0xC0A00000?

= -5
hint: 0xC0A00000 = `1100 0000 1010 0000 ...`. The first bit is the sign. The next 8 are the exponent.
hint: Sign 1, exponent `10000001` = 129, so E = 2. Fraction `01000...`. Put the hidden 1 back: 1.01 × 2^2.

> Sign 1 (negative). Exponent `10000001` = 129, so E = 129 − 127 = 2. Fraction `01`, so the mantissa is 1.01. 1.01 × 2^2 = 101 = 5. The value is −5. If you got −1.25 you forgot the exponent, and −0.25 × 4 = −1 means you forgot the hidden 1.
```

In hardware, splitting the fields is only wires. The true exponent needs one subtractor. It can be from −127 to 128, so it needs 9 signed bits.

```code
title: Split a float into fields
lang: sv
hint: Press Check. The starter gets the fields right but outputs the stored exponent as the true one.
hint: The true exponent is the stored one minus the bias. Zero-extend `e` to 9 bits before subtracting.
hint: `assign ex = {1'b0, e} - 9'd127;`
Write `fp_fields`: split the float `x` into `s`, the stored exponent `e`, the fraction `f`, and the true (unbiased) exponent `ex`, a 9-bit two's complement number.

~~~starter
module fp_fields(input logic [31:0] x, output logic s, output logic [7:0] e,
                 output logic [22:0] f, output logic [8:0] ex);
  assign s = x[31];
  assign e = x[30:23];
  assign f = x[22:0];
  assign ex = {1'b0, e};
endmodule
~~~
~~~check
logic [31:0] x;
logic s;
logic [7:0] e;
logic [22:0] f;
logic [8:0] ex;
fp_fields dut(.x(x), .s(s), .e(e), .f(f), .ex(ex));
initial begin
  x = 32'h43640000; #1
  `CHECK("x=0x43640000 (228): s", s, 1'b0)
  `CHECK("x=0x43640000 (228): e", e, 8'd134)
  `CHECK("x=0x43640000 (228): f", f, 23'b11001 << 18)
  `CHECK("x=0x43640000 (228): ex", ex, 9'd7)
  x = 32'hC0A00000; #1
  `CHECK("x=0xC0A00000 (-5): s", s, 1'b1)
  `CHECK("x=0xC0A00000 (-5): ex", ex, 9'd2)
  x = 32'h3E800000; #1
  `CHECK("x=0x3E800000 (0.25): ex is -2", ex, 9'b111111110)
  x = 32'h3F800000; #1
  `CHECK("x=0x3F800000 (1.0): ex", ex, 9'd0)
  $finish;
end
~~~
~~~solution
module fp_fields(input logic [31:0] x, output logic s, output logic [7:0] e,
                 output logic [22:0] f, output logic [8:0] ex);
  assign s = x[31];
  assign e = x[30:23];
  assign f = x[22:0];
  assign ex = {1'b0, e} - 9'd127;
endmodule
~~~
```

## Step 5: Put it together

The last task turns an 8-bit whole number into a float. It needs the leading-1 position from Step 1. This time, find it with a `for` loop.

You used `for` loops in testbenches ([Test vectors](#/m2-hier-4)). A `for` loop also works inside `always_comb`. There it does not run over time: the tools unroll it into one copy of the body per value of `i`, side by side, like copy-pasting the line 8 times. Inside `always_comb` the last assignment wins, so scanning from bit 0 upward leaves the position of the *highest* 1:

```systemverilog
always_comb begin
  e = 3'd0;
  for (int i = 0; i < 8; i++)
    if (x[i]) e = i;      // a higher 1 overwrites a lower one
end
```

For x = `00010110` the body sets e = 1, then 2, then 4. The last one, 4, stays.

```code
title: Leading 1 with a for loop
lang: sv
hint: Press Check. The starter scans from the top down, so the lowest 1 wins.
hint: The last assignment wins. To keep the *highest* 1, scan from bit 0 upward.
hint: `for (int i = 0; i < 8; i++) if (x[i]) e = i;`
Rewrite `lead1` from Step 1 with a `for` loop in `always_comb`. `e` is the position of the highest 1 in `x` (1 to 255).

~~~starter
module lead1(input logic [7:0] x, output logic [2:0] e);
  always_comb begin
    e = 3'd0;
    for (int i = 7; i >= 0; i--)
      if (x[i]) e = i;
  end
endmodule
~~~
~~~check
logic [7:0] x;
logic [2:0] e;
lead1 dut(.x(x), .e(e));
initial begin
  x = 8'b0001_0110; #1 `CHECK("x=00010110", e, 3'd4)
  x = 8'd228; #1 `CHECK("x=228 (11100100)", e, 3'd7)
  x = 8'd1; #1 `CHECK("x=1", e, 3'd0)
  x = 8'd3; #1 `CHECK("x=3 (00000011)", e, 3'd1)
  $finish;
end
~~~
~~~solution
module lead1(input logic [7:0] x, output logic [2:0] e);
  always_comb begin
    e = 3'd0;
    for (int i = 0; i < 8; i++)
      if (x[i]) e = i;
  end
endmodule
~~~
```

Now the converter. With the leading 1 at position E:

- the exponent field is E + 127;
- the fraction is the bits *below* the leading 1, moved to the top of the 23-bit field. Shift `x` left by 7 − E: the leading 1 lands in bit 7, and bits 6 to 0 are the fraction's first 7 bits. The rest of the fraction is 0s.

Trace x = 228 = `11100100`, E = 7: shift by 0, bits 6 to 0 are `1100100`, fraction `1100100` + 16 zeros, exponent 134. That is 0x43640000.

```code
title: Integer to float
lang: sv
hint: Press Check. The starter keeps the leading 1 in the fraction and forgets the bias.
hint: Find E with the loop. Shift `x` left by `7 - E` so the leading 1 is in bit 7, then take bits 6 to 0 as the top of the fraction.
hint: `assign m = x << (3'd7 - e);` and `assign y = {1'b0, 8'd127 + {5'b0, e}, m[6:0], 16'b0};`
Write `int_to_fp`: `x` is a whole number from 1 to 255, and `y` is the same value as a 32-bit float.

~~~starter
module int_to_fp(input logic [7:0] x, output logic [31:0] y);
  logic [2:0] e;
  logic [7:0] m;
  always_comb begin
    e = 3'd0;
    for (int i = 0; i < 8; i++)
      if (x[i]) e = i;
  end
  assign m = x << (3'd7 - e);
  assign y = {1'b0, 5'b0, e, m, 15'b0};
endmodule
~~~
~~~check
logic [7:0] x;
logic [31:0] y;
int_to_fp dut(.x(x), .y(y));
initial begin
  x = 8'd228; #1 `CHECK("x=228", y, 32'h43640000)
  x = 8'd20;  #1 `CHECK("x=20", y, 32'h41A00000)
  x = 8'd1;   #1 `CHECK("x=1", y, 32'h3F800000)
  x = 8'd3;   #1 `CHECK("x=3", y, 32'h40400000)
  x = 8'd255; #1 `CHECK("x=255", y, 32'h437F0000)
  x = 8'd128; #1 `CHECK("x=128", y, 32'h43000000)
  x = 8'd37;  #1 `CHECK("x=37", y, 32'h42140000)
  $finish;
end
~~~
~~~solution
module int_to_fp(input logic [7:0] x, output logic [31:0] y);
  logic [2:0] e;
  logic [7:0] m;
  always_comb begin
    e = 3'd0;
    for (int i = 0; i < 8; i++)
      if (x[i]) e = i;
  end
  assign m = x << (3'd7 - e);
  assign y = {1'b0, 8'd127 + {5'b0, e}, m[6:0], 16'b0};
endmodule
~~~
```

## Recap

- Floating point is binary scientific notation: ±1.fraction × 2^E. Convert the number to binary *first*, then move the point after the leading 1.
- A 32-bit IEEE 754 float is 1 sign bit, 8 exponent bits and 23 fraction bits.
- The leading 1 is always 1, so it is not stored (the hidden bit). The exponent is stored as E + 127 (the bias).
- The sign is sign/magnitude: negating a float flips bit 31 only.
- Decode by splitting the fields, subtracting 127, and putting the hidden 1 back.
- A `for` loop in `always_comb` is unrolled into copies of its body. The last assignment wins.
