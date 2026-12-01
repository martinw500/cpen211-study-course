# Comparing with flags, and SLT

By the end of this lesson you can compare two numbers by subtracting them and reading the flags (signed less-than is `N ^ V`, unsigned less-than is `~C`), and add the set-less-than (SLT) operation to the ALU.

## Step 1: Less than from the flags

To compare A and B, the ALU computes A − B and you read the flags (slide 27: "Compare by SUBTRACTING (A – B) and checking flags").

**Unsigned** is already done: [One adder that also subtracts](#/m4-add-3) showed that after a subtraction C = 0 means a borrow, which means A < B. So unsigned less-than is `~C`.

**Signed** is where the trap is. [Comparators](#/m4-alu-1) read the sign of A − B, which is the N flag, and saw it go wrong exactly when the subtraction overflowed. The V flag says when that happened ([The flags N, Z, C and V](#/m4-alu-3)). When V = 1 the sign came out flipped, so flip it back:

```text
 N  V   what it means                                  A < B ?
 0  0   difference is >= 0, sign is right              no
 1  0   difference is negative, sign is right          yes
 0  1   overflow: sign flipped, true difference < 0    yes
 1  1   overflow: sign flipped, true difference > 0    no
```

The last column is N XOR V. In Lecture 10 (Oct 13): "If there's no overflow, the sign bit tells me the right answer. But if there was an overflow, I have to take the opposite of the sign bit."

Trace 0111 vs 1000. Step 4 of the flags lesson found NZCV = 1001 for 0111 − 1000.

```text
signed:    7 < -8 ?   N alone = 1 says yes (wrong)    N ^ V = 1 ^ 1 = 0, no (right)
unsigned:  7 <  8 ?   ~C = ~0 = 1, yes (right)
```

From DDCA Example 5.3: A = 1111, B = 0010. 1111 + 1101 + 1 = 1 1101, so N = 1, Z = 0, C = 1, V = 0. Unsigned, `~C` = 0: 15 is not less than 2. Signed, `N ^ V` = 1: −1 is less than 2.

In the checks below, the reference answer uses `$signed(a) < $signed(b)`. `$signed(...)` tells SystemVerilog to read the bits as a two's complement number, so `<` compares them as signed instead of unsigned.

```code
title: Less than from the flags
lang: sv
hint: Press Check. The starter reads `lt` from N alone and `ltu` from C. Each is wrong for some pairs; the named rows show which.
hint: Signed: flip N when V says the sign is wrong. Unsigned: C = 1 means no borrow, so less-than is its opposite.
hint: `assign lt = flags[3] ^ flags[0];` and `assign ltu = ~flags[1];`
Write `ltflags`. Its input is the ALU's `flags = {N, Z, C, V}` after computing A − B. Output `lt` (A < B, signed) and `ltu` (A < B, unsigned). The check makes the flags with a real subtraction.

~~~starter
module ltflags(input logic [3:0] flags, output logic lt, ltu);
  assign lt  = flags[3];
  assign ltu = flags[1];
endmodule
~~~
~~~check
logic [3:0] a, b, d, flags;
logic cout, lt, ltu;
int errs = 0;
assign {cout, d} = {1'b0, a} + {1'b0, ~b} + 5'd1;
assign flags = {d[3], d == 4'b0000, cout, (a[3] ^ b[3]) & (d[3] ^ a[3])};
ltflags dut(.flags(flags), .lt(lt), .ltu(ltu));
initial begin
  a = 4'b0111; b = 4'b1000; #1 `CHECK("0111 vs 1000 signed (7 < -8): lt", lt, 1'b0)
                               `CHECK("0111 vs 1000 unsigned (7 < 8): ltu", ltu, 1'b1)
  a = 4'b1111; b = 4'b0010; #1 `CHECK("1111 vs 0010 signed (-1 < 2): lt", lt, 1'b1)
                               `CHECK("1111 vs 0010 unsigned (15 < 2): ltu", ltu, 1'b0)
  a = 4'b1000; b = 4'b0001; #1 `CHECK("1000 vs 0001 signed (-8 < 1): lt", lt, 1'b1)
  a = 4'b0011; b = 4'b0101; #1 `CHECK("0011 vs 0101 (3 < 5): lt", lt, 1'b1) `CHECK("0011 vs 0101 (3 < 5): ltu", ltu, 1'b1)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if (lt !== ($signed(a) < $signed(b)) || ltu !== (a < b)) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "lt or ltu is wrong for some pair")
  $finish;
end
~~~
~~~solution
module ltflags(input logic [3:0] flags, output logic lt, ltu);
  assign lt  = flags[3] ^ flags[0];
  assign ltu = ~flags[1];
endmodule
~~~
```

```quiz
After A − B the flags are N = 0 and V = 1. Read as signed numbers, is A < B?

- [ ] No. N = 0 means the difference is positive, so A is bigger. :: N is the sign of the 4 bits kept. With V = 1 those bits have the wrong sign.
- [x] Yes. Overflow flipped the sign; the true difference is negative.
- [ ] It can't be told. With V = 1 the answer is wrong, so compare again. :: The flags still settle it. V = 1 says exactly how the sign is wrong: it is flipped.
- [ ] Only if C = 0 as well, since C reports the borrow. :: C is for unsigned numbers. A signed comparison uses N and V only.

> N ^ V = 0 ^ 1 = 1, so A < B. Example: 1000 − 0001 (−8 − 1). The true difference, −9, is below −8, so the 4-bit result `0111` looks positive (N = 0). V = 1 says the sign is flipped, so the real difference is negative.
```

## Step 2: The other comparisons

Every comparison comes from "less than" (call it L) and "equal" (Z: the difference is zero):

- ≥ is "not less than": `~L`.
- ≤ is "less than or equal": `Z | L`.
- \> is "greater or equal, but not equal": `~Z & ~L`.

With L = `N ^ V` for signed and L = `~C` for unsigned, that gives the table on slide 27:

```text
Comparison    Signed            Unsigned
  ==          Z                 Z
  !=          ~Z                ~Z
  <           N ^ V             ~C
  <=          Z | (N ^ V)       Z | ~C
  >           ~Z & ~(N ^ V)     ~Z & C
  >=          ~(N ^ V)          C
```

Worked example, signed, A = 0011, B = 0011: 0011 + 1100 + 1 = 1 0000, so NZCV = 0110. L = N ^ V = 0, Z = 1. So ≥ is 1, ≤ is 1, > is `~Z & ~L` = 0. Equal numbers: "greater or equal" yes, "greater" no.

**From DDCA Exercise 5.19.** "Build an unsigned comparison unit that compares two unsigned numbers A and B. The unit's input is the Flags signal (N, Z, C, V) from the ALU of Figure 5.16, with the ALU performing subtraction: A − B. The unit's outputs are HS, LS, HI, and LO, which indicate that A is higher than or the same as (HS), lower than or the same as (LS), higher (HI), or lower (LO) than B.
(a) Write minimal equations for HS, LS, HI, and LO in terms of N, Z, C, and V."

Part (b) asks for a sketch. Answer (a) in code: the four words are ≥, ≤, > and < for unsigned numbers.

```code
title: From DDCA Exercise 5.19: unsigned comparisons
lang: sv
hint: Press Check. The starter uses N, the sign, which is meaningless for unsigned numbers.
hint: Unsigned uses only C and Z. LO is `~c`, HS is `c`. LS adds "or equal", HI adds "and not equal".
hint: `assign hs = c; assign lo = ~c; assign ls = z | ~c; assign hi = ~z & c;`
Write `ucmp`: from `flags = {N, Z, C, V}` of A − B, output `hs`, `ls`, `hi` and `lo` for unsigned A and B. The flag names `n`, `z`, `c`, `v` are already split out.

~~~starter
module ucmp(input logic [3:0] flags, output logic hs, ls, hi, lo);
  logic n, z, c, v;
  assign {n, z, c, v} = flags;
  assign hs = ~n;
  assign lo = n;
  assign ls = z | n;
  assign hi = ~z & ~n;
endmodule
~~~
~~~check
logic [3:0] a, b, d, flags;
logic cout, hs, ls, hi, lo;
int errs = 0;
assign {cout, d} = {1'b0, a} + {1'b0, ~b} + 5'd1;
assign flags = {d[3], d == 4'b0000, cout, (a[3] ^ b[3]) & (d[3] ^ a[3])};
ucmp dut(.flags(flags), .hs(hs), .ls(ls), .hi(hi), .lo(lo));
initial begin
  a = 4'd12; b = 4'd3; #1 `CHECK("12 vs 3: {hs, ls, hi, lo}", {hs, ls, hi, lo}, 4'b1010)
  a = 4'd3; b = 4'd12; #1 `CHECK("3 vs 12: {hs, ls, hi, lo}", {hs, ls, hi, lo}, 4'b0101)
  a = 4'd9; b = 4'd9;  #1 `CHECK("9 vs 9: {hs, ls, hi, lo}", {hs, ls, hi, lo}, 4'b1100)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if ({hs, ls, hi, lo} !== {a >= b, a <= b, a > b, a < b}) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "an output is wrong for some pair")
  $finish;
end
~~~
~~~solution
module ucmp(input logic [3:0] flags, output logic hs, ls, hi, lo);
  logic n, z, c, v;
  assign {n, z, c, v} = flags;
  assign hs = c;
  assign lo = ~c;
  assign ls = z | ~c;
  assign hi = ~z & c;
endmodule
~~~
```

```quiz
A = 1001 and B = 0100 are compared as **signed** numbers. The subtraction gives NZCV = 0011. Type three bits: A < B, then A ≤ B, then A > B.

= 110
hint: L = N ^ V. Then ≤ is `Z | L` and > is `~Z & ~L`.
hint: N ^ V = 0 ^ 1 = 1, and Z = 0.

> L = N ^ V = 1, so A < B. ≤ is Z | L = 1. > is ~Z & ~L = 0. Answer `110`. Check: 1001 is −7 and 0100 is 4, and −7 < 4. The 4-bit difference `0101` looks positive, but V = 1 says the sign flipped (−7 − 4 = −11 doesn't fit).
```

## Step 3: SLT: the comparison as a number

**SLT** (set if less than) is an ALU operation whose Result is the answer to "A < B?", as a number: Result = 1 if A < B, else 0. Only the lowest bit can be 1; all the other bits are 0. In 4 bits that is `0001` or `0000`.

Why would a computer want that? A student asked exactly this in Lecture 10, and the instructor answered that a program "doesn't have direct access to the flags. When we build the CPU we build those flags in the logic but we don't expose them to the programmer directly. We expose it through the SLT instruction." Older processors kept the flags in a special register that programs could read. But the flags describe only the last instruction, and keeping track of them got in the way of running several instructions at once. RISC-V (Module 5) has no flags register: SLT writes the answer into an ordinary register.

The ALU grows to a 3-bit ALUControl (slide 30):

```text
ALUControl   000 add   001 subtract   010 AND   011 OR   101 SLT
```

SLT is `101`. Its low two bits, `01`, are subtract's, so ALUControl[0] = 1 makes the adder compute A − B, as the lecture put it: "I'm going to copy the 01 down here so that those two bits stay the same." The new top bit picks a fifth mux input.

The simple first version (DDCA Figure 5.18(a)) puts Sum's sign bit in the lowest bit and zeros above it (**zero-extends** it): `{3'b000, sum[3]}`. Trace A = 0011, B = 0101: Sum = 1110, so Result = `0001`.

```code
title: The naive SLT result
lang: sv
hint: Press Check. For 3 < 5 the starter outputs 1111 (−1), not 0001.
hint: `{4{d[3]}}` copies the sign bit into every bit. SLT wants it only in bit 0, with zeros above.
hint: `assign y = {3'b000, d[3]};`
Write `sltnaive4`: `y` is the SLT result from the sign of `d = a − b`: `0001` when that sign is 1, `0000` when it is 0. The check avoids pairs that overflow.

~~~starter
module sltnaive4(input logic [3:0] a, b, output logic [3:0] y);
  logic [3:0] d;
  assign d = a - b;
  assign y = {4{d[3]}};
endmodule
~~~
~~~check
logic [3:0] a, b, y;
sltnaive4 dut(.a(a), .b(b), .y(y));
initial begin
  a = 4'b0011; b = 4'b0101; #1 `CHECK("3 < 5", y, 4'b0001)
  a = 4'b0101; b = 4'b0011; #1 `CHECK("5 < 3", y, 4'b0000)
  a = 4'b1110; b = 4'b0001; #1 `CHECK("-2 < 1", y, 4'b0001)
  a = 4'b0100; b = 4'b0100; #1 `CHECK("4 < 4", y, 4'b0000)
  $finish;
end
~~~
~~~solution
module sltnaive4(input logic [3:0] a, b, output logic [3:0] y);
  logic [3:0] d;
  assign d = a - b;
  assign y = {3'b000, d[3]};
endmodule
~~~
```

```quiz
The four old operations use ALUControl 000 to 011. Why does SLT get `101` and not `100`?

- [ ] `100` is already taken by AND, so the next free code is used. :: AND is `010`. Codes `100`, `110` and `111` are all unused.
- [x] Its low bits, `01`, are subtract's, so the adder subtracts.
- [ ] SLT is the fifth operation, and five in binary is `101`. :: Counting from `000`, the fifth code is `100`. The choice of `101` is about the wires, not counting.
- [ ] Bit 0 = 1 is what tells the output mux to pick the SLT input. :: The mux reads all three bits. Bit 0 = 1 is shared with subtract (`001`); bit 2 is what is new.

> SLT has to subtract, because "A < B?" is answered from A − B. ALUControl[0] is the wire that flips B and sets the carry-in. Giving SLT a code whose bit 0 is 1, with bit 1 = 0 like subtract, makes the adder subtract with no new logic. Bit 2 = 1 then picks the new mux input.
```

## Step 4: SLT that handles overflow

The naive SLT reads Sum's sign, so it has the bug from [Comparators](#/m4-alu-1): when A − B overflows, it gives the wrong answer. The fix is Step 1's rule, `N ^ V`: replace `sum[3]` with `sum[3] ^ v` (slide 32, DDCA Figure 5.18(b)). Since SLT always subtracts, `v` is the subtraction overflow: A and B have different signs and Sum's sign differs from A's.

Trace 0111 vs 1000 (7 < −8, should be no):

```text
Sum = 0111 + 0111 + 1 = 1111     sum[3] = 1
naive:      {3'b000, 1}      = 0001   wrong
V = (0 ^ 1) & (1 ^ 0) = 1
corrected:  {3'b000, 1 ^ 1}  = 0000   right
```

```quiz
SLT with A = 1000 (−8) and B = 0001 (1). Type eight bits: the naive 4-bit Result, then the corrected 4-bit Result.

= 00000001
= 0000 0001
hint: Sum = 1000 + 1110 + 1. Take its top bit for the naive result.
hint: Sum = 0111, so naive gives 0000. A and B have different signs and Sum's sign differs from A's, so V = 1.

> Sum = 1000 + 1110 + 1 = 1 0111, keep `0111`. Its top bit is 0, so the naive SLT says `0000`, "not less". But −8 − 1 = −9 overflowed (V = 1), so the sign is flipped: 0 ^ 1 = 1, Result `0001`. −8 < 1 is true.
```

```code
title: SLT that handles overflow
lang: sv
hint: Press Check. The starter is the naive SLT. It fails on 7 vs −8 and on −8 vs 1, where the subtraction overflows.
hint: Compute `v` for the subtraction (different signs, and the sign of `d` differs from `a`'s), then use `d[3] ^ v`.
hint: `assign v = (a[3] ^ b[3]) & (d[3] ^ a[3]);` and `assign y = {3'b000, d[3] ^ v};`
Write `slt4`: `y` is `0001` when `a < b` as signed numbers and `0000` otherwise, for **every** pair. Use the sign of `d = a − b` and the overflow `v` of that subtraction. Don't use `<`.

~~~starter
module slt4(input logic [3:0] a, b, output logic [3:0] y);
  logic [3:0] d;
  logic v;
  assign d = a - b;
  assign v = 1'b0;
  assign y = {3'b000, d[3]};
endmodule
~~~
~~~check
logic [3:0] a, b, y;
slt4 dut(.a(a), .b(b), .y(y));
int errs = 0;
initial begin
  a = 4'b0111; b = 4'b1000; #1 `CHECK("0111 vs 1000 (7 < -8)", y, 4'b0000)
  a = 4'b1000; b = 4'b0001; #1 `CHECK("1000 vs 0001 (-8 < 1)", y, 4'b0001)
  a = 4'b0011; b = 4'b0101; #1 `CHECK("0011 vs 0101 (3 < 5)", y, 4'b0001)
  a = 4'b0110; b = 4'b1101; #1 `CHECK("0110 vs 1101 (6 < -3)", y, 4'b0000)
  a = 4'b1111; b = 4'b1111; #1 `CHECK("1111 vs 1111 (-1 < -1)", y, 4'b0000)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if (y !== {3'b000, $signed(a) < $signed(b)}) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "y is wrong for some pair")
  $finish;
end
~~~
~~~solution
module slt4(input logic [3:0] a, b, output logic [3:0] y);
  logic [3:0] d;
  logic v;
  assign d = a - b;
  assign v = (a[3] ^ b[3]) & (d[3] ^ a[3]);
  assign y = {3'b000, d[3] ^ v};
endmodule
~~~
```

## Step 5: Put it together: the ALU with SLT

Build DDCA Figure 5.18(b): the N-bit ALU of [The ALU: one box, four operations](#/m4-alu-2) with a 3-bit ALUControl and SLT at `101`, corrected for overflow.

**From DDCA Exercise 5.14.** "Design the 32-bit ALU shown in Figure 5.18(b) using your favorite HDL. You can make the top-level module either behavioral or structural." Below you write it behaviorally, with the width as a parameter so the check can also try every 4-bit input.

- The adder still takes `alucontrol[0]`, so `101` subtracts.
- V uses the slide-25 formula from [The flags N, Z, C and V](#/m4-alu-3) at width N: `~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0])`. For `101`, bit 1 is 0 and bit 0 is 1, so it is the subtraction overflow.
- The SLT result is `sum[N-1] ^ v`, zero-extended to N bits. `{{(N-1){1'b0}}, x}` puts N − 1 zeros above the bit `x`.

```code
title: An ALU with SLT
lang: sv
hint: Press Check. The starter has no `101` label, so SLT falls to the `default` and outputs 0.
hint: Add `v` (the slide-25 formula at width N) and a label `3'b101` whose result is `sum[N-1] ^ v` with zeros above it.
hint: `assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);` and `3'b101: result = {{(N-1){1'b0}}, sum[N-1] ^ v};`
Finish `alu`: N bits (default 32), `alucontrol` 000 add, 001 subtract, 010 AND, 011 OR, 101 SLT (correct even when A − B overflows). Other codes give 0. The check places it at 32 bits and with `#(4)`.

~~~starter
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = 1'b0;
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      default: result = 0;
    endcase
endmodule
~~~
~~~check
logic [31:0] a, b, result;
logic [2:0] alucontrol, c4;
logic [3:0] a4, b4, r4, e4;
alu dut(.a(a), .b(b), .alucontrol(alucontrol), .result(result));
alu #(4) dut4(.a(a4), .b(b4), .alucontrol(c4), .result(r4));
int errs = 0;
initial begin
  alucontrol = 3'b101;
  a = 32'd3; b = 32'd5; #1 `CHECK("32-bit SLT: 3 < 5", result, 32'd1)
  a = 32'hFFFF_FFFF; b = 32'd2; #1 `CHECK("32-bit SLT: -1 < 2", result, 32'd1)
  a = 32'h7FFF_FFFF; b = 32'h8000_0000; #1 `CHECK("32-bit SLT: 7FFFFFFF < 80000000 (largest < most negative, overflows)", result, 32'd0)
  a = 32'h8000_0000; b = 32'd1; #1 `CHECK("32-bit SLT: 80000000 < 1 (overflows)", result, 32'd1)
  alucontrol = 3'b001; a = 32'd5; b = 32'd7; #1 `CHECK("32-bit subtract: 5 - 7", result, 32'hFFFF_FFFE)
  alucontrol = 3'b011; a = 32'hF0; b = 32'h0F; #1 `CHECK("32-bit OR: F0 | 0F", result, 32'hFF)
  for (int i = 0; i < 2048; i++) begin
    {c4, a4, b4} = i[10:0];
    case (c4)
      3'b000: e4 = a4 + b4;
      3'b001: e4 = a4 - b4;
      3'b010: e4 = a4 & b4;
      3'b011: e4 = a4 | b4;
      3'b101: e4 = {3'b000, $signed(a4) < $signed(b4)};
      default: e4 = 4'b0000;
    endcase
    #1 if (r4 !== e4) errs = errs + 1;
  end
  `CHECK_TRUE("#(4): every ALUControl on all 256 pairs", errs == 0, "the 4-bit ALU is wrong for some input")
  $finish;
end
~~~
~~~solution
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule
~~~
```

## Recap

- Compare by computing A − B and reading the flags. Unsigned less-than is `~C` (a borrow).
- Signed less-than is `N ^ V`, not N: when V = 1 the sign of the difference is flipped.
- Every other comparison follows from less-than and Z (slide 27's table).
- SLT (ALUControl `101`) puts the answer to A < B in Result as `0...01` or `0...00`, because programs can't read the flags.
- A correct SLT uses `sum[N-1] ^ V`. The naive `sum[N-1]` is wrong whenever the subtraction overflows.
