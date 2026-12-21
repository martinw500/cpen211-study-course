# Crash 7: How the processor is built, from zero

```video
lrN-uBKooRY | DDCA Ch7 - Part 1: Microarchitecture Introduction · Sarah Harris · 7 min
AoBkibslRBM | DDCA Ch7 - Part 2: RISC-V Single-Cycle Processor Datapath: lw · Sarah Harris · 7 min
wXo5eyeJZcU | Single Cycle, Multi Cycle, and Pipelining · Tahia Tabassum · 8 min
zuegcg6ZSFQ | DDCA Ch7 - Part 14: Pipelined Processor Data Hazards · Sarah Harris · 14 min
```

This lesson covers Module 7 from zero: how a RISC-V processor is built out of the parts from Crash 4. That means the single-cycle processor (what Lab 11 builds), its control unit, how to measure speed, the multicycle processor, and pipelining with its hazards.

## Step 1: Architecture vs microarchitecture

**Two different questions.** "What can the processor do?" and "How is the circuit wired?" have separate answers. It's like a car: the pedals and steering wheel are the same in every car, but the engines underneath differ.

- The **architecture** is the pedals: what a programmer sees. That's the instructions, the 32 registers and memory (Crash 5).
- A **microarchitecture** is one engine: an actual circuit that does what the architecture promises. This course builds three: **single-cycle**, **multicycle** and **pipelined**. All three run the same programs.

**State** is everything the processor must remember: the PC, the registers and memory. It changes only at rising clock edges.

The circuit has two halves:

- The **datapath** is where the data flows: 32-bit wires, the register file, the ALU, the memories and muxes.
- The **control unit** reads each instruction and sets the mux selects and write enables. It steers the data.

```quiz
A company replaces its single-cycle processor with a pipelined one. Which of these must stay exactly the same, so that old programs still run?

- [ ] The clock period, because programs are written to expect each instruction to take a fixed time. :: Programs don't depend on the clock period. A faster clock just makes the same program finish sooner.
- [x] The instructions and the 32 registers: those are the architecture, the promise to programmers.
- [ ] The number of cycles each instruction takes, or the programs would run the steps in the wrong order. :: The pipeline changes the cycle counts but keeps the results the same. Only the architecture must match.
- [ ] The datapath's muxes and wires, because the machine code names those parts directly. :: Machine code names registers and operations, not muxes. The wiring is the microarchitecture, which is free to change.

> Same architecture, different microarchitecture. That's why one program runs on all three processors in this lesson.
```

## Step 2: The single-cycle datapath

**Single-cycle** means every instruction runs from start to finish in one clock period.

Example: `lw x6, 8(x9)` loads the word at address x9 + 8 into x6. It needs these parts, in order:

1. The PC gives the instruction's address. The **instruction memory** gives back the instruction.
2. The **register file** reads x9.
3. The **extend unit** pulls the 8 out of the instruction's bits.
4. The **ALU** adds x9 + 8 to make the address.
5. The **data memory** reads the word at that address.
6. The register file writes it into x6 at the next clock edge. Meanwhile the PC becomes PC + 4.

Pick `lw` below and press Next to follow it:

```figure
datapath
Pick an instruction, then press Next to follow it. The orange labels are the control signals.
```

**Other instructions reuse the same parts.** Muxes choose which path the data takes:

- **`sw`** reads two registers: rs1 for the address and rs2 for the data. It sets **MemWrite = 1** to write memory, and writes no register (**RegWrite = 0**).
- **R-type** (`add`, `sub`, `and`, `or`, `slt`): the ALU's second input is register rs2 instead of the immediate. The **ALUSrc** mux picks: 0 = register, 1 = immediate. The value written back is the ALU's answer, not memory. The **ResultSrc** mux picks: the ALU result, memory data, or PC + 4.
- **`beq`:** the ALU subtracts the two registers. **Zero = 1** means they're equal. A second adder works out the target, PC + offset. **PCSrc = Branch AND Zero** chooses the next PC: the target, or PC + 4.
- **`jal`:** always jumps (Jump = 1) and writes PC + 4 into rd. So the full rule is **PCSrc = (Branch AND Zero) OR Jump**.
- The **extend unit** builds the immediate. **ImmSrc** tells it which format (00 I, 01 S, 10 B, 11 J), because the immediate's bits sit in different places in each format.

```quiz
The processor runs `sub x5, x6, x6`. The ALU result is 0, so Zero = 1. This is an R-type instruction, so Branch = 0 and Jump = 0. What is PCSrc? Type 0 or 1.

= 0
hint: PCSrc = (Branch AND Zero) OR Jump.
hint: Branch is 0, so Branch AND Zero is 0, whatever Zero is.

> (0 AND 1) OR 0 = 0, so the next PC is PC + 4. Zero being 1 only matters when the instruction is a branch. That's why PCSrc ANDs it with Branch.
```

## Step 3: The control unit

**What it's for.** The datapath can do every instruction, but only if the mux selects and write enables are set right. The control unit looks at the instruction and sets them. It's **combinational**: no clock, just gates.

Its **main decoder** turns the 7-bit opcode into these signals:

| Instruction | RegWrite | ImmSrc | ALUSrc | MemWrite | ResultSrc | Branch | ALUOp | Jump |
|---|---|---|---|---|---|---|---|---|
| `lw` | 1 | 00 | 1 | 0 | 01 | 0 | 00 | 0 |
| `sw` | 0 | 01 | 1 | 1 | xx | 0 | 00 | 0 |
| R-type | 1 | xx | 0 | 0 | 00 | 0 | 10 | 0 |
| `beq` | 0 | 10 | 0 | 0 | xx | 1 | 01 | 0 |
| `addi` etc. | 1 | 00 | 1 | 0 | 00 | 0 | 10 | 0 |
| `jal` | 1 | 11 | x | 0 | 10 | 0 | xx | 1 |

Read a row as a recipe. For `sw`: don't write a register (RegWrite 0), use the S-format immediate (ImmSrc 01), add the immediate (ALUSrc 1), write memory (MemWrite 1).

- **x means "don't care"**: that signal only reaches parts this instruction doesn't use. But **write enables (RegWrite and MemWrite) are never x**, because a wrong write would damage the state.
- **ALUOp** is a 2-bit hint for a second small decoder, the **ALU decoder**. 00 means add (to make addresses), 01 means subtract (for `beq`), and 10 means "look at funct3 and funct7". The ALU decoder outputs **ALUControl**: 000 add, 001 sub, 010 and, 011 or, 101 slt.
- R-type subtract is detected by funct7 bit 5 AND opcode bit 5. The opcode bit is needed because in an I-type instruction, bit 30 is part of the immediate and mustn't be read as "subtract".

```quiz
For `sw x5, 4(x2)` in the single-cycle processor, which control settings are right?

- [ ] RegWrite = 1, MemWrite = 1, ALUSrc = 1: the store writes memory and also writes x5 back into the register file. :: x5 is a *source* for a store. Bits 11:7 hold part of the offset, so RegWrite = 1 would write garbage into a register.
- [x] RegWrite = 0, MemWrite = 1, ALUSrc = 1: the ALU adds x2 + 4 for the address, and x5's value goes to memory.
- [ ] RegWrite = 0, MemWrite = 1, ALUSrc = 0: the ALU adds the two registers x2 and x5 to make the memory address. :: The address is register + offset (x2 + 4), so the ALU's second input must be the immediate: ALUSrc = 1.
- [ ] RegWrite = 0, MemWrite = x, ALUSrc = 1: MemWrite doesn't matter for a store because the ALU result is the address. :: MemWrite is a write enable, never a don't care. For a store it must be 1.

> A store: address = rs1 + immediate (ALUSrc = 1, ALU adds), data = rs2 to memory (MemWrite = 1), and no register written (RegWrite = 0).
```

**Your turn: the main decoder in code.** The table above becomes a `case` on the opcode, one block per row. The `lw` row is done. The line at the top sets every signal to 0 first, so an unknown opcode writes nothing and there's no latch. Where the table says x, any value is fine.

The opcodes: `lw` 0000011, `sw` 0100011, R-type 0110011, `beq` 1100011, `addi` 0010011, `jal` 1101111.

```code
title: The main decoder
lang: sv
hint: Press Check. Only `lw` is decoded, so every other instruction gets all zeros.
hint: Copy the `lw` block five times, change the opcode label, and copy the numbers from that row of the table. For an x, write 0 (or leave the line out).
hint: For example `sw`: `7'b0100011: begin RegWrite = 0; ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; Branch = 0; ALUOp = 2'b00; Jump = 0; end`
Add the rows for `sw`, R-type, `beq`, `addi` and `jal`. The check tests every signal that isn't x in the table.

~~~starter
module maindec(input  logic [6:0] op,
               output logic       RegWrite, ALUSrc, MemWrite, Branch, Jump,
               output logic [1:0] ImmSrc, ResultSrc, ALUOp);
  always_comb begin
    {RegWrite, ImmSrc, ALUSrc, MemWrite, ResultSrc, Branch, ALUOp, Jump} = 11'b0;
    case (op)
      7'b0000011: begin   // lw
        RegWrite = 1; ImmSrc = 2'b00; ALUSrc = 1; MemWrite = 0;
        ResultSrc = 2'b01; Branch = 0; ALUOp = 2'b00; Jump = 0;
      end
      // your rows here: sw, R-type, beq, addi, jal
    endcase
  end
endmodule
~~~
~~~check
logic [6:0] op; logic RegWrite, ALUSrc, MemWrite, Branch, Jump; logic [1:0] ImmSrc, ResultSrc, ALUOp;
maindec dut(.op(op), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite), .Branch(Branch),
            .Jump(Jump), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUOp(ALUOp));
initial begin
  op = 7'b0000011; #1
  `CHECK("lw RegWrite", RegWrite, 1'b1) `CHECK("lw ImmSrc", ImmSrc, 2'b00) `CHECK("lw ALUSrc", ALUSrc, 1'b1)
  `CHECK("lw MemWrite", MemWrite, 1'b0) `CHECK("lw ResultSrc", ResultSrc, 2'b01) `CHECK("lw Branch", Branch, 1'b0)
  `CHECK("lw ALUOp", ALUOp, 2'b00) `CHECK("lw Jump", Jump, 1'b0)
  op = 7'b0100011; #1
  `CHECK("sw RegWrite", RegWrite, 1'b0) `CHECK("sw ImmSrc", ImmSrc, 2'b01) `CHECK("sw ALUSrc", ALUSrc, 1'b1)
  `CHECK("sw MemWrite", MemWrite, 1'b1) `CHECK("sw Branch", Branch, 1'b0)
  `CHECK("sw ALUOp", ALUOp, 2'b00) `CHECK("sw Jump", Jump, 1'b0)
  op = 7'b0110011; #1
  `CHECK("R-type RegWrite", RegWrite, 1'b1) `CHECK("R-type ALUSrc", ALUSrc, 1'b0)
  `CHECK("R-type MemWrite", MemWrite, 1'b0) `CHECK("R-type ResultSrc", ResultSrc, 2'b00) `CHECK("R-type Branch", Branch, 1'b0)
  `CHECK("R-type ALUOp", ALUOp, 2'b10) `CHECK("R-type Jump", Jump, 1'b0)
  op = 7'b1100011; #1
  `CHECK("beq RegWrite", RegWrite, 1'b0) `CHECK("beq ImmSrc", ImmSrc, 2'b10) `CHECK("beq ALUSrc", ALUSrc, 1'b0)
  `CHECK("beq MemWrite", MemWrite, 1'b0) `CHECK("beq Branch", Branch, 1'b1)
  `CHECK("beq ALUOp", ALUOp, 2'b01) `CHECK("beq Jump", Jump, 1'b0)
  op = 7'b0010011; #1
  `CHECK("addi RegWrite", RegWrite, 1'b1) `CHECK("addi ImmSrc", ImmSrc, 2'b00) `CHECK("addi ALUSrc", ALUSrc, 1'b1)
  `CHECK("addi MemWrite", MemWrite, 1'b0) `CHECK("addi ResultSrc", ResultSrc, 2'b00) `CHECK("addi Branch", Branch, 1'b0)
  `CHECK("addi ALUOp", ALUOp, 2'b10) `CHECK("addi Jump", Jump, 1'b0)
  op = 7'b1101111; #1
  `CHECK("jal RegWrite", RegWrite, 1'b1) `CHECK("jal ImmSrc", ImmSrc, 2'b11)
  `CHECK("jal MemWrite", MemWrite, 1'b0) `CHECK("jal ResultSrc", ResultSrc, 2'b10) `CHECK("jal Branch", Branch, 1'b0)
  `CHECK("jal Jump", Jump, 1'b1)
  $finish;
end
~~~
~~~solution
module maindec(input  logic [6:0] op,
               output logic       RegWrite, ALUSrc, MemWrite, Branch, Jump,
               output logic [1:0] ImmSrc, ResultSrc, ALUOp);
  always_comb begin
    {RegWrite, ImmSrc, ALUSrc, MemWrite, ResultSrc, Branch, ALUOp, Jump} = 11'b0;
    case (op)
      7'b0000011: begin   // lw
        RegWrite = 1; ImmSrc = 2'b00; ALUSrc = 1; MemWrite = 0;
        ResultSrc = 2'b01; Branch = 0; ALUOp = 2'b00; Jump = 0;
      end
      7'b0100011: begin   // sw
        RegWrite = 0; ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1;
        Branch = 0; ALUOp = 2'b00; Jump = 0;
      end
      7'b0110011: begin   // R-type
        RegWrite = 1; ALUSrc = 0; MemWrite = 0;
        ResultSrc = 2'b00; Branch = 0; ALUOp = 2'b10; Jump = 0;
      end
      7'b1100011: begin   // beq
        RegWrite = 0; ImmSrc = 2'b10; ALUSrc = 0; MemWrite = 0;
        Branch = 1; ALUOp = 2'b01; Jump = 0;
      end
      7'b0010011: begin   // addi
        RegWrite = 1; ImmSrc = 2'b00; ALUSrc = 1; MemWrite = 0;
        ResultSrc = 2'b00; Branch = 0; ALUOp = 2'b10; Jump = 0;
      end
      7'b1101111: begin   // jal
        RegWrite = 1; ImmSrc = 2'b11; MemWrite = 0;
        ResultSrc = 2'b10; Branch = 0; Jump = 1;
      end
    endcase
  end
endmodule
~~~
```

Now the ALU decoder, from an empty editor. Its rules, from the bullets above:

- ALUOp `00`: add (`000`). ALUOp `01`: subtract (`001`).
- ALUOp `10`: look at funct3. `000` is add, or subtract when funct7 bit 5 AND opcode bit 5 are both 1. `010` is slt (`101`), `110` is or (`011`), and `111` is and (`010`).

```code
title: From scratch: the ALU decoder
lang: sv
hint: The module line: `module aludec(input logic [1:0] ALUOp, input logic [2:0] funct3, input logic funct7b5, opb5, output logic [2:0] ALUControl);`
hint: In `always_comb`, a `case (ALUOp)` with `2'b00`, `2'b01`, and a `default:` that holds a second `case (funct3)`. Give every `case` a `default`, so there's no latch.
hint: The add/sub line: `3'b000: if (funct7b5 & opb5) ALUControl = 3'b001; else ALUControl = 3'b000;`
Write `aludec` with inputs `ALUOp` (2 bits), `funct3` (3 bits), `funct7b5` and `opb5`, and the 3-bit output `ALUControl`. `funct7b5` is funct7 bit 5 and `opb5` is opcode bit 5: the two bits that tell subtract from add in the rules above.

~~~starter
// Write the module aludec here, from scratch.
// Inputs: ALUOp (2 bits), funct3 (3 bits), funct7b5, opb5.
// Output: ALUControl (3 bits).
~~~
~~~check
logic [1:0] ALUOp; logic [2:0] funct3, ALUControl; logic funct7b5, opb5;
aludec dut(.ALUOp(ALUOp), .funct3(funct3), .funct7b5(funct7b5), .opb5(opb5), .ALUControl(ALUControl));
initial begin
  ALUOp = 2'b00; funct3 = 3'b111; funct7b5 = 1; opb5 = 1; #1 `CHECK("ALUOp 00 (lw, sw): add", ALUControl, 3'b000)
  ALUOp = 2'b01; #1 `CHECK("ALUOp 01 (beq): subtract", ALUControl, 3'b001)
  ALUOp = 2'b10; funct3 = 3'b000; funct7b5 = 0; opb5 = 1; #1 `CHECK("add", ALUControl, 3'b000)
  funct7b5 = 1; opb5 = 1; #1 `CHECK("sub", ALUControl, 3'b001)
  funct7b5 = 1; opb5 = 0; #1 `CHECK("addi with immediate bit 30 set: still add", ALUControl, 3'b000)
  funct3 = 3'b010; funct7b5 = 0; #1 `CHECK("slt", ALUControl, 3'b101)
  funct3 = 3'b110; #1 `CHECK("or", ALUControl, 3'b011)
  funct3 = 3'b111; #1 `CHECK("and", ALUControl, 3'b010)
  $finish;
end
~~~
~~~solution
module aludec(input  logic [1:0] ALUOp,
              input  logic [2:0] funct3,
              input  logic       funct7b5, opb5,
              output logic [2:0] ALUControl);
  always_comb
    case (ALUOp)
      2'b00:   ALUControl = 3'b000;              // add
      2'b01:   ALUControl = 3'b001;              // subtract
      default: case (funct3)
        3'b000:  if (funct7b5 & opb5) ALUControl = 3'b001;   // sub
                 else                 ALUControl = 3'b000;   // add, addi
        3'b010:  ALUControl = 3'b101;            // slt
        3'b110:  ALUControl = 3'b011;            // or
        3'b111:  ALUControl = 3'b010;            // and
        default: ALUControl = 3'b000;
      endcase
    endcase
endmodule
~~~
```

## Step 4: How fast is it?

**The formula.** A program's run time is three numbers multiplied:

**Execution time = (number of instructions) × CPI × Tc**

- **CPI** is the average number of clock cycles per instruction. **Tc** is the clock period, and the frequency is f = 1/Tc.
- A faster clock alone proves nothing. A 4 GHz CPU with CPI 2.5 takes 0.625 ns per instruction. A 2.5 GHz CPU with CPI 1.2 takes 0.48 ns, so it wins.
- Count the instructions that actually *run*: a loop of 10 passes counts its body 10 times.

**Single-cycle speed.** CPI is 1, but the clock period must fit the slowest instruction, `lw`, which goes through every part one after another. With the course's delays:

| Part | Delay | Time so far |
|---|---|---|
| PC clock-to-Q | 40 ps | 40 ps |
| instruction memory | 200 ps | 240 ps |
| register file read | 100 ps | 340 ps |
| ALU | 120 ps | 460 ps |
| data memory | 200 ps | 660 ps |
| result mux | 30 ps | 690 ps |
| register file setup | 60 ps | 750 ps |

So **Tc = 750 ps**. Every instruction gets 750 ps, even a fast one like `add`, which needs only 580 ps.

```quiz
A program runs 2 billion instructions on the single-cycle processor (CPI = 1, Tc = 750 ps). How many seconds does it take? Type a number.

= 1.5
hint: Time = instructions × CPI × Tc.
hint: 2 × 10^9 × 1 × 750 × 10^-12 s.

> 2 × 10^9 × 750 × 10^-12 = 1500 × 10^-3 = 1.5 s.
```

## Step 5: The multicycle processor

**The idea.** Cut each instruction into short steps, with **one slow part per clock cycle**. Then the same hardware can be reused in different cycles.

- There's **one memory** for both instructions and data, and **one ALU**, which also works out PC + 4 and branch targets.
- Extra registers between the steps hold values from one cycle to the next (Instr, A, ALUOut, Data, OldPC).
- A **control FSM** (a Moore machine, Crash 3) steps through the cycles. Every instruction does **Fetch, then Decode**, then goes its own way depending on the opcode.
- Cycles per instruction: **`beq` 3; R-type, I-type, `sw` and `jal` 4; `lw` 5.**

**Is it faster? No.** Tc drops to about 375 ps, but the average CPI is about 4.12. So a typical instruction takes 4.12 × 375 ≈ 1545 ps, which is **slower** than single-cycle's 750 ps. The win is cheaper hardware: one memory and one ALU.

```quiz
A program runs 1000 instructions: 200 `lw`, 100 `sw`, 500 R-type and 200 `beq`. How many cycles does it take on the multicycle processor?

- [ ] 1000 cycles: each instruction takes one cycle, which is what makes the processor fast. :: That's the single-cycle processor. Multicycle instructions take 3 to 5 cycles each.
- [ ] 5000 cycles: every instruction has to wait for the slowest one, `lw`, which takes 5 cycles. :: Each instruction takes only the cycles on its own path through the FSM. Only `lw` takes 5.
- [x] 4000 cycles: 200×5 + 100×4 + 500×4 + 200×3 = 1000 + 400 + 2000 + 600.
- [ ] 3600 cycles: R-type and `beq` both take 3 cycles, and `lw` and `sw` both take 5 cycles. :: R-type takes 4 cycles (Fetch, Decode, Execute, write back) and `sw` takes 4.

> lw 5, sw 4, R-type 4, beq 3: 1000 + 400 + 2000 + 600 = 4000 cycles, so CPI = 4.0 for this mix.
```

## Step 6: Pipelining

**The idea.** Think of doing laundry: while one load dries, the next one washes. A pipeline works on several instructions at once, each in a different **stage**. There are five stages:

| Stage | Name | What it does |
|---|---|---|
| F | Fetch | reads the instruction |
| D | Decode | reads the registers and works out the control signals |
| E | Execute | the ALU |
| M | Memory | reads or writes data memory |
| W | Writeback | writes the register file |

Example: three instructions with nothing in their way. Each starts one cycle after the one before:

| Cycle | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| instruction 1 | F | D | E | M | W | | |
| instruction 2 | | F | D | E | M | W | |
| instruction 3 | | | F | D | E | M | W |

All three finish in 7 cycles, not 15.

```figure
pipeline
Press Next to move one clock cycle. Try each kind of hazard (Step 7 explains them).
```

- **Pipeline registers** between the stages carry each instruction's values and control signals along with it. Their names get the stage's letter: `RdE`, `ALUResultM`, `RegWriteW`.
- Tc is set by the slowest **stage**, not the slowest instruction, so the clock is much faster. Ideally CPI = 1.
- **n instructions take 5 + (n − 1) = n + 4 cycles** when nothing has to wait. Check: 3 instructions take 7.
- The register write must use **RdW and RegWriteW** from the Writeback stage. The instruction in Decode at that moment is a different, younger one.
- The register file is written in the first half of a cycle and read in the second half. So an instruction 3 places behind its writer reads the new value.

```quiz
Ten instructions run through the 5-stage pipeline with no hazards at all. How many cycles from the first fetch until the last instruction finishes Writeback? Type a number.

= 14
hint: n instructions take n + 4 cycles.
hint: The first instruction needs 5 cycles. Each of the other 9 finishes one cycle after the one before.

> 5 + (10 − 1) = 14 cycles. That's a CPI of 1.4 for this short program. For a long program the extra 4 hardly matters, and CPI gets close to 1.
```

## Step 7: Hazards

A **hazard** is when the next instruction can't run on schedule.

**Data hazard:** an instruction needs a register that an earlier instruction hasn't written back yet.

```asm
add s1, s2, s3      # s1 is computed in E (cycle 3) but written in W (cycle 5)
sub t0, s1, t1      # wants s1 in its E stage (cycle 4)
```

The `add` works out s1 in cycle 3 (its E), but writes it back in cycle 5 (its W). The `sub` wants s1 in cycle 4 (its E):

| Cycle | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| add s1, s2, s3 | F | D | E: s1 ready | M | W: s1 written | |
| sub t0, s1, t1 | | F | D | E: needs s1 | M | W |

- **Forwarding** fixes most of these. The result is sent straight from the M or W stage back to the ALU's input, skipping the register file. The `add`'s result exists at the end of its E, just in time for the `sub`'s E. Cost: 0 cycles.
- **The `lw` stall.** A loaded value only exists at the end of the M stage. The very next instruction needs it at the start of its E, one cycle too early. So the pipeline **stalls** for one cycle (it inserts a **bubble**, an empty slot), then forwards. Cost: 1 cycle.

**Control hazard:** a `beq` isn't decided until its E stage. By then, two more instructions behind it have already been fetched.

- The pipeline guesses "not taken" and keeps going. If the branch *is* taken (or it's a `jal`), those two wrong instructions are **flushed**: turned into bubbles. Cost: 2 cycles.
- **Branch prediction** guesses better, for example with a 2-bit counter that remembers recent outcomes, so there are fewer flushes.

**Total cycles = n + 4, plus 1 for each `lw` whose result is used by the next instruction, plus 2 for each taken branch or jump.**

**Comparing the three** (100 billion instructions, course numbers): single-cycle 75 s, multicycle 155 s, pipelined 43 s. Pipelining wins, but not by 5×, because of hazards, unequal stages, and the extra time the pipeline registers add to each stage.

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

## Step 8: Test yourself with textbook questions

These come from your textbook (DDCA) unless the label says otherwise. Try each one before you open a hint. If you get most of them, go on to the practice final in Module 10.

From DDCA Exercise 7.1: "Suppose that one of the following control signals in the single-cycle RISC-V processor has a stuck-at-0 fault, meaning that the signal is always 0 regardless of its intended value. What instructions would malfunction? Why? Use the extended version of the single-cycle processor shown in Figures 7.15 and 7.16."

Use the control table in Step 3. A signal stuck at 0 only hurts the instructions that need a 1 there.

```quiz
From DDCA Exercise 7.1 (a): **RegWrite** stuck at 0. What instructions would malfunction? Tick every one.

- [x] `lw` (load word, I-type)
- [ ] `sw` (store word, S-type) :: `sw` has RegWrite = 0 already, so forcing 0 changes nothing.
- [x] `add` (the plain R-type add)
- [x] `sub`, `and`, `or` or `slt` (R-type)
- [ ] `beq` (branch if equal, B-type) :: `beq` has RegWrite = 0 already.
- [x] `addi` (add immediate, I-type)
- [x] `jal` (jump and link, J-type)

> Every instruction that writes a register (`lw`, R-type, `addi`, `jal`) loses its write. `sw` and `beq` have RegWrite = 0 anyway. The book: "lw, addi, jal, and R-type instructions: WE3 will be 0, so no data will be written to the Register File."
```

```quiz
From DDCA Exercise 7.1 (j): **ALUSrc** stuck at 0. What instructions would malfunction? Tick every one.

- [x] `lw` (load word, I-type)
- [x] `sw` (store word, S-type)
- [ ] `add` (the plain R-type add) :: R-type has ALUSrc = 0 already.
- [ ] `sub`, `and`, `or` or `slt` (R-type) :: R-type has ALUSrc = 0 already.
- [ ] `beq` (branch if equal, B-type) :: `beq` has ALUSrc = 0 already.
- [x] `addi` (add immediate, I-type)
- [ ] `jal` (jump and link, J-type) :: `jal` doesn't use the ALU result.

> The ALU's second input would always be RD2. `lw` and `sw` need the offset for their address and `addi` needs its constant. The book: "lw, sw, and addi (and other I-type ALU instructions)".
```

```quiz
From DDCA Exercise 7.1 (i): **PCSrc** stuck at 0. What instructions would malfunction? Tick every one.

- [ ] `lw` (load word, I-type) :: `lw` has PCSrc = 0 already.
- [ ] `sw` (store word, S-type) :: `sw` has PCSrc = 0 already.
- [ ] `add` (the plain R-type add) :: R-type has PCSrc = 0 already.
- [ ] `sub`, `and`, `or` or `slt` (R-type) :: R-type has PCSrc = 0 already.
- [x] `beq` (branch if equal, B-type)
- [ ] `addi` (add immediate, I-type) :: `addi` has PCSrc = 0 already.
- [x] `jal` (jump and link, J-type)

> The PC would always take PC + 4. A taken `beq` and every `jal` need PCTarget, so they fail. A `beq` that isn't taken works either way. The book: "beq and jal: PCPlus4 will always be selected as PCNext instead of the new PCTarget."
```

Now change the processor. DDCA Exercise 7.3 asks you to add new instructions to the single-cycle processor. Part (d) is `bne rs1, rs2, offset`, which branches when the registers are *different*. It is a B-type instruction like `beq`, with funct3 = 001 instead of 000. The main decoder reads only `op`, so `bne` already gets the `beq` row (ImmSrc = 10, Branch = 1, ALUOp = 01) and the ALU subtracts. What has to change is how Zero is used. For `beq` a branch is taken when Zero = 1. For `bne` it is taken when Zero = 0. funct3's lowest bit, `instr[12]`, tells them apart (0 for `beq`, 1 for `bne`). Work out the new PCSrc equation.

```code
title: Based on DDCA Exercises 7.3(d) and 7.9: add bne
lang: sv
hint: Press Check. With the starter `bne` never branches when the registers differ.
hint: A `beq` is taken when Zero is 1, a `bne` when Zero is 0. XOR Zero with `instr[12]` to flip the meaning for `bne`.
hint: `assign PCSrc = (Branch & (Zero ^ instr[12])) | Jump;`
Based on DDCA Exercise 7.9 (HDL for one Exercise 7.3 instruction). Change one line of `control_unit` so that it also runs `bne`. `main_dec` and `alu_dec` are given and don't change.

~~~starter
module main_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, Branch, Jump,
                output logic [1:0] ImmSrc, ResultSrc, ALUOp);
  always_comb begin
    RegWrite = 0; MemWrite = 0; Branch = 0; Jump = 0;
    ImmSrc = 2'b00; ALUSrc = 0; ResultSrc = 2'b00; ALUOp = 2'b00;
    case (op)
      7'd3:  begin RegWrite = 1; ALUSrc = 1; ResultSrc = 2'b01; end            // lw
      7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end               // sw
      7'd51: begin RegWrite = 1; ALUOp = 2'b10; end                            // R-type
      7'd99: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end              // beq
      7'd19: begin RegWrite = 1; ALUSrc = 1; ALUOp = 2'b10; end                // I-type ALU
      7'd111: begin RegWrite = 1; ImmSrc = 2'b11; ResultSrc = 2'b10; Jump = 1; end   // jal
      default: ;
    endcase
  end
endmodule

module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30] & instr[5];
  always_comb
    case (ALUOp)
      2'b00: ALUControl = 3'b000;
      2'b01: ALUControl = 3'b001;
      default:
        case (instr[14:12])
          3'b000:  ALUControl = sub ? 3'b001 : 3'b000;
          3'b010:  ALUControl = 3'b101;
          3'b110:  ALUControl = 3'b011;
          3'b111:  ALUControl = 3'b010;
          default: ALUControl = 3'b000;
        endcase
    endcase
endmodule

module control_unit(input  logic [31:0] instr,
                    input  logic        Zero,
                    output logic        RegWrite, ALUSrc, MemWrite, PCSrc,
                    output logic [1:0]  ImmSrc, ResultSrc,
                    output logic [2:0]  ALUControl);
  logic Branch, Jump;
  logic [1:0] ALUOp;
  main_dec md(.op(instr[6:0]), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
              .Branch(Branch), .Jump(Jump), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUOp(ALUOp));
  alu_dec ad(.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl));
  assign PCSrc = (Branch & Zero) | Jump;
endmodule

~~~
~~~check
logic [31:0] instr; logic Zero, RegWrite, ALUSrc, MemWrite, PCSrc; logic [1:0] ImmSrc, ResultSrc; logic [2:0] ALUControl;
control_unit dut(.instr(instr), .Zero(Zero), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
                 .PCSrc(PCSrc), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUControl(ALUControl));
initial begin
  instr = 32'h00729463; Zero = 0; #1 `CHECK("00729463 bne x5,x7,+8, registers differ (Zero = 0): PCSrc", PCSrc, 1'b1)
  `CHECK("00729463 bne: ALUControl = subtract", ALUControl, 3'b001)
  instr = 32'h00729463; Zero = 1; #1 `CHECK("00729463 bne x5,x7,+8, registers equal (Zero = 1): PCSrc", PCSrc, 1'b0)
  instr = 32'h00728463; Zero = 1; #1 `CHECK("00728463 beq x5,x7,+8, registers equal (Zero = 1): PCSrc", PCSrc, 1'b1)
  instr = 32'h00728463; Zero = 0; #1 `CHECK("00728463 beq x5,x7,+8, registers differ (Zero = 0): PCSrc", PCSrc, 1'b0)
  instr = 32'h00210063; Zero = 1; #1 `CHECK("00210063 beq x2,x2,0 (the test program's loop): PCSrc", PCSrc, 1'b1)
  instr = 32'h008001EF; Zero = 0; #1 `CHECK("008001EF jal: PCSrc", PCSrc, 1'b1)
  instr = 32'h008001EF; Zero = 1; #1 `CHECK("008001EF jal, Zero = 1: PCSrc", PCSrc, 1'b1)
  instr = 32'hFFC4A303; Zero = 0; #1 `CHECK("FFC4A303 lw (no branch), Zero = 0: PCSrc", PCSrc, 1'b0)
  instr = 32'hFFC4A303; Zero = 1; #1 `CHECK("FFC4A303 lw (no branch), Zero = 1: PCSrc", PCSrc, 1'b0)
  instr = 32'h00B51863; Zero = 0; #1 `CHECK("00B51863 bne x10,x11,16, registers differ: PCSrc", PCSrc, 1'b1)
  `CHECK("00B51863 bne: ImmSrc = 10", ImmSrc, 2'b10)  `CHECK("00B51863 bne: RegWrite", RegWrite, 1'b0)
  instr = 32'h00B50863; Zero = 1; #1 `CHECK("00B50863 beq x10,x11,16, registers equal: PCSrc", PCSrc, 1'b1)
  $finish;
end
~~~
~~~solution
module main_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, Branch, Jump,
                output logic [1:0] ImmSrc, ResultSrc, ALUOp);
  always_comb begin
    RegWrite = 0; MemWrite = 0; Branch = 0; Jump = 0;
    ImmSrc = 2'b00; ALUSrc = 0; ResultSrc = 2'b00; ALUOp = 2'b00;
    case (op)
      7'd3:  begin RegWrite = 1; ALUSrc = 1; ResultSrc = 2'b01; end            // lw
      7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end               // sw
      7'd51: begin RegWrite = 1; ALUOp = 2'b10; end                            // R-type
      7'd99: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end              // beq
      7'd19: begin RegWrite = 1; ALUSrc = 1; ALUOp = 2'b10; end                // I-type ALU
      7'd111: begin RegWrite = 1; ImmSrc = 2'b11; ResultSrc = 2'b10; Jump = 1; end   // jal
      default: ;
    endcase
  end
endmodule

module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30] & instr[5];
  always_comb
    case (ALUOp)
      2'b00: ALUControl = 3'b000;
      2'b01: ALUControl = 3'b001;
      default:
        case (instr[14:12])
          3'b000:  ALUControl = sub ? 3'b001 : 3'b000;
          3'b010:  ALUControl = 3'b101;
          3'b110:  ALUControl = 3'b011;
          3'b111:  ALUControl = 3'b010;
          default: ALUControl = 3'b000;
        endcase
    endcase
endmodule

module control_unit(input  logic [31:0] instr,
                    input  logic        Zero,
                    output logic        RegWrite, ALUSrc, MemWrite, PCSrc,
                    output logic [1:0]  ImmSrc, ResultSrc,
                    output logic [2:0]  ALUControl);
  logic Branch, Jump;
  logic [1:0] ALUOp;
  main_dec md(.op(instr[6:0]), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
              .Branch(Branch), .Jump(Jump), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUOp(ALUOp));
  alu_dec ad(.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl));
  assign PCSrc = (Branch & (Zero ^ instr[12])) | Jump;   // bne: funct3[0] = 1
endmodule

~~~
```

From DDCA Exercise 7.23: "How many cycles are required to run the following program on the multicycle RISC-V processor? What is the CPI of this program?" Exercise 7.24 says: "Repeat Exercise 7.23 for the following program."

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

The textbook has no official solution for this one; the answers below were checked with a script. `j Loop` is `jal x0, Loop`.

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

```quiz
Extra practice: a made-up processor has five parts whose delays add up to 750 ps, so its single-cycle version needs 750 ps per instruction. A designer pipelines it and balances the stages so that all five take 150 ps each. Compared with the single-cycle processor, what happens to the latency of one instruction and to the throughput?

- [ ] The latency is five times better, and the throughput stays the same as the single-cycle one. :: Latency is the time for one instruction. It is 5 × 150 = 750 ps, the same as before.
- [x] The latency stays 750 ps, and the throughput is five times better, one finishing per 150 ps.
- [ ] The latency is 150 ps, because each of the stages only takes 150 ps to do its part of the work. :: One instruction passes through all five stages one after the other, so its latency is 5 × 150 = 750 ps.
- [ ] Both get five times better, because the instruction is now five times shorter than it was. :: The instruction is not shorter. It is the same work cut into pieces that overlap, so only the rate improves.

> Latency = 5 stages × 150 ps = 750 ps, the same as the single-cycle time, since balanced stages add up to the same total. Throughput is one instruction per period: 1 / 150 ps against 1 / 750 ps, five times as many. This is the ideal 5× from Question 7.1, reached only when the stages are perfectly equal.
```

```quiz
Extra practice: for each pair, which fix does the pipeline with a hazard unit use? Type one letter per pair, in order: F (forward, no lost cycle), S (stall one cycle, then forward), X (flush two instructions), N (nothing needed).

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

From DDCA Exercise 7.28: "The pipelined RISC-V processor is running the following code snippet. Which registers are being written and which are being read on the fifth cycle? Recall that the pipelined RISC-V processor has a Hazard Unit. You may assume a memory system that returns the result within one cycle."

```asm
addi s1, zero, 11     # s1 = 11
lw   s2, 25(s0)       # s2 = memory[s0+25]
add  s3, s3, s4       # s3 = s3 + s4
or   s4, s1, s2       # s4 = s1 | s2
lw   s5, 16(s2)       # s5 = memory[s2+16]
```

Count only registers an instruction really uses (a `lw` reads only rs1). The book has no solution for this one, so the answer was checked with a script.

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

From DDCA Exercise 7.34: "How many cycles are required for the pipelined RISC-V processor to issue all of the instructions for the program in Exercise 7.30? What is the CPI of the processor on this program?" (No official solution: the answer below is this course's own, checked with a script.)

"Issue" counts one cycle per instruction plus the stalls. It leaves out the 4 extra cycles the last instruction needs to leave the pipeline.

```quiz
From DDCA Exercise 7.34. How many cycles does it take to issue all six instructions, and what is the CPI? Type the cycles, then the CPI to two decimals, with a space between them.

= 8 1.33
= 8, 1.33
hint: One cycle per instruction, plus one per lw-use pair. There are two pairs.
hint: 6 + 2 = 8 cycles. CPI = 8 / 6.

> Two lw-use pairs (`lw s2` then `lw s5` reading s2; `lw s5` then `add` reading s5), so 6 + 2 = 8 cycles and CPI = 8 / 6 = 1.33. The `add` also reads s2 two instructions after `lw s2`: no stall there, because a load at distance 2 forwards from Writeback.
```

```quiz
From DDCA Question 7.3. Which pairing of a fix and its trade-off is right? Then compare your own full answer with the model answer.

- [ ] nops or reordering by the compiler: no extra hardware and no lost cycles at all. :: nops are lost cycles, and a useful instruction to move isn't always there.
- [ ] Stall in hardware on every hazard: the fastest choice, since a stall never wastes a cycle. :: A stall wastes a cycle each time, even where forwarding could have avoided it.
- [x] Forward, and stall or flush only when needed: fastest, but the most extra hardware.
- [ ] Forwarding alone: it removes every data hazard, a `lw` read by the next instruction included. :: The value from a `lw` exists only at the end of Memory, so that case still needs one stall.

> Model answer (from the textbook's solution): a hazard is when an instruction depends on the result of one that hasn't finished. A data hazard is a read of a register not yet written back; a control hazard is a fetch before the next instruction is decided. (1) The programmer or compiler inserts nops or reorders: no extra hardware, cost or power, but harder programming and lower performance. (2) The hardware stalls (or flushes for branches and jumps): little extra hardware, but cycles are lost where forwarding would do. (3) The hardware forwards from Memory or Writeback and stalls or flushes only when it can't: the best performance, but the most hardware (the hazard unit and the forwarding muxes).
```

## Recap

- The architecture is what the programmer sees; a microarchitecture is one circuit that does it. State is the PC, registers and memory.
- Single-cycle: one instruction per clock. `lw` goes PC → instruction memory → registers → ALU → data memory → register write. The muxes are ALUSrc, ResultSrc and PCSrc, with PCSrc = (Branch AND Zero) OR Jump.
- Main decoder: opcode → RegWrite, ImmSrc, ALUSrc, MemWrite, ResultSrc, Branch, ALUOp, Jump. Write enables are never don't cares.
- Time = instructions × CPI × Tc. Single-cycle: CPI 1, Tc 750 ps (the `lw` path).
- Multicycle: `beq` 3, R/I/`sw`/`jal` 4, `lw` 5 cycles. Shorter Tc, but slower overall; cheaper hardware.
- Pipelined: 5 stages, ideally n + 4 cycles, Tc = the slowest stage. Forwarding is free, a `lw` used next stalls 1, and a taken branch or `jal` flushes 2.
- You've covered the whole course. To test yourself, try the [Course review](#/m9-big-1).
