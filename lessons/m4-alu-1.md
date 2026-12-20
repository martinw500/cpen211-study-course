# Comparators

```video
ZbZ33tj-ncg | DDCA Ch5 - Part 6: Subtractors & Comparators · Sarah Harris · 5 min
```

By the end of this lesson you can build an equality comparator from XNOR gates, build a less-than comparator from a subtractor, and say exactly which inputs make that less-than comparator give the wrong answer.

## Step 1: Equal means every column matches

A **comparator** takes two numbers and outputs one bit that answers a question about them: are they equal? Is A less than B? Start with equal.

Two 4-bit numbers are equal when every column matches: `a[0]` matches `b[0]`, `a[1]` matches `b[1]`, and so on. Checking one column is one gate: XNOR is 1 when its two inputs are equal ([NAND, NOR, XOR and XNOR](#/m1-gate-3)). So put one XNOR on each column, then AND the four results. A single mismatch makes its XNOR output 0, and that 0 pulls the AND down.

```figure
circuit
One XNOR per column, then one AND. Here a3 is a[3], m3 is m[3], and so on.
in a3 b3 a2=1 b2=1 a1 b1 a0=1 b0
m3 = XNOR a3 b3
m2 = XNOR a2 b2
m1 = XNOR a1 b1
m0 = XNOR a0 b0
eq = AND m3 m2 m1 m0
out eq
```

In Lecture 10 (Oct 13) the instructor built exactly this: "all the bits have to match ... and if they all match the AND gate says they're equal."

New operator: `a ~^ b` is a bitwise XNOR, one XNOR gate per bit. Module 1 wrote the same thing as `~(a ^ b)`. The AND of all four bits is the reduction `&` from [Operators on whole buses](#/m2-gates-4).

Worked example, `a = 1011`, `b = 1001`:

```text
a        1 0 1 1
b        1 0 0 1
a ~^ b   1 1 0 1     column 1 differs, so its XNOR gives 0
&(...)   0           one 0 is enough: not equal
```

```code
title: An equality comparator
lang: sv
hint: Press Check. With `a = 0000` and `b = 1111` the starter says "equal". `a ^ b` is 1 where the bits *differ*.
hint: You want a 1 in each column where the bits match. That is XNOR, `~^`.
hint: `assign eq = &(a ~^ b);`
Write `eq4`: `eq` is 1 when `a` and `b` are equal. Use one XNOR per column and a reduction AND. Don't use `==`.

~~~starter
module eq4(input logic [3:0] a, b, output logic eq);
  assign eq = &(a ^ b);
endmodule
~~~
~~~check
logic [3:0] a, b;
logic eq;
eq4 dut(.a(a), .b(b), .eq(eq));
int errs = 0;
initial begin
  a = 4'b1011; b = 4'b1011; #1 `CHECK("a=1011 b=1011", eq, 1'b1)
  a = 4'b1011; b = 4'b1001; #1 `CHECK("a=1011 b=1001", eq, 1'b0)
  a = 4'b0000; b = 4'b1111; #1 `CHECK("a=0000 b=1111", eq, 1'b0)
  a = 4'b0000; b = 4'b0000; #1 `CHECK("a=0000 b=0000", eq, 1'b1)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if (eq !== (a == b)) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "eq is wrong for some pair")
  $finish;
end
~~~
~~~solution
module eq4(input logic [3:0] a, b, output logic eq);
  assign eq = &(a ~^ b);
endmodule
~~~
```

When you write `a == b`, the synthesis tool builds this same circuit: one XNOR per bit and an AND.

```quiz
`a = 0110` and `b = 0011`. Type the 4 bits of `a ~^ b`.

= 1010
hint: Go column by column. Write 1 where the two bits are the same, 0 where they differ.
hint: Columns 3 and 1 match (0 and 0, 1 and 1). Columns 2 and 0 differ.

> Column 3: 0 and 0 match, 1. Column 2: 1 and 0 differ, 0. Column 1: 1 and 1 match, 1. Column 0: 0 and 1 differ, 0. So `a ~^ b = 1010`. Two zeros, so the AND gives `eq = 0`.
```

## Step 2: Less than: subtract and look at the sign

"Is A less than B?" is the same question as "is A − B negative?" In two's complement a negative number has its top bit set to 1 ([Two's complement: the top bit is negative](#/m1-sign-2)). So a less-than comparator is a subtractor plus one wire: the top bit (most significant bit, **MSB**) of the difference. This is the textbook's signed comparator (DDCA Figure 5.12). The subtractor is the one from [One adder that also subtracts](#/m4-add-3), `a + ~b + 1`. In SystemVerilog, `a - b` builds that same circuit.

Three traces, all read as signed numbers:

```text
 3 < 5 ?   0011 - 0101 = 0011 + 1010 + 1 =   1110   MSB 1 -> yes   (3 - 5 = -2)
 5 < 3 ?   0101 - 0011 = 0101 + 1100 + 1 = 1 0010   MSB 0 -> no    (5 - 3 =  2)
-4 < -1 ?  1100 - 1111 = 1100 + 0000 + 1 =   1101   MSB 1 -> yes   (-4 - -1 = -3)
```

(In the middle line the carry out falls off; only four bits are kept.)

The order matters. In Lecture 10 the instructor warned: "we do want to be careful ... that we don't do B minus A". If you compute `b - a` and read its sign, you are asking "is B less than A?"

```code
title: Less than from a subtractor
lang: sv
hint: Press Check. The starter subtracts in the wrong order, so it answers "is b < a?".
hint: The difference must be `a - b`. Then `lt` is its top bit.
hint: `assign d = a - b;` and `assign lt = d[3];`
Write `ltsub`: `lt` is 1 when `a < b`, both read as 4-bit signed numbers. Compute the difference `d` and take its sign bit. The check only uses pairs whose difference fits in 4 bits (Step 3 shows why).

~~~starter
module ltsub(input logic [3:0] a, b, output logic [3:0] d, output logic lt);
  assign d = b - a;
  assign lt = d[3];
endmodule
~~~
~~~check
logic [3:0] a, b, d;
logic lt;
ltsub dut(.a(a), .b(b), .d(d), .lt(lt));
initial begin
  a = 4'b0011; b = 4'b0101; #1 `CHECK("3 < 5: lt", lt, 1'b1) `CHECK("3 - 5: d", d, 4'b1110)
  a = 4'b0101; b = 4'b0011; #1 `CHECK("5 < 3: lt", lt, 1'b0)
  a = 4'b1100; b = 4'b1111; #1 `CHECK("-4 < -1: lt", lt, 1'b1)
  a = 4'b1111; b = 4'b0010; #1 `CHECK("-1 < 2: lt", lt, 1'b1)
  a = 4'b0010; b = 4'b0010; #1 `CHECK("2 < 2: lt", lt, 1'b0)
  $finish;
end
~~~
~~~solution
module ltsub(input logic [3:0] a, b, output logic [3:0] d, output logic lt);
  assign d = a - b;
  assign lt = d[3];
endmodule
~~~
```

```quiz
The comparator gets `a = 1110` (−2) and `b = 0001` (1). Type the 4 bits of the difference `d = a − b` that it computes.

= 1101
hint: `a − b` is `a + ~b + 1`. Here `~b` is `1110`.
hint: 1110 + 1110 + 1 = 1 1101. Keep four bits.

> 1110 + 1110 + 1 = 11101, and four bits keep `1101`, which is −3. Its MSB is 1, so `lt = 1`: −2 < 1 is true. The comparator got this one right.
```

## Step 3: Beware of overflow

The slide for this comparator carries a warning: "Beware of overflow". Try 7 < −8. The answer should be no.

```text
 7 < -8 ?   0111 - 1000 = 0111 + 0111 + 1 = 1111   MSB 1 -> "yes"   WRONG
```

The true difference is 7 − (−8) = 15. Four bits hold only −8 to 7, so 15 does not fit. That is signed overflow ([Signed overflow](#/m1-sign-4)): the answer comes out with the wrong sign. 15 is positive, but the bits `1111` look negative (−1). The comparator reads only the sign, so its answer is flipped.

When can `a − b` overflow? If `a` and `b` have the same sign, both sit in the same half of the range (0 to 7, or −8 to −1), so they are at most 7 apart. The difference is between −7 and 7, and it always fits. Only when they have different signs can the difference land too far out, as with 7 and −8.

**From DDCA Exercise 5.9.** "Consider the signed comparator of Figure 5.12.
(a) Give an example of two 4-bit signed numbers A and B for which a 4-bit signed comparator correctly computes A < B.
(b) Give an example of two 4-bit signed numbers A and B for which a 4-bit signed comparator incorrectly computes A < B.
(c) In general, when does the N-bit signed comparator operate incorrectly?"

Figure 5.12 is the circuit from Step 2. The traces in Step 2 already answer (a). Now answer (b) in code.

```code
title: From DDCA Exercise 5.9(b): fool the comparator
lang: sv
hint: Press Check. The starter's pair, 3 and 5, is an example for part (a): the comparator gets it right.
hint: You need a pair whose true difference does not fit in −8 to 7. Give `a` and `b` different signs, far apart.
hint: For example −3 and 6: −3 − 6 = −9. `assign a = 4'b1101; assign b = 4'b0110;`
Write `fool`: set the constants `a` and `b` (4-bit signed numbers) to a pair for which the comparator of Step 2 gives the **wrong** answer. The check builds that comparator and compares its answer with the true one.

~~~starter
module fool(output logic [3:0] a, b);
  assign a = 4'b0011;
  assign b = 4'b0101;
endmodule
~~~
~~~check
logic [3:0] a, b, d;
logic naive, truth;
fool dut(.a(a), .b(b));
assign d = a - b;
assign naive = d[3];
assign truth = $signed(a) < $signed(b);
initial begin
  #1 `CHECK_TRUE("a and b are set", ^{a, b} !== 1'bx, "give a and b 4-bit constants")
  `CHECK_TRUE("the comparator is wrong for this pair", naive !== truth, "for this pair the MSB of a - b is the right answer, so it is an example for part (a), not (b)")
  $finish;
end
~~~
~~~solution
module fool(output logic [3:0] a, b);
  assign a = 4'b1101;
  assign b = 4'b0110;
endmodule
~~~
```

```quiz
From DDCA Exercise 5.9(c): in general, when does the N-bit signed comparator give the wrong answer?

- [ ] Whenever B is negative, because subtracting a negative number adds to A. :: −1 < −2 has B negative: 1111 − 1110 = 0001, MSB 0, "no", which is right.
- [x] When A − B overflows, which needs A and B of different signs.
- [ ] Whenever A − B is negative, since the sign bit is then 1. :: A negative difference that fits is read correctly. That is the normal "yes" case.
- [ ] Whenever A or B is the most negative number, 1000. :: −8 < −1 works: 1000 − 1111 = 1001, MSB 1, "yes". Only overflow breaks it.

> The comparator reads the sign of the N-bit difference. That sign is right unless the true difference is outside the N-bit range, which is signed overflow. Overflow needs A and B of different signs, like 7 and −8 or −3 and 6. Then the sign comes out flipped, and so does the answer.
```

## Step 4: Unsigned numbers need a different answer

The same bits can mean two different numbers. `1000` is −8 read as signed, but 8 read as unsigned. So "is A < B?" can have two different answers for the same bits:

```text
a = 0001, b = 1111
  signed:    1 < -1 ?  no
  unsigned:  1 < 15 ?  yes
  sign bit of a - b:  0001 + 0000 + 1 = 0010, MSB 0 -> "no"
```

The sign-bit comparator says "no". That is right for signed numbers and wrong for unsigned ones. A comparator has to know how to read its inputs.

In SystemVerilog, `<` on plain `logic` buses compares them as **unsigned** numbers. That is the `<` you used in [Logic levels and the forbidden zone](#/m1-volt-1), where buses held millivolts, which are never negative. The hardware for unsigned less-than is already known too: [One adder that also subtracts](#/m4-add-3) showed that the carry out of `a − b` is 0 exactly when `a < b` as unsigned numbers. [Comparing with flags, and SLT](#/m4-alu-4) fixes the signed comparator in the same spirit, using the ALU's flags.

```code
title: Unsigned less than
lang: sv
hint: Press Check. The starter uses the sign bit, which reads `1111` as −1 instead of 15.
hint: `<` on plain `logic` buses already compares as unsigned.
hint: `assign lt = (a < b);`
Write `ltu4`: `lt` is 1 when `a < b`, both read as **unsigned** 4-bit numbers (0 to 15).

~~~starter
module ltu4(input logic [3:0] a, b, output logic lt);
  logic [3:0] d;
  assign d = a - b;
  assign lt = d[3];
endmodule
~~~
~~~check
logic [3:0] a, b;
logic lt;
ltu4 dut(.a(a), .b(b), .lt(lt));
int errs = 0;
initial begin
  a = 4'd1; b = 4'd15; #1 `CHECK("1 < 15", lt, 1'b1)
  a = 4'd9; b = 4'd3;  #1 `CHECK("9 < 3", lt, 1'b0)
  a = 4'd2; b = 4'd5;  #1 `CHECK("2 < 5", lt, 1'b1)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if (lt !== (a < b)) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "lt is wrong for some pair")
  $finish;
end
~~~
~~~solution
module ltu4(input logic [3:0] a, b, output logic lt);
  assign lt = (a < b);
endmodule
~~~
```

```quiz
`a = 1001` and `b = 0011`. Type two bits: first "a < b" read as unsigned, then "a < b" read as signed.

= 01
hint: Unsigned, `1001` is 9 and `0011` is 3.
hint: Signed, `1001` is −8 + 1 = −7.

> Unsigned: 9 < 3 is false, 0. Signed: −7 < 3 is true, 1. So `01`. Same bits, opposite answers, which is why a computer needs a signed and an unsigned comparison.
```

## Step 5: Put it together

Build one comparator with all three answers. The signed one is the plain sign-bit version from Step 2, overflow bug included, so you can watch the bug happen.

```code
title: A comparator with three outputs
lang: sv
hint: Three separate `assign` lines: one for each output. Make the difference `d` first.
hint: `eq` from Step 1, `lt_naive` is the sign bit of `a - b` from Step 2, and `ltu` from Step 4.
hint: `assign d = a - b; assign eq = &(a ~^ b); assign lt_naive = d[3]; assign ltu = (a < b);`
Write `cmp4`: `eq` is 1 when `a == b` (XNOR and AND, no `==`); `lt_naive` is the MSB of `a − b`; `ltu` is unsigned less-than. On the overflow pair 7 and −8, the check expects the naive circuit's **wrong** answer.

~~~starter
module cmp4(input logic [3:0] a, b, output logic eq, lt_naive, ltu);
  logic [3:0] d;
  assign d = a - b;
  assign eq = 1'b0;
  assign lt_naive = 1'b0;
  assign ltu = 1'b0;
endmodule
~~~
~~~check
logic [3:0] a, b;
logic [3:0] dref;
logic eq, lt_naive, ltu;
cmp4 dut(.a(a), .b(b), .eq(eq), .lt_naive(lt_naive), .ltu(ltu));
int errs = 0;
initial begin
  a = 4'b0101; b = 4'b0101; #1
  `CHECK("a=0101 b=0101: eq", eq, 1'b1) `CHECK("a=0101 b=0101: lt_naive", lt_naive, 1'b0) `CHECK("a=0101 b=0101: ltu", ltu, 1'b0)
  a = 4'b0011; b = 4'b0101; #1
  `CHECK("a=0011 b=0101 (3 vs 5): eq", eq, 1'b0) `CHECK("a=0011 b=0101: lt_naive", lt_naive, 1'b1) `CHECK("a=0011 b=0101: ltu", ltu, 1'b1)
  a = 4'b0001; b = 4'b1111; #1
  `CHECK("a=0001 b=1111 (1 vs -1, or 1 vs 15): lt_naive", lt_naive, 1'b0) `CHECK("a=0001 b=1111: ltu", ltu, 1'b1)
  a = 4'b0111; b = 4'b1000; #1
  `CHECK("a=0111 b=1000 (7 vs -8): lt_naive gives the wrong 1, as Step 3 showed", lt_naive, 1'b1)
  `CHECK("a=0111 b=1000 (7 vs 8 unsigned): ltu", ltu, 1'b1)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; dref = a - b; #1
    if (eq !== (a == b) || ltu !== (a < b) || lt_naive !== dref[3]) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs", errs == 0, "some output is wrong for some pair")
  $finish;
end
~~~
~~~solution
module cmp4(input logic [3:0] a, b, output logic eq, lt_naive, ltu);
  logic [3:0] d;
  assign d = a - b;
  assign eq = &(a ~^ b);
  assign lt_naive = d[3];
  assign ltu = (a < b);
endmodule
~~~
```

```quiz
A classmate computes equality from the difference instead: `assign eq = (d == 4'b0000);` with `d = a − b`. Does that work for every pair?

- [ ] No. Overflow can make `d` come out as `0000` for two different numbers. :: Overflow wraps by exactly 16. Two different 4-bit numbers differ by 1 to 15, so their difference is never `0000`.
- [x] Yes. The 4-bit difference is `0000` only when `a` equals `b`.
- [ ] No. It works for unsigned numbers but not for negative ones. :: Equal bits are equal under either reading. `a − b` gives `0000` exactly when the bits match.
- [ ] Yes, but only if the subtractor's carry out is also checked. :: The carry out is not needed. The 4 bits of `d` alone are `0000` exactly when `a == b`.

> Two different 4-bit patterns differ by somewhere between 1 and 15, and no such difference wraps to `0000`. So `d == 0` means equal. This is the idea behind the ALU's Z (zero) flag in [The flags N, Z, C and V](#/m4-alu-3): subtract, and "the result is zero" means "equal".
```

## Recap

- Equality: one XNOR per column (`a ~^ b`) and an AND of all of them (`&`). `a == b` builds the same thing.
- Signed less-than: compute `a − b` and read its sign bit. Subtract in the right order.
- That comparator is wrong exactly when `a − b` overflows (different signs, difference out of range): the sign comes out flipped.
- Unsigned less-than is a different question. `<` on plain buses compares unsigned, and in hardware the carry out of `a − b` answers it.
