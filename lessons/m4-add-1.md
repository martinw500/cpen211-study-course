# Full adders and the ripple-carry adder

```video
wvJc9CZcvBc | Learn how computers add numbers and build a 4 bit adder circuit · Ben Eater · 14 min
```

By the end of this lesson you can build the circuit for one column of binary addition (a half adder, then a full adder) and chain columns into an N-bit adder that passes a carry from each column to the next.

## Step 1: One column of addition: the half adder

You have added binary numbers column by column, with a carry ([Adding binary numbers, and overflow](#/m1-num-5)). Now look at what one column does, as a circuit.

The right-most column has two bits, A and B, and nothing coming in from the right. It adds 0, 1 or 2 ones. The total 2 is written `10` in binary, so one output wire is not enough. We need two:

- **S**, the sum bit that stays in this column;
- **Cout**, the carry that goes to the next column.

| A | B | Cout | S |  |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 + 0 = 00 |
| 0 | 1 | 0 | 1 | 0 + 1 = 01 |
| 1 | 0 | 0 | 1 | 1 + 0 = 01 |
| 1 | 1 | 1 | 0 | 1 + 1 = 10 |

Read the two output columns as gates you know. S is 1 when exactly one input is 1, which is XOR. Cout is 1 only when both are 1, which is AND. This two-gate circuit is called a **half adder**. It is "half" because it has no input for a carry coming from the right.

Trace for A = 1, B = 1: the XOR gate sees two ones and gives 0, so S = 0. The AND gate gives 1, so Cout = 1. Together `Cout S` = `10`, which is 2.

```code
title: A half adder
lang: sv
hint: Press Check. The row a=1 b=1 fails, because OR gives 1 where the sum bit must be 0.
hint: The sum bit is 1 when exactly one input is 1. Which gate is that?
hint: `assign s = a ^ b;` and `assign cout = a & b;`
Write `halfadder`: `s` is the sum bit and `cout` is the carry out of adding the bits `a` and `b`.

~~~starter
module halfadder(input logic a, b, output logic s, cout);
  assign s = a | b;
  assign cout = a & b;
endmodule
~~~
~~~check
logic a, b, s, cout;
halfadder dut(.a(a), .b(b), .s(s), .cout(cout));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0: s", s, 1'b0)
                   `CHECK("a=0 b=0: cout", cout, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1: s", s, 1'b1)
                   `CHECK("a=0 b=1: cout", cout, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0: s", s, 1'b1)
                   `CHECK("a=1 b=0: cout", cout, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1: s", s, 1'b0)
                   `CHECK("a=1 b=1: cout", cout, 1'b1)
  $finish;
end
~~~
~~~solution
module halfadder(input logic a, b, output logic s, cout);
  assign s = a ^ b;
  assign cout = a & b;
endmodule
~~~
```

```quiz
Why does a half adder need two output wires, `s` and `cout`, and not one?

- [ ] One wire would work, but two wires make the circuit run faster. :: Speed is not the reason. With one wire, two different sums would look the same.
- [ ] `cout` is only a second copy of `s`, kept to check it. :: `cout` is not a check. It holds real information, the "1" in `10`.
- [x] 1 + 1 is `10`, two bits, and a wire holds one bit.
- [ ] XOR and AND are two gates, and each gate needs its own output. :: That puts the cause backwards. We use two gates because the answer needs two bits.

> Adding two bits gives 0, 1 or 2. The value 2 is written `10`, which does not fit on one wire. So the circuit has `s` for the low bit and `cout` for the high bit. XOR makes the low bit, and AND makes the high bit.
```

## Step 2: The full adder: a column with a carry coming in

Every column except the right-most one also receives a carry from the column on its right. Call it **Cin**. Now a column adds *three* bits: A, B and Cin. That is 0, 1, 2 or 3 ones, and 3 is `11`, so two output wires are still enough. A circuit with three inputs and the outputs S and Cout is a **full adder**.

| A | B | Cin | Cout | S |  |
|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | zero ones |
| 0 | 0 | 1 | 0 | 1 | one one |
| 0 | 1 | 0 | 0 | 1 |  |
| 1 | 0 | 0 | 0 | 1 |  |
| 0 | 1 | 1 | 1 | 0 | two ones: 10 |
| 1 | 0 | 1 | 1 | 0 |  |
| 1 | 1 | 0 | 1 | 0 |  |
| 1 | 1 | 1 | 1 | 1 | three ones: 11 |

You have met both columns already, in [Gates with three or more inputs](#/m1-gate-4). S is 1 when an odd number of inputs are 1, so S is the 3-input XOR. Cout is 1 when at least two inputs are 1, so Cout is the majority gate:

```systemverilog
assign s    = a ^ b ^ cin;
assign cout = (a & b) | (a & cin) | (b & cin);
```

Trace for A = 1, B = 0, Cin = 1: two ones, so the sum is `10`. XOR of 1, 0, 1 is 0, so S = 0. At least two inputs are 1, so Cout = 1.

You can also build a full adder from two half adders and an OR gate. The first half adder adds A and B. The second adds that result to Cin. Either half adder may produce a carry, so the two carries go through an OR. They can never both be 1: the first one carries only when A = B = 1, and then its sum bit is 0, so the second adder has nothing to carry. This is the `fulladder` that Lab 2's testbench checks in [Test vectors](#/m2-hier-4). Use instances as in [Building a module from modules](#/m2-hier-1).

```code
title: A full adder from two half adders
lang: sv
hint: Press Check. The starter ignores `cin` completely. The rows with `cin=1` fail.
hint: Instance 1 adds `a` and `b` into the wires `s1` and `c1`. Instance 2 adds `s1` and `cin`, and its sum is the output `s`.
hint: `halfadder h2(.a(s1), .b(cin), .s(s), .cout(c2));` and `assign cout = c1 | c2;`
Write `fulladder` using two `halfadder` instances and an OR gate. The `halfadder` module is already written for you.

~~~starter
module halfadder(input logic a, b, output logic s, cout);
  assign s = a ^ b;
  assign cout = a & b;
endmodule

module fulladder(input logic a, b, cin, output logic s, cout);
  logic s1, c1, c2;
  halfadder h1(.a(a), .b(b), .s(s1), .cout(c1));
  assign s = s1;
  assign cout = c1;
endmodule
~~~
~~~check
logic a, b, cin, s, cout;
fulladder dut(.a(a), .b(b), .cin(cin), .s(s), .cout(cout));
initial begin
  {a, b, cin} = 3'b000; #1 `CHECK("a=0 b=0 cin=0: s", s, 1'b0)
                           `CHECK("a=0 b=0 cin=0: cout", cout, 1'b0)
  {a, b, cin} = 3'b001; #1 `CHECK("a=0 b=0 cin=1: s", s, 1'b1)
                           `CHECK("a=0 b=0 cin=1: cout", cout, 1'b0)
  {a, b, cin} = 3'b010; #1 `CHECK("a=0 b=1 cin=0: s", s, 1'b1)
                           `CHECK("a=0 b=1 cin=0: cout", cout, 1'b0)
  {a, b, cin} = 3'b011; #1 `CHECK("a=0 b=1 cin=1: s", s, 1'b0)
                           `CHECK("a=0 b=1 cin=1: cout", cout, 1'b1)
  {a, b, cin} = 3'b100; #1 `CHECK("a=1 b=0 cin=0: s", s, 1'b1)
                           `CHECK("a=1 b=0 cin=0: cout", cout, 1'b0)
  {a, b, cin} = 3'b101; #1 `CHECK("a=1 b=0 cin=1: s", s, 1'b0)
                           `CHECK("a=1 b=0 cin=1: cout", cout, 1'b1)
  {a, b, cin} = 3'b110; #1 `CHECK("a=1 b=1 cin=0: s", s, 1'b0)
                           `CHECK("a=1 b=1 cin=0: cout", cout, 1'b1)
  {a, b, cin} = 3'b111; #1 `CHECK("a=1 b=1 cin=1: s", s, 1'b1)
                           `CHECK("a=1 b=1 cin=1: cout", cout, 1'b1)
  $finish;
end
~~~
~~~solution
module halfadder(input logic a, b, output logic s, cout);
  assign s = a ^ b;
  assign cout = a & b;
endmodule

module fulladder(input logic a, b, cin, output logic s, cout);
  logic s1, c1, c2;
  halfadder h1(.a(a), .b(b), .s(s1), .cout(c1));
  halfadder h2(.a(s1), .b(cin), .s(s), .cout(c2));
  assign cout = c1 | c2;
endmodule
~~~
```

```quiz
A classmate says: "S is the 3-input XOR, so Cout must be some kind of XOR too." For A = 1, B = 1, Cin = 0, what are S and Cout, and what is wrong with the idea?

- [ ] S = 0 and Cout = 0, because XOR of two ones is 0 for both outputs of the adder. :: The sum 1 + 1 + 0 is `10`, so the carry is 1. Cout is not 0.
- [x] S = 0 and Cout = 1: Cout is the majority gate, not parity.
- [ ] S = 1 and Cout = 1, because there are two ones and a zero. :: Add them: 1 + 1 + 0 = `10`. The low bit, S, is 0.
- [ ] S = 1 and Cout = 0, because XOR of 1, 1, 0 is 1. :: XOR of two ones is 0, because XOR is 1 only for an odd count of ones. 1 + 1 + 0 = `10`, so S = 0 and the carry is 1.

> 1 + 1 + 0 = `10`, so S = 0 and Cout = 1. The 3-input XOR answers "is the number of ones odd?", which is exactly the sum bit. The carry asks "are there two or more ones?", which is the majority gate. They are different questions, so they are different gates.
```

```quiz
Type `Cout S` as two bits for A = 1, B = 0, Cin = 1.

= 10
hint: Count the ones, then write the count in binary.
hint: Two ones is `10`.

> There are two ones, and 2 is `10`: Cout = 1 and S = 0.
```

## Step 3: Chain columns into an adder

For a multi-bit number, use one full adder per column. Wire the Cout of column 0 into the Cin of column 1, the Cout of column 1 into the Cin of column 2, and so on. The carry travels along the chain from the right to the left, which is why this is called a **ripple-carry adder**.

Column 0 gets a full adder too, even though nothing is to its right. Its Cin is simply tied to 0 for plain addition. [One adder that also subtracts](#/m4-add-3) puts that spare input to use.

Trace for `0011 + 0111` (3 + 7), one column at a time from the right:

| column | 3 | 2 | 1 | 0 |  |
|---|---|---|---|---|---|
| a | 0 | 0 | 1 | 1 |  |
| b | 0 | 1 | 1 | 1 |  |
| Cin | 1 | 1 | 1 | 0 | <- Cin of a column = Cout of the one on its right |
| ones | 1 | 2 | 3 | 2 |  |
| S | 1 | 0 | 1 | 0 |  |
| Cout | 0 | 1 | 1 | 1 |  |

Read the result from the S row: `1010`, which is 10. The carry out of column 3 is 0, so the answer fits in 4 bits.

```quiz
In the trace above, which wire carries the 1 that column 3 receives as its `Cin`?

- [ ] The `Cout` of column 3, looped back around. :: The carry goes left, never back. Column 3's own Cout is the final carry out.
- [ ] The `Cin` of column 0, which is 0 in plain addition. :: That wire stays 0 and feeds column 0 only.
- [x] The `Cout` of column 2.
- [ ] The `S` of column 2. :: S stays in its own column as an answer bit. Only Cout goes to the next column.

> Each column's Cin comes from the Cout of the column on its right. Column 3 gets column 2's Cout, which is 1 because column 2 added two ones.
```

```code
title: A 2-bit adder from two full adders
lang: sv
hint: Press Check. The upper column's `cin` is tied to 0, so no carry ever reaches it.
hint: Declare a wire `c1` between the two columns. Column 0's `cout` goes into it, and column 1's `cin` comes from it.
hint: `fulladder f0(a[0], b[0], 1'b0, s[0], c1);` and `fulladder f1(a[1], b[1], c1, s[1], cout);`
Write `add2`: the 2-bit adder made from two `fulladder` instances. `s` is the 2-bit sum and `cout` is the carry out of the top column. The `fulladder` is already written for you.

~~~starter
module fulladder(input logic a, b, cin, output logic s, cout);
  assign s = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule

module add2(input logic [1:0] a, b, output logic [1:0] s, output logic cout);
  logic c1;
  fulladder f0(a[0], b[0], 1'b0, s[0], c1);
  fulladder f1(a[1], b[1], 1'b0, s[1], cout);
endmodule
~~~
~~~check
logic [1:0] a, b, s;
logic cout;
add2 dut(.a(a), .b(b), .s(s), .cout(cout));
int errs = 0;
initial begin
  a = 2'd1; b = 2'd1; #1 `CHECK("a=1 b=1: s", s, 2'd2)
                         `CHECK("a=1 b=1: cout", cout, 1'b0)
  a = 2'd3; b = 2'd1; #1 `CHECK("a=3 b=1: s", s, 2'd0)
                         `CHECK("a=3 b=1: cout", cout, 1'b1)
  a = 2'd2; b = 2'd2; #1 `CHECK("a=2 b=2: s", s, 2'd0)
                         `CHECK("a=2 b=2: cout", cout, 1'b1)
  for (int i = 0; i < 16; i++) begin
    {a, b} = i[3:0]; #1
    if ({cout, s} !== a + b + 3'd0) errs = errs + 1;
  end
  `CHECK_TRUE("all 16 pairs match a + b", errs == 0, "some pair gives the wrong answer")
  $finish;
end
~~~
~~~solution
module fulladder(input logic a, b, cin, output logic s, cout);
  assign s = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule

module add2(input logic [1:0] a, b, output logic [1:0] s, output logic cout);
  logic c1;
  fulladder f0(a[0], b[0], 1'b0, s[0], c1);
  fulladder f1(a[1], b[1], c1, s[1], cout);
endmodule
~~~
```

## Step 4: Four columns, and the one-line version

With four columns, name the carries. A 5-bit vector `c` does it: `c[0]` is the carry into column 0 (the `cin` of the whole adder), `c[1]` is the wire from column 0 to column 1, and so on, with `c[4]` as the final carry out.

```figure
ripple
Four full adders. Each carry out is the next carry in. Click the bits.
```

The carry wires between the boxes, from right to left, are `c[1]`, `c[2]` and `c[3]`. `cin` is `c[0]`, and `cout` is `c[4]`.

```code
title: A 4-bit ripple-carry adder
lang: sv
hint: Press Check. Columns 2 and 3 have no carry coming in, so any carry stops at column 1.
hint: Each column's `cin` is `c[i]`, and its `cout` is `c[i+1]`.
hint: `fulladder f2(a[2], b[2], c[2], sum[2], c[3]);` and `fulladder f3(a[3], b[3], c[3], sum[3], c[4]);`
Finish `ripple4`. Columns 0 and 1 are done; wire columns 2 and 3 the same way. The `fulladder` is written for you.

~~~starter
module fulladder(input logic a, b, cin, output logic s, cout);
  assign s = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule

module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  logic [4:0] c;
  assign c[0] = cin;
  fulladder f0(a[0], b[0], c[0], sum[0], c[1]);
  fulladder f1(a[1], b[1], c[1], sum[1], c[2]);
  fulladder f2(a[2], b[2], 1'b0, sum[2], c[3]);
  fulladder f3(a[3], b[3], 1'b0, sum[3], c[4]);
  assign cout = c[4];
endmodule
~~~
~~~check
logic [3:0] a, b, sum;
logic cin, cout;
ripple4 dut(.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));
int errs = 0;
initial begin
  a = 4'd3;  b = 4'd7;  cin = 0; #1 `CHECK("3 + 7: sum", sum, 4'd10)
                                   `CHECK("3 + 7: cout", cout, 1'b0)
  a = 4'd7;  b = 4'd1;  cin = 0; #1 `CHECK("7 + 1 (carry crosses 3 columns): sum", sum, 4'd8)
  a = 4'd15; b = 4'd1;  cin = 0; #1 `CHECK("15 + 1: sum", sum, 4'd0)
                                   `CHECK("15 + 1: cout", cout, 1'b1)
  a = 4'd9;  b = 4'd6;  cin = 1; #1 `CHECK("9 + 6 + cin=1: sum", sum, 4'd0)
                                   `CHECK("9 + 6 + cin=1: cout", cout, 1'b1)
  for (int i = 0; i < 512; i++) begin
    {cin, a, b} = i[8:0]; #1
    if ({cout, sum} !== a + b + cin) errs = errs + 1;
  end
  `CHECK_TRUE("all 512 inputs match a + b + cin", errs == 0, "some input gives the wrong answer")
  $finish;
end
~~~
~~~solution
module fulladder(input logic a, b, cin, output logic s, cout);
  assign s = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule

module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  logic [4:0] c;
  assign c[0] = cin;
  fulladder f0(a[0], b[0], c[0], sum[0], c[1]);
  fulladder f1(a[1], b[1], c[1], sum[1], c[2]);
  fulladder f2(a[2], b[2], c[2], sum[2], c[3]);
  fulladder f3(a[3], b[3], c[3], sum[3], c[4]);
  assign cout = c[4];
endmodule
~~~
```

You don't have to draw the chain every time. SystemVerilog has the one-line version, which the course slides use (Lecture 7):

```systemverilog
assign {cout, sum} = a + b + cin;
```

[Adding binary numbers, and overflow](#/m1-num-5) showed `{cout, s} = a + b` and why the left side has 5 bits. The only new part is the third operand. The left side is 5 bits wide, so `a`, `b` and `cin` are all extended to 5 bits before adding. The 5-bit result is split into `cout` (the top bit) and `sum` (the lower four). The synthesis tool chooses the actual gates for you.

```code
title: Add with a carry in
lang: sv
hint: Press Check. The starter leaves out `cin`, so the rows with `cin=1` are one too small.
hint: Add `cin` as a third operand on the right side.
hint: `assign {cout, sum} = a + b + cin;`
Write `add4c` in one line: `{cout, sum}` is `a + b + cin`.

~~~starter
module add4c(input logic [3:0] a, b, input logic cin,
             output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b;
endmodule
~~~
~~~check
logic [3:0] a, b, sum;
logic cin, cout;
add4c dut(.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));
initial begin
  a = 4'd5;  b = 4'd2;  cin = 0; #1 `CHECK("5 + 2 + 0: sum", sum, 4'd7)
  a = 4'd5;  b = 4'd2;  cin = 1; #1 `CHECK("5 + 2 + 1: sum", sum, 4'd8)
  a = 4'd15; b = 4'd0;  cin = 1; #1 `CHECK("15 + 0 + 1: sum", sum, 4'd0)
                                   `CHECK("15 + 0 + 1: cout", cout, 1'b1)
  a = 4'd15; b = 4'd15; cin = 1; #1 `CHECK("15 + 15 + 1: sum", sum, 4'd15)
                                   `CHECK("15 + 15 + 1: cout", cout, 1'b1)
  $finish;
end
~~~
~~~solution
module add4c(input logic [3:0] a, b, input logic cin,
             output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule
~~~
```

```quiz
For `assign {cout, sum} = a + b + cin;` with a = 1111, b = 0001 and cin = 1, type the 5-bit result `cout sum` as five bits.

= 10001
hint: In decimal, 15 + 1 + 1 is how much?
hint: 17 in binary is 16 + 1.

> 15 + 1 + 1 = 17 = `10001`. The top bit is `cout` = 1, and the lower four bits `0001` are the sum. The carry-in is a full third operand, so it counts like any other 1.
```

## Step 5: Put it together: an 8-bit adder from two 4-bit adders

Adders chain at any size. An 8-bit adder can be two `ripple4` blocks side by side: the low block adds bits 3:0, the high block adds bits 7:4, and the low block's `cout` becomes the high block's `cin`. It is the same rule as before, with a bigger box in each slot.

```quiz
An 8-bit adder is built from two `ripple4` blocks, low and high. It adds `00001111 + 00000001`. What is the `cout` of the low block?

= 1
hint: The low block adds 1111 + 0001.
hint: 15 + 1 = 16 needs a fifth bit.

> The low block adds 15 + 1 = 16, which is `10000`: its sum is `0000` and its `cout` is 1. That 1 goes into the high block's `cin`, so the high block adds 0 + 0 + 1 = `0001`. Together: `00010000`, which is 16.
```

```code
title: An 8-bit adder from two ripple4 blocks
lang: sv
hint: Press Check. The high block's carry-in is tied to 0, so a carry from the low half is lost.
hint: Make a wire `mid` for the carry between the blocks. The low block's `cout` drives it, and the high block's `cin` reads it.
hint: `ripple4 lo(a[3:0], b[3:0], cin, sum[3:0], mid);` and `ripple4 hi(a[7:4], b[7:4], mid, sum[7:4], cout);`
Write `add8` with two `ripple4` instances (already written for you). The low block takes the outside `cin`.

~~~starter
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module add8(input logic [7:0] a, b, input logic cin,
            output logic [7:0] sum, output logic cout);
  logic mid;
  ripple4 lo(a[3:0], b[3:0], cin, sum[3:0], mid);
  ripple4 hi(a[7:4], b[7:4], 1'b0, sum[7:4], cout);
endmodule
~~~
~~~check
logic [7:0] a, b, sum;
logic cin, cout;
add8 dut(.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));
int errs = 0;
initial begin
  a = 8'h0F; b = 8'h01; cin = 0; #1 `CHECK("0F + 01 (carry crosses the middle): sum", sum, 8'h10)
  a = 8'hFF; b = 8'h01; cin = 0; #1 `CHECK("FF + 01: sum", sum, 8'h00)
                                   `CHECK("FF + 01: cout", cout, 1'b1)
  a = 8'h7F; b = 8'h00; cin = 1; #1 `CHECK("7F + 00 + cin=1: sum", sum, 8'h80)
  a = 8'hAA; b = 8'h55; cin = 0; #1 `CHECK("AA + 55: sum", sum, 8'hFF)
                                   `CHECK("AA + 55: cout", cout, 1'b0)
  for (int i = 0; i < 400; i++) begin
    a = (i * 37) % 256; b = (i * 91 + 5) % 256; cin = i[0]; #1
    if ({cout, sum} !== a + b + cin) errs = errs + 1;
  end
  `CHECK_TRUE("400 mixed inputs match a + b + cin", errs == 0, "some input gives the wrong answer")
  $finish;
end
~~~
~~~solution
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module add8(input logic [7:0] a, b, input logic cin,
            output logic [7:0] sum, output logic cout);
  logic mid;
  ripple4 lo(a[3:0], b[3:0], cin, sum[3:0], mid);
  ripple4 hi(a[7:4], b[7:4], mid, sum[7:4], cout);
endmodule
~~~
```

## Recap

- A column of addition adds up to three bits and produces two outputs: a sum bit S and a carry Cout.
- A half adder (two inputs) is `s = a ^ b`, `cout = a & b`. A full adder also takes Cin: S is the 3-input XOR (odd number of ones) and Cout is the majority gate (two or more ones). Two half adders and an OR build one.
- A ripple-carry adder is one full adder per bit, with each Cout wired to the next column's Cin. Column 0's Cin is the carry-in of the whole adder.
- `assign {cout, sum} = a + b + cin;` says the same thing in one line. The 5-bit result holds the carry out on top.
- Blocks chain too: the carry out of a low block feeds the carry in of the next one up.
