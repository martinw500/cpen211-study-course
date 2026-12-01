# Decoders

```video
feBvhLFQEDk | Introduction to Encoders and Decoders · Neso Academy · 7 min
```

By the end of this lesson you can describe a decoder, build one from gates or with one shift, and use it to make a Boolean function.

## Step 1: One output for each input value

A [multiplexer](#/m2-block-1) sends one of many inputs to one output. A **decoder** does the opposite kind of job. It takes an `N`-bit number and turns on exactly one of `2^N` output wires: the one with that number.

A **2:4 decoder** has two inputs `A1 A0` and four outputs `Y3 Y2 Y1 Y0`:

```text
A1 A0 | Y3 Y2 Y1 Y0
 0  0 |  0  0  0  1
 0  1 |  0  0  1  0
 1  0 |  0  1  0  0
 1  1 |  1  0  0  0
```

Read the row `A1 A0 = 10`: that is the number 2, and output `Y2` is the one that is 1. Every other output is 0.

Only one output is HIGH at a time. This pattern is called **one-hot**: exactly one wire is 1 ("hot") and the rest are 0. Each output is also a **minterm** (from [Sum of products](#/m2-bool-2)): `Y0 = A1'A0'`, `Y1 = A1'A0`, `Y2 = A1A0'`, `Y3 = A1A0`. Each one is 1 on exactly one input row.

```quiz
Which input and output pair is right for a 2:4 decoder (outputs written `Y3 Y2 Y1 Y0`)?

- [ ] Input 00 gives `0000` :: Input 00 is the number 0, so it turns on `Y0`: `0001`. Some output is always on.
- [ ] Input 11 gives `0011` :: Only one output is on at a time. Input 11 is the number 3, so it gives `1000`.
- [x] Input 10 gives `0100`
- [ ] Input 11 gives `1111` :: The outputs are one-hot, not all on. Input 11 turns on `Y3` only: `1000`.

> A decoder's output always has exactly one 1. The four possible outputs are `0001`, `0010`, `0100` and `1000`, one for each input value. `0100` is the output for input 10.
```

```quiz
A 2:4 decoder has `A1 A0 = 01`. Type the four outputs `Y3 Y2 Y1 Y0`.

= 0010
hint: `01` is the number 1, so the output numbered 1 is on.
hint: That is `Y1`. Write a 1 in the second place from the right and 0 elsewhere.

> `01` is 1, so `Y1` is the hot output: `Y3 Y2 Y1 Y0 = 0010`.
```

## Step 2: A decoder from gates

Each output is one AND of the inputs, with a bar on the inputs that are 0 in that row. So a 2:4 decoder is two inverters and four AND gates:

```text
A1 A0 ─► [2:4 decoder] ─► Y0  (A1'A0')   AND with both inputs inverted
                          Y1  (A1'A0)    AND, A1 inverted
                          Y2  (A1A0')    AND, A0 inverted
                          Y3  (A1A0)     AND, no inversion
```

Rather than draw all the wires, write the four equations. Put the outputs on one 4-bit bus `y`, so `y[0]` is `Y0`, and the two inputs on a 2-bit bus `a`:

```systemverilog
assign y[0] = ~a[1] & ~a[0];
assign y[1] = ~a[1] &  a[0];
```

You can assign to one bit of a bus, one `assign` per bit. The other two lines follow the same pattern.

```code
title: A 2:4 decoder
lang: sv
hint: Each output is an AND of both input bits, with a `~` where that row has a 0.
hint: `y[2]` is for `a = 10`, so it is `a[1]` and not `a[0]`. `y[3]` needs both bits as they are.
hint: `assign y[2] = a[1] & ~a[0];` and `assign y[3] = a[1] & a[0];`
Write `dec2to4`. The starter has the first two outputs. Add the other two.

~~~starter
module dec2to4(input logic [1:0] a, output logic [3:0] y);
  assign y[0] = ~a[1] & ~a[0];
  assign y[1] = ~a[1] &  a[0];
  assign y[2] = 1'b0;
  assign y[3] = 1'b0;
endmodule
~~~
~~~check
logic [1:0] a; logic [3:0] y;
dec2to4 dut(.a(a), .y(y));
initial begin
  a = 2'b00; #1 `CHECK("a=00", y, 4'b0001)
  a = 2'b01; #1 `CHECK("a=01", y, 4'b0010)
  a = 2'b10; #1 `CHECK("a=10", y, 4'b0100)
  a = 2'b11; #1 `CHECK("a=11", y, 4'b1000)
  $finish;
end
~~~
~~~solution
module dec2to4(input logic [1:0] a, output logic [3:0] y);
  assign y[0] = ~a[1] & ~a[0];
  assign y[1] = ~a[1] &  a[0];
  assign y[2] =  a[1] & ~a[0];
  assign y[3] =  a[1] &  a[0];
endmodule
~~~
```

Decoders often have an **enable** input. When `en = 0`, every output is 0 (nothing is selected). When `en = 1`, it works as before. That is one extra input on every AND gate.

```code
title: A decoder with an enable
lang: sv
hint: Every output is the old AND, now ANDed with `en` too.
hint: With `en = 0` all four outputs must be 0. The starter ignores `en`.
hint: `assign y[0] = en & ~a[1] & ~a[0];` and the same pattern for the others.
Write `dec2to4_en`. When `en` is 0 all outputs are 0. When `en` is 1 it is a normal 2:4 decoder.

~~~starter
module dec2to4_en(input logic en, input logic [1:0] a, output logic [3:0] y);
  assign y[0] = ~a[1] & ~a[0];
  assign y[1] = ~a[1] &  a[0];
  assign y[2] =  a[1] & ~a[0];
  assign y[3] =  a[1] &  a[0];
endmodule
~~~
~~~check
logic en; logic [1:0] a; logic [3:0] y;
dec2to4_en dut(.en(en), .a(a), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {en, a} = i[2:0]; #1
    `CHECK($sformatf("en=%b a=%b", en, a), y, (en ? (4'b0001 << a) : 4'b0000))
  end
  $finish;
end
~~~
~~~solution
module dec2to4_en(input logic en, input logic [1:0] a, output logic [3:0] y);
  assign y[0] = en & ~a[1] & ~a[0];
  assign y[1] = en & ~a[1] &  a[0];
  assign y[2] = en &  a[1] & ~a[0];
  assign y[3] = en &  a[1] &  a[0];
endmodule
~~~
```

## Step 3: Any function from a decoder and an OR

Every output of a decoder is a minterm. Any function is an OR of minterms ([Sum of products](#/m2-bool-2)). So connect the decoder outputs for the rows where `Y = 1` to one OR gate:

```text
Y = A'B' + AB      (XNOR: 1 on rows 00 and 11)

  A, B ──► 2:4 decoder ──► y[0] ──┐
                          y[1]    ├─► OR ──► Y
                          y[2]    │
                          y[3] ──┘
```

Row 00 is `y[0]` and row 11 is `y[3]`, so `Y = y[0] | y[3]`. No other gates are needed. The decoder's row number is `{A, B}` as a binary number.

The next two tasks give you the decoder as `d`: a 4-bit bus where `d[i]` is 1 only for row `i` (`i = {a, b}`, so `a` is the high bit).

```code
title: XNOR from a decoder
lang: sv
hint: Which rows have `Y = 1`? Row 00 (`a=0, b=0`) and row 11.
hint: Row 00 is `d[0]`, row 11 is `d[3]`. Put an OR between them.
hint: `assign y = d[0] | d[3];`
Write the last line of `xnor_dec`: `y` is 1 when `a` and `b` are equal. Use the decoder outputs `d` and one OR. The starter's decoder is already in place.

~~~starter
module xnor_dec(input logic a, b, output logic y);
  logic [3:0] d;
  assign d[0] = ~a & ~b;
  assign d[1] = ~a &  b;
  assign d[2] =  a & ~b;
  assign d[3] =  a &  b;
  assign y = d[0];
endmodule
~~~
~~~check
logic a, b, y;
xnor_dec dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module xnor_dec(input logic a, b, output logic y);
  logic [3:0] d;
  assign d[0] = ~a & ~b;
  assign d[1] = ~a &  b;
  assign d[2] =  a & ~b;
  assign d[3] =  a &  b;
  assign y = d[0] | d[3];
endmodule
~~~
```

```code
title: A implies B from a decoder
lang: sv
hint: Write the truth table first. `Y = A' + B` is 0 only when `a = 1` and `b = 0`.
hint: Three rows are 1: 00, 01 and 11. Those are `d[0]`, `d[1]` and `d[3]`.
hint: `assign y = d[0] | d[1] | d[3];`
Write the last line of `imp_fn`: `y` is 1 in every row except `a=1, b=0`. OR together the decoder outputs for the rows where `y` is 1.

~~~starter
module imp_fn(input logic a, b, output logic y);
  logic [3:0] d;
  assign d[0] = ~a & ~b;
  assign d[1] = ~a &  b;
  assign d[2] =  a & ~b;
  assign d[3] =  a &  b;
  assign y = d[0];
endmodule
~~~
~~~check
logic a, b, y;
imp_fn dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module imp_fn(input logic a, b, output logic y);
  logic [3:0] d;
  assign d[0] = ~a & ~b;
  assign d[1] = ~a &  b;
  assign d[2] =  a & ~b;
  assign d[3] =  a &  b;
  assign y = d[0] | d[1] | d[3];
endmodule
~~~
```

## Step 4: Decoder or mux?

Both a decoder-plus-OR and a [mux](#/m2-block-2) can make any function. They count their cost differently.

- A **decoder + OR** needs one AND per row (a minterm each) and an OR over the rows where `Y = 1`. A function with few 1s needs few OR inputs.
- A **mux** needs one data input per row, tied to 0 or 1, and no other gates.

If a function has many 1s and few 0s, flip it: OR the decoder outputs for the **0 rows** and invert the result (`Y = (OR of the zero rows)'`, a NOR). A function with 6 ones and 2 zeros then needs a 2-input NOR, not a 6-input OR.

Decoders also have a job that a function builder never gives. A computer has several memory chips, and exactly one must listen to the address. A decoder turns the address bits into one-hot **chip enables**, so only the chosen chip is on. Module 4 comes back to this.

```quiz
A 3-input function has 6 rows with `Y = 1` and 2 rows with `Y = 0`. You use a 3:8 decoder. What is the cheapest way to finish?

- [ ] An OR gate with 6 inputs on the six rows with `Y = 1`. :: This works, but the OR is large. When most rows are 1, there is a cheaper way.
- [x] A NOR on the 2 outputs for the rows with `Y = 0`.
- [ ] An AND gate on the 2 outputs for the rows with `Y = 0`. :: An AND of two one-hot outputs is always 0, since two different outputs are never both 1.
- [ ] Two decoders, one for the 1s and one for the 0s. :: One decoder already has an output for every row, so a second one adds nothing.

> The 2 zero rows give `Y = 0` exactly when one of those two outputs is 1. So `Y = (d_a + d_b)'`, a single NOR with two inputs. Picking the smaller group of rows is the same idea as choosing POS or SOP in [Product of sums](#/m2-bool-3).
```

```quiz
A computer has four memory chips. Two address bits must turn on exactly one chip and keep the other three off. Which block does that?

- [ ] A 4:1 mux, with the two address bits on its select input. :: A mux copies one input to one output. It does not switch four separate wires on and off.
- [x] A 2:4 decoder, one output per chip enable.
- [ ] A 4:1 mux on each chip, so four muxes in total. :: Four muxes would each pick a data input. None of them can turn a chip on.
- [ ] Four tristate buffers sharing one wire. :: Tristates let several sources share a wire. They do not create a one-hot enable from an address.

> A decoder takes a number and makes one wire hot, which is exactly "enable chip number `n` and no other". A mux does the reverse job, picking which of many inputs reaches one output.
```

## Step 5: Put it together

A 3:8 decoder written as eight `assign`s is long. There is a one-line version using a new operator, `<<`, **shift left**. `x << n` moves every bit of `x` left by `n` places and fills the new places on the right with 0s:

```text
8'b0000_0001 << 0 = 8'b0000_0001
8'b0000_0001 << 3 = 8'b0000_1000
```

Start from a single 1 in the lowest place and shift it by the input number. The 1 lands at the output numbered by the input, which is a one-hot decoder:

```systemverilog
assign y = 8'b1 << a;      // a is 3 bits, y is 8 bits
```

```code
title: A 3:8 decoder with a shift
lang: sv
hint: Shift the number 1 left by the value of `a`.
hint: Write the 1 as `8'b1`, eight bits wide like `y`, so all eight places exist.
hint: `assign y = 8'b1 << a;`
Write `dec3to8`: a 3-bit input `a` and an 8-bit one-hot output `y`. The starter always turns on `y[0]`.

~~~starter
module dec3to8(input logic [2:0] a, output logic [7:0] y);
  assign y = 8'b1;
endmodule
~~~
~~~check
logic [2:0] a; logic [7:0] y;
dec3to8 dut(.a(a), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    a = i[2:0]; #1
    `CHECK($sformatf("a=%0d", i), y, (8'b1 << i))
  end
  $finish;
end
~~~
~~~solution
module dec3to8(input logic [2:0] a, output logic [7:0] y);
  assign y = 8'b1 << a;
endmodule
~~~
```

Now use it. A function `Y = Σ(1, 2, 6)` is 1 on rows 1, 2 and 6 and 0 on the others (rows are numbered by `{a, b, c}`, with `a` as the high bit).

```code
title: Σ(1, 2, 6) from a decoder
lang: sv
hint: First make the decoder: `d = 8'b1 << {a, b, c}`.
hint: Then OR the outputs for rows 1, 2 and 6.
hint: `assign y = d[1] | d[2] | d[6];`
Write `fn126`: build a 3:8 decoder on `{a, b, c}` with a shift, then OR the decoder outputs for rows 1, 2 and 6.

~~~starter
module fn126(input logic a, b, c, output logic y);
  logic [7:0] d;
  assign y = 1'b0;
endmodule
~~~
~~~check
logic a, b, c, y;
fn126 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (i == 1 || i == 2 || i == 6))
  end
  $finish;
end
~~~
~~~solution
module fn126(input logic a, b, c, output logic y);
  logic [7:0] d;
  assign d = 8'b1 << {a, b, c};
  assign y = d[1] | d[2] | d[6];
endmodule
~~~
```

## Recap

- An `N`-bit decoder turns on exactly one of its `2^N` outputs, the one numbered by the input. This is called one-hot.
- Each decoder output is one minterm, so a 2:4 decoder is four ANDs with inverted inputs. An enable input makes all outputs 0.
- Any function is an OR of the decoder outputs for its 1 rows. If the function has few 0 rows, use a NOR of those instead.
- `8'b1 << a` is a one-line decoder: it shifts a single 1 to the output numbered by `a`.
- Decoders also pick which chip or memory word is on. Muxes pick which input is copied.
