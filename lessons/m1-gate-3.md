# NAND, NOR, XOR and XNOR

```video
pUoljIrYSFU | Introduction to Logic Gates - NOT, AND, OR, NAND, NOR, XOR, XNOR · Computer Engineering Jitty · 15 min
```

By the end of this lesson you can recognise NAND, NOR, XOR and XNOR by their truth tables, and write each one in SystemVerilog.

## Step 1: The bubble means NOT

[AND, OR and the truth table](#/m1-gate-2) gave you AND and OR. Two more gates come from putting a NOT on the **end** of one of them.

- **NAND** is AND followed by NOT. ("Not AND.")
- **NOR** is OR followed by NOT. ("Not OR.")

In gate drawings, a small circle (a **bubble**) on a wire means "invert this bit". So NAND is the AND shape with a bubble on its output, and NOR is the OR shape with a bubble.

```figure
circuit
NAND and NOR are AND and OR with a bubble. Click a or b.
in a b=1
y1 = AND a b
y2 = NAND a b
y3 = OR a b
y4 = NOR a b
label y1 ""
label y2 ""
label y3 ""
label y4 ""
out y1@y
out y2@y
out y3@y
out y4@y
```

Here are all four, with each output column read top to bottom in row order:

| A | B | AND | NAND | OR | NOR |
|---|---|---|---|---|---|
| 0 | 0 | 0 | 1 | 0 | 1 |
| 0 | 1 | 0 | 1 | 1 | 0 |
| 1 | 0 | 0 | 1 | 1 | 0 |
| 1 | 1 | 1 | 0 | 1 | 0 |

NAND's column is `1110`: it is 0 only when every input is 1. NOR's column is `1000`: it is 1 only when every input is 0.

In SystemVerilog, put the AND or OR in **parentheses** and the `~` in front, so the NOT applies to the whole result:

```systemverilog
module nand_demo(input logic a, b, output logic y);
  assign y = ~(a & b);
endmodule
```

The key line is `assign y = ~(a & b);`. The `a & b` part is worked out first, because it is in parentheses. Then `~` flips it. Without the parentheses, `~` flips only the one input right next to it: `~a & b` means "NOT `a`, then AND with `b`", which is a different gate.

```code
title: A 2-input NAND gate
lang: sv
hint: NAND is AND with a NOT on the end.
hint: Put the AND in parentheses, then put `~` in front of it.
hint: `assign y = ~(a & b);`
Write the module `nand2`. The starter is an AND gate, so some rows fail. Fix it.

~~~starter
module nand2(input logic a, b, output logic y);
  assign y = a & b;
endmodule
~~~
~~~check
logic a, b, y;
nand2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module nand2(input logic a, b, output logic y);
  assign y = ~(a & b);
endmodule
~~~
```

```code
title: A 2-input NOR gate
lang: sv
hint: NOR is OR with a NOT on the end.
hint: Use `|` for OR, inside parentheses.
hint: `assign y = ~(a | b);`
Write the module `nor2`: `y` is 1 only when `a` and `b` are both 0.

~~~starter
module nor2(input logic a, b, output logic y);
  assign y = a | b;
endmodule
~~~
~~~check
logic a, b, y;
nor2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module nor2(input logic a, b, output logic y);
  assign y = ~(a | b);
endmodule
~~~
```

```quiz
A student writes NAND as `assign y = ~a & b;`. In which input rows does the student's gate give a different output from a real NAND? Select all that apply.

- [x] `a=0 b=0`
- [ ] `a=0 b=1` :: `~0 & 1` is `1 & 1`, which is 1, and NAND gives 1 here too. They agree.
- [x] `a=1 b=0`
- [ ] `a=1 b=1` :: `~1 & 1` is `0 & 1`, which is 0, and NAND gives 0 here too. They agree.

> `~` applies to the thing right next to it, so `~a & b` means `(~a) & b`. That is 1 only when `a=0` and `b=1`. A NAND is 1 in three rows. The two disagree at `a=0 b=0` and at `a=1 b=0`. Parentheses decide what the NOT flips.
```

## Step 2: XOR is 1 when the inputs differ

**XOR** (exclusive OR) is 1 when the inputs are different: "one or the other, but **not both**". Compare it with OR, which is also 1 for `1 1`:

| A | B | OR | XOR |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 1 |
| 1 | 0 | 1 | 1 |
| 1 | 1 | 1 | 0 |

XOR's column is `0110`. The hallway light you would really want works this way. Put a switch at each end of the hallway. Flipping **either** switch flips the light, whatever state the other is in. Both switches down: light off. Flip one: on. Flip the other too: off again. That is XOR.

In SystemVerilog the operator is `^`:

```systemverilog
module xor_demo(input logic a, b, output logic y);
  assign y = a ^ b;
endmodule
```

The key line is `assign y = a ^ b;`.

There is a second way to read XOR. If `b` is 0, `y` equals `a`. If `b` is 1, `y` is the **opposite** of `a`. So XOR is a "flip it if told to" gate: `b` is the flip signal.

```code
title: A 2-input XOR gate
lang: sv
hint: XOR is 1 when the inputs are different.
hint: The operator is `^`.
hint: `assign y = a ^ b;`
Write the module `xor2`. The starter is OR, so it is wrong in one row. Which row?

~~~starter
module xor2(input logic a, b, output logic y);
  assign y = a | b;
endmodule
~~~
~~~check
logic a, b, y;
xor2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module xor2(input logic a, b, output logic y);
  assign y = a ^ b;
endmodule
~~~
```

```code
title: Flip it if told to
lang: sv
hint: When `flip=0`, `y` is `data`. When `flip=1`, `y` is the opposite.
hint: That is exactly XOR's second reading.
hint: `assign y = data ^ flip;`
Write the module `maybe_flip`. The output `y` equals `data` when `flip` is 0, and the opposite of `data` when `flip` is 1.

~~~starter
module maybe_flip(input logic data, flip, output logic y);
  assign y = data;
endmodule
~~~
~~~check
logic data, flip, y;
maybe_flip dut(.data(data), .flip(flip), .y(y));
initial begin
  data = 0; flip = 0; #1 `CHECK("data=0 flip=0", y, 1'b0)
  data = 1; flip = 0; #1 `CHECK("data=1 flip=0", y, 1'b1)
  data = 0; flip = 1; #1 `CHECK("data=0 flip=1", y, 1'b1)
  data = 1; flip = 1; #1 `CHECK("data=1 flip=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module maybe_flip(input logic data, flip, output logic y);
  assign y = data ^ flip;
endmodule
~~~
```

```quiz
The hallway light has a switch at each end. Both are down and the light is off. You flip the left switch up, then flip the right switch up. What does the light do?

- [ ] On, then stays on, because both switches are now up. :: That would be OR. In a two-way hallway circuit each flip toggles the light, wherever the other switch is.
- [ ] Stays off both times, because it needs both switches up to turn on. :: That would be AND. A hallway light must turn on from either end alone.
- [x] On after the first flip, then off after the second.
- [ ] Off after the first flip, then on after the second. :: The first flip makes the inputs differ (`1 0`), and XOR is 1 when they differ. So the light is on after it.

> The inputs go `0 0` (off), then `1 0` (differ, so on), then `1 1` (same, so off). XOR is 1 exactly when the two switches disagree.
```

## Step 3: XNOR is 1 when the inputs are equal

Put a bubble on XOR's output and you get **XNOR** ("not XOR"). Flip XOR's column `0110` and you get `1001`: XNOR is 1 when the inputs are **equal**.

| A | B | XOR | XNOR |
|---|---|---|---|
| 0 | 0 | 0 | 1 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

That makes XNOR a one-bit **equality tester**: the output says "these two bits match". In SystemVerilog it is the NOT of XOR, written the same way as NAND and NOR: parentheses, then `~`.

```systemverilog
module xnor_demo(input logic a, b, output logic y);
  assign y = ~(a ^ b);
endmodule
```

The key line is `assign y = ~(a ^ b);`.

```code
title: A 2-input XNOR gate
lang: sv
hint: XNOR is XOR with a NOT on the end.
hint: Put the XOR in parentheses, then `~` in front.
hint: `assign y = ~(a ^ b);`
Write the module `xnor2`. The starter is XOR, so every row is wrong.

~~~starter
module xnor2(input logic a, b, output logic y);
  assign y = a ^ b;
endmodule
~~~
~~~check
logic a, b, y;
xnor2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module xnor2(input logic a, b, output logic y);
  assign y = ~(a ^ b);
endmodule
~~~
```

```code
title: Do the two bits match?
lang: sv
hint: `match` should be 1 when `sent` and `got` are equal.
hint: Which gate is 1 for `0 0` and `1 1`?
hint: `assign match = ~(sent ^ got);`
A receiver compares the bit it **sent** with the bit it **got**. Write the module `bit_match`: the output `match` is 1 when the two bits are equal, and 0 when they differ.

~~~starter
module bit_match(input logic sent, got, output logic match);
  assign match = sent ^ got;
endmodule
~~~
~~~check
logic sent, got, match;
bit_match dut(.sent(sent), .got(got), .match(match));
initial begin
  sent = 0; got = 0; #1 `CHECK("sent=0 got=0", match, 1'b1)
  sent = 0; got = 1; #1 `CHECK("sent=0 got=1", match, 1'b0)
  sent = 1; got = 0; #1 `CHECK("sent=1 got=0", match, 1'b0)
  sent = 1; got = 1; #1 `CHECK("sent=1 got=1", match, 1'b1)
  $finish;
end
~~~
~~~solution
module bit_match(input logic sent, got, output logic match);
  assign match = ~(sent ^ got);
endmodule
~~~
```

```quiz
Which gate tells you that two input bits are the same?

- [ ] XOR :: XOR is 1 when the bits are different. It is the "mismatch" detector, the opposite of what is asked.
- [ ] AND :: AND is 1 only for `1 1`. It misses the case `0 0`, where the bits are also the same.
- [x] XNOR
- [ ] NOR :: NOR is 1 only for `0 0`. It misses `1 1`.

> The bits are the same in rows `0 0` and `1 1`, so the output must be `1001`. That column is XNOR. AND covers only `1 1` and NOR only `0 0`.
```

## Step 4: Put it together

You now know all six two-input gates. Here are their output columns, in row order (`00`, `01`, `10`, `11`):

| gate | column |
|---|---|
| AND | 0001 |
| OR | 0111 |
| NAND | 1110 |
| NOR | 1000 |
| XOR | 0110 |
| XNOR | 1001 |

Write all six in one module. Each gate is one `assign`, and all six work at once on the same two inputs.

```code
title: All six gates
lang: sv
hint: Six outputs need six `assign` lines. One is already written.
hint: NAND, NOR and XNOR need a `~` in front of parentheses.
hint: `assign y_nand = ~(a & b);` and so on for `y_nor` and `y_xnor`. XOR is `a ^ b`.
Write the module `six_gates`. Each output is one gate applied to `a` and `b`: `y_and`, `y_or`, `y_nand`, `y_nor`, `y_xor`, `y_xnor`.

~~~starter
module six_gates(input logic a, b,
                 output logic y_and, y_or, y_nand, y_nor, y_xor, y_xnor);
  assign y_and = a & b;
endmodule
~~~
~~~check
logic a, b, y_and, y_or, y_nand, y_nor, y_xor, y_xnor;
six_gates dut(.a(a), .b(b), .y_and(y_and), .y_or(y_or), .y_nand(y_nand),
              .y_nor(y_nor), .y_xor(y_xor), .y_xnor(y_xnor));
initial begin
  a = 0; b = 0; #1
  `CHECK("a=0 b=0 -> y_and", y_and, 1'b0)
  `CHECK("a=0 b=0 -> y_or", y_or, 1'b0)
  `CHECK("a=0 b=0 -> y_nand", y_nand, 1'b1)
  `CHECK("a=0 b=0 -> y_nor", y_nor, 1'b1)
  `CHECK("a=0 b=0 -> y_xor", y_xor, 1'b0)
  `CHECK("a=0 b=0 -> y_xnor", y_xnor, 1'b1)
  a = 0; b = 1; #1
  `CHECK("a=0 b=1 -> y_and", y_and, 1'b0)
  `CHECK("a=0 b=1 -> y_or", y_or, 1'b1)
  `CHECK("a=0 b=1 -> y_nand", y_nand, 1'b1)
  `CHECK("a=0 b=1 -> y_nor", y_nor, 1'b0)
  `CHECK("a=0 b=1 -> y_xor", y_xor, 1'b1)
  `CHECK("a=0 b=1 -> y_xnor", y_xnor, 1'b0)
  a = 1; b = 0; #1
  `CHECK("a=1 b=0 -> y_and", y_and, 1'b0)
  `CHECK("a=1 b=0 -> y_or", y_or, 1'b1)
  `CHECK("a=1 b=0 -> y_nand", y_nand, 1'b1)
  `CHECK("a=1 b=0 -> y_nor", y_nor, 1'b0)
  `CHECK("a=1 b=0 -> y_xor", y_xor, 1'b1)
  `CHECK("a=1 b=0 -> y_xnor", y_xnor, 1'b0)
  a = 1; b = 1; #1
  `CHECK("a=1 b=1 -> y_and", y_and, 1'b1)
  `CHECK("a=1 b=1 -> y_or", y_or, 1'b1)
  `CHECK("a=1 b=1 -> y_nand", y_nand, 1'b0)
  `CHECK("a=1 b=1 -> y_nor", y_nor, 1'b0)
  `CHECK("a=1 b=1 -> y_xor", y_xor, 1'b0)
  `CHECK("a=1 b=1 -> y_xnor", y_xnor, 1'b1)
  $finish;
end
~~~
~~~solution
module six_gates(input logic a, b,
                 output logic y_and, y_or, y_nand, y_nor, y_xor, y_xnor);
  assign y_and = a & b;
  assign y_or = a | b;
  assign y_nand = ~(a & b);
  assign y_nor = ~(a | b);
  assign y_xor = a ^ b;
  assign y_xnor = ~(a ^ b);
endmodule
~~~
```

```quiz
With inputs `a=1` and `b=1`, which of the six gates output 1? Select all that apply.

- [x] AND
- [x] OR
- [ ] NAND :: NAND is AND with a NOT on the end. AND gives 1 here, so NAND gives 0.
- [ ] NOR :: NOR is 1 only when both inputs are 0.
- [ ] XOR :: XOR is 1 only when the inputs differ, and these are equal.
- [x] XNOR

> Read the last row of the table: AND is 1, OR is 1, NAND is 0, NOR is 0, XOR is 0, XNOR is 1. The inputs are equal, so XNOR is 1 and XOR is 0.
```

## Recap

- A bubble means NOT. NAND is `~(a & b)` (column `1110`), NOR is `~(a | b)` (column `1000`).
- XOR is `a ^ b` (column `0110`): 1 when the inputs differ. It is also "flip `a` if `b` is 1".
- XNOR is `~(a ^ b)` (column `1001`): 1 when the inputs are equal.
- `~` flips what is right next to it, so put the gate in parentheses first: `~(a & b)` is not `~a & b`.
