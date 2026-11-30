# Sign extension and zero extension

```video
UshbQEn2H-k | Signed and Unsigned Binary Number Extension · John's Basement · 5 min
```

By the end of this lesson you can widen a number from N bits to more bits without changing its value, choose between zero extension and sign extension, and spot the wrong answer you get from the wrong one.

## Step 1: Widening an unsigned number: add zeros

Circuits often mix widths. A 4-bit number from switches may need to be added to an 8-bit number. An 8-bit adder needs 8 wires on each input, so the 4-bit number has to be **extended**: given more bits on the left, with the same value.

For an unsigned number, the answer is the one you know from decimal: put zeros in front. 1352 and 001352 are the same number. In binary, from Lecture 1 (Sep 10), slide 49:

```text
  4-bit 0011 = 3
  8-bit 0000 0011 = 3     the new columns (128, 64, 32, 16) all hold 0
```

This is **zero extension**. The new wires carry 0 V, so they add nothing. In SystemVerilog, glue a constant 0 in front with concatenation. Widening a 2-bit number to 4 bits looks like this:

```systemverilog
module zext2to4(input logic [1:0] a, output logic [3:0] y);
  assign y = {2'b00, a};   // two 0 wires in front of a
endmodule
```

```code
title: Zero-extend 4 bits to 8
lang: sv
hint: An 8-bit output needs four more wires in front of the four bits of `a`.
hint: Glue a 4-bit zero in front: `{4'b0000, a}`.
hint: `assign y = {4'b0000, a};`
Write the module `zext4to8`: `y` is the 4-bit unsigned number `a`, zero-extended to 8 bits. The starter puts the zeros on the wrong side.

~~~starter
module zext4to8(input logic [3:0] a, output logic [7:0] y);
  assign y = {a, 4'b0000};
endmodule
~~~
~~~check
logic [3:0] a;
logic [7:0] y;
zext4to8 dut(.a(a), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i; #1 `CHECK($sformatf("a=%b", a), y, 8'(i))
  end
  $finish;
end
~~~
~~~solution
module zext4to8(input logic [3:0] a, output logic [7:0] y);
  assign y = {4'b0000, a};
endmodule
~~~
```

```quiz
The starter put the zeros on the **right**: 0011 became 0011 0000. What happened to the value?

- [ ] Nothing. Zeros add nothing, wherever you put them. :: The zeros themselves add nothing, but they push the original bits into higher columns. 0011 0000 is 32 + 16 = 48.
- [ ] It doubled, from 3 to 6, because the bits moved up. :: The bits moved up four columns, not one. Each column up doubles the value, so four columns multiply it by 16.
- [x] It was multiplied by 16: each bit moved up four columns.
- [ ] It became negative, because the top half is now the old number. :: 0011 0000 has top bit 0, so it is positive under any rule: 48.

> In 0011 0000 the two 1s sit in the 32 and 16 columns, not the 2 and 1 columns. Moving every bit up one column doubles a number. Four columns doubles it four times: 3 × 16 = 48. Extension must add the new bits on the **left**, the high end.
```

## Step 2: Widening a two's complement number: copy the sign bit

Zeros don't work for negative two's complement numbers. Zero-extending 1011 (−5) gives 0000 1011, which has top bit 0, so it is +11. Instead, **sign extension** fills the new columns with copies of the sign bit (Lecture 1, slide 48):

```text
  4-bit 0011 =  3   ->  8-bit 0000 0011 =  3    sign bit 0: copy 0s
  4-bit 1011 = -5   ->  8-bit 1111 1011 = -5    sign bit 1: copy 1s
```

In Lecture 1 the instructor calls this "kind of freaky", so check it with the weights. In 4 bits, 1011 is −8 + 2 + 1. In 8 bits, the leftmost five columns of 1111 1011 are worth −128 + 64 + 32 + 16 + 8 = −8. Five new 1s add up to exactly the old −8, so the total is still −8 + 2 + 1 = −5.

To copy a wire in SystemVerilog, use **replication**: `{4{x}}` is four copies of `x` side by side. So `{4{a[3]}}` is four copies of the sign wire, and it goes in front of `a` inside a second pair of braces:

```systemverilog
module sext2to4(input logic [1:0] a, output logic [3:0] y);
  assign y = {{2{a[1]}}, a};   // two copies of the sign bit, then a
endmodule
```

For 2-bit 10 (−2) this gives 1110, which is −2 in 4 bits.

```code
title: Sign-extend 4 bits to 8
lang: sv
hint: The sign bit of a 4-bit number is `a[3]`. You need four copies of it in front of `a`.
hint: Four copies of `a[3]` is `{4{a[3]}}`. Note the double braces around the whole thing.
hint: `assign y = {{4{a[3]}}, a};`
Write the module `sext4to8`: `y` is the 4-bit two's complement number `a`, sign-extended to 8 bits. The check tries all 16 values and shows bits as unsigned, so −5 shows as `251 (binary 11111011)`.

~~~starter
module sext4to8(input logic [3:0] a, output logic [7:0] y);
  assign y = {4'b0000, a};
endmodule
~~~
~~~check
logic [3:0] a;
logic [7:0] y;
sext4to8 dut(.a(a), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i; #1 `CHECK($sformatf("a=%b", a), y, (i < 8) ? 8'(i) : 8'(i + 240))
  end
  $finish;
end
~~~
~~~solution
module sext4to8(input logic [3:0] a, output logic [7:0] y);
  assign y = {{4{a[3]}}, a};
endmodule
~~~
```

```quiz
Sign-extend the 4-bit two's complement number 1101 (−3) to 8 bits.

= 11111101
hint: The sign bit is 1. Copy it into the four new columns on the left.
hint: Four 1s, then 1101.

> The sign bit is 1, so the four new bits are all 1: 1111 1101. Check it by reversing the sign: invert to 0000 0010, add 1 to get 0000 0011 = 3. So 1111 1101 is −3, the same value as before.
```

## Step 3: Using the wrong one

The bits don't say which rule to use, so the circuit must choose. Both mistakes give a wrong answer:

```text
  1011 is -5 (two's complement):  zero-extend -> 0000 1011 = 11    wrong
  1011 is 11 (unsigned):          sign-extend -> 1111 1011 = 251   wrong
```

So a circuit that widens numbers needs to know whether they are signed. Real processors have both kinds. (A preview of Module 5, nothing to learn yet: RISC-V, the processor you program later in this course, has one instruction that loads a byte with sign extension and another that loads it with zero extension.)

```quiz
A 4-bit two's complement input holds 1011 (−5). A circuit **zero**-extends it to 8 bits and adds it to 0000 0101 (5). What 8-bit result does it get?

- [x] 0001 0000, which is 16, instead of 0.
- [ ] 0000 0000, which is 0, because −5 + 5 = 0. :: That would need sign extension. After zero extension the adder gets 0000 1011, which is +11.
- [ ] 1111 0000, which is −16, because the sign carries through. :: Zero extension threw the sign away. The adder sees 0000 1011 = 11, a positive number.
- [ ] 0000 0000 with a carry out, which is still 0. :: The sum is 11 + 5 = 16 = 0001 0000. It fits in 8 bits, so there is no carry out.

> Zero extension turns 1011 into 0000 1011 = 11. Then 11 + 5 = 16 = 0001 0000. The right answer is 0, which you get from the sign-extended 1111 1011 + 0000 0101 = 1 0000 0000, keeping 0000 0000.
```

Here is a trick for doing both kinds in one circuit, with a control wire `sgn` (1 for signed, 0 for unsigned). Each new bit should be the sign bit when `sgn` is 1, and 0 when `sgn` is 0. That is exactly `a[3] & sgn`: an AND passes `a[3]` through when the other input is 1 and gives 0 when it is 0.

```code
title: One extender for both kinds
lang: sv
hint: Each of the four new bits is `a[3] & sgn`.
hint: Replicate that one bit four times: `{4{a[3] & sgn}}`, then put `a` after it.
hint: `assign y = {{4{a[3] & sgn}}, a};`
Write the module `ext4to8`: when `sgn` is 1, `y` is `a` sign-extended to 8 bits. When `sgn` is 0, `y` is `a` zero-extended.

~~~starter
module ext4to8(input logic [3:0] a, input logic sgn, output logic [7:0] y);
  assign y = {{4{a[3]}}, a};
endmodule
~~~
~~~check
logic [3:0] a;
logic sgn;
logic [7:0] y;
ext4to8 dut(.a(a), .sgn(sgn), .y(y));
initial begin
  a = 4'b1011; sgn = 1; #1 `CHECK("a=1011 sgn=1", y, 8'b1111_1011)
  a = 4'b1011; sgn = 0; #1 `CHECK("a=1011 sgn=0", y, 8'b0000_1011)
  a = 4'b0011; sgn = 1; #1 `CHECK("a=0011 sgn=1", y, 8'b0000_0011)
  a = 4'b0011; sgn = 0; #1 `CHECK("a=0011 sgn=0", y, 8'b0000_0011)
  a = 4'b1000; sgn = 1; #1 `CHECK("a=1000 sgn=1", y, 8'b1111_1000)
  a = 4'b1111; sgn = 0; #1 `CHECK("a=1111 sgn=0", y, 8'b0000_1111)
  $finish;
end
~~~
~~~solution
module ext4to8(input logic [3:0] a, input logic sgn, output logic [7:0] y);
  assign y = {{4{a[3] & sgn}}, a};
endmodule
~~~
```

## Step 4: The textbook's extension exercises

These two exercises use the same bits. One treats them as two's complement, the other as unsigned.

**From DDCA Exercise 1.33.** "Convert the following 4-bit two's complement numbers to 8-bit two's complement numbers. (a) 0101₂ (b) 1010₂"

**From DDCA Exercise 1.35.** "Repeat Exercise 1.33 if the numbers are unsigned rather than two's complement."

```code
title: Exercises 1.33 and 1.35
lang: sv
hint: Exercise 1.33 is two's complement, so sign-extend. Exercise 1.35 is unsigned, so zero-extend.
hint: 0101 has sign bit 0 and 1010 has sign bit 1.
hint: `s_a = 8'b0000_0101`, `s_b = 8'b1111_1010`, `u_a = 8'b0000_0101`, `u_b = 8'b0000_1010`.
Write the module `ex_ext` with four 8-bit constant outputs: `s_a` and `s_b` are the answers to Exercise 1.33 (a) and (b), and `u_a` and `u_b` are the answers to Exercise 1.35 (a) and (b). Work out each pattern yourself and write it as an `8'b` literal.

~~~starter
module ex_ext(output logic [7:0] s_a, s_b, u_a, u_b);
  assign s_a = 8'b0000_0101;
  assign s_b = 8'b0000_1010;
  assign u_a = 8'b0000_0101;
  assign u_b = 8'b1111_1010;
endmodule
~~~
~~~check
logic [7:0] s_a, s_b, u_a, u_b;
ex_ext dut(.s_a(s_a), .s_b(s_b), .u_a(u_a), .u_b(u_b));
initial begin
  #1
  `CHECK("1.33 (a) 0101", s_a, 8'b0000_0101)
  `CHECK("1.33 (b) 1010", s_b, 8'b1111_1010)
  `CHECK("1.35 (a) 0101", u_a, 8'b0000_0101)
  `CHECK("1.35 (b) 1010", u_b, 8'b0000_1010)
  $finish;
end
~~~
~~~solution
module ex_ext(output logic [7:0] s_a, s_b, u_a, u_b);
  assign s_a = 8'b0000_0101;
  assign s_b = 8'b1111_1010;
  assign u_a = 8'b0000_0101;
  assign u_b = 8'b0000_1010;
endmodule
~~~
```

```quiz
Part (a) has the same answer in both exercises, 0000 0101. Part (b) does not. Why?

- [ ] 0101 is too small for sign extension to change anything. :: Size isn't the reason. Sign-extending 0001 or 0111 also adds zeros, while 1111 (−1) gets ones.
- [ ] Sign extension only adds ones when the number has more 1s than 0s. :: Only one bit counts: the sign bit. 1000 has a single 1 and still gets four 1s added.
- [ ] Part (b) is an exercise mistake. Both rules should agree. :: The rules really do disagree for 1010: it is −6 as two's complement and 10 as unsigned, and the answers keep those values.
- [x] Its sign bit is 0, so sign extension adds 0s, like zero extension.

> Sign extension copies the sign bit. For 0101 the sign bit is 0, so it adds zeros, which is the same as zero extension. For 1010 the sign bit is 1: sign extension gives 1111 1010 (still −6), and zero extension gives 0000 1010 (still 10). The two rules only differ when the top bit is 1.
```

## Step 5: Put it together

Now use extension for what it is for: adding numbers of different widths. A 4-bit two's complement `a` and an 8-bit two's complement `b` go into an 8-bit adder. Sign-extend `a` first, then add. Worked example, −3 + 10:

```text
  a = 1101 (-3)  ->  sign-extend  ->  1111 1101
                                    + 0000 1010   (10)
                                    -----------
                                    1 0000 0111   keep 0000 0111 = 7
```

You can put the sign-extension expression straight into the sum, without a separate wire.

```code
title: Add a 4-bit number to an 8-bit number
lang: sv
hint: Sign-extend `a` to 8 bits first, as in `sext4to8`.
hint: Then add `b` to the extended value: `{{4{a[3]}}, a} + b`.
hint: `assign s = {{4{a[3]}}, a} + b;`
Write the module `add4to8`: `s` is the 8-bit sum of the 4-bit two's complement number `a` and the 8-bit two's complement number `b`. The check shows bits as unsigned.

~~~starter
module add4to8(input logic [3:0] a, input logic [7:0] b, output logic [7:0] s);
  assign s = {4'b0000, a} + b;
endmodule
~~~
~~~check
logic [3:0] a;
logic [7:0] b, s;
add4to8 dut(.a(a), .b(b), .s(s));
initial begin
  a = 4'b1101; b = 8'b0000_1010; #1 `CHECK("-3 + 10: a=1101 b=0000_1010", s, 8'b0000_0111)
  a = 4'b0011; b = 8'b0001_0100; #1 `CHECK("3 + 20: a=0011 b=0001_0100", s, 8'b0001_0111)
  a = 4'b1111; b = 8'b0000_0000; #1 `CHECK("-1 + 0: a=1111 b=0000_0000", s, 8'b1111_1111)
  a = 4'b1000; b = 8'b1111_0110; #1 `CHECK("-8 + -10: a=1000 b=1111_0110", s, 8'b1110_1110)
  a = 4'b1011; b = 8'b0000_0101; #1 `CHECK("-5 + 5: a=1011 b=0000_0101", s, 8'b0000_0000)
  $finish;
end
~~~
~~~solution
module add4to8(input logic [3:0] a, input logic [7:0] b, output logic [7:0] s);
  assign s = {{4{a[3]}}, a} + b;
endmodule
~~~
```

```quiz
In `add4to8`, why must `a` be extended before the adder at all? Couldn't the adder just use its four bits?

- [ ] It could. The adder fills missing bits with copies of the top bit by itself. :: It doesn't. A plain `a + b` fills `a`'s missing bits with zeros, just like the starter. That is zero extension, wrong for −3.
- [x] An 8-bit adder has 8 columns, so `a`'s top 4 columns must hold something.
- [ ] It could, but the sum would come out 4 bits wide and lose the top half. :: The output `s` is 8 bits, so the sum is 8 bits. The question is what `a` puts in the top four columns.
- [ ] Only so that the sum fits. The value of `a` would be the same either way. :: The value is not the same: 0000 1101 is 13, but 1111 1101 is −3. What fills the top columns changes the number.

> Every column of the 8-bit adder gets a bit from `a`. Those four high bits have to be something, and the choice changes the value of `a`: zeros make 1101 into 13, and copies of the sign bit keep it at −3. Since `a` is two's complement, the sign bit is the right choice.
```

## Recap

- Extending gives a number more bits on the left without changing its value.
- Zero extension (unsigned): new bits are 0. `{4'b0000, a}`. 0011 → 0000 0011.
- Sign extension (two's complement): new bits are copies of the sign bit. `{{4{a[3]}}, a}`. 1011 (−5) → 1111 1011 (−5).
- Replication `{4{x}}` is four copies of `x`.
- The wrong extension changes the value: zero-extending 1011 (−5) gives 11. The two kinds only differ when the top bit is 1.
