# Course practice: transistors

Questions from the course's own material, plus a few new ones, on everything in this unit: nMOS and pMOS switches, CMOS NOT, NAND and NOR gates, the rule of conduction complements, bigger gates, and floating (`z`) and shorted (`x`) outputs. Take your time and use the hints.

Every code block here is at transistor level: `supply1 vdd; supply0 gnd;`, `pmos`/`nmos` lines in the order (wire it drives, wire it passes, gate), and `wire` for anything a transistor drives.

## From the textbook

```quiz
From DDCA Exercise 1.85: "Sketch a transistor-level circuit for the following CMOS gates. Use a minimum number of transistors. (a) three-input NOR gate". Which circuit is the answer?

- [ ] Three pMOS in parallel on top, three nMOS in series below. :: That is the three-input NAND. Series nMOS pull down only when all three inputs are 1.
- [ ] A three-input NAND followed by a CMOS NOT, eight transistors. :: A NAND then a NOT is an AND. And a NOR fits in one stage, so it needs no NOT.
- [x] Three pMOS in series on top, three nMOS in parallel below.
- [ ] Three pMOS in series on top, three nMOS in series below. :: With mixed inputs, both chains have an open switch, so the output floats. One network must be the complement of the other.

> NOR3 is 0 when any input is 1, so the pull-down is three nMOS in parallel. The rule of conduction complements makes the pull-up three pMOS in series. Six transistors, one stage, as in [Designing bigger CMOS gates](#/m1-cmos-4).
```

From DDCA Exercise 1.87: "Write a truth table for the function performed by the gate in Figure 1.51. The truth table should have two inputs, A and B. What is the name of this function?" (Figure redrawn. `A_b` means NOT A, and `B_b` means NOT B.)

```text
               VDD
          +-----+-----+
          |           |
     A --o[      B --o[
          |           |
          +-----+-----+
                |  mu
          +-----+-----+
          |           |
   A_b --o[    B_b --o[
          |           |
          +-----+-----+
                |
                +------------ Y
                |
          +-----+-----+
          |           |
   A_b ---[      A ---[
          |           |
   B_b ---[      B ---[
          |           |
          +-----+-----+
                |
               GND
```

```quiz
From DDCA Exercise 1.87: type the `Y` column for AB = 00, 01, 10, 11, in that order (four bits, such as `1001`).

= 0110
hint: Read the pull-down. It has two series paths: A_b with B_b (both inputs 0), and A with B (both inputs 1). `Y` = 0 when either path is closed.
hint: So `Y` = 0 when A and B are equal. Which two rows are those?
hint: Rows 00 and 11 give 0. Rows 01 and 10 give 1.

> The pull-down conducts when A = B (both 0 or both 1), so `Y` = 0 then. The pull-up needs (A = 0 or B = 0) **and** (A_b = 0 or B_b = 0, that is A = 1 or B = 1): one input 0 and one 1. So `Y` = 1 exactly when A ≠ B. The function is **XOR**.
```

```code
title: From DDCA Exercise 1.87: build Figure 1.51
lang: sv
hint: The two NOTs and the pull-up are done. The pull-down is two series pairs, in parallel, each from `y` to `gnd`.
hint: One pair: `a_b` then `b_b`, through `md1`. The other: `a` then `b`, through `md2`.
hint: `nmos n1(y, md1, a_b); nmos n2(md1, gnd, b_b); nmos n3(y, md2, a); nmos n4(md2, gnd, b);`
Write the module `fig151`. The starter makes `a_b` and `b_b` with two CMOS NOTs and has the pull-up from the figure. Add the pull-down.

~~~starter
module fig151(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire a_b, b_b, mu, md1, md2;
  pmos pna(a_b, vdd, a);  nmos nna(a_b, gnd, a);   // NOT a
  pmos pnb(b_b, vdd, b);  nmos nnb(b_b, gnd, b);   // NOT b
  pmos p1(mu, vdd, a);
  pmos p2(mu, vdd, b);
  pmos p3(y, mu, a_b);
  pmos p4(y, mu, b_b);
  // pull-down here
endmodule
~~~
~~~check
logic a, b; wire y;
fig151 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module fig151(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire a_b, b_b, mu, md1, md2;
  pmos pna(a_b, vdd, a);  nmos nna(a_b, gnd, a);
  pmos pnb(b_b, vdd, b);  nmos nnb(b_b, gnd, b);
  pmos p1(mu, vdd, a);
  pmos p2(mu, vdd, b);
  pmos p3(y, mu, a_b);
  pmos p4(y, mu, b_b);
  nmos n1(y, md1, a_b);
  nmos n2(md1, gnd, b_b);
  nmos n3(y, md2, a);
  nmos n4(md2, gnd, b);
endmodule
~~~
```

```code
title: From DDCA Exercise 1.86: a minority gate
lang: sv
hint: `Y` = 0 when two or more inputs are 1: (A and B) or (C and (A or B)). Build that pull-down with nMOS: one branch `a` series `b`, and one branch `c` series with (`a` parallel `b`).
hint: Pull-up: swap every series and parallel. (`a` parallel `b`) in series with (`c` parallel (`a` series `b`)). That is 5 pMOS.
hint: Pull-up: `pmos pa1(u1, vdd, a); pmos pb1(u1, vdd, b); pmos pc(y, u1, c); pmos pa2(u2, u1, a); pmos pb2(y, u2, b);` and the pull-down mirrors it with `d1`, `d2`.
From DDCA Exercise 1.86: "A minority gate produces a TRUE output if and only if fewer than half of its inputs are TRUE. Otherwise, it produces a FALSE output. Sketch a transistor-level circuit for a three-input CMOS minority gate. Use a minimum number of transistors." This exercise is not in the problem set, so it has no published solution: the check is your answer key. Write the module `minority` in one stage, with 10 transistors.

~~~starter
module minority(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire u1, u2, d1, d2;
  // pull-up: 5 pMOS
  // pull-down: 5 nMOS
endmodule
~~~
~~~check
logic a, b, c; wire y;
minority dut(.a(a), .b(b), .c(c), .y(y));
integer i;
initial begin
  for (i = 0; i < 8; i = i + 1) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(~((a & b) | (a & c) | (b & c))))
  end
  $finish;
end
~~~
~~~solution
module minority(input logic a, b, c, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire u1, u2, d1, d2;
  pmos pa1(u1, vdd, a);
  pmos pb1(u1, vdd, b);
  pmos pc(y, u1, c);
  pmos pa2(u2, u1, a);
  pmos pb2(y, u2, b);
  nmos na1(y, d1, a);
  nmos nb1(d1, gnd, b);
  nmos nc(y, d2, c);
  nmos na2(d2, gnd, a);
  nmos nb2(d2, gnd, b);
endmodule
~~~
```

## From the lecture

```quiz
From Lecture 2 (Sep 15), slide 83: the NAND gate has P1 and P2 in parallel (gates A and B) and N1 and N2 in series (gates A and B). Type the **P2** column of the trace table for AB = 00, 01, 10, 11, with 1 for closed and 0 for open.

= 1010
hint: P2 is a pMOS whose gate is B. A pMOS closes when its gate is 0.
hint: B is 0 in rows 00 and 10, and 1 in rows 01 and 11.

> P2's gate is B, and a pMOS is closed when its gate is 0. B = 0 in rows 00 and 10, so P2 is closed, open, closed, open: `1010`. N2, an nMOS on the same B, is the exact opposite: `0101`.
```

## From Lab 1

Lab 1 Step 4 turns the OR gate (two NOTs from the 7404 and a NAND from the 7400) into a NOR by adding an inverter made from the CD4007's transistors. The LED hangs off the inverter's output.

```quiz
From Lab 1, Step 4: type the LED column (1 = on) for the switch settings AB = 00, 01, 10, 11. A closed switch is a 1.

= 1000
hint: Node n1 (the NAND output) is the OR of the two switches.
hint: The CD4007 inverter flips n1, so the LED shows NOR.
hint: NOR is 1 only when both inputs are 0.

> n1 = A OR B: 0, 1, 1, 1. The transistor inverter flips it, so the LED is on only for AB = 00. When n1 = 3.3 V its nMOS is closed and the LED wire is at 0 V. When n1 = 0 V its pMOS is closed and the LED wire is at 3.3 V.
```

```code
title: From Lab 1: the whole NOR at transistor level
lang: sv
hint: The NAND takes `na` and `nb` and drives `orout`: two parallel pMOS from `vdd`, two series nMOS through `mid`.
hint: The gates of the NAND's transistors are `na` and `nb`, not `a` and `b`.
hint: `pmos p3(orout, vdd, na); pmos p4(orout, vdd, nb); nmos n3(orout, mid, na); nmos n4(mid, gnd, nb);`
Write the module `lab1_nor10`: the lab's whole circuit as 10 transistors. The starter has the two NOT gates (the 7404's job) and the CD4007 inverter. Fill in the 7400's NAND, from `na` and `nb` to `orout`. Until the NAND is there, `orout` floats, so the inverter's gates float and every row shows `x`.

~~~starter
module lab1_nor10(input logic a, b, output wire led);
  supply1 vdd;
  supply0 gnd;
  wire na, nb, mid, orout;
  pmos p1(na, vdd, a);    nmos n1(na, gnd, a);       // NOT a
  pmos p2(nb, vdd, b);    nmos n2(nb, gnd, b);       // NOT b
  // NAND: na, nb -> orout
  pmos p5(led, vdd, orout); nmos n5(led, gnd, orout);  // CD4007 inverter
endmodule
~~~
~~~check
logic a, b; wire led;
lab1_nor10 dut(.a(a), .b(b), .led(led));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", led, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", led, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", led, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", led, 1'b0)
  $finish;
end
~~~
~~~solution
module lab1_nor10(input logic a, b, output wire led);
  supply1 vdd;
  supply0 gnd;
  wire na, nb, mid, orout;
  pmos p1(na, vdd, a);    nmos n1(na, gnd, a);
  pmos p2(nb, vdd, b);    nmos n2(nb, gnd, b);
  pmos p3(orout, vdd, na);
  pmos p4(orout, vdd, nb);
  nmos n3(orout, mid, na);
  nmos n4(mid, gnd, nb);
  pmos p5(led, vdd, orout); nmos n5(led, gnd, orout);
endmodule
~~~
```

## New questions

```quiz
Someone tried to build a NAND but put the transistor types the wrong way round: two **nMOS in parallel** from VDD to `Y`, and two **pMOS in series** from `Y` to GND. What does this circuit compute?

~~~text
          VDD
     +-----+-----+
     |           |
A ---[      B ---[
     |           |
     +-----+-----+
           |
           +------ Y
           |
      A --o[
           |
      B --o[
           |
          GND
~~~

- [ ] NAND, but with a short whenever A ≠ B. :: With A ≠ B, the input that is 0 opens its nMOS but the one that is 1 opens its pMOS. Only the top network conducts.
- [x] OR, with weak levels: about 2.6 V for a 1 and 0.7 V for a 0.
- [ ] NAND, with weak levels, since only the types are swapped. :: Swapping the types flips which inputs close each network. A = B = 0 now closes the bottom pair, giving 0, where a NAND gives 1.
- [ ] NOR, with clean levels, since each network is still complementary. :: The networks are complementary, so there are no shorts. But any 1 closes a top nMOS and gives 1, which is OR.

> Any input of 1 closes a top nMOS, joining `Y` to VDD. Only A = B = 0 closes both bottom pMOS, joining `Y` to GND. That is OR. But each transistor is in its bad mode, so the 1 is about 3.3 − 0.7 = 2.6 V and the 0 is about 0.7 V. pMOS go on top and nMOS on the bottom, always.
```

```code
title: Fix the upside-down NAND
lang: sv
hint: Press Check. The `a=0 b=0` and `a=1 b=1` rows are wrong. The output follows OR, not NAND.
hint: The parallel pair must be pMOS and go to `vdd`. The series pair must be nMOS and go to `gnd`.
hint: `pmos p1(y, vdd, a); pmos p2(y, vdd, b); nmos n1(y, mid, a); nmos n2(mid, gnd, b);`
Fix the module `fix_upside`, so it is a proper CMOS NAND.

~~~starter
module fix_upside(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mid;
  nmos n1(y, vdd, a);
  nmos n2(y, vdd, b);
  pmos p1(y, mid, a);
  pmos p2(mid, gnd, b);
endmodule
~~~
~~~check
logic a, b; wire y;
fix_upside dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module fix_upside(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire mid;
  pmos p1(y, vdd, a);
  pmos p2(y, vdd, b);
  nmos n1(y, mid, a);
  nmos n2(mid, gnd, b);
endmodule
~~~
```

```code
title: A CMOS XNOR from NOTs and one OAI stage
lang: sv
hint: XNOR is 0 when A ≠ B, that is when (A or B) **and** (A_b or B_b). Pull-down: (`a` parallel `b`) in series with (`a_b` parallel `b_b`).
hint: Pull-up: swap every series and parallel. (`a` series `b`) in parallel with (`a_b` series `b_b`).
hint: Pull-down: `nmos n1(y, md, a); nmos n2(y, md, b); nmos n3(md, gnd, a_b); nmos n4(md, gnd, b_b);` Pull-up: `pmos p1(u1, vdd, a); pmos p2(y, u1, b); pmos p3(u2, vdd, a_b); pmos p4(y, u2, b_b);`
New question: XNOR is 1 when A = B. Write `y = ~((a | b) & (a_b | b_b))` as one CMOS stage of 8 transistors. The starter already makes `a_b` and `b_b` with two CMOS NOTs. Write the module `cmos_xnor`.

~~~starter
module cmos_xnor(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire a_b, b_b, u1, u2, md;
  pmos pna(a_b, vdd, a);  nmos nna(a_b, gnd, a);   // NOT a
  pmos pnb(b_b, vdd, b);  nmos nnb(b_b, gnd, b);   // NOT b
  // one OAI stage: 4 pMOS, 4 nMOS
endmodule
~~~
~~~check
logic a, b; wire y;
cmos_xnor dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module cmos_xnor(input logic a, b, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire a_b, b_b, u1, u2, md;
  pmos pna(a_b, vdd, a);  nmos nna(a_b, gnd, a);
  pmos pnb(b_b, vdd, b);  nmos nnb(b_b, gnd, b);
  pmos p1(u1, vdd, a);
  pmos p2(y, u1, b);
  pmos p3(u2, vdd, a_b);
  pmos p4(y, u2, b_b);
  nmos n1(y, md, a);
  nmos n2(y, md, b);
  nmos n3(md, gnd, a_b);
  nmos n4(md, gnd, b_b);
endmodule
~~~
```
