# Adding binary numbers, and overflow

```video
ypqYoFbPfTk | How To Do Binary Addition (The Easy Way) · NullChef · 4 min
```

By the end of this lesson you can add unsigned binary numbers by hand, write an adder in SystemVerilog, and tell when the answer does not fit.

## Step 1: Adding column by column

Binary addition works like decimal addition on paper. You add one column at a time, from the right. If a column adds up to more than the biggest digit, you write the rest and **carry** a 1 into the next column on the left. In decimal the biggest digit is 9, so 7 + 5 = 12 writes 2 and carries 1. In binary the biggest digit is 1, so there are only four cases for one column:

```text
0 + 0     = 0
0 + 1     = 1
1 + 1     = 10   -> write 0, carry 1   (two is not a valid digit)
1 + 1 + 1 = 11   -> write 1, carry 1   (when a carry comes in too)
```

Worked example, 0101 + 0011 (five plus three):

```text
carries:     1 1 1
             0 1 0 1      (5)
           + 0 0 1 1      (3)
           ---------
             1 0 0 0      (8)
```

- Column 1 (right): 1 + 1 = 10. Write 0, carry 1.
- Column 2: 0 + 1 + the carry 1 = 10. Write 0, carry 1.
- Column 3: 1 + 0 + the carry 1 = 10. Write 0, carry 1.
- Column 4: 0 + 0 + the carry 1 = 1. Write 1. Done: `1000` = 8.

The key habit: in every column add the two bits **and** the carry that came from the right.

```quiz
From Lecture 1 (Sep 10), slide 33: add the unsigned binary numbers `1011` and `0110`. Type the answer, which has five bits.

= 10001
hint: Right column: 1 + 0 = 1. Next: 1 + 1 = 10, so write 0 and carry 1.
hint: Third column: 0 + 1 + carry 1 = 10. Fourth: 1 + 0 + carry 1 = 10. The last carry becomes a fifth bit.
hint: The columns from the right are 1, 0, 0, 0, then the carry 1 on the far left.

> 1 + 0 = 1; 1 + 1 = 10 (write 0, carry 1); 0 + 1 + 1 = 10 (write 0, carry 1); 1 + 0 + 1 = 10 (write 0, carry 1); the last carry is the fifth bit. The sum is `10001`. Check in decimal: 11 + 6 = 17 = 16 + 1.
```

```quiz
From Lecture 1 (Sep 10), slide 33: add `1001` and `0101`. Type the answer.

= 1110
hint: Right column: 1 + 1 = 10, so write 0 and carry 1.
hint: Second column: 0 + 0 + carry 1 = 1. Third: 0 + 1 = 1. Fourth: 1 + 0 = 1.
hint: Reading from the left, the columns are 1, 1, 1, 0.

> The right column is 1 + 1 = 10: write 0, carry 1. The next column is 0 + 0 + 1 = 1 (no carry). Then 0 + 1 = 1, then 1 + 0 = 1. The sum is `1110`. In decimal 9 + 5 = 14 = 8 + 4 + 2.
```

## Step 2: The + operator, and the width of the result

SystemVerilog writes addition with `+`. It builds a circuit called an **adder**, which does the column-by-column work for all columns at once.

```systemverilog
module add_example(input logic [3:0] a, b, output logic [3:0] s);
  assign s = a + b;
endmodule
```

Here `s` has four wires, so it can only hold four bits. If the true sum needs five bits, the **top bit is lost** and `s` keeps the lower four. For `1011 + 0110`, the true sum is `10001`, and `s` shows only `0001` = 1. The circuit has no wire to put the fifth bit on, so it is dropped. This is called **overflow**: the true answer does not fit in the bits you have.

Overflow is like a car odometer with four digits. After 9999 it rolls over to 0000.

```code
title: A 4-bit adder
lang: sv
hint: The starter does something to the bits, but not addition.
hint: Use the `+` operator on `a` and `b`.
hint: `assign s = a + b;`
Write the module `add4`: the 4-bit output `s` is the sum of the 4-bit inputs `a` and `b`. When the true sum needs 5 bits, `s` keeps only the lower 4, so the check for 11 + 6 expects `1`.

~~~starter
module add4(input logic [3:0] a, b, output logic [3:0] s);
  assign s = a | b;
endmodule
~~~
~~~check
logic [3:0] a, b, s;
add4 dut(.a(a), .b(b), .s(s));
initial begin
  a = 4'd5; b = 4'd3; #1 `CHECK("5 + 3", s, 4'd8)
  a = 4'd9; b = 4'd5; #1 `CHECK("9 + 5", s, 4'd14)
  a = 4'd11; b = 4'd6; #1 `CHECK("11 + 6 (17 does not fit in 4 bits)", s, 4'd1)
  a = 4'd15; b = 4'd1; #1 `CHECK("15 + 1 (16 wraps to 0)", s, 4'd0)
  $finish;
end
~~~
~~~solution
module add4(input logic [3:0] a, b, output logic [3:0] s);
  assign s = a + b;
endmodule
~~~
```

The same wrap-around happens when you add a number to a constant. A number such as `4'd1` is a 4-bit decimal constant, as you saw earlier.

```code
title: Count up by one
lang: sv
hint: Add the constant one to `a`.
hint: A 4-bit one is `4'd1`.
hint: `assign y = a + 4'd1;`
Write the module `inc4`: the 4-bit output `y` is `a` plus one. After 15 it wraps around to 0.

~~~starter
module inc4(input logic [3:0] a, output logic [3:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [3:0] a, y;
inc4 dut(.a(a), .y(y));
initial begin
  a = 4'd0; #1 `CHECK("a=0", y, 4'd1)
  a = 4'd7; #1 `CHECK("a=7", y, 4'd8)
  a = 4'd15; #1 `CHECK("a=15 (wraps)", y, 4'd0)
  $finish;
end
~~~
~~~solution
module inc4(input logic [3:0] a, output logic [3:0] y);
  assign y = a + 4'd1;
endmodule
~~~
```

## Step 3: Keeping the carry out

The bit that fell off the top is called the **carry out**. It is exactly what you carry from the leftmost column. You can keep it by making the output one bit wider, and joining that extra bit and the sum with braces on the left side of the `assign`:

```systemverilog
module add4c(input logic [3:0] a, b, output logic cout, output logic [3:0] s);
  assign {cout, s} = a + b;
endmodule
```

`{cout, s}` is a 5-wire bus: `cout` is the top wire and `s` the lower four. The adder now has five wires to fill, so nothing is lost. For `1011 + 0110`: `{cout, s}` = `10001`, so `cout` = 1 and `s` = `0001`.

For **unsigned** numbers the carry out tells you exactly when overflow happened. If `cout` is 0, the answer in `s` is right. If `cout` is 1, the true answer is `s` plus 16, which does not fit in four bits.

```code
title: A 4-bit adder with carry out
lang: sv
hint: The sum is five bits wide. Which two names hold those five bits?
hint: Put `cout` on the left and `s` on the right, in braces, on the left side of the `assign`.
hint: `assign {cout, s} = a + b;`
Write the module `add4c`: `s` is the lower four bits of `a + b`, and `cout` is 1 when the true sum needs a fifth bit.

~~~starter
module add4c(input logic [3:0] a, b, output logic cout, output logic [3:0] s);
  assign s = a + b;
  assign cout = 1'b0;
endmodule
~~~
~~~check
logic [3:0] a, b, s;
logic cout;
add4c dut(.a(a), .b(b), .cout(cout), .s(s));
initial begin
  a = 4'd5; b = 4'd3; #1
  `CHECK("5 + 3 -> s", s, 4'd8)
  `CHECK("5 + 3 -> cout", cout, 1'b0)
  a = 4'd11; b = 4'd6; #1
  `CHECK("11 + 6 -> s", s, 4'd1)
  `CHECK("11 + 6 -> cout", cout, 1'b1)
  a = 4'd15; b = 4'd15; #1
  `CHECK("15 + 15 -> s", s, 4'd14)
  `CHECK("15 + 15 -> cout", cout, 1'b1)
  $finish;
end
~~~
~~~solution
module add4c(input logic [3:0] a, b, output logic cout, output logic [3:0] s);
  assign {cout, s} = a + b;
endmodule
~~~
```

```quiz
Two unsigned 4-bit numbers are added and `cout` is 0. What do you know about `s`?

- [ ] It might still be wrong, because overflow can happen without a carry out. :: For unsigned numbers, overflow and a carry out of the top column are the same thing. (Negative numbers will be different, in a later lesson.)
- [x] It is the exact sum. The true answer fits in four bits.
- [ ] It is the sum minus 16. :: That is the case when `cout` is 1, where the lost fifth bit was worth 16.
- [ ] It is zero, because nothing carried. :: A carry out is about the top column only. Most additions have `cout` = 0 and a non-zero sum.

> If nothing carries out of the top column, the true sum has no fifth bit, so the four bits of `s` are the whole answer. If `cout` is 1, the fifth bit is worth 16 and `s` alone is 16 too small. (This is for unsigned numbers. Negative numbers get a different overflow rule later.)
```

## Step 4: Hex addition

Hex addition works the same way, but a column carries when it reaches **16**, not 2 or 10. You can add digits in decimal and convert: A + 5 = 10 + 5 = 15 = F. And 9 + 8 = 17 = 16 + 1, so write 1 and carry 1.

Worked example, `2B + 19`:

```text
column 1:  B (11) + 9 = 20 = 16 + 4   -> write 4, carry 1
column 2:  2 + 1 + carry 1 = 4        -> write 4
result:    44
```

Check in decimal: 0x2B = 43 and 0x19 = 25, and 43 + 25 = 68 = 0x44. The "8-bit result" in the exercises means two hex digits. If the sum needs a third digit, it overflows.

```quiz
From DDCA Exercise 1.59 (a) and (b): "Perform the following additions of unsigned hexadecimal numbers. Indicate whether the sum overflows an 8-bit (two hex digit) result." (a) `22 + 8`, (b) `73 + 2C`. Type the two sums as hex, separated by a comma.

= 2A,9F
hint: For `22 + 8`, the right column is 2 + 8 = 10, which is the digit A.
hint: For `73 + 2C`, the right column is 3 + C(12) = 15, which is F. The left column is 7 + 2 = 9.

> `22 + 8`: the right column is 2 + 8 = 10 = A, with no carry, so the sum is `2A`. `73 + 2C`: 3 + 12 = 15 = F (no carry), then 7 + 2 = 9, so the sum is `9F`. Check: 0x73 = 115 and 0x2C = 44, and 115 + 44 = 159 = 0x9F. Both sums fit in two hex digits, so neither overflows.
```

```quiz
From DDCA Exercise 1.59 (c): add the unsigned hexadecimal numbers `7F + 7F`, and see whether the sum overflows an 8-bit (two hex digit) result. Type the sum as hex.

= FE
hint: Right column: F (15) + F (15) = 30 = 16 + 14. Write 14 and carry 1.
hint: 14 is the digit E. Left column: 7 + 7 + carry 1 = 15 = F.

> F + F = 15 + 15 = 30 = 16 + 14, so write E and carry 1. Then 7 + 7 + 1 = 15 = F. The sum is `FE` = 254, which is below 255, so it fits in 8 bits and there is no overflow.
```

## Step 5: Put it together

From DDCA Exercise 1.53: "Perform the following additions of unsigned binary numbers. Indicate whether the sum overflows an 8-bit result. (a) 10011001 + 01000100; (b) 11010010 + 10110110." You will build an 8-bit adder that has the carry-out flag, then use it on those two cases.

```code
title: An 8-bit adder with carry out
lang: sv
hint: You need a bus one wider than the inputs, split into `cout` and `s`.
hint: `cout` is the top bit of the 9-bit sum and `s` is the lower eight.
hint: `assign {cout, s} = a + b;`
Write the module `add8c`: `s` is the 8-bit sum of `a` and `b`, and `cout` is 1 when the true sum does not fit in 8 bits. The check uses the two sums from Exercise 1.53.

~~~starter
module add8c(input logic [7:0] a, b, output logic cout, output logic [7:0] s);
  assign s = a + b;
  assign cout = 1'b0;
endmodule
~~~
~~~check
logic [7:0] a, b, s;
logic cout;
add8c dut(.a(a), .b(b), .cout(cout), .s(s));
initial begin
  a = 8'b1001_1001; b = 8'b0100_0100; #1
  `CHECK("1.53 (a) -> s", s, 8'b1101_1101)
  `CHECK("1.53 (a) -> cout", cout, 1'b0)
  a = 8'b1101_0010; b = 8'b1011_0110; #1
  `CHECK("1.53 (b) -> s", s, 8'b1000_1000)
  `CHECK("1.53 (b) -> cout", cout, 1'b1)
  a = 8'd255; b = 8'd1; #1
  `CHECK("255 + 1 -> s", s, 8'd0)
  `CHECK("255 + 1 -> cout", cout, 1'b1)
  $finish;
end
~~~
~~~solution
module add8c(input logic [7:0] a, b, output logic cout, output logic [7:0] s);
  assign {cout, s} = a + b;
endmodule
~~~
```

Now do the same thing by hand: write the answers a person would give. The check's message shows the sum in decimal and binary, so read it to see which bit you got wrong.

```code
title: Exercise 1.53 by hand
lang: sv
hint: Add (a) column by column: 10011001 + 01000100 has no carry out of the top column.
hint: Check (b) in decimal: 210 + 182 = 392. That is more than 255, so it overflows, and the lower 8 bits are 392 − 256 = 136.
hint: `assign sum_a = 8'b1101_1101;` `assign ovf_a = 1'b0;` `assign sum_b = 8'b1000_1000;` `assign ovf_b = 1'b1;`
Write the module `ex153`: for part (a), `sum_a` is the 8-bit result and `ovf_a` is 1 if it overflows. For part (b), `sum_b` and `ovf_b`. Fill them in with constants you worked out by hand. For an overflow, `sum` holds the lower 8 bits of the true sum.

~~~starter
module ex153(output logic [7:0] sum_a, sum_b, output logic ovf_a, ovf_b);
  assign sum_a = 8'b0000_0000;
  assign ovf_a = 1'b0;
  assign sum_b = 8'b0000_0000;
  assign ovf_b = 1'b0;
endmodule
~~~
~~~check
logic [7:0] sum_a, sum_b;
logic ovf_a, ovf_b;
ex153 dut(.sum_a(sum_a), .sum_b(sum_b), .ovf_a(ovf_a), .ovf_b(ovf_b));
initial begin
  #1
  `CHECK("(a) sum", sum_a, 8'b1101_1101)
  `CHECK("(a) overflow", ovf_a, 1'b0)
  `CHECK("(b) sum (lower 8 bits)", sum_b, 8'b1000_1000)
  `CHECK("(b) overflow", ovf_b, 1'b1)
  $finish;
end
~~~
~~~solution
module ex153(output logic [7:0] sum_a, sum_b, output logic ovf_a, ovf_b);
  assign sum_a = 8'b1101_1101;
  assign ovf_a = 1'b0;
  assign sum_b = 8'b1000_1000;
  assign ovf_b = 1'b1;
endmodule
~~~
```

## Recap

- Add binary one column at a time from the right: 1 + 1 = 10 means write 0 and carry 1, and a carry is added into the next column.
- `assign s = a + b;` builds an adder. An N-bit output keeps only the lower N bits, so a too-big sum wraps around.
- `assign {cout, s} = a + b;` keeps the fifth bit as the carry out. For unsigned numbers, `cout` = 1 means the answer overflowed.
- Hex addition carries at 16: F + F = 30 = 1E.
