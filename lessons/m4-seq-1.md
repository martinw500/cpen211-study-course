# Counters and shift registers with a load

```video
7LmBcGiiYwk | Shift Register (PISO Mode) · Neso Academy · 7 min
```

By the end of this lesson you can make a counter step by more than 1 and load a new value, add a parallel load to a shift register, and find the bug where a second `if` quietly undoes the reset.

## Step 1: A counter is a register fed by an adder

[Shift registers and counters](#/m3-reg-5) built the shift register (`q <= {q[2:0], din}`) and the binary counter (`q <= q + 1`). Both are one register with a little logic in front of its D input.

Look at the counter that way. The register holds the count. An adder takes the count and a constant, and its sum goes back into D:

```text
          +-----------------+
          v                 |
   q --> [ + 1 ] --> D [register] --> q
                         ^
                        clk
```

Nothing says the constant has to be 1. Replace it with 3 and the counter goes 0, 3, 6, 9, ... and wraps around at the top, as every adder in [Adding binary numbers](#/m1-num-5) does.

A **program counter** is the register inside a processor that holds the address of the instruction being run. Instructions are 4 bytes long (Module 5 explains), so the next instruction is 4 further on. In Lecture 10 (Oct 13) the instructor said it "usually counts up by fours in modern CPUs". It is exactly a counter that adds 4.

```code
title: A counter that counts by 3
lang: sv
hint: Press Check. The starter adds 1 at each edge.
hint: Change the constant in the adder from 1 to 3.
hint: `else q <= q + 8'd3;`
Write `by3`: an 8-bit counter. Reset loads 0. Otherwise each edge adds 3. It wraps around like any 8-bit number.

~~~starter
module by3(input logic clk, reset, output logic [7:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 8'd1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [7:0] q;
by3 dut(.clk(clk), .reset(reset), .q(q));
initial begin
  reset = 1;
  @(posedge clk); #1 `CHECK("edge 1 (reset): q", q, 8'd0)
  reset = 0;
  @(posedge clk); #1 `CHECK("edge 2: q", q, 8'd3)
  @(posedge clk); #1 `CHECK("edge 3: q", q, 8'd6)
  repeat (83) @(posedge clk);
  #1 `CHECK("edge 86: q is 3 x 85", q, 8'd255)
  @(posedge clk); #1 `CHECK("edge 87: 255 + 3 wraps to 2", q, 8'd2)
  $finish;
end
~~~
~~~solution
module by3(input logic clk, reset, output logic [7:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 8'd3;
endmodule
~~~
```

```quiz
A program counter starts at 0 after reset and adds 4 at every rising edge. What is its value after 5 edges? Type the number in decimal.

= 20
hint: Each edge adds 4, and there are 5 edges.
hint: 4, 8, 12, 16, ...

> The count goes 4, 8, 12, 16, 20 after edges 1 to 5. Because every step is 4, the value stays a multiple of 4, just as every instruction starts at a multiple of 4.
```

## Step 2: When a second `if` undoes the reset

The slide for a counter that stops at 100 (Lecture 10, Oct 13) nests the limit test inside the `else`. It is easy to write it a different way, as two separate `if`s, and the result is wrong:

```systemverilog
always_ff @(posedge clk) begin
  if (reset)   q <= 0;
  if (q < 100) q <= q + 1;   // second if: not an else
end
```

First a rule that Module 3 never needed. Inside one `always_ff` block, if two lines assign the same signal with `<=` and both run at one edge, the **later line wins**. The earlier one is thrown away. A tiny example:

```systemverilog
always_ff @(posedge clk) begin
  q <= 1;
  q <= 2;     // both run; q becomes 2
end
```

(We ran this in the simulator: after one edge, `q` is 2.)

Now read the two-`if` counter. Say `reset = 1` and `q = 2`. The first `if` runs: "q gets 0". The second `if` also runs, because 2 is less than 100: "q gets 3". The later line wins, so `q` becomes 3 and the reset did nothing. The reset only works when `q` has already reached the limit, because then the second `if` does not run. That is the worst kind of bug: it works in the cases you test first.

The cure is what [Enable and reset](#/m3-reg-3) taught: an `else if` chain, where only the first true branch runs, so reset wins.

```quiz
This counter has `reset = 1` at an edge, and `q` is 2 just before it. What is `q` after the edge?

~~~systemverilog
always_ff @(posedge clk) begin
  if (reset)  q <= 0;
  if (q < 5)  q <= q + 1;
end
~~~

- [ ] 0, because reset is listed first. :: Being first is the problem. When both assignments run, the later one wins, and the first is discarded.
- [x] 3
- [ ] 2, because the two assignments cancel and `q` holds. :: Nothing cancels. Both lines assign, and the later one (`q + 1`) is the value that gets stored.
- [ ] `x`, because two lines drive `q` at once. :: Inside one block the lines run in order, so there is no conflict. The later assignment simply wins.

> `reset` is 1, so the first line says 0. `q < 5` is also true (2 < 5), so the second line says 3, and it comes later, so `q` becomes 3. At `q = 5` the second `if` would be false and the reset would work, so a test that only resets at the limit passes.
```

```code
title: Make reset win
lang: sv
hint: Press Check. The starter fails at the cycle where reset arrives while `q` is 2.
hint: Join the two `if`s into one chain, so only one branch runs.
hint: `if (reset) q <= 0; else if (q < 5) q <= q + 1;`
Fix `satcount`: reset loads 0 and always wins. Otherwise `q` adds 1 until it reaches 5, then holds at 5.

~~~starter
module satcount(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk) begin
    if (reset)  q <= 0;
    if (q < 5)  q <= q + 1;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] q;
satcount dut(.clk(clk), .reset(reset), .q(q));
initial begin
  reset = 1;
  @(posedge clk); #1 `CHECK("cycle 1 (reset): q", q, 4'd0)
  reset = 0;
  repeat (2) @(posedge clk);
  #1 `CHECK("cycle 3: q", q, 4'd2)
  reset = 1;
  @(posedge clk); #1 `CHECK("cycle 4 (reset while q = 2): q", q, 4'd0)
  reset = 0;
  repeat (7) @(posedge clk);
  #1 `CHECK("cycle 11: q stops at 5", q, 4'd5)
  reset = 1;
  @(posedge clk); #1 `CHECK("cycle 12 (reset while q = 5): q", q, 4'd0)
  $finish;
end
~~~
~~~solution
module satcount(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk) begin
    if (reset)       q <= 0;
    else if (q < 5)  q <= q + 1;
  end
endmodule
~~~
```

## Step 3: A counter with a load

Sometimes a counter must jump to a new value. A processor's program counter does it for a jump instruction: instead of going on to the next address, it loads the address to jump to. Put a **load** input on the counter. When `load` is 1, the register takes a new value `d` instead of the count plus 4.

In hardware, a 2:1 mux ([Multiplexers](#/m2-block-1)) in front of D chooses between `d` and the adder's output. In code, it is one more branch in the chain, the same shape as the enable in [Enable and reset](#/m3-reg-3):

```systemverilog
always_ff @(posedge clk)
  if (reset)     q <= 0;
  else if (load) q <= d;
  else           q <= q + 4;
```

Order matters here too. Reset is first, so reset beats load, and load beats counting. Say `q` is 40 and `d` is 100:

| reset | load | q after the edge |
| --- | --- | --- |
| 0 | 0 | 44 |
| 0 | 1 | 100 |
| 1 | 1 | 0 |

```code
title: From DDCA Exercise 5.53: a counter with load
lang: sv
hint: Press Check. The starter ignores `load`.
hint: Add a branch between reset and the count: if `load` is 1, `q` gets `d`.
hint: `else if (load) q <= d;`
From DDCA Exercise 5.53 (the book's solution is a schematic): "Modify the counter from Exercise 5.52 such that the counter will either increment by 4 or load a new 32-bit value, D, on each clock edge, depending on a control signal Load. When Load = 1, the counter loads the new value D. Otherwise, it increments by 4." (Exercise 5.52's counter has `reset` and `clk`; upon reset the output is all 0.)

~~~starter
module pcount(input logic clk, reset, load, input logic [31:0] d,
              output logic [31:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 32'd4;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, load;
logic [31:0] d, q;
pcount dut(.clk(clk), .reset(reset), .load(load), .d(d), .q(q));
initial begin
  reset = 1; load = 0; d = 32'd100;
  @(posedge clk); #1 `CHECK("cycle 1 (reset): q", q, 32'd0)
  reset = 0;
  @(posedge clk); #1 `CHECK("cycle 2, load=0: q", q, 32'd4)
  @(posedge clk); #1 `CHECK("cycle 3, load=0: q", q, 32'd8)
  load = 1;
  @(posedge clk); #1 `CHECK("cycle 4, load=1 d=100: q", q, 32'd100)
  load = 0;
  @(posedge clk); #1 `CHECK("cycle 5, load=0: q counts on from 100", q, 32'd104)
  load = 1; reset = 1;
  @(posedge clk); #1 `CHECK("cycle 6, reset=1 load=1: reset wins", q, 32'd0)
  $finish;
end
~~~
~~~solution
module pcount(input logic clk, reset, load, input logic [31:0] d,
              output logic [31:0] q);
  always_ff @(posedge clk)
    if (reset)     q <= 0;
    else if (load) q <= d;
    else           q <= q + 32'd4;
endmodule
~~~
```

A load is useful for more than program counters. A **countdown timer** loads a number of cycles to wait, counts down by 1, and stops at 0. `done` is 1 when the count is 0. It uses the same two ideas: a load branch and a branch that counts only while there is something left to count (as in the counter that stops, [Shift registers and counters](#/m3-reg-5)).

```code
title: A countdown timer
lang: sv
hint: Press Check. The starter loads, but then never counts down.
hint: After reset and load, count down only while `q` is not 0, so it stops at 0 instead of wrapping to 15.
hint: `else if (q != 0) q <= q - 1;`
Write `timer`: reset loads 0. Otherwise, if `load` is 1, `q` loads `d`. Otherwise, if `q` is not 0, it counts down by 1, and at 0 it holds. `done` is 1 when `q` is 0 (given).

~~~starter
module timer(input logic clk, reset, load, input logic [3:0] d,
             output logic [3:0] q, output logic done);
  assign done = (q == 0);
  always_ff @(posedge clk)
    if (reset)     q <= 0;
    else if (load) q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, load, done;
logic [3:0] d, q;
timer dut(.clk(clk), .reset(reset), .load(load), .d(d), .q(q), .done(done));
initial begin
  reset = 1; load = 0; d = 4'd3;
  @(posedge clk); #1 `CHECK("cycle 1 (reset): done", done, 1'b1)
  reset = 0; load = 1;
  @(posedge clk); #1 `CHECK("cycle 2, load=1 d=3: q", q, 4'd3)
  `CHECK("cycle 2: done", done, 1'b0)
  load = 0;
  @(posedge clk); #1 `CHECK("cycle 3: q", q, 4'd2)
  @(posedge clk); #1 `CHECK("cycle 4: q", q, 4'd1)
  @(posedge clk); #1 `CHECK("cycle 5: q reaches 0", q, 4'd0)
  `CHECK("cycle 5: done", done, 1'b1)
  @(posedge clk); #1 `CHECK("cycle 6: q holds at 0, no wrap", q, 4'd0)
  $finish;
end
~~~
~~~solution
module timer(input logic clk, reset, load, input logic [3:0] d,
             output logic [3:0] q, output logic done);
  assign done = (q == 0);
  always_ff @(posedge clk)
    if (reset)         q <= 0;
    else if (load)     q <= d;
    else if (q != 0)   q <= q - 1;
endmodule
~~~
```

## Step 4: A shift register with a parallel load

In [Shift registers and counters](#/m3-reg-5), bits only entered one at a time at `din`. Put a mux in front of each flip-flop and you can also put in **all the bits at once**. Each mux picks one of two things: the neighbour's old value (shift) or the bit from a parallel input `d` (load).

```text
 d3        d2        d1        d0
  |         |         |         |
[mux]     [mux]     [mux]     [mux]  <- load picks d or the neighbour
  |         |         |         |
[FF q3]<--[FF q2]<--[FF q1]<--[FF q0]<-- sin
  |
 sout
```

The Lecture 10 slide writes the whole thing as a parameterized module. The course version uses a synchronous reset, as everywhere in this course ([Enable and reset](#/m3-reg-3)); the slide itself writes `posedge reset`.

```systemverilog
always_ff @(posedge clk)
  if (reset)     q <= 0;
  else if (load) q <= d;
  else           q <= {q[N-2:0], sin};
assign sout = q[N-1];
```

With `load = 1` it is an ordinary register. With `load = 0` it shifts, taking `sin` in at the bottom and pushing the top bit out as `sout`.

```code
title: A shift register with parallel load
lang: sv
hint: Press Check. The starter never loads `d`.
hint: Add a branch between reset and shifting: if `load` is 1, `q` gets `d`.
hint: `else if (load) q <= d;`
Write `shiftreg`, the register from the slide. Reset loads 0. Otherwise, if `load` is 1, `q` loads `d`. Otherwise it shifts up one place and `sin` enters at `q[0]`. The output `sout` is the top bit. The check uses N = 4.

~~~starter
module shiftreg #(parameter N = 8)
  (input logic clk, reset, load, sin, input logic [N-1:0] d,
   output logic [N-1:0] q, output logic sout);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= {q[N-2:0], sin};
  assign sout = q[N-1];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, load, sin, sout;
logic [3:0] d, q;
shiftreg #(4) dut(.clk(clk), .reset(reset), .load(load), .sin(sin),
                  .d(d), .q(q), .sout(sout));
initial begin
  reset = 1; load = 0; sin = 0; d = 4'b1011;
  @(posedge clk); #1 `CHECK("cycle 1 (reset): q", q, 4'b0000)
  reset = 0; load = 1;
  @(posedge clk); #1 `CHECK("cycle 2, load=1 d=1011: q", q, 4'b1011)
  `CHECK("cycle 2: sout is the top bit", sout, 1'b1)
  load = 0; sin = 0;
  @(posedge clk); #1 `CHECK("cycle 3, shift sin=0: q", q, 4'b0110)
  `CHECK("cycle 3: sout", sout, 1'b0)
  sin = 1;
  @(posedge clk); #1 `CHECK("cycle 4, shift sin=1: q", q, 4'b1101)
  `CHECK("cycle 4: sout", sout, 1'b1)
  load = 1; d = 4'b0001;
  @(posedge clk); #1 `CHECK("cycle 5, load while shifting: q", q, 4'b0001)
  $finish;
end
~~~
~~~solution
module shiftreg #(parameter N = 8)
  (input logic clk, reset, load, sin, input logic [N-1:0] d,
   output logic [N-1:0] q, output logic sout);
  always_ff @(posedge clk)
    if (reset)     q <= 0;
    else if (load) q <= d;
    else           q <= {q[N-2:0], sin};
  assign sout = q[N-1];
endmodule
~~~
```

This one register can work in two directions. In Lecture 10 the instructor used a USB port as the example. USB sends bits one at a time on a single wire, very fast, and the receiver needs 32-bit words. After 32 clock cycles the register holds a whole word, which can be taken out in one go. Going the other way, a sender loads a whole word and shifts it out one bit per cycle.

```quiz
The receiving end of a USB-style link gets one bit per cycle on one wire, and needs a 32-bit word every 32 cycles. How should `shiftreg #(32)` be used?

- [ ] Hold `load = 1`, put the word on `d`, and read the bits one by one from `sout`. :: That is the sending direction. A receiver has no word to load, only a stream of bits coming in.
- [x] Keep `load = 0`, feed the stream into `sin`, and read all of `q` after 32 cycles.
- [ ] Hold `load = 1` and feed the stream into `sin`. :: With `load = 1` the register ignores `sin` and takes `d` at each edge, so the stream would never enter.
- [ ] Feed `sin` and read `sout`: the first bit comes out after 32 edges and is the whole word. :: `sout` is only one bit, the oldest one. The whole word is in `q`.

> Serial in, parallel out: bits enter at `sin`, shift along, and after 32 edges the first bit has reached the top and all 32 bits are in `q`. Parallel in, serial out is the reverse: load `d` once, then read `sout` for each shift. A counter that counts to 32 tells the receiver when a full word is ready.
```

## Step 5: The Johnson counter, again

[Shift registers and counters](#/m3-reg-5) showed the twisted-tail (Johnson) counter: a shift register whose top bit is inverted and fed back in. Here are the book's own questions about it.

From DDCA Exercise 5.54 (no solution in the book): "An N-bit Johnson counter consists of an N-bit shift register with a reset signal. The output of the shift register (Sout) is inverted and fed back to the input (Sin). When the counter is reset, all of the bits are cleared to 0." Part (a): "Show the sequence of outputs, Q3:0, produced by a 4-bit Johnson counter starting immediately after the counter is reset." Part (b): "How many cycles elapse until an N-bit Johnson counter repeats its sequence? Explain."

The sequence, written Q3 Q2 Q1 Q0, starts at 0000 right after reset. Each edge shifts left and puts the inverted top bit in at the bottom.

```quiz
Part (a): the counter has just been reset to 0000. What is Q3:0 after 7 more clock edges? Type four bits.

= 1000
hint: Shift left, put `~q[3]` in at the bottom. Start 0001, 0011, 0111, ...
hint: The fifth state is 1111. After that the 1s drain out from the right: 1110, 1100, ...

> The sequence is 0000, 0001, 0011, 0111, 1111, 1110, 1100, 1000, then 0000 again. After 7 edges it is at 1000. Only one bit changes at each step, a property you will see used in the practice lesson.
```

```code
title: From DDCA Exercise 5.54: a Johnson counter of any width
lang: sv
hint: Press Check. The starter feeds the top bit back without inverting it, so it never leaves 0.
hint: Shift in the inverted top bit: `~q[N-1]`.
hint: `else q <= {q[N-2:0], ~q[N-1]};`
Write `johnson #(N)`: reset loads all 0s. Otherwise each edge shifts left and `~q[N-1]` enters at `q[0]`. The check runs N = 3 and N = 5, and finds out how many edges pass before each repeats.

~~~starter
module johnson #(parameter N = 4)
  (input logic clk, reset, output logic [N-1:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= {q[N-2:0], q[N-1]};
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [2:0] q3;
logic [4:0] q5;
johnson #(3) a(.clk(clk), .reset(reset), .q(q3));
johnson #(5) b(.clk(clk), .reset(reset), .q(q5));
logic [2:0] want3 [0:6];
int period3, period5;
initial begin
  want3[0] = 3'b000; want3[1] = 3'b001; want3[2] = 3'b011; want3[3] = 3'b111;
  want3[4] = 3'b110; want3[5] = 3'b100; want3[6] = 3'b000;
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: 3-bit q", q3, want3[0])
  for (int i = 1; i <= 6; i++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d: 3-bit q", i), q3, want3[i])
  end
  // 5-bit: count edges until q5 is 00000 again
  reset = 1;
  @(posedge clk); #1 reset = 0;
  period5 = 0;
  do begin
    @(posedge clk); #1 period5++;
  end while (q5 !== 5'b00000 && period5 < 40);
  `CHECK("5-bit counter repeats after this many edges", period5, 10)
  $finish;
end
~~~
~~~solution
module johnson #(parameter N = 4)
  (input logic clk, reset, output logic [N-1:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= {q[N-2:0], ~q[N-1]};
endmodule
~~~
```

```quiz
Part (b): how many clock cycles pass before an N-bit Johnson counter repeats its sequence?

- [ ] N, because there is one state per flip-flop. :: That is a ring counter with a single 1 going round. The inverted feedback makes the chain fill with 1s and then with 0s, which takes twice as long.
- [x] 2N: N edges to fill with 1s, then N edges to fill with 0s.
- [ ] 2^N, because N bits have 2^N patterns. :: Only some patterns ever appear. The counter visits the ones where the 1s form a block against one end, and it never reaches the others.
- [ ] 2N, but only for even N. :: The same argument works for any N: N edges to fill, N to empty.

> Starting at all 0s, each edge adds one more 1 until the register is all 1s (N edges), then adds one more 0 each edge until it is all 0s again (N more). Total 2N states, as the 4-bit sequence above shows: 8 states.
```

## Step 6: Put it together: a byte sender

Build the sending direction. A **sender** takes an 8-bit byte and puts it on one wire, one bit per clock cycle, top bit first. A `busy` output is 1 while it works.

The design is a shift register plus a counter that counts the bits left:

- At an edge with `start` = 1 while not busy: load `data` into `sh`, and load 8 into `cnt`.
- At every edge while busy: shift `sh` up one place (a 0 comes in at the bottom), and count `cnt` down by 1.
- `busy` is 1 while `cnt` is not 0. The output `sout` is the top bit, `sh[7]`.

Trace for `data = 10110010`, sampled just after each edge:

```text
edge:     0(load) 1  2  3  4  5  6  7  8
sout:        1    0  1  1  0  0  1  0  -
busy:        1    1  1  1  1  1  1  1  0
```

The bits appear in the order 1, 0, 1, 1, 0, 0, 1, 0, which is the byte read from the left.

```code
title: A parallel-to-serial byte sender
lang: sv
hint: Press Check. The starter loads the byte, but never shifts it or counts.
hint: In the busy branch, do two things at once: `sh <= {sh[6:0], 1'b0};` and `cnt <= cnt - 1;`.
hint: `else if (busy) begin sh <= {sh[6:0], 1'b0}; cnt <= cnt - 1; end`
Write `sender`. Reset loads 0 into `sh` and `cnt`. If `start` is 1 and the sender is not busy, load `data` into `sh` and 8 into `cnt`. If busy, shift and count down. Otherwise hold. `busy` and `sout` are given.

~~~starter
module sender(input logic clk, reset, start, input logic [7:0] data,
              output logic sout, busy);
  logic [7:0] sh;
  logic [3:0] cnt;
  assign busy = (cnt != 0);
  assign sout = sh[7];
  always_ff @(posedge clk)
    if (reset) begin
      sh <= 0;
      cnt <= 0;
    end else if (start & ~busy) begin
      sh <= data;
      cnt <= 4'd8;
    end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, start, sout, busy;
logic [7:0] data;
sender dut(.clk(clk), .reset(reset), .start(start), .data(data),
           .sout(sout), .busy(busy));
logic [7:0] want;
initial begin
  want = 8'b10110010;
  reset = 1; start = 0; data = want;
  @(posedge clk); #1 `CHECK("cycle 1 (reset): busy", busy, 1'b0)
  reset = 0; start = 1;
  @(posedge clk); #1 start = 0; data = 8'hFF;
  `CHECK("edge 0 (load): busy", busy, 1'b1)
  `CHECK("edge 0 (load): sout is bit 7", sout, want[7])
  for (int i = 1; i <= 7; i++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d: busy", i), busy, 1'b1)
    `CHECK($sformatf("edge %0d: sout is bit %0d", i, 7 - i), sout, want[7 - i])
  end
  @(posedge clk); #1 `CHECK("edge 8: busy drops to 0", busy, 1'b0)
  start = 1; data = 8'b00010000;
  @(posedge clk); #1 start = 0;
  repeat (4) @(posedge clk);
  #1 `CHECK("second byte, edge 4: still busy though sh is all zeros after 4 more shifts", busy, 1'b1)
  repeat (4) @(posedge clk);
  #1 `CHECK("second byte, edge 8: done", busy, 1'b0)
  $finish;
end
~~~
~~~solution
module sender(input logic clk, reset, start, input logic [7:0] data,
              output logic sout, busy);
  logic [7:0] sh;
  logic [3:0] cnt;
  assign busy = (cnt != 0);
  assign sout = sh[7];
  always_ff @(posedge clk)
    if (reset) begin
      sh <= 0;
      cnt <= 0;
    end else if (start & ~busy) begin
      sh <= data;
      cnt <= 4'd8;
    end else if (busy) begin
      sh <= {sh[6:0], 1'b0};
      cnt <= cnt - 1;
    end
endmodule
~~~
```

```quiz
Why does `sender` keep a counter `cnt`? Could `busy` just be `(sh != 0)`, "some bit of the register is still 1"?

- [ ] Yes, once every bit has been shifted out, `sh` is all zeros, so `busy` could simply watch for that. :: That is true only when the byte ends in a 1. The register is also all zeros when the byte's last bits are 0s that have not been sent yet.
- [x] No. For `data = 00010000`, `sh` is all zeros after 4 shifts, but 4 more bits still have to be sent.
- [ ] Yes, but a counter is required to count the clock edges to shift. :: The shift needs no counter: it happens at every edge while busy. The counter only decides when to stop.
- [ ] No, because `sh != 0` is a comparison, and comparisons cannot be used for outputs. :: A comparison is ordinary logic and can drive any output. The problem is what it measures, not the operator.

> The zeros that shift in at the bottom look the same as the byte's own zeros, so the register cannot tell you how many bits are left. A separate counter can. A byte of `00000000` would never have been sent at all with `sh != 0`.
```

## Recap

- A counter is a register with an adder in front of D, and the adder can add any step, such as 4 for a program counter.
- When two `<=` to one signal run at the same edge, the later line wins, so a second `if` after `if (reset)` can undo the reset. Use `else if`.
- A load is one more branch: `else if (load) q <= d;`, after reset and before counting.
- A shift register with a parallel load puts a mux before each flip-flop. Serial in and parallel out receives, and parallel in and serial out sends.
- An N-bit Johnson counter has 2N states. A sender needs a counter, because zeros shifted in look like data zeros.
