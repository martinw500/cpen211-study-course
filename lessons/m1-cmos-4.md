# Designing bigger CMOS gates

By the end of this lesson you can design a one-stage CMOS gate for any NOT-of-AND/OR expression, read a transistor schematic you have never seen, and build AND and OR as an inverting gate followed by a NOT.

## Step 1: A recipe for any inverting gate

[CMOS NAND and NOR](#/m1-cmos-3) showed two gates. The same two moves design many more:

1. **Pull-down first.** Write when `Y` should be **0**, using AND and OR of the inputs. Build that with nMOS: AND is series, OR is parallel. (An nMOS closes on a 1, so the network conducts exactly when the expression is 1.)
2. **Pull-up from the rule of conduction complements.** Same inputs, pMOS instead of nMOS, and swap every series for parallel and every parallel for series.

The gate then computes `Y = ~(expression)`.

Try it on the question from Lecture 2 (Sep 15), slide 85: "How do you build a three-input NOR gate?"

- `Y` = 0 when A **or** B **or** C is 1. So the pull-down is three nMOS in **parallel**.
- Swap: the pull-up is three pMOS in **series**, through two middle wires.

The lecture adds: "If I wanted just a two input nor then I would just eliminate the C part."

```code
title: From Lecture 2 (Sep 15), slide 85: a three-input NOR
lang: sv
hint: Pull-down: three nMOS, each joining `y` straight to `gnd`.
hint: Pull-up: a series chain from `vdd` to `m1` (gate `a`), `m1` to `m2` (gate `b`), `m2` to `y` (gate `c`).
hint: `pmos p1(m1, vdd, a); pmos p2(m2, m1, b); pmos p3(y, m2, c);`
Write the module `cmos_nor3`: `y` is 1 only when `a`, `b` and `c` are all 0.

~~~starter
module cmos_nor3(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2;
  nmos n1(y, gnd, a);
  nmos n2(y, gnd, b);
  nmos n3(y, gnd, c);
endmodule
~~~
~~~check
logic a, b, c; wire y;
cmos_nor3 dut(.a(a), .b(b), .c(c), .y(y));
integer i;
initial begin
  for (i = 0; i < 8; i = i + 1) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(~(a | b | c)))
  end
  $finish;
end
~~~
~~~solution
module cmos_nor3(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2;
  pmos p1(m1, vdd, a);
  pmos p2(m2, m1, b);
  pmos p3(y, m2, c);
  nmos n1(y, gnd, a);
  nmos n2(y, gnd, b);
  nmos n3(y, gnd, c);
endmodule
~~~
```

```quiz
A classmate says: "NOR has an OR in it, and OR means parallel, so a NOR's pMOS go in parallel." What goes wrong if you build a two-input NOR with **both** networks in parallel?

- [ ] Nothing: the gate still works, it just uses more power. :: Parallel pMOS conduct when **either** input is 0, and parallel nMOS when **either** is 1. With A ≠ B both conduct at once.
- [x] With A = 0, B = 1, P1 and N2 both close: a short (`x`).
- [ ] With A = 0, B = 0, no network conducts, so `Y` floats (`z`). :: With both inputs 0, both pMOS close, so the pull-up conducts and `Y` = 1. That row is fine.
- [ ] With A = 1, B = 1, the pMOS are too weak, so `Y` reads as `x`. :: Both inputs 1 open both pMOS. Only the pull-down conducts, giving a clean 0.

> The OR belongs to the **pull-down** (nMOS in parallel), because that network decides when `Y` = 0. The pull-up is its complement, so it is series. With both in parallel, an input of 0 1 closes P1 and N2 together: a short.
```

## Step 2: Why there is no one-stage AND

Look at what a rising input does to a one-stage CMOS gate. A 1 on a gate can only **close** an nMOS (a path to GND) and **open** a pMOS (cutting a path to VDD). So when an input goes from 0 to 1, the output can only fall or stay the same. It can never rise.

An AND gate needs the opposite: when its last input goes to 1, the output must rise to 1. A one-stage CMOS gate can't do that. Every one-stage CMOS gate is **inverting**.

The fix, from the lecture: "I start with a Nand. And then I add an inverter." An AND is a NAND followed by a NOT, and an OR is a NOR followed by a NOT. The lecture adds that this is why a NAND is cheaper than an AND: it doesn't need "these extra transistors".

```text
two-input AND = NAND (4 transistors) -> n -> NOT (2 transistors) -> Y
```

At transistor level you write both stages in one module, with a `wire n;` between them. The NOT is the [CMOS NOT gate](#/m1-cmos-2) with its gates on `n`: `pmos p4(y, vdd, n);` and `nmos n4(y, gnd, n);`.

```code
title: From DDCA Exercise 1.85 (b): a three-input AND
lang: sv
hint: First stage: a three-input NAND driving `n` (three parallel pMOS, three series nMOS through `m1` and `m2`).
hint: Second stage: a CMOS NOT from `n` to `y`.
hint: Stage 1 is `cmos_nand3` from the last lesson with `n` in place of `y`. Then `pmos p4(y, vdd, n); nmos n4(y, gnd, n);`
From DDCA Exercise 1.85: "Sketch a transistor-level circuit for the following CMOS gates. Use a minimum number of transistors. ... (b) three-input AND gate". Write the module `cmos_and3` with eight transistors: a NAND3 into a NOT.

~~~starter
module cmos_and3(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2, n;
  // NAND3: a, b, c -> n
  // NOT:   n -> y
endmodule
~~~
~~~check
logic a, b, c; wire y;
cmos_and3 dut(.a(a), .b(b), .c(c), .y(y));
integer i;
initial begin
  for (i = 0; i < 8; i = i + 1) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(a & b & c))
  end
  $finish;
end
~~~
~~~solution
module cmos_and3(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2, n;
  pmos p1(n, vdd, a);
  pmos p2(n, vdd, b);
  pmos p3(n, vdd, c);
  nmos n3(m2, gnd, c);
  nmos n2(m1, m2, b);
  nmos n1(n, m1, a);
  pmos p4(y, vdd, n);
  nmos n4(y, gnd, n);
endmodule
~~~
```

```code
title: From DDCA Exercise 1.85 (c): a two-input OR
lang: sv
hint: An OR is a NOR followed by a NOT. The NOR drives `n`.
hint: NOR: series pMOS from `vdd` through `m` to `n`, and two parallel nMOS from `n` to `gnd`.
hint: `pmos p1(m, vdd, a); pmos p2(n, m, b); nmos n1(n, gnd, a); nmos n2(n, gnd, b);` then the NOT from `n` to `y`.
From DDCA Exercise 1.85 (c): "two-input OR gate". Write the module `cmos_or2` with six transistors.

~~~starter
module cmos_or2(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m, n;
  // NOR: a, b -> n
  // NOT: n -> y
endmodule
~~~
~~~check
logic a, b; wire y;
cmos_or2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module cmos_or2(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m, n;
  pmos p1(m, vdd, a);
  pmos p2(n, m, b);
  nmos n1(n, gnd, a);
  nmos n2(n, gnd, b);
  pmos p3(y, vdd, n);
  nmos n3(y, gnd, n);
endmodule
~~~
```

## Step 3: Reading a mystery schematic

The recipe runs backwards too. To read a schematic, look at the pull-down and write when it conducts. That is when `Y` = 0.

From DDCA Exercise 1.88: "Write a truth table for the function performed by the gate in Figure 1.52. The truth table should have three inputs, A, B, and C." (Figure redrawn.)

```text
             VDD
        +-----+-----+
        |           |
   A --o[      B --o[         pull-up:   (A parallel B), then C in series
        |           |
        +-----+-----+
              |
         C --o[
              |
              +------------ Y
              |
        +-----+-----+
        |           |
   A ---[      C ---[         pull-down: (A series B), in parallel with C
        |           |
   B ---[           |
        |           |
        +-----+-----+
              |
             GND
```

```quiz
From DDCA Exercise 1.88: fill in the `Y` column for the rows ABC = 000, 001, 010, 011, 100, 101, 110, 111, in that order. Type the eight bits, such as `11110000`.

= 10101000
hint: The pull-down has two paths to GND: one through A **and** B in series, and one through C alone. `Y` = 0 whenever either path is closed.
hint: So `Y` = 0 when C = 1, and also when A = 1 and B = 1. Every other row is 1.
hint: The rows with C = 1 are 001, 011, 101, 111. The row 110 has A = B = 1.

> The pull-down conducts when `(A & B) | C` is 1, so `Y = ~((A & B) | C)`. Check the pull-up: it conducts when (A = 0 or B = 0) and C = 0, which is exactly when the pull-down doesn't. The column is 1, 0, 1, 0, 1, 0, 0, 0. This gate is called an AND-OR-INVERT (AOI).
```

Now build the redrawn figure and let the simulator confirm your table. The pull-down's series chain goes `gnd` to `md` (gate `b`), then `md` to `y` (gate `a`). The pull-up's parallel pair joins `vdd` to `mu`, and C joins `mu` to `y`.

```code
title: From DDCA Exercise 1.88: build Figure 1.52
lang: sv
hint: Pull-up: two pMOS from `vdd` to `mu` (gates `a` and `b`), then one pMOS from `mu` to `y` (gate `c`).
hint: Pull-down: `a` and `b` in series through `md`, and `c` on its own from `y` to `gnd`.
hint: `pmos pa(mu, vdd, a); pmos pb(mu, vdd, b); pmos pc(y, mu, c); nmos nb(md, gnd, b); nmos na(y, md, a); nmos nc(y, gnd, c);`
Write the module `fig152`, six transistors as in the drawing.

~~~starter
module fig152(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mu, md;
  pmos pa(mu, vdd, a);
  pmos pb(mu, vdd, b);
  pmos pc(y, mu, c);
endmodule
~~~
~~~check
logic a, b, c; wire y;
fig152 dut(.a(a), .b(b), .c(c), .y(y));
integer i;
initial begin
  for (i = 0; i < 8; i = i + 1) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(~((a & b) | c)))
  end
  $finish;
end
~~~
~~~solution
module fig152(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mu, md;
  pmos pa(mu, vdd, a);
  pmos pb(mu, vdd, b);
  pmos pc(y, mu, c);
  nmos nb(md, gnd, b);
  nmos na(y, md, a);
  nmos nc(y, gnd, c);
endmodule
~~~
```

## Step 4: Mixing series and parallel

[Course practice: gates](#/m1-gate-practice) had DDCA Exercise 1.75's OR-AND-INVERT (OAI) gate: `Y = ~((A | B) & C)`. Here is a new question built on it: make it one CMOS stage.

Use the recipe. `Y` = 0 when `(A | B) & C` is 1. Inside out: `A | B` is A and B in parallel. `& C` puts C in series with that pair.

```quiz
What is the **pull-up** network of the one-stage OAI gate `Y = ~((A | B) & C)`?

- [ ] pMOS A and B in parallel, and that pair in series with pMOS C. :: That copies the pull-down's shape onto pMOS. The rule of conduction complements swaps every series and parallel.
- [x] pMOS A and B in series, that pair in parallel with C.
- [ ] pMOS A, B and C all in series, so all three must be 0. :: Then `Y` = 1 only for A = B = C = 0. But for A = 1, B = 1, C = 0 the pull-down is open too, so `Y` would float.
- [ ] pMOS A, B and C all in parallel, so any 0 gives a 1. :: Then A = 0, B = 1, C = 1 closes pMOS A while the pull-down (B and C closed) also conducts: a short.

> Swap each connection. The parallel A, B pair becomes series, and "in series with C" becomes "in parallel with C". This pull-up conducts when (A = 0 and B = 0) or C = 0, which is exactly `~((A | B) & C)`. Six transistors, against ten for a two-stage OR (6) feeding a NAND (4).
```

```code
title: A one-stage CMOS OAI gate
lang: sv
hint: Pull-down: C from `gnd` to `md`, then A and B in parallel from `md` to `y`.
hint: Pull-up: A and B in series from `vdd` through `mu` to `y`, and C on its own from `vdd` to `y`.
hint: `nmos nc(md, gnd, c); nmos na(y, md, a); nmos nb(y, md, b); pmos pa(mu, vdd, a); pmos pb(y, mu, b); pmos pc(y, vdd, c);`
Write the module `cmos_oai`: `y = ~((a | b) & c)`, six transistors, one stage.

~~~starter
module cmos_oai(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mu, md;
  // pull-up: (a series b) parallel c
  // pull-down: (a parallel b) series c
endmodule
~~~
~~~check
logic a, b, c; wire y;
cmos_oai dut(.a(a), .b(b), .c(c), .y(y));
integer i;
initial begin
  for (i = 0; i < 8; i = i + 1) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(~((a | b) & c)))
  end
  $finish;
end
~~~
~~~solution
module cmos_oai(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mu, md;
  pmos pa(mu, vdd, a);
  pmos pb(y, mu, b);
  pmos pc(y, vdd, c);
  nmos nc(md, gnd, c);
  nmos na(y, md, a);
  nmos nb(y, md, b);
endmodule
~~~
```

## Step 5: Put it together

From DDCA Question 1.1, an interview question for digital design jobs: "Sketch a transistor-level circuit for a CMOS four-input NOR gate."

Use the recipe: `Y` = 0 when any input is 1, so four nMOS in parallel. The pull-up is four pMOS in series, with three middle wires.

```code
title: From DDCA Question 1.1: a four-input NOR
lang: sv
hint: Pull-down: four nMOS, each joining `y` to `gnd`, gates `a`, `b`, `c`, `d`.
hint: Pull-up: a chain `vdd` to `m1` (gate `a`), `m1` to `m2` (gate `b`), `m2` to `m3` (gate `c`), `m3` to `y` (gate `d`).
hint: `pmos p1(m1, vdd, a); pmos p2(m2, m1, b); pmos p3(m3, m2, c); pmos p4(y, m3, d);`
Write the module `cmos_nor4`. The check tries all 16 inputs.

~~~starter
module cmos_nor4(input logic a, b, c, d, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2, m3;
  // four pMOS in series, four nMOS in parallel
endmodule
~~~
~~~check
logic a, b, c, d; wire y;
cmos_nor4 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
integer i;
initial begin
  for (i = 0; i < 16; i = i + 1) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b", a, b, c, d), y, 1'(~(a | b | c | d)))
  end
  $finish;
end
~~~
~~~solution
module cmos_nor4(input logic a, b, c, d, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2, m3;
  pmos p1(m1, vdd, a);
  pmos p2(m2, m1, b);
  pmos p3(m3, m2, c);
  pmos p4(y, m3, d);
  nmos n1(y, gnd, a);
  nmos n2(y, gnd, b);
  nmos n3(y, gnd, c);
  nmos n4(y, gnd, d);
endmodule
~~~
```

```quiz
A closed transistor is not a perfect wire: it has some resistance, and resistances in series add up. In the four-input NOR, which output change is the **slowest**?

- [ ] `Y` falling, because four nMOS must all close to reach GND. :: The nMOS are in parallel. One closed nMOS is a full path to GND, and more closed ones only help.
- [ ] Both are equally fast, because the gate is complementary. :: Complementary means exactly one network conducts. It says nothing about how strong each path is.
- [x] `Y` rising, because current must pass four pMOS in a row.
- [ ] Neither, because CMOS outputs change the instant inputs do. :: Every gate takes time to charge or empty its output wire. A later unit measures this delay.

> To pull `Y` up, current from VDD must flow through all four series pMOS, and their resistances add. So the output charges up slowly. (pMOS are also slower than nMOS, which makes it worse.) That is one reason designers prefer NAND gates, whose series transistors are the faster nMOS, and avoid NOR gates with many inputs.
```

## Recap

- Recipe: write when `Y` = 0 as AND/OR of the inputs and build it with nMOS (AND = series, OR = parallel). The pull-up is pMOS with every series and parallel swapped.
- To read a schematic, write when the pull-down conducts. `Y` is the NOT of that.
- A one-stage CMOS gate is always inverting: a rising input can only pull the output down. AND is NAND then NOT, OR is NOR then NOT.
- Mixed gates like OAI and AOI fit in one stage and use fewer transistors than building them from separate gates.
- Long series chains are slow, so a NOR with many inputs pulls up slowly.
