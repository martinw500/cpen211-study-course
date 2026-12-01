# How long does an addition take?

```video
6Z1WikEWxH0 | Carry Lookahead Adder (Part 1) | CLA Generator · Neso Academy · 6 min
```

By the end of this lesson you can find how long a ripple-carry adder takes, explain why it gets slow for wide numbers, and describe two ways to speed it up: carry-select and carry-lookahead.

The video covers carry-lookahead, which Step 4 previews. Your lectures name it but do not cover it, so watch it for the idea only.

## Step 1: The carry has to ripple

In [Full adders and the ripple-carry adder](#/m4-add-1) the carry travelled from column 0 up to the top. Now ask how long that takes.

All the inputs `a` and `b` are ready at the same moment. Column 0 has everything it needs at once, so its sum and carry come out after one full-adder delay. Column 1 also has its `a` and `b` right away, but it cannot finish until column 0's carry arrives. Then column 2 waits for column 1, and so on. In Lecture 7 the instructor drew it for 32 bits: at column 30, A and B "have been sitting here a long time", and the carry has only just arrived.

The longest chain of waiting from an input to an output is the **critical path**, as in [Contamination delay and the critical path](#/m2-block-4). For a ripple-carry adder it runs along the carries, from column 0 all the way to the top.

You can see it in the simulator. Here is a full adder with a delay on its outputs, written as in [Gates take time: propagation delay](#/m1-time-1). Each full adder takes 3 time units. The 4-bit adder is built from four of them, as in the last lesson.

```text
change a[0] at time T:
  column 0 settles at T + 3     (carry c1 changes)
  column 1 settles at T + 6     (carry c2 changes)
  column 2 settles at T + 9     (carry c3 changes)
  column 3 settles at T + 12    (cout changes)
```

```code
title: A full adder with a delay
lang: sv
hint: Press Check. Without a delay, the whole chain changes at once, so `cout` is already 1 at T+11.
hint: A delay goes right after `assign`: `assign #3 y = ...;`. Both outputs need it.
hint: `assign #3 s = a ^ b ^ cin;` and `assign #3 cout = (a & b) | (a & cin) | (b & cin);`
Give `fa_slow` a delay of 3 time units on both `s` and `cout`. The 4-bit adder `ripple4` built from it is already written. The check changes `a[0]` and looks at the adder while the carry ripples upward.

~~~starter
module fa_slow(input logic a, b, cin, output logic s, cout);
  assign s = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule

module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  logic [4:0] c;
  assign c[0] = cin;
  fa_slow f0(a[0], b[0], c[0], sum[0], c[1]);
  fa_slow f1(a[1], b[1], c[1], sum[1], c[2]);
  fa_slow f2(a[2], b[2], c[2], sum[2], c[3]);
  fa_slow f3(a[3], b[3], c[3], sum[3], c[4]);
  assign cout = c[4];
endmodule
~~~
~~~check
logic [3:0] a, b, sum;
logic cin, cout;
ripple4 dut(.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));
initial begin
  a = 4'b0000; b = 4'b1111; cin = 0;
  #100;
  `CHECK("settled before the change: sum", sum, 4'b1111)
  `CHECK("settled before the change: cout", cout, 1'b0)
  a = 4'b0001;          // T = 100: 1111 + 0001 = 10000
  #1  `CHECK("T+1: sum[0] has not changed yet", sum[0], 1'b1)
  #3  `CHECK("T+4: sum[0] changed after column 0 (3 units)", sum[0], 1'b0)
  #4  `CHECK("T+8: sum[2] has not changed yet", sum[2], 1'b1)
  #2  `CHECK("T+10: sum[2] changed after column 2 (9 units)", sum[2], 1'b0)
  #1  `CHECK("T+11: cout has not changed yet", cout, 1'b0)
  #2  `CHECK("T+13: cout changed after column 3 (12 units)", cout, 1'b1)
  `CHECK("T+13: sum", sum, 4'b0000)
  $finish;
end
~~~
~~~solution
module fa_slow(input logic a, b, cin, output logic s, cout);
  assign #3 s = a ^ b ^ cin;
  assign #3 cout = (a & b) | (a & cin) | (b & cin);
endmodule

module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  logic [4:0] c;
  assign c[0] = cin;
  fa_slow f0(a[0], b[0], c[0], sum[0], c[1]);
  fa_slow f1(a[1], b[1], c[1], sum[1], c[2]);
  fa_slow f2(a[2], b[2], c[2], sum[2], c[3]);
  fa_slow f3(a[3], b[3], c[3], sum[3], c[4]);
  assign cout = c[4];
endmodule
~~~
```

```quiz
In a 4-bit ripple-carry adder, which input change takes the longest to reach `cout`?

- [ ] A change on `a[3]`, because it is the most significant bit. :: A change on `a[3]` goes through one full adder and is done. Being the top bit means a short path to `cout`, not a long one.
- [ ] They all take the same time, because every input is ready at once. :: Inputs arriving together does not mean outputs finish together. Column 3 waits for a carry that column 0 started.
- [x] A change on `a[0]`, `b[0]` or `cin`.
- [ ] A change on `a[1]`, because it is the middle of the adder. :: It passes through three full adders, columns 1 to 3. That is long, but one fewer than the path from column 0.

> The carry out of the top column can depend on column 0, so a change there must pass through all four full adders. A change at `a[3]` passes through just one. The critical path always starts at the bottom of the carry chain.
```

## Step 2: How slow is slow?

Every column adds one full-adder delay to the path, so for N columns:

```text
t_ripple = N · t_FA
```

`t_FA` is the delay of one full adder. The slides use `t_FA` = 300 ps (a picosecond, ps, is a trillionth of a second). For a 32-bit adder:

```text
t_ripple = 32 · 300 ps = 9600 ps = 9.6 ns
```

Doubling the number of columns doubles the time. At 64 columns the carry has twice as far to travel. Check it in the simulator. Put two `ripple4` blocks side by side to make 8 bits, with the carry out of the low block feeding the high block, as in the last lesson. A carry now passes through 8 full adders, so with our 3-unit full adder the carry out should change 24 units after the input, instead of 12.

```code
title: Twice as wide, twice as slow
lang: sv
hint: Press Check. The high block's carry-in is tied to 0, so the carry from the low block never reaches the top.
hint: Declare a wire `mid`. The low block's `cout` drives it, and the high block's `cin` reads it.
hint: `ripple4 lo(a[3:0], b[3:0], cin, sum[3:0], mid);` and `ripple4 hi(a[7:4], b[7:4], mid, sum[7:4], cout);`
Write `add8_slow` from two `ripple4` blocks (already written, built from the 3-unit full adder). Then Check shows how long the carry takes to get through.

~~~starter
module fa_slow(input logic a, b, cin, output logic s, cout);
  assign #3 s = a ^ b ^ cin;
  assign #3 cout = (a & b) | (a & cin) | (b & cin);
endmodule

module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  logic [4:0] c;
  assign c[0] = cin;
  fa_slow f0(a[0], b[0], c[0], sum[0], c[1]);
  fa_slow f1(a[1], b[1], c[1], sum[1], c[2]);
  fa_slow f2(a[2], b[2], c[2], sum[2], c[3]);
  fa_slow f3(a[3], b[3], c[3], sum[3], c[4]);
  assign cout = c[4];
endmodule

module add8_slow(input logic [7:0] a, b, input logic cin,
                 output logic [7:0] sum, output logic cout);
  logic mid;
  ripple4 lo(a[3:0], b[3:0], cin, sum[3:0], mid);
  ripple4 hi(a[7:4], b[7:4], 1'b0, sum[7:4], cout);
endmodule
~~~
~~~check
logic [7:0] a, b, sum;
logic cin, cout;
add8_slow dut(.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));
initial begin
  a = 8'h00; b = 8'hFF; cin = 0;
  #100;
  `CHECK("settled before the change: sum", sum, 8'hFF)
  `CHECK("settled before the change: cout", cout, 1'b0)
  a = 8'h01;            // T = 100: FF + 01 = 100
  #23 `CHECK("T+23: cout has not changed yet (8 columns need 24)", cout, 1'b0)
  `CHECK("T+23: sum[7] has not changed yet", sum[7], 1'b1)
  #2  `CHECK("T+25: cout changed after 8 columns (24 units)", cout, 1'b1)
  `CHECK("T+25: sum", sum, 8'h00)
  $finish;
end
~~~
~~~solution
module fa_slow(input logic a, b, cin, output logic s, cout);
  assign #3 s = a ^ b ^ cin;
  assign #3 cout = (a & b) | (a & cin) | (b & cin);
endmodule

module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  logic [4:0] c;
  assign c[0] = cin;
  fa_slow f0(a[0], b[0], c[0], sum[0], c[1]);
  fa_slow f1(a[1], b[1], c[1], sum[1], c[2]);
  fa_slow f2(a[2], b[2], c[2], sum[2], c[3]);
  fa_slow f3(a[3], b[3], c[3], sum[3], c[4]);
  assign cout = c[4];
endmodule

module add8_slow(input logic [7:0] a, b, input logic cin,
                 output logic [7:0] sum, output logic cout);
  logic mid;
  ripple4 lo(a[3:0], b[3:0], cin, sum[3:0], mid);
  ripple4 hi(a[7:4], b[7:4], mid, sum[7:4], cout);
endmodule
~~~
```

```quiz
A ripple-carry adder is built from full adders with t_FA = 250 ps. How long does a 64-bit addition take, in picoseconds? Type just the number.

= 16000
hint: The formula is `t_ripple = N · t_FA`.
hint: 64 · 250 = ?

> 64 · 250 ps = 16000 ps = 16 ns. Compare 32 bits with 300 ps: 9.6 ns. The time grows in step with N, so doubling the width doubles the time.
```

```quiz
A designer widens an adder from 32 to 64 bits and keeps the same full adder. Why does the addition take about twice as long?

- [ ] The clock has to run twice as fast to carry the extra bits. :: The adder is combinational and has no clock inside. The delay comes from the chain of gates.
- [ ] Each full adder gets slower when it has more neighbours. :: A full adder's own delay does not depend on how many others are in the chain.
- [x] The carry crosses twice as many full adders.
- [ ] A 64-bit result needs twice as many output wires, which are each slow. :: Wires are not the bottleneck here. The sum bits are not computed one after another through wires. The carry is.

> The worst-case path is the carry chain: one full-adder delay per column. With 64 columns instead of 32, the chain is twice as long.
```

## Step 3: Carry-select: do the work twice, then choose

Can we do better with the same gates? Lecture 7 gave a hint. In an 8-bit adder, the low half is quick: 4 full-adder delays. The upper half is the one that waits, because its carry-in is not known until the low half is done. But there are only two possible values for that carry-in: 0 and 1.

So build the upper half **twice**: one copy that assumes carry-in 0 and one that assumes carry-in 1. Both start at once, in parallel with the low half. When the low half's carry finally arrives, it drives a multiplexer ([Multiplexers](#/m2-block-1)) that picks the correct copy. This is a **carry-select** adder.

```text
 a[7:4] b[7:4] --> [ ripple4, cin = 0 ] -- sum0, cout0 --\
                                                         [MUX]--> sum[7:4], cout
 a[7:4] b[7:4] --> [ ripple4, cin = 1 ] -- sum1, cout1 --/    ^
                                                              | select = carry out of the low half
 a[3:0] b[3:0] --> [ ripple4, cin ] ---- sum[3:0] ----------> |
```

The price is area: three 4-bit adders and a multiplexer instead of two 4-bit adders. We pay hardware to save time.

```code
title: An 8-bit carry-select adder
lang: sv
hint: Press Check. The starter uses only the copy that assumes a carry-in of 0, so any addition whose low half carries is wrong.
hint: Instantiate the upper `ripple4` twice, with `cin` tied to `1'b0` and to `1'b1`. The select of the mux is `mid`, the low half's carry out.
hint: `assign sum[7:4] = mid ? s1 : s0;` and `assign cout = mid ? co1 : co0;`
Write `csel8`. The low half takes the outside `cin`. The two upper copies have carry-ins 0 and 1, and `mid` (the low half's carry out) picks which result to use. `ripple4` is already written.

~~~starter
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module csel8(input logic [7:0] a, b, input logic cin,
             output logic [7:0] sum, output logic cout);
  logic mid, co0, co1;
  logic [3:0] s0, s1;
  ripple4 lo(a[3:0], b[3:0], cin, sum[3:0], mid);
  ripple4 hi0(a[7:4], b[7:4], 1'b0, s0, co0);
  assign sum[7:4] = s0;
  assign cout = co0;
endmodule
~~~
~~~check
logic [7:0] a, b, sum;
logic cin, cout;
csel8 dut(.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));
int errs = 0;
initial begin
  a = 8'h0F; b = 8'h01; cin = 0; #1 `CHECK("0F + 01 (low half carries): sum", sum, 8'h10)
  a = 8'h21; b = 8'h12; cin = 0; #1 `CHECK("21 + 12 (low half does not carry): sum", sum, 8'h33)
  a = 8'hFF; b = 8'h00; cin = 1; #1 `CHECK("FF + 00 + cin=1: sum", sum, 8'h00)
                                   `CHECK("FF + 00 + cin=1: cout", cout, 1'b1)
  a = 8'hF0; b = 8'h10; cin = 0; #1 `CHECK("F0 + 10: sum", sum, 8'h00)
                                   `CHECK("F0 + 10: cout", cout, 1'b1)
  for (int i = 0; i < 600; i++) begin
    a = (i * 53 + 7) % 256; b = (i * 29 + 3) % 256; cin = i[1]; #1
    if ({cout, sum} !== a + b + cin) errs = errs + 1;
  end
  `CHECK_TRUE("600 mixed inputs match a + b + cin", errs == 0, "some input gives the wrong answer")
  $finish;
end
~~~
~~~solution
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module csel8(input logic [7:0] a, b, input logic cin,
             output logic [7:0] sum, output logic cout);
  logic mid, co0, co1;
  logic [3:0] s0, s1;
  ripple4 lo(a[3:0], b[3:0], cin, sum[3:0], mid);
  ripple4 hi0(a[7:4], b[7:4], 1'b0, s0, co0);
  ripple4 hi1(a[7:4], b[7:4], 1'b1, s1, co1);
  assign sum[7:4] = mid ? s1 : s0;
  assign cout = mid ? co1 : co0;
endmodule
~~~
```

```quiz
An 8-bit adder uses full adders with t_FA = 300 ps. A plain ripple-carry version takes 8 · 300 = 2400 ps. A carry-select version has two 4-bit ripple halves and a multiplexer that takes 100 ps. The low half and both upper copies start together. How long does the carry-select adder take, in picoseconds? Type just the number.

= 1300
hint: The low half's carry arrives after 4 full-adder delays.
hint: The upper copies finish at the same time (also 4 delays), then the mux needs its own delay.

> The low half finishes after 4 · 300 = 1200 ps, and its carry out drives the mux. The two upper copies, running in parallel, also finish at 1200 ps. The mux adds 100 ps, so everything is ready at 1300 ps, against 2400 ps for plain ripple. The carry rippled through 4 columns and then crossed a mux, instead of through 8 columns.
```

## Step 4: Preview: carry-lookahead (not in your lectures)

Another speed-up is **carry-lookahead**. Your lectures name it and then skip it ("Faster, but not covered"). It is here as a preview of why fast adders exist, so don't worry about the details.

The idea: instead of waiting for the carry to arrive, work out ahead of time what each column will do with it. Each column, from its own A and B, has two properties:

- **Generate** `G = A & B`: both bits are 1, so this column makes a carry out all by itself.
- **Propagate** `P = A | B`: at least one bit is 1, so if a carry comes in, it passes through to the carry out.

The carry out of a column is then `Cout = G | (P & Cin)`: this column makes one, or it passes one along. The slides use P = A | B (some books use XOR; the carry out comes out the same).

```text
 A B | G  P | what the column does
 0 0 | 0  0 | stops any carry
 0 1 | 0  1 | passes a carry through
 1 0 | 0  1 | passes a carry through
 1 1 | 1  1 | makes a carry (and also passes one)
```

```code
title: Generate and propagate for one column
lang: sv
hint: Press Check. The starter has the two signals swapped.
hint: Generate needs both bits to be 1, propagate needs at least one.
hint: `assign g = a & b;` and `assign p = a | b;`
Write `gp1`: for one column, `g` is 1 when both `a` and `b` are 1, and `p` is 1 when at least one of them is.

~~~starter
module gp1(input logic a, b, output logic g, p);
  assign g = a | b;
  assign p = a & b;
endmodule
~~~
~~~check
logic a, b, g, p;
gp1 dut(.a(a), .b(b), .g(g), .p(p));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0: g", g, 1'b0)
                   `CHECK("a=0 b=0: p", p, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1: g", g, 1'b0)
                   `CHECK("a=0 b=1: p", p, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0: g", g, 1'b0)
                   `CHECK("a=1 b=0: p", p, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1: g", g, 1'b1)
                   `CHECK("a=1 b=1: p", p, 1'b1)
  $finish;
end
~~~
~~~solution
module gp1(input logic a, b, output logic g, p);
  assign g = a & b;
  assign p = a | b;
endmodule
~~~
```

```code
title: Carry out from generate and propagate
lang: sv
hint: Press Check. The starter ignores `g`, so a column with a=1 and b=1 and no carry in loses its carry out.
hint: The column makes a carry (`g`) or passes one along (`p` and `cin`).
hint: `assign cout = g | (p & cin);`
Write `cout_gp`: the carry out of a column from its `g`, `p` and the carry in. The check compares it with the majority gate from [Full adders and the ripple-carry adder](#/m4-add-1), so both ways of writing the carry agree.

~~~starter
module cout_gp(input logic g, p, cin, output logic cout);
  assign cout = p & cin;
endmodule
~~~
~~~check
logic a, b, cin, g, p, cout;
assign g = a & b;
assign p = a | b;
cout_gp dut(.g(g), .p(p), .cin(cin), .cout(cout));
int errs = 0;
initial begin
  a = 1; b = 1; cin = 0; #1 `CHECK("a=1 b=1 cin=0 (generates): cout", cout, 1'b1)
  a = 0; b = 1; cin = 1; #1 `CHECK("a=0 b=1 cin=1 (propagates): cout", cout, 1'b1)
  a = 0; b = 1; cin = 0; #1 `CHECK("a=0 b=1 cin=0 (nothing to pass): cout", cout, 1'b0)
  a = 0; b = 0; cin = 1; #1 `CHECK("a=0 b=0 cin=1 (stops the carry): cout", cout, 1'b0)
  for (int i = 0; i < 8; i++) begin
    {a, b, cin} = i[2:0]; #1
    if (cout !== ((a & b) | (a & cin) | (b & cin))) errs = errs + 1;
  end
  `CHECK_TRUE("all 8 rows match the majority gate", errs == 0, "some row differs from the majority gate")
  $finish;
end
~~~
~~~solution
module cout_gp(input logic g, p, cin, output logic cout);
  assign cout = g | (p & cin);
endmodule
~~~
```

Why does this help? Because `G` and `P` of every column depend only on that column's A and B, so all of them are ready at the same time, with no waiting. A lookahead circuit then combines them in groups to get the carry into each column faster than rippling through every full adder. The slides compare three 32-bit adders, assuming a full adder takes 300 ps and a gate 100 ps:

```text
adder                          delay
ripple-carry                   9.6 ns
carry-lookahead (4-bit blocks) 3.3 ns
prefix adder                   1.2 ns
```

From the Chapter 5C slides (Lecture 11, Oct 15), slide 96, which sits after the "not covered" line. You only need the idea: faster adders cost more gates.

```quiz
A column has A = 1 and B = 0. What does it do with a carry?

- [ ] It generates a carry out by itself. :: Generating needs both bits to be 1. With B = 0, the column makes no carry on its own.
- [x] It propagates a carry in, but makes none itself.
- [ ] It generates and propagates. :: That happens only when both bits are 1, as in A = 1, B = 1.
- [ ] Neither, since only one of the two bits is 1. :: At least one 1 is enough to propagate: with Cin = 1, the sum is `10` and Cout = 1.

> G = A & B = 0, but P = A | B = 1. With no carry in, Cout = 0 + 1 · 0 = 0. With a carry in, Cout = 0 + 1 · 1 = 1. Check: 1 + 0 + 1 = `10`, so Cout is 1.
```

## Step 5: Put it together: an adder that reports its generate and propagate bits

Build a 4-bit adder that also outputs the four `g` and four `p` signals, one per column. A lookahead circuit would use them. Here you only produce them.

```quiz
For a = 0110 and b = 0011, type the four generate bits `g[3:0]`.

= 0010
hint: `g = a & b`, bit by bit.
hint: Only column 1 has a 1 in both numbers.

> 0110 & 0011 = 0010, so only column 1 generates a carry. The propagate bits `a | b` are 0111: columns 0, 1 and 2 would pass a carry through.
```

```code
title: A 4-bit adder with generate and propagate
lang: sv
hint: Press Check. The starter has the sum but the `g` and `p` outputs are tied to 0.
hint: `g` and `p` are bitwise operations on whole buses ([Operators on whole buses](#/m2-gates-4)).
hint: `assign g = a & b;` and `assign p = a | b;`
Write `add4gp`: `{cout, sum}` is `a + b + cin`, and the 4-bit buses `g` and `p` are the column generate and propagate signals.

~~~starter
module add4gp(input logic [3:0] a, b, input logic cin,
              output logic [3:0] sum, g, p, output logic cout);
  assign {cout, sum} = a + b + cin;
  assign g = 4'b0000;
  assign p = 4'b0000;
endmodule
~~~
~~~check
logic [3:0] a, b, sum, g, p;
logic cin, cout;
add4gp dut(.a(a), .b(b), .cin(cin), .sum(sum), .g(g), .p(p), .cout(cout));
initial begin
  a = 4'b0110; b = 4'b0011; cin = 0; #1
  `CHECK("0110 + 0011: sum", sum, 4'b1001)
  `CHECK("0110 + 0011: g", g, 4'b0010)
  `CHECK("0110 + 0011: p", p, 4'b0111)
  `CHECK("0110 + 0011: cout", cout, 1'b0)
  a = 4'b1111; b = 4'b0001; cin = 1; #1
  `CHECK("1111 + 0001 + cin=1: sum", sum, 4'b0001)
  `CHECK("1111 + 0001 + cin=1: cout", cout, 1'b1)
  `CHECK("1111 + 0001 + cin=1: g", g, 4'b0001)
  `CHECK("1111 + 0001 + cin=1: p", p, 4'b1111)
  $finish;
end
~~~
~~~solution
module add4gp(input logic [3:0] a, b, input logic cin,
              output logic [3:0] sum, g, p, output logic cout);
  assign {cout, sum} = a + b + cin;
  assign g = a & b;
  assign p = a | b;
endmodule
~~~
```

## Recap

- A ripple-carry adder's critical path is the carry chain: it starts at column 0 (or `cin`) and goes through every full adder, so `t_ripple = N · t_FA`. 32 columns at 300 ps is 9.6 ns, and doubling the width doubles the time.
- The inputs all arrive together, but the upper columns cannot finish until the carry reaches them.
- Carry-select (from Lecture 7) builds the upper half twice, with carry-in 0 and 1, and lets a mux pick when the low half's carry arrives. It trades area for time.
- Carry-lookahead (a preview, not covered in lectures) uses `G = A & B` and `P = A | B` per column, with `Cout = G | (P & Cin)`, to find carries without rippling.
- A faster adder always costs more gates.
