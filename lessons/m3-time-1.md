# Setup, hold and clock-to-Q

```video
2V41i4xVTZ8 | Setup, Hold, Propagation Delay, Timing Errors, Metastability in FPGA · nandland · 11 min
```

By the end of this lesson you can say how long D must stay still around a clock edge (setup and hold), and when Q changes after the edge (clock-to-Q).

The video also covers metastability, which [Metastability and synchronizers](#/m3-time-4) teaches. Skip that part for now.

## Step 1: D must hold still around the edge

[The D flip-flop](#/m3-mem-3) copied D to Q "at the rising edge". But an edge is not an instant. Inside the flip-flop, the transistors need a little time to notice D and lock it in. It is like a camera: the subject must stay still for a moment before the shutter and a moment after. Two times describe this:

- **Setup time** (`tsetup`): D must not change during this long *before* the edge.
- **Hold time** (`thold`): D must not change during this long *after* the edge.

Together they are the **aperture**, `ta = tsetup + thold`. Everything is measured in **picoseconds** (ps): one ps is a millionth of a millionth of a second. Real flip-flops need tens of ps.

Lecture 6 (Sep 29) used `tsetup` = 60 ps and `thold` = 70 ps. With the edge at 100 ps:

```text
time (ps)  0        40                 100                  170       200
           |--------|-------------------|--------------------|---------|-->
                    |<-- setup 60 ps -->|<--- hold 70 ps --->|
                    |<---------- aperture 130 ps ----------->|
                                      edge
   D may change     |       D must not change in here        | D may change
```

D may change at 20 ps (before the window opens) or at 190 ps (after it closes). A change at 120 ps lands inside the aperture, and the flip-flop might store the old value, the new one, or something in between ([Metastability and synchronizers](#/m3-time-4) says what).

```quiz
The edge is at 100 ps, with `tsetup` = 60 ps and `thold` = 70 ps. D changes at the times below, one change per waveform. Which waveforms are safe? Select all.

- [x] D changes at 20 ps.
- [ ] D changes at 50 ps. :: The window opens at 100 - 60 = 40 ps. A change at 50 ps is 50 ps before the edge, and the flip-flop needs 60.
- [ ] D changes at 120 ps. :: This is 20 ps after the edge, but the flip-flop needs D still for 70 ps after it.
- [x] D changes at 190 ps.

> The unsafe window runs from 100 - 60 = 40 ps to 100 + 70 = 170 ps. Changes at 50 ps and 120 ps are inside it. Changes at 20 ps and 190 ps are outside, so those two waveforms are safe.
```

Now write the check as code. Times are measured from the edge, so a change 30 ps before the edge is `-30`, and 30 ps after it is `30`. A change exactly at the edge of the window (`-tsetup` or `thold`) is still safe.

This check is written in **C**, the language Module 6 teaches. Timing is arithmetic, and for arithmetic C reads just like Java: `int`, `+ - * /`, `if`, `return`. Two small differences. The function stands on its own, with no class and no `public static` around it. And in C a comparison such as `a <= b` is already a number, 1 for true and 0 for false, so `return a <= b;` returns 1 or 0 (the Java-style `return a <= b ? 1 : 0;` works too). The **Check** button calls your function with the numbers in the check and compares what it returns.

```code
title: Is this D change safe?
lang: c
hint: A change is unsafe when it lands strictly inside the window, between `-setup_ps` and `hold_ps`.
hint: Return 1 when `change_ps <= -setup_ps` or `change_ps >= hold_ps`, and 0 otherwise.
hint: `return change_ps <= -setup_ps || change_ps >= hold_ps;`
Write `int d_ok(int change_ps, int setup_ps, int hold_ps)`. The clock edge is at 0. `change_ps` is when D changes, negative for before the edge. Return 1 if the change is safe and 0 if it is inside the aperture.

~~~starter
int d_ok(int change_ps, int setup_ps, int hold_ps) {
  return 1;
}
~~~
~~~check
CHECK("change at -80 (before setup)", 1, d_ok(-80, 60, 70));
CHECK("change at -50 (inside setup)", 0, d_ok(-50, 60, 70));
CHECK("change at 20 (inside hold)", 0, d_ok(20, 60, 70));
CHECK("change at 190 (after hold)", 1, d_ok(190, 60, 70));
CHECK("change at 70 (exactly thold)", 1, d_ok(70, 60, 70));
CHECK("change at 0 (at the edge)", 0, d_ok(0, 60, 70));
~~~
~~~solution
int d_ok(int change_ps, int setup_ps, int hold_ps) {
  return change_ps <= -setup_ps || change_ps >= hold_ps;
}
~~~
```

## Step 2: Clock-to-Q: when does Q change?

After the edge, Q does not change at once either. The flip-flop needs time to push its new value out. Two delays describe it (you met the pair `tpd` and `tcd` for gates in [Contamination delay and the critical path](#/m2-block-4)):

- **Contamination clock-to-Q** (`tccq`): the *earliest* Q might start changing after the edge.
- **Propagation clock-to-Q** (`tpcq`): the *latest* time Q is surely stable at its new value.

Lecture 6's numbers: `tccq` = 30 ps and `tpcq` = 50 ps.

```text
time after edge (ps)  0          30                   50
                      |          |                    |
CLK               ____‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾
Q                  old  old  old |????? changing ?????| new  new
                               tccq                 tpcq
                            (may start)         (surely done)
```

Between 30 ps and 50 ps, Q may be old, new, or in between, so nothing downstream may rely on it. After 50 ps it is the new value for sure.

The simulator has no such window. In it, you pick one number and Q changes exactly that long after the edge. In a clocked block you write it as `q <= #3 d;`: "q gets d, 3 time units after the edge". The `#3` goes right after `<=`, just as `assign #3` put the delay after `assign`. Here the number stands for both `tccq` and `tpcq`. Like every `#` delay, it only exists in simulation; real hardware gets its delays from its transistors.

The check below records when `q` changes, the way [Gates take time: propagation delay](#/m1-time-1) measured gates with `always @(y)`, and compares it with the edge time.

```code
title: A flip-flop with a clock-to-Q delay
lang: sv
hint: Press Check. The starter changes Q at the edge itself, so the difference is 0.
hint: Put a delay in the `<=` line, between the `<=` and `d`. Writing `#3 q <= d;` is an error inside `always_ff`.
hint: `q <= #3 d;`
Write `flop_cq`, a D flip-flop whose Q changes exactly 3 time units after each rising edge of `clk`.

~~~starter
module flop_cq(input logic clk, d, output logic q);
  always_ff @(posedge clk)
    q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic d, q;
flop_cq dut(.clk(clk), .d(d), .q(q));
time tedge, tchg;
int dt;
always @(q) tchg = $time;
initial begin
  d = 0;
  @(posedge clk);
  #8 d = 1;
  @(posedge clk); tedge = $time;
  #12 dt = tchg - tedge;
  `CHECK("q changes 3 after the edge", dt, 3)
  `CHECK("q is 1 now", q, 1'b1)
  $finish;
end
~~~
~~~solution
module flop_cq(input logic clk, d, output logic q);
  always_ff @(posedge clk)
    q <= #3 d;
endmodule
~~~
```

```quiz
A flip-flop has `tccq` = 30 ps and `tpcq` = 50 ps. A gate downstream looks at Q 40 ps after the edge. What can it rely on?

- [ ] Q is the new value, because 40 ps is more than `tccq`. :: `tccq` is when Q *may start* changing. The value is only guaranteed after `tpcq`.
- [ ] Q is still the old value, because 40 ps is less than `tpcq`. :: Q might already have changed. It is allowed to start changing at 30 ps.
- [x] Nothing. Q may be old, new or in between.
- [ ] Q is exactly halfway between the two values. :: Q is not guaranteed to be anything. It might be fully old, fully new, or part-way.

> Between `tccq` and `tpcq` Q is in its "changing" window. Only before `tccq` is it surely old, and only after `tpcq` is it surely new.
```

## Step 3: A path from one register to the next

In a clocked circuit, registers are joined by logic. Data leaves register R1 at an edge, goes through gates, and arrives at the D input of register R2.

```text
        +----+         +------------+         +----+
 d ---->| R1 |--Q1---->|   logic    |---D2--->| R2 |---> q
        +----+         +------------+         +----+
          ^                                      ^
         clk ------------------------------------+
```

After the edge, D2 can start changing at `tccq + tcd` (the fastest clock-to-Q plus the fastest path through the logic). It is surely settled at `tpcq + tpd` (the slowest of both). With the Lecture 6 numbers, `tccq` = 30, `tpcq` = 50, a short path `tcd` = 25 ps, and a long path of three gates `tpd` = 3 × 35 = 105 ps:

- earliest change of D2: 30 + 25 = 55 ps after the edge
- latest settle of D2: 50 + 105 = 155 ps after the edge

D2 is unstable for 155 - 55 = 100 ps after every edge. Later lessons need R2's aperture to stay outside that window.

```code
title: Two stages, one number each
lang: sv
hint: The starter has the right parts but no delays. Each part needs its own `#` number.
hint: The register line gets the clock-to-Q: `q1 <= #2 d;`.
hint: The gate line gets the gate delay: `assign #3 y = ~q1;`.
Write `stage`: a register that takes `d` with a clock-to-Q of 2, followed by a NOT gate with a delay of 3, giving `y`. After an edge, `y` should change 2 + 3 = 5 time units later.

~~~starter
module stage(input logic clk, d, output logic y);
  logic q1;
  always_ff @(posedge clk)
    q1 <= d;
  assign y = ~q1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic d, y;
stage dut(.clk(clk), .d(d), .y(y));
time tedge, tchg;
int dt;
always @(y) tchg = $time;
initial begin
  d = 0;
  @(posedge clk);
  #8 d = 1;
  @(posedge clk); tedge = $time;
  #12 dt = tchg - tedge;
  `CHECK("y changes 5 after the edge", dt, 5)
  `CHECK("y is 0 now (NOT of 1)", y, 1'b0)
  $finish;
end
~~~
~~~solution
module stage(input logic clk, d, output logic y);
  logic q1;
  always_ff @(posedge clk)
    q1 <= #2 d;
  assign #3 y = ~q1;
endmodule
~~~
```

```code
title: How long is D2 unstable?
lang: c
hint: D2 may start changing at `tccq + tcd`.
hint: D2 is settled at `tpcq + tpd`. The window is the difference.
hint: `return (tpcq + tpd) - (tccq + tcd);`
Write `int unstable_ps(int tccq, int tcd, int tpcq, int tpd)`: how many ps after each edge the next register's input may be changing.

~~~starter
int unstable_ps(int tccq, int tcd, int tpcq, int tpd) {
  return tpcq + tpd;
}
~~~
~~~check
CHECK("Lecture 6 numbers", 100, unstable_ps(30, 25, 50, 105));
CHECK("no logic at all", 20, unstable_ps(30, 0, 50, 0));
CHECK("fast and slow path equal", 20, unstable_ps(30, 105, 50, 105));
~~~
~~~solution
int unstable_ps(int tccq, int tcd, int tpcq, int tpd) {
  return (tpcq + tpd) - (tccq + tcd);
}
~~~
```

## Step 4: Put it together: a negative hold time

Some flip-flops have a **negative hold time**: their window closes *before* the edge. The window is then `tsetup` before the edge up to `|thold|` before it, and the aperture is smaller.

```quiz
From DDCA Question 3.7 (solution in the book): "Describe what it means for a flip-flop to have a negative hold time."

- [ ] Q changes before the clock edge arrives. :: A flip-flop never changes Q before its clock edge. Hold time is about D, not about Q.
- [ ] D must be steady for a negative amount of time before the edge. :: That is setup time, and it is positive here. A negative hold time is about the time after the edge.
- [x] D may start changing before the clock edge arrives.
- [ ] The flip-flop works at any clock speed. :: Hold time does not depend on the clock speed at all, and a negative value does not change that.

> The book's answer: a flip-flop with a negative hold time allows D to start changing before the clock edge arrives. Inside such a chip, D is locked in a little before the edge reaches the pin, so D is free again slightly early. With `tsetup` = 60 ps and `thold` = -10 ps, D must be steady from 60 ps before the edge until 10 ps before it.
```

```code
title: The aperture
lang: c
hint: The aperture is `tsetup + thold`.
hint: A negative `thold` simply makes it smaller. Plain addition handles it.
hint: `return setup_ps + hold_ps;`
Write `int aperture_ps(int setup_ps, int hold_ps)`: the total time D must be steady. Allow a negative hold time.

~~~starter
int aperture_ps(int setup_ps, int hold_ps) {
  return setup_ps;
}
~~~
~~~check
CHECK("Lecture 6: 60 + 70", 130, aperture_ps(60, 70));
CHECK("negative hold: 60 + (-10)", 50, aperture_ps(60, -10));
CHECK("zero hold", 60, aperture_ps(60, 0));
~~~
~~~solution
int aperture_ps(int setup_ps, int hold_ps) {
  return setup_ps + hold_ps;
}
~~~
```

## Recap

- A flip-flop needs D steady from `tsetup` before the edge until `thold` after it. Together, `ta = tsetup + thold` is the aperture.
- After the edge, Q may start changing at `tccq` (earliest) and is surely stable at `tpcq` (latest).
- Between two registers, the next input can change from `tccq + tcd` and is settled by `tpcq + tpd`.
- In simulation, `q <= #3 d;` gives one clock-to-Q number, and a check can record when Q changes.
- A negative hold time means D may start changing before the edge.
