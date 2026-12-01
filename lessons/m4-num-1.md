# Fixed-point numbers

```video
IECKQ7pqUms | Binary representation - Fixed point · Daniel Wood · 8 min
```

By the end of this lesson you can read and write fractions in unsigned fixed point (Ua.b) and signed fixed point (Qa.b), negate a Q number, and multiply two fixed-point numbers in SystemVerilog.

## Step 1: Bits after the point

So far every bus held a whole number. Eight wires carrying 0110 1100 meant 108. Now we want fractions, like 6.75, and there are still only eight wires, each near 0 V or near 3.3 V. There is no wire for a "point".

The trick: everyone agrees on where the point would go. Put it after the fourth bit, `0110.1100`. To the left of the point the columns weigh 8, 4, 2, 1, as usual. To the right they keep halving: 1/2, 1/4, 1/8, 1/16.

```text
column    8   4   2   1 . 1/2 1/4 1/8 1/16
bit       0   1   1   0 .  1   1   0   0
value         4 + 2       + 0.5 + 0.25     = 6.75
```

This is called **fixed point**: the **binary point** (the binary version of the decimal point) sits at a fixed, agreed place. It is not stored anywhere.

Here is another way to see it. As a whole number, 0110 1100 is 108. With 4 bits after the point, the smallest step is 1/16, so the value is 108 sixteenths: 108 / 16 = 6.75. In Lecture 11 (Oct 15) the instructor put it this way: a fixed-point number "is like one eighth times the integer" (or one sixteenth, here). The hardware just sees the integer 108. Only the designer knows to divide by 16.

So the whole-number part is the top four bits, and the fraction, counted in sixteenths, is the bottom four bits.

```quiz
The 8-bit bus holds `0011 0110`, and the point is agreed to sit after the fourth bit. What value does it hold? Type a decimal number.

= 3.375
hint: The top four bits `0011` are the whole part. The bottom four `0110` are worth 1/2, 1/4, 1/8 and 1/16.
hint: `0110` after the point is 1/4 + 1/8. Or: the whole bus is 54, and 54 / 16 = ?

> The whole part `0011` is 3. After the point, `0110` is 0.25 + 0.125 = 0.375. Total 3.375. Check it as an integer: `0011 0110` is 54, and 54 / 16 = 3.375.
```

```code
title: Whole part and sixteenths
lang: sv
hint: Press Check. The starter swapped the two halves.
hint: The whole part is the four bits left of the point, which are the top four bits.
hint: `assign whole = x[7:4];` and `assign sixteenths = x[3:0];`
`x` has 4 bits before the point and 4 after. Write `fx_parts`: `whole` is the whole-number part, and `sixteenths` is the fraction counted in sixteenths. For 6.75 = `0110.1100`, `whole` is 6 and `sixteenths` is 12 (12/16 = 0.75).

~~~starter
module fx_parts(input logic [7:0] x, output logic [3:0] whole, sixteenths);
  assign whole = x[3:0];
  assign sixteenths = x[7:4];
endmodule
~~~
~~~check
logic [7:0] x;
logic [3:0] whole, sixteenths;
fx_parts dut(.x(x), .whole(whole), .sixteenths(sixteenths));
initial begin
  x = 8'b0110_1100; #1
  `CHECK("x=0110.1100 (6.75): whole", whole, 4'd6)
  `CHECK("x=0110.1100 (6.75): sixteenths", sixteenths, 4'd12)
  x = 8'b1001_0010; #1
  `CHECK("x=1001.0010 (9.125): whole", whole, 4'd9)
  `CHECK("x=1001.0010 (9.125): sixteenths", sixteenths, 4'd2)
  $finish;
end
~~~
~~~solution
module fx_parts(input logic [7:0] x, output logic [3:0] whole, sixteenths);
  assign whole = x[7:4];
  assign sixteenths = x[3:0];
endmodule
~~~
```

Going the other way, a whole number `n` becomes fixed point by putting it left of the point and filling the fraction with 0s: `{n, 4'b0000}`. Writing `{4'b0000, n}` instead puts `n` *right* of the point, so it means n/16. The bits are the same; only the agreed point differs.

```code
title: A whole number into fixed point
lang: sv
hint: Press Check. The starter put `n` to the right of the point, so 3 came out as 3/16.
hint: `n` belongs in the top four bits. What goes in the four fraction bits of a whole number?
hint: `assign x = {n, 4'b0000};` and `assign xhalf = {n, 4'b1000};`
Write `fx_whole`: `x` is the 4-bit whole number `n` in the 4.4 format above, and `xhalf` is n + 0.5 in the same format.

~~~starter
module fx_whole(input logic [3:0] n, output logic [7:0] x, xhalf);
  assign x = {4'b0000, n};
  assign xhalf = {4'b0000, n};
endmodule
~~~
~~~check
logic [3:0] n;
logic [7:0] x, xhalf;
fx_whole dut(.n(n), .x(x), .xhalf(xhalf));
initial begin
  n = 4'd3; #1
  `CHECK("n=3: x is 0011.0000", x, 8'b0011_0000)
  `CHECK("n=3: xhalf is 0011.1000 (3.5)", xhalf, 8'b0011_1000)
  n = 4'd12; #1
  `CHECK("n=12: x is 1100.0000", x, 8'b1100_0000)
  `CHECK("n=12: xhalf is 1100.1000 (12.5)", xhalf, 8'b1100_1000)
  $finish;
end
~~~
~~~solution
module fx_whole(input logic [3:0] n, output logic [7:0] x, xhalf);
  assign x = {n, 4'b0000};
  assign xhalf = {n, 4'b1000};
endmodule
~~~
```

## Step 2: The Ua.b formats

The course names these formats **Ua.b**: an **u**nsigned number with `a` bits before the point and `b` bits after it. What we used above is U4.4. The slides write 6.75 in three formats:

```text
U4.4   0110.1100     = 01101100
U3.5   110.11000     = 11011000
U6.2   000110.11     = 00011011
```

The value is 6.75 every time, so the bits sit in different places. Going from U4.4 to U3.5, every bit slides one place left: the 6 must still be worth 6 relative to the point. U3.5 dropped a leading 0 and gained a 0 at the end. U6.2 is the other way: two more 0s on the left, and the two 1/8 and 1/16 bits are gone (here they were 0, so nothing is lost).

Moving the point is a shift. U4.4 to U6.2 means two fewer fraction bits, so shift right by 2: `x >> 2`, the logical shift from [Shifts and rotates](#/m4-shift-1). The two lowest bits fall off. If they were not 0, the value gets rounded down.

Common formats are 8, 16 or 32 bits in total. U8.8 is often used for sensor data, audio and pixels.

```quiz
A register holds `01101100`, which a U4.4 module wrote as 6.75. Another module reads the same register but thinks it is U6.2. What value does it see?

- [ ] 6.75, because the bits did not change. :: The bits are the same, but the reader puts the point in a different place. Bits alone don't carry the format.
- [x] 27, because it reads `011011.00`.
- [ ] 1.6875, because it moves the point left. :: Moving to U6.2 puts the point two places further *right*: six bits before it, not two.
- [ ] 108, because it reads the bits as an integer. :: That would be U8.0. U6.2 still has two fraction bits, so 108 is divided by 4.

> U6.2 puts the point after six bits: `011011.00` = 16 + 8 + 2 + 1 = 27. Equivalently, the integer 108 counted in quarters is 108 / 4 = 27. Nothing in the wires says which format was meant. If two parts of a design disagree, you get a wrong answer and no error.
```

```code
title: U4.4 to U6.2
lang: sv
hint: Press Check. The starter shifted the wrong way, so 6.75 grew.
hint: U6.2 has two fewer fraction bits. The two lowest bits must fall off.
hint: `assign y = x >> 2;`
Write `u44_to_u62`: `x` is U4.4 and `y` is the same value in U6.2 (rounded down when the two lowest bits don't fit).

~~~starter
module u44_to_u62(input logic [7:0] x, output logic [7:0] y);
  assign y = x << 2;
endmodule
~~~
~~~check
logic [7:0] x, y;
u44_to_u62 dut(.x(x), .y(y));
initial begin
  x = 8'b0110_1100; #1 `CHECK("x=0110.1100 (6.75)", y, 8'b000110_11)
  x = 8'b1111_0100; #1 `CHECK("x=1111.0100 (15.25)", y, 8'b001111_01)
  x = 8'b0010_0011; #1 `CHECK("x=0010.0011 (2.1875): rounds down to 2.0", y, 8'b000010_00)
  $finish;
end
~~~
~~~solution
module u44_to_u62(input logic [7:0] x, output logic [7:0] y);
  assign y = x >> 2;
endmodule
~~~
```

## Step 3: Qa.b: the top bit is negative

For negative fractions, the course uses **Qa.b**: a two's complement number with `a` bits before the point and `b` after. The `a` bits **include the sign bit**. So Q4.4 is 8 bits: a sign bit, three more whole-number bits, and four fraction bits.

Two's complement works exactly as in [Two's complement](#/m1-sign-2): the top column is negative. In Q4.4 the columns are:

```text
column   -8   4   2   1 . 1/2 1/4 1/8 1/16
bit       1   0   0   1 .  0   1   0   0
value    -8         + 1       + 0.25        = -6.75
```

The instructor's reading trick from Lecture 11: see the 1 in the top column, start at −8, then add every other 1. So `1001.0100` is −8 + 1 + 0.25 = −6.75.

Because the sign bit uses one of the `a` bits, Q4.4 reaches only from −8 (`1000.0000`) up to 7.9375 (`0111.1111`). U4.4 reaches 15.9375 with the same 8 bits.

```quiz
**From DDCA Exercise 5.39:** "Convert the following Q4.4 (two's complement binary fixed-point numbers) to base 10. The implied binary point is explicitly shown to aid in your interpretation. (a) 0101.1000 (b) 1111.1111 (c) 1000.0000"

Part (a) is 4 + 1 + 0.5 = 5.5. Give part **(b)**.

= -0.0625
= -1/16
hint: The top bit is 1, so start at −8.
hint: −8 + 4 + 2 + 1 + 0.5 + 0.25 + 0.125 + 0.0625 = ?

> −8 + 7.9375 = −0.0625. All 1s is −1 in any two's complement integer, and here that integer counts sixteenths, so it is −1/16, the negative number closest to 0.
```

```quiz
Part **(c)** of the same exercise: what is `1000.0000` in Q4.4?

= -8
hint: Only the top column has a 1. What does the top column weigh in Q4.4?

> Only the −8 column is set, so the value is −8. It is the most negative Q4.4 value. There is no +8 in Q4.4, for the same reason there is no +8 in a 4-bit integer.
```

Signal processing often uses **Q1.15**: 16 bits, one bit before the point (the sign) and 15 after.

```quiz
What range of values can Q1.15 hold?

- [ ] From −1 to +1, both included. :: +1 would need `01.000...`, two bits before the point. The one bit before the point is the sign bit, so the top is one step below 1.
- [ ] From 0 to just under 2. :: That is U1.15. In Q1.15 the bit before the point is the sign bit and weighs −1.
- [x] From −1 up to just under +1.
- [ ] From −2 to just under +2. :: That would need two bits before the point (Q2.14). Q1.15 has only the sign bit there.

> The single bit before the point is the sign bit, worth −1. With it set and all else 0 you get −1. With it clear and all 15 fraction bits set you get 1 − 2⁻¹⁵, the step just below 1. The slides write the range as [−1, 1).
```

## Step 4: Negating a Q number

To negate a Q number, use invert-and-add-1 from [Reversing the sign, and subtracting by adding](#/m1-sign-3). The only thing to watch: the 1 goes in at the **LSB**, the lowest bit, not at the binary point. In Q4.4 the LSB is worth 1/16.

The slide example, −6.75 in Q4.4:

```text
 6.75     0110.1100
 invert   1001.0011
 add 1    1001.0100    = -8 + 1 + 0.25 = -6.75
            (added at the 1/16 column)
```

Adding 1 at the point instead (`+ 0001.0000`) would give `1010.0011` = −5.8125. That is wrong.

Why the LSB? The whole bus is an integer counting sixteenths. Negating that integer is plain invert-and-add-1. In SystemVerilog, `~x + 8'd1` adds 1 to the bottom of the bus, which is exactly the 1/16 column.

```code
title: Negate a Q4.4 number
lang: sv
hint: Press Check. The starter only inverts, so every answer is 1/16 too small.
hint: After inverting, add one at the LSB, the 1/16 column, not at the point.
hint: `assign y = ~x + 8'd1;`
Write `q44_neg`: `y` is −x, both in Q4.4.

~~~starter
module q44_neg(input logic [7:0] x, output logic [7:0] y);
  assign y = ~x;
endmodule
~~~
~~~check
logic [7:0] x, y;
q44_neg dut(.x(x), .y(y));
initial begin
  x = 8'b0110_1100; #1 `CHECK("x=6.75 -> -6.75", y, 8'b1001_0100)
  x = 8'b1101_1000; #1 `CHECK("x=-2.5 -> 2.5", y, 8'b0010_1000)
  x = 8'b0000_0001; #1 `CHECK("x=0.0625 -> -0.0625", y, 8'b1111_1111)
  x = 8'b0000_0000; #1 `CHECK("x=0 -> 0", y, 8'b0000_0000)
  $finish;
end
~~~
~~~solution
module q44_neg(input logic [7:0] x, output logic [7:0] y);
  assign y = ~x + 8'd1;
endmodule
~~~
```

A common use of negation is the **magnitude**, the size of a number without its sign: 6.75 for both 6.75 and −6.75. If the sign bit is 0, keep the number. If it is 1, negate it. A `?:` mux picks.

```code
title: Magnitude of a Q4.4 number
lang: sv
hint: Press Check. The starter returns `x` even when it is negative.
hint: The sign bit `x[7]` tells you whether to negate. Use `?:` to pick `x` or its negative.
hint: `assign mag = x[7] ? ~x + 8'd1 : x;`
Write `q44_mag`: `mag` is the magnitude of the Q4.4 number `x`, in Q4.4. (For −8 the answer, 8, does not fit; ignore that case.)

~~~starter
module q44_mag(input logic [7:0] x, output logic [7:0] mag);
  assign mag = x;
endmodule
~~~
~~~check
logic [7:0] x, mag;
q44_mag dut(.x(x), .mag(mag));
initial begin
  x = 8'b1001_0100; #1 `CHECK("x=-6.75", mag, 8'b0110_1100)
  x = 8'b0110_1100; #1 `CHECK("x=6.75", mag, 8'b0110_1100)
  x = 8'b1111_1000; #1 `CHECK("x=-0.5", mag, 8'b0000_1000)
  x = 8'b0101_1000; #1 `CHECK("x=5.5", mag, 8'b0101_1000)
  $finish;
end
~~~
~~~solution
module q44_mag(input logic [7:0] x, output logic [7:0] mag);
  assign mag = x[7] ? ~x + 8'd1 : x;
endmodule
~~~
```

## Step 5: Put it together

Multiplying fixed-point numbers is an integer multiply plus a shift. The instructor's rule from Lecture 11: U4.4 × U4.4 gives a **U8.8** product. The whole parts multiply (up to 15 × 15, which needs 8 bits), and so do the fraction steps (1/16 × 1/16 = 1/256, which needs 8 fraction bits).

Worked example, 2.0 × 1.5:

```text
2.0  = 0010.0000 = 32 sixteenths
1.5  = 0001.1000 = 24 sixteenths
32 × 24 = 768 = 0000 0011 . 0000 0000   (U8.8: point after bit 8)
                       = 3.0
```

To get the answer back in U4.4, keep 4 bits on each side of the point. The point sits between bits 7 and 8, so keep bits [11:4]. That drops the top 4 whole bits (they must be 0, or the answer is too big) and the lowest 4 fraction bits (rounding down). Here bits [11:4] are `0011 0000` = 3.0.

```code
title: A U4.4 multiplier
lang: sv
hint: Press Check. The starter keeps the low 8 bits of the product, so the point is in the wrong place.
hint: First form the full 16-bit product `p = a * b` (U8.8). The U4.4 answer has 4 whole bits and 4 fraction bits around the point between bits 7 and 8.
hint: `assign p = a * b;` and `assign y = p[11:4];`
Write `u44_mul`: `y` = a × b, where `a`, `b` and `y` are all U4.4. Make a 16-bit product first (the `*` from [Transfer characteristics](#/m1-volt-3)). Assume the answer is below 16.

~~~starter
module u44_mul(input logic [7:0] a, b, output logic [7:0] y);
  logic [15:0] p;
  assign p = a * b;
  assign y = p[7:0];
endmodule
~~~
~~~check
logic [7:0] a, b, y;
u44_mul dut(.a(a), .b(b), .y(y));
initial begin
  a = 8'b0010_0000; b = 8'b0001_1000; #1 `CHECK("a=2.0 b=1.5 -> 3.0", y, 8'b0011_0000)
  a = 8'b0001_1000; b = 8'b0010_0100; #1 `CHECK("a=1.5 b=2.25 -> 3.375", y, 8'b0011_0110)
  a = 8'b0000_0100; b = 8'b0000_0100; #1 `CHECK("a=0.25 b=0.25 -> 0.0625", y, 8'b0000_0001)
  a = 8'b0011_1000; b = 8'b0100_0000; #1 `CHECK("a=3.5 b=4.0 -> 14.0", y, 8'b1110_0000)
  a = 8'b0000_1000; b = 8'b0000_0001; #1 `CHECK("a=0.5 b=0.0625 -> 0 (1/32 rounds down)", y, 8'b0000_0000)
  $finish;
end
~~~
~~~solution
module u44_mul(input logic [7:0] a, b, output logic [7:0] y);
  logic [15:0] p;
  assign p = a * b;
  assign y = p[11:4];
endmodule
~~~
```

```quiz
A U4.4 multiplier keeps product bits [11:4]. Someone changes it to keep bits [15:8] "to keep the top half". What does 3.0 × 2.0 give now?

- [ ] 6.0, because the top half holds the whole part. :: The top half `p[15:8]` is the U8.8 whole part, but read as U4.4 the point moves 4 places, dividing it by 16.
- [ ] 96.0, because the answer moved 4 places left. :: The bits moved right, not left: dropping 4 more low bits divides by 16.
- [x] 0.375, because the 6 now lands right of the point.
- [ ] 0, because the top half is always 0 for small values. :: The top half holds the whole part, 6, which is not 0. It is just read in the wrong place.

> 48 × 32 = 1536 = `0000 0110 . 0000 0000` in U8.8. Bits [15:8] are `0000 0110`. Read as U4.4 that is `0000.0110` = 0.375, which is 6/16. Picking the wrong slice puts the point in the wrong place, which scales the answer by a power of 2.
```

## Recap

- In fixed point the binary point is agreed on, not stored. The bus holds an integer that counts the smallest step (1/16 in U4.4).
- Ua.b is unsigned with `a` whole bits and `b` fraction bits. Changing format is a shift; the same bits read in another format give a different value.
- Qa.b is two's complement, and its `a` whole bits include the sign bit. The top column is negative: Q4.4 runs from −8 to 7.9375.
- Negate a Q number by inverting and adding 1 at the LSB, not at the point.
- U4.4 × U4.4 is a U8.8 product. Keep bits [11:4] to get U4.4 back.
