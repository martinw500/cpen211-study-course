# Module 3 in brief: sequential logic and FSMs

The core ideas of Module 3 in a few minutes: how a circuit remembers, clocked SystemVerilog, finite state machines on paper and in code, and timing. Each step links to the full lessons.

## Step 1: Latches and flip-flops

- A loop of two NOR gates remembers a bit: the **SR latch**. S sets Q to 1, R resets it to 0, both 0 holds ([The SR latch](#/m3-mem-1)).
- A **D latch** is transparent while CLK is 1 (Q follows D) and holds while CLK is 0 ([The D latch](#/m3-mem-2)).
- A **D flip-flop** is two latches with opposite enables. Q changes only at the rising edge of CLK and ignores D the rest of the time ([The D flip-flop](#/m3-mem-3)).
- Several flip-flops sharing a clock make a register.

```quiz
While the clock is high, D has a short glitch: it blips from 0 to 1 and back to 0, well before the next rising edge. What do a D latch and a D flip-flop do?

~~~figure
wave
-
CLK: 0*4 1*10 0*10 1*4
D: 0*7 1*2 0*19
~~~

- [ ] Both ignore it, because the glitch is too short to be stored by either kind of memory element. :: A latch is transparent the whole time the clock is high. Short or not, the blip goes straight through.
- [ ] Both copy it, because while the clock is high, both of them let D through to Q without stopping it. :: A flip-flop's slave latch is open while the clock is high, but its master is shut, so D can't reach it.
- [x] The latch's Q blips too, since it is open; the flip-flop's Q stays put until the edge.
- [ ] The flip-flop's Q blips, and the latch's Q holds, because a latch only takes D at the falling edge. :: Backwards: the latch is the transparent one, and the flip-flop is the one that samples only at an edge.

> That is why synchronous circuits use flip-flops: glitches in the logic between edges never get stored, as long as the logic settles before the next edge ([The D flip-flop](#/m3-mem-3)).
```

## Step 2: Clocked SystemVerilog

- `always_ff @(posedge clk) q <= d;` is a flip-flop. Make `q` and `d` buses and it is a register ([Flip-flops in SystemVerilog](#/m3-reg-1)).
- Synchronous design: every loop goes through a register, and all registers share one clock ([Synchronous design](#/m3-reg-2)).
- **Enable:** `if (en) q <= d;` inside the block. Never AND the clock. **Synchronous reset:** test `reset` first, inside `always_ff` ([Enable and reset](#/m3-reg-3)).
- **Nonblocking `<=`:** every right side is read first (old values), then all registers update together. Blocking `=` updates line by line, like C. Rule: `always_ff` with `<=`, `always_comb` with `=` ([Blocking and nonblocking assignment](#/m3-reg-4)).
- A shift register is `q <= {q[2:0], din};`. A counter is `q <= q + 1;` ([Shift registers and counters](#/m3-reg-5)).

```quiz
Both versions start with `n1 = 0`, `q = 0`, and `d = 1`. What is `q` after **one** rising edge in each?

~~~systemverilog
// Version A                   // Version B
always_ff @(posedge clk)       always_ff @(posedge clk)
  begin n1 <= d; q <= n1; end    begin n1 = d; q = n1; end
~~~

- [ ] A gives 1 and B gives 0, because nonblocking assignment passes `d` straight through to `q` at once. :: Backwards. With `<=`, `q` reads the old `n1` (0). With `=`, `q` reads the `n1` just set to 1.
- [ ] Both give 1, because `n1` is set from `d` before `q` is set from `n1` in both versions of the block. :: Line order only matters for `=`. With `<=`, every right side is read before anything updates.
- [ ] Both give 0, because a value needs two edges to pass through two lines whichever assignment you use. :: That's true for `<=` only. With `=`, the second line sees the new `n1` straight away.
- [x] A gives 0 (two flip-flops: `d` needs two edges), and B gives 1 (`=` removed the `n1` flip-flop).

> With `<=`, `q` takes the value `n1` had *before* the edge, so A is a two-stage shift register. With `=`, `n1` changes first and `q` copies the new value, so B is one flip-flop. Using `=` in `always_ff` can silently delete a register ([Blocking and nonblocking assignment](#/m3-reg-4)).
```

## Step 3: Designing an FSM on paper

- An **FSM** (finite state machine) is a state register, next-state logic, and output logic. At each rising edge the state takes the next state ([What an FSM is](#/m3-fsm-1)).
- Draw a state diagram: one bubble per state, one arrow out of every state for every input value. N states need k flip-flops with 2^k ≥ N ([State tables and state encoding](#/m3-fsm-2)).
- Turn the table into a K-map per next-state bit; unused codes are don't cares ([Next-state equations](#/m3-fsm-3)).
- **Moore:** outputs depend only on the state. **Mealy:** outputs depend on the state and the inputs, so they can change mid-cycle and answer a cycle earlier ([Moore and Mealy machines](#/m3-fsm-4)).
- To find the states, ask "what have I seen so far that still matters?" ([Designing from a word description](#/m3-fsm-5)).

```quiz
A Moore machine and a Mealy machine both detect the input pattern `11`. The second 1 arrives in the middle of a cycle. When does each machine's output go to 1?

- [x] The Mealy output goes to 1 at once, mid-cycle. The Moore output waits for the next rising edge.
- [ ] Both go to 1 at once, because both machines read the input continuously and react to it right away. :: A Moore output comes only from the state, and the state changes only at an edge.
- [ ] Both wait for the next rising edge, because every output in a clocked circuit only changes at an edge. :: A Mealy output is combinational logic of the state *and* the input, so it moves when the input does.
- [ ] The Moore output goes to 1 at once, and the Mealy output waits, because Mealy outputs are on the arrows. :: Backwards: being on the arrows is what lets a Mealy output respond to the input right away.

> A Mealy output answers a cycle earlier but can glitch with the input. A Moore output comes from flip-flops, so it is clean but a cycle later ([Moore and Mealy machines](#/m3-fsm-4)).
```

## Step 4: FSMs in SystemVerilog

- Three blocks: `always_ff` for the state register (with reset), `always_comb` with a `case` for the next state, and `assign` for the outputs. States are named with `typedef enum` ([The three-block FSM](#/m3-hdl-1)).
- Start the next-state block with `nextstate = state;` and end the `case` with a `default`, so there are no latches and no stuck states ([Moore and Mealy in code](#/m3-hdl-2)).
- At 50 MHz a button press lasts millions of cycles. Act once, then wait in a state that leaves only when the button is released ([Buttons: waiting for the release](#/m3-hdl-3)).
- Big designs split into a controller FSM (when) and a datapath of registers and counters (what) ([FSMs that drive registers and counters](#/m3-hdl-4)).

```quiz
An FSM adds 1 to a counter in every cycle where `btn = 1`, with no wait-for-release state. The user taps the button once, for a tenth of a second, on a 50 MHz clock. What happens?

- [ ] The counter goes up by 1, because one tap of the button is one rising edge on the `btn` signal. :: The FSM doesn't look for an edge. It adds 1 in every cycle that `btn` reads 1.
- [x] The counter goes up by about five million, once for every clock cycle that the button is held down.
- [ ] The counter goes up by a few, because the button bounces and each bounce makes the FSM count once more. :: Bounce adds a few extra edges, but the real problem is far bigger: every clock cycle counts.
- [ ] Nothing happens, because a press shorter than a second is filtered out by the FSM's state register. :: A state register doesn't filter anything. 0.1 s is five million cycles, each one seen.

> 0.1 s × 50,000,000 cycles per second = 5,000,000 cycles with `btn = 1`. The fix is a wait state: count once on the way in, then stay until `btn` goes back to 0 ([Buttons: waiting for the release](#/m3-hdl-3)).
```

## Step 5: Timing

- A flip-flop needs D steady from **tsetup** before the edge until **thold** after it. Q settles by **tpcq** after the edge ([Setup, hold and clock-to-Q](#/m3-time-1)).
- **Setup constraint:** Tc ≥ tpcq + tpd + tsetup. The fastest clock is 1 / Tc. Too slow? Slow the clock or shorten the critical path ([How fast can the clock go?](#/m3-time-2)).
- **Hold constraint:** tccq + tcd > thold. There is no Tc in it, so slowing the clock can't fix it; add buffers on the short paths. Clock skew makes both harder ([Hold time and clock skew](#/m3-time-3)).
- An input not tied to your clock can change inside the setup/hold window and leave a flip-flop **metastable**. Two flip-flops in a row (a synchronizer) make failure very unlikely, never impossible ([Metastability and synchronizers](#/m3-time-4)).

```quiz
Registers have tpcq = 50 ps and tsetup = 30 ps, and the logic between them has a critical path of 300 ps. What is the fastest clock?

- [ ] 3.33 GHz, because the clock period only needs to cover the 300 ps it takes the logic to settle. :: The period must also cover the register's clock-to-Q delay before the logic starts and the setup time after.
- [ ] 2.38 GHz, because the period is tpcq + tpd + tsetup + thold, and the hold time adds another 40 ps. :: Hold time is a separate constraint about the short path. It is not part of the clock period.
- [x] 2.63 GHz: the period must be at least 50 + 300 + 30 = 380 ps, and 1 / 380 ps is about 2.63 GHz.
- [ ] 2.86 GHz, because the setup time overlaps the clock-to-Q delay, so the period is 50 + 300 ps. :: They don't overlap: clock-to-Q happens at the start of the cycle and setup at the end.

> Tc ≥ tpcq + tpd + tsetup = 380 ps, so f = 1,000,000 / 380 ≈ 2630 MHz. The 80 ps of register overhead is paid every cycle, which comes back in Module 7 when a pipeline gets many stages ([How fast can the clock go?](#/m3-time-2)).
```

## Recap

- A latch is transparent while enabled; a flip-flop changes only at the rising edge.
- `always_ff` with `<=`: every line reads old values, and everything updates together.
- An FSM is state register + next-state logic + output logic. Moore outputs come from the state; Mealy outputs also use the inputs.
- In code: three blocks, a default next state, a `default` case item, and a wait state for buttons.
- Setup: Tc ≥ tpcq + tpd + tsetup. Hold: no Tc, fix with buffers. Synchronize every outside input.
- Next: [Module 4 in brief](#/m9-rev-4).
