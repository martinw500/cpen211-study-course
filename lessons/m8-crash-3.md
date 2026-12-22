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

- [ ] Both output 1, the value D had at the rising edge: both of them only look at D at rising edges. :: That's the flip-flop. A latch is transparent the whole time the clock is high, so it follows every change.
- [x] The latch shows 0 (it followed D, then held); the flip-flop shows 1, the D at the edge.
- [ ] Both output 0: both of them follow D while the clock is high and then keep the last value. :: The flip-flop's master latch is shut while the clock is high, so it ignores those changes.
- [ ] The flip-flop shows 0 and the latch shows 1: latches hold their value and flip-flops follow D. :: Backwards. The latch is the transparent one; the flip-flop samples only at the edge.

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

**Your turn: a register from scratch.** This is the block above, made 4 bits wide and wrapped in a module. `input logic [3:0] d` makes `d` 4 wires wide, and `q` must be the same.

```code
title: From scratch: a 4-bit register with reset and enable
lang: sv
hint: The module line: `module reg4(input logic clk, reset, en, input logic [3:0] d, output logic [3:0] q);`
hint: Inside: one `always_ff @(posedge clk)`, with `if (reset)` first and `else if (en)` second. Use `<=`.
hint: `always_ff @(posedge clk) if (reset) q <= 4'd0; else if (en) q <= d;` then `endmodule`.
Write `reg4`. At each rising edge of `clk`: if `reset` is 1, `q` becomes 0. Otherwise, if `en` is 1, `q` becomes `d`. Otherwise `q` keeps its value. The check also makes sure the reset waits for an edge (synchronous).

~~~starter
// Write the module reg4 here, from scratch.
// Inputs: clk, reset, en, d (4 bits).  Output: q (4 bits).
~~~
~~~check
logic clk = 0, reset, en; logic [3:0] d, q;
reg4 dut(.clk(clk), .reset(reset), .en(en), .d(d), .q(q));
always #5 clk = ~clk;
initial begin
  reset = 1; en = 0; d = 4'd9;
  @(posedge clk); #1 `CHECK("reset at an edge gives 0", q, 4'd0)
  reset = 0; en = 1; d = 4'd6;
  @(posedge clk); #1 `CHECK("en=1 loads 6", q, 4'd6)
  en = 0; d = 4'd3;
  @(posedge clk); #1 `CHECK("en=0 holds 6", q, 4'd6)
  en = 1;
  @(posedge clk); #1 `CHECK("en=1 loads 3", q, 4'd3)
  reset = 1; d = 4'd12; #2
  `CHECK("reset does nothing until the next edge", q, 4'd3)
  @(posedge clk); #1 `CHECK("reset wins over en at the edge", q, 4'd0)
  $finish;
end
~~~
~~~solution
module reg4(input  logic       clk, reset, en,
            input  logic [3:0] d,
            output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset)   q <= 4'd0;
    else if (en) q <= d;
endmodule
~~~
```

**`<=` versus `=`** (a favourite test topic). Both set a value, but at different moments:

- `<=` (**nonblocking**): at the edge, every right-hand side is read first, using the **old** values. Then all the left-hand sides update together. The order of the lines doesn't matter.
- `=` (**blocking**): each line updates straight away, and the next line sees the new value, like normal code.
- The rule: **`always_ff` uses `<=`, and `always_comb` uses `=`.**

Example. Start with a = 1 and b = 2, and at an edge run `a <= b; b <= a;`. Both right sides are read first (b = 2, a = 1), then both update: a = 2 and b = 1. That's a real swap, like real flip-flops would do. With `=` instead, the first line sets a = 2, and the second line reads the *new* a, so b = 2. Both end up 2.

Now see the difference for yourself. This module loads `a` and `b`, then swaps them at every edge. It is written with `=`, so it doesn't swap.

```code
title: Fix the swap
lang: sv
hint: Press Check. After the first swap edge both registers hold the same number.
hint: With `=`, the line `b = a` reads the `a` that was *just* changed. You need every right side read before anything updates.
hint: Change every `=` inside the `always_ff` to `<=`.
Make the swap work: after the load, each edge must swap `a` and `b`. The check loads 1 and 2, then expects (2, 1), then (1, 2).

~~~starter
module swapper(input  logic       clk, load,
               input  logic [3:0] a_in, b_in,
               output logic [3:0] a, b);
  always_ff @(posedge clk)
    if (load) begin
      a = a_in;
      b = b_in;
    end else begin
      a = b;
      b = a;
    end
endmodule
~~~
~~~check
logic clk = 0, load; logic [3:0] a_in, b_in, a, b;
swapper dut(.clk(clk), .load(load), .a_in(a_in), .b_in(b_in), .a(a), .b(b));
always #5 clk = ~clk;
initial begin
  load = 1; a_in = 4'd1; b_in = 4'd2;
  @(posedge clk); #1 `CHECK("load: a=1", a, 4'd1) `CHECK("load: b=2", b, 4'd2)
  load = 0;
  @(posedge clk); #1 `CHECK("first swap: a=2", a, 4'd2) `CHECK("first swap: b=1", b, 4'd1)
  @(posedge clk); #1 `CHECK("second swap: a=1", a, 4'd1) `CHECK("second swap: b=2", b, 4'd2)
  $finish;
end
~~~
~~~solution
module swapper(input  logic       clk, load,
               input  logic [3:0] a_in, b_in,
               output logic [3:0] a, b);
  always_ff @(posedge clk)
    if (load) begin
      a <= a_in;
      b <= b_in;
    end else begin
      a <= b;
      b <= a;
    end
endmodule
~~~
```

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

**Your turn: a shift register from scratch.** `{q[2:0], din}` glues the low 3 bits of `q` to `din`, making a new 4-bit value. Example: q = `0101` and din = 1 gives `1011`: everything moved left one place, the old top bit fell off, and the new bit came in at the bottom.

```code
title: From scratch: a 4-bit shift register
lang: sv
hint: The module line: `module shift4(input logic clk, reset, din, output logic [3:0] q);`
hint: In `always_ff @(posedge clk)`: reset to 0 first, otherwise `q <= {q[2:0], din};`.
hint: `always_ff @(posedge clk) if (reset) q <= 4'b0000; else q <= {q[2:0], din};` then `endmodule`.
Write `shift4`. At each rising edge: if `reset` is 1, `q` becomes `0000`. Otherwise every bit moves one place left, and `din` comes in at bit 0. The check shifts in 1, 0, 1, 1 and expects `0001`, `0010`, `0101`, `1011`.

~~~starter
// Write the module shift4 here, from scratch.
// Inputs: clk, reset, din.  Output: q (4 bits).
~~~
~~~check
logic clk = 0, reset, din; logic [3:0] q;
shift4 dut(.clk(clk), .reset(reset), .din(din), .q(q));
always #5 clk = ~clk;
initial begin
  reset = 1; din = 1;
  @(posedge clk); #1 `CHECK("reset", q, 4'b0000)
  reset = 0; din = 1; @(posedge clk); #1 `CHECK("shift in 1", q, 4'b0001)
  din = 0; @(posedge clk); #1 `CHECK("shift in 0", q, 4'b0010)
  din = 1; @(posedge clk); #1 `CHECK("shift in 1", q, 4'b0101)
  din = 1; @(posedge clk); #1 `CHECK("shift in 1", q, 4'b1011)
  din = 0; @(posedge clk); #1 `CHECK("shift in 0: the top 1 falls off", q, 4'b0110)
  $finish;
end
~~~
~~~solution
module shift4(input  logic       clk, reset, din,
              output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0000;
    else       q <= {q[2:0], din};
endmodule
~~~
```

**Testing a clocked circuit.** A testbench for flip-flops needs two more things than the one in Crash 2:

- **A clock.** `logic clk = 0;` and `always #5 clk = ~clk;` flips it every 5 time units, so there's a rising edge every 10.
- **Checking at the right moment.** `@(posedge clk);` waits for the next rising edge. The flip-flops change just *after* it, so wait a moment more with `#1;` and then compare. Change the inputs at that moment too, well before the next edge.

Example, one step: `reset = 1; @(posedge clk); #1; if (q !== 4'd0) errors = errors + 1;`

```code
title: From scratch: a testbench for a counter
lang: sv
hint: Press Check once with the empty `tb`. The message says what the page couldn't find: `clk`, `int errors`, and the instance called `dut`.
hint: Start: `logic clk = 0, reset, en; logic [3:0] q; int errors = 0;`, then `counter dut(.clk(clk), .reset(reset), .en(en), .q(q));` and `always #5 clk = ~clk;`.
hint: In `initial`: reset for one edge and check 0. Then en = 0 for one edge and check it held 0. Then en = 1 and loop 16 edges: after edge i, q should be `i[3:0]`, so 1, 2, ... 15, then 0 (the wrap).
The DUT `counter` is given: at each rising edge, `reset` = 1 makes `q` 0, otherwise `en` = 1 adds 1 (15 wraps to 0), otherwise `q` holds. Write `tb`. The page runs it on a correct counter (0 errors expected) and on four broken ones: reset does nothing, enable is ignored, it counts by 2, and it sticks at 15 instead of wrapping. Your testbench must catch all four. No `$finish`.

~~~starter
module counter #(parameter BAD = 0)(input logic clk, reset, en, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset && BAD != 1)          q <= 4'd0;
    else if (en || BAD == 2) begin
      if (BAD == 4 && q == 4'd15)   q <= q;
      else                          q <= q + ((BAD == 3) ? 4'd2 : 4'd1);
    end
endmodule

module tb;
  // your testbench
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.q[0];  // no such wire if the DUT instance is not called dut
tb t1(); defparam t1.dut.BAD = 1;
tb t2(); defparam t2.dut.BAD = 2;
tb t3(); defparam t3.dut.BAD = 3;
tb t4(); defparam t4.dut.BAD = 4;
initial #5000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 5000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final begin
  `CHECK_TRUE("a correct counter gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct counter. Do you check #1 after each edge, and expect 1, 2, 3 ... after the reset?")
  `CHECK_TRUE("catches a reset that does nothing", t1.errors > 0, "a counter that ignores reset passed. Check q right after the reset edge.")
  `CHECK_TRUE("catches an ignored enable", t2.errors > 0, "a counter that counts even when en = 0 passed. Hold en at 0 for an edge and check q didn't change.")
  `CHECK_TRUE("catches counting by 2", t3.errors > 0, "a counter that adds 2 passed. Check the value after each edge.")
  `CHECK_TRUE("catches a counter that doesn't wrap", t4.errors > 0, "a counter that sticks at 15 passed. Count all the way to 15, then one more edge, and expect 0.")
end
~~~
~~~solution
module counter #(parameter BAD = 0)(input logic clk, reset, en, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset && BAD != 1)          q <= 4'd0;
    else if (en || BAD == 2) begin
      if (BAD == 4 && q == 4'd15)   q <= q;
      else                          q <= q + ((BAD == 3) ? 4'd2 : 4'd1);
    end
endmodule

module tb;
  logic clk = 0, reset, en;
  logic [3:0] q;
  int errors = 0;
  counter dut(.clk(clk), .reset(reset), .en(en), .q(q));
  always #5 clk = ~clk;
  initial begin
    reset = 1; en = 0;
    @(posedge clk); #1;
    if (q !== 4'd0) errors = errors + 1;          // reset works
    reset = 0;
    @(posedge clk); #1;
    if (q !== 4'd0) errors = errors + 1;          // en = 0: holds
    en = 1;
    for (int i = 1; i <= 16; i++) begin
      @(posedge clk); #1;
      if (q !== i[3:0]) errors = errors + 1;      // 1, 2, ... 15, then 0
    end
  end
endmodule
~~~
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

- [ ] Binary 6 and one-hot 3: binary needs one flip-flop per state and one-hot packs them into bits. :: Backwards. One-hot is the one with a flip-flop per state; binary packs states into codes.
- [ ] Binary 2 and one-hot 6: 2 bits give a code to each pair of states, and one-hot uses one per state. :: 2 bits give only 4 codes, too few for 6 states. You need 2^k ≥ 6.
- [x] Binary 3 and one-hot 6: 3 bits give 8 codes, enough for 6, and one-hot uses one flip-flop per state.
- [ ] Binary 6 and one-hot 6: each state must have its own flip-flop whichever way you encode it. :: Binary encoding shares flip-flops between states through codes: 3 bits cover up to 8 states.

> Binary: smallest k with 2^k ≥ 6 is 3 (2^2 = 4 is too few). One-hot: 6 flip-flops, exactly one of them 1. One-hot uses more flip-flops but often simpler logic.
```

**From the state table to gates (this is what Lab 5's `fsm_gates` asks for).** Step 4 below lets the tool build the gates from a `case`. First do it by hand once, so you know what the tool builds.

Take the turnstile. It needs only one flip-flop. Call its bit `s`: 0 means locked, 1 means unlocked. Write the state table, one row per case:

| `s` now | coin | push | next `s` | why |
|---|---|---|---|---|
| 0 | 0 | any | 0 | locked, no coin: stay locked |
| 0 | 1 | any | 1 | locked, coin: unlock |
| 1 | any | 0 | 1 | unlocked, no push: stay unlocked |
| 1 | any | 1 | 0 | unlocked, push: lock again |

Read off the rows where next `s` is 1: "locked and coin" or "unlocked and not push". That is the equation:

**next = (~s & coin) | (s & ~push)**

The output is just the state: `unlocked = s`. Here are those gates feeding the flip-flop. Click coin or push, then press Clock edge:

```figure
circuit
The turnstile built from gates: the next-state logic feeds one flip-flop
in coin push
g1 = AND coin ~s
g2 = AND ~push s
nx = OR g1 g2 {next}
s = REG nx {state}
out s@unlocked
```

```code
title: The turnstile from gates
lang: sv
hint: Press Check. `next` is stuck at 0, so the gate never unlocks.
hint: Copy the equation from the text above into the `assign`: AND is `&`, OR is `|`, NOT is `~`.
hint: `assign next = (~s & coin) | (s & ~push);`
The flip-flop is written for you. Write the next-state equation in the `assign`, using only `&`, `|` and `~` (no `if`, no `case`). That is exactly the style Lab 5's `fsm_gates` module uses.

~~~starter
module turn_gates(input logic clk, reset, coin, push, output logic unlocked);
  logic s, next;
  assign next = 1'b0;            // write the equation here

  always_ff @(posedge clk)       // the state register: one flip-flop
    if (reset) s <= 1'b0;
    else       s <= next;

  assign unlocked = s;           // Moore output: just the state
endmodule
~~~
~~~check
logic clk = 0, reset, coin, push, unlocked;
turn_gates dut(.clk(clk), .reset(reset), .coin(coin), .push(push), .unlocked(unlocked));
always #5 clk = ~clk;
initial begin
  reset = 1; coin = 0; push = 0;
  @(posedge clk); #1 `CHECK("reset: locked", unlocked, 1'b0)
  reset = 0; push = 1;
  @(posedge clk); #1 `CHECK("locked + push: stays locked", unlocked, 1'b0)
  push = 0; coin = 1;
  @(posedge clk); #1 `CHECK("locked + coin: unlocks", unlocked, 1'b1)
  coin = 1;
  @(posedge clk); #1 `CHECK("unlocked + another coin: stays unlocked", unlocked, 1'b1)
  coin = 0;
  @(posedge clk); #1 `CHECK("unlocked, nothing: stays unlocked", unlocked, 1'b1)
  push = 1;
  @(posedge clk); #1 `CHECK("unlocked + push: locks", unlocked, 1'b0)
  $finish;
end
~~~
~~~solution
module turn_gates(input logic clk, reset, coin, push, output logic unlocked);
  logic s, next;
  assign next = (~s & coin) | (s & ~push);

  always_ff @(posedge clk)
    if (reset) s <= 1'b0;
    else       s <= next;

  assign unlocked = s;
endmodule
~~~
```

With more states you get one equation per state bit. Try one:

```quiz
A counter FSM goes 00 → 01 → 10 → 00 on each clock edge when `en` = 1, and stays where it is when `en` = 0. The state bits are `s1 s0` (state 11 never happens). Which is the equation for the next value of `s1`?

- [x] next1 = (en & s0) | (~en & s1)
- [ ] next1 = (en & s1) | (~en & s0) :: The two halves are swapped. With en = 1 in state 01, this gives s1 = 0, so it goes to 00 instead of 10.
- [ ] next1 = en & s0 :: Right when en = 1, but with en = 0 in state 10 it gives 0, so the counter falls back to 00 instead of holding.
- [ ] next1 = s0 | s1 :: This ignores en, and in state 10 it keeps s1 = 1 forever instead of going back to 00.

> Split it by `en`. When `en` = 1, s1 is 1 next only after state 01, so next1 = s0. When `en` = 0, it holds, so next1 = s1. Put the halves together with a mux written as gates: (en & s0) | (~en & s1).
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

**Your turn: the turnstile.** Here is the turnstile from Step 3 in the three-block form. The state register and the output are done. Fill in the arrows in the `case`.

```code
title: The turnstile FSM
lang: sv
hint: Press Check. With an empty `case`, `next = state;` always wins, so it stays locked forever.
hint: In LOCKED, a coin moves it to UNLOCKED. In UNLOCKED, a push moves it to LOCKED. Anything else: stay (the default line already does that).
hint: `LOCKED: if (coin) next = UNLOCKED;` and `UNLOCKED: if (push) next = LOCKED;`
Fill in the two `case` lines. `open` is 1 in the UNLOCKED state.

~~~starter
module turnstile(input  logic clk, reset, coin, push,
                 output logic open);
  typedef enum logic {LOCKED, UNLOCKED} state_t;
  state_t state, next;

  always_ff @(posedge clk)
    if (reset) state <= LOCKED;
    else       state <= next;

  always_comb begin
    next = state;              // stay, unless a line below says otherwise
    case (state)
      LOCKED:   ;              // a coin unlocks it
      UNLOCKED: ;              // a push locks it again
    endcase
  end

  assign open = (state == UNLOCKED);
endmodule
~~~
~~~check
logic clk = 0, reset, coin, push, open;
turnstile dut(.clk(clk), .reset(reset), .coin(coin), .push(push), .open(open));
always #5 clk = ~clk;
initial begin
  reset = 1; coin = 0; push = 0;
  @(posedge clk); #1 `CHECK("after reset: locked", open, 1'b0)
  reset = 0; push = 1;
  @(posedge clk); #1 `CHECK("push while locked: stays locked", open, 1'b0)
  push = 0; coin = 1;
  @(posedge clk); #1 `CHECK("coin: unlocked", open, 1'b1)
  @(posedge clk); #1 `CHECK("another coin: still unlocked", open, 1'b1)
  coin = 0;
  @(posedge clk); #1 `CHECK("nothing happens: stays unlocked", open, 1'b1)
  push = 1;
  @(posedge clk); #1 `CHECK("push: locked again", open, 1'b0)
  $finish;
end
~~~
~~~solution
module turnstile(input  logic clk, reset, coin, push,
                 output logic open);
  typedef enum logic {LOCKED, UNLOCKED} state_t;
  state_t state, next;

  always_ff @(posedge clk)
    if (reset) state <= LOCKED;
    else       state <= next;

  always_comb begin
    next = state;
    case (state)
      LOCKED:   if (coin) next = UNLOCKED;
      UNLOCKED: if (push) next = LOCKED;
    endcase
  end

  assign open = (state == UNLOCKED);
endmodule
~~~
```

**Buttons.** A 50 MHz clock ticks 50 million times a second, so one button press lasts millions of clock edges. An FSM that does something "while `btn` = 1" does it millions of times. The fix: do the action once, then go to a state that waits until the button is released.

**Your turn: one pulse per press.** This is the button fix as an FSM with three states:

- **WAIT:** the button is up. When `btn` is 1, go to FIRE.
- **FIRE:** output `pulse` = 1, for this one cycle only. Then go to HELD if `btn` is still 1, or back to WAIT if not.
- **HELD:** the button is still down. Stay until `btn` is 0, then go to WAIT.

```code
title: From scratch: one pulse per button press
lang: sv
hint: Copy the three-block shape from the example above: a `typedef enum logic [1:0] {WAIT, FIRE, HELD} state_t;`, the state register, an `always_comb` with `next = state;` and a `case`, and an `assign` for the output.
hint: The case: `WAIT: if (btn) next = FIRE;` `FIRE: if (btn) next = HELD; else next = WAIT;` `HELD: if (~btn) next = WAIT;` and `default: next = WAIT;`.
hint: The output is Moore: `assign pulse = (state == FIRE);`. The module line: `module onepulse(input logic clk, reset, btn, output logic pulse);`
Write `onepulse`, with inputs `clk`, `reset`, `btn` and output `pulse`. Holding the button for many cycles must give exactly one cycle with `pulse` = 1. Releasing it and pressing again gives one more.

~~~starter
// Write the module onepulse here, from scratch.
// Inputs: clk, reset, btn.  Output: pulse.
~~~
~~~check
logic clk = 0, reset, btn, pulse; int n;
onepulse dut(.clk(clk), .reset(reset), .btn(btn), .pulse(pulse));
always #5 clk = ~clk;
initial begin
  reset = 1; btn = 0;
  @(posedge clk); #1 reset = 0;
  @(posedge clk); #1 `CHECK("button up: no pulse", pulse, 1'b0)
  btn = 1;
  @(posedge clk); #1 `CHECK("first edge with the button down: pulse", pulse, 1'b1)
  n = 0;
  repeat (5) begin @(posedge clk); #1 n += pulse; end
  `CHECK("held for 5 more cycles: no more pulses", n, 0)
  btn = 0;
  @(posedge clk); #1 `CHECK("released: no pulse", pulse, 1'b0)
  @(posedge clk); #1 `CHECK("still up: no pulse", pulse, 1'b0)
  btn = 1;
  @(posedge clk); #1 `CHECK("second press: a new pulse", pulse, 1'b1)
  @(posedge clk); #1 `CHECK("and only one", pulse, 1'b0)
  $finish;
end
~~~
~~~solution
module onepulse(input  logic clk, reset, btn,
                output logic pulse);
  typedef enum logic [1:0] {WAIT, FIRE, HELD} state_t;
  state_t state, next;

  always_ff @(posedge clk)
    if (reset) state <= WAIT;
    else       state <= next;

  always_comb begin
    next = state;
    case (state)
      WAIT:    if (btn) next = FIRE;
      FIRE:    if (btn) next = HELD; else next = WAIT;
      HELD:    if (~btn) next = WAIT;
      default: next = WAIT;
    endcase
  end

  assign pulse = (state == FIRE);
endmodule
~~~
```

**Controller and datapath.** Big designs split into two parts: an FSM that decides *when* things happen (by setting enables and clears), and a **datapath** of registers and counters that does the actual work.

```quiz
In the next-state block, a designer leaves out the line `next = state;` at the top, and the `IDLE` case has only `if (start) next = GO;`. What happens when the FSM is in IDLE and `start` is 0?

- [ ] It stays in IDLE: a state with no arrow for an input always loops back to itself by default. :: In `always_comb`, nothing happens "by default". If no line sets `next`, the hardware has to remember it.
- [ ] It goes back to the reset state: the `default:` line at the bottom of the case covers this input. :: `default:` only runs when `state` matches no label. Here `state` is IDLE, which does match.
- [x] `next` isn't set on that path, so the tool builds a latch to remember it.
- [ ] It jumps to GO anyway: the only assignment in the IDLE case sets `next = GO` and nothing else exists. :: The `if` only runs that line when `start` is 1. When it's 0 the line is skipped.

> Every path through `always_comb` must set `next`. The default `next = state;` at the top means "stay unless an arrow says otherwise" and prevents the latch.
```

**Your turn: design one from nothing.** Use the steps from Step 3: decide what to remember, draw the states, then write the three blocks.

The machine watches an input `a`, sampled at each rising edge. The output `y` is 1 when the last two samples were both 1. What it must remember: "how many 1s in a row have I just seen: none, one, or two or more?" That's three states: S0, S1 and S2, with `y` = 1 only in S2. Example: samples 1, 1, 1, 0, 1 give `y` = 0, 1, 1, 0, 0.

```code
title: From scratch: two 1s in a row
lang: sv
hint: The arrows: from any state, `a` = 0 goes to S0. From S0, `a` = 1 goes to S1. From S1 or S2, `a` = 1 goes to S2.
hint: Same shape as the button FSM. The case: `S0: if (a) next = S1;` `S1: if (a) next = S2; else next = S0;` `S2: if (~a) next = S0;` and `default: next = S0;`.
hint: The output: `assign y = (state == S2);`. The module line: `module ones2(input logic clk, reset, a, output logic y);`
Write `ones2` with inputs `clk`, `reset` and `a`, and output `y`. Reset goes to S0.

~~~starter
// Write the module ones2 here, from scratch.
// Inputs: clk, reset, a.  Output: y.
~~~
~~~check
logic clk = 0, reset, a, y;
logic [7:0] seq = 8'b11101011;      // sent from the left: 1,1,1,0,1,0,1,1
logic [7:0] want = 8'b01100001;     // y after each of those edges
ones2 dut(.clk(clk), .reset(reset), .a(a), .y(y));
always #5 clk = ~clk;
initial begin
  reset = 1; a = 1;
  @(posedge clk); #1 `CHECK("after reset: y = 0", y, 1'b0)
  reset = 0;
  for (int i = 7; i >= 0; i--) begin
    a = seq[i];
    @(posedge clk); #1
    `CHECK($sformatf("sample %0d (a=%b)", 8 - i, seq[i]), y, want[i])
  end
  $finish;
end
~~~
~~~solution
module ones2(input  logic clk, reset, a,
             output logic y);
  typedef enum logic [1:0] {S0, S1, S2} state_t;
  state_t state, next;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= next;

  always_comb begin
    next = state;
    case (state)
      S0:      if (a) next = S1;
      S1:      if (a) next = S2; else next = S0;
      S2:      if (~a) next = S0;
      default: next = S0;
    endcase
  end

  assign y = (state == S2);
endmodule
~~~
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

Example: tpcq = 50 ps, tpd = 400 ps and tsetup = 50 ps give Tc ≥ 500 ps, so the clock can run at up to 2 GHz (1 / 500 ps: 2 billion edges a second). If the circuit fails setup, slow the clock or make the slowest path faster.

**Hold constraint:** tccq + tcd > thold. The new value must not race through so fast that it changes register 2's input while register 2 is still taking its photo of the old one. **Tc is not in this rule, so slowing the clock can't fix a hold problem.** The fix is to add delay on the fast path, for example **buffers**: gates that just copy their input, and so add a little delay.

**Clock skew**, the clock arriving at different flip-flops at slightly different times, makes both rules harder to meet.

**Metastability.** An input from outside, such as a button, can change at any moment, even inside that window around the edge. Then the flip-flop can get stuck halfway between 0 and 1 for an unpredictable time. This is called **metastability**, like a ball balanced on top of a hill. The fix is a **synchronizer**: two flip-flops in a row. The first one gets a whole clock cycle to settle before the second one takes its photo. Failure becomes extremely unlikely, but never impossible.

```quiz
A circuit fails its hold-time check. The designer halves the clock frequency. What happens?

- [ ] The hold problem is fixed: a slower clock gives every signal more time to settle before the next edge. :: More time per cycle helps *setup*. Hold is about the same edge, and Tc isn't in the hold constraint.
- [x] Nothing changes: hold has no Tc in it. Adding delay to the short path fixes it.
- [ ] The hold problem becomes a setup problem instead: slowing the clock moves the edges closer together. :: Slowing the clock moves edges further apart, which only makes setup easier.
- [ ] The circuit now fails both checks: a slower clock lowers the voltage and makes every gate slower. :: Clock speed doesn't change gate delays. And hold doesn't depend on the period at all.

> The hold constraint is tccq + tcd > thold. It compares delays measured from one single edge, so the period doesn't appear. Slowing the clock can always fix setup, never hold.
```

```quiz
Register 1 has tpcq = 30 ps. The logic between the registers has tpd = 200 ps. Register 2 has tsetup = 20 ps. What is the smallest clock period Tc, in picoseconds? Type a number.

= 250
hint: The setup rule: Tc ≥ tpcq + tpd + tsetup.
hint: 30 + 200 + 20.

> Tc = 30 + 200 + 20 = 250 ps, so the fastest clock is f = 1 / 250 ps = 4 GHz. A faster clock would take register 2's photo before the new value arrived.
```

**Your turn: a synchronizer.** Two flip-flops in a row: the button goes into the first, and the first's output goes into the second. In code, that's two `<=` lines in one `always_ff`, with an inside wire for the middle.

```code
title: From scratch: a two flip-flop synchronizer
lang: sv
hint: You need one inside signal for the first flip-flop: `logic mid;`.
hint: In one `always_ff @(posedge clk)`: `mid <= d;` and `q <= mid;`. With `<=`, `q` gets the *old* `mid`, so the value takes two edges to get through.
hint: `module sync(input logic clk, d, output logic q); logic mid; always_ff @(posedge clk) begin mid <= d; q <= mid; end endmodule`
Write `sync` with inputs `clk` and `d`, and output `q`. A change on `d` must reach `q` after exactly two rising edges.

~~~starter
// Write the module sync here, from scratch.
// Inputs: clk, d.  Output: q.
~~~
~~~check
logic clk = 0, d, q;
sync dut(.clk(clk), .d(d), .q(q));
always #5 clk = ~clk;
initial begin
  d = 0;
  @(posedge clk); @(posedge clk); #1 `CHECK("start: q = 0", q, 1'b0)
  d = 1;
  @(posedge clk); #1 `CHECK("one edge after d rose: q still 0", q, 1'b0)
  @(posedge clk); #1 `CHECK("two edges after: q = 1", q, 1'b1)
  d = 0;
  @(posedge clk); #1 `CHECK("one edge after d fell: q still 1", q, 1'b1)
  @(posedge clk); #1 `CHECK("two edges after: q = 0", q, 1'b0)
  $finish;
end
~~~
~~~solution
module sync(input  logic clk, d,
            output logic q);
  logic mid;
  always_ff @(posedge clk) begin
    mid <= d;
    q   <= mid;
  end
endmodule
~~~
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

Negating in two's complement means "invert every bit, then add 1". Done one bit at a time from the LSB (the **least significant bit**, the rightmost one), that becomes a shortcut: **copy the bits up to and including the first 1, then invert every bit after it.** Example, 12 = 1100: the bits 0, 0 and the first 1 are copied (100), then the 1 above is inverted to 0: 0100 = 4, and 16 − 12 = 4.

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
