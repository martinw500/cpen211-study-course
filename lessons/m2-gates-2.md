# Bubble pushing and NAND-only circuits

```video
sdKF_4DiBE8 | A Brief Intro to Digital Logic: "Bubble Pushing" - De Morgan's Theorem applied to logic gates (DA09) · Joel Gegner · 4 min
```

By the end of this lesson you can read the equation of a gate circuit by pushing bubbles, turn AND-OR logic into NAND-NAND logic, and write gates in SystemVerilog with the built-in gate primitives.

## Step 1: Every gate has two faces

[De Morgan's theorem](#/m2-bool-6) says `(AB)' = A' + B'` and `(A + B)' = A'B'`. In a drawing, that means each gate has two equivalent pictures. A **bubble** is the small circle that means "invert here". Recall that a NAND is an AND with a bubble on its output ([NAND, NOR, XOR and XNOR](#/m1-gate-3)). De Morgan says the same gate is an OR with bubbles on its inputs:

```text
NAND, first face             NAND, second face

     ┌─────┐                      ┌─────┐
A ───┤     │                 A ──o┤     │
     │ AND ├o── Y                 │ OR  ├─── Y
B ───┤     │                 B ──o┤     │
     └─────┘                      └─────┘

Y = (AB)'                    Y = A' + B'
```

Both drawings have the same truth table. The rule for switching faces is **bubble pushing**: when you push a bubble across a gate, the body changes (AND becomes OR, OR becomes AND), and every side of the gate flips its bubbles: a bubble on that side is removed, and a bubble where there was none is added.

The NOR works the same way: it is an OR with an output bubble, or an AND with bubbles on its inputs. That second face is just `Y = A'B'`.

```code
title: The second face of a NOR
lang: sv
hint: An AND body with a bubble on each input means each input is inverted before the AND.
hint: A bubble on an input is a `~` on that input.
hint: `assign y = ~a & ~b;`
A NOR gate drawn in its second face is an AND with bubbles on both inputs. Write that drawing as the module `nor_face2`, using `&` and `~` only (no `|`). The starter is a plain AND.

~~~starter
module nor_face2(input logic a, b, output logic y);
  assign y = a & b;
endmodule
~~~
~~~check
logic a, b, y;
nor_face2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module nor_face2(input logic a, b, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
```

```quiz
A gate is drawn with an OR body, a bubble on each input, and no bubble on the output. Which standard gate is it?

- [ ] A NOR gate, with its bubble on the output :: A NOR has its bubble on the output. Here the bubbles are on the inputs, and that changes the gate.
- [x] A NAND gate
- [ ] A plain OR gate, because of its body :: Bubbles on the inputs invert each input before the OR, so this is not a plain OR.
- [ ] A plain AND gate, because of its inputs :: Look at the body. It is an OR body. With input bubbles it is `A' + B'`, which equals `(AB)'`, and that is a NAND, not an AND.

> `A' + B'` is `(AB)'` by De Morgan. So an OR body with input bubbles is the second face of a NAND.
```

## Step 2: Reading a circuit by pushing bubbles

Why would you want a second face? Because a **pair of bubbles on one wire cancels**. A bubble at the end of one gate and a bubble at the start of the next gate invert the signal twice. That is the same as no bubbles at all.

To read the equation of a circuit, start at the output and push bubbles until they cancel in pairs. Worked example. Two gates: `n = NOR(a, b)` and `y = NAND(n, c)`.

```text
Start: n = NOR(a, b), y = NAND(n, c)

     ┌─────┐
a ───┤     │
     │ OR  ├o── n ──┐   ┌─────┐
b ───┤     │        └───┤     │
     └─────┘            │ AND ├o── y
c ──────────────────────┤     │
                        └─────┘

Push the NAND's output bubble back to its inputs (AND becomes OR):

     ┌─────┐
a ───┤     │
     │ OR  ├o── n ──┐   ┌─────┐
b ───┤     │        └──o┤     │
     └─────┘            │ OR  ├─── y
c ─────────────────────o┤     │
                        └─────┘
```

After the push, the wire `n` has a bubble at each end, and the pair cancels. What is left is a plain OR of `a` and `b`, feeding an OR with `c'`:

```text
     ┌─────┐
a ───┤     │
     │ OR  ├─── n ──┐   ┌─────┐
b ───┤     │        └───┤     │
     └─────┘            │ OR  ├─── Y        Y = a + b + c'
c ─────────────────────o┤     │
                        └─────┘
```

You can read the equation straight off: `Y = a + b + c'`. No algebra needed.

```quiz
Now the first gate is a NAND: `n = NAND(a, b)` and `y = NAND(n, c)`. Push bubbles the same way. What is `y`?

- [x] `ab + c'`
- [ ] `a' + b' + c'` :: That keeps a bubble on `a` and `b`. But the first NAND's output bubble cancels against the second NAND's input bubble, so only `c` stays inverted.
- [ ] `abc'` :: The second NAND's other face is an OR body, so its two inputs are joined with `+`, not with AND.
- [ ] `(ab + c)'` :: That puts a bubble on the output of an OR, which is a NOR. After the push, the bubbles sit on the OR's inputs, not its output.

> Push the second NAND's output bubble back: it becomes an OR with bubbles on both inputs. The bubble on `n` meets the first NAND's output bubble and the pair cancels, leaving a plain AND of `a` and `b`. The bubble on `c` stays. So `y = ab + c'`.
```

```code
title: Read the circuit, then write one line
lang: sv
hint: Push the second NOR's bubbles to its inputs. It becomes an AND with bubbles on both inputs.
hint: The first NOR's output bubble meets one of those input bubbles and they cancel. What is left is `(a + b)` ANDed with `c'`.
hint: `assign y = (a | b) & ~c;`
This circuit is a NOR of `a` and `b` (call its output `n`), and then `y` is a NOR of `n` and `c`. Bubble-push it, then write the answer as one `assign` with no internal wire. The starter is the wrong guess `a' b' c'`.

~~~starter
module read_it(input logic a, b, c, output logic y);
  assign y = ~a & ~b & ~c;
endmodule
~~~
~~~check
logic a, b, c, y;
read_it dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (~(~(a | b) | c)))
  end
  $finish;
end
~~~
~~~solution
module read_it(input logic a, b, c, output logic y);
  assign y = (a | b) & ~c;
endmodule
~~~
```

## Step 3: NAND-NAND is still sum of products

Take the two-level AND-OR circuit for `Y = AB + CD` ([From an equation to a schematic](#/m2-gates-1)). Add a pair of bubbles on each wire between the two layers. A pair cancels, so the circuit does not change:

```text
Add a bubble pair on each inner wire    Read each gate by its face

     ┌──────┐                                ┌──────┐
A ───┤      │                           A ───┤      │
     │ AND  ├o───┐                           │ NAND ├────┐
B ───┤      │    │   ┌──────┐           B ───┤      │    │   ┌──────┐
     └──────┘    └──o┤      │                └──────┘    └───┤      │
                     │ OR   ├─── Y                           │ NAND ├─── Y
     ┌──────┐    ┌──o┤      │                ┌──────┐    ┌───┤      │
C ───┤      │    │   └──────┘           C ───┤      │    │   └──────┘
     │ AND  ├o───┘                           │ NAND ├────┘
D ───┤      │                           D ───┤      │
     └──────┘                                └──────┘
```

The AND with an output bubble is a NAND. The OR with bubbles on its inputs is also a NAND. So the circuit is two layers of NANDs and `Y` is still `AB + CD`. Check with numbers: `A = B = 1`, `C = D = 0`. First layer: NAND(1,1) = 0 and NAND(0,0) = 1. Second layer: NAND(0,1) = 1. And `AB + CD = 1`. Correct.

**Why build it this way?** In CMOS a NAND has four transistors, and an AND is a NAND followed by a NOT, which is six ([CMOS NAND and NOR](#/m1-cmos-3)). CMOS favours the inverting gates, NAND and NOR, because they are built in one stage. NAND-NAND uses three 4-transistor gates (12 transistors), while AND-OR uses three 6-transistor gates (18). One gate type for the whole circuit is also easier to build.

The same trick works for a product of sums: OR-AND becomes NOR-NOR, since a NOR is an OR with a bubble, and an AND with input bubbles is a NOR.

```quiz
Why is the AND-OR circuit for `Y = AB + CD` usually built as NAND-NAND?

- [ ] NAND-NAND computes a different function, and that function is faster. :: It computes exactly the same function. The bubbles cancel in pairs, so nothing about the logic changes.
- [ ] NAND gates give a 1 more often, so the output signal is stronger. :: Strength is not the reason. The answer is the same bits, just built from different gates.
- [x] A NAND needs fewer transistors than an AND, and one type does it all.
- [ ] A circuit with no AND gates in it can never short out. :: Shorts come from two drivers on one wire. Swapping AND for NAND does not change that.

> A 2-input NAND uses four transistors and an AND uses six, because it is a NAND plus a NOT. Pushing bubbles shows that the two circuits compute the same `Y`, so you can pick the cheaper one.
```

```code
title: NOR-NOR for a product of sums
lang: sv
hint: The first layer is two NORs, one for each OR group. Name the wires `n1` and `n2`.
hint: `n1 = ~(a | b)` and `n2 = ~(c | d)`. The second layer NORs those two.
hint: `assign n1 = ~(a | b);` `assign n2 = ~(c | d);` `assign y = ~(n1 | n2);`
Build `Y = (A + B)(C + D)` as NOR-NOR. The first layer has two NOR gates, whose outputs are `n1` and `n2`. The second layer is one NOR that gives `y`. The check also looks at `n1` and `n2`.

~~~starter
module pos_nor(input logic a, b, c, d, output logic y);
  logic n1, n2;
  assign y = (a | b) & (c | d);
endmodule
~~~
~~~check
logic a, b, c, d, y;
pos_nor dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: n1", a, b, c, d), dut.n1, ~(a | b))
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: n2", a, b, c, d), dut.n2, ~(c | d))
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: y", a, b, c, d), y, ((a | b) & (c | d)))
  end
  $finish;
end
~~~
~~~solution
module pos_nor(input logic a, b, c, d, output logic y);
  logic n1, n2;
  assign n1 = ~(a | b);
  assign n2 = ~(c | d);
  assign y = ~(n1 | n2);
endmodule
~~~
```

## Step 4: Writing gates with primitives

Module 1 showed you how to read a gate **primitive** like `nand g4(y4, b, c);` ([Building gates from other gates](#/m1-gate-5)). Now you write them. A primitive is a gate that is built into the language. The pattern is:

```systemverilog
nand g1(y, a, b);    // gate type, a name you choose, then (output, input, input)
```

The **first** signal is the output and the rest are inputs. The names are `and`, `or`, `nand`, `nor`, `xor`, `xnor`, `not`, and `buf`. A gate can have more than two inputs: `nand g2(y, a, b, c);` is a three-input NAND. `not g3(y, a);` has one input. Every gate needs its own instance name (`g1`, `g2`, ...).

One new rule: the output of a primitive must be a `wire`, not a `logic`, just like the transistor outputs in [The transistor is a switch](#/m1-cmos-1). That goes for the module's output and for every internal wire a primitive drives. If a primitive drives a `logic`, the simulator stops with an error before any check runs. So write `output wire y` and `wire n1;`. Inputs stay `input logic`, and an `assign` can still drive a `logic`.

```code
title: Y = AB + CD from three NAND primitives
lang: sv
hint: The first layer has two NANDs, one for `a, b` and one for `c, d`. Their outputs are `n1` and `n2`.
hint: A NAND's first signal is its output: `nand g1(n1, a, b);`
hint: `nand g1(n1, a, b);` `nand g2(n2, c, d);` `nand g3(y, n1, n2);`
Build `Y = AB + CD` with exactly three `nand` primitives and no `assign`. The starter has only the first gate.

~~~starter
module sop_nand(input logic a, b, c, d, output wire y);
  wire n1, n2;
  nand g1(n1, a, b);
endmodule
~~~
~~~check
logic a, b, c, d, y;
sop_nand dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b", a, b, c, d), y, (a & b | c & d))
  end
  $finish;
end
~~~
~~~solution
module sop_nand(input logic a, b, c, d, output wire y);
  wire n1, n2;
  nand g1(n1, a, b);
  nand g2(n2, c, d);
  nand g3(y, n1, n2);
endmodule
~~~
```

Here is a harder one, a job-interview question. From DDCA Question 2.1: "Sketch a schematic for the two-input XOR function, using only NAND gates. How few can you use?" The smallest answer uses four NANDs. As a list, the four gates are: `n1 = NAND(a, b)`, `n2 = NAND(a, n1)`, `n3 = NAND(b, n1)`, `y = NAND(n2, n3)`. The gate `n1` feeds two others, which is why four is enough.

```code
title: From DDCA Question 2.1: XOR from four NANDs
lang: sv
hint: Write the list from the prompt as four primitives in order.
hint: `nand g1(n1, a, b);` and `nand g2(n2, a, n1);` come first.
hint: `nand g3(n3, b, n1);` and `nand g4(y, n2, n3);`
Build `xor_nand`, an XOR of `a` and `b`, from four `nand` primitives, using the list above.

~~~starter
module xor_nand(input logic a, b, output wire y);
  wire n1, n2, n3;
  nand g1(n1, a, b);
endmodule
~~~
~~~check
logic a, b, y;
xor_nand dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module xor_nand(input logic a, b, output wire y);
  wire n1, n2, n3;
  nand g1(n1, a, b);
  nand g2(n2, a, n1);
  nand g3(n3, b, n1);
  nand g4(y, n2, n3);
endmodule
~~~
```

## Step 5: Put it together: a bigger circuit

From DDCA Exercise 2.27: "Repeat Exercise 2.26 for the circuit in Figure 2.84", that is, redraw it with bubble pushing so you can find the equation by looking. And from Exercise 4.17: "Write an HDL module that implements the circuit from Exercise 2.27." Here is Figure 2.84, redrawn (7 inputs, 6 gates). An `o` right after a box is an output bubble, so an AND box with `o` is a NAND and an OR box with `o` is a NOR. The last gate's two inputs both come from `n5` through a T junction.

```text
     ┌─────┐
A ───┤     │
B ───┤ AND ├o── n1 ──┐
C ───┤     │         │   ┌─────┐
     └─────┘         └───┤     │
                         │ AND ├o── n2 ──┐
D ───────────────────────┤     │         │
                         └─────┘         │   ┌─────┐
                                         └───┤     │             ┌─────┐
                                             │ OR  ├o── n5 ──┬───┤     │
                         ┌─────┐         ┌───┤     │         │   │ AND ├o── Y
E ───────────────────────┤     │         │   └─────┘         └───┤     │
     ┌─────┐             │ OR  ├o── n4 ──┘                       └─────┘
F ───┤     │         ┌───┤     │
     │ AND ├─── n3 ──┘   └─────┘
G ───┤     │
     └─────┘
```

The same circuit as a gate list:

```text
n1 = NAND(A, B, C)
n2 = NAND(n1, D)
n3 = AND(F, G)
n4 = NOR(E, n3)
n5 = NOR(n2, n4)
Y  = NAND(n5, n5)     (both inputs tied together, so it is a NOT)
```

Read it from the output, one gate at a time. The last gate is a NAND with both inputs on `n5`, so it is a NOT ([Building gates from other gates](#/m1-gate-5)).

```quiz
`n5 = NOR(n2, n4)` feeds a NAND whose two inputs are both `n5`. Together, those two gates act as which single gate on `n2` and `n4`?

- [ ] NOR, because both gates start with N :: The NAND with both inputs tied is a NOT, and it undoes the NOR's output bubble. That leaves the OR, not a NOR.
- [ ] AND, because the NAND is built on AND :: Look at the body of the first gate. It is a NOR, so the pair is built on OR, not AND.
- [x] OR, since the two bubbles cancel
- [ ] XOR, because it compares the two inputs :: The two gates do not compare their inputs. A NOR followed by a NOT only ever gives the OR.

> A NAND with both inputs tied together is a NOT gate. A NOR followed by a NOT is an OR, because the two bubbles cancel.
```

So `Y = n2 + n4`. Now push bubbles into each input of that OR:

- `n2 = NAND(n1, D)`. Its other face is an OR with input bubbles: `n2 = n1' + D'`. The bubble on `n1` cancels the first NAND's output bubble, so `n1' = ABC`, and `n2 = ABC + D'`.
- `n4 = NOR(E, n3)`, with `n3 = FG`. That one is yours.

```quiz
`n4 = NOR(E, n3)` and `n3 = FG`. Write `n4` as a sum of products, using `'` for NOT (for example `A'B + C`).

= E'F' + E'G'
= E'G' + E'F'
hint: A NOR's other face is an AND with bubbles on its inputs, so `n4 = E' n3'`.
hint: `n3' = (FG)' = F' + G'` by De Morgan. Then multiply `E'` into both terms.

> `n4 = E'·(FG)' = E'(F' + G') = E'F' + E'G'`. The AND gate `n3` has no output bubble, so the NOR's input bubble on `n3` does not cancel: it stays as the bar over `FG`.
```

So `Y = ABC + D' + E'F' + E'G'`.

```code
title: From DDCA Exercise 4.17: with primitives
lang: sv
hint: One primitive per line of the gate list. The first signal is always the output.
hint: Put `n3` as the output of an `and`, and `n4` as the output of a `nor`. The last gate can be `nand g6(y, n5, n5);`
hint: `nand g1(n1, a, b, c);` `nand g2(n2, n1, d);` `and g3(n3, f, g);` `nor g4(n4, e, n3);` `nor g5(n5, n2, n4);` `nand g6(y, n5, n5);`
Write `ex417`: one primitive for each line of the gate list above. The starter has the first gate only.

~~~starter
module ex417(input logic a, b, c, d, e, f, g, output wire y);
  wire n1, n2, n3, n4, n5;
  nand g1(n1, a, b, c);
endmodule
~~~
~~~check
logic a, b, c, d, e, f, g, y;
ex417 dut(.a(a), .b(b), .c(c), .d(d), .e(e), .f(f), .g(g), .y(y));
int bad = 0;
string first = "";
initial begin
  for (int i = 0; i < 128; i++) begin
    {a, b, c, d, e, f, g} = i[6:0]; #1
    if (y !== (a & b & c | ~d | ~e & ~f | ~e & ~g)) begin
      if (bad == 0) first = $sformatf("a..g = %b: expected %b, got %b", i[6:0], (a & b & c | ~d | ~e & ~f | ~e & ~g), y);
      bad++;
    end
  end
  `CHECK_TRUE("all 128 rows", bad == 0, first)
  $finish;
end
~~~
~~~solution
module ex417(input logic a, b, c, d, e, f, g, output wire y);
  wire n1, n2, n3, n4, n5;
  nand g1(n1, a, b, c);
  nand g2(n2, n1, d);
  and g3(n3, f, g);
  nor g4(n4, e, n3);
  nor g5(n5, n2, n4);
  nand g6(y, n5, n5);
endmodule
~~~
```

```code
title: The same circuit as one assign
lang: sv
hint: Use the bubble-pushed equation you just read.
hint: `Y = ABC + D' + E'F' + E'G'`. Turn each prime into `~`.
hint: `assign y = a & b & c | ~d | ~e & ~f | ~e & ~g;`
Now write the same circuit as one `assign` and no internal wires. Compare how short it is.

~~~starter
module ex417_eq(input logic a, b, c, d, e, f, g, output logic y);
  assign y = a & b & c | ~d;
endmodule
~~~
~~~check
logic a, b, c, d, e, f, g, y;
ex417_eq dut(.a(a), .b(b), .c(c), .d(d), .e(e), .f(f), .g(g), .y(y));
int bad = 0;
string first = "";
logic n1, n2, n3, n4, n5, ref_y;
initial begin
  for (int i = 0; i < 128; i++) begin
    {a, b, c, d, e, f, g} = i[6:0]; #1
    n1 = ~(a & b & c); n2 = ~(n1 & d); n3 = f & g; n4 = ~(e | n3); n5 = ~(n2 | n4); ref_y = ~n5;
    if (y !== ref_y) begin
      if (bad == 0) first = $sformatf("a..g = %b: expected %b, got %b", i[6:0], ref_y, y);
      bad++;
    end
  end
  `CHECK_TRUE("all 128 rows match the gate circuit", bad == 0, first)
  $finish;
end
~~~
~~~solution
module ex417_eq(input logic a, b, c, d, e, f, g, output logic y);
  assign y = a & b & c | ~d | ~e & ~f | ~e & ~g;
endmodule
~~~
```

## Recap

- Every gate has two faces. NAND is an AND with an output bubble, or an OR with input bubbles. Pushing a bubble across a gate changes AND to OR and flips the bubbles on the other side.
- A pair of bubbles on one wire cancels. Read a circuit from the output by pushing bubbles until they pair off.
- AND-OR becomes NAND-NAND, and OR-AND becomes NOR-NOR. It is still a sum of products (or a product of sums). CMOS favours NAND and NOR because they need fewer transistors.
- A primitive is written `nand g1(y, a, b);`: the output comes first, and every gate needs a name.
