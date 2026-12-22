# Shift registers and counters

```video
X4mx7J1ckyU | Johnson's Counter (Twisted/Switch Tail Ring Counter) · Neso Academy · 8 min
```

By the end of this lesson you can build the classic register circuits: a shift register, a twisted-tail (Johnson) counter, a binary counter, a counter that stops, and a toggle flip-flop, and make the width a parameter.

## Step 1: The shift register

In Lab 3 you wire four D flip-flops (one 74HC173 chip) so that each Q drives the next D: Q0 into D1, Q1 into D2, Q2 into D3. All four share one clock. A new bit enters at D0. At each rising edge, every bit moves one place along, and the bit in Q3 falls off the end. This is a **shift register**.

```figure
circuit
Four flip-flops in a chain, all on the same clock. Press the clock and follow the 1.
in din=1
Q0 = REG din
Q1 = REG Q0
Q2 = REG Q1
Q3 = REG Q2
out Q3
```

In SystemVerilog the whole chain is one line. Concatenation ([Bytes, words and big powers of two](#/m1-num-4)) glues the lower three bits to the new bit:

```systemverilog
always_ff @(posedge clk)
  if (reset) q <= 4'b0000;
  else       q <= {q[2:0], din};   // q[0] gets din, q[1] gets old q[0], ...
```

Because `<=` reads old values first, each bit takes its neighbour's value from *before* the edge, exactly like the wired chain.

Trace from 0000 (written q3 q2 q1 q0), with din = 1, 0, 1 at edges 1, 2, 3:

| edge | din | q after |
| --- | --- | --- |
| 1 | 1 | 0001 |
| 2 | 0 | 0010 |
| 3 | 1 | 0101 |

```code
title: A 4-bit shift register
lang: sv
hint: Press Check. The starter loads `din` into every bit at once.
hint: Keep `q[2:0]` and put `din` on the right end: `{q[2:0], din}`.
hint: `else q <= {q[2:0], din};`
Write `shift4`: with `reset` = 1 an edge loads 0000; otherwise each edge shifts `q` up one place and puts `din` into `q[0]`.

~~~starter
module shift4(input logic clk, reset, din, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0000;
    else       q <= {4{din}};
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, din;
logic [3:0] q;
shift4 dut(.clk(clk), .reset(reset), .din(din), .q(q));
initial begin
  reset = 1; din = 0;
  @(posedge clk); #1 `CHECK("edge 1 (reset): q", q, 4'b0000)
  reset = 0; din = 1;
  @(posedge clk); #1 `CHECK("edge 2 (din=1): q", q, 4'b0001)
  din = 0;
  @(posedge clk); #1 `CHECK("edge 3 (din=0): q", q, 4'b0010)
  din = 1;
  @(posedge clk); #1 `CHECK("edge 4 (din=1): q", q, 4'b0101)
  din = 1;
  @(posedge clk); #1 `CHECK("edge 5 (din=1): q", q, 4'b1011)
  din = 0;
  @(posedge clk); #1 `CHECK("edge 6 (din=0): the old q3 falls off", q, 4'b0110)
  $finish;
end
~~~
~~~solution
module shift4(input logic clk, reset, din, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0000;
    else       q <= {q[2:0], din};
endmodule
~~~
```

```quiz
`shift4` holds `q = 1011`. At the next four edges, `din` is 0, 0, 1, 0. What is `q` after those four edges? Type four bits (q3 q2 q1 q0).

= 0010
hint: Four shifts push all four old bits out. Only the four new bits are left.
hint: The first new bit goes in at q0 and ends up in q3 after four edges. So q3 q2 q1 q0 = the din values in the order 1st, 2nd, 3rd, 4th.

> Each edge pushes one old bit out of q3 and one new bit into q0. After four edges, every old bit is gone. The first new bit (0) has moved all the way up to q3, then 0, then 1, and the last one (0) is in q0: 0010.
```

## Step 2: The twisted-tail counter

Lab 3's next part adds a single NOT gate: feed **NOT Q3** back into D0. The shift register now feeds itself. This is the **twisted-tail counter**, also called a **Johnson counter**.

```systemverilog
q <= {q[2:0], ~q[3]};
```

From 0000: q3 is 0, so a 1 shifts in. Then 1s keep shifting in until q3 becomes 1. From then on 0s shift in, until q3 is 0 again:

| edge | q (q3..q0) |
| --- | --- |
| 0 | 0000 |
| 1 | 0001 |
| 2 | 0011 |
| 3 | 0111 |
| 4 | 1111 |

Lab 3 asks: what is the counting sequence? (You need to start it at 0000, which on the breadboard means removing the power. Here, a reset does it.)

```quiz
Continue the table: what is `q` after edge 5, starting from 0000? Type four bits.

= 1110
hint: After edge 4, q = 1111, so q3 = 1. What does `~q[3]` shift in?
hint: Shift 1111 up one place and put a 0 on the right.

> After edge 4, q = 1111. Now `~q[3]` = 0, so a 0 shifts in: 1110. The full sequence is 0000, 0001, 0011, 0111, 1111, 1110, 1100, 1000, and then back to 0000. That is 8 different states from 4 flip-flops and one NOT gate.
```

```code
title: Based on Lab 3: a twisted-tail counter
lang: sv
hint: Press Check. The starter feeds `q[3]` back without the NOT gate, so it never leaves 0000.
hint: Shift in the *inverted* top bit: `~q[3]`.
hint: `else q <= {q[2:0], ~q[3]};`
Write `johnson4`: reset loads 0000; otherwise each edge shifts left and feeds `~q[3]` into `q[0]`. The check walks through all eight states and back to 0000.

~~~starter
module johnson4(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0000;
    else       q <= {q[2:0], q[3]};
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] q;
logic [3:0] want [0:8];
johnson4 dut(.clk(clk), .reset(reset), .q(q));
initial begin
  want[0] = 4'b0000; want[1] = 4'b0001; want[2] = 4'b0011; want[3] = 4'b0111;
  want[4] = 4'b1111; want[5] = 4'b1110; want[6] = 4'b1100; want[7] = 4'b1000;
  want[8] = 4'b0000;
  reset = 1;
  @(posedge clk); #1 `CHECK("after reset: q", q, want[0])
  reset = 0;
  for (int i = 1; i <= 8; i++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d after reset: q", i), q, want[i])
  end
  $finish;
end
~~~
~~~solution
module johnson4(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0000;
    else       q <= {q[2:0], ~q[3]};
endmodule
~~~
```

```quiz
Lab 3 says a twisted-tail counter "with N bits of state ... can count to 2N". How many different states does a 5-bit twisted-tail counter go through before it repeats?

- [ ] 5: one state per flip-flop, as the 1 moves along. :: That is a ring counter, where a single 1 circulates. Here the NOT makes the chain fill with 1s and then empty again, which takes twice as long.
- [x] 10: five edges to fill with 1s, five more to empty.
- [ ] 32: five bits can hold 2^5 = 32 patterns. :: Five bits *can* hold 32 patterns, but this counter only visits the ones that look like 1s filling from the right, then 0s. A binary counter visits all 32.
- [ ] 8: the same as before, because there is still one NOT gate. :: The 8 came from 4 bits: 2 × 4. Each extra flip-flop adds one edge of filling and one of emptying.

> Starting from all 0s, it takes N edges to fill with 1s and N more to fill with 0s again: 2N = 10 states for N = 5. A binary counter with 5 bits has 2^5 = 32 states, but it needs an adder. The twisted-tail counter needs only one NOT gate, which is why Lab 3 uses it.
```

## Step 3: Binary counters, and a counter that stops

A **binary counter** adds 1 at each edge: 0, 1, 2, ..., 15, then wraps to 0 (4 bits drop the carry). It is an accumulator ([Synchronous design](#/m3-reg-2)) that always adds 1:

```systemverilog
always_ff @(posedge clk)
  if (reset) q <= 0;
  else       q <= q + 1;
```

Lab 6 needs a counter that counts up and then **stops**. Its keypad debouncer (`kb_db`) waits until a key has been steady for a while. Its counter restarts at 0 whenever the key changes and otherwise counts up, until the top bit becomes 1. Then it stops, and that top bit (`debounceOK`) says "steady long enough". The core of it, from Lab 6:

```systemverilog
always_ff @(posedge clk)
  if (rst | row_change | col_change) counter <= 0;
  else if (!debounceOK)              counter <= counter + 1;
assign debounceOK = counter[DELAY];
```

`!` is **logical NOT**: `!debounceOK` is 1 when `debounceOK` is 0. On a single bit it does the same as `~`. A counter that stops at a limit instead of wrapping is called a **saturating** counter.

```code
title: A binary counter that wraps
lang: sv
hint: Press Check. The starter never changes after reset.
hint: Each edge without reset should load `q + 1`.
hint: `else q <= q + 1;`
Write `count4`: reset loads 0; otherwise each edge adds 1, and 15 wraps to 0.

~~~starter
module count4(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] q;
count4 dut(.clk(clk), .reset(reset), .q(q));
initial begin
  reset = 1;
  @(posedge clk); #1 `CHECK("after reset: q", q, 4'd0)
  reset = 0;
  @(posedge clk); #1 `CHECK("1 edge after reset: q", q, 4'd1)
  @(posedge clk); #1 `CHECK("2 edges after reset: q", q, 4'd2)
  repeat (13) @(posedge clk);
  #1 `CHECK("15 edges after reset: q", q, 4'd15)
  @(posedge clk); #1 `CHECK("16 edges after reset: q wraps", q, 4'd0)
  $finish;
end
~~~
~~~solution
module count4(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
endmodule
~~~
```

```code
title: Based on Lab 6: a counter that stops
lang: sv
hint: Press Check. The starter keeps counting past 8 and wraps.
hint: Count only while `done` is 0: `else if (!done) count <= count + 1;`. With no `else`, the counter holds.
hint: `always_ff @(posedge clk) if (restart) count <= 0; else if (!done) count <= count + 1;`
Write `waiter`, a small `kb_db`-style counter: `restart` = 1 loads 0. Otherwise it adds 1 per edge until `count[3]` is 1, then holds. The output `done` is `count[3]` (given).

~~~starter
module waiter(input logic clk, restart, output logic [3:0] count,
              output logic done);
  assign done = count[3];
  always_ff @(posedge clk)
    if (restart) count <= 0;
    else         count <= count + 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic restart, done;
logic [3:0] count;
waiter dut(.clk(clk), .restart(restart), .count(count), .done(done));
initial begin
  restart = 1;
  @(posedge clk); #1 `CHECK("after restart: count", count, 4'd0)
  restart = 0;
  repeat (7) @(posedge clk);
  #1 `CHECK("7 edges after restart: count", count, 4'd7)
  `CHECK("7 edges after restart: done", done, 1'b0)
  @(posedge clk); #1
  `CHECK("8 edges after restart: count", count, 4'd8)
  `CHECK("8 edges after restart: done", done, 1'b1)
  repeat (10) @(posedge clk);
  #1 `CHECK("18 edges after restart: count stays 8", count, 4'd8)
  restart = 1;
  @(posedge clk); #1 `CHECK("restart again: count", count, 4'd0)
  `CHECK("restart again: done", done, 1'b0)
  $finish;
end
~~~
~~~solution
module waiter(input logic clk, restart, output logic [3:0] count,
              output logic done);
  assign done = count[3];
  always_ff @(posedge clk)
    if (restart)    count <= 0;
    else if (!done) count <= count + 1;
endmodule
~~~
```

## Step 4: Any width: a parameter

A 4-bit counter, an 8-bit counter and a 17-bit counter are the same hardware at different widths. Recall from [Parameterized modules](#/m2-hier-2): `#(parameter N = 4)` in the header gives a default width, and an instance can change it with `counter #(8) c8(...)`.

```systemverilog
module counter #(parameter N = 4)
  (input logic clk, reset, output logic [N-1:0] q);
  ...
endmodule
```

Lab 6's `kb_db` is written the same way, with `#( DELAY=16 )` in its header and `logic [DELAY:0] counter` inside. So the module's user can pick how long the wait is.

```code
title: A counter of any width
lang: sv
hint: Press Check. The `#(3)` and `#(8)` instances fail, because the starter is always 4 bits.
hint: Add `#(parameter N = 4)` after the module name and write the output as `logic [N-1:0] q`.
hint: `module counter #(parameter N = 4) (input logic clk, reset, output logic [N-1:0] q);`
Make `counter` parameterized: width `N`, default 4. The body (reset to 0, else add 1) is done. The check builds a default one, a `#(3)` and a `#(8)`.

~~~starter
module counter(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] q4;
logic [2:0] q3;
logic [7:0] q8;
counter c4(.clk(clk), .reset(reset), .q(q4));
counter #(3) c3(.clk(clk), .reset(reset), .q(q3));
counter #(8) c8(.clk(clk), .reset(reset), .q(q8));
initial begin
  reset = 1;
  @(posedge clk); #1  reset = 0;
  repeat (7) @(posedge clk);
  #1
  `CHECK("7 edges: 3-bit counter at 7", q3, 3'd7)
  @(posedge clk); #1
  `CHECK("8 edges: 3-bit counter wraps to 0", q3, 3'd0)
  `CHECK("8 edges: 4-bit counter", q4, 4'd8)
  repeat (8) @(posedge clk);
  #1
  `CHECK("16 edges: 4-bit counter wraps to 0", q4, 4'd0)
  `CHECK("16 edges: 8-bit counter keeps going", q8, 8'd16)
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
~~~
```

```quiz
Lab 6 uses `kb_db` with `DELAY = 16`, so its counter is `logic [16:0]` and `debounceOK = counter[16]`. Starting from 0, how many clock edges pass before `debounceOK` first becomes 1? Type the number.

= 65536
hint: Bit 16 is 1 for the first time when the count reaches binary 1 followed by sixteen 0s.
hint: That count is 2^16.

> `counter[16]` first becomes 1 when the count reaches 2^16 = 65536, which takes 65536 edges. With the board's 50 MHz clock (20 ns per edge), that is about 1.3 ms of steady key before it counts as pressed. Changing `DELAY` changes the wait without touching the code inside.
```

## Step 5: Put it together: toggle and JK flip-flops

A **toggle (T) flip-flop** flips its output at an edge: 0 becomes 1, and 1 becomes 0. DDCA's Exercise 3.9 version toggles at every edge. The version from Lecture 8 (Oct 6) has an input T and toggles only when T = 1 (its next state is `T ^ q`). The code block below uses the lecture's version.

From DDCA Exercise 3.9 (solution in the book): "The toggle (T) flip-flop has one input, CLK, and one output, Q. On each rising edge of CLK, Q toggles to the complement of its previous value. Draw a schematic for a T flip-flop using a D flip-flop and an inverter." The answer: wire `~Q` back into D, so each edge loads the opposite of what is stored.

One trap: in simulation, a flip-flop starts as `x`, and `~x` is still `x`. So `q <= ~q` alone stays `x` forever. A real flip-flop powers up as 0 or 1 and toggles fine, but you would still not know where it started. Give it a reset.

```code
title: From DDCA Exercise 3.9: a T flip-flop with an enable
lang: sv
hint: Press Check. The starter loads `t` itself instead of flipping `q`.
hint: When `t` is 1, load the opposite of `q`. When `t` is 0, hold (no `else`).
hint: `always_ff @(posedge clk) if (reset) q <= 0; else if (t) q <= ~q;`
Write `tflop`: reset loads 0; otherwise, at each edge, `q` flips if `t` = 1 and holds if `t` = 0.

~~~starter
module tflop(input logic clk, reset, t, output logic q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= t;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, t, q;
tflop dut(.clk(clk), .reset(reset), .t(t), .q(q));
initial begin
  reset = 1; t = 0;
  @(posedge clk); #1 `CHECK("edge 1 (reset): q", q, 1'b0)
  reset = 0; t = 1;
  @(posedge clk); #1 `CHECK("edge 2 (t=1): q flips to 1", q, 1'b1)
  @(posedge clk); #1 `CHECK("edge 3 (t=1): q flips to 0", q, 1'b0)
  @(posedge clk); #1 `CHECK("edge 4 (t=1): q flips to 1", q, 1'b1)
  t = 0;
  @(posedge clk); #1 `CHECK("edge 5 (t=0): q holds 1", q, 1'b1)
  @(posedge clk); #1 `CHECK("edge 6 (t=0): q holds 1", q, 1'b1)
  t = 1;
  @(posedge clk); #1 `CHECK("edge 7 (t=1): q flips to 0", q, 1'b0)
  $finish;
end
~~~
~~~solution
module tflop(input logic clk, reset, t, output logic q);
  always_ff @(posedge clk)
    if (reset)  q <= 0;
    else if (t) q <= ~q;
endmodule
~~~
```

A `case` inside `always_ff` works the way it did in `always_comb` ([case statements and inferred latches](#/m2-proc-2)), and a case with no assignment just holds the value, like a missing `else`.

```code
title: From DDCA Exercise 4.27: a JK flip-flop
lang: sv
hint: Press Check. The starter handles only J=1 K=0 and J=0 K=1.
hint: Use `case ({j, k})` with one branch per pair. J=K=1 means `q <= ~q`. J=K=0 means hold.
hint: `case ({j, k}) 2'b00: q <= q; 2'b01: q <= 1'b0; 2'b10: q <= 1'b1; 2'b11: q <= ~q; endcase`
From DDCA Exercise 4.27 (solution in the book): "Write an HDL module for a JK flip-flop. The flip-flop has inputs, clk, J, and K, and output Q. On the rising edge of the clock, Q keeps its old value if J = K = 0. It sets Q to 1 if J = 1, resets Q to 0 if K = 1, and inverts Q if J = K = 1." (The last case means both J and K are 1.)

~~~starter
module jkflop(input logic clk, j, k, output logic q);
  always_ff @(posedge clk)
    case ({j, k})
      2'b01: q <= 1'b0;
      2'b10: q <= 1'b1;
      default: q <= 1'b0;
    endcase
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic j, k, q;
jkflop dut(.clk(clk), .j(j), .k(k), .q(q));
initial begin
  j = 1; k = 0;
  @(posedge clk); #1 `CHECK("edge 1 (j=1 k=0): q set", q, 1'b1)
  j = 0; k = 0;
  @(posedge clk); #1 `CHECK("edge 2 (j=0 k=0): q holds 1", q, 1'b1)
  j = 1; k = 1;
  @(posedge clk); #1 `CHECK("edge 3 (j=1 k=1): q inverts to 0", q, 1'b0)
  @(posedge clk); #1 `CHECK("edge 4 (j=1 k=1): q inverts to 1", q, 1'b1)
  j = 0; k = 1;
  @(posedge clk); #1 `CHECK("edge 5 (j=0 k=1): q reset", q, 1'b0)
  j = 0; k = 0;
  @(posedge clk); #1 `CHECK("edge 6 (j=0 k=0): q holds 0", q, 1'b0)
  $finish;
end
~~~
~~~solution
module jkflop(input logic clk, j, k, output logic q);
  always_ff @(posedge clk)
    case ({j, k})
      2'b00: q <= q;
      2'b01: q <= 1'b0;
      2'b10: q <= 1'b1;
      2'b11: q <= ~q;
    endcase
endmodule
~~~
```

## Recap

- Shift register: `q <= {q[2:0], din};` moves every bit one place per edge. It works because `<=` reads old values first.
- Twisted-tail (Johnson) counter: feed `~q[3]` back in. N bits give 2N states with one NOT gate.
- Binary counter: `q <= q + 1;` wraps. A saturating counter counts only while it hasn't reached its limit (`else if (!done)`), like the keypad debounce counter (`kb_db`) earlier in this lesson.
- `#(parameter N = 4)` makes one counter for every width.
- A T flip-flop flips when T = 1 (`if (t) q <= ~q;`), and needs a reset in simulation because `~x` is `x`.
