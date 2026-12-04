# Crash 4: The parts of a computer from zero

```video
1I5ZMmrOfnA | How Computers Calculate - the ALU: Crash Course Computer Science #5 · CrashCourse · 11 min
nm_laES9rKk | Binary Arithmetic Shifts · MrBrownCS · 3 min
bbkcEiUjehk | How Floating-Point Numbers Are Represented · Spanning Tree · 10 min
H85sfjE2stU | DDCA Ch5 - Part 16: SystemVerilog Memories · Sarah Harris · 7 min
```

This lesson covers Module 4, assuming you know none of it: the circuits a processor is built from. That means adders, subtraction, the ALU and its flags, shifters and multipliers, fixed and floating point numbers, counters, and memories (RAM, ROM and register files).

## Step 1: Adders

Adding binary by hand, each column adds up to three bits: a, b, and the carry coming in from the right. It produces a sum bit and a carry out to the left.

**Full adder** (one column):

- sum = a XOR b XOR cin (1 when an odd number of the three are 1)
- cout = majority(a, b, cin) = ab + a·cin + b·cin (1 when two or more are 1)

Worked column: a = 1, b = 1, cin = 1 → three 1s → sum = 1, cout = 1 (1 + 1 + 1 = 3 = binary 11).

**Ripple-carry adder:** N full adders in a row, each cout wired to the next column's cin.

```text
 a3 b3     a2 b2     a1 b1     a0 b0
  [FA] ◄──── [FA] ◄──── [FA] ◄──── [FA] ◄── cin
   │ cout     │          │          │
   s3         s2         s1         s0
```

- It's slow for wide numbers: the top column can't finish until the carry has rippled through every column. Delay = N × t_FA. 32 bits × 300 ps = 9.6 ns.
- Faster designs (carry-lookahead, carry-select) spend more gates to avoid the wait.
- In SystemVerilog: `assign {cout, s} = a + b + cin;`.

**Subtraction:** a − b = a + (NOT b) + 1. Put an XOR on each b input (XOR with 1 flips a bit), and feed the same `sub` signal into cin for the +1. One adder now adds (sub = 0) or subtracts (sub = 1).

## Step 2: The ALU and its flags

The **ALU** (arithmetic logic unit) is the calculator of a processor. It computes all its operations at once (add, subtract, AND, OR, ...) and a mux picks one, chosen by the **ALUControl** signal.

Besides the result it outputs four **flags**, one bit each:

- **N** (negative): the result's top bit.
- **Z** (zero): 1 if the result is all zeros.
- **C** (carry): the adder's carry out. After a subtraction, **C = 1 means no borrow** (a ≥ b as unsigned numbers).
- **V** (overflow): signed overflow happened.

**Comparing with flags.** To compare a and b, compute a − b and look at the flags:

- a == b: Z = 1.
- a < b, unsigned: C = 0 (there was a borrow).
- a < b, signed: **N XOR V**. Not just N: if the subtraction overflowed, the sign bit came out flipped.

**SLT** ("set if less than") puts the answer to "a < b?" into the result as 1 or 0, because programs can read results but not flags.

Worked example in 4 bits: 3 − 5. 0011 + 1010 + 1 = 1110. Result −2: N = 1, Z = 0, no carry out so C = 0 (borrow, 3 < 5), V = 0 (−2 fits).

```quiz
A 4-bit ALU computes −8 − 1 (`1000` − `0001`). The result is `0111`. Is −8 < 1 according to the signed test N XOR V?

- [ ] No: N = 0 because the result is positive, and a positive difference means a ≥ b. :: The difference only looks positive because it overflowed: −9 doesn't fit in 4 bits. That's why the test includes V.
- [ ] No: Z = 0, so the two numbers differ, and since C = 1 the first number is the larger one. :: C answers the *unsigned* question (1000 = 8 ≥ 1). For signed numbers you need N and V.
- [x] Yes: N = 0 but V = 1 (−9 doesn't fit, so the sign flipped), and N XOR V = 1.
- [ ] Yes: N = 1, because −8 is negative, and a negative first number is always less than a positive one. :: N is the top bit of the *result* (0111), which is 0. The test needs V to correct it.

> −8 − 1 = −9, below −8, so it overflows and wraps to 0111 (+7). N = 0, V = 1. N XOR V = 1: yes, −8 < 1. Using N alone would get this wrong.
```

## Step 3: Shifters and multipliers

- **Logical shift left** (`<<`): bits move left, 0s come in on the right. Shifting left by n multiplies by 2^n (if it fits).
- **Logical shift right** (`>>`): 0s come in on the left. Divides an *unsigned* number by 2^n.
- **Arithmetic shift right** (`>>>` on a signed value): copies the sign bit into the gap, so it divides a *signed* number by 2^n (rounding down). `1100` (−4) >>> 1 = `1110` (−2).
- A shift by a fixed amount is just wiring. A shift by a variable amount uses layers of muxes: stage k shifts by 2^k or not, so log2(N) stages.
- **Multiplying** is shift-and-add, like long multiplication: for each 1 bit of b, add a copy of a shifted left by that bit's position. Multiplying two N-bit numbers gives up to a 2N-bit result. Each partial-product bit is an AND gate.

```quiz
Skill drill. In 8-bit two's complement, what is `1111 0000` arithmetic-shifted right by 2? Type the 8 bits.

= 11111100
hint: Arithmetic right shift copies the sign bit (here 1) into the new bits on the left.

> 1111 0000 is −16. Shift right 2 places and fill with the sign bit: 1111 1100 = −4. That's −16 ÷ 4.
```

## Step 4: Fixed point and floating point

**Fixed point:** we *agree* that the binary point sits at a certain place; the hardware just stores an integer. In U4.4 (unsigned, 4 integer bits, 4 fraction bits), `0110.1000` = 6.5. The fraction columns are worth 1/2, 1/4, 1/8, 1/16. Adding fixed-point numbers is plain integer addition.

**Floating point** is binary scientific notation: ± 1.fraction × 2^exponent. The 32-bit IEEE 754 format:

```text
 bit 31     bits 30–23         bits 22–0
 sign (1)   exponent (8)       fraction (23)
            stored as E + 127  the bits after "1."; the leading 1 is not stored
```

Worked example: encode −6.5.

1. 6.5 in binary = 110.1
2. Move the point after the first 1: 1.101 × 2^2
3. Sign = 1. Exponent field = 2 + 127 = 129 = `1000 0001`. Fraction = `101` then twenty 0s.
4. Bits: `1 10000001 10100000000000000000000` = **0xC0D00000**.

- Special codes: exponent all 0s with fraction 0 = zero. Exponent all 1s = infinity (fraction 0) or **NaN** ("not a number", fraction ≠ 0).
- A float keeps only 24 significant bits (the hidden 1 + 23), so adding a tiny number to a huge one can do nothing at all.
- To add floats: line up the exponents (shift the smaller number right), add, then normalize back to 1.xxx.

```quiz
Skill drill. A float has sign 0, exponent field `1000 0000` (128), and fraction `0100...0`. What number is it? Type it in decimal.

= 2.5
hint: Exponent = 128 − 127 = 1. The value is 1.fraction × 2^1, with the fraction bits after the point.

> Exponent 128 − 127 = 1. Mantissa = 1.01 (binary) = 1.25. Value = 1.25 × 2 = 2.5. Sign 0 means positive.
```

## Step 5: Counters

- A **counter** is a register plus an adder: `q <= q + 1;` every edge. It wraps to 0 after its maximum.
- With a **load**: `if (reset) q <= 0; else if (load) q <= d; else q <= q + 1;`.
- **Clock divider:** bit k of a counter flips every 2^k cycles. The top bit of a 24-bit counter on a 50 MHz clock flips about 3 times per second (50,000,000 / 2^24 ≈ 3 Hz). Good for blinking an LED you look at.
- But never use a counter bit as another register's clock. To make something happen slowly, keep one clock and generate a one-cycle `tick` pulse every M cycles, used as an enable: `if (tick) ...`.

## Step 6: Memories

A **memory array** is a grid of storage cells: 2^N rows (each row is one **word**) and M columns (bits per word).

- An **address** goes into a decoder, which turns on one row's **wordline**; that row's cells then drive the **bitlines**, which are the data output.
- **SRAM** stores each bit in a loop of two inverters (fast, ~6 transistors per bit). **DRAM** stores each bit as charge on a tiny capacitor (dense and cheap, but leaks, so it must be refreshed).
- **RAM** is read/write and loses data without power. **ROM** is read-only and keeps it.
- In SystemVerilog: `logic [7:0] mem [0:255];` is 256 words of 8 bits. Read: `assign rd = mem[a];`. Write at the clock edge: `always_ff @(posedge clk) if (we) mem[a] <= wd;`.

**Register file:** the small, fast memory inside a processor that holds its registers. It has **two read ports** and **one write port**, so in one cycle it can read two operands and write one result. Register 0 always reads 0. Reads happen at any time (combinational); the write happens at the clock edge. If one cycle reads and writes the same register, the read shows the old value until the edge.

**Lookup table (LUT):** any memory can compute any function: the inputs are the address and the stored word is the output. An FPGA (like the DE10-Lite's chip) is a big array of small LUTs (4 inputs → 16 stored bits) plus flip-flops, connected by programmable wiring. That's how your SystemVerilog becomes real hardware on the board.

```quiz
A memory has a 10-bit address and stores 32-bit words. How big is it?

- [ ] 10 × 32 = 320 bits, because each address bit selects one row of 32 bits in the array. :: Address bits aren't rows; they're a binary number. 10 bits can name 2^10 different rows.
- [ ] 2^32 words of 10 bits, because the data width sets how many words there are and the address sets their size. :: Backwards. The address width sets the number of words (2^10); the data width sets bits per word.
- [x] 2^10 = 1024 words × 32 bits = 32,768 bits (4 KiB).
- [ ] 1024 bits, because a 10-bit address can reach 1024 locations and each location holds a single bit. :: Each location holds a whole word: 32 bits here.

> Depth = 2^(address bits) = 1024 words. Width = 32 bits. Total = 32,768 bits = 4096 bytes.
```

## Recap

- Full adder: sum = XOR of three bits, cout = majority. Ripple-carry delay = N × t_FA. Subtract = add NOT b, with cin = 1.
- ALU flags N, Z, C, V. After a − b: C = 1 means no borrow; signed a < b is N XOR V. SLT writes the answer as 1 or 0.
- `<<` multiplies by 2^n; `>>>` on signed copies the sign bit. N×N multiply → 2N bits.
- Float: sign | exponent + 127 | 23 fraction bits, hidden leading 1. −6.5 = 0xC0D00000.
- Counters: slow things down with a `tick` enable, not a new clock.
- Memory: 2^(address bits) words. Register file: 2 read ports, 1 write port, x0 = 0, writes at the edge. FPGAs are LUTs + flip-flops.
- Next: [Crash 5: RISC-V assembly](#/m8-crash-5).
