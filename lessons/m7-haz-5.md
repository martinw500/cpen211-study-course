# Branch prediction

```video
JA1LXFNrGWQ | DDCA Ch7 - Part 17" Advanced Microarchitecture · Sarah Harris · 10 min
UbDIoNY9E0w | How CPU Branch Prediction Works · BitLemon · 11 min
```

By the end of this lesson you can predict branches with a fixed rule and with a 1-bit or 2-bit history, count the mispredictions each one makes on a loop, and build the 2-bit predictor with a misprediction counter.

[Control hazards: flushing](#/m7-haz-4) guessed "not taken" every time, and every wrong guess cost 2 cycles. **Branch prediction** means making a better guess. This topic was on the slides but not lectured, so this lesson follows the slides and the textbook.

The slides' example is this loop, which adds 0 to 9:

```asm
      addi s1, zero, 0        # s1 = sum
      addi s0, zero, 0        # s0 = i
      addi t0, zero, 10       # t0 = 10
For:
      bge  s0, t0, Done       # for (i=0; i<10; i=i+1)
      add  s1, s1, s0         # sum = sum + i
      addi s0, s0, 1          # i = i + 1
      j    For
Done:
```

```text
 the bge each time it runs:   i =  0  1  2  3  4  5  6  7  8  9  10
                              taken?  N  N  N  N  N  N  N  N  N  N  T     (11 runs: 10 not taken, then taken)
```

## Step 1: Why predict, and a fixed rule

An ideal pipeline has CPI = 1: one instruction finishes every cycle. Every wrong guess adds the 2-cycle penalty, so the fewer wrong guesses, the closer the CPI stays to 1.

The simplest better guess uses the branch's **direction**. A branch that jumps backward (to a lower address) is usually the bottom of a loop, and loops usually go round again, so guess taken. A branch that jumps forward usually leaves a loop or skips an `if`, so guess not taken. The slides call this **static** prediction: it never changes while the program runs.

In hardware this is almost free. A B-type word stores its offset's sign in bit 31, the same bit `extend` copies ([Branches, jumps and lui](#/m5-enc-4)). A backward branch has a negative offset, so bit 31 = 1.

```text
 bge s0, t0, Done   = 0x00545863   offset +16   bit 31 = 0   forward:  guess not taken
 beq x4, x4, L7     = 0xFE420AE3   offset -12   bit 31 = 1   backward: guess taken
 lw  x6, -4(x9)     = 0xFFC4A303   bit 31 = 1, but op = 0000011 is not a branch: no guess
```

```quiz
How often does the static rule guess the slides' `bge` wrong in one run of the loop?

- [ ] 10 times, because the rule guesses taken and the branch is not taken 10 times. :: The `bge` jumps forward, to Done, so the rule guesses *not* taken.
- [x] Once: it jumps forward, so it guesses not taken, and only the last run is taken.
- [ ] Never, because the loop's backward `j For` tells the predictor that this is a loop. :: The rule looks only at the branch's own offset. `j` is not a conditional branch, so nothing is guessed for it.
- [ ] 11 times, because a fixed rule can't learn, so it is wrong every time the loop runs. :: Not learning doesn't make it always wrong. Here its guess, not taken, is right 10 times out of 11.

> `bge s0, t0, Done` has a positive offset, so static prediction guesses not taken. It is right for i = 0 to 9 and wrong once, at i = 10. This loop happens to be written with its test at the top, so the forward rule fits it well.
```

```code
title: Static prediction from one bit
lang: sv
hint: Press Check. The starter guesses from bit 31 alone, so it also "predicts" a `lw` with a negative offset.
hint: Guess taken only if the word is a branch (op = 1100011) *and* bit 31 is 1.
hint: `assign predict = (Instr[6:0] == 7'b1100011) & Instr[31];`
Write `static_pred`: `predict` is 1 when `Instr` is a branch that jumps backward. For anything that isn't a branch it is 0.

~~~starter
module static_pred(input  logic [31:0] Instr,
                   output logic        predict);
  assign predict = Instr[31];
endmodule
~~~
~~~check
logic [31:0] Instr; logic predict;
static_pred dut(.Instr(Instr), .predict(predict));
initial begin
  Instr = 32'h00545863; #1 `CHECK("00545863 bge s0,t0,Done (+16): forward", predict, 1'b0)
  Instr = 32'hFE420AE3; #1 `CHECK("FE420AE3 beq x4,x4,L7 (-12): backward", predict, 1'b1)
  Instr = 32'h00728463; #1 `CHECK("00728463 beq x5,x7,+8: forward", predict, 1'b0)
  Instr = 32'hFE0298E3; #1 `CHECK("FE0298E3 bne t0,zero,-16: backward", predict, 1'b1)
  Instr = 32'h000000E3; #1 `CHECK("000000E3 beq x0,x0,+2048: forward (bit 7 is 1, bit 31 is 0)", predict, 1'b0)
  Instr = 32'hFFC4A303; #1 `CHECK("FFC4A303 lw x6,-4(x9): not a branch", predict, 1'b0)
  Instr = 32'hFF718393; #1 `CHECK("FF718393 addi x7,x3,-9: not a branch", predict, 1'b0)
  $finish;
end
~~~
~~~solution
module static_pred(input  logic [31:0] Instr,
                   output logic        predict);
  assign predict = (Instr[6:0] == 7'b1100011) & Instr[31];   // a branch with a negative offset
endmodule
~~~
```

## Step 2: A 1-bit predictor: do what it did last time

Static prediction can't learn. A **dynamic** predictor keeps a history of each branch and guesses from it. (A real one keeps a table of several hundred branches, the **branch target buffer**, with each branch's target address and its history. Here we follow one branch.)

The simplest history is one bit: was this branch taken last time? Guess the same again. Run the slides' loop twice, starting from "not taken":

```text
 run 1:  guess  N N N N N N N N N N N      the last one is wrong (it was T)
         actual N N N N N N N N N N T      1 wrong; the bit is now T
 run 2:  guess  T N N N N N N N N N N      the first is wrong (the bit said T), and so is the last
         actual N N N N N N N N N N T      2 wrong
```

The slides: it "Mispredicts first and last branch of loop." From the second run on, that is 2 wrong guesses per run. The textbook: "if the loop is run again, the branch predictor remembers that the last branch was taken."

The hardware is one flip-flop with an enable ([Enable and reset](#/m3-reg-3)). The bit must change only when a branch actually finishes, so an `update` input is the enable. In other cycles the `taken` input means nothing.

```quiz
The slides' loop runs 5 times in a row, and the 1-bit predictor starts at "not taken". How many wrong guesses does it make in total for the `bge`? Type a number.

= 9
hint: The first run makes 1 wrong guess. How many does each later run make?
hint: 1 + 2 + 2 + 2 + 2.

> The first run is wrong only at the end (1). Each later run starts with the bit at T from the run before, so it is wrong at the start and at the end (2 each). Total 1 + 4 × 2 = 9 wrong guesses out of 55. Each costs 2 cycles.
```

```code
title: The 1-bit predictor
lang: sv
hint: Press Check. The starter stores `taken` at every edge, so a cycle with no branch still changes the guess.
hint: Store `taken` only when `update` is 1. The guess is the stored bit.
hint: `if (reset) last <= 1'b0; else if (update) last <= taken;` and `assign predict = last;`
Write `pred1`: after reset it guesses not taken (0). At each rising edge with `update` = 1 it remembers `taken`. `predict` is the remembered bit.

~~~starter
module pred1(input  logic clk, reset, update, taken,
             output logic predict);
  logic last;
  always_ff @(posedge clk)
    if (reset) last <= 1'b0;
    else       last <= taken;
  assign predict = last;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, update, taken, predict;
int wrong;
pred1 dut(.clk(clk), .reset(reset), .update(update), .taken(taken), .predict(predict));
task automatic branch(input logic t);
  if (predict !== t) wrong++;
  taken = t; update = 1;
  @(posedge clk); #1 update = 0;
  taken = ~t;                              // a cycle with no branch: taken means nothing
  @(posedge clk); #1;
endtask
initial begin
  reset = 1; update = 0; taken = 0; wrong = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: guess not taken", predict, 1'b0)
  for (int i = 0; i < 10; i++) branch(1'b0);
  `CHECK("run 1, after 10 not-taken bge: guess not taken", predict, 1'b0)
  branch(1'b1);
  `CHECK("run 1, after the taken bge (i = 10): guess taken", predict, 1'b1)
  `CHECK("run 1: wrong guesses", wrong, 1)
  branch(1'b0);
  `CHECK("run 2, after the first bge (not taken): guess not taken", predict, 1'b0)
  for (int i = 0; i < 9; i++) branch(1'b0);
  branch(1'b1);
  `CHECK("runs 1 and 2: wrong guesses", wrong, 3)
  $finish;
end
~~~
~~~solution
module pred1(input  logic clk, reset, update, taken,
             output logic predict);
  logic last;
  always_ff @(posedge clk)
    if (reset)       last <= 1'b0;
    else if (update) last <= taken;   // only when a branch finishes
  assign predict = last;
endmodule
~~~
```

## Step 3: The 2-bit predictor

The 1-bit predictor flips its guess after a single surprise. The **2-bit predictor** needs two surprises in a row. It has four states (Figure 7.67):

```figure
states
The 2-bit predictor. Press taken or not taken and watch the guess.
00* : taken -> 01, not taken -> 00
01 : taken -> 10, not taken -> 00
10 : taken -> 11, not taken -> 01
11 : taken -> 11, not taken -> 10
note 00 | strongly not taken. It guesses **not taken**
note 01 | weakly not taken. It guesses **not taken**
note 10 | weakly taken. It guesses **taken**
note 11 | strongly taken. It guesses **taken**
```

| Count | State | Guess | If taken, go to | If not taken, go to |
|---|---|---|---|---|
| 00 | strongly not taken | not taken | 01 | 00 |
| 01 | weakly not taken | not taken | 10 | 00 |
| 10 | weakly taken | taken | 11 | 01 |
| 11 | strongly taken | taken | 11 | 10 |

You have built this exact counter: it is `sat2`, the 2-bit saturating up/down counter from [State tables and state encoding](#/m3-fsm-2) (Lecture 8's Example 3), with "taken" as its count-up input `u`. In [The three-block FSM](#/m3-hdl-1) you also met DDCA Exercise 4.25, a five-state FSM that the textbook says "is used in a branch predictor". Three things are new here:

- **The guess is the top bit.** States 10 and 11 guess taken, 00 and 01 guess not taken, so `predict = count[1]`. No decoder needed.
- **An enable.** As in `pred1`, the counter moves only when `update` = 1.
- **Counting mistakes**, in Step 4.

On the slides' loop, the ten not-taken `bge`s hold the counter at 00 (it can't go lower). The final taken `bge` moves it only to 01, which still guesses not taken. So the next run's first `bge` is guessed right, and only the last one is wrong: 1 per run. The slides: "Only mispredicts last branch of loop."

```quiz
A 2-bit predictor starts at 00. The branch then goes taken, taken, not taken, taken. What is the counter after these four updates? Type it as two bits.

= 10
hint: Step through the table: from 00, taken goes to 01.
hint: 00 -> 01 -> 10 -> 01 -> 10.

> 00, taken: 01. Taken: 10. Not taken: 01. Taken: 10, weakly taken. Its guesses before each update were not taken, not taken, taken, not taken, so all four were wrong. A branch that keeps changing direction fools a 2-bit counter; it wins on branches that mostly go one way.
```

The starter below is `sat2`'s counter, renamed. Make it a predictor.

```code
title: From sat2 to a branch predictor
lang: sv
hint: Press Check. The starter counts at every edge and never guesses taken.
hint: Two changes: the register loads `Y` only when `update` is 1, and the guess is the top bit of `y`.
hint: `else if (update) y <= Y;` and `assign predict = y[1];`
Turn `sat2` into `pred2`: the count moves only at edges with `update` = 1 (count up when `taken`, down when not), and `predict` is 1 in the two taken states.

~~~starter
module pred2(input  logic clk, reset, update, taken,
             output logic predict);
  logic [1:0] y, Y;          // 00 strongly NT, 01 weakly NT, 10 weakly T, 11 strongly T
  always_ff @(posedge clk)
    if (reset) y <= 2'b00;
    else       y <= Y;
  always_comb
    case (y)
      2'b00:   if (taken) Y = 2'b01; else Y = 2'b00;
      2'b01:   if (taken) Y = 2'b10; else Y = 2'b00;
      2'b10:   if (taken) Y = 2'b11; else Y = 2'b01;
      2'b11:   if (taken) Y = 2'b11; else Y = 2'b10;
      default: Y = 2'b00;
    endcase
  assign predict = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, update, taken, predict;
int wrong;
pred2 dut(.clk(clk), .reset(reset), .update(update), .taken(taken), .predict(predict));
task automatic branch(input logic t);
  if (predict !== t) wrong++;
  taken = t; update = 1;
  @(posedge clk); #1 update = 0;
  taken = ~t;                              // a cycle with no branch
  @(posedge clk); #1;
endtask
initial begin
  reset = 1; update = 0; taken = 0; wrong = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset (00): guess not taken", predict, 1'b0)
  branch(1'b1);
  `CHECK("00, taken -> 01: still guess not taken", predict, 1'b0)
  branch(1'b1);
  `CHECK("01, taken -> 10: guess taken", predict, 1'b1)
  branch(1'b0);
  `CHECK("10, not taken -> 01: guess not taken", predict, 1'b0)
  branch(1'b1); branch(1'b1);
  `CHECK("01 -> 10 -> 11: guess taken", predict, 1'b1)
  branch(1'b1);
  `CHECK("11, taken: stays 11, guess taken", predict, 1'b1)
  branch(1'b0);
  `CHECK("11, not taken -> 10: still guess taken", predict, 1'b1)
  // the slides' loop, twice, from a fresh reset
  reset = 1; @(posedge clk); #1 reset = 0; wrong = 0;
  for (int r = 0; r < 2; r++) begin
    for (int i = 0; i < 10; i++) branch(1'b0);
    branch(1'b1);
  end
  `CHECK("slides' loop run twice: wrong guesses (1 per run)", wrong, 2)
  $finish;
end
~~~
~~~solution
module pred2(input  logic clk, reset, update, taken,
             output logic predict);
  logic [1:0] y, Y;          // 00 strongly NT, 01 weakly NT, 10 weakly T, 11 strongly T
  always_ff @(posedge clk)
    if (reset)       y <= 2'b00;
    else if (update) y <= Y;           // move only when a branch finishes
  always_comb
    case (y)
      2'b00:   if (taken) Y = 2'b01; else Y = 2'b00;
      2'b01:   if (taken) Y = 2'b10; else Y = 2'b00;
      2'b10:   if (taken) Y = 2'b11; else Y = 2'b01;
      2'b11:   if (taken) Y = 2'b11; else Y = 2'b10;
      default: Y = 2'b00;
    endcase
  assign predict = y[1];               // the top bit is the guess
endmodule
~~~
```

## Step 4: Put it together

Here is a different loop, with its test at the bottom. The `bne` jumps backward:

```asm
      addi t0, zero, 5        # i = 5
loop:
      ...                     # loop body (doesn't change t0)
      addi t0, t0, -1         # i = i - 1
      bne  t0, zero, loop     # taken while i != 0
```

```text
 the bne each time it runs:  i after the addi =  4  3  2  1  0
                             taken?              T  T  T  T  N       (4 taken, then not taken)
```

An outer loop runs this whole loop 3 times in a row. Each predictor starts at "not taken" (the 2-bit one at 00).

```quiz
How many wrong guesses does each scheme make for the `bne` over the 3 runs: static (backward means taken), 1-bit, and 2-bit? Type the three numbers in that order, with spaces between them.

= 3 6 5
= 3, 6, 5
hint: Static guesses taken every time, so only the last `bne` of each run is wrong. The 1-bit predictor is wrong at the first and last `bne` of every run, because it starts at not taken.
hint: The 2-bit predictor needs two taken branches to climb from 00 to 10, so run 1 has 3 wrong guesses (two at the start, one at the end). After that it sits at 10 or 11.

> Static: 1 per run, 3. 1-bit: run 1 starts at not taken (wrong at the first T) and is wrong at the final N; every later run starts at N again, so 2 per run, 6. 2-bit: run 1 is wrong at T (00 to 01), at T (01 to 10) and at the final N (11 to 10): 3. Runs 2 and 3 start at 10, guess taken, and are wrong only at the final N: 1 each. Total 5. Here the 2-bit predictor pays to warm up, and the static rule wins: this loop's direction is exactly what the rule assumes.
```

```code
title: Count the wrong guesses
lang: sv
hint: Press Check. The starter never counts, so `mispredicts` stays 0.
hint: At an edge with `update` = 1, a guess was wrong when `predict` differs from `taken`. Count up then. Reset clears the count.
hint: `if (reset) mispredicts <= 8'd0; else if (update && (predict != taken)) mispredicts <= mispredicts + 8'd1;`
Write `bp_tally`: a `pred2` (given) plus an 8-bit counter `mispredicts` of wrong guesses. A guess is judged at each edge where `update` = 1, by comparing the guess before that edge with `taken`.

~~~starter
module pred2(input  logic clk, reset, update, taken,
             output logic predict);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset)       y <= 2'b00;
    else if (update) y <= Y;
  always_comb
    case (y)
      2'b00:   if (taken) Y = 2'b01; else Y = 2'b00;
      2'b01:   if (taken) Y = 2'b10; else Y = 2'b00;
      2'b10:   if (taken) Y = 2'b11; else Y = 2'b01;
      2'b11:   if (taken) Y = 2'b11; else Y = 2'b10;
      default: Y = 2'b00;
    endcase
  assign predict = y[1];
endmodule

module bp_tally(input  logic       clk, reset, update, taken,
                output logic       predict,
                output logic [7:0] mispredicts);
  pred2 p(.clk(clk), .reset(reset), .update(update), .taken(taken), .predict(predict));
  always_ff @(posedge clk)
    if (reset) mispredicts <= 8'd0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, update, taken, predict; logic [7:0] mispredicts;
bp_tally dut(.clk(clk), .reset(reset), .update(update), .taken(taken), .predict(predict), .mispredicts(mispredicts));
task automatic branch(input logic t);
  taken = t; update = 1;
  @(posedge clk); #1 update = 0;
  taken = ~t;                              // two cycles with no branch
  @(posedge clk); #1;
  @(posedge clk); #1;
endtask
initial begin
  reset = 1; update = 0; taken = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: count", mispredicts, 8'd0)
  for (int r = 0; r < 3; r++) begin
    for (int i = 0; i < 4; i++) branch(1'b1);
    branch(1'b0);
    if (r == 0) begin `CHECK("bne loop, run 1: wrong guesses", mispredicts, 8'd3) end
  end
  `CHECK("bne loop, 3 runs: wrong guesses", mispredicts, 8'd5)
  reset = 1; @(posedge clk); #1 reset = 0;
  `CHECK("reset clears the count", mispredicts, 8'd0)
  for (int r = 0; r < 2; r++) begin
    for (int i = 0; i < 10; i++) branch(1'b0);
    branch(1'b1);
  end
  `CHECK("slides' bge loop, 2 runs: wrong guesses", mispredicts, 8'd2)
  $finish;
end
~~~
~~~solution
module pred2(input  logic clk, reset, update, taken,
             output logic predict);
  logic [1:0] y, Y;
  always_ff @(posedge clk)
    if (reset)       y <= 2'b00;
    else if (update) y <= Y;
  always_comb
    case (y)
      2'b00:   if (taken) Y = 2'b01; else Y = 2'b00;
      2'b01:   if (taken) Y = 2'b10; else Y = 2'b00;
      2'b10:   if (taken) Y = 2'b11; else Y = 2'b01;
      2'b11:   if (taken) Y = 2'b11; else Y = 2'b10;
      default: Y = 2'b00;
    endcase
  assign predict = y[1];
endmodule

module bp_tally(input  logic       clk, reset, update, taken,
                output logic       predict,
                output logic [7:0] mispredicts);
  pred2 p(.clk(clk), .reset(reset), .update(update), .taken(taken), .predict(predict));
  always_ff @(posedge clk)
    if (reset)                           mispredicts <= 8'd0;
    else if (update && (predict != taken)) mispredicts <= mispredicts + 8'd1;
endmodule
~~~
```

In a real processor the predictor sits in the Fetch stage, so it can fetch from the branch target right away when it guesses taken. The textbook: "The branch predictor operates in the Fetch stage of the pipeline so that it can determine which instruction to execute on the next cycle." The next lesson, [Pipelined performance, and why not 100 stages](#/m7-haz-6), turns the misprediction rate into a CPI.

## Recap

- Each wrong branch guess costs the 2-cycle penalty, so better guesses keep the CPI near 1.
- Static prediction: backward branches (bit 31 of a B-type word is 1) are guessed taken, forward ones not taken. It never learns.
- A 1-bit predictor repeats the last outcome. On a loop it is wrong at the first and last branch of every run after the first.
- A 2-bit predictor is `sat2`, the 2-bit saturating counter, with an `update` enable; the guess is the top bit. It changes its guess only after two surprises in a row, so on the slides' loop it is wrong only at the last branch.
- Counting mispredictions: at each update, compare the guess before the edge with the real outcome.
