# Course practice: the ALU

Questions from the course's own material, plus new ones, on everything in this unit: comparators, the ALU, its flags N, Z, C and V, comparing with flags, and SLT. Take your time and use the hints.

## From the textbook

**From DDCA Exercise 5.10.** "Modify the N-bit signed comparator of Figure 5.12 to correctly compute A < B for all N-bit signed inputs A and B."

Figure 5.12 is the comparator from [Comparators](#/m4-alu-1): subtract and take the sign bit of the difference. It is wrong when the subtraction overflows.

```code
title: From DDCA Exercise 5.10: a signed comparator that is always right
lang: sv
hint: Press Check. The starter is Figure 5.12 itself. It fails on pairs where `a − b` overflows.
hint: One fix: compute the overflow `v` of the subtraction and flip the sign bit with it, as in [Comparing with flags, and SLT](#/m4-alu-4). (Another fix: sign-extend both inputs to N + 1 bits first, so the difference can't overflow.)
hint: `assign v = (a[N-1] ^ b[N-1]) & (d[N-1] ^ a[N-1]);` and `assign lt = d[N-1] ^ v;`
Fix `scomp` so that `lt` is 1 exactly when `a < b` as signed numbers, for every pair, at any width `N`. Don't use `<`. The check places it with `#(4)` and `#(8)` and tries every pair.

~~~starter
module scomp #(parameter N = 8)
  (input logic [N-1:0] a, b, output logic lt);
  logic [N-1:0] d;
  assign d = a - b;
  assign lt = d[N-1];
endmodule
~~~
~~~check
logic [3:0] a4, b4;
logic [7:0] a8, b8;
logic lt4, lt8;
scomp #(4) dut4(.a(a4), .b(b4), .lt(lt4));
scomp #(8) dut8(.a(a8), .b(b8), .lt(lt8));
int errs4 = 0, errs8 = 0;
initial begin
  a4 = 4'b0111; b4 = 4'b1000; #1 `CHECK("#(4): 7 < -8", lt4, 1'b0)
  a4 = 4'b1101; b4 = 4'b0110; #1 `CHECK("#(4): -3 < 6", lt4, 1'b1)
  a8 = 8'd100; b8 = 8'h9C; #1 `CHECK("#(8): 100 < -100", lt8, 1'b0)
  a8 = 8'h80; b8 = 8'd1; #1 `CHECK("#(8): -128 < 1", lt8, 1'b1)
  for (int i = 0; i < 256; i++) begin
    {a4, b4} = i[7:0]; #1
    if (lt4 !== ($signed(a4) < $signed(b4))) errs4 = errs4 + 1;
  end
  for (int i = 0; i < 65536; i++) begin
    {a8, b8} = i[15:0]; #1
    if (lt8 !== ($signed(a8) < $signed(b8))) errs8 = errs8 + 1;
  end
  `CHECK_TRUE("#(4): all 256 pairs", errs4 == 0, "lt is wrong for some 4-bit pair")
  `CHECK_TRUE("#(8): all 65536 pairs", errs8 == 0, "lt is wrong for some 8-bit pair")
  $finish;
end
~~~
~~~solution
module scomp #(parameter N = 8)
  (input logic [N-1:0] a, b, output logic lt);
  logic [N-1:0] d;
  logic v;
  assign d = a - b;
  assign v = (a[N-1] ^ b[N-1]) & (d[N-1] ^ a[N-1]);
  assign lt = d[N-1] ^ v;
endmodule
~~~
```

**From DDCA Exercise 5.13.** "Design the 32-bit ALU shown in Figure 5.18(a) using your favorite HDL. You can make the top-level module either behavioral or structural." Exercise 5.14 asks for Figure 5.18(b), the overflow-correct version; that was the last task in [Comparing with flags, and SLT](#/m4-alu-4). The textbook's solution to 5.13 has the line `3'b101: result = sum[31]; // slt`. The question below (new, not from the textbook) asks what that ALU gets wrong.

```quiz
The Figure 5.18(a) ALU from Exercise 5.13 (SLT result = `sum[31]`, zero-extended) runs SLT with A = `0x7FFFFFFF` and B = `0x80000000`. What does it output?

- [ ] `0x00000000`, which is right: the largest positive number is not less than the most negative. :: That is what Figure 5.18(b) outputs. Work out Sum: it has bit 31 set.
- [x] `0x00000001`, which is wrong: the subtraction overflows and flips the sign.
- [ ] `0x00000001`, which is right: as unsigned numbers, `7FFFFFFF` is less than `80000000`. :: SLT is the signed comparison. The unsigned one is a separate operation (SLTU).
- [ ] `0xFFFFFFFF`, because Sum's sign bit is copied into every bit. :: The sign bit is zero-extended: only bit 0 can be 1.

> Sum = `7FFFFFFF` + ~`80000000` + 1 = `7FFFFFFF` + `7FFFFFFF` + 1 = `FFFFFFFF`. Its bit 31 is 1, so 5.18(a) outputs `0x00000001`, "A < B". But A is 2³¹ − 1 and B is −2³¹, so A < B is false. The true difference, 2³² − 1, overflowed (V = 1). Figure 5.18(b) uses `sum[31] ^ V` = 0 and gets it right.
```

**From DDCA Exercise 5.20.** "Build a signed comparison unit that compares two signed numbers A and B. The unit's input is the Flags signal (N, Z, C, V) from the ALU of Figure 5.16, with the ALU performing subtraction: A − B. The unit's outputs are GE, LE, GT, and LT, which indicate that A is greater than or equal to (GE), less than or equal to (LE), greater than (GT), or less than (LT) B.
(a) Write minimal equations for GE, LE, GT, and LT in terms of N, Z, C, and V."

```code
title: From DDCA Exercise 5.20: signed comparisons
lang: sv
hint: Press Check. The starter treats N as "less than", which is wrong whenever V = 1.
hint: Signed less-than is `n ^ v`. The other three follow from it and `z`.
hint: `assign lt = n ^ v; assign ge = ~(n ^ v); assign le = z | (n ^ v); assign gt = ~z & ~(n ^ v);`
Write `scmp`: from `flags = {N, Z, C, V}` of A − B, output `ge`, `le`, `gt` and `lt` for signed A and B. The check makes the flags with a real subtraction.

~~~starter
module scmp(input logic [3:0] flags, output logic ge, le, gt, lt);
  logic n, z, c, v;
  assign {n, z, c, v} = flags;
  assign lt = n;
  assign ge = ~n;
  assign le = z | n;
  assign gt = ~z & ~n;
endmodule
~~~
~~~check
logic [3:0] a, b, d, flags;
logic cout, ge, le, gt, lt;
int errs = 0;
assign {cout, d} = {1'b0, a} + {1'b0, ~b} + 5'd1;
assign flags = {d[3], d == 4'b0000, cout, (a[3] ^ b[3]) & (d[3] ^ a[3])};
scmp dut(.flags(flags), .ge(ge), .le(le), .gt(gt), .lt(lt));
initial begin
  a = 4'b0110; b = 4'b1011; #1 `CHECK("6 vs -5 (overflows): {ge, le, gt, lt}", {ge, le, gt, lt}, 4'b1010)
  a = 4'b1001; b = 4'b0100; #1 `CHECK("-7 vs 4 (overflows): {ge, le, gt, lt}", {ge, le, gt, lt}, 4'b0101)
  a = 4'b1110; b = 4'b1110; #1 `CHECK("-2 vs -2: {ge, le, gt, lt}", {ge, le, gt, lt}, 4'b1100)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if ({ge, le, gt, lt} !== {$signed(a) >= $signed(b), $signed(a) <= $signed(b),
                              $signed(a) > $signed(b), $signed(a) < $signed(b)}) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "an output is wrong for some pair")
  $finish;
end
~~~
~~~solution
module scmp(input logic [3:0] flags, output logic ge, le, gt, lt);
  logic n, z, c, v;
  assign {n, z, c, v} = flags;
  assign lt = n ^ v;
  assign ge = ~(n ^ v);
  assign le = z | (n ^ v);
  assign gt = ~z & ~(n ^ v);
endmodule
~~~
```

## From the lectures

```quiz
From Lecture 10 (Oct 13): a student asked, "What is SLT good for?" Explain it in your own words first, then pick every point that belongs in a good answer.

- [x] A program doesn't get to read the ALU's flags directly.
- [x] SLT puts the comparison result into an ordinary register, where later instructions can use it.
- [x] Flags in a special register describe only the last instruction, which made running instructions in parallel hard.
- [ ] SLT is faster than a subtraction, because it doesn't use the adder. :: SLT makes the adder subtract (its low bits are `01`) and reads the result's sign.
- [ ] SLT lets the ALU drop its overflow logic. :: The correct SLT needs V: its result is `sum[N-1] ^ V`.

> Model answer: a program needs comparison results to make decisions, but the CPU builds the flags inside its logic without exposing them to the programmer. Older processors kept flags in a special register that programs could read, but those flags only described the last instruction, and that bookkeeping got in the way of running several instructions at once. So designers turned the comparison into an instruction: SLT writes 1 or 0 into a normal register, and the next instructions use it like any other value.
```

## Based on Lab 4

Lab 4's calculator stores two 4-bit numbers in registers with enables and always shows their sum. At the demo, the handout says, the TA "will probably ask you to make a small design change"; it doesn't say which, and subtracting instead of adding is a natural one. The practice below takes that idea (registers that load when enabled, feeding a subtractor and a flag) into a different circuit: the sign at a parking garage. One register holds how many spaces the garage has, the other how many cars are inside. The sign shows the free spaces, and a warning light comes on when more cars are inside than there are spaces. Reset and load work as in [Enable and reset](#/m3-reg-3): reset first, then the loads.

The warning is an unsigned comparison, and you know its flag: after `spaces − cars`, a borrow (carry out = 0) means `spaces < cars`.

```code
title: A parking garage sign
lang: sv
hint: Press Check. The starter never loads the registers, and `over` is the carry out itself (1 = no borrow), which is the opposite.
hint: In the `always_ff`, test `clr` first; in its `else`, one `if` per register. `over` is the borrow: `~cout`.
hint: `if (clr) begin spaces <= 4'd10; cars <= 4'd0; end else begin if (set_spaces) spaces <= n; if (set_cars) cars <= n; end` and `assign over = ~cout;`
Write `garage`. `spaces` and `cars` are 4-bit registers. With `clr = 1` at an edge, `spaces` becomes 10 and `cars` becomes 0. Otherwise `spaces` loads `n` when `set_spaces` is 1, and `cars` loads `n` when `set_cars` is 1 (both may load at once). `free` is always `spaces − cars` (4 bits), made by the `ripple4` adder with the carry-in trick. `over` is 1 when `cars > spaces` (unsigned): take it from the adder's carry out, no `<` or `>`.

~~~starter
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module garage(input logic clk, clr, set_spaces, set_cars,
              input logic [3:0] n,
              output logic [3:0] spaces, cars, free,
              output logic over);
  logic [3:0] ncars;
  logic cout;
  always_ff @(posedge clk) begin
    spaces <= spaces;
    cars <= cars;
  end
  assign ncars = ~cars;
  ripple4 r(spaces, ncars, 1'b1, free, cout);
  assign over = cout;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic clr, set_spaces, set_cars, over;
logic [3:0] n, spaces, cars, free;
garage dut(.clk(clk), .clr(clr), .set_spaces(set_spaces), .set_cars(set_cars),
           .n(n), .spaces(spaces), .cars(cars), .free(free), .over(over));
initial begin
  clr = 1; set_spaces = 0; set_cars = 0; n = 4'd0;
  @(posedge clk); #1
  `CHECK("cycle 1 (clr=1): spaces", spaces, 4'd10)
  `CHECK("cycle 1 (clr=1): cars", cars, 4'd0)
  `CHECK("cycle 1 (clr=1): free", free, 4'd10)
  `CHECK("cycle 1 (clr=1): over", over, 1'b0)
  clr = 0; set_cars = 1; n = 4'd7;
  @(posedge clk); #1
  `CHECK("cycle 2 (set_cars=1, n=7): cars", cars, 4'd7)
  `CHECK("cycle 2 (set_cars=1, n=7): free", free, 4'd3)
  `CHECK("cycle 2 (set_cars=1, n=7): over", over, 1'b0)
  n = 4'd12;
  @(posedge clk); #1
  `CHECK("cycle 3 (set_cars=1, n=12): spaces holds", spaces, 4'd10)
  `CHECK("cycle 3 (set_cars=1, n=12): free wraps to 10 - 12", free, 4'b1110)
  `CHECK("cycle 3 (set_cars=1, n=12): over", over, 1'b1)
  set_cars = 0; set_spaces = 1; n = 4'd12;
  @(posedge clk); #1
  `CHECK("cycle 4 (set_spaces=1, n=12): spaces", spaces, 4'd12)
  `CHECK("cycle 4 (set_spaces=1, n=12): cars holds", cars, 4'd12)
  `CHECK("cycle 4 (set_spaces=1, n=12): free", free, 4'd0)
  `CHECK("cycle 4 (set_spaces=1, n=12): over (equal is not over)", over, 1'b0)
  set_spaces = 0; n = 4'd1;
  @(posedge clk); #1
  `CHECK("cycle 5 (no load, n=1): spaces holds", spaces, 4'd12)
  `CHECK("cycle 5 (no load, n=1): cars holds", cars, 4'd12)
  set_spaces = 1; set_cars = 1; n = 4'd15;
  @(posedge clk); #1
  `CHECK("cycle 6 (both load, n=15): spaces", spaces, 4'd15)
  `CHECK("cycle 6 (both load, n=15): cars", cars, 4'd15)
  clr = 1; n = 4'd3;
  @(posedge clk); #1
  `CHECK("cycle 7 (clr and both loads): clr wins, spaces", spaces, 4'd10)
  `CHECK("cycle 7 (clr and both loads): clr wins, cars", cars, 4'd0)
  $finish;
end
~~~
~~~solution
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module garage(input logic clk, clr, set_spaces, set_cars,
              input logic [3:0] n,
              output logic [3:0] spaces, cars, free,
              output logic over);
  logic [3:0] ncars;
  logic cout;
  always_ff @(posedge clk) begin
    if (clr) begin
      spaces <= 4'd10;
      cars <= 4'd0;
    end else begin
      if (set_spaces) spaces <= n;
      if (set_cars) cars <= n;
    end
  end
  assign ncars = ~cars;
  ripple4 r(spaces, ncars, 1'b1, free, cout);
  assign over = ~cout;
endmodule
~~~
```

## New practice

Predict all four flags of the 4-bit ALU from [The flags N, Z, C and V](#/m4-alu-3). Type them as NZCV, four bits.

```quiz
ADD (ALUControl = 00): A = 1000, B = 1000. Type NZCV.

= 0111
hint: 1000 + 1000 = 1 0000. What is Result, and what fell off the top?
hint: Read as signed, −8 + −8 = −16.

> 1000 + 1000 = 10000. Result = 0000, so N = 0 and Z = 1. The carry out is 1, so C = 1. Two negatives gave a non-negative result, so V = 1 (−16 doesn't fit). NZCV = `0111`.
```

```quiz
AND (ALUControl = 10): A = 1100, B = 1010. Type NZCV.

= 1000
hint: Result = 1100 & 1010. The adder also runs: what do C and V do during an AND?
hint: Result = 1000. C and V are forced to 0 for AND and OR.

> Result = 1000: N = 1, Z = 0. The adder meanwhile computes 1100 + 1010 = 1 0110, which carries out, and its signs even look like an overflow (two negatives, positive sum). But ALUControl[1] = 1 forces C = 0 and V = 0. NZCV = `1000`.
```

```quiz
SUBTRACT (ALUControl = 01): A = 0110, B = 1011. Type NZCV.

= 1001
hint: The adder computes 0110 + ~1011 + 1, and ~1011 = 0100.
hint: 0110 + 0100 + 1 = 0 1011. For V: different signs, and Sum's sign differs from A's?

> 0110 + 0100 + 1 = 01011: Result = 1011, so N = 1, Z = 0, and the carry out is 0, so C = 0 (unsigned 6 − 11 needs a borrow). A and B have different signs and Sum's sign (1) differs from A's (0), so V = 1: signed, 6 − (−5) = 11 doesn't fit. NZCV = `1001`.
```

```quiz
A program compares two memory addresses, which are unsigned numbers, by subtracting them. Which flags does the comparison logic need?

- [ ] N and V, because the sign of the difference says which is bigger. :: N and V treat the numbers as signed. An address with its top bit set is large, not negative.
- [x] C and Z: C says if a borrow happened, Z says if they were equal.
- [ ] N, Z and V, the same three as a signed comparison. :: Those give the signed answer. For addresses above the halfway point it is wrong.
- [ ] All four, since every flag can change the answer. :: Unsigned comparisons never look at N or V (slide 27's right column).

> Unsigned: less-than is `~C`, equal is `Z`, and every other comparison is built from those two. N and V only matter for signed comparisons, where less-than is `N ^ V`.
```
