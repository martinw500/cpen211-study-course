# Review: gates, transistors and timing

By the end of this lesson you can pick the right gate for a truth table, build a gate from transistors, judge whether a voltage is a valid logic level, and reason about delay and power. The steps mix the units on purpose, so each question asks you to choose the tool.

## Step 1: Which gate, and writing it

A truth table lists every input case ([AND, OR and the truth table](#/m1-gate-2)). To name a gate from its table, look at the rows where the output is 1. Worked example:

```text
A B | Y
0 0 | 0
0 1 | 1
1 0 | 1
1 1 | 0
```

Y is 1 exactly when A and B **differ**: that is XOR. If Y were 1 when they were **equal**, it would be XNOR.

```quiz
This question is new. A two-input gate has this truth table: Y = 1 only when A = 0 and B = 0. Which gate is it? Type its name.

= NOR
hint: OR is 1 when any input is 1. This gate is the opposite of that.
hint: It is OR followed by a NOT.

> Y = 1 only for 00, and 0 for the other three rows. That is the opposite of OR, which is 0 only for 00. OR followed by NOT is NOR.
```

Gates with more inputs work the same way ([Gates with three or more inputs](#/m1-gate-4)). Here is a gate described in words: `y` is 1 when **exactly one** of three inputs is 1. Each case is "this input is 1 and the other two are 0", and the three cases are joined with OR. Example: A = 0, B = 1, C = 0 matches the middle case, so Y = 1. A = 1, B = 1, C = 0 matches none, so Y = 0.

```code
title: Exactly one input is 1
lang: sv
hint: There are three cases: only a, only b, only c.
hint: "Only a" is `a & ~b & ~c`. Join the three cases with `|`.
hint: `assign y = (a & ~b & ~c) | (~a & b & ~c) | (~a & ~b & c);`
Write the module `one_of3`. The starter is a plain 3-input OR, which is also 1 when two or three inputs are 1.

~~~starter
module one_of3(input logic a, b, c, output logic y);
  assign y = a | b | c;
endmodule
~~~
~~~check
logic a, b, c, y;
one_of3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b0)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b1)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b1)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b0)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b1)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b0)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b0)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module one_of3(input logic a, b, c, output logic y);
  assign y = (a & ~b & ~c) | (~a & b & ~c) | (~a & ~b & c);
endmodule
~~~
```

## Step 2: The same gate from transistors

In CMOS, a pMOS (closed when its gate is 0) pulls the output up to VDD, and an nMOS (closed when its gate is 1) pulls it down to GND ([CMOS NAND and NOR](#/m1-cmos-3)). For a NAND, the pull-down is the **series** path (every input must be 1 to reach GND) and the pull-up is the **parallel** paths (any 0 reaches VDD). For three inputs, that is three nMOS in series and three pMOS in parallel.

```text
        VDD
   +-----+-----+
   |     |     |
A -o[   B -o[  C -o[      three pMOS in parallel
   +-----+-----+
         |
         +------ Y
         |
    A ---[ N1
         |  m1
    B ---[ N2
         |  m2
    C ---[ N3
         |
        GND
```

```code
title: A 3-input CMOS NAND
lang: sv
hint: The three nMOS must be in series, not all connected from `y` to `gnd`.
hint: Chain them through two internal wires: `n3` passes `gnd` onto `m2` (gate `c`), `n2` passes `m2` onto `m1` (gate `b`), `n1` passes `m1` onto `y` (gate `a`).
hint: `nmos n3(m2, gnd, c);` `nmos n2(m1, m2, b);` `nmos n1(y, m1, a);`
Write the module `cmos_nand3`. The starter has the right pull-up, but its three nMOS are in parallel, so some rows have both networks closed and `y` shows `x`.

~~~starter
module cmos_nand3(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2;
  pmos p1(y, vdd, a);
  pmos p2(y, vdd, b);
  pmos p3(y, vdd, c);
  nmos n1(y, gnd, a);
  nmos n2(y, gnd, b);
  nmos n3(y, gnd, c);
endmodule
~~~
~~~check
logic a, b, c; wire y;
cmos_nand3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b1)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b1)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b1)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b1)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module cmos_nand3(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2;
  pmos p1(y, vdd, a);
  pmos p2(y, vdd, b);
  pmos p3(y, vdd, c);
  nmos n3(m2, gnd, c);
  nmos n2(m1, m2, b);
  nmos n1(y, m1, a);
endmodule
~~~
```

```quiz
This question is new. In a 2-input CMOS NAND gate, the transistor N2 breaks open and never conducts. With A = 1 and B = 1, what does the output `y` show?

- [ ] 0, because both inputs are 1 and a NAND gives 0 for that row. :: The truth table assumes the path to GND is complete. With N2 gone, the series path is cut.
- [ ] 1, because the broken transistor leaves the pull-up in charge. :: With A = B = 1 both pMOS are open, so the pull-up has no path to VDD either.
- [ ] x, because the two networks fight over the output. :: A fight needs both networks closed. Here neither is.
- [x] z, because neither VDD nor GND is connected to `y`.

> A = B = 1 opens both pMOS, so there is no path to VDD. The series nMOS path to GND is cut at N2, so there is no path to GND either. Nothing drives `y`, so it floats, shown as z. A short between VDD and GND would show as x.
```

## Step 3: Valid levels and noise

A wire carries a voltage, and the receiver turns it into a bit only if it is outside the forbidden zone ([Logic levels](#/m1-volt-1)). For HCMOS (3.3 V): VIL = 1.0 V, VIH = 2.3 V, VOL = 0.1 V, VOH = 3.2 V. A voltage at or below VIL is a valid 0, at or above VIH a valid 1, and in between is forbidden. The noise margins are NMH = VOH − VIH = 0.9 V and NML = VIL − VOL = 0.9 V ([Noise margins](#/m1-volt-2)).

```code
title: Read a voltage
lang: sv
hint: A voltage is valid if it is at most 1000 mV or at least 2300 mV.
hint: The bit is 1 when `v >= 12'd2300`. Join the two valid tests with `|`.
hint: `assign valid = (v <= 12'd1000) | (v >= 12'd2300);` and `assign bit_out = (v >= 12'd2300);`
Write the module `level`. The input `v` is a voltage in millivolts. `valid` is 1 when the voltage is a valid 0 or 1 for HCMOS, and `bit_out` is 1 when it reads as a 1. The starter calls everything valid.

~~~starter
module level(input logic [11:0] v, output logic valid, output logic bit_out);
  assign valid = 1'b1;
  assign bit_out = (v >= 12'd2300);
endmodule
~~~
~~~check
logic [11:0] v;
logic valid, bit_out;
level dut(.v(v), .valid(valid), .bit_out(bit_out));
initial begin
  v = 12'd100;  #1 `CHECK("100 mV valid", valid, 1'b1) `CHECK("100 mV bit", bit_out, 1'b0)
  v = 12'd1000; #1 `CHECK("1000 mV valid", valid, 1'b1) `CHECK("1000 mV bit", bit_out, 1'b0)
  v = 12'd1500; #1 `CHECK("1500 mV valid", valid, 1'b0)
  v = 12'd2299; #1 `CHECK("2299 mV valid", valid, 1'b0)
  v = 12'd2300; #1 `CHECK("2300 mV valid", valid, 1'b1) `CHECK("2300 mV bit", bit_out, 1'b1)
  v = 12'd3200; #1 `CHECK("3200 mV valid", valid, 1'b1) `CHECK("3200 mV bit", bit_out, 1'b1)
  $finish;
end
~~~
~~~solution
module level(input logic [11:0] v, output logic valid, output logic bit_out);
  assign valid = (v <= 12'd1000) | (v >= 12'd2300);
  assign bit_out = (v >= 12'd2300);
endmodule
~~~
```

```quiz
This question is new. An HCMOS gate drives a 1 at its worst-case output, VOH = 3.2 V. Along a long wire the signal picks up noise that lowers it by 1.0 V. What does the receiver see?

- [ ] A valid 1, because 2.2 V is still more than half of 3.3 V. :: The receiver's rule is VIH = 2.3 V, not half of VDD. Anything between VIL and VIH is forbidden.
- [x] A forbidden level: 2.2 V is below VIH = 2.3 V and above VIL = 1.0 V.
- [ ] A valid 0, because the voltage went down. :: A 0 needs the voltage at or below VIL = 1.0 V. Falling to 2.2 V is not enough.
- [ ] A valid 1, because the noise margin is there to protect the signal from any amount of noise. :: The margin is 0.9 V. Noise of 1.0 V is bigger than the margin, so it is not protected.

> The 1 starts at 3.2 V and loses 1.0 V, so it arrives at 2.2 V. That is below VIH = 2.3 V (the limit for a valid 1) and above VIL = 1.0 V (the limit for a valid 0), so it is in the forbidden zone. The noise margin is 0.9 V, and this noise is 1.0 V.
```

## Step 4: Delay and power

Every gate takes time to change its output ([Propagation delay](#/m1-time-1)). In a ring of an odd number of inverting gates, the signal goes around the loop, flips each time, and the output oscillates. One full period needs the edge to go round the ring **twice**: once for the rising half and once for the falling half ([The ring oscillator](#/m1-time-2)). So period = 2 × (number of gates) × (delay per gate). With the enable NAND as the first gate and delay 1, the three-gate ring has period 6.

```code
title: A five-gate ring
lang: sv
hint: The first gate is the NAND with the enable, then four NOTs. Every gate has `#2`.
hint: The chain is out -> n1 (NAND) -> n2 -> n3 -> n4 -> out.
hint: `assign #2 n1 = ~(en & out);` then `assign #2 n2 = ~n1;` `assign #2 n3 = ~n2;` `assign #2 n4 = ~n3;` `assign #2 out = ~n4;`
Write `ring5`: five inverting gates (one NAND and four NOTs), each with delay 2, so the period is 20. The starter has only four gates, which is an even number.

~~~starter
module ring5(input logic en, output logic out);
  logic n1, n2, n3;
  assign #2 n1 = ~(en & out);
  assign #2 n2 = ~n1;
  assign #2 n3 = ~n2;
  assign #2 out = ~n3;
endmodule
~~~
~~~check
logic en, out;
ring5 dut(.en(en), .out(out));
integer t0 = 0, period = 0;
always @(posedge out) begin period = $time - t0; t0 = $time; end
initial begin
  en = 0; #20;
  `CHECK("en=0: ring held at 1", out, 1'b1)
  en = 1;
  #8 `CHECK("8 after en=1", out, 1'b1)
  #4 `CHECK("12 after en=1", out, 1'b0)
  #8 `CHECK("20 after en=1", out, 1'b0)
  #4 `CHECK("24 after en=1", out, 1'b1)
  #60;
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

```quiz
This question is new. You measure a ring of 7 NOT gates and see a period of 42 ns. How long does one NOT gate take, in ns? Type the number.

= 3
hint: Period = 2 x (number of gates) x (delay per gate).
hint: 42 divided by 14.

> The edge goes round 7 gates for the rising half and 7 again for the falling half, so the period is 14 gate delays. 42 / 14 = 3 ns each.
```

Power also depends on voltage ([Where the power goes](#/m1-time-4)). Dynamic power is ½ × a × C × VDD² × f, so with the same activity, capacitance and frequency, the power changes with the **square** of VDD. Example: from 3.3 V to 1.65 V (half), the power becomes a quarter.

```code
title: Power after lowering the supply
lang: sv
hint: Only VDD changes, so the power scales by (v_new / v_old) squared.
hint: Write the ratio, then multiply it by itself.
hint: `assign p_new = p_old * (v_new / v_old) * (v_new / v_old);`
Write the module `scale_power`: the chip uses `p_old` watts at `v_old` volts. Output the power `p_new` at `v_new` volts, with everything else the same. The starter scales by the voltage ratio once, not squared.

~~~starter
module scale_power(input real p_old, v_old, v_new, output real p_new);
  assign p_new = p_old * (v_new / v_old);
endmodule
~~~
~~~check
real p_old, v_old, v_new, p_new;
scale_power dut(.p_old(p_old), .v_old(v_old), .v_new(v_new), .p_new(p_new));
initial begin
  p_old = 1.0; v_old = 3.3; v_new = 1.65; #1
  `CHECK_TRUE("3.3 V to 1.65 V", p_new > 0.249 && p_new < 0.251, "expected about 0.25 W")
  p_old = 2.0; v_old = 1.0; v_new = 0.8; #1
  `CHECK_TRUE("1.0 V to 0.8 V", p_new > 1.279 && p_new < 1.281, "expected about 1.28 W")
  $finish;
end
~~~
~~~solution
module scale_power(input real p_old, v_old, v_new, output real p_new);
  assign p_new = p_old * (v_new / v_old) * (v_new / v_old);
endmodule
~~~
```

## Step 5: Put it together

Last, a circuit that uses a transistor-level gate and delays together. Here is a Lab 1 style check first. In Lab 1, a switch with a pull-down resistor feeds a NOT gate ([A bit on a wire](#/m1-gate-1)).

```quiz
This question is new, based on the Lab 1 circuit. A switch is wired to a NOT gate's input with a pull-down resistor to GND. The resistor falls out of the breadboard. What happens to the LED with the switch **open**?

- [ ] The LED is off, because an open switch always counts as a 0 even without a resistor. :: An open switch connects nothing. Without the resistor, nothing sets the voltage on the wire at all.
- [ ] The LED is on, because a gate input reads 0 whenever nothing at all is connected to it. :: An unconnected input is not a 0. It has no voltage of its own and can pick up noise.
- [x] It cannot be predicted: the input floats, so the gate may read either bit.
- [ ] The LED flickers at exactly the clock frequency. :: There is no clock in this circuit. A floating wire drifts with noise and has no regular rhythm.

> The pull-down resistor is what makes an open switch a 0. Without it the wire is connected to nothing. It floats, it may sit anywhere (even in the forbidden zone), and the NOT gate may read a 0 or a 1.
```

Now build a ring where two of the gates are transistor-level NOTs. A real transistor gate reacts after a delay, so here each stage's delay is a delayed wire: `assign #1 n2 = w2;` copies `w2` onto `n2` one time unit later. The first gate is the NAND with the enable. The starter forgot the delay on the last stage, so its period is 4 instead of 6.

```code
title: A ring with transistor-level NOTs
lang: sv
hint: Press Check first and read the period row. A stage is missing its one-unit delay.
hint: The last NOT drives `w3`, and `out` should follow `w3` one unit later.
hint: Replace `assign out = w3;` with `assign #1 out = w3;`
Fix `ring_cmos` so its period is 6. Keep the module `cmos_not` as it is.

~~~starter
module cmos_not(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
  nmos n1(y, gnd, a);
endmodule

module ring_cmos(input logic en, output wire out);
  logic n1;
  wire w2, n2, w3;
  assign #1 n1 = ~(en & out);
  cmos_not u2(n1, w2);
  assign #1 n2 = w2;
  cmos_not u3(n2, w3);
  assign out = w3;
endmodule
~~~
~~~check
logic en; wire out;
ring_cmos dut(.en(en), .out(out));
integer t0 = 0, period = 0;
always @(posedge out) begin period = $time - t0; t0 = $time; end
initial begin
  en = 0; #10;
  `CHECK("en=0: ring held at 1", out, 1'b1)
  en = 1;
  #2 `CHECK("2 after en=1", out, 1'b1)
  #2 `CHECK("4 after en=1", out, 1'b0)
  #3 `CHECK("7 after en=1", out, 1'b1)
  #30;
  `CHECK("period", period, 6)
  $finish;
end
~~~
~~~solution
module cmos_not(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
  nmos n1(y, gnd, a);
endmodule

module ring_cmos(input logic en, output wire out);
  logic n1;
  wire w2, n2, w3;
  assign #1 n1 = ~(en & out);
  cmos_not u2(n1, w2);
  assign #1 n2 = w2;
  cmos_not u3(n2, w3);
  assign #1 out = w3;
endmodule
~~~
```

## Recap

- Name a gate from the rows where its output is 1. Many-input gates join "this case" terms with OR.
- CMOS NAND: nMOS in series to GND, pMOS in parallel to VDD. A cut path makes `z`, and two closed paths make `x`.
- A voltage is a valid 0 at or below VIL and a valid 1 at or above VIH. Noise bigger than the noise margin can push a signal into the forbidden zone.
- A ring needs an odd number of inverting gates. Period = 2 × gates × delay.
- Dynamic power goes with VDD squared, so a lower supply saves a lot.
