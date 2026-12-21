# One adder that also subtracts

```video
mOVOS9AjgFs | ALU Design · Ben Eater · 15 min
```

By the end of this lesson you can build subtraction out of the same adder: the "+ 1" goes into the carry-in, and one control bit chooses between adding and subtracting.

The video builds the ALU's add and subtract part from XOR gates. Step 2 shows that same circuit.

## Step 1: Subtract by adding, with the "+ 1" in the carry-in

[Reversing the sign, and subtracting by adding](#/m1-sign-3) showed that `a − b` is `a + ~b + 1`: flip every bit of `b`, add 1 for the negative, then add. In Module 1 you wrote that as `a + (~b + 4'd1)`, which in hardware seems to need two adders: one for `~b + 1` and one for `a + that`.

It does not. Our ripple-carry adder ([Full adders and the ripple-carry adder](#/m4-add-1)) has a free input at column 0: the carry-in. Feeding 1 into it adds 1 to the sum, just like a third bit in the column. So one adder is enough: give it `a`, `~b`, and `cin = 1`.

Trace for `0110 − 0011` (6 − 3):

```text
column      3    2    1    0
a           0    1    1    0
~b          1    1    0    0       ~0011 = 1100
Cin         1    0    0    1       column 0's Cin is the extra "+ 1"
ones        2    2    1    1
S           0    0    1    1
Cout        1    1    0    0       Cout of a column becomes Cin of the next
```

Column by column, from the right: column 0 has one 1, so S = 1 and Cout = 0. Column 1 has one 1, so S = 1 and Cout = 0. Column 2 has two 1s, so S = 0 and Cout = 1, which becomes column 3's Cin. Column 3 has two 1s, so S = 0 and Cout = 1.

Reading the S row gives `0011` = 3, and 6 − 3 = 3. The carry out is 1 (Step 3 explains it).

```code
title: Subtract with one adder
lang: sv
hint: Press Check. The carry-in is tied to 0, so the answer comes out one too small.
hint: The `+ 1` of `a + ~b + 1` is the carry-in of the adder.
hint: `ripple4 r(a, nb, 1'b1, d, cout);`
Write `sub4`: `d` is `a − b`. Invert `b` into the wire `nb`, then use the `ripple4` adder (already written) with the carry-in that adds the 1.

~~~starter
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module sub4(input logic [3:0] a, b, output logic [3:0] d, output logic cout);
  logic [3:0] nb;
  assign nb = ~b;
  ripple4 r(a, nb, 1'b0, d, cout);
endmodule
~~~
~~~check
logic [3:0] a, b, d;
logic cout;
sub4 dut(.a(a), .b(b), .d(d), .cout(cout));
int errs = 0;
initial begin
  a = 4'd6; b = 4'd3; #1 `CHECK("6 - 3: d", d, 4'd3)
  a = 4'd5; b = 4'd5; #1 `CHECK("5 - 5: d", d, 4'd0)
  a = 4'd3; b = 4'd6; #1 `CHECK("3 - 6 (wraps to -3): d", d, 4'b1101)
  a = 4'd0; b = 4'd1; #1 `CHECK("0 - 1 (wraps to -1): d", d, 4'b1111)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if (d !== a - b) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs match a - b", errs == 0, "some pair gives the wrong difference")
  $finish;
end
~~~
~~~solution
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module sub4(input logic [3:0] a, b, output logic [3:0] d, output logic cout);
  logic [3:0] nb;
  assign nb = ~b;
  ripple4 r(a, nb, 1'b1, d, cout);
endmodule
~~~
```

```quiz
Why can the "+ 1" of two's complement subtraction go into the adder's carry-in, with no second adder?

- [ ] The carry-in is always 1 in every adder, so the 1 is already there. :: In plain addition the carry-in is tied to 0. Only subtraction sets it to 1.
- [ ] The adder adds `a` and `b` first, and then the carry-in is used to add 1 more to the answer. :: The adder does not work in two phases. All three inputs are added together in one go.
- [x] Column 0's carry-in counts as a third bit in that column, so a 1 there adds 1.
- [ ] A carry-in of 1 inverts `b`, which is what subtraction needs. :: Inverting `b` needs gates on `b`. The carry-in only adds a 1 to the total.

> A column adds three bits: its two inputs and the carry-in. For column 0 the carry-in is worth 1, so `cin = 1` adds exactly the 1 that two's complement needs. `a + ~b + 1` is one addition with three inputs.
```

## Step 2: One circuit for both: XOR on `b` and a control bit

Often one circuit must do either operation, chosen by a control signal `sub`: `a + b` when `sub = 0`, and `a − b` when `sub = 1`. The only differences are that `b` is inverted and the carry-in is 1, when subtracting. Both are driven by the same control bit.

In Lecture 10 the instructor used a mux between `b` and `~b`. An XOR gate does the same job with less, because of the masks in [Operators on whole buses](#/m2-gates-4): `x ^ 1` flips a bit, and `x ^ 0` keeps it. So put one XOR on each bit of `b`, with `sub` as the other input, and also wire `sub` into `cin`:

```figure
circuit
One XOR per bit of b, all sharing sub. Click the inputs.
in b3 b2=1 b1 b0=1 sub
x3 = XOR b3 sub
x2 = XOR b2 sub
x1 = XOR b1 sub
x0 = XOR b0 sub
out x3@bx[3] x2@bx[2] x1@bx[1] x0@bx[0]
```

- `sub = 0`: `bx = b` and `cin = 0`, so the adder computes `a + b`.
- `sub = 1`: `bx = ~b` and `cin = 1`, so it computes `a + ~b + 1 = a - b`.

In SystemVerilog the four XORs are one line, with `{4{sub}}` repeating `sub` four times ([Sign extension and zero extension](#/m1-sign-5)):

```systemverilog
assign bx = b ^ {4{sub}};
```

```code
title: The conditional inverter
lang: sv
hint: Press Check. The starter never flips `b`, so `sub = 1` gives the wrong output.
hint: XOR with a bus of four copies of `sub`.
hint: `assign bx = b ^ {4{sub}};`
Write `flipb`: `bx` is `b` when `sub` is 0, and `~b` when `sub` is 1.

~~~starter
module flipb(input logic [3:0] b, input logic sub, output logic [3:0] bx);
  assign bx = b;
endmodule
~~~
~~~check
logic [3:0] b, bx;
logic sub;
flipb dut(.b(b), .sub(sub), .bx(bx));
initial begin
  b = 4'b0011; sub = 0; #1 `CHECK("b=0011 sub=0: bx keeps b", bx, 4'b0011)
  b = 4'b0011; sub = 1; #1 `CHECK("b=0011 sub=1: bx is ~b", bx, 4'b1100)
  b = 4'b1010; sub = 1; #1 `CHECK("b=1010 sub=1: bx is ~b", bx, 4'b0101)
  b = 4'b1010; sub = 0; #1 `CHECK("b=1010 sub=0: bx keeps b", bx, 4'b1010)
  b = 4'b0000; sub = 1; #1 `CHECK("b=0000 sub=1: bx is 1111", bx, 4'b1111)
  $finish;
end
~~~
~~~solution
module flipb(input logic [3:0] b, input logic sub, output logic [3:0] bx);
  assign bx = b ^ {4{sub}};
endmodule
~~~
```

```quiz
The circuit has `bx = b ^ {4{sub}}` and `cin = sub`. With `a = 0101`, `b = 0010` and `sub = 1`, type the 4-bit sum.

= 0011
hint: With `sub = 1` the circuit computes `a + ~b + 1`.
hint: `~0010` is `1101`. Then 0101 + 1101 + 1 = ?

> `~b` = `1101`. Then 0101 + 1101 + 1 = 10011 in 5 bits, so the 4-bit sum is `0011`, which is 5 − 2 = 3. With `sub = 0` the same circuit would compute 0101 + 0010 = `0111`.
```

## Step 3: What the carry out means after a subtraction

Look back at Step 1. The subtraction `0110 − 0011` gave the right answer, 3, yet the carry out was 1. Is something wrong?

No. After an addition, carry out = 1 meant that "the unsigned sum did not fit" ([Adding binary numbers, and overflow](#/m1-num-5)). And [Signed overflow](#/m1-sign-4) showed that carry out and signed overflow are different questions. After a subtraction the carry out answers a third question. Compare two cases:

```text
6 - 3:  0110 + 1100 + 1 = 1 0011    cout = 1,  d = 0011 =  3   (6 >= 3)
3 - 6:  0011 + 1001 + 1 = 0 1101    cout = 0,  d = 1101 = -3   (3 <  6)
```

When `a ≥ b` (as unsigned numbers), the subtraction needs no borrow, and the carry out is 1. When `a < b`, a borrow is needed, and the carry out is 0. So after a subtraction, `cout = 1` means "no borrow", which means `a >= b` as unsigned numbers. A subtractor reports a borrow by showing a *zero*: `cout = 0` means `a < b`. So one subtraction answers a comparison for free. The ALU in the next unit uses this rule for its carry flag.

```code
title: Use the carry out to compare
lang: sv
hint: Press Check. The starter uses `~cout`, which is 1 exactly when `a < b`: the opposite question.
hint: `cout = 1` after `a + ~b + 1` means no borrow, which means `a >= b`.
hint: `assign ge = cout;`
Write `geu`: `ge` is 1 when `a >= b` as unsigned numbers. Don't use `>=`. Subtract with the carry-in trick and read the carry out. The adder `ripple4` is already written.

~~~starter
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module geu(input logic [3:0] a, b, output logic ge);
  logic [3:0] nb, d;
  logic cout;
  assign nb = ~b;
  ripple4 r(a, nb, 1'b1, d, cout);
  assign ge = ~cout;
endmodule
~~~
~~~check
logic [3:0] a, b;
logic ge;
geu dut(.a(a), .b(b), .ge(ge));
int errs = 0;
initial begin
  a = 4'd6; b = 4'd3; #1 `CHECK("6 >= 3", ge, 1'b1)
  a = 4'd3; b = 4'd6; #1 `CHECK("3 >= 6", ge, 1'b0)
  a = 4'd5; b = 4'd5; #1 `CHECK("5 >= 5 (equal)", ge, 1'b1)
  a = 4'd0; b = 4'd15; #1 `CHECK("0 >= 15", ge, 1'b0)
  a = 4'd15; b = 4'd0; #1 `CHECK("15 >= 0", ge, 1'b1)
  for (int i = 0; i < 256; i++) begin
    {a, b} = i[7:0]; #1
    if (ge !== (a >= b)) errs = errs + 1;
  end
  `CHECK_TRUE("all 256 pairs match a >= b", errs == 0, "some pair gives the wrong answer")
  $finish;
end
~~~
~~~solution
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module geu(input logic [3:0] a, b, output logic ge);
  logic [3:0] nb, d;
  logic cout;
  assign nb = ~b;
  ripple4 r(a, nb, 1'b1, d, cout);
  assign ge = cout;
endmodule
~~~
```

```quiz
A 4-bit subtractor computes `0110 - 0011` and shows `d = 0011` with `cout = 1`. A student says: "The carry out is 1, so the answer is wrong." What is the best reply?

- [ ] Correct: any carry out means the answer did not fit. :: That rule is for addition. A subtraction is done with `a + ~b + 1`, and there the carry out has another meaning.
- [ ] Wrong, but only because 6 − 3 is positive. A negative result would have `cout = 1`. :: It is the other way round. A negative result (a < b) gives `cout = 0`.
- [x] The answer is right. After a subtraction, `cout = 1` means no borrow was needed.
- [ ] The carry out is not defined after a subtraction, so ignore it. :: It is defined, and useful: it tells you whether `a >= b` as unsigned numbers.

> 6 − 3 = 3 is correct. `cout = 1` means a ≥ b unsigned, so nothing had to be borrowed. For 3 − 6 the carry out is 0: a borrow was needed, and the result `1101` is −3 in two's complement.
```

## Step 4: Put it together: an adder-subtractor

Now combine the pieces. One `ripple4` block, an XOR on `b`, and `sub` wired both to the XORs and to the carry-in. This is the add/subtract unit in the ALU you will build in the next unit.

```code
title: An adder-subtractor
lang: sv
hint: Press Check. The starter always adds, whatever `sub` says.
hint: Two things depend on `sub`: the bits of `b` that go into the adder, and the carry-in.
hint: `assign bx = b ^ {4{sub}};` and `ripple4 r(a, bx, sub, y, cout);`
Write `addsub4`: `y` is `a + b` when `sub = 0` and `a − b` when `sub = 1`. The `ripple4` adder is already written.

~~~starter
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b;
  ripple4 r(a, bx, 1'b0, y, cout);
endmodule
~~~
~~~check
logic [3:0] a, b, y;
logic sub, cout;
addsub4 dut(.a(a), .b(b), .sub(sub), .y(y), .cout(cout));
int errs = 0;
initial begin
  a = 4'd5; b = 4'd2; sub = 0; #1 `CHECK("5 + 2: y", y, 4'd7)
  a = 4'd5; b = 4'd2; sub = 1; #1 `CHECK("5 - 2: y", y, 4'd3)
                                  `CHECK("5 - 2: cout (no borrow)", cout, 1'b1)
  a = 4'd2; b = 4'd5; sub = 1; #1 `CHECK("2 - 5 (negative): y", y, 4'b1101)
                                  `CHECK("2 - 5 (borrow): cout", cout, 1'b0)
  a = 4'd9; b = 4'd9; sub = 0; #1 `CHECK("9 + 9: y", y, 4'd2)
                                  `CHECK("9 + 9: cout", cout, 1'b1)
  a = 4'd7; b = 4'd7; sub = 1; #1 `CHECK("7 - 7: y", y, 4'd0)
  for (int i = 0; i < 512; i++) begin
    {sub, a, b} = i[8:0]; #1
    if (y !== (sub ? a - b : a + b)) errs = errs + 1;
  end
  `CHECK_TRUE("all 512 inputs match", errs == 0, "some input gives the wrong answer")
  $finish;
end
~~~
~~~solution
module ripple4(input logic [3:0] a, b, input logic cin,
               output logic [3:0] sum, output logic cout);
  assign {cout, sum} = a + b + cin;
endmodule

module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  ripple4 r(a, bx, sub, y, cout);
endmodule
~~~
```

```quiz
With `sub = 1`, the circuit shows `a = 0010` minus `b = 0101`: `y = 1101`. Read `y` as a signed (two's complement) number and type its decimal value.

= -3
hint: `1101` has its top bit set, so it is negative. Invert and add 1.
hint: `1101` inverted is `0010`, plus 1 is `0011` = 3.

> 2 − 5 = −3. In 4-bit two's complement −3 is `1101`. The adder never knows whether the numbers are signed or unsigned; it produces the same bits either way. How to read them is up to you.
```

## Recap

- `a − b` is `a + ~b + 1`. The "+ 1" costs no second adder: it goes into the carry-in of column 0.
- XOR with a control bit flips `b` when `sub = 1` and keeps it when `sub = 0`. Wire `sub` to both the XORs and `cin`, and one adder does both jobs.
- After a subtraction, carry out = 1 means "no borrow" (`a >= b` as unsigned numbers), and carry out = 0 means `a < b`. It does not mean the answer is wrong.
- The same circuit serves signed and unsigned numbers. You choose how to read the result bits.
