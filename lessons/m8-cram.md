# Cram: everything for the final on one page

This page is the whole course in one place, for the last hours before the final. Each step gives what you must know in short lines, a picture, and one or two exam-style questions. Every term is explained the first time it appears.

How to use it: read a step, then do its questions. If a question goes wrong, click the **Go deeper** link. It opens the crash lesson at the exact step that teaches that idea slowly, with more examples. Then come back here.

## Step 1: Numbers: binary, hex, negatives, fractions

**What a bit is.** A **bit** is one wire. Near 0 V it means 0, and near the supply voltage (called **VDD**, 3.3 V on the board) it means 1. A number is just several wires side by side, called a **bus**.

**Binary.** Each column is worth double the one on its right: 1, 2, 4, 8, 16, ... So `1011` = 8 + 2 + 1 = 11. With N bits there are 2^N patterns, so **unsigned** numbers (no negatives) go from 0 to 2^N − 1. 8 bits: 0 to 255.

**Hex.** One hex digit stands for exactly 4 bits (0–9, then A = 10 up to F = 15). `0xB7` is `1011 0111`. The `0x` only says "this is hex".

**Negative numbers: two's complement.** The top column counts as **negative**. In 8 bits the columns are −128, 64, 32, 16, 8, 4, 2, 1:

```figure
fields
0xB7 as an 8-bit two's complement number. The top column weighs −128.
7:7 −128, 6:6 64, 5:5 32, 4:4 16, 3:3 8, 2:2 4, 1:1 2, 0:0 1
value 0xB7
```

`1011 0111` = −128 + 32 + 16 + 4 + 2 + 1 = −73.

- The top bit is the **sign**: 1 means negative.
- 8-bit range: −128 to 127. N bits: −2^(N−1) to 2^(N−1) − 1.
- **To negate:** flip every bit, then add 1. 5 = `0000 0101` → flip → `1111 1010` → add 1 → `1111 1011` = −5.
- **Sign extension:** to make a number wider, copy the top bit into the new bits. −5 in 4 bits is `1011`; in 8 bits it is `1111 1011`.

**Overflow: the answer didn't fit.** An N-bit adder keeps only N bits.

- **Unsigned overflow:** a **carry out** of the top column (the 1 that would go into a column that doesn't exist).
- **Signed overflow:** two numbers with the *same* sign give a result with the *other* sign. In 4 bits, 0101 + 0100 = 1001: 5 + 4 gave −7.

**Fractions: fixed point.** Everyone agrees where the **binary point** is (it isn't stored). Columns after it weigh 1/2, 1/4, 1/8, ... **Ua.b** means unsigned with a bits before the point and b after; **Qa.b** is the two's complement version. Quick way to read one: take the whole bus as an integer and divide by 2^b. U4.4 `0110 1100` = 108 / 16 = 6.75.

**Floating point** (32-bit `float`): 1 sign bit, an 8-bit exponent stored with 127 added, and 23 fraction bits. Value = ±1.fraction × 2^(exponent − 127).

```quiz
An 8-bit register holds `0xF6`. Read as a two's complement number, what is it? Type a decimal number.

= -10
hint: `0xF6` = `1111 0110`. The top column is −128; add every other column that has a 1.
hint: Or flip the bits and add 1 to find the size, then put a minus sign on it.

> `1111 0110` = −128 + 64 + 32 + 16 + 4 + 2 = −10. Check by negating: flip → `0000 1001`, add 1 → `0000 1010` = 10, so the original is −10. Faster still: unsigned it is 246, and 246 − 256 = −10.
```

```quiz
A 4-bit adder adds `0110` and `0011` and outputs `1001`. Which statement is true?

- [ ] No overflow of any kind: the carry out of the top column is 0, so the 4-bit answer is correct. :: The carry out only tells you about *unsigned* numbers. As signed numbers, two positives gave a result with top bit 1, which is negative.
- [x] Signed overflow only: 6 + 3 = 9 is above the signed top, 7. Unsigned, 9 fits: no carry out.
- [ ] Both kinds overflowed: the top bit of the answer is 1, so it is too big to fit either way. :: Unsigned 4-bit numbers go up to 15, and 9 fits. Only the signed reading (−8 to 7) overflows.
- [ ] Unsigned overflow only: the top bit came out 1. As signed numbers, `1001` is simply −7. :: Swapped. Unsigned overflow needs a carry out, and there isn't one. Signed: 6 + 3 should be 9, and −7 is wrong.

> Signed range in 4 bits is −8 to 7, so 9 can't fit; the sign flipped from + to −. That is signed overflow (the ALU's **V** flag). Unsigned range is 0 to 15, and 9 fits; the carry out (the **C** flag) is 0.
```

```quiz
A Q4.4 bus holds `1110 1000`. What value is it? Type a decimal number.

= -1.5
hint: Read all 8 bits as a two's complement integer, then divide by 16 (4 bits after the point).

> As an 8-bit two's complement integer, `1110 1000` = −128 + 64 + 32 + 8 = −24. Four bits after the point means divide by 2^4 = 16: −24 / 16 = −1.5. Column by column: −8 + 4 + 2 + 0.5 = −1.5.
```

**Go deeper:** [Crash 1 Step 2: binary and hex](#/m8-crash-1/2) · [Crash 1 Step 3: two's complement and overflow](#/m8-crash-1/3) · [Crash 8 Step 1: fixed point](#/m8-crash-8/1) · [Crash 4 Step 4: floating point](#/m8-crash-4/4)

## Step 2: Gates, transistors and power

**Gates.** AND is 1 only when every input is 1. OR is 1 when any input is 1. XOR is 1 when the inputs differ. NOT flips. A small circle (a **bubble**) on a gate means NOT, so NAND = NOT AND, NOR = NOT OR. Click the inputs:

```figure
gates
Click A or B to flip it. Blue wires carry a 1.
```

**Transistors are switches controlled by a voltage.** A **MOSFET** has a **gate** input that opens or closes a switch between its other two ends.

- **nMOS:** closes when its gate is 1. Used to connect the output to **GND** (0 V), because it passes a 0 well.
- **pMOS:** closes when its gate is 0. Used to connect the output to **VDD**, because it passes a 1 well.
- A **CMOS** gate has a **pull-up network** of pMOS from VDD to the output and a **pull-down network** of nMOS from the output to GND. For every input, exactly one of them is on. Both on would short VDD to GND; neither on leaves the output floating.
- **NAND:** nMOS in **series** (output pulled to 0 only when A *and* B are 1), pMOS in **parallel**. **NOR** is the opposite: nMOS in parallel, pMOS in series. An N-input NAND or NOR uses 2N transistors.
- A single CMOS stage always inverts. So AND = NAND followed by NOT (6 transistors).

```figure
cmos
Click A to flip the input and watch which switch closes. Then try NAND and NOR.
```

**Noise margins.** A driver guarantees its 1 is at least **VOH** and its 0 at most **VOL**. A receiver reads anything above **VIH** as 1 and below **VIL** as 0. The room for noise is **NMH = VOH − VIH** and **NML = VIL − VOL**.

**Delay.** **tpd** (propagation delay) is the *longest* time from an input change until the output is surely correct, along the slowest path. **tcd** (contamination delay) is the *shortest* time until the output might start changing.

**Power.** Every time a wire switches, a tiny capacitor charges or empties.

- **Dynamic power** = α × C × VDD² × f. α (alpha) is the fraction of the time a wire switches each cycle (a clock wire switches every cycle, α = 1), C is the capacitance, f the clock frequency.
- **Static power** = IDD × VDD: the small current that leaks even when nothing switches.
- VDD is squared: halving VDD cuts dynamic power to a quarter.

**Transmission gate:** an nMOS and a pMOS side by side, with opposite gate signals. Together they pass both 0 and 1 well, so it is a good on/off switch for a signal.

```quiz
You build a 3-input NOR gate in CMOS. How are its transistors arranged?

- [ ] Three nMOS in series to GND and three pMOS in parallel to VDD, six transistors in total. :: That is a NAND: the output reaches 0 only when all three nMOS are on, which is when every input is 1.
- [x] Three nMOS in parallel to GND and three pMOS in series to VDD, six transistors in total.
- [ ] Three nMOS in parallel to GND and three pMOS in parallel to VDD, six transistors in total. :: With all inputs mixed, some nMOS and some pMOS are on together, joining VDD to GND: a short circuit.
- [ ] Three nMOS in parallel to GND, then a NOT gate after them, eight transistors in total. :: A single CMOS stage already inverts. NOR is one stage; it's OR that needs the extra NOT.

> NOR is 0 when *any* input is 1, so any one nMOS must be able to pull the output down: they go in parallel. It is 1 only when *every* input is 0, so the pMOS (each on when its input is 0) must all be on to connect VDD: they go in series.
```

```quiz
A chip has activity factor α = 0.5, capacitance C = 1 nF, VDD = 1.2 V and a 1 GHz clock. What is its dynamic power, in watts? Type a number.

= 0.72
hint: P = α × C × VDD² × f. Write 1 nF as 1 × 10⁻⁹ and 1 GHz as 1 × 10⁹.

> P = 0.5 × (1 × 10⁻⁹) × 1.2² × (1 × 10⁹) = 0.5 × 1.44 = 0.72 W. The 10⁻⁹ and 10⁹ cancel. At VDD = 0.6 V it would be a quarter of that, 0.18 W.
```

**Go deeper:** [Crash 1 Step 4: gates](#/m8-crash-1/4) · [Crash 1 Step 5: transistors](#/m8-crash-1/5) · [Crash 1 Step 6: voltages, delay and power](#/m8-crash-1/6) · [Crash 8 Step 4: transmission gates and power](#/m8-crash-8/4)

## Step 3: Boolean equations and K-maps

**From a truth table to an equation.** A **truth table** lists the output for every input combination. **Sum of products (SOP):** for each row where the output is 1, write an AND term that is 1 only on that row (a letter plain if it's 1 in that row, with a prime ' if it's 0). Then OR all those terms. A' means NOT A.

**De Morgan's theorem** moves a NOT across an AND or OR, swapping the two: (AB)' = A' + B', and (A + B)' = A'B'. In a drawing, a bubble can slide from a gate's output to all its inputs if AND and OR swap.

**K-maps make the equation short.** A **Karnaugh map** is the truth table folded into a grid. The labels go 00, 01, 11, 10 (only one bit changes between neighbours), so squares that touch differ in one input. Then:

1. Circle groups of 1s that touch. A group is a rectangle of 1, 2, 4, 8 or 16 squares.
2. Make each group as big as you can. Groups may overlap, and they **wrap around** the edges (left meets right, top meets bottom).
3. In each group, an input that changes inside the group drops out. One that stays is kept: plain if it stays 1, primed if it stays 0.
4. OR the groups' terms. An **X** (don't care) may be counted as a 1 if it makes a group bigger.

```figure
kmap
Press Next to circle one group at a time.
cols AB
rows C
0 0 0 0
0 1 1 1
circle 1 1-2 | BC | Across this circle AB goes 01 → 11. A changes, so it drops out. B = 1 and C = 1 stay.
circle 1 2-3 | AC | Across this circle AB goes 11 → 10. B changes, so it drops out. A = 1 and C = 1 stay. The circles overlap on ABC, which is fine.
```

So Y = BC + AC.

- A **prime implicant** is a circle that can't be made any bigger. An **essential** one is the only circle covering some 1, so it must be in the answer.
- **Product of sums (POS):** circle the **0s** instead. Each group gives an OR term with the letters flipped (plain if it stays 0, primed if it stays 1), and you AND the terms.

```quiz
Minimize this 4-input K-map as a sum of products.

~~~figure
kmap all
-
name Y
cols AB
rows CD
1 0 0 1
0 1 1 0
0 1 1 0
0 0 0 0
~~~

- [ ] Y = BD + C'D' :: C'D' is the whole top row, but two squares in it (AB = 01 and 11) are 0. A circle may only cover 1s.
- [ ] Y = BD + A'B'C'D' :: Correct but not minimal: that corner 1 can join the other top corner, because the left and right edges wrap around.
- [x] Y = BD + B'C'D'
- [ ] Y = BD + B'D' :: B'D' would be all four corners, but the bottom corners (CD = 10) are 0.

> The middle four 1s (AB = 01, 11 and CD = 01, 11) are one group of 4: A changes and C changes, so they drop out, leaving BD. The top two corners touch by wrapping around: across them A changes, while B = 0, C = 0 and D = 0 stay, giving B'C'D'. So Y = BD + B'C'D'.
```

**Go deeper:** [Crash 2 Step 1: Boolean equations and De Morgan](#/m8-crash-2/1) · [Crash 2 Step 2: K-maps](#/m8-crash-2/2) · [Crash 8 Step 2: product of sums and prime implicants](#/m8-crash-8/2)
