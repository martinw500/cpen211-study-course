# Crash 3: Memory, clocks and FSMs from zero

```video
bk9s_tmSF6c | DDCA Ch3 - Part 8: Introduction to Finite State Machines (FSMs) · Sarah Harris · 5 min
0_OZKWdCixw | Mealy and Moore State Machines (Part 1) · Neso Academy · 10 min
ENH-8zZLbK8 | How to Write an FSM in SystemVerilog (SystemVerilog Tutorial #1) · Charles Clayton · 6 min
2V41i4xVTZ8 | Setup, Hold, Propagation Delay, Timing Errors, Metastability in FPGA · nandland · 11 min
```

This lesson covers Module 3 from zero: how a circuit remembers, flip-flops and registers, writing clocked SystemVerilog, state machines, and the timing rules that decide how fast the clock can go.

## Step 1: How a circuit remembers

**Why we need memory.** The gates in Crash 2 forget. Change the inputs and the output changes, with no trace of what came before. But a counter must remember its count, and a game must remember the score. So we need circuits that hold a value.

**The trick: a loop.** Feed a gate's output back into its own input, through another gate, and the loop can hold itself in place. It works like a light switch that stays where you put it.

**The SR latch** is two NOR gates, each one's output feeding the other's input. It has two inputs: S (set) and R (reset).

| S | R | Q |
|---|---|---|
| 0 | 0 | keeps its old value |
| 1 | 0 | 1 (set) |
| 0 | 1 | 0 (reset) |
| 1 | 1 | not allowed: both outputs go to 0, and letting go of both at once gives an unpredictable result |

```figure
circuit
An SR latch. Q starts at 0. Click R back to 0 and Q holds. Then click S on and off: Q becomes 1 and stays 1.
in S R=1
Q = NOR R P
P = NOR S Q
label P "Q'"
out Q
```

**The D latch** adds a clock. It has a data input D and a clock input CLK:

- CLK = 1: the latch is **transparent**. Q follows D, like an open door.
- CLK = 0: the latch is **opaque**. Q holds whatever it had, like a closed door.

**The D flip-flop** is two D latches in a row: the first is open while CLK = 0 and the second while CLK = 1. They're never open at the same time, so data can't flow straight through. The result: **Q copies D only at the rising edge of CLK**, the moment CLK goes from 0 to 1, and holds that value the rest of the time. It's like taking a photo of D at each rising edge.

```figure
dff
A latch and a flip-flop watching the same D.
```

A **register** is several flip-flops sharing one clock. Together they store a whole number.

```quiz
A D latch and a D flip-flop get the same CLK and D below. D is 1 at the rising edge, then wiggles while the clock is high and ends at 0 before the clock falls. What does each one output at the line marked "here", just before the next rising edge?

~~~figure
wave
-
CLK: 0*4 1*12 0*8 1*2
D: 0*2 1*5 0*2 1*2 0*15
mark 4 edge
mark 23 here
~~~

- [ ] Both output 1, the value D had at the rising edge, because both of them only look at D at rising edges. :: That's the flip-flop. A latch is transparent the whole time the clock is high, so it follows every change.
- [x] The latch shows 0 (it followed D, then held); the flip-flop shows 1, the D at the edge.
- [ ] Both output 0, because both of them follow D while the clock is high and then keep the last value. :: The flip-flop's master latch is shut while the clock is high, so it ignores those changes.
- [ ] The flip-flop shows 0 and the latch shows 1, because latches hold their value and flip-flops follow D. :: Backwards. The latch is the transparent one; the flip-flop samples only at the edge.

> A latch is open for the whole high phase, so glitches pass through it. A flip-flop takes one snapshot per rising edge. That's why clocked circuits use flip-flops.
```

## Step 2: Clocked SystemVerilog

**A flip-flop in code.** `always_ff @(posedge clk)` means "do this at every rising edge of `clk`":

```systemverilog
always_ff @(posedge clk)      // runs once at every rising edge of clk
  q <= d;                     // a flip-flop (or a register, if q and d are buses)
```

**Enable and reset.** Two common extras:

- **Enable** (`en`): update only when `en` = 1. Otherwise keep the old value.
- **Reset**: jump to a known start value, such as 0. Without it, a flip-flop starts at whatever value it powered up with.

```systemverilog
always_ff @(posedge clk)
  if (reset)   q <= 0;        // reset is checked first: it wins
  else if (en) q <= d;        // load only when en = 1; otherwise q holds
```

- This reset is **synchronous**: it only acts at a clock edge. The course always uses this kind.
- Never make an enable by ANDing the clock with `en`. That makes extra clock edges at the wrong moments.
- An **active-low** reset, often called `resetn`, resets when it is 0, so the test is `if (~resetn)`. The board's keys read 0 when pressed.

**`<=` versus `=`** (a favourite test topic). Both set a value, but at different moments:

- `<=` (**nonblocking**): at the edge, every right-hand side is read first, using the **old** values. Then all the left-hand sides update together. The order of the lines doesn't matter.
- `=` (**blocking**): each line updates straight away, and the next line sees the new value, like normal code.
- The rule: **`always_ff` uses `<=`, and `always_comb` uses `=`.**

Example. Start with a = 1 and b = 2, and at an edge run `a <= b; b <= a;`. Both right sides are read first (b = 2, a = 1), then both update: a = 2 and b = 1. That's a real swap, like real flip-flops would do. With `=` instead, the first line sets a = 2, and the second line reads the *new* a, so b = 2. Both end up 2.

**Two common registers:**

- **Shift register:** `q <= {q[2:0], din};` moves every bit one place left at each edge, and puts `din` in at the bottom. (`{x, y}` joins buses side by side.)
- **Counter:** `q <= q + 1;` adds 1 at each edge.

```quiz
Start with `x = 3`, `y = 5`. One rising edge runs this block. What are `x` and `y` afterwards?

~~~systemverilog
always_ff @(posedge clk) begin
  x <= y;
  y <= x + y;
end
~~~

- [ ] x = 5 and y = 10, because `y <= x + y` uses the new x, which was just set to 5 on the line above. :: That's what `=` would do. With `<=`, every right side uses the values from *before* the edge.
- [x] x = 5 and y = 8, because both right sides use the old values: x gets 5, and y gets 3 + 5.
- [ ] x = 3 and y = 5, because nonblocking assignments don't take effect until the edge after this one. :: They take effect at this edge. They just all read the old values first.
- [ ] x = 8 and y = 5, because the two lines run in reverse order with nonblocking assignments. :: There's no reverse order. All right sides are read, then all updates happen together.

> Old values: x = 3, y = 5. New x = old y = 5. New y = old x + old y = 8. This pair of lines steps through Fibonacci numbers, one per edge.
```

## Step 3: Finite state machines (FSMs)

**What it's for.** Many circuits must do things in order: wait for a button, then do one thing, then another. A **finite state machine** (**FSM**) handles that. It is always in one of a fixed set of **states**, and it moves between them depending on its inputs.

Think of a turnstile. It has two states, locked and unlocked. A coin moves it to unlocked, and a push moves it back to locked.

**In hardware, an FSM is three parts:**

1. A **state register** (flip-flops) that remembers the current state.
2. **Next-state logic** (gates) that works out the next state from the current state and the inputs.
3. **Output logic** (gates) that works out the outputs.

At every rising edge, the state register takes the next state. A reset puts it in a known start state. Try it:

```figure
fsm
This machine outputs 1 after it sees 1, 0, 1. Set the input, then press Clock edge.
```

**Designing one on paper:**

1. Draw a **state diagram**: one bubble per state, and an arrow out of every state for every input value.
2. Write a **state table**: for each current state and input, the next state and the output.
3. Give each state a binary code. With k flip-flops you can name 2^k states, so N states need the smallest k with 2^k ≥ N. For example, 5 states need 3 flip-flops. (**One-hot** coding instead uses one flip-flop per state.)
4. Write the next-state bits and the outputs as equations (with K-maps), and draw the circuit.

**Moore versus Mealy.** Two ways to make outputs:

- **Moore:** the outputs depend only on the current state, and are written inside the bubble. Clean, but they react one clock edge later.
- **Mealy:** the outputs depend on the state *and* the current inputs, and are written on the arrows. They react straight away, often with fewer states.

**Finding the states.** Ask: "what do I need to remember about the past?" A detector for the input pattern `101` needs to remember one of: "nothing useful yet", "saw 1", or "saw 10". That's three states, plus a "found it" state for a Moore machine.

```quiz
An FSM has 6 states. What is the smallest number of flip-flops for a binary encoding, and for a one-hot encoding?

- [ ] Binary 6 and one-hot 3, because binary needs one flip-flop per state and one-hot packs them into bits. :: Backwards. One-hot is the one with a flip-flop per state; binary packs states into codes.
- [ ] Binary 2 and one-hot 6, because 2 bits give a code to each pair of states, and one-hot uses one per state. :: 2 bits give only 4 codes, too few for 6 states. You need 2^k ≥ 6.
- [x] Binary 3 and one-hot 6: 3 bits give 8 codes (enough for 6), and one-hot uses one flip-flop per state.
- [ ] Binary 6 and one-hot 6, because each state must have its own flip-flop whichever way you encode it. :: Binary encoding shares flip-flops between states through codes: 3 bits cover up to 8 states.

> Binary: smallest k with 2^k ≥ 6 is 3 (2^2 = 4 is too few). One-hot: 6 flip-flops, exactly one of them 1. One-hot uses more flip-flops but often simpler logic.
```

## Step 4: FSMs in SystemVerilog

Every FSM in this course is written with the same three blocks, one per part:

```systemverilog
typedef enum logic [1:0] {IDLE, GO, DONE} state_t;   // name the states
state_t state, next;

always_ff @(posedge clk)                // 1. state register
  if (reset) state <= IDLE;
  else       state <= next;

always_comb begin                        // 2. next-state logic
  next = state;                          //    default: stay (no latches)
  case (state)
    IDLE: if (start) next = GO;
    GO:   if (finished) next = DONE;
    DONE: next = IDLE;
    default: next = IDLE;
  endcase
end

assign busy = (state == GO);             // 3. output logic (Moore: state only)
```

- `typedef enum` gives the states names, so you write `IDLE` instead of `2'b00`.
- `next = state;` at the top of the `always_comb` means "stay where you are unless a line below says otherwise". It also stops latches from being built (Crash 2, Step 5).

**Buttons.** A 50 MHz clock ticks 50 million times a second, so one button press lasts millions of clock edges. An FSM that does something "while `btn` = 1" does it millions of times. The fix: do the action once, then go to a state that waits until the button is released.

**Controller and datapath.** Big designs split into two parts: an FSM that decides *when* things happen (by setting enables and clears), and a **datapath** of registers and counters that does the actual work.

```quiz
In the next-state block, a designer leaves out the line `next = state;` at the top, and the `IDLE` case has only `if (start) next = GO;`. What happens when the FSM is in IDLE and `start` is 0?

- [ ] It stays in IDLE, because a state with no arrow for an input always loops back to itself by default. :: In `always_comb`, nothing happens "by default". If no line sets `next`, the hardware has to remember it.
- [ ] It goes back to the reset state, because the `default:` line at the bottom of the case covers this input. :: `default:` only runs when `state` matches no label. Here `state` is IDLE, which does match.
- [x] `next` isn't set on that path, so the tool builds a latch to remember it: the design is no longer clean combinational logic.
- [ ] It jumps to GO anyway, because the only assignment in the IDLE case sets `next = GO` and nothing else exists. :: The `if` only runs that line when `start` is 1. When it's 0 the line is skipped.

> Every path through `always_comb` must set `next`. The default `next = state;` at the top means "stay unless an arrow says otherwise" and prevents the latch.
```

## Step 5: Timing: setup, hold, and how fast the clock can go

**The window around the edge.** A flip-flop takes its photo of D at the rising edge, but the photo takes a little time. D must hold still for a short window around the edge:

- **tsetup:** D must be steady this long *before* the edge.
- **thold:** D must stay steady this long *after* the edge.
- **tpcq** (clock-to-Q): Q has surely updated this long after the edge. **tccq** is the earliest Q might *start* changing.

**Between two registers.** At an edge, a new value leaves register 1, goes through some logic, and must arrive at register 2 before the *next* edge, with tsetup to spare:

```figure
setup
Drag the sliders until it breaks. (tpcq = 50 ps, tsetup = 50 ps)
```

**Setup constraint:** Tc ≥ tpcq + tpd + tsetup, where Tc is the clock period. The fastest clock is f = 1 / Tc.

Example: tpcq = 50 ps, tpd = 400 ps and tsetup = 50 ps give Tc ≥ 500 ps, so the clock can run at up to 2 GHz. If the circuit fails setup, slow the clock or make the slowest path faster.

**Hold constraint:** tccq + tcd > thold. The new value must not race through so fast that it changes register 2's input while register 2 is still taking its photo of the old one. **Tc is not in this rule, so slowing the clock can't fix a hold problem.** The fix is to add delay (buffers) on the fast path.

**Clock skew**, the clock arriving at different flip-flops at slightly different times, makes both rules harder to meet.

**Metastability.** An input from outside, such as a button, can change at any moment, even inside that window around the edge. Then the flip-flop can get stuck halfway between 0 and 1 for an unpredictable time. This is called **metastability**, like a ball balanced on top of a hill. The fix is a **synchronizer**: two flip-flops in a row. The first one gets a whole clock cycle to settle before the second one takes its photo. Failure becomes extremely unlikely, but never impossible.

```quiz
A circuit fails its hold-time check. The designer halves the clock frequency. What happens?

- [ ] The hold problem is fixed, because a slower clock gives every signal more time to settle before the next edge. :: More time per cycle helps *setup*. Hold is about the same edge, and Tc isn't in the hold constraint.
- [x] Nothing changes: hold has no Tc in it. Adding delay to the short path fixes it.
- [ ] The hold problem becomes a setup problem instead, because slowing the clock moves the edges closer together. :: Slowing the clock moves edges further apart, which only makes setup easier.
- [ ] The circuit now fails both checks, because a slower clock lowers the voltage and makes every gate slower. :: Clock speed doesn't change gate delays. And hold doesn't depend on the period at all.

> The hold constraint is tccq + tcd > thold. It compares delays measured from one single edge, so the period doesn't appear. Slowing the clock can always fix setup, never hold.
```

## Step 6: Test yourself with textbook questions

These come from your textbook (DDCA) unless the label says otherwise. Try each one before you open a hint. If you get most of them, move on to the next Crash lesson.

From DDCA Question 3.3 (the textbook has a solution): "What is the difference between a latch and a flip-flop? Under what circumstances is each one preferable?"

```quiz
Answer it in your own words first, then pick the option closest to yours.

- [ ] A latch copies D only at the clock edge; a flip-flop passes D while CLK is 1. Use latches with one clock. :: That has the two the wrong way round. The latch is the one that is open for the whole high phase.
- [x] A latch passes D while CLK is 1; a flip-flop copies D only at the edge. Use flip-flops with one clock.
- [ ] They behave the same, but a flip-flop needs more gates, so use latches wherever you can. :: They behave differently: a latch is open for the whole high phase, a flip-flop for an instant.
- [ ] A flip-flop stores two bits and a latch stores one, so use flip-flops when you need more. :: Each stores one bit. The difference is when they copy D.

> The textbook's answer: a latch lets D flow through to Q while the clock is high, and a flip-flop lets D through only at the clock edge. With a single clock, flip-flops are preferred: data moves exactly one step per edge. Latches are preferred in "two-phase" systems, which use two separate clocks. The textbook says the two clocks are there to avoid a kind of timing failure that the Timing unit covers later.
```

```quiz
From DDCA Exercise 4.50(c):

~~~systemverilog
module mux2(input  logic [3:0] d0, d1,
            input  logic       s,
            output logic [3:0] y);
  always @(posedge s)
    if (s) y <= d1;
    else   y <= d0;
endmodule
~~~

What is wrong?

- [ ] The `if` and the `else` each need a `begin ... end` around them. :: A single statement needs no `begin ... end`. The bug is in the sensitivity list.
- [ ] It needs a second block with `negedge s` for the `else` branch. :: The course never uses `negedge`, and a mux should not have edges at all.
- [x] `posedge s` makes `y` a register clocked by `s`; the `else` never runs.
- [ ] `y <= d1` must be `y = d1`; with that one change it works as a mux. :: With `=` the block would still only wake at a rising edge of `s`, so `y` would still be a register.

> A mux is combinational, but `@(posedge s)` wakes the block only when `s` rises, and then `s` is always 1, so `y <= d0` never runs. In the simulator, `y` stays `x` until `s` first rises, and stays at the old `d1` after `s` goes back to 0. Fix: `assign y = s ? d1 : d0;` (or `always_comb` with `=`).
```

```quiz
From DDCA Exercise 4.50(i):

~~~systemverilog
module floprsen(input  logic       clk,
                input  logic       reset,
                input  logic       set,
                input  logic [3:0] d,
                output logic [3:0] q);
  always_ff @(posedge clk, posedge reset)
    if (reset) q <= 0;
    else       q <= d;
  always @(set)
    if (set) q <= 1;
endmodule
~~~

What is the main error?

- [ ] `posedge reset` should be `negedge reset`, since reset is a level. :: Switching the edge doesn't help, and the course avoids both. The bigger bug is elsewhere.
- [x] `q` is assigned in two blocks. All of it belongs in one block.
- [ ] `q <= 0` should be `q <= 4'b0`, or the reset fails. :: `0` is extended to all four bits, so this reset works. It is not the error.
- [ ] The second block needs `always_ff` instead of `always`. :: Even with `always_ff`, two blocks would still drive the same register.

> A register has one D input, so one block must decide what it loads. Here two blocks fight over `q`. Course fix, with a synchronous reset: `always_ff @(posedge clk) if (reset) q <= 0; else if (set) q <= 4'b1111; else q <= d;`. (Note that `q <= 1` gives `0001`. If `set` should make every bit 1, write `4'b1111`.)
```

From DDCA Question 3.1 (the textbook has a solution): "Draw a state machine that can detect when it has received the serial input sequence 01010."

This is the 101 machine from Step 3, only longer. Ask "what have I seen so far that still matters?" The answer is always the longest ending of the input that is also a beginning of 01010. Name each state after it: R (nothing useful), `0`, `01`, `010`, `0101`, and `01010`, where the output is 1 (Moore). In the picture they are written s0, s01 and so on.

Each arrow asks: add the new bit to the end; what is the longest ending now that starts 01010?

- From `010`, a 1 makes `0101`: go to `0101`. A 0 makes `0100`: only the last `0` still matters, so go to `0`.
- From `01`, a 1 makes `011`. None of its endings (`1`, `11`, `011`) starts 01010, so go back to R.
- From `01010`, a 1 makes `...0101`, which is 4 bits of a new match. Go to `0101`, not R. This is an **overlap**: one input can count for two detections.

```figure
states
The 01010 detector. Press the buttons to feed it bits.
R*/0 : in=0 -> s0, in=1 -> R
s0/0 : in=0 -> s0, in=1 -> s01
s01/0 : in=0 -> s010, in=1 -> R
s010/0 : in=0 -> s0, in=1 -> s0101
s0101/0 : in=0 -> s01010, in=1 -> R
s01010/1 : in=0 -> s0, in=1 -> s0101
```

The question doesn't say whether detections may overlap. Here they may.

```quiz
Start from reset and feed `0, 1, 0, 1, 0, 1, 0`, one bit per edge. Type `z` after each of the seven edges.

= 0000101
hint: After the fifth bit the machine has seen 01010, so `z = 1` there.
hint: The sixth bit (1) takes `01010` to `0101`, not to R. Then a 0 completes another 01010.

> States: `0`, `01`, `010`, `0101`, `01010` (z=1), `0101`, `01010` (z=1). The last three bits plus the two before them form a second 01010 that shares "010" with the first. With the textbook's restart rule, the answer would be 0000100.
```

From DDCA Question 3.5 (the textbook has a solution): "Design an edge detector circuit. The output should go HIGH for one cycle after the input makes a 0 → 1 transition."

Use three states. S0: the input was low. S1: it just rose, so the output is 1, and the next edge always leaves S1. S2: it's still high, so wait for it to drop. This is also how you make one button press count once.

```code
title: From DDCA Question 3.5
lang: sv
hint: S0 leaves on `a = 1`. S1 always leaves: to S2 if `a` is still 1, to S0 if not. S2 leaves on `a = 0`.
hint: Only S1 outputs 1: `assign q = (state == S1);`
hint: `S0: if (a) nextstate = S1;` `S1: if (a) nextstate = S2; else nextstate = S0;` `S2: if (~a) nextstate = S0;`
Write `edge_moore`: `q` is 1 for exactly one cycle after `a` goes from 0 to 1, however long `a` stays 1. After reset, count `a` as having been 0.

~~~starter
module edge_moore(input logic clk, reset, a, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      default: nextstate = S0;
    endcase
  end

  assign q = a;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, q;
logic [1:12] as = 12'b101110011010;
logic [1:12] qs = 12'b101000010010;
edge_moore dut(.clk(clk), .reset(reset), .a(a), .q(q));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 1'b0)
  for (int i = 1; i <= 12; i++) begin
    a = as[i];
    #1 `CHECK($sformatf("cycle %0d, a just changed to %b: q must wait for the edge", i, as[i]), q, (i == 1) ? 1'b0 : qs[i-1])
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (a=%b): q", i, as[i]), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module edge_moore(input logic clk, reset, a, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      S0:      if (a) nextstate = S1;
      S1:      if (a) nextstate = S2;
               else   nextstate = S0;
      S2:      if (~a) nextstate = S0;
      default: nextstate = S0;
    endcase
  end

  assign q = (state == S1);
endmodule
~~~
```

From DDCA Question 3.2 (no solution in the textbook): "Design a serial (one bit at a time) two's complementer FSM with two inputs, Start and A, and one output, Q. A binary number of arbitrary length is provided to input A, starting with the least significant bit. The corresponding bit of the output appears at Q on the same cycle. Start is asserted for one cycle to initialize the FSM before the least significant bit is provided."

Negating in two's complement means "invert every bit, then add 1". Done one bit at a time from the LSB, that becomes a shortcut: **copy the bits up to and including the first 1, then invert every bit after it.** Example, 12 = 1100: the bits 0, 0 and the first 1 are copied (100), then the 1 above is inverted to 0: 0100 = 4, and 16 − 12 = 4.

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

Lecture 6 (Sep 29) used one example for both constraints: flip-flops with `tccq` = 30 ps, `tpcq` = 50 ps, `tsetup` = 60 ps and `thold` = 70 ps. Each logic gate has `tpd` = 35 ps and `tcd` = 25 ps. The longest path has three gates, and the shortest has one.

```quiz
From Lecture 6 (Sep 29): with the numbers above, what is the smallest clock period in ps that meets the setup constraint?

= 215
hint: `Tc >= tpcq + tpd + tsetup`, and the critical path has three gates.
hint: 50 + 3 x 35 + 60.

> 50 + 105 + 60 = 215 ps. In the lecture the instructor first added it up to 145 ps by mistake, and then corrected it to 215.
```

```quiz
From Lecture 6 (Sep 29): same circuit, the shortest path has one gate. Does the hold constraint `tccq + tcd > thold` hold?

- [ ] Yes: 30 + 25 = 55 ps, and that is more than the 50 ps of `tpcq`. :: `tpcq` is not in the hold constraint. The comparison is with `thold` = 70 ps.
- [ ] Yes, because the setup constraint is met at 215 ps. :: The two constraints are independent. A circuit can meet one and fail the other.
- [x] No: 30 + 25 = 55 ps, which is less than `thold` = 70 ps.
- [ ] It depends on the clock period, so more information is needed. :: The clock period is not in the hold constraint. Everything needed is given.

> New data can reach R2 55 ps after the edge, but R2 needs D unchanged until 70 ps. The hold constraint fails, and no clock speed fixes it.
```

From DDCA Exercise 3.33 (solution in the book): "Ben Bitdiddle has designed the circuit in Figure 3.74 to compute a registered four-input XOR function. Each two-input XOR gate has a propagation delay of 100 ps and a contamination delay of 55 ps. Each flip-flop has a setup time of 60 ps, a hold time of 20 ps, a clock-to-Q maximum delay of 70 ps, and a clock-to-Q minimum delay of 50 ps. (a) If there is no clock skew, what is the maximum operating frequency of the circuit?" Part (d): "Alyssa P. Hacker points out that she can redesign the combinational logic between the registers to be faster ... Her improved circuit also uses three two-input XORs, but they are arranged differently. What is her circuit? What is its maximum frequency if there is no clock skew?"

The "clock-to-Q maximum delay" is `tpcq`, and the minimum is `tccq`. Figure 3.74 chains the XORs: `((a ^ b) ^ c) ^ d`. The critical path goes through three XORs. Alyssa pairs them: `(a ^ b) ^ (c ^ d)`.

```figure
circuit
Ben's circuit (Figure 3.74, redrawn): the XORs in a chain
ra = REG "a" {reg}
rb = REG "b" {reg}
rc = REG "c" {reg}
rd = REG "d" {reg}
x1 = XOR ra rb
x2 = XOR x1 rc
x3 = XOR x2 rd
y = REG x3 {reg}
out y
```

```figure
circuit
Alyssa's circuit: the same three XORs, paired
ra = REG "a" {reg}
rb = REG "b" {reg}
rc = REG "c" {reg}
rd = REG "d" {reg}
x1 = XOR ra rb
x2 = XOR rc rd
x3 = XOR x1 x2
y = REG x3 {reg}
out y
```

```quiz
Why is Alyssa's arrangement faster, even though both circuits have three XOR gates?

- [ ] Three gates in a row cost less delay than three gates spread out. :: Gates in a row add up their delays. A row of three costs 3 × 100 ps.
- [ ] A pair like `(a ^ b)` can be skipped when `a` equals `b`, which saves time. :: Gates cannot skip work. Every XOR computes on every input, and the delay is the same for any value.
- [x] The first two XORs work at once, so the longest path has two gates.
- [ ] XOR gates run faster when both of their inputs come from other gates. :: A gate's delay does not depend on where its inputs come from.

> Delays add along a path, but gates side by side work in parallel. A balanced tree of four inputs has depth 2, so `tpd` = 200 ps. The chain has depth 3, so `tpd` = 300 ps.
```

## Recap

- A latch is transparent while its clock is high. A flip-flop copies D only at the rising edge. A register is many flip-flops on one clock.
- `always_ff @(posedge clk)` with `<=`: read all the old values, then update everything together. Check reset first, then enable.
- An FSM is a state register, next-state logic and output logic. N states need k flip-flops, with 2^k ≥ N. Moore outputs come from the state alone; Mealy outputs also use the inputs.
- In code: three blocks, `next = state;` first, a `default`, and a wait state for buttons.
- Setup: Tc ≥ tpcq + tpd + tsetup (fix by slowing the clock). Hold: tccq + tcd > thold (fix by adding delay). Pass outside inputs through two flip-flops.
- Next: [Crash 4: The parts of a computer](#/m8-crash-4).
