# Course practice: binary and hexadecimal

Mixed practice for Unit 2: place value, conversions in all three bases, how many bits, and unsigned addition. Official exercises are labelled with where they come from. Try each one before opening the hints.

## From the textbook (DDCA Chapter 1)

```quiz
From DDCA Exercise 1.5 (a): "A classroom has an old clock on the wall whose minute hand broke off. If you can read the hour hand to the nearest 15 minutes, how many bits of information does the clock convey about the time?"

- [ ] 12 bits, one for each of the hours. :: Bits count how many yes/no questions you can answer, not how many hours there are. N bits tell apart 2^N positions.
- [ ] 2 bits, because there are four quarter-hours. :: The hour hand also tells you which of the 12 hours it is. Four quarters is only part of the story.
- [x] About 5.6 bits, from 48 positions.
- [ ] 48 bits, one for each hand position. :: With 48 positions you need only enough bits to number them: 2^5 = 32 is too few and 2^6 = 64 is enough.

> The hand can be in 12 hours × 4 quarters = 48 distinct positions. N bits can name 2^N things, and 2^5 = 32 < 48 < 64 = 2^6, so the clock is worth between 5 and 6 bits. The exact figure is log₂ 48 = 5.58 bits.
```

```quiz
From DDCA Exercise 1.13 (c) and (d): convert the unsigned binary numbers `11110000` and `000100010100111` to decimal. Type the two answers separated by a comma.

= 240,2215
hint: For `11110000`, the 1s are in the 128, 64, 32 and 16 columns.
hint: For the second, count columns from the right: the 1s are in the 1, 2, 4, 32, 128 and 2048 columns.

> `11110000` = 128 + 64 + 32 + 16 = 240. `000100010100111` = 2048 + 128 + 32 + 4 + 2 + 1 = 2215. The leading zeros add nothing. A quick way to check the first one: `1111` followed by four zeros is hex F0, which is 15 × 16 = 240.
```

```quiz
From DDCA Exercise 1.15 (c) and (d): convert the same two binary numbers, `11110000` and `000100010100111`, to hexadecimal. Type the two answers separated by a comma, with no leading zeros.

= F0,8A7
hint: Group the bits in fours starting from the right end. `11110000` is `1111` and `0000`.
hint: The 15-bit number is `000 1000 1010 0111` when grouped from the right. Pad the short group on the left with a 0.

> `1111 0000` is F0. The 15-bit number groups from the right as `000 1000 1010 0111`: the first group is short, so pad it with zeros to `0000`, giving `0 8 A 7`. That is `08A7`, or `8A7` without the leading zero.
```

```quiz
From DDCA Exercise 1.17 (c) and (d): convert the hexadecimal numbers `FFFF` and `D0000000` to decimal. Type the two answers separated by a comma, with no commas inside the numbers.

= 65535,3489660928
hint: `FFFF` is 16 bits of 1s, which is 2^16 - 1.
hint: `D0000000` is 13 × 16^7 = 13 × 268,435,456.

> `FFFF` = 2^16 − 1 = 65,535. `D0000000` = 13 × 16^7 = 13 × 268,435,456 = 3,489,660,928. Only the D is non-zero, so there is a single product to compute.
```

```code
title: From DDCA Exercise 1.19 (d)
lang: sv
hint: Each hex digit becomes four bits. D is `1101` and 0 is `0000`.
hint: `D0000000` has the digit D followed by seven zeros, so you need `1101` followed by 28 zero bits.
hint: `assign y = 32'b1101_0000_0000_0000_0000_0000_0000_0000;`
From DDCA Exercise 1.19 (d): "Repeat Exercise 1.17, but convert to unsigned binary." Write the module `ex119d`: the 32-bit output `y` is hex `D0000000`, written as a binary constant.

~~~starter
module ex119d(output logic [31:0] y);
  assign y = 32'b0;
endmodule
~~~
~~~check
logic [31:0] y;
ex119d dut(.y(y));
initial begin
  #1 `CHECK("y (D0000000)", y, 32'hD000_0000)
  $finish;
end
~~~
~~~solution
module ex119d(output logic [31:0] y);
  assign y = 32'b1101_0000_0000_0000_0000_0000_0000_0000;
endmodule
~~~
```

```quiz
From DDCA Exercise 1.25 (d): convert the decimal number 845 to unsigned binary. Type the bits with no leading zeros. (It does not fit in 8 bits, so it has more than 8.)

= 1101001101
hint: 512 is the largest power of two that fits. What is left?
hint: 845 - 512 = 333. Then 256 fits (77 left), 128 doesn't, 64 fits (13 left), 32 and 16 don't, 8, 4 and 1 fit.
hint: The columns 512, 256, 128, 64, 32, 16, 8, 4, 2, 1 get 1, 1, 0, 1, 0, 0, 1, 1, 0, 1.

> 845 = 512 + 256 + 64 + 8 + 4 + 1, so the bits are `1101001101`. That is 10 bits: 2^9 = 512 ≤ 845 < 1024 = 2^10.
```

```code
title: From DDCA Exercise 1.27
lang: sv
hint: Use the division-by-16 method, or convert to binary first and group in fours.
hint: 42 = 2 × 16 + 10, so `2A`. 63 = 3 × 16 + 15, so `3F`. 229 = 14 × 16 + 5, so `E5`. 845 is `0011 0100 1101` in 12 bits.
hint: `assign a = 8'h2A;` `assign b = 8'h3F;` `assign c = 8'hE5;` `assign d = 12'h34D;`
From DDCA Exercise 1.27: "Repeat Exercise 1.25, but convert to hexadecimal." Write the module `ex127`: the outputs hold the decimal numbers 42, 63, 229 and 845, and you write each as a hex constant. Output `d` is 12 bits wide.

~~~starter
module ex127(output logic [7:0] a, b, c, output logic [11:0] d);
  assign a = 8'h00;
  assign b = 8'h00;
  assign c = 8'h00;
  assign d = 12'h000;
endmodule
~~~
~~~check
logic [7:0] a, b, c;
logic [11:0] d;
ex127 dut(.a(a), .b(b), .c(c), .d(d));
initial begin
  #1
  `CHECK("a (42)", a, 8'd42)
  `CHECK("b (63)", b, 8'd63)
  `CHECK("c (229)", c, 8'd229)
  `CHECK("d (845)", d, 12'd845)
  $finish;
end
~~~
~~~solution
module ex127(output logic [7:0] a, b, c, output logic [11:0] d);
  assign a = 8'h2A;
  assign b = 8'h3F;
  assign c = 8'hE5;
  assign d = 12'h34D;
endmodule
~~~
```

```quiz
From DDCA Exercise 1.59 (d): add the unsigned hexadecimal numbers `C2 + A4`. Type the full sum as hex, even if it needs more than two digits.

= 166
hint: Right column: 2 + 4 = 6.
hint: Left column: C (12) + A (10) = 22 = 16 + 6. Write 6 and carry 1.
hint: The carry becomes a third digit.

> Right column: 2 + 4 = 6. Left column: 12 + 10 = 22 = 16 + 6, so write 6 and carry 1. The sum is `166`. It has three hex digits, so it does not fit in an 8-bit (two-digit) result: it overflows. In decimal, 194 + 164 = 358 > 255. The textbook writes the answer as "0x66, overflow": the two-digit result keeps `66`, and the carry is lost.
```

```quiz
From DDCA Exercise 1.67: "Ben Bitdiddle and Alyssa P. Hacker are having an argument. Ben says, "All integers greater than zero and exactly divisible by six have exactly two 1's in their binary representation." Alyssa disagrees. She says, "No, but all such numbers have an even number of 1's in their representation." Do you agree with Ben or Alyssa or both or neither? Explain."

One counterexample is enough to answer it. Which multiple of six proves **both** of them wrong?

- [ ] 6, which is `110`. :: It has two 1s, which fits Ben's claim and Alyssa's.
- [ ] 12, which is `1100`. :: Two 1s again. It fits both claims.
- [ ] 30, which is `11110`  :: It has four 1s. That breaks Ben (not exactly two) but fits Alyssa (four is even).
- [x] 42, which is `101010`

> 42 = 32 + 8 + 2 = `101010`, which has three 1s. That is not two (Ben is wrong) and not even (Alyssa is wrong). So neither agrees with the numbers. The textbook answer is "both of them are full of it".
```

Now a code block that does the counting for you. An even number of 1s means the XOR of all the bits is 0 (a chain of `^`, as in a three-input XOR gate).

```code
title: Even number of 1s
lang: sv
hint: XOR all eight bits together: the result is 1 when an odd number of them are 1.
hint: You want the opposite, 1 for an even count, so put `~` in front.
hint: `assign even = ~(n[0] ^ n[1] ^ n[2] ^ n[3] ^ n[4] ^ n[5] ^ n[6] ^ n[7]);`
Write the module `even_ones`: the output `even` is 1 when the 8-bit input `n` has an even number of 1 bits. It is Alyssa's claim. The check includes 42, the multiple of six from the last question.

~~~starter
module even_ones(input logic [7:0] n, output logic even);
  assign even = n[0] ^ n[1] ^ n[2] ^ n[3] ^ n[4] ^ n[5] ^ n[6] ^ n[7];
endmodule
~~~
~~~check
logic [7:0] n;
logic even;
even_ones dut(.n(n), .even(even));
initial begin
  n = 8'd6;  #1 `CHECK("n=6 (110, two 1s)", even, 1'b1)
  n = 8'd30; #1 `CHECK("n=30 (11110, four 1s)", even, 1'b1)
  n = 8'd42; #1 `CHECK("n=42 (101010, three 1s)", even, 1'b0)
  n = 8'd0;  #1 `CHECK("n=0 (no 1s)", even, 1'b1)
  n = 8'd255; #1 `CHECK("n=255 (eight 1s)", even, 1'b1)
  $finish;
end
~~~
~~~solution
module even_ones(input logic [7:0] n, output logic even);
  assign even = ~(n[0] ^ n[1] ^ n[2] ^ n[3] ^ n[4] ^ n[5] ^ n[6] ^ n[7]);
endmodule
~~~
```

## From the lecture

```quiz
From Lecture 1 (Sep 10), slide 30: a 32-bit number can take about how many different values?

- [ ] About 32 thousand. :: That is about 2^15. A 32-bit number has far more patterns.
- [ ] About 320 million. :: 32 is the number of bits. The count of values is 2 to the power 32, not 32 times something.
- [x] About 4 billion.
- [ ] About 64 billion. :: That would need 36 bits. Each extra bit doubles the count.

> 2^32 = 2^2 × 2^30 = 4 × (about a billion) = about 4 billion (exactly 4,294,967,296). The same trick gives 2^24 = 16 × 2^20, about 16 million.
```

## New questions

```quiz
One of these conversions is **wrong**. Which one?

- [ ] `0xFF` = 255 :: Two F digits are 15 × 16 + 15 = 255.
- [ ] `0b1010` = 10 :: 8 + 2 = 10.
- [x] `0x10` = 10
- [ ] `0b100000` = 32 :: A single 1 followed by five 0s is 2^5 = 32.

> `0x10` is one 16 and no 1s, so it is 16, not 10. A common slip is to read hex digits as decimal digits. The other three are correct.
```

```code
title: The biggest of three
lang: sv
hint: Convert all three to decimal first: `8'hB4`, `8'b1011_0101` and `8'd179`.
hint: B4 is 11 × 16 + 4 = 180. The binary one is 128 + 32 + 16 + 4 + 1 = 181.
hint: The largest is 181, so write it in any base, such as `assign y = 8'b1011_0101;`
Three constants are written in different bases: `8'hB4`, `8'b1011_0101` and `8'd179`. Write the module `biggest`: the 8-bit output `y` is the largest of the three. Work out which is largest by converting.

~~~starter
module biggest(output logic [7:0] y);
  assign y = 8'hB4;
endmodule
~~~
~~~check
logic [7:0] y;
biggest dut(.y(y));
initial begin
  #1 `CHECK("y (largest of 8'hB4, 8'b1011_0101, 8'd179)", y, 8'd181)
  $finish;
end
~~~
~~~solution
module biggest(output logic [7:0] y);
  assign y = 8'b1011_0101;
endmodule
~~~
```

```code
title: A 5-bit adder and its overflow
lang: sv
hint: Five bits hold 0 to 31. The sum of two 5-bit numbers can need six bits.
hint: Put the sixth bit in `cout`, on the left of the lower five bits.
hint: `assign {cout, s} = a + b;`
Write the module `add5c`: `s` is the lower five bits of `a + b`, and `cout` is 1 when the true sum does not fit in five bits. The check tries 17 + 14, which fits, and 17 + 15, which does not.

~~~starter
module add5c(input logic [4:0] a, b, output logic cout, output logic [4:0] s);
  assign s = a + b;
  assign cout = 1'b0;
endmodule
~~~
~~~check
logic [4:0] a, b, s;
logic cout;
add5c dut(.a(a), .b(b), .cout(cout), .s(s));
initial begin
  a = 5'd17; b = 5'd14; #1
  `CHECK("17 + 14 -> s", s, 5'd31)
  `CHECK("17 + 14 -> cout", cout, 1'b0)
  a = 5'd17; b = 5'd15; #1
  `CHECK("17 + 15 -> s", s, 5'd0)
  `CHECK("17 + 15 -> cout", cout, 1'b1)
  a = 5'd31; b = 5'd31; #1
  `CHECK("31 + 31 -> s", s, 5'd30)
  `CHECK("31 + 31 -> cout", cout, 1'b1)
  $finish;
end
~~~
~~~solution
module add5c(input logic [4:0] a, b, output logic cout, output logic [4:0] s);
  assign {cout, s} = a + b;
endmodule
~~~
```

```quiz
In `add5c`, you add 17 and 15 and read `s` = 0 and `cout` = 1. What does that mean?

- [ ] The adder is broken, since 17 + 15 is not zero. :: The adder is fine. It kept five bits of the true sum 32 = `100000`, and the lower five bits are all 0.
- [x] The true sum, 32, needs a sixth bit.
- [ ] The inputs were negative numbers. :: These were unsigned inputs. Nothing here treats any bit as a sign.
- [ ] `cout` holds the sum and `s` holds the remainder. :: `cout` is one bit, worth 32. It is the bit that did not fit in `s`.

> 17 + 15 = 32 = `100000`. Five wires of `s` get the lower five bits, `00000`, and `cout` gets the sixth bit, 1. The answer in `s` alone is wrong by exactly 32, and `cout` = 1 is the warning that tells you so.
```
