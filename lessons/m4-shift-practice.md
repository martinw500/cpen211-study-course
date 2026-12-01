# Course practice: shifters and multipliers

Questions from the course's own material, plus new ones, on everything in this unit: shifts and rotates, the mux shifter, and multiplication. Take your time and use the hints.

## From the textbook problem set

### The funnel shifter

**From DDCA Exercise 5.25:** "The funnel shifter in Figure 5.66 can perform any N-bit shift or rotate operation. It shifts a 2N-bit input right by k bits. The output Y is the N least significant bits of the result. The most significant N bits of the input are called B and the least significant N bits are called C. By choosing appropriate values of B, C, and k, the funnel shifter can perform any type of shift or rotate. Explain what these values should be in terms of A, shamt, and N for (a) logical right shift of A by shamt; (b) arithmetic right shift of A by shamt; (c) left shift of A by shamt; (d) right rotate of A by shamt; (e) left rotate of A by shamt."

The figure, redrawn. The input is B and C side by side (2N bits). The whole 2N-bit number moves right by k, and Y is the lowest N bits left:

```text
     2N-1          N      N-1          0
      |      B      |        C        |        the 2N-bit input {B, C}
      +-------------+-----------------+
                  shift right by k
              k+N-1       k
                |    Y    |                    Y is the N bits at positions k+N-1 ... k
```

Example with N = 8, `B = 0000_0000`, `C = A`, `k = 3`: the 16-bit number is `0000_0000 AAAA_AAAA`. Shifted right by 3, its low 8 bits are three 0s followed by the top five bits of A. That is a logical right shift, so (a) is `B = 0`, `C = A`, `k = shamt`.

```quiz
Part (b): an arithmetic right shift of the 8-bit A by `shamt`. With `C = A` and `k = shamt`, what must B be?

- [ ] `B = 0`, because that is the logical shift. :: That gives 0s on the left. An arithmetic shift must copy the sign bit.
- [ ] `B = A`, so the bits shifted out come back at the top. :: That is a rotate, part (d). The top must be copies of the sign bit.
- [x] `B` is eight copies of `A[7]`.
- [ ] `B = A[7]`, one bit, because only one fill bit is needed. :: B is 8 bits wide, and up to 7 places of fill may come in. One bit is not enough.

> The bits that enter on the left come from B. For an arithmetic shift they must all equal the sign bit `A[7]`, so B is `{8{A[7]}}`. Then {B, C} is A sign-extended to 16 bits, and shifting it right by `shamt` fills the top of Y with the sign.
```

```quiz
Part (c): a left shift of the 8-bit A by `shamt`. Which values of B, C and k work? (The funnel only shifts right.)

- [ ] `B = 0`, `C = A`, `k = shamt` :: That is part (a), a logical right shift.
- [ ] `B = A`, `C = 0`, `k = shamt` :: That shifts the 16-bit number {A, 0} right, which moves A's bits to the right, not the left.
- [ ] `B = 0`, `C = A`, `k = N - shamt` :: That puts A in the bottom half, and a right shift can only move it further down. It cannot move bits up.
- [x] `B = A`, `C = 0`, `k = N - shamt`

> Put A in the top half: {A, 0}. Shifting that right by N - shamt = 8 - shamt leaves the low 8 bits as `A << shamt`: the bits of A move up and 0s from C come in at the bottom. A left shift by `shamt` is a right shift by `N - shamt` of the doubled-width number.
```

Part (d), right rotate, puts A in both halves: `B = A`, `C = A`, `k = shamt`. The bits that drop off the bottom of A in C are replaced by the same bits coming down from B, so they reappear at the top of Y. Part (e), left rotate, uses the same halves with `k = N - shamt`. Try it. The funnel shifter is written for you, with a 4-bit `k` so that `k = 8` is possible:

```code
title: A left rotator from the funnel shifter
lang: sv
hint: Press Check. The starter outputs zero.
hint: Both halves are A, and the shift right is `8 - shamt`.
hint: `funnel8 f(.b(a), .c(a), .k(4'd8 - {1'b0, shamt}), .y(y));`
From Exercise 5.25 (e): write `rotl8` so that `y` is `a` rotated left by `shamt` (0 to 7). Use the `funnel8` instance only. Do not use `<<`.

~~~starter
module funnel8(input logic [7:0] b, c, input logic [3:0] k, output logic [7:0] y);
  logic [15:0] w;
  assign w = {b, c} >> k;
  assign y = w[7:0];
endmodule

module rotl8(input logic [7:0] a, input logic [2:0] shamt, output logic [7:0] y);
  assign y = 8'd0;
endmodule
~~~
~~~check
logic [7:0] a, y, ref_y;
logic [2:0] shamt;
integer i;
rotl8 dut(.a(a), .shamt(shamt), .y(y));
initial begin
  a = 8'b1011_0001;
  for (i = 0; i < 8; i = i + 1) begin
    shamt = i; ref_y = (a << i) | (a >> (8 - i)); #1 `CHECK($sformatf("a=1011_0001 shamt=%0d", i), y, ref_y)
  end
  a = 8'b0000_0110;
  for (i = 0; i < 8; i = i + 1) begin
    shamt = i; ref_y = (a << i) | (a >> (8 - i)); #1 `CHECK($sformatf("a=0000_0110 shamt=%0d", i), y, ref_y)
  end
  $finish;
end
~~~
~~~solution
module funnel8(input logic [7:0] b, c, input logic [3:0] k, output logic [7:0] y);
  logic [15:0] w;
  assign w = {b, c} >> k;
  assign y = w[7:0];
endmodule

module rotl8(input logic [7:0] a, input logic [2:0] shamt, output logic [7:0] y);
  funnel8 f(.b(a), .c(a), .k(4'd8 - {1'b0, shamt}), .y(y));
endmodule
~~~
```

### The multiplier's critical path

**From DDCA Exercise 5.26:** "Find the critical path for the unsigned 4 x 4 multiplier from Figure 5.21 in terms of an AND gate delay (t_AND) and a full adder delay (t_FA). What is the delay of an N x N multiplier built in the same way?"

Use the array from [Multiplication: shift and add](#/m4-shift-3): 16 AND gates, then 3 rows of 4 full adders. Number the adder rows 1 to 3 from the top, and the cells in each row from the right (cell 0) to the left (cell 3). Each row sits one place further left than the row above, as the partial products do. Cell k of row r has three inputs:

- its own partial-product bit (an AND gate);
- the sum out of cell k+1 of the row above, which sits straight above it in the figure. For the left cell (cell 3) there is no cell 4, so it takes the carry out of the left cell above instead (row 1 has no row above: its second input is another AND gate, or 0 for its left cell);
- the carry out of cell k-1, its right neighbour in the same row (0 for cell 0).

```text
row 1:           c3 <- c2 <- c1 <- c0 <- 0        carries move left inside a row
                 |     |     |     |              each sum drops one row
row 2:     c3 <- c2 <- c1 <- c0 <- 0              and lands one cell number lower
           |     |     |     |
row 3: c3 <- c2 <- c1 <- c0 <- 0
```

Cell 0 of rows 1 and 2 also hands its sum straight out as P1 and P2. Row 3 gives P3 to P6 as sums, and P7 is the carry out of its left cell. All the AND gates work at the same time, so every partial-product bit is ready after t_AND. A cell finishes t_FA after its last input arrives.

```quiz
Following those rules, how many full-adder delays t_FA follow the AND gate on the longest path from the inputs to the product bit P7 (the carry out of the left cell of row 3)? Type a number.

= 8
hint: Row 1: the carry ripples through its 4 cells, so its left cell is ready after 4 t_FA. The right cell of row 1 is ready after 1.
hint: Row 2's left cell waits for row 1's left cell (4) and for its own right neighbour in row 2. That neighbour is at 5, so the left cell is at 6. Row 3's left cell is two later again.

> Time after t_AND, in units of t_FA, when each cell finishes:
>
> | | cell 3 (left) | cell 2 | cell 1 | cell 0 (right) |
> | --- | --- | --- | --- | --- |
> | row 1 | 4 | 3 | 2 | 1 |
> | row 2 | 6 | 5 | 4 | 3 |
> | row 3 | 8 | 7 | 6 | 5 |
>
> The slowest output is P7, from the left cell of row 3, at 8. The critical path is t_AND + 8 t_FA.
```

```quiz
The same array with N x N inputs has N - 1 rows of N cells. Following the pattern of the 4 x 4 table (the longest path ends in the left cell of the last row), the delay is t_AND + (3N - 4) t_FA. How many t_FA is that for an 8 x 8 multiplier? Type a number.

= 20
hint: Put N = 8 into 3N - 4.
hint: Check the formula on N = 4: 3 x 4 - 4 = 8, as in the table.

> 3 x 8 - 4 = 20. So the delay grows in proportion to N (about 3N adder delays), and the AND gates are a fixed t_AND on top. A 32 x 32 multiplier would be 3 x 32 - 4 = 92 t_FA.
```

### Sign extension

**From DDCA Exercise 5.29:** "A sign extension unit extends a two's complement number from M to N (N > M) bits by copying the most significant bit of the input into the upper bits of the output (see Section 1.4.6). It receives an M-bit input A and produces an N-bit output Y. Sketch a circuit for a sign extension unit with a 4-bit input and an 8-bit output. Write the HDL for your design."

Sign extension was [Sign extension and zero extension](#/m1-sign-5): replicate the top bit, `{{4{a[3]}}, a}`. Write the HDL part.

```code
title: A 4-bit to 8-bit sign extension unit
lang: sv
hint: Press Check. The starter puts zeros in the top four bits.
hint: The top four bits are all copies of the sign bit, `a[3]`.
hint: `assign y = {{4{a[3]}}, a};`
From Exercise 5.29: write `signext4_8`. `y` is the 8-bit sign extension of the 4-bit `a`.

~~~starter
module signext4_8(input logic [3:0] a, output logic [7:0] y);
  assign y = {4'b0000, a};
endmodule
~~~
~~~check
logic [3:0] a;
logic [7:0] y;
signext4_8 dut(.a(a), .y(y));
initial begin
  a = 4'b0111; #1 `CHECK("a=0111 (+7)", y, 8'b0000_0111)
  a = 4'b1000; #1 `CHECK("a=1000 (-8)", y, 8'b1111_1000)
  a = 4'b1111; #1 `CHECK("a=1111 (-1)", y, 8'b1111_1111)
  a = 4'b0000; #1 `CHECK("a=0000", y, 8'b0000_0000)
  $finish;
end
~~~
~~~solution
module signext4_8(input logic [3:0] a, output logic [7:0] y);
  assign y = {{4{a[3]}}, a};
endmodule
~~~
```

## From the lectures

The Chapter 5 slides (Lecture 10, Oct 13) give shifts as multiplication and division with five-bit values: `00001 << 3 = 01000` (1 x 2^3 = 8) and `10000 >>> 2 = 11100` (-16 / 2^2 = -4). Here are the same two shapes with new numbers.

```quiz
Based on Lecture 10 (Oct 13), new values: the slide divides -16 by 4 with `10000 >>> 2`. Now compute `10100 >>> 2` in five-bit two's complement. Type the five-bit result.

= 11101
hint: `10100` is -12. What is -12 divided by 4?
hint: Shift right by 2 with the sign bit (1) copied into the two new places on the left.

> `10100` has the top bit 1, so two 1s come in on the left, and the three bits that stay are `101`. The result is `11101`, which is -3, and -12 / 4 = -3.
```

```quiz
Based on Lecture 10 (Oct 13), new values: the slide multiplies -3 by 4 with `11101 << 2`. Now compute `11110 << 1` in five-bit two's complement. Type the **decimal value** of the five-bit result.

= -4
hint: `11110` is -2. What does a shift left by 1 do to the value?
hint: `11110 << 1 = 11100`. Read `11100` as a negative five-bit number.

> `11110` is -2, and a shift left by 1 doubles it: `11100`, which is -4. No overflow, because -4 fits in five bits.
```

## New questions

```code
title: Rotate left by 3
lang: sv
hint: Press Check. The starter copies `a`.
hint: A rotate left by 3 moves the top 3 bits to the bottom, and the other 5 bits up.
hint: `assign y = {a[4:0], a[7:5]};`
Write `rol3`: `y` is the 8-bit `a` rotated left by 3 places. Use concatenation.

~~~starter
module rol3(input logic [7:0] a, output logic [7:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [7:0] a, y;
rol3 dut(.a(a), .y(y));
initial begin
  a = 8'b1011_0001; #1 `CHECK("a=1011_0001", y, 8'b1000_1101)
  a = 8'b0000_0001; #1 `CHECK("a=0000_0001", y, 8'b0000_1000)
  a = 8'b1110_0000; #1 `CHECK("a=1110_0000", y, 8'b0000_0111)
  $finish;
end
~~~
~~~solution
module rol3(input logic [7:0] a, output logic [7:0] y);
  assign y = {a[4:0], a[7:5]};
endmodule
~~~
```

```quiz
A designer says: "Shifting left by 2 multiplies by 4, so it also works on negative numbers." In four-bit two's complement, what does `1011 << 2` give? (`1011` is -5.) Type the decimal value of the four-bit result.

= -4
hint: Shift `1011` left by 2 and keep four bits: the two top bits fall off.
hint: The result is `1100`. Read it as a negative four-bit number.

> `1011 << 2 = 1100`, which is -4, not -20. The true answer, -20, does not fit in four bits (the range is -8 to 7), so the result wrapped around. A left shift multiplies a negative number correctly whenever the answer fits, with no special handling of the sign. The same limit applies to positive numbers.
```

```quiz
The same 4-bit pattern `1011` is multiplied by `0011` in two circuits, giving 8-bit products. One circuit treats the inputs as unsigned (11 x 3), the other as two's complement (-5 x 3). What is true of the two products?

- [ ] They are the same 8 bits, because the AND gates see the same bits. :: The partial products are made the same way, but the sign extension of the signed case makes the high bits differ.
- [ ] They differ only in the top bit, the sign bit. :: Several of the top bits differ: 33 and -15 are far apart.
- [ ] They differ in every bit. :: The low bits come from the same low partial-product bits and agree.
- [x] The low 4 bits agree and the high 4 bits differ.

> Unsigned: 11 x 3 = 33 = `0010_0001`. Signed: -5 x 3 = -15 = `1111_0001`. The low four bits, `0001`, are the same. The high four bits differ (`0010` against `1111`). So a signed and an unsigned multiplier can share the low half, and only the upper half needs different logic.
```

## Recap

- A funnel shifter shifts a doubled-width input {B, C} right, and choosing B, C and k gives every shift and rotate. A left shift is a right shift by N - shamt.
- The 4 x 4 array multiplier's longest path is t_AND + 8 t_FA, and 3N - 4 full-adder delays for N x N.
- Shifting left by 2 multiplies by 4 for negative numbers too, as long as the answer fits in the bus.
- A signed and an unsigned product of the same bits agree in the low half and differ in the high half.
