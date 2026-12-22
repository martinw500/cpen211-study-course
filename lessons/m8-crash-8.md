# Crash 8: What the other crash lessons skipped, from zero

This lesson covers the topics the earlier crash lessons only mentioned or left out: fixed-point numbers and saturating math, product of sums and prime implicants, the asynchronous reset, transmission gates and power, how branch predictors guess, and privilege levels. Each step teaches one topic from zero, with pictures, and then tests it.

## Step 1: Fixed-point numbers

**What it's for.** So far every bus held a whole number. But sensors, audio and pixels need fractions, like 6.75. A bus is still just wires, each near 0 V or near 3.3 V, and there is no wire for a "point". The trick is that everyone agrees where the point would go. That is **fixed point**: the **binary point** (the binary version of the decimal point) sits at an agreed place, and it is not stored anywhere.

**Columns after the point keep halving.** Put the point after the fourth bit. To the left the columns weigh 8, 4, 2, 1 as usual. To the right they weigh 1/2, 1/4, 1/8, 1/16. Click the fields to see each bit of 6.75:

```figure
fields
6.75 with the point after the fourth bit. Each field is one column.
7:7 8, 6:6 4, 5:5 2, 4:4 1, 3:3 1/2, 2:2 1/4, 1:1 1/8, 0:0 1/16
value 0x6C
```

The bits are `0110.1100`: 4 + 2 + 0.5 + 0.25 = 6.75.

**A faster way to read it.** As a whole number, `01101100` is 108. With 4 bits after the point, the smallest step is 1/16, so the value is 108 sixteenths: 108 / 16 = 6.75. The hardware only ever sees the integer 108. Only the designer knows to divide by 16.

**The names.** The course writes **Ua.b** for an **u**nsigned number with `a` bits before the point and `b` bits after. So the number above is U4.4: 8 bits in total.

```quiz
A U4.4 bus holds `0011 0110`. What value is it? Type a decimal number.

= 3.375
hint: The top four bits `0011` are the whole part. The bottom four `0110` are worth 1/2, 1/4, 1/8 and 1/16.
hint: Or read the whole bus as an integer and divide by 16.

> The whole part `0011` is 3. After the point, `0110` is 1/4 + 1/8 = 0.375. Total 3.375. As an integer the bus is 54, and 54 / 16 = 3.375.
```

**Signed fixed point: Qa.b.** For negative fractions the course writes **Qa.b**: a two's complement number with `a` bits before the point (the sign bit is one of them) and `b` after. Two's complement works as before: the top column is negative. In Q4.4 the top column weighs −8:

```figure
fields
−6.75 in Q4.4. The top column weighs −8.
7:7 −8, 6:6 4, 5:5 2, 4:4 1, 3:3 1/2, 2:2 1/4, 1:1 1/8, 0:0 1/16
value 0x94
```

Read it like the lecture does: the 1 in the top column means "start at −8", then add every other 1. So `1001.0100` is −8 + 1 + 0.25 = −6.75.

```quiz
**From DDCA Exercise 5.39 (b):** "Convert the following Q4.4 (two's complement binary fixed-point numbers) to base 10. The implied binary point is explicitly shown to aid in your interpretation." (b) 1111.1111. Type a decimal number.

= -0.0625
hint: Start at −8 for the top 1, then add every other 1: 4, 2, 1, 1/2, 1/4, 1/8, 1/16.
hint: Or: the bus as an 8-bit two's complement integer is −1. Divide by 16.

> −8 + 4 + 2 + 1 + 0.5 + 0.25 + 0.125 + 0.0625 = −0.0625. Faster: `11111111` is −1 as an 8-bit integer, and −1 / 16 = −0.0625. The same exercise's (a) `0101.1000` is 5.5 and (c) `1000.0000` is −8.
```

**Negating: add the 1 at the lowest bit.** To negate, invert every bit and add 1, as with whole numbers. The 1 goes in at the **LSB** (least significant bit, the rightmost one), which here is worth 1/16, not at the point:

| | bits | value |
|---|---|---|
| 6.75 | 0110.1100 | 6.75 |
| invert | 1001.0011 | |
| add 1 at the LSB | 1001.0100 | −8 + 1 + 0.25 = −6.75 |

Why the LSB? The bus is really an integer counting sixteenths. Negating that integer is plain invert-and-add-1.

```quiz
A student negates 6.75 (`0110.1100`) by inverting and then adding 1 at the binary point (`+ 0001.0000`). What do they get?

- [ ] −6.75: adding 1 anywhere after inverting always gives the negative. :: Where the 1 goes matters. Adding 1 at the point adds 16 sixteenths, not 1.
- [x] `1010.0011` = −5.8125: the 1 landed in the ones column.
- [ ] `1001.0011` = −6.8125: the 1 is ignored because it falls on the point. :: The point is not a wire, and nothing is ignored. Adding `0001.0000` changes the ones column.
- [ ] `0110.1100` = 6.75 again: invert and add undo each other in fixed point. :: Inverting and adding 1 at the LSB negates. Here the 1 went to the wrong column.

> `1001.0011 + 0001.0000 = 1010.0011` = −8 + 2 + 0.125 + 0.0625 = −5.8125. The correct `+ 0000.0001` gives `1001.0100` = −6.75.
```

**The range of a format.** U4.4 goes from 0 up to all 1s: 16 − 1/16 = 15.9375. Q4.4 goes from −8 (`1000.0000`) up to `0111.1111` = 8 − 1/16 = 7.9375. In general, Qa.b reaches from −2^(a−1) up to 2^(a−1) − 2^−b.

```quiz
**From DDCA Exercise 5.32 (c):** "What is the range of numbers that can be represented by the following number systems? ... (c) Q12.12 format (24-bit two's complement fixed-point numbers with 12 integer bits and 12 fraction bits)"

- [x] From −2048 up to 2048 − 2^−12, which is about 2047.99976.
- [ ] From 0 up to 4096 − 2^−12, which is about 4095.99976. :: That is U12.12. In Q12.12 the top of the 12 integer bits is the sign.
- [ ] From −4096 up to 4096 − 2^−12, which is about 4095.99976. :: The sign bit is one of the 12 integer bits, so the top column weighs −2^11 = −2048.
- [ ] From −2048 up to 2048, with 2048 itself the largest. :: The largest is all 1s except the sign: one step (2^−12) below 2048.

> −2^(12−1) = −2048, and the largest is 2^11 − 2^−12 = 2047.999755859375.
```

**When the sum doesn't fit, it wraps.** 12 + 7.5 in U4.4: the true answer, 19.5, is above 15.9375. The adder makes a 9th bit (a carry out), but the bus has only 8 wires, so that bit is lost:

| | bits | value |
|---|---|---|
| 12 | 1100.0000 | 12 |
| 7.5 | 0111.1000 | 7.5 |
| true sum, 9 bits | 1 0011.1000 | 19.5 |
| what the 8 wires hold | 0011.1000 | 3.5 |

That is a disaster in real use. In audio, a loud sample made louder jumps to a tiny one, and you hear a click. In a picture, a bright pixel made brighter turns dark.

**Saturating arithmetic** fixes it: when the true answer is too big, give the **largest** value the format has instead. 12 + 7.5 gives 15.9375. That is still wrong, but it is the least wrong answer: the sound clips instead of clicking, and the pixel stays white. In hardware it is one more mux after the adder: keep the carry with `{c, s} = a + b` (from Crash 1½), and when c = 1, output all 1s.

```figure
circuit
A saturating adder: the carry picks between the sum and the largest value
in c=1
y = MUX2 "s (the 8-bit sum)" "8'hFF = 15.9375" c {saturate?}
label c "carry out"
out y@y
```

```code
title: A saturating U4.4 adder
lang: sv
hint: Press Check. The starter wraps around: 12 + 7.5 gives 3.5.
hint: Keep the carry out with `{c, s} = a + b;`. When `c` is 1, the output is the largest U4.4 value.
hint: `assign {c, s} = a + b;` and `assign y = c ? 8'hFF : s;`
Write `sat_add_u44`: `y` = a + b in U4.4, but 15.9375 (`8'hFF`) whenever the true sum is 16 or more.

~~~starter
module sat_add_u44(input logic [7:0] a, b, output logic [7:0] y);
  assign y = a + b;
endmodule
~~~
~~~check
logic [7:0] a, b, y;
sat_add_u44 dut(.a(a), .b(b), .y(y));
initial begin
  a = 8'b1100_0000; b = 8'b0111_1000; #1 `CHECK("a=12 b=7.5 -> 15.9375", y, 8'b1111_1111)
  a = 8'b0011_1000; b = 8'b0010_0100; #1 `CHECK("a=3.5 b=2.25 -> 5.75", y, 8'b0101_1100)
  a = 8'b1000_0000; b = 8'b0000_1000; #1 `CHECK("a=8 b=0.5 -> 8.5 (top bit 1, no overflow)", y, 8'b1000_1000)
  a = 8'b1111_1111; b = 8'b0000_0001; #1 `CHECK("a=15.9375 b=0.0625 -> 15.9375", y, 8'b1111_1111)
  a = 8'b1000_0000; b = 8'b1000_0000; #1 `CHECK("a=8 b=8 -> 15.9375", y, 8'b1111_1111)
  $finish;
end
~~~
~~~solution
module sat_add_u44(input logic [7:0] a, b, output logic [7:0] y);
  logic c;
  logic [7:0] s;
  assign {c, s} = a + b;
  assign y = c ? 8'hFF : s;
endmodule
~~~
```

```quiz
In Q4.4, 4.5 + 4.5 should be 9, which is above 7.9375. The plain 8-bit adder gives `1001.0000`. What value is that, and what should a saturating adder give instead?

- [ ] 9, which is right: the adder had room, because there was no carry out of the top bit. :: Q4.4 can't hold 9 at all. In a signed format the top bit is the sign, so `1001.0000` is negative.
- [ ] −1, and the saturating adder should give −8, the most negative Q4.4 value. :: `1001.0000` is −8 + 1 = −7. And a too-big positive sum should clip to the largest positive value.
- [x] −7, and the saturating adder should give 7.9375, the largest positive Q4.4 value.
- [ ] 1, because the top bit is a sign and only the lower bits `001.0000` hold the value. :: Two's complement doesn't work like a sign and a size. The top column weighs −8.

> `1001.0000` = −8 + 1 = −7: two positives gave a negative, which is signed overflow. A saturating signed adder spots that (same input signs, different output sign) and gives the largest positive value, `0111.1111` = 7.9375.
```

## Step 2: Product of sums, and prime implicants

**Two ways to write the same function.** Crash 2 built equations by covering the **1s**: one AND term per group of 1s, then OR the terms together. That form is a **sum of products** (SOP): "sum" means OR and "product" means AND. Some functions are almost all 1s with only a few 0s. Then it is shorter to describe the **0s** instead: "Y is 1 except when…". That gives a **product of sums** (POS): an AND of OR terms.

**One OR term per 0.** A **maxterm** is an OR of every input, built to be 0 on exactly one row. An OR is 0 only when every one of its inputs is 0. So for the row A = 0, B = 1, write A plainly (it is 0 there) and B primed (B' is 0 there): (A + B'). That OR is 0 on that row and 1 on every other row. AND one maxterm per 0-row, and the result is 0 exactly on those rows.

**On a K-map, circle the 0s.** The same rules as for 1s: rectangles of 1, 2 or 4 squares, and the map wraps. In each circle, an input that stays 0 appears plain, an input that stays 1 appears primed, and an input that changes drops out. Here Y is 0 only at ABC = 010 and 110:

```figure
kmap zeros
Circle the 0s. Press Next.
cols AB
rows C
1 0 0 1
1 1 1 1
circle 0 1-2 | B' + C | Across the circle A changes, so it drops out. B stays 1, so it appears primed (B'). C stays 0, so it appears plain (C).
```

So Y = (B' + C). Check one row: ABC = 110 gives B' + C = 0 + 0 = 0. Right.

```quiz
Which product of sums matches this map?

~~~figure
kmap
-
cols AB
rows C
0 1 1 1
0 1 1 1
~~~

- [ ] (A' + B') : the 0s sit where A = 0 and B = 0, and those inputs appear primed. :: In a POS circle an input that stays 0 appears plain, not primed. (A' + B') is 0 when A = 1 and B = 1.
- [x] (A + B) : the 0s sit where A = 0 and B = 0, and those inputs appear plain.
- [ ] (A + B + C) : every input must appear once in each term of a product of sums. :: Only maxterms (one per row) use every input. A circle of two 0s drops C, which changes inside it.
- [ ] A'B' : the 0s sit where A = 0 and B = 0, so AND those two primed letters. :: A'B' is 1 exactly where the 0s are: it describes the 0s, the opposite of Y. Y itself is (A + B).

> The two 0s are the column AB = 00, for both values of C. C drops out. A and B stay 0, so they appear plain: Y = (A + B). This is just an OR gate: 0 only when both are 0.
```

**Prime implicants: make every circle as big as it can be.** An **implicant** is one product term of an SOP, which on a K-map is any legal circle of 1s. A **prime implicant** is a circle that can't grow any bigger (to 2, 4 or 8 squares) without covering a 0. A minimal SOP uses only prime implicants, because a bigger circle means fewer letters in its term. Step through this map: the first circle is legal but not prime, and the next two are the primes.

```figure
kmap
Small circle first, then the two prime implicants. Press Next.
cols AB
rows C
0 1 1 0
0 1 1 1
circle 1 1 | A'BC | An implicant, but not prime: it can grow into the whole 2 × 2 block of 1s beside it.
circle 0-1 1-2 | B | The biggest circle here: four squares, where only B stays the same (B = 1). This is a prime implicant.
circle 1 2-3 | AC | The 1 at ABC = 101 needs its own circle. It can grow only to two squares (A = 1, C = 1), so AC is prime too.
```

The minimal SOP uses the two primes: Y = B + AC. The small circle A'BC is already inside B, so it adds nothing.

```quiz
On the map above, a student writes Y = B + A'BC + AC. Is that equal to the minimal SOP, and is it minimal?

- [ ] Not equal: A'BC adds the 1 at ABC = 011, which B + AC leaves uncovered. :: B covers every square with B = 1, and 011 has B = 1. Nothing is left uncovered.
- [ ] Equal and minimal: every term is an implicant, and each one covers at least one 1 on the map. :: Covering a 1 isn't enough. A'BC covers only 1s that B already covers, so it can go.
- [x] Equal but not minimal: A'BC isn't prime, and every 1 it covers is already inside B.
- [ ] Not equal: an SOP can't have two terms that cover the same square of the map. :: Circles may overlap. Overlapping never changes the value, since 1 OR 1 is still 1.

> Y is the same function either way, but A'BC is a wasted AND gate. A minimal SOP uses only prime implicants, and only as many as it needs to cover every 1.
```

## Step 3: The asynchronous reset

**What it's for.** A **reset** puts a register back to a known starting value, like 0, when the board powers up or when you press a reset key. Crash 3 used a **synchronous** reset: the register checks `reset` only at a rising clock edge.

```systemverilog
always_ff @(posedge clk)
  if (reset) q <= 4'b0;
  else       q <= d;
```

**The other kind.** An **asynchronous reset** doesn't wait for the clock: the moment `reset` rises, the register clears. In SystemVerilog, you add `posedge reset` to the list after `@`, so the block also wakes when `reset` rises, edge or no edge:

```systemverilog
always_ff @(posedge clk, posedge reset)    // AVOID USING!!!  (Lecture 7 slides)
  if (reset) q <= 4'b0;
  else       q <= d;
```

Here are both registers, with d = 9 the whole time. `reset` rises at t = 8, between two clock edges:

```figure
wave
reset is 1 from t = 8 to t = 17. A is one register, B is the other.
axis 0 5
clk: 0*5 1*5 0*5 1*5 0*5 1*5
reset: 0*8 1*9 0*13
q (A): [x]5 [9]3 [0]17 [9]5
q (B): [x]5 [9]10 [0]10 [9]5
```

Register A drops to 0 at t = 8, the moment reset rises: that is the asynchronous one. Register B waits for the next rising edge, t = 15: that is the synchronous one.

**Why the course avoids it.** In Lecture 7 a student asked exactly that. The answer: "you can't control when the asynchronous reset happens. It may cause the flip-flop to change outside of the normal rising clock edge", which can make other logic change too close to the next real edge and break its setup time. A synchronous reset changes things only at edges, like everything else, so the timing rules from Crash 3 still hold.

```quiz
Which line makes a register's reset asynchronous?

- [ ] `always_ff @(posedge clk) if (reset) q <= 0; else q <= d;` :: Only `clk` wakes this block, so `reset` is checked only at rising clock edges. That is synchronous.
- [ ] `always_comb if (reset) q = 0; else q = d;` :: `always_comb` is not a register at all. It is logic that follows its inputs: no clock, nothing remembered.
- [x] `always_ff @(posedge clk, posedge reset) if (reset) q <= 0; else q <= d;`
- [ ] `always_ff @(negedge clk) if (reset) q <= 0; else q <= d;` :: This waits for the falling edge of the clock instead. It is still synchronous, just on the other edge.

> `posedge reset` in the list wakes the block when `reset` rises, wherever the clock is. That's what makes it asynchronous.
```

## Step 4: Transmission gates, and where the power goes

**A switch that passes both values.** Crash 1 showed that a transistor is a switch, but not a perfect one. An **nMOS** passes a good 0 but only a weak 1 (it stops pulling up at about 2.6 V). A **pMOS** passes a good 1 but only a weak 0 (it stops pulling down at about 0.7 V). Put one of each side by side between the same two wires, and every value has one transistor that passes it well. That pair is a **transmission gate**. Its control is two wires: **EN** (enable) on the nMOS, and **EN_b** (the NOT of EN) on the pMOS. Click A and EN:

```figure
tgate
A transmission gate: an nMOS and a pMOS side by side
```

- **EN = 1, EN_b = 0:** both transistors are on, and B follows A. Passing a 1, the nMOS gives up at 2.6 V but the pMOS pulls B all the way to 3.3 V. Passing a 0, the nMOS pulls B all the way to 0 V.
- **EN = 0, EN_b = 1:** both are off. B isn't driven at all: it **floats**, written z.

**Two of them make a mux.** Give one transmission gate s and the other s_b, and exactly one is on at a time. Its output is A when s = 0 and B when s = 1: a 2-input mux in just 4 transistors. Click s:

```figure
tmux
Two transmission gates make a chooser
```

```quiz
A transmission gate is ON and A = 3.3 V. Which transistor brings B the last part of the way, from 2.6 V up to 3.3 V?

- [ ] The nMOS, because EN = 1 keeps it on and it is the one that passes 1s well. :: An nMOS passes 0s well. Passing a 1, it stops conducting near 2.6 V.
- [x] The pMOS, because it passes a 1 all the way up to 3.3 V.
- [ ] Neither: B stops at 2.6 V, which still counts as a 1 for the next gate. :: That is why a single nMOS is a poor switch. The pMOS beside it is there to finish the job.
- [ ] Both equally, since in parallel they share the current all the way to 3.3 V. :: Near the top, only the pMOS still conducts. The nMOS has stopped by about 2.6 V.

> Each value has one transistor that passes it well: the pMOS for 1s, the nMOS for 0s. That's the whole reason for putting them side by side.
```

**Where the power goes.** **Power** is energy used per second, in watts (W). It has two parts.

**Dynamic power** is the cost of switching. Every wire has a little **capacitance** C: how much charge it holds per volt, like the size of a bucket. Each time a wire goes from 0 to 1, the supply fills the bucket, and that energy turns into heat. The course writes:

P_dynamic = ½ × a × C × VDD² × f

- **a**, the **activity factor**, is how many times the wire switches per clock cycle. A clock switches twice per cycle, so a = 2. Typical data is about 0.1 to 0.2.
- **C** is the capacitance in farads (n = 10⁻⁹).
- **VDD** is the supply voltage. It is **squared**, so lowering it saves the most.
- **f** is the clock frequency in hertz (G = 10⁹).

**Static power** is the cost of just being on. Transistors that are "off" still let a tiny current leak through. That current, I_DD, gives P_static = I_DD × VDD, even when nothing switches.

A worked example: a chip with a = 0.1, C = 20 nF, VDD = 1.2 V and f = 1 GHz uses ½ × 0.1 × 20×10⁻⁹ × 1.2² × 10⁹ = 1.44 W of dynamic power. If it leaks 20 mA, static power adds 0.020 × 1.2 = 0.024 W.

```figure
bars
That chip's power, in milliwatts
dynamic 0-1440; static 1440-1464
unit mW
```

```quiz
The same chip's VDD is lowered from 1.2 V to 0.6 V, with everything else unchanged. What is its dynamic power now, in watts? Type a number.

= 0.36
hint: VDD is squared in the formula. Halving it multiplies VDD² by 1/4.
hint: 1.44 W × 1/4 = ?

> ½ × 0.1 × 20×10⁻⁹ × 0.6² × 10⁹ = 0.36 W: a quarter of 1.44 W. That is why chips keep lowering VDD. (The catch: lower VDD makes transistors switch more slowly, so f usually has to drop too.)
```

```quiz
Why does a clock wire use more dynamic power than a data wire of the same capacitance?

- [ ] It carries a higher voltage than data wires, and VDD is squared in the formula. :: Every wire on the chip uses the same VDD. The difference is how often it switches.
- [x] Its activity factor is 2: it switches twice every cycle, and data only 0.1 to 0.2 times.
- [ ] Its leakage current is higher, because a clock wire is never allowed to turn off. :: Leakage is static power, and it doesn't depend on switching. The clock's extra cost is dynamic.
- [ ] It runs at a higher frequency f than the data, since the data changes only once per cycle. :: Both are measured at the same clock frequency f. How often each one switches is the activity factor a.

> a = 2 for a clock against about 0.1 for data: 20 times as many switches, so 20 times the dynamic power on the same capacitance.
```

## Step 5: How a branch predictor guesses

**Why guess at all.** Crash 7½ showed that the pipeline fetches two more instructions before a `beq` is decided in Execute, and every wrong guess costs 2 cycles of flushed work. Crash 7's pipeline always guessed "not taken". A **branch predictor** makes a better guess, using what this branch did before.

Take a loop that goes round 10 times, with its branch at the bottom: `blt t0, t1, loop` jumps back (taken) 9 times, then falls through (not taken) once at the end. The loop runs twice.

**Always guess not taken:** wrong on every one of the 9 jumps back, every time the loop runs: 9 wrong per run.

**1-bit predictor: do what it did last time.** Keep one bit per branch: was it taken last time? Guess the same again. In each run it is wrong twice: on the first pass (last time it fell through at the end) and on the last pass (it guesses "taken" again). 2 wrong per run.

**2-bit predictor: change your mind only after two surprises.** Keep a 2-bit counter per branch. Taken adds 1 and not taken subtracts 1, stopping at 00 and 11. States 10 and 11 guess taken, 00 and 01 guess not taken. Press "taken" and "not taken" to move through it:

```figure
states
The 2-bit predictor. Press taken or not taken and watch the guess.
00* : taken -> 01, not taken -> 00
01 : taken -> 10, not taken -> 00
10 : taken -> 11, not taken -> 01
11 : taken -> 11, not taken -> 10
note 00 | strongly not taken. It guesses **not taken**
note 01 | weakly not taken. It guesses **not taken**
note 10 | weakly taken. It guesses **taken**
note 11 | strongly taken. It guesses **taken**
```

On the loop: in the first run it starts at 00 and is wrong 3 times (twice while it warms up, and once at the end). The single fall-through at the end only moves it from 11 to 10, which still guesses taken. So the next run's first pass is guessed right, and from then on it's wrong only once per run, at the end.

| predictor | wrong guesses, run 1 | wrong guesses, run 2 | cycles lost in run 2 (2 each) |
|---|---|---|---|
| always not taken | 9 | 9 | 18 |
| 1-bit | 2 | 2 | 4 |
| 2-bit, starting at 00 | 3 | 1 | 2 |

```quiz
Why does the 2-bit predictor beat the 1-bit one on a loop that runs many times?

- [ ] It remembers the last two outcomes in order, so it knows exactly when the loop will end. :: It doesn't count passes, so it can't know when the loop ends. It is still wrong on the last pass, every run.
- [ ] It guesses "taken" for every backward branch, and loop branches always jump backward. :: That is a fixed rule using the jump's direction, a different kind of predictor. The 2-bit one learns from history.
- [ ] It uses two bits, so its guesses are correct twice as often as those of a 1-bit predictor. :: More bits don't double the accuracy. The win here is exactly one fewer wrong guess per run.
- [x] The single "not taken" at the loop's end only weakens it, so it still guesses taken on the next run's first pass.

> The 1-bit predictor flips after one surprise, so the loop's exit spoils the next run's first guess. The 2-bit one needs two surprises in a row to flip, and a loop's exit is only one.
```

**One more piece: where does it jump?** Guessing "taken" in Fetch isn't enough. Fetch also needs the target address right away, but the target is only worked out later, in Execute. So the predictor keeps a small table, the **branch target buffer** (BTB): for each recent branch, the address it sits at and the address it jumped to. Fetch looks up the PC in it, and if the guess is "taken", the next PC comes from the table.

```quiz
A 2-bit predictor sits at 11 (strongly taken). The branch then goes not taken, not taken, taken. What does the predictor guess before the third of these?

- [x] Not taken, because two "not taken" outcomes move it from 11 to 10 and then to 01.
- [ ] Taken, because it was strongly taken, and two surprises only take it to 10. :: Each "not taken" moves it one step: 11 to 10, then 10 to 01.
- [ ] Taken, because a 2-bit predictor always guesses whatever happened two branches ago. :: It doesn't store outcomes in order. It stores a count, moved up or down by each outcome.
- [ ] Not taken, because one "not taken" sends a 2-bit counter straight back to 00. :: That would be a 1-bit predictor's jump. A 2-bit counter moves one step at a time.

> 11 → 10 (still guesses taken) → 01 (now guesses not taken). The third branch is taken, so that guess is wrong, and the counter moves back up to 10.
```

## Step 6: Privilege levels: user mode and machine mode

**What it's for.** Think of a hotel. Guests can use their own room, but only staff with a master key can open the electrical room. If any guest could rewire the building, one careless guest could take down everyone. A computer does the same. Ordinary programs run with few rights, and only the operating system (or the handler code) may touch the devices and the CPU's control registers.

The CPU keeps a **privilege level**, set in hardware:

- **User mode** is for ordinary programs, like a program you run under Linux on the course's cpen211-ssh server. A user program can't touch device addresses or control registers. If it tries, the CPU stops it with a trap.
- **Machine mode** is the most powerful level. Exception handlers run in it, and so does all **bare-metal** code on the board (code with no operating system under it). That's why a board program can store straight to the LEDs and the JTAG UART (the device that sends characters to your laptop).

**How a user program gets something done: `ecall`.** A user program can't print by storing to a device, so it rings the doorbell: `ecall` is a trap on purpose. The CPU, in one step:

1. saves the `ecall`'s own address in **`mepc`**,
2. writes the reason in **`mcause`** (8 means "`ecall` from user mode", 11 means "`ecall` from machine mode"),
3. switches to machine mode, and jumps to the handler's address, held in **`mtvec`**.

The handler (on the server, that's Linux) does the work, like printing, adds 4 to `mepc` so it returns *after* the `ecall`, and runs **`mret`**: the PC gets `mepc`, and the CPU drops back to the level it came from.

```figure
states
Two privilege levels. Press the buttons to move between them.
User* : ecall or bad access or interrupt -> Machine
Machine : mret -> User
note User | Your program. It can't touch devices or control registers. mcause will say 8 if it runs ecall
note Machine | The handler (the operating system). It can touch everything. It ends with mret, which returns to mepc
```

```quiz
A handler for `ecall` does the work and then runs `mret`, but forgets to add 4 to `mepc`. What happens?

- [ ] The program carries on normally, because `mret` always adds 4 to `mepc` by itself. :: `mret` only copies `mepc` into the PC. Adding 4 is the handler's job.
- [ ] The CPU stays in machine mode, so the program now runs with every right it shouldn't have. :: `mret` still drops back to the old level. The problem is where the PC lands, not which mode it's in.
- [ ] The program stops with an error, since `mepc` points at an instruction that has already finished. :: Nothing checks that. The CPU simply runs whatever is at that address again.
- [x] The PC returns to the `ecall` itself, so it traps again and repeats that `ecall` forever.

> For a trap, `mepc` holds the address of the instruction that caused it: the `ecall`. Returning there runs it again, which traps again, and so on. Interrupts are different: the instruction finished, so `mepc` already points at the next one and nothing is added.
```

```quiz
A program running under Linux on the course server prints by calling `ecall`. A program running on the board with no operating system prints by storing straight to the JTAG UART at 0xFF201000. Why the difference?

- [x] The Linux program runs in user mode, which can't touch devices. The board program runs in machine mode, which can.
- [ ] `ecall` is faster than a store, and the server has many users, so Linux makes everyone use the faster way. :: Speed isn't the reason. A trap into the handler is slower than one store. It's about who is allowed to touch the device.
- [ ] The server has no JTAG UART, and `ecall` is the only instruction that can reach its screen at all. :: The rule would apply to any device. User programs aren't allowed to touch devices directly.
- [ ] The board has no operating system, so its `ecall` doesn't exist, and stores are the only way left. :: `ecall` exists on the board too: it traps into your own handler, with `mcause` = 11.

> Privilege decides it. Under Linux the program is in user mode, so it asks with `ecall` (mcause 8) and Linux prints for it. On the board nothing sits above the program: it is in machine mode and may store to device addresses directly.
```

## Recap

- **Fixed point:** Ua.b and Qa.b, value = the integer ÷ 2^b. Q's top column is negative. Negate by inverting and adding 1 at the LSB. Saturating math gives the largest value instead of wrapping.
- **Product of sums:** circle the 0s. Inputs that stay 0 appear plain, inputs that stay 1 appear primed, and the circles' sums are ANDed. A **prime implicant** is a circle of 1s that can't grow, and a minimal SOP uses only primes.
- **Asynchronous reset:** `always_ff @(posedge clk, posedge reset)` clears the moment reset rises, between edges. The course uses synchronous resets.
- **Transmission gate:** an nMOS and a pMOS side by side, so both 0s and 1s pass well. Two of them make a mux. **Power:** dynamic P = ½ a C VDD² f, static P = I_DD × VDD.
- **Branch prediction:** a 1-bit predictor is wrong twice per loop run, a 2-bit counter once. The branch target buffer supplies the target address in Fetch.
- **Privilege:** user programs ask for services with `ecall` (a trap into machine mode). The handler adds 4 to `mepc` and returns with `mret`.
