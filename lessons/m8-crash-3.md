# Crash 3: Memory, clocks and FSMs from zero

```video
bk9s_tmSF6c | DDCA Ch3 - Part 8: Introduction to Finite State Machines (FSMs) · Sarah Harris · 5 min
0_OZKWdCixw | Mealy and Moore State Machines (Part 1) · Neso Academy · 10 min
ENH-8zZLbK8 | How to Write an FSM in SystemVerilog (SystemVerilog Tutorial #1) · Charles Clayton · 6 min
2V41i4xVTZ8 | Setup, Hold, Propagation Delay, Timing Errors, Metastability in FPGA · nandland · 11 min
```

This lesson covers Module 3, assuming you know none of it: how a circuit remembers, flip-flops and registers, writing clocked SystemVerilog, finite state machines, and the timing rules that decide how fast the clock can go.

## Step 1: How a circuit remembers

Combinational logic forgets: take the inputs away and the output changes. To remember, feed an output back into an input.

**SR latch:** two NOR gates, each one's output feeding the other's input. The loop holds itself in one of two stable states, like a light switch that stays where you put it.

```text
S R | Q
0 0 | Q (holds its old value)
1 0 | 1 (set)
0 1 | 0 (reset)
1 1 | not allowed (both outputs go to 0; releasing both together is unpredictable)
```

**D latch:** an SR latch with a gate in front, controlled by a clock CLK and a data input D.

- CLK = 1: **transparent**. Q follows D.
- CLK = 0: **opaque**. Q holds whatever it had.

**D flip-flop:** two D latches back to back, the first open when CLK = 0 and the second open when CLK = 1. Data can never flow straight through. The result: **Q copies D only at the rising edge of CLK** (the moment it goes 0 → 1), and holds it the rest of the time.

```text
CLK  __|‾‾|__|‾‾|__|‾‾|__
D    ‾‾‾‾‾‾‾|_________|‾‾      (D changes in between edges)
Q    ‾‾‾‾‾‾‾‾‾‾|_______|‾‾     (Q changes only at rising edges)
```

A **register** is several flip-flops sharing one clock: it stores a whole number.

```quiz
D changes twice while the clock is high, ending at 0 before the clock falls. What does each element output just before the next rising edge?

- [ ] Both output the value D had at the last rising edge, because both of them only look at D at rising edges. :: That's the flip-flop. A latch is transparent the whole time the clock is high, so it follows every change.
- [x] The latch shows 0 (it followed D while open, then held the last value); the flip-flop shows what D was at the last rising edge.
- [ ] Both output 0, because both of them follow D while the clock is high and then keep the last value. :: The flip-flop's master latch is shut while the clock is high, so it ignores those changes.
- [ ] The flip-flop shows 0 and the latch shows the value at the last rising edge, because latches hold and flip-flops follow. :: Backwards. The latch is the transparent one; the flip-flop samples only at the edge.

> A latch is open for the whole high phase, so glitches pass through it. A flip-flop takes one snapshot per rising edge. That's why clocked circuits use flip-flops.
```

## Step 2: Clocked SystemVerilog

```systemverilog
always_ff @(posedge clk)      // runs once at every rising edge of clk
  q <= d;                     // a flip-flop (or a register, if q and d are buses)
```

**Enable** (update only sometimes) and **reset** (go to a known start value):

```systemverilog
always_ff @(posedge clk)
  if (reset)   q <= 0;        // reset is checked first: it wins
  else if (en) q <= d;        // load only when en = 1; otherwise q holds
```

- This reset is **synchronous**: it acts only at a clock edge. The course always uses this kind.
- Never make an enable by ANDing the clock with `en`: that creates extra clock edges at the wrong times.
- **Active-low** reset `resetn`: resets when it is 0, so the test is `if (~resetn)`. The DE10-Lite keys read 0 when pressed.

**Nonblocking `<=` vs blocking `=`** (a favourite test topic):

- `<=` (nonblocking): at the edge, every right-hand side is read first using the **old** values, then all left sides update together. Line order doesn't matter.
- `=` (blocking): each line updates immediately, and the next line sees the new value, like normal code.
- Rule: **`always_ff` uses `<=`; `always_comb` uses `=`.**

Worked example. Start with a = 1, b = 2. At an edge, run `a <= b; b <= a;`. Both right sides are read first (b = 2, a = 1), then updated: a = 2, b = 1. A real swap. With `=`, the first line sets a = 2, and the second reads the new a: b = 2. Both end up 2.

**Shift register:** `q <= {q[2:0], din};` moves every bit one place left per edge and puts `din` in at the bottom. (`{x, y}` joins buses side by side.) **Counter:** `q <= q + 1;`.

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

An **FSM** is a circuit that moves between a fixed set of **states** in response to inputs. Think of a turnstile: its states are "locked" and "unlocked"; a coin moves it to unlocked, a push moves it back to locked.

In hardware an FSM is three parts:

```text
 inputs ──►[ next-state logic ]──► next state ──►[ state register ]──► current state ──►[ output logic ]──► outputs
                  ▲                                   (flip-flops)            │
                  └───────────────────────────────────────────────────────────┘
```

At every rising edge, the state register takes the next state. A reset puts it in a known start state.

**Designing one on paper:**

1. Draw a **state diagram**: a bubble per state, an arrow for every input value out of every state.
2. Make a **state table**: current state, input → next state, output.
3. **Encode** the states in binary. N states need k flip-flops, where 2^k ≥ N (5 states need 3 flip-flops). One-hot uses one flip-flop per state.
4. Write the next-state bits and outputs as equations (K-maps), and draw the circuit.

**Moore vs Mealy:**

- **Moore:** outputs depend only on the current state (written inside the bubble). Clean, but react a cycle later.
- **Mealy:** outputs depend on the state *and* the current inputs (written on the arrows). React immediately, mid-cycle, often with fewer states.

**Finding the states:** ask "what do I need to remember about the past?" A detector for the input pattern `101` needs to remember: nothing useful yet, "saw 1", "saw 10". Three states (plus a "found it" state for Moore).

```quiz
An FSM has 6 states. What is the smallest number of flip-flops for a binary encoding, and for a one-hot encoding?

- [ ] Binary 6 and one-hot 3, because binary needs one flip-flop per state and one-hot packs them into bits. :: Backwards. One-hot is the one with a flip-flop per state; binary packs states into codes.
- [ ] Binary 2 and one-hot 6, because 2 bits give a code to each pair of states, and one-hot uses one per state. :: 2 bits give only 4 codes, too few for 6 states. You need 2^k ≥ 6.
- [x] Binary 3 and one-hot 6: 3 bits give 8 codes (enough for 6), and one-hot uses one flip-flop per state.
- [ ] Binary 6 and one-hot 6, because each state must have its own flip-flop whichever way you encode it. :: Binary encoding shares flip-flops between states through codes: 3 bits cover up to 8 states.

> Binary: smallest k with 2^k ≥ 6 is 3 (2^2 = 4 is too few). One-hot: 6 flip-flops, exactly one of them 1. One-hot uses more flip-flops but often simpler logic.
```

## Step 4: FSMs in SystemVerilog

The standard three-block pattern:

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

**Buttons:** a clock at 50 MHz ticks 50 million times per second, so one press lasts millions of cycles. An FSM that does something "while `btn` = 1" does it millions of times. Fix: act once, then go to a state that waits until the button is released.

**Controller + datapath:** big designs split into an FSM that decides *when* (enables, clears) and a datapath of registers and counters that does *what*.

```quiz
In the next-state block, a designer leaves out the line `next = state;` at the top, and the `IDLE` case has only `if (start) next = GO;`. What happens when the FSM is in IDLE and `start` is 0?

- [ ] It stays in IDLE, because a state with no arrow for an input always loops back to itself by default. :: In `always_comb`, nothing happens "by default". If no line sets `next`, the hardware has to remember it.
- [ ] It goes back to the reset state, because the `default:` line at the bottom of the case covers this input. :: `default:` only runs when `state` matches no label. Here `state` is IDLE, which does match.
- [x] `next` isn't set on that path, so the tool builds a latch to remember it: the design is no longer clean combinational logic.
- [ ] It jumps to GO anyway, because the only assignment in the IDLE case sets `next = GO` and nothing else exists. :: The `if` only runs that line when `start` is 1. When it's 0 the line is skipped.

> Every path through `always_comb` must set `next`. The default `next = state;` at the top means "stay unless an arrow says otherwise" and prevents the latch.
```

## Step 5: Timing: setup, hold, and how fast the clock can go

A flip-flop needs its input D **steady** for a short window around the rising edge:

- **tsetup:** D must be stable this long *before* the edge.
- **thold:** D must stay stable this long *after* the edge.
- **tpcq** (clock-to-Q): after the edge, Q is surely updated by this time. **tccq** is the earliest Q might start changing.

Between two registers, a signal leaves register 1 at the edge, goes through logic, and must arrive at register 2 before *its* next edge:

```text
 [reg1] ──► combinational logic (tpd) ──► [reg2]
   edge: Q settles after tpcq, logic takes tpd, must arrive tsetup before the next edge
```

- **Setup constraint:** Tc ≥ tpcq + tpd + tsetup. Tc is the clock period. Max frequency = 1 / Tc.
  Example: tpcq = 50 ps, tpd = 400 ps, tsetup = 50 ps → Tc ≥ 500 ps → f ≤ 2 GHz.
  Too slow? Slow the clock, or make the critical path faster.
- **Hold constraint:** tccq + tcd ≥ thold. The new value mustn't race through and disturb register 2 before it has finished holding the old one. **No Tc in it: slowing the clock can't fix a hold problem.** Fix: add buffers (delay) on the short path.
- **Clock skew** (the clock arriving at different times at different flip-flops) makes both constraints harder.

**Metastability.** An input from outside (a button, another board) can change at any moment, including inside the setup/hold window. Then the flip-flop can get stuck halfway between 0 and 1 for an unpredictable time: it is **metastable**. Fix: a **synchronizer**, two flip-flops in a row, so the first has a whole clock cycle to settle before the second samples it. It makes failure extremely unlikely, never impossible.

```quiz
A circuit fails its hold-time check. The designer halves the clock frequency. What happens?

- [ ] The hold problem is fixed, because a slower clock gives every signal more time to settle before the next edge. :: More time per cycle helps *setup*. Hold is about the same edge, and Tc isn't in the hold constraint.
- [x] Nothing changes: hold depends only on tccq + tcd versus thold, all at the same clock edge. Adding delay to the short path fixes it.
- [ ] The hold problem becomes a setup problem instead, because slowing the clock moves the edges closer together. :: Slowing the clock moves edges further apart, which only makes setup easier.
- [ ] The circuit now fails both checks, because a slower clock lowers the voltage and makes every gate slower. :: Clock speed doesn't change gate delays. And hold doesn't depend on the period at all.

> The hold constraint is tccq + tcd ≥ thold. It compares delays measured from one single edge, so the period doesn't appear. Slowing the clock can always fix setup, never hold.
```

## Recap

- A latch is transparent while its clock is high. A flip-flop copies D only at the rising edge. A register is many flip-flops on one clock.
- `always_ff @(posedge clk)` with `<=`: read all old values, then update all together. Reset first, then enable.
- An FSM = state register + next-state logic + output logic. N states need k bits with 2^k ≥ N. Moore outputs come from the state; Mealy outputs also use the inputs.
- In code: three blocks, `next = state;` first, a `default`, and a wait state for buttons.
- Setup: Tc ≥ tpcq + tpd + tsetup (fix by slowing the clock). Hold: tccq + tcd ≥ thold (fix by adding delay). Synchronize outside inputs with two flip-flops.
- Next: [Crash 4: The parts of a computer](#/m8-crash-4).
