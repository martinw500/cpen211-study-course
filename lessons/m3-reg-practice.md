# Course practice: clocked SystemVerilog

Questions from the course's own material, plus a few new ones, on everything in this unit: `always_ff`, synchronous design, enable and reset, blocking and nonblocking assignment, shift registers and counters. Take your time and use the hints.

## From the textbook

DDCA Exercise 4.50 says: "The following SystemVerilog modules show errors that the authors have seen students make in the laboratory. Explain the error in each module and show how to fix it." The book gives no solution, so the answers below are written for this course and were checked in the simulator. (Parts (b) and (f) were in [always_comb and if](#/m2-proc-1) and [case statements and inferred latches](#/m2-proc-2); the FSM parts come in Unit 4.)

```quiz
From DDCA Exercise 4.50(a):

~~~systemverilog
module latch(input  logic       clk,
             input  logic [3:0] d,
             output reg   [3:0] q);
  always @(clk)
    if (clk) q <= d;
endmodule
~~~

What is wrong?

- [ ] Nothing: it is a correct D latch, open (transparent) while `clk` is 1. :: In simulation the block only wakes when `clk` changes. A change on `d` while `clk` is 1 never reaches `q`, so it doesn't simulate as a latch.
- [x] `d` is not in the list: it simulates as a flip-flop but builds a latch.
- [ ] `reg` is not allowed on an output port, so the module fails to compile. :: Old Verilog code uses `reg` and it still compiles. The course writes `logic`, but that is style, not the bug.
- [ ] `<=` should be `=`, because a latch is combinational. :: The operator is not the problem. Even with `=`, the block would miss changes on `d`.

> The sensitivity list has only `clk`, so the simulator updates `q` only when `clk` changes. With `clk` = 1 and `d` changing from 1 to 2, the simulator keeps `q` = 1, while a real latch would show 2. Synthesis ignores the list and builds a latch, so the chip and the simulation disagree. The course never wants a latch: if a flip-flop was meant, write `always_ff @(posedge clk) q <= d;` with `output logic [3:0] q`.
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

```code
title: From DDCA Exercise 4.50(d): fix twoflops
lang: sv
hint: Press Check. It doesn't even compile: `q0 = d0;` sits outside any block, because without `begin ... end` the `always` covers only the first line.
hint: Use `always_ff @(posedge clk)` with `begin ... end` around both lines, and `<=` for flip-flops.
hint: `always_ff @(posedge clk) begin q1 <= d1; q0 <= d0; end`
This is Exercise 4.50(d) as printed (with `logic` ports). Fix it so `q0` and `q1` are two flip-flops loading `d0` and `d1` at each rising edge.

~~~starter
module twoflops(input  logic clk,
                input  logic d0, d1,
                output logic q0, q1);
  always @(posedge clk)
    q1 = d1;
    q0 = d0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic d0, d1, q0, q1;
twoflops dut(.clk(clk), .d0(d0), .d1(d1), .q0(q0), .q1(q1));
initial begin
  d0 = 1; d1 = 0;
  @(posedge clk); #1
  `CHECK("edge 1 (d0=1 d1=0): q0", q0, 1'b1)
  `CHECK("edge 1 (d0=1 d1=0): q1", q1, 1'b0)
  d0 = 0; d1 = 1; #2
  `CHECK("d changed between edges: q0 holds", q0, 1'b1)
  @(posedge clk); #1
  `CHECK("edge 2 (d0=0 d1=1): q0", q0, 1'b0)
  `CHECK("edge 2 (d0=0 d1=1): q1", q1, 1'b1)
  $finish;
end
~~~
~~~solution
module twoflops(input  logic clk,
                input  logic d0, d1,
                output logic q0, q1);
  always_ff @(posedge clk) begin
    q1 <= d1;
    q0 <= d0;
  end
endmodule
~~~
```

```code
title: From DDCA Exercise 4.50(j): fix and3
lang: sv
hint: Press Check. With all three inputs at 1, `y` is still 0: it used the old `tmp`, and a change on `tmp` doesn't wake the block.
hint: This is combinational logic, so use `always_comb` and blocking `=`. Then `y = tmp & c` sees the new `tmp`.
hint: `always_comb begin tmp = a & b; y = tmp & c; end` (or simply `assign y = a & b & c;`)
This is Exercise 4.50(j) as printed. Fix it so `y` is always `a & b & c`.

~~~starter
module and3(input  logic a, b, c,
            output logic y);
  logic tmp;
  always @(a, b, c)
  begin
    tmp <= a & b;
    y   <= tmp & c;
  end
endmodule
~~~
~~~check
logic a, b, c, y;
and3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b0)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1 (all at once)", y, 1'b1)
  b = 0; #1 `CHECK("a=1 b=0 c=1", y, 1'b0)
  b = 1; #1 `CHECK("a=1 b=1 c=1 again", y, 1'b1)
  c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b0)
  $finish;
end
~~~
~~~solution
module and3(input  logic a, b, c,
            output logic y);
  logic tmp;
  always_comb
  begin
    tmp = a & b;
    y   = tmp & c;
  end
endmodule
~~~
```

From DDCA Question 3.4 (no solution in the book): "Design a 5-bit counter finite state machine." A counter is the simplest finite state machine: its state is the count, and the next state is the count plus 1. (Unit 3 covers finite state machines in general.)

```code
title: From DDCA Question 3.4: a 5-bit counter
lang: sv
hint: Press Check. The counter inside is only 4 bits wide, so it wraps after 15 and `q[4]` never becomes 1.
hint: The parameterized `counter` is already there. Give the instance a width of 5.
hint: `counter #(5) c(.clk(clk), .reset(reset), .q(q));`
Make `count5` count 0, 1, ..., 31 and wrap to 0, using the parameterized `counter` from [Shift registers and counters](#/m3-reg-5).

~~~starter
module counter #(parameter N = 4)
  (input logic clk, reset, output logic [N-1:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
endmodule

module count5(input logic clk, reset, output logic [4:0] q);
  counter c(.clk(clk), .reset(reset), .q(q));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [4:0] q;
count5 dut(.clk(clk), .reset(reset), .q(q));
initial begin
  reset = 1;
  @(posedge clk); #1 `CHECK("after reset: q", q, 5'd0)
  reset = 0;
  repeat (16) @(posedge clk);
  #1 `CHECK("16 edges: q", q, 5'd16)
  repeat (15) @(posedge clk);
  #1 `CHECK("31 edges: q", q, 5'd31)
  @(posedge clk); #1 `CHECK("32 edges: q wraps to 0", q, 5'd0)
  $finish;
end
~~~
~~~solution
module counter #(parameter N = 4)
  (input logic clk, reset, output logic [N-1:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
endmodule

module count5(input logic clk, reset, output logic [4:0] q);
  counter #(5) c(.clk(clk), .reset(reset), .q(q));
endmodule
~~~
```

## From the textbook: an interview question

From DDCA Question 3.8: "Given signal A, shown in Figure 3.77, design a circuit that produces signal B."

The figure shows A as a clock. B repeats every **three** periods of A, and it is high for exactly half of that time, one and a half periods:

```figure
wave
Figure 3.77, with the B we want
A: 0*1 1*1 0*1 1*1 0*1 1*1 0*1 1*1 0*1 1*1 0*1 1*1 0*1
B: 0*1 1*3 0*3 1*3 0*3
```

B goes up on a *rising* edge of A and comes down on a *falling* edge. A flip-flop that only looks at rising edges can make a pulse of one or two periods, but never one and a half. The missing tool is a flip-flop that samples on the falling edge: `always_ff @(negedge a)`.

```code
title: From DDCA Question 3.8: divide by three
lang: sv
hint: Count 0, 1, 2, 0, ... on the rising edges of `a`. Which count makes a pulse one period long, once every three?
hint: Copy that pulse into a second flip-flop on the falling edge. The copy is the same pulse, half a period later.
hint: The pulse covers periods 0 to 1 and its copy covers 0.5 to 1.5. OR them: 0 to 1.5. `assign b = (count == 0) | late;`
Write `div3`. While `reset` is 1 at a rising edge of `a`, the pattern starts again from its beginning: `b` is high from that edge for one and a half periods once reset is released, then low for one and a half.

~~~starter
module div3(input logic a, reset, output logic b);
  assign b = a;
endmodule
~~~
~~~check
logic a = 0, reset, b;
logic [0:5] pat = 6'b111000;        // one value per half period of a
always #5 a = ~a;
div3 dut(.a(a), .reset(reset), .b(b));
initial begin
  reset = 1;
  repeat (3) @(posedge a);
  #2 reset = 0;
  `CHECK("just after the last reset edge: b", b, 1'b1)
  @(negedge a); #2;
  for (int i = 0; i < 18; i++) begin
    `CHECK($sformatf("half period %0d after reset (a=%b): b", i + 1, a), b, pat[(i + 1) % 6])
    @(a); #2;
  end
  $finish;
end
~~~
~~~solution
module div3(input logic a, reset, output logic b);
  logic [1:0] count;
  logic       late;

  always_ff @(posedge a)
    if (reset || count == 2) count <= 0;
    else                     count <= count + 1;

  always_ff @(negedge a)
    late <= (count == 0);

  assign b = (count == 0) | late;
endmodule
~~~
```

## From the lectures

```quiz
From Lecture 7 (Oct 1): the instructor wrote this block, then asked what happens when each signal changes.

~~~systemverilog
always @(a)
  c <= b;
~~~

Start with `a = 0`, `b = 0`, `c = 0`. First `b` changes to 1. Then `a` changes to 1. Then `b` changes back to 0. What is `c` after each of the three changes?

- [ ] 1, 1, 0: `c` follows `b` like a wire. :: `b` is not in the list, so a change on `b` alone never runs the block.
- [x] 0, 1, 1: `c` takes `b` only when `a` changes.
- [ ] 0, 0, 0: `<=` waits for a clock, and there is none. :: `<=` doesn't need a clock. The block runs whenever `a` changes, and then `c` takes `b`.
- [ ] 0, 1, 0: `c` takes `b` whenever either signal has changed. :: Only `a` is in the list. The last change is on `b`, so the block doesn't run and `c` keeps 1.

> In the instructor's words: "C only gets updated when A changes. Not when B changes. That's the rule." When `b` goes to 1, nothing runs, so `c` stays 0. When `a` changes, the block runs and `c` takes `b` = 1. When `b` goes back to 0, nothing runs, so `c` stays 1. Swap `a` for `posedge clk` and this is a flip-flop. Put `b` in the list instead and, as he said, "I erased the memory".
```

## New questions

```quiz
[case statements and inferred latches](#/m2-proc-2) showed that a missing `else` in `always_comb` builds a latch. What does this block build?

~~~systemverilog
always_ff @(posedge clk)
  if (load) q <= d;
~~~

- [ ] A latch, because the `else` is missing just as in `always_comb`. :: In `always_ff`, "no assignment" means the flip-flop keeps its value until the next edge. That is an enable, not a latch.
- [x] A flip-flop with an enable: loads when `load` = 1, else holds.
- [ ] A flip-flop that clears `q` to 0 at each edge where `load` = 0. :: Nothing assigns 0. When no line assigns `q`, it keeps its old value.
- [ ] Nothing: `always_ff` reports an error when a branch is missing. :: Holding the value is exactly what a flip-flop does, so `always_ff` accepts it.

> In `always_comb`, "keep the old value" needs memory, and the only memory available there is a latch. In `always_ff` the memory is already there: the flip-flop. A missing `else` just means "load the same value again", which is the enable mux from [Enable and reset](#/m3-reg-3).
```

```code
title: A register with clear, load and shift
lang: sv
hint: Press Check. When `load` and `shift` are both 1, the starter shifts. Load should win.
hint: The order of the `if ... else if` chain is the priority: reset first, then load, then shift. Holding needs no branch.
hint: `if (reset) q <= 0; else if (load) q <= d; else if (shift) q <= {q[2:0], din};`
Write `lsreg`, a 4-bit register. At each edge: if `reset`, clear to 0; else if `load`, load `d`; else if `shift`, shift left with `din` entering `q[0]`; otherwise hold.

~~~starter
module lsreg(input logic clk, reset, load, shift, din,
             input logic [3:0] d, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset)      q <= 0;
    else if (shift) q <= {q[2:0], din};
    else if (load)  q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, load, shift, din;
logic [3:0] d, q;
lsreg dut(.clk(clk), .reset(reset), .load(load), .shift(shift), .din(din), .d(d), .q(q));
initial begin
  reset = 1; load = 1; shift = 1; din = 1; d = 4'b1010;
  @(posedge clk); #1 `CHECK("edge 1 (reset=1, others 1): q", q, 4'b0000)
  reset = 0;
  @(posedge clk); #1 `CHECK("edge 2 (load=1 shift=1 d=1010): load wins", q, 4'b1010)
  load = 0; din = 1;
  @(posedge clk); #1 `CHECK("edge 3 (shift=1 din=1): q", q, 4'b0101)
  shift = 0;
  @(posedge clk); #1 `CHECK("edge 4 (nothing on): q holds", q, 4'b0101)
  shift = 1; din = 0;
  @(posedge clk); #1 `CHECK("edge 5 (shift=1 din=0): q", q, 4'b1010)
  $finish;
end
~~~
~~~solution
module lsreg(input logic clk, reset, load, shift, din,
             input logic [3:0] d, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset)      q <= 0;
    else if (load)  q <= d;
    else if (shift) q <= {q[2:0], din};
endmodule
~~~
```

```code
title: A 2-bit counter with enable and active-low reset
lang: sv
hint: Press Check. The counter clears when `resetn` is 1. An active-low reset acts when it is 0.
hint: Test `~resetn` first, then `en`. With `en` = 0, there is no branch, so the count holds.
hint: `if (~resetn) q <= 0; else if (en) q <= q + 1;`
Fix `cnt2`: a 2-bit counter (0, 1, 2, 3, 0, ...) that counts only when `en` = 1, with an active-low synchronous reset `resetn`.

~~~starter
module cnt2(input logic clk, resetn, en, output logic [1:0] q);
  always_ff @(posedge clk)
    if (resetn)  q <= 0;
    else if (en) q <= q + 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic resetn, en;
logic [1:0] q;
cnt2 dut(.clk(clk), .resetn(resetn), .en(en), .q(q));
initial begin
  resetn = 0; en = 1;
  @(posedge clk); #1 `CHECK("edge 1 (resetn=0 en=1): q", q, 2'd0)
  resetn = 1;
  @(posedge clk); #1 `CHECK("edge 2 (en=1): q", q, 2'd1)
  @(posedge clk); #1 `CHECK("edge 3 (en=1): q", q, 2'd2)
  en = 0;
  @(posedge clk); #1 `CHECK("edge 4 (en=0): q holds", q, 2'd2)
  en = 1;
  @(posedge clk); #1 `CHECK("edge 5 (en=1): q", q, 2'd3)
  @(posedge clk); #1 `CHECK("edge 6 (en=1): q wraps", q, 2'd0)
  resetn = 0;
  @(posedge clk); #1
  @(posedge clk); #1 `CHECK("edges 7-8 (resetn=0): q", q, 2'd0)
  $finish;
end
~~~
~~~solution
module cnt2(input logic clk, resetn, en, output logic [1:0] q);
  always_ff @(posedge clk)
    if (~resetn) q <= 0;
    else if (en) q <= q + 1;
endmodule
~~~
```

## Recap

- A sensitivity list decides when a block runs. Only `posedge clk` (in `always_ff`) or nothing (in `always_comb`) is safe.
- Logic goes in `assign` or `always_comb` with `=`. Flip-flops go in `always_ff @(posedge clk)` with `<=`.
- Each register is assigned in one block. Its `if ... else if` chain sets the priority: reset, then load, then the rest.
- A missing `else` in `always_ff` holds the value (an enable). In `always_comb` it builds a latch.
- A counter is the simplest finite state machine. Make its width a parameter.
