# From an equation to a schematic

```video
8E2ozWUCLgY | Drawing Logic Gates From Boolean Expressions | Important Questions 4 | Digital Electronics · ENGINEERING TUTORIAL · 8 min
```

By the end of this lesson you can read and draw a gate schematic, count its cost, and describe it in SystemVerilog with one named signal for every wire between gates.

A **schematic** is a drawing of a circuit: gates as shapes, wires as lines. The video draws gates for equations. Here we also write each drawing as code.

## Step 1: The rules for drawing wires

A schematic is only useful if everyone reads it the same way. The course uses a few rules:

- Inputs go on the left, outputs on the right, and signals flow left to right.
- Where one wire **ends on** another wire, that is a **T junction**, and the wires are **always connected**.
- Where two wires **cross** in a plus shape, they are **never connected**. Do not draw a dot at a crossing. A smudged photocopy can fake a dot, and then the circuit reads wrong. The instructor's advice: do not trust dots.
- Recall rule 2 from [From a sentence to an equation](#/m2-bool-1): every wire is either an input or is driven by exactly **one** gate output.

```text
Drawing 1                 Drawing 2

      B                         B
      │                         │
A ────┼──── C             A ────┴──── C
      │
      D
```

In Drawing 1 the vertical wire passes over the horizontal one. A and C are one wire, and B and D are another. In Drawing 2 the wire from B ends on the A to C wire, so A, B and C are all one wire.

```quiz
Which statement about the two drawings above is true?

- [ ] In both drawings, B is connected to A, because the wires touch. :: In Drawing 1 the wires only cross. Crossing wires never connect, so B is not joined to A there.
- [x] In Drawing 2 B is connected to A, but in Drawing 1 it is not.
- [ ] In Drawing 1 B is connected to A only if someone draws a dot. :: A dot on a crossing is the very thing the rules tell you not to trust. The drawing's shape decides, not a dot.
- [ ] In neither drawing is B connected to A, because B is a different input. :: B is not a separate wire in Drawing 2. The T junction joins it to the A to C wire, so they carry the same bit.

> A T junction (a wire ending on another wire) always connects. A plain crossing never does. That is why you should draw a T where you want a connection, and a clean crossing where you do not.
```

From here on, a gate is drawn as a box with its name inside. Each wire that ends on the box's left edge goes into its own input pin. The wire leaving the right edge is the output. Wires that end on a box are not joined to each other.

The junction rules and the one-driver rule work together. Here the output of the top NOT gate runs down and **crosses** the output wire of the bottom NOT gate:

```text
     ┌─────┐
A ───┤ NOT ├────┐
     └─────┘    │
     ┌─────┐    │
B ───┤ NOT ├────┼──── Y
     └─────┘    │
                └──── Z
```

```quiz
Does the drawing above break the one-driver rule?

- [ ] Yes. The two NOT outputs touch where the wires cross, so `Y` has two drivers. :: Crossing wires never connect. The top gate's wire passes over `Y` without touching it.
- [x] No. `Y` is driven only by the bottom NOT, and `Z` only by the top one.
- [ ] Yes. A gate output may not change direction, so the bend joins it to `Y`. :: A bend is just one wire turning a corner. It joins nothing new.
- [ ] No, but only if someone draws a dot at the crossing to show it is safe. :: A dot at a crossing is exactly what you must not draw or trust. Without it the wires are already separate.

> The plus shape is a crossing, so the two output wires are separate: `Y` = `B'` and `Z` = `A'`, one driver each. If the top wire instead **ended** on the `Y` wire in a T, the two outputs would be joined, and that breaks the rule. [Two drivers on one wire](#/m2-gates-3) shows what happens then.
```

## Step 2: Two-level logic: ANDs then one OR

Any equation written as a sum of products (the form you met in [Boolean equations](#/m2-bool-1)) draws the same way: one AND gate per product, all feeding one OR gate. Because there are two layers of gates, it is called **two-level logic**. A NOT gate on an input is not counted as a level.

Here is `Y = AB' + CDE`:

```text
               ┌─────┐
A ─────────────┤     │
               │ AND ├───┐
B ──[NOT]──────┤     │   │   ┌─────┐
               └─────┘   └───┤     │
                             │ OR  ├─── Y
               ┌─────┐   ┌───┤     │
C ─────────────┤     │   │   └─────┘
D ─────────────┤ AND ├───┘
E ─────────────┤     │
               └─────┘
```

The first AND gets `A` and the inverted `B`. The second AND is a three-input gate for `C`, `D` and `E`. (`[NOT]` is a one-input NOT gate drawn small.) In SystemVerilog the whole drawing is one line, because `&` goes before `|` ([precedence](#/m2-bool-1)):

```systemverilog
assign y = a & ~b | c & d & e;
```

```code
title: Two-level logic from an equation
lang: sv
hint: There are two products, so two AND gates feed one OR gate.
hint: `A'B` is `~a & b`, and `BC'D` is `b & ~c & d`. Join the products with `|`.
hint: `assign y = ~a & b | b & ~c & d;`
Write the module `two_level` for `Y = A'B + BC'D`. The starter is wrong: it ANDs the two products instead of ORing them.

~~~starter
module two_level(input logic a, b, c, d, output logic y);
  assign y = (~a & b) & (b & ~c & d);
endmodule
~~~
~~~check
logic a, b, c, d, y;
two_level dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b", a, b, c, d), y, (~a & b | b & ~c & d))
  end
  $finish;
end
~~~
~~~solution
module two_level(input logic a, b, c, d, output logic y);
  assign y = ~a & b | b & ~c & d;
endmodule
~~~
```

```quiz
A schematic has three AND gates, and their outputs all go into one OR gate. Which equation is it?

- [ ] `Y = (A + B)(C + D)(E + F)` :: That is OR gates feeding one AND gate, the opposite order.
- [x] `Y = AB + CD + EF`
- [ ] `Y = ABCDEF` :: That would be one big AND gate. Here the ANDs are separate and joined by an OR.
- [ ] `Y = A + B + C + D + E + F` :: Here the inputs go into AND gates first. A plain OR of all six would have no AND gates in it.

> ANDs first, then one OR, is a sum of products. Each AND is one product term and the OR adds them up.
```

## Step 3: From a drawing to code

[Building gates from other gates](#/m1-gate-5) showed that a wire between two gates needs its own name, declared with `logic`. The new skill here is to start from a drawing and give **every** gate-to-gate wire a name.

Take this circuit. It is the "carry" part of Lab 2's adder, but you only need to read the wiring:

```text
     ┌─────┐
a ───┤     │
     │ XOR ├── p ──┐   ┌─────┐
b ───┤     │       └───┤     │
     └─────┘           │ AND ├── q ──┐
c ─────────────────────┤     │       │   ┌─────┐
                       └─────┘       └───┤     │
                                         │ OR  ├─── y
     ┌─────┐                         ┌───┤     │
a ───┤     │                         │   └─────┘
     │ AND ├── g ────────────────────┘
b ───┤     │
     └─────┘
```

The inputs `a` and `b` are drawn twice to keep the picture tidy. Both copies are the same input wire. There are four gates and three internal wires, `p`, `q` and `g`. Write one `assign` per gate, with the gate's output wire on the left:

```systemverilog
logic p, q, g;
assign p = a ^ b;
assign q = p & c;
assign g = a & b;
assign y = q | g;
```

Read the drawing from the right to find the output, or from the left to follow the signals. Either way, each gate becomes one `assign`.

```text
     ┌─────┐
a ───┤     │
     │ XOR ├── n1 ──┐   ┌─────┐
b ───┤     │        └───┤     │
     └─────┘            │ AND ├── n2 ──[NOT]── y
c ──────────────────────┤     │
                        └─────┘
```

```code
title: Name every wire
lang: sv
hint: There are three gates, so you need three `assign` lines. The wire names are `n1`, `n2` and `y`.
hint: `n1` is the XOR of `a` and `b`. `n2` is the AND of `n1` and `c`. `y` is the NOT of `n2`.
hint: `assign n1 = a ^ b;` then `assign n2 = n1 & c;` then `assign y = ~n2;`
Describe the circuit drawn above, one `assign` per gate. The check looks at your internal wires `n1` and `n2` as well as the output.

~~~starter
module three_gates(input logic a, b, c, output logic y);
  logic n1, n2;
  assign n1 = a ^ b;
  assign y = ~n2;
endmodule
~~~
~~~check
logic a, b, c, y;
three_gates dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b: wire n1", a, b, c), dut.n1, (a ^ b))
    `CHECK($sformatf("a=%b b=%b c=%b: wire n2", a, b, c), dut.n2, ((a ^ b) & c))
    `CHECK($sformatf("a=%b b=%b c=%b: output y", a, b, c), y, ~((a ^ b) & c))
  end
  $finish;
end
~~~
~~~solution
module three_gates(input logic a, b, c, output logic y);
  logic n1, n2;
  assign n1 = a ^ b;
  assign n2 = n1 & c;
  assign y = ~n2;
endmodule
~~~
```

```text
            ┌─────┐
a ──────────┤     │
            │ AND ├── p ──┐   ┌─────┐
b ──[NOT]───┤     │       └───┤     │
            └─────┘           │ NOR ├─── y
            ┌─────┐       ┌───┤     │
a ──[NOT]───┤     │       │   └─────┘
            │ AND ├── q ──┘
b ──────────┤     │
            └─────┘
```

```code
title: Two wires of your own
lang: sv
hint: The starter already declares `p` and `q`. Give each one an `assign`, then drive `y` from them.
hint: `p` is `a` AND NOT `b`. `q` is NOT `a` AND `b`. `y` is NOT of (`p` OR `q`).
hint: `assign p = a & ~b;` `assign q = ~a & b;` `assign y = ~(p | q);`
Write the module `same_bit` from the drawing above. Name the two internal wires `p` and `q`, as in the drawing: the check looks at them too. (A NOT on an input can go inside the `assign` as `~`.)

~~~starter
module same_bit(input logic a, b, output logic y);
  logic p, q;
  assign y = a;
endmodule
~~~
~~~check
logic a, b, y;
same_bit dut(.a(a), .b(b), .y(y));
initial begin
  for (int i = 0; i < 4; i++) begin
    {a, b} = i[1:0]; #1
    `CHECK($sformatf("a=%b b=%b: wire p", a, b), dut.p, (a & ~b))
    `CHECK($sformatf("a=%b b=%b: wire q", a, b), dut.q, (~a & b))
    `CHECK($sformatf("a=%b b=%b: output y", a, b), y, ~((a & ~b) | (~a & b)))
  end
  $finish;
end
~~~
~~~solution
module same_bit(input logic a, b, output logic y);
  logic p, q;
  assign p = a & ~b;
  assign q = ~a & b;
  assign y = ~(p | q);
endmodule
~~~
```

## Step 4: Multilevel logic and what a circuit costs

Two-level logic is not always the cheapest. To compare circuits, count two things: the number of **gates**, and the number of **gate inputs** (every input pin on every gate). Fewer of both means a smaller, cheaper circuit. NOT gates count too.

Compare two drawings of the same function, `Y = ABC + ABD`:

```text
Sum of products: ABC + ABD           Factored: AB(C + D)

     ┌──────┐                             ┌──────┐
A ───┤      │                        C ───┤      │
B ───┤ AND3 ├───┐                         │ OR2  ├───┐
C ───┤      │   │   ┌──────┐         D ───┤      │   │   ┌──────┐
     └──────┘   └───┤      │              └──────┘   └───┤      │
                    │ OR2  ├── Y     A ──────────────────┤ AND3 ├── Y
     ┌──────┐   ┌───┤      │         B ──────────────────┤      │
A ───┤      │   │   └──────┘                             └──────┘
B ───┤ AND3 ├───┘
D ───┤      │
     └──────┘

gates: 3   inputs: 3 + 3 + 2 = 8     gates: 2   inputs: 2 + 3 = 5
```

Factoring out the shared `AB` saved a gate and three inputs. The factored circuit is an OR feeding an AND, so it is no longer a sum of products.

Circuits built in other shapes than "one AND layer, then one OR layer" are called **multilevel**. They often have more layers of gates in a row. The classic win is the 3-input XOR. As a sum of products it is `A'B'C + A'BC' + AB'C' + ABC`: three NOTs, four AND3s and an OR4, so 8 gates and 19 inputs. As a chain of two XOR2 gates ([Gates with three or more inputs](#/m1-gate-4)) it is 2 gates and 4 inputs. The price of more layers is speed: a signal passes through more gates in a row. A later lesson measures that.

```quiz
Count the cost of `Y = AC + AD + BC + BD` drawn as two-level logic: four AND2 gates feeding one OR4 gate. How many gate inputs are there in total?

= 12
hint: Count every input pin. Each AND2 has two inputs.
hint: Four AND gates with 2 inputs each is 8 pins, plus the OR gate's inputs.

> Four AND2 gates have 4 x 2 = 8 inputs, and the OR4 has 4 more, so 12 in total and 5 gates. Factored as `(A + B)(C + D)` it is two OR2 gates feeding one AND2: 3 gates and 6 inputs. Factoring halved the number of inputs here.
```

```code
title: From DDCA Exercise 4.1: shrink the circuit
lang: sv
hint: The `y` line has three products. Two of them share `a & b`.
hint: `a & b & c | a & b & ~c` is `a & b`. Then `a & b | a & ~b & c` becomes `a & (b | c)`.
hint: `assign y = a & (b | c);` and `assign z = ~(a ^ b);`
From DDCA Exercise 4.1: "Sketch a schematic of the circuit described by the following HDL code. Simplify the schematic so that it shows a minimum number of gates."

~~~systemverilog
assign y = a & b & c | a & b & ~c | a & ~b & c;
assign z = a & b | ~a & ~b;
~~~

The page cannot check a drawing, so write the smallest version as code instead: `y` needs two gates and `z` needs one. The check compares both outputs with the original on every row. The starter is a first guess that is wrong.

~~~starter
module exercise1(input logic a, b, c, output logic y, z);
  assign y = a & b;
  assign z = a ^ b;
endmodule
~~~
~~~check
logic a, b, c, y, z;
exercise1 dut(.a(a), .b(b), .c(c), .y(y), .z(z));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b: y", a, b, c), y, (a & (b | c)))
    `CHECK($sformatf("a=%b b=%b c=%b: z", a, b, c), z, ~(a ^ b))
  end
  $finish;
end
~~~
~~~solution
module exercise1(input logic a, b, c, output logic y, z);
  assign y = a & (b | c);
  assign z = ~(a ^ b);
endmodule
~~~
```

## Step 5: Put it together: a circuit with four outputs

One circuit can have several outputs, each with its own equation and its own gates. A **priority circuit** has four request inputs `a3, a2, a1, a0`, and `a3` is the most important. At most one output turns on: the one for the highest-numbered input that is 1. If no input is 1, no output is on. (This is DDCA Example 2.7.)

```text
a3 a2 a1 a0 | y3 y2 y1 y0
 0  0  0  0 |  0  0  0  0
 0  0  0  1 |  0  0  0  1
 0  0  1  x |  0  0  1  0     x = 0 or 1, it does not matter
 0  1  x  x |  0  1  0  0
 1  x  x  x |  1  0  0  0
```

Read it row by row. `y3` is just `a3`. `y2` is on when `a2` is 1 and `a3` is 0, so `Y2 = A3'A2`. Each lower output needs every higher input to be 0:

```text
Y3 = A3
Y2 = A3'A2
Y1 = A3'A2'A1
Y0 = A3'A2'A1'A0
```

The inverted inputs `A3'`, `A2'`, `A1'` are used by several outputs. Make each one once, as a named wire, and share it. That is the point of internal signals.

```code
title: A 4-input priority circuit
lang: sv
hint: First make three inverted copies with `logic n3, n2, n1;` and `assign n3 = ~a3;` and so on.
hint: `y3 = a3`, and `y2 = n3 & a2`. Each next output ANDs one more inverted wire.
hint: `assign y1 = n3 & n2 & a1;` and `assign y0 = n3 & n2 & n1 & a0;`
Write the module `priority4` with the four equations above. The starter has only `y3`. The check tries all 16 input rows and tells you the first one that is wrong.

~~~starter
module priority4(input logic a3, a2, a1, a0, output logic y3, y2, y1, y0);
  assign y3 = a3;
  assign y2 = 1'b0;
  assign y1 = 1'b0;
  assign y0 = 1'b0;
endmodule
~~~
~~~check
logic a3, a2, a1, a0, y3, y2, y1, y0;
priority4 dut(.a3(a3), .a2(a2), .a1(a1), .a0(a0), .y3(y3), .y2(y2), .y1(y1), .y0(y0));
int bad = 0;
string first = "";
logic [3:0] exp;
initial begin
  for (int i = 0; i < 16; i++) begin
    {a3, a2, a1, a0} = i[3:0]; #1
    exp = a3 ? 4'b1000 : a2 ? 4'b0100 : a1 ? 4'b0010 : a0 ? 4'b0001 : 4'b0000;
    if ({y3, y2, y1, y0} !== exp) begin
      if (bad == 0) first = $sformatf("a3 a2 a1 a0 = %b: expected y3..y0 = %b, got %b", i[3:0], exp, {y3, y2, y1, y0});
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows", bad == 0, first)
  a3 = 0; a2 = 1; a1 = 1; a0 = 1; #1 `CHECK("0111 gives y2 only", {y3, y2, y1, y0}, 4'b0100)
  a3 = 1; a2 = 1; a1 = 1; a0 = 1; #1 `CHECK("1111 gives y3 only", {y3, y2, y1, y0}, 4'b1000)
  $finish;
end
~~~
~~~solution
module priority4(input logic a3, a2, a1, a0, output logic y3, y2, y1, y0);
  logic n3, n2, n1;
  assign n3 = ~a3;
  assign n2 = ~a2;
  assign n1 = ~a1;
  assign y3 = a3;
  assign y2 = n3 & a2;
  assign y1 = n3 & n2 & a1;
  assign y0 = n3 & n2 & n1 & a0;
endmodule
~~~
```

```quiz
In the priority circuit, the inputs are `a3 a2 a1 a0 = 0 1 0 1`. Which output is 1?

- [ ] `y0`, because `a0` is the last input and it is 1. :: `a2` is a higher-priority request and it is also 1. A higher request blocks every lower one.
- [ ] `y2` and `y0`, because both of those inputs are 1. :: Only one output is ever on. The circuit picks the highest request and ignores the rest.
- [x] `y2` only, since `a2` is the highest 1.
- [ ] None. `a3` is 0, so the circuit is switched off. :: `a3` is only the top priority. When it is 0, the next highest 1 wins.

> `Y2 = A3'A2` is 1 here (A3 = 0, A2 = 1). `Y0 = A3'A2'A1'A0` needs `A2` to be 0, so `y0` stays 0.
```

## Recap

- Draw inputs on the left and outputs on the right. A T junction always connects. A crossing never does. Every wire has exactly one driver.
- Two-level logic is ANDs feeding one OR, which is a sum of products.
- Describe a drawing in code with one `logic` name per gate-to-gate wire and one `assign` per gate.
- Cost is gates plus gate inputs. Factoring out a shared term (`AB(C + D)` instead of `ABC + ABD`) makes a circuit smaller. Multilevel circuits can be much smaller, but a signal may pass through more gates in a row.
- A circuit can have many outputs. Share the wires, like the inverted inputs, that several outputs need.
