# Review: numbers

By the end of this lesson you can convert between binary, hex and decimal, say what range a bit count gives you, read the same bits three ways, tell carry out from signed overflow, and widen a number the right way. The steps come in a different order from the units, so each question asks you to pick the right tool.

## Step 1: Conversions

Decimal to binary: find the largest power of two that fits, subtract it, repeat ([Decimal to binary](#/m1-num-2)). Hex to binary: each hex digit is exactly four bits ([Hexadecimal](#/m1-num-3)). Worked example for 45 in 8 bits: 32 fits (45 − 32 = 13), 16 doesn't, 8 fits (13 − 8 = 5), 4 fits (5 − 4 = 1), 2 doesn't, 1 fits.

```text
column: 128  64  32  16   8   4   2   1
bit:      0   0   1   0   1   1   0   1   = 0010 1101
```

```quiz
This question is new. Convert the decimal number 77 to 8-bit unsigned binary. Type the 8 bits with no spaces.

= 01001101
hint: 64 fits in 77. What is left?
hint: 77 - 64 = 13, and 13 = 8 + 4 + 1.

> 77 = 64 + 8 + 4 + 1, so the columns 64, 8, 4 and 1 hold a 1: 0100 1101. In hex that is 0x4D, one digit for each group of four bits.
```

Because a hex digit is a group of four bits, each hex digit is a **slice** of the bits. In an 8-bit `a`, `a[7:4]` is the first hex digit and `a[3:0]` is the second. Example: for 8'hA5 = 1010 0101, `a[7:4]` is 1010 (A) and `a[3:0]` is 0101 (5). The comparison `==` from [Logic levels](#/m1-volt-1) works on whole buses too: `a[7:4] == a[3:0]` is 1 only when all four pairs of bits match.

```code
title: Are the two hex digits the same?
lang: sv
hint: Each hex digit is four bits, so compare four bits with four bits, not one bit with one bit.
hint: The first digit is `a[7:4]` and the second is `a[3:0]`. Compare them with `==`.
hint: `assign same = (a[7:4] == a[3:0]);`
Write the module `same_digits`: `same` is 1 when the two hex digits of `a` are equal, as in 8'h77 or 8'hEE. The starter compares only the top bit of each digit.

~~~starter
module same_digits(input logic [7:0] a, output logic same);
  assign same = (a[7] == a[3]);
endmodule
~~~
~~~check
logic [7:0] a;
logic same;
same_digits dut(.a(a), .same(same));
initial begin
  a = 8'h77; #1 `CHECK("a=8'h77", same, 1'b1)
  a = 8'hEE; #1 `CHECK("a=8'hEE", same, 1'b1)
  a = 8'hA5; #1 `CHECK("a=8'hA5", same, 1'b0)
  a = 8'h12; #1 `CHECK("a=8'h12", same, 1'b0)
  a = 8'h9F; #1 `CHECK("a=8'h9F", same, 1'b0)
  a = 8'h00; #1 `CHECK("a=8'h00", same, 1'b1)
  $finish;
end
~~~
~~~solution
module same_digits(input logic [7:0] a, output logic same);
  assign same = (a[7:4] == a[3:0]);
endmodule
~~~
```

## Step 2: How many bits, and what range

N bits give 2^N patterns. Unsigned numbers use them for 0 to 2^N − 1. Two's complement uses the same patterns for −2^(N−1) to 2^(N−1) − 1 ([Two's complement](#/m1-sign-2)). The top column weighs −2^(N−1), so one pattern more is negative than positive.

```quiz
This question is new. What is the smallest (most negative) number a 6-bit two's complement value can hold? Type the number.

= -32
hint: The top column weighs -2^(N-1). Here N = 6.
hint: 100000 has only the top column set.

> The pattern 100000 has only the top column, which weighs −32, so it is −32. The largest is 011111 = +31.
```

Now run [sign extension](#/m1-sign-5) backwards. Sign-extending a 4-bit number to 5 bits adds one copy of its sign bit on the left. So a 5-bit number `x` fits in 4 bits exactly when `x[4]` is a copy of `x[3]`: then dropping `x[4]` loses nothing. Examples: 00111 (7) and 11000 (−8) fit. 01000 (8) and 10111 (−9) don't, because their top two bits differ. Both are outside the 4-bit range, −8 to 7.

```code
title: Does it fit in 4 bits?
lang: sv
hint: It fits when `x[4]` is a copy of `x[3]`, so the two bits are equal.
hint: Equal bits are an XNOR: `~(x[4] ^ x[3])`.
hint: `assign fits = ~(x[4] ^ x[3]);`
Write the module `fits4`: `x` is a 5-bit two's complement number. `fits` is 1 when the same value can be written in 4-bit two's complement. The starter always says 1.

~~~starter
module fits4(input logic [4:0] x, output logic fits);
  assign fits = 1'b1;
endmodule
~~~
~~~check
logic [4:0] x;
logic fits;
fits4 dut(.x(x), .fits(fits));
initial begin
  x = 5'b00111; #1 `CHECK("7: x=00111", fits, 1'b1)
  x = 5'b11000; #1 `CHECK("-8: x=11000", fits, 1'b1)
  x = 5'b11111; #1 `CHECK("-1: x=11111", fits, 1'b1)
  x = 5'b01000; #1 `CHECK("8: x=01000", fits, 1'b0)
  x = 5'b10111; #1 `CHECK("-9: x=10111", fits, 1'b0)
  x = 5'b10000; #1 `CHECK("-16: x=10000", fits, 1'b0)
  $finish;
end
~~~
~~~solution
module fits4(input logic [4:0] x, output logic fits);
  assign fits = ~(x[4] ^ x[3]);
endmodule
~~~
```

## Step 3: The same bits, three meanings

The wires don't say how to read them ([Sign/magnitude](#/m1-sign-1), [Two's complement](#/m1-sign-2)). The pattern 1101 is 13 unsigned (8 + 4 + 1), −5 in sign/magnitude (sign bit 1, size 101), and −3 in two's complement (−8 + 4 + 1). In 8 bits it works the same way, except the top column weighs −128.

```quiz
This question is new. Read the bits 1100 1001 as an 8-bit **two's complement** number. Type its decimal value.

= -55
hint: In 8 bits the top column weighs -128. The other columns are 64, 32, 16, 8, 4, 2, 1 as usual.
hint: -128 + 64 + 8 + 1.

> 1100 1001 = −128 + 64 + 8 + 1 = −55. Read as unsigned the top column is +128, so it is 201. Read as sign/magnitude the top bit is only a sign and the size is 100 1001 = 73, so it is −73. Same eight wires, three different numbers.
```

Now build a circuit that reads a 4-bit two's complement number in three ways at once: `neg` is its sign, `mag` is its size (the absolute value, as an unsigned number), and `ext` is the same value widened to 8 bits. To get the size of a negative number, reverse the sign: `~a + 4'd1`. For −8 (1000) this gives 1000 again, which as unsigned is 8, so 4 bits are enough for the size.

```code
title: Sign, size and extension
lang: sv
hint: `neg` is just the top bit of `a`.
hint: `mag` is `a` when the top bit is 0, otherwise `~a + 4'd1`. `ext` copies the top bit four times in front.
hint: `assign mag = a[3] ? ~a + 4'd1 : a;` and `assign ext = {{4{a[3]}}, a};`
Write the module `three_ways`. The check shows `ext` as an unsigned number, so −3 widened shows as 253 (binary 11111101). The starter gets the positive cases right only.

~~~starter
module three_ways(input logic [3:0] a, output logic neg, output logic [3:0] mag, output logic [7:0] ext);
  assign neg = a[3];
  assign mag = a;
  assign ext = {4'b0000, a};
endmodule
~~~
~~~check
logic [3:0] a, mag;
logic [7:0] ext;
logic neg;
three_ways dut(.a(a), .neg(neg), .mag(mag), .ext(ext));
initial begin
  a = 4'b0101; #1 `CHECK("a=0101 neg", neg, 1'b0) `CHECK("a=0101 mag", mag, 4'b0101) `CHECK("a=0101 ext", ext, 8'b0000_0101)
  a = 4'b1101; #1 `CHECK("a=1101 neg", neg, 1'b1) `CHECK("a=1101 mag", mag, 4'b0011) `CHECK("a=1101 ext", ext, 8'b1111_1101)
  a = 4'b1000; #1 `CHECK("a=1000 mag", mag, 4'b1000) `CHECK("a=1000 ext", ext, 8'b1111_1000)
  a = 4'b0000; #1 `CHECK("a=0000 neg", neg, 1'b0) `CHECK("a=0000 ext", ext, 8'b0000_0000)
  $finish;
end
~~~
~~~solution
module three_ways(input logic [3:0] a, output logic neg, output logic [3:0] mag, output logic [7:0] ext);
  assign neg = a[3];
  assign mag = a[3] ? ~a + 4'd1 : a;
  assign ext = {{4{a[3]}}, a};
endmodule
~~~
```

## Step 4: Adding, carry and overflow

The adder is the same circuit for unsigned and signed numbers ([Signed overflow](#/m1-sign-4)). Only your reading of the result changes.

- **Carry out** (`cout`) is the bit that fell off the top. It means the **unsigned** sum didn't fit.
- **Signed overflow** means the **signed** sum didn't fit: two numbers with the same sign gave a sum with the opposite sign.

Worked example, 4 bits, 0111 + 0001: the sum is 1000 and there is no carry out. As unsigned that is 7 + 1 = 8, fine. As signed, 7 + 1 is a positive plus a positive giving a negative (−8), so it overflowed. The other way round, 1111 + 0001 gives 0000 with a carry out: unsigned 15 + 1 = 16 doesn't fit, but signed −1 + 1 = 0 is right.

So a circuit that uses the sum has to know which reading it wants, and look at the matching flag. Here is the signed overflow test from [Signed overflow](#/m1-sign-4), written out:

```systemverilog
assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);   // same input signs, and the sum's sign differs
```

```code
title: Which flag to trust
lang: sv
hint: When `sgn` is 0 the numbers are unsigned, so the sum is good when there is no carry out. When `sgn` is 1, the sum is good when there is no signed overflow.
hint: Make `ovf` on its own wire with the line above, then choose with `sgn ? ... : ...`.
hint: `assign ok = sgn ? ~ovf : ~cout;`
Write the module `sum_ok`. `sgn` = 1 means `a` and `b` are two's complement, and `sgn` = 0 means unsigned. `ok` is 1 when the 4-bit sum `s` is the right answer for that reading. The starter always judges by the carry out, as if every number were unsigned.

~~~starter
module sum_ok(input logic [3:0] a, b, input logic sgn, output logic [3:0] s, output logic ok);
  logic cout, ovf;
  assign {cout, s} = a + b;
  assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);
  assign ok = ~cout;
endmodule
~~~
~~~check
logic [3:0] a, b, s;
logic sgn, ok;
sum_ok dut(.a(a), .b(b), .sgn(sgn), .s(s), .ok(ok));
initial begin
  a = 4'b0111; b = 4'b0001; sgn = 0; #1 `CHECK("unsigned 7 + 1", ok, 1'b1)
  a = 4'b0111; b = 4'b0001; sgn = 1; #1 `CHECK("signed 7 + 1", ok, 1'b0)
  a = 4'b1111; b = 4'b0001; sgn = 0; #1 `CHECK("unsigned 15 + 1", ok, 1'b0)
  a = 4'b1111; b = 4'b0001; sgn = 1; #1 `CHECK("signed -1 + 1", ok, 1'b1)
  a = 4'b1000; b = 4'b1000; sgn = 1; #1 `CHECK("signed -8 + -8", ok, 1'b0)
  a = 4'b0011; b = 4'b0010; sgn = 1; #1 `CHECK("signed 3 + 2", ok, 1'b1) `CHECK("3 + 2: s", s, 4'b0101)
  $finish;
end
~~~
~~~solution
module sum_ok(input logic [3:0] a, b, input logic sgn, output logic [3:0] s, output logic ok);
  logic cout, ovf;
  assign {cout, s} = a + b;
  assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);
  assign ok = sgn ? ~ovf : ~cout;
endmodule
~~~
```

```quiz
This question is new. A student sees `cout` = 1 after adding two 4-bit numbers and says: "so the signed answer overflowed". What is wrong with that?

- [ ] Nothing. The carry out is the overflow flag for every kind of number. :: The two flags differ. 1111 + 0001 has cout = 1 but the signed sum is −1 + 1 = 0, which is correct.
- [x] The carry out describes the unsigned sum. Signed overflow is a separate test.
- [ ] A carry out only happens with negative numbers, so it means the sum is negative. :: A carry out can happen with any bit patterns. 0110 + 1010 carries and gives 0000.
- [ ] The carry out is always 1 when the inputs have different signs. :: Not always. 0111 + 1000 has different signs and no carry out.

> The adder produces the same bits and the same carry out whichever way you read them. Carry out is the "didn't fit" signal for unsigned numbers. Signed overflow is a different "didn't fit" signal, found from the signs of the inputs and the sum.
```

## Step 5: Put it together

Overflow happens because the sum has no more wires than the inputs. Widen both numbers first and the problem goes away: two 4-bit numbers always have an 8-bit sum that fits. But the widening must match the reading. `sgn` = 1 means both are two's complement (sign-extend, [Sign extension](#/m1-sign-5)), and 0 means both are unsigned (zero-extend). Example: a = 1000, b = 1000. Signed, that is −8 + −8 = −16, which 4 bits can't hold but 8 bits can: 1111 0000. Unsigned, it is 8 + 8 = 16 = 0001 0000.

```code
title: Widen first, so nothing overflows
lang: sv
hint: Build each widened input on its own wire, `ea` and `eb`, then add them.
hint: Each one is chosen by `sgn`: `sgn ? {{4{a[3]}}, a} : {4'b0000, a}`. Do the same for `b`.
hint: `assign ea = sgn ? {{4{a[3]}}, a} : {4'b0000, a};` `assign eb = sgn ? {{4{b[3]}}, b} : {4'b0000, b};` `assign s = ea + eb;`
Write the module `wide_add`: `s` is the 8-bit sum of the 4-bit numbers `a` and `b`, read the way `sgn` says. The starter always zero-extends. The check shows `s` as an unsigned number, so −16 shows as 240 (binary 11110000).

~~~starter
module wide_add(input logic [3:0] a, b, input logic sgn, output logic [7:0] s);
  logic [7:0] ea, eb;
  assign ea = {4'b0000, a};
  assign eb = {4'b0000, b};
  assign s = ea + eb;
endmodule
~~~
~~~check
logic [3:0] a, b;
logic [7:0] s;
logic sgn;
wide_add dut(.a(a), .b(b), .sgn(sgn), .s(s));
initial begin
  a = 4'b1000; b = 4'b1000; sgn = 1; #1 `CHECK("signed -8 + -8", s, 8'b1111_0000)
  a = 4'b1000; b = 4'b1000; sgn = 0; #1 `CHECK("unsigned 8 + 8", s, 8'd16)
  a = 4'b0111; b = 4'b0111; sgn = 1; #1 `CHECK("signed 7 + 7", s, 8'd14)
  a = 4'b1101; b = 4'b0101; sgn = 1; #1 `CHECK("signed -3 + 5", s, 8'd2)
  a = 4'b1111; b = 4'b1111; sgn = 0; #1 `CHECK("unsigned 15 + 15", s, 8'd30)
  a = 4'b1111; b = 4'b1111; sgn = 1; #1 `CHECK("signed -1 + -1", s, 8'b1111_1110)
  $finish;
end
~~~
~~~solution
module wide_add(input logic [3:0] a, b, input logic sgn, output logic [7:0] s);
  logic [7:0] ea, eb;
  assign ea = sgn ? {{4{a[3]}}, a} : {4'b0000, a};
  assign eb = sgn ? {{4{b[3]}}, b} : {4'b0000, b};
  assign s = ea + eb;
endmodule
~~~
```

```quiz
This question is new. A program holds the 4-bit **unsigned** number 1001 (9) but sign-extends it to 8 bits by mistake. What unsigned decimal value do the 8 bits show? Type the number.

= 249
hint: Sign extension copies the top bit, which is 1 here.
hint: The 8 bits are 1111 1001.

> Sign extension copies the top 1 four times: 1111 1001 = 128 + 64 + 32 + 16 + 8 + 1 = 249. The right answer for unsigned 9 was 0000 1001. The two extensions agree only when the top bit is 0.
```

## Recap

- Decimal to binary: subtract the largest power of two that fits. Hex digits are four-bit slices.
- N bits give 2^N patterns: unsigned 0 to 2^N − 1, two's complement −2^(N−1) to 2^(N−1) − 1.
- The same bits can mean 201, −73 or −55. You choose the reading, not the wires.
- Carry out is the unsigned "didn't fit" signal, and signed overflow is a different test. Widening before adding avoids both.
- Widen unsigned numbers with zeros and two's complement numbers with copies of the sign bit.
