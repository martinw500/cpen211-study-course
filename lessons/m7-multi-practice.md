# Course practice: the multicycle processor

Questions from the textbook and the lectures, plus new ones, on everything in this unit: the nonarchitectural registers, the cycle-by-cycle traces, the control FSM and the performance comparison. Work every trace on paper first, one row per cycle. For each cycle, write what the ALU computes *during* the cycle and what each register holds *after* the edge that ends it. Most mistakes in this unit are one cycle off.

The datapath's mux encodings, for reference:

```text
 AdrSrc     0 PC          1 Result
 ALUSrcA    00 PC         01 OldPC       10 A
 ALUSrcB    00 WriteData  01 ImmExt      10 the constant 4
 ResultSrc  00 ALUOut     01 Data        10 ALUResult
 PCWrite = PCUpdate | (Branch & Zero)
```

Lecture 20 (Nov 19) set the expectations for this material. Asked whether the encodings would have to be done from memory, the instructor said: "There's a limit to how much you can do on the fly, and how much you have to recognize and understand. Okay. I'm not going to ask you to build a whole CPU on the final exam." What you do need is to follow one instruction through the states and say what is on the wires in each cycle. On why the design is worth the trouble: "being able to share the memory, for example, is a big deal."

## From the course material

### DDCA Exercise 7.24: counting a loop

Exercise 7.23 asks: "How many cycles are required to run the following program on the multicycle RISC-V processor? What is the CPI of this program?" [Multicycle performance](#/m7-multi-6) works it through. Exercise 7.24 says: "Repeat Exercise 7.23 for the following program."

```asm
      addi s0, zero, 0       # i = 0
      addi s1, zero, 0       # sum = 0
      addi t3, zero, 10      # t3 = 10
Loop:
      beq  s0, t3, L2        # if i == 10, goto L2
      add  s1, s1, s0        # sum = sum + i
      addi s0, s0, 1         # i = i + 1
      j    Loop
L2:
```

The textbook has no official solution for this one; the answers below were checked with a script. As before, `j Loop` is `jal x0, Loop`.

```quiz
From DDCA Exercise 7.24. How many clock cycles does the program take on the multicycle processor? Type a number.

= 165
hint: Count how many times each instruction runs. The `beq` is tested for i = 0, 1, ..., 10.
hint: 3 `addi` before the loop (4 each), 11 `beq` (3 each), and 10 each of `add`, `addi` and `j` (4 each).

> 3 × 4 = 12 cycles before the loop. The `beq` runs 11 times (10 not taken, then taken when i = 10): 33 cycles. The body `add`, `addi`, `j` runs 10 times at 12 cycles a pass: 120. Total 12 + 33 + 120 = 165. The usual slip is 10 `beq`s instead of 11.
```

```quiz
From DDCA Exercise 7.24. What is the program's CPI? Type a decimal number.

= 3.75
hint: Instructions run: 3 + 11 + 3 × 10.
hint: 165 ÷ 44.

> 44 instructions in 165 cycles: CPI = 3.75. Like Exercise 7.23 (3.65), it is under 4 because the loop has a 3-cycle branch and no loads.
```

### DDCA Exercise 7.11: stuck-at-0 signals

From DDCA Exercise 7.11: "Suppose one of the following control signals in the multicycle RISC-V processor has a stuck-at-0 fault, meaning that the signal is always 0 regardless of its intended value. What instructions would malfunction? Why?" The next three quizzes are three of its parts. Use the instructions of this unit: `lw`, `sw`, R-type, `addi` (I-type), `beq` and `jal`.

```quiz
From DDCA Exercise 7.11 (f): ALUSrcA0 is stuck at 0. Which instructions malfunction? Select all that apply.

- [ ] lw :: `lw` uses ALUSrcA = 10 (A) in MemAdr, and 00 (PC) in Fetch. Bit 0 is 0 in both, and Decode's 01 only computes a target `lw` never uses.
- [ ] sw :: Same as `lw`: 10 in MemAdr, 00 in Fetch. The junk target in Decode is never used.
- [ ] R-type :: ExecuteR uses 10 (A). Bit 0 is already 0.
- [x] beq
- [x] jal
- [ ] addi :: ExecuteI uses 10 (A). Bit 0 is already 0.

> ALUSrcA = 01 picks OldPC. With bit 0 stuck, Decode's 01 becomes 00, and the ALU adds the immediate to PC (already PC + 4) instead of OldPC. Only instructions that use that sum break: `beq` jumps 4 bytes too far when taken, and `jal` also needs 01 in its JAL state for the return address OldPC + 4 (it gets PC + 4 = OldPC + 8). The official solution: "jal and beq – The branch/jump target address will not be able to be calculated because OldPC can never be selected and used due to the stuck-at-0 ALUSrcA0."
```

```quiz
From DDCA Exercise 7.11 (l): AdrSrc is stuck at 0. Which instructions malfunction? Select all that apply.

- [x] lw
- [ ] R-type :: Its only memory access is Fetch, where AdrSrc is 0 anyway.
- [ ] beq :: Its only memory access is Fetch, where AdrSrc is 0 anyway.
- [x] sw
- [ ] jal :: Its only memory access is Fetch too. The target goes to the PC, not to the memory.

> AdrSrc = 1 is needed only in MemRead and MemWr, the cycles where the memory's address is the data address in ALUOut. Stuck at 0, the memory gets the PC instead: `lw` reads a word of the program, and `sw` overwrites one. The official solution: "in the case of a load would fetch garbage data and, in the case of a store, would corrupt the program."
```

```quiz
From DDCA Exercise 7.11 (b): ResultSrc0 is stuck at 0. Which instructions malfunction? Select all that apply.

- [ ] All of them, because Fetch uses ResultSrc to send PC + 4 to the PC. :: Fetch uses ResultSrc = 10. Bit 0 is already 0 there, so PC + 4 still gets through.
- [x] Only `lw`, because MemWB is the only state with ResultSrc = 01.
- [ ] `lw` and `sw`, because both send the address in ALUOut through Result. :: That uses ResultSrc = 00, which bit 0 stuck at 0 can't change.
- [ ] `lw` and `jal`, because both write the register file from Result. :: `jal` writes in ALUWB with ResultSrc = 00 (ALUOut). Only MemWB uses 01.

> ResultSrc = 01 picks Data, the word read from memory. Only `lw`'s MemWB needs it. Stuck at 0, it becomes 00, and the register file gets ALUOut instead: whatever junk the ALU computed in MemRead, not the loaded word. The official solution: "lw – Instead of loading the data read from the memory into the register, the previous ALU result will be stored as the result because ResultSource would be 00 instead of 01."
```

### DDCA Exercise 7.21: a slower register file

From DDCA Exercise 7.21: "Suppose the multicycle RISC-V processor has the component delays given in Table 7.7 on page 415. Alyssa P. Hacker designs a new register file that has 40% less power but twice as much delay. Should she switch to the slower but lower power register file for her multicycle processor design? Explain why."

Table 7.7 is the delay table from [Multicycle performance](#/m7-multi-6): tpcq 40, tsetup 50, tmux 30, tALU 120, tdec 25, tmem 200, and a register-file read tRFread = 100 ps. The register file is read in Decode. Its path starts at the Instr register, whose bits are the register numbers, and ends at A and WriteData: tpcq + tRFread + tsetup.

```quiz
From DDCA Exercise 7.21. With Alyssa's register file (twice the delay), how long is the Decode path through the register file, in ps? Type a number.

= 290
= 290 ps
hint: tpcq + tRFread + tsetup, with tRFread doubled.
hint: 40 + 2 × 100 + 50.

> 40 + 200 + 50 = 290 ps. With the old register file it was 40 + 100 + 50 = 190 ps.
```

```quiz
From DDCA Exercise 7.21. Should Alyssa switch?

- [ ] No: every instruction reads the register file in Decode, so the CPI goes up for all of them. :: The number of cycles per instruction comes from the FSM, and it doesn't change. Only Tc could change.
- [ ] No: the 100 extra ps add to the 375 ps period, giving 475 ps. :: The register file is on Decode's path, not the memory path. Delays on different paths don't add.
- [x] Yes: the Decode path grows to 290 ps, still under the 375 ps memory path, so Tc stays.
- [ ] Yes: the register file isn't on any path that the clock period has to fit. :: It is, in Decode. That path is just shorter than the memory's.

> The clock period is set by the slowest path of any cycle, and that is still MemRead's memory read at 375 ps. The register-file path goes from 190 to 290 ps, which stays under 375, so the processor is exactly as fast and uses less power. The official solution: "By doubling the delay of the register file, it still does not place it on the critical path." In the single-cycle processor the register-file read is in series with the ALU and the memory, so the same change would slow every `lw`.
```

### Lecture 21: what if two states were active at once?

The first slides of Lecture 21 (Ch7C slides 6-8) show the multicycle FSM with the note "Only 1 state active at a time", and then ask: "What if 2 states (2 instructions) active at a time?" For example, the next instruction could be in Fetch while this one is in Decode.

```quiz
From Lecture 21 (Nov 24), Ch7C slide 8. Suppose two instructions were each in a different state of the multicycle FSM in the same cycle. Which of these become real problems? Select all that apply, then compare your reasoning with the explanation.

- [x] Both states might need the same hardware in the same cycle, such as the one memory or the one ALU.
- [x] If the second instruction takes a different, shorter path, both instructions could arrive in the same state together.
- [ ] The FSM's state register would need twice as many bits, which would make the output decoder far too slow. :: Size isn't the issue. Two instructions need two states' worth of control signals at once, and one FSM gives only one.
- [x] The registers that catch values, such as Instr and ALUOut, would be overwritten by the other instruction.
- [ ] The clock period would have to double, since two instructions now have to share every single cycle. :: Each instruction still does one step per cycle. Tc stays set by the slowest step.

> The slide lists the concerns: "2 states must not use same resources", must the second instruction follow right behind or can it take a different path, and "if different paths, what if the path lengths aren't equal?" Add one more from this unit: Instr, A, WriteData and ALUOut hold one value each, so two instructions would trample each other's caught values. The fix for all of these is the next unit, pipelining ([Overlapping instructions](#/m7-pipe-1), coming soon): give every instruction the same five steps, separate hardware for each step (two memories again, and separate adders), and a register between steps that carries each instruction's values along with it.
```

## New questions

### A `sw` trace

`sw x5, 12(x7)` is the word 0x0053A623, at address 0x2000. Before it starts, x7 = 0x3000 and x5 = 42. Fill in this table on paper first (values are hex unless marked):

```text
 cycle  state    ALU computes            Adr       after the edge
 1      Fetch    PC + 4      = 0x2004    0x2000    PC = 0x2004, Instr = 0x0053A623, OldPC = 0x2000
 2      Decode   OldPC + 12  = ?         0x2004    A = ?, WriteData = ?, ALUOut = ?
 3      MemAdr   A + 12      = ?         0x2004    ALUOut = ?
 4      MemWr    (unused)                ?         memory gets WriteData at the address
```

```quiz
In cycle 3 (MemAdr), the ALU computes the store's address. What does the ALUOut *register* hold during cycle 3? Type it in hex, like 0x00001234.

= 0x0000200C
= 0x200C
= 200C
hint: ALUOut shows what the ALU computed in the *previous* cycle. Which cycle was that, and what did it add?
hint: Decode adds OldPC and the immediate, just in case this is a branch: 0x2000 + 12.

> 0x0000200C, the "just in case" branch target from Decode: OldPC + ImmExt = 0x2000 + 0xC. The store's address 0x300C is on the ALU's *output wires* in cycle 3, but ALUOut doesn't copy it until edge 3. If you said 0x300C, you read the register one cycle early.
```

```quiz
What address is on the memory's Adr input during cycle 4 (MemWr)? Type it in hex, like 0x00001234.

= 0x0000300C
= 0x300C
= 300C
hint: In MemWr, AdrSrc = 1 and ResultSrc = 00, so Adr = Result = ALUOut.
hint: What did ALUOut copy at edge 3?

> 0x0000300C: A + 12 = 0x3000 + 0xC, computed in cycle 3 and caught in ALUOut at edge 3. At edge 4, the memory stores WriteData (42) at 0x300C. During cycle 3, Adr was still 0x2004, the PC, because AdrSrc was 0.
```

### Remove a register

```quiz
A designer wants to save 32 flip-flops by removing OldPC. Every use of OldPC becomes PC instead. Which instructions now give wrong results? Select all that apply.

- [ ] lw :: `lw` never uses OldPC on a path that matters. Decode's target is computed and then ignored.
- [x] beq
- [ ] R-type :: R-type uses A and WriteData. The PC only matters in Fetch, which uses the PC anyway.
- [x] jal
- [ ] sw :: Like `lw`, `sw` ignores Decode's junk target.

> Fetch has already loaded PC + 4 into the PC at edge 1. From cycle 2 on, the PC is the address of the *next* instruction, and OldPC is the only copy of this instruction's address. `beq`'s target must be (this instruction's address) + offset, so with PC it lands 4 bytes too far. `jal` breaks twice: the target is 4 bytes off, and the return address in rd would be PC + 4 = this address + 8. This is the same set of instructions that breaks when ALUSrcA0 is stuck at 0, and for the same reason.
```

```code
title: The instruction decoder, with I-type and jal
lang: sv
hint: Press Check. The starter is the decoder from The control FSM. It knows `lw`, `sw` and `beq`, so `jal` falls to the default and gets the I format.
hint: `addi` (op 0010011) has an I-format immediate like `lw`, so ImmSrc = 00. `jal` (op 1101111) has the J format: 11.
hint: Add `7'b0010011: ImmSrc = 2'b00;` and `7'b1101111: ImmSrc = 2'b11;` to the case.
Extend `imm_dec` (op → ImmSrc) for I-type ALU instructions and `jal`. ImmSrc picks the immediate format in the extend unit: 00 I, 01 S, 10 B, 11 J. R-type has no immediate, so its value is a don't care; leave it at 00.

~~~starter
module imm_dec(input  logic [6:0] op,
               output logic [1:0] ImmSrc);
  always_comb
    case (op)
      7'b0000011: ImmSrc = 2'b00;   // lw: I
      7'b0100011: ImmSrc = 2'b01;   // sw: S
      7'b1100011: ImmSrc = 2'b10;   // beq: B
      default:    ImmSrc = 2'b00;   // R-type: no immediate, don't care
    endcase
endmodule
~~~
~~~check
logic [6:0] op; logic [1:0] ImmSrc;
imm_dec dut(.op(op), .ImmSrc(ImmSrc));
initial begin
  op = 7'b1101111; #1 `CHECK("jal (op 111): J format", ImmSrc, 2'b11)
  op = 7'b0010011; #1 `CHECK("addi (op 19): I format", ImmSrc, 2'b00)
  op = 7'b0000011; #1 `CHECK("lw (op 3): I format", ImmSrc, 2'b00)
  op = 7'b0100011; #1 `CHECK("sw (op 35): S format", ImmSrc, 2'b01)
  op = 7'b1100011; #1 `CHECK("beq (op 99): B format", ImmSrc, 2'b10)
  op = 7'b1101111; #1 `CHECK("jal again", ImmSrc, 2'b11)
  $finish;
end
~~~
~~~solution
module imm_dec(input  logic [6:0] op,
               output logic [1:0] ImmSrc);
  always_comb
    case (op)
      7'b0000011: ImmSrc = 2'b00;   // lw: I
      7'b0010011: ImmSrc = 2'b00;   // addi and other I-type ALU: I
      7'b0100011: ImmSrc = 2'b01;   // sw: S
      7'b1100011: ImmSrc = 2'b10;   // beq: B
      7'b1101111: ImmSrc = 2'b11;   // jal: J
      default:    ImmSrc = 2'b00;   // R-type: no immediate, don't care
    endcase
endmodule
~~~
```

### Exercise 7.24 for any limit

```code
title: Cycles for the sum loop
lang: c
hint: Press Check. The starter counts only the loop body's `add` and `addi`, not the setup, the `beq`s or the `j`.
hint: 3 setup `addi` = 12 cycles. The `beq` runs `n + 1` times at 3 cycles. Each of the `n` passes runs `add`, `addi`, `j` = 12 cycles.
hint: `return 12 + 3 * (n + 1) + 12 * n;`
Change the 10 in the Exercise 7.24 program to `n` (with n ≥ 0). Write `sumloop_cycles(n)`: the number of cycles the program takes on the multicycle processor.

~~~starter
int sumloop_cycles(int n) {
  return 8 * n;
}
~~~
~~~check
CHECK("n = 10 (Exercise 7.24)", 165, sumloop_cycles(10));
CHECK("n = 0: setup, one beq taken at once", 15, sumloop_cycles(0));
CHECK("n = 1", 30, sumloop_cycles(1));
CHECK("n = 100", 1515, sumloop_cycles(100));
~~~
~~~solution
int sumloop_cycles(int n) {
  return 12 + 3 * (n + 1) + 12 * n;
}
~~~
```

## Recap

- Count cycles over the instructions that actually run, loop passes included. A loop test runs once more than the loop body: 6 `bge` for 5 passes in Exercise 7.23, 11 `beq` for 10 passes in Exercise 7.24 (165 cycles, CPI 3.75).
- A stuck control bit breaks exactly the instructions whose states need that bit to be 1: ALUSrcA0 for the OldPC targets (`beq`, `jal`), AdrSrc for the data accesses (`lw`, `sw`), ResultSrc0 for `lw`'s write-back.
- Tc is the slowest path of any one cycle. A slower part on a shorter path (the register file, 290 ps against 375) costs nothing.
- A register shows the value caught at the last edge: during MemAdr, ALUOut still holds Decode's sum, and the address reaches it only at the next edge.
- OldPC is the only copy of the current instruction's address after Fetch. `beq` and `jal` need it.
- Running two instructions at once would need separate hardware for each step, equal-length paths, and a register for each instruction's values: that is pipelining.
