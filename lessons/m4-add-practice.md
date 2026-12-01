# Course practice: adders

Questions from the course's own material, plus new ones, on everything in this unit: the half and full adder, the ripple-carry chain, its delay, and the adder that also subtracts. Take your time and use the hints.

## From the lectures

The first two are from Lecture 7 (Oct 1), where the instructor added two 4-bit numbers column by column on the board, carries in red. The values are the ones he used: 5 + 6.

```text
column      3    2    1    0
a           0    1    0    1        (5)
b           0    1    1    0        (6)
```

```quiz
From Lecture 7 (Oct 1): add the two numbers above column by column. Type the carry out of each column as four bits, column 3 first.

= 0100
hint: Column 0 adds 1 + 0 + 0. Does it carry?
hint: Column 2 adds 1 + 1 + (the carry from column 1).

> Column 0: 1 + 0 = 1, no carry. Column 1: 0 + 1 + 0 = 1, no carry. Column 2: 1 + 1 + 0 = `10`, so S = 0 and the carry out is 1. Column 3: 0 + 0 + 1 = 1, no carry. Carry outs, column 3 first: `0100`.
```

```quiz
From Lecture 7 (Oct 1): now read the sum bits from the same addition, column 3 first. Type the 4-bit sum.

= 1011
hint: The sum bits are 1, 1, 0 and 1, from column 0 up. Write them from column 3 down.

> The sum bits are column 0 = 1, column 1 = 1, column 2 = 0, column 3 = 1, so the sum is `1011`, which is 11. And 5 + 6 = 11.
```

```quiz
From Lecture 7 (Oct 1): a student asked, "Would the first adder have been a half adder?" (the right-most column, where nothing comes in from the right). What is the answer?

- [ ] Always: nothing sits to the right of column 0, so there can be no carry-in. :: Many circuits do feed a carry-in to column 0. Subtraction does, with its "+ 1".
- [ ] Never: a half adder cannot produce a carry, so it can't be the first column. :: A half adder produces a carry with its AND gate. It lacks only an input for a carry coming in.
- [x] Yes without a carry-in. With one, it needs a full adder.
- [ ] Yes, but only in adders that are narrower than 8 bits. :: The width does not matter. A column needs a full adder exactly when it has three bits to add.

> A half adder has two inputs, so it suits a column that adds only A and B. If the adder has a carry-in, column 0 adds three bits, and a full adder is needed. Most adders keep the carry-in because "there are times when it's handy to put it in there", as the instructor said (see [One adder that also subtracts](#/m4-add-3)).
```

The Lecture 7 SystemVerilog adder (slide 4) is `assign {cout, sum} = a + b + cin;` with 4-bit `a`, `b` and `sum`, and 1-bit `cin` and `cout`. The instructor spent time on how Verilog hides the widths.

```quiz
From Lecture 7 (Oct 1): in `assign {cout, sum} = a + b + cin;`, what happens to the 1-bit `cin` before the additions?

- [x] It is padded with zeros to 5 bits, so `cin = 1` adds 1.
- [ ] It is copied into every bit, so `cin = 1` adds `11111`. :: Padding puts zeros on the left. A 1 stays `00001`, never `11111`.
- [ ] It is dropped, because it is only 1 bit and the sum is 4 bits. :: If it were dropped, the carry-in would do nothing. The instructor said the one-bit value is extended.
- [ ] It is padded to 4 bits, and the carry out is worked out separately. :: Everything is added at 5 bits, the width of `{cout, sum}`. The carry out is just the top bit of the result.

> Verilog sizes the whole expression to the widest part, the 5-bit left side `{cout, sum}`. So `a`, `b` and `cin` are all padded with zeros to 5 bits and added. The low four bits go to `sum` and the top bit goes to `cout`.
```

```quiz
From Lecture 7 (Oct 1): with a = `1001`, b = `0111` and cin = 1, type the 5-bit value of `{cout, sum}`.

= 10001
hint: In decimal that is 9 + 7 + 1.
hint: 17 is 16 + 1.

> 9 + 7 + 1 = 17 = `10001`. So `cout` = 1 and `sum` = `0001`.
```

## Based on Lab 4

Lab 4 builds a small calculator: two 4-bit registers that are loaded only when their enable is on, a synchronous active-low reset, and an adder that always shows the sum of the two. The practice below is only that core idea, in a different circuit: a scoreboard for a game between two teams. Each team's score sits in a register that loads only when told, and a 5-bit total is always their sum. A reset gives each team a handicap. Enable and reset work as in [Enable and reset](#/m3-reg-3): reset is tested first, then the enable.

```code
title: A two-team scoreboard
lang: sv
hint: Press Check. The starter loads `pts` into both registers at every edge, and has no reset.
hint: Inside one `always_ff`, test `~rst_n` first. In the `else` part, use two separate `if`s, one per team.
hint: `if (~rst_n) begin home <= 4'd3; away <= 4'd5; end else begin if (load_home) home <= pts; if (load_away) away <= pts; end`
Write `scoreboard`. `home` and `away` are 4-bit registers. With `rst_n = 0` at an edge, `home` becomes 3 and `away` becomes 5. Otherwise `home` loads `pts` when `load_home` is 1, and `away` loads `pts` when `load_away` is 1. Both can load at the same edge. `total` is always `home + away`, 5 bits wide, so it never overflows.

~~~starter
module scoreboard(input logic clk, rst_n, load_home, load_away,
                  input logic [3:0] pts,
                  output logic [3:0] home, away,
                  output logic [4:0] total);
  always_ff @(posedge clk) begin
    home <= pts;
    away <= pts;
  end
  assign total = home + away;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic rst_n, load_home, load_away;
logic [3:0] pts, home, away;
logic [4:0] total;
scoreboard dut(.clk(clk), .rst_n(rst_n), .load_home(load_home), .load_away(load_away),
               .pts(pts), .home(home), .away(away), .total(total));
initial begin
  rst_n = 0; load_home = 0; load_away = 0; pts = 4'd0;
  @(posedge clk); #1
  `CHECK("cycle 1 (reset): home", home, 4'd3)
  `CHECK("cycle 1 (reset): away", away, 4'd5)
  `CHECK("cycle 1 (reset): total", total, 5'd8)
  rst_n = 1; load_home = 1; load_away = 0; pts = 4'd9;
  @(posedge clk); #1
  `CHECK("cycle 2 (load_home=1, pts=9): home", home, 4'd9)
  `CHECK("cycle 2 (load_home=1, pts=9): away holds", away, 4'd5)
  `CHECK("cycle 2 (load_home=1, pts=9): total", total, 5'd14)
  load_home = 0; load_away = 1; pts = 4'd12;
  @(posedge clk); #1
  `CHECK("cycle 3 (load_away=1, pts=12): home holds", home, 4'd9)
  `CHECK("cycle 3 (load_away=1, pts=12): away", away, 4'd12)
  `CHECK("cycle 3 (load_away=1, pts=12): total needs 5 bits", total, 5'd21)
  load_home = 0; load_away = 0; pts = 4'd1;
  @(posedge clk); #1
  `CHECK("cycle 4 (no load, pts=1): home holds", home, 4'd9)
  `CHECK("cycle 4 (no load, pts=1): away holds", away, 4'd12)
  load_home = 1; load_away = 1; pts = 4'd15;
  @(posedge clk); #1
  `CHECK("cycle 5 (both load, pts=15): home", home, 4'd15)
  `CHECK("cycle 5 (both load, pts=15): away", away, 4'd15)
  `CHECK("cycle 5 (both load, pts=15): total", total, 5'd30)
  rst_n = 0; load_home = 1; load_away = 1; pts = 4'd7;
  @(posedge clk); #1
  `CHECK("cycle 6 (reset and both loads): reset wins, home", home, 4'd3)
  `CHECK("cycle 6 (reset and both loads): reset wins, away", away, 4'd5)
  $finish;
end
~~~
~~~solution
module scoreboard(input logic clk, rst_n, load_home, load_away,
                  input logic [3:0] pts,
                  output logic [3:0] home, away,
                  output logic [4:0] total);
  always_ff @(posedge clk) begin
    if (~rst_n) begin
      home <= 4'd3;
      away <= 4'd5;
    end else begin
      if (load_home) home <= pts;
      if (load_away) away <= pts;
    end
  end
  assign total = home + away;
endmodule
~~~
```

## New practice

```quiz
A 4-bit ripple-carry adder is built from four full adders. Which input-to-output path is its critical path?

- [ ] From `a[3]` to `sum[3]`, the top column. :: That path goes through one full adder only. It is the shortest way to an output.
- [ ] From `a[0]` to `sum[0]`, the bottom column. :: That path also goes through one full adder. The sum bit of column 0 is ready early.
- [x] From `a[0]` or `cin`, through every carry, to `cout`.
- [ ] From `cout` back to `cin`, along the carry wire. :: Carries move one way only, from low columns to high columns. `cout` is an output, not a starting point.

> The longest chain of waiting starts where a carry can first be made, at column 0 (or `cin`), runs through all four carries, and ends at `cout` (or `sum[3]`). It crosses four full adders. Every other path crosses fewer.
```

```quiz
A 6-bit ripple-carry adder is built from full adders that each take 350 ps. How long is its critical path, in picoseconds? Type just the number.

= 2100
hint: `t_ripple = N · t_FA`.
hint: 6 · 350 = ?

> 6 · 350 ps = 2100 ps = 2.1 ns. One full-adder delay for every column the carry passes through.
```

Module 1 detected signed overflow from the sign bits ([Signed overflow](#/m1-sign-4)). With the carry wires of a ripple adder in view, there is another way to see it. Overflow happens when the carry *into* the top column differs from the carry *out of* it. Look at three 4-bit additions:

```text
 0111 + 0001 = 1000   carry into col 3 = 1, carry out = 0   -> differ -> overflow (7 + 1 = 8 does not fit)
 1000 + 1000 = 0000   carry into col 3 = 0, carry out = 1   -> differ -> overflow (-8 + -8 = -16 does not fit)
 0011 + 0011 = 0110   carry into col 3 = 0, carry out = 0   -> same   -> no overflow
```

In the 5-bit carry vector of [Full adders and the ripple-carry adder](#/m4-add-1), the carry into column 3 is `c[3]` and the carry out of it is `c[4]`.

```quiz
For `1111 + 0001` (that is −1 + 1 as signed 4-bit numbers), type `c[4]` and `c[3]` and then `v`, where `v = c[4] ^ c[3]`, as three bits.

= 110
hint: 1111 + 0001 carries in every column.
hint: With carries in every column, `c[3]` and `c[4]` are both 1.

> Every column carries: 1 + 1 = `10` in column 0, and the carry keeps going, so `c[3]` = 1 and `c[4]` = 1. Then `v` = 1 ^ 1 = 0: no overflow, since −1 + 1 = 0 fits. The carry out is 1 here, so it is not the overflow flag.
```

```code
title: Overflow from the carries
lang: sv
hint: Press Check. The starter uses the carry out `c[4]` as the overflow, which is wrong for 1111 + 0001.
hint: Overflow is "the carry into the top column differs from the carry out of it".
hint: `assign v = c[4] ^ c[3];`
Finish `ripple4v`, a 4-bit ripple-carry adder (the chain is already written) that also outputs `v`, signed overflow, computed from the carries.

~~~starter
module fulladder(input logic a, b, cin, output logic s, cout);
  assign s = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule

module ripple4v(input logic [3:0] a, b,
                output logic [3:0] sum, output logic cout, v);
  logic [4:0] c;
  assign c[0] = 1'b0;
  fulladder f0(a[0], b[0], c[0], sum[0], c[1]);
  fulladder f1(a[1], b[1], c[1], sum[1], c[2]);
  fulladder f2(a[2], b[2], c[2], sum[2], c[3]);
  fulladder f3(a[3], b[3], c[3], sum[3], c[4]);
  assign cout = c[4];
  assign v = c[4];
endmodule
~~~
~~~check
logic [3:0] a, b, sum;
logic cout, v, v_ref;
ripple4v dut(.a(a), .b(b), .sum(sum), .cout(cout), .v(v));
int errs = 0;
initial begin
  a = 4'b0111; b = 4'b0001; #1 `CHECK("7 + 1: v", v, 1'b1)
  a = 4'b1000; b = 4'b1000; #1 `CHECK("-8 + -8: v", v, 1'b1)
  a = 4'b1111; b = 4'b0001; #1 `CHECK("-1 + 1: v", v, 1'b0)
                                `CHECK("-1 + 1: cout", cout, 1'b1)
  a = 4'b0011; b = 4'b0011; #1 `CHECK("3 + 3: v", v, 1'b0)
  a = 4'b1001; b = 4'b1010; #1 `CHECK("-7 + -6: v", v, 1'b1)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    v_ref = ~(a[3] ^ b[3]) & (sum[3] ^ a[3]);
    if (v !== v_ref || {cout, sum} !== a + b) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs: v matches the sign-bit rule", errs == 0, "v or the sum is wrong for some pair")
  $finish;
end
~~~
~~~solution
module fulladder(input logic a, b, cin, output logic s, cout);
  assign s = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule

module ripple4v(input logic [3:0] a, b,
                output logic [3:0] sum, output logic cout, v);
  logic [4:0] c;
  assign c[0] = 1'b0;
  fulladder f0(a[0], b[0], c[0], sum[0], c[1]);
  fulladder f1(a[1], b[1], c[1], sum[1], c[2]);
  fulladder f2(a[2], b[2], c[2], sum[2], c[3]);
  fulladder f3(a[3], b[3], c[3], sum[3], c[4]);
  assign cout = c[4];
  assign v = c[4] ^ c[3];
endmodule
~~~
```
