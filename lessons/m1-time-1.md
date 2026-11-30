# Gates take time: propagation delay

```video
m_U0RjcU4jU | Propagation Delay in logic gates · EE Academy · 8 min
```

By the end of this lesson you can explain why a gate's output changes a little after its input, model that with `#` delays in SystemVerilog, and add up delays along a chain of gates.

## Step 1: The output arrives late

So far a gate has answered at once. A real gate does not. When its input flips, its transistors have to charge or drain the tiny wire and gate inputs they drive, and that takes a moment. The wait between an input change and the output change is the **propagation delay**. For the chips in Lab 1 it is a few nanoseconds (ns). One ns is a billionth of a second.

In Lab 1 you measure it on an oscilloscope, a screen that draws voltage against time. Lecture 2 shows a **buffer** (a gate whose output equals its input) made of two NOT gates. The scope is set to 10 ns per grid square, and the slide marks the output's rising edge 7.5 ns after the input's. A timing diagram of that, one character per 2.5 ns:

```text
time (ns)  0   10  20  30  40
a          ____‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾
y (buffer) _______‾‾‾‾‾‾‾‾‾‾‾‾‾
               ^  ^
               |  y rises at 17.5 ns
               a rises at 10 ns
```

`y` rises 3 characters after `a`: 3 × 2.5 = 7.5 ns.

Two NOT gates sit between `a` and `y`, so the 7.5 ns is the delay of **both**. Each one takes about half.

```quiz
From Lecture 2 (Sep 15), slide 68: the scope shows a buffer (two NOT gates in a row) whose output rises 7.5 ns after its input. About how long does one NOT gate take, in ns? Type the number.

= 3.75
= 3.8
hint: Two identical gates share the 7.5 ns.
hint: Divide 7.5 by 2.

> The signal passes through two NOT gates one after the other, so their delays add to 7.5 ns. One gate takes half: 3.75 ns. The lecture rounds the buffer to "about 7 ns".
```

```quiz
Lab 1 measures a buffer (two NOTs) instead of one NOT gate. Why? Pick the best reason.

- [ ] A single NOT gate has no delay, so it can't be measured. :: Every gate has a delay. A NOT's delay is just harder to read off the screen.
- [ ] Two gates give a bigger signal that fits the screen. :: The voltage swing is the same, 0 V to the supply. Only the timing differs.
- [ ] The second NOT gate cancels the delay of the first. :: Delays never cancel. Each gate adds its own, so the buffer is slower than one NOT.
- [x] Both edges go the same way, so they line up to compare.

> Through one NOT, an input that rises makes an output that falls, so the two edges go opposite ways and it is hard to say where each one starts and ends. Through two NOTs both edges rise, so you can compare like with like and then divide by 2.
```

## Step 2: Delays in SystemVerilog

SystemVerilog lets you put a delay in front of an `assign`:

```systemverilog
assign #3 y = ~a;
```

The `#3` means "wait 3 time units". If `a` changes at time 10, `y` changes at time 13, and until then `y` keeps its old value. A time unit is only a tick of the simulator. In this course we will say 1 unit is 1 ns. You already saw `#1` in the check: it is the same idea, a wait.

The key part is `#3` between `assign` and the output name. It works on any gate: `assign #3 y = a & b;` is an AND gate with a 3-unit delay.

Here is the timeline for `assign #3 y = ~a;` with `a` going 0 to 1 at time 10:

```text
time        10    11    12    13
a           1     1     1     1
y           1     1     1     0     <- old value 1 until time 13
```

```code
title: A NOT gate with a delay of 2
lang: sv
hint: The delay goes right after `assign`, before the output name.
hint: Use the number 2, written `#2`.
hint: `assign #2 y = ~a;`
Write the module `not_d`: a NOT gate whose output changes 2 time units after its input. The check looks 1 unit after a change, where the output must still be old, and 3 units after, where it must be new.

~~~starter
module not_d(input logic a, output logic y);
  assign y = ~a;
endmodule
~~~
~~~check
logic a, y;
integer t_change = 0;
not_d dut(.a(a), .y(y));
always @(y) t_change = $time;
initial begin
  a = 0; #5;
  a = 1; #1 `CHECK("1 after a rises (still old)", y, 1'b1)
  #2 `CHECK("3 after a rises (new)", y, 1'b0)
  `CHECK("delay from a rising to y falling", t_change - 5, 2)
  a = 0; #1 `CHECK("1 after a falls (still old)", y, 1'b0)
  #2 `CHECK("3 after a falls (new)", y, 1'b1)
  $finish;
end
~~~
~~~solution
module not_d(input logic a, output logic y);
  assign #2 y = ~a;
endmodule
~~~
```

```code
title: An AND gate with a delay of 3
lang: sv
hint: Same idea as the NOT gate, with `&` instead of `~`.
hint: The delay is 3, so `#3`.
hint: `assign #3 y = a & b;`
Write the module `and_d`: an AND gate whose output follows its inputs 3 time units later.

~~~starter
module and_d(input logic a, b, output logic y);
  assign y = a & b;
endmodule
~~~
~~~check
logic a, b, y;
integer t_change = 0;
and_d dut(.a(a), .b(b), .y(y));
always @(y) t_change = $time;
initial begin
  a = 1; b = 0; #5;
  b = 1; #2 `CHECK("2 after b rises (still old)", y, 1'b0)
  #2 `CHECK("4 after b rises (new)", y, 1'b1)
  `CHECK("delay from b to y", t_change - 5, 3)
  $finish;
end
~~~
~~~solution
module and_d(input logic a, b, output logic y);
  assign #3 y = a & b;
endmodule
~~~
```

```quiz
A module has `assign #3 y = ~a;`. At time 10, `a` changes from 0 to 1. What is `y` at time 12, and at time 13?

- [x] 1 at time 12 (still old), 0 at time 13.
- [ ] 0 at time 12 and 0 at time 13. :: `y` is the opposite of `a`, but the opposite shows up 3 units late. At time 12 the output has not changed yet.
- [ ] 1 at time 12 and 1 at time 13, because `#3` stops the gate from updating. :: `#3` only delays the change. After 3 units the output follows its input.
- [ ] `x` at time 12, then 0 at time 13. :: The output keeps its old value during the delay. It does not go unknown.

> Before the change `y` = ~0 = 1. The new value 0 is only applied at time 10 + 3 = 13. Until then the gate still shows its old output.
```

## Step 3: Delays add up

When one gate feeds another, the second cannot even start until the first has finished. So delays along a path **add**. Recall [Building gates from other gates](#/m1-gate-5): a NOT gate feeding a NOT gate is a buffer. With internal wire `mid` between them:

```systemverilog
assign #3 mid = ~a;
assign #3 y = ~mid;
```

If `a` changes at time 0, `mid` changes at 3, and then `y` changes at 3 + 3 = 6.

```code
title: A buffer from two delayed NOT gates
lang: sv
hint: There are two `assign` lines, one for `mid` and one for `y`.
hint: Each line gets its own `#3`.
hint: `assign #3 mid = ~a;` and `assign #3 y = ~mid;`
Write the module `buf2` with the middle wire `mid` as an output so the check can watch it. Each NOT gate has delay 3, so `mid` follows `a` after 3 units and `y` follows after 6.

~~~starter
module buf2(input logic a, output logic mid, y);
  assign mid = ~a;
  assign y = ~mid;
endmodule
~~~
~~~check
logic a, mid, y;
buf2 dut(.a(a), .mid(mid), .y(y));
initial begin
  a = 0; #10;
  a = 1; #2 `CHECK("2 after: mid still old", mid, 1'b1)
  #2 `CHECK("4 after: mid new", mid, 1'b0)
  #1 `CHECK("5 after: y still old", y, 1'b0)
  #2 `CHECK("7 after: y new", y, 1'b1)
  $finish;
end
~~~
~~~solution
module buf2(input logic a, output logic mid, y);
  assign #3 mid = ~a;
  assign #3 y = ~mid;
endmodule
~~~
```

```quiz
Three NOT gates in a row each have delay 3. Your check changes the input, waits only `#1`, then compares the output with the right answer. What does it see?

- [ ] The right answer, because the logic is correct. :: The logic is right, but the check looks before the answer has arrived.
- [ ] `x`, because the gates are still working. :: Each wire holds its old value while the delay runs. It does not go unknown.
- [ ] The first gate's new output, passed straight to the end. :: The first gate takes 3 units too. After 1 unit nothing has changed yet.
- [x] The old output, so the check fails though the circuit is fine.

> The path takes 3 + 3 + 3 = 9 units. After 1 unit nothing has changed. When a design has delays, the check must wait longer than the whole path before it compares.
```

Now Lab 1's measurement, as a model. You measure a buffer and **divide by 2**. Say the scope shows a buffer delay of 10 ns, and the two NOT gates are the same.

```code
title: From Lab 1: one NOT gate from a buffer measurement
lang: sv
hint: The buffer delay is 10, and two equal gates share it.
hint: Each NOT gate has delay 10 / 2 = 5.
hint: `assign #5 mid = ~a;` and `assign #5 y = ~mid;`
From Lab 1 (Step 5, method 1; the 10 ns is made up): the scope shows a buffer's output rising 10 ns after its input. Write `buf_lab` from two identical NOT gates that reproduces that. Work out each gate's delay first.

~~~starter
module buf_lab(input logic a, output logic mid, y);
  assign #10 mid = ~a;
  assign #10 y = ~mid;
endmodule
~~~
~~~check
logic a, mid, y;
buf_lab dut(.a(a), .mid(mid), .y(y));
initial begin
  a = 0; #30;
  a = 1; #4 `CHECK("4 after: mid still old", mid, 1'b1)
  #2 `CHECK("6 after: mid new", mid, 1'b0)
  #3 `CHECK("9 after: y still old", y, 1'b0)
  #2 `CHECK("11 after: y new", y, 1'b1)
  $finish;
end
~~~
~~~solution
module buf_lab(input logic a, output logic mid, y);
  assign #5 mid = ~a;
  assign #5 y = ~mid;
endmodule
~~~
```

## Step 4: Put it together

A signal takes the path from the input you change to the output you watch, and its delay is the sum of the gates **on that path**. Here are three gates:

```text
        +-----+  x    +-----+  z    +-----+
 a ---->| NOT |------>| AND |------>| NOT |----> y
        | #2  |   b ->|  #3 |       |  #2 |
        +-----+       +-----+       +-----+
```

```code
title: A chain with three different delays
lang: sv
hint: Three assigns, one per gate, each with its own delay.
hint: `x` is NOT a (delay 2), `z` is x AND b (delay 3), `y` is NOT z (delay 2).
hint: `assign #2 x = ~a;` then `assign #3 z = x & b;` then `assign #2 y = ~z;`
Write `chain`. Inputs `a` and `b`. Outputs `x`, `z` and `y` are the three gate outputs in the drawing. The check changes `a` (with `b` = 1) and looks at each gate output just before and just after it should change.

~~~starter
module chain(input logic a, b, output logic x, z, y);
  assign x = ~a;
  assign z = x & b;
  assign y = ~z;
endmodule
~~~
~~~check
logic a, b, x, z, y;
integer t_change = 0;
chain dut(.a(a), .b(b), .x(x), .z(z), .y(y));
always @(y) t_change = $time;
initial begin
  a = 0; b = 1; #20;
  a = 1; #1 `CHECK("1 after: x still old", x, 1'b1)
  #2 `CHECK("3 after: x new", x, 1'b0)
  `CHECK("3 after: z still old", z, 1'b1)
  #3 `CHECK("6 after: z new", z, 1'b0)
  `CHECK("6 after: y still old", y, 1'b0)
  #2 `CHECK("8 after: y new", y, 1'b1)
  `CHECK("whole path delay from a to y", t_change - 20, 7)
  $finish;
end
~~~
~~~solution
module chain(input logic a, b, output logic x, z, y);
  assign #2 x = ~a;
  assign #3 z = x & b;
  assign #2 y = ~z;
endmodule
~~~
```

```quiz
In `chain`, `a` is 0 (so `x` is 1) and `b` is 0. Then `b` rises to 1. How long until `y` changes?

- [ ] 7 units, the sum of all three gates. :: Only the gates on the path from `b` to `y` count. `b` does not pass through the first NOT gate.
- [x] 5 units: the AND (3) plus the last NOT (2).
- [ ] 3 units, the delay of the gate `b` feeds. :: The AND gate's output `z` changes after 3, but `y` is one more gate away and takes 2 more.
- [ ] 2 units, since only the last gate drives `y`. :: The last gate cannot start until `z` has changed.

> `b` enters at the AND gate. With `x` = 1, `z` goes from 0 to 1 after 3 units, and then `y` goes from 1 to 0 after 2 more: 5 in all. Different inputs of one circuit can have different delays to the same output.
```

## Recap

- A gate's output changes a short propagation delay after its input, a few ns for the lab chips.
- `assign #3 y = ~a;` models a 3-unit delay. Until then the output keeps its old value.
- Delays along a path add. A buffer of two NOTs has twice one NOT's delay, so measure a buffer and divide by 2 (Lab 1).
- A check must wait longer than the whole path before it compares.
- Different input-to-output paths in one circuit can have different delays.
