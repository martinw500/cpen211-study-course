# Designing from a word description

```video
R7NHqLgMBRI | DDCA Ch3 - Part 11: Mealy FSM Example · Sarah Harris · 18 min
```

By the end of this lesson you can go from a description in words to a working FSM: decide what the machine must remember, choose Moore or Mealy, and draw, encode and build it.

## Step 1: What must the machine remember?

The hardest step is step 2, the diagram. The question that gets you there: **what have I seen so far that still matters?** Each different answer is a state.

Lecture 8 (Oct 6) ended with a homework problem, solved in Lecture 9: a **serial adder**. It adds two numbers one bit per clock cycle. In cycle 1 the inputs `a` and `b` carry bit 0 (the least significant bit) of each number, in cycle 2 bit 1, and so on. The output `s` gives one bit of the sum per cycle. "We have a 300 bit number and it takes us 300 clock cycles to add them."

This is column addition from [Adding binary numbers](#/m1-num-5), one column per cycle. Here is 0101 + 0011 (5 + 3):

| cycle | `a` | `b` | carry in | `s` | carry out |
| --- | --- | --- | --- | --- | --- |
| 1 (bit 0) | 1 | 1 | 0 | 0 | 1 |
| 2 (bit 1) | 0 | 1 | 1 | 0 | 1 |
| 3 (bit 2) | 1 | 0 | 1 | 0 | 1 |
| 4 (bit 3) | 0 | 0 | 1 | 1 | 0 |

Reading `s` from cycle 4 back to cycle 1 gives 1000 = 8. Each cycle's carry out is the next cycle's carry in. It's not an input: the machine has to keep it.

```quiz
To add any two numbers this way, what is the least the serial adder must remember from one cycle to the next?

- [ ] Every sum bit so far, so that it can give the final answer at the end. :: The sum bits leave on `s` one per cycle. The machine never needs them again.
- [ ] All the earlier bits of `a` and `b`, because a column can depend on them. :: Earlier columns affect this one only through the carry. Everything else about them can be forgotten.
- [x] Just the carry from the last column: one bit, 0 or 1.
- [ ] How many cycles have passed, so it knows which bit position it is on. :: Every column is added the same way, whatever its position. The machine never needs to count.

> All a column needs from the past is the carry coming in. So the machine has two situations, "no carry" and "carry": that is one bit of state. The instructor: "the carry in just is what the state is from the last addition."
```

Where do the bits come from? Usually from a shift register that sends a number out one bit per cycle, least significant bit first. This is a right-shift version of the shift register from [Shift registers and counters](#/m3-reg-5):

```systemverilog
always_ff @(posedge clk)
  if (load) q <= d;              // take the whole number
  else      q <= {1'b0, q[3:1]}; // move every bit one place right
assign sout = q[0];              // the bit going out now
```

```code
title: Send a number out, LSB first
lang: sv
hint: When `load` is 1, `q` takes `d`. Otherwise every bit moves one place to the right, and a 0 comes in at the top.
hint: The bit on the way out is the lowest one, `q[0]`.
hint: `if (load) q <= d; else q <= {1'b0, q[3:1]};` and `assign sout = q[0];`
Write `lsb_first`. After an edge with `load = 1`, `sout` shows bit 0 of `d`; each later edge shows the next bit, and 0s after the last one.

~~~starter
module lsb_first(input logic clk, load, input logic [3:0] d, output logic sout);
  logic [3:0] q;
  always_ff @(posedge clk)
    if (load) q <= d;
    else      q <= {q[2:0], 1'b0};
  assign sout = q[3];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic load, sout;
logic [3:0] d;
logic [1:5] want = 5'b11010;
lsb_first dut(.clk(clk), .load(load), .d(d), .sout(sout));
initial begin
  load = 1; d = 4'b1011;
  @(posedge clk); #1 `CHECK("load d=1011: sout is bit 0", sout, want[1])
  load = 0;
  for (int i = 2; i <= 5; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("shift %0d: sout", i - 1), sout, want[i])
  end
  $finish;
end
~~~
~~~solution
module lsb_first(input logic clk, load, input logic [3:0] d, output logic sout);
  logic [3:0] q;
  always_ff @(posedge clk)
    if (load) q <= d;
    else      q <= {1'b0, q[3:1]};
  assign sout = q[0];
endmodule
~~~
```

## Step 2: The Mealy serial adder

Two states: A (no carry) and B (carry). With two inputs, each state needs four arrows, one per value of `ab`. As a Mealy machine, the sum goes on the arrows as `ab/s`: the sum of this column comes out in the same cycle.

State A (carry 0), worked:

- `ab = 00`: 0 + 0 + 0 = 0. Output 0, no carry: stay in A. Arrow `00/0`.
- `ab = 01` or `10`: sum 1, no carry: stay in A. Arrows `01/1`, `10/1`.
- `ab = 11`: 1 + 1 = 10 in binary. Output 0, carry 1: go to B. Arrow `11/0`.

```text
                      11/0
 reset ─> ( A* ) ────────────> ( B )
           │ ^   <────────────   │ ^
           └─┘        ??         └─┘
   00/0, 01/1, 10/1              ??
```

```quiz
Fill in state B (carry 1). For `ab` = 00, 01, 10, 11 in that order, type the next state and `s`, like `A/0`.

= A/1 B/0 B/0 B/1
= A1B0B0B1
hint: In B, each column adds `a + b + 1`.
hint: `ab = 00`: 0 + 0 + 1 = 1, no carry left. `ab = 11`: 1 + 1 + 1 = 11 in binary.

> In B, add 1 to each column. 00: sum 1, no carry → `00/1` back to A. 01 and 10: 1 + 1 = 10 → `01/0`, `10/0`, stay in B. 11: 1 + 1 + 1 = 11 → `11/1`, stay in B. Count the arrows: four in each state, as the instructor checks: "make sure every state has four exits."
```

Encode A = 0, B = 1, so the state bit `y` *is* the carry. Then the equations are the ones you already know for one column of addition, from [Gates with three or more inputs](#/m1-gate-4): the sum is the 3-input XOR (odd parity) of `a`, `b` and the carry, and the carry out is their majority.

```code
title: The Mealy serial adder
lang: sv
hint: The state `y` is the carry in. The next state is the carry out: 1 when at least two of `a`, `b`, `y` are 1.
hint: `s` is 1 when an odd number of `a`, `b`, `y` are 1.
hint: `assign Y = (a & b) | (a & y) | (b & y);` and `assign s = a ^ b ^ y;`
From Lectures 8 and 9: write `serial_add`. The check adds 5 + 3, then resets and adds 11 + 6, one bit per cycle, and reads `s` before each edge.

~~~starter
module serial_add(input logic clk, reset, a, b, output logic s);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = a & b;
  assign s = a ^ b;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, b, s;
logic [1:5] a1 = 5'b10100, b1 = 5'b11000, s1 = 5'b00010;
logic [1:5] a2 = 5'b11010, b2 = 5'b01100, s2 = 5'b10001;
serial_add dut(.clk(clk), .reset(reset), .a(a), .b(b), .s(s));
initial begin
  reset = 1; a = 0; b = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 5; i++) begin
    a = a1[i]; b = b1[i];
    #1 `CHECK($sformatf("5+3, bit %0d (a=%b b=%b): s", i - 1, a1[i], b1[i]), s, s1[i])
    @(posedge clk); #1;
  end
  reset = 1; a = 0; b = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 5; i++) begin
    a = a2[i]; b = b2[i];
    #1 `CHECK($sformatf("11+6, bit %0d (a=%b b=%b): s", i - 1, a2[i], b2[i]), s, s2[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module serial_add(input logic clk, reset, a, b, output logic s);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = (a & b) | (a & y) | (b & y);
  assign s = a ^ b ^ y;
endmodule
~~~
```

## Step 3: The Moore serial adder

Lecture 9 designed the Moore version first. Now the output must be inside the bubbles, so a state has to remember the sum bit as well as the carry. The instructor built it arrow by arrow and ended with four states, a "no carry" side and a "carry" side:

```text
         no carry                 carry
     ( A* / s=0 )             ( C / s=0 )
     ( B  / s=1 )             ( D / s=1 )
```

Each arrow goes to the state that matches the column just added. From A or B (no carry), `ab = 11` gives sum 0 and carry 1, so it goes to C. From C or D (carry), `ab = 11` gives sum 1 and carry 1, so it goes to D. Each state again has four exits, 16 arrows in all. Because the sum is stored first and shown after the edge, it comes out **one cycle later** than in the Mealy version.

```quiz
Why does the Moore serial adder need 4 states when the Mealy one needs 2?

- [ ] Because a Moore machine must count which bit position it is adding. :: Neither version counts positions. Every column is added the same way.
- [x] A Moore state has one output, so each carry state splits in two.
- [ ] Because a Moore machine has to store both inputs `a` and `b` as well. :: The inputs are added and forgotten. Only the carry and the sum bit are stored.
- [ ] Because a Moore machine always needs twice the states of a Mealy one. :: There is no fixed ratio. Here the split happens because the output has two values per carry.

> In Lecture 9: "in the Moore machine to have two different outputs of zero and one, I need to go to two different states." The carry still needs two states; showing the sum from the state doubles that to four.
```

Encode the four states with 2 bits: `y[1]` = carry, `y[0]` = sum. Then A = 00, B = 01, C = 10, D = 11, and the output is the bit `y[0]`.

```code
title: The Moore serial adder
lang: sv
hint: The next state stores two things about the column being added now: its carry out in `Y[1]` and its sum in `Y[0]`. The carry in is `y[1]`.
hint: Carry out = majority of `a`, `b`, `y[1]`. Sum = XOR of all three.
hint: `assign Y[1] = (a & b) | (a & y[1]) | (b & y[1]);` `assign Y[0] = a ^ b ^ y[1];` `assign s = y[0];`
Write `serial_add_moore`. The check adds 11 + 6 and reads `s` after each edge: the sum bit of the column added at that edge.

~~~starter
module serial_add_moore(input logic clk, reset, a, b, output logic s);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = (a & b) | (a & y[1]) | (b & y[1]);
  assign Y[0] = a ^ b;
  assign s = y[0];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, b, s;
logic [1:5] a2 = 5'b11010, b2 = 5'b01100, s2 = 5'b10001;
serial_add_moore dut(.clk(clk), .reset(reset), .a(a), .b(b), .s(s));
initial begin
  reset = 1; a = 0; b = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: s", s, 1'b0)
  for (int i = 1; i <= 5; i++) begin
    a = a2[i]; b = b2[i];
    @(posedge clk); #1 `CHECK($sformatf("11+6, after the edge for bit %0d (a=%b b=%b): s", i - 1, a2[i], b2[i]), s, s2[i])
  end
  $finish;
end
~~~
~~~solution
module serial_add_moore(input logic clk, reset, a, b, output logic s);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = (a & b) | (a & y[1]) | (b & y[1]);
  assign Y[0] = a ^ b ^ y[1];
  assign s = y[0];
endmodule
~~~
```

## Step 4: A sequence detector

From DDCA Question 3.1 (the textbook has a solution): "Draw a state machine that can detect when it has received the serial input sequence 01010."

Ask "what have I seen so far that still matters?" The answer is always the longest ending of the input that is also a beginning of 01010. Name each state after it: R (nothing useful), `0`, `01`, `010`, `0101`, and `01010`, where the output is 1 (Moore).

Each arrow asks: add the new bit to the end; what is the longest ending now that starts 01010?

- From `010`, a 1 makes `0101`: go to `0101`. A 0 makes `0100`: only the last `0` still matters, so go to `0`.
- From `01`, a 1 makes `011`. None of its endings (`1`, `11`, `011`) starts 01010, so go back to R.
- From `01010`, a 1 makes `...0101`, which is 4 bits of a new match. Go to `0101`, not R. This is an **overlap**: one input can count for two detections.

```text
current  | next on 0 | next on 1 | z
R*       |    0      |    R      | 0
0        |    0      |    01     | 0
01       |    010    |    R      | 0
010      |    0      |    0101   | 0
0101     |    01010  |    R      | 0
01010    |    0      |    0101   | 1
```

The question doesn't say whether detections may overlap. The textbook's solution starts over after a detection (from `01010`, a 1 goes to its reset state); this page lets them overlap, like the "two 1s in a row" detector that stays in C. Both are fair readings; say which one you built.

```quiz
Start from reset and feed `0, 1, 0, 1, 0, 1, 0`, one bit per edge. Type `z` after each of the seven edges.

= 0000101
hint: After the fifth bit the machine has seen 01010, so `z = 1` there.
hint: The sixth bit (1) takes `01010` to `0101`, not to R. Then a 0 completes another 01010.

> States: `0`, `01`, `010`, `0101`, `01010` (z=1), `0101`, `01010` (z=1). The last three bits plus the two before them form a second 01010 that shares "010" with the first. With the textbook's restart rule, the answer would be 0000100.
```

Six states need 3 bits. Use R = 000 (the reset state is all 0s), `0` = 001, `01` = 010, `010` = 011, `0101` = 100, `01010` = 101. With a table this size, writing each row as a `case` item (as in [State tables and state encoding](#/m3-fsm-2)) is less error-prone than K-maps with 4 variables.

```code
title: From DDCA Question 3.1
lang: sv
hint: One `case` item per row of the table, for example `3'b011: if (w) Y = 3'b100; else Y = 3'b001;` for state `010`.
hint: State `01010` (101): on 1 go to `0101` (100), on 0 go to `0` (001). The output is 1 only in state 101.
hint: Rows: 000: 1→000, 0→001. 001: 1→010, 0→001. 010: 1→000, 0→011. 011: 1→100, 0→001. 100: 1→000, 0→101. 101: 1→100, 0→001.
Finish `det01010`, the overlapping 01010 detector (input `w`, output `z`, Moore). Three rows are written.

~~~starter
module det01010(input logic clk, reset, w, output logic z);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b000;
    else       y <= Y;
  always_comb
    case (y)
      3'b000:  if (w) Y = 3'b000; else Y = 3'b001;   // R
      3'b001:  if (w) Y = 3'b010; else Y = 3'b001;   // 0
      3'b010:  if (w) Y = 3'b000; else Y = 3'b011;   // 01
      default: Y = 3'b000;
    endcase
  assign z = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, w, z;
logic [1:22] ws = 22'b1001010100100101011010;
logic [1:22] zs = 22'b0000001010000000100000;
det01010 dut(.clk(clk), .reset(reset), .w(w), .z(z));
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: z", z, 1'b0)
  for (int i = 1; i <= 22; i++) begin
    w = ws[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (w=%b): z", i, ws[i]), z, zs[i])
  end
  $finish;
end
~~~
~~~solution
module det01010(input logic clk, reset, w, output logic z);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b000;
    else       y <= Y;
  always_comb
    case (y)
      3'b000:  if (w) Y = 3'b000; else Y = 3'b001;   // R
      3'b001:  if (w) Y = 3'b010; else Y = 3'b001;   // 0
      3'b010:  if (w) Y = 3'b000; else Y = 3'b011;   // 01
      3'b011:  if (w) Y = 3'b100; else Y = 3'b001;   // 010
      3'b100:  if (w) Y = 3'b000; else Y = 3'b101;   // 0101
      3'b101:  if (w) Y = 3'b100; else Y = 3'b001;   // 01010
      default: Y = 3'b000;
    endcase
  assign z = (y == 3'b101);
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 3.25 (the textbook has a solution): "Alyssa P. Hacker's snail from Section 3.4.3 has a daughter with a Mealy machine FSM brain. The daughter snail smiles whenever she slides over the pattern 1101 or the pattern 1110. Sketch the state transition diagram for this happy snail using as few states as possible. Choose state encodings and write a combined state transition and output table, using your encodings. Write the next state and output equations and sketch your FSM schematic."

The snail reads one bit per cycle. Mealy means she smiles in the same cycle as the last bit of the pattern, so a state only needs what came *before* this bit. What still matters: nothing (S0), `1` (S1), `11` (S2), `110` (S3), `111` (S4).

- S0: 0/0 → S0, 1/0 → S1. S1: 0/0 → S0, 1/0 → S2.
- S2 (`11`): 0/0 → S3, 1/0 → S4.
- S3 (`110`): 1 completes 1101, so **1/1**; the ending `1` still matters, so go to S1. 0/0 → S0.
- S4 (`111`): ? on 0, and 1/0 → S4 (still `111`).

```quiz
The snail is in S4 (she has just seen `111`) and the next bit is 0. Where does she go, and does she smile?

- [ ] To S0 with no smile, because a 0 breaks the whole run of 1s. :: She has just seen 1110, which is one of her patterns. And its ending `110` is the start of 1101.
- [ ] To S3, no smile, because 110 is only the start of a pattern. :: 1110 is a complete pattern, so she smiles now. Mealy outputs are given on this arrow.
- [x] To S3, smiling: 1110 is done, and its ending 110 begins 1101.
- [ ] To S0, and she smiles, because the pattern 1110 is finished now. :: She smiles, but don't throw away the `110`: if a 1 comes next, 1101 is complete too.

> 1110 is a pattern, so the arrow is `0/1`. After it, the last three bits `110` are exactly state S3, so a following 1 makes 1101 and another smile. Five states, as in the textbook's solution.
```

The textbook encodes S0 = 000, S1 = 001, S2 = 010, S3 = 100, S4 = 101. Write the next state with a `case`, and the Mealy output `smile` from the state and `a`.

```code
title: From DDCA Exercise 3.25
lang: sv
hint: Next states: S0 (000): 1→001, 0→000. S1 (001): 1→010, 0→000. S2 (010): 1→101, 0→100. S3 (100): 1→001, 0→000. S4 (101): 1→101, 0→100.
hint: She smiles in S3 with `a = 1`, and in S4 with `a = 0`. It reads `a`, so the check looks before each edge.
hint: `assign smile = (y == 3'b100 & a) | (y == 3'b101 & ~a);`
Write `snail`: input `a`, Mealy output `smile`. Use the textbook's codes.

~~~starter
module snail(input logic clk, reset, a, output logic smile);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b000;
    else       y <= Y;
  always_comb
    case (y)
      3'b000:  if (a) Y = 3'b001; else Y = 3'b000;   // S0
      default: Y = 3'b000;
    endcase
  assign smile = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, smile;
logic [1:22] as = 22'b1111011011000111011101;
logic [1:22] ss = 22'b0000110010000000110011;
snail dut(.clk(clk), .reset(reset), .a(a), .smile(smile));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 22; i++) begin
    a = as[i];
    #1 `CHECK($sformatf("bit %0d, before the edge (a=%b): smile", i, as[i]), smile, ss[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module snail(input logic clk, reset, a, output logic smile);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b000;
    else       y <= Y;
  always_comb
    case (y)
      3'b000:  if (a) Y = 3'b001; else Y = 3'b000;   // S0
      3'b001:  if (a) Y = 3'b010; else Y = 3'b000;   // S1: 1
      3'b010:  if (a) Y = 3'b101; else Y = 3'b100;   // S2: 11
      3'b100:  if (a) Y = 3'b001; else Y = 3'b000;   // S3: 110
      3'b101:  if (a) Y = 3'b101; else Y = 3'b100;   // S4: 111
      default: Y = 3'b000;
    endcase
  assign smile = (y == 3'b100 & a) | (y == 3'b101 & ~a);
endmodule
~~~
```

The exercise also asks for equations: fill 4-variable K-maps for `Y2`, `Y1`, `Y0` and `smile`, with the unused codes 011, 110 and 111 as don't cares. Your `case` is a fine reference to check them against.

## Recap

- Draw the diagram by asking "what have I seen so far that still matters?" Each different answer is a state.
- The serial adder only remembers the carry: 2 states as a Mealy machine (sum on the arrows), 4 as a Moore machine (sum stored, shown a cycle later).
- With two inputs every state needs four exits. Count them.
- A sequence detector's states are the useful endings of the input. Decide whether detections may overlap, and say so.
- For big tables, a `case` with one item per row is a safe way to build and to check the equations.
