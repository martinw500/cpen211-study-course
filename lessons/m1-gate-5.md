# Building gates from other gates

```video
ChtmE09BSy0 | NAND Gate as Universal Gate (Part 1) · Neso Academy · 9 min
```

By the end of this lesson you can connect gates together inside one module, and build NOT, AND, OR and NOR from NAND gates alone.

## Step 1: A wire inside the module

So far every `assign` connected ports. Real circuits connect a gate's output to another gate's input. That wire is not a pin of the box, so it needs its own name inside the module. You declare it with `logic`:

```systemverilog
module buffer2(input logic a, output logic y);
  logic n1;          // a wire inside the box
  assign n1 = ~a;    // first NOT gate drives n1
  assign y = ~n1;    // second NOT gate reads n1
endmodule
```

Two NOT gates in a row put the bit back the way it was. Trace it with `a = 1`:

```figure
circuit
Two NOT gates in a row
in a=1
n1 = NOT a
y = NOT n1
out y
```

So `y` always equals `a`. This is a **buffer**. It does no logic, but a real gate takes a moment to react, so a buffer is a delay. Lab 1 measures that delay with an oscilloscope, and a later unit comes back to it.

The line `logic n1;` has no `input` or `output` in front, so `n1` is not a pin. It exists only inside the module, like a wire between two chips on a breadboard.

```code
title: Two NOTs make a buffer
lang: sv
hint: Declare the inside wire first: `logic n1;`.
hint: One `assign` drives `n1` from `a`, and the other drives `y` from `n1`.
hint: `assign n1 = ~a;` then `assign y = ~n1;`
Write the module `buf_from_nots` using an internal wire `n1`: a NOT gate from `a` to `n1`, then a NOT gate from `n1` to `y`. The starter wires `y` straight from `a` through only one NOT.

~~~starter
module buf_from_nots(input logic a, output logic y);
  logic n1;
  assign y = ~a;
endmodule
~~~
~~~check
logic a, y;
buf_from_nots dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b0)
  a = 1; #1 `CHECK("a=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module buf_from_nots(input logic a, output logic y);
  logic n1;
  assign n1 = ~a;
  assign y = ~n1;
endmodule
~~~
```

```quiz
In `buffer2`, what does the line `logic n1;` do?

- [ ] It makes `n1` a new input pin of the module. :: A pin needs `input` or `output` in the port list. `n1` is declared inside the module, so nothing outside can connect to it.
- [x] It names a wire inside the module, between gates.
- [ ] It stores the value of `a` until the next line runs. :: Nothing is stored. `n1` is a wire, and it carries the NOT of `a` continuously.
- [ ] It runs the first NOT gate. :: That is the job of `assign n1 = ~a;`. The `logic` line only gives the wire a name.

> `logic n1;` is a name for a wire inside the box. The two `assign` lines then say what drives it (`~a`) and what reads it (`y = ~n1`).
```

## Step 2: The order of the lines does not matter

Look at the same buffer with its two `assign` lines swapped:

```systemverilog
module buffer2_swapped(input logic a, output logic y);
  logic n1;
  assign y = ~n1;    // reads n1 ...
  assign n1 = ~a;    // ... which is driven below
endmodule
```

In a program, the first line would run before `n1` has a value. But this is not a program. Each `assign` is a gate soldered in place, and every gate is working all the time. [A bit on a wire](#/m1-gate-1) showed three gates working at once. Here the gates are also connected, so a change in `a` flows through `n1` to `y`, however the lines are listed. The lecture said it plainly: this looks like software, but it is not software.

```quiz
Here is a module with its lines listed from the output backwards:

~~~systemverilog
module mystery(input logic a, output logic y);
  logic n1;
  assign y = ~n1;
  assign n1 = ~a;
endmodule
~~~

With `a = 1`, what is `y`?

- [ ] `x`, because `y` is assigned before `n1` has a value. :: Each `assign` is a gate that is always connected. There is no "before". `n1` is driven by `~a` the whole time.
- [ ] 0, because the first line reads `n1` while it is still 0. :: There is no starting value that the first line reads. Both gates react to `a` at once.
- [x] 1: `n1 = ~1 = 0`, then `y = ~0 = 1`.
- [ ] 0, because the last `assign` runs last and replaces `y`. :: The last `assign` drives `n1`, not `y`, and an `assign` never "runs" once. It is a connection.

> The same wires, however the lines are ordered: `a` goes through a NOT to `n1`, and `n1` goes through a NOT to `y`. Two NOTs give back the original bit, so `y = 1`.
```

Now a chain of three, written in reverse order on purpose.

```code
title: Three NOTs, written backwards
lang: sv
hint: The bit goes `a`, then `n1`, then `n2`, then `y`. There are three gates.
hint: `n1` is NOT `a`, `n2` is NOT `n1`, `y` is NOT `n2`. The order of lines does not matter.
hint: `assign n1 = ~a;`, `assign n2 = ~n1;`, `assign y = ~n2;`
Write the module `not3_chain`: three NOT gates in a row from `a` to `y`, using internal wires `n1` and `n2`. The starter has the last gate only.

~~~starter
module not3_chain(input logic a, output logic y);
  logic n1, n2;
  assign y = ~n2;
endmodule
~~~
~~~check
logic a, y;
not3_chain dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b1)
  a = 1; #1 `CHECK("a=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module not3_chain(input logic a, output logic y);
  logic n1, n2;
  assign y = ~n2;
  assign n2 = ~n1;
  assign n1 = ~a;
endmodule
~~~
```

## Step 3: NAND can make NOT and AND

[NAND, NOR, XOR and XNOR](#/m1-gate-3) gave you NAND. It is special: **NAND is a universal gate**. Using only NAND gates, you can build any digital circuit. The lecture says it ("you can build everything out of NAND gates"), and so does the Lab 1 handout. Here are the first two building blocks:

**NOT from NAND.** Tie both inputs of a NAND together and treat them as one input. NAND is 0 only when all its inputs are 1. With both inputs equal to `a`, the output is 0 when `a = 1` and 1 when `a = 0`: that is NOT. (The lecture shows a second way: tie one input to 1 for good. Then the NAND is 0 only when the other input is 1, which is also a NOT.)

| a | NAND(a, a) |
|---|---|
| 0 | 1 |
| 1 | 0 |

**AND from NAND.** NAND is AND with a NOT on the end, so a NAND followed by a NOT (made from a second NAND) gives the plain AND back.

The key lines: `assign y = ~(a & a);` is a NOT. For AND, one NAND makes `n1 = ~(a & b);` and a second makes `y = ~(n1 & n1);`.

```code
title: NOT from a NAND
lang: sv
hint: Use a NAND gate, but connect `a` to both inputs.
hint: A NAND is `~(x & y)`. Put `a` in both places.
hint: `assign y = ~(a & a);`
Write the module `not_from_nand`. Use a NAND, with both inputs tied to `a`. The starter is a plain wire.

~~~starter
module not_from_nand(input logic a, output logic y);
  assign y = a;
endmodule
~~~
~~~check
logic a, y;
not_from_nand dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b1)
  a = 1; #1 `CHECK("a=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module not_from_nand(input logic a, output logic y);
  assign y = ~(a & a);
endmodule
~~~
```

```code
title: AND from two NANDs
lang: sv
hint: The first NAND takes `a` and `b`. Its output is `n1`.
hint: The second NAND has both inputs tied to `n1`, so it is a NOT.
hint: `assign n1 = ~(a & b);` and `assign y = ~(n1 & n1);`
Write the module `and_from_nand` using two NAND gates and the internal wire `n1`: one NAND of `a` and `b`, and a second NAND with both inputs tied to `n1`.

~~~starter
module and_from_nand(input logic a, b, output logic y);
  logic n1;
  assign n1 = ~(a & b);
  assign y = n1;
endmodule
~~~
~~~check
logic a, b, y;
and_from_nand dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module and_from_nand(input logic a, b, output logic y);
  logic n1;
  assign n1 = ~(a & b);
  assign y = ~(n1 & n1);
endmodule
~~~
```

```quiz
Why does `~(n1 & n1)` give back `n1` flipped, rather than something else?

- [ ] Because `n1 & n1` is 0 for every `n1`. :: AND with itself is not constant. `0 & 0` is 0 but `1 & 1` is 1.
- [ ] Because a NAND always outputs the opposite of its first input. :: NAND looks at both inputs. It happens to flip the first one here because the other one is a copy of it.
- [x] Because `n1 & n1` is just `n1`, and the `~` then flips it.
- [ ] Because tying two wires together makes them both 0. :: Tying wires to the same signal copies that signal onto both inputs. It does not change its value.

> `x & x` is 1 only when `x` is 1, so `n1 & n1` equals `n1`. Then the NAND's NOT flips it. A NAND with its inputs tied is a NOT.
```

## Step 4: OR from two NOTs and a NAND

Lab 1 builds an OR gate from pieces you now have: a NOT gate on each input, then a NAND. The lab says you should be able to explain why this is an OR. Trace it. Each switch is a bit: open = 0, closed = 1. Click A or B.

```figure
circuit
OR from two NOTs and a NAND
in A B
nA = NOT A
nB = NOT B
Y = NAND nA nB
out Y
```

| A | B | nA | nB | NAND(nA, nB) = Y |
|---|---|---|---|---|
| 0 | 0 | 1 | 1 | 0 |
| 0 | 1 | 1 | 0 | 1 |
| 1 | 0 | 0 | 1 | 1 |
| 1 | 1 | 0 | 0 | 1 |

Here is the reason. A NAND is 0 only when **both** its inputs are 1. Its inputs are the **NOTs** of `A` and `B`, so they are both 1 only when `A` and `B` are both 0. In every other row, at least one NOT output is 0, and the NAND gives 1. So `Y` is 0 only when both inputs are 0. That is OR.

The key lines: `nA` and `nB` are the NOT wires, and `y = ~(nA & nB)`.

```code
title: From Lab 1: OR from two NOTs and a NAND
lang: sv
hint: Two NOT gates first: one drives `na` from `a`, one drives `nb` from `b`.
hint: The NAND takes `na` and `nb` and drives `y`.
hint: `assign na = ~a;`, `assign nb = ~b;`, `assign y = ~(na & nb);`
From Lab 1, Step 3: write the module `or_from_nand`. Build an OR gate from two NOT gates (internal wires `na` and `nb`) and one NAND gate that drives `y`. The starter has only the NAND, wired to `a` and `b` directly.

~~~starter
module or_from_nand(input logic a, b, output logic y);
  logic na, nb;
  assign y = ~(a & b);
endmodule
~~~
~~~check
logic a, b, y;
or_from_nand dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module or_from_nand(input logic a, b, output logic y);
  logic na, nb;
  assign na = ~a;
  assign nb = ~b;
  assign y = ~(na & nb);
endmodule
~~~
```

```quiz
In the OR circuit, `A = 1` and `B = 0`. What are the wires `nA`, `nB` and the output `Y`?

- [ ] `nA = 1`, `nB = 0`, `Y = 1`. :: The NOT gates flip each input, so `nA` is the opposite of `A`, which is 0. These values are the inputs, not the NOT outputs.
- [x] `nA = 0`, `nB = 1`, `Y = 1`.
- [ ] `nA = 0`, `nB = 1`, `Y = 0`. :: The NAND's inputs are `0` and `1`, and it is 0 only when both are 1, so here the output is 1.
- [ ] `nA = 1`, `nB = 1`, `Y = 0`. :: Only `B` is 0, so only `nB` is 1. `A = 1` makes `nA = 0`.

> The NOTs flip the inputs: `nA = 0`, `nB = 1`. The NAND has a 0 input, so it cannot be all-ones, and its output is 1. A closed switch on either side lights the LED, which is OR.
```

## Step 5: Put it together

Gates can be written a second way, as **primitives**: gates the language already has. The gate name comes first, then a name for this copy of the gate, then the wires in brackets, with the **output first**:

```systemverilog
module two_gates(input logic a, b, output wire y1, y2);
  nand g1(y1, a, b);   // y1 = ~(a & b)
  xor  g2(y2, a, b);   // y2 = a ^ b
endmodule
```

This is the style on Lecture 2's slide 56 (Sep 15): `not g1(y1, a);`, `nand g4(y4, b, c);`. It means the same as `assign`. You only need to be able to read it: this course writes `assign`. (Notice the outputs are `wire`, not `logic`: the simulator only lets a gate primitive drive a `wire`. Module 2 comes back to this.)

```quiz
In the line `nand g4(y4, b, c);`, which wire does the gate drive?

- [ ] `c`, the last wire in the list, like the right side of an `assign`. :: In `assign`, the output is on the left. In a primitive the output comes first, so the last wires are inputs.
- [ ] `g4`, because it is the name of the gate. :: `g4` is only a name for this copy of the gate. It is not a wire.
- [ ] `b`, because it is the first input. :: `b` is the first **input**. The output is the very first item in the brackets.
- [x] `y4`, because the output comes first in the list.

> A primitive lists the output first, then the inputs: `nand g4(y4, b, c);` means `y4 = ~(b & c)`.
```

Now build NOR from NANDs only. NOR is OR with a NOT on the end. You already have the OR (two NOTs and a NAND), and a NOT is a NAND with its inputs tied. Every gate here is a NAND.

```code
title: NOR from NAND gates only
lang: sv
hint: Build it in two halves: first the OR from Step 4, then a NOT on its output. Every gate must be a NAND.
hint: Make NOT from NAND for each input: `na = ~(a & a)`, and the same for `b`. Then `o = ~(na & nb)` is the OR.
hint: One more NAND with both inputs tied to `o` flips the OR into a NOR: `assign y = ~(o & o);`
Write the module `nor_from_nand` using **only** NAND expressions of the form `~(x & y)`: four NAND gates in all. Use internal wires `na`, `nb` and `o`: two NAND-NOTs, a NAND that makes the OR, and a last NAND-NOT that makes the NOR. (The check can only test the outputs, so keep yourself honest: no `|` and no plain `~a`.)

~~~starter
module nor_from_nand(input logic a, b, output logic y);
  logic na, nb, o;
  // four NAND gates here, each one ~(x & y)
endmodule
~~~
~~~check
logic a, b, y;
nor_from_nand dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module nor_from_nand(input logic a, b, output logic y);
  logic na, nb, o;
  assign na = ~(a & a);
  assign nb = ~(b & b);
  assign o = ~(na & nb);
  assign y = ~(o & o);
endmodule
~~~
```

## Recap

- A name declared with `logic n1;` inside a module is a wire inside the box. One `assign` drives it and another reads it.
- The order of `assign` lines does not matter: every gate works all the time.
- NAND is universal. Tie both inputs together and it is a NOT. A NAND followed by that NOT is an AND.
- OR is two NOTs on the inputs and a NAND. The output is 0 only when both NAND inputs are 1, which means both switches are 0.
- A primitive such as `nand g4(y4, b, c);` lists the output first. It means the same as an `assign`.
