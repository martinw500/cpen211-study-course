# The transistor is a switch

```video
IcrBqCFLHIY | How Does a Transistor Work? · Veritasium · 6 min
```

By the end of this lesson you can explain how an nMOS and a pMOS transistor work as switches, describe them in SystemVerilog, and predict when a wire is 0, 1, floating or shorted.

## Step 1: What is inside a transistor

Every gate you have written so far is built from **transistors**. A transistor is a switch with three terminals. Two of them, the **source** and the **drain**, are the two ends of the switch. The third, the **gate**, is the control: the voltage on it opens or closes the switch. (This "gate" is a terminal on a transistor, not a logic gate.)

It is made of **silicon**. Pure silicon is a poor conductor: it has almost no free charges to carry a current. Add a tiny amount of another element, called **doping**, and it conducts well. Arsenic gives **n-type** silicon, with free electrons (negative). Boron gives **p-type** silicon, with "holes", missing electrons that act like free positive charges.

An **nMOS** transistor, seen from the side:

```text
              gate (input)
                 |
           +===========+      <- conductor
           |  oxide    |      <- insulator, about ten atoms thick
 source ---+--+     +--+--- drain
           |n |     | n|
           +--+     +--+
        p-type silicon (no free electrons in the gap)
```

The source and drain are n-type islands in p-type silicon. Between them is a gap of p-type silicon that blocks current. The gate sits above the gap on a very thin layer of **silicon dioxide** (glass), which is an insulator.

- **Gate at 3.3 V (a 1):** the gate fills with positive charge. It pulls electrons up into a thin layer just under the oxide. That layer now acts like n-type silicon, a **channel** joining source to drain. The switch is **closed** (ON).
- **Gate at 0 V (a 0):** no charge, no channel. The gap blocks current. The switch is **open** (OFF).

No current flows into the gate: the oxide is an insulator. The gate only holds a charge, like one plate of a capacitor.

```quiz
An nMOS transistor's gate is at 3.3 V and its channel is formed. How much current flows **into the gate** itself?

- [ ] A steady current, which is what keeps the channel open. :: The channel is held by the gate's charge, not by a current. Once the gate is charged, nothing more has to flow in.
- [x] Almost none, because the oxide is an insulator.
- [ ] The same current that flows from source to drain, all of it. :: That current flows sideways through the channel. The gate is cut off from the channel by the oxide.
- [ ] Half the channel current, shared between gate and drain. :: The gate is not part of the source-drain path at all. The oxide keeps it apart.

> The gate is a conductor sitting on glass. It charges up, and that charge pulls electrons into the channel, but no current passes through the oxide. That is why one gate output can drive many transistor gates: they take almost no current.
```

```quiz
The lecture says the oxide in a modern chip is about ten atoms thick, and that this is why such a chip runs at about 1 V. Why can't you put 5 V on that gate?

- [ ] The channel would get so wide that the transistor could never turn off. :: Too much gate voltage does not stretch the channel open forever. The danger is to the oxide itself.
- [ ] A 5 V gate would turn the nMOS into a pMOS for good. :: The type of transistor is fixed by its doping when it is made. Gate voltage only forms or removes the channel.
- [x] The thin oxide would break down and destroy the transistor.
- [ ] A chip built for 1 V would read 5 V as a 0, not a 1. :: The problem is not how the voltage is read. A layer ten atoms thick cannot hold off that much voltage.

> An insulator only holds off so much voltage per atom of thickness. Ten atoms of oxide is fine at 1 V but breaks down at 5 V, and a broken oxide means a dead transistor. The same reason makes static electricity (thousands of volts from your finger) kill chips in your kit.
```

## Step 2: The nMOS switch in SystemVerilog

Here is the nMOS symbol, and how this course draws it in text:

```text
      drain               y
        |                 |
 gate --[    nMOS      a ---[  n1
        |                 |
      source             GND
```

`a ---[` means the wire `a` goes to the gate. The switch closes when `a` is 1. A common job is to pull a wire down: the source goes to GND, the drain goes to the output `y`.

SystemVerilog can describe transistors directly, with a **switch-level primitive**. Like the `nand g4(y4, b, c);` primitive in [Building gates from other gates](#/m1-gate-5), the output comes first:

```systemverilog
module pull_down_demo(input logic a, output wire y);
  supply0 gnd;          // a wire held at 0 V forever
  nmos n1(y, gnd, a);   // (wire it drives, wire it passes, gate)
endmodule
```

- `supply0 gnd;` is a wire tied to GND. (`supply1 vdd;` is one tied to VDD.)
- `nmos n1(y, gnd, a);`: when `a` = 1, pass `gnd` onto `y`. When `a` = 0, pass nothing.
- `output wire y`: a transistor's output must be a **wire**, not `logic`. A `logic` takes one driver, like one `assign`. A `wire` is a strip of metal that several transistors may touch, and the simulator works out the result.

When `a` = 0, nothing at all connects to `y`. It **floats**. The simulator shows a floating `wire` as `z`.

This is not the `x` you saw in [A bit on a wire](#/m1-gate-1). There, the output was a `logic` with no `assign`, and a `logic` that is never given a value starts out `x`, unknown. A `wire` that no transistor touches shows `z` instead. For transistor wires, `x` means something else, which Step 5 shows.

```text
a | n1     | y
0 | open   | z  (floating)
1 | closed | 0
```

```code
title: A pull-down switch
lang: sv
hint: You need one nMOS. Its gate is `a`, and it connects `y` to `gnd`.
hint: The order is (wire it drives, wire it passes, gate).
hint: `nmos n1(y, gnd, a);`
Write the module `pull_down`. One nMOS connects `y` to GND when `a` is 1. When `a` is 0, `y` should float, so the check expects `z`.

~~~starter
module pull_down(input logic a, output wire y);
  supply0 gnd;
  // one nmos here
endmodule
~~~
~~~check
logic a; wire y;
pull_down dut(.a(a), .y(y));
initial begin
  a = 1; #1 `CHECK("a=1 (closed)", y, 1'b0)
  a = 0; #1 `CHECK("a=0 (open, floating)", y, 1'bz)
  $finish;
end
~~~
~~~solution
module pull_down(input logic a, output wire y);
  supply0 gnd;
  nmos n1(y, gnd, a);
endmodule
~~~
```

A transistor can pass any wire, not only GND. Here the switch connects an input `d` to `y`, and `en` (enable) decides whether it is closed. The key line is `nmos n1(y, d, en);`.

```code
title: An nMOS switch between two wires
lang: sv
hint: The wire being passed is `d`, not `gnd`. The gate is `en`.
hint: There is no supply in this circuit, only the switch.
hint: `nmos n1(y, d, en);`
Write the module `nswitch`. When `en` is 1, `y` follows `d`. When `en` is 0, `y` floats.

~~~starter
module nswitch(input logic d, en, output wire y);
  nmos n1(y, en, d);
endmodule
~~~
~~~check
logic d, en; wire y;
nswitch dut(.d(d), .en(en), .y(y));
initial begin
  en = 1; d = 0; #1 `CHECK("en=1 d=0", y, 1'b0)
  en = 1; d = 1; #1 `CHECK("en=1 d=1", y, 1'b1)
  en = 0; d = 0; #1 `CHECK("en=0 d=0 (floating)", y, 1'bz)
  en = 0; d = 1; #1 `CHECK("en=0 d=1 (floating)", y, 1'bz)
  $finish;
end
~~~
~~~solution
module nswitch(input logic d, en, output wire y);
  nmos n1(y, d, en);
endmodule
~~~
```

## Step 3: The pMOS is the opposite

A **pMOS** transistor is built the other way round: p-type islands in n-type silicon. Its channel forms when the gate is at 0 V, below the source. So a pMOS switch is **closed when its gate is 0** and open when its gate is 1. The symbol has a small circle, a "bubble", on the gate, like the bubble on a NOT gate:

```text
       VDD
        |
   a --o[  p1      (closed when a = 0)
        |
        y
```

The usual job of a pMOS is to pull a wire **up** to VDD:

```systemverilog
module pull_up_demo(input logic a, output wire y);
  supply1 vdd;          // a wire held at 3.3 V forever
  pmos p1(y, vdd, a);   // a = 0: pass vdd onto y
endmodule
```

| a | p1 | y |
| --- | --- | --- |
| 0 | closed | 1 |
| 1 | open | z |

The only change from the pull-down is `pmos` for `nmos` and `vdd` for `gnd`. But notice which input closes it: a 0.

```code
title: A pull-up switch
lang: sv
hint: A pMOS closes when its gate is 0. It should connect `y` to `vdd`.
hint: Declare `supply1 vdd;` and use `pmos`, with the order (wire it drives, wire it passes, gate).
hint: `pmos p1(y, vdd, a);`
Write the module `pull_up`. One pMOS connects `y` to VDD when `a` is 0. When `a` is 1, `y` floats.

~~~starter
module pull_up(input logic a, output wire y);
  supply1 vdd;
  nmos p1(y, vdd, a);
endmodule
~~~
~~~check
logic a; wire y;
pull_up dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0 (closed)", y, 1'b1)
  a = 1; #1 `CHECK("a=1 (open, floating)", y, 1'bz)
  $finish;
end
~~~
~~~solution
module pull_up(input logic a, output wire y);
  supply1 vdd;
  pmos p1(y, vdd, a);
endmodule
~~~
```

A signal that does its job when it is 0 is called **active-low**. A pMOS switch has an active-low control. Write the pMOS version of `nswitch`: the control is named `en_b` (the `_b` stands for "bar", the usual mark for an active-low signal).

```code
title: A pMOS switch with an active-low enable
lang: sv
hint: The switch should be closed when `en_b` is 0. Which transistor closes on a 0?
hint: Pass `d` onto `y`, with `en_b` on the gate.
hint: `pmos p1(y, d, en_b);`
Write the module `pswitch`. When `en_b` is 0, `y` follows `d`. When `en_b` is 1, `y` floats.

~~~starter
module pswitch(input logic d, en_b, output wire y);
  nmos n1(y, d, en_b);
endmodule
~~~
~~~check
logic d, en_b; wire y;
pswitch dut(.d(d), .en_b(en_b), .y(y));
initial begin
  en_b = 0; d = 0; #1 `CHECK("en_b=0 d=0", y, 1'b0)
  en_b = 0; d = 1; #1 `CHECK("en_b=0 d=1", y, 1'b1)
  en_b = 1; d = 0; #1 `CHECK("en_b=1 d=0 (floating)", y, 1'bz)
  en_b = 1; d = 1; #1 `CHECK("en_b=1 d=1 (floating)", y, 1'bz)
  $finish;
end
~~~
~~~solution
module pswitch(input logic d, en_b, output wire y);
  pmos p1(y, d, en_b);
endmodule
~~~
```

## Step 4: Good 0s and good 1s

Real transistors are not perfect switches. An nMOS channel exists only while the gate is higher than the channel by at least the **threshold voltage**, Vt, typically 0.3 to 0.7 V. Take Vt = 0.7 V and trace an nMOS passing each bit, with its gate at 3.3 V:

- **Passing a 0:** the channel sits near 0 V, far below the 3.3 V gate. The channel stays strong and `y` falls all the way to 0 V. A **good 0**.
- **Passing a 1:** `y` starts rising toward 3.3 V. At 2.6 V, the gate is only 0.7 V above it, so the channel pinches off. `y` stops at 3.3 − 0.7 = **2.6 V**. A **weak 1**.

A pMOS is the mirror image. It passes a good 1 but a weak 0: it stops at 0 + 0.7 = 0.7 V.

So in a gate, **nMOS transistors go between the output and GND** (pull-down), where they pass 0s, and **pMOS go between VDD and the output** (pull-up), where they pass 1s. Each transistor works only in its good mode.

The simulator does not model weak values. It showed `nswitch` passing a clean 1 in Step 2, but a real nMOS would give 2.6 V there.

```quiz
This course's chips read any voltage of 2.3 V or more as a 1 (VIH = 2.3 V), and a normal gate output gives at least 3.2 V. An nMOS with Vt = 0.7 V passes a 1 and gives 2.6 V. What is the **high noise margin** left for that 1? (Recall from [Noise margins and the static discipline](#/m1-volt-2): NMH = VOH − VIH, the room a 1 has to sink before it stops reading as a 1. Here the weak 1 plays the part of VOH.) Type the answer in volts.

= 0.3
= 0.3 V
= 0.3V
hint: The noise margin for a 1 is the driver's output voltage minus VIH.
hint: Here the "driver" gives only 2.6 V, not 3.2 V.
hint: 2.6 − 2.3.

> 2.6 − 2.3 = 0.3 V. A proper gate output at 3.2 V would leave 3.2 − 2.3 = 0.9 V. The weak 1 still reads as a 1, but a little more than 0.3 V of noise pushes it into the forbidden zone. Using nMOS only for 0s keeps the full margin.
```

```quiz
Someone builds a pull-up from an **nMOS** instead: `nmos n1(y, vdd, a);`. The check passes, because the simulator shows `y = 1` when `a = 1`. What is actually on the real wire?

- [ ] A clean 3.3 V, since the simulator agrees with the real circuit. :: The simulator treats every closed switch as perfect. It does not model the threshold voltage.
- [ ] 0 V, since an nMOS can only ever connect to GND. :: An nMOS can pass any voltage. It just passes high voltages badly.
- [ ] About 1.65 V, halfway, since it is the wrong transistor type. :: The output rises until the gate is only Vt above it, so it stops at VDD − Vt, not halfway.
- [x] About 2.6 V, since the channel pinches off near VDD − Vt.

> As `y` rises, the gate (3.3 V) gets closer to the channel's voltage. When the gap shrinks to Vt = 0.7 V the channel pinches off and `y` stops at about 2.6 V: a weak 1. This is why a pull-up uses a pMOS, which passes 1s well.
```

## Step 5: Put it together

A wire can now be in four states:

| What touches the wire | Simulator shows | Real wire |
| --- | --- | --- |
| only a path to VDD | 1 | 3.3 V |
| only a path to GND | 0 | 0 V |
| no path at all | z | **floating**: drifts anywhere |
| a path to VDD **and** to GND | x | **short**: current flows straight from VDD to GND |

In a **short**, the two transistors fight. The wire ends up somewhere in between, maybe in the [forbidden zone](#/m1-volt-1) between VIL and VIH, and the current heats the chip. The simulator can't tell which side wins, so it shows `x`, "unknown".

Here is a circuit with one transistor of each kind and two separate inputs:

```text
       VDD
        |
   a --o[  p1
        |
        +------ y
        |
   b ---[  n1
        |
       GND
```

Trace it: `a = 1, b = 0` gives p1 open and n1 open, so nothing touches `y` and it is `z`.

```code
title: One pMOS, one nMOS, two inputs
lang: sv
hint: You need two transistors driving the same wire `y`: a pMOS from `vdd` and an nMOS from `gnd`.
hint: The pMOS gate is `a`, and the nMOS gate is `b`.
hint: `pmos p1(y, vdd, a);` and `nmos n1(y, gnd, b);`
Write the module `two_switch` from the drawing above. The check tries all four inputs and expects `1`, `x`, `z` or `0`.

~~~starter
module two_switch(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
endmodule
~~~
~~~check
logic a, b; wire y;
two_switch dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0 (pull-up only)", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1 (both closed: short)", y, 1'bx)
  a = 1; b = 0; #1 `CHECK("a=1 b=0 (both open: floating)", y, 1'bz)
  a = 1; b = 1; #1 `CHECK("a=1 b=1 (pull-down only)", y, 1'b0)
  $finish;
end
~~~
~~~solution
module two_switch(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
  nmos n1(y, gnd, b);
endmodule
~~~
```

```quiz
In `two_switch`, which input values make the circuit dangerous, and why?

- [ ] `a = 1, b = 0`, because a floating wire draws a large current. :: A floating wire touches nothing, so no current flows. It is useless, but not dangerous.
- [x] `a = 0, b = 1`, because VDD connects straight to GND.
- [ ] `a = 1, b = 1`, because two 1s on the gates overload them. :: Gates take almost no current, whatever their value. With `a = 1` the pMOS is simply open.
- [ ] None of them, because the transistors take turns. :: Transistors don't take turns. If both are closed, both conduct at the same moment.

> With `a = 0` the pMOS is closed, and with `b = 1` the nMOS is closed. Now there is a path from VDD through both transistors to GND: a short. Tie `a` and `b` together and this can never happen. That is the CMOS NOT gate in the next lesson.
```

## Recap

- A transistor is a switch. The gate voltage forms or removes a channel between source and drain, and almost no current flows into the gate.
- nMOS: closed when its gate is 1. pMOS: closed when its gate is 0 (the bubble).
- nMOS passes good 0s and weak 1s, so it goes to GND. pMOS passes good 1s and weak 0s, so it goes to VDD.
- In SystemVerilog: `supply1 vdd; supply0 gnd;`, then `nmos n1(y, gnd, a);` or `pmos p1(y, vdd, a);`. The order is (wire it drives, wire it passes, gate). Transistor outputs are `wire`s.
- A wire with no path is floating (`z`). A wire with paths to both VDD and GND is a short (`x`).
