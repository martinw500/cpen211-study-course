# Shifts and rotates

```video
nm_laES9rKk | Binary Arithmetic Shifts · MrBrownCS · 3 min
```

By the end of this lesson you can predict a logical shift, an arithmetic shift and a rotate by hand, write each one in SystemVerilog, and use shifts to multiply and divide by powers of two.

## Step 1: Three ways to slide bits sideways

A **shift** moves every bit of a number some places to the left or right. The bits at one end fall off. The empty places at the other end must be filled with something, and what you fill them with gives three different operations.

- **Logical shift**: fill with 0s. `>>` shifts right, `<<` shifts left.
- **Arithmetic shift right**, written `>>>`: fill with a copy of the old top bit (the sign bit).
- **Rotate**: nothing is lost. The bits that fall off one end come back in at the other end. `ROR` rotates right, `ROL` rotates left.

These are the five-bit examples from the Chapter 5 slides, all on `11001`:

```text
11001 >>  2 = 00110    the two low bits "01" fall off, 00 comes in on the left
11001 <<  2 = 00100    the two top bits "11" fall off, 00 comes in on the right
11001 >>> 2 = 11110    the old top bit (1) is copied in, so the number stays negative
11001 ROR 2 = 01110    the low bits "01" fall off the right and come back on the left
11001 ROL 2 = 00111    the top bits "11" come back on the right
```

A shift is a physical thing, not a calculation. In a right shift by 2, output bit 4 would take its value from input bit 6, which does not exist, so that output is wired to a constant (0, or the sign bit) instead. You will see in [the next lesson](#/m4-shift-2) that a fixed shift is only wires and needs no gates at all.

```quiz
Type the result of the arithmetic shift `10110 >>> 2` (five bits).

= 11101
hint: `>>>` fills the new places on the left with a copy of the old top bit. What is the old top bit?
hint: Slide `10110` two places right: the low bits `10` fall off, leaving `101` in the low places. Two copies of the top bit go in front.

> The top bit is 1, so two 1s come in on the left. The three bits that stay are `101`, so the result is `11101`. A logical shift `>>` would give `00101` instead.
```

```quiz
Type the result of the rotate `10110 ROL 1` (five bits).

= 01101
hint: Rotate left by 1: every bit moves one place left, and the top bit comes back at the bottom.
hint: `10110` becomes `0110` plus the old top bit `1` at the right end.

> Everything moves one place left: `0110`. The top bit, 1, fell off the left end and comes back on the right: `01101`. No bit is lost, so the number of 1s is still three.
```

You know one of these in SystemVerilog already. `x << n` moves the bits of `x` left by `n` places and fills with 0s ([Decoders](#/m2-block-3) used it to make a one-hot output).

```code
title: Shift left by 2
lang: sv
hint: Press Check. The starter copies `a` unchanged, so the shifted rows fail.
hint: `<<` moves bits left and fills the right with 0s.
hint: `assign y = a << 2;`
Write `sll2`: `y` is the 5-bit input `a` shifted left by 2 places (logical, zeros come in on the right).

~~~starter
module sll2(input logic [4:0] a, output logic [4:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [4:0] a, y;
sll2 dut(.a(a), .y(y));
initial begin
  a = 5'b11001; #1 `CHECK("a=11001", y, 5'b00100)
  a = 5'b00111; #1 `CHECK("a=00111", y, 5'b11100)
  a = 5'b10000; #1 `CHECK("a=10000", y, 5'b00000)
  $finish;
end
~~~
~~~solution
module sll2(input logic [4:0] a, output logic [4:0] y);
  assign y = a << 2;
endmodule
~~~
```

## Step 2: Right shifts and rotates in SystemVerilog

Two new operators:

- `a >> n` is a logical shift right: zeros come in on the left.
- `$signed(a) >>> n` is an arithmetic shift right. `$signed(a)` tells the tools to treat the bits of `a` as a two's complement number, so that `>>>` knows which bit is the sign bit.

SystemVerilog has no rotate operator. You write a rotate with concatenation ([Concatenation](#/m1-num-4)): cut the bits into two pieces and put them back in the other order. A rotate right of the 5-bit `a` by 2 moves `a[1:0]` to the top:

```systemverilog
assign y = {a[1:0], a[4:2]};   // 11001 ROR 2 = 01110
```

The pieces `a[1:0]` (the two bits that fall off) and `a[4:2]` (the three that stay) together still make 5 bits.

```code
title: All four shifts
lang: sv
hint: Press Check. The starter wires every output straight to `a`.
hint: `sll` and `srl` use `<<` and `>>`. For `sra`, wrap `a` in `$signed(...)` before `>>>`. For `ror`, put `a[1:0]` in front of `a[4:2]`.
hint: `assign sra = $signed(a) >>> 2;` and `assign ror = {a[1:0], a[4:2]};`
Write `shifts5`. For the 5-bit input `a`, the four outputs are `a` shifted left by 2, shifted right by 2 (logical), shifted right by 2 (arithmetic), and rotated right by 2.

~~~starter
module shifts5(input logic [4:0] a, output logic [4:0] sll, srl, sra, ror);
  assign sll = a;
  assign srl = a;
  assign sra = a;
  assign ror = a;
endmodule
~~~
~~~check
logic [4:0] a, sll, srl, sra, ror;
shifts5 dut(.a(a), .sll(sll), .srl(srl), .sra(sra), .ror(ror));
initial begin
  a = 5'b11001; #1
  `CHECK("a=11001: sll", sll, 5'b00100)
  `CHECK("a=11001: srl", srl, 5'b00110)
  `CHECK("a=11001: sra", sra, 5'b11110)
  `CHECK("a=11001: ror", ror, 5'b01110)
  a = 5'b01101; #1
  `CHECK("a=01101: sll", sll, 5'b10100)
  `CHECK("a=01101: srl", srl, 5'b00011)
  `CHECK("a=01101: sra", sra, 5'b00011)
  `CHECK("a=01101: ror", ror, 5'b01011)
  $finish;
end
~~~
~~~solution
module shifts5(input logic [4:0] a, output logic [4:0] sll, srl, sra, ror);
  assign sll = a << 2;
  assign srl = a >> 2;
  assign sra = $signed(a) >>> 2;
  assign ror = {a[1:0], a[4:2]};
endmodule
~~~
```

Now a trap. The operator `>>>` fills with the sign bit only if its left operand is **signed**. A plain `logic` bus is unsigned, so `a >>> 2` on a plain bus is a *logical* shift, and the sign bit is not copied. No error appears: the code compiles and gives the wrong bits.

```systemverilog
logic [7:0] a;               // plain logic: unsigned
assign y = a >>> 2;          // ??? with a = 8'b1000_0000
```

```quiz
With `a = 8'b1000_0000` on a plain `logic [7:0]`, what is `y = a >>> 2`?

- [ ] `1110_0000`, because `>>>` copies the sign bit. :: That happens only when the left operand is signed. `a` is plain `logic`, which is unsigned.
- [x] `0010_0000`, because `a` is unsigned, so 0s come in.
- [ ] `0000_0000`, because both 1s are shifted out of an 8-bit bus. :: Only the bits that pass the right edge fall off. The top 1 moves two places and stays inside.
- [ ] A compile error, because `>>>` needs a signed operand. :: It compiles. That is what makes it a trap: you get a logical shift without any warning.

> A plain `logic` bus is unsigned, so `>>>` fills with 0s. The 1 at bit 7 moves to bit 5. To get `1110_0000`, write `$signed(a) >>> 2`.
```

```code
title: Fix the missing $signed
lang: sv
hint: Press Check. The rows with a negative number fail, because the sign bit is not copied.
hint: `>>>` only copies the sign bit when its left operand is signed.
hint: `assign y = $signed(a) >>> 2;`
This arithmetic right shift by 2 is wrong for negative numbers. Fix `sra8`.

~~~starter
module sra8(input logic [7:0] a, output logic [7:0] y);
  assign y = a >>> 2;
endmodule
~~~
~~~check
logic [7:0] a, y;
sra8 dut(.a(a), .y(y));
initial begin
  a = 8'b0110_0100; #1 `CHECK("a=0110_0100 (positive)", y, 8'b0001_1001)
  a = 8'b1000_0000; #1 `CHECK("a=1000_0000", y, 8'b1110_0000)
  a = 8'b1011_0111; #1 `CHECK("a=1011_0111", y, 8'b1110_1101)
  $finish;
end
~~~
~~~solution
module sra8(input logic [7:0] a, output logic [7:0] y);
  assign y = $signed(a) >>> 2;
endmodule
~~~
```

## Step 3: A shift multiplies or divides by 2

Move every digit of a decimal number one place left and you multiply by 10: 37 becomes 370. Binary does the same with 2. Each bit of a number is worth twice as much as the bit to its right, so:

- `a << n` multiplies by 2^n (as long as no 1 is pushed off the top);
- `a >>> n` divides a signed number by 2^n.

Examples from the Chapter 5 slides, five bits, two's complement ([Two's complement](#/m1-sign-2)):

```text
00001 << 3 = 01000    1 x 2^3 = 8
11101 << 2 = 10100    -3 x 2^2 = -12     (11101 is -3, 10100 is -12)
10000 >>> 2 = 11100   -16 / 2^2 = -4
```

Shifts also make small multiplications out of wires and one adder. To multiply by 10, write 10 as 8 + 2: `x * 10 = (x << 3) + (x << 1)`. Both shifts are free (just wires), so the circuit is a single adder.

```code
title: Multiply by 10 with two shifts
lang: sv
hint: Press Check. The starter returns `x` unchanged.
hint: 10 = 8 + 2, so `x * 10 = x * 8 + x * 2`. A shift left by 3 is times 8.
hint: `assign y = (x << 3) + (x << 1);`
Write `times10`: `y` is `x` times 10, using shifts and one `+`, not `*`. Both are 8 bits, and the checks stay small enough that the result fits. (Because `y` is 8 bits, the whole right side is computed in 8 bits, so no bit is lost before the shift.)

~~~starter
module times10(input logic [7:0] x, output logic [7:0] y);
  assign y = x;
endmodule
~~~
~~~check
logic [7:0] x, y;
times10 dut(.x(x), .y(y));
initial begin
  x = 8'd0;  #1 `CHECK("x=0", y, 8'd0)
  x = 8'd1;  #1 `CHECK("x=1", y, 8'd10)
  x = 8'd7;  #1 `CHECK("x=7", y, 8'd70)
  x = 8'd25; #1 `CHECK("x=25", y, 8'd250)
  $finish;
end
~~~
~~~solution
module times10(input logic [7:0] x, output logic [7:0] y);
  assign y = (x << 3) + (x << 1);
endmodule
~~~
```

```quiz
`10000` is -16 in five-bit two's complement. A student divides it by 4 with `10000 >> 2` (a logical shift). What does the circuit give?

- [ ] `11100`, which is -4, the right answer. :: `>>` fills with 0s, not with the sign bit, so the top bits cannot be `11`.
- [x] `00100`, which is +4, because the new top bits are 0s.
- [ ] `00000`, because the 1 is shifted out of a five-bit bus. :: The 1 is at the top, and a right shift moves it down two places. It is not lost.
- [ ] `10000` unchanged, because -16 is the most negative five-bit number. :: Shifts do not stop at the edge of the range. The bits move.

> Fill with 0 and the top bit becomes 0, so the answer turns positive. A negative number must keep its 1 on top, which is exactly what `>>>` does: `10000 >>> 2 = 11100 = -4`.
```

A left shift multiplies only if the answer still fits. The next question shows what happens when it does not.

```quiz
In five-bit two's complement, `01100` is 12. What is the value of `01100 << 1`? Type a decimal number.

= -8
hint: Shift the bits first: `01100` moves one place left and a 0 comes in on the right.
hint: The result is `11000`. Its top bit is 1, so read it as a negative number.

> `01100 << 1 = 11000`. The top bit is now 1, so the five-bit number is negative: 11000 is -8. The true answer, 24, does not fit in five bits (the range is -16 to 15), so the shift wrapped around, as addition does in [Signed overflow](#/m1-sign-4).
```

```code
title: Divide a signed number by 4
lang: sv
hint: Press Check. The starter copies `a`.
hint: Dividing by 4 is an arithmetic shift right by 2, and `a` must be treated as signed.
hint: `assign y = $signed(a) >>> 2;`
Write `quarter`: `y` is the signed 8-bit number `a` divided by 4, using a shift. The checks use numbers that are exact multiples of 4.

~~~starter
module quarter(input logic [7:0] a, output logic [7:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [7:0] a, y;
quarter dut(.a(a), .y(y));
initial begin
  a = 8'd100;  #1 `CHECK("a=100", y, 8'd25)
  a = 8'hF0;   #1 `CHECK("a=-16", y, 8'hFC)
  a = 8'h80;   #1 `CHECK("a=-128", y, 8'hE0)
  a = 8'd0;    #1 `CHECK("a=0", y, 8'd0)
  $finish;
end
~~~
~~~solution
module quarter(input logic [7:0] a, output logic [7:0] y);
  assign y = $signed(a) >>> 2;
endmodule
~~~
```

## Step 4: Arithmetic shift copies the sign, and rounds down

[Sign extension](#/m1-sign-5) copies the sign bit into new top bits so a number keeps its value in a wider bus. `>>>` does the same move: the copies of the sign bit fill the places the shift opens up. Copying the sign bit never changes whether the number is negative.

One new fact. A right shift throws away the low bit, so an odd number cannot be divided exactly. `>>>` always **rounds down**, toward minus infinity:

```text
-6 >>> 1 = -3     exact
-5 >>> 1 = -3     -2.5 rounded down is -3, not -2
 5 >>> 1 =  2     2.5 rounded down is 2
```

To see why for -5, write it in four bits: `1011`. Shift right with the sign copied: `1101`, which is -3. The low 1 fell off, and what is left is the nearest whole number below -2.5.

To round up instead, add 1 first. For example `(5 + 1) >>> 1 = 3`, and `(-5 + 1) >>> 1 = -2`.

```code
title: Divide by 2, rounding up
lang: sv
hint: Press Check. The starter rounds down, so the odd numbers fail.
hint: Add 1, then shift right by 1 with the sign copied.
hint: `assign y = $signed(a + 8'd1) >>> 1;`
Write `half_up`: `y` is the signed 8-bit number `a` divided by 2 and **rounded up** (5 gives 3, -5 gives -2). The checks stay far from 127, where adding 1 would overflow.

~~~starter
module half_up(input logic [7:0] a, output logic [7:0] y);
  assign y = $signed(a) >>> 1;
endmodule
~~~
~~~check
logic [7:0] a, y;
half_up dut(.a(a), .y(y));
initial begin
  a = 8'd4;  #1 `CHECK("a=4", y, 8'd2)
  a = 8'd5;  #1 `CHECK("a=5", y, 8'd3)
  a = 8'hFB; #1 `CHECK("a=-5", y, 8'hFE)
  a = 8'hFA; #1 `CHECK("a=-6", y, 8'hFD)
  a = 8'hFF; #1 `CHECK("a=-1", y, 8'd0)
  $finish;
end
~~~
~~~solution
module half_up(input logic [7:0] a, output logic [7:0] y);
  assign y = $signed(a + 8'd1) >>> 1;
endmodule
~~~
```

```quiz
In four-bit two's complement, what is `1001 >>> 1` as a decimal number? (`1001` is -7.)

= -4
hint: Shift right by 1 and copy the sign bit into the top place.
hint: The result is `1100`. Read it as a negative four-bit number.

> The top bit 1 is copied in, so `1001 >>> 1 = 1100`, which is -4. The exact answer would be -3.5, and `>>>` rounds down to -4.
```

## Step 5: Put it together

Real hardware often has one shifter that can do all of these, and a control input chooses which. Write that now, with a 2-bit `op` input:

| op | operation (all by 1 place) |
|---|---|
| 00 | a << 1 |
| 01 | a >> 1 |
| 10 | a >>> 1 |
| 11 | rotate right by 1 |

Use `case` ([case statements](#/m2-proc-2)) or nested `?:` ([Multiplexers](#/m2-block-1)); the four results are four wirings, and `op` picks one.

```code
title: A four-way shifter
lang: sv
hint: Press Check. The starter always passes `a` through.
hint: Compute each result first, then pick one with `op`. Use `$signed(a) >>> 1` for `10`, and `{a[0], a[7:1]}` for the rotate.
hint: `always_comb case (op) 2'b00: y = a << 1; 2'b01: y = a >> 1; 2'b10: y = $signed(a) >>> 1; default: y = {a[0], a[7:1]}; endcase`
Write `shiftop8`: an 8-bit `y` computed from `a` by the operation `op` selects (table above).

~~~starter
module shiftop8(input logic [7:0] a, input logic [1:0] op, output logic [7:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [7:0] a, y;
logic [1:0] op;
shiftop8 dut(.a(a), .op(op), .y(y));
initial begin
  a = 8'h35; op = 2'b00; #1 `CHECK("a=35 op=00 (<<)", y, 8'h6A)
  a = 8'h35; op = 2'b01; #1 `CHECK("a=35 op=01 (>>)", y, 8'h1A)
  a = 8'h35; op = 2'b10; #1 `CHECK("a=35 op=10 (>>>)", y, 8'h1A)
  a = 8'h35; op = 2'b11; #1 `CHECK("a=35 op=11 (ror)", y, 8'h9A)
  a = 8'hB4; op = 2'b00; #1 `CHECK("a=B4 op=00 (<<)", y, 8'h68)
  a = 8'hB4; op = 2'b01; #1 `CHECK("a=B4 op=01 (>>)", y, 8'h5A)
  a = 8'hB4; op = 2'b10; #1 `CHECK("a=B4 op=10 (>>>)", y, 8'hDA)
  a = 8'hB4; op = 2'b11; #1 `CHECK("a=B4 op=11 (ror)", y, 8'h5A)
  a = 8'h81; op = 2'b01; #1 `CHECK("a=81 op=01 (>>)", y, 8'h40)
  a = 8'h81; op = 2'b10; #1 `CHECK("a=81 op=10 (>>>)", y, 8'hC0)
  $finish;
end
~~~
~~~solution
module shiftop8(input logic [7:0] a, input logic [1:0] op, output logic [7:0] y);
  always_comb
    case (op)
      2'b00:   y = a << 1;
      2'b01:   y = a >> 1;
      2'b10:   y = $signed(a) >>> 1;
      default: y = {a[0], a[7:1]};
    endcase
endmodule
~~~
```

```quiz
An 8-bit value goes through the same operation 8 times in a row. Which operation always gives back the original value?

- [ ] `>>>`, because it keeps the sign bit. :: It keeps the sign but loses the low bits. After 8 shifts the value is 0 or -1, whatever it started as.
- [ ] `<<`, because each shift is undone by the next one. :: A left shift pushes bits off the top and never brings them back. After 8 shifts the value is 0.
- [x] Rotate, because each bit comes back to where it started.
- [ ] All three, because 8 shifts move a bit exactly once around an 8-bit bus. :: Only a rotate brings the bits back. The two shifts throw them away.

> A rotate loses nothing. Each rotate by 1 moves every bit one place, and after 8 places each bit is back where it started. The shifts drop bits off an end and fill with 0s or sign bits, so the original value is gone.
```

## Recap

- A shift slides the bits sideways. Logical shifts fill with 0s, an arithmetic right shift fills with copies of the sign bit, and a rotate brings the fallen-off bits back.
- In SystemVerilog: `a << n`, `a >> n`, `$signed(a) >>> n`, and a rotate written with concatenation: `{a[1:0], a[4:2]}`.
- `>>>` copies the sign bit only when the left operand is signed. On plain `logic` it is a logical shift, with no warning.
- `a << n` multiplies by 2^n if the result fits. `$signed(a) >>> n` divides by 2^n and rounds down.
- Arithmetic shift is the same move as sign extension: copy the sign bit into the new places.
