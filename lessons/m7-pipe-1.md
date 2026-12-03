# Overlapping instructions

```video
1U4v_2J0Qwk | Introduction to CPU Pipelining · Merlin Wellington · 10 min
```

By the end of this lesson you can draw a pipeline diagram for a run of instructions, say which stage each instruction is in on any cycle, and tell **latency** (how long one instruction takes) from **throughput** (how many finish per second).

**Pipelining** means starting the next instruction before the previous one has finished, so that several instructions are in the processor at once. Lecture 21 (Nov 24) pictures a long garden hose: you push water in at one end, and it comes out of the other end at the same rate, with a lot of water inside in between. This lesson covers the idea and the timing. The next two lessons build the circuit.

## Step 1: One state at a time wastes hardware

In the multicycle processor ([The control FSM](#/m7-multi-4)) exactly one state is active in each cycle. While an instruction is in its data-memory state, the instruction-fetch hardware sits idle, and so does the ALU. Nothing else is running, because the next instruction starts only when this one is done. That is why the average instruction costs about 4 cycles ([Multicycle performance](#/m7-multi-6)).

The lecture asks: what if two states (two instructions) were active at a time? Two things must hold:

- Two active steps must not use the same hardware. (The multicycle design shared one memory and one ALU, so it can't do this. The pipelined design goes back to separate instruction and data memories.)
- Every instruction must take the same steps, so a later instruction can never catch up with an earlier one.

Here is a small model of that, before any real datapath. It is a 5-bit shift register `busy` (a register whose bits move one place at each edge, as in [Counters and shift registers with a load](#/m4-seq-1)). Bit 0 is the first step, bit 4 the last, and each 1 stands for one instruction. Each edge moves every bit up one place and puts a new bit in at the bottom. That new bit is `start`: 1 means "begin a new instruction now".

Because every 1 moves exactly one place per edge, no 1 can ever pass another. That is the "every instruction takes the same steps" rule. And if a new 1 enters at every edge, all five steps end up busy at once.

```text
 busy = [bit4 bit3 bit2 bit1 bit0]

 cycle   one start (start = 1 only before edge 1)   start = 1 before every edge
   1     00000  nothing running yet                  00000
   2     00001  one instruction, in step 1           00001
   3     00010  the same instruction, in step 2      00011  two instructions, steps 1 and 2
   4     00100                                       00111
   5     01000                                       01111
   6     10000  the same instruction, in step 5      11111  all five steps busy at once
   7     00000  it has left                          11111  still all five
```

```code
title: Which steps are busy?
lang: sv
hint: Press Check. The starter keeps `busy` as it is, so nothing ever becomes busy.
hint: At each rising edge every bit moves up one place and `start` enters at bit 0. The reset comes first.
hint: `if (reset) busy <= 5'b0; else busy <= {busy[3:0], start};`
Write `stagebits`: a 5-bit register `busy` that is cleared by `reset` and otherwise, at each rising edge, becomes `busy` shifted up one place with `start` entering at bit 0.

~~~starter
module stagebits(input logic clk, reset, start, output logic [4:0] busy);
  always_ff @(posedge clk)
    if (reset) busy <= 5'b0;
    else       busy <= busy;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, start; logic [4:0] busy;
stagebits dut(.clk(clk), .reset(reset), .start(start), .busy(busy));
initial begin
  reset = 1; start = 1;
  @(posedge clk); #1 `CHECK("after reset: nothing busy", busy, 5'b00000)
  reset = 0;
  @(posedge clk); #1 start = 0; `CHECK("one start: step 1 busy", busy, 5'b00001)
  @(posedge clk); #1 `CHECK("one start: step 2 busy", busy, 5'b00010)
  @(posedge clk); #1 `CHECK("one start: step 3 busy", busy, 5'b00100)
  @(posedge clk); #1 `CHECK("one start: step 4 busy", busy, 5'b01000)
  @(posedge clk); #1 `CHECK("one start: step 5 busy", busy, 5'b10000)
  @(posedge clk); #1 `CHECK("one start: instruction has left", busy, 5'b00000)
  start = 1;
  @(posedge clk); #1 `CHECK("start every cycle: 1 step busy", busy, 5'b00001)
  @(posedge clk); #1 `CHECK("start every cycle: 2 steps busy", busy, 5'b00011)
  @(posedge clk); #1 `CHECK("start every cycle: 3 steps busy", busy, 5'b00111)
  @(posedge clk); #1 `CHECK("start every cycle: 4 steps busy", busy, 5'b01111)
  @(posedge clk); #1 `CHECK("start every cycle: all 5 busy", busy, 5'b11111)
  @(posedge clk); #1 `CHECK("start every cycle: still all 5 busy", busy, 5'b11111)
  start = 0;
  @(posedge clk); #1 `CHECK("starts stop: the front step empties first", busy, 5'b11110)
  reset = 1;
  @(posedge clk); #1 `CHECK("reset empties every step", busy, 5'b00000)
  $finish;
end
~~~
~~~solution
module stagebits(input logic clk, reset, start, output logic [4:0] busy);
  always_ff @(posedge clk)
    if (reset) busy <= 5'b0;
    else       busy <= {busy[3:0], start};
endmodule
~~~
```

```quiz
An `add` has nothing to do in the data-memory step. Why does the pipeline still make it pass through that step, instead of skipping ahead?

- [x] It would reach the last step a cycle early, beside the instruction ahead of it, and both would then need the one write port.
- [ ] The ALU result is not ready until the memory step is reached, so the `add` has to wait there for it, and the result isn't known sooner. :: The ALU result is ready at the end of the ALU step. The `add` only carries it along.
- [ ] A step that is skipped would make the clock period longer for every single instruction that is in the pipeline at the time. :: The period is set by the slowest step. Skipping a step doesn't change how long any step takes.
- [ ] A step with nobody in it loses the values that are stored in its registers, so it must always be kept busy by something. :: Registers hold their values for as long as they are not loaded. An empty step does nothing, and nothing is lost.

> Equal-length paths keep instructions in order. If `lw` is in the memory step and an `add` behind it skipped that step, both would arrive at the write-back step in the same cycle, and the register file can write only one value per edge. Giving every instruction all five steps means exactly one instruction is in each step, and exactly one reaches the end per cycle. This is the "all paths equal length" part of the lecture's answer.
```

## Step 2: The five stages

The classic pipeline has five **stages**. A stage is one step of the instruction's path, with its own hardware. They are the single-cycle datapath from [lw through the datapath](#/m7-dp-2), cut into five pieces:

```text
 stage          letter   what it does                            hardware
 Fetch            F      read the instruction at the PC          PC, instruction memory
 Decode           D      work out the control, read rs1 and rs2  control unit, register file (read)
 Execute          E      ALU: add, subtract, address, compare    ALU
 Memory           M      load or store                           data memory
 Writeback        W      write the result into rd                register file (write)
```

Every instruction goes through all five. An `add` does its sum in E, does nothing in M, and is written in W. The lecture: the result "was available earlier... But we just carried the value forward." A `sw` writes its memory in M and does nothing in W.

Each stage has its own hardware, so two instructions never fight over it. The instruction memory is used only in F, the ALU only in E, the data memory only in M. The register file is read in D and written in W, through different ports. Between each pair of stages sits a **pipeline register**: a bank of flip-flops that hands one stage's results to the next stage at the rising edge. The next lesson builds them.

To track where an instruction is, count its **age**: the number of cycles since it was fetched. Age 0 means F, age 1 means D, age 2 means E, age 3 means M, age 4 means W.

```code
title: From age to stage
lang: sv
hint: Press Check. The starter says every instruction is in F.
hint: A decoder: age 0 turns on bit 0 (F), age 1 bit 1 (D), age 2 bit 2 (E), age 3 bit 3 (M), age 4 bit 4 (W). Anything older has left the pipeline, so no bit is on.
hint: `case (age) 3'd0: stage = 5'b00001; ...` and `default: stage = 5'b00000;`
Write `stage_dec`: `stage` is one-hot, bit 0 = F, bit 1 = D, bit 2 = E, bit 3 = M, bit 4 = W. The input `age` is how many cycles ago the instruction was fetched. For ages 5 to 7 the instruction is finished, so `stage` is all zeros.

~~~starter
module stage_dec(input logic [2:0] age, output logic [4:0] stage);
  assign stage = 5'b00001;
endmodule
~~~
~~~check
logic [2:0] age; logic [4:0] stage;
stage_dec dut(.age(age), .stage(stage));
initial begin
  age = 3'd0; #1 `CHECK("age 0: Fetch", stage, 5'b00001)
  age = 3'd1; #1 `CHECK("age 1: Decode", stage, 5'b00010)
  age = 3'd2; #1 `CHECK("age 2: Execute", stage, 5'b00100)
  age = 3'd3; #1 `CHECK("age 3: Memory", stage, 5'b01000)
  age = 3'd4; #1 `CHECK("age 4: Writeback", stage, 5'b10000)
  age = 3'd5; #1 `CHECK("age 5: finished", stage, 5'b00000)
  age = 3'd7; #1 `CHECK("age 7: finished", stage, 5'b00000)
  $finish;
end
~~~
~~~solution
module stage_dec(input logic [2:0] age, output logic [4:0] stage);
  always_comb
    case (age)
      3'd0:    stage = 5'b00001;
      3'd1:    stage = 5'b00010;
      3'd2:    stage = 5'b00100;
      3'd3:    stage = 5'b01000;
      3'd4:    stage = 5'b10000;
      default: stage = 5'b00000;
    endcase
endmodule
~~~
```

```quiz
`lw` is in the Memory stage, reading the data memory. The instruction right behind it is in Execute, using the ALU, and a third is in Fetch, reading the instruction memory. Why don't the three fight over hardware?

- [ ] The clock gives each instruction a different phase, so that they take turns on the same shared parts of the machine. :: All stages work in the same clock period. Nothing takes turns inside it.
- [ ] The control unit holds the later instructions back until `lw` has left the Memory stage, then lets them go. :: Holding back is a stall. It happens only when an instruction needs a result that isn't ready, and the next unit covers that.
- [ ] They share the memory, but only in the half of the cycle in which that memory is idle, and use it in turns. :: A memory read has no idle half. Fetch and Memory need to read at the same time, so they use two memories.
- [x] Each stage has its own hardware: two memories, an ALU only in E, a register file read in D and written in W.

> The multicycle processor saved hardware by sharing one memory and one ALU across cycles. The pipeline has instructions in different stages in the same cycle, so each stage needs its own parts. That is the cost of overlapping: more hardware in exchange for more instructions finishing per second.
```

## Step 3: Latency and throughput

Two numbers describe how fast a processor runs instructions:

- **Latency**: the time one instruction takes from the start of its first step to the end of its last. (You met the word once, for the synchronizer's two-edge delay in [Metastability and synchronizers](#/m3-time-4).)
- **Throughput**: how many instructions finish per unit time.

Use the delays from [The single-cycle critical path](#/m7-ctrl-6) (DDCA Table 7.7): instruction memory 200 ps, register-file read 100 ps, ALU 120 ps, data memory 200 ps, register-file setup (the write) 60 ps.

This comparison is the textbook's Figure 7.47, and it is simplified: it leaves out the muxes and the registers' own delays. That is why the single-cycle time here is 680 ps and not the 750 ps you found in that lesson. The 750 also counted the PC's clock-to-Q (40 ps) and the result mux (30 ps): 750 − 40 − 30 = 680. (Lecture 21 rounds it to "about 700 picoseconds".) A real pipeline pays those delays too, so its true clock period is longer than 200 ps; a later lesson works it out.

```text
 single-cycle: one instruction runs all five parts, one after another
   latency  = 200 + 100 + 120 + 200 + 60 = 680 ps
   throughput = 1 instruction per 680 ps

 pipelined: one clock period for every stage, so it must fit the slowest: 200 ps
   latency  = 5 stages x 200 ps = 1000 ps    (longer than 680!)
   throughput = 1 instruction per 200 ps once the pipeline is full

 instruction 2 finishes at:   single-cycle 2 x 680 = 1360 ps
                              pipelined    (2 + 4) x 200 = 1200 ps
```

The `+ 4` is the time to fill the pipeline: instruction 1 needs 5 periods, and each later instruction finishes one period after the one before. So instruction k finishes at (k + 4) periods. Each single instruction got *slower* (1000 ps against 680), but a whole program gets faster, because instructions finish more often.

```code
title: When does instruction k finish?
lang: c
hint: Press Check. The starter returns the single-cycle time for both machines.
hint: The pipeline's period is the slowest stage. Instruction k finishes after k + 4 periods. The single-cycle machine needs k times the sum of all five delays.
hint: `return (k + 4) * tc;` and `return k * (f + d + e + m + w);`
Write three functions for stage delays `f, d, e, m, w` in ps: `tc_pipe` (the pipeline's period, the slowest stage), `finish_pipe_ps(k, tc)` (when the k-th instruction finishes in a pipeline with period `tc`) and `finish_single_ps(k, f, d, e, m, w)` (when it finishes on the single-cycle processor).

~~~starter
long long tc_pipe(long long f, long long d, long long e, long long m, long long w) {
  return f + d + e + m + w;
}
long long finish_pipe_ps(long long k, long long tc) {
  return k * tc;
}
long long finish_single_ps(long long k, long long f, long long d, long long e, long long m, long long w) {
  return k * (f + d + e + m + w);
}
~~~
~~~check
CHECK("tc_pipe(200,100,120,200,60): the slowest stage", 200, tc_pipe(200, 100, 120, 200, 60));
CHECK("tc_pipe(100,100,100,100,100): balanced", 100, tc_pipe(100, 100, 100, 100, 100));
CHECK("tc_pipe(50,300,80,40,60): the slowest is not the first", 300, tc_pipe(50, 300, 80, 40, 60));
CHECK("pipelined instruction 1 (latency 5 x 200)", 1000, finish_pipe_ps(1, 200));
CHECK("pipelined instruction 3", 1400, finish_pipe_ps(3, 200));
CHECK("pipelined instruction 10", 2800, finish_pipe_ps(10, 200));
CHECK("single-cycle instruction 1", 680, finish_single_ps(1, 200, 100, 120, 200, 60));
CHECK("single-cycle instruction 3", 2040, finish_single_ps(3, 200, 100, 120, 200, 60));
CHECK("single-cycle instruction 10", 6800, finish_single_ps(10, 200, 100, 120, 200, 60));
~~~
~~~solution
long long tc_pipe(long long f, long long d, long long e, long long m, long long w) {
  long long t = f;
  if (d > t) t = d;
  if (e > t) t = e;
  if (m > t) t = m;
  if (w > t) t = w;
  return t;
}
long long finish_pipe_ps(long long k, long long tc) {
  return (k + 4) * tc;
}
long long finish_single_ps(long long k, long long f, long long d, long long e, long long m, long long w) {
  return k * (f + d + e + m + w);
}
~~~
```

```quiz
For a long program the pipeline's speedup over the single-cycle processor is 680 / 200 = 3.4, not 5. Why not 5, with five stages?

- [ ] Filling the pipeline costs 4 cycles before the first instruction finishes, and that cost counts every time. :: That is a fixed cost. Over millions of instructions it disappears, and the ratio still stays near 3.4.
- [x] The stages are unequal, so all of them get the slowest one's 200 ps. Five equal stages would be 136 ps.
- [ ] Some instructions depend on earlier ones, so the pipeline has to wait for those results to be ready. :: That does cost speed in a real pipeline, but this calculation assumes none. The 3.4 comes only from the delays.
- [ ] The pipeline registers add some delay to every stage, which slows the clock down a little bit. :: They do in a real design, but Figure 7.47 ignores them. The 3.4 comes without them.

> The single-cycle time is the sum of the five delays: 680 ps. The pipeline period is the maximum: 200 ps. The sum is 5 times the average stage (136 ps), so the speedup is 5 only when the maximum equals the average, meaning all stages are equal. The two memories at 200 ps hold the whole pipeline back.
```

## Step 4: The pipeline diagram

A **pipeline diagram** has one row per instruction and one column per clock cycle. Each cell holds the stage that instruction is in during that cycle. This program of three instructions has no dependencies between them:

```text
 cycle:             1  2  3  4  5  6  7
 lw  x5, 0(x10)     F  D  E  M  W
 add x6, x11, x12      F  D  E  M  W
 sub x7, x13, x14         F  D  E  M  W
```

Read across a row to follow one instruction. Instruction 2 (`add`) is fetched in cycle 2 and executes in cycle 4. Read down a column to see what the whole pipeline is doing. In cycle 3, `lw` is executing, `add` is decoding and `sub` is being fetched. In cycle 5, `lw` is in W, `add` is in M and `sub` is in E. Once the pipeline is full, one instruction finishes every cycle.

Instruction k is fetched in cycle k and is in stage number `c - k` (0 for F up to 4 for W) in cycle c. Outside 0 to 4 it is not in the pipeline.

```code
title: Which stage is instruction k in?
lang: c
hint: Press Check. The starter always answers F (0).
hint: Instruction k is fetched in cycle k, so its stage number in cycle c is c - k. If that is below 0 it hasn't started. If it is above 4 it has finished. Return -1 for both.
hint: `int s = c - k; if (s < 0 || s > 4) return -1; return s;`
Write `stage_of(k, c)`: for instruction number k (numbered from 1, fetched in cycle k), return the stage it is in during cycle c: 0 for F, 1 for D, 2 for E, 3 for M, 4 for W, or -1 if it is not in the pipeline in that cycle.

~~~starter
int stage_of(int k, int c) {
  return 0;
}
~~~
~~~check
CHECK("instruction 1, cycle 1: F", 0, stage_of(1, 1));
CHECK("instruction 1, cycle 5: W", 4, stage_of(1, 5));
CHECK("instruction 1, cycle 6: done", -1, stage_of(1, 6));
CHECK("instruction 3, cycle 1: not fetched yet", -1, stage_of(3, 1));
CHECK("instruction 3, cycle 5: E", 2, stage_of(3, 5));
CHECK("instruction 4, cycle 7: M", 3, stage_of(4, 7));
CHECK("instruction 6, cycle 6: F", 0, stage_of(6, 6));
CHECK("instruction 2, cycle 6: W", 4, stage_of(2, 6));
~~~
~~~solution
int stage_of(int k, int c) {
  int s = c - k;
  if (s < 0 || s > 4) return -1;
  return s;
}
~~~
```

```quiz
Use the rule above: instruction k is fetched in cycle k and is in W in cycle k + 4. Instruction 2 is in the Writeback stage in some cycle. Which instruction number is being fetched in that same cycle? Type a number.

= 6
hint: Instruction 2 is in W in cycle 2 + 4.
hint: Cycle 6. The instruction fetched in cycle c is instruction number c.

> Instruction 2 is in W in cycle 6, and the instruction fetched in cycle 6 is instruction 6. The oldest instruction in the pipeline is always 4 ahead of the newest.
```

## Step 5: Put it together

How many cycles does a program of n instructions take on an ideal pipeline, one with no instruction waiting for another? The first instruction needs 5 cycles. After that, one instruction finishes per cycle, so the other n - 1 instructions add n - 1 cycles. The total is stages + n - 1. Then the speedup over the single-cycle processor is the single-cycle time divided by the pipelined time.

```text
 n = 1000:  cycles = 5 + 1000 - 1 = 1004
            pipelined time    = 1004 x 200 ps = 200,800 ps
            single-cycle time = 1000 x 680 ps = 680,000 ps
            speedup = 680000 / 200800 = 3.386...   (close to 3.4 for a long program)
 n = 1:     pipelined 1000 ps, single-cycle 680 ps: speedup 0.68 (the pipeline is slower for one instruction)
```

```code
title: Ideal pipeline: cycles and speedup
lang: c
hint: Press Check. The starter ignores the cycles needed to fill the pipeline and the ratio.
hint: `pipe_cycles` is `stages + n - 1`. The speedup times 100 is `n * single_ps * 100 / (pipe_cycles(n, 5) * tc_ps)`.
hint: `return stages + n - 1;` and `return n * single_ps * 100 / (pipe_cycles(n, 5) * tc_ps);`
Write `pipe_cycles(n, stages)` for n >= 1, and `speedup_x100(n, single_ps, tc_ps)`: the speedup of a 5-stage pipeline with period `tc_ps` over a single-cycle processor that takes `single_ps` per instruction, times 100 and rounded down (so 3.38 is returned as 338).

~~~starter
long long pipe_cycles(long long n, long long stages) {
  return n * stages;
}
long long speedup_x100(long long n, long long single_ps, long long tc_ps) {
  return 100;
}
~~~
~~~check
CHECK("1 instruction, 5 stages: 5 cycles", 5, pipe_cycles(1, 5));
CHECK("6 instructions, 5 stages: 10 cycles", 10, pipe_cycles(6, 5));
CHECK("1000 instructions, 5 stages: 1004 cycles", 1004, pipe_cycles(1000, 5));
CHECK("10 instructions, 3 stages: 12 cycles", 12, pipe_cycles(10, 3));
CHECK("speedup n = 1000: 3.38", 338, speedup_x100(1000, 680, 200));
CHECK("speedup n = 1: 0.68", 68, speedup_x100(1, 680, 200));
CHECK("speedup n = 5: 1.88", 188, speedup_x100(5, 680, 200));
CHECK("speedup with balanced stages (136 ps), n = 1000000: about 5", 499, speedup_x100(1000000, 680, 136));
~~~
~~~solution
long long pipe_cycles(long long n, long long stages) {
  return stages + n - 1;
}
long long speedup_x100(long long n, long long single_ps, long long tc_ps) {
  return n * single_ps * 100 / (pipe_cycles(n, 5) * tc_ps);
}
~~~
```

```quiz
From DDCA Question 7.1: "Explain the advantages of pipelined microprocessors." Which of these belong in a good answer? Select all that apply. (A **hazard unit** is a circuit that spots instructions that depend on each other; Unit 5 builds it.)

- [x] Each stage has less logic than the whole instruction, so the clock period can be shorter.
- [ ] Each single instruction finishes sooner, because each of its stages is short. :: Latency gets worse here: 1000 ps against 680 ps. The gain is in how many finish per second.
- [x] Temporal parallelism: with the pipe full, one instruction finishes every cycle.
- [ ] The program needs fewer instructions, since each stage does part of the work. :: The instruction count belongs to the program and the architecture. A microarchitecture doesn't change it.
- [x] It costs extra hardware (pipeline registers, a hazard unit), and a good answer says so.
- [ ] The processor needs less hardware, because the stages share the ALU and the memory. :: That is the multicycle design. Pipelining gives every stage its own hardware.

> Model answer (from the textbook's solution): pipelining gives a faster cycle time (each stage is a small part of the instruction) and temporal parallelism (every stage is busy every cycle). Under ideal conditions an N-stage pipeline is N times faster than a non-pipelined processor. The price is more hardware (the pipeline registers and the hazard unit). Pipelining doesn't shorten a single instruction, and unequal stages keep the real speedup below N, as the 3.4 shows.
```

The next lesson, [Pipeline registers](#/m7-pipe-2), builds the registers that sit between the stages.

## Recap

- Pipelining overlaps instructions: five stages (F, D, E, M, W), each with its own hardware, all busy every cycle. Every instruction passes through all five so that none catches up with another.
- Latency is the time for one instruction; throughput is instructions finished per second. Pipelining makes latency worse (1000 ps against 680 ps) and throughput better (one per 200 ps against one per 680 ps).
- The clock period is the slowest stage, so unequal stages cost speed: 680 / 200 = 3.4, not 5.
- In a pipeline diagram, rows are instructions and columns are cycles. Instruction k is in stage `c - k` in cycle c, and n instructions take `stages + n - 1` cycles when nothing waits.
