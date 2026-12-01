# The flags N, Z, C and V

```video
raYujfWEUXQ | Ripple Adder/Subtractor with Flags (Carry/Borrow, Overflow, Negative, Zero) · Osama El-Ghonimy · 12 min
```

By the end of this lesson you can add the four status flags N, Z, C and V to the ALU, and predict all four for an add, subtract, AND or OR.

## Step 1: N and Z: questions about the result

Besides Result, the ALU can answer four yes/no questions about what just happened. In Lecture 10 (Oct 13): "Is the result negative? Is the result zero? Did the carry out get generated, or was there an overflow? Those are the four questions." Each answer is a 1-bit output called a **flag**, and the four are packed into one 4-bit output, `flags = {N, Z, C, V}`.

The first two only look at Result:

- **N** (negative): Result is negative as a two's complement number. A negative number has its top bit set, so N is just a wire from Result[3].
- **Z** (zero): every bit of Result is 0. That is a NOR of all the bits, which is the reduction `~|result` from [Operators on whole buses](#/m2-gates-4). The instructor: "So the zero is really just a NOR."

Worked example, two AND operations:

```text
A = 1100, B = 1010:  Result = 1000   N = 1 (top bit)   Z = 0 (not all zeros)
A = 0101, B = 1010:  Result = 0000   N = 0             Z = 1
```

N and Z are worked out the same way whatever the operation. They don't care how Result was made.

```code
title: N and Z for an AND
lang: sv
hint: Press Check. With `y = 1000` the starter says zero. `~&y` is NAND: it is 1 unless every bit is 1.
hint: Z must be 1 only when every bit is 0. That is NOR, the reduction `~|`.
hint: `assign z = ~|y;`
Write `andflags`: `y` is `a & b`, `n` is the N flag of `y`, and `z` is its Z flag. The starter has `y` and `n` right.

~~~starter
module andflags(input logic [3:0] a, b, output logic [3:0] y, output logic n, z);
  assign y = a & b;
  assign n = y[3];
  assign z = ~&y;
endmodule
~~~
~~~check
logic [3:0] a, b, y;
logic n, z;
andflags dut(.a(a), .b(b), .y(y), .n(n), .z(z));
initial begin
  a = 4'b1100; b = 4'b1010; #1 `CHECK("a=1100 b=1010 (y=1000): n", n, 1'b1) `CHECK("a=1100 b=1010 (y=1000): z", z, 1'b0)
  a = 4'b0101; b = 4'b1010; #1 `CHECK("a=0101 b=1010 (y=0000): n", n, 1'b0) `CHECK("a=0101 b=1010 (y=0000): z", z, 1'b1)
  a = 4'b0111; b = 4'b0011; #1 `CHECK("a=0111 b=0011 (y=0011): n", n, 1'b0) `CHECK("a=0111 b=0011 (y=0011): z", z, 1'b0)
  a = 4'b1111; b = 4'b1111; #1 `CHECK("a=1111 b=1111 (y=1111): z", z, 1'b0)
  $finish;
end
~~~
~~~solution
module andflags(input logic [3:0] a, b, output logic [3:0] y, output logic n, z);
  assign y = a & b;
  assign n = y[3];
  assign z = ~|y;
endmodule
~~~
```

```quiz
The ALU does an OR with A = 1000 and B = 0001. Type N and then Z, as two bits.

= 10
hint: First work out Result = A | B.
hint: 1000 | 0001 = 1001. Look at its top bit, and at whether all bits are 0.

> Result = 1001. Its top bit is 1, so N = 1. It is not all zeros, so Z = 0. Answer `10`. (Read as signed, 1001 is −7: N says "negative".)
```

## Step 2: C: the adder's carry out, but only for add and subtract

**C** (carry) is the adder's carry out. One more condition: the ALU must be adding or subtracting. The instructor: "We're only going to make the carry out valid if we're doing add or subtract. ... Otherwise we're going to force the carry bit to zero."

Why force it? From [The ALU: one box, four operations](#/m4-alu-2): the adder keeps adding during AND and OR, so its carry out has a value, but it has nothing to do with Result. In the ALUControl table, add (00) and subtract (01) are exactly the codes with bit 1 = 0. So:

```systemverilog
assign c = cout & ~alucontrol[1];
```

Worked example, AND with A = 1100, B = 1010: ALUControl = 10, so the adder gets B and Cin = 0 and computes 1100 + 1010 = 1 0110. Its carry out is 1, but bit 1 of ALUControl is 1, so C = 0.

For a subtraction, C keeps the meaning from [One adder that also subtracts](#/m4-add-3): C = 1 means no borrow, so A ≥ B as unsigned numbers.

```quiz
Why does the ALU force C to 0 for AND and OR, instead of passing the adder's carry out?

- [ ] AND and OR switch the adder off, so its carry out would be `x`. :: Nothing switches off. The adder adds A and B during AND and OR too.
- [x] During AND and OR, the adder's carry out is unrelated to Result.
- [ ] A carry is impossible during AND and OR, so 0 is just its real value. :: It is possible: during an AND, 1100 + 1010 still carries out of the adder.
- [ ] C = 1 for AND would mean Result was too big to fit in 4 bits. :: An AND result always fits. That is why C should say nothing for it.

> The adder runs all the time, so during AND and OR its carry out is a leftover from an addition nobody asked for. Passing it on would make C report something unrelated to Result. Gating it with `~alucontrol[1]` keeps C at 0 unless the ALU really added or subtracted.
```

```code
title: The carry flag
lang: sv
hint: Press Check. During an AND whose adder carries, the starter reports C = 1.
hint: C is valid only when ALUControl[1] is 0 (add or subtract).
hint: `assign c = cout & ~alucontrol[1];`
Write the `c` output of `cflag`. The adder-subtractor is wired as in the ALU; `cout` is its carry out.

~~~starter
module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  assign {cout, y} = a + bx + sub;
endmodule

module cflag(input logic [3:0] a, b, input logic [1:0] alucontrol, output logic c);
  logic [3:0] sum;
  logic cout;
  addsub4 as4(a, b, alucontrol[0], sum, cout);
  assign c = cout;
endmodule
~~~
~~~check
logic [3:0] a, b;
logic [1:0] alucontrol;
logic c;
cflag dut(.a(a), .b(b), .alucontrol(alucontrol), .c(c));
initial begin
  a = 4'b1100; b = 4'b1010; alucontrol = 2'b00; #1 `CHECK("1100 + 1010 (add carries): c", c, 1'b1)
  a = 4'b1100; b = 4'b1010; alucontrol = 2'b10; #1 `CHECK("1100 AND 1010 (adder carries, but AND): c", c, 1'b0)
  a = 4'b1111; b = 4'b0001; alucontrol = 2'b11; #1 `CHECK("1111 OR 0001 (adder carries, but OR): c", c, 1'b0)
  a = 4'b0101; b = 4'b0011; alucontrol = 2'b01; #1 `CHECK("0101 - 0011 (no borrow): c", c, 1'b1)
  a = 4'b0011; b = 4'b0101; alucontrol = 2'b01; #1 `CHECK("0011 - 0101 (borrow): c", c, 1'b0)
  a = 4'b0011; b = 4'b0100; alucontrol = 2'b00; #1 `CHECK("0011 + 0100 (no carry): c", c, 1'b0)
  $finish;
end
~~~
~~~solution
module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  assign {cout, y} = a + bx + sub;
endmodule

module cflag(input logic [3:0] a, b, input logic [1:0] alucontrol, output logic c);
  logic [3:0] sum;
  logic cout;
  addsub4 as4(a, b, alucontrol[0], sum, cout);
  assign c = cout & ~alucontrol[1];
endmodule
~~~
```

## Step 3: V for a subtraction looks at ~B

**V** (overflow) is signed overflow. [Signed overflow](#/m1-sign-4) gave the rule for an addition: the two inputs have the same sign, and the sum has the other sign.

The catch: in a subtraction the adder does not add A and B. It adds A and **~B** (plus 1). So the rule has to look at what the adder really gets. Inverting B flips its sign bit too, so "A and ~B have the same sign" means "A and B have **different** signs".

Worked example 1: 7 − (−8). The true answer, 15, doesn't fit in −8 to 7.

```text
A = 0111, B = 1000, ~B = 0111
adder: 0111 + 0111 + 1 = 1111
A and ~B both start with 0: same sign. Sum starts with 1: other sign.  -> V = 1   (right)
The addition rule on A and B: 0 and 1 differ, "can't overflow"         -> V = 0   (wrong)
```

Worked example 2: 3 − 5 = −2, which fits.

```text
A = 0011, B = 0101, ~B = 1010
adder: 0011 + 1010 + 1 = 1110
A starts with 0, ~B with 1: different signs, can't overflow            -> V = 0   (right)
The addition rule on A and B: both 0, sum 1                             -> V = 1   (wrong, a false alarm)
```

So for a subtraction: V = (A and B have different signs) AND (Sum's sign differs from A's).

In the ALU, one formula covers both add and subtract (slide 25). V is 1 when all three hold:

1. the ALU is adding or subtracting: `~alucontrol[1]`;
2. A and Sum have opposite signs: `a[3] ^ sum[3]`;
3. overflow is possible: A and B have the same sign for an add, different signs for a subtract: `~(a[3] ^ b[3] ^ alucontrol[0])`.

Part 3 works because `a[3] ^ b[3]` is 1 when the signs differ, and XOR with `alucontrol[0]` flips that test when subtracting. It is the same as comparing `a[3]` with the sign of what the adder really gets, `b[3] ^ alucontrol[0]`.

```code
title: Overflow of a subtraction
lang: sv
hint: Press Check. The starter is the addition rule from Module 1. It misses 7 − (−8) and raises a false alarm on 3 − 5.
hint: The adder sees ~B. "A and ~B have the same sign" is "A and B have different signs": drop the `~` in front of the first XOR.
hint: `assign v = (a[3] ^ b[3]) & (d[3] ^ a[3]);`
Write `v` for `vsub`, a 4-bit subtractor: `v` is 1 when `a − b` overflows as signed numbers. Use the sign bits of `a`, `b` and `d`.

~~~starter
module vsub(input logic [3:0] a, b, output logic [3:0] d, output logic v);
  assign d = a - b;
  assign v = ~(a[3] ^ b[3]) & (d[3] ^ a[3]);
endmodule
~~~
~~~check
logic [3:0] a, b, d;
logic v;
int diff, errs = 0;
vsub dut(.a(a), .b(b), .d(d), .v(v));
initial begin
  a = 4'b0111; b = 4'b1000; #1 `CHECK("0111 - 1000 (7 - -8 = 15)", v, 1'b1)
  a = 4'b0011; b = 4'b0101; #1 `CHECK("0011 - 0101 (3 - 5 = -2)", v, 1'b0)
  a = 4'b1000; b = 4'b0001; #1 `CHECK("1000 - 0001 (-8 - 1 = -9)", v, 1'b1)
  a = 4'b0101; b = 4'b0011; #1 `CHECK("0101 - 0011 (5 - 3 = 2)", v, 1'b0)
  a = 4'b1101; b = 4'b0010; #1 `CHECK("1101 - 0010 (-3 - 2 = -5)", v, 1'b0)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    diff = $signed(a) - $signed(b);
    if (v !== (diff > 7 || diff < -8)) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "v is wrong for some pair")
  $finish;
end
~~~
~~~solution
module vsub(input logic [3:0] a, b, output logic [3:0] d, output logic v);
  assign d = a - b;
  assign v = (a[3] ^ b[3]) & (d[3] ^ a[3]);
endmodule
~~~
```

```quiz
The ALU subtracts A = 1010 (−6) minus B = 0011 (3). Type five bits: the 4 bits of Sum, then V.

= 01111
hint: The adder computes 1010 + ~0011 + 1, and ~0011 = 1100.
hint: 1010 + 1100 + 1 = 1 0111. Now: do A and B have different signs? Does Sum's sign differ from A's?

> 1010 + 1100 + 1 = 10111, so Sum = `0111`. A and B have different signs (1 and 0), so a subtraction can overflow. Sum starts with 0 while A starts with 1, so it did: V = 1. Indeed −6 − 3 = −9, below −8, and `0111` reads as +7.
```

## Step 4: All four flags after a subtraction

As Step 2 recalled, after a subtraction C = 1 means no borrow (A ≥ B unsigned) and C = 0 means A < B. Put that next to the other three and read all four for one subtraction. Two worked examples, flags written as `NZCV`:

```text
0101 - 0011:  0101 + 1100 + 1 = 1 0010   Result 0010   N=0 Z=0 C=1 V=0   NZCV = 0010
0111 - 1000:  0111 + 0111 + 1 = 0 1111   Result 1111   N=1 Z=0 C=0 V=1   NZCV = 1001
```

In the second line, C and V answer different questions about the same bits. C = 0: read as unsigned, 7 − 8 needed a borrow. V = 1: read as signed, 7 − (−8) = 15 doesn't fit. And N = 1 although the true signed answer is positive, because of that overflow.

```quiz
The ALU subtracts 1000 − 0001. Type the flags as NZCV, four bits.

= 0011
hint: 1000 + 1110 + 1 = ? Keep the carry out: it is C.
hint: The sum is 1 0111. A and B have different signs, and Sum's sign differs from A's.

> 1000 + 1110 + 1 = 10111. Result = 0111, so N = 0 and Z = 0. The carry out is 1, so C = 1: as unsigned, 8 ≥ 1, no borrow. A and B have different signs and Sum (0) differs from A (1), so V = 1: as signed, −8 − 1 = −9 doesn't fit. NZCV = `0011`.
```

```code
title: Flags of a subtractor
lang: sv
hint: Press Check. Two lines are wrong: C is inverted, and V uses the addition rule.
hint: C is the carry out itself (1 = no borrow). V needs A and B with *different* signs.
hint: `assign flags = {d[3], ~|d, cout, (a[3] ^ b[3]) & (d[3] ^ a[3])};`
Write `subflags`: `d` is `a − b` and `flags` is `{N, Z, C, V}` for that subtraction. The subtractor is written for you with the carry-in trick, so `cout` is its carry out. `nb` is its own 4-bit signal on purpose: written inline as `a + ~b + 1'b1`, `~b` would be widened to 5 bits before it is inverted, and `cout` would come out wrong ([The ALU: one box, four operations](#/m4-alu-2), Step 5).

~~~starter
module subflags(input logic [3:0] a, b, output logic [3:0] d, output logic [3:0] flags);
  logic [3:0] nb;
  logic cout;
  assign nb = ~b;
  assign {cout, d} = a + nb + 1'b1;
  assign flags = {d[3], ~|d, ~cout, ~(a[3] ^ b[3]) & (d[3] ^ a[3])};
endmodule
~~~
~~~check
logic [3:0] a, b, d, flags;
logic [3:0] e;
int diff, errs = 0;
subflags dut(.a(a), .b(b), .d(d), .flags(flags));
initial begin
  a = 4'b0101; b = 4'b0011; #1 `CHECK("0101 - 0011: NZCV", flags, 4'b0010)
  a = 4'b0111; b = 4'b1000; #1 `CHECK("0111 - 1000: NZCV", flags, 4'b1001)
  a = 4'b0011; b = 4'b0101; #1 `CHECK("0011 - 0101: NZCV", flags, 4'b1000)
  a = 4'b0110; b = 4'b0110; #1 `CHECK("0110 - 0110: NZCV", flags, 4'b0110)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    diff = $signed(a) - $signed(b);
    e[3] = d[3]; e[2] = (a == b); e[1] = (a >= b); e[0] = (diff > 7 || diff < -8);
    if (d !== a - b || flags !== e) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "d or a flag is wrong for some pair")
  $finish;
end
~~~
~~~solution
module subflags(input logic [3:0] a, b, output logic [3:0] d, output logic [3:0] flags);
  logic [3:0] nb;
  logic cout;
  assign nb = ~b;
  assign {cout, d} = a + nb + 1'b1;
  assign flags = {d[3], ~|d, cout, (a[3] ^ b[3]) & (d[3] ^ a[3])};
endmodule
~~~
```

## Step 5: Put it together: the ALU with flags

Combine everything: the `alu4` of [The ALU: one box, four operations](#/m4-alu-2) plus `flags = {N, Z, C, V}`. This is DDCA Figure 5.17.

- N and Z read Result.
- C is the carry out, gated by `~alucontrol[1]`.
- V is the three-part AND from Step 3, which handles add and subtract in one line.

```code
title: A 4-bit ALU with flags
lang: sv
hint: Press Check. The starter's flags are all 0. Build them one at a time; the named rows say which flag is wrong.
hint: N = `result[3]`, Z = `~|result`, C = `cout & ~alucontrol[1]`.
hint: V = `~alucontrol[1] & (a[3] ^ sum[3]) & ~(a[3] ^ b[3] ^ alucontrol[0])`, then `assign flags = {n, z, c, v};`
Write `alu4f`: the four operations of `alu4` and the output `flags` = `{N, Z, C, V}`. The adder and the output mux are done.

~~~starter
module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  assign {cout, y} = a + bx + sub;
endmodule

module alu4f(input logic [3:0] a, b, input logic [1:0] alucontrol,
             output logic [3:0] result, output logic [3:0] flags);
  logic [3:0] sum;
  logic cout, n, z, c, v;
  addsub4 as4(a, b, alucontrol[0], sum, cout);
  always_comb
    case (alucontrol)
      2'b00:   result = sum;
      2'b01:   result = sum;
      2'b10:   result = a & b;
      default: result = a | b;
    endcase
  assign flags = 4'b0000;
endmodule
~~~
~~~check
logic [3:0] a, b, result, flags, er, ef;
logic [1:0] alucontrol;
int sres, errs = 0;
alu4f dut(.a(a), .b(b), .alucontrol(alucontrol), .result(result), .flags(flags));
initial begin
  a = 4'b0111; b = 4'b0001; alucontrol = 2'b00; #1 `CHECK("0111 + 0001 (7 + 1, overflow): NZCV", flags, 4'b1001)
  a = 4'b1111; b = 4'b0001; alucontrol = 2'b00; #1 `CHECK("1111 + 0001 (carry, zero): NZCV", flags, 4'b0110)
  a = 4'b0111; b = 4'b1000; alucontrol = 2'b01; #1 `CHECK("0111 - 1000 (7 - -8): NZCV", flags, 4'b1001)
  a = 4'b0011; b = 4'b0101; alucontrol = 2'b01; #1 `CHECK("0011 - 0101 (3 - 5): NZCV", flags, 4'b1000)
  a = 4'b0101; b = 4'b0011; alucontrol = 2'b01; #1 `CHECK("0101 - 0011 (5 - 3): NZCV", flags, 4'b0010)
  a = 4'b1100; b = 4'b1010; alucontrol = 2'b10; #1 `CHECK("1100 AND 1010: NZCV (C and V stay 0)", flags, 4'b1000)
  a = 4'b0110; b = 4'b0101; alucontrol = 2'b11; #1 `CHECK("0110 OR 0101: NZCV (V stays 0)", flags, 4'b0000)
  for (int i = 0; i < 1024; i++) begin
    {alucontrol, a, b} = i[9:0];
    case (alucontrol)
      2'b00: begin er = a + b; sres = $signed(a) + $signed(b); ef[1] = ({1'b0, a} + {1'b0, b}) > 15; end
      2'b01: begin er = a - b; sres = $signed(a) - $signed(b); ef[1] = (a >= b); end
      2'b10: begin er = a & b; sres = 0; ef[1] = 0; end
      default: begin er = a | b; sres = 0; ef[1] = 0; end
    endcase
    ef[3] = er[3]; ef[2] = (er == 0); ef[0] = (sres > 7 || sres < -8);
    #1 if (result !== er || flags !== ef) errs = errs + 1;
  end
  `CHECK_TRUE("all 4 operations on all 256 pairs", errs == 0, "result or a flag is wrong for some input")
  $finish;
end
~~~
~~~solution
module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  assign {cout, y} = a + bx + sub;
endmodule

module alu4f(input logic [3:0] a, b, input logic [1:0] alucontrol,
             output logic [3:0] result, output logic [3:0] flags);
  logic [3:0] sum;
  logic cout, n, z, c, v;
  addsub4 as4(a, b, alucontrol[0], sum, cout);
  always_comb
    case (alucontrol)
      2'b00:   result = sum;
      2'b01:   result = sum;
      2'b10:   result = a & b;
      default: result = a | b;
    endcase
  assign n = result[3];
  assign z = ~|result;
  assign c = cout & ~alucontrol[1];
  assign v = ~alucontrol[1] & (a[3] ^ sum[3]) & ~(a[3] ^ b[3] ^ alucontrol[0]);
  assign flags = {n, z, c, v};
endmodule
~~~
```

## Recap

- `flags = {N, Z, C, V}`. N is Result's top bit; Z is the NOR of all Result bits, `~|result`.
- C is the adder's carry out, but only when adding or subtracting (`~alucontrol[1]`). After a subtraction, C = 1 means no borrow.
- V is signed overflow. For a subtraction the adder sees ~B, so overflow needs A and B with *different* signs. The ALU's one-line V covers both cases with `~(a[3] ^ b[3] ^ alucontrol[0])`.
- C and V are both forced to 0 for AND and OR, even though the adder is still running.
