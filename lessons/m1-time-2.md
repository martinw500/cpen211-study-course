# The ring oscillator

```video
u4L4QiFGgVQ | Ring Oscillator (Basics, Circuit, Working & Operating Frequency) Explained · Engineering Funda · 4 min
```

By the end of this lesson you can explain why an odd number of NOT gates in a loop oscillates, and use period and frequency to get one gate's delay from a measured wave.

## Step 1: A loop that can never settle

In Lab 1 you connect 9 NOT gates in a loop: each output feeds the next input, and the last output feeds the first input. It is called a **ring oscillator**. An **oscillator** is a circuit whose output keeps flipping between 0 and 1 by itself. There is no input and no output pin. You can look at any wire in the ring.

Why does it flip? Cut the ring open and follow one change. Say the first wire rises from 0 to 1. Each NOT gate flips it, a delay later, so it travels along the chain and comes out the end as a 0, the **opposite** of where it started. In a ring, that end is wired back to the start. The start was told to become 0 just after it became 1, so it flips again. The change goes round and round, and the loop never settles.

```figure
circuit
Three NOTs in a row: an odd number, so out is the opposite of in
in in
p = NOT in
q = NOT p
o = NOT q
out o@out
label p ""
label q ""
```

Now wire the end back to the start:

```figure
circuit
The same three NOTs in a ring
a = NOT c
b = NOT a
c = NOT b
step a | Say wire a becomes 1.
step b | One delay later, b becomes 0.
step c | One delay later, c becomes 1. It's wired back to the first NOT.
step a | So one delay later, a must become 0: the opposite of where it started. Round it goes again, for ever.
label c "c"
```

With an **even** number of NOT gates, the end of the chain is the same as the start, so the loop agrees with itself and sits still.

```code
title: Cut the ring open: three NOT gates in a row
lang: sv
hint: Three NOT gates in a row, so you need two internal wires, `n1` and `n2`.
hint: Each gate has `#2`. The first reads `a`, the last drives `y`.
hint: `assign #2 n1 = ~a;`, `assign #2 n2 = ~n1;`, `assign #2 y = ~n2;`
Write the module `chain3`: `y` is `a` flipped, after three NOT gates with delay 2 each. Note that `y` ends up the opposite of `a`.

~~~starter
module chain3(input logic a, output logic y);
  assign y = a;
endmodule
~~~
~~~check
logic a, y;
chain3 dut(.a(a), .y(y));
initial begin
  a = 0; #10;
  `CHECK("a=0 settled: y", y, 1'b1)
  a = 1; #5 `CHECK("5 after a rises: y still old", y, 1'b1)
  #2 `CHECK("7 after a rises: y new", y, 1'b0)
  $finish;
end
~~~
~~~solution
module chain3(input logic a, output logic y);
  logic n1, n2;
  assign #2 n1 = ~a;
  assign #2 n2 = ~n1;
  assign #2 y = ~n2;
endmodule
~~~
```

```quiz
You connect two NOT gates in a loop: the first output feeds the second input, and the second output feeds the first input. What does it do?

- [ ] It oscillates, like the 9-gate ring, only faster. :: Two NOTs flip a change twice, so it comes back as the same value. It agrees with itself and has no reason to flip again.
- [ ] It flips once and then stops. :: Once the two wires are opposite, each NOT already agrees with its input. Nothing pushes them again.
- [ ] It breaks, because no input is connected. :: A loop needs no input. Each gate's input is another gate's output, and that is a legal circuit.
- [x] It holds a steady value, in one of two states.

> A loop of two NOTs has two stable states. It remembers which one it is in. That is the first idea behind memory, and Module 3 builds on it.
```

## Step 2: Period and frequency

Each wire in the ring is a **square wave**: high for a while, low for a while, repeating. The time of one full high-and-low cycle is the **period**, T. The number of cycles per second is the **frequency**, f. They are inverses:

```text
f = 1 / T      (T in seconds gives f in hertz, Hz)
T = 1 / f
```

For T in ns, f in MHz is 1000 / T. For example, T = 20 ns gives f = 1000 / 20 = 50 MHz.

How does the period relate to one gate's delay, t? A change must go once around all N gates to come back flipped, and that takes N × t. Then the new value has to go round again to flip it back. So one full cycle takes **two** trips:

```text
T = 2 × N × t
```

Worked example from Lab 1's 9 gates: if each gate takes 4 ns, T = 2 × 9 × 4 = 72 ns.

```quiz
A ring of 7 NOT gates has 5 ns delay per gate. What is its period T, in ns? Type the number.

= 70
hint: One trip around takes N × t.
hint: A full period is two trips: 2 × 7 × 5.

> One trip is 7 × 5 = 35 ns and flips the wire once. The full cycle (up, then down) is two trips: 70 ns.
```

```quiz
A ring oscillator has period T = 100 ns. What is its frequency in MHz? Type the number.

= 10
hint: f = 1 / T. In ns and MHz, f = 1000 / T.
hint: 1000 / 100.

> f = 1 / 100 ns = 10 million cycles per second = 10 MHz.
```

## Step 3: Starting the ring in simulation

In a real ring, noise gives the wires a little push at power-on and the ring starts. In a simulator there is no noise. Every wire begins as `x` (unknown), and a NOT of `x` is `x`. So the ring stays at `x` forever.

The fix is to replace one NOT by a **NAND with an enable**. With `en` = 0, a NAND outputs 1 whatever its other input is, which forces a known value onto the ring. With `en` = 1, `~(en & out)` is just `~out`, a NOT, and the ring runs.

```systemverilog
assign #1 n1 = ~(en & out);   // NAND: acts as a NOT when en = 1
```

Trace a ring of three gates, delay 1, when `en` rises. At rest (`en` = 0): n1 = 1, n2 = 0, out = 1. After `en` = 1, `out` stays 1 for 3 units, then falls, and then rises 3 units later, so the period is 6.

```code
title: A three-gate ring with an enable
lang: sv
hint: The first gate is the NAND `~(en & out)`, the other two are plain NOTs.
hint: The chain is out -> n1 (NAND) -> n2 (NOT) -> out (NOT). Every gate has `#1`.
hint: `assign #1 n1 = ~(en & out);` `assign #1 n2 = ~n1;` `assign #1 out = ~n2;`
Write `ring3`. The wire `out` is both the ring's last gate output and an output port. Hold `en` low to start, then raise it.

~~~starter
module ring3(input logic en, output logic out);
  logic n1, n2;
  assign #1 n1 = ~out;
  assign #1 n2 = ~n1;
  assign #1 out = ~n2;
endmodule
~~~
~~~check
logic en, out;
ring3 dut(.en(en), .out(out));
integer t0 = 0, period = 0;
always @(posedge out) begin period = $time - t0; t0 = $time; end
initial begin
  en = 0; #10;
  `CHECK("en=0: ring held at 1", out, 1'b1)
  en = 1;
  #2 `CHECK("2 after en=1", out, 1'b1)
  #2 `CHECK("4 after en=1", out, 1'b0)
  #3 `CHECK("7 after en=1", out, 1'b1)
  #3 `CHECK("10 after en=1", out, 1'b0)
  #30;
  `CHECK("period", period, 6)
  $finish;
end
~~~
~~~solution
module ring3(input logic en, output logic out);
  logic n1, n2;
  assign #1 n1 = ~(en & out);
  assign #1 n2 = ~n1;
  assign #1 out = ~n2;
endmodule
~~~
```

Here is a ring with **four** gates, still with the enable. Nothing will move in it, because four flips agree with themselves.

```code
title: Make the even ring oscillate
lang: sv
hint: Press Check first. The ring is stuck. Four gates is an even number.
hint: Remove one NOT gate, so the ring has three gates in all (the NAND and two NOTs).
hint: Delete the `n3` line and let `out = ~n2` finish the ring.
This module has four gates and does not oscillate. Change it to three gates, each with delay 1, keeping the name `ring4` and the ports.

~~~starter
module ring4(input logic en, output logic out);
  logic n1, n2, n3;
  assign #1 n1 = ~(en & out);
  assign #1 n2 = ~n1;
  assign #1 n3 = ~n2;
  assign #1 out = ~n3;
endmodule
~~~
~~~check
logic en, out;
ring4 dut(.en(en), .out(out));
initial begin
  en = 0; #10;
  `CHECK("en=0: ring held at 1", out, 1'b1)
  en = 1;
  #2 `CHECK("2 after en=1", out, 1'b1)
  #2 `CHECK("4 after en=1", out, 1'b0)
  #3 `CHECK("7 after en=1", out, 1'b1)
  #3 `CHECK("10 after en=1", out, 1'b0)
  $finish;
end
~~~
~~~solution
module ring4(input logic en, output logic out);
  logic n1, n2;
  assign #1 n1 = ~(en & out);
  assign #1 n2 = ~n1;
  assign #1 out = ~n2;
endmodule
~~~
```

```quiz
Without the enable, the simulated ring stays at `x` forever. Why does a real ring on a breadboard start oscillating anyway?

- [ ] Real NOT gates have no delay, so they flip instantly. :: Real gates have a delay, and the ring's period depends on it.
- [ ] The battery sends a pulse around the loop when it is connected. :: There is no special pulse. Any signal in the ring has to come from the gates themselves.
- [x] Electrical noise gives some wire a small push.
- [ ] Real NOT gates turn `x` into 0 on their own. :: There is no `x` in a real circuit. Every wire is at some voltage. It is just unclear which side of the switching point it is on.

> The simulator's `x` means "unknown" and a NOT of unknown stays unknown. A real wire has a voltage, and any tiny noise tips the first gate one way. From there the loop runs.
```

## Step 4: From Lab 1: the delay from the period

Lab 1's second way to measure a NOT gate: read the ring's period off the scope and solve T = 2 × N × t for t:

```text
t = T / (2 × N)       e.g. 9 gates, T = 72 ns:  t = 72 / 18 = 4 ns
```

Now go the other way, as a model. A real 3-gate ring shows T = 36 ns. What delay per gate matches that?

```code
title: From Lab 1: set the gate delay from a measured period
lang: sv
hint: T = 2 × N × t, so t = T / (2 × N).
hint: N = 3 and T = 36, so t = 36 / 6.
hint: Change all three delays to `#6`.
From Lab 1 (Step 5, method 2; a made-up 3-gate ring): the ring shows a period of 36 ns. Set the delay of each gate so the model's period is 36 (the unit is 1 ns). The starter has delay 1.

~~~starter
module ring_lab(input logic en, output logic out);
  logic n1, n2;
  assign #1 n1 = ~(en & out);
  assign #1 n2 = ~n1;
  assign #1 out = ~n2;
endmodule
~~~
~~~check
logic en, out;
ring_lab dut(.en(en), .out(out));
integer t0 = 0, period = 0;
always @(posedge out) begin period = $time - t0; t0 = $time; end
initial begin
  en = 0; #40;
  en = 1; #300;
  `CHECK("period", period, 36)
  $finish;
end
~~~
~~~solution
module ring_lab(input logic en, output logic out);
  logic n1, n2;
  assign #6 n1 = ~(en & out);
  assign #6 n2 = ~n1;
  assign #6 out = ~n2;
endmodule
~~~
```

```quiz
From Lab 1: you measured one NOT gate's delay two ways. Method 1 compared a buffer's input and output edges, and method 2 used the ring's period. The lab asks: is the ring-period method more or less reliable? Why?

- [x] More reliable: it measures a long time, so reading error shrinks.
- [ ] Less reliable, because the ring has 9 gates and any of them could be wrong. :: The ring gives the average of all of them, which is a feature. One odd gate is spread across 9.
- [ ] Equally reliable, because both measure the same wire. :: They measure different quantities. Method 1 divides a short time by 2, and method 2 divides a long time by 18.
- [ ] Less reliable, because a ring has no input to start it. :: A real ring starts from noise, and the scope shows it fine. That doesn't hurt the number.

> If the scope can only be read to about 1 ns, then method 1 (about 7 ns, divided by 2) is uncertain by around 0.5 ns per gate. Method 2 measures about 72 ns and divides by 18, so the same 1 ns reading error becomes about 0.06 ns per gate. The answer is also the average delay over all the gates, and over rising and falling edges. (The lab leaves this question open. This is our reasoning, not an official answer.)
```

## Step 5: Put it together

Build a ring of five gates, each with delay 2, and let the check measure its period.

```code
title: A 5-gate ring with period 20
lang: sv
hint: Five gates need four internal wires, `n1` to `n4`, with `out` as the fifth.
hint: The first gate is the NAND with `en`. The other four are NOTs, all `#2`.
hint: `n1 = ~(en & out)`, `n2 = ~n1`, `n3 = ~n2`, `n4 = ~n3`, `out = ~n4`.
Write `ring5`. Expected period: T = 2 × 5 × 2 = 20, so f = 1000 / 20 = 50 MHz in real units of ns.

~~~starter
module ring5(input logic en, output logic out);
  logic n1, n2, n3, n4;
  // write the five gates here
endmodule
~~~
~~~check
logic en, out;
ring5 dut(.en(en), .out(out));
integer t0 = 0, period = 0;
always @(posedge out) begin period = $time - t0; t0 = $time; end
initial begin
  en = 0; #30;
  `CHECK("en=0: ring held at 1", out, 1'b1)
  en = 1; #200;
  `CHECK("period", period, 20)
  $finish;
end
~~~
~~~solution
module ring5(input logic en, output logic out);
  logic n1, n2, n3, n4;
  assign #2 n1 = ~(en & out);
  assign #2 n2 = ~n1;
  assign #2 n3 = ~n2;
  assign #2 n4 = ~n3;
  assign #2 out = ~n4;
endmodule
~~~
```

## Recap

- An odd number of NOT gates in a loop can never settle, so it oscillates. An even number holds a value.
- One full period is two trips round the loop: T = 2 × N × t. Frequency is f = 1 / T.
- Lab 1: measure the ring's period, then t = T / (2 × N). This is more reliable than reading one short delay, because the reading error is divided by a big number.
- A simulated ring stays at `x`, so use a NAND with an enable to start it from a known state.
