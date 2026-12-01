# Enable and reset

```video
184gcRnccmU | DDCA Ch3 - Part 6: Flop Variations · Sarah Harris · 17 min
```

By the end of this lesson you can make a register load only when told to (an enable), clear it at a clock edge (a synchronous reset, the only kind this course uses), and handle the active-low reset that the DE10-Lite buttons give.

The video also shows asynchronous resets and settable flip-flops. Step 3 explains why the course avoids the asynchronous kind.

## Step 1: Enable: hold the value without touching the clock

A plain register loads at *every* edge. Often you want it to keep its value for a while and load only sometimes. Lab 5's safe, for example, stores the password only when you press ENTER.

Why not just stop the clock while you want to hold? In Lecture 6 (Sep 29) the instructor called forcing a change on the clock "a really, really, really ... bad idea". When you let the clock through again, you don't control when its next edge comes. It might rise at once, in the middle of a cycle, and load the register while its input is still changing.

The safe way: let the clock tick as always, and choose what the register loads. A 2:1 mux ([Multiplexers](#/m2-block-1)) in front of D picks either the new `d` or the register's own output `q`. Loading `q` back into itself changes nothing.

```text
           en
           |
 d ------[1  ]
         [MUX]------ D [REG] Q ----+----> q
    +----[0  ]           ^ CLK     |
    |                              |
    +------------------------------+
```

- en = 1: the mux picks `d`, and the edge loads it.
- en = 0: the mux picks `q`, and the edge loads the same value again.

```code
title: Enable built from a mux
lang: sv
hint: Press Check. The starter loads `d` at every edge, even when `en` is 0.
hint: Add an `assign` for the mux, `dnext = en ? d : q;`, and let the register load `dnext` instead of `d`.
hint: `assign dnext = en ? d : q;` and `always_ff @(posedge clk) q <= dnext;`
Write `flopen_mux`: a 4-bit register with an enable, built from a mux and a plain register, exactly as in the drawing. Use the wire `dnext` for the mux output.

~~~starter
module flopen_mux(input logic clk, en, input logic [3:0] d,
                  output logic [3:0] q);
  logic [3:0] dnext;
  always_ff @(posedge clk)
    q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic en;
logic [3:0] d, q;
flopen_mux dut(.clk(clk), .en(en), .d(d), .q(q));
initial begin
  en = 1; d = 4'h5;
  @(posedge clk); #1 `CHECK("edge 1 (en=1 d=5): q", q, 4'h5)
  en = 0; d = 4'hA;
  @(posedge clk); #1 `CHECK("edge 2 (en=0 d=A): q holds 5", q, 4'h5)
  d = 4'h3;
  @(posedge clk); #1 `CHECK("edge 3 (en=0 d=3): q holds 5", q, 4'h5)
  en = 1;
  @(posedge clk); #1 `CHECK("edge 4 (en=1 d=3): q", q, 4'h3)
  $finish;
end
~~~
~~~solution
module flopen_mux(input logic clk, en, input logic [3:0] d,
                  output logic [3:0] q);
  logic [3:0] dnext;
  assign dnext = en ? d : q;
  always_ff @(posedge clk)
    q <= dnext;
endmodule
~~~
```

SystemVerilog has a shorter way to write the same hardware (Lecture 7 slides, "D Flip-Flop with Enable"):

```systemverilog
always_ff @(posedge clk)
  if (en) q <= d;
```

There is no `else`. When `en` is 0, no line assigns `q`, so `q` keeps its value. In `always_comb` a missing `else` built a latch ([case statements and inferred latches](#/m2-proc-2)). In `always_ff` it doesn't: "keep the value" is just the mux above, feeding Q back to D. The register still changes only at edges.

```code
title: Enable, the safe way
lang: sv
hint: Press Check. The row "en rises while clk is high" fails: the AND gate made an extra clock edge in mid-cycle.
hint: Delete `gclk`. Clock the register with `clk` itself and use `if (en)` inside the block.
hint: `always_ff @(posedge clk) if (en) q <= d;`
This `flopen` gates the clock: `gclk` is `clk & en`. Rewrite it so the register uses `clk` directly and an `if` decides whether it loads.

~~~starter
module flopen(input logic clk, en, input logic [3:0] d,
              output logic [3:0] q);
  logic gclk;
  assign gclk = clk & en;
  always_ff @(posedge gclk)
    q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic en;
logic [3:0] d, q;
flopen dut(.clk(clk), .en(en), .d(d), .q(q));
initial begin
  en = 1; d = 4'h9;
  @(posedge clk); #1 `CHECK("edge 1 (en=1 d=9): q", q, 4'h9)
  en = 0; d = 4'h2;
  @(posedge clk); #1 `CHECK("edge 2 (en=0 d=2): q holds 9", q, 4'h9)
  en = 1; d = 4'h6; #2
  `CHECK("en rises while clk is high (t=16): q must hold 9 until the next edge", q, 4'h9)
  @(posedge clk); #1 `CHECK("edge 3 (en=1 d=6): q", q, 4'h6)
  $finish;
end
~~~
~~~solution
module flopen(input logic clk, en, input logic [3:0] d,
              output logic [3:0] q);
  always_ff @(posedge clk)
    if (en) q <= d;
endmodule
~~~
```

## Step 2: Synchronous reset

When a circuit powers up, its flip-flops hold random values (`x` in simulation). A **reset** input forces them to a known starting value. The course uses a **synchronous reset**: one that acts only at a clock edge (Lecture 7 slides, "Resettable D Flip-Flop"):

```systemverilog
always_ff @(posedge clk)
  if (reset) q <= 4'b0;
  else       q <= d;
```

At each edge the block asks: is `reset` 1? Then load 0. Otherwise load `d`. Between edges the block doesn't run, so a change on `reset` alone does nothing. As the instructor put it: "You need a clock edge for the flip-flop to be reset."

Trace (edges at t = 5, 15, 25), d = 7 throughout:

```text
time    0    5    10   15   20   25
clk     _____‾‾‾‾‾_____‾‾‾‾‾_____‾‾‾‾‾
reset   ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾__________     1 until t=18
q       x====|0========|0========|7====
```

Edges 1 and 2 see `reset = 1` and load 0. Edge 3 sees `reset = 0` and loads `d = 7`.

```code
title: A register with synchronous reset
lang: sv
hint: Press Check. The reset rows fail because the starter ignores `reset`.
hint: Inside the `always_ff`, test `reset` first: `if (reset) q <= 0; else q <= d;`
hint: `always_ff @(posedge clk) if (reset) q <= 4'b0; else q <= d;`
Write `flopr`: a 4-bit register that loads 0 at an edge when `reset` is 1, and loads `d` otherwise.

~~~starter
module flopr(input logic clk, reset, input logic [3:0] d,
             output logic [3:0] q);
  always_ff @(posedge clk)
    q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] d, q;
flopr dut(.clk(clk), .reset(reset), .d(d), .q(q));
initial begin
  reset = 1; d = 4'h7;
  @(posedge clk); #1 `CHECK("edge 1 (reset=1 d=7): q", q, 4'h0)
  reset = 0;
  @(posedge clk); #1 `CHECK("edge 2 (reset=0 d=7): q", q, 4'h7)
  reset = 1; #3 reset = 0;
  @(posedge clk); #1 `CHECK("edge 3 (reset pulsed between edges, d=7): q", q, 4'h7)
  reset = 1; d = 4'hC;
  @(posedge clk); #1 `CHECK("edge 4 (reset=1 d=C): q", q, 4'h0)
  reset = 0;
  @(posedge clk); #1 `CHECK("edge 5 (reset=0 d=C): q", q, 4'hC)
  $finish;
end
~~~
~~~solution
module flopr(input logic clk, reset, input logic [3:0] d,
             output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0;
    else       q <= d;
endmodule
~~~
```

```quiz
`flopr` holds `q = 9` and `d = 9`. Edges are at t = 5, 15, 25. `reset` goes to 1 at t = 7 and back to 0 at t = 12. What is `q` at t = 20?

- [ ] 0, because `reset` was 1 during the cycle. :: The block only looks at `reset` at an edge. At t = 15 it is already back to 0.
- [x] 9, because `reset` was 0 again at the edge at t = 15.
- [ ] 0 from t = 7 to t = 12, then 9 again. :: That would be an asynchronous reset. This one only acts at an edge, and no edge comes while `reset` is 1.
- [ ] `x`, because a reset pulse between edges confuses the flip-flop. :: Nothing reaches the flip-flop's D except at the edge, and then `reset` is a clean 0.

> A synchronous reset is just another input to the logic in front of D. The edge at t = 15 sees `reset = 0` and loads `d = 9`. The pulse from t = 7 to t = 12 came and went between edges, so nothing saw it.
```

## Step 3: The asynchronous reset, and why the course avoids it

You will meet a second kind in the textbook, in the course slides and in code from the internet. Here it is once, so you can recognise it:

```systemverilog
always_ff @(posedge clk, posedge reset)    // AVOID USING!!!  (Lecture 7 slides)
  if (reset) q <= 4'b0;
  else       q <= d;
```

`posedge reset` in the list wakes the block the moment `reset` rises, edge or no edge. That is an **asynchronous reset**: it doesn't wait for the clock.

Why avoid it? A student asked exactly that in Lecture 7. The answer: "you can't control when the asynchronous reset happens. It may cause the flip-flop to change outside of the normal rising clock edge, which may cause other logic to change its value by the next real clock edge and violate the setup time." In short, a register that changes mid-cycle gives the logic after it less time to settle before the next edge, and a register can then capture a half-settled value. With a synchronous reset, every register changes only at an edge, so the logic always gets a full cycle. The instructor was blunt: "we are never going to do this in this course."

```text
time     0    5    10   15   20   25
clk      _____‾‾‾‾‾_____‾‾‾‾‾_____‾‾‾‾‾
reset    ________‾‾‾‾‾‾‾‾‾_____________  1 from t=8 to t=17
q (A)    x====|9=|0===============|9==
q (B)    x====|9========|0========|9==
```

```quiz
Both registers have `d = 9` throughout. Which trace above comes from the asynchronous reset?

- [x] A, because `q` drops to 0 at t = 8, between edges.
- [ ] B, because `q` drops to 0 at an edge, t = 15. :: Dropping at an edge is what a synchronous reset does. It waits for the next rising edge, t = 15.
- [ ] Both, since each ends at 0 while `reset` is high. :: They reach 0 at different times. One moves the moment `reset` rises, the other waits for the clock.
- [ ] Neither: an asynchronous reset would drop at t = 10. :: t = 10 is a falling edge, which neither reset uses. The asynchronous one acts when `reset` itself rises, at t = 8.

> A changes at t = 8, the instant `reset` rises, with no clock edge: that is `posedge reset` in the list. B waits for the rising clock edge at t = 15. Both reload 9 at t = 25, because `reset` is 0 again by then.
```

```quiz
Why does the course use only the synchronous reset?

- [ ] A synchronous reset is faster, since it doesn't wait for the clock. :: It is the other way round. The synchronous reset does wait for the clock. That waiting is the point.
- [x] A register that changes mid-cycle can leave the next stage too little time.
- [ ] The DE10-Lite board has no wire that can carry an asynchronous reset. :: The FPGA can build either kind. The rule is about timing safety and clear code, not about the board.
- [ ] An asynchronous reset needs a latch, and the course never uses latches. :: It builds a flip-flop with a reset pin, not a latch. The problem is when it changes, not what it is made of.

> With a synchronous reset, every register changes only at a clock edge, so the logic after it always gets a whole cycle to settle. An asynchronous reset can change a register at any moment, which can break that timing. [Setup, hold and clock-to-Q](#/m3-time-1) puts numbers on "time to settle".
```

## Step 4: Active-low reset, and reset with enable

On the DE10-Lite board, the push buttons `KEY[0]` and `KEY[1]` read **0 when pressed** and 1 when released. Lab 5 uses `KEY[0]` as its reset and calls it `RESETN`. It is **active-low**: it does its job when it is 0, as in [The transistor is a switch](#/m1-cmos-1). The course marks active-low names with a trailing `n`, and tests them with `~`:

```systemverilog
always_ff @(posedge clk)
  if (~resetn)  q <= 4'b0;     // active-low: reset when resetn is 0
  else if (en)  q <= d;
```

Read it top to bottom, at each edge: if `resetn` is 0, clear. Otherwise, if `en` is 1, load. Otherwise, hold. Reset comes first, so **reset wins over enable**: with `resetn = 0` and `en = 1`, the register clears.

```code
title: Active-low reset with enable
lang: sv
hint: Press Check. With the starter, the register clears when `resetn` is 1, the opposite of what an active-low reset should do.
hint: `resetn` resets when it is 0, so the test is `if (~resetn)`. Keep reset first, then `else if (en)`.
hint: `always_ff @(posedge clk) if (~resetn) q <= 4'b0; else if (en) q <= d;`
Fix `flopenrn`: a 4-bit register with an active-low synchronous reset `resetn` and an enable `en`. Reset wins over enable.

~~~starter
module flopenrn(input logic clk, resetn, en, input logic [3:0] d,
                output logic [3:0] q);
  always_ff @(posedge clk)
    if (resetn)   q <= 4'b0;
    else if (en)  q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic resetn, en;
logic [3:0] d, q;
flopenrn dut(.clk(clk), .resetn(resetn), .en(en), .d(d), .q(q));
initial begin
  resetn = 0; en = 1; d = 4'hF;
  @(posedge clk); #1 `CHECK("edge 1 (resetn=0 en=1 d=F): q", q, 4'h0)
  resetn = 1; en = 1; d = 4'h6;
  @(posedge clk); #1 `CHECK("edge 2 (resetn=1 en=1 d=6): q", q, 4'h6)
  en = 0; d = 4'h1;
  @(posedge clk); #1 `CHECK("edge 3 (resetn=1 en=0 d=1): q holds 6", q, 4'h6)
  en = 1;
  @(posedge clk); #1 `CHECK("edge 4 (resetn=1 en=1 d=1): q", q, 4'h1)
  resetn = 0; en = 0;
  @(posedge clk); #1 `CHECK("edge 5 (resetn=0 en=0): q", q, 4'h0)
  $finish;
end
~~~
~~~solution
module flopenrn(input logic clk, resetn, en, input logic [3:0] d,
                output logic [3:0] q);
  always_ff @(posedge clk)
    if (~resetn)  q <= 4'b0;
    else if (en)  q <= d;
endmodule
~~~
```

```quiz
`flopenrn` holds `q = 6`. You hold down `KEY[0]` (wired to `resetn`) while `en = 1` and `d = 7`. What does the next rising edge do?

- [ ] Loads 7, because `en = 1` asks it to load. :: `en` is only checked in the `else` branch. A pressed `KEY[0]` makes the first `if` true, so the `else` never runs.
- [ ] Nothing, because a pressed button reads 1 and `resetn` resets only at 0. :: The DE10-Lite keys are the other way round: pressed reads 0. That 0 is exactly what an active-low reset waits for.
- [x] Clears `q` to 0: pressed means `resetn = 0`, and reset is checked first.
- [ ] Clears `q` at once, without waiting for the edge. :: This reset is synchronous. It acts at the edge, not the moment you press.

> Pressed key = 0 V = `resetn = 0`, so `~resetn` is 1 and the first branch clears `q`. Because reset is tested before enable, it wins whatever `en` is. Active-low trips people up: say it out loud as "reset when low".
```

## Step 5: Put it together

A game keeps two 4-bit registers: `best`, the highest score so far, and `low`, the lowest. One `always_ff` block updates both. On the active-low reset (`resetn`, wired to `KEY[0]`), `best` starts at 0000 and `low` at 1111, so the first real score beats both. Otherwise, `best` loads the switches `sw` when `saveBest` is 1, and `low` loads `sw` when `saveLow` is 1. (Deciding *when* to save is a comparison for later; here the save signals are given.)

Several assignments can share one block if you wrap them in `begin ... end`:

```systemverilog
always_ff @(posedge clk)
  if (~resetn) begin
    a <= 0;
    b <= 0;
  end else begin
    if (loadA) a <= x;
    if (loadB) b <= x;
  end
```

Each register here has its own enable, and both share the reset.

```code
title: Two registers, two enables, one reset
lang: sv
hint: On reset, set both: `best <= 4'b0000;` and `low <= 4'b1111;`, inside `begin ... end`.
hint: In the `else` part, use two separate `if`s, one per register: `if (saveBest) best <= sw;` and `if (saveLow) low <= sw;`
hint: `if (~resetn) begin best <= 4'b0000; low <= 4'b1111; end else begin if (saveBest) best <= sw; if (saveLow) low <= sw; end`
Write `score_regs`: 4-bit registers `best` and `low` in one `always_ff`, with an active-low synchronous reset (`best` to 0000, `low` to 1111) and the two enables `saveBest` and `saveLow`.

~~~starter
module score_regs(input logic clk, resetn, saveBest, saveLow,
                 input logic [3:0] sw,
                 output logic [3:0] best, low);
  always_ff @(posedge clk) begin
    best <= sw;
    low <= sw;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic resetn, saveBest, saveLow;
logic [3:0] sw, best, low;
score_regs dut(.clk(clk), .resetn(resetn), .saveBest(saveBest), .saveLow(saveLow),
              .sw(sw), .best(best), .low(low));
initial begin
  resetn = 0; saveBest = 0; saveLow = 0; sw = 4'b0101;
  @(posedge clk); #1
  `CHECK("edge 1 (resetn=0): best", best, 4'b0000)
  `CHECK("edge 1 (resetn=0): low", low, 4'b1111)
  resetn = 1; saveBest = 1; sw = 4'b1010;
  @(posedge clk); #1
  `CHECK("edge 2 (saveBest=1 sw=1010): best", best, 4'b1010)
  `CHECK("edge 2 (saveBest=1 sw=1010): low holds", low, 4'b1111)
  saveBest = 0; saveLow = 1; sw = 4'b0011;
  @(posedge clk); #1
  `CHECK("edge 3 (saveLow=1 sw=0011): best holds", best, 4'b1010)
  `CHECK("edge 3 (saveLow=1 sw=0011): low", low, 4'b0011)
  saveLow = 0; sw = 4'b1111;
  @(posedge clk); #1
  `CHECK("edge 4 (no save, sw=1111): best holds", best, 4'b1010)
  `CHECK("edge 4 (no save, sw=1111): low holds", low, 4'b0011)
  resetn = 0; saveBest = 1; saveLow = 1;
  @(posedge clk); #1
  `CHECK("edge 5 (resetn=0, both saves=1): best", best, 4'b0000)
  `CHECK("edge 5 (resetn=0, both saves=1): low", low, 4'b1111)
  $finish;
end
~~~
~~~solution
module score_regs(input logic clk, resetn, saveBest, saveLow,
                 input logic [3:0] sw,
                 output logic [3:0] best, low);
  always_ff @(posedge clk)
    if (~resetn) begin
      best <= 4'b0000;
      low <= 4'b1111;
    end else begin
      if (saveBest) best <= sw;
      if (saveLow) low <= sw;
    end
endmodule
~~~
```

```quiz
A classmate writes the enables as one chain: `if (~resetn) ... else if (saveBest) best <= sw; else if (saveLow) low <= sw;`. When does this behave differently from two separate `if`s?

- [ ] Never: either way, each register loads when its own save signal is 1. :: In a chain, the second `else if` is skipped whenever the first one is true.
- [x] When `saveBest` and `saveLow` are both 1: only `best` loads.
- [ ] When both saves are 0: the chain makes `at` load anyway. :: With both 0, neither branch runs in either version, so both registers hold.
- [ ] When `resetn` is 0: the chain skips the reset. :: The reset is still tested first in both versions, so it still wins.

> `else if` means "only if everything above was false". With both save signals at 1, the chain takes the `saveBest` branch and never reaches `saveLow`, so `low` misses its load. Two separate `if`s give each register its own independent enable.
```

## Recap

- Enable: don't stop the clock. A mux feeds Q back to D when `en = 0`. In code: `if (en) q <= d;` with no `else` (in `always_ff` that holds the value; it is not a latch).
- Synchronous reset: `if (reset) q <= 0; else ...` inside `always_ff @(posedge clk)`. It acts only at an edge, so a pulse between edges does nothing.
- The asynchronous reset (`posedge reset` in the list) changes registers mid-cycle. The course never uses it.
- Active-low reset: `resetn` resets when 0, tested as `if (~resetn)`. The DE10-Lite keys read 0 when pressed.
- Order sets priority: reset first, then enable, then hold.
