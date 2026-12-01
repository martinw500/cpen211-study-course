# Moore and Mealy machines

```video
0_OZKWdCixw | Mealy and Moore State Machines (Part 1) · Neso Academy · 10 min
```

By the end of this lesson you can tell a Moore machine from a Mealy machine, draw Mealy outputs on the arrows, predict when each one's output changes, and say what each kind is good for.

## Step 1: One extra wire

Every FSM so far was a **Moore machine**: its outputs depend only on the current state. A **Mealy machine** lets the outputs depend on the state **and the inputs right now**. In the block diagram that is one extra wire, from the inputs into the output logic:

```text
Moore:  inputs ─> next-state logic ─> state register ─y─> output logic ─> outputs

Mealy:  inputs ─> next-state logic ─> state register ─y─> output logic ─> outputs
          │                                                   ^
          └───────────────────────────────────────────────────┘
```

What that means on the wires: a Moore output can change only just after a clock edge, because only then does the state change. A Mealy output can also change **in the middle of a cycle**, the moment an input changes, with no edge needed.

In a Mealy diagram the outputs move from the bubbles to the arrows. `w=1/z=1` on an arrow means "when the input is `w=1`, the output is `z=1` right now, and at the next edge follow this arrow".

```systemverilog
assign z = y[1];          // Moore: state bits only
assign z = w & y;         // Mealy: uses the input w
```

```quiz
Which output makes the machine a Mealy machine? (`y` is the state register's output, `go` is an input.)

- [ ] `assign led = y[1] & ~y[0];`, because it uses gates instead of a plain wire. :: Gates are fine in a Moore machine. What matters is what the gates read: here, state bits only.
- [x] `assign led = y[0] & go;`, because it reads the input `go` directly.
- [ ] `assign led = y[0];`, because the state was set from `go` at the last edge. :: Every state depends on past inputs. Moore means the output reads only the state, and this one does.
- [ ] None of them, because the output is assigned outside the `always_ff` block. :: Moore outputs are also assigned outside the `always_ff`. The question is only whether an input appears in the output logic.

> Moore or Mealy depends only on the output logic's inputs. If it reads an FSM input directly, it's Mealy, and that output can change in the middle of a cycle when the input changes.
```

Mealy outputs need a new kind of check. The check sets the input just after an edge, waits `#1`, and reads the output **before** the next edge.

```code
title: A Mealy output on the T flip-flop
lang: sv
hint: `p` should be 1 when the machine is in B (`y = 1`) and `t = 1` right now.
hint: It reads an input, so it is a Mealy output: AND the state bit with `t`.
hint: `assign p = t & y;`
The T flip-flop from [What an FSM is](#/m3-fsm-1) is given. Add a Mealy output `p`: during a cycle, `p` is 1 when the machine is in B and `t = 1`, meaning "the next edge will take it back to A".

~~~starter
module tff_p(input logic clk, reset, t, output logic q, p);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = t ^ y;
  assign q = y;
  assign p = y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, t, q, p;
logic [1:8] ts = 8'b10110011;
logic [1:8] ps = 8'b00100010;
logic [1:8] qs = 8'b11011101;
tff_p dut(.clk(clk), .reset(reset), .t(t), .q(q), .p(p));
initial begin
  reset = 1; t = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 8; i++) begin
    t = ts[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (t=%b): p", i, ts[i]), p, ps[i])
    @(posedge clk); #1 `CHECK($sformatf("after edge %0d: q", i), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module tff_p(input logic clk, reset, t, output logic q, p);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = t ^ y;
  assign q = y;
  assign p = t & y;
endmodule
~~~
```

## Step 2: Two 1s in a row, Mealy style

Lecture 9 (Oct 8) redid the "two 1s in a row" detector as a Mealy machine. Input `w`, output `z`: `z = 1` when `w` is 1 now and was 1 at the last edge.

Build it state by state, as the instructor did:

- A* (no 1 seen): `w=0/z=0` stay in A. `w=1/z=0` go to B: one 1 is not enough yet.
- B (last input was 1): `w=0/z=0` back to A. `w=1/z=1`: that's the second 1, so output 1 **right now**, and go to C.
- C (two 1s seen): `w=0/z=0` to A. `w=1/z=1` ... to where? C behaves exactly like B.

B and C have the same arrows and the same outputs, so they are one state. He merged them: "If b and C were actually the same state ... I can merge B and C." Two states are enough:

```text
                 w=1/z=0
 reset ─> ( A* ) ────────> ( B ) ──┐
           │ ^ ^             │ ^   │ w=1/z=1
           └─┘ └─────────────┘ └───┘
      w=0/z=0      w=0/z=0
```

The table now has an output column for each input value, because `z` depends on `w`:

```text
current | next state | output z
state   | w=0   w=1  | w=0  w=1
  A*    |  A     B   |  0    0
  B     |  A     B   |  0    1
```

With A = 0 and B = 1: `Y = w` and `z = w·y`. One flip-flop and one AND gate. "The flip flop captures the previous input. If the new input's a one and the previous a one, the output's a one."

```quiz
Why could states B and C be merged into one?

- [ ] Because they both output 1, so they look the same from the outside. :: In the Mealy machine neither state has an output of its own; outputs sit on arrows. And B's `w=1` arrow outputs 1 too.
- [x] Because they give the same output and next state for every input.
- [ ] Because a Mealy machine may only have two states, one per output value. :: A Mealy machine can have many states. The serial adder and the detectors in the next lesson need more.
- [ ] Because C was only reachable from B, so the two were always visited together. :: Being reachable from B is not enough. What matters is that they react identically to every input.

> Two states can be merged when no input sequence can tell them apart: same output and same next state for every input. B and C both go to A with `z=0` on `w=0`, and both stay (B/C) with `z=1` on `w=1`.
```

```code
title: Two 1s in a row (Mealy)
lang: sv
hint: The next state is just the current input: B means "the last input was 1".
hint: `z` is 1 when the last input was 1 (`y`) and this one is too (`w`).
hint: `assign Y = w;` and `assign z = w & y;`
From Lecture 9 (Oct 8): write `two_ones_mealy`. The check reads `z` in the middle of each cycle, before the edge.

~~~starter
module two_ones_mealy(input logic clk, reset, w, output logic z);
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
logic [1:9] ws = 9'b110111001;
logic [1:9] zs = 9'b010011000;
two_ones_mealy dut(.clk(clk), .reset(reset), .w(w), .z(z));
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 9; i++) begin
    w = ws[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (w=%b): z", i, ws[i]), z, zs[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module two_ones_mealy(input logic clk, reset, w, output logic z);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = w;
  assign z = w & y;
endmodule
~~~
```

## Step 3: A Mealy machine answers a cycle earlier

Put the Moore detector from [Next-state equations with K-maps](#/m3-fsm-3) and this Mealy one side by side. Both see `w` go to 1 at t = 6 and back to 0 at t = 26. Rising edges are at t = 5, 15, 25, 35.

```text
time     0    5    10   15   20   25   30   35   40
clk      _____‾‾‾‾‾_____‾‾‾‾‾_____‾‾‾‾‾_____‾‾‾‾‾_____
w        ______‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾___________________
Mealy z  _______________‾‾‾‾‾‾‾‾‾‾‾___________________
Moore z  _________________________‾‾‾‾‾‾‾‾‾‾__________
```

- t = 15: the first 1 is stored. The Mealy machine is now in B, and `w` is still 1, so `z = w·y = 1` at once. That's the cycle in which the second 1 is on the wire.
- t = 25: the Moore machine stores the second 1, enters C, and only now outputs 1, one cycle later.
- t = 26: `w` drops. The Mealy `z` drops with it, mid-cycle. The Moore `z` waits for the edge at 35.

In Lecture 9: "it outputs a one a clock cycle in advance. And that's why this can help you accomplish a job in fewer clock cycles."

```quiz
In the diagram, `w` rises at t = 6, but the Mealy `z` stays 0 until t = 15. Why doesn't it rise at t = 6?

- [ ] Because a Mealy output can only change at a clock edge, like a Moore output. :: It changes mid-cycle at t = 26, when `w` falls. A Mealy output follows its inputs at any time.
- [x] Because at t = 6 the machine is in A, so `z = w·y` stays 0.
- [ ] Because the AND gate needs a full clock cycle to react to its new input. :: A gate reacts in its propagation delay, a tiny fraction of a cycle. The 0 has a logical reason.
- [ ] Because `w` must stay 1 for a whole cycle before any output may change. :: No rule like that exists. `z` reads `w` directly.

> `z = w·y`. From t = 6 to 15, `w = 1` but `y = 0` (state A: no earlier 1 has been stored), so `z = 0`. At t = 15 the edge stores the 1 (`y = 1`) while `w` is still 1, so `z` goes to 1. The rise lines up with the edge only because that's when `y` changed.
```

If you put a flip-flop on the Mealy output, it comes out one cycle later, exactly like the Moore output. The flip-flop's bit is then part of the state, and the output reads only state bits, so the result is a Moore machine.

```code
title: Both answers at once
lang: sv
hint: `zmealy` is the Mealy output from Step 2. `zmoore` is a flip-flop that stores `zmealy` at each edge (reset it to 0).
hint: Add a second `always_ff` (or add a line to the first) for `zmoore`. Use `<=` as always.
hint: `assign zmealy = w & y;` and `always_ff @(posedge clk) if (reset) zmoore <= 0; else zmoore <= zmealy;`
Write `both`: the Mealy detector's output `zmealy`, and a Moore output `zmoore` made by registering `zmealy`. The check reads `zmealy` before each edge and `zmoore` after it.

~~~starter
module both(input logic clk, reset, w, output logic zmealy, zmoore);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = w;
  assign zmealy = 1'b0;
  assign zmoore = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, w, zmealy, zmoore;
logic [1:9] ws  = 9'b110111001;
logic [1:9] zms = 9'b010011000;
both dut(.clk(clk), .reset(reset), .w(w), .zmealy(zmealy), .zmoore(zmoore));
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: zmoore", zmoore, 1'b0)
  for (int i = 1; i <= 9; i++) begin
    w = ws[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (w=%b): zmealy", i, ws[i]), zmealy, zms[i])
    @(posedge clk); #1 `CHECK($sformatf("after edge %0d: zmoore", i), zmoore, zms[i])
  end
  $finish;
end
~~~
~~~solution
module both(input logic clk, reset, w, output logic zmealy, zmoore);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = w;
  assign zmealy = w & y;
  always_ff @(posedge clk)
    if (reset) zmoore <= 0;
    else       zmoore <= zmealy;
endmodule
~~~
```

## Step 4: Which one to use?

Neither is always better. The course's summary (Ch3B slides 16 and 20, Lecture 9):

| | Moore | Mealy |
| --- | --- | --- |
| states | usually more ("a Moore machine has more states") | usually fewer |
| when the output answers | one cycle after the input | in the same cycle |
| output glitches | glitch-free: it comes from flip-flops | glitches when the inputs glitch |
| logic | often simpler, faster clock | often more complex |

Why more states? A Moore state has one fixed output, so "I need to go to a state just for one, and I need to go to another state just for zero." A Mealy state can give either output, depending on the input.

Why glitches? A Mealy output is a wire from the inputs through gates. If `w` has a short glitch mid-cycle, as in [Glitches](#/m2-block-5), `z = w·y` passes it straight to the output. A Moore output comes from the state register, which only changes at edges.

A classic Mealy machine is a **rising-edge detector**: output 1 in the cycle where `w` is 1 but was 0 at the last edge. Mealy needs 2 states (the flip-flop remembers last `w`). A Moore version needs 3 (low, just rose, still high), and answers a cycle later. You will need this one for buttons in Unit 4.

```quiz
A designer wants the output to drive a counter's enable input, and the input `w` comes from noisy logic that sometimes glitches between edges. Which reason best supports a Moore machine here?

- [ ] Moore machines need fewer states, so there is less logic to glitch. :: It's the other way round: Moore usually needs more states. The reason is about where the output comes from.
- [ ] Moore outputs answer in the same cycle, which hides the glitch. :: Moore answers a cycle later. Mealy answers in the same cycle.
- [x] Its output comes from flip-flops, so a glitch on `w` never reaches it.
- [ ] A Mealy output can't drive an enable, because enables must be registered. :: A Mealy output can drive an enable. The risk is that its glitches reach whatever it drives.

> A Moore output depends only on the state, and the state changes only at edges. A glitch on `w` between edges may disturb the next-state logic for a moment, but the register ignores it unless it is still there at the edge. A Mealy output passes the glitch straight through.
```

```code
title: A rising-edge detector
lang: sv
hint: Store the last `w` in the state register: `Y = w`.
hint: The output is 1 when `w` is 1 now and the stored value `y` is 0.
hint: `assign Y = w;` and `assign rise = w & ~y;`
Write `rise_det`, a 2-state Mealy machine. During each cycle, `rise` is 1 when `w` is 1 now and was 0 at the last edge (after reset, count the past as 0).

~~~starter
module rise_det(input logic clk, reset, w, output logic rise);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = w;
  assign rise = w;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, w, rise;
logic [1:10] ws = 10'b0111010011;
logic [1:10] rs = 10'b0100010010;
rise_det dut(.clk(clk), .reset(reset), .w(w), .rise(rise));
initial begin
  reset = 1; w = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 10; i++) begin
    w = ws[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (w=%b): rise", i, ws[i]), rise, rs[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module rise_det(input logic clk, reset, w, output logic rise);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = w;
  assign rise = w & ~y;
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 3.23 (the textbook has a solution): "Describe in words what the state machine in Figure 3.70 does. Using binary state encodings, complete a state transition table and output table for the FSM. Write Boolean equations for the next state and output and sketch a schematic of the FSM."

Figure 3.70, redrawn. Inputs `A`, `B`; output `Q`. `A'` means `A = 0`, and `A'+B'` means "A is 0 or B is 0".

```text
                     A/0              B/0
 reset ─> ( S0* ) ───────> ( S1 ) ───────> ( S2 ) ──┐
           │ ^ ^             │               │ ^    │ AB/1
           └─┘ │             │ B'/0          │ └────┘
          A'/0 ├─────────────┘               │ A'+B'/0
               └─────────────────────────────┘
```

From DDCA Exercise 3.29: "Your company, Detect-o-rama, would like to design an FSM that takes two inputs, A and B, and generates one output, Z. The output in cycle n, Zn, is either the Boolean AND or OR of the corresponding input An and the previous input An−1, depending on the other input, Bn:

Zn = An An−1 if Bn = 0
Zn = An + An−1 if Bn = 1

(a) Sketch the waveform for Z, given the inputs shown in Figure 3.71. (b) Is this FSM a Moore or a Mealy machine? (c) Design the FSM. Show your state transition diagram, encoded state transition table, next state and output equations, and schematic."

```quiz
Which of these are Mealy machines? Select all that apply.

- [x] The machine in Figure 3.70 (Exercise 3.23).
- [x] Detect-o-rama (Exercise 3.29).
- [x] The rising-edge detector from Step 4.
- [ ] The Moore "two 1s in a row" detector from the last lesson. :: Its output `z = y1` reads only a state bit. It answers a cycle after the second 1.
- [ ] The sticky detector from [What an FSM is](#/m3-fsm-1). :: Its output is the state bit `y`. Nothing reads `w` directly.

> Figure 3.70 writes its outputs on the arrows (`AB/1`), so `Q` depends on the inputs. Detect-o-rama's `Zn` uses `An`, the input in the *same* cycle; the textbook's answer to (b) is "a Mealy FSM because the output depends on the current value of the input as well as the current state". The edge detector reads `w` directly. The other two output state bits only.
```

Figure 3.71 as a table. Each value is the input at the end of the cycle, just before the next edge, and `A` was 0 before cycle 1. (In the figure, `A` rises late in cycle 6, so a Mealy `Z` would rise mid-cycle there too.)

```text
cycle  1  2  3  4  5  6  7  8
A      0  1  1  0  0  1  1  0
B      0  0  0  0  1  1  1  1
```

```quiz
From DDCA Exercise 3.29 (a): type `Z` for cycles 1 to 8 (8 bits).

= 00100111
hint: For each cycle, find `An−1`: the `A` of the cycle before.
hint: Cycles 1-4 have `B = 0`, so `Z` is `A AND A-previous`. Cycles 5-8 have `B = 1`, so `Z` is `A OR A-previous`.

> Cycles 1-4 (AND): 0·0 = 0, 1·0 = 0, 1·1 = 1, 0·1 = 0. Cycles 5-8 (OR): 0+0 = 0, 1+0 = 1, 1+1 = 1, 0+1 = 1. So Z = 00100111, which matches the textbook's waveform.
```

For (c), the textbook draws a 4-state machine, then notes a smaller design: store `A` in a flip-flop (`Aprev`) and pick AND or OR with `B`. That is a 2-state Mealy machine.

```code
title: From DDCA Exercise 3.29 (c)
lang: sv
hint: The state is just last cycle's `a`: `Y = a`, so `y` is `Aprev`.
hint: The output picks between `a & y` and `a | y` using `b`, like a mux.
hint: `assign Y = a;` and `assign z = b ? (a | y) : (a & y);`
Write `detectorama`: one flip-flop holding the previous `a`, and the Mealy output `z`. The check reads `z` before each edge.

~~~starter
module detectorama(input logic clk, reset, a, b, output logic z);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = a;
  assign z = a & y;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, b, z;
logic [1:10] as = 10'b1101001101;
logic [1:10] bs = 10'b0000111011;
logic [1:10] zs = 10'b0100101111;
detectorama dut(.clk(clk), .reset(reset), .a(a), .b(b), .z(z));
initial begin
  reset = 1; a = 0; b = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 10; i++) begin
    a = as[i]; b = bs[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (a=%b b=%b): z", i, as[i], bs[i]), z, zs[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module detectorama(input logic clk, reset, a, b, output logic z);
  logic y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 0;
    else       y <= Y;
  assign Y = a;
  assign z = b ? (a | y) : (a & y);
endmodule
~~~
```

Now Figure 3.70 itself. The textbook encodes S0 = 00, S1 = 01, S2 = 10 and gets, writing the state bits as `y1 y0`:

`Y1 = y1'·y0·B + y1·A·B`, `Y0 = y1'·y0'·A`, `Q = y1·A·B`.

In words: once it has seen `A` at one edge and `B` at the next, it reaches S2; there `Q` is 1 for as long as `A` and `B` are both 1, and it falls back to S0 the moment either drops.

```code
title: From DDCA Exercise 3.23
lang: sv
hint: Copy the three equations, with `y[1]` for `y1` and `~` for a prime.
hint: `Q` has no flip-flop of its own. It reads `a` and `b` directly, so the check reads it before each edge.
hint: `assign Y[1] = (~y[1] & y[0] & b) | (y[1] & a & b);` `assign Y[0] = ~y[1] & ~y[0] & a;` `assign q = y[1] & a & b;`
Write `ex3_23` from the equations above (S0 = 00, S1 = 01, S2 = 10).

~~~starter
module ex3_23(input logic clk, reset, a, b, output logic q);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = y[0] & b;
  assign Y[0] = ~y[1] & ~y[0] & a;
  assign q = y[1];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, b, q;
logic [1:10] as = 10'b1011110111;
logic [1:10] bs = 10'b0111011011;
logic [1:10] qs = 10'b0011000000;
ex3_23 dut(.clk(clk), .reset(reset), .a(a), .b(b), .q(q));
initial begin
  reset = 1; a = 0; b = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 10; i++) begin
    a = as[i]; b = bs[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (a=%b b=%b): q", i, as[i], bs[i]), q, qs[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module ex3_23(input logic clk, reset, a, b, output logic q);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  assign Y[1] = (~y[1] & y[0] & b) | (y[1] & a & b);
  assign Y[0] = ~y[1] & ~y[0] & a;
  assign q = y[1] & a & b;
endmodule
~~~
```

## Recap

- Moore: outputs depend only on the state, written inside the bubbles (`A/0`). Mealy: outputs depend on the state and the current inputs, written on the arrows (`w=1/z=1`).
- A Mealy output can change mid-cycle when an input changes, so checks read it `#1` after setting the input, before the edge.
- A Mealy machine usually needs fewer states and answers a cycle earlier. A Moore machine's outputs come from flip-flops, so they are glitch-free, and its logic is often simpler.
- Two states can be merged when they give the same outputs and next states for every input.
- Registering a Mealy output gives a Moore output, one cycle later.
