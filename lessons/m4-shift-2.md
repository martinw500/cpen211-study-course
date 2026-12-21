# Building a shifter from muxes

```video
59INORkPeqI | How to implement Barrel shifter using 2:1 mux's and 4:1 mux's? · Karthik Vippala · 12 min
```

By the end of this lesson you can build a shifter whose shift amount is an input, using one layer of 2:1 muxes per bit of the shift amount, and say how many muxes it needs.

## Step 1: A fixed shift is only wires

[The last lesson](#/m4-shift-1) shifted by an amount written in the code, like `a << 2`. When the amount is fixed, the circuit has no gates in it. Output bit `i` is connected straight to input bit `i - 2`, and the two lowest output bits are connected to constant 0 (ground). In SystemVerilog you write that wiring with concatenation, which is how the textbook's solution writes it:

**From DDCA Exercise 5.21:** "Design a shifter that always shifts a 32-bit input left by 2 bits. The input and output are both 32 bits. Explain the design in words and sketch a schematic. Implement your design in your favorite HDL."

```systemverilog
module leftshift2_32(input logic [31:0] a, output logic [31:0] y);
  assign y = {a[29:0], 2'b00};
endmodule
```

The top two input bits `a[31:30]` are not connected to anything: they fall off. Each of the other output bits is a plain wire from an input bit. Here is a smaller picture, 4 bits shifted left by 1. Each line is one wire:

```text
y3 = a2      y2 = a1      y1 = a0      y0 = 0   (constant)
(a3 is not connected: it falls off)
```

```code
title: Shift left by 2 with wires
lang: sv
hint: Press Check. The starter does not shift.
hint: Keep the low 6 bits of `a` and put two 0s after them.
hint: `assign y = {a[5:0], 2'b00};`
Write `shl2`: `y` is the 8-bit input `a` shifted left by 2, written as a concatenation (no `<<`).

~~~starter
module shl2(input logic [7:0] a, output logic [7:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [7:0] a, y;
shl2 dut(.a(a), .y(y));
initial begin
  a = 8'b1011_0101; #1 `CHECK("a=1011_0101", y, 8'b1101_0100)
  a = 8'b0000_0001; #1 `CHECK("a=0000_0001", y, 8'b0000_0100)
  a = 8'b1100_0011; #1 `CHECK("a=1100_0011", y, 8'b0000_1100)
  $finish;
end
~~~
~~~solution
module shl2(input logic [7:0] a, output logic [7:0] y);
  assign y = {a[5:0], 2'b00};
endmodule
~~~
```

```code
title: Shift right by 3 with wires
lang: sv
hint: Press Check. The starter does not shift.
hint: A logical shift right puts 0s on the left and keeps the top bits of `a`: which bits?
hint: `assign y = {3'b000, a[7:3]};`
Write `shr3`: `y` is the 8-bit input `a` shifted right by 3 (logical), written as a concatenation.

~~~starter
module shr3(input logic [7:0] a, output logic [7:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [7:0] a, y;
shr3 dut(.a(a), .y(y));
initial begin
  a = 8'b1011_0101; #1 `CHECK("a=1011_0101", y, 8'b0001_0110)
  a = 8'b1000_0000; #1 `CHECK("a=1000_0000", y, 8'b0001_0000)
  a = 8'b0000_0111; #1 `CHECK("a=0000_0111", y, 8'b0000_0000)
  $finish;
end
~~~
~~~solution
module shr3(input logic [7:0] a, output logic [7:0] y);
  assign y = {3'b000, a[7:3]};
endmodule
~~~
```

```quiz
How many logic gates does a fixed shift left by 2 of a 32-bit number need?

- [ ] 32, one buffer per output bit. :: A wire needs no buffer. An output bit is the very same wire as an input bit.
- [ ] 2, to make the two zeros on the right. :: A constant 0 is a connection to ground, not the output of a gate.
- [x] None. It is only wires.
- [ ] 30, one gate for each bit that moves. :: Moving a bit means connecting it to a different output. That takes a wire, not a gate.

> Every output is either an input wire in a new position or a constant. No gate looks at any value, so the delay is zero and the cost is zero (apart from the wires).
```

## Step 2: A variable shift: one mux per output bit

Now let the shift amount be an input, `shamt` (2 bits here, so 0 to 3). Each output bit now has several possible sources, and `shamt` picks one. Left shift on four bits:

| shamt | y3 | y2 | y1 | y0 |
|---|---|---|---|---|
| 0 | a3 | a2 | a1 | a0 |
| 1 | a2 | a1 | a0 | 0 |
| 2 | a1 | a0 | 0 | 0 |
| 3 | a0 | 0 | 0 | 0 |

Read down one column. `y3` is `a3`, `a2`, `a1` or `a0` for shamt 0, 1, 2, 3. That is a 4:1 mux ([Multiplexers](#/m2-block-1)) with the four input bits as data and `shamt` as the select. Each output bit has its own mux. In other words, a variable shift is a **mux that chooses between the fixed shifts** of step 1, each of which is only wires.

`case` ([case statements](#/m2-proc-2)) says that directly:

```systemverilog
always_comb
  case (shamt)
    2'd0:    y = a;
    2'd1:    y = {a[2:0], 1'b0};
    default: y = ...;
  endcase
```

```code
title: A 4-bit variable left shifter
lang: sv
hint: Press Check. The starter ignores `shamt`.
hint: One `case` branch per value of `shamt`. Branch 2 keeps `a[1:0]` and adds two 0s.
hint: `2'd2: y = {a[1:0], 2'b00};` and `default: y = {a[0], 3'b000};`
Write `shl4`: `y` is the 4-bit input `a` shifted left by `shamt` places (0 to 3), with 0s coming in on the right.

~~~starter
module shl4(input logic [3:0] a, input logic [1:0] shamt, output logic [3:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [3:0] a, y;
logic [1:0] shamt;
shl4 dut(.a(a), .shamt(shamt), .y(y));
initial begin
  a = 4'b1011; shamt = 2'd0; #1 `CHECK("a=1011 shamt=0", y, 4'b1011)
  a = 4'b1011; shamt = 2'd1; #1 `CHECK("a=1011 shamt=1", y, 4'b0110)
  a = 4'b1011; shamt = 2'd2; #1 `CHECK("a=1011 shamt=2", y, 4'b1100)
  a = 4'b1011; shamt = 2'd3; #1 `CHECK("a=1011 shamt=3", y, 4'b1000)
  a = 4'b0101; shamt = 2'd2; #1 `CHECK("a=0101 shamt=2", y, 4'b0100)
  $finish;
end
~~~
~~~solution
module shl4(input logic [3:0] a, input logic [1:0] shamt, output logic [3:0] y);
  always_comb
    case (shamt)
      2'd0:    y = a;
      2'd1:    y = {a[2:0], 1'b0};
      2'd2:    y = {a[1:0], 2'b00};
      default: y = {a[0], 3'b000};
    endcase
endmodule
~~~
```

This works, but the muxes grow fast. An N:1 mux is built from N - 1 2:1 muxes (a 4:1 mux is three 2:1 muxes, as in [Multiplexers](#/m2-block-1)). An 8-bit shifter with shamt up to 7 needs an 8:1 mux for each of its 8 output bits.

```quiz
An 8-bit left shifter has one 8:1 mux per output bit (shifts 0 to 7). An 8:1 mux is built from 7 2:1 muxes. How many 2:1 muxes does the whole shifter use? Type a number.

= 56
hint: How many output bits are there? Each needs its own 8:1 mux.
hint: 8 output bits times 7 2:1 muxes per 8:1 mux.

> 8 output bits x 7 muxes each = 56 2:1 muxes. For a 32-bit shifter it would be 32 outputs x 31 muxes = 992, which is too many. The next step finds a cheaper way.
```

## Step 3: Shift in stages: by 1, then by 2, then by 4

Any shift amount is a sum of powers of two. Binary says so: `shamt = 101` is 4 + 1 = 5. So shift by 5 as two shifts, one by 1 and one by 4. A **stage** is one layer of 2:1 muxes that either shifts by a fixed amount or leaves the number alone:

- stage 0: if `shamt[0]` is 1, shift by 1, else pass through;
- stage 1: if `shamt[1]` is 1, shift by 2, else pass through;
- stage 2: if `shamt[2]` is 1, shift by 4, else pass through.

Each stage has one 2:1 mux per bit, with `shamt[k]` as the select. One input of the mux is the number unshifted, the other is the same number shifted by 2^k (wires, from step 1). Trace `a = 0000_1011` (11) shifted left by `shamt = 101`:

```text
start                0000 1011
stage 0 (shamt[0]=1) shift by 1:  0001 0110
stage 1 (shamt[1]=0) pass:        0001 0110
stage 2 (shamt[2]=1) shift by 4:  0110 0000
```

The answer, `0110 0000`, is 11 << 5 with the bits that left the top dropped. The stages never needed to know the shift amount as a whole number: each looks at one bit.

```code
title: One shifter stage
lang: sv
hint: Press Check. The starter ignores `en`.
hint: A 2:1 mux with `en` as select: shifted input when `en` is 1, plain input when `en` is 0.
hint: `assign y = en ? {a[6:0], 1'b0} : a;`
Write `stage0`: when `en` is 1, `y` is the 8-bit `a` shifted left by 1. When `en` is 0, `y` is `a`.

~~~starter
module stage0(input logic [7:0] a, input logic en, output logic [7:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [7:0] a, y;
logic en;
stage0 dut(.a(a), .en(en), .y(y));
initial begin
  a = 8'b0000_1011; en = 0; #1 `CHECK("a=0000_1011 en=0", y, 8'b0000_1011)
  a = 8'b0000_1011; en = 1; #1 `CHECK("a=0000_1011 en=1", y, 8'b0001_0110)
  a = 8'b1100_0001; en = 1; #1 `CHECK("a=1100_0001 en=1", y, 8'b1000_0010)
  a = 8'b1100_0001; en = 0; #1 `CHECK("a=1100_0001 en=0", y, 8'b1100_0001)
  $finish;
end
~~~
~~~solution
module stage0(input logic [7:0] a, input logic en, output logic [7:0] y);
  assign y = en ? {a[6:0], 1'b0} : a;
endmodule
~~~
```

```quiz
Use the stages above on `a = 0000_0111` with `shamt = 110` (that is 2 + 4). Type the 8-bit result of the left shift.

= 11000000
hint: `shamt[0]` is 0, so stage 0 passes the number through.
hint: Stage 1 shifts by 2: `0001_1100`. Stage 2 shifts by 4 from there.

> Stage 0 passes `0000_0111`. Stage 1 shifts by 2: `0001_1100`. Stage 2 shifts by 4: `1100_0000`. That is 7 << 6, and none of the 1s fell off the top.
```

## Step 4: A whole shifter from three stages

Chain the three stages. Stage 0's output feeds stage 1, whose output feeds stage 2. The shifter is called a **barrel shifter** (and the same trick makes a rotator). With three stages of 8 muxes each it uses 3 x 8 = 24 2:1 muxes. That is the number in the next exercise.

**From DDCA Exercise 5.23:** "Design an 8-bit left shifter using only 24 2:1 multiplexers. The shifter accepts an 8-bit input A and a 3-bit shift amount, shamt2:0. It produces an 8-bit output Y. Sketch the schematic."

In SystemVerilog each stage is one `assign` with `?:`, and the output of one is a wire (`s1`, `s2`) used by the next:

```systemverilog
assign s1 = shamt[0] ? {a[6:0],  1'b0} : a;   // stage 0
assign s2 = shamt[1] ? {s1[5:0], 2'b0} : s1;  // stage 1
```

```code
title: An 8-bit left shifter, three stages
lang: sv
hint: Press Check. The starter does not shift. The check tries every `shamt` from 0 to 7.
hint: Stage 2 is the same shape with `shamt[2]` and a shift by 4: `{s2[3:0], 4'b0}`.
hint: `assign y = shamt[2] ? {s2[3:0], 4'b0000} : s2;`
Write `shl8` as three stages of `?:` (shift by 1, then 2, then 4). The first two are written for you. Write the third.

~~~starter
module shl8(input logic [7:0] a, input logic [2:0] shamt, output logic [7:0] y);
  logic [7:0] s1, s2;
  assign s1 = shamt[0] ? {a[6:0],  1'b0} : a;
  assign s2 = shamt[1] ? {s1[5:0], 2'b00} : s1;
  assign y = s2;
endmodule
~~~
~~~check
logic [7:0] a, y;
logic [2:0] shamt;
integer i;
shl8 dut(.a(a), .shamt(shamt), .y(y));
initial begin
  a = 8'b1011_0101;
  for (i = 0; i < 8; i = i + 1) begin
    shamt = i; #1 `CHECK($sformatf("a=1011_0101 shamt=%0d", i), y, 8'b1011_0101 << i)
  end
  a = 8'b0000_0111;
  for (i = 0; i < 8; i = i + 1) begin
    shamt = i; #1 `CHECK($sformatf("a=0000_0111 shamt=%0d", i), y, 8'b0000_0111 << i)
  end
  $finish;
end
~~~
~~~solution
module shl8(input logic [7:0] a, input logic [2:0] shamt, output logic [7:0] y);
  logic [7:0] s1, s2;
  assign s1 = shamt[0] ? {a[6:0],  1'b0} : a;
  assign s2 = shamt[1] ? {s1[5:0], 2'b00} : s1;
  assign y = shamt[2] ? {s2[3:0], 4'b0000} : s2;
endmodule
~~~
```

```quiz
A designer builds the stages in the opposite order: first shift by 4 (if `shamt[2]`), then by 2, then by 1. Is the result the same?

- [ ] No. A shift by 4 first would push bits off the top that the later stages need. :: A bit that falls off the top would fall off anyway. Shifting 1 + 2 + 4 places in any order moves each bit the same total distance.
- [ ] No. Each stage needs the stage with the smaller shift in front of it. :: A stage only needs a number to shift. It does not care where the number came from.
- [x] Yes. The shifts add up to the same total in either order.
- [ ] Yes, but only when `shamt` is 7. :: Order never matters, for any `shamt`. The total shift is the sum of the stages that are on.

> Shifting by 4 and then by 1 is the same total, 5, as shifting by 1 and then by 4. Both give `a << 5`. Any order works, so a designer can choose the order that suits the wiring.
```

```quiz
A 32-bit left shifter (shifts 0 to 31) is built either with one 32:1 mux per output bit (31 2:1 muxes each), or with stages like this one. How many 2:1 muxes do the stages use?

- [ ] 992, about the same, because both need 32 outputs. :: 992 is the one-mux-per-bit count (32 x 31). The stages do not repeat the whole selection for every output.
- [x] 160, with 5 stages of 32 muxes each.
- [ ] 32, one mux per output bit, since each bit just picks a source. :: One mux per bit would only choose between two sources. There are 32 possible shifts, so one layer is not enough.
- [ ] 31, one mux for each shift amount. :: Muxes are counted per bit of the shifted number, not per shift amount.

> Shifts up to 31 need 5 bits of `shamt` (2^5 = 32), so 5 stages (shift by 1, 2, 4, 8, 16) of 32 muxes each: 5 x 32 = 160 instead of 992. In general an N-bit shifter takes N x log2(N) muxes, not N x (N - 1).
```

## Step 5: Put it together

Change the fill. A right shifter fills the left with 0s for a logical shift and with the sign bit for an arithmetic shift ([Shifts and rotates](#/m4-shift-1)). Build a right shifter with a control input `arith`: when it is 0 the fill is 0, when it is 1 the fill is the sign bit, `a[7]`. Compute that fill bit once, `f = arith & a[7]`, and use it as the fill in all three stages. The sign bit does not change during an arithmetic right shift, so the same `f` is correct for every stage.

```text
stage 0:  shift right by 1, 1 fill bit    {f, a[7:1]}
stage 1:  shift right by 2, 2 fill bits   {{2{f}}, s1[7:2]}
stage 2:  shift right by 4, 4 fill bits   {{4{f}}, s2[7:4]}
```

The check compares your shifter with `>>` when `arith` is 0 and with `$signed(a) >>> n` when `arith` is 1.

```code
title: A right shifter with an arith input
lang: sv
hint: Press Check. The starter only passes `a` through, so every shift fails. The check tries all 8 shift amounts, with `arith` 0 and 1.
hint: Each stage shifts right and fills the top with copies of `f`: `{{2{f}}, s1[7:2]}` shifts by 2.
hint: `assign s1 = shamt[0] ? {f, a[7:1]} : a;` `assign s2 = shamt[1] ? {{2{f}}, s1[7:2]} : s1;` `assign y = shamt[2] ? {{4{f}}, s2[7:4]} : s2;`
Write `shr8`: an 8-bit right shifter from three `?:` stages (by 1, 2, 4). `arith` = 0 fills with 0s, `arith` = 1 fills with the sign bit `a[7]`.

~~~starter
module shr8(input logic [7:0] a, input logic [2:0] shamt, input logic arith,
            output logic [7:0] y);
  logic f;
  logic [7:0] s1, s2;
  assign f = arith & a[7];
  assign y = a;
endmodule
~~~
~~~check
logic [7:0] a, y, ref_s;
logic [2:0] shamt;
logic arith;
integer i;
shr8 dut(.a(a), .shamt(shamt), .arith(arith), .y(y));
initial begin
  a = 8'b1010_0000;
  for (i = 0; i < 8; i = i + 1) begin
    shamt = i; arith = 0; #1 `CHECK($sformatf("a=1010_0000 shamt=%0d arith=0", i), y, a >> i)
    shamt = i; arith = 1; ref_s = $signed(a) >>> i; #1 `CHECK($sformatf("a=1010_0000 shamt=%0d arith=1", i), y, ref_s)
  end
  a = 8'b0110_1101;
  for (i = 0; i < 8; i = i + 1) begin
    shamt = i; arith = 0; #1 `CHECK($sformatf("a=0110_1101 shamt=%0d arith=0", i), y, a >> i)
    shamt = i; arith = 1; ref_s = $signed(a) >>> i; #1 `CHECK($sformatf("a=0110_1101 shamt=%0d arith=1", i), y, ref_s)
  end
  $finish;
end
~~~
~~~solution
module shr8(input logic [7:0] a, input logic [2:0] shamt, input logic arith,
            output logic [7:0] y);
  logic f;
  logic [7:0] s1, s2;
  assign f = arith & a[7];
  assign s1 = shamt[0] ? {f, a[7:1]} : a;
  assign s2 = shamt[1] ? {{2{f}}, s1[7:2]} : s1;
  assign y = shamt[2] ? {{4{f}}, s2[7:4]} : s2;
endmodule
~~~
```

```quiz
Use your shifter on `a = 1010_0000` with `arith = 1` and `shamt = 3`. Type the 8-bit result.

= 11110100
hint: With `arith = 1` and `a[7] = 1`, the fill bit is 1.
hint: Shift `1010_0000` right by 3 places: `10100` stays, then three 1s go in front.

> `a[7]` is 1 and `arith` is 1, so the fill is 1. Shifting right by 3 keeps the top five bits, `10100`, and puts three 1s in front: `1111_0100`. With `arith = 0` the same input gives `0001_0100`.
```

## Recap

- A fixed shift is wires and constants. It needs no gates and adds no delay.
- A variable shift needs a mux per output bit. One big mux per bit costs N x (N - 1) 2:1 muxes.
- Shift in stages instead: stage k shifts by 2^k when `shamt[k]` is 1. That is log2(N) layers of N 2:1 muxes, so an 8-bit shifter takes 24.
- The order of the stages does not matter, because the shifts add.
- A right shifter picks its fill bit (0 or the sign bit) once, and every stage uses it.
