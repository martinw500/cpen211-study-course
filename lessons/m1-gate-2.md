# AND, OR and the truth table

```video
gI-qXk7XojA | Boolean Logic & Logic Gates: Crash Course Computer Science #3 · CrashCourse · 10 min
```

By the end of this lesson you can read and write a truth table, and describe AND and OR gates in SystemVerilog with `&` and `|`.

## Step 1: A truth table lists every case

A gate has no memory, so its output depends only on its inputs right now. That means you can describe a gate completely by listing every possible input and the output it gives. That list is a **truth table**.

Each input is one bit, so it has 2 values. Two inputs make 4 combinations. Write the rows in **binary order**, counting up with the last input changing fastest:

| A | B | Y |
|---|---|---|
| 0 | 0 | ? |
| 0 | 1 | ? |
| 1 | 0 | ? |
| 1 | 1 | ? |

Each extra input doubles the rows, because every old row now comes twice: once with the new input at 0 and once at 1. One input gives 2 rows, two give 4, and three give 8.

A module can have several inputs and several outputs. List them all in the port list, separated by commas. Text after `//` is a **comment**: the simulator ignores it, and it is there for people.

```systemverilog
module two_outs(input logic a, output logic same, flipped);
  assign same = a;      // a plain wire
  assign flipped = ~a;  // a NOT gate
endmodule
```

Both `assign` lines work all the time, side by side. [A bit on a wire](#/m1-gate-1) showed that.

```quiz
A gate has 3 inputs. How many rows does its truth table have?

= 8
hint: Two inputs gave 4 rows. A third input doubles that.
hint: 2 × 2 × 2.

> Every input has 2 values and the inputs are independent, so the rows multiply: 2 × 2 × 2 = 8. With N inputs there are 2^N rows.
```

```code
title: One input, two outputs
lang: sv
hint: Press Check and read which rows fail. One output is already right.
hint: `copy` should be a plain wire, with no `~`. `flip` should be the NOT.
hint: `assign copy = a;` and `assign flip = ~a;`
Write the module `copy_flip`. Its output `copy` is always equal to `a`, and its output `flip` is always the opposite of `a`.

~~~starter
module copy_flip(input logic a, output logic copy, flip);
  assign copy = ~a;
  assign flip = ~a;
endmodule
~~~
~~~check
logic a, copy, flip;
copy_flip dut(.a(a), .copy(copy), .flip(flip));
initial begin
  a = 0; #1
  `CHECK("a=0 -> copy", copy, 1'b0)
  `CHECK("a=0 -> flip", flip, 1'b1)
  a = 1; #1
  `CHECK("a=1 -> copy", copy, 1'b1)
  `CHECK("a=1 -> flip", flip, 1'b0)
  $finish;
end
~~~
~~~solution
module copy_flip(input logic a, output logic copy, flip);
  assign copy = a;
  assign flip = ~a;
endmodule
~~~
```

## Step 2: AND is 1 only when every input is 1

Picture a hallway light with two switches wired **in series**, one after the other in the same wire. Current reaches the lamp only if the first switch is closed **and** the second is closed. If either is open, the wire is cut. That is an **AND** gate: the output is 1 only when every input is 1.

| A | B | Y = A AND B |
|---|---|---|
| 0 | 0 | 0 |
| 0 | 1 | 0 |
| 1 | 0 | 0 |
| 1 | 1 | 1 |

In Boolean algebra, AND is written like multiplication: `Y = AB`. That fits, because 1 × 1 = 1 and anything times 0 is 0. In SystemVerilog the operator is `&`:

```systemverilog
module and_demo(input logic a, b, output logic y);
  assign y = a & b;
endmodule
```

The key line is `assign y = a & b;`. The gate is permanently wired, so `y` follows `a` and `b` all the time. (As the lecture says, this is a pretty useless hallway switch: the light turns on only if both switches are closed, so neither switch alone can turn it on. Real hallways use a different gate, coming in the next lesson.)

```code
title: A 2-input AND gate
lang: sv
hint: The output is 1 only when both inputs are 1.
hint: The AND operator is `&`.
hint: `assign y = a & b;`
Write the module `and2`: `y` is 1 only when `a` and `b` are both 1. The starter uses the wrong operator.

~~~starter
module and2(input logic a, b, output logic y);
  assign y = a | b;
endmodule
~~~
~~~check
logic a, b, y;
and2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module and2(input logic a, b, output logic y);
  assign y = a & b;
endmodule
~~~
```

```code
title: Alarm only when armed
lang: sv
hint: The alarm needs two things to be true at once.
hint: "At once" means AND.
hint: `assign alarm = door_open & armed;`
A door sensor gives `door_open = 1` when the door is open. A switch gives `armed = 1` when the system is on. Write the module `door_alarm`: the output `alarm` is 1 only when the door is open **and** the system is armed.

~~~starter
module door_alarm(input logic door_open, armed, output logic alarm);
  assign alarm = door_open;
endmodule
~~~
~~~check
logic door_open, armed, alarm;
door_alarm dut(.door_open(door_open), .armed(armed), .alarm(alarm));
initial begin
  door_open = 0; armed = 0; #1 `CHECK("door=0 armed=0", alarm, 1'b0)
  door_open = 0; armed = 1; #1 `CHECK("door=0 armed=1", alarm, 1'b0)
  door_open = 1; armed = 0; #1 `CHECK("door=1 armed=0", alarm, 1'b0)
  door_open = 1; armed = 1; #1 `CHECK("door=1 armed=1", alarm, 1'b1)
  $finish;
end
~~~
~~~solution
module door_alarm(input logic door_open, armed, output logic alarm);
  assign alarm = door_open & armed;
endmodule
~~~
```

```quiz
Two switches in series light a lamp, and the lamp is **off**. Which statement must be true?

- [ ] Both switches are open. :: That would turn the lamp off, but so would just one open switch. The lamp is off in three of the four cases, so you cannot say both.
- [x] At least one switch is open.
- [ ] Exactly one of the two switches is open. :: Both open also cuts the wire, so the lamp is off then too.
- [ ] Both switches are closed. :: Closed switches let the current through. With both closed, the wire is whole and the lamp is on.

> The lamp is on only in the row where both switches are closed. Every other row (3 of 4) gives an off lamp, so all you learn from "off" is that at least one input is 0.
```

## Step 3: OR is 1 when any input is 1

Now wire the two switches **in parallel**: side by side, each making its own path to the lamp. Current gets through if the first switch is closed **or** the second is closed (or both). That is an **OR** gate: the output is 1 if any input is 1.

| A | B | Y = A OR B |
|---|---|---|
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 1 |

Boolean algebra writes OR as `Y = A + B`. Here `+` means OR, not addition, so `1 + 1 = 1`: a lamp with two closed switches in parallel is just on, not "twice on". In SystemVerilog the OR operator is `|` (a vertical bar). Do not write `+` there: in SystemVerilog, `+` is real addition, which a later lesson uses for adding numbers.

```systemverilog
module or_demo(input logic a, b, output logic y);
  assign y = a | b;
endmodule
```

The key line is `assign y = a | b;`. It differs from AND's line by one character. The two gates disagree only in the rows with exactly one 1 (`0 1` and `1 0`).

```code
title: A 2-input OR gate
lang: sv
hint: The output is 1 when at least one input is 1.
hint: The OR operator is `|`, not `&`.
hint: `assign y = a | b;`
Write the module `or2`: `y` is 1 when `a` is 1, when `b` is 1, or when both are.

~~~starter
module or2(input logic a, b, output logic y);
  assign y = a & b;
endmodule
~~~
~~~check
logic a, b, y;
or2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module or2(input logic a, b, output logic y);
  assign y = a | b;
endmodule
~~~
```

```quiz
In Boolean algebra, `A + B` is OR. What is `1 + 1`?

= 1
hint: This is OR, not addition. When is an OR output 1?
hint: OR is 1 when at least one input is 1.

> OR gives 1 when any input is 1, and both are. The answer is 1, not 2, because a wire can carry only a 0 or a 1. (In the next numbers lessons, `+` on binary numbers will mean real addition, and 1 + 1 will need a second bit.)
```

```quiz
Two switches in parallel light a lamp, and the lamp is **off**. What do you know?

- [ ] At least one switch is open. :: That is true of AND. For OR, one closed switch is already enough to light the lamp.
- [ ] Exactly one switch is closed. :: A single closed switch would give the current its own path, so the lamp would be on.
- [x] Both switches are open.
- [ ] Both switches are closed. :: Then the lamp would be on, with two paths for the current.

> For OR the lamp is off in only one row, the one with every input at 0. So "off" tells you everything: both switches are open.
```

## Step 4: Put it together

AND and OR look at the same inputs and answer different questions. Compare the two columns for the same rows:

| A | B | AND | OR |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 0 | 1 |
| 1 | 0 | 0 | 1 |
| 1 | 1 | 1 | 1 |

Read down a column and you get its four-bit pattern in row order: AND is `0001` and OR is `0111`. A module can hold both gates, since two `assign` lines work side by side from the same two inputs.

```code
title: AND and OR from the same inputs
lang: sv
hint: There are two outputs, so you need two `assign` lines.
hint: `y_and` uses `&` and `y_or` uses `|`.
hint: `assign y_and = a & b;` and `assign y_or = a | b;`
Write the module `and_or`. Output `y_and` is `a AND b`, and output `y_or` is `a OR b`.

~~~starter
module and_or(input logic a, b, output logic y_and, y_or);
  assign y_and = a & b;
endmodule
~~~
~~~check
logic a, b, y_and, y_or;
and_or dut(.a(a), .b(b), .y_and(y_and), .y_or(y_or));
initial begin
  a = 0; b = 0; #1
  `CHECK("a=0 b=0 -> y_and", y_and, 1'b0)
  `CHECK("a=0 b=0 -> y_or", y_or, 1'b0)
  a = 0; b = 1; #1
  `CHECK("a=0 b=1 -> y_and", y_and, 1'b0)
  `CHECK("a=0 b=1 -> y_or", y_or, 1'b1)
  a = 1; b = 0; #1
  `CHECK("a=1 b=0 -> y_and", y_and, 1'b0)
  `CHECK("a=1 b=0 -> y_or", y_or, 1'b1)
  a = 1; b = 1; #1
  `CHECK("a=1 b=1 -> y_and", y_and, 1'b1)
  `CHECK("a=1 b=1 -> y_or", y_or, 1'b1)
  $finish;
end
~~~
~~~solution
module and_or(input logic a, b, output logic y_and, y_or);
  assign y_and = a & b;
  assign y_or = a | b;
endmodule
~~~
```

```quiz
A gate's truth table output column, in row order (`00`, `01`, `10`, `11`), reads `0111`. Which gate is it?

- [ ] AND :: AND is `0001`. It is 1 only in the last row.
- [x] OR
- [ ] NOT :: NOT has one input, so its table has 2 rows, not 4.
- [ ] A wire from `a` :: A plain wire from `a` would give `0011`, and it would ignore `b`.

> `0111` is 1 in every row except `00`: output 1 when any input is 1. That is OR.
```

## Recap

- A truth table lists every input combination in binary order. N inputs give 2^N rows.
- AND is 1 only when every input is 1 (switches in series). It is `a & b`, and `Y = AB` in Boolean algebra.
- OR is 1 when any input is 1 (switches in parallel). It is `a | b`, and `Y = A + B` in Boolean algebra, where `1 + 1 = 1`.
- A module may have several inputs and several outputs. `//` starts a comment.
- AND's column is `0001` and OR's is `0111`.
