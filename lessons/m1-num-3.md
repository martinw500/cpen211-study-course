# Hexadecimal: binary in groups of four

```video
tSLKOKGQq0Y | How To Convert Binary to Hexadecimal - Computer Science · The Organic Chemistry Tutor · 10 min
```

By the end of this lesson you can convert between hex, binary and decimal, write hex constants in SystemVerilog, and pick a byte apart into its two hex digits.

## Step 1: Why hex, and the 16 digits

A 32-bit number in binary is 32 digits long. `11010000101001110000111110100101` is easy to miscount and hard to say out loud. **Hexadecimal** (hex for short) is a shorthand: it is **base 16**, so each hex digit stands for exactly **four bits**. The 32-bit number above becomes 8 hex digits.

Base 16 needs sixteen digits. We have 0 to 9, and borrow the letters A to F for ten to fifteen:

```text
hex  binary  decimal      hex  binary  decimal
 0    0000      0          8    1000      8
 1    0001      1          9    1001      9
 2    0010      2          A    1010     10
 3    0011      3          B    1011     11
 4    0100      4          C    1100     12
 5    0101      5          D    1101     13
 6    0110      6          E    1110     14
 7    0111      7          F    1111     15
```

Four bits can make exactly 16 different patterns (2⁴ = 16), and there are exactly 16 hex digits. That is why hex fits binary so well: **one hex digit = one nibble** (a group of four bits). Hex is not a different kind of number. It is the same number with a shorter name.

You don't have to memorise the table. The right column of bits is just place value (8, 4, 2, 1), and you can rebuild any row in your head. Letters are case-insensitive: `a` and `A` are the same digit.

```quiz
What is the hex digit `B` in decimal? Type the number.

= 11
hint: A is 10. Count up: A, B.

> A = 10, B = 11, C = 12, D = 13, E = 14, F = 15. In binary B is `1011`: 8 + 2 + 1 = 11.
```

```quiz
Which four bits stand for the hex digit `D`?

- [ ] `1110` :: That is 14, which is E. D is one less.
- [ ] `1010` :: That is 10, which is A.
- [x] `1101`
- [ ] `0111` :: That is 7. The letters A to F all start with a 1 in the 8s column, because they are 10 or more.

> D is thirteen, which is 8 + 4 + 1 = `1101`. A quick check: every letter digit (ten and up) has the 8s bit set.
```

## Step 2: Hex and binary, four bits at a time

To go from binary to hex, **split the bits into groups of four starting from the right**, and replace each group with its digit. To go back, replace each digit with its four bits.

Example, from Lecture 1 (Sep 10), slide 25: 0x4AF.

```text
hex digit:    4      A      F
bits:       0100   1010   1111
decimal:    4×256 + 10×16 + 15×1 = 1024 + 160 + 15 = 1199
```

Because 16 = 2⁴, each hex column is worth 16 times the one to its right: 1, 16, 256, 4096, ... That is why groups of four bits work.

To mark a number as hex, programs put `0x` in front (`0x4AF`), and `0b` in front of a binary number (`0b01001010`). SystemVerilog does it with the width and a letter: `12'h4AF` is a 12-bit constant written in hex (3 digits × 4 bits = 12 bits). It is the same idea as `4'b1011` for binary and `8'd53` for decimal.

```code
title: Binary constants as hex
lang: sv
hint: Split each binary number into groups of four and look up each group.
hint: `1100` is C and `0011` is 3. In the 12-bit number, the groups are `1111`, `0000`, `1010`.
hint: `assign a = 8'hC3;` `assign b = 8'h5E;` `assign c = 12'hF0A;`
Write the module `to_hex`: each output is the constant given in binary, but you write it in hex. `a` is `1100_0011`, `b` is `0101_1110` and `c` is `1111_0000_1010`.

~~~starter
module to_hex(output logic [7:0] a, b, output logic [11:0] c);
  assign a = 8'h00;
  assign b = 8'h00;
  assign c = 12'h000;
endmodule
~~~
~~~check
logic [7:0] a, b;
logic [11:0] c;
to_hex dut(.a(a), .b(b), .c(c));
initial begin
  #1
  `CHECK("a (1100_0011)", a, 8'b1100_0011)
  `CHECK("b (0101_1110)", b, 8'b0101_1110)
  `CHECK("c (1111_0000_1010)", c, 12'b1111_0000_1010)
  $finish;
end
~~~
~~~solution
module to_hex(output logic [7:0] a, b, output logic [11:0] c);
  assign a = 8'hC3;
  assign b = 8'h5E;
  assign c = 12'hF0A;
endmodule
~~~
```

Now the other direction. Each hex digit becomes four bits, written in the same order.

```code
title: Hex constants as binary
lang: sv
hint: Replace each hex digit with its four bits, left to right.
hint: 4 is `0100` and F is `1111`. 9 is `1001` and 2 is `0010`.
hint: `assign a = 8'b0100_1111;` and `assign b = 8'b1001_0010;`
Write the module `to_bin`: output `a` is hex `4F` and output `b` is hex `92`. Write both as binary constants, with an underscore between the nibbles.

~~~starter
module to_bin(output logic [7:0] a, b);
  assign a = 8'b0000_0000;
  assign b = 8'b0000_0000;
endmodule
~~~
~~~check
logic [7:0] a, b;
to_bin dut(.a(a), .b(b));
initial begin
  #1
  `CHECK("a (hex 4F)", a, 8'h4F)
  `CHECK("b (hex 92)", b, 8'h92)
  $finish;
end
~~~
~~~solution
module to_bin(output logic [7:0] a, b);
  assign a = 8'b0100_1111;
  assign b = 8'b1001_0010;
endmodule
~~~
```

```quiz
Convert the binary number `10110110` to hex. Type the hex digits with no prefix.

= B6
hint: Split into groups of four from the right: `1011` and `0110`.
hint: `1011` is 8 + 2 + 1, and `0110` is 4 + 2.

> `1011` is B (eleven) and `0110` is 6, so the byte is `B6`.
```

## Step 3: Hex to decimal

To get a decimal value from hex, use the column values 1, 16, 256, 4096 (powers of 16), exactly as you used 1, 2, 4, 8 for binary. Multiply each digit by its column and add. Example, `3C`:

```text
column:   16    1
digit:     3    C (12)
value:   3×16 + 12×1 = 48 + 12 = 60
```

The reverse also works: to turn decimal into hex, divide by 16 and read the remainders from the bottom up. For 200: 200 ÷ 16 = 12 remainder 8. 12 is C, so 200 is `C8`.

```quiz
From DDCA Exercise 1.17 (a): convert the hexadecimal number `A5` to decimal. Type the number.

= 165
hint: The columns are 16 and 1. A is 10.
hint: 10 × 16 = 160, then add 5.

> A5 = 10 × 16 + 5 × 1 = 160 + 5 = 165. In binary `1010_0101`, which is 128 + 32 + 4 + 1 = 165.
```

```quiz
From DDCA Exercise 1.17 (b): convert the hexadecimal number `3B` to decimal. Type the number.

= 59
hint: The columns are 16 and 1. B is 11.
hint: 3 × 16 = 48, then add 11.

> 3B = 3 × 16 + 11 × 1 = 48 + 11 = 59. In binary `0011_1011`, which is 32 + 16 + 8 + 2 + 1 = 59.
```

```code
title: Decimal to hex
lang: sv
hint: Divide by 16: how many 16s fit into 200, and what is left?
hint: 200 = 12 × 16 + 8. Twelve is C.
hint: `assign y = 8'hC8;`
Write the module `two_hundred`: the 8-bit output `y` is the number 200, written as a hex constant.

~~~starter
module two_hundred(output logic [7:0] y);
  assign y = 8'h00;
endmodule
~~~
~~~check
logic [7:0] y;
two_hundred dut(.y(y));
initial begin
  #1 `CHECK("y (200)", y, 8'd200)
  $finish;
end
~~~
~~~solution
module two_hundred(output logic [7:0] y);
  assign y = 8'hC8;
endmodule
~~~
```

## Step 4: Hex digits are bit slices

Because a hex digit is a group of four bits, picking out one hex digit means picking out four wires of the bus. A **part select** does that: `a[7:4]` is bits 7 down to 4 of the bus `a`. It is a smaller bus, 4 wires wide here.

```systemverilog
module upper_digit(input logic [7:0] a, output logic [3:0] hi);
  assign hi = a[7:4];
endmodule
```

For a byte written as two hex digits `A5`, bits 7 to 4 are the left digit `A`, and bits 3 to 0 are the right digit `5`. Always put the bigger bit number first in `[ : ]`. The width of the result is the difference plus one: `a[7:4]` has 7 − 4 + 1 = 4 wires.

```code
title: Upper and lower hex digit
lang: sv
hint: Both digits are four bits, so both outputs are `[3:0]`.
hint: The upper digit is bits 7 to 4. The lower digit is bits 3 to 0.
hint: `assign hi = a[7:4];` and `assign lo = a[3:0];`
Write the module `nibbles`: for the 8-bit input `a`, output `hi` is the upper nibble (bits 7 to 4) and `lo` is the lower nibble (bits 3 to 0).

~~~starter
module nibbles(input logic [7:0] a, output logic [3:0] hi, lo);
  assign hi = a[3:0];
  assign lo = a[3:0];
endmodule
~~~
~~~check
logic [7:0] a;
logic [3:0] hi, lo;
nibbles dut(.a(a), .hi(hi), .lo(lo));
initial begin
  a = 8'hA5; #1
  `CHECK("a=A5 -> hi", hi, 4'hA)
  `CHECK("a=A5 -> lo", lo, 4'h5)
  a = 8'h3C; #1
  `CHECK("a=3C -> hi", hi, 4'h3)
  `CHECK("a=3C -> lo", lo, 4'hC)
  $finish;
end
~~~
~~~solution
module nibbles(input logic [7:0] a, output logic [3:0] hi, lo);
  assign hi = a[7:4];
  assign lo = a[3:0];
endmodule
~~~
```

The same idea works for any size. A 12-bit number such as `4AF` has three hex digits, and the middle one is bits 7 to 4.

```code
title: The middle digit
lang: sv
hint: A 12-bit bus has three hex digits: bits 11-8, bits 7-4, bits 3-0.
hint: The middle digit is bits 7 to 4.
hint: `assign mid = a[7:4];`
Write the module `middle`: for the 12-bit input `a`, the 4-bit output `mid` is its middle hex digit. For `a = 12'h4AF`, `mid` is `A`.

~~~starter
module middle(input logic [11:0] a, output logic [3:0] mid);
  assign mid = a[3:0];
endmodule
~~~
~~~check
logic [11:0] a;
logic [3:0] mid;
middle dut(.a(a), .mid(mid));
initial begin
  a = 12'h4AF; #1 `CHECK("a=4AF", mid, 4'hA)
  a = 12'h123; #1 `CHECK("a=123", mid, 4'h2)
  a = 12'hF0F; #1 `CHECK("a=F0F", mid, 4'h0)
  $finish;
end
~~~
~~~solution
module middle(input logic [11:0] a, output logic [3:0] mid);
  assign mid = a[7:4];
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 1.19 (the same numbers as Exercise 1.17): "Repeat Exercise 1.17, but convert to unsigned binary." The first three numbers are `A5`, `3B` and `FFFF`. Write each as a binary constant of the right width: 8, 8 and 16 bits (two, two and four hex digits).

```code
title: From DDCA Exercise 1.19
lang: sv
hint: Each hex digit becomes four bits: A is `1010`, 5 is `0101`.
hint: 3 is `0011` and B is `1011`. F is `1111`, so FFFF is sixteen 1s.
hint: `assign a = 8'b1010_0101;` `assign b = 8'b0011_1011;` `assign c = 16'b1111_1111_1111_1111;`
From DDCA Exercise 1.19 (a)-(c). Write the module `ex119`: write hex `A5`, `3B` and `FFFF` as binary constants on outputs `a`, `b` (8 bits each) and `c` (16 bits).

~~~starter
module ex119(output logic [7:0] a, b, output logic [15:0] c);
  assign a = 8'b0000_0000;
  assign b = 8'b0000_0000;
  assign c = 16'b0000_0000_0000_0000;
endmodule
~~~
~~~check
logic [7:0] a, b;
logic [15:0] c;
ex119 dut(.a(a), .b(b), .c(c));
initial begin
  #1
  `CHECK("a (A5)", a, 8'hA5)
  `CHECK("b (3B)", b, 8'h3B)
  `CHECK("c (FFFF)", c, 16'hFFFF)
  $finish;
end
~~~
~~~solution
module ex119(output logic [7:0] a, b, output logic [15:0] c);
  assign a = 8'b1010_0101;
  assign b = 8'b0011_1011;
  assign c = 16'b1111_1111_1111_1111;
endmodule
~~~
```

```quiz
In `8'hA5`, what does the `8` mean?

- [ ] The number has 8 hex digits. :: `A5` has two hex digits. Two hex digits are eight bits.
- [x] The constant is 8 bits wide.
- [ ] The number is in base 8. :: The letter after the apostrophe gives the base: `h` is hex. The number before it is the width.
- [ ] The value is eight. :: The value is `A5` = 165. The 8 is about the width, not the value.

> The width comes first: `8'hA5` is an 8-bit constant. The letter `h` says the digits are hex, and `A5` is the value. Two hex digits fill exactly 8 bits.
```

## Recap

- One hex digit is four bits. The digits are 0-9 and A-F (ten to fifteen).
- Binary to hex: group the bits in fours from the right. Hex to binary: expand each digit to four bits.
- Hex columns are worth 1, 16, 256, 4096, ... so `3B` = 3 × 16 + 11 = 59.
- `8'hA5` is an 8-bit hex constant. `a[7:4]` is a part select: bits 7 down to 4, which is the upper hex digit of a byte.
