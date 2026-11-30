# Reversing the sign, and subtracting by adding

```video
lKTsv6iVxV4 | Binary: Plusses & Minuses (Why We Use Two's Complement) - Computerphile · Computerphile · 16 min
```

By the end of this lesson you can reverse the sign of a two's complement number, write any decimal number in N-bit two's complement (or say it doesn't fit), and build a subtractor out of an adder.

## Step 1: Invert the bits, then add 1

In [Two's complement](#/m1-sign-2) you found −5 by working out −8 + 3. There is a faster way to turn a number into its negative. **Reversing the sign** takes two steps:

1. **Invert** every bit: each 0 becomes 1 and each 1 becomes 0.
2. **Add 1**.

From Lecture 1 (Sep 10), slide 41, reversing the sign of 3:

```text
  3        = 0011
  invert   = 1100
  add 1    = 1101    check: -8 + 4 + 1 = -3
```

The same two steps take −3 back to 3: 1101 → 0010 → 0011. You never "undo" anything. Invert and add 1 works in both directions.

**Why it works.** Add a number to its inverted copy: 0011 + 1100 = 1111. Every column has one 1 and one 0, so there are no carries, and the sum is always all 1s. All 1s is −1. So (inverted a) = −a − 1, and adding 1 gives −a.

This used to be called "taking the two's complement". The course avoids that name, because "two's complement" also names the whole number system, and the two get mixed up. Here it is "reversing the sign".

In SystemVerilog, `~` on a bus inverts every wire at once, and `+ 4'd1` adds 1:

```systemverilog
assign y = ~a + 4'd1;   // 4-bit: reverse the sign of a
```

```quiz
**From Lecture 1 (Sep 10), slide 42.** Reverse the sign of 6, which is 0110 in 4 bits. Give the 4-bit result.

= 1010
hint: Invert first: every 0 becomes 1 and every 1 becomes 0.
hint: 0110 inverted is 1001. Now add 1.

> Invert 0110 to get 1001, then add 1 to get 1010. Check it with the weights: −8 + 2 = −6.
```

```code
title: Reverse the sign of an 8-bit number
lang: sv
hint: The 4-bit version above is `~a + 4'd1`. The 8-bit one has the same shape.
hint: The constant 1 should be 8 bits wide too: `8'd1`.
hint: `assign y = ~a + 8'd1;`
Write the module `negate8`: `y` is `a` with its sign reversed, for 8-bit two's complement numbers. The starter only inverts. Press Check to see that it is off by one in every row.

The check shows bits as unsigned, so −5 in 8 bits shows as `251 (binary 11111011)`.

~~~starter
module negate8(input logic [7:0] a, output logic [7:0] y);
  assign y = ~a;
endmodule
~~~
~~~check
logic [7:0] a, y;
negate8 dut(.a(a), .y(y));
initial begin
  a = 8'b0000_0101; #1 `CHECK("a=0000_0101 (5)", y, 8'b1111_1011)
  a = 8'b1111_1011; #1 `CHECK("a=1111_1011 (-5)", y, 8'b0000_0101)
  a = 8'b0110_0100; #1 `CHECK("a=0110_0100 (100)", y, 8'b1001_1100)
  a = 8'b1111_1111; #1 `CHECK("a=1111_1111 (-1)", y, 8'b0000_0001)
  a = 8'b0000_0000; #1 `CHECK("a=0000_0000 (0)", y, 8'b0000_0000)
  $finish;
end
~~~
~~~solution
module negate8(input logic [7:0] a, output logic [7:0] y);
  assign y = ~a + 8'd1;
endmodule
~~~
```

## Step 2: Reading a negative number, and the one that won't flip

Reversing the sign also gives a quick way to **read** a negative number. Find its positive partner, then put a minus in front. From Lecture 1 (Sep 10), slide 42: what is the two's complement number 1001?

```text
  1001       top bit 1, so it is negative
  invert   = 0110
  add 1    = 0111 = 7      so 1001 = -7
```

The weights agree: −8 + 1 = −7.

Zero is fine too: 0000 → 1111 → 1 0000. Only four wires exist, so the carry falls off, and the result is 0000. Zero is its own negative, as it should be.

```quiz
Reverse the sign of 1000 (−8) in 4 bits. What do you get?

- [ ] 0111, which is +7, the closest number that fits. :: That is only the first step, invert. You still have to add 1: 0111 + 1 = 1000.
- [ ] 0000, because the carry out of the top falls off. :: There is no carry out here. 0111 + 1 = 1000 fits in four bits.
- [x] 1000 again, because +8 does not fit in 4 bits.
- [ ] 1111, which is −1, the nearest negative value. :: Inverting 1000 gives 0111, not 1111, and adding 1 gives 1000.

> Invert 1000 to get 0111, then add 1 to get 1000: the same pattern you started with. The right answer, +8, is outside the 4-bit range of −8 to 7, so it can't come out. In Lecture 1 the instructor calls it a special number: the most negative value gives itself back, for any number of bits. (Zero gives itself back too, but for zero that is the right answer.)
```

```code
title: Which numbers are their own negative?
lang: sv
hint: You have found two patterns that come back unchanged when you reverse the sign: 0000 and 1000.
hint: Both have 000 in the lower three bits, and no other pattern does. The top bit can be anything.
hint: `assign same = ~a[2] & ~a[1] & ~a[0];`
Write the module `self_neg`: `same` is 1 when reversing the sign of the 4-bit number `a` gives back the same pattern. The check tries all 16 patterns.

~~~starter
module self_neg(input logic [3:0] a, output logic same);
  assign same = ~a[3] & ~a[2] & ~a[1] & ~a[0];
endmodule
~~~
~~~check
logic [3:0] a;
logic same;
self_neg dut(.a(a), .same(same));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i; #1 `CHECK($sformatf("a=%b", a), same, (i == 0 || i == 8))
  end
  $finish;
end
~~~
~~~solution
module self_neg(input logic [3:0] a, output logic same);
  assign same = ~a[2] & ~a[1] & ~a[0];
endmodule
~~~
```

## Step 3: Decimal to N-bit two's complement

To write a decimal number in 8-bit two's complement:

1. **Check it fits.** The 8-bit range is −128 to 127. Anything outside **overflows**: no 8-bit pattern means it.
2. **Positive:** write it in unsigned binary with 8 bits. The top bit comes out 0.
3. **Negative:** write the positive version, then reverse the sign.

Worked example, −20:

```text
  fits?          -128 <= -20 <= 127, yes
  +20          = 0001 0100
  invert       = 1110 1011
  add 1        = 1110 1100     check: -128 + 64 + 32 + 8 + 4 = -20
```

And 100 is 0110 0100, straight from unsigned, because it fits and is positive.

```code
title: From DDCA Exercise 1.29 (a)-(d)
lang: sv
hint: For the negative ones, write the positive number in 8 bits first, then invert and add 1.
hint: 63 is 0011 1111, so −63 is 1100 0000 + 1. For −128, the positive 128 doesn't fit, but its unsigned pattern 1000 0000 inverts to 0111 1111, and adding 1 gives it back.
hint: `ra = 8'b0010_1010`, `rb = 8'b1100_0001`, `rc = 8'b0111_1100`, `rd = 8'b1000_0000`.
"Convert the following decimal numbers to 8-bit two's complement numbers or indicate that the decimal number would overflow the range. (a) 42₁₀ (b) −63₁₀ (c) 124₁₀ (d) −128₁₀ (e) 133₁₀"

Write the module `ex1_29` with one 8-bit output per part: `ra` for (a), `rb` for (b), `rc` for (c), `rd` for (d). Part (e) comes after this block. The check shows bits as unsigned.

~~~starter
module ex1_29(output logic [7:0] ra, rb, rc, rd);
  assign ra = 8'b0010_1010;
  assign rb = 8'b1011_1111;
  assign rc = 8'b0000_0000;
  assign rd = 8'b0000_0000;
endmodule
~~~
~~~check
logic [7:0] ra, rb, rc, rd;
ex1_29 dut(.ra(ra), .rb(rb), .rc(rc), .rd(rd));
initial begin
  #1
  `CHECK("(a) 42", ra, 8'b0010_1010)
  `CHECK("(b) -63", rb, 8'b1100_0001)
  `CHECK("(c) 124", rc, 8'b0111_1100)
  `CHECK("(d) -128", rd, 8'b1000_0000)
  $finish;
end
~~~
~~~solution
module ex1_29(output logic [7:0] ra, rb, rc, rd);
  assign ra = 8'b0010_1010;
  assign rb = 8'b1100_0001;
  assign rc = 8'b0111_1100;
  assign rd = 8'b1000_0000;
endmodule
~~~
```

The starter's (b), 1011 1111, is −63 in sign/magnitude. In two's complement those bits are −65.

```quiz
**From DDCA Exercise 1.29 (e).** Convert 133₁₀ to an 8-bit two's complement number, or say that it overflows.

- [ ] 1000 0101, because 133 = 128 + 4 + 1 in unsigned binary. :: Those bits are right for unsigned. But in two's complement the top bit is worth −128, so they read as −123.
- [ ] 0111 1111, because 127 is the closest number that fits. :: A conversion never rounds to the nearest value. If the number is out of range, it has no pattern at all.
- [ ] 0000 0101, because the 128 column falls off the end. :: Nothing falls off when you just write a number down. Dropping the 128 would give 5, a different number.
- [x] It overflows: 8-bit two's complement stops at 127.

> The 8-bit range is −128 to 127. 133 is bigger than 127, so no 8-bit two's complement pattern means 133: it overflows. The tempting answer 1000 0101 is 133 as **unsigned**, but as two's complement it is −128 + 4 + 1 = −123.
```

## Step 4: Subtracting by adding

To subtract, add the negative: a − b = a + (−b). And −b is just b with its sign reversed. So a subtractor is a sign-reverser feeding an adder, with no separate subtracting circuit. From Lecture 1 (Sep 10), slide 44, 3 − 5:

```text
  5 = 0101  ->  invert 1010  ->  add 1  ->  1011 = -5

     0011    (3)
   + 1011    (-5)
   ------
     1110    = -8 + 4 + 2 = -2
```

You already know a small case of this. Subtracting 1 is adding −1, and −1 is 1111:

```systemverilog
assign y = a + 4'b1111;   // y = a - 1, for any 4-bit a
```

Try it: 0101 + 1111 = 1 0100, and the four wires keep 0100 = 4. For a full subtractor, put the negated `b` where the 1111 is. The parentheses make the sign reversal happen first.

```code
title: A 4-bit subtractor
lang: sv
hint: Replace the constant with "b with its sign reversed".
hint: Reversing the sign of `b` is `~b + 4'd1`. Put it in parentheses.
hint: `assign d = a + (~b + 4'd1);`
Write the module `sub4`: `d` is `a − b`, for 4-bit two's complement numbers. Use the adder `+` and the sign reversal from Step 1. The check shows bits as unsigned.

~~~starter
module sub4(input logic [3:0] a, b, output logic [3:0] d);
  assign d = a + 4'b1111;
endmodule
~~~
~~~check
logic [3:0] a, b, d;
sub4 dut(.a(a), .b(b), .d(d));
initial begin
  a = 4'b0011; b = 4'b0101; #1 `CHECK("3 - 5: a=0011 b=0101", d, 4'b1110)
  a = 4'b0111; b = 4'b0010; #1 `CHECK("7 - 2: a=0111 b=0010", d, 4'b0101)
  a = 4'b1110; b = 4'b1101; #1 `CHECK("-2 - (-3): a=1110 b=1101", d, 4'b0001)
  a = 4'b0000; b = 4'b0110; #1 `CHECK("0 - 6: a=0000 b=0110", d, 4'b1010)
  a = 4'b0100; b = 4'b0001; #1 `CHECK("4 - 1: a=0100 b=0001", d, 4'b0011)
  $finish;
end
~~~
~~~solution
module sub4(input logic [3:0] a, b, output logic [3:0] d);
  assign d = a + (~b + 4'd1);
endmodule
~~~
```

```quiz
A classmate writes the subtractor as `assign d = a + ~b;`, leaving out the `+ 4'd1`. What does their circuit output?

- [ ] Exactly a − b, because inverting already makes b negative. :: Inverting alone gives −b − 1, not −b. For b = 0101 (5), ~b is 1010, which is −6.
- [x] a − b − 1, one less than the right answer in every row.
- [ ] a − b when b is positive, and garbage when b is negative. :: Inverting gives −b − 1 for every b, positive or negative, so the error is the same in every row.
- [ ] a + b, because the adder ignores the inverted bits. :: The adder adds whatever bits arrive. It gets ~b, so the inversion does change the answer.

> In Step 1, a number plus its inverted copy is always 1111 = −1, so ~b = −b − 1. Then a + ~b = a − b − 1: off by one in every row. The `+ 4'd1` is what turns "inverted" into "negative".
```

## Step 5: Put it together

**From DDCA Exercise 1.61 (a)-(b).** "Convert the following decimal numbers to 6-bit two's complement binary numbers and subtract them. Indicate whether the difference overflows a 6-bit result. (a) 18₁₀ − 12₁₀ (b) 30₁₀ − 9₁₀"

In 6 bits the range is −32 to 31, so every number here fits. Worked (a): 18 = 010010 and 12 = 001100. Reverse the sign of 12: 110011 + 1 = 110100. Then:

```text
    010010    (18)
  + 110100    (-12)
  --------
  1 000110    six wires keep 000110 = 6
```

Neither (a) nor (b) overflows, because both true answers fit between −32 and 31. The next lesson shows how a circuit can tell when a result doesn't fit.

```code
title: A 6-bit subtractor for Exercise 1.61
lang: sv
hint: It is the 4-bit subtractor with every width changed to 6.
hint: The constant 1 must be 6 bits too: `6'd1`.
hint: `assign d = a + (~b + 6'd1);`
Write the module `sub6`: `d` is `a − b` for 6-bit two's complement numbers. The check runs Exercise 1.61 (a) and (b), and one case with a negative answer. It shows bits as unsigned.

~~~starter
module sub6(input logic [5:0] a, b, output logic [5:0] d);
  assign d = a + b;
endmodule
~~~
~~~check
logic [5:0] a, b, d;
sub6 dut(.a(a), .b(b), .d(d));
initial begin
  a = 6'b010010; b = 6'b001100; #1 `CHECK("(a) 18 - 12: a=010010 b=001100", d, 6'b000110)
  a = 6'b011110; b = 6'b001001; #1 `CHECK("(b) 30 - 9: a=011110 b=001001", d, 6'b010101)
  a = 6'b001001; b = 6'b011110; #1 `CHECK("9 - 30: a=001001 b=011110", d, 6'b101011)
  $finish;
end
~~~
~~~solution
module sub6(input logic [5:0] a, b, output logic [5:0] d);
  assign d = a + (~b + 6'd1);
endmodule
~~~
```

```quiz
In the worked example, 010010 + 110100 gives seven columns of result, 1 000110. What happens to the leftmost 1, and is the answer still right?

- [ ] It shows that the answer overflowed, so 000110 is wrong. :: The true answer, 6, fits in 6 bits, and 000110 is 6. A carry out of the top does not mean a signed answer is wrong.
- [ ] It is the sign bit of the answer, so the result is negative. :: The sign bit is the top bit of the six bits kept, here 0. The seventh bit is not part of the number.
- [ ] It must be added back into the bottom column to fix the sum. :: Nothing is added back. 000110 is already 6, the right answer.
- [x] It falls off (`d` has 6 wires), and 000110 = 6 is correct.

> `d` has six wires, so the seventh bit has nowhere to go and is dropped. The six bits kept, 000110, are 6, which is 18 − 12. In two's complement that carry out is normal and harmless when you add numbers of opposite signs. The next lesson shows what really signals a wrong answer.
```

## Recap

- Reverse the sign of a two's complement number: invert every bit, then add 1. The same steps go both ways (3 → −3 → 3). The old name is "taking the two's complement".
- In SystemVerilog: `~a + 4'd1`. Inverting alone gives −a − 1.
- The most negative number (1000 in 4 bits) gives itself back, because its positive partner doesn't fit.
- Decimal to N-bit two's complement: check it fits in [−2^(N−1), 2^(N−1) − 1], write positives as unsigned, and reverse the sign for negatives.
- Subtraction is adding the negative: a − b = a + (~b + 1). One adder does both jobs.
