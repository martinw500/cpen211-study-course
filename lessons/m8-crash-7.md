# Crash 7: How the processor is built, from zero

```video
lrN-uBKooRY | DDCA Ch7 - Part 1: Microarchitecture Introduction · Sarah Harris · 7 min
AoBkibslRBM | DDCA Ch7 - Part 2: RISC-V Single-Cycle Processor Datapath: lw · Sarah Harris · 7 min
wXo5eyeJZcU | Single Cycle, Multi Cycle, and Pipelining · Tahia Tabassum · 8 min
zuegcg6ZSFQ | DDCA Ch7 - Part 14: Pipelined Processor Data Hazards · Sarah Harris · 14 min
```

This lesson covers Module 7, assuming you know none of it: how a RISC-V processor is built out of the parts from Crash 4. That means the single-cycle processor (what Lab 11 builds), its control unit, how to measure speed, the multicycle processor, and pipelining with its hazards.

## Step 1: Architecture vs microarchitecture

- The **architecture** is the contract a programmer sees: the instructions, the 32 registers, memory. (Crash 5.)
- A **microarchitecture** is one actual circuit that keeps that contract. This course builds three: **single-cycle**, **multicycle**, and **pipelined**. They all run the same programs.
- The processor's **state** (everything that must be remembered) is the PC, the registers, and memory. It changes only at rising clock edges.
- The circuit has two halves: the **datapath** (32-bit wires, register file, ALU, memories, muxes: where data flows) and the **control unit** (reads the instruction and sets the mux selects and write enables: steers the data).

## Step 2: The single-cycle datapath

**Single-cycle:** every instruction runs completely in one clock period. Follow `lw x6, 8(x9)` (load the word at address x9 + 8 into x6):

```text
 PC ──► instruction memory ──► instruction bits
          rs1 = bits 19:15 ──► register file reads x9 ──────────► ALU input A
          imm = bits 31:20 ──► extend unit (sign-extend 8) ───────► ALU input B
                                                     ALU adds: address = x9 + 8
                                         data memory reads that address
          rd = bits 11:7 ──► register file writes the word into x6 (at the next edge)
 meanwhile: an adder computes PC + 4 → the PC (at the next edge)
```

Other instructions reuse the same parts, with **muxes** choosing paths:

- **`sw`** reads two registers (rs1 for the address, rs2 for the data) and sets **MemWrite = 1**; it writes no register (**RegWrite = 0**).
- **R-type** (`add`, `sub`, `and`, `or`, `slt`): the ALU's second input is register rs2 instead of the immediate. The **ALUSrc** mux picks: 0 = register, 1 = immediate. The result written back is the ALU's answer, not memory. The **ResultSrc** mux picks: ALU result, memory data, or PC + 4.
- **`beq`:** the ALU subtracts the two registers; **Zero = 1** means they're equal. A second adder computes the target PC + offset. **PCSrc = Branch AND Zero** decides whether the next PC is the target or PC + 4.
- **`jal`:** always jumps (Jump = 1) and writes PC + 4 into rd. So **PCSrc = (Branch AND Zero) OR Jump**.
- The **extend unit** builds the immediate; **ImmSrc** says which format (00 I, 01 S, 10 B, 11 J), because the bits sit in different places in each.

## Step 3: The control unit

The control unit is **combinational** logic. Its **main decoder** turns the 7-bit opcode into control signals:

```text
instr   RegWrite ImmSrc ALUSrc MemWrite ResultSrc Branch ALUOp Jump
lw         1       00     1       0        01       0     00    0
sw         0       01     1       1        xx       0     00    0
R-type     1       xx     0       0        00       0     10    0
beq        0       10     0       0        xx       1     01    0
addi etc   1       00     1       0        00       0     10    0
jal        1       11     x       0        10       0     xx    1
```

- **x = don't care**: that signal reaches nothing that matters for this instruction. **Write enables (RegWrite, MemWrite) are never x**, because a wrong write would corrupt state.
- **ALUOp** is a 2-bit hint to the **ALU decoder**: 00 = add (for addresses), 01 = subtract (for `beq`), 10 = look at funct3/funct7 to pick the operation. The ALU decoder outputs **ALUControl**: 000 add, 001 sub, 010 and, 011 or, 101 slt.
- Subtract for R-type is funct7 bit 5 AND opcode bit 5, because in an I-type instruction bit 30 is part of the immediate and mustn't be read as "subtract".

```quiz
For `sw x5, 4(x2)` in the single-cycle processor, which control settings are right?

- [ ] RegWrite = 1, MemWrite = 1, ALUSrc = 1: the store writes memory and also writes x5 back into the register file. :: x5 is a *source* for a store. Bits 11:7 hold part of the offset, so RegWrite = 1 would write garbage into a register.
- [x] RegWrite = 0, MemWrite = 1, ALUSrc = 1: the ALU adds x2 + 4 for the address, and x5's value goes to memory.
- [ ] RegWrite = 0, MemWrite = 1, ALUSrc = 0: the ALU adds the two registers x2 and x5 to make the memory address. :: The address is register + offset (x2 + 4), so the ALU's second input must be the immediate: ALUSrc = 1.
- [ ] RegWrite = 0, MemWrite = x, ALUSrc = 1: MemWrite doesn't matter for a store because the ALU result is the address. :: MemWrite is a write enable, never a don't care. For a store it must be 1.

> A store: address = rs1 + immediate (ALUSrc = 1, ALU adds), data = rs2 to memory (MemWrite = 1), and no register written (RegWrite = 0).
```

## Step 4: How fast is it?

**Execution time = (number of instructions) × CPI × Tc**

- **CPI** = average clock cycles per instruction. **Tc** = clock period. Frequency f = 1/Tc.
- A higher clock frequency alone proves nothing: a 4 GHz CPU with CPI 2.5 takes 0.625 ns per instruction; a 2.5 GHz CPU with CPI 1.2 takes 0.48 ns and wins.
- Count the instructions that actually *run* (a loop of 10 passes counts its body 10 times).

**Single-cycle:** CPI = 1, but Tc must fit the slowest instruction, `lw`, which uses every part in a row: PC clock-to-Q → instruction memory → register file read → ALU → data memory → mux → register file setup. With the course's delays: **Tc = 750 ps**. Every instruction gets 750 ps, even fast ones like `add` (580 ps).

## Step 5: The multicycle processor

Idea: break each instruction into short steps, **one slow part per clock cycle**, and reuse the same hardware in different cycles.

- **One memory** for both instructions and data, and **one ALU** (it also computes PC + 4 and branch targets).
- Extra registers between steps hold values from one cycle to the next (Instr, A, ALUOut, Data, OldPC).
- A **control FSM** (a Moore machine, Crash 3) steps through the cycles: every instruction does **Fetch, Decode**, then branches on the opcode.
- Cycles per instruction: **`beq` 3; R-type, I-type, `sw`, `jal` 4; `lw` 5.**
- Tc drops to about 375 ps, but the average CPI is about 4.12, so a typical instruction takes 4.12 × 375 ≈ 1545 ps. That's **slower** than single-cycle (750 ps). The win is cheaper hardware: one memory, one ALU.

```quiz
A program runs 1000 instructions: 200 `lw`, 100 `sw`, 500 R-type and 200 `beq`. How many cycles does it take on the multicycle processor?

- [ ] 1000 cycles, because each instruction takes one cycle, which is what makes the processor fast. :: That's the single-cycle processor. Multicycle instructions take 3 to 5 cycles each.
- [ ] 5000 cycles, because every instruction has to wait for the slowest one, `lw`, which takes 5 cycles. :: Each instruction takes only the cycles on its own path through the FSM. Only `lw` takes 5.
- [x] 4000 cycles: 200×5 + 100×4 + 500×4 + 200×3 = 1000 + 400 + 2000 + 600.
- [ ] 3600 cycles, because R-type and `beq` both take 3 cycles, and `lw` and `sw` both take 5 cycles. :: R-type takes 4 cycles (Fetch, Decode, Execute, write back) and `sw` takes 4.

> lw 5, sw 4, R-type 4, beq 3: 1000 + 400 + 2000 + 600 = 4000 cycles, so CPI = 4.0 for this mix.
```

## Step 6: Pipelining

Idea: like a laundry line (wash, dry, fold), work on several instructions at once, each in a different stage. Five stages:

```text
F  Fetch      read the instruction
D  Decode     read registers, decode control
E  Execute    ALU
M  Memory     data memory read/write
W  Writeback  write the register file
```

```text
cycle:      1   2   3   4   5   6   7
instr 1     F   D   E   M   W
instr 2         F   D   E   M   W
instr 3             F   D   E   M   W
```

- Each stage holds a different instruction every cycle. **Pipeline registers** between stages carry each instruction's values and control signals along with it (names get the stage letter: `RdE`, `ALUResultM`, `RegWriteW`).
- Tc = the slowest **stage**, not the slowest instruction, so the clock is much faster. Ideally CPI = 1.
- **n instructions take 5 + (n − 1) = n + 4 cycles** when nothing has to wait.
- The register write must use **RdW and RegWriteW** (from Writeback): the instruction in Decode at that moment is a different, younger one.
- The register file is written in the first half of a cycle and read in the second half, so an instruction 3 behind its writer reads the new value.

## Step 7: Hazards

A **hazard** is when the next instruction can't run on schedule.

**Data hazard:** an instruction needs a register that an earlier instruction hasn't written back yet.

```asm
add s1, s2, s3      # s1 is computed in E (cycle 3) but written in W (cycle 5)
sub t0, s1, t1      # wants s1 in its E stage (cycle 4)
```

- **Forwarding** fixes most: the result is sent straight from the Memory or Writeback stage back to the ALU input, skipping the register file. The add's result exists at the end of its E, just in time for the sub's E. Cost: 0 cycles.
- **The `lw` stall:** a loaded value only exists at the end of the M stage. The very next instruction needs it at the start of its E stage, one cycle too early. So the pipeline **stalls** one cycle (inserts a **bubble**), then forwards. Cost: 1 cycle.

**Control hazard:** a `beq` isn't decided until its E stage. By then two more instructions behind it have been fetched.

- The pipeline guesses "not taken" and keeps going. If the branch *is* taken (or it's a `jal`), those two wrong instructions are **flushed** (turned into bubbles). Cost: 2 cycles.
- **Branch prediction** guesses better (e.g. a 2-bit counter remembers recent outcomes), so fewer flushes.

**Total cycles = n + 4 + (1 per used-next `lw`) + (2 per taken branch or jump).**

**Comparing the three** (100 billion instructions, course numbers): single-cycle 75 s, multicycle 155 s, pipelined 43 s. Pipelined wins, but not by 5×, because of hazards, unequal stages and per-stage register overhead.

```quiz
This program runs on the pipelined processor with forwarding. How many cycles does it take, from the first fetch to the last writeback?

~~~asm
lw   s1, 0(s0)
add  s2, s1, s1     # uses s1 right after the lw
sub  s3, s2, s0
or   s4, s3, s1
~~~

- [ ] 8 cycles: 4 instructions + 4 to fill the pipeline, because forwarding removes every hazard. :: Forwarding can't fix a `lw` followed straight away by a use: the loaded value doesn't exist yet. That costs a stall.
- [x] 9 cycles: 4 + 4 to fill the pipeline, plus 1 stall because `add` uses the loaded `s1` right away.
- [ ] 11 cycles: 4 + 4, plus one stall for each of the three instructions that use an earlier result. :: Only the lw-to-use needs a stall. The `sub` and `or` get their values by forwarding, at no cost.
- [ ] 20 cycles: each of the 4 instructions takes all 5 stages before the next one can start. :: That's no pipelining at all. Overlapping is the whole point: a new instruction starts every cycle.

> n + 4 = 8, plus 1 stall for the lw-use pair = 9. The `sub` uses `s2` (forwarded from the add) and the `or` uses `s3` and `s1` (forwarded or already written), all free.
```

## Recap

- Architecture = the contract; microarchitecture = a circuit that keeps it. State = PC, registers, memory.
- Single-cycle: one instruction per clock. lw: PC → instruction memory → registers → ALU → data memory → register write. Muxes ALUSrc, ResultSrc, PCSrc; PCSrc = (Branch & Zero) | Jump.
- Main decoder: opcode → RegWrite, ImmSrc, ALUSrc, MemWrite, ResultSrc, Branch, ALUOp, Jump. Write enables are never don't cares.
- Time = instructions × CPI × Tc. Single-cycle: CPI 1, Tc 750 ps (the lw path).
- Multicycle: beq 3, R/I/sw/jal 4, lw 5 cycles; shorter Tc but slower overall; cheaper.
- Pipelined: 5 stages, n + 4 cycles ideally; Tc = slowest stage. Forwarding is free; a used-next lw stalls 1; a taken branch or jal flushes 2.
- You've covered the whole course. To test yourself, try the [Course review](#/m9-big-1).
