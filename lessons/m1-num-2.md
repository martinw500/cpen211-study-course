# Decimal to binary, and how many bits you need

```video
dR2nNOLV_1s | Decimal to binary: two methods · Sunny Classroom · 8 min
```

By the end of this lesson you can convert a decimal number to binary two ways, and say how many different values N bits can hold.

## Step 1: Method 1, the largest power of two that fits

Last lesson you turned binary into decimal. Now go the other way. The first method asks, column by column from the left: does this column's value fit in what is left?

Example: write 53 in binary. The powers of two are 1, 2, 4, 8, 16, 32, 64, and so on.

```text
left to do   column   fits?        bit
   53         32      yes (53-32)   1
   21         16      yes (21-16)   1
    5          8      no            0
    5          4      yes (5-4)     1
    1          2      no            0
    1          1      yes (1-1)     1
    0                              -> 110101
```

Check: 32 + 16 + 4 + 1 = 53. The first column to use is the **largest power of two that is not more than the number**. Here 64 is too big and 32 fits. A column that fits gets a 1 and its value is taken off. A column that doesn't fit gets a 0 and nothing is taken off.

```quiz
What is the largest power of two that is not more than 37? Type the number.

= 32
hint: The powers of two are 1, 2, 4, 8, 16, 32, 64.
hint: 64 is more than 37, so look at the one before it.

> 64 is bigger than 37, but 32 fits. So the left-most column used for 37 is the 32s column, and the number needs 6 bits.
```

```quiz
Use method 1 to write 37 in binary. Type the bits.

= 100101
hint: Start with 32, which fits. What is left, 37 - 32?
hint: 5 is left. 16 and 8 don't fit. 4 fits, then 1 is left and 2 doesn't fit, but 1 does.
hint: The columns 32, 16, 8, 4, 2, 1 get 1, 0, 0, 1, 0, 1.

> 37 - 32 = 5. Then 16 and 8 are too big (0, 0). 4 fits: 5 - 4 = 1 (1). 2 is too big (0). 1 fits (1). The bits are `100101`, and 32 + 4 + 1 = 37.
```

Now write a number as a bus. Use the same method for 45.

```code
title: 45 as six bits
lang: sv
hint: Use the columns 32, 16, 8, 4, 2, 1. Which fits first?
hint: 45 - 32 = 13. Then 16 doesn't fit, 8 fits (5 left), 4 fits (1 left), 2 doesn't, 1 does.
hint: `assign y = 6'b101101;`
Write the module `c45`: the 6-bit output `y` is the number 45, written as a binary constant.

~~~starter
module c45(output logic [5:0] y);
  assign y = 6'b000000;
endmodule
~~~
~~~check
logic [5:0] y;
c45 dut(.y(y));
initial begin
  #1 `CHECK("y", y, 6'd45)
  $finish;
end
~~~
~~~solution
module c45(output logic [5:0] y);
  assign y = 6'b101101;
endmodule
~~~
```

## Step 2: Method 2, divide by 2

The second method repeats one small step: divide by 2 and write down the **remainder** (what is left over, 0 or 1). Then divide the answer again, until you reach 0. The remainders, **read from the bottom up**, are the bits.

```text
53 / 2 = 26 remainder 1   <- the 1s column (written first, ends up on the right)
26 / 2 = 13 remainder 0
13 / 2 =  6 remainder 1
 6 / 2 =  3 remainder 0
 3 / 2 =  1 remainder 1
 1 / 2 =  0 remainder 1   <- the 32s column (written last, ends up on the left)

read bottom to top:  1 1 0 1 0 1  -> 110101
```

Why does this work? The 1s column decides odd or even, as you saw last lesson. So the first remainder is the 1s bit. Dividing by 2 slides every column one place to the right, and the next remainder is then the next bit.

With more bits, a constant gets long and is easy to miscount. SystemVerilog lets you put an underscore between groups of bits. It changes nothing: `8'b0011_0101` is the same as `8'b00110101`. You may also write a number in decimal with `'d`, as in `8'd53`. The bits come out the same.

Write the bits yourself in the next two blocks. Using `8'd53` would pass the check, but then you wouldn't have practised converting.

```code
title: 53 and 47 as bytes
lang: sv
hint: 53 is `110101`. Pad it with two leading 0s to fill 8 bits.
hint: 47 is 32 + 8 + 4 + 2 + 1, which is `101111`, padded to `00101111`.
hint: `assign a = 8'b0011_0101;` and `assign b = 8'b0010_1111;`
Write the module `two_bytes`: the 8-bit output `a` is 53 and `b` is 47. Write them as binary constants, with an underscore between the two groups of four bits.

~~~starter
module two_bytes(output logic [7:0] a, b);
  assign a = 8'b0000_0000;
  assign b = 8'b0000_0000;
endmodule
~~~
~~~check
logic [7:0] a, b;
two_bytes dut(.a(a), .b(b));
initial begin
  #1
  `CHECK("a (53)", a, 8'd53)
  `CHECK("b (47)", b, 8'd47)
  $finish;
end
~~~
~~~solution
module two_bytes(output logic [7:0] a, b);
  assign a = 8'b0011_0101;
  assign b = 8'b0010_1111;
endmodule
~~~
```

```quiz
Use method 2 (divide by 2, read the remainders from the bottom up) to write 29 in binary. Type the bits with no leading zeros.

= 11101
hint: 29 / 2 = 14 remainder 1. Keep dividing the answer by 2.
hint: The remainders in order are 1, 0, 1, 1, 1.
hint: Read the remainders in reverse order.

> 29/2 = 14 r1, 14/2 = 7 r0, 7/2 = 3 r1, 3/2 = 1 r1, 1/2 = 0 r1. The remainders from the top are 1, 0, 1, 1, 1. The bottom-up reading is `11101`, and 16 + 8 + 4 + 1 = 29.
```

```code
title: One hundred as a byte
lang: sv
hint: 64 is the largest power that fits in 100. What is left?
hint: 100 - 64 = 36, then 32 fits (4 left), then 4 fits. The 1s are in the 64s, 32s and 4s columns.
hint: `assign y = 8'b0110_0100;`
Write the module `hundred`: the 8-bit output `y` is the number 100, as a binary constant.

~~~starter
module hundred(output logic [7:0] y);
  assign y = 8'b0000_0000;
endmodule
~~~
~~~check
logic [7:0] y;
hundred dut(.y(y));
initial begin
  #1 `CHECK("y", y, 8'd100)
  $finish;
end
~~~
~~~solution
module hundred(output logic [7:0] y);
  assign y = 8'b0110_0100;
endmodule
~~~
```

## Step 3: How many bits do you need?

With N decimal digits you can write 10^N numbers, from 0 up to 10^N − 1. Three digits give 1000 numbers, 000 to 999. The same pattern works in binary: **N bits give 2^N different numbers, from 0 up to 2^N − 1.**

Why 2^N? Each extra bit has two choices, 0 or 1, so each extra bit **doubles** the count:

```text
bits   values        largest
 1       2            1
 2       4            3
 3       8            7
 4      16           15
 8     256          255
10    1024         1023
```

The largest value is always one less than the count, because counting starts at 0. And it is all 1s: 4 bits of 1s is `1111` = 8 + 4 + 2 + 1 = 15 = 2⁴ − 1.

```quiz
From DDCA Exercise 1.7: "How many different numbers can be represented with 16 bits?" Type the number.

= 65536
hint: Each bit doubles the count. 8 bits give 256.
hint: 16 bits is two bytes: 256 × 256.
hint: 2^16 = 65536.

> 16 bits give 2^16 = 65,536 different numbers. As unsigned numbers they are 0 to 65,535. Eight bits give 256, and doubling the number of bits squares the count: 256 × 256 = 65,536.
```

```quiz
What is the smallest number of bits that can hold the unsigned number 300? Type the number.

= 9
hint: 8 bits go up to 255. Is that enough?
hint: Try 9 bits: 2^9 = 512 values, from 0 to 511.

> 8 bits hold 0 to 255, which is not enough for 300. 9 bits hold 0 to 511, so 300 fits. In 9 bits, 300 = 256 + 32 + 8 + 4 is `100101100`.
```

```code
title: The largest numbers
lang: sv
hint: The largest N-bit number is all 1s.
hint: 5 bits of 1s is 31. 8 bits of 1s is 255.
hint: `assign big5 = 5'b11111;` and `assign big8 = 8'b1111_1111;`
Write the module `largest`: output `big5` is the largest unsigned 5-bit number, and `big8` is the largest unsigned 8-bit number. Write them as binary constants.

~~~starter
module largest(output logic [4:0] big5, output logic [7:0] big8);
  assign big5 = 5'b00000;
  assign big8 = 8'b0000_0000;
endmodule
~~~
~~~check
logic [4:0] big5;
logic [7:0] big8;
largest dut(.big5(big5), .big8(big8));
initial begin
  #1
  `CHECK("big5 (31)", big5, 5'd31)
  `CHECK("big8 (255)", big8, 8'd255)
  $finish;
end
~~~
~~~solution
module largest(output logic [4:0] big5, output logic [7:0] big8);
  assign big5 = 5'b11111;
  assign big8 = 8'b1111_1111;
endmodule
~~~
```

## Step 4: Put it together

From DDCA Exercise 1.25 (a), (b) and (c): "Convert the following decimal numbers to unsigned binary numbers": 42, 63 and 229. Give each as an 8-bit constant. Use either method.

Before you start, check that each number fits: the largest 8-bit number is 255, and 229 is below it. (The exercise's part (d), 845, doesn't fit in 8 bits. You will meet it in the practice lesson.)

```code
title: From DDCA Exercise 1.25
lang: sv
hint: 42 = 32 + 8 + 2, so its bits are `101010`. Pad to 8 bits.
hint: 63 is one less than 64, so it is all 1s in the lowest six columns. 229 = 128 + 64 + 32 + 4 + 1.
hint: `assign a = 8'b0010_1010;` `assign b = 8'b0011_1111;` `assign c = 8'b1110_0101;`
From DDCA Exercise 1.25 (a)-(c). Write the module `ex125`: 8-bit outputs `a` = 42, `b` = 63 and `c` = 229, as binary constants.

~~~starter
module ex125(output logic [7:0] a, b, c);
  assign a = 8'b0000_0000;
  assign b = 8'b0000_0000;
  assign c = 8'b0000_0000;
endmodule
~~~
~~~check
logic [7:0] a, b, c;
ex125 dut(.a(a), .b(b), .c(c));
initial begin
  #1
  `CHECK("a (42)", a, 8'd42)
  `CHECK("b (63)", b, 8'd63)
  `CHECK("c (229)", c, 8'd229)
  $finish;
end
~~~
~~~solution
module ex125(output logic [7:0] a, b, c);
  assign a = 8'b0010_1010;
  assign b = 8'b0011_1111;
  assign c = 8'b1110_0101;
endmodule
~~~
```

```code
title: Odd ones out
lang: sv
hint: A decimal number is even when its last digit is even. What decides it in binary?
hint: The 1s column. Is 42 odd? Is 229?
hint: Compare with the constants you wrote: `assign odd_a = a[0];` and so on.
This module has the constants from above as inputs. Write the module `which_odd`: the output `odd_a` is 1 when `a` is odd, and `odd_c` is 1 when `c` is odd. Use bit selects, not decimal.

~~~starter
module which_odd(input logic [7:0] a, c, output logic odd_a, odd_c);
  assign odd_a = a[7];
  assign odd_c = c[7];
endmodule
~~~
~~~check
logic [7:0] a, c;
logic odd_a, odd_c;
which_odd dut(.a(a), .c(c), .odd_a(odd_a), .odd_c(odd_c));
initial begin
  a = 8'd42; c = 8'd229; #1
  `CHECK("a=42 -> odd_a", odd_a, 1'b0)
  `CHECK("c=229 -> odd_c", odd_c, 1'b1)
  a = 8'd63; c = 8'd100; #1
  `CHECK("a=63 -> odd_a", odd_a, 1'b1)
  `CHECK("c=100 -> odd_c", odd_c, 1'b0)
  $finish;
end
~~~
~~~solution
module which_odd(input logic [7:0] a, c, output logic odd_a, odd_c);
  assign odd_a = a[0];
  assign odd_c = c[0];
endmodule
~~~
```

## Recap

- Method 1: take the largest power of two that fits, write a 1, subtract it, and repeat for each lower column (1 if it fits, 0 if not).
- Method 2: divide by 2 over and over, and read the remainders from the bottom up.
- `8'b0011_0101` is a binary constant with an underscore for readability. `8'd53` is the same number written in decimal.
- N bits give 2^N values, from 0 to 2^N − 1. The largest value is all 1s. Each extra bit doubles the count.
