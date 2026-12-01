# What an FSM is

```video
bk9s_tmSF6c | DDCA Ch3 - Part 8: Introduction to Finite State Machines (FSMs) · Sarah Harris · 5 min
```

By the end of this lesson you can describe a finite state machine as a state register plus logic, read and check a state diagram, and code a small one from its next-state equation.

## Step 1: A program in hardware

A vending machine that wants 50 cents must remember the quarter you already put in. What a circuit remembers about the past is its **state**. A **finite state machine (FSM)** is a circuit with a fixed, finite number of states that moves from one state to the next at each rising clock edge. In Lecture 8 (Oct 6) the instructor called it "a program that you put into hardware".

Every FSM has the same three parts:

```text
inputs ─────────┐
                v
          +------------+    Y    +--------------+    y    +--------------+
     +--->| next-state |-------->| state        |----+--->| output logic |---> outputs
     |    | logic      |         | register     |    |    +--------------+
     |    +------------+         +--------------+    |
     |                                  ^ clk        |
     +-----------------------------------------------+
                              y  (fed back)
```

- The **state register** is flip-flops ([Flip-flops in SystemVerilog](#/m3-reg-1)). Its Q outputs are the **current state**, written lowercase `y`. Physically, the state is the voltages on those Q wires.
- The **next-state logic** is combinational. From the inputs and `y` it computes the **next state**, written capital `Y`. `Y` sits on the D pins, waiting.
- At each rising edge the register copies `Y` into `y`. Then the logic computes a new `Y` from the new `y`.
- The **output logic** computes the outputs from the state.

Worked example: the logic is just `Y = ~y`. After reset `y = 0`, so `Y = 1` waits on D. Edge: `y = 1`, so now `Y = 0`. Edge: `y = 0`. The state goes 0, 1, 0, 1: one flip each edge. Here it is in the course's style, the one Lab 5 calls `fsm_gates`:

```systemverilog
module div2(input logic clk, reset, output logic z);
  logic y, Y;                  // current state, next state
  always_ff @(posedge clk)     // state register
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = ~y;               // next-state logic
  assign z = y;                // output logic
endmodule
```

The `if (reset)` line is the synchronous reset from [Enable and reset](#/m3-reg-3). Every FSM needs one: as [Shift registers and counters](#/m3-reg-5) showed, a flip-flop starts as `x` in simulation and `~x` stays `x`, so the reset is what puts the machine in its start state. `z` is a clock at half the frequency, so this circuit is called a divide-by-two counter.

```quiz
`div2` has a loop: `y` goes through an inverter to `Y`, and `Y` comes back as `y`. A single inverter in a loop is an odd ring, and [The ring oscillator](#/m1-time-2) showed that an odd ring never settles. Why does `div2` change only once per clock cycle?

- [ ] The inverter has zero delay here, so the loop has no time to oscillate. :: A zero-delay odd loop is worse, not better: it can't settle at all. Something else breaks the loop.
- [x] The flip-flop passes `Y` to `y` only at an edge, never in between.
- [ ] The reset holds `y` at 0, and that stops the loop from changing state. :: Reset acts only while `reset = 1`, at the start. After that `y` changes every cycle.
- [ ] The flip-flop is a second inverter, so the loop is really an even ring. :: A D flip-flop copies D to Q. It does not invert, so the loop still has one inversion.

> Between edges the flip-flop's Q holds still, whatever D does. So `Y = ~y` settles to one value and waits. At the edge, `y` takes it, and `Y` flips once more and waits again. A loop through a register changes once per edge. That is the rule for synchronous circuits from [Synchronous design](#/m3-reg-2).
```

```code
title: Three separate parts
lang: sv
hint: The state `y` must still go 0, 1, 0, 1, ... from reset. Only what the machine shows on `z` changes.
hint: The output logic is the last `assign`. In state 0 it must give 1, and in state 1 it must give 0.
hint: `assign z = ~y;` (leave the reset and `Y = ~y` alone)
This version of `div2` must show `z = 1` right after reset, then 0, 1, 0, ... at the following edges. The state register and the next-state logic are already right: the state must still reset to 0 and flip at every edge. Change only the output logic. (The check also looks at the state `y` inside your module.)

~~~starter
module div2_inv(input logic clk, reset, output logic z);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = ~y;
  assign z = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, z;
logic [1:6] zs = 6'b010101;
div2_inv dut(.clk(clk), .reset(reset), .z(z));
initial begin
  reset = 1;
  @(posedge clk); #1 `CHECK("after the reset edge: z", z, 1'b1)
  `CHECK("after the reset edge: state y", dut.y, 1'b0)
  reset = 0;
  for (int i = 1; i <= 6; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("edge %0d after reset: z", i), z, zs[i])
    `CHECK($sformatf("edge %0d after reset: state y", i), dut.y, ~zs[i])
  end
  $finish;
end
~~~
~~~solution
module div2_inv(input logic clk, reset, output logic z);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = ~y;
  assign z = ~y;
endmodule
~~~
```

## Step 2: The simplest FSM is a flip-flop

Lecture 8's first example (Ch3B slide 3) is a 1-bit up/down counter. It has one input, `up`, and one output, the count. If `up = 1` it counts up, if `up = 0` it counts down. It **saturates**: it stays at 1 instead of going above 1, and stays at 0 instead of going below 0.

Trace it, one row per rising edge:

| edge | `up` at the edge | count before | count after |
| --- | --- | --- | --- |
| 1 | 0 | 0 | 0 (can't go below 0) |
| 2 | 1 | 0 | 1 |
| 3 | 1 | 1 | 1 (can't go above 1) |
| 4 | 0 | 1 | 0 |

Look at the last column: the new count is always just `up`. That is a D flip-flop with D = `up`. The instructor asked the class what this machine was, and the answer was "it's a D flip flop ... pretty stupid, right?" It is still a real FSM: two states (count 0 and count 1), and the input decides the next one. So in the FSM style, the next-state logic is one wire: `Y = up`.

```code
title: The 1-bit saturating counter
lang: sv
hint: In every row of the table above, the count after the edge equals `up`.
hint: The next-state logic is a single wire from `up` to `Y`. The output is the state.
hint: `assign Y = up;` and `assign count = y;`
From Lecture 8 (Oct 6): write `updown1`, the 1-bit saturating up/down counter, in the FSM style. The state register is given.

~~~starter
module updown1(input logic clk, reset, up, output logic count);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = y;
  assign count = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, up, count;
logic [1:8] ups = 8'b01101001;
logic [1:8] cs  = 8'b01101001;
updown1 dut(.clk(clk), .reset(reset), .up(up), .count(count));
initial begin
  reset = 1; up = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: count", count, 1'b0)
  for (int i = 1; i <= 8; i++) begin
    up = ups[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (up=%b): count", i, ups[i]), count, cs[i])
  end
  $finish;
end
~~~
~~~solution
module updown1(input logic clk, reset, up, output logic count);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = up;
  assign count = y;
endmodule
~~~
```

```quiz
In the lecture, the first version drawn on the board had a slip: at count 1 with `up = 1`, the counter went back to 0 (it wrapped around) instead of staying at 1. A student caught it. Is that wrapping version still a D flip-flop with D = `up`?

- [ ] Yes, because the next count still only depends on `up`. :: Check the wrapping row: count 1, `up = 1` gives 0. With count 0, `up = 1` gives 1. Same `up`, different next counts, so `up` alone can't decide.
- [x] No: at count 1 with `up = 1` the next count is 0, not `up`.
- [ ] Yes, because a 1-bit counter can only ever be a D flip-flop. :: A 1-bit machine can do other things. The next step shows one that flips when its input is 1.
- [ ] No, because a wrapping counter needs two bits of state. :: Wrapping from 1 back to 0 still needs only the two values 0 and 1, so one bit is enough.

> Saturating: the next count is `up` in every row. Wrapping: from count 1, `up = 1` gives 0, so the next count also depends on the current count. Changing what happens on one arrow changed the circuit. In that version, `up = 1` always flips the count: that is the T flip-flop, coming next.
```

## Step 3: Reading a state diagram

A **state diagram** draws an FSM as bubbles and arrows. Here is Lecture 8's Example 0, the **T flip-flop**: input `T`, output `Q`. When `T = 1` it toggles (flips) at the edge. When `T = 0` it holds. You wrote it as a register in [Shift registers and counters](#/m3-reg-5); here it is read as an FSM.

```text
                        T=1
   reset ───> ( A* / 0 ) ─────────> ( B / 1 )
                │    ^  <─────────    │    ^
                └────┘      T=1       └────┘
                 T=0                   T=0
```

How to read it:

- Each bubble is a state. `A / 0` means "in state A, the output is 0". Writing the output inside the bubble means it depends only on the state.
- `*` and the arrow marked `reset` show the start state. The instructor always draws both.
- Each arrow is labelled with an input value. At the next rising edge, the machine follows the arrow whose label matches the input. An arrow back to the same bubble means "stay".

Trace `T = 1, 0, 1, 1` from reset:

| edge | `T` | state after | `Q` after |
| --- | --- | --- | --- |
| 1 | 1 | B | 1 |
| 2 | 0 | B | 1 |
| 3 | 1 | A | 0 |
| 4 | 1 | B | 1 |

```quiz
Start the T flip-flop from reset and apply `T = 0, 1, 1, 1, 0`, one value per edge. Type `Q` after each of the five edges, as five bits.

= 01011
hint: Edge 1 has `T = 0`, so the machine stays in A, and Q = 0.
hint: Then T = 1 three times: A to B, B to A, A to B. The last T = 0 keeps it in B.

> A (T=0, stay) gives 0. Then three toggles: B (1), A (0), B (1). Then T = 0 holds B (1). So Q = 0, 1, 0, 1, 1.
```

To build it, give each state a binary code: A = 0, B = 1. Then the output `Q` is just the state bit `y`, with no gate.

```code
title: The T flip-flop as an FSM
lang: sv
hint: When `t = 0` the next state equals `y`. When `t = 1` it is the opposite of `y`.
hint: One gate keeps a bit when its other input is 0 and flips it when the other input is 1. You met it in [Gates with three or more inputs](#/m1-gate-4) as odd parity.
hint: `assign Y = t ^ y;`
From Lecture 8 (Oct 6): write the next-state logic of `tff_fsm` so that it follows the diagram above (A = 0, B = 1).

~~~starter
module tff_fsm(input logic clk, reset, t, output logic q);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = y;
  assign q = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, t, q;
logic [1:8] ts = 8'b11010011;
logic [1:8] qs = 8'b10011101;
tff_fsm dut(.clk(clk), .reset(reset), .t(t), .q(q));
initial begin
  reset = 1; t = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 1'b0)
  for (int i = 1; i <= 8; i++) begin
    t = ts[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (t=%b): q", i, ts[i]), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module tff_fsm(input logic clk, reset, t, output logic q);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = t ^ y;
  assign q = y;
endmodule
~~~
```

## Step 4: Every state needs one exit for every input

The instructor checks every diagram with one rule (Lecture 8): **for every state, and every possible input value, exactly one arrow leaves.**

- **Missing arrow.** The hardware still goes somewhere, because the gates always compute some `Y`. But nobody chose where. In Lecture 9 he said it goes "to some phantom state and do some phantom thing".
- **Two arrows for the same input.** Then the diagram doesn't say which one to take. "Don't create ambiguity."

With two inputs, each state must cover four input combinations. One arrow may cover several. Here is a 1-bit register with an enable, drawn as an FSM (the enable is from [Enable and reset](#/m3-reg-3)). Inputs `en` and `d`; the state is the stored bit.

```text
                          en=1, d=1
   reset ───> ( A* / 0 ) ───────────> ( B / 1 )
                │    ^   <───────────   │    ^
                └────┘    en=1, d=0     └────┘
            en=0, or d=0            en=0, or d=1
```

Check state A: `en=0, d=0` and `en=0, d=1` and `en=1, d=0` all match the loop "en=0, or d=0". `en=1, d=1` matches the arrow to B. Each of the four matches exactly one arrow. State B checks the same way.

```quiz
Three students drew the Moore machine "z = 1 when the input `w` was 1 at the last two edges". Each line lists one state's arrows.

~~~text
Machine P                 Machine Q                 Machine R
A*/0: w=0->A  w=1->B      A*/0: w=0->A  w=1->B      A*/0: w=0->A  w=1->B
B /0: w=1->C              B /0: w=0->A  w=1->C      B /0: w=0->A  w=1->C
C /1: w=0->A  w=1->C      C /1: w=0->A  any w->C    C /1: w=0->A  w=1->C
~~~

Which machine follows the rule?

- [ ] P, because a state with no arrow for `w=0` simply stays where it is. :: A missing arrow does not mean "stay". The gates send the machine somewhere that nobody chose. B needs a `w=0` arrow.
- [ ] Q, because the arrow labelled "any w" makes sure state C is covered. :: In C, `w=0` now matches two arrows: to A and "any w" to C. That is the ambiguity the rule forbids.
- [x] R: every state has one arrow for `w=0` and one for `w=1`.
- [ ] All three, because the hardware will pick one of the arrows anyway. :: The hardware will do *something*, but the diagram is the specification. P leaves a case out and Q gives two answers for one case.

> Go state by state and input by input. P's state B has nothing for `w=0` (missing). Q's state C has two arrows that both match `w=0` (overlap). R covers both input values once in every state. Lecture 8 builds exactly machine R; you will meet it again in [Next-state equations with K-maps](#/m3-fsm-3).
```

```code
title: The enabled register as an FSM
lang: sv
hint: When `en = 0` the machine stays: `Y` is `y`. When `en = 1` it goes to the state named by `d`: `Y` is `d`.
hint: That is a 2:1 mux with `en` as the select, as in [Multiplexers](#/m2-block-1).
hint: `assign Y = en ? d : y;` (or `(en & d) | (~en & y)`)
Write the next-state logic of `enreg_fsm` from the diagram above (A = 0, B = 1, so `q` is the state bit).

~~~starter
module enreg_fsm(input logic clk, reset, en, d, output logic q);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = d;
  assign q = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, en, d, q;
logic [1:8] ens = 8'b10010101;
logic [1:8] ds  = 8'b10101100;
logic [1:8] qs  = 8'b11100110;
enreg_fsm dut(.clk(clk), .reset(reset), .en(en), .d(d), .q(q));
initial begin
  reset = 1; en = 0; d = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 1'b0)
  for (int i = 1; i <= 8; i++) begin
    en = ens[i]; d = ds[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (en=%b d=%b): q", i, ens[i], ds[i]), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module enreg_fsm(input logic clk, reset, en, d, output logic q);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = en ? d : y;
  assign q = y;
endmodule
~~~
```

## Step 5: Put it together

The course designs every FSM in the same 8 steps (Lecture 8, Ch3B slide 7):

1. inputs and outputs, 2. state diagram, 3. state table, 4. state minimization (skipped for small FSMs in this course), 5. state assignment (a binary code per state), 6. encoded state table, 7. equations, 8. schematic.

So far you did steps 1, 2, 5 and 7 with the equation handed to you. [State tables and state encoding](#/m3-fsm-2) and [Next-state equations with K-maps](#/m3-fsm-3) fill in the rest. Here is a small one from words.

**A sticky detector.** Input `w`, output `z`. After reset `z = 0`. Once `w` has been 1 at a rising edge, `z` becomes 1 and stays 1 until the next reset.

- Step 1: input `w`, output `z`.
- Step 2: two states. A (nothing seen yet) outputs 0; B (seen a 1) outputs 1. A: `w=0` stays, `w=1` goes to B. B: one arrow back to itself, labelled "any w", because nothing gets it out.

```text
                        w=1
   reset ───> ( A* / 0 ) ─────> ( B / 1 )
                │    ^            │    ^
                └────┘            └────┘
                 w=0               any w
```

- Step 5: A = 0, B = 1, so `z = y`.

```quiz
Make the next-state truth table of the sticky detector. Type `Y` for the four rows `(y, w)` = 00, 01, 10, 11, in that order.

= 0111
hint: Row `y=0, w=0` is state A with `w = 0`: it stays in A, so Y = 0.
hint: From state B (`y = 1`) the machine stays in B whatever `w` is.

> In A, the next state is B only when `w = 1`: rows 00 → 0 and 01 → 1. In B it stays in B: rows 10 → 1 and 11 → 1. The column 0111 is 1 when `y` is 1 or `w` is 1: `Y = w | y`.
```

```code
title: The sticky detector
lang: sv
hint: Read the column 0111 you just typed: Y is 1 when `y` is 1 **or** `w` is 1.
hint: The output is the state bit, because B = 1.
hint: `assign Y = w | y;` and `assign z = y;`
Write `sticky` in the FSM style. The state register is given. The check also reads `z` in the middle of each cycle, just after `w` changes: a Moore output must not move until the edge.

~~~starter
module sticky(input logic clk, reset, w, output logic z);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = w;
  assign z = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, w, z;
logic [1:7] ws = 7'b0010010;
logic [1:7] zs = 7'b0011111;
sticky dut(.clk(clk), .reset(reset), .w(w), .z(z));
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: z", z, 1'b0)
  for (int i = 1; i <= 7; i++) begin
    w = ws[i];
    #1 `CHECK($sformatf("cycle %0d, w=%b just set, before the edge: z", i, ws[i]), z, i == 1 ? 1'b0 : zs[i-1])
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (w=%b): z", i, ws[i]), z, zs[i])
  end
  reset = 1;
  @(posedge clk); #1 `CHECK("reset again: z", z, 1'b0)
  $finish;
end
~~~
~~~solution
module sticky(input logic clk, reset, w, output logic z);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = w | y;
  assign z = y;
endmodule
~~~
```

## Recap

- An FSM is a state register (flip-flops holding the current state `y`), next-state logic (computing `Y` from the inputs and `y`) and output logic. At each rising edge, `y` takes `Y`.
- The loop through the register changes once per edge, so it doesn't oscillate. The reset gives it a known start state.
- In a Moore state diagram, `A / 0` means "in A the output is 0", `*` and the reset arrow mark the start, and each arrow is labelled with the input value that takes it.
- Every state needs exactly one exit for every input value: no missing arrows, no overlapping ones.
- The course's 8 steps: inputs and outputs, diagram, table, minimization (skipped), state assignment, encoded table, equations, schematic.
