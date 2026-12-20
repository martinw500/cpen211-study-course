# Review: arithmetic circuits

By the end of this lesson you can time an adder, read the flags after a subtraction, find and fix wrong flag logic, build a rotator from mux stages, size a result so it cannot overflow, and turn the flags into SLT and SLTU.

## Step 1: Adding, subtracting, and how long it takes

A **ripple-carry adder** is full adders in a row, and a carry can only leave column `k` after column `k` has finished ([Full adders and the ripple-carry adder](#/m4-add-1)). So a change at the carry-in travels the whole chain, one full-adder delay per column ([How long does an addition take?](#/m4-add-2)).

```figure
circuit
Four full adders in a row: each waits for the carry from the one before
f0 = [FA0] cin
f1 = [FA1] f0.c1
f2 = [FA2] f1.c2
f3 = [FA3] f2.c3
out f0.s0@sum[0] f1.s1@sum[1] f2.s2@sum[2] f3.s3@sum[3] f3.c4@cout
step cin | cin changes at time 0.
step f0 f0.c1 f0.s0 | After 1 delay, sum[0] and the carry c1 are ready.
step f1 f1.c2 f1.s1 | After 2 delays, sum[1] and c2 are ready.
step f2 f2.c3 f2.s2 | After 3 delays, sum[2] and c3 are ready.
step f3 f3.c4 f3.s3 | After 4 delays, sum[3] and cout are ready.
```

`sum[k]` is made by FA k, so it is ready one delay after the carry into column k arrives.

Example: a 4-bit chain with a 100 ps full adder. `cin` changes. `sum[2]` comes out of FA2, which waits for `c2` (200 ps) and then takes 100 ps: 300 ps. `cout` is 400 ps.

```quiz
An 8-bit ripple-carry adder is built from full adders that each take 250 ps from any input to either output. All of `a` and `b` stay fixed, and only `cin` changes. How long until `sum[5]` has settled?

- [ ] 250 ps :: That is one full adder. `sum[5]` is made by FA5, but FA5 cannot finish until the carry from FA4 arrives, and that carry started at column 0.
- [ ] 1250 ps :: That is when carry `c5` arrives, after FAs 0 to 4. FA5 still has to turn `c5` into `sum[5]`, which takes one more delay.
- [x] 1500 ps
- [ ] 2000 ps :: That is the time for `cout`, after all 8 columns. `sum[5]` does not wait for columns 6 and 7.

> The carry passes through FA0, FA1, FA2, FA3, FA4 (5 delays, giving c5), and then FA5 makes `sum[5]` (the 6th delay). 6 x 250 = 1500 ps. The sum bits near the top are late because the carry has to travel to them.
```

Subtraction reuses the same adder: flip every bit of `b` with XOR and set the carry-in to 1 ([One adder that also subtracts](#/m4-add-3)). The carry out then means "no borrow". Trace 5 - 9 in 4 bits: `b` = 1001 flips to 0110, and 0101 + 0110 + 1 = 1100 with `cout` = 0. The unsigned result 5 - 9 is negative, so it did not fit, and `cout` = 0 says so. For a subtraction, "unsigned result did not fit" is `~cout`. For an addition it is `cout`.

```code
title: Unsigned overflow of an adder-subtractor
lang: sv
hint: Press Check. The failing rows are the subtractions, where the starter reports the wrong thing.
hint: After a subtraction a carry out of 1 means no borrow, so the "did not fit" flag is the opposite of `cout`.
hint: `assign ovf_u = sub ? ~cout : cout;`
Write `addsub6`: `y` = a + b when `sub` is 0 and a - b when `sub` is 1 (6 bits, as above). `ovf_u` is 1 when the true unsigned answer does not fit in 6 bits: a carry out for an addition, and a borrow (a < b) for a subtraction.

~~~starter
module addsub6(input logic [5:0] a, b, input logic sub,
               output logic [5:0] y, output logic ovf_u);
  logic [5:0] bx;
  logic cout;
  assign bx = b ^ {6{sub}};
  assign {cout, y} = a + bx + sub;
  assign ovf_u = cout;
endmodule
~~~
~~~check
logic [5:0] a, b, y, ey;
logic sub, ovf_u, eo;
addsub6 dut(.a(a), .b(b), .sub(sub), .y(y), .ovf_u(ovf_u));
int errs = 0;
initial begin
  a = 6'd40; b = 6'd30; sub = 0; #1 `CHECK("40 + 30 (70 does not fit): ovf_u", ovf_u, 1'b1)
  a = 6'd20; b = 6'd30; sub = 0; #1 `CHECK("20 + 30: ovf_u", ovf_u, 1'b0)
  a = 6'd5;  b = 6'd9;  sub = 1; #1 `CHECK("5 - 9 (borrow): ovf_u", ovf_u, 1'b1)
  `CHECK("5 - 9: y wraps", y, 6'd60)
  a = 6'd9;  b = 6'd5;  sub = 1; #1 `CHECK("9 - 5: ovf_u", ovf_u, 1'b0)
  a = 6'd7;  b = 6'd7;  sub = 1; #1 `CHECK("7 - 7 (no borrow): ovf_u", ovf_u, 1'b0)
  for (int i = 0; i < 8192; i++) begin
    {sub, a, b} = i[12:0];
    ey = sub ? a - b : a + b;
    eo = sub ? (a < b) : (({1'b0, a} + {1'b0, b}) > 63);
    #1 if (y !== ey || ovf_u !== eo) errs = errs + 1;
  end
  `CHECK_TRUE("every input pair, add and subtract", errs == 0, "y or ovf_u is wrong for some input")
  $finish;
end
~~~
~~~solution
module addsub6(input logic [5:0] a, b, input logic sub,
               output logic [5:0] y, output logic ovf_u);
  logic [5:0] bx;
  logic cout;
  assign bx = b ^ {6{sub}};
  assign {cout, y} = a + bx + sub;
  assign ovf_u = sub ? ~cout : cout;
endmodule
~~~
```

## Step 2: The four flags after a subtraction

The ALU reports four flags, `{N, Z, C, V}` ([The flags N, Z, C and V](#/m4-alu-3)). N is the top bit of the result, Z says the result is all 0s, C is the adder's carry out (only for add and subtract), and V says the signed answer did not fit. Read as unsigned numbers, `C = 0` after a subtraction means a borrow. Read as signed numbers, V = 1 means the sign bit of the result is wrong.

Trace with 6 bits. `a` = 010100 (20) and `b` = 000110 (6). `b` flips to 111001, and 010100 + 111001 + 1 = 1 001110. The result is 001110 (14): N = 0, Z = 0. The carry out is 1, so C = 1 (no borrow). Both inputs are positive, so V = 0. The flags are `NZCV = 0010`.

```quiz
In 6 bits, the ALU subtracts: `a` = 100101, `b` = 011010. Type the flags `NZCV` as four digits.

= 0011
hint: `b` flips to 100101. Add 100101 + 100101 + 1 and keep 6 bits plus the carry out.
hint: The result is 001011, so N = 0 and Z = 0. For C, the carry out is 1. For V, look at the signs of `a` and `b`: they differ, and the result's sign differs from `a`'s.

> 100101 + 100101 + 1 = 1 001011. The 6-bit result is 001011, so N = 0 and Z = 0. The carry out is 1, so C = 1. The signs of `a` (1) and `b` (0) differ and the result's sign (0) differs from `a`'s, so V = 1. NZCV = 0011.
```

Notice that C and V disagree for this one: both are 1, but they say different things.

```quiz
The subtraction above gave `NZCV = 0011`. Read `a` = 100101 and `b` = 011010 first as 6-bit unsigned numbers, then as 6-bit signed numbers. Which statement is true?

- [x] Unsigned it fits. Signed, -27 - 26 = -53 does not fit.
- [ ] Both readings overflowed, because both C = 1 and V = 1 are set. :: After a subtraction `C = 1` means there was no borrow, so the unsigned answer fit. C is "did it fit" only for an addition.
- [ ] The signed answer is fine, because N = 0 says the result is positive. :: N is only the top bit of the stored result. -27 - 26 is really negative, so a 0 there is a wrong sign, and V = 1 is the warning.
- [ ] Neither reading overflowed. The two flags cancel each other out. :: Flags never cancel. Each one answers its own question about its own reading of the bits.

> As unsigned, 37 - 26 = 11 fits, and C = 1 (no borrow) agrees. As signed, -27 - 26 = -53 is below the smallest 6-bit value (-32), so the stored 001011 (+11) is wrong, and V = 1 says so. One subtraction, two readings, two different answers.
```

Now the code. The ALU below has three wrong flag lines. The result mux is fine. The flags must be: N the top result bit, Z when the result is all 0s, C only for add and subtract, and V only for add and subtract (using `~b` for a subtraction).

```code
title: Three wrong flags
lang: sv
hint: Press Check. Each failing row names the flag and the operation. Fix one line at a time.
hint: Z should be 1 for an all-zero result (use `~|result`). C and V must be 0 for AND and OR (`alucontrol[1]` is 1 for them). V must use `~b` for a subtraction, so its sign test needs `^ alucontrol[0]`.
hint: `assign z = ~|result;` `assign c = cout & ~alucontrol[1];` `assign v = ~alucontrol[1] & (a[5] ^ sum[5]) & ~(a[5] ^ b[5] ^ alucontrol[0]);`
Fix the flag lines of `alu6`. `alucontrol` is 00 add, 01 subtract, 10 AND, 11 OR, and `flags` is `{N, Z, C, V}`.

~~~starter
module alu6(input logic [5:0] a, b, input logic [1:0] alucontrol,
            output logic [5:0] result, output logic [3:0] flags);
  logic [5:0] bx, sum;
  logic cout, n, z, c, v;
  assign bx = b ^ {6{alucontrol[0]}};
  assign {cout, sum} = a + bx + alucontrol[0];
  always_comb
    case (alucontrol)
      2'b00:   result = sum;
      2'b01:   result = sum;
      2'b10:   result = a & b;
      default: result = a | b;
    endcase
  assign n = result[5];
  assign z = |result;
  assign c = cout;
  assign v = (a[5] ^ sum[5]) & ~(a[5] ^ b[5]);
  assign flags = {n, z, c, v};
endmodule
~~~
~~~check
logic [5:0] a, b, result;
logic [3:0] flags;
logic [1:0] alucontrol;
alu6 dut(.a(a), .b(b), .alucontrol(alucontrol), .result(result), .flags(flags));
logic [5:0] er;
logic [3:0] ef;
int sres, errs = 0;
initial begin
  a = 6'b000000; b = 6'b000000; alucontrol = 2'b00; #1 `CHECK("0 + 0: NZCV (Z)", flags, 4'b0100)
  a = 6'b111111; b = 6'b000001; alucontrol = 2'b00; #1 `CHECK("63 + 1: NZCV", flags, 4'b0110)
  a = 6'b011111; b = 6'b000001; alucontrol = 2'b00; #1 `CHECK("31 + 1 (signed overflow): NZCV", flags, 4'b1001)
  a = 6'b100101; b = 6'b011010; alucontrol = 2'b01; #1 `CHECK("100101 - 011010: NZCV", flags, 4'b0011)
  a = 6'b010100; b = 6'b000110; alucontrol = 2'b01; #1 `CHECK("20 - 6: NZCV", flags, 4'b0010)
  a = 6'b001100; b = 6'b001100; alucontrol = 2'b01; #1 `CHECK("12 - 12: NZCV", flags, 4'b0110)
  a = 6'b110000; b = 6'b001111; alucontrol = 2'b10; #1 `CHECK("AND giving 0: NZCV (C and V stay 0)", flags, 4'b0100)
  a = 6'b111111; b = 6'b000001; alucontrol = 2'b10; #1 `CHECK("AND of 111111 and 000001: NZCV", flags, 4'b0000)
  a = 6'b011111; b = 6'b011111; alucontrol = 2'b10; #1 `CHECK("AND of 011111 and 011111 (the unused adder overflows): NZCV", flags, 4'b0000)
  a = 6'b100000; b = 6'b100000; alucontrol = 2'b11; #1 `CHECK("OR giving 100000: NZCV", flags, 4'b1000)
  for (int i = 0; i < 16384; i++) begin
    {alucontrol, a, b} = i[13:0];
    case (alucontrol)
      2'b00: begin er = a + b; sres = $signed(a) + $signed(b); ef[1] = ({1'b0, a} + {1'b0, b}) > 63; end
      2'b01: begin er = a - b; sres = $signed(a) - $signed(b); ef[1] = (a >= b); end
      2'b10: begin er = a & b; sres = 0; ef[1] = 0; end
      default: begin er = a | b; sres = 0; ef[1] = 0; end
    endcase
    ef[3] = er[5]; ef[2] = (er == 0); ef[0] = (sres > 31 || sres < -32);
    #1 if (result !== er || flags !== ef) errs = errs + 1;
  end
  `CHECK_TRUE("all four operations on every input pair", errs == 0, "result or a flag is wrong for some input")
  $finish;
end
~~~
~~~solution
module alu6(input logic [5:0] a, b, input logic [1:0] alucontrol,
            output logic [5:0] result, output logic [3:0] flags);
  logic [5:0] bx, sum;
  logic cout, n, z, c, v;
  assign bx = b ^ {6{alucontrol[0]}};
  assign {cout, sum} = a + bx + alucontrol[0];
  always_comb
    case (alucontrol)
      2'b00:   result = sum;
      2'b01:   result = sum;
      2'b10:   result = a & b;
      default: result = a | b;
    endcase
  assign n = result[5];
  assign z = ~|result;
  assign c = cout & ~alucontrol[1];
  assign v = ~alucontrol[1] & (a[5] ^ sum[5]) & ~(a[5] ^ b[5] ^ alucontrol[0]);
  assign flags = {n, z, c, v};
endmodule
~~~
```

## Step 3: Rotating, shifting, and sizing a result

A shifter built from mux stages has one stage per bit of the shift amount: stage `k` moves the bits by 2^k places or leaves them, depending on `n[k]` ([Building a shifter from muxes](#/m4-shift-2)). The amounts add, so three stages (1, 2 and 4 places) can do any amount from 0 to 7.

Before the code, think about what an arithmetic shift can and cannot undo ([Shifts and rotates](#/m4-shift-1)). `$signed(a) >>> n` copies the sign bit into the empty places on the left, and the bits that fall off the right end are gone.

```quiz
An 8-bit signed value is `a` = 8'hF3 (-13). The circuit computes `x = $signed(a) >>> 2` and then `y = x << 2`. What is `y`, read as a signed number?

- [ ] -13, because shifting left by 2 undoes shifting right by 2. :: The right shift dropped the two lowest bits (11), and a left shift fills with 0s. Nothing brings them back.
- [x] -16, because the right shift rounded down and lost bits.
- [ ] -12, because the right shift rounded toward zero, as division does. :: An arithmetic right shift rounds toward minus infinity, so -13 / 4 gives -4, not -3.
- [ ] -4, because the left shift has no effect on the sign. :: The left shift multiplies by 4 again, so the value goes back to about -13, not -4.

> F3 is 1111 0011. `>>> 2` gives 1111 1100 (-4, which is -13 / 4 rounded down). `<< 2` gives 1111 0000, which is -16. The two low bits 11 were lost, so `y` is `a` with its low two bits cleared, and for a negative number that is further from zero.
```

Now a shifter that can also rotate. A shift and a rotate move the bits the same way. They differ only in what fills the empty places on the right: a shift left puts in 0s, a rotate left puts back the bits that fell off the left end. One stage of each, for 1 place:

```text
a                    1001_0110
shift left by 1      0010_1100   {a[6:0], 1'b0}
rotate left by 1     0010_1101   {a[6:0], a[7]}
```

So each stage needs one small choice for its fill bits: the bits that fell off when `rot` is 1, and 0s when `rot` is 0. Trace `a` = 1001_0110, `n` = 3, `rot` = 1: stage 1 rotates by 1 to 0010_1101, stage 2 rotates by 2 to 1011_0100, and stage 3 (4 places) is off. With `rot` = 0 the same stages give 0010_1100 and then 1011_0000.

```code
title: Shift or rotate, in three stages
lang: sv
hint: Press Check. The starter is a plain shifter, so every `rot = 1` row fails: its fill bits are always 0s.
hint: Only the fill bits change. Stage 1's fill is `a[7]` or `1'b0`, stage 2's is `s1[7:6]` or `2'b00`, stage 3's is `s2[7:4]` or `4'b0000`, picked by `rot`.
hint: `assign s1 = n[0] ? {a[6:0], rot ? a[7] : 1'b0} : a;` and the same pattern with `s1[7:6]` and `s2[7:4]` for the other two stages.
Change `shrot8` so that `y` is `a` rotated left by `n` places when `rot` is 1, and shifted left by `n` places (0s fill in) when `rot` is 0. Keep the three stages.

~~~starter
module shrot8(input logic [7:0] a, input logic [2:0] n, input logic rot,
              output logic [7:0] y);
  logic [7:0] s1, s2;
  assign s1 = n[0] ? {a[6:0],  1'b0}    : a;
  assign s2 = n[1] ? {s1[5:0], 2'b00}   : s1;
  assign y  = n[2] ? {s2[3:0], 4'b0000} : s2;
endmodule
~~~
~~~check
logic [7:0] a, y, e;
logic [2:0] n;
logic rot;
shrot8 dut(.a(a), .n(n), .rot(rot), .y(y));
int errs = 0;
initial begin
  a = 8'b1001_0110; n = 3'd3; rot = 0; #1 `CHECK("1001_0110 shift 3", y, 8'b1011_0000)
  a = 8'b1001_0110; n = 3'd1; rot = 1; #1 `CHECK("1001_0110 rotate 1", y, 8'b0010_1101)
  a = 8'b1001_0110; n = 3'd2; rot = 1; #1 `CHECK("1001_0110 rotate 2", y, 8'b0101_1010)
  a = 8'b1001_0110; n = 3'd3; rot = 1; #1 `CHECK("1001_0110 rotate 3", y, 8'b1011_0100)
  a = 8'b1001_0110; n = 3'd4; rot = 1; #1 `CHECK("1001_0110 rotate 4", y, 8'b0110_1001)
  a = 8'b1001_0110; n = 3'd7; rot = 1; #1 `CHECK("1001_0110 rotate 7 (same as rotate right 1)", y, 8'b0100_1011)
  for (int i = 0; i < 4096; i++) begin
    {rot, n, a} = i[11:0];
    e = rot ? ((a << n) | (a >> (8 - n))) : (a << n);
    #1 if (y !== e) errs = errs + 1;
  end
  `CHECK_TRUE("every value, every amount, shift and rotate", errs == 0, "y is wrong for some a, n and rot")
  $finish;
end
~~~
~~~solution
module shrot8(input logic [7:0] a, input logic [2:0] n, input logic rot,
              output logic [7:0] y);
  logic [7:0] s1, s2;
  assign s1 = n[0] ? {a[6:0],  rot ? a[7]    : 1'b0}    : a;
  assign s2 = n[1] ? {s1[5:0], rot ? s1[7:6] : 2'b00}   : s1;
  assign y  = n[2] ? {s2[3:0], rot ? s2[7:4] : 4'b0000} : s2;
endmodule
~~~
```

A product needs room too ([Multiplication: shift and add](#/m4-shift-3)): two unsigned numbers of N and M bits give a product of N + M bits. When something is added on top, the sum may need one more bit. Here is a **multiply-accumulate**, `a * b + c`, with a 4-bit `a`, a 4-bit `b` and an 8-bit `c`. The biggest case is 15 x 15 + 255 = 480, which is more than 255, so 8 bits is not enough.

```code
title: A multiply-accumulate that cannot overflow
lang: sv
hint: Press Check. The failing rows have an answer above 255 and `y` is cut off.
hint: How many bits hold 480? Make `y` that wide (`[8:0]`), and the expression `a * b + c` fills it.
hint: `output logic [8:0] y` and `assign y = a * b + c;`
Write `mac4`: `y` = a * b + c for any inputs, with no overflow. Choose the width of `y` yourself.

~~~starter
module mac4(input logic [3:0] a, b, input logic [7:0] c, output logic [7:0] y);
  assign y = a * b + c;
endmodule
~~~
~~~check
logic [3:0] a, b;
logic [7:0] c;
logic [8:0] y;
mac4 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 4'd3;  b = 4'd5;  c = 8'd10;  #1 `CHECK("3 x 5 + 10", y, 9'd25)
  a = 4'd15; b = 4'd15; c = 8'd0;   #1 `CHECK("15 x 15 + 0", y, 9'd225)
  a = 4'd15; b = 4'd15; c = 8'd255; #1 `CHECK("15 x 15 + 255 (the largest case)", y, 9'd480)
  a = 4'd1;  b = 4'd14; c = 8'd250; #1 `CHECK("1 x 14 + 250", y, 9'd264)
  $finish;
end
~~~
~~~solution
module mac4(input logic [3:0] a, b, input logic [7:0] c, output logic [8:0] y);
  assign y = a * b + c;
endmodule
~~~
```

## Step 4: Put it together: SLT and SLTU from the flags

The flags answer "is A less than B?" two ways, depending on how you read the bits ([Comparing with flags, and SLT](#/m4-alu-4)). Signed: `N ^ V`, because V = 1 means N is the wrong sign. Unsigned: `~C`, because C = 0 after a subtraction means a borrow. Trace with `NZCV = 0011` from Step 2: signed `N ^ V` = 0 ^ 1 = 1, so A < B signed (-27 < 26). Unsigned `~C` = 0, so A is not below B (37 > 26).

```quiz
After a subtraction, `NZCV = 1001`. What does that say about A < B?

- [ ] A is less than B both ways, because N = 1 says the result is negative. :: N is the sign of the stored result, which is wrong when V = 1. Unsigned numbers have no sign at all.
- [ ] A is not less than B signed, and not less unsigned either, because Z = 0. :: Z = 0 only says A and B differ. It does not decide which is bigger.
- [x] Signed: not less (N ^ V = 0). Unsigned: less (~C = 1).
- [ ] Signed: less (N = 1). Unsigned: not less, because V = 1 means overflow. :: V does not enter the unsigned test. Unsigned uses only C, and C = 0 means a borrow, so A is below B.

> Signed: N ^ V = 1 ^ 1 = 0, so the negative-looking result was a false alarm caused by overflow, and A is not less than B. Unsigned: C = 0 is a borrow, so ~C = 1 and A is less than B. The same 6 bits can be "less" in one reading and "not less" in the other.
```

Put it together: a 3-bit `alucontrol` with two comparison results. `101` is **SLT** (signed less-than), the same code the course's ALU uses. The course ALU has no unsigned version, so this lesson picks `111` for **SLTU** (unsigned less-than). It is a free code, and its lowest bit is 1, so the adder subtracts for it, as it must. The result is `0...01` when A is less than B and `0...00` otherwise.

The adder below subtracts whenever `alucontrol[0]` is 1. You build the two flags the comparisons need, `c` and `v`, as in Step 2, and the two new result lines. (`c` and `v` are used only by SLT and SLTU here, so they need no forcing to 0 for AND and OR.)

```code
title: SLT and SLTU from the flags
lang: sv
hint: Press Check. In the starter `c` and `v` are stuck at 0 and there is no `101` or `111` branch, so both comparisons give 0.
hint: `c` is the carry out. `v` is the Step 2 rule: `a` and the result differ in sign, and `a` and `b` differ in sign for a subtraction (use `^ alucontrol[0]`). Then signed less-than is `n ^ v` and unsigned is `~c`, each in the lowest bit: `{5'b00000, ...}`.
hint: `assign c = cout;` `assign v = (a[5] ^ sum[5]) & ~(a[5] ^ b[5] ^ alucontrol[0]);` `3'b101: result = {5'b00000, n ^ v};` `3'b111: result = {5'b00000, ~c};`
Finish `alu6c`: `000` add, `001` subtract, `010` AND, `011` OR, `101` SLT, `111` SLTU, and 0 for any other code.

~~~starter
module alu6c(input logic [5:0] a, b, input logic [2:0] alucontrol,
             output logic [5:0] result);
  logic [5:0] bx, sum;
  logic cout, n, c, v;
  assign bx = b ^ {6{alucontrol[0]}};
  assign {cout, sum} = a + bx + alucontrol[0];
  assign n = sum[5];
  assign c = 1'b0;
  assign v = 1'b0;
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      default: result = 6'b000000;
    endcase
endmodule
~~~
~~~check
logic [5:0] a, b, result, e;
logic [2:0] alucontrol;
logic lt, ltu;
alu6c dut(.a(a), .b(b), .alucontrol(alucontrol), .result(result));
int errs = 0;
initial begin
  alucontrol = 3'b101;
  a = 6'd3;          b = 6'd9;          #1 `CHECK("SLT 3, 9", result, 6'd1)
  a = 6'b111111;     b = 6'd0;          #1 `CHECK("SLT -1, 0", result, 6'd1)
  a = 6'b011111;     b = 6'b100000;     #1 `CHECK("SLT 31, -32 (the subtraction overflows)", result, 6'd0)
  alucontrol = 3'b111;
  a = 6'b111111;     b = 6'd0;          #1 `CHECK("SLTU 63, 0", result, 6'd0)
  a = 6'b011111;     b = 6'b100000;     #1 `CHECK("SLTU 31, 32", result, 6'd1)
  a = 6'd20;         b = 6'd20;         #1 `CHECK("SLTU 20, 20 (equal is not less)", result, 6'd0)
  alucontrol = 3'b001; a = 6'd5; b = 6'd9; #1 `CHECK("subtract 5 - 9", result, 6'd60)
  alucontrol = 3'b100; a = 6'd5; b = 6'd9; #1 `CHECK("unused code 100 gives 0", result, 6'd0)
  for (int i = 0; i < 32768; i++) begin
    {alucontrol, a, b} = i[14:0];
    lt  = $signed(a) < $signed(b);
    ltu = a < b;
    case (alucontrol)
      3'b000: e = a + b;
      3'b001: e = a - b;
      3'b010: e = a & b;
      3'b011: e = a | b;
      3'b101: e = {5'b00000, lt};
      3'b111: e = {5'b00000, ltu};
      default: e = 6'b000000;
    endcase
    #1 if (result !== e) errs = errs + 1;
  end
  `CHECK_TRUE("every code on every input pair", errs == 0, "result is wrong for some input")
  $finish;
end
~~~
~~~solution
module alu6c(input logic [5:0] a, b, input logic [2:0] alucontrol,
             output logic [5:0] result);
  logic [5:0] bx, sum;
  logic cout, n, c, v;
  assign bx = b ^ {6{alucontrol[0]}};
  assign {cout, sum} = a + bx + alucontrol[0];
  assign n = sum[5];
  assign c = cout;
  assign v = (a[5] ^ sum[5]) & ~(a[5] ^ b[5] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {5'b00000, n ^ v};
      3'b111:  result = {5'b00000, ~c};
      default: result = 6'b000000;
    endcase
endmodule
~~~
```

## Recap

- A ripple-carry adder's delay grows with the column: a change at `cin` reaches `sum[k]` after k + 1 full-adder delays and `cout` after N.
- After a subtraction, `C = 1` means no borrow. "Unsigned result did not fit" is `~cout` for a subtraction and `cout` for an addition.
- N is the result's top bit, Z is `~|result`, C and V are forced to 0 for AND and OR, and V for a subtraction uses `~b`.
- Mux stages compose: stages of 1, 2 and 4 places give any amount from 0 to 7, and a shift and a rotate differ only in their fill bits. An arithmetic right shift loses low bits and rounds down, so shifting back left does not restore the value.
- A result needs enough bits for the largest case. Signed less-than is `N ^ V`, unsigned less-than is `~C`, and a flag question always has a "which reading?" in front of it.
