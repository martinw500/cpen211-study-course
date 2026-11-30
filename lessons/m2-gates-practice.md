# Course practice: gates, schematics and wires

Questions from the course's own material, plus a few new ones, on everything in this unit: schematics, bubble pushing, NAND-only circuits, gate primitives, two drivers on one wire, and operators on buses. Take your time and use the hints.

## From the textbook

DDCA Exercises 2.7, 2.9 and 2.11 ask you to sketch a "reasonably simple" circuit for each function you got by minimizing the truth tables of Exercise 2.1 (that is Exercise 2.5). The page cannot check a drawing, so each one is a gate-primitive module, checked on every input row. Both truth tables below are from Figure 2.80.

```text
(a)  A B | Y        (b)  A B C | Y
     0 0 | 1             0 0 0 | 1
     0 1 | 0             0 0 1 | 0
     1 0 | 1             0 1 0 | 0
     1 1 | 1             0 1 1 | 0
                         1 0 0 | 0
                         1 0 1 | 0
                         1 1 0 | 0
                         1 1 1 | 1
```

The minimized equations are `Y = A + B'` for (a) and `Y = A'B'C' + ABC` for (b). Remember that gate primitives need `output wire` and internal `wire`s.

```code
title: From DDCA Exercise 2.9(a): NOT, AND, OR only
lang: sv
hint: `Y = A + B'` needs one NOT gate and one OR gate.
hint: Make `nb` from `b` with `not`, then OR it with `a`.
hint: `not g1(nb, b);` `or g2(y, a, nb);`
From DDCA Exercise 2.9: "Repeat Exercise 2.7 using only NOT gates and AND and OR gates." Build function (a), `Y = A + B'`, with primitives. The starter has only the NOT gate.

~~~starter
module ex29a(input logic a, b, output wire y);
  wire nb;
  not g1(nb, b);
endmodule
~~~
~~~check
logic a, b; wire y;
ex29a dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module ex29a(input logic a, b, output wire y);
  wire nb;
  not g1(nb, b);
  or g2(y, a, nb);
endmodule
~~~
```

```code
title: From DDCA Exercise 2.9(b): NOT, AND, OR only
lang: sv
hint: `Y = A'B'C' + ABC` has two three-input ANDs and one OR. The first AND needs `a`, `b` and `c` inverted.
hint: Make `na`, `nb` and `nc` with `not`. Then `and g4(p, na, nb, nc);` and `and g5(q, a, b, c);`.
hint: Finish with `or g6(y, p, q);`
Build function (b), `Y = A'B'C' + ABC`, using only `not`, `and` and `or` primitives. The starter is only the three NOT gates.

~~~starter
module ex29b(input logic a, b, c, output wire y);
  wire na, nb, nc, p, q;
  not g1(na, a);
  not g2(nb, b);
  not g3(nc, c);
endmodule
~~~
~~~check
logic a, b, c; wire y;
ex29b dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (~a & ~b & ~c | a & b & c))
  end
  $finish;
end
~~~
~~~solution
module ex29b(input logic a, b, c, output wire y);
  wire na, nb, nc, p, q;
  not g1(na, a);
  not g2(nb, b);
  not g3(nc, c);
  and g4(p, na, nb, nc);
  and g5(q, a, b, c);
  or g6(y, p, q);
endmodule
~~~
```

```code
title: From DDCA Exercise 2.11(a): NOT, NAND, NOR only
lang: sv
hint: A NAND's other face is an OR with a bubble on **each** input. Write `A + B'` as `(A')' + B'`: an OR of two inverted signals, `A'` and `B`.
hint: So `A + B' = (A'B)'`. That is a NAND of `A'` and `B`.
hint: `not g1(na, a);` `nand g2(y, na, b);`
From DDCA Exercise 2.11: "Repeat Exercise 2.7 using NOT gates and NAND and NOR gates." Build function (a), `Y = A + B'`, using one `not` and one `nand`, and no `or`. The starter has the right pieces, but one input of the NAND is wrong.

~~~starter
module ex211a(input logic a, b, output wire y);
  wire na;
  not g1(na, a);
  nand g2(y, a, b);
endmodule
~~~
~~~check
logic a, b; wire y;
ex211a dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module ex211a(input logic a, b, output wire y);
  wire na;
  not g1(na, a);
  nand g2(y, na, b);
endmodule
~~~
```

```code
title: From DDCA Exercise 2.15(a): a circuit for the simplified equation
lang: sv
hint: Exercise 2.13(a) is `Y = AC + A'B'C`. Factor out `C`: `C(A + A'B')`, and `A + A'B' = A + B'`.
hint: `Y = C(A + B')`. That is a NOT, an OR and an AND.
hint: `not g1(nb, b);` `or g2(t, a, nb);` `and g3(y, t, c);`
From DDCA Exercise 2.15: "Sketch a reasonably simple combinational circuit implementing each of the functions from Exercise 2.13." Function (a) is `Y = AC + A'B'C`. Simplify it, then build it with three primitives.  The starter has only the NOT gate.

~~~starter
module ex215a(input logic a, b, c, output wire y);
  wire nb, t;
  not g1(nb, b);
endmodule
~~~
~~~check
logic a, b, c; wire y;
ex215a dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (a & c | ~a & ~b & c))
  end
  $finish;
end
~~~
~~~solution
module ex215a(input logic a, b, c, output wire y);
  wire nb, t;
  not g1(nb, b);
  or g2(t, a, nb);
  and g3(y, t, c);
endmodule
~~~
```

From DDCA Exercise 2.49: "Design the pull-down network of a transistor-level gate directly from the equations below. Then, apply De Morgan's theorem to the equations and draw the pull-up network using that rewritten equation. Also, state the numbers of transistors used. Do not forget to draw (and count) the inverters needed to complement the inputs, if needed." The page cannot check a drawing, so each part asks you to count. The gate's output is the **whole** expression with a bar on it: the pull-down network turns on when the part inside the bar is 1. Recall [Designing bigger CMOS gates](#/m1-cmos-4): nMOS in series is AND, nMOS in parallel is OR, and the pull-up network is the dual. An inverter costs two transistors.

For (a), `W = (A + BC + C'D)'`: the pull-down network is `A` in parallel with (`B` in series with `C`) in parallel with (`C'` in series with `D`). That is 5 nMOS. The pull-up network by De Morgan is `W = A'(B' + C')(C + D')`, which is 5 pMOS: `A` in series with (`B` parallel `C`) in series with (`C'` parallel `D`).

```quiz
From DDCA Exercise 2.49(a), `W = (A + BC + C'D)'`: how many transistors in total, counting the 5 nMOS, the 5 pMOS above, and the inverter for `C'`? Type the number.

= 12
hint: 5 nMOS plus 5 pMOS is 10.
hint: Add 2 transistors for the one inverter that makes `C'`.

> 5 + 5 + 2 = 12. Only `C` is needed in its complement form, so one inverter is enough.
```

```quiz
From DDCA Exercise 2.49(b), `X = (A'(B + C + D) + AD')'`. The pull-down network has 6 nMOS (`A'` in series with `B`, `C`, `D` in parallel is 4, and `A` in series with `D'` is 2). The pull-up network by De Morgan also has 6 pMOS. How many transistors in total, once you add the inverters for `A'` and `D'`? Type the number.

= 16
hint: 6 nMOS plus 6 pMOS is 12.
hint: Two inverters (one for `A'`, one for `D'`) cost 4 transistors.

> 6 + 6 + 2 x 2 = 16. The two inverters are shared by the pull-down and pull-up networks.
```

## From the lectures

```quiz
From Lecture 3 (Sep 17), structural SystemVerilog. Here is the module `nand3`:

~~~systemverilog
module nand3(input logic a, b, c, output logic y);
  logic n1;                   // internal signal
  and3 andgate(a, b, c, n1);  // instance of and3 named 'andgate'
  inv inverter(n1, y);        // instance of inv named 'inverter'
endmodule
~~~

`and3` has ports `(a, b, c, y)` and `inv` has ports `(a, y)`, in that order. What is the wire `n1`?

- [ ] An input of `nand3`, because it is listed inside the module. :: Inputs are listed in the port list of `nand3`. `n1` is declared inside, so it is internal.
- [x] The output of the AND, which is also the input of the inverter.
- [ ] A copy of `y`, so `y` and `n1` always carry the same bit. :: `n1` is the AND result and `y` is its inverse. They are opposites.
- [ ] The output of the inverter, since `inverter(n1, y)` lists it first. :: In `inv`, the ports are `(a, y)`: the input first, then the output. So `n1` goes into the input.

> The signals in an instance line connect to the ports in order. `and3 andgate(a, b, c, n1)` sends `n1` to the output `y` of `and3`, and `inv inverter(n1, y)` sends `n1` to the input `a` of `inv`. A NAND is an AND followed by a NOT.
```

This is structural: you build a module from copies of other modules. A later lesson ([Hierarchy and testbenches](#/m2-hier-1)) teaches how to write these lines yourself.

```quiz
From Lecture 3 (Sep 17), concatenation (retrieval from [Bytes, words and big powers of two](#/m1-num-4)). `assign y = {a[2:1], {3{b[0]}}, a[0], 6'b100_010};` and `y` is 12 bits wide. With `a = 3'b110` and `b = 3'b001`, what is `y`? Type the 12 bits (no spaces needed).

= 111110100010
hint: `a[2:1]` is the top two bits of `a`, which are `11`.
hint: `{3{b[0]}}` is three copies of `b[0]`, which is 1, so `111`. Then `a[0]` is `0`, then `100010`.

> `a[2:1] = 11`, three copies of `b[0] = 1` give `111`, `a[0] = 0`, and `6'b100_010` ends it: 11 + 111 + 0 + 100010 = `111110100010`. That is 2 + 3 + 1 + 6 = 12 bits.
```

## New questions

```quiz
In the drawing, which of the inputs `A`, `B` and `C` always carry the same bit as the output wire `P`? Select all that apply.

~~~text
A ──────┬────── P
        │
B ──────┼────── Q
        │
C ──────┘
~~~

- [x] `A` :: Yes. `A` runs straight through to `P`: they are one wire.
- [ ] `B` :: `B` crosses the vertical wire in a plus shape. A crossing never connects, and `B` goes on to `Q`.
- [x] `C` :: Yes. `C`'s wire ends on the vertical wire, and the vertical wire ends on `A`'s wire at a T. A T junction always connects.

> A T junction connects and a crossing does not. The vertical wire joins `A`'s wire (at the T) and `C` (where `C` ends on it), so `A`, `C` and `P` are one wire. `B` and `Q` are a second, separate wire.
```

```quiz
A shared wire `bus` has three tristate buffers, with enables `en1 = 1`, `en2 = 1` and `en3 = 0`. Buffer 1 drives 1, buffer 2 drives 0, and buffer 3 drives 1. What does a `wire` show for `bus` in the simulator?

- [ ] `1`, because two of the three data inputs are 1. :: A wire does not vote. Only the enabled buffers count, and buffer 3 is off.
- [ ] `0`, because the last enabled buffer in the list wins. :: Nothing in a wire gives the last driver priority. Enabled drivers that disagree fight.
- [x] `x`, because two enabled buffers disagree.
- [ ] `z`, because one of the buffers is switched off. :: A floating buffer is ignored. The wire floats only if every buffer is off.

> Buffer 3 is off (`z`) and is ignored. Buffers 1 and 2 both drive a value, and the values differ, so the result is `x`. The rule is exactly one enabled buffer at a time.
```

```quiz
`a = 4'b1101` and `b = 4'b0110`. What is the **bitwise** `a & b`? Type the four bits.

= 0100
hint: AND each column on its own: 1 and 0, 1 and 1, 0 and 1, 1 and 0.
hint: Only the column where both are 1 gives a 1.

> Column by column, `1101 & 0110 = 0100`. The result is a 4-bit bus.
```

```quiz
With the same `a = 4'b1101`, what is the **reduction** `&a`? Type the one bit.

= 0
hint: `&a` ANDs every bit of `a` together, down to one bit.
hint: `a` has a 0 in it, so what happens to the whole AND?

> `1 & 1 & 0 & 1 = 0`. One 0 anywhere makes a reduction AND 0. Compare it with the bitwise `a & b` from the last question: a bus there, one bit here.
```
