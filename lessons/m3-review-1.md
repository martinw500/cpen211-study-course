# Review: memory, registers and clocked code

By the end of this lesson you can tell a latch from a flip-flop by the waveform, keep a clock clean, predict what `<=` and a reset do, write a parameterized shift register, and build a counter that restarts whenever its input changes.

## Step 1: Latch or flip-flop?

A **latch** is transparent: while its enable is on, the output follows the input. A **flip-flop** is two latches back to back with opposite enables: the first (the master) is open while the clock is low, the second (the slave) is open while the clock is high. The output can change only at the rising edge ([The D flip-flop](#/m3-mem-3)).

Here is one trace to keep in mind. The clock is high from t = 5 to 10, low from 10 to 15, and so on. A latch that is open while the clock is high follows `din` from t = 5. A master latch that is open while the clock is low follows `din` from t = 10, but the slave behind it is shut until t = 15.

```quiz
Two circuits get the same `din` and the same clock (high from t = 5 to 10, low from 10 to 15, high from 15 to 20). `din` is 0 until t = 7 and 1 from then on. Ignore gate delays.

- Circuit X: two D latches in a row, both open while the clock is high.
- Circuit Y: two D latches in a row, the first open while the clock is low and the second open while the clock is high.

At what time does each circuit's final output first read 1?

- [ ] X at t = 7 and Y at t = 7. :: In Y the first latch is shut while the clock is high, so the change at t = 7 has to wait for the clock to fall.
- [x] X at t = 7 and Y at t = 15.
- [ ] X at t = 15 and Y at t = 15. :: Two latches in a row are not automatically a flip-flop. When both open on the same clock level, X is just a longer wire for as long as the clock is high.
- [ ] X at t = 10 and Y at t = 15. :: X does not wait for the falling edge. Both of its latches are open from t = 5 to 10, so the change passes through at t = 7.

> X is a transparent wire while the clock is high, so it shows `din` as soon as it changes. Y is a flip-flop. Its first latch opens at t = 10, but its second latch stays shut until the rising edge at t = 15, so the output changes only then.
```

A flip-flop is easy to ruin by accident. A mux that feeds its own output back, `assign q = clk ? d : q;`, holds its value while `clk` is 0 and follows `d` while `clk` is 1. That is a latch, not a flip-flop. Replace it with the form that waits for the rising edge.

```code
title: The accidental latch
lang: sv
hint: Press Check. The failing line says `q` changed while `clk` was already high and `d` moved.
hint: A flip-flop looks at `d` only at the rising edge of `clk`.
hint: `always_ff @(posedge clk) q <= d;`
Write the module `sample`. `q` must take `d` only at the rising edge of `clk`, and ignore `d` for the rest of the clock cycle. The starter is a latch.

~~~starter
module sample(input logic clk, d, output logic q);
  assign q = clk ? d : q;
endmodule
~~~
~~~check
logic clk = 0, d = 0, q;
sample dut(.clk(clk), .d(d), .q(q));
initial begin
  #1 clk = 1; #1 `CHECK("first rising edge, d=0", q, 1'b0)
  d = 1; #1 `CHECK("clk high, d rose: q ignores it", q, 1'b0)
  clk = 0; #1 `CHECK("clk fell, d=1: q still 0", q, 1'b0)
  clk = 1; #1 `CHECK("second rising edge, d=1", q, 1'b1)
  d = 0; #1 `CHECK("clk high, d fell: q ignores it", q, 1'b1)
  clk = 0; #1 `CHECK("clk low, d=0: q still 1", q, 1'b1)
  $finish;
end
~~~
~~~solution
module sample(input logic clk, d, output logic q);
  always_ff @(posedge clk) q <= d;
endmodule
~~~
```

## Step 2: Clocks and resets

A register that must sometimes hold its value gets an **enable**, a signal tested inside the block: `if (en) q <= d;`. The tempting alternative is to AND the clock with `en`, so that the register sees no edge when `en` is 0. [Enable and reset](#/m3-reg-3) said why that is dangerous: `en` is just another signal, and it can change while `clk` is high. Then `clk & en` rises in the middle of a cycle, and the register captures at the wrong moment.

```text
t       5    10   15   20
clk     ‾‾‾‾‾____‾‾‾‾‾____
en      __________‾‾‾‾‾‾‾‾      (en rises at t = 16, clk is high)
clk&en  _____________‾‾‾‾‾      (a new rising edge at t = 16)
```

Fix the register below. The check changes `en` while `clk` is high.

```code
title: Enable without gating the clock
lang: sv
hint: Press Check. The failing line says `q` took `d` at an odd moment, when `en` rose in the middle of a cycle.
hint: Give the register the real clock and test `en` inside the block.
hint: `always_ff @(posedge clk) if (en) q <= d;`
Write the module `keep`. At each rising edge of `clk`, `q` loads `d` if `en` is 1 and holds otherwise. Do not build a new clock from `clk` and `en`.

~~~starter
module keep(input logic clk, en, input logic [3:0] d, output logic [3:0] q);
  logic gclk;
  assign gclk = clk & en;
  always_ff @(posedge gclk) q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic en, q_unused;
logic [3:0] d, q;
keep dut(.clk(clk), .en(en), .d(d), .q(q));
initial begin
  en = 1; d = 4'd1;
  @(posedge clk); #1 `CHECK("edge 1, en=1: q loads 1", q, 4'd1)
  en = 0; d = 4'd9;
  @(posedge clk); #1 `CHECK("edge 2, en=0: q holds 1", q, 4'd1)
  en = 1; #1 `CHECK("en rose while clk was high: q must not move yet", q, 4'd1)
  @(posedge clk); #1 `CHECK("edge 3, en=1: q loads 9", q, 4'd9)
  $finish;
end
~~~
~~~solution
module keep(input logic clk, en, input logic [3:0] d, output logic [3:0] q);
  always_ff @(posedge clk)
    if (en) q <= d;
endmodule
~~~
```

Now the reset. A **synchronous** reset is tested inside `always_ff @(posedge clk)`, so it acts only at an edge. An **asynchronous** reset is in the sensitivity list, so it acts the moment it goes high. The course writes only the synchronous one.

```quiz
Edges are at t = 5, 15 and 25. A register holds `q = 9` and `d = 9` all the time. `reset` goes high at t = 12 and low again at t = 16, so edge 15 happens while reset is high. What is `q` at t = 13, in the synchronous version and in the asynchronous version?

- [ ] 9 in both: reset does nothing until the next edge after it ends. :: Only the synchronous one waits for an edge. The asynchronous reset clears `q` when it goes high.
- [ ] 0 in both: edge 15 comes while reset is high, so both are cleared. :: Edge 15 is at t = 15. At t = 13 the synchronous register has not seen an edge yet.
- [x] Synchronous 9, asynchronous 0.
- [ ] Synchronous 0, asynchronous 9. :: This is backwards. A synchronous reset needs an edge to act, so at t = 13 it has not acted.

> The asynchronous register is cleared at t = 12. The synchronous one keeps 9 until edge 15, where it sees reset = 1 and loads 0. At t = 17 both read 0, and at edge 25 both load 9 again. The difference is only visible in the middle of a cycle, and a reset that can act at any moment is one the clock-edge rules cannot protect. That is why the course avoids it.
```

## Step 3: What `<=` does, and a shift register

Inside `always_ff`, every `<=` reads the values from before the edge and all the updates happen together afterwards ([Blocking and nonblocking assignment](#/m3-reg-4)). So a line can read a register that another line is changing, and it sees the old value.

Example: start with `a = 2`, `b = 0`, and the block `a <= a + 1; b <= a;`. After edge 1, `a` is 3 and `b` is 2 (the old `a`, not 3). After edge 2, `a` is 4 and `b` is 3.

```quiz
Start with `a = 1`, `b = 5`, `c = 0`. At each edge this block runs:

~~~systemverilog
a <= a + 1;
b <= a;
c <= a + b;
~~~

Type `a`, `b` and `c` after two edges, as three digits in that order.

= 323
hint: After edge 1: a = 2, b = 1 (the old a), and c = 1 + 5, using the old a and the old b.
hint: Now do edge 2 from a = 2, b = 1, c = 6.

> Edge 1 gives a = 2, b = 1, c = 6. Edge 2 starts from those: a = 3, b = 2, c = 2 + 1 = 3. The common mistake is to use the new a in the c line (that would be what `=` does line by line). With `<=`, `c` always uses the values from before the edge.
```

A **shift register** is the same idea in a row: each flip-flop copies its neighbour's old value. The one you write below has three extra jobs: its width is a parameter, it shifts only when `en` is 1, and it clears on an active-low synchronous reset (`resetn` is 0 means reset: say "active-low" out loud when you test it, `if (~resetn)`). New bits enter at the left and move right, so the bit that leaves is `q[0]`.

```code
title: A parameterized shift register
lang: sv
hint: Press Check. The starter shifts the wrong way, ignores `en`, and has no reset.
hint: Test the reset first, then `else if (en)`. Shifting right with a new bit on the left is `q <= {din, q[N-1:1]};`
hint: `if (~resetn) q <= 0; else if (en) q <= {din, q[N-1:1]};`
Write `shiftr` with a parameter `N`. On a rising edge: if `resetn` is 0 (active-low), `q` becomes 0, even when `en` is 1. Otherwise, if `en` is 1, `q` shifts one place right and `din` enters on the left. If `en` is 0, `q` holds. The output `dout` is `q[0]`.

~~~starter
module shiftr #(parameter N = 4)(input logic clk, resetn, en, din,
                                 output logic [N-1:0] q, output logic dout);
  assign dout = q[0];
  always_ff @(posedge clk)
    q <= {q[N-2:0], din};
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic resetn, en, din, d3, d5;
logic [2:0] q3;
logic [4:0] q5;
shiftr #(3) a(.clk(clk), .resetn(resetn), .en(en), .din(din), .q(q3), .dout(d3));
shiftr #(.N(5)) b(.clk(clk), .resetn(resetn), .en(en), .din(din), .q(q5), .dout(d5));
initial begin
  resetn = 0; en = 1; din = 1;
  @(posedge clk); #1
  `CHECK("resetn=0, en=1: N=3 clears", q3, 3'b000)
  `CHECK("resetn=0, en=1: N=5 clears", q5, 5'b00000)
  resetn = 1;
  @(posedge clk); #1
  `CHECK("shift in 1: N=3", q3, 3'b100)
  `CHECK("shift in 1: N=5", q5, 5'b10000)
  din = 0;
  @(posedge clk); #1
  `CHECK("shift in 0: N=3", q3, 3'b010)
  `CHECK("shift in 0: N=5", q5, 5'b01000)
  en = 0; din = 1;
  repeat (2) @(posedge clk); #1
  `CHECK("en=0 for 2 edges: N=3 holds", q3, 3'b010)
  `CHECK("en=0 for 2 edges: N=5 holds", q5, 5'b01000)
  en = 1;
  @(posedge clk); #1
  `CHECK("en=1, din=1: N=3", q3, 3'b101)
  `CHECK("en=1, din=1: N=5", q5, 5'b10100)
  @(posedge clk); #1
  `CHECK("again: N=3", q3, 3'b110)
  `CHECK("again: N=5", q5, 5'b11010)
  `CHECK("dout is q[0] for N=5", d5, 1'b0)
  @(posedge clk); #1
  `CHECK("again: N=3", q3, 3'b111)
  `CHECK("dout is q[0] for N=3", d3, 1'b1)
  resetn = 0; en = 0;
  @(posedge clk); #1
  `CHECK("resetn=0, en=0: N=3 clears", q3, 3'b000)
  `CHECK("dout after reset", d3, 1'b0)
  $finish;
end
~~~
~~~solution
module shiftr #(parameter N = 4)(input logic clk, resetn, en, din,
                                 output logic [N-1:0] q, output logic dout);
  assign dout = q[0];
  always_ff @(posedge clk)
    if (~resetn)  q <= 0;
    else if (en)  q <= {din, q[N-1:1]};
endmodule
~~~
```

## Step 4: Put it together: restart when the input changes

A selector knob on a machine has three positions, sent as a 2-bit number `knob`. When someone turns it, the signal can wobble for a while. The machine must not act on a position until `knob` has stayed the same for a while. The circuit below measures that: `stable` is 1 once `knob` has had the same value for 6 clock edges in a row.

The idea: keep a copy of last cycle's `knob` (`prev`). Each edge, if `knob != prev`, restart a counter at 0. If they are equal, count up, but stop at 6 (a **saturating** counter: it holds instead of wrapping). `stable` is `count == 6`. A change must restart the count even when the counter has already stopped, so test the change first.

```text
edge       1  2  3  4  5  6  7  8  9
knob      00 00 00 00 00 11 11 11 11
prev       ?  00 00 00 00 00 11 11 11     (prev is knob from one edge earlier)
change     -  0  0  0  0  1  0  0  0
count      0  1  2  3  4  0  1  2  3
```

```code
title: A knob that has settled
lang: sv
hint: Press Check. The starter counts and stops at 6, but a changed `knob` never restarts it.
hint: Compare `knob` with `prev`. Put that test before the count, in the same `if` chain as `rst`.
hint: `if (rst | (knob != prev)) count <= 0; else if (!stable) count <= count + 1;`
Write `settle`. `prev` and `stable` are given. At each rising edge: if `rst` is 1 or `knob` differs from `prev`, `count` becomes 0. Otherwise, if `stable` is 0, `count` goes up by 1; if `stable` is 1, it holds.

~~~starter
module settle(input logic clk, rst, input logic [1:0] knob, output logic stable);
  logic [1:0] prev;
  logic [2:0] count;
  assign stable = (count == 3'd6);
  always_ff @(posedge clk) begin
    prev <= knob;
    if (rst)           count <= 0;
    else if (!stable)  count <= count + 1;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic rst, stable;
logic [1:0] knob;
settle dut(.clk(clk), .rst(rst), .knob(knob), .stable(stable));
initial begin
  rst = 1; knob = 2'b00;
  repeat (2) @(posedge clk);
  #1 rst = 0;
  repeat (5) @(posedge clk); #1
  `CHECK("5 quiet edges after reset: not stable yet", stable, 1'b0)
  @(posedge clk); #1
  `CHECK("6 quiet edges after reset: stable", stable, 1'b1)
  repeat (4) @(posedge clk); #1
  `CHECK("10 quiet edges: stable stays 1", stable, 1'b1)
  knob = 2'b01;
  @(posedge clk); #1
  `CHECK("knob changed while stable: stable drops at once", stable, 1'b0)
  repeat (5) @(posedge clk); #1
  `CHECK("5 edges after the change was seen: not stable", stable, 1'b0)
  @(posedge clk); #1
  `CHECK("6 edges after the change was seen: stable", stable, 1'b1)
  knob = 2'b11;
  repeat (4) @(posedge clk); #1
  `CHECK("bit 1 changed, then 3 quiet edges: not stable", stable, 1'b0)
  knob = 2'b10;
  @(posedge clk); #1
  repeat (5) @(posedge clk); #1
  `CHECK("changed again at count 3: restart, 5 edges later not stable", stable, 1'b0)
  @(posedge clk); #1
  `CHECK("changed again at count 3: 6 edges later stable", stable, 1'b1)
  rst = 1;
  @(posedge clk); #1
  `CHECK("rst clears stable", stable, 1'b0)
  $finish;
end
~~~
~~~solution
module settle(input logic clk, rst, input logic [1:0] knob, output logic stable);
  logic [1:0] prev;
  logic [2:0] count;
  assign stable = (count == 3'd6);
  always_ff @(posedge clk) begin
    prev <= knob;
    if (rst | (knob != prev)) count <= 0;
    else if (!stable)         count <= count + 1;
  end
endmodule
~~~
```

Last, a real selector knob is not wired to your clock. Its wires change at any moment, so `knob` must first go through the two-flip-flop synchronizer from [Metastability and synchronizers](#/m3-time-4) (one 2-bit pair of registers in a row, with nothing between them) before it reaches `settle`.

```quiz
`knob_raw` is 0 until it changes to 1 just after edge 20 (edges are numbered 1, 2, 3, ...). Nothing else changes. Compare two ways to feed `settle`, which sees `knob != prev` at the first edge where its `knob` input differs from its `prev`: (1) `knob_raw` goes straight into `settle`, or (2) it goes through a two-flip-flop synchronizer first. At which edge number does `stable` first read 1 with the synchronizer? Type the number.

= 29
hint: Without the synchronizer, `settle` sees the change at edge 21, restarts at 0, and reaches 6 at edge 27.
hint: The synchronizer shows the new value to `settle` two edges later.

> Direct: `settle` sees the change at edge 21 (count 0), and count reaches 6 at edge 27. The synchronizer holds the new value in F1 after edge 21 and in F2 after edge 22, so `settle` sees it at edge 23 (count 0), and `stable` first reads 1 at edge 29. The safe input costs two cycles of latency, and a steady-state knob never notices.
```

## Recap

- A latch follows its input while it is open. A flip-flop is a master and a slave latch with opposite enables, so its output changes only at the rising edge.
- Never make a clock by ANDing it with a signal. Use `if (en)` inside `always_ff @(posedge clk)`.
- A synchronous reset acts at the next edge. An asynchronous one acts at once, which is the difference you see in the middle of a cycle.
- With `<=`, every line reads the old values and all registers update together.
- To restart a count when an input changes, keep a `prev` copy, compare it with the input, and test that change before counting, even when the counter is saturated.
