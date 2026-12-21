# Module 1 in brief: numbers, gates and transistors

The core ideas of Module 1 in a few minutes: what a bit is on a wire, binary and hex, negative numbers, logic levels, transistors and timing. Each step links to the full lessons.

## Step 1: A bit is a voltage, and gates combine bits

- A bit is a voltage on a wire: near 0 V (GND) is 0, near VDD is 1 ([A bit on a wire](#/m1-gate-1)).
- AND is 1 only when every input is 1. OR is 1 when any input is 1. XOR is 1 when the inputs differ. A bubble means NOT, so NAND = NOT AND and NOR = NOT OR ([AND, OR and the truth table](#/m1-gate-2), [NAND, NOR, XOR and XNOR](#/m1-gate-3)).
- N inputs give 2^N truth-table rows. Many-input XOR is odd parity ([Gates with three or more inputs](#/m1-gate-4)).
- In SystemVerilog, `assign y = a & b;` is a permanent wire connection. All `assign` lines work at the same time, in any order ([Building gates from other gates](#/m1-gate-5)).
- NAND alone can build every other gate: tie its inputs together for NOT, add a NOT after it for AND.

```quiz
A module has these two lines, in this order:

~~~systemverilog
assign y  = n1 | c;
assign n1 = a & b;
~~~

What happens because `y` uses `n1` before the line that sets `n1`?

- [ ] `y` sees the old value of `n1` for one step, then catches up once the second line runs. :: That is how a program runs. An `assign` is a wire that is always connected, not a line that runs once.
- [x] Nothing: both lines are wires that work all the time, so their order makes no difference.
- [ ] The compiler stops with an error, because `n1` must be given a value before anyone reads it. :: Order never matters for `assign`. (A *declaration* must come first, but these lines are fine in either order.)
- [ ] `y` reads `x` forever, because the second line never runs again after `y` has been computed. :: Every `assign` reacts whenever its inputs change. `y` follows `a`, `b` and `c` at all times.

> An `assign` describes hardware: an AND gate whose output wire `n1` feeds an OR gate. Gates do not take turns. Both exist at once and both react to every change ([A bit on a wire](#/m1-gate-1)).
```

## Step 2: Binary and hexadecimal

- Each binary column is worth a power of two: 1, 2, 4, 8, ... from the right. `1011` = 8 + 2 + 1 = 11 ([Place value](#/m1-num-1)).
- N bits give 2^N values, from 0 to 2^N − 1 ([Decimal to binary](#/m1-num-2)).
- One hex digit is exactly four bits, so `0x3B` = `0011 1011` = 3 × 16 + 11 = 59 ([Hexadecimal](#/m1-num-3)).
- A byte is 8 bits, a word is 32 bits in this course, and 2^10 ≈ a thousand, 2^20 ≈ a million, 2^30 ≈ a billion ([Bytes, words and big powers of two](#/m1-num-4)).
- Adding binary carries at 2. An N-bit result keeps only N bits, so for unsigned numbers a carry out of the top means the answer did not fit ([Adding binary numbers, and overflow](#/m1-num-5)).

```quiz
Why do engineers write bit patterns in hex rather than decimal?

- [ ] Hex numbers take less memory inside the computer than the same numbers written in decimal. :: The computer stores bits either way. Hex is only how *people* write the bits down.
- [ ] The hardware does its arithmetic in base 16, so hex shows the numbers the way the circuits see them. :: The circuits work in binary. Hex is a shorthand for binary, not a different machine format.
- [x] Each hex digit is exactly four bits, so the bits can be read straight off the digits one by one.
- [ ] Hex can show negative numbers directly, while decimal needs an extra sign bit for every value. :: Hex is just the bits. A negative number in hex is still two's complement, read the same way as in binary.

> `0xA5` is `1010 0101`: each digit expands to its own four bits. Decimal digits don't line up with bits at all, so 165 tells you nothing about bit 2 until you convert ([Hexadecimal](#/m1-num-3)).
```

## Step 3: Negative numbers

- **Two's complement** keeps the binary columns but makes the top one negative: −8 in 4 bits. `1011` = −8 + 2 + 1 = −5 ([Two's complement: the top bit is negative](#/m1-sign-2)).
- 4 bits run from −8 to 7. There is one zero, so the negatives get one extra value.
- To negate: invert every bit, then add 1. So subtraction is just adding: a − b = a + ~b + 1 ([Reversing the sign](#/m1-sign-3)).
- **Signed overflow** happens only when both inputs have the same sign and the result's sign is different. A positive plus a negative can never overflow ([Signed overflow](#/m1-sign-4)).
- To widen a number, copy the sign bit into the new bits (sign extension). `1011` (−5) becomes `1111 1011` (still −5) ([Sign extension and zero extension](#/m1-sign-5)).

```quiz
A 4-bit adder adds `0111` + `0001`. What are the carry out and the signed overflow?

- [ ] Carry out 1 and overflow 1: the answer is too big for 4 bits whichever way you read it. :: There is no carry out: 0111 + 0001 = 1000 fits in 4 bits as the unsigned number 8.
- [ ] Carry out 0 and overflow 0: the answer 1000 fits in 4 bits and so nothing went wrong. :: 1000 fits as unsigned 8, but read as signed it is −8, and 7 + 1 is not −8.
- [ ] Carry out 1 and overflow 0: carry out is the only flag that reports a sum that doesn't fit. :: Carry out flags *unsigned* overflow only. Signed overflow is its own test.
- [x] Carry out 0 and overflow 1: as unsigned 7 + 1 = 8 is fine, but as signed 7 + 1 came out as −8.

> The same bits answer two different questions. Unsigned: 7 + 1 = 8 fits, so carry out is 0. Signed: two positives gave a negative, so overflow is 1. Carry out and overflow can disagree ([Signed overflow](#/m1-sign-4)).
```

## Step 4: Logic levels

- A receiver reads any voltage at or below **VIL** as 0 and at or above **VIH** as 1. Between them is the **forbidden zone**, where nothing is promised ([Logic levels and the forbidden zone](#/m1-volt-1)).
- A driver promises its output is at or below **VOL** for 0 and at or above **VOH** for 1. The gap is the **noise margin**: NMH = VOH − VIH, NML = VIL − VOL ([Noise margins](#/m1-volt-2)).
- A gate's transfer curve is steep in the middle (gain above 1) and flat at the ends (gain below 1). So a slightly noisy input comes out as a clean 0 or 1 ([Transfer characteristics](#/m1-volt-3)).

```quiz
A signal passes through a chain of 20 buffers, and each wire between them picks up a little noise. Why does it still arrive as a clean 0 or 1?

- [ ] The noise from different wires is random, so it cancels out on average over the 20 stages of the chain. :: Noise doesn't reliably cancel. A clean output needs every gate to remove what came in.
- [x] Each gate's output is cleaner than its input, so the noise is cleaned off again at every single stage.
- [ ] The buffers add a delay, and the noise dies away while the signal is waiting inside each buffer. :: Delay does not filter noise. The flat ends of the transfer curve do.
- [ ] Noise only affects 1s, and every second buffer turns the signal back into a 0 for a while to clean it. :: A buffer does not invert, and noise affects 0s and 1s alike.

> At the ends of a gate's transfer curve the gain is below 1, so a wobble of 0.2 V on the input becomes a smaller wobble on the output. Each stage restores the level. This is why digital signals survive long chains and analog ones don't ([Transfer characteristics](#/m1-volt-3)).
```

## Step 5: Transistors and CMOS

- A transistor is a switch controlled by the voltage on its gate. **nMOS** closes when its gate is 1; **pMOS** closes when its gate is 0 ([The transistor is a switch](#/m1-cmos-1)).
- nMOS passes a good 0 (weak 1), so it goes between the output and GND. pMOS passes a good 1, so it goes between VDD and the output.
- A CMOS NOT is one pMOS on top and one nMOS below. For each input, exactly one is closed, so the output is never floating and never shorted ([The CMOS NOT gate](#/m1-cmos-2)).
- Series switches act like AND, parallel switches like OR. NAND is pMOS in parallel on top, nMOS in series below. The pull-up is always the pull-down with series and parallel swapped ([CMOS NAND and NOR](#/m1-cmos-3)).
- One CMOS stage is always inverting. So AND is built as NAND then NOT ([Designing bigger CMOS gates](#/m1-cmos-4)).

```quiz
A student builds a NAND with the pull-down nMOS transistors in **parallel** (instead of series), and keeps the pMOS in parallel on top. What goes wrong when A = 1 and B = 0?

~~~figure
mos static
The student's gate
Y = up A|B ; down A|B
~~~

- [ ] Nothing: the output is 1, as a NAND should give, since one input is 0 and the pull-up conducts. :: The pull-up does conduct, but with parallel nMOS the A transistor conducts too, so the output is pulled both ways.
- [ ] The output floats (z): with parallel nMOS neither network has a closed path to its supply. :: Both networks have a closed path here: pMOS B (gate 0) on top and nMOS A (gate 1) below.
- [x] pMOS B pulls up while nMOS A pulls down at the same time: a short circuit, so the output is x.
- [ ] The output is a weak 1: nMOS transistors pass only weak 1s, but the gate still works fine. :: The problem is not a weak level. Two closed paths to opposite supplies make a short.

> The two networks must be complements: series nMOS with parallel pMOS. Parallel on both sides means some inputs close a path to VDD *and* a path to GND at the same time. In hardware, a large current; in simulation, `x` ([CMOS NAND and NOR](#/m1-cmos-3)).
```

## Step 6: Delay, clocks and power

- A gate's output changes a short **propagation delay** after its input. Delays add along a path ([Gates take time](#/m1-time-1)).
- A loop of an odd number of NOTs never settles, so it oscillates. Its period is T = 2 × N × t ([The ring oscillator](#/m1-time-2)).
- A clock flips between 0 and 1 at a steady rate. f = 1 / T. A pushbutton is a bad clock because it bounces: one press gives several edges ([Clock signals](#/m1-time-3)).
- Dynamic power is P = ½ × a × C × VDD² × f. VDD is squared, so halving it cuts dynamic power to a quarter ([Where the power goes](#/m1-time-4)).

```quiz
A ring oscillator has 5 NOT gates, each with a 2 ns delay. What is its frequency?

- [ ] 100 MHz, because a change goes once round the loop in 5 × 2 = 10 ns and that is one full period. :: One trip round the loop only flips the output once. A full period needs it to flip back: two trips.
- [x] 50 MHz, because one period is two trips round the loop, one rise and one fall: 2 × 5 × 2 ns = 20 ns.
- [ ] 500 MHz, because each gate flips every 2 ns, and so the output changes 500 million times per second. :: The output of one gate changes only when the change has come all the way round the loop.
- [ ] 250 MHz, because a period is one rise and one fall of the output, each taking a single 2 ns gate delay. :: A rise and a fall each take a whole trip round the loop (5 gates), not one gate.

> The output goes 0 → 1, and that change travels round 5 gates (10 ns) before it comes back inverted and flips the output to 0. Another 10 ns flips it back. T = 20 ns, so f = 1 / 20 ns = 50 MHz ([The ring oscillator](#/m1-time-2)).
```

## Recap

- A bit is a voltage. Gates combine bits, and `assign` lines are wires that all work at once.
- Binary columns are powers of two; one hex digit is four bits.
- Two's complement makes the top column negative. Carry out flags unsigned overflow; V flags signed overflow.
- Logic levels have a forbidden zone, and gates restore clean levels.
- CMOS: pMOS pull-up over nMOS pull-down, series and parallel swapped. One stage always inverts.
- Delays add along a path; power grows with VDD squared.
- Next: [Module 2 in brief](#/m9-rev-2).
