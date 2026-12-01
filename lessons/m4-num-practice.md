# Course practice: number formats

Questions from the textbook problem set on everything in this unit: fixed point, floating point, and one more number format, BCD. Exercises 5.35 to 5.38 refer to the numbers of Exercises 5.33 and 5.34, so those numbers are written into each question. Take your time and use the hints.

## Fixed point

```quiz
**From DDCA Exercise 5.35:** "Express the base 10 numbers in Exercise 5.33 in Q8.8 format (16-bit fixed-point two's complement format with eight integer bits and eight fraction bits). Express your answer in hexadecimal." Exercise 5.33's numbers are (a) −13.5625, (b) 42.3125, (c) −17.15625.

Give part **(a)**, −13.5625, as 4 hex digits.

= F270
= 0xF270
hint: First write +13.5625 in Q8.8: 13 = `00001101`, and 0.5625 = 1/2 + 1/16 = `.10010000`.
hint: +13.5625 = `0000 1101 . 1001 0000`. Negate it: invert every bit and add 1 at the LSB.

> +13.5625 = `0000 1101 . 1001 0000` = 0x0D90. Invert: `1111 0010 . 0110 1111`. Add 1 at the LSB: `1111 0010 . 0111 0000` = 0xF270. The other parts: (b) 42.3125 = 0x2A50, (c) −17.15625 = 0xEED8.
```

```quiz
**From DDCA Exercise 5.36:** "Express the base 10 numbers in Exercise 5.34 in Q6.6 format (12-bit fixed-point two's complement format with six integer bits and six fraction bits). Express your answer in hexadecimal." Exercise 5.34's numbers are (a) −30.5, (b) 16.25, (c) −8.078125.

Give part **(c)**, −8.078125, as 3 hex digits (12 bits).

= DFB
= 0xDFB
hint: 0.078125 = 5/64, so +8.078125 = `001000 . 000101`.
hint: Invert `001000000101` and add 1 at the LSB, then group the 12 bits in fours.

> +8.078125 = `001000.000101`. Invert: `110111.111010`. Add 1: `110111.111011`. In fours: `1101 1111 1011` = 0xDFB. Check: as a 12-bit integer 0xDFB is 3579, and 3579 − 4096 = −517 sixty-fourths = −8.078125. The other parts: (a) −30.5 = 0x860, (b) 16.25 = 0x410.
```

```quiz
**From DDCA Exercise 5.40:** "Repeat Exercise 5.39 for the following Q6.5 format (two's complement binary fixed-point) numbers. (a) 011101.10101 (b) 100110.11010 (c) 101000.00100" (Exercise 5.39 asks to convert to base 10.)

Give part **(b)** in decimal.

= -25.1875
hint: In Q6.5 the six whole bits include the sign bit, so the top column weighs −32.
hint: −32 + 4 + 2, then .11010 = 1/2 + 1/4 + 1/16.

> −32 + 4 + 2 = −26, plus 0.5 + 0.25 + 0.0625 = 0.8125, gives −25.1875. If you got 38.8125, you read the top bit as +32. The other parts: (a) 29.65625, (c) −32 + 8 + 0.125 = −23.875.
```

## Floating point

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
**From DDCA Exercise 5.43 (a):** "Add the following IEEE 754 single-precision floating-point numbers. (a) C0D20004 + 72407020"

Type the result in hex. (One number is negative, but look at the exponents before worrying about that.)

= 72407020
= 0x72407020
hint: `0xC0D20004` has exponent field `10000001` (E = 2). `0x72407020` has exponent field `11100100` (E = 101).
hint: Line up the exponents: the smaller number's mantissa shifts right by 99 places. What is left of it?

> The exponents differ by 101 − 2 = 99. Shifting the small number's 24-bit mantissa right by 99 leaves nothing, so the sum is the big number unchanged: 0x72407020. Its sign doesn't matter: a 0 subtracts as easily as it adds. Parts (b) and (c) of this exercise add numbers of opposite sign and similar size. Those need one more step that this unit's adder doesn't have: when the signs differ, *subtract* the smaller mantissa from the larger and give the result the larger one's sign (DDCA Exercise 5.44 asks for exactly that extension). With that step, part (b) comes out as 0x3EA00000.
```

```quiz
**From DDCA Exercise 5.43 (c):** "(c) (5FBE4000 + 3FF80000) + DFDE4000 (Why is the result counterintuitive? Explain.)"

Decoded: `0x5FBE4000` = +1.011111001 × 2^64, `0x3FF80000` = +1.1111 × 2^0 = 1.9375, and `0xDFDE4000` = −1.101111001 × 2^64. The official result is `0xDE800000` = −1.0 × 2^62. What makes it counterintuitive?

- [ ] The result is negative though two of the inputs are positive. :: That part is fine: `0xDFDE4000` is bigger in size than `0x5FBE4000`, so the total really is negative.
- [x] The 1.9375 has no effect: it vanishes in the first add.
- [ ] The big numbers should cancel, leaving just 1.9375. :: They don't cancel: their fractions differ (`011111001` vs `101111001`), so they differ by 0.01 × 2^64.
- [ ] The first sum overflows to ∞ before the last add. :: 2^64 is far below single precision's limit, near 2^128. Nothing overflows.

> The exponents of the first add differ by 64, far more than the 24 mantissa bits, so 1.9375 shifts out completely and the first sum is just `0x5FBE4000`. The second add (opposite signs, so the mantissas subtract) gives −0.01 × 2^64 = −1.0 × 2^62 = `0xDE800000`. On paper the answer is −2^62 + 1.9375, but the 1.9375 was lost: float addition throws away a number more than 2^24 times smaller, the same effect as 2^24 + 1 in [Adding two floating-point numbers](#/m4-num-5).
```

**From DDCA Exercise 5.46:** "Consider the following decimal numbers: 245 and 0.0625. (a) Write the two numbers using single-precision floating-point notation. Give your answers in hexadecimal. (b) Perform a magnitude comparison of the two 32-bit numbers from part (a). In other words, interpret the two 32-bit numbers as two's complement numbers and compare them. Does the integer comparison give the correct result? (c) You decide to come up with a new single-precision floating-point notation. Everything is the same as the IEEE 754 single-precision floating-point standard, except that you represent the exponent using two's complement instead of a bias. Write the two numbers using your new standard. Give your answers in hexadecimal. (d) Does integer comparison work with your new floating-point notation from part (c)? (e) Why is it convenient for integer comparison to work with floating-point numbers?"

```quiz
Part (a): write 245 as a float, in hex. (0.0625 = 1.0 × 2^−4 is 0x3D800000.)

= 43750000
= 0x43750000
hint: 245 = 11110101 = 1.1110101 × 2^7.
hint: Exponent 7 + 127 = 134 = `10000110`, fraction `1110101` then zeros.

> `0 10000110 1110101 0000...` = `0100 0011 0111 0101 0000 ...` = 0x43750000.
```

```quiz
Parts (b) to (d). Read 0x43750000 (245) and 0x3D800000 (0.0625) as two's complement integers and compare them. Then do the same with a two's complement exponent instead of a bias: 245 becomes 0x03F50000 (exponent field `00000111`) and 0.0625 becomes 0x7E000000 (exponent field `11111100`, which is −4). In which case does the integer comparison get the order right?

- [x] Only with the bias.
- [ ] Only with two's complement exponents. :: The exponent −4 becomes `11111100`, and sitting below the sign bit those bits read as a big positive integer.
- [ ] In both cases: both sign bits are 0. :: The sign bit only settles negative against positive. Here the exponent fields decide, and they read differently in the two schemes.
- [ ] In neither case. :: With the bias it works: a bigger exponent is a bigger unsigned field, so a bigger float is a bigger integer.

> With the bias, 245's exponent field (134) is larger than 0.0625's (123), so 245's bits are the larger integer: the comparison is right. With a two's complement exponent, −4 is stored as `11111100`, which looks huge, so 0.0625's bits (0x7E000000) beat 245's (0x03F50000): wrong. This is the real reason for the bias. In Lecture 11 the instructor said the bias "makes comparing the entire number a little easier".
```

```quiz
Part (e): why is it convenient for integer comparison to work on floats?

- [ ] It lets floats use more exponent bits than an integer has room for. :: The exponent width is fixed by the format. Comparison doesn't change it.
- [x] The integer comparator, with no new hardware, can sort floats.
- [ ] It makes float addition skip the alignment step. :: Adding still needs the exponents lined up. Only comparing gets the shortcut.
- [ ] It turns every float into an exact integer. :: The bits are only *compared* as an integer. Their value is still a float.

> A processor already has fast integer compare and set-less-than hardware (the ALU from earlier in this module). If floats sort the same way as their bit patterns read as integers, that hardware can compare and sort positive floats directly, with no separate float comparator.
```

## BCD

**Binary coded decimal** (BCD) stores each decimal digit in its own 4 bits. 42 is `0100 0010`: a 4, then a 2. The codes `1010` to `1111` are never used.

```quiz
**From DDCA Question 5.2:** "Binary coded decimal (BCD) representation uses four bits to encode each decimal digit. For example, 42₁₀ is represented as 01000010_BCD. Explain in words why processors might use BCD representation."

Pick the best answer, then compare your own words with the model answer.

- [ ] BCD needs fewer bits than binary for the same number. :: It needs more: 99 takes 8 bits in BCD but 7 in binary, because six codes per digit go unused.
- [ ] BCD adders are simpler than binary adders. :: A BCD adder is a binary adder plus a correction step (see below), so it is more complex.
- [x] Decimal values like 0.01 stay exact, and display easily.
- [ ] BCD has a separate sign bit, so negative numbers are easy. :: Nothing in BCD gives it a sign bit. Its benefit is decimal digits, not signs.

> Model answer: binary fractions cannot represent most decimal fractions exactly (0.01 is a repeating binary fraction), so money calculations drift by fractions of a cent. BCD keeps every decimal digit exact. Each 4-bit group is also one digit, ready for a display or a printout without a binary-to-decimal conversion. From Lecture 11 (Oct 15): the 2008 IEEE 754 standard added decimal floating point for the same reason, because "banks hate it when they lose a penny".
```

Adding BCD digits starts with a normal 4-bit add. If the sum is 9 or less, it is already a correct digit. If it is 10 or more, it has landed in the unused codes or beyond. Adding 6 skips the six unused codes, which makes the carry come out and leaves the right digit:

```text
  7 + 5 = 12 = 0 1100     (not a BCD digit)
        + 6  = 1 0010     carry 1, digit 2  -> "12"
```

```code
title: A one-digit BCD adder
lang: sv
hint: Press Check. The starter is a plain binary adder, so 7 + 5 gives the code `1100`, which is not a digit.
hint: Form the 5-bit sum `t = a + b + cin`. If `t` is more than 9, add 6 and set the carry out.
hint: `assign t = a + b + cin;`, `assign cout = (t > 5'd9);`, `assign s = cout ? t[3:0] + 4'd6 : t[3:0];`
Write `bcd_digit`: `a` and `b` are BCD digits (0 to 9) and `cin` a carry in. `s` is the BCD digit of the sum and `cout` the carry to the next digit.

~~~starter
module bcd_digit(input logic [3:0] a, b, input logic cin,
                 output logic [3:0] s, output logic cout);
  assign {cout, s} = a + b + cin;
endmodule
~~~
~~~check
logic [3:0] a, b, s;
logic cin, cout;
bcd_digit dut(.a(a), .b(b), .cin(cin), .s(s), .cout(cout));
initial begin
  a = 4'd3; b = 4'd4; cin = 0; #1
  `CHECK("a=3 b=4 cin=0: s", s, 4'd7)
  `CHECK("a=3 b=4 cin=0: cout", cout, 1'b0)
  a = 4'd7; b = 4'd5; cin = 0; #1
  `CHECK("a=7 b=5 cin=0: s", s, 4'd2)
  `CHECK("a=7 b=5 cin=0: cout", cout, 1'b1)
  a = 4'd9; b = 4'd9; cin = 1; #1
  `CHECK("a=9 b=9 cin=1 (19): s", s, 4'd9)
  `CHECK("a=9 b=9 cin=1 (19): cout", cout, 1'b1)
  a = 4'd5; b = 4'd4; cin = 1; #1
  `CHECK("a=5 b=4 cin=1 (10): s", s, 4'd0)
  `CHECK("a=5 b=4 cin=1 (10): cout", cout, 1'b1)
  a = 4'd4; b = 4'd5; cin = 0; #1
  `CHECK("a=4 b=5 cin=0 (9): cout", cout, 1'b0)
  $finish;
end
~~~
~~~solution
module bcd_digit(input logic [3:0] a, b, input logic cin,
                 output logic [3:0] s, output logic cout);
  logic [4:0] t;
  assign t = a + b + cin;
  assign cout = (t > 5'd9);
  assign s = cout ? t[3:0] + 4'd6 : t[3:0];
endmodule
~~~
```

```code
title: An 8-bit BCD adder
lang: sv
hint: Press Check. The starter's two digit adders are not connected: the low digit's carry never reaches the high digit.
hint: Chain them like a ripple-carry adder: the low digit's `cout` is the high digit's `cin`.
hint: `bcd_digit lo(.a(a[3:0]), .b(b[3:0]), .cin(cin), .s(s[3:0]), .cout(c0));` and `bcd_digit hi(.a(a[7:4]), .b(b[7:4]), .cin(c0), .s(s[7:4]), .cout(cout));`
**From DDCA Question 5.3:** "Design hardware to add two 8-bit unsigned BCD numbers (see Question 5.2). Sketch a schematic for your design, and write an HDL module for the BCD adder. The inputs are A, B, and Cin, and the outputs are S and Cout. Cin and Cout are 1-bit carries and A, B, and S are 8-bit BCD numbers."

The one-digit adder is in the editor. Fix `bcdadd_8`, built from two of them.

~~~starter
module bcd_digit(input logic [3:0] a, b, input logic cin,
                 output logic [3:0] s, output logic cout);
  logic [4:0] t;
  assign t = a + b + cin;
  assign cout = (t > 5'd9);
  assign s = cout ? t[3:0] + 4'd6 : t[3:0];
endmodule

module bcdadd_8(input logic [7:0] a, b, input logic cin,
                output logic [7:0] s, output logic cout);
  logic c0;
  bcd_digit lo(.a(a[3:0]), .b(b[3:0]), .cin(cin), .s(s[3:0]), .cout(c0));
  bcd_digit hi(.a(a[7:4]), .b(b[7:4]), .cin(1'b0), .s(s[7:4]), .cout(cout));
endmodule
~~~
~~~check
logic [7:0] a, b, s;
logic cin, cout;
bcdadd_8 dut(.a(a), .b(b), .cin(cin), .s(s), .cout(cout));
initial begin
  a = 8'h42; b = 8'h35; cin = 0; #1
  `CHECK("42 + 35: s", s, 8'h77)
  `CHECK("42 + 35: cout", cout, 1'b0)
  a = 8'h19; b = 8'h01; cin = 0; #1 `CHECK("19 + 01: s", s, 8'h20)
  a = 8'h58; b = 8'h67; cin = 0; #1
  `CHECK("58 + 67: s", s, 8'h25)
  `CHECK("58 + 67: cout (125)", cout, 1'b1)
  a = 8'h99; b = 8'h00; cin = 1; #1
  `CHECK("99 + 00 + cin: s", s, 8'h00)
  `CHECK("99 + 00 + cin: cout (100)", cout, 1'b1)
  $finish;
end
~~~
~~~solution
module bcd_digit(input logic [3:0] a, b, input logic cin,
                 output logic [3:0] s, output logic cout);
  logic [4:0] t;
  assign t = a + b + cin;
  assign cout = (t > 5'd9);
  assign s = cout ? t[3:0] + 4'd6 : t[3:0];
endmodule

module bcdadd_8(input logic [7:0] a, b, input logic cin,
                output logic [7:0] s, output logic cout);
  logic c0;
  bcd_digit lo(.a(a[3:0]), .b(b[3:0]), .cin(cin), .s(s[3:0]), .cout(c0));
  bcd_digit hi(.a(a[7:4]), .b(b[7:4]), .cin(c0), .s(s[7:4]), .cout(cout));
endmodule
~~~
```

In hex notation the BCD number 42 is `8'h42`: each hex digit is one BCD digit, which is why the check reads so naturally.

## Recap

- To write a negative Qa.b number: write the positive one, invert, and add 1 at the LSB. To read one: the top column is −2^(a−1).
- A float's hex comes from sign, exponent + 127 and fraction without the hidden 1, grouped in fours.
- A number much smaller than the other shifts out completely when two floats are added.
- The bias makes positive floats sort like integers. A two's complement exponent would break that.
- BCD keeps decimal digits exact. A BCD digit adder is a binary adder that adds 6 when the sum passes 9.
