# Module 4 in brief: digital building blocks

The core ideas of Module 4 in a few minutes: adders, the ALU and its flags, shifters and multipliers, fixed and floating point, counters, and memories. Each step links to the full lessons.

## Step 1: Adders

- A **full adder** adds three bits (a, b, carry in): the sum is a 3-input XOR, the carry out is the majority ([Full adders and the ripple-carry adder](#/m4-add-1)).
- A **ripple-carry adder** chains N full adders, each carry out feeding the next carry in. Its delay is N × t_FA, because the carry has to ripple all the way up ([How long does an addition take?](#/m4-add-2)).
- Faster adders (carry-select, carry-lookahead) spend more gates to avoid waiting for the ripple.
- **Subtraction** uses the same adder: a − b = a + ~b + 1. XOR gates flip b when `sub` = 1, and `sub` also goes into the carry in ([One adder that also subtracts](#/m4-add-3)).

```quiz
In the add/subtract circuit, where does the "+ 1" of a + ~b + 1 come from?

- [x] The `sub` signal is wired into the carry-in of column 0, so the adder adds 1 for free.
- [ ] A second adder after the first one adds 1 to the result whenever the circuit is subtracting. :: That would double the delay and the area. The + 1 costs nothing because of a free input.
- [ ] The XOR gates add 1 when they flip b, because XOR with 1 is the same as adding 1 to a bit. :: XOR with 1 only flips each bit. Flipping all bits gives ~b, which is −b − 1, not −b.
- [ ] Nothing adds 1: two's complement subtraction only needs ~b, and the + 1 is only used for unsigned. :: Without the + 1 the answer is a − b − 1, for signed and unsigned alike.

> Column 0's carry-in is otherwise unused (0) when adding. Setting it to 1 adds exactly 1 to the sum, so one control wire drives both the XORs and the carry-in ([One adder that also subtracts](#/m4-add-3)).
```

## Step 2: The ALU and its flags

- An **ALU** computes every operation at once and a mux picks one by ALUControl: add, subtract, AND, OR, and SLT ([The ALU: one box, four operations](#/m4-alu-2)).
- Flags: **N** = top bit of the result, **Z** = result is all zeros, **C** = carry out (add/subtract only), **V** = signed overflow ([The flags N, Z, C and V](#/m4-alu-3)).
- After A − B: **C = 1 means no borrow** (A ≥ B unsigned). **Signed A < B is N XOR V**, not N, because overflow flips the sign ([Comparing with flags, and SLT](#/m4-alu-4)).
- **SLT** puts the answer to "A < B?" in the result as 1 or 0, because programs can't read the flags directly.

```quiz
A 4-bit ALU computes 3 − 5 (`0011` − `0101`). What are the flags?

- [ ] N = 1, Z = 0, C = 1, V = 0. :: C = 1 would mean "no borrow", that is 3 ≥ 5 unsigned. Here 3 < 5, so there is a borrow and C = 0.
- [ ] N = 1, Z = 0, C = 0, V = 1. :: V is signed overflow. 3 − 5 = −2 fits in 4 bits (−8 to 7), so V = 0.
- [x] N = 1, Z = 0, C = 0, V = 0.
- [ ] N = 0, Z = 0, C = 1, V = 0. :: The result is 1110, which is −2: its top bit is 1, so N = 1.

> 0011 + 1010 + 1 = 1110 (−2) with no carry out. N = 1 (negative), Z = 0, C = 0 (a borrow: 3 < 5 unsigned), V = 0 (no overflow). Both less-than tests agree: unsigned `~C` = 1 and signed `N ^ V` = 1 ([Comparing with flags, and SLT](#/m4-alu-4)).
```

## Step 3: Shifters and multipliers

- **Logical** shifts fill with 0s. An **arithmetic** right shift fills with copies of the sign bit, so it divides a signed number by 2^n (rounding down). In SystemVerilog `>>>` does that only on a `$signed` value ([Shifts and rotates](#/m4-shift-1)).
- A shift by a constant is just wires. A variable shifter is built in stages: stage k shifts by 2^k if `shamt[k]` is 1, so log2(N) layers of muxes ([Building a shifter from muxes](#/m4-shift-2)).
- Multiplication is shift and add: one row per bit of B, each row an AND of A with that bit. N × N bits gives a 2N-bit product ([Multiplication: shift and add](#/m4-shift-3)).

```quiz
`a` is a plain `logic [7:0]` holding `1111 0000` (−16 if read as signed). What does `a >>> 2` give in SystemVerilog?

- [ ] `1111 1100` (−4), because `>>>` is the arithmetic shift and always copies the sign bit into the gap. :: `>>>` copies the sign bit only when the value is *signed*. A plain `logic` is unsigned.
- [ ] `1100 0011`, because `>>>` is a rotate, and the two bits that fall off the right come back on the left. :: SystemVerilog has no rotate operator. A rotate is written with a concatenation.
- [ ] `1100 0000`, because `>>>` shifts the bits two places to the left and fills the gap on the right with 0s. :: `>>>` shifts right. Left shifts are `<<` and `<<<`, which both fill with 0s.
- [x] `0011 1100` (60), because `a` is unsigned, so `>>>` acts like a logical shift and fills with 0s.

> Write `$signed(a) >>> 2` to get `1111 1100` (−4). With a plain `logic`, `>>>` quietly fills with 0s and there is no warning ([Shifts and rotates](#/m4-shift-1)).
```

## Step 4: Fixed and floating point

- **Fixed point:** the binary point is agreed on, not stored. U4.4 has 4 whole bits and 4 fraction bits; the bus holds a count of sixteenths. Adding is a plain integer add ([Fixed-point numbers](#/m4-num-1), [Fixed-point arithmetic and saturation](#/m4-num-2)).
- **Saturating** arithmetic gives the largest value instead of wrapping when a sum doesn't fit.
- **Floating point** is binary scientific notation, ±1.fraction × 2^E. A 32-bit float has 1 sign bit, 8 exponent bits stored as E + 127, and 23 fraction bits. The leading 1 is not stored ([Floating point](#/m4-num-3)).
- Special codes: exponent all 0s with fraction 0 is zero; all 1s is infinity or NaN ([Zero, infinity, NaN](#/m4-num-4)). Adding floats lines up the exponents first ([Adding two floating-point numbers](#/m4-num-5)).

```quiz
In 32-bit floating point, a program computes 2^25 + 1. What does it get?

- [ ] 2^25 + 1 exactly, because a float uses 32 bits and both numbers fit easily in 32 bits as integers. :: A float doesn't spend all 32 bits on the digits: only 24 significant bits (the hidden 1 and 23 fraction bits).
- [x] 2^25: to line up the exponents, the 1 is shifted 25 places right, past the 24 bits a float keeps.
- [ ] Infinity, because 2^25 + 1 needs 26 bits, and a sum that needs more bits than the fraction overflows. :: Infinity comes only when the *exponent* overflows (beyond about 2^127). 2^25 is far from that.
- [ ] NaN, because the two numbers have very different exponents, and floats can't add numbers like that. :: NaN is for questions with no answer, like ∞ − ∞. Different exponents are normal; the small one just loses bits.

> Floats keep 24 significant bits. Lining 1 up with 2^25 moves it 25 places right, so it falls off the end and the sum rounds back to 2^25. Exponent bits buy range; fraction bits buy precision ([Adding two floating-point numbers](#/m4-num-5)).
```

## Step 5: Counters and shift registers at work

- A counter can load a value: `if (reset) ... else if (load) q <= d; else q <= q + 1;`. Use `else if`, or a later line can undo the reset ([Counters and shift registers with a load](#/m4-seq-1)).
- A shift register with a parallel load sends data one bit at a time; with a parallel output it receives.
- Bit k of a counter toggles every 2^k cycles, so the top bit of a 24-bit counter on 50 MHz is about 3 Hz ([Counters as clock dividers](#/m4-seq-2)).
- To make logic act slowly, keep one clock and use a one-cycle `tick` from a counter as an enable. Never use a counter bit as another register's clock.

```quiz
A design needs a register to update 10 times per second on a 50 MHz board. Why use a `tick` enable instead of clocking the register from a slow counter bit?

- [ ] A counter bit can't be made slow enough: even the top bit of a 32-bit counter toggles millions of times a second. :: The top bit of a 32-bit counter on 50 MHz toggles about every 43 s. Slow enough is easy; safe is the problem.
- [ ] The `tick` enable uses less hardware, because a clock divider needs an extra counter that a tick doesn't. :: A tick also needs a counter. The difference is what the slow signal is used for, not the cost.
- [x] A counter bit lags the real clock, so registers on it fall out of step. An enable keeps one clock.
- [ ] Quartus refuses to compile any design that uses more than one clock, so the second clock has to become a tick. :: Quartus allows several clocks. The trouble is the timing between them, which the tools can't check simply.

> A counter bit changes a clock-to-Q delay after the real edge, so registers clocked by it are out of step with everything else, and data passing between them breaks the setup and hold rules. A one-cycle `tick` used as `if (tick)` keeps a single clock ([Counters as clock dividers](#/m4-seq-2)).
```

## Step 6: Memories

- A memory array has 2^N rows (words) of M bits. A decoder turns on one wordline; that row's cells drive the bitlines. SRAM keeps a bit in a loop of inverters; DRAM in a leaky capacitor ([Memory arrays](#/m4-mem-1)).
- In SystemVerilog a RAM reads with `assign rd = RAM[a];` and writes at the edge when `we` = 1 ([RAM and ROM in SystemVerilog](#/m4-mem-2)).
- A **register file** has two read ports and one write port, so a CPU can read both operands and write a result in one cycle. Register 0 always reads 0 ([Register files](#/m4-mem-3)).
- A memory used as a **lookup table** computes any function: the inputs are the address, the outputs are the stored word. An FPGA's logic element is a 4-input lookup table plus a flip-flop ([Logic from a lookup table](#/m4-mem-4), [Logic arrays: PLAs and FPGAs](#/m4-mem-5)).

```quiz
In one clock cycle, a register file both reads register 5 and writes a new value into register 5. What does the read show during that cycle?

- [ ] The new value, because the write port and the read port are the same wire, so the read sees it at once. :: The ports are separate. The write only happens at the edge at the end of the cycle.
- [ ] `x`, because reading and writing one register in the same cycle is a conflict that the hardware forbids. :: It is allowed and common. The read is plain wiring that shows whatever is stored right now.
- [ ] Zero, because a register being written is cleared during the cycle so the new value can be loaded in. :: Nothing clears it. The register keeps its value until the edge.
- [x] The old value until the rising edge, and the new value after it, because the write happens only at the edge.

> Reads are combinational: they show what the flip-flops hold. The write lands at the rising edge. So within the cycle the read sees the old value. Module 7's pipeline cares about exactly this ([Register files](#/m4-mem-3)).
```

## Recap

- A ripple-carry adder is N full adders; its delay grows with N. Subtraction is a + ~b + 1 with the + 1 on carry-in.
- After A − B: C = 1 means no borrow; signed less-than is N XOR V. SLT puts the answer in a register.
- Arithmetic right shift copies the sign bit; a shifter is log2(N) stages; a product needs 2N bits.
- Fixed point is an integer with an agreed point; a float is sign, exponent + 127, and 23 fraction bits with a hidden 1.
- One clock everywhere: slow things down with a `tick` enable.
- A register file has two read ports and one write port; a memory can be a lookup table.
- Next: [Module 5 in brief](#/m8-rev-5).
