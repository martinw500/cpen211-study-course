# Review: the pipeline and beyond

By the end of this lesson you can draw the pipeline diagram of a short program with forwards, a `lw` stall and a taken branch, read the hazard unit's outputs off it, say when the pipeline beats the single-cycle processor, and name what real processors add on top.

## Step 1: Draw one program

Five stages: Fetch, Decode, Execute, Memory, Writeback ([The five stages](#/m7-pipe-1)). A forward fixes most data hazards for free, a `lw` that is read by the very next instruction costs one stall, and a taken `beq` (resolved in Execute) throws away the two instructions fetched behind it ([Forwarding](#/m7-haz-2), [The lw stall](#/m7-haz-3), [Control hazards: flushing](#/m7-haz-4)). Here is a program, with the branch taken because `s2` equals `s1`:

```asm
      addi s0, zero, 8     # s0 = 8
      lw   s1, 0(s0)       # s1 = memory[8]
      add  s2, s1, zero    # s2 = s1: reads the lw's result at once
      sw   s2, 4(s0)       # memory[12] = s2
      beq  s2, s1, skip    # equal, so taken
      addi s3, zero, 1     # skipped (fetched, then flushed)
skip: or   s4, s2, s0      # s4 = s2 | s0
```

```text
 cycle:              1  2  3  4  5  6  7  8  9 10 11 12 13
 addi s0, zero, 8    F  D  E  M  W
 lw   s1, 0(s0)         F  D  E  M  W
 add  s2, s1, zero         F  D  D  E  M  W
 sw   s2, 4(s0)               F  F  D  E  M  W
 beq  s2, s1, skip               F  D  E  M  W
 addi s3, zero, 1                   F  D  x             flushed in D at cycle 8
 (next word)                           F  x             flushed in F at cycle 8
 or   s4, s2, s0                          F  D  E  M  W
```

Read it column by column. In cycle 4 the `add` is in Decode while the `lw` is in Execute, so the `lw`'s data does not exist yet: stall. In cycle 8 the `beq` is in Execute and decides, so the two instructions behind it are wrong-path and are cleared. The `or` is fetched in cycle 9, the first cycle after the decision.

```quiz
How many clock cycles does the pipelined processor need for this program, from the first Fetch to the last Writeback? Type a number.

= 13
hint: Six instructions run (the `addi s3` is flushed, it never completes), so the ideal count is 6 + 4.
hint: Add 1 for the lw stall and 2 for the taken branch.

> 6 instructions + 4 to fill the pipeline = 10, plus 1 stall and 2 flushed fetch slots for the taken branch = 13. The last instruction, the `or`, is in Writeback in cycle 13. The CPI of this short run is 13 / 6 = 2.17, far from the ideal 1, because 4 of the cycles are the pipeline filling and 3 are hazards.
```

## Step 2: What the hazard unit says, cycle by cycle

The hazard unit `hazctl` reads the register numbers and flags of the instructions in each stage and outputs the forwards, the stalls and the flushes ([Control hazards: flushing](#/m7-haz-4)). `fwdsel` gives `10` to take the value in Memory, `01` to take the one in Writeback, and `00` for the register file, and never forwards `x0`.

```text
 cycle 4: add in D, lw (RdE = s1) in E, ResultSrcE = 01     -> StallF = StallD = 1, FlushE = 1
 cycle 6: add in E (rs1 = s1), lw in W (RdW = s1)           -> ForwardAE = 01
 cycle 8: beq in E, PCSrcE = 1                              -> FlushD = 1, FlushE = 1
```

```quiz
In cycle 6 the `add s2, s1, zero` is in Execute. Its first source `s1` is being written back by the `lw` in Writeback. Type `ForwardAE` and then `ForwardBE` as four binary digits with nothing between them.

= 0100
hint: ForwardAE is for rs1 (`s1`) and ForwardBE is for rs2 (`zero`).
hint: The `lw` is in Writeback, so rs1 takes the Writeback value. rs2 is `x0`, which is never forwarded.

> ForwardAE = 01 because `s1` matches `RdW` and the `lw` has `RegWrite`. ForwardBE = 00: `zero` is register 0, and `fwdsel` never forwards it, whatever is in Memory or Writeback.
```

One way to see whether the signals do their job is to count the instructions that *really* finish. A bubble is an instruction slot with no instruction in it. Track one `valid` bit per stage: Decode's bit is set when a fetched instruction enters, and cleared if `FlushD` throws it away. Execute's bit is cleared by `FlushE`. A stalled Decode keeps its bit. The count of valid bits seen in Writeback is the number of instructions that finished.

```code
title: Counting the instructions that finish
lang: sv
hint: Press Check. The starter never clears a bit, so bubbles and flushed instructions reach Writeback and are counted.
hint: validD takes 0 on FlushD and holds on StallD, otherwise 1. validE takes 0 on FlushE, otherwise validD. M and W just copy.
hint: `if (!StallD) validD <= !FlushD;` and `validE <= FlushE ? 1'b0 : validD;`
Write `retire_ctr`. All the valid bits start at 0 after `reset`. A fetched instruction always counts as valid. `retired` goes up by 1 on each edge where `validW` is 1.

~~~starter
module retire_ctr(input  logic       clk, reset, StallD, FlushD, FlushE,
                  output logic [3:0] retired);
  logic validD, validE, validM, validW;
  always_ff @(posedge clk)
    if (reset) begin
      validD <= 0; validE <= 0; validM <= 0; validW <= 0; retired <= 0;
    end else begin
      validD <= 1;
      validE <= validD;
      validM <= validE;
      validW <= validM;
      if (validW) retired <= retired + 1;
    end
endmodule
~~~
~~~check
logic clk = 0, reset = 1, StallD = 0, FlushD = 0, FlushE = 0;
logic [3:0] retired;
always #5 clk = ~clk;
retire_ctr dut(.clk(clk), .reset(reset), .StallD(StallD), .FlushD(FlushD), .FlushE(FlushE), .retired(retired));
task automatic cycle(input sd, fd, fe);
  begin StallD = sd; FlushD = fd; FlushE = fe; @(posedge clk); #1; end
endtask
initial begin
  @(posedge clk); #1;
  reset = 0;
  `CHECK("after reset: nothing finished", retired, 4'd0)
  cycle(0, 0, 0); cycle(0, 0, 0); cycle(0, 0, 0);
  `CHECK("after cycle 3: still filling", retired, 4'd0)
  cycle(1, 0, 1);
  `CHECK("cycle 4 (stall, bubble): still 0", retired, 4'd0)
  cycle(0, 0, 0);
  `CHECK("after cycle 5: the addi is out", retired, 4'd1)
  cycle(0, 0, 0);
  `CHECK("after cycle 6: the lw is out", retired, 4'd2)
  cycle(0, 0, 0);
  `CHECK("after cycle 7: the bubble is in W, not counted", retired, 4'd2)
  cycle(0, 1, 1);
  `CHECK("after cycle 8: the add", retired, 4'd3)
  cycle(0, 0, 0);
  `CHECK("after cycle 9: the sw", retired, 4'd4)
  cycle(0, 0, 0);
  `CHECK("after cycle 10: the beq", retired, 4'd5)
  cycle(0, 0, 0);
  `CHECK("after cycle 11: the flushed ones are bubbles", retired, 4'd5)
  cycle(0, 0, 0);
  `CHECK("after cycle 12: the second flushed one is a bubble too", retired, 4'd5)
  cycle(0, 0, 0);
  `CHECK("after cycle 13: the or finishes, 6 in all", retired, 4'd6)
  $finish;
end
~~~
~~~solution
module retire_ctr(input  logic       clk, reset, StallD, FlushD, FlushE,
                  output logic [3:0] retired);
  logic validD, validE, validM, validW;
  always_ff @(posedge clk)
    if (reset) begin
      validD <= 0; validE <= 0; validM <= 0; validW <= 0; retired <= 0;
    end else begin
      if (!StallD) validD <= !FlushD;
      validE <= FlushE ? 1'b0 : validD;
      validM <= validE;
      validW <= validM;
      if (validW) retired <= retired + 1;
    end
endmodule
~~~
```

The line `validD <= !FlushD` sets the bit to 1 when there is no flush, which is the "a fetched instruction always counts" rule. The only way a bubble enters is a flush or a stall's `FlushE`.

## Step 3: What real processors add

The pipeline we built finishes at most one instruction per cycle, and it spends a stage's worth of hardware on each stage. Real processors push further, and every step is an answer to a problem you just met.

- **Superscalar:** several copies of the datapath fetch, decode and run 2 to 4 instructions in each cycle, so CPI can drop below 1. The forwards and stalls you drew now compare *every pair* of instructions in the group.
- **Out-of-order:** instead of stalling behind a `lw` that is waiting, the processor looks ahead for later instructions whose inputs are ready and runs them first, then puts the results back in program order.
- **Multithreading:** while one thread waits (a stall, a slow memory), the processor runs another thread's instruction in the idle slot.
- **Multicore:** several whole processors on one chip, each running its own program.
- **Micro-ops:** a complicated instruction is cut into simple internal steps (micro-operations) before the pipeline sees it. DDCA Exercise 7.5's `lwpostinc rd, imm(rs)` would become two steps, a `lw` and an `addi`, so the single write port and simple stages stay as they are ([Course practice: single-cycle control](#/m7-ctrl-practice)).

```quiz
A processor fetches and executes two instructions every cycle. Why does it not run every program twice as fast?

- [ ] Each pipeline stage must now be half as fast, because two instructions have to share one register file. :: The two copies can each have their own ports, and stage speed is set by the logic delays. Sharing is not what limits speed here.
- [ ] A second instruction can only start when the first has finished Writeback, so the second copy is idle half the time. :: That is the single-cycle or multicycle behaviour. In a superscalar the pair moves through the stages together.
- [x] The second instruction often needs the first one's result, or sits behind a branch, so it must wait.
- [ ] The clock must be halved to feed two instructions per cycle, which cancels the gain in CPI. :: Fetching two words needs a wider memory port, not a slower clock. The clock period is still set by the slowest stage.

> More hardware does not remove dependences. Pairs of neighbouring instructions are often dependent (a `lw` and its user, an `add` that feeds the next `sub`), and a branch can make the second fetch wrong. Out-of-order execution hunts for independent instructions to fill those slots, which is why real superscalar processors add it.
```

## Step 4: Put it together: when does the pipeline pay off?

Compare the three machines on one program, using the numbers from [Pipelined performance, and why not 100 stages](#/m7-haz-6): single-cycle CPI 1 at 750 ps, multicycle 375 ps per cycle, pipelined 350 ps per cycle plus 4 cycles to fill and one more cycle per stall and two per taken branch. For the 6-instruction program above that is 4500 ps, 9000 ps (24 cycles: 4+5+4+4+3+4) and 4550 ps. The single-cycle processor wins by 50 ps on this little program!

```code
title: The fastest of the three machines
lang: c
hint: Press Check. The starter always says the pipeline (3).
hint: Compute three times in ps: single is `n * 750`, multicycle is `mc_cycles * 375`, pipelined is `(n + 4 + stalls + 2 * taken) * 350`. Return the number of the smallest.
hint: `long long s = n * 750LL, m = mc_cycles * 375LL, p = (n + 4 + stalls + 2 * taken) * 350LL; if (s <= m && s <= p) return 1; if (m <= p) return 2; return 3;`
Write `int fastest(int n, int mc_cycles, int stalls, int taken)`: 1 if the single-cycle processor is fastest, 2 for multicycle, 3 for pipelined. (Ties go to the lower number. The checks avoid ties.)

~~~starter
int fastest(int n, int mc_cycles, int stalls, int taken) {
  return 3;
}
~~~
~~~check
CHECK("the 6-instruction program: 4500 / 9000 / 4550", 1, fastest(6, 24, 1, 1));
CHECK("one instruction: filling costs 4 cycles", 1, fastest(1, 4, 0, 0));
CHECK("1000 instructions, 150 stalls, 60 taken branches", 3, fastest(1000, 4120, 150, 60));
CHECK("20 instructions, 2 stalls, 3 taken branches", 3, fastest(20, 80, 2, 3));
CHECK("3 straight ALU instructions: 2250 vs 2450", 1, fastest(3, 12, 0, 0));
CHECK("4 straight ALU instructions: 3000 vs 2800", 3, fastest(4, 16, 0, 0));
CHECK("a made-up multicycle run of 14 cycles for 10 instructions: 5250 vs 4900", 3, fastest(10, 14, 0, 0));
CHECK("a made-up multicycle run of 13 cycles for 10 instructions: 4875 vs 4900", 2, fastest(10, 13, 0, 0));
~~~
~~~solution
int fastest(int n, int mc_cycles, int stalls, int taken) {
  long long s = n * 750LL;
  long long m = mc_cycles * 375LL;
  long long p = (n + 4 + stalls + 2 * taken) * 350LL;
  if (s <= m && s <= p) {
    return 1;
  }
  if (m <= p) {
    return 2;
  }
  return 3;
}
~~~
```

The short program lost because 4 fill cycles are a big part of 6 instructions. For a long program the fill is a tiny part and only the CPI and the period count. So there is a program length after which the pipeline wins, and it depends on the CPI. Take a program of `n` instructions with pipelined CPI `cpi_x100` / 100 (123 means 1.23) and pay the 4 fill cycles once. The pipeline is faster when `(n * cpi_x100 + 400) * 350 < n * 100 * 750` (both sides are times in ps × 100).

```code
title: How long until the pipeline pays off?
lang: c
hint: Press Check. The starter says it never pays off.
hint: Move everything with n to one side: `n * (75000 - 350 * cpi_x100) > 140000`. If the bracket is 0 or less, no n works (return -1). Otherwise n must be *strictly* more than 140000 / bracket.
hint: `long long d = 75000 - 350LL * cpi_x100; if (d <= 0) return -1; return 140000 / d + 1;` (integer division rounds down, so `+ 1` gives the smallest n that is strictly more.)
Write `long long breakeven_n(int cpi_x100)`: the smallest number of instructions for which the pipelined processor takes strictly less time than the single-cycle processor, or -1 if it never does.

~~~starter
long long breakeven_n(int cpi_x100) {
  return -1;
}
~~~
~~~check
CHECK("CPI 1.23: 5 instructions", 5, breakeven_n(123));
CHECK("CPI 1.50: 7", 7, breakeven_n(150));
CHECK("CPI 2.00: exactly 28 ties, so 29", 29, breakeven_n(200));
CHECK("CPI 2.10: 94", 94, breakeven_n(210));
CHECK("CPI 2.14: 1401", 1401, breakeven_n(214));
CHECK("CPI 2.15: never wins", -1, breakeven_n(215));
CHECK("an ideal CPI of 1.00: 4", 4, breakeven_n(100));
~~~
~~~solution
long long breakeven_n(int cpi_x100) {
  long long d = 75000 - 350LL * cpi_x100;
  if (d <= 0) {
    return -1;
  }
  return 140000 / d + 1;
}
~~~
```

## Recap

- A pipeline diagram has one row per instruction. A forward costs nothing, a `lw` followed at once by a reader costs 1 cycle, a taken branch costs 2, and the first instruction needs 4 cycles to reach Writeback: cycles = n + 4 + stalls + 2 × taken branches.
- The hazard unit's outputs can be read off the diagram: stall and `FlushE` while the reader waits in Decode, a forward from Memory (`10`) or Writeback (`01`), `FlushD` and `FlushE` when the branch resolves. `x0` is never forwarded.
- Flushed fetches and stall bubbles are slots with no instruction. A valid bit per stage tells them apart from real instructions at Writeback.
- Superscalar, out-of-order, multithreading and multicore add hardware, but dependences and branches still limit them. Micro-ops split a complex instruction into simple steps.
- The pipeline pays off only for programs long enough to hide the fill cycles. At CPI 1.23 that is about 5 instructions, and above CPI 2.14 it never does, with a 350 ps against 750 ps clock.
