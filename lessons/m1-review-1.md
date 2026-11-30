# Review: numbers

By the end of this lesson you can convert between binary, hex and decimal, say what range a bit count gives you, read the same bits three ways, and tell carry out from signed overflow. The steps come in a different order from the units, so each question asks you to pick the right tool.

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

Because a hex digit is a group of four bits, a hex number's digits are **slices** of the bits. In SystemVerilog `a[7:4]` is the top four bits of an 8-bit `a`, which is its first hex digit.

```code
title: Swap the two hex digits
lang: sv
hint: The first hex digit is `a[7:4]` and the second is `a[3:0]`.
hint: Glue them together in the other order with `{ }`.
hint: `assign y = {a[3:0], a[7:4]};`
Write the module `swap_nibbles`: `y` has the same two hex digits as `a`, in the opposite order. For example 8'hA5 becomes 8'h5A. The starter copies `a` unchanged.

~~~starter
module swap_nibbles(input logic [7:0] a, output logic [7:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [7:0] a, y;
swap_nibbles dut(.a(a), .y(y));
initial begin
  a = 8'hA5; #1 `CHECK("a=8'hA5", y, 8'h5A)
  a = 8'h3C; #1 `CHECK("a=8'h3C", y, 8'hC3)
  a = 8'hF0; #1 `CHECK("a=8'hF0", y, 8'h0F)
  a = 8'h77; #1 `CHECK("a=8'h77", y, 8'h77)
  $finish;
end
~~~
~~~solution
module swap_nibbles(input logic [7:0] a, output logic [7:0] y);
  assign y = {a[3:0], a[7:4]};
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

Going the other way, a number fits in fewer bits only if the bits you drop were copies of the sign. A 5-bit number `x` fits in 4 bits when its top two bits are equal. Examples: 00111 (7) and 11000 (−8) fit. 01000 (8) and 10111 (−9) don't, because their top two bits differ.

```code
title: Does it fit in 4 bits?
lang: sv
hint: It fits when `x[4]` and `x[3]` are equal.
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

The wires don't say how to read them ([The wires don't say](#/m1-sign-1)). The pattern 1101 is 13 unsigned (8 + 4 + 1), −5 in sign/magnitude (sign bit 1, size 101), and −3 in two's complement (−8 + 4 + 1).

```quiz
This question is new. Read the bits 1011 as a 4-bit **two's complement** number. Type its decimal value.

= -5
hint: The top column weighs -8.
hint: -8 + 2 + 1.

> 1011 = −8 + 0 + 2 + 1 = −5. Read as unsigned it is 11, and as sign/magnitude it is −3.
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

```code
title: Carry out and overflow side by side
lang: sv
hint: `assign {cout, s} = a + b;` gives the sum and the carry out together.
hint: Overflow: the inputs have the same sign and the sum's sign differs from a's.
hint: `assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);`
Write the module `flags`. The starter reports the carry out as if it were the overflow.

~~~starter
module flags(input logic [3:0] a, b, output logic [3:0] s, output logic cout, output logic ovf);
  assign {cout, s} = a + b;
  assign ovf = cout;
endmodule
~~~
~~~check
logic [3:0] a, b, s;
logic cout, ovf;
flags dut(.a(a), .b(b), .s(s), .cout(cout), .ovf(ovf));
initial begin
  a = 4'b0111; b = 4'b0001; #1 `CHECK("7 + 1: ovf", ovf, 1'b1) `CHECK("7 + 1: cout", cout, 1'b0)
  a = 4'b1111; b = 4'b0001; #1 `CHECK("-1 + 1: ovf", ovf, 1'b0) `CHECK("-1 + 1: cout", cout, 1'b1)
  a = 4'b1000; b = 4'b1000; #1 `CHECK("-8 + -8: ovf", ovf, 1'b1) `CHECK("-8 + -8: cout", cout, 1'b1)
  a = 4'b0011; b = 4'b0010; #1 `CHECK("3 + 2: s", s, 4'b0101) `CHECK("3 + 2: ovf", ovf, 1'b0)
  a = 4'b1010; b = 4'b0011; #1 `CHECK("-6 + 3: s", s, 4'b1101) `CHECK("-6 + 3: ovf", ovf, 1'b0)
  $finish;
end
~~~
~~~solution
module flags(input logic [3:0] a, b, output logic [3:0] s, output logic cout, output logic ovf);
  assign {cout, s} = a + b;
  assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);
endmodule
~~~
```

```quiz
A student sees `cout` = 1 after adding two 4-bit numbers and says: "so the signed answer overflowed". What is wrong with that?

- [ ] Nothing. The carry out is the overflow flag for every kind of number. :: The two flags differ. 1111 + 0001 has cout = 1 but the signed sum is −1 + 1 = 0, which is correct.
- [x] The carry out describes the unsigned sum. Signed overflow is a separate test.
- [ ] A carry out only happens with negative numbers, so it means the sum is negative. :: A carry out can happen with any bit patterns. 0110 + 1010 carries and gives 0000.
- [ ] The carry out is always 1 when the inputs have different signs. :: Not always. 0111 + 1000 has different signs and no carry out.

> The adder produces the same bits and the same carry out whichever way you read them. Carry out is the "didn't fit" signal for unsigned numbers. Signed overflow is a different "didn't fit" signal, found from the signs of the inputs and the sum.
```

## Step 5: Put it together

Now widen and add in one circuit, choosing the extension from how the number is meant to be read. `signed_a` = 1 means `a` is two's complement (sign-extend, [Sign extension](#/m1-sign-5)), and 0 means unsigned (zero-extend). Then add the 8-bit `b`. Example: a = 1101, b = 10: signed, that is −3 + 10 = 7. Unsigned, it is 13 + 10 = 23.

```code
title: Widen the right way, then add
lang: sv
hint: Build the extended `a` first, on its own wire.
hint: Use the condition: `signed_a ? {{4{a[3]}}, a} : {4'b0000, a}`.
hint: `assign ext = signed_a ? {{4{a[3]}}, a} : {4'b0000, a};` then `assign s = ext + b;`
Write the module `add_mixed`. The starter always zero-extends. The check shows `s` as an unsigned number.

~~~starter
module add_mixed(input logic [3:0] a, input logic [7:0] b, input logic signed_a, output logic [7:0] s);
  logic [7:0] ext;
  assign ext = {4'b0000, a};
  assign s = ext + b;
endmodule
~~~
~~~check
logic [3:0] a;
logic [7:0] b, s;
logic signed_a;
add_mixed dut(.a(a), .b(b), .signed_a(signed_a), .s(s));
initial begin
  a = 4'b1101; b = 8'd10; signed_a = 1; #1 `CHECK("signed: -3 + 10", s, 8'd7)
  a = 4'b1101; b = 8'd10; signed_a = 0; #1 `CHECK("unsigned: 13 + 10", s, 8'd23)
  a = 4'b0011; b = 8'd20; signed_a = 1; #1 `CHECK("signed: 3 + 20", s, 8'd23)
  a = 4'b1111; b = 8'd0; signed_a = 1; #1 `CHECK("signed: -1 + 0", s, 8'b1111_1111)
  a = 4'b1111; b = 8'd0; signed_a = 0; #1 `CHECK("unsigned: 15 + 0", s, 8'd15)
  $finish;
end
~~~
~~~solution
module add_mixed(input logic [3:0] a, input logic [7:0] b, input logic signed_a, output logic [7:0] s);
  logic [7:0] ext;
  assign ext = signed_a ? {{4{a[3]}}, a} : {4'b0000, a};
  assign s = ext + b;
endmodule
~~~
```

```quiz
This question is new. A program holds the 4-bit **unsigned** number 1011 (11) but sign-extends it to 8 bits by mistake. What unsigned decimal value do the 8 bits show? Type the number.

= 251
hint: Sign extension copies the top bit, which is 1 here.
hint: The 8 bits are 1111 1011.

> Sign extension copies the top 1 four times: 1111 1011 = 128 + 64 + 32 + 16 + 8 + 2 + 1 = 251. The right answer for unsigned 11 was 0000 1011. The two extensions agree only when the top bit is 0.
```

## Recap

- Decimal to binary: subtract the largest power of two that fits. Hex digits are four-bit slices.
- N bits give 2^N patterns: unsigned 0 to 2^N − 1, two's complement −2^(N−1) to 2^(N−1) − 1.
- The same bits can mean 13, −5 or −3. You choose the reading, not the wires.
- Carry out is the unsigned "didn't fit" signal, and signed overflow is a different test.
- Widen unsigned numbers with zeros and two's complement numbers with copies of the sign bit.
