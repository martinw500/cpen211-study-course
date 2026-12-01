# State tables and state encoding

```video
NNOSWnTHakY | Introduction to State Table, State Diagram & State Equation · Neso Academy · 11 min
```

By the end of this lesson you can turn a state diagram into a state table, work out how many flip-flops it needs, choose a binary code for each state, and build the machine from its encoded table.

The video writes the next state as Q(t+1). This course writes it as capital `Y`, and the current state as lowercase `y`.

## Step 1: From diagram to table

A **state table** holds the same facts as the diagram, in rows and columns:

- one row per **current state**, with the reset state marked `*`;
- one **next state** column per input value (one input gives 2 columns, two inputs give 4);
- the **outputs** of each state.

Here is the T flip-flop from [What an FSM is](#/m3-fsm-1) (A outputs 0, B outputs 1, `T=1` toggles):

```text
current |  next state   | output
state   |  T=0    T=1   |   Q
--------+---------------+-------
  A*    |   A      B    |   0
  B     |   B      A    |   1
```

Every cell must be filled. A blank cell is a missing arrow, so the table checks the rule from the last lesson for you.

Lecture 8's Example 3 is a 2-bit saturating up/down counter. Input `u`: 1 counts up, 0 counts down. Outputs `z1 z0`, the count. It stops at 3 going up and at 0 going down.

```text
                u=1         u=1         u=1
 reset ─> (A*/00) ───> (B/01) ───> (C/10) ───> (D/11)
            │  ^  <───        <───        <───   │  ^
            └──┘   u=0        u=0         u=0    └──┘
            u=0                                  u=1
```

```quiz
Fill in the counter's next-state columns. For rows A, B, C, D in that order, type the next state for `u=0` and then for `u=1` (8 letters).

= ABACBDCD
= AB AC BD CD
hint: Row A: down from 0 stays at 0 (A), up goes to B. So row A is "AB".
hint: Row D: down goes to C, up stays at D (saturated).

> A: down stays A, up to B. B: down to A, up to C. C: down to B, up to D. D: down to C, up stays D. So the rows read AB, AC, BD, CD. The two saturating cells (A with u=0, D with u=1) are the self-loops in the diagram.
```

Once each state has a code, a table turns straight into code: each row becomes one item of a `case` on `y`, inside `always_comb` (both from [case statements and inferred latches](#/m2-proc-2)). The T flip-flop with A = 0, B = 1:

```systemverilog
always_comb
  case (y)
    1'b0:    if (t) Y = 1'b1; else Y = 1'b0;   // row A
    1'b1:    if (t) Y = 1'b0; else Y = 1'b1;   // row B
    default: Y = 1'b0;
  endcase
```

The `default` is the habit from Module 2. Here every code has a row, so it never runs.

```code
title: The counter's table as code
lang: sv
hint: Use the codes A = 00, B = 01, C = 10, D = 11 (each state's code is its count). Write one `case` item per row of the table you just typed.
hint: Row B, for example: `2'b01: if (u) Y = 2'b10; else Y = 2'b00;`
hint: Rows: `2'b00: if (u) Y = 2'b01; else Y = 2'b00;` ... `2'b11: if (u) Y = 2'b11; else Y = 2'b10;`
From Lecture 8 (Oct 6): finish `sat2`, the 2-bit saturating up/down counter, by writing its table as a `case`. The output is the state.

~~~starter
module sat2(input logic clk, reset, u, output logic [1:0] count);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  always_comb
    case (y)
      2'b00:   if (u) Y = 2'b01; else Y = 2'b00;
      default: Y = 2'b00;
    endcase
  assign count = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, u;
logic [1:0] count;
logic [1:12] us = 12'b011110100010;
logic [1:0] cs [1:12] = '{2'd0, 2'd1, 2'd2, 2'd3, 2'd3, 2'd2, 2'd3, 2'd2, 2'd1, 2'd0, 2'd1, 2'd0};
sat2 dut(.clk(clk), .reset(reset), .u(u), .count(count));
initial begin
  reset = 1; u = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: count", count, 2'd0)
  for (int i = 1; i <= 12; i++) begin
    u = us[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (u=%b): count", i, us[i]), count, cs[i])
  end
  $finish;
end
~~~
~~~solution
module sat2(input logic clk, reset, u, output logic [1:0] count);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  always_comb
    case (y)
      2'b00:   if (u) Y = 2'b01; else Y = 2'b00;
      2'b01:   if (u) Y = 2'b10; else Y = 2'b00;
      2'b10:   if (u) Y = 2'b11; else Y = 2'b01;
      2'b11:   if (u) Y = 2'b11; else Y = 2'b10;
      default: Y = 2'b00;
    endcase
  assign count = y;
endmodule
~~~
```

## Step 2: How many flip-flops?

Each flip-flop stores one bit, and k bits give 2^k different codes. So an FSM with N states needs the smallest k with 2^k ≥ N:

| states | bits | why |
| --- | --- | --- |
| 2 | 1 | 0 and 1 |
| 3 | 2 | 1 bit gives only 2 codes; 2 bits give 4, one unused |
| 5 | 3 | 2 bits give only 4 codes |
| 9 | 4 | 3 bits give only 8 codes |

In Lecture 9 a student asked why 3 states need 2 bits. The instructor: "I need three distinct symbols ... If I only had one bit, I have zero and one."

```quiz
From DDCA Exercise 3.19: "You are designing an elevator controller for a building with 25 floors. The controller has two inputs: UP and DOWN. It produces an output indicating the floor that the elevator is on. There is no floor 13. What is the minimum number of bits of state in the controller?"

Type a number.

= 5
hint: How many floors can the elevator actually be on?
hint: 25 floors minus floor 13 leaves 24 states. Which power of two is the first one at least 24?

> The elevator can be on 24 floors, so the FSM has 24 states. 4 bits give only 16 codes; 5 bits give 32, enough. The textbook's solution also says 5. The missing floor matters only if it changed the answer, and here 25 would also need 5 bits.
```

Physically, a state that has no code can't exist: with two flip-flops there are only four voltage patterns on their Q pins.

```code
title: A counter that needs one more flip-flop
lang: sv
hint: Press Check. The count never reaches 4, because `y` is 2 bits wide. Five states need 3 bits.
hint: Make `y` and `Y` `logic [2:0]`, and give state 3 a next state of 4, and state 4 a next state of 0.
hint: `3'd3: Y = 3'd4;` and `3'd4: Y = 3'd0;` (with `default: Y = 3'd0;`)
This was meant to be a modulo-5 counter: after reset it shows 0, then 1, 2, 3, 4, 0, 1, ... at each edge. Fix it.

~~~starter
module mod5(input logic clk, reset, output logic [2:0] count);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  always_comb
    case (y)
      2'd0:    Y = 2'd1;
      2'd1:    Y = 2'd2;
      2'd2:    Y = 2'd3;
      default: Y = 2'd0;
    endcase
  assign count = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [2:0] count;
logic [2:0] cs [1:7] = '{3'd1, 3'd2, 3'd3, 3'd4, 3'd0, 3'd1, 3'd2};
mod5 dut(.clk(clk), .reset(reset), .count(count));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: count", count, 3'd0)
  for (int i = 1; i <= 7; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("edge %0d: count", i), count, cs[i])
  end
  $finish;
end
~~~
~~~solution
module mod5(input logic clk, reset, output logic [2:0] count);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  always_comb
    case (y)
      3'd0:    Y = 3'd1;
      3'd1:    Y = 3'd2;
      3'd2:    Y = 3'd3;
      3'd3:    Y = 3'd4;
      3'd4:    Y = 3'd0;
      default: Y = 3'd0;
    endcase
  assign count = y;
endmodule
~~~
```

## Step 3: Choosing the codes

**State assignment** (step 5 of 8) picks the binary code for each state. Any distinct codes work, but some need fewer gates. Two rules from the course:

- **Make outputs copies of state bits.** In Lecture 8: A outputs 0 and B outputs 1, so choose A = 0, B = 1, and "I can take the value here directly as my output without any logic gates." The counter above did the same: each state's code is its count, so `count = y`.
- **Make the reset state all 0s.** Lab 5 gives this tip: it matches how Quartus sets up the flip-flops after it loads your design.

Another choice is **one-hot** encoding: one flip-flop per state, and exactly one of them is 1 (the word is from [Decoders](#/m2-block-3)). Three states get 001, 010, 100. It costs more flip-flops (3 instead of 2), but each state's output is often a single wire, and the next-state logic is often simpler. Lecture 8 mentioned it: "that is really, really useful sometimes." One catch: no state is all 0s, so the reset loads the start state's code, such as 001.

```quiz
You build the T flip-flop (A outputs 0, B outputs 1) but choose the codes the other way round: A = 1, B = 0. What does the output logic become?

- [ ] Still just a wire, `q = y`, because the output only depends on the state. :: It depends on the state, but now state A (output 0) has `y = 1`. A plain wire would output 1 in A.
- [x] An inverter, `q = ~y`, because A now has code 1 but must output 0.
- [ ] It can't be built, because the reset state A must have code 0. :: All-0 reset is a good habit, not a law. The machine still works with an inverter added.
- [ ] Nothing changes at all, because codes are only names for the states. :: The codes are real bits on real wires. Changing them changes which gates you need.

> In A, `y = 1` but `q` must be 0; in B, `y = 0` and `q` must be 1. So `q = ~y`. The instructor: there's "a good state assignment" and "a bad state assignment the other way around where I would need an inverter". In a big FSM a bad choice costs more than one inverter.
```

```code
title: A one-hot light sequencer
lang: sv
hint: One-hot: green = 001, amber = 010, red = 100. Each output is just one state bit.
hint: The next state moves the single 1 one place to the left, and the 1 from bit 2 wraps around to bit 0. Concatenation does it: `{y[1:0], y[2]}`.
hint: `assign Y = {y[1:0], y[2]};` and `assign {red, amber, green} = y;`
A light cycles green → amber → red → green, one step per edge, starting at green after reset. Use one-hot codes green = 001, amber = 010, red = 100. The state register (resetting to green, 001) is given. Write the next-state logic and the three outputs.

~~~starter
module lights(input logic clk, reset, output logic green, amber, red);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b001;
    else       y <= Y;
  assign Y = y;
  assign {red, amber, green} = 3'b000;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, green, amber, red;
logic [2:0] ls [0:6] = '{3'b001, 3'b010, 3'b100, 3'b001, 3'b010, 3'b100, 3'b001};
lights dut(.clk(clk), .reset(reset), .green(green), .amber(amber), .red(red));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: {red,amber,green}", {red, amber, green}, ls[0])
  for (int i = 1; i <= 6; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("edge %0d: {red,amber,green}", i), {red, amber, green}, ls[i])
  end
  $finish;
end
~~~
~~~solution
module lights(input logic clk, reset, output logic green, amber, red);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b001;
    else       y <= Y;
  assign Y = {y[1:0], y[2]};
  assign {red, amber, green} = y;
endmodule
~~~
```

With binary codes (green = 00, amber = 01, red = 10) the same machine needs only 2 flip-flops, but then each light needs a gate to decode it, such as `red = y1 & ~y0`. That is the trade-off.

## Step 4: The encoded table is a truth table

Step 6 replaces each letter with its code. Now every next-state bit is one column of an ordinary truth table, whose inputs are the state bits (and the FSM's inputs). Lecture 8's Example 2 is a 2-bit counter with no input: 0, 1, 2, 3, 0, ... (A = 00, B = 01, C = 10, D = 11):

```text
 y1 y0 | Y1 Y0 | z1 z0
  0  0 |  0  1 |  0  0
  0  1 |  1  0 |  0  1
  1  0 |  1  1 |  1  0
  1  1 |  0  0 |  1  1
```

Read each column as a function:

- `Y0` is 1, 0, 1, 0: the opposite of `y0`. So `Y0 = ~y0`. Bit 0 flips every count.
- `Y1` is 0, 1, 1, 0: 1 when exactly one of `y1`, `y0` is 1. So `Y1 = y1 ^ y0`. Bit 1 flips when a carry comes from bit 0, as in [Adding binary numbers](#/m1-num-5).
- `z1 z0 = y1 y0`, thanks to the state assignment.

The instructor's comment: "all I had to do to build a counter is build an adder with an inverter." Bigger tables need K-maps, which come next lesson.

```quiz
Now a 2-bit **down** counter: 0, 3, 2, 1, 0, ... with the same codes (state = count). Type `Y1 Y0` for the rows `y1 y0` = 00, 01, 10, 11, in that order (8 bits).

= 11000110
= 11 00 01 10
hint: From 00 (count 0) the next count is 3.
hint: From 01 (count 1) it is 0, from 10 (count 2) it is 1, from 11 (count 3) it is 2.

> Counting down: 0 → 3 (11), 1 → 0 (00), 2 → 1 (01), 3 → 2 (10). So the `Y1 Y0` columns are 11, 00, 01, 10. `Y0` is again 1, 0, 1, 0 = `~y0`. `Y1` is 1, 0, 0, 1: 1 when the two bits are equal, the opposite of XOR.
```

```code
title: The down counter from its equations
lang: sv
hint: Read the two columns you typed. `Y0` reads 1, 0, 1, 0 down the rows.
hint: `Y1` reads 1, 0, 0, 1: it is 1 when `y[1]` and `y[0]` are equal. That is XOR, inverted.
hint: `assign Y[1] = ~(y[1] ^ y[0]);` and `assign Y[0] = ~y[0];`
Write the next-state equations of `down2` with `assign` (no `case` this time). The output is the state.

~~~starter
module down2(input logic clk, reset, output logic [1:0] count);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = y[1] ^ y[0];
  assign Y[0] = ~y[0];
  assign count = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [1:0] count;
logic [1:0] cs [1:6] = '{2'd3, 2'd2, 2'd1, 2'd0, 2'd3, 2'd2};
down2 dut(.clk(clk), .reset(reset), .count(count));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: count", count, 2'd0)
  for (int i = 1; i <= 6; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("edge %0d: count", i), count, cs[i])
  end
  $finish;
end
~~~
~~~solution
module down2(input logic clk, reset, output logic [1:0] count);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = ~(y[1] ^ y[0]);
  assign Y[0] = ~y[0];
  assign count = y;
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 3.27 (the textbook has a solution): "Gray codes have a useful property in that consecutive numbers differ in only a single bit position. Table 3.23 lists a 3-bit Gray code representing the numbers 0 to 7. Design a 3-bit modulo 8 Gray code counter FSM with no inputs and three outputs. (A modulo N counter counts from 0 to N − 1, then repeats. For example, a watch uses a modulo 60 counter for the minutes and seconds that counts from 0 to 59.) When reset, the output should be 000. On each clock edge, the output should advance to the next Gray code. After reaching 100, it should repeat with 000."

Table 3.23, the 3-bit Gray code:

```text
number:     0    1    2    3    4    5    6    7
Gray code: 000  001  011  010  110  111  101  100
```

You know this order from K-map labels ([Karnaugh maps](#/m2-kmap-1)). Eight states need 3 bits. Give each state its own Gray code as its state code, so the outputs are the state bits and reset (000) is all 0s.

```quiz
Fill in the encoded state table. List the rows in **binary** order of the current state, 000, 001, 010, ..., 111, and type the next state of each (8 groups of 3 bits).

= 001 011 110 010 000 100 111 101
= 001011110010000100111101
hint: Find each current state in the Gray sequence and take the code after it. 000 is followed by 001.
hint: 010 (number 3) is followed by 110. 100 (number 7) wraps to 000.

> In binary row order: 000 → 001, 001 → 011, 010 → 110, 011 → 010, 100 → 000, 101 → 100, 110 → 111, 111 → 101. Rows in binary order are the way a truth table is written; the next lesson puts rows in Gray order for K-maps.
```

```code
title: From DDCA Exercise 3.27
lang: sv
hint: One `case` item per row of the table you just typed. The output is the state.
hint: For example `3'b010: Y = 3'b110;` and `3'b100: Y = 3'b000;`.
hint: All eight: 000→001, 001→011, 010→110, 011→010, 100→000, 101→100, 110→111, 111→101.
Write `gray3`: after reset `q` is 000, and each edge moves it to the next Gray code.

~~~starter
module gray3(input logic clk, reset, output logic [2:0] q);
  logic [2:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 3'b000;
    else       y <= Y;
  always_comb
    case (y)
      3'b000:  Y = 3'b001;
      default: Y = 3'b000;
    endcase
  assign q = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [2:0] q;
logic [2:0] gs [1:9] = '{3'b001, 3'b011, 3'b010, 3'b110, 3'b111, 3'b101, 3'b100, 3'b000, 3'b001};
gray3 dut(.clk(clk), .reset(reset), .q(q));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 3'b000)
  for (int i = 1; i <= 9; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("edge %0d: q", i), q, gs[i])
  end
  $finish;
end
~~~
~~~solution
module gray3(input logic clk, reset, output logic [2:0] q);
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
```

## Recap

- A state table has one row per current state (reset row marked `*`), one next-state column per input value, and the outputs. Every cell filled means no missing arrows.
- N states need k flip-flops, the smallest k with 2^k ≥ N.
- State assignment: pick codes so outputs are copies of state bits, and make the reset state all 0s. One-hot uses one flip-flop per state and often simpler logic.
- With codes filled in, the table is a truth table: each next-state bit is one column. Each row can also be written as one `case` item.
- A 2-bit up counter is `Y1 = y1 ^ y0`, `Y0 = ~y0`.
