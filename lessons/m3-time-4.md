# Metastability and synchronizers

```video
dXU1py-Od1g | Introduction to FPGA Part 10 - Metastability and Clock Domain Crossing · DigiKey · 13 min
```

By the end of this lesson you can say why a signal from outside the clock's world can break a flip-flop, and build the two-flip-flop synchronizer that makes that failure very unlikely.

## Step 1: The outside world ignores your clock

[Setup, hold and clock-to-Q](#/m3-time-1) said D must be steady around every clock edge. Inside your circuit, that is the clock's job: every flip-flop changes just after an edge, so the next flip-flop sees steady data ([Hold time and clock skew](#/m3-time-3) covers when that fails).

A button is different. The person pressing it has no idea where the clock edges are. In Lecture 6 (Sep 29) the instructor asked whether you care, when you push a vending machine button, how close it is to the machine's rising edge. You don't. So sometimes the press will land inside the flip-flop's aperture. He put it bluntly: "If your circuits interact with the outside world, they will never work," because "you're going to violate the setup and hold times on a regular basis".

Any input that changes at times unrelated to your clock is called **asynchronous**. At 50 MHz the clock period is 20,000 ps. With `tsetup` = 60 ps and `thold` = 70 ps the aperture is 130 ps. A press at a random moment lands in it about 130 / 20,000 = 0.65% of the time, once in about 150 presses. That sounds rare, but a device is pressed thousands of times.

The C check works as in [Setup, hold and clock-to-Q](#/m3-time-1): write the function as in Java, with no class around it, and a comparison such as `a < b` is already 1 or 0. `%` is the remainder, as in Java: `40030 % 20000` is 30.

```code
title: Did the press hit the aperture?
lang: c
hint: Take the press time modulo the period to find where it falls after the previous edge.
hint: It is unsafe if that position is below `hold_ps` (just after an edge) or above `period_ps - setup_ps` (just before the next one).
hint: `int r = press_ps % period_ps; return r < hold_ps || r > period_ps - setup_ps;`
Clock edges are at 0, `period_ps`, 2 × `period_ps`, ... Write `int hits_aperture(int press_ps, int period_ps, int setup_ps, int hold_ps)`: 1 if a change at `press_ps` lands inside an aperture, otherwise 0. Exactly at the boundary of the window is safe.

~~~starter
int hits_aperture(int press_ps, int period_ps, int setup_ps, int hold_ps) {
  return 0;
}
~~~
~~~check
CHECK("mid-period", 0, hits_aperture(10000, 20000, 60, 70));
CHECK("30 ps after an edge (hold)", 1, hits_aperture(40030, 20000, 60, 70));
CHECK("50 ps before an edge (setup)", 1, hits_aperture(19950, 20000, 60, 70));
CHECK("exactly thold after an edge", 0, hits_aperture(20070, 20000, 60, 70));
CHECK("exactly tsetup before an edge", 0, hits_aperture(19940, 20000, 60, 70));
~~~
~~~solution
int hits_aperture(int press_ps, int period_ps, int setup_ps, int hold_ps) {
  int r = press_ps % period_ps;
  return r < hold_ps || r > period_ps - setup_ps;
}
~~~
```

```quiz
The aperture is only 0.65% of each period. Why does the instructor still say a circuit that reads outside inputs "will never work" without extra care?

- [ ] Because a hit damages the flip-flop permanently, so one hit ends the device. :: A hit does not damage the flip-flop. It makes one sample unreliable.
- [ ] Because people always press buttons exactly when the clock edge arrives. :: The press times are unrelated to the clock. That is the problem: some will land in the aperture, and you cannot choose which.
- [x] A small chance on every press adds up to a failure that does happen.
- [ ] Because a button moves too slowly for a clock that runs at 50 MHz. :: A press lasts millions of clock cycles. Speed is not the problem.

> Each press is a small chance of landing in the aperture. Over thousands of presses it becomes a near certainty. The failure is rare, random and hard to reproduce, so you design against it instead of hoping.
```

## Step 2: Metastability: the ball on the hill

What does a flip-flop do when D changes inside its aperture? It cannot decide whether D was 0 or 1 at the edge. The result is **metastability**: Q hangs at a voltage between 0 and 1 for an unknown time before settling.

A **bistable** device (recall [A loop that remembers: the SR latch](#/m3-mem-1)) has two stable states and one balanced state between them. Picture a ball on a hill between two valleys:

```text
          o     <- metastable: balanced on top
         / \
        /   \
   ____/     \____
   valley 0     valley 1
   (stable)     (stable)
```

If D is clearly 0 or clearly 1 at the edge, the ball is pushed into the matching valley. If D changes right at the edge, the ball is released on the top. Any tiny disturbance tips it, but nobody can say which way, or how long it will take. The waveform at Q after an aperture hit is one of:

1. Q goes to 0 cleanly.
2. Q goes to 1 cleanly.
3. Q hesitates at a middle voltage for a while, and then settles to 0 or 1.
4. Q wobbles up and down, and then settles to 0 or 1.

The longer you wait, the less likely Q is still undecided. But no wait is long enough to make it impossible.

```quiz
D changed 10 ps before the edge, inside the flip-flop's 60 ps setup time. Which of these can Q do next? Select all.

- [x] Go cleanly to the new value of D.
- [x] Stay at the old value, as if the edge missed the change.
- [x] Hang near the middle voltage for a while, then fall to 0 or rise to 1.
- [ ] Settle within a fixed time that the data sheet promises. :: There is no such promise. A longer wait makes "still undecided" less likely, but never impossible.
- [x] Wobble up and down a few times, then settle.

> An aperture hit can give any of the four waveforms: clean 0, clean 1, a hesitation, or a wobble. Which one, and how long the last two last, is down to chance. That is why the fix (next step) gives Q time rather than trying to predict it.
```

Why is a middle voltage so dangerous? Recall [Logic levels and the forbidden zone](#/m1-volt-1): HCMOS reads 0 up to 1.0 V and 1 from 2.3 V, and promises nothing in between. A real gate still flips somewhere in that zone, and the exact point differs a little from gate to gate. Say Q hangs at 1.6 V and two gates read it. One gate flips at 1.5 V, so it reads 1. The other flips at 1.8 V, so it reads 0. The same wire is a 1 to one part of the circuit and a 0 to another. A state machine fed that way can jump to a state it could never reach.

```code
title: Two gates read a middle voltage
lang: sv
hint: Press Check. The starter gives both gates the same switching point, so they always agree.
hint: Gate A reads 1 above 1500 mV, gate B above 1800 mV. `disagree` is 1 when exactly one of them reads 1.
hint: `assign a = (q_mv > 1500); assign b = (q_mv > 1800); assign disagree = a ^ b;`
Write `two_readers`. The input `q_mv` is Q's voltage in millivolts, as in [Logic levels and the forbidden zone](#/m1-volt-1). Gate A reads a 1 when `q_mv` is above 1500, and gate B when it is above 1800. `disagree` is 1 when the two gates read different values.

~~~starter
module two_readers(input logic [11:0] q_mv, output logic a, b, disagree);
  assign a = (q_mv > 1650);
  assign b = (q_mv > 1650);
  assign disagree = 0;
endmodule
~~~
~~~check
logic [11:0] q_mv;
logic a, b, disagree;
two_readers dut(.q_mv(q_mv), .a(a), .b(b), .disagree(disagree));
initial begin
  q_mv = 3300; #1 `CHECK("3300 mV: a", a, 1'b1) `CHECK("3300 mV: b", b, 1'b1) `CHECK("3300 mV: disagree", disagree, 1'b0)
  q_mv = 0;    #1 `CHECK("0 mV: a", a, 1'b0) `CHECK("0 mV: b", b, 1'b0) `CHECK("0 mV: disagree", disagree, 1'b0)
  q_mv = 1600; #1 `CHECK("1600 mV: a", a, 1'b1) `CHECK("1600 mV: b", b, 1'b0) `CHECK("1600 mV: disagree", disagree, 1'b1)
  q_mv = 1700; #1 `CHECK("1700 mV: disagree", disagree, 1'b1)
  q_mv = 1900; #1 `CHECK("1900 mV: disagree", disagree, 1'b0)
  q_mv = 1500; #1 `CHECK("1500 mV: a (not above 1500)", a, 1'b0)
  $finish;
end
~~~
~~~solution
module two_readers(input logic [11:0] q_mv, output logic a, b, disagree);
  assign a = (q_mv > 1500);
  assign b = (q_mv > 1800);
  assign disagree = a ^ b;
endmodule
~~~
```

A clean 0 or 1 is far from both switching points, so every gate agrees. Only a voltage in the forbidden zone splits them. The cure is to give Q time to leave the middle before anything reads it.

## Step 3: The two-flip-flop synchronizer

A **synchronizer** takes an asynchronous input and gives you a version of it that follows your clock. It is two flip-flops in a row, both on your clock, with *nothing* between them:

```text
           +-----+   n1   +-----+
 d  ------>| F1  |------->| F2  |------> q   (safe to use)
 (async)   |     |        |     |
 clk ----->|>    |  clk ->|>    |
           +-----+        +-----+
```

If D hits F1's aperture, F1 may go metastable. But F2 does not look at `n1` until the *next* edge, a whole period later (minus F2's setup time). That is enough time for `n1` to settle almost always. Two rules follow:

- No logic and no long wire between F1 and F2. Delay there eats the settling time.
- The price is latency. A change on `d` reaches `q` two edges after the edge that samples it (one to enter F1, one to enter F2), so the input is seen one to two cycles late.

A synchronizer lowers the chance of failure. It cannot make it zero.

You already know the code: it is `syncgood` from [Blocking and nonblocking assignment](#/m3-reg-4), with `<=` in both lines. The check below changes `d` right after an edge, then looks at `q` after each of the next two edges.

```code
title: A two-flip-flop synchronizer
lang: sv
hint: Press Check. The starter has only one flip-flop, so `q` follows `d` after one edge, not two.
hint: Add a second register, `n1`, between `d` and `q`.
hint: `n1 <= d; q <= n1;` both with `<=` inside the same `always_ff`.
Write `sync2`: `q` shows `d` exactly two rising edges later.

~~~starter
module sync2(input logic clk, d, output logic q);
  always_ff @(posedge clk)
    q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic d, q;
sync2 dut(.clk(clk), .d(d), .q(q));
initial begin
  d = 0;
  repeat (3) @(posedge clk);
  #1 d = 1;
  @(posedge clk); #1 `CHECK("1 edge after d rises: q is still 0", q, 1'b0)
  @(posedge clk); #1 `CHECK("2 edges after d rises: q is 1", q, 1'b1)
  d = 0;
  @(posedge clk); #1 `CHECK("1 edge after d falls: q is still 1", q, 1'b1)
  @(posedge clk); #1 `CHECK("2 edges after d falls: q is 0", q, 1'b0)
  $finish;
end
~~~
~~~solution
module sync2(input logic clk, d, output logic q);
  logic n1;
  always_ff @(posedge clk) begin
    n1 <= d;
    q <= n1;
  end
endmodule
~~~
```

```code
title: How long does F1 have to settle?
lang: c
hint: F1's output must be steady `tsetup` before F2's edge, and any logic in between uses time too.
hint: Start from the period, then subtract `tsetup_ps` and `tlogic_ps`.
hint: `return tc_ps - tsetup_ps - tlogic_ps;`
F1's output has one period to settle, minus F2's setup time, minus any delay between the two flip-flops. Write `int settle_ps(int tc_ps, int tsetup_ps, int tlogic_ps)`.

~~~starter
int settle_ps(int tc_ps, int tsetup_ps, int tlogic_ps) {
  return tc_ps;
}
~~~
~~~check
CHECK("50 MHz, nothing between", 19940, settle_ps(20000, 60, 0));
CHECK("an inverter of 30 ps between", 19910, settle_ps(20000, 60, 30));
CHECK("a 200 MHz clock, nothing between", 4940, settle_ps(5000, 60, 0));
~~~
~~~solution
int settle_ps(int tc_ps, int tsetup_ps, int tlogic_ps) {
  return tc_ps - tsetup_ps - tlogic_ps;
}
~~~
```

```quiz
A teammate puts an inverter between F1 and F2 "to save a gate later". Why does that weaken the synchronizer?

- [ ] The inverter changes the value, so `q` ends up being the wrong bit. :: The value only needs inverting once. The problem is the time the gate takes, not the value.
- [ ] The inverter forces F2 to need a separate clock of its own. :: Both flip-flops can share the clock. Nothing needs a new clock.
- [x] Its delay uses up time that F1's output needed to settle.
- [ ] F1 and F2 are no longer connected, so `q` would never change at all. :: The flip-flops are still connected, through the inverter.

> `n1` has one clock period, minus F2's setup time, to leave the middle voltage. Any delay between F1 and F2 comes out of that time, and the chance that F2 sees a half-settled value rises.
```

## Step 4: Several signals from another clock

A sensor board sends a reading to your board. It has its own clock. It sends 5 signals: `ready` (1 means the reading is valid) and `reading[3:0]`. Your board must put **all 5** through a two-flip-flop synchronizer, clocked by its own clock. Lab 6 sends key presses between two boards in the same way.

There is a catch. Each of the 5 synchronizers can be hit on its own, so one signal may come out a cycle earlier or later than the others. When your board first sees `ready` high, some reading bits may still be old. Lab 6 gives two rules for this:

- The sender holds all signals constant for at least 3 cycles.
- The receiver reads the data **one cycle after** it sees the valid signal.

Say the synchronized `ready` first reads 1 in cycle 3. Then the reading bits are all there by cycle 4, and the sender is still holding them.

You already followed the second rule in [FSMs that drive registers and counters](#/m3-hdl-4): `scale_rx` used a 3-state controller (IDLE, SEEN, WAIT) to load once, one cycle after `done`. Now you know the reason for that extra cycle. This time, build the same behaviour from two flip-flops instead of an FSM.

To find the cycle where `ready` is *first* seen, keep last cycle's value in one more flip-flop, `rprev <= s2[4];`. Then `~rprev & s2[4]` is 1 only when `ready` is 1 now and was 0 one edge ago. This is a **rising-edge detector**, the Mealy machine from [Moore and Mealy machines](#/m3-fsm-4) and the `btn & ~prev` shortcut from [Buttons: waiting for the release](#/m3-hdl-3). A trace, after each edge:

```text
edge              1  2  3  4  5
s2[4] (ready)     0  0  1  1  1
rprev             0  0  0  1  1
~rprev & s2[4]    0  0  1  0  0
```

It is 1 for exactly one cycle, however long `ready` stays high.

The starter below synchronizes all 5 signals together, but loads the reading in the same cycle `ready` is first seen.

```code
title: Load the reading one cycle after ready
lang: sv
hint: Press Check. Reading A passes, but when the bits arrive one cycle later than `ready`, the starter loads the old bits.
hint: Add one register `start` that remembers "ready was just seen rising", and load only when `start` is 1.
hint: `start <= ~rprev & s2[4];` and then `if (start) value <= s2[3:0];`
Finish `sensor_rx`. `s2` is the synchronized `{ready, reading}`: bit 4 is `ready` (active-high) and bits 3:0 are the reading. Load `value` once, one cycle after `ready` is first seen high. (At the end of a reading the bits may also drop a cycle before `ready` does, so loading on every cycle `ready` is high picks up the wrong bits.)

~~~starter
module sensor_rx(input logic clk, ready, input logic [3:0] reading,
                 output logic [3:0] value);
  logic [4:0] s1, s2;
  logic rprev;
  always_ff @(posedge clk) begin
    s1 <= {ready, reading};
    s2 <= s1;
    rprev <= s2[4];
    if (~rprev & s2[4]) value <= s2[3:0];
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic ready = 0;
logic [3:0] reading = 0, value;
sensor_rx dut(.clk(clk), .ready(ready), .reading(reading), .value(value));
initial begin
  repeat (3) @(posedge clk);
  #1 ready = 1; reading = 4'hA;
  repeat (5) @(posedge clk);
  #1 ready = 0; reading = 0;
  repeat (4) @(posedge clk);
  #1 `CHECK("reading A, bits and ready arrive together", value, 4'hA)
  ready = 1;
  @(posedge clk); #1 reading = 4'h5;
  repeat (5) @(posedge clk);
  #1 ready = 0; reading = 0;
  repeat (4) @(posedge clk);
  #1 `CHECK("reading 5, bits arrive a cycle after ready", value, 4'h5)
  ready = 1; reading = 4'h3;
  repeat (4) @(posedge clk);
  #1 reading = 0;
  @(posedge clk); #1 ready = 0;
  repeat (4) @(posedge clk);
  #1 `CHECK("reading 3, bits drop a cycle before ready", value, 4'h3)
  $finish;
end
~~~
~~~solution
module sensor_rx(input logic clk, ready, input logic [3:0] reading,
                 output logic [3:0] value);
  logic [4:0] s1, s2;
  logic rprev, start;
  always_ff @(posedge clk) begin
    s1 <= {ready, reading};
    s2 <= s1;
    rprev <= s2[4];
    start <= ~rprev & s2[4];
    if (start) value <= s2[3:0];
  end
endmodule
~~~
```

```quiz
From Lab 6: "Although both boards have highly accurate 50MHz clock, these clocks operate independently". Why must the receiver still use a synchronizer?

- [ ] One clock is a little faster, and a synchronizer slows it down to match. :: A synchronizer does not touch either clock. It only delays the incoming signals by up to two of the receiver's edges.
- [ ] A synchronizer makes the incoming signal arrive faster than before. :: It makes the signal later, by up to two cycles.
- [x] The edges never line up, so some changes land in the aperture.
- [ ] A 50 MHz clock cannot be shared between two boards without trouble. :: Each board has its own, and they can both be at 50 MHz. The sender's data is unrelated to the receiver's clock edges.

> The sender changes its signals after *its* clock edges. The receiver samples on *its* edges. Because the two sets of edges drift against each other, sooner or later a change lands inside the receiver's aperture. A synchronizer cannot prevent that, but it makes the resulting metastability very unlikely to reach the logic.
```

## Step 5: Put it together: counting button presses

A synchronizer fixes *timing* between clocks. It does not fix a button that bounces. Recall [Clock signals, and why a button is a bad clock](#/m1-time-3): one press can give several quick 0/1 changes. A synchronizer delivers every one of them, two cycles late. Cleaning up bounce takes a de-glitch circuit such as the SR latch in [A loop that remembers: the SR latch](#/m3-mem-1), or a debouncer.

Here is a smaller case: a clean button that stays pressed for many cycles. A press counter needs three parts: a synchronizer, the rising-edge detector from Step 4 (`s2 & ~prev` is 1 for one cycle when `s2` goes from 0 to 1), and an enabled counter.

```code
title: Count presses, not cycles
lang: sv
hint: Press Check. The starter never counts.
hint: Keep the previous synchronized value in `prev`, then count when `s2` is 1 and `prev` is 0.
hint: `prev <= s2;` and `else if (s2 & ~prev) count <= count + 1;`
Finish `press_counter`. The button goes through a synchronizer (`s1`, `s2`). `count` goes up by one for each press, however many cycles the button is held. Reset is synchronous, as in [Enable and reset](#/m3-reg-3).

~~~starter
module press_counter(input logic clk, reset, btn, output logic [3:0] count);
  logic s1, s2, prev;
  always_ff @(posedge clk) begin
    s1 <= btn;
    s2 <= s1;
    if (reset) count <= 0;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset = 1, btn = 0;
logic [3:0] count;
press_counter dut(.clk(clk), .reset(reset), .btn(btn), .count(count));
initial begin
  repeat (4) @(posedge clk);
  #1 reset = 0;
  repeat (2) @(posedge clk);
  #1 btn = 1;
  repeat (6) @(posedge clk);
  #1 btn = 0;
  repeat (4) @(posedge clk);
  #1 `CHECK("one 6-cycle press", count, 4'd1)
  btn = 1;
  repeat (3) @(posedge clk);
  #1 btn = 0;
  repeat (4) @(posedge clk);
  #1 `CHECK("a 3-cycle press", count, 4'd2)
  btn = 1;
  repeat (9) @(posedge clk);
  #1 btn = 0;
  repeat (4) @(posedge clk);
  #1 `CHECK("a 9-cycle press", count, 4'd3)
  $finish;
end
~~~
~~~solution
module press_counter(input logic clk, reset, btn, output logic [3:0] count);
  logic s1, s2, prev;
  always_ff @(posedge clk) begin
    s1 <= btn;
    s2 <= s1;
    prev <= s2;
    if (reset) count <= 0;
    else if (s2 & ~prev) count <= count + 1;
  end
endmodule
~~~
```

```quiz
A student's DE10-Lite KEY button gave about 6 clock edges per press (61 counts after 10 presses), even though their input went through a synchronizer. The instructor said that needs a de-glitch circuit, not a synchronizer. Why?

- [ ] The synchronizer was missing a third flip-flop in the chain. :: A third flip-flop would only delay the signal one more cycle. It cannot remove changes that are really there.
- [x] The button bounced, and a synchronizer passes every change on.
- [ ] The synchronizer stretched each press to last six times longer. :: It only delays the signal by one or two cycles.
- [ ] The counter needs a faster clock to be able to see all 10 presses. :: The counter saw too many edges, not too few.

> A synchronizer solves the timing between the outside world and your clock. Bounce is a different problem: the signal truly changes several times. A de-glitch circuit (an SR latch, or a debouncer that waits for the signal to stay steady) removes the extra changes, and the synchronizer then makes the clean result safe to sample.
```

## Recap

- An input that changes at times unrelated to your clock is asynchronous. Sooner or later it changes inside a flip-flop's aperture.
- That can leave the flip-flop metastable: its output hangs between 0 and 1 for an unpredictable time, and the longer you wait the less likely it still is.
- A synchronizer is two flip-flops in a row on your clock with nothing between them. It gives metastability a whole period to settle, costs one to two cycles, and never makes failure impossible.
- Lab 6 rules: synchronize every signal from the other board, have the sender hold them for at least 3 cycles, and sample the code one cycle after valid is seen.
- A synchronizer does not remove switch bounce. That needs a de-glitch circuit.
