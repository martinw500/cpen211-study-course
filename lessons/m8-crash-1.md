# Crash 1: Numbers, gates and transistors from zero

```video
IcrBqCFLHIY | How Does a Transistor Work? · Veritasium · 6 min
gI-qXk7XojA | Boolean Logic & Logic Gates: Crash Course Computer Science #3 · CrashCourse · 10 min
4qH4unVtJkE | Twos complement: Negative numbers in binary · Ben Eater · 14 min
```

This crash course teaches the whole of CPEN 211 in seven lessons, assuming you know none of it. Each idea starts from what is physically on the wire, then gives one worked example with real numbers, then a test-style question. This lesson covers Module 1: what a bit is, binary and hex, negative numbers, gates, transistors, voltages and timing.

## Step 1: What a bit physically is

A computer is wires. Each wire is at a voltage. The course's boards use a supply of about 3.3 V, called **VDD**, and ground, 0 V, called **GND**.

- A wire near 0 V means **0**.
- A wire near VDD means **1**.

That one wire is a **bit**. Everything else in this course (numbers, letters, instructions, pixels) is a group of wires, each one at 0 or 1.

A wire that nothing drives is **floating**: its voltage drifts and could read as anything. Lab 1 adds a **pull-down resistor** (a weak connection to GND) so an undriven wire rests at 0.

## Step 2: Binary and hex numbers

A group of wires holds a number in **binary**. Each position is worth a power of two, starting from the right:

```text
position:   3    2    1    0
worth:      8    4    2    1
bits:       1    0    1    1      → 8 + 2 + 1 = 11
```

- **N bits** can hold 2^N different values: 0 up to 2^N − 1. 4 bits: 0 to 15. 8 bits: 0 to 255.
- Decimal to binary: take the biggest power of two that fits, subtract, repeat. 13 = 8 + 4 + 1 = `1101`.
- **Hexadecimal** (base 16) is shorthand for binary: each hex digit is exactly 4 bits. Digits are 0–9 then A=10, B=11, C=12, D=13, E=14, F=15.

```text
binary   1010 0101     group in fours from the right
hex         A    5     → 0xA5 = 10×16 + 5 = 165
```

- Sizes: a **byte** is 8 bits (2 hex digits). A **word** is 32 bits (8 hex digits) in this course. 2^10 ≈ 1 thousand (K), 2^20 ≈ 1 million (M), 2^30 ≈ 1 billion (G).
- Adding binary works like decimal, but 1 + 1 = 10 (write 0, carry 1). If the answer needs one more bit than you have, the extra **carry out** is lost: for unsigned numbers, that means **overflow**.

```quiz
Skill drill. What is `0x3C` in decimal? Type the number.

= 60
hint: 3 × 16 + C, and C is 12.

> 0x3C = 3 × 16 + 12 = 48 + 12 = 60. In binary it is 0011 1100: each hex digit becomes its own four bits.
```

```quiz
How many bits do you need to give a different code to each of 200 students?

- [ ] 7 bits, because 2^7 = 128 values is the closest power of two to 200, and you round to the nearest one. :: Rounding to the nearest doesn't work: 128 codes can't cover 200 students. You need at least 200.
- [x] 8 bits, because 2^8 = 256 is the first power of two that is at least 200.
- [ ] 200 bits, one bit for each student, so that each student's bit can be turned on separately. :: That would work (it's "one-hot"), but it's wasteful. Binary codes need far fewer bits.
- [ ] 3 bits, because 200 has three decimal digits, and each decimal digit needs one bit to store. :: One bit holds only 0 or 1. A decimal digit needs about 3.3 bits.

> N bits give 2^N codes. 2^7 = 128 is too few, 2^8 = 256 is enough. So 8 bits.
```

## Step 3: Negative numbers: two's complement

The wires only hold 0s and 1s, so there's no minus sign. The trick computers use is **two's complement**: the top bit's weight becomes **negative**.

```text
4 bits:     −8    4    2    1
1011    =   −8      + 2 + 1   = −5
0101    =        4      + 1   = +5
```

- If the top bit is 0, the number is positive (read it normally). If it's 1, the number is negative.
- 4 bits hold −8 to +7. 8 bits hold −128 to +127. In general −2^(N−1) to 2^(N−1) − 1.
- **To negate:** flip every bit, then add 1. +5 = `0101` → flip → `1010` → add 1 → `1011` = −5. Check: −8 + 2 + 1 = −5. ✓
- So **subtraction is addition**: a − b = a + (flipped b) + 1. One adder does both.
- **Signed overflow:** the true answer doesn't fit, so the sign comes out wrong. It can only happen when you add two numbers with the **same sign** and get the other sign. Example: 0111 (7) + 0001 (1) = 1000, which reads as −8.
- **Sign extension:** to give a number more bits, copy its top bit into the new bits. `1011` (−5) → `1111 1011` (still −5). Filling with zeros (zero extension) is only right for unsigned numbers.

The same bits can mean different things: `1011` is 11 unsigned and −5 signed. The circuit or instruction reading them decides.

```quiz
Skill drill. Write −6 as a 4-bit two's complement number. Type the 4 bits.

= 1010
hint: +6 is 0110. Flip every bit, then add 1.

> 0110 → flip → 1001 → add 1 → 1010. Check: −8 + 2 = −6.
```

```quiz
An 8-bit adder adds `0110 0100` (100) and `0011 0010` (50). What happened?

- [ ] Nothing went wrong: 150 fits in 8 bits, because 8 bits hold numbers up to 255. :: Up to 255 is true for *unsigned*. Read as signed, 8 bits only go to +127.
- [ ] Unsigned overflow: the carry out is 1, because 100 + 50 is too big for 8 bits. :: 150 fits as unsigned (it's under 256), so there is no carry out.
- [x] Signed overflow: two positives gave `1001 0110`, which reads as −106.
- [ ] Both overflows: the sum is too big as unsigned and as signed, so every flag is set. :: As unsigned, 150 fits fine. Only the signed reading is wrong.

> 100 + 50 = 150 = 1001 0110. Unsigned: 150, correct, no carry out. Signed: top bit 1, so −128 + 16 + 4 + 2 = −106, wrong. Two positives gave a negative, which is the signature of signed overflow.
```

## Step 4: Logic gates

A **gate** is a tiny circuit that computes one output bit from its input bits. A **truth table** lists the output for every input combination (N inputs → 2^N rows).

```text
 A B | AND OR  XOR  NAND NOR
 0 0 |  0   0   0    1    1
 0 1 |  0   1   1    1    0
 1 0 |  0   1   1    1    0
 1 1 |  1   1   0    0    0
```

```figure
gates
Click A or B to flip it. Blue wires carry a 1.
```

- **NOT** flips its input. A small circle (a **bubble**) on a gate symbol means NOT.
- **AND** is 1 only if all inputs are 1. **OR** is 1 if any input is 1. **XOR** is 1 if the inputs differ (for many inputs: if an odd number are 1).
- **NAND** = NOT of AND. **NOR** = NOT of OR. NAND alone can build every other gate, which is why chips are often made of NANDs.

In **SystemVerilog** (the hardware language of this course), a circuit is a **module** with input and output wires:

```systemverilog
module majority(input logic a, b, c, output logic y);
  assign y = (a & b) | (a & c) | (b & c);   // 1 when at least two inputs are 1
endmodule
```

`&` is AND, `|` is OR, `^` is XOR, `~` is NOT. An `assign` is a **permanent wire connection**, not a step in a program: all `assign` lines in a module work at the same time, all the time, and their order doesn't matter.

```quiz
What does `assign y = ~(a & b);` build, and what is `y` when `a = 1`, `b = 0`?

- [ ] An AND gate with an inverted input `a`, and `y` is 0, because `~` flips `a` before the AND. :: `~` applies to what's right after it: here the whole bracket `(a & b)`. Without the brackets it would flip only `a`.
- [x] A NAND gate, and `y` is 1, because `a & b` is 0 and `~` flips it to 1.
- [ ] A NOR gate, and `y` is 0, because `~` turns the `&` into `|` and then the OR is 1 before flipping. :: `~` doesn't change the operator; it flips the result. NOT of AND is NAND.
- [ ] An AND gate, and `y` is 0, because the `~` only matters when both inputs are 1 at the same time. :: The `~` flips the output on every row, not just one.

> `a & b` = 1 & 0 = 0, and `~0` = 1. NOT of AND is NAND: its output is 0 only when both inputs are 1.
```

## Step 5: Transistors: how a gate is really built

A **transistor** is a switch controlled by a voltage. It has three terminals: the **gate** (the control) and two ends of a channel. The voltage on the gate opens or closes the channel between the other two.

- **nMOS:** closed (conducting) when its gate is **1**. It passes a good 0, so it connects the output down to **GND**.
- **pMOS:** closed when its gate is **0** (drawn with a bubble). It passes a good 1, so it connects the output up to **VDD**.

**CMOS** gates use both. The **CMOS NOT gate**:

```figure
cmos
Click A to flip the input and watch which switch closes. Then try NAND and NOR.
```

For every input, exactly one path is closed. So Y is never floating (no path) and never shorted (paths to both).

Bigger gates: switches in **series** (one after another) conduct only if all are closed, like AND. Switches in **parallel** (side by side) conduct if any is closed, like OR.

- **NAND:** two nMOS in series to GND (Y goes to 0 only if A AND B are 1), two pMOS in parallel to VDD.
- **NOR:** two nMOS in parallel, two pMOS in series.
- The rule: the pMOS network is the nMOS network with series and parallel swapped.
- One CMOS stage always **inverts** (rising inputs can only pull the output down). So an AND gate is a NAND followed by a NOT: 6 transistors.

```quiz
Why does a CMOS gate put the pMOS transistors at the top (next to VDD) and the nMOS at the bottom (next to GND), and not the other way round?

~~~figure
mos static
A CMOS inverter: one pMOS between VDD and Y, one nMOS between Y and GND.
Y = up A ; down A
~~~

- [ ] pMOS transistors are bigger, so they are put at the top of the chip where there is more room for them. :: The order is about the voltages each one passes well, not about size or room on the chip.
- [ ] It doesn't matter: swapping them gives the same gate, just with the output inverted the other way. :: Swapped, each transistor would be passing the value it passes badly, so the output levels come out weak.
- [x] pMOS passes a strong 1 and nMOS a strong 0, so each sits by the supply it passes well.
- [ ] nMOS transistors only work when connected to GND, and they burn out if they're ever connected to VDD. :: nMOS can connect to VDD, it just passes a weak 1 there. Nothing burns out; the level is just poor.

> An nMOS can only pull a node up to about VDD minus a threshold, a weak 1. A pMOS can only pull down to a weak 0. Placing each next to the supply it passes well gives clean full-swing outputs.
```

## Step 6: Voltages, delay and power

**Logic levels.** Real voltages aren't exactly 0 V or 3.3 V. So chips agree on thresholds:

- A receiver reads any input ≤ **VIL** as 0 and ≥ **VIH** as 1. Between them is the **forbidden zone**: no promise.
- A driver promises its output is ≤ **VOL** for 0 and ≥ **VOH** for 1.
- **Noise margins:** NML = VIL − VOL, NMH = VOH − VIH. They say how much noise a wire can pick up and still be read right. Example: VOH = 3.2 V, VIH = 2.3 V → NMH = 0.9 V.
- Gates clean up signals: a slightly noisy input gives a clean output, so noise doesn't build up through a chain of gates.

**Delay.** A gate's output changes a short **propagation delay** after its input (a few nanoseconds for lab chips). Along a path, delays add: three gates of 2 ns each give 6 ns.

**Ring oscillator.** An odd number N of NOT gates in a loop can never settle, so it oscillates. One period is two trips round the loop: **T = 2 × N × t**. 5 gates × 2 ns: T = 20 ns, f = 1/T = 50 MHz.

**Clocks.** A **clock** is a wire that flips 0, 1, 0, 1 at a steady rate. Its **period** T is the time between rising edges, and its **frequency** is f = 1/T. A pushbutton makes a bad clock because it **bounces**: one press makes several quick edges.

**Power.** Dynamic power (from switching): P = ½ × a × C × VDD² × f, where a is how often signals switch, C the capacitance, f the clock frequency. VDD is squared, so halving VDD cuts it to a quarter. Static power (leakage, even when idle): P = I × VDD.

```quiz
A driver has VOL = 0.4 V and VOH = 2.9 V. The receiver has VIL = 1.0 V and VIH = 2.3 V. What are the noise margins?

- [ ] NML = 0.4 V and NMH = 2.9 V, because the margins are just the driver's output levels. :: A margin is a *gap* between what the driver promises and what the receiver needs, so it's a subtraction.
- [ ] NML = 1.0 V and NMH = 2.3 V, because the receiver's thresholds decide how much noise is allowed. :: Those are the thresholds themselves. The margin is how far the driver's output sits beyond them.
- [x] NML = 1.0 − 0.4 = 0.6 V and NMH = 2.9 − 2.3 = 0.6 V.
- [ ] NML = NMH = 1.3 V, because the margin is the width of the forbidden zone, from 1.0 V up to 2.3 V. :: The forbidden zone is where the receiver promises nothing. The margins are outside it.

> NML = VIL − VOL = 0.6 V: a 0 can rise by 0.6 V of noise and still be read as 0. NMH = VOH − VIH = 0.6 V: a 1 can drop by 0.6 V.
```

## Step 7: Test yourself with textbook questions

These come from your textbook (DDCA) unless the label says otherwise. Try each one before you open a hint. If you get most of them, move on to the next Crash lesson.

```quiz
From DDCA Exercise 1.25 (d): convert the decimal number 845 to unsigned binary. Type the bits with no leading zeros. (It does not fit in 8 bits, so it has more than 8.)

= 1101001101
hint: 512 is the largest power of two that fits. What is left?
hint: 845 - 512 = 333. Then 256 fits (77 left), 128 doesn't, 64 fits (13 left), 32 and 16 don't, 8, 4 and 1 fit.
hint: The columns 512, 256, 128, 64, 32, 16, 8, 4, 2, 1 get 1, 1, 0, 1, 0, 0, 1, 1, 0, 1.

> 845 = 512 + 256 + 64 + 8 + 4 + 1, so the bits are `1101001101`. That is 10 bits: 2^9 = 512 ≤ 845 < 1024 = 2^10.
```

```quiz
From DDCA Exercise 1.59 (d): add the unsigned hexadecimal numbers `C2 + A4`. Type the full sum as hex, even if it needs more than two digits.

= 166
hint: Right column: 2 + 4 = 6.
hint: Left column: C (12) + A (10) = 22 = 16 + 6. Write 6 and carry 1.
hint: The carry becomes a third digit.

> Right column: 2 + 4 = 6. Left column: 12 + 10 = 22 = 16 + 6, so write 6 and carry 1. The sum is `166`. It has three hex digits, so it does not fit in an 8-bit (two-digit) result: it overflows. In decimal, 194 + 164 = 358 > 255. The textbook writes the answer as "0x66, overflow": the two-digit result keeps `66`, and the carry is lost.
```

```quiz
From DDCA Exercise 1.67: "Ben Bitdiddle and Alyssa P. Hacker are having an argument. Ben says, "All integers greater than zero and exactly divisible by six have exactly two 1's in their binary representation." Alyssa disagrees. She says, "No, but all such numbers have an even number of 1's in their representation." Do you agree with Ben or Alyssa or both or neither? Explain."

One counterexample is enough to answer it. Which multiple of six proves **both** of them wrong?

- [ ] 6, which is `110`. :: It has two 1s, which fits Ben's claim and Alyssa's.
- [ ] 12, which is `1100`. :: Two 1s again. It fits both claims.
- [ ] 30, which is `11110`  :: It has four 1s. That breaks Ben (not exactly two) but fits Alyssa (four is even).
- [x] 42, which is `101010`

> 42 = 32 + 8 + 2 = `101010`, which has three 1s. That is not two (Ben is wrong) and not even (Alyssa is wrong). So neither agrees with the numbers. The textbook answer is "both of them are full of it".
```

```code
title: From DDCA Exercise 1.9
lang: sv
hint: The largest unsigned number is all 1s. In both signed systems the largest number has sign bit 0.
hint: For both signed systems, the largest is 0 followed by fifteen 1s. In hex that is `16'h7FFF`.
hint: `u = 16'hFFFF`, `tc = 16'h7FFF`, `sm = 16'h7FFF`.
"What is the largest 16-bit binary number that can be represented with (a) unsigned numbers? (b) two's complement numbers? (c) sign/magnitude numbers?"

Write the module `ex1_9` whose 16-bit outputs are those three bit patterns: `u` for (a), `tc` for (b), `sm` for (c). You may write them in binary or hex. (Sign/magnitude: the top bit is only the sign, 0 for + and 1 for −, and the other 15 bits are the size.)

~~~starter
module ex1_9(output logic [15:0] u, tc, sm);
  assign u  = 16'h0000;
  assign tc = 16'h0000;
  assign sm = 16'h0000;
endmodule
~~~
~~~check
logic [15:0] u, tc, sm;
ex1_9 dut(.u(u), .tc(tc), .sm(sm));
initial begin
  #1
  `CHECK("(a) unsigned", u, 16'hFFFF)
  `CHECK("(b) two's complement", tc, 16'h7FFF)
  `CHECK("(c) sign/magnitude", sm, 16'h7FFF)
  $finish;
end
~~~
~~~solution
module ex1_9(output logic [15:0] u, tc, sm);
  assign u  = 16'hFFFF;
  assign tc = 16'h7FFF;
  assign sm = 16'h7FFF;
endmodule
~~~
```

```quiz
From DDCA Exercise 1.21 (b): what is the two's complement number `110110` in decimal?

= -10
hint: It has 6 bits, so the top column weighs −32.
hint: −32 + 16 + 4 + 2.

> The columns weigh −32, 16, 8, 4, 2, 1. The 1s are in −32, 16, 4 and 2: −32 + 16 + 4 + 2 = −10. Or reverse the sign: 001001 + 1 = 001010 = 10, so the number is −10.
```

```code
title: Based on DDCA Exercises 1.53 and 1.55: one adder, two kinds of overflow
lang: sv
hint: `{cout, s} = a + b` gives the sum and carry out. For signed overflow, look only at the sign bits, bit 7: the inputs' signs match, but the answer's sign is different.
hint: `cout` answers Exercise 1.53 (unsigned overflow). `ovf` answers Exercise 1.55 (signed overflow).
hint: `assign {cout, s} = a + b;` and `assign ovf = ~(a[7] ^ b[7]) & (s[7] ^ a[7]);`
Write the module `add8f`: the 8-bit sum `s`, the carry out `cout` (1 when the unsigned answer doesn't fit in 8 bits), and `ovf` (1 when the signed two's complement answer doesn't fit). The same adder does both; only the overflow test is different. The checks use the book's two additions, `10011001 + 01000100` and `11010010 + 10110110`.

~~~starter
module add8f(input logic [7:0] a, b, output logic [7:0] s, output logic cout, ovf);
  assign {cout, s} = a + b;
  assign ovf = cout;
endmodule
~~~
~~~check
logic [7:0] a, b, s;
logic cout, ovf;
add8f dut(.a(a), .b(b), .s(s), .cout(cout), .ovf(ovf));
initial begin
  a = 8'b1001_1001; b = 8'b0100_0100; #1
  `CHECK("(a) s", s, 8'b1101_1101) `CHECK("(a) cout", cout, 1'b0) `CHECK("(a) ovf", ovf, 1'b0)
  a = 8'b1101_0010; b = 8'b1011_0110; #1
  `CHECK("(b) s", s, 8'b1000_1000) `CHECK("(b) cout", cout, 1'b1) `CHECK("(b) ovf", ovf, 1'b0)
  $finish;
end
~~~
~~~solution
module add8f(input logic [7:0] a, b, output logic [7:0] s, output logic cout, ovf);
  assign {cout, s} = a + b;
  assign ovf = ~(a[7] ^ b[7]) & (s[7] ^ a[7]);
endmodule
~~~
```

```code
title: From DDCA Exercise 1.75: OR-AND-INVERT
lang: sv
hint: Start from the words: Y is FALSE (0) if C is TRUE and (A or B) is TRUE.
hint: The inside is `(a | b) & c`. Y is the opposite of that.
hint: `assign y = ~((a | b) & c);`
From DDCA Exercise 1.75: "A three-input OR-AND-INVERT (OAI) gate produces a FALSE output if C is TRUE and A or B is TRUE. Otherwise, it produces a TRUE output." Write the module `oai`.

~~~starter
module oai(input logic a, b, c, output logic y);
  assign y = (a | b) & c;
endmodule
~~~
~~~check
logic a, b, c, y;
oai dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b1)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b1)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b1)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b0)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b1)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b0)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b1)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module oai(input logic a, b, c, output logic y);
  assign y = ~((a | b) & c);
endmodule
~~~
```

```quiz
From DDCA Exercise 1.85: "Sketch a transistor-level circuit for the following CMOS gates. Use a minimum number of transistors. "(a) three-input NOR gate". Which circuit is the answer?

~~~figure
mos static
Circuit 1
Y = up A|B|C ; down A&B&C
~~~

~~~figure
mos static
Circuit 2
X = up A|B|C ; down A&B&C
Y = up X ; down X
~~~

~~~figure
mos static
Circuit 3
Y = up A&B&C ; down A|B|C
~~~

~~~figure
mos static
Circuit 4
Y = up A&B&C ; down A&B&C
~~~

- [ ] Circuit 1 :: That is the three-input NAND: pMOS in parallel, nMOS in series. Series nMOS pull Y down only when all three inputs are 1.
- [ ] Circuit 2 :: A NAND then a NOT is an AND, with eight transistors. A NOR fits in one stage, so it needs no NOT.
- [x] Circuit 3
- [ ] Circuit 4 :: Both networks are in series. With mixed inputs, both chains have an open switch, so Y floats. One network must be the series/parallel swap of the other.

> NOR3 is 0 when any input is 1, so the pull-down is three nMOS in parallel. The rule of conduction complements makes the pull-up three pMOS in series. Six transistors, one stage, as in [Designing bigger CMOS gates](#/m1-cmos-4).
```

## Recap

- A bit is a voltage on a wire: near 0 V is 0, near VDD is 1.
- N bits give 2^N values. One hex digit is 4 bits.
- Two's complement: the top bit is negative. Negate = flip and add 1. Signed overflow = same-sign inputs, other-sign answer.
- Gates: AND, OR, XOR, NOT, NAND, NOR. `assign` lines are wires that all work at once.
- CMOS: pMOS on top (closed at 0, passes 1s), nMOS below (closed at 1, passes 0s). Series = AND, parallel = OR. One stage inverts.
- Noise margins are gaps: VIL − VOL and VOH − VIH. Delays add along a path. Ring oscillator T = 2Nt. Power grows with VDD².
- Next: [Crash 2: Combinational logic and SystemVerilog](#/m8-crash-2).
