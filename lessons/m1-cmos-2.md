# The CMOS NOT gate

```video
VFjMuMkDTN0 | Understanding CMOS inverter · Why NMOS passes strong 0 and PMOS passes strong 1 · Jairam Gouda · 8 min
```

By the end of this lesson you can build a NOT gate from two transistors, trace which switch is closed for each input, and explain what goes wrong when the transistors are swapped.

## Step 1: Two switches, one input

[The transistor is a switch](#/m1-cmos-1) ended with a pMOS pulling up and an nMOS pulling down, each with its own input. Some inputs made a short (`x`), and some left the wire floating (`z`). Now tie both gates to the **same** input `A`:

```text
        VDD
         |
   A --o[  P1   (pMOS: closed when A = 0)
         |
         +------ Y
         |
   A ---[  N1   (nMOS: closed when A = 1)
         |
        GND
```

This is the **CMOS NOT gate**, also called an **inverter**. CMOS stands for complementary MOS: it uses both kinds of transistor, and they always do opposite things. Trace it, as in Lecture 2 (Sep 15), slide 82:

```text
A | P1     | N1     | Y
0 | closed | open   | 1   VDD reaches Y, GND does not
1 | open   | closed | 0   GND reaches Y, VDD does not
```

For each input, exactly one switch is closed. And each transistor works in its good mode: P1 passes a good 1 from VDD, and N1 passes a good 0 from GND.

```quiz
In the CMOS NOT gate, `A` = 1 (3.3 V). Which switches are closed, and what is `Y`?

- [ ] P1 closed and N1 open, so `Y` = 1. :: A pMOS closes when its gate is **0**. With `A` = 1, P1 is open.
- [ ] Both closed, so `Y` is unknown (`x`). :: Both gates see the same `A`. A 1 closes the nMOS but opens the pMOS, so they can never both be closed.
- [x] N1 closed and P1 open, so `Y` = 0.
- [ ] Both open, so `Y` floats (`z`). :: With `A` = 1 the nMOS has 3.3 V on its gate, which forms its channel. N1 is closed.

> A 1 on the gate closes an nMOS and opens a pMOS. So N1 joins `Y` to GND and P1 is cut off from VDD: `Y` = 0 V, a 0. That is NOT: input 1, output 0.
```

```quiz
In [The transistor is a switch](#/m1-cmos-1), the pMOS and nMOS had separate inputs and could short. Why can the NOT gate **never** short?

- [ ] Its nMOS is weaker, so the pMOS always wins a fight. :: A short is bad whichever side "wins": current pours from VDD to GND. The NOT gate avoids the fight entirely.
- [x] Both gates get the same `A`, and one value can't close both types.
- [ ] The simulator removes shorts when the gates share a wire. :: The simulator would show `x` if both were closed. They are never both closed here.
- [ ] The output wire `Y` blocks current from flowing through. :: `Y` is just metal between the two transistors. It blocks nothing.

> An nMOS is closed only when its gate is 1, and a pMOS only when its gate is 0. With both gates on the same `A`, exactly one is closed at any moment. There is always exactly one path, so `Y` is never floating and never shorted.
```

## Step 2: The NOT gate in SystemVerilog

Each transistor becomes one line. Both drive the same wire `y`, and both gates are `a`:

```systemverilog
supply1 vdd;
supply0 gnd;
pmos p1(y, vdd, a);   // closed when a = 0: y joins VDD
nmos n1(y, gnd, a);   // closed when a = 1: y joins GND
```

The wire `y` has two transistors touching it, which is why it must be a `wire`. For each input, one of them passes its supply and the other passes nothing, so the simulator gets a clean 0 or 1.

```code
title: A CMOS NOT gate
lang: sv
hint: Two transistors, both driving `y`, both with `a` on the gate.
hint: The pMOS passes `vdd` and the nMOS passes `gnd`.
hint: `pmos p1(y, vdd, a);` and `nmos n1(y, gnd, a);`
Write the module `cmos_not` with one pMOS and one nMOS. The starter has only the pull-up, so one row floats.

~~~starter
module cmos_not(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
endmodule
~~~
~~~check
logic a; wire y;
cmos_not dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b1)
  a = 1; #1 `CHECK("a=1", y, 1'b0)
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
~~~
```

A single wrong wire can break the "one path only" rule. Here the pMOS gate was wired to GND by mistake. Press Check and read the failing row: `got x` means both paths are closed at once, a short.

```code
title: Fix the short
lang: sv
hint: Press Check. The `a=1` row shows `x`: VDD and GND both reach `y`. Which transistor should be open when `a` = 1?
hint: The pMOS gate is tied to `gnd`, a permanent 0, so the pMOS is always closed.
hint: `pmos p1(y, vdd, a);`
This NOT gate works for `a` = 0 but shorts for `a` = 1. Fix the one wrong wire.

~~~starter
module fix_short(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, gnd);
  nmos n1(y, gnd, a);
endmodule
~~~
~~~check
logic a; wire y;
fix_short dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b1)
  a = 1; #1 `CHECK("a=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module fix_short(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
  nmos n1(y, gnd, a);
endmodule
~~~
```

## Step 3: Why not put the nMOS on top?

Suppose you swap the two transistors: nMOS up to VDD, pMOS down to GND. Trace it:

```text
        VDD
         |
   A ---[  N1   (nMOS on top)
         |
         +------ Y
         |
   A --o[  P1   (pMOS on the bottom)
         |
        GND

A | N1     | P1     | Y
0 | open   | closed | GND reaches Y -> 0
1 | closed | open   | VDD reaches Y -> 1
```

`Y` now **follows** `A`. It is not a NOT gate at all. And each transistor is in its bad mode: N1 passes a weak 1 and P1 passes a weak 0.

```code
title: Fix the swapped NOT gate
lang: sv
hint: Press Check and compare what you got with what was expected. The output equals the input in every row.
hint: The transistor that connects to `vdd` must be the pMOS, and the one that connects to `gnd` must be the nMOS.
hint: `pmos p1(y, vdd, a);` and `nmos n1(y, gnd, a);`
Someone built this NOT gate with the transistors swapped. Press Check, read the rows, and fix it.

~~~starter
module fix_swap(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  nmos n1(y, vdd, a);
  pmos p1(y, gnd, a);
endmodule
~~~
~~~check
logic a; wire y;
fix_swap dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b1)
  a = 1; #1 `CHECK("a=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module fix_swap(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  pmos p1(y, vdd, a);
  nmos n1(y, gnd, a);
endmodule
~~~
```

```quiz
The swapped circuit gives `Y` = `A`, which is a buffer. Why not use it as a cheap two-transistor buffer? (Take Vt = 0.7 V and a 3.3 V supply.)

- [ ] It works, but the simulator shows `x` because the transistors are swapped. :: The simulator shows clean 0s and 1s for the swapped circuit. It does not model weak values, so it can't warn you.
- [ ] Because a buffer needs two inputs, and this circuit has only one. :: A buffer has one input and one output. The input count is fine. The voltages are the problem.
- [ ] Because it shorts VDD to GND whenever `A` changes. :: For each value of `A`, exactly one transistor is closed, so there is no short.
- [x] Its outputs are weak: a 1 is about 2.6 V and a 0 is about 0.7 V.

> The nMOS on top stops at 3.3 − 0.7 = 2.6 V, and the pMOS on the bottom stops at 0.7 V. Both are still readable, but they eat most of the noise margin, and the next gate gets a poor signal. A real buffer uses four transistors: two NOT gates, each working in its good mode (Step 5).
```

## Step 4: From Lab 1: the CD4007 inverter

Lab 1 builds an OR gate from two NOT gates (7404 chip) and a NAND gate (7400 chip), as in [Building gates from other gates](#/m1-gate-5). Step 4 of the lab then turns the OR into a NOR: "Change the OR gate from Step 3 into a NOR gate by adding a NOT gate on its output node n1. Instead of using another NOT gate from the 7404 device (because that's too easy), build this inverter from the transistors of the CD4007 device." The CD4007 chip holds a few loose nMOS and pMOS transistors. The lab's hint: "use the 2 transistors connected to pins 7 and 14". Those pins are the chip's GND and VDD.

Trace it with switch A closed and switch B open:

```text
switch A closed -> 3.3 V -> NOT -> 0 V   \
                                          NAND -> n1 = 3.3 V (OR = 1)
switch B open   -> 0 V   -> NOT -> 3.3 V /

n1 = 3.3 V on both transistor gates -> nMOS closed, pMOS open
-> LED wire joins GND -> 0 V -> LED off (NOR = 0)
```

```quiz
In Lab 1's NOR circuit, **both** switches are open. What is on node n1, which transistor of the CD4007 inverter is closed, and is the LED on?

- [ ] n1 = 3.3 V, the nMOS is closed, and the LED is off. :: With both switches open, both NOT outputs are 3.3 V, so the NAND sees two 1s and gives 0 V.
- [x] n1 = 0 V, the pMOS is closed, and the LED is on.
- [ ] n1 = 0 V, the nMOS is closed, and the LED is off. :: A 0 V gate opens an nMOS. The pMOS, with the bubble, is the one a 0 closes.
- [ ] n1 = 3.3 V, the pMOS is closed, and the LED is on. :: n1 is the OR of the switches, and both are off, so n1 is 0 V.

> Both switches open: both NOT outputs are 1, the NAND gives 0, so n1 = 0 V (OR = 0). A 0 V gate closes the pMOS and opens the nMOS, so the LED wire joins VDD and the LED lights. NOR of 0 and 0 is 1.
```

The gates from the 7404 and 7400 chips can stay as `assign` lines, feeding a transistor-level NOT. A `logic` wire made by an `assign` can drive a transistor gate. Only a transistor's **output** has to be a `wire`.

```code
title: From Lab 1: a NOR with a transistor inverter
lang: sv
hint: The OR part is done: `orout` is the lab's node n1. Add the two CD4007 transistors after it.
hint: Both transistor gates are `orout`. The pMOS joins `led` to `vdd`, the nMOS joins `led` to `gnd`.
hint: `pmos p1(led, vdd, orout);` and `nmos n1(led, gnd, orout);`
Write the module `lab1_nor`. The starter has Lab 1 Step 3's OR gate. Add a CMOS NOT from `orout` to `led`, so the LED shows NOR. (The wire is called `orout` here because the transistor is named `n1`.)

~~~starter
module lab1_nor(input logic a, b, output wire led);
  supply1 vdd;
  supply0 gnd;
  logic na, nb, orout;
  assign na = ~a;               // 7404 NOT
  assign nb = ~b;               // 7404 NOT
  assign orout = ~(na & nb);    // 7400 NAND: lab node n1
  // CD4007 inverter here
endmodule
~~~
~~~check
logic a, b; wire led;
lab1_nor dut(.a(a), .b(b), .led(led));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", led, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", led, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", led, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", led, 1'b0)
  $finish;
end
~~~
~~~solution
module lab1_nor(input logic a, b, output wire led);
  supply1 vdd;
  supply0 gnd;
  logic na, nb, orout;
  assign na = ~a;
  assign nb = ~b;
  assign orout = ~(na & nb);
  pmos p1(led, vdd, orout);
  nmos n1(led, gnd, orout);
endmodule
~~~
```

## Step 5: Put it together

A good buffer is two NOT gates in a row, as in [Building gates from other gates](#/m1-gate-5). At transistor level that is four transistors, with an internal wire `m` between the stages:

```text
        VDD              VDD
         |                |
   A --o[  P1       m --o[  P2
         |                |
         +---- m ---      +------ Y
         |                |
   A ---[  N1       m ---[  N2
         |                |
        GND              GND
```

An internal transistor wire is declared with `wire m;` (not `logic`), for the same reason as the output: transistors drive it. The second stage's gates are both `m`.

If `m` gets no value (say the first stage is missing), the second stage's gates float. The simulator can't tell whether those switches are open or closed, so `y` shows `x`. In a circuit with stages, `got x` can also mean that an earlier wire floats.

```code
title: A four-transistor buffer
lang: sv
hint: Declare the middle wire with `wire m;`. The first NOT drives `m` from `a`.
hint: The second NOT drives `y`, and both of its gates are `m`.
hint: `pmos p2(y, vdd, m);` and `nmos n2(y, gnd, m);`
Write the module `cmos_buf`: two CMOS NOT gates in a row, `a` to `m` and `m` to `y`. The starter has the first stage.

~~~starter
module cmos_buf(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m;
  pmos p1(m, vdd, a);
  nmos n1(m, gnd, a);
endmodule
~~~
~~~check
logic a; wire y;
cmos_buf dut(.a(a), .y(y));
initial begin
  a = 0; #1 `CHECK("a=0", y, 1'b0)
  a = 1; #1 `CHECK("a=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module cmos_buf(input logic a, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m;
  pmos p1(m, vdd, a);
  nmos n1(m, gnd, a);
  pmos p2(y, vdd, m);
  nmos n2(y, gnd, m);
endmodule
~~~
```

```quiz
In `cmos_buf`, `A` = 0. Which two transistors are closed?

- [ ] N1 and P2. :: N1 is an nMOS and its gate is `A` = 0, so it is open.
- [ ] P1 and P2. :: P1 closes and makes `m` = 1. A 1 on P2's gate opens it.
- [ ] N1 and N2. :: A 0 on N1's gate opens it. Start from the first stage: `A` = 0 closes the pMOS.
- [x] P1 and N2.

> `A` = 0 closes P1, so `m` = 1. Then `m` = 1 closes N2, so `Y` = 0. Each stage has exactly one closed transistor, and each passes its good value: P1 a good 1 onto `m`, N2 a good 0 onto `Y`.
```

## Recap

- A CMOS NOT gate is a pMOS from VDD to `Y` and an nMOS from `Y` to GND, with both gates on `A`.
- For each input exactly one transistor is closed, so the output is never floating and never shorted.
- pMOS on top, nMOS on the bottom: each passes its good value. Swapped, the circuit follows `A` with weak levels.
- A logic wire from an `assign` can drive a transistor's gate. A transistor's output, or an internal wire between transistors, must be a `wire`.
- A good buffer is two CMOS NOT gates: four transistors.
