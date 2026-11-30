# Course practice: negative numbers

More practice on the whole unit: sign/magnitude, two's complement, reversing the sign, signed overflow and extension. Most questions are official ones from the DDCA Chapter 1 problem set, labelled with their exercise number. The rest are new.

Remember that a code block's check shows every bit pattern as an unsigned number: −1 in 4 bits shows as `15 (binary 1111)`.

## Ranges in three systems

From Lecture 1 (Sep 10), slide 45, the number-system comparison for N bits:

```text
system              range
unsigned            [0, 2^N - 1]
sign/magnitude      [-(2^(N-1) - 1), 2^(N-1) - 1]
two's complement    [-2^(N-1), 2^(N-1) - 1]
```

```code
title: From DDCA Exercise 1.9
lang: sv
hint: The largest unsigned number is all 1s. In both signed systems the largest number has sign bit 0.
hint: For both signed systems, the largest is 0 followed by fifteen 1s. In hex that is `16'h7FFF`.
hint: `u = 16'hFFFF`, `tc = 16'h7FFF`, `sm = 16'h7FFF`.
"What is the largest 16-bit binary number that can be represented with (a) unsigned numbers? (b) two's complement numbers? (c) sign/magnitude numbers?"

Write the module `ex1_9` whose 16-bit outputs are those three bit patterns: `u` for (a), `tc` for (b), `sm` for (c). You may write them in binary or hex.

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

Answers: (a) 2^16 − 1 = 65535, (b) 2^15 − 1 = 32767, (c) 2^15 − 1 = 32767. Both signed systems top out at the same number, because their positive halves are identical.

```code
title: From DDCA Exercise 1.11
lang: sv
hint: The smallest unsigned number is 0. In both signed systems the most negative number has sign bit 1.
hint: Two's complement: 1 followed by all 0s (the −32768 column alone). Sign/magnitude: 1 followed by the largest magnitude, all 1s.
hint: `u = 16'h0000`, `tc = 16'h8000`, `sm = 16'hFFFF`.
"What is the smallest (most negative) 16-bit binary number that can be represented with (a) unsigned numbers? (b) two's complement numbers? (c) sign/magnitude numbers?"

Write the module `ex1_11` whose 16-bit outputs are those three bit patterns: `u` for (a), `tc` for (b), `sm` for (c).

~~~starter
module ex1_11(output logic [15:0] u, tc, sm);
  assign u  = 16'h0000;
  assign tc = 16'hFFFF;
  assign sm = 16'h8000;
endmodule
~~~
~~~check
logic [15:0] u, tc, sm;
ex1_11 dut(.u(u), .tc(tc), .sm(sm));
initial begin
  #1
  `CHECK("(a) unsigned", u, 16'h0000)
  `CHECK("(b) two's complement", tc, 16'h8000)
  `CHECK("(c) sign/magnitude", sm, 16'hFFFF)
  $finish;
end
~~~
~~~solution
module ex1_11(output logic [15:0] u, tc, sm);
  assign u  = 16'h0000;
  assign tc = 16'h8000;
  assign sm = 16'hFFFF;
endmodule
~~~
```

Answers: (a) 0, (b) −2^15 = −32768, (c) −(2^15 − 1) = −32767. The starter swapped (b) and (c): FFFF is −1 in two's complement, and 8000 is −0 in sign/magnitude.

```quiz
Using the table above: which 4-bit patterns have the **same** value in all three systems? Select all that apply. (New question.)

- [x] 0000
- [x] 0101
- [ ] 1000 :: Unsigned 8, sign/magnitude −0, two's complement −8. Three different values.
- [ ] 1111 :: Unsigned 15, sign/magnitude −7, two's complement −1. Three different values.

> When the top bit is 0, all three systems read the number the same way: the sign is plus and the lower bits are an ordinary unsigned number. So 0000 is 0 and 0101 is 5 everywhere. When the top bit is 1, the three systems disagree.
```

```quiz
The same four wires hold 1101. What does it mean as unsigned, as sign/magnitude, and as two's complement? (New question.)

- [ ] 13, −5 and −5 :: Sign/magnitude is right (sign 1, magnitude 101 = 5), but two's complement is −8 + 4 + 1 = −3.
- [x] 13, −5 and −3
- [ ] 13, −3 and −5 :: These are swapped. Sign/magnitude reads 101 as the size, 5. Two's complement starts at −8 and adds 5.
- [ ] 13, −3 and −3 :: Two's complement is −3, but sign/magnitude is −5: the magnitude bits are 101.

> Unsigned: 8 + 4 + 1 = 13. Sign/magnitude: the sign bit is 1 and the magnitude 101 is 5, so −5. Two's complement: −8 + 4 + 1 = −3. One pattern, three values, and only the rule decides.
```

## Reading signed numbers

These two exercises use the same bits. Exercise 1.21 reads them as two's complement and Exercise 1.23 as sign/magnitude.

**From DDCA Exercise 1.21.** "Convert the following two's complement binary numbers to decimal. (a) 1010₂ (b) 110110₂ (c) 01110000₂ (d) 10011111₂"

**From DDCA Exercise 1.23.** "Repeat Exercise 1.21, assuming that the binary numbers are in sign/magnitude form rather than two's complement representation."

```quiz
**Exercise 1.21 (b):** 110110₂ as two's complement, in decimal.

= -10
hint: It has 6 bits, so the top column weighs −32.
hint: −32 + 16 + 4 + 2.

> The columns weigh −32, 16, 8, 4, 2, 1. The 1s are in −32, 16, 4 and 2: −32 + 16 + 4 + 2 = −10. Or reverse the sign: 001001 + 1 = 001010 = 10, so the number is −10.
```

```quiz
**Exercise 1.21 (d):** 10011111₂ as two's complement, in decimal.

= -97
hint: 8 bits, so the top column weighs −128.
hint: −128 + 16 + 8 + 4 + 2 + 1.

> −128 + 31 = −97. Part (c), 01110000, has top bit 0, so it is 64 + 32 + 16 = 112 in both exercises.
```

```quiz
**Exercise 1.23 (b):** 110110₂ as sign/magnitude, in decimal.

= -22
hint: The first bit is the sign. The other five bits are the magnitude.
hint: The magnitude is 10110.

> The sign bit is 1, so it is negative. The magnitude 10110 is 16 + 4 + 2 = 22. So −22, where two's complement gave −10.
```

```quiz
**Exercise 1.23 (d):** 10011111₂ as sign/magnitude, in decimal.

= -31
hint: Sign bit 1. The magnitude is the other seven bits, 001 1111.

> The magnitude 001 1111 is 31, and the sign bit is 1, so −31. Two's complement read the same bits as −97.
```

## Number lines

**From DDCA Exercise 1.51.** "Draw a number line analogous to Figure 1.11 for 2-bit unsigned, two's complement, and sign/magnitude numbers."

Figure 1.11 puts each bit pattern above its value on a line of numbers. Here is the line for this exercise, with one row filled in:

```text
value:              -2    -1     0     1     2     3
unsigned:                       00    01    10    11
two's complement:    ?     ?     ?     ?
sign/magnitude:            ?     ?     ?
```

```quiz
On the 2-bit **two's complement** line, which pattern sits at −2?

= 10
hint: In 2 bits the columns weigh −2 and 1.
hint: Which pattern has only the −2 column set?

> The columns weigh −2 and 1, so 10 = −2, 11 = −1, 00 = 0 and 01 = 1. The whole figure:
>
> ~~~text
> value:              -2    -1     0     1     2     3
> unsigned:                       00    01    10    11
> two's complement:   10    11    00    01
> sign/magnitude:           11   00,10   01
> ~~~
>
> Sign/magnitude has only three values (−1, 0, 1), because 00 and 10 both sit at 0. Two's complement uses that pattern for −2 instead.
```

## Adding and subtracting

**From DDCA Exercise 1.53.** "Perform the following additions of unsigned binary numbers. Indicate whether the sum overflows an 8-bit result. (a) 10011001₂ + 01000100₂ (b) 11010010₂ + 10110110₂"

**From DDCA Exercise 1.55.** "Repeat Exercise 1.53, assuming that the binary numbers are in two's complement form."

```code
title: Exercises 1.53 and 1.55 in one adder
lang: sv
hint: `{cout, s} = a + b` gives the sum and carry out. The overflow line is the one from `ovf4`, with bit 7 as the sign bit.
hint: `cout` answers Exercise 1.53 (unsigned overflow). `ovf` answers Exercise 1.55 (signed overflow).
hint: `assign {cout, s} = a + b;` and `assign ovf = ~(a[7] ^ b[7]) & (s[7] ^ a[7]);`
Write the module `add8f`: the 8-bit sum `s`, the carry out `cout`, and the signed overflow flag `ovf`. The check runs both parts.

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

Part (b) overflows as unsigned (210 + 182 = 392, more than 255) but not as two's complement (−46 + −74 = −120, which fits). Part (a) fits both ways: 153 + 68 = 221 unsigned, and −103 + 68 = −35 signed.

**From DDCA Exercise 1.61 (c)-(d).** "Convert the following decimal numbers to 6-bit two's complement binary numbers and subtract them. Indicate whether the difference overflows a 6-bit result. (c) −28₁₀ − 3₁₀ (d) −16₁₀ − 21₁₀"

Subtraction has its own overflow rule. Taking away a negative number moves you up, and taking away a positive number moves you down. So `a − b` pushes away from zero only when `a` and `b` have **different** signs: −16 − 21 goes further below zero, like adding two negatives. When the signs are the same, as in 5 − 7, the two partly cancel, just like adding a positive and a negative, so the answer always fits. So subtraction overflows only when `a` and `b` have different signs **and** the difference's sign differs from `a`'s.

```code
title: A 6-bit subtractor with an overflow flag
lang: sv
hint: The difference is `a + (~b + 6'd1)`, as in `sub6`.
hint: Overflow: the signs of `a` and `b` differ (XOR), AND the sign of `d` differs from `a`'s (XOR).
hint: `assign ovf = (a[5] ^ b[5]) & (d[5] ^ a[5]);`
Write the module `sub6v`: `d` is `a − b` for 6-bit two's complement numbers, and `ovf` is 1 when the true difference doesn't fit. The check runs (c) and (d) with the inputs already converted, plus 0 − (−32).

~~~starter
module sub6v(input logic [5:0] a, b, output logic [5:0] d, output logic ovf);
  assign d = a + (~b + 6'd1);
  assign ovf = 1'b0;
endmodule
~~~
~~~check
logic [5:0] a, b, d;
logic ovf;
sub6v dut(.a(a), .b(b), .d(d), .ovf(ovf));
initial begin
  a = 6'b100100; b = 6'b000011; #1 `CHECK("(c) -28 - 3: d", d, 6'b100001) `CHECK("(c) ovf", ovf, 1'b0)
  a = 6'b110000; b = 6'b010101; #1 `CHECK("(d) -16 - 21: d", d, 6'b011011) `CHECK("(d) ovf", ovf, 1'b1)
  a = 6'b000000; b = 6'b100000; #1 `CHECK("0 - (-32): ovf", ovf, 1'b1)
  a = 6'b000101; b = 6'b000111; #1 `CHECK("5 - 7: d", d, 6'b111110) `CHECK("5 - 7: ovf", ovf, 1'b0)
  $finish;
end
~~~
~~~solution
module sub6v(input logic [5:0] a, b, output logic [5:0] d, output logic ovf);
  assign d = a + (~b + 6'd1);
  assign ovf = (a[5] ^ b[5]) & (d[5] ^ a[5]);
endmodule
~~~
```

(c) is −31, which fits. (d) is −37, below −32, so it overflows and the six bits read +27. The extra case 0 − (−32) = 32 also overflows. It is why you can't just apply the addition rule to `a` and the negated `b`: −32 has no positive partner, so the negated `b` is −32 again, and the addition rule would see mixed signs and miss the overflow.

```quiz
Which of these 4-bit two's complement sums overflow? Select all that apply. (New question.)

- [x] 0110 + 0011
- [x] 1100 + 1011
- [ ] 0111 + 1001 :: 7 + (−7) = 0. A positive plus a negative never overflows, even though this one carries out of the top.
- [ ] 1111 + 1110 :: −1 + (−2) = −3, which fits. The sum is 1 1101, and the four bits kept, 1101, are −3. The carry out doesn't matter.

> 0110 + 0011 is 6 + 3 = 9, more than 7: the output 1001 reads as −7. 1100 + 1011 is −4 + (−5) = −9, less than −8: the output 0111 reads as +7. In both, the inputs share a sign and the sum has the other one. The other two sums are right, even though both carry out of the top.
```

## Absolute value

A new circuit that uses the whole unit. The **absolute value** of a number is its size without the sign: |−5| = 5 and |5| = 5. For a two's complement number, reverse the sign if it is negative and leave it alone if not.

You can do that with no choice at all, using XOR. From [NAND, NOR, XOR and XNOR](#/m1-gate-3), `x ^ 1` is `~x` and `x ^ 0` is `x`. On two buses, `^` works column by column, just as `~` did on a bus. So:

- `a ^ {4{a[3]}}` inverts every bit when `a` is negative (sign bit 1), and changes nothing when it is not.
- Adding `{3'b000, a[3]}` adds 1 when `a` is negative, and 0 when it is not.

Together, a negative `a` gets "invert, add 1", and a positive `a` passes through. Trace a = 1011 (−5): 1011 ^ 1111 = 0100, plus 0001 = 0101 = 5.

There is one catch: |−8| = 8 doesn't fit in 4-bit two's complement. Your circuit should also output `ok`, which is 0 only for that input.

```code
title: Absolute value, with the −8 edge case
lang: sv
hint: The starter has the first bullet (the XOR) but not the second. `y` is the XOR, in parentheses, plus the 0-or-1 from the second bullet.
hint: `ok` is 0 only for the pattern 1000, so it is NOT (a[3] AND NOT a[2] AND NOT a[1] AND NOT a[0]).
hint: `assign y = (a ^ {4{a[3]}}) + {3'b000, a[3]};` and `assign ok = ~(a[3] & ~a[2] & ~a[1] & ~a[0]);`
Write the module `abs4`: `y` is the absolute value of the 4-bit two's complement number `a`, and `ok` is 1 when that absolute value fits in 4-bit two's complement. For a = 1000, `y` should still come out as 1000 (the circuit just reverses the sign), with `ok` = 0. The check tries all 16 values.

~~~starter
module abs4(input logic [3:0] a, output logic [3:0] y, output logic ok);
  assign y = a ^ {4{a[3]}};
  assign ok = 1'b1;
endmodule
~~~
~~~check
logic [3:0] a, y;
logic ok;
abs4 dut(.a(a), .y(y), .ok(ok));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i; #1
    `CHECK($sformatf("a=%b y", a), y, (i < 8) ? 4'(i) : 4'(16 - i))
    `CHECK($sformatf("a=%b ok", a), ok, (i != 8))
  end
  $finish;
end
~~~
~~~solution
module abs4(input logic [3:0] a, output logic [3:0] y, output logic ok);
  assign y = (a ^ {4{a[3]}}) + {3'b000, a[3]};
  assign ok = ~(a[3] & ~a[2] & ~a[1] & ~a[0]);
endmodule
~~~
```
