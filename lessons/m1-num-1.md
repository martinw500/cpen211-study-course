# Place value: reading binary numbers

```video
sXxwr66Y79Y | The binary number system · Khan Academy Computing · 6 min
```

By the end of this lesson you can read an unsigned binary number as a sum of powers of two, and use a 4-bit bus and its bits in SystemVerilog.

## Step 1: Place value, in base 10 and base 2

You already read numbers by **place value**: each column is worth ten times the column to its right. In 9742 the columns are worth 1000, 100, 10 and 1:

```text
 9      7     4     2
 9×1000 + 7×100 + 4×10 + 2×1  =  9742
```

We use ten digits (0 to 9), so we call decimal **base 10**. A wire carries only two values, 0 and 1, so computers use **base 2**, also called **binary**. In binary each column is worth *two* times the column to its right: 1, 2, 4, 8, and so on. A column holding 1 adds its value. A column holding 0 adds nothing.

```text
 columns:    8   4   2   1
 bits:       1   0   1   1
 value:      8 + 0 + 2 + 1 = 11
```

So `1011` in binary is eleven. When we need to say which base a number is in, we write the base as a small number after it: 1011₂ is binary and 11₁₀ is decimal.

**Counting** works like a car odometer. You add 1 to the right column. When a column would reach 2 (there is no digit 2), it goes back to 0 and carries 1 into the next column:

```text
0000  0001  0010  0011  0100  0101  0110  0111  1000 ...
  0     1     2     3     4     5     6     7     8
```

Look at 0111 → 1000. Every 1 on the right rolled over to 0, and the carry landed in the 8s column.

```quiz
Counting in binary, what comes right after `0111`?

- [ ] `0112` :: Binary has no digit 2. A column that would reach 2 rolls over to 0 and carries 1 to the left.
- [x] `1000`
- [ ] `1111` :: That is fifteen. Adding 1 to seven should give eight, which is `1000`.
- [ ] `0100` :: That is four, which is smaller than `0111`. Counting up never goes backwards.

> Adding 1 to `0111`: the right column makes 2 and rolls over to 0 with a carry, and the carry keeps rolling through the next two columns. All three 1s become 0, and a 1 lands in the 8s column. The result is `1000`, which is eight.
```

```quiz
What is `0110` in decimal? Type the number.

= 6
hint: Write the column values above the bits: 8, 4, 2, 1.
hint: The 1s are in the 4s column and the 2s column.

> `0110` has a 1 in the 4s column and a 1 in the 2s column: 4 + 2 = 6. The leading 0 adds nothing, just like the 0 in 06.
```

## Step 2: Powers of two

The column values 1, 2, 4, 8, 16, ... are the **powers of two**. Each one is the last one doubled. We write them as 2 with a small exponent: 2³ = 8 means 2 × 2 × 2. The column on the far right is 2⁰ = 1.

```text
exponent:  15    14    13    12    11    10    9    8    7    6   5   4   3   2   1   0
value:  32768 16384  8192  4096  2048  1024  512  256  128   64  32  16   8   4   2   1
```

Learn this table by heart up to 2¹⁰ = 1024. You will use it all the time, and the lecture says so too.

To convert binary to decimal, write the column values above the bits and add up the columns that hold a 1. Example, `101101`:

```text
 32  16   8   4   2   1
  1   0   1   1   0   1     32 + 8 + 4 + 1 = 45
```

The key step is the first one: **line up the column values from the right**, whatever the length. Always start at the right with 1.

```quiz
From Lecture 1 (Sep 10), slide 18: convert the unsigned binary number `10011` to decimal. Type the number.

= 19
hint: Line the column values up from the right: 16, 8, 4, 2, 1.
hint: The 1s are in the 16s, 2s and 1s columns.

> `10011` has 1s in the 16s, 2s and 1s columns: 16 + 2 + 1 = 19. The 0s in the 8s and 4s columns add nothing.
```

```quiz
From DDCA Exercise 1.13 (a) and (b): convert the unsigned binary numbers `1010` and `110110` to decimal. Type the two answers separated by a comma, such as `5,7`.

= 10,54
hint: For `1010` the columns are 8, 4, 2, 1. For `110110` they are 32, 16, 8, 4, 2, 1.
hint: `1010` is 8 + 2. For `110110` add 32, 16, 4 and 2.

> `1010` = 8 + 2 = 10. `110110` = 32 + 16 + 4 + 2 = 54. Both answers come from adding the column values wherever there is a 1.
```

## Step 3: A bus in SystemVerilog

So far each port in your modules was one wire, one bit. Now we need ports that carry several bits. A group of wires that travel together is called a **bus**.

```systemverilog
module const_five(output logic [3:0] y);
  assign y = 4'b0101;
endmodule
```

- `logic [3:0] y` is a bus of four wires. `[3:0]` numbers them from 3 on the left down to 0 on the right, so the left wire is the 8s column and the right wire is the 1s column. The number in each position is the wire's **bit number**: bit 3 is worth 2³ = 8, bit 0 is worth 2⁰ = 1.
- `4'b0101` is a **constant** (also called a literal). The `4` says it is 4 bits wide, `'b` says the digits that follow are binary, and `0101` are the bits. So this constant is five.
- The `assign` ties the four wires of `y` to those four fixed values: 0 V, 3.3 V, 0 V, 3.3 V.

The check shows a bus number in decimal and binary, for example `expected 5 (binary 101)`, so you can see the bits you should have driven.

```code
title: Eleven as a constant
lang: sv
hint: Eleven is 8 + 2 + 1. Which columns hold a 1?
hint: The 8s, 2s and 1s columns are 1, and the 4s column is 0.
hint: `assign y = 4'b1011;`
Write the module `eleven`: its 4-bit output `y` is always the number eleven, written as a binary constant.

~~~starter
module eleven(output logic [3:0] y);
  assign y = 4'b0000;
endmodule
~~~
~~~check
logic [3:0] y;
eleven dut(.y(y));
initial begin
  #1 `CHECK("y", y, 4'b1011)
  $finish;
end
~~~
~~~solution
module eleven(output logic [3:0] y);
  assign y = 4'b1011;
endmodule
~~~
```

A module can have several bus outputs, separated by commas like any other ports. The `[3:0]` before the names applies to all of them: `output logic [3:0] p, q`.

```code
title: Two constants
lang: sv
hint: Convert each number by choosing the columns 8, 4, 2, 1.
hint: Twelve is 8 + 4 and three is 2 + 1.
hint: `assign p = 4'b1100;` and `assign q = 4'b0011;`
Write the module `two_consts`: output `p` is twelve and output `q` is three, both as 4-bit binary constants.

~~~starter
module two_consts(output logic [3:0] p, q);
  assign p = 4'b0000;
  assign q = 4'b0000;
endmodule
~~~
~~~check
logic [3:0] p, q;
two_consts dut(.p(p), .q(q));
initial begin
  #1
  `CHECK("p (twelve)", p, 4'b1100)
  `CHECK("q (three)", q, 4'b0011)
  $finish;
end
~~~
~~~solution
module two_consts(output logic [3:0] p, q);
  assign p = 4'b1100;
  assign q = 4'b0011;
endmodule
~~~
```

## Step 4: Place value as a circuit

You can also take a bus apart. `a[3]` is the single wire at bit 3 of the bus `a`. It is a **bit select**. It is just a wire, so you can connect it to a 1-bit output.

```systemverilog
module top_bit(input logic [3:0] a, output logic y);
  assign y = a[3];
endmodule
```

Here `y` is 1 exactly when the 8s wire of `a` is 1.

Place value tells you a lot about a number from one wire. Every column except the 1s column is worth an even number (2, 4, 8, ...). So adding up those columns always gives an even number. Only the 1s column can make the total odd. That means **a number is odd exactly when bit 0 is 1**.

The 8s column is the biggest. The other three columns together give at most 4 + 2 + 1 = 7. So a 4-bit number is 8 or more exactly when bit 3 is 1.

The checks below try all 16 inputs with a loop. Each row is named by the bits tried, and a failing row shows what you gave and what was expected.

```code
title: Is the number odd?
lang: sv
hint: Only one column can make a binary number odd.
hint: It is the 1s column, which is bit 0 of the bus.
hint: `assign odd = a[0];`
Write the module `odd_detector`: the 1-bit output `odd` is 1 when the 4-bit input `a` is an odd number.

~~~starter
module odd_detector(input logic [3:0] a, output logic odd);
  assign odd = a[3];
endmodule
~~~
~~~check
logic [3:0] a;
logic odd;
integer i;
odd_detector dut(.a(a), .odd(odd));
initial begin
  for (i = 0; i < 16; i = i + 1) begin
    a = i; #1 `CHECK($sformatf("a=%b", a), odd, (i % 2 == 1))
  end
  $finish;
end
~~~
~~~solution
module odd_detector(input logic [3:0] a, output logic odd);
  assign odd = a[0];
endmodule
~~~
```

```code
title: Eight or more
lang: sv
hint: Which single column is worth 8?
hint: If bit 3 is 0, the other three columns give at most 7.
hint: `assign big = a[3];`
Write the module `ge8`: the 1-bit output `big` is 1 when the 4-bit input `a` is 8 or more.

~~~starter
module ge8(input logic [3:0] a, output logic big);
  assign big = a[0];
endmodule
~~~
~~~check
logic [3:0] a;
logic big;
integer i;
ge8 dut(.a(a), .big(big));
initial begin
  for (i = 0; i < 16; i = i + 1) begin
    a = i; #1 `CHECK($sformatf("a=%b", a), big, (i >= 8))
  end
  $finish;
end
~~~
~~~solution
module ge8(input logic [3:0] a, output logic big);
  assign big = a[3];
endmodule
~~~
```

```quiz
Why does the single wire `a[0]` decide whether a 4-bit number is odd?

- [ ] It is the first wire the testbench sets, so it decides everything else. :: The testbench sets all four wires at the same time. The wires have no order of arrival.
- [ ] The right-hand wire is always the one that changes most often. :: How often a wire changes is about counting, not about the number's value. A given value is odd or even whatever else is happening.
- [x] Every other column is worth an even number, so only bit 0 can make the total odd.
- [ ] Odd numbers are the ones with an odd number of 1s in them. :: Three is `0011`, which has two 1s, and it is odd. Five is `0101`, also two 1s. The count of 1s does not decide it.

> The columns 2, 4 and 8 are all even, and a sum of even numbers is even. So the total is odd only when the 1s column adds its 1. That is why `a[0]` alone is the answer, and it is the same reason the last digit of a decimal number decides whether it is divisible by 10.
```

## Step 5: Put it together

A number is a **multiple of four** when it divides by 4 with nothing left over: 0, 4, 8, 12 in four bits. In decimal, multiples of 100 end in `00`. In binary, multiples of 4 end in `00`, for the same reason. The 4s, 8s, ... columns are all multiples of 4, so only the 2s and 1s columns can break it. If bit 1 and bit 0 are both 0, the number is a multiple of four.

Bit 1 and bit 0 both being 0 means "not bit 1 and not bit 0". With the gates from Unit 1, that is `~a[1] & ~a[0]`. Both `~` and `&` work on single wires just as before.

```code
title: Multiple of four
lang: sv
hint: Which columns decide whether the number divides by 4?
hint: Both bit 1 and bit 0 must be 0. Use `~` on each, and `&` to join them.
hint: `assign m4 = ~a[1] & ~a[0];`
Write the module `mult4`: the output `m4` is 1 when the 4-bit input `a` is a multiple of four (0, 4, 8 or 12). The check tries all 16 values.

~~~starter
module mult4(input logic [3:0] a, output logic m4);
  assign m4 = ~a[0];
endmodule
~~~
~~~check
logic [3:0] a;
logic m4;
integer i;
mult4 dut(.a(a), .m4(m4));
initial begin
  for (i = 0; i < 16; i = i + 1) begin
    a = i; #1 `CHECK($sformatf("a=%b", a), m4, (i % 4 == 0))
  end
  $finish;
end
~~~
~~~solution
module mult4(input logic [3:0] a, output logic m4);
  assign m4 = ~a[1] & ~a[0];
endmodule
~~~
```

Multiples of eight work the same way, one column further. The 4s column is worth 4, which is not a multiple of eight, so bit 2 must also be 0. Bit 3 is worth exactly eight, so it may be 0 or 1.

```code
title: Multiple of eight
lang: sv
hint: Which columns are not multiples of eight? Bit 3 is worth eight, so it does not matter.
hint: Bits 2, 1 and 0 must all be 0. Join three `~` terms with `&`.
hint: `assign m8 = ~a[2] & ~a[1] & ~a[0];`
Write the module `mult8`: the output `m8` is 1 when the 4-bit input `a` is a multiple of eight (0 or 8).

~~~starter
module mult8(input logic [3:0] a, output logic m8);
  assign m8 = ~a[1] & ~a[0];
endmodule
~~~
~~~check
logic [3:0] a;
logic m8;
integer i;
mult8 dut(.a(a), .m8(m8));
initial begin
  for (i = 0; i < 16; i = i + 1) begin
    a = i; #1 `CHECK($sformatf("a=%b", a), m8, (i % 8 == 0))
  end
  $finish;
end
~~~
~~~solution
module mult8(input logic [3:0] a, output logic m8);
  assign m8 = ~a[2] & ~a[1] & ~a[0];
endmodule
~~~
```

## Recap

- Each column is worth a power of two: 1, 2, 4, 8, 16, ... from the right. Add the columns that hold a 1.
- Counting in binary rolls a column over to 0 and carries 1 to the next column.
- `logic [3:0] a` is a 4-wire bus. `a[3]` is one wire of it. `4'b1011` is a 4-bit binary constant.
- Bit 0 alone decides odd or even. Bit 3 alone decides 8 or more. Bits 1 and 0 both 0 means a multiple of four.
