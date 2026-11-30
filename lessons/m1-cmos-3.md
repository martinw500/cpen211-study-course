# CMOS NAND and NOR: series and parallel

```video
YAQbPbI-2XI | CMOS NAND Gate Explained: Circuit, Working, Implementation, and Truth Table · Engineering Funda · 12 min
```

By the end of this lesson you can build CMOS NAND and NOR gates from four transistors each, and explain why the pull-up and pull-down halves must be opposites.

## Step 1: Switches in series and in parallel

Two switches can be joined in two ways.

- **Series:** one after the other, with a wire `mid` between them. Current gets through only if **both** are closed. That behaves like AND.
- **Parallel:** side by side, both joining the same two wires. Current gets through if **either** is closed. That behaves like OR.

```text
     series                  parallel

        y                       y
        |                  +----+----+
   a ---[  n1              |         |
        |             a ---[ n1 b ---[ n2
       mid                 |         |
        |                  +----+----+
   b ---[  n2                   |
        |                      GND
       GND
```

In SystemVerilog, a series chain goes one transistor at a time. Each transistor passes the wire on its GND side onto the wire on its output side:

```systemverilog
wire mid;
nmos n2(mid, gnd, b);   // b = 1: GND reaches mid
nmos n1(y, mid, a);     // a = 1: mid reaches y
```

So `y` joins GND only when `a` = 1 **and** `b` = 1. Otherwise `y` floats.

```code
title: Two nMOS in series
lang: sv
hint: The bottom transistor passes `gnd` onto `mid`. The top one passes `mid` onto `y`.
hint: Keep the order (wire it drives, wire it passes, gate). If `y` never gets a value, check that `y` is first in the top transistor.
hint: `nmos n2(mid, gnd, b);` and `nmos n1(y, mid, a);`
Write the module `series_pd`: two nMOS in series between `y` and GND, with gates `a` and `b`. The check expects `y` = 0 only when both are 1, and `z` otherwise.

~~~starter
module series_pd(input logic a, b, output wire y);
  supply0 gnd;
  wire mid;
  nmos n1(y, gnd, a);
endmodule
~~~
~~~check
logic a, b; wire y;
series_pd dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0 (no path)", y, 1'bz)
  a = 0; b = 1; #1 `CHECK("a=0 b=1 (no path)", y, 1'bz)
  a = 1; b = 0; #1 `CHECK("a=1 b=0 (no path)", y, 1'bz)
  a = 1; b = 1; #1 `CHECK("a=1 b=1 (path to GND)", y, 1'b0)
  $finish;
end
~~~
~~~solution
module series_pd(input logic a, b, output wire y);
  supply0 gnd;
  wire mid;
  nmos n2(mid, gnd, b);
  nmos n1(y, mid, a);
endmodule
~~~
```

```quiz
Two nMOS transistors are in **parallel** between `y` and GND, with gates `a` and `b`. For which inputs does `y` join GND?

- [ ] Only `a` = 1, `b` = 1, since both must be closed. :: That is series. In parallel, each transistor is its own path to GND.
- [ ] Only `a` = 0, `b` = 0, since parallel switches flip the inputs. :: Parallel does not flip anything. Each nMOS still closes when its gate is 1.
- [x] Any input with `a` = 1 or `b` = 1 (three of the four rows).
- [ ] Only when exactly one input is 1, since two closed paths cancel. :: Two closed paths to the same GND just make a stronger connection. They don't cancel.

> In parallel, either closed switch is a path. So `y` joins GND when `a` = 1, when `b` = 1, or both: the OR of the two gates. Only `a` = 0, `b` = 0 leaves `y` floating.
```

## Step 2: The CMOS NAND gate

A NAND gives 0 only when **both** inputs are 1. So the pull-down must join `Y` to GND only for A = B = 1: two nMOS in **series**. The pull-up must join `Y` to VDD in the other three rows, when A = 0 **or** B = 0: two pMOS in **parallel**.

```text
          VDD
     +-----+-----+
     |           |
A --o[ P1   B --o[ P2
     |           |
     +-----+-----+
           |
           +------ Y
           |
      A ---[ N1
           |
          mid
           |
      B ---[ N2
           |
          GND
```

From Lecture 2 (Sep 15), slide 83, the trace:

```text
A B | P1     P2     | N1     N2     | Y
0 0 | closed closed | open   open   | 1
0 1 | closed open   | open   closed | 1
1 0 | open   closed | closed open   | 1
1 1 | open   open   | closed closed | 0
```

In the 0 0 row, both pMOS join `Y` to VDD. The lecture's answer to "is that a problem?": no, "it's like having two wires to the power supply instead of one".

```quiz
From Lecture 2 (Sep 15), slide 83: in the NAND gate, A = 1 and B = 0. Which transistors are closed, and why is `Y` = 1?

- [ ] P1 and N1 are closed, and P1 wins the fight. :: P1 is a pMOS with A = 1 on its gate, so it is open. There is no fight in a working CMOS gate.
- [ ] N1 and N2 are closed, so `Y` joins GND. :: N2's gate is B = 0, so N2 is open. The series path to GND is broken.
- [ ] P1 and P2 are closed, so `Y` joins VDD through both of them. :: P1's gate is A = 1, which opens a pMOS. Only P2 is closed in the pull-up.
- [x] P2 and N1 are closed, but N2 is open, so GND is cut off.

> B = 0 closes P2 (a pMOS) and opens N2. A = 1 closes N1 and opens P1. The pull-down needs N1 **and** N2, so it is broken at N2. The pull-up needs P1 **or** P2, and P2 is closed. `Y` joins VDD only: a 1.
```

```code
title: A CMOS NAND gate
lang: sv
hint: The pull-up is done. Add the pull-down: two nMOS in series, through `mid`.
hint: N2 passes `gnd` onto `mid` (gate `b`). N1 passes `mid` onto `y` (gate `a`).
hint: `nmos n2(mid, gnd, b);` and `nmos n1(y, mid, a);`
Write the module `cmos_nand`. The starter has the two parallel pMOS. Add the series nMOS.

~~~starter
module cmos_nand(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mid;
  pmos p1(y, vdd, a);
  pmos p2(y, vdd, b);
endmodule
~~~
~~~check
logic a, b; wire y;
cmos_nand dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module cmos_nand(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mid;
  pmos p1(y, vdd, a);
  pmos p2(y, vdd, b);
  nmos n2(mid, gnd, b);
  nmos n1(y, mid, a);
endmodule
~~~
```

## Step 3: The pull-up and pull-down must be opposites

Every CMOS gate in this unit has the same shape:

```text
        VDD
         |
   [ pull-up network: pMOS ]      joins Y to VDD to make a 1
         |
         +------ Y
         |
   [ pull-down network: nMOS ]    joins Y to GND to make a 0
         |
        GND
```

For every input, exactly one network must conduct. As the lecture puts it: "If one makes a conduction path, the other has to break the conduction path." If both conduct, VDD shorts to GND (`x`). If neither does, `Y` floats (`z`).

The way to guarantee this is the **rule of conduction complements**: where the nMOS are in series, the pMOS are in parallel, and where the nMOS are in parallel, the pMOS are in series. Series is AND, parallel is OR, and the two kinds of transistor close on opposite values, so the two networks always disagree.

Here is a NAND someone built with **both** networks in parallel. Press Check: the rows where A ≠ B show `x`.

```code
title: Fix the shorted NAND
lang: sv
hint: In the `a=0 b=1` row, P1 is closed (a = 0) and N2 is closed (b = 1). Both networks conduct, so VDD meets GND.
hint: The pMOS are in parallel, so the nMOS must be in series. Chain them through `mid`.
hint: `nmos n2(mid, gnd, b);` and `nmos n1(y, mid, a);`
Fix the module `fix_nand` so its pull-down network is the complement of its pull-up network.

~~~starter
module fix_nand(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mid;
  pmos p1(y, vdd, a);
  pmos p2(y, vdd, b);
  nmos n1(y, gnd, a);
  nmos n2(y, gnd, b);
endmodule
~~~
~~~check
logic a, b; wire y;
fix_nand dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module fix_nand(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mid;
  pmos p1(y, vdd, a);
  pmos p2(y, vdd, b);
  nmos n2(mid, gnd, b);
  nmos n1(y, mid, a);
endmodule
~~~
```

```quiz
Now a different mistake: both networks in **series** (pMOS in series on top, nMOS in series below). Which rows go wrong, and what does the check show for them?

- [x] A=0 B=1 and A=1 B=0 float, so the check shows `z`.
- [ ] A=0 B=1 and A=1 B=0 short, so the check shows `x`. :: A short needs both networks closed. With one input 0 and the other 1, each series chain has one open switch.
- [ ] Only A=1 B=1 goes wrong, and it shows `x`. :: With A = B = 1, both pMOS are open, so the pull-up is broken and only the pull-down conducts: a correct 0.
- [ ] No rows go wrong: series on both sides still gives NAND. :: Series pMOS need **both** inputs 0. In the rows with one 0 and one 1, neither chain is complete.

> With A ≠ B, the pMOS chain has one open switch (the one whose gate is 1) and the nMOS chain has one open switch (the one whose gate is 0). Neither network conducts, so `Y` floats. That is why the rule says series on one side means parallel on the other.
```

## Step 4: The CMOS NOR gate

A NOR gives 0 when A = 1 **or** B = 1. So the pull-down is two nMOS in **parallel**. By the rule of conduction complements, the pull-up is two pMOS in **series**: `Y` joins VDD only when A = 0 **and** B = 0.

```text
          VDD
           |
      A --o[ P1
           |
          mid
           |
      B --o[ P2
           |
           +------ Y
           |
     +-----+-----+
     |           |
A ---[ N1   B ---[ N2
     |           |
     +-----+-----+
           |
          GND
```

The series chain now starts at VDD: `pmos p1(mid, vdd, a);` then `pmos p2(y, mid, b);`.

```code
title: A CMOS NOR gate
lang: sv
hint: Pull-down: two nMOS, each joining `y` straight to `gnd`.
hint: Pull-up: P1 passes `vdd` onto `mid`, then P2 passes `mid` onto `y`.
hint: `pmos p1(mid, vdd, a); pmos p2(y, mid, b); nmos n1(y, gnd, a); nmos n2(y, gnd, b);`
Write the module `cmos_nor` with two series pMOS and two parallel nMOS.

~~~starter
module cmos_nor(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mid;
  pmos p1(y, vdd, a);
  pmos p2(y, vdd, b);
  nmos n1(y, mid, a);
  nmos n2(mid, gnd, b);
endmodule
~~~
~~~check
logic a, b; wire y;
cmos_nor dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module cmos_nor(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mid;
  pmos p1(mid, vdd, a);
  pmos p2(y, mid, b);
  nmos n1(y, gnd, a);
  nmos n2(y, gnd, b);
endmodule
~~~
```

```quiz
In the NOR gate, A = 0 and B = 1. Trace it: which network conducts?

- [ ] The pull-up, because A = 0 closes P1. :: P1 is closed, but P2 is in series with it, and B = 1 opens P2. A series chain needs every switch closed.
- [x] The pull-down, because B = 1 closes N2.
- [ ] Both, because P1 and N2 are both closed, a short. :: P1 is closed, but the pull-up path also goes through P2, which is open. One closed switch in a series chain is not a path.
- [ ] Neither, because P2 and N1 are both open. :: N1 is open, but N2 is in parallel with it and is closed. In parallel, one closed switch is enough.

> B = 1 closes N2, so the pull-down joins `Y` to GND. In the pull-up, P1 is closed but P2 is open, so the series chain is broken. Exactly one network conducts and `Y` = 0, as NOR should give.
```

## Step 5: Put it together

The same pattern works for any number of inputs.

```quiz
Which gate is this?

~~~text
          VDD
           |
      A --o[
           |
      B --o[
           |
      C --o[
           |
           +------------- Y
           |
     +-----+-----+
     |     |     |
A ---[ B ---[ C ---[
     |     |     |
     +-----+-----+
           |
          GND
~~~

- [ ] A three-input NAND, since there are three transistors on each side. :: A NAND has its nMOS in series. Here the nMOS are in parallel, so any single 1 pulls `Y` down.
- [ ] A three-input OR, since the nMOS are in parallel. :: Parallel nMOS make `Y` = 0 when any input is 1. That is the opposite of OR.
- [x] A three-input NOR, since any 1 pulls `Y` down.
- [ ] A three-input AND, since the pMOS are in series. :: Series pMOS make `Y` = 1 when all inputs are **0**, not when they are all 1.

> The parallel nMOS pull `Y` to 0 if A, B or C is 1. The series pMOS pull `Y` to 1 only when A, B and C are all 0. That is NOR: `Y = ~(A | B | C)`. Its mirror, series nMOS and parallel pMOS, is the three-input NAND you build next.
```

A three-input NAND has three nMOS in series, so its chain needs two middle wires: GND to `m2` (gate `c`), `m2` to `m1` (gate `b`), and `m1` to `y` (gate `a`).

```code
title: A three-input CMOS NAND
lang: sv
hint: Pull-up: three pMOS in parallel, each joining `y` to `vdd`. Pull-down: three nMOS in series.
hint: The chain goes `gnd` to `m2` (gate `c`), `m2` to `m1` (gate `b`), `m1` to `y` (gate `a`).
hint: `nmos n3(m2, gnd, c); nmos n2(m1, m2, b); nmos n1(y, m1, a);`
Write the module `cmos_nand3`. The check tries all eight inputs: `y` is 0 only when `a`, `b` and `c` are all 1.

~~~starter
module cmos_nand3(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire m1, m2;
  // three pMOS in parallel, three nMOS in series
endmodule
~~~
~~~check
logic a, b, c; wire y;
cmos_nand3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b1)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b1)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b1)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b1)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b1)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b1)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b1)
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

## Recap

- Switches in series conduct only if all are closed (AND-like). In parallel, if any is closed (OR-like).
- NAND: pMOS in parallel on top, nMOS in series below. NOR: pMOS in series on top, nMOS in parallel below.
- Every CMOS gate is a pMOS pull-up network over an nMOS pull-down network, and exactly one of them conducts for each input.
- The rule of conduction complements: series nMOS go with parallel pMOS, and parallel nMOS with series pMOS. Breaking it gives a short (`x`) or a floating output (`z`).
- In SystemVerilog a series chain needs a middle `wire`, and each transistor passes the wire on its supply side onto the wire on its output side.
