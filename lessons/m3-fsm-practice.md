# Course practice: designing FSMs

Questions from the textbook and the lectures, plus a few new ones, on everything in this unit: diagrams, tables, state counts and encodings, K-maps for next-state bits, Moore and Mealy. The code checks run your machine from reset, one input per clock cycle. Moore outputs are read just after each edge; Mealy outputs are read in the middle of the cycle, before the edge.

## From the textbook: how many bits?

From DDCA Exercise 3.20: "You are designing an FSM to keep track of the mood of four students working in the digital design lab. Each student's mood is either HAPPY (the circuit works), SAD (the circuit blew up), BUSY (working on the circuit), CLUELESS (confused about the circuit), or ASLEEP (face down on the circuit board). How many states does the FSM have? What is the minimum number of bits necessary to represent these states?"

```quiz
Type the minimum number of bits for one FSM that tracks all four students.

= 10
hint: Each student has 5 moods, and the four students' moods are independent. How many combinations is that?
hint: 5 × 5 × 5 × 5 = 625 states. Find the smallest k with 2^k ≥ 625.

> 625 states, and 2^9 = 512 is too few while 2^10 = 1024 is enough: 10 bits. DDCA Exercise 3.21 asks how to factor it into simpler machines. The textbook's solution: one machine per student, each with 5 states and 3 bits, so 12 bits in all. Factoring costs 2 more flip-flops but each small machine is far easier to design.
```

## From the textbook: what does this circuit do?

Exercise 3.31 runs step 8 backwards: from a schematic to the table and diagram. From DDCA Exercise 3.31 (the textbook has a solution): "Analyze the FSM shown in Figure 3.72. Write the state transition and output tables and sketch the state transition diagram."

Figure 3.72, redrawn. The `s1` and `s0` wires on the left are the flip-flops' Q outputs, fed back. Both flip-flops share the clock.

```text
                 +------+  S0'  +-------+
   s0 ──[NOT]───>|  OR  |──────>| D   Q |──── s0
   s1 ──────────>|      |       +-------+
                 +------+
                 +------+  S1'  +-------+
   s1 ──[NOT]───>|  AND |──────>| D   Q |──── s1
   X  ──────────>|      |       +-------+
                 +------+
                 +------+
   s1 ──────────>|  OR  |──────────────────────> Q
   s0 ──────────>|      |
                 +------+
```

Reading the gates: `S0' = s1 + s0'`, `S1' = X·s1'`, `Q = s1 + s0`. (The textbook writes the next state as `S'`; this course writes `Y`.)

```quiz
Write the encoded state transition table. For rows `s1 s0` = 00, 01, 10, 11, type the next state `S1' S0'` for X = 0 and then X = 1 (8 groups of 2 bits).

= 01 11 00 10 01 01 01 01
= 0111001001010101
hint: Plug each row into the equations. Row 00 with X = 0: `S1' = 0·1 = 0`, `S0' = 0 + 1 = 1`.
hint: In rows 10 and 11, `s1 = 1`, so `S1' = 0` and `S0' = 1` whatever X is.

> 00 → 01 / 11, 01 → 00 / 10, 10 → 01 / 01, 11 → 01 / 01. The textbook's answer: "a divide-by-two counter ... when X = 0. When X = 1, the output, Q, is HIGH." With X = 0 the state goes 00, 01, 00, 01, so Q goes 0, 1, 0, 1. With X = 1 it never returns to 00, so Q stays 1.
```

From DDCA Exercise 3.32 (no solution in the textbook): "Repeat Exercise 3.31 for the FSM shown in Figure 3.73. Recall that the s and r register inputs indicate set and reset, respectively."

Figure 3.73, redrawn. Three flip-flops on one clock. `reset` goes to the **s** (set) pin of the first, so reset loads it with 1, and to the **r** (reset) pins of the other two, which load 0. This page treats them as synchronous, as the course does.

```text
              +------+ s0  +-----+     +------+ s1  +-----+     +-----+     +------+ s2
 A ──[NOT]───>| D  Q |────>| AND |────>| D  Q |────>| OR  |────>| AND |────>| D  Q |──+──> Q
              |  s   |  A─>|     |     |  r   |  +─>|     |  A─>|     |     |  r   |  |
              +------+     +-----+     +------+  |  +-----+     +-----+     +------+  |
                                                 +──────────────── s2 ─────────────────+
```

So `s0' = A'`, `s1' = s0·A`, `s2' = A·(s1 + s2)`, `Q = s2`, and reset gives 001.

```quiz
Which machine is this?

- [ ] A one-cycle pulse when `A` rises, because `s1` is 1 just after `A` goes from 0 to 1. :: `s1` does mean "A just rose", but `Q` is `s2`, which needs more than one 1.
- [x] The Moore "two 1s in a row" detector, with one-hot codes 001, 010 and 100.
- [ ] A 3-bit shift register that delays `A` by three cycles, then outputs it. :: The AND and OR gates change the bits on their way, so it is not a plain shift register.
- [ ] A counter of the 1s on `A`, which saturates when it reaches three. :: A 0 on `A` sends it straight back to 001, so it counts only 1s in a row, and only up to two.

> `s0 = 1` means "last A was 0" (or just reset). `s1 = 1` means "one 1 after a 0". `s2 = 1` means "at least two 1s in a row", and stays while A stays 1. Exactly one bit is 1 at a time: it is machine R from [What an FSM is](#/m3-fsm-1), one-hot encoded, with `z = s2`.
```

```code
title: From DDCA Exercise 3.32
lang: sv
hint: Keep the three bits in one 3-bit register `s`, with `s[0]`, `s[1]`, `s[2]` as in the figure. Reset loads 001.
hint: Next bits: `s[0]` gets `~a`, `s[1]` gets `s[0] & a`, `s[2]` gets `a & (s[1] | s[2])`.
hint: `else s <= {a & (s[1] | s[2]), s[0] & a, ~a};` and `assign q = s[2];`
Write the circuit of Figure 3.73 as `ex3_32`.

~~~starter
module ex3_32(input logic clk, reset, a, output logic q);
  logic [2:0] s;
  always_ff @(posedge clk)
    if (reset) s <= 3'b001;
    else       s <= {s[1], s[0], ~a};
  assign q = s[2];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, q;
logic [1:10] as = 10'b1110101100;
logic [1:10] qs = 10'b0110000100;
ex3_32 dut(.clk(clk), .reset(reset), .a(a), .q(q));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 1'b0)
  for (int i = 1; i <= 10; i++) begin
    a = as[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (a=%b): q", i, as[i]), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module ex3_32(input logic clk, reset, a, output logic q);
  logic [2:0] s;
  always_ff @(posedge clk)
    if (reset) s <= 3'b001;
    else       s <= {a & (s[1] | s[2]), s[0] & a, ~a};
  assign q = s[2];
endmodule
~~~
```

## From the textbook: an up/down Gray counter

From DDCA Exercise 3.28 (no solution in the textbook): "Extend your modulo 8 Gray code counter from Exercise 3.27 to be an UP/DOWN counter by adding an UP input. If UP = 1, the counter advances to the next number. If UP = 0, the counter retreats to the previous number."

The Gray order is 000, 001, 011, 010, 110, 111, 101, 100, then back to 000 ([State tables and state encoding](#/m3-fsm-2)).

```code
title: From DDCA Exercise 3.28
lang: sv
hint: Each row gets two next states: the code after it in the Gray list (UP = 1) and the code before it (UP = 0).
hint: For example `3'b000: if (up) Y = 3'b001; else Y = 3'b100;` (going down from 000 wraps to 100).
hint: Down: 001→000, 011→001, 010→011, 110→010, 111→110, 101→111, 100→101. Up is as in Exercise 3.27.
Write `gray_ud`: after reset `q` is 000; at each edge it moves to the next Gray code if `up = 1`, or the previous one if `up = 0`.

~~~starter
module gray_ud(input logic clk, reset, up, output logic [2:0] q);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b000;
    else       y <= Y;
  always_comb
    case (y)
      3'b000:  Y = 3'b001;
      3'b001:  Y = 3'b011;
      3'b011:  Y = 3'b010;
      3'b010:  Y = 3'b110;
      3'b110:  Y = 3'b111;
      3'b111:  Y = 3'b101;
      3'b101:  Y = 3'b100;
      3'b100:  Y = 3'b000;
      default: Y = 3'b000;
    endcase
  assign q = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, up;
logic [2:0] q;
logic [1:22] ups = 22'b1110000000000111111111;
logic [2:0] gs [1:22] = '{3'b001, 3'b011, 3'b010, 3'b011, 3'b001, 3'b000, 3'b100, 3'b101, 3'b111, 3'b110,
                          3'b010, 3'b011, 3'b001, 3'b011, 3'b010, 3'b110, 3'b111, 3'b101, 3'b100, 3'b000, 3'b001, 3'b011};
gray_ud dut(.clk(clk), .reset(reset), .up(up), .q(q));
initial begin
  reset = 1; up = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 3'b000)
  for (int i = 1; i <= 22; i++) begin
    up = ups[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (up=%b): q", i, ups[i]), q, gs[i])
  end
  $finish;
end
~~~
~~~solution
module gray_ud(input logic clk, reset, up, output logic [2:0] q);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b000;
    else       y <= Y;
  always_comb
    case (y)
      3'b000:  if (up) Y = 3'b001; else Y = 3'b100;
      3'b001:  if (up) Y = 3'b011; else Y = 3'b000;
      3'b011:  if (up) Y = 3'b010; else Y = 3'b001;
      3'b010:  if (up) Y = 3'b110; else Y = 3'b011;
      3'b110:  if (up) Y = 3'b111; else Y = 3'b010;
      3'b111:  if (up) Y = 3'b101; else Y = 3'b110;
      3'b101:  if (up) Y = 3'b100; else Y = 3'b111;
      3'b100:  if (up) Y = 3'b000; else Y = 3'b101;
      default: Y = 3'b000;
    endcase
  assign q = y;
endmodule
~~~
```

## From the textbook: a serial two's complementer

From DDCA Question 3.2 (no solution in the textbook): "Design a serial (one bit at a time) two's complementer FSM with two inputs, Start and A, and one output, Q. A binary number of arbitrary length is provided to input A, starting with the least significant bit. The corresponding bit of the output appears at Q on the same cycle. Start is asserted for one cycle to initialize the FSM before the least significant bit is provided."

Negating in two's complement ([Two's complement](#/m1-sign-2)) means "invert every bit, then add 1". Done one bit at a time from the LSB, that becomes a shortcut: **copy the bits up to and including the first 1, then invert every bit after it.** Example, 12 = 1100: the bits 0, 0 and the first 1 are copied (100), then the 1 above is inverted to 0: 0100 = 4, and 16 − 12 = 4.

```quiz
What does the two's complementer need to remember, and is it Moore or Mealy?

- [ ] The whole number so far, so it can add 1 at the end; Moore. :: With the shortcut there is nothing to add at the end. And the answer bit must appear in the same cycle.
- [x] Whether a 1 has gone past yet; Mealy, as Q is due in the same cycle.
- [ ] The carry from adding 1, as in the serial adder; Moore, so it can't glitch. :: A carry would work too, but Q must appear "on the same cycle" as its input bit, so the output reads A directly: Mealy.
- [ ] Nothing at all: each Q bit is just the inverse of the same A bit. :: That is only the "invert" half. The bits up to the first 1 are copied, so the machine must know where it is.

> Two states: "no 1 yet" (copy: Q = A) and "seen a 1" (invert: Q = A'). Start puts it back in "no 1 yet". Because Q depends on A in the same cycle, it's a Mealy machine: `Q = A ^ y`, `Y = y | A`.
```

```code
title: From DDCA Question 3.2
lang: sv
hint: The state `y` is "a 1 has gone past". `start` works like a synchronous reset: it loads 0.
hint: Next state: once a 1 has gone past it stays so: `Y = y | a`. Output: copy `a` before the first 1, invert it after: `q = a ^ y`.
hint: `if (start) y <= 0; else y <= y | a;` and `assign q = a ^ y;`
Write `twos`. The check pulses `start`, then sends 12, 6 and 5 (4 bits each, LSB first, with a `start` before each), and reads `q` before each edge.

~~~starter
module twos(input logic clk, start, a, output logic q);
  logic y;
  always_ff @(posedge clk)
    if (start) y <= 0;
    else       y <= y;
  assign q = ~a;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic start, a, q;
logic [3:0] ins  [0:2] = '{4'd12, 4'd6, 4'd5};
logic [3:0] outs [0:2] = '{4'd4, 4'd10, 4'd11};
twos dut(.clk(clk), .start(start), .a(a), .q(q));
initial begin
  for (int n = 0; n < 3; n++) begin
    start = 1; a = 0;
    @(posedge clk); #1 start = 0;
    for (int k = 0; k < 4; k++) begin
      a = ins[n][k];
      #1 `CHECK($sformatf("-%0d, bit %0d (a=%b): q", ins[n], k, ins[n][k]), q, outs[n][k])
      @(posedge clk); #1;
    end
  end
  $finish;
end
~~~
~~~solution
module twos(input logic clk, start, a, output logic q);
  logic y;
  always_ff @(posedge clk)
    if (start) y <= 0;
    else       y <= y | a;
  assign q = a ^ y;
endmodule
~~~
```

## From the textbook: Detect-o-rama's waveform

From DDCA Exercise 3.29 (a) (the textbook has a solution). The machine is the one you built in [Moore and Mealy machines](#/m3-fsm-4): "The output in cycle n, Zn, is either the Boolean AND or OR of the corresponding input An and the previous input An−1, depending on the other input, Bn: Zn = An An−1 if Bn = 0, Zn = An + An−1 if Bn = 1. (a) Sketch the waveform for Z, given the inputs shown in Figure 3.71."

Figure 3.71 as a table. Each value is the input at the end of the cycle, just before the next edge, and `A` was 0 before cycle 1. (In the figure, `A` rises late in cycle 6, so the Mealy `Z` rises mid-cycle there too.)

```text
cycle  1  2  3  4  5  6  7  8
A      0  1  1  0  0  1  1  0
B      0  0  0  0  1  1  1  1
```

```quiz
Type `Z` for cycles 1 to 8 (8 bits).

= 00100111
hint: For each cycle, find `An−1`: the `A` of the cycle before.
hint: Cycles 1-4 have `B = 0`, so `Z` is `A AND A-previous`. Cycles 5-8 have `B = 1`, so `Z` is `A OR A-previous`.

> Cycles 1-4 (AND): 0·0 = 0, 1·0 = 0, 1·1 = 1, 0·1 = 0. Cycles 5-8 (OR): 0+0 = 0, 1+0 = 1, 1+1 = 1, 0+1 = 1. So Z = 00100111, which matches the textbook's waveform.
```

## From the textbook: a soda machine (a longer challenge)

From DDCA Exercise 3.26 (no solution in the textbook): "You have been enlisted to design a soda machine dispenser for your department lounge. Sodas are partially subsidized by the student chapter of the IEEE, so they cost only 25 cents. The machine accepts nickels, dimes, and quarters. When enough coins have been inserted, it dispenses the soda and returns any necessary change. Design an FSM controller for the soda machine. The FSM inputs are Nickel, Dime, and Quarter, indicating which coin was inserted. Assume that exactly one coin is inserted on each cycle. The outputs are Dispense, ReturnNickel, ReturnDime, and ReturnTwoDimes. When the FSM reaches 25 cents, it asserts Dispense and the necessary Return outputs required to deliver the appropriate change. Then, it should be ready to start accepting coins for another soda."

Start with step 2's question: what must it remember? Only the money so far, while it is still under 25 cents.

```quiz
How many states does the machine need just to hold the amounts below 25 cents (counting the empty, reset state)?

= 5
hint: Every coin is a multiple of 5 cents. Which totals under 25 can the machine hold?
hint: 0, 5, 10, 15, 20.

> Five: 0, 5, 10, 15 and 20 cents. Any coin that brings the total to 25 or more ends the sale. A Moore design also needs states that output Dispense and the right change (one for each different change amount); a Mealy design can put those outputs on the arrows and go straight back to 0 cents.
```

```quiz
The machine holds 20 cents and a quarter comes in. Which outputs must be 1? Select all that apply.

- [x] Dispense
- [x] ReturnTwoDimes
- [ ] ReturnDime :: The change is 45 − 25 = 20 cents. One dime is only 10.
- [ ] ReturnNickel :: 20 cents of change needs no nickel: two dimes make it exactly.

> 20 + 25 = 45 cents, so the soda is paid for and 20 cents come back. That's the one output that returns two dimes. Working out every case like this (15 + quarter → dime and nickel, 20 + dime → nickel, ...) is the bulk of this exercise.
```

## From the lectures: finish the Moore serial adder

From Lecture 9 (Oct 8), about the Moore serial adder from [Designing from a word description](#/m3-fsm-5): "I could finish this off with state assignments, truth tables, logic equations, and you'll be amazed at the result. You should try it." The states are A (sum 0, no carry), B (sum 1, no carry), C (sum 0, carry), D (sum 1, carry).

```quiz
Type state D's row of the state table: the next state for `ab` = 00, 01, 10, 11 (4 letters).

= BCCD
hint: In D the carry is 1, so each column adds `a + b + 1`.
hint: 00: sum 1, no carry. 11: 1 + 1 + 1 = 11 in binary, sum 1 and carry.

> 00 → B (sum 1, no carry), 01 and 10 → C (sum 0, carry), 11 → D (sum 1, carry). Row B, by the same reasoning, is A B B C, the same as row A. The amazing result: with codes `y1` = carry and `y0` = sum, the next-state logic never reads `y0`. It is exactly one column of addition: `Y1` is the majority of `a`, `b`, `y1` and `Y0` is their XOR.
```

## New questions

```quiz
A designer draws a turnstile. Inputs: `c` (a coin is in) and `p` (someone pushes). Outputs: LOCKED gives 0, OPEN gives 1.

~~~text
LOCKED*/0:  c=1 -> OPEN      c=0 -> LOCKED
OPEN   /1:  c=1 -> OPEN      c=0, p=1 -> LOCKED
~~~

Which input combination has no arrow?

- [x] OPEN with `c=0, p=0`.
- [ ] LOCKED with `c=0, p=1`. :: The arrow "c=0 -> LOCKED" covers both values of `p`.
- [ ] OPEN with `c=1, p=1`. :: The arrow "c=1 -> OPEN" covers it, whatever `p` is.
- [ ] None: the machine stays put. :: A missing arrow does not mean "stay". The gates will send the machine somewhere nobody chose.

> Check each state against all four combinations of `c` and `p`. LOCKED: `c=1` covers two, `c=0` covers two. OPEN: `c=1` covers two, but `c=0` is covered only for `p=1`. The designer probably means "stay OPEN until someone pushes": add `c=0, p=0 -> OPEN`.
```

```quiz
For which of these must you use a Mealy output?

- [x] A chime that must sound in the same cycle the button is pressed.
- [ ] An LED that shows whether an even number of 1s has arrived so far. :: The LED only has to change after each edge, which a Moore output does: the state *is* the parity.
- [ ] A ready signal sent down a long cable that must never glitch. :: This one argues for Moore: its output comes straight from flip-flops.
- [ ] A counter output that shows how many cycles a switch was held. :: The count is stored in the state, so a Moore output (the state bits) shows it.

> Only a Mealy output can react to an input in the same cycle, without waiting for an edge. The other three are naturally Moore: their outputs are facts about the past, which the state already holds.
```

```code
title: A pulse after two quiet cycles
lang: sv
hint: Four states: A (last input 1, or reset), B (one 0), C (two 0s: output 1), D (three or more 0s: output 0 again). Any `w = 1` goes back to A.
hint: With A = 00, B = 01, C = 10, D = 11: on `w = 0`, A→B, B→C, C→D, D→D. The output is 1 only in C.
hint: `case (y) 2'b00: if (w) Y = 2'b00; else Y = 2'b01; ...` and `assign z = (y == 2'b10);`
Design a Moore machine `quiet2`: input `w`, output `z`. After an edge, `z` is 1 exactly when `w` was 0 at the last two edges but not at the one before them (so `z` is 1 for one cycle per quiet stretch). Treat reset as if the last input were 1.

~~~starter
module quiet2(input logic clk, reset, w, output logic z);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  always_comb
    case (y)
      2'b00:   if (w) Y = 2'b00; else Y = 2'b01;
      2'b01:   if (w) Y = 2'b00; else Y = 2'b10;
      default: Y = 2'b00;
    endcase
  assign z = y[1];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, w, z;
logic [1:15] ws = 15'b001000001001000;
logic [1:15] zs = 15'b010010000010010;
quiet2 dut(.clk(clk), .reset(reset), .w(w), .z(z));
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: z", z, 1'b0)
  for (int i = 1; i <= 15; i++) begin
    w = ws[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (w=%b): z", i, ws[i]), z, zs[i])
  end
  $finish;
end
~~~
~~~solution
module quiet2(input logic clk, reset, w, output logic z);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  always_comb
    case (y)
      2'b00:   if (w) Y = 2'b00; else Y = 2'b01;   // A
      2'b01:   if (w) Y = 2'b00; else Y = 2'b10;   // B
      2'b10:   if (w) Y = 2'b00; else Y = 2'b11;   // C
      2'b11:   if (w) Y = 2'b00; else Y = 2'b11;   // D
      default: Y = 2'b00;
    endcase
  assign z = (y == 2'b10);
endmodule
~~~
```

## Recap

- Count states first (k flip-flops for up to 2^k states), and check every state has exactly one exit per input combination.
- A schematic can be read back into equations, a table and a diagram: the D-pin wires are `Y`, the Q-pin wires are `y`.
- The same machine can have very different circuits: binary or one-hot codes, Moore or Mealy.
- Choose Mealy when the output must answer in the same cycle; choose Moore when the output must not glitch or only matters after edges.
