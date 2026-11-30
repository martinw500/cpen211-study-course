# Multiplexers

```video
bs-IApefvPM | 2x1 MUX - What's a Multiplexer? (Built and Explained from 3 NAND Gates) · CircuitLab · 6 min
g1Lfz1XgrH8 | 4X1 Multiplexer · Neso Academy · 6 min
```

By the end of this lesson you can explain a multiplexer, write its equation, and build 2:1, 4-bit and 4:1 multiplexers in SystemVerilog.

## Step 1: A switch that picks one input

A **multiplexer**, or **mux**, connects one of several data inputs to its output. A **select** input says which one. [Transmission gates](#/m1-cmos-5) built the two-input chooser from transistors and gave it this name. Now it becomes a building block you will reuse all through the course.

A **2:1 mux** has two data inputs, `D0` and `D1`, one select `S`, and one output `Y`. The rule is:

- `S = 0`: `Y` copies `D0`.
- `S = 1`: `Y` copies `D1`.

Here is the full truth table, with the select first:

```text
S D1 D0 | Y
0  0  0 | 0
0  0  1 | 1     S=0: Y = D0
0  1  0 | 0
0  1  1 | 1
1  0  0 | 0
1  0  1 | 0     S=1: Y = D1
1  1  0 | 1
1  1  1 | 1
```

Now read the four rows with `Y = 1` as products: `S'D1'D0 + S'D1D0 + SD1D0' + SD1D0`. Group the first two. They share `S'D0` and differ only in `D1`, so the combining rule from [Simplifying an equation](#/m2-bool-5) (`PA + PA' = P`) removes `D1`. The last two give `SD1` the same way.

```text
Y = S'D0 + S D1
```

When `S = 0`, the `S'` term is 1 and passes `D0`, and the `S` term is 0. When `S = 1`, the other way round. Exactly one term is alive at a time.

```quiz
A 2:1 mux has `S = 1`, `D1 = 0` and `D0 = 1`. What is `Y`?

- [ ] 1, because at least one data input is 1. :: A mux does not OR its inputs. It connects only one of them to the output.
- [x] 0, because `S = 1` connects `D1`.
- [ ] 1, because `D0` is the first input, so it always wins. :: `D0` is chosen only when `S = 0`. Here the select points at `D1`.
- [ ] `x`, because the two data inputs disagree and fight. :: Only one input is connected to `Y` at any moment, so nothing fights.

> The select decides everything: `S = 1` means `Y` is a copy of `D1`, and `D0` is ignored. Here `D1` is 0, so `Y = 0`. Check it in the equation: `S'D0 + SD1 = 0·1 + 1·0 = 0`.
```

```code
title: A 2:1 mux from its equation
lang: sv
hint: There are three inputs, so the equation needs `s`, `d0` and `d1`.
hint: One product is `~s & d0`. The other uses `s` without a bar.
hint: `assign y = ~s & d0 | s & d1;`
Write `mux2`: `y` is `d0` when `s` is 0 and `d1` when `s` is 1. Use the equation `Y = S'D0 + SD1` with `&`, `|` and `~`. The starter ignores `s`.

~~~starter
module mux2(input logic s, d0, d1, output logic y);
  assign y = d0 | d1;
endmodule
~~~
~~~check
logic s, d0, d1, y;
mux2 dut(.s(s), .d0(d0), .d1(d1), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {s, d1, d0} = i[2:0]; #1
    `CHECK($sformatf("s=%b d1=%b d0=%b", s, d1, d0), y, (s ? d1 : d0))
  end
  $finish;
end
~~~
~~~solution
module mux2(input logic s, d0, d1, output logic y);
  assign y = ~s & d0 | s & d1;
endmodule
~~~
```

## Step 2: The conditional operator is a mux

You already know `c ? x : y` from [Transfer characteristics](#/m1-volt-3): if `c` is 1 the result is `x`, otherwise `y`. That is exactly a 2:1 mux. The operator is called **ternary** because it has three operands.

```systemverilog
assign y = s ? d1 : d0;
```

The condition is the select. The two values are the data inputs, with the "if 1" value first. This one line builds the same hardware as the four gates of Step 1.

It also works on buses. Declare `d0`, `d1` and `y` as 4 bits wide, and the line builds **four muxes that share one select**:

```systemverilog
module mux2_4(input logic s, input logic [3:0] d0, d1,
              output logic [3:0] y);
  assign y = s ? d1 : d0;
endmodule
```

With `s = 1`, `d1 = 4'b1010` and `d0 = 4'b0110`, all four muxes pick their `d1` bit, so `y = 4'b1010`. One select moves the whole bus. That is how a processor chooses between two 32-bit values.

```code
title: A 4-bit 2:1 mux
lang: sv
hint: The select is one bit, but the data are 4 bits wide.
hint: Use `s ? something : something_else` on the whole buses.
hint: `assign y = s ? d1 : d0;`
Write `mux2_4`: when `s` is 0, `y` is `d0`, and when `s` is 1, `y` is `d1`. The starter always gives `d0`.

~~~starter
module mux2_4(input logic s, input logic [3:0] d0, d1,
              output logic [3:0] y);
  assign y = d0;
endmodule
~~~
~~~check
logic s; logic [3:0] d0, d1, y;
mux2_4 dut(.s(s), .d0(d0), .d1(d1), .y(y));
initial begin
  d0 = 4'b0110; d1 = 4'b1010;
  s = 0; #1 `CHECK("s=0", y, 4'b0110)
  s = 1; #1 `CHECK("s=1", y, 4'b1010)
  d0 = 4'b1111; d1 = 4'b0001;
  s = 0; #1 `CHECK("s=0 again", y, 4'b1111)
  s = 1; #1 `CHECK("s=1 again", y, 4'b0001)
  $finish;
end
~~~
~~~solution
module mux2_4(input logic s, input logic [3:0] d0, d1,
              output logic [3:0] y);
  assign y = s ? d1 : d0;
endmodule
~~~
```

A mux can also choose between a value and a changed copy of it. Here is a small use of that idea.

```code
title: Flip or keep
lang: sv
hint: There are two choices: `a` as it is, or `~a`.
hint: The select is `flip`. When it is 1, pick the inverted value.
hint: `assign y = flip ? ~a : a;`
Write `maybe_flip`: when `flip` is 1, `y` is every bit of `a` inverted. When `flip` is 0, `y` is `a` unchanged.

~~~starter
module maybe_flip(input logic flip, input logic [3:0] a,
                  output logic [3:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic flip; logic [3:0] a, y;
maybe_flip dut(.flip(flip), .a(a), .y(y));
initial begin
  for (int i = 0; i < 32; i++) begin
    {flip, a} = i[4:0]; #1
    `CHECK($sformatf("flip=%b a=%b", flip, a), y, (flip ? ~a : a))
  end
  $finish;
end
~~~
~~~solution
module maybe_flip(input logic flip, input logic [3:0] a,
                  output logic [3:0] y);
  assign y = flip ? ~a : a;
endmodule
~~~
```

## Step 3: A mux in gates

The equation `Y = S'D0 + SD1` is two ANDs and one OR, with one NOT for the select. That is two-level logic. Using the NAND-NAND trick from [Bubble pushing and NAND-only circuits](#/m2-gates-2), the same mux is four gates (this is the circuit in the first video):

```text
          ┌──────┐
 d0 ──────┤ NAND ├──n1──┐
 ns ──────┤      │      │   ┌──────┐
          └──────┘      ├───┤ NAND ├── y
          ┌──────┐      │   └──────┘
 d1 ──────┤ NAND ├──n2──┘
  s ──────┤      │
          └──────┘
 ns is NOT s
```

There is another way to build it. Use two tristate buffers from [Two drivers on one wire](#/m2-gates-3) on one wire: one enabled by `s`, the other by `s'`. Exactly one drives the wire, so the wire carries the chosen input:

```systemverilog
assign y = s  ? d1 : 1'bz;   // enabled when s = 1
assign y = ~s ? d0 : 1'bz;   // enabled when s = 0
```

Both versions behave the same. The tristate version has fewer gates but needs a `wire` output.

```quiz
Which drawing is a 2:1 mux?

~~~text
(1)  Y = (S AND D0) OR (S AND D1)

(2)  Y = (NOT S AND D0) OR (S AND D1)

(3)  Y = (NOT S AND D0) OR (NOT S AND D1)
~~~

- [ ] Drawing 1 :: Both products use plain `S`. When `S = 0` the output is 0 whatever the data are, and when `S = 1` it is `D0 + D1`. There is no choosing.
- [x] Drawing 2
- [ ] Drawing 3 :: Both products use `S'`. When `S = 1` the output is 0 whatever the data are, and `D1` is never chosen.
- [ ] None. A mux needs a tristate buffer. :: The tristate version is one way to build it. Gates work too, as the NAND version above shows.

> A mux needs one product that is alive when `S = 0` (with `D0`) and one that is alive when `S = 1` (with `D1`). So the two selects must be opposite: `S'` on one side, `S` on the other.
```

```code
title: Build the mux from four primitives
lang: sv
hint: A gate primitive lists the output first, then the inputs: `nand g2(n1, d0, ns);`.
hint: The inverter is `not g1(ns, s);`. Then two NANDs feed the last NAND.
hint: `nand g2(n1, d0, ns); nand g3(n2, d1, s); nand g4(y, n1, n2);`
Write `mux_nand` with the four-gate drawing above. The starter has the inverter. Add the three NANDs. (Gate primitives drive `wire`s, so the internal signals and the output are `wire`s.)

~~~starter
module mux_nand(input wire s, d0, d1, output wire y);
  wire ns, n1, n2;
  not g1(ns, s);
endmodule
~~~
~~~check
logic s, d0, d1; wire y;
mux_nand dut(.s(s), .d0(d0), .d1(d1), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {s, d1, d0} = i[2:0]; #1
    `CHECK($sformatf("s=%b d1=%b d0=%b", s, d1, d0), y, (s ? d1 : d0))
  end
  $finish;
end
~~~
~~~solution
module mux_nand(input wire s, d0, d1, output wire y);
  wire ns, n1, n2;
  not g1(ns, s);
  nand g2(n1, d0, ns);
  nand g3(n2, d1, s);
  nand g4(y, n1, n2);
endmodule
~~~
```

## Step 4: Four inputs need a two-bit select

With four data inputs, one select bit is not enough. You need to name four choices, so you need **two** select bits. In general, `N` data inputs need `log2(N)` select bits. A **4:1 mux** has `D0` to `D3` and a 2-bit select bus `S[1:0]`:

```text
S1 S0 | Y
0  0  | D0
0  1  | D1
1  0  | D2
1  1  | D3
```

As a sum of products, each row gives a product with the data input: `Y = S1'S0'D0 + S1'S0D1 + S1S0'D2 + S1S0D3`. Only one product is alive for each select value.

In SystemVerilog the easy way is to nest `? :`, which you met in [Transfer characteristics](#/m1-volt-3). Use `s[1]` first, then `s[0]` inside each branch:

```systemverilog
assign y = s[1] ? (s[0] ? d3 : d2)
                : (s[0] ? d1 : d0);
```

Trace `s = 2'b10`: `s[1]` is 1, so take the first branch. There `s[0]` is 0, so the answer is `d2`. Right, because 10 in binary is 2.

(The same mux can be built from three 2:1 muxes: two pick between `D0`/`D1` and `D2`/`D3` using `S0`, and a third picks between them using `S1`. Unit 6 builds it that way from copies of a module.)

```code
title: A 4:1 mux with nested ? :
lang: sv
hint: `s[1]` splits the inputs into two pairs: `d0 d1` and `d2 d3`.
hint: Inside each pair, `s[0]` chooses the first or second.
hint: `assign y = s[1] ? (s[0] ? d3 : d2) : (s[0] ? d1 : d0);`
Write `mux4`: `y` is `d0`, `d1`, `d2` or `d3` as the 2-bit select `s` is 0, 1, 2 or 3. The starter only looks at `s[0]`.

~~~starter
module mux4(input logic [1:0] s, input logic d0, d1, d2, d3,
            output logic y);
  assign y = s[0] ? d1 : d0;
endmodule
~~~
~~~check
logic [1:0] s; logic d0, d1, d2, d3, y;
mux4 dut(.s(s), .d0(d0), .d1(d1), .d2(d2), .d3(d3), .y(y));
initial begin
  for (int k = 0; k < 4; k++) begin
    for (int i = 0; i < 16; i++) begin
      s = k[1:0]; {d3, d2, d1, d0} = i[3:0]; #1
      `CHECK($sformatf("s=%0d data=%b%b%b%b", k, d3, d2, d1, d0), y, (({d3, d2, d1, d0} >> k) & 1'b1))
    end
  end
  $finish;
end
~~~
~~~solution
module mux4(input logic [1:0] s, input logic d0, d1, d2, d3,
            output logic y);
  assign y = s[1] ? (s[0] ? d3 : d2) : (s[0] ? d1 : d0);
endmodule
~~~
```

```quiz
You want to choose one of 8 data inputs. How many select bits do you need?

- [ ] 8, one for each input. :: One select bit per input would work as a one-hot code, but a mux uses the select as a binary number, so fewer bits are enough.
- [ ] 4, because 8 is twice 4. :: Four bits can name 16 inputs, which is more than needed. Each extra bit doubles the count, starting from 1 bit for 2 inputs.
- [x] 3, because 3 bits can name 8 values.
- [ ] 2, because a 4:1 mux has 2 and the pattern repeats. :: Two bits name only 4 values (00, 01, 10, 11), so they cannot reach 8 inputs.

> `N` inputs need `log2(N)` select bits, since `k` bits give `2^k` different patterns. For 8 inputs, `log2(8) = 3`, and the patterns 000 to 111 point at `D0` to `D7`. This is the same counting as the rows of a truth table.
```

## Step 5: Put it together

Real data paths move whole bytes. Combine the three ideas: a bus, a 2-bit select, and nested `? :`.

```code
title: An 8-bit 4:1 mux
lang: sv
hint: The data are 8-bit buses and the select is 2 bits. The `? :` works on the whole bus.
hint: Nest on `s[1]` then `s[0]`, as in Step 4.
hint: `assign y = s[1] ? (s[0] ? d3 : d2) : (s[0] ? d1 : d0);`
Write `mux4_8`: an 8-bit 4:1 mux. `y` is the 8-bit input numbered by `s`. The starter always picks `d0`.

~~~starter
module mux4_8(input logic [1:0] s, input logic [7:0] d0, d1, d2, d3,
              output logic [7:0] y);
  assign y = d0;
endmodule
~~~
~~~check
logic [1:0] s; logic [7:0] d0, d1, d2, d3, y;
mux4_8 dut(.s(s), .d0(d0), .d1(d1), .d2(d2), .d3(d3), .y(y));
initial begin
  d0 = 8'h11; d1 = 8'h22; d2 = 8'h44; d3 = 8'h88;
  s = 2'd0; #1 `CHECK("s=0", y, 8'h11)
  s = 2'd1; #1 `CHECK("s=1", y, 8'h22)
  s = 2'd2; #1 `CHECK("s=2", y, 8'h44)
  s = 2'd3; #1 `CHECK("s=3", y, 8'h88)
  d0 = 8'hA5; d1 = 8'h5A; d2 = 8'hFF; d3 = 8'h00;
  s = 2'd1; #1 `CHECK("s=1 new data", y, 8'h5A)
  s = 2'd2; #1 `CHECK("s=2 new data", y, 8'hFF)
  $finish;
end
~~~
~~~solution
module mux4_8(input logic [1:0] s, input logic [7:0] d0, d1, d2, d3,
              output logic [7:0] y);
  assign y = s[1] ? (s[0] ? d3 : d2) : (s[0] ? d1 : d0);
endmodule
~~~
```

A small processor part called a logic unit does one of several bitwise jobs on two inputs, and a mux picks the job. Build a tiny one. The bitwise operators on whole buses were in [Operators on whole buses](#/m2-gates-4).

```code
title: Pick a bitwise operation
lang: sv
hint: Compute the four results first: `a & b`, `a | b`, `a ^ b` and `~a`.
hint: Then pick one with `op`, using the same nested `? :` as the 4:1 mux.
hint: `assign y = op[1] ? (op[0] ? ~a : a ^ b) : (op[0] ? a | b : a & b);`
Write `logic_unit`. The 2-bit `op` chooses: 0 gives `a & b`, 1 gives `a | b`, 2 gives `a ^ b`, 3 gives `~a`.

~~~starter
module logic_unit(input logic [1:0] op, input logic [7:0] a, b,
                  output logic [7:0] y);
  assign y = a & b;
endmodule
~~~
~~~check
logic [1:0] op; logic [7:0] a, b, y;
logic_unit dut(.op(op), .a(a), .b(b), .y(y));
initial begin
  a = 8'b1100_1010; b = 8'b1010_0110;
  op = 2'd0; #1 `CHECK("op=0 and", y, 8'b1000_0010)
  op = 2'd1; #1 `CHECK("op=1 or", y, 8'b1110_1110)
  op = 2'd2; #1 `CHECK("op=2 xor", y, 8'b0110_1100)
  op = 2'd3; #1 `CHECK("op=3 not a", y, 8'b0011_0101)
  $finish;
end
~~~
~~~solution
module logic_unit(input logic [1:0] op, input logic [7:0] a, b,
                  output logic [7:0] y);
  assign y = op[1] ? (op[0] ? ~a : a ^ b) : (op[0] ? a | b : a & b);
endmodule
~~~
```

## Recap

- A mux connects one of several data inputs to the output. The select says which. `N` inputs need `log2(N)` select bits.
- The 2:1 mux is `Y = S'D0 + SD1`. Only one product is alive at a time.
- `assign y = s ? d1 : d0;` is a mux. On buses it is one mux per bit, all sharing the select.
- A 4:1 mux nests `? :` on `s[1]` then `s[0]`. It can also be built from NANDs or from tristate buffers on one wire.
