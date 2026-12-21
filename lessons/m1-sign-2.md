# Two's complement: the top bit is negative

```video
4qH4unVtJkE | Twos complement: Negative numbers in binary · Ben Eater · 14 min
```

By the end of this lesson you can read and write N-bit two's complement numbers, give their range, and explain why there is one zero and one extra negative number.

## Step 1: The top column weighs −8

[Sign/magnitude](#/m1-sign-1) had two problems: two zeros, and a plain adder gave wrong answers. **Two's complement** is the signed system that fixes both, and it is what almost every computer uses.

It keeps the unsigned columns, with one change: **the top column's weight is negative**. In 4 bits the columns weigh −8, 4, 2 and 1, instead of 8, 4, 2 and 1. In N bits the top column weighs −2^(N−1). For 8 bits that is −128.

To read a number, add up the weights of the columns that hold a 1, as you did for unsigned:

| weights: | -8 | 4 | 2 | 1 |  |
|---|---|---|---|---|---|
| 1011: | 1 | 0 | 1 | 1 | -8 + 2 + 1     = -5 |
| 0101: | 0 | 1 | 0 | 1 | 4 + 1     =  5 |
| 1111: | 1 | 1 | 1 | 1 | -8 + 4 + 2 + 1 = -1 |
| 1000: | 1 | 0 | 0 | 0 | -8             = -8 |

When the top bit is 0, the number reads exactly as unsigned. When it is 1, you start at −8 and add the rest. The top bit still tells you the sign: 1 means negative.

```quiz
What is the 4-bit two's complement number 1101 in decimal?

= -3
hint: The columns weigh −8, 4, 2 and 1. Which ones hold a 1?
hint: −8 + 4 + 1.

> 1101 has 1s in the −8, 4 and 1 columns: −8 + 4 + 1 = −3. As unsigned, the same bits would be 13. The only difference is the sign of the top column's weight.
```

To **write** a negative number, start from −8 and work out what to add back. For −5: −8 + 3 = −5, and 3 is 011, so −5 is 1 011. For −2: −8 + 6, and 6 is 110, so −2 is 1110.

```code
title: Write two's complement numbers
lang: sv
hint: A negative 4-bit number starts with 1 (that is the −8). The other three bits are what you add back to reach the number.
hint: −6 is −8 + 2. −1 is −8 + 7. +5 starts with 0.
hint: `m6 = 4'b1010`, `m1 = 4'b1111`, `p5 = 4'b0101`.
Write the module `tc_consts`. Each output is a 4-bit two's complement number: `m6` is −6, `m1` is −1, and `p5` is +5.

The check shows bits as an unsigned number. So −6 written correctly appears as `10 (binary 1010)`, not as −6. Read the binary part.

~~~starter
module tc_consts(output logic [3:0] m6, m1, p5);
  assign m6 = 4'b1110;
  assign m1 = 4'b1001;
  assign p5 = 4'b0101;
endmodule
~~~
~~~check
logic [3:0] m6, m1, p5;
tc_consts dut(.m6(m6), .m1(m1), .p5(p5));
initial begin
  #1
  `CHECK("m6 (-6)", m6, 4'b1010)
  `CHECK("m1 (-1)", m1, 4'b1111)
  `CHECK("p5 (+5)", p5, 4'b0101)
  $finish;
end
~~~
~~~solution
module tc_consts(output logic [3:0] m6, m1, p5);
  assign m6 = 4'b1010;
  assign m1 = 4'b1111;
  assign p5 = 4'b0101;
endmodule
~~~
```

The starter wrote −6 and −1 in sign/magnitude. Those patterns mean something else in two's complement: 1110 is −2 and 1001 is −7.

## Step 2: The number line wraps around

Here are all 16 four-bit patterns, in order of their two's complement value:

```text
bits:   1000 1001 1010 1011 1100 1101 1110 1111 0000 0001 0010 0011 0100 0101 0110 0111
value:   -8   -7   -6   -5   -4   -3   -2   -1    0    1    2    3    4    5    6    7
```

Start at 1000 and count up in binary, adding 1 each time. The values go −8, −7, −6, ... −1. Add 1 to 1111 and the adder gives 1 0000. Only four wires exist, so the carry falls off the end: 0000, which is 0. Keep counting: 1, 2, ... 7.

So the patterns are the unsigned ones on a circle. In Lecture 1 the instructor described it like this: take the unsigned number line 0000 to 1111, cut it in the middle, and move the right half (1000 to 1111) over to the left of zero. 1111 sits just below 0000, so it is −1.

The left half all has top bit 1, and the right half all has top bit 0. So the top bit alone says whether a two's complement number is negative. In SystemVerilog the sign is a single wire:

```systemverilog
module is_neg4(input logic [3:0] a, output logic neg);
  assign neg = a[3];   // the top wire is the sign
endmodule
```

```quiz
**From DDCA Exercise 1.21 (a).** "Convert the following two's complement binary numbers to decimal. (a) 1010₂"

= -6
hint: It has 4 bits, so the columns weigh −8, 4, 2 and 1.
hint: −8 + 2.

> The 1s are in the −8 and 2 columns: −8 + 2 = −6. On the number line above, 1010 sits third from the left. In sign/magnitude the same bits were −2, which is why you must always know which system you are in.
```

```code
title: Is an 8-bit number negative?
lang: sv
hint: In an 8-bit two's complement number, the top column weighs −128. Which wire is that?
hint: The bits of `a` are numbered `a[7]` down to `a[0]`.
hint: `assign neg = a[7];`
Write the module `is_neg8`: `neg` is 1 when the 8-bit two's complement number `a` is negative. The starter looks at the wrong wire.

~~~starter
module is_neg8(input logic [7:0] a, output logic neg);
  assign neg = a[3];
endmodule
~~~
~~~check
logic [7:0] a;
logic neg;
is_neg8 dut(.a(a), .neg(neg));
initial begin
  a = 8'b0000_0000; #1 `CHECK("a=0000_0000 (0)", neg, 1'b0)
  a = 8'b0000_1000; #1 `CHECK("a=0000_1000 (8)", neg, 1'b0)
  a = 8'b0111_1111; #1 `CHECK("a=0111_1111 (127)", neg, 1'b0)
  a = 8'b1000_0000; #1 `CHECK("a=1000_0000 (-128)", neg, 1'b1)
  a = 8'b1111_0111; #1 `CHECK("a=1111_0111 (-9)", neg, 1'b1)
  a = 8'b1111_1111; #1 `CHECK("a=1111_1111 (-1)", neg, 1'b1)
  $finish;
end
~~~
~~~solution
module is_neg8(input logic [7:0] a, output logic neg);
  assign neg = a[7];
endmodule
~~~
```

## Step 3: One zero, and one extra negative

The most positive N-bit number is 0 followed by all 1s: 0111 = 7 in 4 bits. The most negative is 1 followed by all 0s: 1000 = −8. So the range is

```text
N-bit two's complement:  [ -2^(N-1),  2^(N-1) - 1 ]
4 bits: -8 to 7         8 bits: -128 to 127
```

Why is it lopsided? Count the patterns. Half of them, the eight that start with 1, are negative: −8 to −1. The other eight start with 0: zero, plus seven positives (1 to 7). Zero has only one pattern, 0000. The pattern 1000 that sign/magnitude spent on −0 now means −8. So the negatives get one extra value.

And +8 can't exist in 4 bits: its unsigned pattern would be 1000, but a top bit of 1 means negative.

```quiz
**From DDCA Exercise 1.41.** "How many 5-bit two's complement numbers are greater than 0? How many are less than 0? How would your answers differ for sign/magnitude numbers?"

Answer the second question here: how many 5-bit two's complement numbers are **less than 0**? The explanation answers all three.

= 16
hint: 5 bits give 2^5 = 32 patterns. Which of them are negative?
hint: Every pattern with top bit 1 is negative.

> The 16 patterns that start with 1 are all negative: −16 to −1. Of the 16 that start with 0, one is zero, so 15 are greater than 0 (1 to 15). In sign/magnitude, 10000 is −0, so there are 15 negatives and 15 positives. Two's complement turns that wasted −0 into one extra negative number, −16.
```

```code
title: The extremes of 8 bits
lang: sv
hint: The most positive number has a 0 on top and every other bit 1. The most negative has a 1 on top and every other bit 0.
hint: −1 is the pattern just below 0 on the circle. In 4 bits it was 1111.
hint: `maxv = 8'b0111_1111`, `minv = 8'b1000_0000`, `m1 = 8'b1111_1111`.
Write the module `tc_limits8` with three 8-bit two's complement outputs: `maxv` is the most positive number (127), `minv` the most negative (−128), and `m1` is −1. The check shows each one as unsigned.

~~~starter
module tc_limits8(output logic [7:0] maxv, minv, m1);
  assign maxv = 8'b1111_1111;
  assign minv = 8'b1111_1111;
  assign m1   = 8'b1000_0001;
endmodule
~~~
~~~check
logic [7:0] maxv, minv, m1;
tc_limits8 dut(.maxv(maxv), .minv(minv), .m1(m1));
initial begin
  #1
  `CHECK("maxv (127)", maxv, 8'b0111_1111)
  `CHECK("minv (-128)", minv, 8'b1000_0000)
  `CHECK("m1 (-1)", m1, 8'b1111_1111)
  $finish;
end
~~~
~~~solution
module tc_limits8(output logic [7:0] maxv, minv, m1);
  assign maxv = 8'b0111_1111;
  assign minv = 8'b1000_0000;
  assign m1   = 8'b1111_1111;
endmodule
~~~
```

## Step 4: Put it together

A circuit often needs to know a number's sign: below zero, zero, or above zero. For a 4-bit two's complement number:

- **negative**: the top bit is 1.
- **zero**: all four bits are 0. There is only one zero now, so 1000 is not zero (it is −8).
- **positive**: the top bit is 0, and the number is not zero, so at least one of the lower three bits is 1.

Exactly one of the three is 1 for any input. Compare the zero test with the one in [Sign/magnitude](#/m1-sign-1): there it had to ignore the sign bit, and here it must not.

```code
title: Negative, zero or positive
lang: sv
hint: `neg` is just the top wire.
hint: `zero` is an AND of four NOTs. `pos` is "top bit is 0" AND "one of the lower three bits is 1".
hint: `assign zero = ~a[3] & ~a[2] & ~a[1] & ~a[0];` and `assign pos = ~a[3] & (a[2] | a[1] | a[0]);`
Write the module `tc_sign`: outputs `neg`, `zero` and `pos` for the 4-bit two's complement input `a`. The check tries all 16 patterns.

~~~starter
module tc_sign(input logic [3:0] a, output logic neg, zero, pos);
  assign neg  = a[3];
  assign zero = ~a[2] & ~a[1] & ~a[0];
  assign pos  = ~a[3];
endmodule
~~~
~~~check
logic [3:0] a;
logic neg, zero, pos;
tc_sign dut(.a(a), .neg(neg), .zero(zero), .pos(pos));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i; #1
    `CHECK($sformatf("a=%b neg", a), neg, (i >= 8))
    `CHECK($sformatf("a=%b zero", a), zero, (i == 0))
    `CHECK($sformatf("a=%b pos", a), pos, (i >= 1 && i <= 7))
  end
  $finish;
end
~~~
~~~solution
module tc_sign(input logic [3:0] a, output logic neg, zero, pos);
  assign neg  = a[3];
  assign zero = ~a[3] & ~a[2] & ~a[1] & ~a[0];
  assign pos  = ~a[3] & (a[2] | a[1] | a[0]);
endmodule
~~~
```

```quiz
Two circuits read the same 4 wires. One outputs "negative, as two's complement". The other outputs "8 or more, as unsigned". For every one of the 16 patterns, the two outputs are equal. Why?

- [ ] Both readings give the same value for every pattern, so the flags agree. :: The values differ whenever the top bit is 1: 1011 is 11 unsigned but −5 in two's complement.
- [ ] The two flags are equal only for the 8 patterns that start with 0. :: They are equal for all 16. For the patterns that start with 1, both flags are 1.
- [x] Both flags are just the top wire: its column is worth 8 or −8.
- [ ] The circuit converts the number to unsigned before testing it. :: Nothing is converted. Each flag reads the wires directly, and both read the same one.

> In unsigned, a 4-bit number is 8 or more exactly when the 8s column holds a 1. In two's complement, a number is negative exactly when the −8 column holds a 1. Both questions come down to the same wire, `a[3]`. The weight of that column differs (8 or −8), so the values differ, but whether it holds a 1 does not.
```

## Recap

- Two's complement keeps the unsigned columns but gives the top one a negative weight: −8 in 4 bits, −2^(N−1) in N bits. 1011 = −8 + 2 + 1 = −5.
- Top bit 0: read it as unsigned. Top bit 1: start at −8 and add the rest. The top bit still says the sign.
- Counting up from 1000 goes −8 ... −1, then 1111 + 1 wraps to 0000. The number line is the unsigned one cut and moved.
- Range: [−2^(N−1), 2^(N−1) − 1], so −8 to 7 in 4 bits and −128 to 127 in 8 bits. One zero, so the negatives get one extra value.
- The check shows every bit pattern as unsigned: −6 in 4 bits appears as `10 (binary 1010)`.
