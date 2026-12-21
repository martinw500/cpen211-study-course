# Course practice: FSMs in SystemVerilog

Questions from the textbook and the lectures, plus a few new ones, on everything in this unit: the three-block FSM with an `enum`, Moore and Mealy outputs in code, defaults and latches, and reading code back into a diagram. The code checks run your machine from reset, one input per clock cycle. Moore outputs are read just after each edge; Mealy outputs are read in the middle of the cycle, before the edge. Every module uses a synchronous reset, as the course does.

## From the textbook: the daughter snail in code

From DDCA Exercise 4.35 (the textbook has a solution): "Write an HDL module for the daughter snail from Exercise 3.25."

You designed her in [Designing from a word description](#/m3-fsm-5): she smiles (a Mealy output) when she slides over 1101 or 1110. Her five states remember what still matters: nothing (S0), `1` (S1), `11` (S2), `110` (S3), `111` (S4).

| state | a=0 | a=1 |  |
|---|---|---|---|
| S0* | S0, smile 0 | S1, smile 0 |  |
| S1 | S0, smile 0 | S2, smile 0 |  |
| S2 | S3, smile 0 | S4, smile 0 |  |
| S3 | S0, smile 0 | S1, smile 1 | (1101) |
| S4 | S3, smile 1 | S4, smile 0 | (1110) |

There you wrote a `case` on the textbook's raw codes. Now use names.

```code
title: From DDCA Exercise 4.35
lang: sv
hint: One `case` item per row of the table, each with `if (a)` / `else`. Put `smile = 1'b0;` at the top of the `always_comb`.
hint: Two arrows smile: S3 with `a = 1`, and S4 with `a = 0`. Use `begin` / `end` to set `nextstate` and `smile` together.
hint: `S3: if (a) begin nextstate = S1; smile = 1'b1; end else nextstate = S0;` and `S4: if (a) nextstate = S4; else begin nextstate = S3; smile = 1'b1; end`
Write `snail_fsm` with an `enum` (S0 to S4), a synchronous reset to S0, and the Mealy output `smile`.

~~~starter
module snail_fsm(input logic clk, reset, a, output logic smile);
  typedef enum logic [2:0] {S0, S1, S2, S3, S4} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    smile = 1'b0;
    case (state)
      S0:      if (a) nextstate = S1;
               else   nextstate = S0;
      default:        nextstate = S0;
    endcase
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, smile;
logic [1:20] as = 20'b11011110101110011011;
logic [1:20] ss = 20'b00010001100001000010;
snail_fsm dut(.clk(clk), .reset(reset), .a(a), .smile(smile));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 20; i++) begin
    a = as[i];
    #1 `CHECK($sformatf("bit %0d, before the edge (a=%b): smile", i, as[i]), smile, ss[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module snail_fsm(input logic clk, reset, a, output logic smile);
  typedef enum logic [2:0] {S0, S1, S2, S3, S4} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    smile = 1'b0;
    case (state)
      S0:      if (a) nextstate = S1;
               else   nextstate = S0;
      S1:      if (a) nextstate = S2;
               else   nextstate = S0;
      S2:      if (a) nextstate = S4;
               else   nextstate = S3;
      S3:      if (a) begin
                 nextstate = S1;
                 smile = 1'b1;
               end
               else   nextstate = S0;
      S4:      if (a) nextstate = S4;
               else begin
                 nextstate = S3;
                 smile = 1'b1;
               end
      default:        nextstate = S0;
    endcase
  end
endmodule
~~~
```

## From the textbook: the serial two's complementer in code

From DDCA Exercise 4.41 (the textbook has a solution): "Write an HDL module for the serial two's complementer from Question 3.2."

From [Course practice: designing FSMs](#/m3-fsm-practice): copy the bits up to and including the first 1, then invert every bit after it. Two states: NONE ("no 1 yet", `q = a`) and SEEN ("a 1 has gone past", `q = ~a`). `start` is high for one cycle before each number and puts the machine back in NONE, so it works like a synchronous reset.

```code
title: From DDCA Exercise 4.41
lang: sv
hint: The state register: `if (start) state <= NONE; else state <= nextstate;`. NONE goes to SEEN when `a = 1`; SEEN stays.
hint: The output is Mealy: in NONE `q = a`, in SEEN `q = ~a`. Write it in the `always_comb` (with a default first) or as an `assign`.
hint: `q = a; case (state) NONE: if (a) nextstate = SEEN; SEEN: q = ~a; ...`
Write `twos_fsm`. The check sends 10, 3, 8 and 1 as 5-bit numbers, LSB first, with a `start` pulse before each, and reads `q` before each edge.

~~~starter
module twos_fsm(input logic clk, start, a, output logic q);
  typedef enum logic {NONE, SEEN} statetype;
  statetype state, nextstate;
  // your blocks here
  assign q = ~a;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic start, a, q;
logic [4:0] ins  [0:3] = '{5'd10, 5'd3, 5'd8, 5'd1};
logic [4:0] outs [0:3] = '{5'd22, 5'd29, 5'd24, 5'd31};
twos_fsm dut(.clk(clk), .start(start), .a(a), .q(q));
initial begin
  for (int n = 0; n < 4; n++) begin
    start = 1; a = 0;
    @(posedge clk); #1 start = 0;
    for (int k = 0; k < 5; k++) begin
      a = ins[n][k];
      #1 `CHECK($sformatf("-%0d, bit %0d (a=%b): q", ins[n], k, ins[n][k]), q, outs[n][k])
      @(posedge clk); #1;
    end
  end
  $finish;
end
~~~
~~~solution
module twos_fsm(input logic clk, start, a, output logic q);
  typedef enum logic {NONE, SEEN} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (start) state <= NONE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    q = a;
    case (state)
      NONE:    if (a) nextstate = SEEN;
      SEEN:    q = ~a;
      default: nextstate = NONE;
    endcase
  end
endmodule
~~~
```

## From the textbook: read the code, draw the diagram

From DDCA Exercise 4.24 (no solution in the textbook): "Sketch the state transition diagram for the FSM described by the following HDL code."

~~~systemverilog
module fsm2(input  logic clk, reset,
            input  logic a, b,
            output logic y);

  logic [1:0] state, nextstate;

  parameter S0 = 2'b00;
  parameter S1 = 2'b01;
  parameter S2 = 2'b10;
  parameter S3 = 2'b11;

  always_ff @(posedge clk, posedge reset)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0: if (a ^ b) nextstate = S1;
          else       nextstate = S0;
      S1: if (a & b) nextstate = S2;
          else       nextstate = S0;
      S2: if (a | b) nextstate = S3;
          else       nextstate = S0;
      S3: if (a | b) nextstate = S3;
          else       nextstate = S0;
    endcase

  assign y = (state == S1) | (state == S2);
endmodule
~~~

It is the partner of Exercise 4.25 from [The three-block FSM](#/m3-hdl-1): one-hot `parameter`s there, binary ones here, and an asynchronous reset that the course would make synchronous. Each condition, like `a ^ b`, covers several of the four input combinations at once.

```quiz
For S0, S1, S2, S3 in that order, type the next state's number for `ab` = 00, 01, 10, 11 (16 digits).

= 0110000203330333
= 0110 0002 0333 0333
hint: S0 leaves on `a ^ b`, which is 1 for `ab` = 01 and 10. So S0's row is 0 1 1 0.
hint: S1 leaves only when both are 1 (`ab` = 11). S2 and S3 leave on `a | b`, which is every combination except 00.

> S0: 0110 (XOR). S1: 0002 (AND). S2: 0333 and S3: 0333 (OR). Every "else" goes back to S0, and `y` is 1 in S1 and S2: a Moore output, since it reads only the state. All 4 codes are used, so the missing `default` causes no latch here.
```

## From the textbook: find the errors

Exercise 4.50 gives modules with "errors that the authors have seen students make in the laboratory". From DDCA Exercise 4.50 (e) (no solution in the textbook): "Explain the error in each module and show how to fix it."

~~~systemverilog
module FSM(input  logic clk,
           input  logic a,
           output logic out1, out2);
  logic state;

  // next state logic and register (sequential)
  always_ff @(posedge clk)
    if (state == 0) begin
      if (a) state <= 1;
    end else begin
      if (~a) state <= 0;
    end

  always_comb // output logic (combinational)
    if (state == 0) out1 = 1;
    else            out2 = 1;
endmodule
~~~

```code
title: From DDCA Exercise 4.50 (e)
lang: sv
hint: Press Check. Two things are wrong. `state` never gets a known value, so everything is `x`. And the output block never sets `out1` or `out2` back to 0.
hint: Add `if (reset) state <= 0; else ...` to the register. In the output block, give both outputs a default of 0 first (or set both in each branch).
hint: `out1 = 0; out2 = 0; if (state == 0) out1 = 1; else out2 = 1;`
Fix the module. A `reset` input has been added for you: make it a synchronous reset to state 0. `out1` must be 1 only in state 0, and `out2` only in state 1.

~~~starter
module fsm_e(input  logic clk, reset,
             input  logic a,
             output logic out1, out2);
  logic state;

  always_ff @(posedge clk)
    if (state == 0) begin
      if (a) state <= 1;
    end else begin
      if (~a) state <= 0;
    end

  always_comb
    if (state == 0) out1 = 1;
    else            out2 = 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, out1, out2;
logic [1:8] as = 8'b01100101;
logic [1:8] st = 8'b01100101;
fsm_e dut(.clk(clk), .reset(reset), .a(a), .out1(out1), .out2(out2));
initial begin
  reset = 1; a = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset (state 0): out1", out1, 1'b1)
  `CHECK("after reset (state 0): out2", out2, 1'b0)
  for (int i = 1; i <= 8; i++) begin
    a = as[i];
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d (a=%b): out1", i, as[i]), out1, ~st[i])
    `CHECK($sformatf("edge %0d (a=%b): out2", i, as[i]), out2, st[i])
  end
  $finish;
end
~~~
~~~solution
module fsm_e(input  logic clk, reset,
             input  logic a,
             output logic out1, out2);
  logic state;

  always_ff @(posedge clk)
    if (reset)            state <= 0;
    else if (state == 0) begin
      if (a) state <= 1;
    end else begin
      if (~a) state <= 0;
    end

  always_comb begin
    out1 = 0;
    out2 = 0;
    if (state == 0) out1 = 1;
    else            out2 = 1;
  end
endmodule
~~~
```

From DDCA Exercise 4.50 (g) (no solution in the textbook):

~~~systemverilog
module divideby3FSM(input  logic clk,
                    input  logic reset,
                    output logic out);
  logic [1:0] state, nextstate;

  parameter S0 = 2'b00;
  parameter S1 = 2'b01;
  parameter S2 = 2'b10;

  // state register
  always_ff @(posedge clk, posedge reset)
    if (reset) state <= S0;
    else       state <= nextstate;

  // next state logic
  always @(state)
    case (state)
      S0: nextstate = S1;
      S1: nextstate = S2;
      S2: nextstate = S0;
    endcase

  // output logic
  assign out = (state == S2);
endmodule
~~~

```quiz
What is the real bug in the next-state block of (g)?

- [ ] Its sensitivity list is incomplete, so `nextstate` misses changes. :: The block reads only `state`, and `state` is in the list. That part is complete, just old-fashioned.
- [x] No `default`: code 11 leaves `nextstate` latched.
- [ ] A `parameter` can't name a state; only an `enum` can. :: `parameter` makes a named constant. It is legal, just less readable in the simulator.
- [ ] `=` must be `<=` here, because `nextstate` feeds a flip-flop. :: The next-state block is combinational, so it uses `=`. Only the `always_ff` uses `<=`.

> 2 bits have 4 codes and only 3 are listed. In code 11 the block assigns nothing, so it must remember `nextstate`: an inferred latch, as in [The three-block FSM](#/m3-hdl-1). The course's fix is `always_comb` (so the tool checks the block), `default: nextstate = S0;`, and a synchronous reset in the register.
```

## From the textbook: the JK flip-flop as an FSM

Canvas lists Exercise 4.27 again for Chapter 4, "using an FSM". From DDCA Exercise 4.27 (the textbook has a solution): "Write an HDL module for a JK flip-flop. The flip-flop has inputs, clk, J, and K, and output Q. On the rising edge of the clock, Q keeps its old value if J = K = 0. It sets Q to 1 if J = 1, resets Q to 0 if K = 1, and inverts Q if J = K = 1."

[Shift registers and counters](#/m3-reg-5) wrote it as one `always_ff` with `case ({j, k})`. As an FSM it has two states, Q0 and Q1. In Q0 only J matters: J = 1 sets (and with K = 1 too, it inverts, which also gives 1). In Q1 only K matters. The textbook's flip-flop has no reset; the FSM version adds one, as every course FSM does.

```code
title: From DDCA Exercise 4.27, using an FSM
lang: sv
hint: Q0 leaves to Q1 when `j = 1`, whatever `k` is. Q1 leaves to Q0 when `k = 1`, whatever `j` is.
hint: With `nextstate = state;` first, each state needs a single `if`.
hint: `Q0: if (j) nextstate = Q1;` `Q1: if (k) nextstate = Q0;` and `assign q = (state == Q1);`
Write `jk_fsm` in the three-block style, with a synchronous reset to Q0.

~~~starter
module jk_fsm(input logic clk, reset, j, k, output logic q);
  typedef enum logic {Q0, Q1} statetype;
  statetype state, nextstate;
  // your blocks here
  assign q = j;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, j, k, q;
logic [1:14] js = 14'b10011100100011;
logic [1:14] ks = 14'b00111001110100;
logic [1:14] qs = 14'b11010110100011;
jk_fsm dut(.clk(clk), .reset(reset), .j(j), .k(k), .q(q));
initial begin
  reset = 1; j = 0; k = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 1'b0)
  for (int i = 1; i <= 14; i++) begin
    j = js[i]; k = ks[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (j=%b k=%b): q", i, js[i], ks[i]), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module jk_fsm(input logic clk, reset, j, k, output logic q);
  typedef enum logic {Q0, Q1} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= Q0;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      Q0:      if (j) nextstate = Q1;
      Q1:      if (k) nextstate = Q0;
      default: nextstate = Q0;
    endcase
  end

  assign q = (state == Q1);
endmodule
~~~
```

## From the lectures: Moore or Mealy?

From Lecture 9 (Oct 8), about `seqDetectMoore` from [Moore and Mealy in code, and testing an FSM](#/m3-hdl-2) (its output line is `assign smile = (state == S2);`): "Why is this a Moore machine and not a Mealy machine?"

```quiz
Why is `seqDetectMoore` a Moore machine?

- [ ] Because its next-state logic does not read the input `a`. :: It does read `a`: every `case` item has `if (a)`. Inputs always drive the next state, in both kinds.
- [x] Because its output logic looks only at the state.
- [ ] Because it has three states, not four. :: The Mealy version needs fewer states (two), not more. State count doesn't define the kind anyway.
- [ ] Because its output is written with `assign` instead of in `always_comb`. :: A Mealy output can be an `assign` too, like `assign smile = (state == S1) & a;`.

> The instructor's answer: "Because my output logic only depends on the state. No inputs here." A student asked whether that means inputs are never involved; he answered that they are, in the next state, "but the outputs depend only on the state". The difference between Moore and Mealy is in the output block only.
```

## New questions

A turn-signal sequencer lights three lamps one by one while `go` is held, then starts over. Moore outputs `lamps` (3 bits):

| state | lamps | go=0 | go=1 |
|---|---|---|---|
| OFF* | 000 | OFF | L1 |
| L1 | 001 | OFF | L2 |
| L2 | 011 | OFF | L3 |
| L3 | 111 | OFF | OFF |

```code
title: A turn-signal sequencer
lang: sv
hint: Four names in the `enum` (2 bits). OFF, L1 and L2 move on when `go = 1` and go to OFF when `go = 0`. L3 always goes to OFF.
hint: The output is a `case` on the state in its own `always_comb`, with a `default`, like the textbook's solution to Exercise 4.33.
hint: `L1: if (go) nextstate = L2; else nextstate = OFF;` and `always_comb case (state) OFF: lamps = 3'b000; L1: lamps = 3'b001; ... default: lamps = 3'b000; endcase`
Write `turn_seq` from the table, with all three blocks and a synchronous reset to OFF.

~~~starter
module turn_seq(input logic clk, reset, go, output logic [2:0] lamps);
  // your FSM here
  assign lamps = 3'b000;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, go;
logic [2:0] lamps;
logic [1:15] gs = 15'b111001101001111;
logic [2:0] ls [1:15] = '{3'b001, 3'b011, 3'b111, 3'b000, 3'b000, 3'b001, 3'b011, 3'b000,
                          3'b001, 3'b000, 3'b000, 3'b001, 3'b011, 3'b111, 3'b000};
turn_seq dut(.clk(clk), .reset(reset), .go(go), .lamps(lamps));
initial begin
  reset = 1; go = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: lamps", lamps, 3'b000)
  for (int i = 1; i <= 15; i++) begin
    go = gs[i];
    #1 `CHECK($sformatf("cycle %0d, go just changed to %b: lamps wait for the edge", i, gs[i]), lamps, (i == 1) ? 3'b000 : ls[i-1])
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (go=%b): lamps", i, gs[i]), lamps, ls[i])
  end
  $finish;
end
~~~
~~~solution
module turn_seq(input logic clk, reset, go, output logic [2:0] lamps);
  typedef enum logic [1:0] {OFF, L1, L2, L3} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= OFF;
    else       state <= nextstate;

  always_comb
    case (state)
      OFF:     if (go) nextstate = L1;
               else    nextstate = OFF;
      L1:      if (go) nextstate = L2;
               else    nextstate = OFF;
      L2:      if (go) nextstate = L3;
               else    nextstate = OFF;
      L3:      nextstate = OFF;
      default: nextstate = OFF;
    endcase

  always_comb
    case (state)
      OFF:     lamps = 3'b000;
      L1:      lamps = 3'b001;
      L2:      lamps = 3'b011;
      L3:      lamps = 3'b111;
      default: lamps = 3'b000;
    endcase
endmodule
~~~
```

```quiz
This Mealy machine should output `z = 1` only on the arrow from B with `x = 1`:

~~~systemverilog
always_comb
  case (state)
    A:       if (x) nextstate = B;
             else   nextstate = A;
    B:       if (x) begin
               nextstate = A;
               z = 1'b1;
             end
             else begin
               nextstate = B;
               z = 1'b0;
             end
    default: nextstate = A;
  endcase
~~~

The machine has run for a while and smiled at least once. Which reading then shows its bug?

- [ ] `z` in B with `x = 0`, which should read 0. :: B's `else` branch assigns `z = 0`, so that path is fine.
- [x] `z` in A, just after B's `x = 1` arrow: stuck at 1.
- [ ] `z` in B with `x = 1`, which should read 1. :: That arrow assigns `z = 1`. It is the one path written correctly.
- [ ] The state after holding `x = 1` in A for a few cycles, expected A. :: In A, `x = 1` goes to B. The arrows are right; the output is the problem.

> In state A no line assigns `z`, so the block keeps whatever `z` was: a latch. Right after B's `x = 1` arrow sets `z = 1`, the machine is in A and `z` stays 1. The fix is the default first: `z = 1'b0;` at the top, inside `begin` / `end`. That is why checks drive a cycle where no arrow sets the output, right after one that did.
```

## Recap

- Every FSM in this unit has the same three blocks: a state register with a synchronous reset, a next-state `always_comb` with `case`, `if` / `else` arrows and a `default`, and output logic.
- Mealy outputs go in the next-state block (default first) or in an `assign` that reads the input. A path that skips the output makes a latch.
- To read code as a diagram, take each `case` item as a bubble and work out which input combinations each condition covers.
- Missing resets (all `x`), missing defaults (latches) and missing `case` items for unused codes are the common FSM bugs in code.
