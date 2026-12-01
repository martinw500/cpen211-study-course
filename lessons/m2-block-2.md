# Logic from multiplexers

```video
vOFeSu6Zr94 | Implementation of Boolean Function using Multiplexers · Neso Academy · 9 min
HEluMErB3-s | Logical Expression from Multiplexer · Neso Academy · 6 min
```

By the end of this lesson you can build any small Boolean function from one multiplexer, shrink that mux by putting a variable on its data inputs, and read the function a mux circuit computes.

## Step 1: A mux is a lookup table

A [multiplexer](#/m2-block-1) picks the data input numbered by its select. So put the **inputs of a function on the select** and the **truth table's output column on the data inputs**. The select picks a row, and the data input for that row holds the answer.

Take `Y = AB'`. Its truth table has one 1, on the row `A=1, B=0`. Use a 4:1 mux with `S1 = A` and `S0 = B`. Row 10 is data input `D2`, so `D2 = 1` and the rest are 0:

```text
A B | Y        mux input   wired to
0 0 | 0        D0 (00)     0
0 1 | 0        D1 (01)     0
1 0 | 1        D2 (10)     1
1 1 | 0        D3 (11)     0
```

No gates at all: just a mux and the constants 0 and 1. Written with the nested `? :` from [Multiplexers](#/m2-block-1), `A` is the outer choice and `B` the inner one:

```systemverilog
assign y = a ? (b ? 1'b0 : 1'b1)    // A=1: B=1 is D3, B=0 is D2
             : (b ? 1'b0 : 1'b0);   // A=0: D1 and D0
```

The data inputs here are the constants `1'b0` and `1'b1`, read straight off the truth table column.

```code
title: A function as a lookup table
lang: sv
hint: Read the table as four data inputs, in the order 00, 01, 10, 11.
hint: `a` is the outer choice and `b` the inner. The four constants are 1, 0, 1, 1.
hint: `assign y = a ? (b ? 1'b1 : 1'b1) : (b ? 1'b0 : 1'b1);`
Write `lookup`: the output column of the table below is the data inputs of a 4:1 mux, with `a` and `b` as the select. Use only constants on the data inputs.

~~~text
A B | Y
0 0 | 1
0 1 | 0
1 0 | 1
1 1 | 1
~~~

~~~starter
module lookup(input logic a, b, output logic y);
  assign y = 1'b0;
endmodule
~~~
~~~check
logic a, b, y;
lookup dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module lookup(input logic a, b, output logic y);
  assign y = a ? (b ? 1'b1 : 1'b1) : (b ? 1'b0 : 1'b1);
endmodule
~~~
```

```quiz
You want a 3-input function from one mux used as a lookup table, with all three inputs on the select. Its truth table has three 1s and five 0s. What do you need?

- [x] An 8:1 mux, with three inputs tied to 1.
- [ ] A 4:1 mux, with the three 1s on three data inputs. :: Three select bits are needed to name eight rows. A 4:1 mux has only two select bits and four data inputs, so it cannot hold eight rows.
- [ ] An 8:1 mux and an OR gate to combine the three 1 rows. :: The mux already picks the single row for the inputs. It needs no OR, since the constants on its data inputs are the answers.
- [ ] A 3:1 mux, since there are three 1s. :: The number of 1s does not set the mux size. The number of input rows, 2^3 = 8, does.

> Three inputs mean 2^3 = 8 rows, and a mux with three select bits has eight data inputs (an 8:1 mux). Each data input is tied to its row's answer, here three of them to 1 and five to 0.
```

## Step 2: Half the size

An 8:1 mux for a 3-input function is wasteful: half of its data inputs just copy the same constants. You can do it with a mux **half the size**, by putting only two variables on the select and the third on the data inputs.

Use `Y = AB + BC + A'B'C'` (the function of DDCA Examples 2.12 and 2.13). Its truth table has 1s on rows 000, 011, 110 and 111:

```text
A B C | Y
0 0 0 | 1  ┐ A B = 00:  Y is 1 when C=0, 0 when C=1   →   Y = C'
0 0 1 | 0  ┘
0 1 0 | 0  ┐ A B = 01:  Y is 0 when C=0, 1 when C=1   →   Y = C
0 1 1 | 1  ┘
1 0 0 | 0  ┐ A B = 10:  Y is 0 and 0                  →   Y = 0
1 0 1 | 0  ┘
1 1 0 | 1  ┐ A B = 11:  Y is 1 and 1                  →   Y = 1
1 1 1 | 1  ┘
```

Put `A` and `B` on the select of a 4:1 mux. For each pair of rows, the data input is whatever `Y` does as `C` changes: `C'`, `C`, 0 or 1. Those are the only four possibilities for one variable. Then:

```systemverilog
assign y = a ? (b ? 1'b1 : 1'b0) : (b ? c : ~c);
```

A 4:1 mux plus one inverter replaces the 8:1 mux. For a 2-input function the same trick works one size down: one variable on the select of a 2:1 mux, the other on its data inputs.

```code
title: A 3-input function on a 4:1 mux
lang: sv
hint: `a` and `b` are the select. Take each data input from the table above.
hint: A=0,B=0 gives `~c`. A=0,B=1 gives `c`. A=1,B=0 gives 0. A=1,B=1 gives 1.
hint: `assign y = a ? (b ? 1'b1 : 1'b0) : (b ? c : ~c);`
Write `fn3`: `Y = AB + BC + A'B'C'`, using `a` and `b` as the select of a nested `? :` and only `c`, `~c`, `1'b0` or `1'b1` as the data inputs.

~~~starter
module fn3(input logic a, b, c, output logic y);
  assign y = a ? (b ? 1'b1 : 1'b0) : (b ? 1'b0 : 1'b0);
endmodule
~~~
~~~check
logic a, b, c, y;
fn3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (a&b | b&c | ~a&~b&~c))
  end
  $finish;
end
~~~
~~~solution
module fn3(input logic a, b, c, output logic y);
  assign y = a ? (b ? 1'b1 : 1'b0) : (b ? c : ~c);
endmodule
~~~
```

```quiz
In the same function, look at the pair of rows `A=0, B=1`: `Y = 0` when `C = 0` and `Y = 1` when `C = 1`. What goes on that data input? Type it.

= C
hint: The output copies `C`: it is 0 when `C` is 0 and 1 when `C` is 1.
hint: Not `C'`, because `C'` would be 1 when `C` is 0.

> When `Y` equals `C` for both rows, the data input is just the wire `C`. The four possibilities are `0` (both rows 0), `1` (both rows 1), `C` (same as C) and `C'` (opposite to C).
```

## Step 3: Reading a mux circuit

You can also go the other way: look at a mux circuit and say what function it computes. From DDCA Exercise 2.39: *Write a minimized Boolean equation for the function performed by the circuit in Figure 2.87.* The figure, redrawn:

```text
            C, D (select)                A (select)
               |                            |
          ┌────┴────┐                   ┌───┴───┐
  1  ──── 00        │                   │       │
  0  ──── 01   4:1  ├───────────── 0 ───┤  2:1  ├── Y
  0  ──── 10   mux  │                   │  mux  │
  1  ──── 11        │            1 ──── 1       │
          └─────────┘            (1)    └───────┘
```

The 4:1 mux has `1` on the inputs for `CD = 00` and `11`, and `0` on `01` and `10`. The 2:1 mux has the 4:1 mux's output on its `0` input and the constant 1 on its `1` input.

Work from the left. The 4:1 mux gives 1 for `CD = 00` and `CD = 11`, so its output is `C'D' + CD`. The 2:1 mux then picks that when `A = 0`, and 1 when `A = 1`. So `Y = A'(C'D' + CD) + A(1)`. By the simplification theorem `X + X'P = X + P` from [Simplifying an equation](#/m2-bool-5), the `A'` can be dropped.

```quiz
From DDCA Exercise 2.39 (above): what is the minimized equation for `Y`? Type it with `'` for a bar.

= A + C'D' + CD
= A + CD + C'D'
= C'D' + CD + A
= CD + C'D' + A
hint: When `A = 1` the 2:1 mux outputs 1, so `A` is one term.
hint: When `A = 0` the 4:1 mux decides. It is 1 for `CD = 00` and `CD = 11`.

> `Y = A + C'D' + CD`. When `A = 1`, `Y = 1` whatever `C` and `D` are. When `A = 0`, `Y` is 1 only if `C` and `D` are equal. `C'D' + CD` is the XNOR of C and D.
```

```code
title: Write the circuit as drawn
lang: sv
hint: The 4:1 mux has `{c, d}` as its select, so nest `c` then `d`.
hint: Its data inputs are 1, 0, 0, 1 for `CD` = 00, 01, 10, 11. The 2:1 mux then chooses with `a`.
hint: `assign y = a ? 1'b1 : (c ? (d ? 1'b1 : 1'b0) : (d ? 1'b0 : 1'b1));`
Write `fig287` as the figure shows: a 4:1 mux on `c` and `d` feeding the `0` input of a 2:1 mux chosen by `a`, whose `1` input is the constant 1. The check compares all 8 input rows with the equation you just found.

~~~starter
module fig287(input logic a, c, d, output logic y);
  assign y = a;
endmodule
~~~
~~~check
logic a, c, d, y;
fig287 dut(.a(a), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, c, d} = i[2:0]; #1
    `CHECK($sformatf("a=%b c=%b d=%b", a, c, d), y, (a | ~c&~d | c&d))
  end
  $finish;
end
~~~
~~~solution
module fig287(input logic a, c, d, output logic y);
  assign y = a ? 1'b1 : (c ? (d ? 1'b1 : 1'b0) : (d ? 1'b0 : 1'b1));
endmodule
~~~
```

## Step 4: Put it together

From DDCA Exercise 2.41: *Implement the function from Figure 2.80(b) using (a) an 8:1 multiplexer, (b) a 4:1 multiplexer and one inverter, (c) a 2:1 multiplexer and two other logic gates.*

Figure 2.80(b) is this truth table. `Y` is 1 only on the rows `000` and `111`, so `Y = A'B'C' + ABC`:

```text
A B C | Y
0 0 0 | 1
0 0 1 | 0
0 1 0 | 0
0 1 1 | 0
1 0 0 | 0
1 0 1 | 0
1 1 0 | 0
1 1 1 | 1
```

The three parts use Steps 1 and 2. Each is a mux made from `? :`. The check compares every row with the table.

```code
title: 2.41(a) An 8:1 mux
lang: sv
hint: All three inputs are on the select, so every data input is a constant.
hint: Only the `000` and `111` data inputs are 1. Nest `a`, then `b`, then `c`.
hint: `assign y = a ? (b ? (c ? 1'b1 : 1'b0) : 1'b0) : (b ? 1'b0 : (c ? 1'b0 : 1'b1));`
Write `ex241a`: an 8:1 mux. `a`, `b` and `c` are the select, and the data inputs are only constants.

~~~starter
module ex241a(input logic a, b, c, output logic y);
  assign y = a ? 1'b0 : 1'b0;
endmodule
~~~
~~~check
logic a, b, c, y;
ex241a dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (i == 0 || i == 7))
  end
  $finish;
end
~~~
~~~solution
module ex241a(input logic a, b, c, output logic y);
  assign y = a ? (b ? (c ? 1'b1 : 1'b0) : 1'b0) : (b ? 1'b0 : (c ? 1'b0 : 1'b1));
endmodule
~~~
```

```code
title: 2.41(b) A 4:1 mux and one inverter
lang: sv
hint: Put `a` and `b` on the select. For each pair of rows, `Y` follows `C`, `C'`, 0 or 1.
hint: For `AB = 00`, `Y` is `C'`. For `AB = 11`, `Y` is `C`. For `01` and `10`, it is 0.
hint: `assign y = a ? (b ? c : 1'b0) : (b ? 1'b0 : ~c);`
Write `ex241b`: a 4:1 mux with `a` and `b` on the select. Its data inputs may be `c`, `~c` (the one inverter), `1'b0` or `1'b1`.

~~~starter
module ex241b(input logic a, b, c, output logic y);
  assign y = a ? (b ? c : 1'b0) : 1'b0;
endmodule
~~~
~~~check
logic a, b, c, y;
ex241b dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (i == 0 || i == 7))
  end
  $finish;
end
~~~
~~~solution
module ex241b(input logic a, b, c, output logic y);
  assign y = a ? (b ? c : 1'b0) : (b ? 1'b0 : ~c);
endmodule
~~~
```

For part (c), put only `A` on the select. When `A = 0`, `Y = B'C'` (1 only for `BC = 00`), which is the NOR of `B` and `C`. When `A = 1`, `Y = BC`, which is the AND. Those are the two other gates.

```code
title: 2.41(c) A 2:1 mux and two gates
lang: sv
hint: With `a` as the select there are two data inputs: one for `A = 0` and one for `A = 1`.
hint: For `A = 0` it is 1 only when `b` and `c` are both 0. For `A = 1` it is 1 only when both are 1.
hint: `assign y = a ? (b & c) : ~(b | c);`
Write `ex241c`: one 2:1 mux (`a ? ... : ...`) whose data inputs are two gates on `b` and `c`.

~~~starter
module ex241c(input logic a, b, c, output logic y);
  assign y = a ? (b & c) : 1'b0;
endmodule
~~~
~~~check
logic a, b, c, y;
ex241c dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (i == 0 || i == 7))
  end
  $finish;
end
~~~
~~~solution
module ex241c(input logic a, b, c, output logic y);
  assign y = a ? (b & c) : ~(b | c);
endmodule
~~~
```

## Recap

- A mux is a lookup table: put the function's inputs on the select and its output column on the data inputs. No gates are needed.
- To halve the mux, keep one variable off the select. For each pair of rows the data input is `0`, `1`, that variable or its complement.
- To read a mux circuit, start at the inputs, write what each mux outputs, and combine. For Exercise 2.39 that gave `Y = A + C'D' + CD`.
- One function can be built many ways (8:1, 4:1 plus an inverter, 2:1 plus gates). They all give the same truth table.
