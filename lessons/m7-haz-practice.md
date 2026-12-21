# Course practice: hazards

Questions from the textbook and Lecture 21, plus new ones, on everything in this unit: data hazards, forwarding, the lw stall, flushing after a taken branch, branch prediction and pipelined performance. Draw every diagram on paper first, one row per instruction and one column per cycle, and mark each stall (a repeated D or F) and each flush.

The hazard unit, for reference:

```text
 ForwardAE   10 if Rs1E == RdM & RegWriteM & Rs1E != 0      (from Memory, checked first)
             01 if Rs1E == RdW & RegWriteW & Rs1E != 0      (from Writeback)
             00 otherwise                                   (register file)      ForwardBE: the same with Rs2E
 lwStall     ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE0
 StallF = StallD = lwStall      FlushD = PCSrcE      FlushE = lwStall | PCSrcE
```

## From the course material

### DDCA Exercises 7.28 and 7.30: cycle 5

From DDCA Exercise 7.28: "The pipelined RISC-V processor is running the following code snippet. Which registers are being written and which are being read on the fifth cycle? Recall that the pipelined RISC-V processor has a Hazard Unit. You may assume a memory system that returns the result within one cycle."

```asm
addi s1, zero, 11     # s1 = 11
lw   s2, 25(s0)       # s2 = memory[s0+25]
add  s3, s3, s4       # s3 = s3 + s4
or   s4, s1, s2       # s4 = s1 | s2
lw   s5, 16(s2)       # s5 = memory[s2+16]
```

Exercises 7.28 and 7.30 have no official solution, so the answers here are this course's own, checked with a script that models the pipeline. Count only registers an instruction really uses (a `lw` reads only rs1).

```quiz
From DDCA Exercise 7.28. Type the register written in cycle 5, then the registers read in cycle 5 (rs1 first), with spaces between them.

= s1 s1 s2
= s1, s1, s2
hint: First check for stalls: does any instruction read the result of a `lw` right before it? The `add` comes right after `lw s2` but reads s3 and s4.
hint: No stalls, so in cycle 5: `addi` in W, `lw s2` in M, `add` in E, `or` in D, `lw s5` in F.

> No instruction reads a loaded register right after its `lw`, so there are no stalls. In cycle 5, `addi s1` is in Writeback: s1 is written (first half). `or s4, s1, s2` is in Decode: it reads s1 and s2 (second half). s1 arrives through the half-cycle trick. s2 is read stale, but the `lw s2` is in Memory, so in cycle 6 the `or` gets s2 forwarded from Writeback (ForwardBE = 01).
```

From DDCA Exercise 7.30: "Repeat Exercise 7.28 for the following RISC-V code snippet."

```asm
addi s1, zero, 11     # s1 = 11
lw   s2, 25(s1)       # s2 = memory[36]
lw   s5, 16(s2)       # s5 = memory[s2+16]
add  s3, s2, s5       # s3 = s2 + s5
or   s4, s3, t4       # s4 = s3 | t4
and  s2, s3, s4       # s2 = s3 & s4
```

```quiz
From DDCA Exercise 7.30. Type the register written in cycle 5, then the register read in cycle 5, with a space between them.

= s1 s2
= s1, s2
hint: In cycle 4, `lw s5, 16(s2)` is in Decode and `lw s2` is in Execute. Is that a lw-use pair?
hint: Yes, so cycle 5 holds: bubble in E, `lw s2` in M, `addi` in W, and `lw s5` still in D.

> In cycle 4, `lw s5, 16(s2)` in Decode reads s2, which the `lw s2` in Execute loads: lwStall = 1. So in cycle 5 `lw s5` is still in Decode and reads s2 again (now with the right value coming, forwarded from Writeback in cycle 6), Execute holds a bubble, and `addi s1` in Writeback writes s1. Written: s1. Read: s2.
```

### DDCA Exercise 7.34: cycles and CPI

From DDCA Exercise 7.34: "How many cycles are required for the pipelined RISC-V processor to issue all of the instructions for the program in Exercise 7.30? What is the CPI of the processor on this program?" (No official solution: the answer below is this course's own, checked with a script.)

| cycle: | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |  |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| addi s1, zero, 11 | F | D | E | M | W |  |  |  |  |  |  |  |  |
| lw   s2, 25(s1) |  | F | D | E | M | W |  |  |  |  |  |  | s1 from M (10) |
| lw   s5, 16(s2) |  |  | F | D | D | E | M | W |  |  |  |  | stall; s2 from W (01) |
| add  s3, s2, s5 |  |  |  | F | F | D | D | E | M | W |  |  | stall; s5 from W (01) |
| or   s4, s3, t4 |  |  |  |  |  | F | F | D | E | M | W |  | s3 from M (10) |
| and  s2, s3, s4 |  |  |  |  |  |  |  | F | D | E | M | W | s3 from W (01), s4 from M (10) |

```quiz
From DDCA Exercise 7.34. How many cycles does it take to issue all six instructions, and what is the CPI? Type the cycles, then the CPI to two decimals, with a space between them.

= 8 1.33
= 8, 1.33
hint: One cycle per instruction, plus one per lw-use pair. There are two pairs.
hint: 6 + 2 = 8 cycles. CPI = 8 / 6.

> Two lw-use pairs (`lw s2` then `lw s5` reading s2; `lw s5` then `add` reading s5), so 6 + 2 = 8 cycles and CPI = 8 / 6 = 1.33. The `add` also reads s2 two instructions after `lw s2`: no stall there, because a load at distance 2 forwards from Writeback.
```

### DDCA Exercise 7.33: forwarding and stalls for Exercise 7.31

From DDCA Exercise 7.32: "Using a diagram similar to Figure 7.57, show the forwarding and stalls needed to execute the instructions from Exercise 7.30 on the pipelined RISC-V processor." Exercise 7.33: "Repeat Exercise 7.32 for the instructions from Exercise 7.31." The program of Exercise 7.31 is in [The lw stall](#/m7-haz-3):

```asm
addi s1, zero, 52      # s1 = 52
addi s0, s1, -4        # s0 = s1 - 4 = 48
lw   s3, 16(s0)        # s3 = memory[64]
sw   s3, 20(s0)        # memory[68] = s3
xor  s2, s0, s3        # s2 = s0 ^ s3
or   s2, s2, s3        # s2 = s2 | s3
```

```quiz
From DDCA Exercise 7.33. The `sw` stalls once and reaches Execute in cycle 7. What are its ForwardAE (base s0) and ForwardBE (data s3) in that cycle? Type both codes, A first.

= 00 01
= 00, 01
hint: In cycle 7, which instructions are in Memory and in Writeback? Remember the bubble.
hint: Memory holds the bubble and Writeback holds `lw s3`. `addi s0` wrote s0 in cycle 6.

> In cycle 7 Memory holds the bubble from the stall and Writeback holds `lw s3`. s3 comes from Writeback: ForwardBE = 01. s0 was written by `addi s0` in its Writeback, cycle 6, and the `sw` read it again in Decode in cycle 6, after the write: ForwardAE = 00. The textbook's solution diagram shows the same: one stall, then s3 forwarded from the `lw`'s Writeback stage.
```

### DDCA Question 7.3: ways to resolve hazards

From DDCA Question 7.3: "Describe what a hazard is in a microprocessor and explain ways in which it can be resolved. What are the pros and cons of each way?"

```quiz
From DDCA Question 7.3. Which pairing of a fix and its trade-off is right? Then compare your own full answer with the model answer.

- [ ] nops or reordering by the compiler: no extra hardware and no lost cycles at all. :: nops are lost cycles, and a useful instruction to move isn't always there.
- [ ] Stall in hardware on every hazard: the fastest choice, since a stall never wastes a cycle. :: A stall wastes a cycle each time, even where forwarding could have avoided it.
- [x] Forward, and stall or flush only when needed: fastest, but the most extra hardware.
- [ ] Forwarding alone: it removes every data hazard, a `lw` read by the next instruction included. :: The value from a `lw` exists only at the end of Memory, so that case still needs one stall.

> Model answer (from the textbook's solution): a hazard is when an instruction depends on the result of one that hasn't finished. A data hazard is a read of a register not yet written back; a control hazard is a fetch before the next instruction is decided. (1) The programmer or compiler inserts nops or reorders: no extra hardware, cost or power, but harder programming and lower performance. (2) The hardware stalls (or flushes for branches and jumps): little extra hardware, but cycles are lost where forwarding would do. (3) The hardware forwards from Memory or Writeback and stalls or flushes only when it can't: the best performance, but the most hardware (the hazard unit and the forwarding muxes).
```

### Lecture 21: reducing the wait

From Lecture 21 (Nov 24), with the `add s8` / `sub` / `or` / `and` program on the screen: "Tell me one simple thing I can do to help reduce the amount of waiting time." The class found several answers.

```quiz
From Lecture 21 (Nov 24). Which of these reduce the cycles lost to the s8 hazards without changing any result? Select all that apply.

- [x] Write the register file in the first half of the cycle and read it in the second.
- [x] Move independent instructions between `add` and its readers, if any exist.
- [ ] Insert two nops after the `add`, so that `sub` reads s8 in cycle 5. :: That fixes the result, but the nops *are* the waiting: two cycles are still lost.
- [x] Forward the sum from the Memory or Writeback stage to the ALU inputs.
- [ ] Raise the clock frequency, so each cycle of waiting is shorter. :: The number of lost cycles stays the same. And past its timing limit the circuit fails.

> The lecture's answers, in order: the half-cycle register file (which saves `and`), reordering ("That's what the compiler can do. Absolutely. But when no such instruction exists, this has to happen."), and then forwarding ("the actual value we want is just sitting there on some wires"). Inserting nops or stalling also gives the right result, but it is what we wanted to avoid. A student also suggested fewer stages; the instructor: "A lot of these problems go away. But then my clock frequency doesn't get much faster."
```

### Slide 39 with new rates

Based on Lecture 21 slides (slide 39, with the assumptions changed): the same SPECINT2000 mix (25% loads, 10% stores, 13% branches, 52% R-type), but now 30% of loads are used by the next instruction and 25% of branches are mispredicted.

```quiz
Based on Lecture 21 slides. What is the average CPI? Type a decimal number.

= 1.14
hint: CPI of a load: 0.7 × 1 + 0.3 × 2. CPI of a branch: 0.75 × 1 + 0.25 × 3.
hint: 0.25 × 1.3 + 0.10 × 1 + 0.13 × 1.5 + 0.52 × 1.

> Loads 1.3, branches 1.5. Average = 0.325 + 0.10 + 0.195 + 0.52 = 1.14, down from 1.23. With Tc = 350 ps, 100 billion instructions would take 39.9 s instead of 43.05 s.
```

## New practice

```quiz
For each pair, which fix does the pipeline with a hazard unit use? Type one letter per pair, in order: F (forward, no lost cycle), S (stall one cycle, then forward), X (flush two instructions), N (nothing needed).

~~~asm
# pair 1:  add  t0, t1, t2     then   sub  t3, t0, t4
# pair 2:  lw   t0, 0(a0)      then   add  t3, t0, t4
# pair 3:  beq  t1, t1, done   (always taken)
# pair 4:  lw   t0, 0(a0)      then   addi t5, t6, 1    then   add t3, t0, t4
# pair 5:  add  t0, t1, t2     then   three unrelated instructions   then   sub t3, t0, t4
~~~

= FSXFN
= F S X F N
hint: An ALU result forwards from Memory or Writeback. A load's result is late by one cycle for the very next instruction only.
hint: In pair 4 the reader is two after the `lw`, so it forwards from Writeback. In pair 5 the reader is four after the `add`: the register file already has the value.

> 1: F, forward from Memory (ForwardAE = 10). 2: S, one stall, then forward from Writeback. 3: X, a taken branch flushes the two instructions fetched after it. 4: F, the reader is at distance 2 from the `lw`, so the value is forwarded from Writeback with no stall. 5: N, at distance 4 the `add` has already written t0 into the register file.
```

```quiz
A designer's hazard unit raises StallF and StallD for a lw-use pair but forgets FlushE. In Lecture 21's program (`lw s7, 40(s5)` then `and s8, s7, t3`), what happens?

- [ ] Nothing goes wrong, because holding Fetch and Decode is enough to keep the `and` from running early. :: The Decode/Execute register still loads at the edge, so a copy of `and` enters Execute anyway.
- [ ] The `lw` runs twice, because it stays in the Execute stage for one more cycle. :: That is what happens if the register in front of Execute is *held*. Here it isn't held; it loads.
- [ ] The pipeline freezes, because lwStall stays 1 for as long as the `and` waits in Decode. :: In cycle 4 Execute holds the `and` copy, which is not a load, so lwStall drops to 0.
- [x] A copy of `and` enters Execute a cycle early with the wrong s7, while the real `and` waits.

> Without FlushE, the register in front of Execute loads what Decode holds, which is the `and`. So in cycle 4 one copy of `and` runs with the wrong s7 (the forward from Memory gives the address 0x2028, not the data), and in cycle 5 the held `and` runs again correctly. The wrong copy still writes s8 in its Writeback; for a `sw` it would store a wrong value. Clearing E turns that copy into a harmless bubble.
```

The next two code blocks are new circuits that build on the hazard unit.

```code
title: Forwarding for the store data
lang: sv
hint: Press Check. The starter forwards from Writeback before Memory and doesn't check RegWrite or x0.
hint: Same rules as `fwdsel`, for `Rs2E`: Memory first with RegWriteM and `Rs2E != 0`, then Writeback, then the register file. Then a 3-input mux picks WriteDataE.
hint: `if ((Rs2E == RdM) & RegWriteM & (Rs2E != 0)) ForwardBE = 2'b10; else if ((Rs2E == RdW) & RegWriteW & (Rs2E != 0)) ForwardBE = 2'b01; else ForwardBE = 2'b00;` and then a `case (ForwardBE)` for WriteDataE.
Write `fwdB`: the B side only. It gives `ForwardBE` and the forwarded value `WriteDataE`, which is the data a `sw` stores (and the ALU's B input for R-type).

~~~starter
module fwdB(input  logic [4:0]  Rs2E, RdM, RdW,
            input  logic        RegWriteM, RegWriteW,
            input  logic [31:0] RD2E, ALUResultM, ResultW,
            output logic [1:0]  ForwardBE,
            output logic [31:0] WriteDataE);
  always_comb begin
    if      (Rs2E == RdW) ForwardBE = 2'b01;
    else if (Rs2E == RdM) ForwardBE = 2'b10;
    else                  ForwardBE = 2'b00;
    case (ForwardBE)
      2'b01:   WriteDataE = ResultW;
      2'b10:   WriteDataE = ALUResultM;
      default: WriteDataE = RD2E;
    endcase
  end
endmodule
~~~
~~~check
logic [4:0] Rs2E, RdM, RdW; logic RegWriteM, RegWriteW; logic [31:0] RD2E, ALUResultM, ResultW, WriteDataE; logic [1:0] ForwardBE;
fwdB dut(.Rs2E(Rs2E), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW),
         .RD2E(RD2E), .ALUResultM(ALUResultM), .ResultW(ResultW), .ForwardBE(ForwardBE), .WriteDataE(WriteDataE));
initial begin
  // Ex 7.31, cycle 7: sw s3,20(s0) in E, bubble in M, lw s3 in W (loaded 77)
  Rs2E = 19; RdM = 0; RegWriteM = 0; RdW = 19; RegWriteW = 1; RD2E = 5; ALUResultM = 0; ResultW = 77;
  #1 `CHECK("Ex 7.31 cycle 7: sw's s3 from lw in W: ForwardBE", ForwardBE, 2'b01)
     `CHECK("Ex 7.31 cycle 7: sw stores 77", WriteDataE, 32'd77)
  // add t2,t0,t1 in M (= 9), then sw t2,0(a0) in E
  Rs2E = 7; RdM = 7; RegWriteM = 1; RdW = 7; RegWriteW = 1; RD2E = 1; ALUResultM = 9; ResultW = 4;
  #1 `CHECK("sw t2 right after add t2 (and an older t2 write in W): M wins", WriteDataE, 32'd9)
  // sw in M with bits 11:7 = 7 (RegWrite 0), add t2 in W
  RegWriteM = 0; ALUResultM = 32'h2000; ResultW = 4;
  #1 `CHECK("sw in M (RegWrite 0), add t2 in W: from W", WriteDataE, 32'd4)
  // sw zero,0(a0) after add zero,...
  Rs2E = 0; RdM = 0; RegWriteM = 1; RdW = 0; RD2E = 0; ALUResultM = 12; ResultW = 12;
  #1 `CHECK("sw zero after a write to x0: stores 0", WriteDataE, 32'd0)
     `CHECK("sw zero after a write to x0: ForwardBE", ForwardBE, 2'b00)
  // nothing matches
  Rs2E = 21; RdM = 9; RdW = 8; RD2E = 32'h1234;
  #1 `CHECK("no match: register file value", WriteDataE, 32'h1234)
  // beq in W with bits 11:7 = 7 (RegWrite 0), sw t2 in E
  Rs2E = 7; RdM = 9; RegWriteM = 1; RdW = 7; RegWriteW = 0; RD2E = 3; ALUResultM = 5; ResultW = 99;
  #1 `CHECK("beq in W (RegWrite 0): t2 from the register file", WriteDataE, 32'd3)
  $finish;
end
~~~
~~~solution
module fwdB(input  logic [4:0]  Rs2E, RdM, RdW,
            input  logic        RegWriteM, RegWriteW,
            input  logic [31:0] RD2E, ALUResultM, ResultW,
            output logic [1:0]  ForwardBE,
            output logic [31:0] WriteDataE);
  always_comb begin
    if      ((Rs2E == RdM) & RegWriteM & (Rs2E != 0)) ForwardBE = 2'b10;
    else if ((Rs2E == RdW) & RegWriteW & (Rs2E != 0)) ForwardBE = 2'b01;
    else                                              ForwardBE = 2'b00;
    case (ForwardBE)
      2'b01:   WriteDataE = ResultW;
      2'b10:   WriteDataE = ALUResultM;
      default: WriteDataE = RD2E;
    endcase
  end
endmodule
~~~
```

The textbook points out that the slides' lwStall "could cause the processor to stall unnecessarily when the destination of the load is x0 or when a false dependency exists—that is, when the instruction in the Decode stage is a J- or I-type instruction that randomly causes a false match between bits in their immediate fields and RdE." For example, `addi t0, t1, 8` has 8 = 01000 in bits 24:20, the place of rs2, so after `lw s0, 0(a0)` (RdE = 8) the slide's logic stalls for nothing.

```code
title: A lw stall without false alarms
lang: sv
hint: Press Check. The starter is the slides' logic, which stalls for `addi t0, t1, 8` after `lw s0` and for a load into x0.
hint: Compare Rs2D only when the Decode instruction really has an rs2 (`UsesRs2D`), and never stall for RdE = 0.
hint: `assign lwStall = ResultSrcE0 & (RdE != 0) & ((Rs1D == RdE) | (UsesRs2D & (Rs2D == RdE)));`
Improve `lwstall2`. `UsesRs2D` is 1 when the instruction in Decode has a real rs2 (R-type, `sw`, branches) and 0 for I-type, `lw` and `jal`.

~~~starter
module lwstall2(input  logic [4:0] Rs1D, Rs2D, RdE,
                input  logic       ResultSrcE0, UsesRs2D,
                output logic       lwStall);
  assign lwStall = ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE0;
endmodule
~~~
~~~check
logic [4:0] Rs1D, Rs2D, RdE; logic ResultSrcE0, UsesRs2D, lwStall;
lwstall2 dut(.Rs1D(Rs1D), .Rs2D(Rs2D), .RdE(RdE), .ResultSrcE0(ResultSrcE0), .UsesRs2D(UsesRs2D), .lwStall(lwStall));
initial begin
  ResultSrcE0 = 1;
  Rs1D = 6; Rs2D = 8; RdE = 8; UsesRs2D = 0;
  #1 `CHECK("addi t0,t1,8 (bits 24:20 = 8) after lw s0: no stall", lwStall, 1'b0)
  Rs1D = 6; Rs2D = 8; RdE = 8; UsesRs2D = 1;
  #1 `CHECK("add t0,t1,s0 after lw s0: stall", lwStall, 1'b1)
  Rs1D = 8; Rs2D = 4; RdE = 8; UsesRs2D = 0;
  #1 `CHECK("addi t0,s0,4 after lw s0: stall (rs1)", lwStall, 1'b1)
  Rs1D = 8; Rs2D = 19; RdE = 19; UsesRs2D = 1;
  #1 `CHECK("sw s3,20(s0) after lw s3: stall (rs2 is the data)", lwStall, 1'b1)
  Rs1D = 0; Rs2D = 0; RdE = 0; UsesRs2D = 1;
  #1 `CHECK("add t0,zero,zero after lw zero: no stall", lwStall, 1'b0)
  ResultSrcE0 = 0; Rs1D = 8; RdE = 8;
  #1 `CHECK("add t0,s0,s0 after add s0 (not a load): no stall", lwStall, 1'b0)
  $finish;
end
~~~
~~~solution
module lwstall2(input  logic [4:0] Rs1D, Rs2D, RdE,
                input  logic       ResultSrcE0, UsesRs2D,
                output logic       lwStall);
  assign lwStall = ResultSrcE0 & (RdE != 0) & ((Rs1D == RdE) | (UsesRs2D & (Rs2D == RdE)));
endmodule
~~~
```

## Recap

- Count cycle by cycle: with forwarding, only a lw-use pair (1 stall) and a taken branch or jump (2 flushed) lose cycles.
- In any cycle, the register written is the one in Writeback (first half), and the registers read are the Decode instruction's (second half), including a stalled instruction reading again.
- Forwarding picks Memory before Writeback, needs RegWrite, and never forwards x0. A load's result can be forwarded only from Writeback.
- A lw stall holds F and D and clears E. Leaving out the clear lets a copy of the waiting instruction run early with a wrong value.
- Pipelined CPI = 1 + (load fraction × use rate × 1) + (branch fraction × misprediction rate × 2).
