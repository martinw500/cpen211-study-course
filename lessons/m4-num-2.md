# Fixed-point arithmetic and saturation

By the end of this lesson you can add fixed-point numbers with an ordinary adder, give the range of any Ua.b or Qa.b format, and build adders that saturate (stop at the largest value) instead of wrapping around.

## Step 1: Adding is just adding

A U4.4 number is an integer that counts sixteenths ([Fixed-point numbers](#/m4-num-1)). Two counts of sixteenths add like any two integers, and the answer is still in sixteenths. So an ordinary 8-bit adder adds two U4.4 numbers, and the point stays where it was.

Worked example, 3.5 + 2.25 in U4.4:

```text
   3.5    0011.1000     (56 sixteenths)
 + 2.25   0010.0100     (36 sixteenths)
 ------   ---------
   5.75   0101.1100     (92 sixteenths)
```

The carries cross the point like any other column: 1/2 + 1/2 makes a carry into the 1s column, the same way 1 + 1 carries into the 2s column.

This works only when both numbers use the **same format**. A U4.4 and a U6.2 cannot go straight into one adder. Their points sit in different places, like adding 3.5 and 2.25 written as `35` and `225` without lining up the decimal points. First shift one so the points line up, then add. To turn U4.4 into U6.2, shift right by 2 (from [Fixed-point numbers](#/m4-num-1)).

```quiz
Add 1.75 and 4.625 in U4.4. Type the 8-bit result.

= 01100110
= 0110.0110
= 0110_0110
hint: 1.75 = `0001.1100` and 4.625 = `0100.1010`.
hint: Add them like 8-bit integers. The carry from the 1/4 column goes into the 1/2 column.

> 1.75 is `0001.1100` (28 sixteenths) and 4.625 is `0100.1010` (74 sixteenths). Their sum is 102 sixteenths, `0110.0110` = 4 + 2 + 0.25 + 0.125 = 6.375.
```

```code
title: Adding two different formats
lang: sv
hint: Press Check. The starter adds the bits straight, but the two points are in different places.
hint: Turn `a` into U6.2 first: two fraction bits fewer means a shift right by 2. Then add.
hint: `assign s = (a >> 2) + b;`
Write `mix_add`: `a` is U4.4, `b` is U6.2, and `s` = a + b in U6.2. (Any 1/8 and 1/16 bits of `a` are dropped. Assume the sum fits.)

~~~starter
module mix_add(input logic [7:0] a, b, output logic [7:0] s);
  assign s = a + b;
endmodule
~~~
~~~check
logic [7:0] a, b, s;
mix_add dut(.a(a), .b(b), .s(s));
initial begin
  a = 8'b0110_1100; b = 8'b001010_10; #1 `CHECK("a=6.75 (U4.4) b=10.5 (U6.2) -> 17.25", s, 8'b010001_01)
  a = 8'b0010_0011; b = 8'b000011_01; #1 `CHECK("a=2.1875 b=3.25 -> 5.25 (a's 1/16 and 1/8 dropped)", s, 8'b000101_01)
  a = 8'b1111_1111; b = 8'b101000_00; #1 `CHECK("a=15.9375 b=40.0 -> 55.75", s, 8'b110111_11)
  $finish;
end
~~~
~~~solution
module mix_add(input logic [7:0] a, b, output logic [7:0] s);
  assign s = (a >> 2) + b;
endmodule
~~~
```

## Step 2: The range of a format

Every format has a smallest and a largest value. Work them out from the column weights.

**Ua.b:** the smallest is 0 (all 0s). The largest is all 1s, which is one step below 2^a. One step is 2^−b. So the largest is 2^a − 2^−b. U4.4: 16 − 1/16 = 15.9375.

**Qa.b:** the top column weighs −2^(a−1). The most negative value is that column alone: −2^(a−1). The most positive is everything except that column: 2^(a−1) − 2^−b. Q4.4: −8 up to 8 − 1/16 = 7.9375.

```text
format   smallest   largest          bits
U4.4     0          15.9375          1111.1111
Q4.4     -8         7.9375           0111.1111   (smallest is 1000.0000)
```

```quiz
**From DDCA Exercise 5.32:** "What is the range of numbers that can be represented by the following number systems? (a) U12.12 format (24-bit unsigned fixed-point numbers with 12 integer bits and 12 fraction bits) ... (c) Q12.12 format (24-bit two's complement fixed-point numbers with 12 integer bits and 12 fraction bits)"

Give the **smallest** value in part (c), Q12.12.

= -2048
= -2^11
hint: In Qa.b the `a` whole bits include the sign bit. Here a = 12.
hint: The most negative value is the top column alone, which weighs −2^(a−1).

> The sign bit is one of the 12 whole bits, so the top column weighs −2^11 = −2048. With only that bit set, the value is −2048. If you said −4096, you gave the sign bit a column of its own on top of the 12. The `a` bits include it. The largest Q12.12 value is 2048 − 2^−12. For part (a), U12.12 runs from 0 to 4096 − 2^−12 ≈ 4095.99976.
```

Here is the same range idea as a circuit. A value that fits U4.4 may not fit Q4.4, because Q4.4 gave one of its whole bits to the sign.

```code
title: Does it fit in Q4.4?
lang: sv
hint: Press Check. The starter says everything fits.
hint: Q4.4 goes up to 7.9375. Which U4.4 values are 8 or more? Look at one bit.
hint: `assign fits = ~x[7];`
Write `u44_fits_q44`: `x` is U4.4, and `fits` is 1 when the same value can be stored in Q4.4 (with the same bits).

~~~starter
module u44_fits_q44(input logic [7:0] x, output logic fits);
  assign fits = 1'b1;
endmodule
~~~
~~~check
logic [7:0] x;
logic fits;
u44_fits_q44 dut(.x(x), .fits(fits));
initial begin
  x = 8'b0111_1111; #1 `CHECK("x=7.9375", fits, 1'b1)
  x = 8'b1000_0000; #1 `CHECK("x=8.0", fits, 1'b0)
  x = 8'b0000_0001; #1 `CHECK("x=0.0625", fits, 1'b1)
  x = 8'b1100_1000; #1 `CHECK("x=12.5", fits, 1'b0)
  $finish;
end
~~~
~~~solution
module u44_fits_q44(input logic [7:0] x, output logic fits);
  assign fits = ~x[7];
endmodule
~~~
```

## Step 3: When the sum doesn't fit, it wraps

The slide example: 12 + 7.5 in U4.4. The true sum, 19.5, is above 15.9375.

```text
   12.0    1100.0000
 +  7.5    0111.1000
 -------  ----------
          1 0011.1000     the 9th bit has no wire
   3.5      0011.1000     what the 8-bit bus holds
```

The adder makes a carry out of the top column, but the bus has only 8 wires, so the carry is lost ([Adding binary numbers, and overflow](#/m1-num-5)). The answer **wraps around** from the top of the range to the bottom: 19.5 − 16 = 3.5.

Why is this so bad? In Lecture 11 (Oct 15) the instructor gave two examples. In audio, the samples are signed. A loud sound near the top of the range, made a bit louder, wraps to the most negative value. The speaker cone jumps from one end to the other in one sample, "and you hear a click in the audio and it sounds horrible". In a picture, a bright pixel made a little brighter wraps to a dark pixel: a black dot in a white sky.

For a signed Q format, use the overflow rule from [Signed overflow](#/m1-sign-4): two inputs with the same sign give a sum with the other sign. At 8 bits it is `ovf = ~(a[7] ^ b[7]) & (s[7] ^ a[7])`. The binary point changes nothing. It is the same 8-bit adder.

```quiz
An audio sample is 7.5 in Q4.4. A filter adds 1.0 to it. What does the 8-bit result hold, and what does the listener hear?

- [ ] 7.9375, the top of the range, so the sound just stops growing. :: That is what a saturating adder would give. A plain adder keeps only the low 8 bits of the sum.
- [x] −7.5, so the sample jumps to near the bottom, a click.
- [ ] 8.5, because the adder has a carry out for the extra bit. :: The bus has only 8 wires, and Q4.4 tops out at 7.9375. 8.5 cannot be stored.
- [ ] 0.5, because the extra 8 is dropped from the result. :: Dropping 16 (not 8) is what wrapping does: 8.5 − 16 = −7.5.

> 7.5 = `0111.1000` and 1.0 = `0001.0000`. The sum is `1000.1000`, whose top bit is now 1: −8 + 0.5 = −7.5. Two positive inputs gave a negative result, so it is signed overflow. The waveform jumps from the top of the range to near the bottom in one sample, and that sudden jump is the click.
```

"Why not just add one more wire?" That works. Two Q4.4 numbers lie between −8 and 8, so their sum lies between −16 and 16, which always fits in **Q5.4** (9 bits). To widen a signed number by one bit, copy its sign bit on top: sign extension from [Sign extension and zero extension](#/m1-sign-5). The extra bit is often called a **guard bit**.

```text
 -6     1010.0000  ->  1 1010.0000
 -5     1011.0000  ->  1 1011.0000
 sum                 1 0101.0000   = -16 + 4 + 1 = -11   (Q5.4: the top column is -16)
```

The catch: the next adder in a chain needs 10 bits, the one after 11, and so on. Somewhere the result has to go back into 8 bits, and then the overflow problem is back.

```code
title: One guard bit
lang: sv
hint: Press Check. The starter zero-extends both inputs (a 0 on top), so a negative input turns into a large positive one.
hint: Widen each input to 9 bits by copying its sign bit, `{a[7], a}`, then add.
hint: `assign s = {a[7], a} + {b[7], b};`
Write `q44_add_wide`: `a` and `b` are Q4.4, and `s` is their exact sum in Q5.4 (9 bits).

~~~starter
module q44_add_wide(input logic [7:0] a, b, output logic [8:0] s);
  assign s = a + b;
endmodule
~~~
~~~check
logic [7:0] a, b;
logic [8:0] s;
q44_add_wide dut(.a(a), .b(b), .s(s));
initial begin
  a = 8'b1010_0000; b = 8'b1011_0000; #1 `CHECK("a=-6 b=-5 -> -11", s, 9'b1_0101_0000)
  a = 8'b0111_1000; b = 8'b0001_0000; #1 `CHECK("a=7.5 b=1.0 -> 8.5", s, 9'b0_1000_1000)
  a = 8'b0011_0000; b = 8'b1011_0000; #1 `CHECK("a=3 b=-5 -> -2", s, 9'b1_1110_0000)
  a = 8'b1111_1000; b = 8'b0000_0100; #1 `CHECK("a=-0.5 b=0.25 -> -0.25", s, 9'b1_1111_1100)
  a = 8'b1000_0000; b = 8'b1000_0000; #1 `CHECK("a=-8 b=-8 -> -16", s, 9'b1_0000_0000)
  $finish;
end
~~~
~~~solution
module q44_add_wide(input logic [7:0] a, b, output logic [8:0] s);
  assign s = {a[7], a} + {b[7], b};
endmodule
~~~
```

## Step 4: Saturating arithmetic

**Saturating arithmetic** means: when the true answer is too big, give the largest value instead of wrapping. 19.5 does not fit in U4.4, so give 15.9375, the closest value that does. The slide example:

```text
In U4.4:  11000000 + 01111000 = 11111111
            12     +    7.5   = 15.9375
```

15.9375 is wrong too, but it is the least wrong answer the format has. The sound gets clipped instead of clicking, and the pixel stays white instead of going black. That is why fixed-point signal processing almost always saturates.

For unsigned numbers, the carry out tells you that the sum didn't fit ([Adding binary numbers, and overflow](#/m1-num-5)). So: make the 9-bit sum with `{c, s} = a + b`. If `c` is 1, output all 1s. Otherwise output `s`. That is one more mux after the adder.

```code
title: A saturating U4.4 adder
lang: sv
hint: Press Check. The starter wraps around: 12 + 7.5 gives 3.5.
hint: Keep the carry out with `{c, s} = a + b;`. When `c` is 1, the output is the largest U4.4 value.
hint: `assign {c, s} = a + b;` and `assign y = c ? 8'hFF : s;`
Write `sat_add_u44`: `y` = a + b in U4.4, but 15.9375 (`8'hFF`) whenever the true sum is 16 or more.

~~~starter
module sat_add_u44(input logic [7:0] a, b, output logic [7:0] y);
  assign y = a + b;
endmodule
~~~
~~~check
logic [7:0] a, b, y;
sat_add_u44 dut(.a(a), .b(b), .y(y));
initial begin
  a = 8'b1100_0000; b = 8'b0111_1000; #1 `CHECK("a=12 b=7.5 -> 15.9375", y, 8'b1111_1111)
  a = 8'b0011_1000; b = 8'b0010_0100; #1 `CHECK("a=3.5 b=2.25 -> 5.75", y, 8'b0101_1100)
  a = 8'b1000_0000; b = 8'b0000_1000; #1 `CHECK("a=8 b=0.5 -> 8.5 (top bit 1, no overflow)", y, 8'b1000_1000)
  a = 8'b1111_1111; b = 8'b0000_0001; #1 `CHECK("a=15.9375 b=0.0625 -> 15.9375", y, 8'b1111_1111)
  a = 8'b1000_0000; b = 8'b1000_0000; #1 `CHECK("a=8 b=8 -> 15.9375", y, 8'b1111_1111)
  $finish;
end
~~~
~~~solution
module sat_add_u44(input logic [7:0] a, b, output logic [7:0] y);
  logic c;
  logic [7:0] s;
  assign {c, s} = a + b;
  assign y = c ? 8'hFF : s;
endmodule
~~~
```

```quiz
A designer's saturating U4.4 adder outputs `8'h00` instead of `8'hFF` when the sum overflows. "Zero is safer than a big number." What does 12 + 7.5 give, and why is that a poor choice?

- [ ] 0, and that is fine, because 0 is the safest value. :: The point of saturating is to stay as close as possible to the true answer. 0 is further from 19.5 than the wrapped 3.5.
- [ ] 15.9375, because the carry still forces all 1s. :: The carry only picks between the mux inputs. With `8'h00` on that input, the output is 0.
- [ ] 3.5, because the mux only acts on signed numbers. :: The mux acts on the carry out. With the carry at 1, it picks `8'h00`.
- [x] 0, which is even further from 19.5 than wrapping.

> The carry out is 1, so the mux picks `8'h00`, giving 0. The true answer is 19.5. Wrapping gave 3.5, and 0 is worse still: a bright pixel goes fully black. Saturation picks the largest value because it is the closest one the format can hold.
```

## Step 5: Put it together

A signed Q4.4 adder can overflow two ways. Two big positive numbers should give 7.9375 (`0111.1111`, `8'h7F`). Two big negative numbers should give −8 (`1000.0000`, `8'h80`). The overflow test from Step 3 tells you that it overflowed. The sign of the inputs tells you which way. On overflow both inputs have the same sign, so `a[7]` is enough: 0 means it went too high, and 1 means too low.

Worked trace, −6 + −5 (true sum −11):

- a = `1010.0000` (-6), b = `1011.0000` (-5), and s = `0101.0000` (+5, wrapped).
- The inputs have the same sign (1 and 1), but the output's sign is different (0). That is overflow.
- `a[7]` = 1, so the true sum is too low: y = `1000.0000` (-8).

Careful with `s[7]`: after an overflow, `s` has the wrong sign (that is what overflow means). Choosing with `s[7] ? 8'h80 : 8'h7F` would saturate the wrong way every time.

```code
title: A saturating Q4.4 adder
lang: sv
hint: Press Check. The starter wraps: 6.5 + 3 gives a negative answer.
hint: First compute `s` and `ovf` with the rule recalled in Step 3. On overflow, pick `8'h7F` or `8'h80` by the sign of `a`.
hint: `assign y = ovf ? (a[7] ? 8'h80 : 8'h7F) : s;`
Write `sat_add_q44`: `y` = a + b in Q4.4, but 7.9375 (`8'h7F`) if the true sum is too big, and −8 (`8'h80`) if it is too small.

~~~starter
module sat_add_q44(input logic [7:0] a, b, output logic [7:0] y);
  assign y = a + b;
endmodule
~~~
~~~check
logic [7:0] a, b, y;
sat_add_q44 dut(.a(a), .b(b), .y(y));
initial begin
  a = 8'b0110_1000; b = 8'b0011_0000; #1 `CHECK("a=6.5 b=3 -> 7.9375", y, 8'h7F)
  a = 8'b1010_0000; b = 8'b1011_0000; #1 `CHECK("a=-6 b=-5 -> -8", y, 8'h80)
  a = 8'b0011_0000; b = 8'b1011_0000; #1 `CHECK("a=3 b=-5 -> -2", y, 8'b1110_0000)
  a = 8'b1110_0000; b = 8'b1111_0000; #1 `CHECK("a=-2 b=-1 -> -3 (carry out, no overflow)", y, 8'b1101_0000)
  a = 8'b0111_1111; b = 8'b0000_0001; #1 `CHECK("a=7.9375 b=0.0625 -> 7.9375", y, 8'h7F)
  a = 8'b1000_0000; b = 8'b1111_1111; #1 `CHECK("a=-8 b=-0.0625 -> -8", y, 8'h80)
  a = 8'b1100_1000; b = 8'b1011_1000; #1 `CHECK("a=-3.5 b=-4.5 -> -8 (fits exactly)", y, 8'h80)
  a = 8'b1000_0000; b = 8'b0111_1111; #1 `CHECK("a=-8 b=7.9375 -> -0.0625", y, 8'hFF)
  $finish;
end
~~~
~~~solution
module sat_add_q44(input logic [7:0] a, b, output logic [7:0] y);
  logic [7:0] s;
  logic ovf;
  assign s = a + b;
  assign ovf = ~(a[7] ^ b[7]) & (s[7] ^ a[7]);
  assign y = ovf ? (a[7] ? 8'h80 : 8'h7F) : s;
endmodule
~~~
```

```quiz
Someone reuses the unsigned rule in the Q4.4 adder: "saturate to `8'h7F` whenever the carry out is 1". What does −2 + −1 give?

- [ ] −3, because the carry out is 0 for this sum. :: `1110.0000 + 1111.0000` = `1 1101.0000`. The carry out is 1.
- [x] 7.9375, though the true answer −3 fits.
- [ ] −8, because both inputs are negative. :: This rule only ever outputs `8'h7F` on a carry. It never looks at the signs.
- [ ] −3, because a carry out means the answer is exact. :: A carry out does make the rule fire here, so the mux picks `8'h7F`.

> Two negative inputs both have a 1 in the top column, so their sum always makes a carry out, even when the answer fits ([Signed overflow](#/m1-sign-4): carry out is not overflow). So the unsigned rule replaces a correct −3 with +7.9375, a loud click from a sum that never overflowed. Signed formats need the signed overflow rule.
```

## Recap

- Adding two numbers in the same fixed-point format is a plain integer add. The point stays put. Different formats must be shifted to line up first.
- Ua.b runs from 0 to 2^a − 2^−b. Qa.b runs from −2^(a−1) to 2^(a−1) − 2^−b, because the sign bit is one of the `a` bits.
- A sum that doesn't fit wraps around: a click in audio, a dark pixel in a bright image.
- One extra integer bit (sign-extend both inputs) makes any sum of two Q4.4 numbers fit, but each add in a chain needs another bit.
- Saturating arithmetic outputs the largest (or most negative) value instead. Unsigned: saturate when the carry out is 1. Signed: saturate when the overflow rule fires, toward the inputs' sign.
