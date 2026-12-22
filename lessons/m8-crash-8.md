# Crash 8: What the other crash lessons skipped, from zero

This lesson covers the topics the earlier crash lessons only mentioned or left out: fixed-point numbers and saturating math, product of sums and prime implicants, the asynchronous reset, transmission gates and power, how branch predictors guess, and privilege levels. Each step teaches one topic from zero, with pictures, and then tests it.

## Step 1: Fixed-point numbers

**What it's for.** So far every bus held a whole number. But sensors, audio and pixels need fractions, like 6.75. A bus is still just wires, each near 0 V or near 3.3 V, and there is no wire for a "point". The trick is that everyone agrees where the point would go. That is **fixed point**: the **binary point** (the binary version of the decimal point) sits at an agreed place, and it is not stored anywhere.

**Columns after the point keep halving.** Put the point after the fourth bit. To the left the columns weigh 8, 4, 2, 1 as usual. To the right they weigh 1/2, 1/4, 1/8, 1/16. Click the fields to see each bit of 6.75:

```figure
fields
6.75 with the point after the fourth bit. Each field is one column.
7:7 8, 6:6 4, 5:5 2, 4:4 1, 3:3 1/2, 2:2 1/4, 1:1 1/8, 0:0 1/16
value 0x6C
```

The bits are `0110.1100`: 4 + 2 + 0.5 + 0.25 = 6.75.

**A faster way to read it.** As a whole number, `01101100` is 108. With 4 bits after the point, the smallest step is 1/16, so the value is 108 sixteenths: 108 / 16 = 6.75. The hardware only ever sees the integer 108. Only the designer knows to divide by 16.

**The names.** The course writes **Ua.b** for an **u**nsigned number with `a` bits before the point and `b` bits after. So the number above is U4.4: 8 bits in total.

```quiz
A U4.4 bus holds `0011 0110`. What value is it? Type a decimal number.

= 3.375
hint: The top four bits `0011` are the whole part. The bottom four `0110` are worth 1/2, 1/4, 1/8 and 1/16.
hint: Or read the whole bus as an integer and divide by 16.

> The whole part `0011` is 3. After the point, `0110` is 1/4 + 1/8 = 0.375. Total 3.375. As an integer the bus is 54, and 54 / 16 = 3.375.
```

**Signed fixed point: Qa.b.** For negative fractions the course writes **Qa.b**: a two's complement number with `a` bits before the point (the sign bit is one of them) and `b` after. Two's complement works as before: the top column is negative. In Q4.4 the top column weighs −8:

```figure
fields
−6.75 in Q4.4. The top column weighs −8.
7:7 −8, 6:6 4, 5:5 2, 4:4 1, 3:3 1/2, 2:2 1/4, 1:1 1/8, 0:0 1/16
value 0x94
```

Read it like the lecture does: the 1 in the top column means "start at −8", then add every other 1. So `1001.0100` is −8 + 1 + 0.25 = −6.75.

```quiz
**From DDCA Exercise 5.39 (b):** "Convert the following Q4.4 (two's complement binary fixed-point numbers) to base 10. The implied binary point is explicitly shown to aid in your interpretation." (b) 1111.1111. Type a decimal number.

= -0.0625
hint: Start at −8 for the top 1, then add every other 1: 4, 2, 1, 1/2, 1/4, 1/8, 1/16.
hint: Or: the bus as an 8-bit two's complement integer is −1. Divide by 16.

> −8 + 4 + 2 + 1 + 0.5 + 0.25 + 0.125 + 0.0625 = −0.0625. Faster: `11111111` is −1 as an 8-bit integer, and −1 / 16 = −0.0625. The same exercise's (a) `0101.1000` is 5.5 and (c) `1000.0000` is −8.
```

**Negating: add the 1 at the lowest bit.** To negate, invert every bit and add 1, as with whole numbers. The 1 goes in at the **LSB** (least significant bit, the rightmost one), which here is worth 1/16, not at the point:

| | bits | value |
|---|---|---|
| 6.75 | 0110.1100 | 6.75 |
| invert | 1001.0011 | |
| add 1 at the LSB | 1001.0100 | −8 + 1 + 0.25 = −6.75 |

Why the LSB? The bus is really an integer counting sixteenths. Negating that integer is plain invert-and-add-1.

```quiz
A student negates 6.75 (`0110.1100`) by inverting and then adding 1 at the binary point (`+ 0001.0000`). What do they get?

- [ ] −6.75: adding 1 anywhere after inverting always gives the negative. :: Where the 1 goes matters. Adding 1 at the point adds 16 sixteenths, not 1.
- [x] `1010.0011` = −5.8125: the 1 landed in the ones column.
- [ ] `1001.0011` = −6.8125: the 1 is ignored because it falls on the point. :: The point is not a wire, and nothing is ignored. Adding `0001.0000` changes the ones column.
- [ ] `0110.1100` = 6.75 again: invert and add undo each other in fixed point. :: Inverting and adding 1 at the LSB negates. Here the 1 went to the wrong column.

> `1001.0011 + 0001.0000 = 1010.0011` = −8 + 2 + 0.125 + 0.0625 = −5.8125. The correct `+ 0000.0001` gives `1001.0100` = −6.75.
```

**The range of a format.** U4.4 goes from 0 up to all 1s: 16 − 1/16 = 15.9375. Q4.4 goes from −8 (`1000.0000`) up to `0111.1111` = 8 − 1/16 = 7.9375. In general, Qa.b reaches from −2^(a−1) up to 2^(a−1) − 2^−b.

```quiz
**From DDCA Exercise 5.32 (c):** "What is the range of numbers that can be represented by the following number systems? ... (c) Q12.12 format (24-bit two's complement fixed-point numbers with 12 integer bits and 12 fraction bits)"

- [x] From −2048 up to 2048 − 2^−12, which is about 2047.99976.
- [ ] From 0 up to 4096 − 2^−12, which is about 4095.99976. :: That is U12.12. In Q12.12 the top of the 12 integer bits is the sign.
- [ ] From −4096 up to 4096 − 2^−12, which is about 4095.99976. :: The sign bit is one of the 12 integer bits, so the top column weighs −2^11 = −2048.
- [ ] From −2048 up to 2048, with 2048 itself the largest. :: The largest is all 1s except the sign: one step (2^−12) below 2048.

> −2^(12−1) = −2048, and the largest is 2^11 − 2^−12 = 2047.999755859375.
```

**When the sum doesn't fit, it wraps.** 12 + 7.5 in U4.4: the true answer, 19.5, is above 15.9375. The adder makes a 9th bit (a carry out), but the bus has only 8 wires, so that bit is lost:

| | bits | value |
|---|---|---|
| 12 | 1100.0000 | 12 |
| 7.5 | 0111.1000 | 7.5 |
| true sum, 9 bits | 1 0011.1000 | 19.5 |
| what the 8 wires hold | 0011.1000 | 3.5 |

That is a disaster in real use. In audio, a loud sample made louder jumps to a tiny one, and you hear a click. In a picture, a bright pixel made brighter turns dark.

**Saturating arithmetic** fixes it: when the true answer is too big, give the **largest** value the format has instead. 12 + 7.5 gives 15.9375. That is still wrong, but it is the least wrong answer: the sound clips instead of clicking, and the pixel stays white. In hardware it is one more mux after the adder: keep the carry with `{c, s} = a + b` (from Crash 1½), and when c = 1, output all 1s.

```figure
circuit
A saturating adder: the carry picks between the sum and the largest value
in c=1
y = MUX2 "s (the 8-bit sum)" "8'hFF = 15.9375" c {saturate?}
label c "carry out"
out y@y
```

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
In Q4.4, 4.5 + 4.5 should be 9, which is above 7.9375. The plain 8-bit adder gives `1001.0000`. What value is that, and what should a saturating adder give instead?

- [ ] 9, which is right: the adder had room, because there was no carry out of the top bit. :: Q4.4 can't hold 9 at all. In a signed format the top bit is the sign, so `1001.0000` is negative.
- [ ] −1, and the saturating adder should give −8, the most negative Q4.4 value. :: `1001.0000` is −8 + 1 = −7. And a too-big positive sum should clip to the largest positive value.
- [x] −7, and the saturating adder should give 7.9375, the largest positive Q4.4 value.
- [ ] 1, because the top bit is a sign and only the lower bits `001.0000` hold the value. :: Two's complement doesn't work like a sign and a size. The top column weighs −8.

> `1001.0000` = −8 + 1 = −7: two positives gave a negative, which is signed overflow. A saturating signed adder spots that (same input signs, different output sign) and gives the largest positive value, `0111.1111` = 7.9375.
```
