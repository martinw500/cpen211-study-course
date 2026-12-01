# Hold time and clock skew

```video
1OodJEhXHS4 | DDCA Ch3 - Part 14: ClockSkew · Sarah Harris · 10 min
```

By the end of this lesson you can check that a path is not too fast (the hold constraint), fix it with buffers, and say how clock skew hurts setup and hold.

[How fast can the clock go?](#/m3-time-2) showed that a path that is too *slow* is fixed by slowing the clock. This lesson is about the opposite problem.

## Step 1: A path that is too fast

R2 must hold on to the old D for `thold` after the edge (from [Setup, hold and clock-to-Q](#/m3-time-1)). But at the same edge, R1 starts sending a *new* value toward R2. The earliest that new value can reach R2 is `tccq + tcd`: R1's fastest clock-to-Q plus the fastest path through the logic. If it arrives before R2 has finished holding, it overwrites the value R2 was capturing. In Lecture 6 the instructor pictured two runners in a room, one at the start and one in the middle. At each edge both run forward, and the one in the middle should reach the far end while the other takes its place. If the back runner is too fast, it reaches the middle before the front one has left, and they collide.

The **hold constraint**: `tccq + tcd > thold`.

Notice that the clock period `Tc` is not in it. Both sides are measured from the *same* edge. The lecture slide says it plainly: if the hold constraint isn't met, the circuit won't work reliably at any frequency.

Worked example, the numbers from Lecture 6 (Sep 29): `tccq` = 30 ps, short path `tcd` = 25 ps, `thold` = 70 ps. The new data arrives 30 + 25 = 55 ps after the edge, but R2 needs D still until 70 ps. 55 < 70, so the hold constraint fails.

```quiz
The hold constraint fails. A teammate says: "We'll run the clock at half the speed, then it works." What happens?

- [ ] It works, because a slower clock gives the data more time to arrive. :: More time helps *setup*, where data must arrive in time. Hold asks for data not to arrive too soon after the same edge.
- [x] Nothing changes, because `Tc` is not in the hold constraint.
- [ ] It gets worse, because a slower clock has longer edges. :: Edge speed is not in the constraint. Neither is the period.
- [ ] It works only if `tcd` is also halved. :: Halving the logic delay would make the new data arrive even sooner.

> Both sides of `tccq + tcd > thold` come from the same edge, so the period does not appear. Only the fast path and the flip-flop can fix it: make the short path slower.
```

The C checks work as in [Setup, hold and clock-to-Q](#/m3-time-1): write the function as in Java, with no class around it. A comparison such as `a > b` is already 1 (true) or 0 (false), so it can be returned directly.

```code
title: Is the hold constraint met?
lang: c
hint: The new data arrives at `tccq_ps + tcd_ps`.
hint: It must arrive strictly later than `thold_ps`.
hint: `return tccq_ps + tcd_ps > thold_ps;`
Write `int hold_ok(int tccq_ps, int tcd_ps, int thold_ps)`: 1 if the hold constraint is met, 0 if not.

~~~starter
int hold_ok(int tccq_ps, int tcd_ps, int thold_ps) {
  return 1;
}
~~~
~~~check
CHECK("Lecture 6: 30 + 25 vs 70", 0, hold_ok(30, 25, 70));
CHECK("with a buffer: 30 + 50 vs 70", 1, hold_ok(30, 50, 70));
CHECK("exactly equal is not enough: 30 + 40 vs 70", 0, hold_ok(30, 40, 70));
CHECK("Example 3.10: 30 + 25 vs 60", 0, hold_ok(30, 25, 60));
~~~
~~~solution
int hold_ok(int tccq_ps, int tcd_ps, int thold_ps) {
  return tccq_ps + tcd_ps > thold_ps;
}
~~~
```

## Step 2: Fix it with buffers on the short path

A **buffer** is a gate that copies its input, and only costs time. To meet hold, make the short path slower by adding buffers to it. In Lecture 6, one 25 ps buffer on the short path makes `tcd` = 2 × 25 = 50 ps. Then 30 + 50 = 80 > 70, and hold is met.

Buffers go only on the *short* paths. The critical path keeps its 105 ps, so setup is not hurt, as long as the short path stays faster than the critical path (50 < 105).

```quiz
The instructor said fixing hold may force you to make a circuit slower: "you did too good of a job". Why not put buffers on every path, to be safe?

- [ ] Buffers only cost chip area, and they never change the timing at all. :: Buffers exist to add delay. They change timing, and that is the whole point.
- [ ] A buffer on the critical path gives the signal a boost and makes it faster. :: A buffer only copies its input after a delay. It cannot speed anything up.
- [x] It raises `tpd`, so the minimum period grows.
- [ ] The short path would then become the critical path. :: The critical path is the slowest one. Adding delay to a short path only makes it critical if it becomes slower than the long path.

> Hold needs the *fastest* path to be slow enough. Setup needs the *slowest* path to be fast enough. Extra delay on the slow path lengthens `Tc`, so only the short paths should get buffers.
```

The check below models R1 (clock-to-Q of 2 time units) and the short path to R2. R2 needs D to stay put for `thold` = 6 after the edge. The clock period is 20 and R2's `tsetup` is 3, so the new value must also arrive by 17. The check records when `y` (R2's D input) changes after the edge.

```code
title: Add buffers until hold is met
lang: sv
hint: Press Check. The starter has no buffer, so `y` changes 2 after the edge, which is less than `thold` = 6.
hint: Put a delay on the wire from `q` to `y`. The total after the edge must be more than 6 and at most 17.
hint: `assign #5 y = q;` gives 2 + 5 = 7.
Write `short_path`: a register `q` with a clock-to-Q of 2, then the output `y` as a buffered copy of `q`. Use the delay on the buffer to make `y` change more than 6 and at most 17 time units after each edge.

~~~starter
module short_path(input logic clk, d, output logic y);
  logic q;
  always_ff @(posedge clk)
    q <= #2 d;
  assign y = q;
endmodule
~~~
~~~check
logic clk = 0; always #10 clk = ~clk;
logic d, y;
short_path dut(.clk(clk), .d(d), .y(y));
time tedge, tchg;
int dt;
always @(y) tchg = $time;
initial begin
  d = 0;
  @(posedge clk);
  #5 d = 1;
  @(posedge clk); tedge = $time;
  #19 dt = tchg - tedge;
  `CHECK("y is 1 by the next edge", y, 1'b1)
  `CHECK_TRUE("y changes more than thold = 6 after the edge", dt > 6, $sformatf("y changed %0d after the edge", dt))
  `CHECK_TRUE("y changes by tsetup deadline (17)", dt <= 17, $sformatf("y changed %0d after the edge", dt))
  $finish;
end
~~~
~~~solution
module short_path(input logic clk, d, output logic y);
  logic q;
  always_ff @(posedge clk)
    q <= #2 d;
  assign #5 y = q;
endmodule
~~~
```

## Step 3: Clock skew

So far R1 and R2 got their clock edge at the same moment. On a real chip the clock travels along wires of different lengths, so it reaches different flip-flops at slightly different times. The difference is the **clock skew**, `tskew`. Two cases for the worst case:

- **Setup, CLK2 earlier than CLK1.** R2 captures sooner, so the data has a shorter deadline: `Tc >= tpcq + tpd + tsetup + tskew`.
- **Hold, CLK2 later than CLK1.** R2 keeps holding later, so the new data must wait longer: `tccq + tcd > thold + tskew`.

Skew makes both constraints harder.

```quiz
CLK2 reaches R2 30 ps *later* than CLK1 reaches R1. Compared with no skew, what happens to R2's setup and hold constraints?

- [ ] Both get worse, because skew always hurts. :: A late CLK2 gives the data extra time to arrive, so setup gets easier.
- [x] Setup gets easier, but hold gets harder.
- [ ] Setup gets harder, because the data is late. :: The data is not late. R2's edge is, and a later edge is a later deadline.
- [ ] Both get easier, because the clock edges are further apart. :: R2 samples later, which gives setup time, but it also needs D stable for longer after the (late) edge.

> A late CLK2 moves R2's whole aperture 30 ps later. The setup deadline moves later too, which is good. The hold window also ends later, so fast new data from R1 arrives before it ends, which is bad. In the opposite case, an early CLK2, hold is easier and setup is harder. The worst case for each is what the constraints use.
```

```code
title: The shortest period with skew
lang: c
hint: It is the setup rule from the last lesson with one more term.
hint: Add `tskew_ps` to `tpcq + tpd + tsetup`.
hint: `return tpcq_ps + tpd_ps + tsetup_ps + tskew_ps;`
Write `int min_period_skew_ps(int tpcq_ps, int tpd_ps, int tsetup_ps, int tskew_ps)`. The check includes DDCA Example 3.12 (flip-flops `tpcq` = 80 ps and `tsetup` = 50 ps, three gates of 40 ps, and 50 ps of skew).

~~~starter
int min_period_skew_ps(int tpcq_ps, int tpd_ps, int tsetup_ps, int tskew_ps) {
  return tpcq_ps + tpd_ps + tsetup_ps;
}
~~~
~~~check
CHECK("no skew: 80 + 120 + 50", 250, min_period_skew_ps(80, 120, 50, 0));
CHECK("Example 3.12: 50 ps skew", 300, min_period_skew_ps(80, 120, 50, 50));
CHECK("Lecture 6 numbers, 10 ps skew", 225, min_period_skew_ps(50, 105, 60, 10));
~~~
~~~solution
int min_period_skew_ps(int tpcq_ps, int tpd_ps, int tsetup_ps, int tskew_ps) {
  return tpcq_ps + tpd_ps + tsetup_ps + tskew_ps;
}
~~~
```

```code
title: Hold with skew
lang: c
hint: The hold rule with skew is `tccq + tcd > thold + tskew`.
hint: Return 1 when that is true.
hint: `return tccq_ps + tcd_ps > thold_ps + tskew_ps;`
Write `int hold_skew_ok(int tccq_ps, int tcd_ps, int thold_ps, int tskew_ps)`. The check uses the textbook's circuit: flip-flops with `tccq` = 30 ps and `thold` = 60 ps, and a short path of one 25 ps gate. Example 3.11 adds a buffer (`tcd` = 50 ps), and Example 3.13 asks what 50 ps of skew does to that fix.

~~~starter
int hold_skew_ok(int tccq_ps, int tcd_ps, int thold_ps, int tskew_ps) {
  return tccq_ps + tcd_ps > thold_ps;
}
~~~
~~~check
CHECK("short path 25, skew 0: 55 vs 60", 0, hold_skew_ok(30, 25, 60, 0));
CHECK("Example 3.11, one buffer (tcd = 50), no skew: 80 vs 60", 1, hold_skew_ok(30, 50, 60, 0));
CHECK("Example 3.13, same with 50 ps of skew: 80 vs 110", 0, hold_skew_ok(30, 50, 60, 50));
CHECK("tcd = 85 with 50 ps of skew: 115 vs 110", 1, hold_skew_ok(30, 85, 60, 50));
CHECK("exactly equal fails: tcd = 80, skew 50: 110 vs 110", 0, hold_skew_ok(30, 80, 60, 50));
~~~
~~~solution
int hold_skew_ok(int tccq_ps, int tcd_ps, int thold_ps, int tskew_ps) {
  return tccq_ps + tcd_ps > thold_ps + tskew_ps;
}
~~~
```

## Step 4: Put it together: how much skew can a circuit take?

Turn each constraint around and it gives a skew budget:

- Setup: `tskew <= Tc - (tpcq + tpd + tsetup)`, which is the slack from [How fast can the clock go?](#/m3-time-2).
- Hold: `tskew < (tccq + tcd) - thold`.

```quiz
From DDCA Question 3.9 (solution in the book): "Consider a block of logic between two registers. Explain the timing constraints. If you add a buffer on the clock input of the receiver (the second flip-flop), does the setup time constraint get better or worse?"

- [ ] Worse, because the buffer adds extra delay to the data path of the circuit. :: The buffer is on the *clock* path to the receiver, not on the data path.
- [ ] No change, because the setup constraint does not involve the clock at all. :: Setup is measured against the clock edge at the receiver, so moving that edge changes it.
- [x] Better: the receiver's clock is later, so data gets more time.
- [ ] Better, and the hold constraint gets better in the same way as setup. :: The same late clock makes hold worse, as in the quiz in Step 3.

> The book's answer: with the buffer, the receiver's clock arrives later, by the buffer's contamination delay, so `tpd` must now be less than `Tc + tcd_BUF - (tpcq + tsetup)`. The buffer gives setup that much extra time. It costs hold margin, because the receiver's clock edge is now later than the sender's.
```

```code
title: Skew budgets
lang: c
hint: Setup budget: the period minus everything the setup rule spends.
hint: Hold budget: `tccq + tcd - thold`. The real skew must be strictly less than this.
hint: `return tc_ps - (tpcq_ps + tpd_ps + tsetup_ps);` and `return tccq_ps + tcd_ps - thold_ps;`
Two official exercises, both with solutions in the book. DDCA Exercise 3.33 is Ben's chain of three XORs from [How fast can the clock go?](#/m3-time-2) (XOR: `tpd` = 100 ps, `tcd` = 55 ps; flip-flops: `tsetup` = 60, `thold` = 20, `tpcq` = 70, `tccq` = 50 ps):

- "(b) How much clock skew can the circuit tolerate if it must operate at 2 GHz?"
- "(c) How much clock skew can the circuit tolerate before it might experience a hold time violation?"

DDCA Exercise 3.35 is the Spartan 3 FPGA (CLB `tcd` = 0.30 ns; flip-flop `tccq` = 0.50 ns, `thold` = 0 ns): "(b) Suppose that all paths between flip-flops pass through at least one CLB. How much clock skew can the FPGA have without violating the hold time?"

Write two functions, `int setup_skew_ps(int tc_ps, int tpcq_ps, int tpd_ps, int tsetup_ps)` (the most skew the setup constraint allows) and `int hold_skew_ps(int tccq_ps, int tcd_ps, int thold_ps)` (skew must stay below this). All times in ps.

~~~starter
int setup_skew_ps(int tc_ps, int tpcq_ps, int tpd_ps, int tsetup_ps) {
  return 0;
}
int hold_skew_ps(int tccq_ps, int tcd_ps, int thold_ps) {
  return 0;
}
~~~
~~~check
CHECK("3.33(b): 2 GHz is 500 ps; 500 - (70 + 300 + 60)", 70, setup_skew_ps(500, 70, 300, 60));
CHECK("3.33(c): (50 + 55) - 20", 85, hold_skew_ps(50, 55, 20));
CHECK("3.35(b): FPGA, (500 + 300) - 0", 800, hold_skew_ps(500, 300, 0));
CHECK("3.33(d): Alyssa's tree, (50 + 110) - 20", 140, hold_skew_ps(50, 110, 20));
~~~
~~~solution
int setup_skew_ps(int tc_ps, int tpcq_ps, int tpd_ps, int tsetup_ps) {
  return tc_ps - (tpcq_ps + tpd_ps + tsetup_ps);
}
int hold_skew_ps(int tccq_ps, int tcd_ps, int thold_ps) {
  return tccq_ps + tcd_ps - thold_ps;
}
~~~
```

In Exercise 3.33 (b), the chain has `tpd` = 300 ps, and 2 GHz is a 500 ps period, so the answer is 70 ps. In (c) the short path is one XOR with `tcd` = 55 ps, so the circuit tolerates less than 85 ps of skew before hold fails. Alyssa's tree from part (d) has two XORs on every path, so `tcd` = 110 ps and it tolerates less than 140 ps. In Exercise 3.35 (b), the book's answer 0.8 ns is 800 ps.

## Recap

- The hold constraint is `tccq + tcd > thold`. It has no `Tc` in it, so slowing the clock cannot fix it.
- Fix a hold problem by adding buffers on the short paths only. The critical path stays as it is.
- Clock skew is the difference in when two flip-flops get the clock. It makes both constraints harder: `Tc >= tpcq + tpd + tsetup + tskew` and `tccq + tcd > thold + tskew`.
- A late clock at the receiver helps setup and hurts hold.
- Each constraint gives a skew budget. The smaller one is the most skew the circuit can tolerate.
