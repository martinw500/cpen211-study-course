# Moore and Mealy in code, and testing an FSM

```video
GLJ9tkHClH4 | DDCA Ch4 - Part 7: FSMs · Sarah Harris · 19 min
```

By the end of this lesson you can write a Moore FSM and a Mealy FSM from their diagrams, and test an FSM by walking every arrow from reset.

The video's code uses `posedge reset` in the state register. This course writes the same block with a synchronous reset, as in [The three-block FSM](#/m3-hdl-1).

## Step 1: A Moore machine in code

Lecture 9 (Oct 8) wrote a sequence detector as a Moore machine (Ch4C slides 6-7). Input `a`, output `smile`: smile when the machine has seen a 0 followed by a 1. After a smile it waits for a new 0, so a run of 1s smiles only once.

```text
         a=1                         a=1
        ┌───┐                       ┌───┐
        v   │   a=0          a=1    │   v   a=1
 reset ─> (S0*/0) ───> (S1/0) ───> (S2/1) ───> back to S0
                        ^ │ a=0        │ a=0
                        │ └──┘         │
                        └──────────────┘
```

In words: S0 is "waiting for a 0", S1 is "got a 0", S2 is "got 0 then 1: smile". From S2, a 1 goes back to S0 and a 0 goes to S1.

Each bubble is a `case` item. Each pair of arrows leaving it is an `if` / `else` on the input:

```systemverilog
always_comb
  case (state)
    S0:      if (a) nextstate = S0;
             else   nextstate = S1;
    S1:      if (a) nextstate = S2;
             else   nextstate = S1;
    S2:      if (a) nextstate = S0;
             else   nextstate = S1;
    default:        nextstate = S0;
  endcase

assign smile = (state == S2);
```

The output line reads only `state`. The slide's rule: "Moore FSM outputs cannot depend upon inputs." So `smile` changes only just after an edge, and a check reads it at `@(posedge clk); #1` as usual.

```code
title: The Moore sequence detector
lang: sv
hint: The state register and S0 are done. Add S1 and S2 from the diagram, each with an `if (a)` and an `else`.
hint: S1: a 1 goes to S2, a 0 stays. S2: a 1 goes back to S0, a 0 goes to S1.
hint: `S1: if (a) nextstate = S2; else nextstate = S1;` `S2: if (a) nextstate = S0; else nextstate = S1;` and `assign smile = (state == S2);`
From Lecture 9 (Oct 8): finish `seq_moore`. Write the rest of the next-state block and the output.

~~~starter
module seq_moore(input logic clk, reset, a, output logic smile);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0:      if (a) nextstate = S0;
               else   nextstate = S1;
      default:        nextstate = S0;
    endcase

  assign smile = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, smile;
logic [1:12] as = 12'b101100101110;
logic [1:12] ss = 12'b001000101000;
seq_moore dut(.clk(clk), .reset(reset), .a(a), .smile(smile));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: smile", smile, 1'b0)
  for (int i = 1; i <= 12; i++) begin
    a = as[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (a=%b): smile", i, as[i]), smile, ss[i])
  end
  $finish;
end
~~~
~~~solution
module seq_moore(input logic clk, reset, a, output logic smile);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0:      if (a) nextstate = S0;
               else   nextstate = S1;
      S1:      if (a) nextstate = S2;
               else   nextstate = S1;
      S2:      if (a) nextstate = S0;
               else   nextstate = S1;
      default:        nextstate = S0;
    endcase

  assign smile = (state == S2);
endmodule
~~~
```

```quiz
After reset, `a` is 0, 1, 1, 0, 1, 0, 0, 1, 1 at edges 1 to 9. Type `smile` just after each edge (9 bits).

= 010010010
hint: Track the state. A 0 always leads to S1. From S1, a 1 goes to S2, the smile state.
hint: Edges 1 to 3 take S0 → S1 → S2 → S0: the second 1 in a row leaves S2.

> States after each edge: S1, S2, S0, S1, S2, S1, S1, S2, S0. Smile is 1 only in S2: 010010010. The 1s at edges 3 and 9 do not smile again: S2 sends a 1 back to S0, which waits for a fresh 0.
```

Now the mirror image: smile after a 1 followed by a 0. Swap the roles of 0 and 1 in every arrow, and the shape of the code stays the same.

```code
title: Smile on 1 then 0
lang: sv
hint: S0 waits for a 1, S1 has seen the 1, S2 has seen 1 then 0. Every `if (a)` from the diagram above becomes `if (~a)`.
hint: S0: a 1 goes to S1, a 0 stays. S1: a 0 goes to S2, a 1 stays. S2: a 0 goes back to S0, a 1 goes to S1.
hint: `S1: if (a) nextstate = S1; else nextstate = S2;` and `S2: if (a) nextstate = S1; else nextstate = S0;`
Write the next-state block of `seq10`: `smile` is 1 in S2, after a 1 followed by a 0. After a smile it waits for a fresh 1.

~~~starter
module seq10(input logic clk, reset, a, output logic smile);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      default: nextstate = S0;
    endcase

  assign smile = (state == S2);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, smile;
logic [1:12] as = 12'b010011010001;
logic [1:12] ss = 12'b001000101000;
seq10 dut(.clk(clk), .reset(reset), .a(a), .smile(smile));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 12; i++) begin
    a = as[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (a=%b): smile", i, as[i]), smile, ss[i])
  end
  $finish;
end
~~~
~~~solution
module seq10(input logic clk, reset, a, output logic smile);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0:      if (a) nextstate = S1;
               else   nextstate = S0;
      S1:      if (a) nextstate = S1;
               else   nextstate = S2;
      S2:      if (a) nextstate = S1;
               else   nextstate = S0;
      default:        nextstate = S0;
    endcase

  assign smile = (state == S2);
endmodule
~~~
```

## Step 2: A Mealy machine in code

The same detector as a Mealy machine needs only two states (Ch4C slides 8-9). A Mealy output sits on the arrows, as in [Moore and Mealy machines](#/m3-fsm-4): in S1 ("got a 0"), the arrow `a=1/smile=1` smiles in the very cycle the 1 arrives.

```text
          a=1/0                 a=0/0
          ┌───┐   a=0/0         ┌───┐
          v   │  ───────>       │   v
 reset ─> ( S0* )            ( S1 )
                 <───────
                  a=1/1
```

The slide writes the output inside the next-state block, so each output sits next to its arrow:

```systemverilog
always_comb begin
  smile = 1'b0;                  // default first
  case (state)
    S0:      if (a) nextstate = S0;
             else   nextstate = S1;
    S1:      if (a) begin
               nextstate = S0;
               smile = 1'b1;     // the one arrow that smiles
             end
             else   nextstate = S1;
    default:        nextstate = S0;
  endcase
end
```

`begin` / `end` let one `if` branch hold two statements. The first line is "default first, then override" from [always_comb and if](#/m2-proc-1). In Lecture 9 the instructor said it this way: smile "is by default going to get the value zero", except on that one arrow.

Without that line, no statement writes `smile` on most arrows, so the block must remember it. That is the latch from [case statements and inferred latches](#/m2-proc-2). Quartus would report it, but iverilog doesn't. So the check below drives a cycle where no arrow sets `smile`, and expects 0. A Mealy output changes when the input does, so the check reads it `#1` after setting `a`, before the edge.

```code
title: The Mealy sequence detector
lang: sv
hint: Press Check. The first rows show `x`, and after the first smile `smile` stays 1, because nothing ever sets it back to 0.
hint: The block must give `smile` a value on every path. Put a default at the very top.
hint: Add `smile = 1'b0;` as the first line inside `always_comb begin`.
From Lecture 9 (Oct 8): `seq_mealy` smiles on the arrow from S1 with `a = 1`. It has a bug. Fix it.

~~~starter
module seq_mealy(input logic clk, reset, a, output logic smile);
  typedef enum logic {S0, S1} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    case (state)
      S0:      if (a) nextstate = S0;
               else   nextstate = S1;
      S1:      if (a) begin
                 nextstate = S0;
                 smile = 1'b1;
               end
               else   nextstate = S1;
      default:        nextstate = S0;
    endcase
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, smile;
logic [1:12] as = 12'b101100101110;
logic [1:12] ss = 12'b001000101000;
seq_mealy dut(.clk(clk), .reset(reset), .a(a), .smile(smile));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 12; i++) begin
    a = as[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (a=%b): smile", i, as[i]), smile, ss[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module seq_mealy(input logic clk, reset, a, output logic smile);
  typedef enum logic {S0, S1} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    smile = 1'b0;
    case (state)
      S0:      if (a) nextstate = S0;
               else   nextstate = S1;
      S1:      if (a) begin
                 nextstate = S0;
                 smile = 1'b1;
               end
               else   nextstate = S1;
      default:        nextstate = S0;
    endcase
  end
endmodule
~~~
```

The check used the same inputs as Step 1's, and the bits of `smile` came out the same, 001000101000. But the Moore smile appears just *after* edge 3, and the Mealy smile *during* cycle 3, before edge 3: one cycle earlier.

```quiz
Which of these give a correct Mealy `smile` for `seq_mealy`? Select all that apply.

- [x] `smile = 1'b0;` at the top of the `always_comb`, and `smile = 1'b1;` on the S1, `a = 1` arrow.
- [x] A separate line `assign smile = (state == S1) & a;`
- [ ] `always_ff @(posedge clk) smile <= (state == S1) & a;` :: That puts a flip-flop on the output. `smile` would appear one cycle late, after the edge: a Moore-style output.
- [ ] `smile = 1'b1;` on the S1 arrow, plus `else smile = 1'b0;` on the S1 branch only. :: In S0, nothing writes `smile`, so it still needs remembering: a latch. Every path must assign it.

> A Mealy output is combinational logic that reads the state and the input. Writing it next to its arrow with a default first, or as one `assign`, both describe the same AND gate. A flip-flop on it makes it late, and a missing assignment on any path makes a latch.
```

## Step 3: From DDCA Exercise 4.33

From DDCA Exercise 4.33 (the textbook has a solution): "Write an HDL module for the FSM with the state transition diagram given in Figure 3.70 from Exercise 3.23."

You read this diagram in [Moore and Mealy machines](#/m3-fsm-4). Inputs `a`, `b`, Mealy output `q`, which is 1 only on the arrow from S2 with `a` and `b` both 1:

```text
                     a/0              b/0
 reset ─> ( S0* ) ───────> ( S1 ) ───────> ( S2 ) ──┐
           │ ^ ^             │               │ ^    │ ab/1
           └─┘ │             │ b'/0          │ └────┘
          a'/0 ├─────────────┘               │ a'+b'/0
               └─────────────────────────────┘
```

An arrow can depend on two inputs at once: `if (a & b)`. The textbook's solution puts `q` in its own `always_comb` with a `case`, which works too. Either way, `q` reads `a` and `b`, so the check reads it before each edge.

```code
title: From DDCA Exercise 4.33
lang: sv
hint: Three `case` items. S0 checks `a`, S1 checks `b`, S2 checks `a & b`. Every "else" arrow goes to S0.
hint: `q` is a Mealy output: set it to 0 first, then to 1 on S2's `a & b` arrow. Or write `assign q = (state == S2) & a & b;`.
hint: `S2: if (a & b) begin nextstate = S2; q = 1'b1; end else nextstate = S0;`
Write `fig3_70` with an `enum`, a synchronous reset to S0, and the Mealy output `q`.

~~~starter
module fig3_70(input logic clk, reset, a, b, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    q = 1'b0;
    case (state)
      default: nextstate = S0;
    endcase
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, b, q;
logic [1:16] as = 16'b0111011111010001;
logic [1:16] bs = 16'b0001111011101011;
logic [1:16] qs = 16'b0000011000000000;
fig3_70 dut(.clk(clk), .reset(reset), .a(a), .b(b), .q(q));
initial begin
  reset = 1; a = 0; b = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 16; i++) begin
    a = as[i]; b = bs[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (a=%b b=%b): q", i, as[i], bs[i]), q, qs[i])
    @(posedge clk); #1;
  end
  a = 1; b = 1; @(posedge clk); #1;   // S0 -> S1
  @(posedge clk); #1;                 // S1 -> S2
  #1 `CHECK("in S2, a=1 b=1: q", q, 1'b1)
  b = 0; #1 `CHECK("in S2, b drops mid-cycle: q falls at once", q, 1'b0)
  $finish;
end
~~~
~~~solution
module fig3_70(input logic clk, reset, a, b, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    q = 1'b0;
    case (state)
      S0:      if (a) nextstate = S1;
               else   nextstate = S0;
      S1:      if (b) nextstate = S2;
               else   nextstate = S0;
      S2:      if (a & b) begin
                 nextstate = S2;
                 q = 1'b1;
               end
               else   nextstate = S0;
      default:        nextstate = S0;
    endcase
  end
endmodule
~~~
```

```quiz
`fig3_70` is in S2 with `a = 1` and `b = 1`, so `q = 1`. Halfway through the cycle, `b` drops to 0 and stays there. What happens?

- [ ] `q` stays 1 until the next edge, because the state is still S2. :: That is how a Moore output behaves. This `q` reads `b` directly, so it follows `b` at once.
- [x] `q` falls to 0 at once, and at the next edge the state goes to S0.
- [ ] `q` falls to 0 at once, and the state goes to S0 at once as well. :: Only the output logic is combinational. The state changes only at a rising edge.
- [ ] Nothing changes until the next edge, when both `q` and the state update. :: A Mealy output does not wait for an edge. Only the state register does.

> `q` is gates reading `state`, `a` and `b`, so it changes a moment after `b` does. `nextstate` also changes to S0 at once, but it only waits on the flip-flops' D pins. The state itself moves at the next edge. The last two rows of the check test exactly this.
```

## Step 4: Testing an FSM: walk every arrow

How do you know an FSM is right? Lab 5's advice: start at reset, apply one input per clock cycle, and follow one path through the diagram, checking the outputs on the way. Then reset and follow the next path, until **every arrow** has been taken at least once. [Test vectors](#/m2-hier-4) showed the course's clocked test-vector testbench: one row per cycle, applied on the rising edge, checked on the falling edge. What's new here is choosing the rows. The checks on this site follow the same idea, but read outputs at `@(posedge clk); #1`.

There is a catch. Taking an arrow is not enough: you must also *see* that it landed in the right state. In `seq_moore`, S0 and S1 both output 0. If the arrow S2 → S1 were wrong and went to S0, the output right after it would still be 0. So add one more input that tells the two states apart: a 1 takes S1 to S2 (smile) but leaves S0 in S0 (no smile).

Here are all six arrows of `seq_moore`, covered by five paths from reset, with `smile` after each edge:

| path | arrow tested | `a` per cycle | `smile` |
| --- | --- | --- | --- |
| 1 | S0 —1→ S0 | 1 1 | 0 0 |
| 2 | S0 —0→ S1, S1 —1→ S2 | 0 1 | 0 1 |
| 3 | S1 —0→ S1 | 0 0 1 | 0 0 1 |
| 4 | S2 —1→ S0 | 0 1 1 1 | 0 1 0 0 |
| 5 | S2 —0→ S1 | 0 1 0 1 | 0 1 0 1 |

In path 1, the second 1 is the extra input: from S1 it would smile.

```code
title: Find the wrong arrow
lang: sv
hint: Press Check. Each row names a path and the arrow it tests. Look at which path fails first.
hint: Path 5 fails: after 0, 1, 0 the machine should be in S1, but the last 1 does not smile. So the S2 arrow for `a = 0` goes to the wrong place.
hint: In S2, `else nextstate = S1;`
`seq_moore` has one wrong arrow. The check runs the five paths from the table, with a reset before each. Find the arrow and fix it.

~~~starter
module seq_moore(input logic clk, reset, a, output logic smile);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0:      if (a) nextstate = S0;
               else   nextstate = S1;
      S1:      if (a) nextstate = S2;
               else   nextstate = S1;
      S2:      if (a) nextstate = S0;
               else   nextstate = S0;
      default:        nextstate = S0;
    endcase

  assign smile = (state == S2);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, smile;
seq_moore dut(.clk(clk), .reset(reset), .a(a), .smile(smile));
task automatic path(input string name, input int n, input logic [3:0] ins, input logic [3:0] outs);
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = n - 1; i >= 0; i--) begin
    a = ins[i];
    @(posedge clk); #1 `CHECK($sformatf("%s, cycle %0d (a=%b): smile", name, n - i, ins[i]), smile, outs[i])
  end
endtask
initial begin
  path("path 1, S0 -1-> S0", 2, 4'b0011, 4'b0000);
  path("path 2, S0 -0-> S1 -1-> S2", 2, 4'b0001, 4'b0001);
  path("path 3, S1 -0-> S1", 3, 4'b0001, 4'b0001);
  path("path 4, S2 -1-> S0", 4, 4'b0111, 4'b0100);
  path("path 5, S2 -0-> S1", 4, 4'b0101, 4'b0101);
  $finish;
end
~~~
~~~solution
module seq_moore(input logic clk, reset, a, output logic smile);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0:      if (a) nextstate = S0;
               else   nextstate = S1;
      S1:      if (a) nextstate = S2;
               else   nextstate = S1;
      S2:      if (a) nextstate = S0;
               else   nextstate = S1;
      default:        nextstate = S0;
    endcase

  assign smile = (state == S2);
endmodule
~~~
```

```quiz
In `seq_moore`, which input sequence after reset is the shortest that proves the arrow S2 —0→ S1 is right? Type the bits of `a`, one per cycle.

= 0101
hint: First reach S2. From reset, that takes a 0 and then a 1.
hint: Then take the arrow with a 0. Its destination, S1, outputs 0, just like S0. What extra input makes S1 and S0 look different?

> 0, 1 reaches S2. The next 0 takes the arrow. The output is now 0 whether it landed in S1 or S0, so one more 1 is needed: from S1 it goes to S2 and smiles, from S0 it stays put with no smile. Hence 0101. Shorter sequences can't tell S1 from S0.
```

Lab 5 adds a second test: repeat every input row 2 to 5 times. For an FSM that should move only when an input changes, the outputs must not change while the inputs are held. Lab 5 also warns that some FSMs change without an input change, like a counter. Which kind is `seq_moore`?

```quiz
You run `seq_moore`'s paths again with every input held for 3 cycles instead of 1. Should the outputs stay the same as before, just stretched?

- [ ] Yes, because a Moore output depends only on the state, not on how long an input lasts. :: The state itself moves while the input is held: S2 with `a = 1` goes to S0 at the next edge.
- [x] No: holding `a = 1` in S2 moves it back to S0, so the smile lasts one cycle.
- [ ] Yes, because each FSM state holds still as long as its inputs do not change. :: That holds only for FSMs built that way, like Lab 5's. Here S2 has no self-loop for `a = 1`.
- [ ] No, because the check samples too late to see the held inputs. :: The sampling time doesn't matter. The machine really moves while the input is held.

> `seq_moore` smiles for one cycle and leaves S2 even if `a` stays 1. That is correct for this machine, so the held-input test doesn't apply to it. It does apply to machines whose every state waits for an input change, like the button machines in [Buttons: waiting for the release](#/m3-hdl-3).
```

## Step 5: Put it together

From DDCA Exercise 4.39 (the textbook has a solution): "Write an HDL module for the FSM from Exercise 3.29." That is Detect-o-rama from [Moore and Mealy machines](#/m3-fsm-4): inputs `a`, `b`, output `z`. In cycle n, `z` is `a AND a-previous` when `b = 0`, and `a OR a-previous` when `b = 1`.

As in that lesson, the state only needs to remember last cycle's `a`. Name the two states PREV0 and PREV1:

- PREV0 (last `a` was 0): `a AND 0` is 0, and `a OR 0` is `a`. So `z = 1` only when `a = 1` and `b = 1`.
- PREV1 (last `a` was 1): `a AND 1` is `a`, and `a OR 1` is 1. So `z = 1` when `a = 1` or `b = 1`.
- From either state, `a = 1` goes to PREV1 and `a = 0` goes to PREV0.

Each state has 4 input combinations, so 8 arrows. The check walks all 8 and reads `z` before each edge.

```code
title: From DDCA Exercise 4.39
lang: sv
hint: Next state: in both states, `if (a) nextstate = PREV1; else nextstate = PREV0;`.
hint: Output: `z = 1'b0;` first, then in PREV0 `if (a & b) z = 1'b1;`, and in PREV1 `if (a | b) z = 1'b1;`.
hint: `PREV0: begin if (a) nextstate = PREV1; else nextstate = PREV0; if (a & b) z = 1'b1; end`
Write `detect_o_rama` with an `enum` (PREV0, PREV1), a synchronous reset to PREV0 (the cycle before reset counts as `a = 0`), and the Mealy output `z`.

~~~starter
module detect_o_rama(input logic clk, reset, a, b, output logic z);
  // your FSM here
  assign z = a & b;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, b, z;
logic [1:10] as = 10'b0010101110;
logic [1:10] bs = 10'b0100110010;
logic [1:10] zs = 10'b0000110110;
detect_o_rama dut(.clk(clk), .reset(reset), .a(a), .b(b), .z(z));
initial begin
  reset = 1; a = 0; b = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 10; i++) begin
    a = as[i]; b = bs[i];
    #1 `CHECK($sformatf("cycle %0d, before the edge (a=%b b=%b): z", i, as[i], bs[i]), z, zs[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module detect_o_rama(input logic clk, reset, a, b, output logic z);
  typedef enum logic {PREV0, PREV1} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= PREV0;
    else       state <= nextstate;

  always_comb begin
    z = 1'b0;
    case (state)
      PREV0: begin
        if (a) nextstate = PREV1;
        else   nextstate = PREV0;
        if (a & b) z = 1'b1;
      end
      PREV1: begin
        if (a) nextstate = PREV1;
        else   nextstate = PREV0;
        if (a | b) z = 1'b1;
      end
      default: nextstate = PREV0;
    endcase
  end
endmodule
~~~
```

```quiz
In the check, cycle 6 is PREV1 with `a = 0`, `b = 1` (so `z = 1`), and cycle 7 is PREV0 with `a = 1`, `b = 0`. Which bug is cycle 7 placed to catch?

- [x] A missing `z = 1'b0;` default, which would keep a latched 1.
- [ ] A wrong arrow out of PREV0, because cycle 7 is the first visit to PREV0. :: PREV0 is the reset state, so cycles 1 to 3 already used its arrows. Cycle 7 is placed for the output.
- [ ] A missing `default:` item in the `case`, which only matters in cycle 7. :: The `case` default catches unused state codes. A 1-bit state with two names has none.
- [ ] Nothing in particular: the rows were chosen at random. :: Every row of a good FSM check has a reason: an arrow to take, or a path to tell apart.

> In cycle 7 no line sets `z` to 1, so the only thing that makes it 0 is the default at the top. Right after a cycle where `z` was 1, a latch would show up as a stuck 1. That is the Mealy-latch test from Step 2, placed where the latch would be visible.
```

## Recap

- Moore in code: each `case` item is a bubble, each `if` / `else` is its pair of arrows, and the output `assign` reads only `state`.
- Mealy in code: set the output to its default at the top of the next-state `always_comb`, then override it on the arrows that output 1. A missing default makes a latch, which iverilog won't warn about.
- A Mealy output changes the moment its input changes; the state still waits for the edge. Checks read Mealy outputs before the edge.
- Test an FSM by walking every arrow from reset, one input per cycle, and add an input that tells apart states with the same output.
- Holding each input for several cycles tests FSMs that should move only when an input changes.
