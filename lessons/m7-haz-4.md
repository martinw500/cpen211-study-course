# Control hazards: flushing

```video
VcnwVxD4LAc | DDCA Ch7 - Part 15: Pipelined Processor Control Hazards · Sarah Harris · 4 min
```

By the end of this lesson you can show what happens in the pipeline when a branch is taken, count the cycles it costs, and finish the hazard unit with its two flush signals.

A **control hazard** happens when the processor must fetch the next instruction before it knows which instruction comes next. That happens at every branch. Lecture 21 (Nov 24) ended with only a preview of this ("we'll cover these control hazards on Thursday"), and no later lecture recording covers it, so this lesson follows the slides and the textbook.

The example is the textbook's (Figure 7.59). The registers are picked so the branch is taken:

```text
 0x20       beq s1, s2, L1       s1 (x9) = 3, s2 (x18) = 3: equal, so taken
 0x24       sub s8, t1, s3       must NOT run
 0x28       or  s9, t6, s5       must NOT run
 ...
 0x58  L1:  add s7, s3, s4       runs next
```

## Step 1: The branch is decided in Execute

The pipeline fetches one instruction per cycle, so in cycle 2 it must fetch *something* after the `beq`. It fetches the next address, 0x24. But the `beq` compares s1 and s2 only in Execute, in cycle 3: the ALU computes 3 - 3 = 0, so ZeroE = 1. In the same cycle an adder computes PCTargetE = 0x20 + 0x38 = 0x58. By then two wrong instructions are already inside.

| cycle: | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |  |
|---|---|---|---|---|---|---|---|---|---|
| 0x20 beq s1, s2, L1 | F | D | E | M | W |  |  |  | cycle 3: ZeroE = 1, PCSrcE = 1, PCTargetE = 0x58 |
| 0x24 sub s8, t1, s3 |  | F | D | -- | -- | -- |  |  | flushed out of Decode at the end of cycle 3 |
| 0x28 or  s9, t6, s5 |  |  | F | -- | -- | -- | -- |  | flushed out of Fetch at the end of cycle 3 |
| 0x58 add s7, s3, s4 |  |  |  | F | D | E | M | W | fetched in cycle 4 |

The PC register loads 0x58 at the edge that ends cycle 3. The signal that chooses it is the single-cycle rule from [Running a program: riscvtest](#/m7-ctrl-4), now with E on every name because it is computed in Execute: `PCSrcE = (BranchE & ZeroE) | JumpE`. The textbook: "The PC is not written until cycle 3, by which point the sub and or instructions at addresses 0x24 and 0x28 have already been fetched."

A `jal` changes the PC in Execute too (JumpE = 1), and it is always taken. So it always throws away the two instructions behind it. The textbook says "Jumps take three clock cycles."

```code
title: Choose the next PC in Execute
lang: sv
hint: Press Check. The starter uses ZeroE alone, so an `add` whose result is 0 would jump, and a `jal` wouldn't.
hint: A branch jumps only if it is a branch *and* the ALU result was zero. A jump always jumps.
hint: `assign PCSrcE = (BranchE & ZeroE) | JumpE;`
Write `pcsrc_e`: `PCSrcE` is 1 when the instruction in Execute changes the PC.

~~~starter
module pcsrc_e(input  logic BranchE, JumpE, ZeroE,
               output logic PCSrcE);
  assign PCSrcE = ZeroE;
endmodule
~~~
~~~check
logic BranchE, JumpE, ZeroE, PCSrcE;
pcsrc_e dut(.BranchE(BranchE), .JumpE(JumpE), .ZeroE(ZeroE), .PCSrcE(PCSrcE));
initial begin
  BranchE = 1; JumpE = 0; ZeroE = 1; #1 `CHECK("beq s1,s2,L1 with s1 = s2 = 3 (taken)", PCSrcE, 1'b1)
  BranchE = 1; JumpE = 0; ZeroE = 0; #1 `CHECK("beq s1,s2,L1 with s1 = 3, s2 = 4 (not taken)", PCSrcE, 1'b0)
  BranchE = 0; JumpE = 1; ZeroE = 0; #1 `CHECK("jal ra, func (ZeroE = 0)", PCSrcE, 1'b1)
  BranchE = 0; JumpE = 1; ZeroE = 1; #1 `CHECK("jal ra, func (ZeroE = 1)", PCSrcE, 1'b1)
  BranchE = 0; JumpE = 0; ZeroE = 1; #1 `CHECK("sub t0,s1,s2 with result 0 (not a branch)", PCSrcE, 1'b0)
  BranchE = 0; JumpE = 0; ZeroE = 0; #1 `CHECK("add s7,s3,s4", PCSrcE, 1'b0)
  $finish;
end
~~~
~~~solution
module pcsrc_e(input  logic BranchE, JumpE, ZeroE,
               output logic PCSrcE);
  assign PCSrcE = (BranchE & ZeroE) | JumpE;
endmodule
~~~
```

```quiz
A `jal ra, func` sits at 0x40, and `func` is at 0x100. The instructions at 0x44 and 0x48 are ordinary `addi`s. How many instructions does the pipeline fetch and then throw away because of the `jal`? Type a number.

= 2
hint: The `jal` is fetched in cycle 1. In which cycle does it reach Execute, where PCSrcE becomes 1?
hint: While the `jal` is in Decode and Execute, the pipeline fetches 0x44 and 0x48.

> 2. The `jal` reaches Execute in cycle 3. By then 0x44 (in Decode) and 0x48 (in Fetch) have been fetched. At the edge ending cycle 3 the PC loads 0x100 and those two are thrown away, so the instruction at 0x100 is fetched in cycle 4. Every `jal` costs 2 cycles in this pipeline.
```

## Step 2: Guess "not taken", pay 2 when wrong

Fetching 0x24 and 0x28 is a guess: the processor predicts that the branch is **not taken** and carries on in order. The lecture's preview: "you could think of this as speculative. We're assuming that we're not going to take the branch." The alternative, stalling every branch until Execute, would cost 2 cycles at *every* branch, taken or not.

- Branch not taken: the guess was right. 0x24 and 0x28 are the correct next instructions, and nothing is lost.
- Branch taken: the guess was wrong. The two instructions fetched after the branch are thrown away. The slides call the number of instructions thrown away the **branch misprediction penalty**: here 2.

```text
 n instructions that complete, no hazards:      n + 4 cycles   (5 + n - 1, from Overlapping instructions)
 each lw stall:                                 + 1
 each taken branch or jal:                      + 2
 each branch not taken:                         + 0
```

```quiz
What does a `beq` that is *not* taken cost in this pipeline?

- [ ] 2 cycles, because every branch waits until Execute to find out where to go. :: That would be true if branches stalled. This pipeline doesn't wait: it guesses and keeps fetching.
- [ ] 1 cycle, a bubble while the ALU compares the two registers in Execute. :: The comparison happens while the next two instructions are already moving. No bubble is inserted.
- [x] Nothing: the instructions fetched after it are the ones that should run.
- [ ] 3 cycles, the same as a taken branch, because every branch now takes three cycles. :: Only a taken branch costs 3 cycles in total (1 plus a penalty of 2).

> The pipeline already guessed "not taken" and fetched 0x24 and 0x28. If the branch is not taken, that guess was right, so nothing is flushed and nothing is lost. Only a taken branch costs extra: the 2 instructions fetched after it.
```

```code
title: Count the cycles of a run
lang: c
hint: Press Check. The starter ignores hazards and gives the ideal n + 4.
hint: Add 1 for each lw stall and 2 for each taken branch or jump.
hint: `return n + 4 + lw_stalls + 2 * taken;`
Write `int run_cycles(int n, int lw_stalls, int taken)`: the cycles from the first fetch until the last instruction leaves Writeback, for `n` instructions that complete (flushed instructions don't count), with `lw_stalls` load stalls and `taken` taken branches or jumps.

~~~starter
int run_cycles(int n, int lw_stalls, int taken) {
  return n + 4;
}
~~~
~~~check
CHECK("4 independent instructions", 8, run_cycles(4, 0, 0));
CHECK("Figure 7.59: beq (taken) then add at L1", 8, run_cycles(2, 0, 1));
CHECK("Lecture 21 lw program: 4 instructions, 1 stall", 9, run_cycles(4, 1, 0));
CHECK("3 instructions with a beq not taken", 7, run_cycles(3, 0, 0));
CHECK("10 instructions, 2 stalls, 3 taken", 22, run_cycles(10, 2, 3));
CHECK("1 instruction", 5, run_cycles(1, 0, 0));
~~~
~~~solution
int run_cycles(int n, int lw_stalls, int taken) {
  return n + 4 + lw_stalls + 2 * taken;
}
~~~
```

## Step 3: Flush Decode and Execute

To throw the two wrong instructions away, the hazard unit **flushes** them: it clears the pipeline registers they are about to enter, at the same edge that loads the PC with the target. At the edge ending cycle 3, `sub` would move into Execute and `or` into Decode. So two registers clear:

```text
 FlushD = PCSrcE                 the Fetch/Decode register clears: or never reaches Decode
 FlushE = lwStall | PCSrcE       the Decode/Execute register clears: sub never reaches Execute
```

FlushE already existed for the lw stall ([The lw stall](#/m7-haz-3)); now it has a second reason, so the two are ORed. Clearing gives zeros, which means RegWrite = 0 and MemWrite = 0: the wrong instructions change no register and no memory. The `beq` itself moves on into Memory untouched. That matters for a `jal`, which still has to write ra in Writeback.

```quiz
When a taken branch is in Execute, why does the hazard unit clear the registers in front of Decode and Execute, but not the one in front of Memory?

- [ ] Clearing Execute alone is enough, as in the lw stall, and Decode is cleared only to save power. :: With only FlushE, the `or` at 0x28 would enter Decode and run to the end.
- [x] Decode and Execute are about to get the two wrong instructions; Memory is about to get the branch.
- [ ] Memory is cleared as well, because the branch has finished its work once PCSrcE is known. :: Clearing it would wipe the branch. For a `jal` that would lose the write to ra.
- [ ] Fetch and Decode are held instead of cleared, so the wrong instructions wait until the target arrives. :: Holding keeps the wrong instructions in the pipeline. They must be removed, not delayed.

> At the edge ending cycle 3, `sub` is moving into Execute and `or` into Decode: those are the wrong ones, so those two registers load zeros. The branch is moving into Memory and must keep going (a `jal` still writes ra in Writeback). Fetch needs no clear: the PC simply loads the target.
```

As in the last lesson, the code tracks the address in each stage, with 0 for a bubble. The check plays the hazard unit: while the `beq` at 0x20 is in Execute (cycle 3) it sets PCSrcE = 1, PCTargetE = 0x58, FlushD = 1 and FlushE = 1. Later it also runs a lw stall, to make sure that still works. In `flopenrc` terms from [Pipeline registers](#/m7-pipe-2), the Decode register has en = !StallD and clear = FlushD: the clear counts only when the register is enabled. StallD and FlushD are never 1 together, because a `lw` and a branch can't both be in Execute.

```code
title: Flush after a taken branch
lang: sv
hint: Press Check. The starter is `stallpipe` with the new inputs unused, so the PC never jumps and the wrong instructions keep going.
hint: The PC loads `PCTargetE` when `PCSrcE` is 1. The Decode register is written only when `!StallD` (its enable), and then it loads 0 if `FlushD` is 1 and PCF otherwise, the same order as `flopenrc`.
hint: `if (PCSrcE) PCF <= PCTargetE; else if (!StallF) PCF <= PCF + 8'd4;` and `if (!StallD) if (FlushD) PCD <= 8'h00; else PCD <= PCF;`
Finish `flushpipe`: `stallpipe` from the last lesson plus a branch. After reset, Fetch is at 0x20.

~~~starter
module flushpipe(input  logic       clk, reset, StallF, StallD, FlushD, FlushE, PCSrcE,
                 input  logic [7:0] PCTargetE,
                 output logic [7:0] PCF, PCD, PCE, PCM);
  always_ff @(posedge clk)
    if (reset) begin
      PCF <= 8'h20; PCD <= 8'h00; PCE <= 8'h00; PCM <= 8'h00;
    end else begin
      if (!StallF) PCF <= PCF + 8'd4;
      if (!StallD) PCD <= PCF;
      if (FlushE)  PCE <= 8'h00;
      else         PCE <= PCD;
      PCM <= PCE;
    end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, StallF, StallD, FlushD, FlushE, PCSrcE; logic [7:0] PCTargetE, PCF, PCD, PCE, PCM;
flushpipe dut(.clk(clk), .reset(reset), .StallF(StallF), .StallD(StallD), .FlushD(FlushD), .FlushE(FlushE),
              .PCSrcE(PCSrcE), .PCTargetE(PCTargetE), .PCF(PCF), .PCD(PCD), .PCE(PCE), .PCM(PCM));
initial begin
  reset = 1; StallF = 0; StallD = 0; FlushD = 0; FlushE = 0; PCSrcE = 0; PCTargetE = 8'h00;
  @(posedge clk); #1 reset = 0;
  `CHECK("cycle 1: beq (0x20) in F", PCF, 8'h20)
  @(posedge clk); #1
  @(posedge clk); #1
  `CHECK("cycle 3: beq in E", PCE, 8'h20)
  `CHECK("cycle 3: sub (0x24) in D", PCD, 8'h24)
  `CHECK("cycle 3: or (0x28) in F", PCF, 8'h28)
  PCSrcE = 1; PCTargetE = 8'h58; FlushD = 1; FlushE = 1;     // taken
  @(posedge clk); #1 PCSrcE = 0; PCTargetE = 8'h00; FlushD = 0; FlushE = 0;
  `CHECK("cycle 4: add at L1 (0x58) in F", PCF, 8'h58)
  `CHECK("cycle 4: or flushed, bubble in D", PCD, 8'h00)
  `CHECK("cycle 4: sub flushed, bubble in E", PCE, 8'h00)
  `CHECK("cycle 4: beq moved on to M", PCM, 8'h20)
  @(posedge clk); #1
  `CHECK("cycle 5: add in D", PCD, 8'h58)
  `CHECK("cycle 5: 0x5C in F", PCF, 8'h5C)
  @(posedge clk); #1
  `CHECK("cycle 6: add in E", PCE, 8'h58)
  StallF = 1; StallD = 1; FlushE = 1;                        // a lw stall: lw at 0x58 in E
  @(posedge clk); #1 StallF = 0; StallD = 0; FlushE = 0;
  `CHECK("lw stall: 0x60 held in F", PCF, 8'h60)
  `CHECK("lw stall: 0x5C held in D", PCD, 8'h5C)
  `CHECK("lw stall: bubble in E", PCE, 8'h00)
  `CHECK("lw stall: 0x58 moved on to M", PCM, 8'h58)
  $finish;
end
~~~
~~~solution
module flushpipe(input  logic       clk, reset, StallF, StallD, FlushD, FlushE, PCSrcE,
                 input  logic [7:0] PCTargetE,
                 output logic [7:0] PCF, PCD, PCE, PCM);
  always_ff @(posedge clk)
    if (reset) begin
      PCF <= 8'h20; PCD <= 8'h00; PCE <= 8'h00; PCM <= 8'h00;
    end else begin
      if (PCSrcE)       PCF <= PCTargetE;    // taken: fetch the target next
      else if (!StallF) PCF <= PCF + 8'd4;
      if (!StallD)                           // enable first, as in flopenrc
        if (FlushD)     PCD <= 8'h00;        // throw away the instruction in Fetch
        else            PCD <= PCF;
      if (FlushE)       PCE <= 8'h00;        // throw away the instruction in Decode
      else              PCE <= PCD;
      PCM <= PCE;
    end
endmodule
~~~
```

## Step 4: Put it together

That completes the **hazard unit**, slide 37's summary in one place: forwarding from [Forwarding](#/m7-haz-2), the lw stall from [The lw stall](#/m7-haz-3) and the two flushes from this lesson. It is pure combinational logic: no clock, no state. It looks at register numbers and a few control bits in Decode, Execute, Memory and Writeback, and drives the forwarding muxes and the enables and clears of the pipeline registers.

```text
 ForwardAE, ForwardBE   fwdsel for Rs1E and for Rs2E         (M first, RegWrite, never x0)
 lwStall                ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE0
 StallF = StallD        lwStall
 FlushD                 PCSrcE
 FlushE                 lwStall | PCSrcE
```

Here is a taken branch followed by a lw-use pair. Only the four instructions that complete are listed; the two flushed ones behind the `beq` are left out:

```text
 0x10       beq  t0, t0, L      always taken (t0 equals itself), L = 0x40
 0x40  L:   lw   s1, 0(a0)
 0x44       add  s2, s1, s1     reads s1 right after the lw
 0x48       sub  s3, s2, s1
```

```quiz
In which cycle does the `sub` reach Writeback, if the `beq` is fetched in cycle 1? Type a number.

= 11
hint: The `lw` is fetched in cycle 4 (the beq decides in cycle 3). Then the `add` stalls one cycle.
hint: `run_cycles(4, 1, 1)`: 4 instructions complete, 1 lw stall, 1 taken branch.

> beq F1 D2 E3 M4 W5. The target `lw` is fetched in cycle 4: F4 D5 E6 M7 W8. The `add` is stalled in Decode: F5 D6 D7 E8 M9 W10, with s1 forwarded from Writeback. The `sub` waits in Fetch: F6 F7 D8 E9 M10 W11. Check: 4 + 4 + 1 + 2 = 11. A penalty of 1 instead of 2 gives 10; forgetting the stall gives 10 too.
```

```code
title: The complete hazard unit
lang: sv
hint: Press Check. The starter forwards nothing and never stalls or flushes.
hint: Two `fwdsel` instances give ForwardAE (from Rs1E) and ForwardBE (from Rs2E). lwStall uses Rs1D, Rs2D, RdE and bit 0 of ResultSrcE. Then StallF, StallD, FlushD and FlushE follow the table above.
hint: `assign lwStall = ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE[0]; assign StallF = lwStall; assign StallD = lwStall; assign FlushD = PCSrcE; assign FlushE = lwStall | PCSrcE;`
Write `hazctl`, the whole hazard unit. Your `fwdsel` is given.

~~~starter
module fwdsel(input  logic [4:0] RsE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW,
              output logic [1:0] Forward);
  always_comb
    if      ((RsE == RdM) & RegWriteM & (RsE != 0)) Forward = 2'b10;
    else if ((RsE == RdW) & RegWriteW & (RsE != 0)) Forward = 2'b01;
    else                                            Forward = 2'b00;
endmodule

module hazctl(input  logic [4:0] Rs1D, Rs2D, Rs1E, Rs2E, RdE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW, PCSrcE,
              input  logic [1:0] ResultSrcE,
              output logic [1:0] ForwardAE, ForwardBE,
              output logic       StallF, StallD, FlushD, FlushE);
  assign ForwardAE = 2'b00;
  assign ForwardBE = 2'b00;
  assign StallF = 1'b0;
  assign StallD = 1'b0;
  assign FlushD = 1'b0;
  assign FlushE = 1'b0;
endmodule
~~~
~~~check
logic [4:0] Rs1D, Rs2D, Rs1E, Rs2E, RdE, RdM, RdW; logic RegWriteM, RegWriteW, PCSrcE; logic [1:0] ResultSrcE;
logic [1:0] ForwardAE, ForwardBE; logic StallF, StallD, FlushD, FlushE;
hazctl dut(.Rs1D(Rs1D), .Rs2D(Rs2D), .Rs1E(Rs1E), .Rs2E(Rs2E), .RdE(RdE), .RdM(RdM), .RdW(RdW),
           .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .PCSrcE(PCSrcE), .ResultSrcE(ResultSrcE),
           .ForwardAE(ForwardAE), .ForwardBE(ForwardBE), .StallF(StallF), .StallD(StallD), .FlushD(FlushD), .FlushE(FlushE));
initial begin
  Rs1D = 0; Rs2D = 0; RdE = 0; ResultSrcE = 2'b00; PCSrcE = 0;
  Rs1E = 24; Rs2E = 19; RdM = 24; RegWriteM = 1; RdW = 0; RegWriteW = 0;
  #1 `CHECK("sub s2,s8,s3 in E, add s8 in M: ForwardAE", ForwardAE, 2'b10)
     `CHECK("sub s2,s8,s3 in E, add s8 in M: ForwardBE", ForwardBE, 2'b00)
  Rs1E = 31; Rs2E = 24; RdM = 18; RdW = 24; RegWriteW = 1;
  #1 `CHECK("or s9,t6,s8 in E, add s8 in W: ForwardAE", ForwardAE, 2'b00)
     `CHECK("or s9,t6,s8 in E, add s8 in W: ForwardBE", ForwardBE, 2'b01)
  Rs1E = 5; Rs2E = 19; RdM = 5; RdW = 5;
  #1 `CHECK("sub t1,t0,s3: t0 written in M and W, M wins", ForwardAE, 2'b10)
  Rs1E = 0; Rs2E = 19; RdM = 0; RdW = 0;
  #1 `CHECK("sub s2,zero,s3 after add zero,...: x0 not forwarded", ForwardAE, 2'b00)
  Rs1E = 5; RdM = 5; RegWriteM = 0; RdW = 9;
  #1 `CHECK("sw in M (RegWrite 0): no forward", ForwardAE, 2'b00)
  RegWriteM = 1;
  Rs1D = 23; Rs2D = 28; RdE = 23; ResultSrcE = 2'b01;
  #1 `CHECK("and s8,s7,t3 in D, lw s7 in E: StallF", StallF, 1'b1)
     `CHECK("and s8,s7,t3 in D, lw s7 in E: StallD", StallD, 1'b1)
     `CHECK("and s8,s7,t3 in D, lw s7 in E: FlushE", FlushE, 1'b1)
     `CHECK("and s8,s7,t3 in D, lw s7 in E: FlushD", FlushD, 1'b0)
  ResultSrcE = 2'b00;
  #1 `CHECK("and s8,s7,t3 in D, add s7 in E: no stall", StallD, 1'b0)
     `CHECK("and s8,s7,t3 in D, add s7 in E: no flush", FlushE, 1'b0)
  Rs1D = 9; Rs2D = 18; RdE = 0; PCSrcE = 1;
  #1 `CHECK("beq taken in E: FlushD", FlushD, 1'b1)
     `CHECK("beq taken in E: FlushE", FlushE, 1'b1)
     `CHECK("beq taken in E: no StallF", StallF, 1'b0)
     `CHECK("beq taken in E: no StallD", StallD, 1'b0)
  PCSrcE = 0;
  #1 `CHECK("beq not taken in E: FlushD", FlushD, 1'b0)
     `CHECK("beq not taken in E: FlushE", FlushE, 1'b0)
  Rs1D = 28; Rs2D = 23; RdE = 23; ResultSrcE = 2'b01;
  #1 `CHECK("add s8,t3,s7 in D (s7 is rs2), lw s7 in E: StallD", StallD, 1'b1)
  Rs1D = 1; Rs2D = 0; RdE = 1; ResultSrcE = 2'b10; PCSrcE = 1;
  #1 `CHECK("reader of ra in D, jal ra in E (ResultSrc 10, not a load): StallD", StallD, 1'b0)
  PCSrcE = 0; Rs1E = 7; Rs2E = 0; RdM = 9; RegWriteM = 1; RdW = 7; RegWriteW = 0;
  #1 `CHECK("beq in W (bits 11:7 = 7, RegWrite 0): no forward", ForwardAE, 2'b00)
  $finish;
end
~~~
~~~solution
module fwdsel(input  logic [4:0] RsE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW,
              output logic [1:0] Forward);
  always_comb
    if      ((RsE == RdM) & RegWriteM & (RsE != 0)) Forward = 2'b10;
    else if ((RsE == RdW) & RegWriteW & (RsE != 0)) Forward = 2'b01;
    else                                            Forward = 2'b00;
endmodule

module hazctl(input  logic [4:0] Rs1D, Rs2D, Rs1E, Rs2E, RdE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW, PCSrcE,
              input  logic [1:0] ResultSrcE,
              output logic [1:0] ForwardAE, ForwardBE,
              output logic       StallF, StallD, FlushD, FlushE);
  logic lwStall;
  fwdsel fa(.RsE(Rs1E), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .Forward(ForwardAE));
  fwdsel fb(.RsE(Rs2E), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .Forward(ForwardBE));
  assign lwStall = ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE[0];
  assign StallF  = lwStall;
  assign StallD  = lwStall;
  assign FlushD  = PCSrcE;
  assign FlushE  = lwStall | PCSrcE;
endmodule
~~~
```

Every taken branch still costs 2 cycles. [Branch prediction](#/m7-haz-5) makes better guesses, so fewer branches are wrong.

## Recap

- A branch is decided in Execute (ZeroE, PCTargetE, `PCSrcE = (BranchE & ZeroE) | JumpE`), two cycles after it is fetched. By then two more instructions are in the pipeline.
- The pipeline guesses "not taken" and keeps fetching. A branch that isn't taken costs nothing. A taken branch, and every `jal`, costs 2 cycles: the branch misprediction penalty.
- A taken branch flushes the two wrong instructions: `FlushD = PCSrcE` clears the register in front of Decode, and `FlushE = lwStall | PCSrcE` clears the one in front of Execute. The branch itself moves on.
- Cycles for a run: n + 4, plus 1 per lw stall, plus 2 per taken branch or jump.
- The hazard unit is all combinational: two forwarding selects, the lw stall, and the two flushes.
