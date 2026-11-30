# A bit on a wire: your first SystemVerilog module

```video
bG1LcjbmMbI | Writing Very First Program in Verilog · Beginners Point Shruti Jain · 3 min
```

By the end of this lesson you can describe a one-gate circuit in SystemVerilog and read the check results that say whether it works.

The video uses Verilog, the older language SystemVerilog grew from. Its `module`, port and `assign` lines work the same way here. Where its ports say `wire` or have no type, this course writes `logic`.

## Step 1: A bit is a voltage on a wire

A digital circuit is made of wires. At any moment, each wire has a **voltage**: how hard the power supply pushes on it, measured in volts (V). In this course the supply is 3.3 V. Its two sides have names:

- **VDD** is the + side, 3.3 V.
- **GND** (ground) is the − side, 0 V. Every voltage is measured from it.

A **bit** is one binary digit, 0 or 1. A wire near 0 V carries a **0**. A wire near 3.3 V carries a **1**. We only care which of the two it is. That is the **digital abstraction**: we ignore the exact voltage and keep just the bit.

Here is the first circuit you would build in Lab 1. It has a switch, a **NOT gate** and an LED (a small light). A NOT gate outputs the opposite bit from its input.

```text
3.3 V (VDD)
   |
 switch                    NOT gate
   |                     +---------+
   +------- wire n2 -----| in  out |------- wire n1 -----> LED -> 1 kΩ -> GND
   |                     +---------+
 resistor
   |
 0 V (GND)
```

- **Switch closed:** n2 connects straight to 3.3 V, so n2 = 1. The NOT gate outputs 0, n1 is at 0 V, and the LED is off.
- **Switch open:** nothing connects n2 to 3.3 V. The resistor connects it to GND. No current flows through the resistor, so there is no voltage across it, and n2 sits at 0 V, so n2 = 0. Now n1 = 1 and the LED lights.

A resistor used like this is called a **pull-down resistor**. It holds the wire at 0 when nothing else drives it.

| n2 (input) | n1 (output) | LED |
| --- | --- | --- |
| 0 | 1 | on |
| 1 | 0 | off |

```quiz
In the circuit above, the switch is **closed**. What does the LED do?

- [x] It is off, because n2 is 1 and the NOT gate makes n1 a 0.
- [ ] It is on, because the closed switch connects it to 3.3 V. :: The switch connects n2 to 3.3 V, not the LED. The LED hangs off n1, the NOT gate's output, which is the opposite of n2.
- [ ] It glows at half brightness, between the two bits. :: The gate's output is either near 0 V or near 3.3 V. A digital output does not stop halfway.
- [ ] It flickers, because the gate keeps re-checking n2. :: A gate does not take turns. It reacts to its input continuously, so a steady input gives a steady output.

> Closed switch: n2 is tied to 3.3 V, so n2 = 1. The NOT gate flips it, so n1 = 0 V = 0, and no current lights the LED. The LED is on only when the switch is open.
```

```quiz
The switch is **open**. Why is wire n2 at 0 V rather than at some random voltage?

- [ ] The switch remembers it was opened and outputs a 0. :: A switch has no memory. Open, it simply connects nothing to nothing.
- [x] The resistor joins n2 to GND, and with no current through it, n2 is at GND's 0 V.
- [ ] The NOT gate pulls its own input wire down to 0 V. :: A gate input only listens. It draws almost no current and does not set the voltage on its input wire.
- [ ] The battery's − side reaches n2 through the open switch. :: An open switch connects nothing. The only path from n2 to anything is through the resistor.

> With the switch open, the only thing touching n2 is the resistor to GND. No current flows, so the resistor has no voltage across it, and n2 sits at 0 V. Without that resistor, n2 would **float**: connected to nothing, its voltage could drift anywhere, and the gate could read either bit.
```

## Step 2: Describing the circuit in SystemVerilog

Instead of building every circuit on a breadboard, you can describe it in text and let a computer simulate it. **SystemVerilog** is a language for describing hardware. You don't write steps for a computer to follow. You describe boxes and the wires between them.

Here is the NOT gate from Step 1:

```systemverilog
module not_gate(input logic a, output logic y);
  assign y = ~a;
endmodule
```

Line by line:

- `module not_gate(...)` starts a **module**: a box with a name. Inside the brackets are its **ports**, the pins where wires enter and leave.
- `input logic a` is a wire coming in. `logic` means it carries one bit. `output logic y` is a wire going out. Ports are separated by commas, and the list ends with `);`.
- `assign y = ~a;` is the key line. `~` means NOT. `assign` connects `y` to `~a` **permanently**. It is not run once, like a line in a program. It is a gate soldered in place, so `y` changes whenever `a` changes. This is called a **continuous assignment**.
- `endmodule` closes the box. It has no semicolon.

A plain wire is even simpler: `assign y = a;` connects the output straight to the input, like the LED wired straight to the switch.

```code
title: A plain wire
lang: sv
hint: A wire copies its input to its output. There is no gate, so there is no `~`.
hint: Change the `assign` line so the right side is just `a`.
hint: `assign y = a;`
Lab 1 starts with the LED wired straight to the switch, with no gate between them. Write the module `plain_wire`: its output `y` is always the same bit as its input `a`.

The starter has a NOT gate in it. Press Run first and see which rows fail, then fix it.

~~~starter
module plain_wire(input logic a, output logic y);
  assign y = ~a;
endmodule
~~~
~~~check
logic a, y;
plain_wire dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b0)
  a = 1; #1 `CHECK("a=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module plain_wire(input logic a, output logic y);
  assign y = a;
endmodule
~~~
```

Now the NOT gate, with different names. A module can call its ports anything. Here the input is the switch, `sw`, and the output is the LED, `led`.

```code
title: A NOT gate driving an LED
lang: sv
hint: The LED is on (1) when the switch is off (0), so `led` is the opposite of `sw`.
hint: Use `~` for NOT, and use the port names `sw` and `led`, not `a` and `y`.
hint: `assign led = ~sw;`
Write the body of `switch_led`. Like Lab 1's circuit, the LED is on exactly when the switch is off.

~~~starter
module switch_led(input logic sw, output logic led);
  // write one assign line here
endmodule
~~~
~~~check
logic sw, led;
switch_led dut(.sw(sw), .led(led));
initial begin
  sw = 0; #1 `CHECK("sw=0", led, 1'b1)
  sw = 1; #1 `CHECK("sw=1", led, 1'b0)
  $finish;
end
~~~
~~~solution
module switch_led(input logic sw, output logic led);
  assign led = ~sw;
endmodule
~~~
```

## Step 3: Reading the check

When you press Run, your module is plugged into a second module called a **testbench**. A testbench is like a lab partner with a power supply and a meter. It sets your inputs, waits, measures your output, and compares it with the right answer. Here is the testbench for the NOT gate:

```systemverilog
logic a, y;
not_gate dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b1)
  a = 1; #1 `CHECK("a=1", y, 1'b0)
  $finish;
end
```

- `not_gate dut(.a(a), .y(y));` plugs your module in. `.a(a)` joins your pin `a` to the testbench's wire `a`. `dut` stands for "device under test".
- `a = 0;` sets the input. `#1` waits one time step, because a real gate needs a moment to react. Then `` `CHECK("a=0", y, 1'b1) `` says: in the row named `a=0`, `y` should be `1'b1`. That is how SystemVerilog writes "a 1-bit binary value, 1".

Each `CHECK` becomes one row of results:

```text
a=0   pass
a=1   fail   expected 0 (binary 0), got 1 (binary 1)
```

A failing row names the inputs, the right answer, and what your circuit gave. If a row says `got x`, your output has no value at all: nothing drives it. Usually the `assign` is missing, or it names the wrong port.

```quiz
You wrote a module `buf_gate` whose output should equal its input. Run gives:

~~~text
a=0   fail   expected 0 (binary 0), got 1 (binary 1)
a=1   fail   expected 1 (binary 1), got 0 (binary 0)
~~~

What is wrong?

- [ ] Nothing drives the output, so it reads as the wrong bit. :: An output with no driver shows `got x`, not a 0 or a 1. This output has a value. It is just the wrong one.
- [ ] The testbench waited only `#1`, which is too short for the gate. :: The NOT gate in Step 2 passed with the same `#1` wait. And a slow output would still show the old value, not the opposite one.
- [x] The output is always the opposite of the input, so there is a `~` that should not be there.
- [ ] Only the `a=1` row is wrong, and the first failure caused the second. :: Each row is checked on its own. Both rows fail, and in both the output is flipped.

> In both rows the circuit gives the opposite of the expected bit: 1 for input 0, and 0 for input 1. That is exactly what a NOT gate does, so the `assign` has a `~` it should not have. Reading what you *got* in every row, not only that a row failed, usually points straight at the bug.
```

```code
title: Fix it from the failing row
lang: sv
hint: Press Run on the starter and read the row. `got x` means nothing drives `y`.
hint: Look at the left side of the `assign`. Which wire is it driving? It should be the output, `y`.
hint: `assign y = ~a;`
Someone wrote this NOT gate, but every row fails. Run it, read what the rows say, and fix the one line that is wrong.

~~~starter
module not_fix(input logic a, output logic y, output logic spare);
  assign spare = ~a;
endmodule
~~~
~~~check
logic a, y, spare;
not_fix dut(.a(a), .y(y), .spare(spare));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b1)
  a = 1; #1 `CHECK("a=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module not_fix(input logic a, output logic y, output logic spare);
  assign y = ~a;
endmodule
~~~
```

## Step 4: Put it together

A real NOT-gate chip, the 7404 from your Lab 1 kit, holds six separate NOT gates in one package. Each has its own input pin and output pin. One module can hold several gates the same way: list all the ports, then write one `assign` per gate.

```systemverilog
module two_nots(input logic a, b, output logic ya, yb);
  assign ya = ~a;
  assign yb = ~b;
endmodule
```

`input logic a, b` declares two inputs at once. The two `assign` lines are two gates sitting side by side. They both work all the time, at the same time.

```code
title: Three gates from a 7404 chip
lang: sv
hint: You need three `assign` lines, one per NOT gate.
hint: Each output is the NOT of its own input: `ya` from `a`, `yb` from `b`, `yc` from `c`.
hint: `assign ya = ~a;` then the same for `yb` and `yc`.
Write the module `three_nots`: three independent NOT gates, like three of the six inside a 7404. Output `ya` is NOT `a`, `yb` is NOT `b`, and `yc` is NOT `c`.

~~~starter
module three_nots(input logic a, b, c, output logic ya, yb, yc);
  assign ya = ~a;
endmodule
~~~
~~~check
logic a, b, c, ya, yb, yc;
three_nots dut(.a(a), .b(b), .c(c), .ya(ya), .yb(yb), .yc(yc));
initial begin
  a = 0; b = 0; c = 0; #1
  `CHECK("a=0 -> ya", ya, 1'b1)
  `CHECK("b=0 -> yb", yb, 1'b1)
  `CHECK("c=0 -> yc", yc, 1'b1)
  a = 1; b = 0; c = 1; #1
  `CHECK("a=1 -> ya", ya, 1'b0)
  `CHECK("b=0 -> yb", yb, 1'b1)
  `CHECK("c=1 -> yc", yc, 1'b0)
  a = 0; b = 1; c = 0; #1
  `CHECK("a=0 -> ya", ya, 1'b1)
  `CHECK("b=1 -> yb", yb, 1'b0)
  `CHECK("c=0 -> yc", yc, 1'b1)
  $finish;
end
~~~
~~~solution
module three_nots(input logic a, b, c, output logic ya, yb, yc);
  assign ya = ~a;
  assign yb = ~b;
  assign yc = ~c;
endmodule
~~~
```

```quiz
In `three_nots`, you move the `assign yc = ~c;` line to the top, above the other two. What changes when you run it?

- [ ] `yc` now updates first, and the others one step later. :: The lines are not steps. All three gates react to their inputs at the same time, whatever order they are written in.
- [ ] It stops working, because `yc` is declared last in the ports. :: The port list only names the pins. An `assign` can come in any order.
- [x] Nothing. Each `assign` is a gate wired in place, so their order doesn't matter.
- [ ] Only the first `assign` runs, so `ya` and `yb` show `x`. :: Every `assign` is always active. None of them is skipped.

> An `assign` describes hardware, not a step in a program. Three gates on a breadboard work at once, wherever they sit. In the same way, three `assign` lines work at once, in any order. As the instructor says in Lecture 2: this looks like software, but it is not software.
```

## Recap

- A bit is a voltage on a wire: near 0 V (GND) is 0, near 3.3 V (VDD) is 1. A pull-down resistor holds an undriven wire at 0.
- A NOT gate outputs the opposite bit. In SystemVerilog it is `assign y = ~a;`.
- A module is a box with ports: `module name(input logic ..., output logic ...);`, then `assign` lines, then `endmodule`.
- An `assign` is a permanent connection. Several `assign`s all work at once, in any order.
- The check sets inputs, waits `#1`, and compares. Read what you *got* in each row. `got x` means nothing drives that output.
