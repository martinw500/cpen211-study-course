# sw, R-type and beq on the multicycle datapath

```video
dnITBQQDmwU | DDCA Ch7 - part 8: RISC-V Multicycle Processor - Other Instructions · Sarah Harris · 5 min
```

By the end of this lesson you can run `sw`, an R-type instruction and `beq` through the multicycle datapath cycle by cycle, and explain why the branch target is computed before the processor even knows the instruction is a branch.

All three start with the same two cycles as `lw` in [lw, cycle by cycle](#/m7-multi-2): Fetch (Instr and OldPC load, PC gets PC + 4) and Decode (A and WriteData catch the two register values, ALUOut catches OldPC + ImmExt). Only what comes after Decode differs. The example is the rest of Lecture 19's program, run right after the `lw`:

```text
 0x1004   sw  x6, 8(x9)       0x0064A423
 0x1008   or  x4, x5, x6      0x0062E233
 0x100C   beq x4, x4, L7      0xFE420AE3     (L7 = 0x1000, offset -12)
 before:  x9 = 0x00002004, x6 = 10 (from the lw), x5 = 6
```

## Step 1: sw: four cycles, memory written at the last edge

In Decode, the second register port reads rs2 = x6 (`Instr[24:20]` = 6), and **WriteData** catches 10 at edge 2. That's where the register's name comes from: it holds the data a store writes. MemAdr is the same as for `lw`: ALUOut ← A + ImmExt = 0x2004 + 8 = 0x200C (ImmExt is the S-type immediate here, built from two pieces of the word as in [I-type and S-type](#/m5-enc-3)).

The fourth cycle, **MemWrite**, sets ResultSrc = 00 and AdrSrc = 1 so the address goes from ALUOut through Result to Adr, exactly as in MemRead. WriteData is wired to the memory's write-data input WD. The control signal **MemWrite = 1** tells the memory to store. Like a register file, the memory writes only at a rising edge: memory[0x200C] becomes 10 at edge 4.

```text
 after edge   state      PC          OldPC       A           WriteData   ALUOut      memory[0x200C]
 1            Fetch      0x00001008  0x00001004  -           -           0x00001008  old
 2            Decode     0x00001008  0x00001004  0x00002004  10          0x0000100C  old
 3            MemAdr     0x00001008  0x00001004  0x00002004  10          0x0000200C  old
 4            MemWrite   0x00001008  0x00001004  0x00002004  10          -           10
```

`sw` writes no register, so it needs no fifth cycle: after edge 4 the next Fetch starts.

```quiz
At which rising edge does `sw x6, 8(x9)` change memory[0x200C]?

- [x] Edge 4, at the end of the MemWrite cycle, when MemWrite = 1.
- [ ] Edge 3, because that is when the address 0x200C is computed. :: At edge 3 the address only reaches ALUOut. The memory gets it through Result and Adr during cycle 4.
- [ ] Edge 2, because that is when x6's value 10 is read into WriteData. :: Edge 2 is when the data is caught. The address isn't known until a cycle later.
- [ ] In the middle of cycle 4, as soon as MemWrite rises and the address arrives. :: The memory writes at a rising edge, as the register file does. MemWrite only enables that edge.

> Cycle 4 is the first cycle in which both things the memory needs are steady at its inputs: the address (from ALUOut, caught at edge 3) and the data (from WriteData, caught at edge 2). MemWrite = 1 during that cycle, and the write happens at the edge that ends it, edge 4.
```

Something must make each control signal 1 in the right cycle. For a machine that only ran stores, a 2-bit counter ([Shift registers and counters](#/m3-reg-5)) would do: it counts 0, 1, 2, 3 (Fetch, Decode, MemAdr, MemWrite) and the outputs depend only on the count. Lesson 4 replaces it with the real control FSM, because other instructions take other numbers of cycles.

```code
title: A store-only sequencer
lang: sv
hint: Press Check. The starter raises MemWrite in cycle 2 (MemAdr), the moment the address is computed. ALUOut doesn't hold it yet.
hint: `cyc` is 0 in Fetch, 1 in Decode, 2 in MemAdr and 3 in MemWrite. AdrSrc picks Result only in MemWrite. MemWrite is 1 only in MemWrite.
hint: `assign AdrSrc = (cyc == 2'd3);` and `assign MemWrite = (cyc == 2'd3);`
`sw_timing` counts the four cycles of a store. IRWrite is done. Fix `AdrSrc` and `MemWrite`. The check doesn't test AdrSrc in Decode and MemAdr, where nothing reads memory, but MemWrite is tested in every cycle: a stray write enable would corrupt memory.

~~~starter
module sw_timing(input  logic       clk, reset,
                 output logic       IRWrite, AdrSrc, MemWrite,
                 output logic [1:0] cyc);
  always_ff @(posedge clk)
    if (reset) cyc <= 2'd0;
    else       cyc <= cyc + 2'd1;
  assign IRWrite  = (cyc == 2'd0);
  assign AdrSrc   = (cyc == 2'd2);
  assign MemWrite = (cyc == 2'd2);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, IRWrite, AdrSrc, MemWrite; logic [1:0] cyc;
sw_timing dut(.clk(clk), .reset(reset), .IRWrite(IRWrite), .AdrSrc(AdrSrc), .MemWrite(MemWrite), .cyc(cyc));
initial begin
  reset = 1; @(posedge clk); #1 reset = 0;
  for (int k = 0; k < 2; k++) begin
    `CHECK($sformatf("store %0d, Fetch: AdrSrc (PC)", k+1), AdrSrc, 1'b0)
    `CHECK($sformatf("store %0d, Fetch: MemWrite", k+1), MemWrite, 1'b0)
    @(posedge clk); #1
    `CHECK($sformatf("store %0d, Decode: MemWrite", k+1), MemWrite, 1'b0)
    @(posedge clk); #1
    `CHECK($sformatf("store %0d, MemAdr: MemWrite (the address isn't in ALUOut yet)", k+1), MemWrite, 1'b0)
    @(posedge clk); #1
    `CHECK($sformatf("store %0d, MemWrite cycle: AdrSrc (Result)", k+1), AdrSrc, 1'b1)
    `CHECK($sformatf("store %0d, MemWrite cycle: MemWrite", k+1), MemWrite, 1'b1)
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module sw_timing(input  logic       clk, reset,
                 output logic       IRWrite, AdrSrc, MemWrite,
                 output logic [1:0] cyc);
  always_ff @(posedge clk)
    if (reset) cyc <= 2'd0;
    else       cyc <= cyc + 2'd1;
  assign IRWrite  = (cyc == 2'd0);
  assign AdrSrc   = (cyc == 2'd3);
  assign MemWrite = (cyc == 2'd3);
endmodule
~~~
```

## Step 2: R-type: ExecuteR, then ALUWB

`or x4, x5, x6` uses both register values as ALU inputs. After Decode, A = x5 = 6 and WriteData = x6 = 10. (For an R-type, "WriteData" is just rs2's value. The register keeps its name from `sw`.)

- **ExecuteR** (cycle 3): **ALUSrcA = 10** (A), **ALUSrcB = 00** (WriteData), ALUOp = 10, so the ALU decoder from [The ALU decoder](#/m7-ctrl-2) looks at funct3 and picks OR (ALUControl = 011). 6 | 10 = 0110 | 1010 = 1110 = 14, and ALUOut catches 14 at edge 3.
- **ALUWB** (cycle 4): **ResultSrc = 00** puts ALUOut on Result, A3 = rd = 4 and **RegWrite = 1**. x4 becomes 14 at edge 4.

```text
 after edge   state      PC          A    WriteData   ALUOut       x4
 1            Fetch      0x0000100C  -    -           0x0000100C   old
 2            Decode     0x0000100C  6    10          -            old
 3            ExecuteR   0x0000100C  6    10          14           old
 4            ALUWB      0x0000100C  6    10          -            14
```

Decode still computed OldPC + ImmExt into ALUOut, but an R-type has no immediate, so that sum is meaningless. ExecuteR overwrites it.

The ALU itself is the `alu` from [Comparing with flags, and SLT](#/m4-alu-4) (`000` add, `001` sub, `010` AND, `011` OR, `101` SLT). A branch will need its Zero flag, `~|ALUResult`, as in [The flags N, Z, C and V](#/m4-alu-3).

```quiz
During cycle 4 (ALUWB) of `or x4, x5, x6`, what value is on Result, the bus that goes to the register file? Type it in decimal.

= 14
hint: ALUWB sets ResultSrc = 00. Which register does that pick, and what did it catch at edge 3?
hint: ALUOut caught 6 | 10 at the end of ExecuteR.

> ResultSrc = 00 puts ALUOut on Result, and ALUOut caught 6 | 10 = 14 at edge 3. The register file writes it into x4 at edge 4. During ALUWB the ALU's own output is something else again (its inputs aren't set), which is why the value had to be in ALUOut.
```

```code
title: The ALU with both input muxes
lang: sv
hint: Press Check. The starter's SrcB mux has no WriteData input, so ExecuteR ORs A with the immediate, and its Zero is inverted.
hint: SrcB: 00 WriteData, 01 ImmExt, 10 the constant 4. Zero is 1 when every bit of ALUResult is 0.
hint: `case (ALUSrcB) 2'b00: SrcB = WriteData; 2'b01: SrcB = ImmExt; default: SrcB = 32'd4; endcase` and `assign Zero = ~|ALUResult;`
`alu_mc` puts the two muxes in front of the course's `alu` (given, don't change it). Fix the SrcB mux and `Zero`.

~~~starter
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule

module alu_mc(input  logic [1:0]  ALUSrcA, ALUSrcB,
              input  logic [2:0]  ALUControl,
              input  logic [31:0] PC, OldPC, A, WriteData, ImmExt,
              output logic [31:0] ALUResult,
              output logic        Zero);
  logic [31:0] SrcA, SrcB;
  always_comb
    case (ALUSrcA)
      2'b00:   SrcA = PC;
      2'b01:   SrcA = OldPC;
      default: SrcA = A;
    endcase
  assign SrcB = (ALUSrcB == 2'b10) ? 32'd4 : ImmExt;
  alu #(32) u(.a(SrcA), .b(SrcB), .alucontrol(ALUControl), .result(ALUResult));
  assign Zero = |ALUResult;
endmodule
~~~
~~~check
logic [1:0] ALUSrcA, ALUSrcB; logic [2:0] ALUControl;
logic [31:0] PC, OldPC, A, WriteData, ImmExt, ALUResult; logic Zero;
alu_mc dut(.ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .ALUControl(ALUControl), .PC(PC), .OldPC(OldPC),
           .A(A), .WriteData(WriteData), .ImmExt(ImmExt), .ALUResult(ALUResult), .Zero(Zero));
initial begin
  PC = 32'h0000100C; OldPC = 32'h00001008; A = 32'd6; WriteData = 32'd10; ImmExt = 32'd6;
  ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUControl = 3'b011; #1
  `CHECK("or x4,x5,x6 ExecuteR: A | WriteData = 6 | 10", ALUResult, 32'd14)
  `CHECK("or x4,x5,x6 ExecuteR: Zero", Zero, 1'b0)
  ALUControl = 3'b001; #1
  `CHECK("a sub in ExecuteR: 6 - 10", ALUResult, 32'hFFFFFFFC)
  PC = 32'h00001010; OldPC = 32'h0000100C; A = 32'd14; WriteData = 32'd14; ImmExt = 32'hFFFFFFF4;
  ALUSrcA = 2'b00; ALUSrcB = 2'b10; ALUControl = 3'b000; #1
  `CHECK("PC + 4 (Fetch settings)", ALUResult, 32'h00001014)
  ALUSrcA = 2'b01; ALUSrcB = 2'b01; ALUControl = 3'b000; #1
  `CHECK("beq x4,x4,L7 Decode: OldPC + ImmExt = target", ALUResult, 32'h00001000)
  ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUControl = 3'b001; #1
  `CHECK("beq x4,x4,L7 BEQ: 14 - 14", ALUResult, 32'd0)
  `CHECK("beq x4,x4,L7 BEQ: Zero (equal)", Zero, 1'b1)
  WriteData = 32'd6; #1
  `CHECK("beq with x4=14, x5=6: Zero (not equal)", Zero, 1'b0)
  $finish;
end
~~~
~~~solution
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule

module alu_mc(input  logic [1:0]  ALUSrcA, ALUSrcB,
              input  logic [2:0]  ALUControl,
              input  logic [31:0] PC, OldPC, A, WriteData, ImmExt,
              output logic [31:0] ALUResult,
              output logic        Zero);
  logic [31:0] SrcA, SrcB;
  always_comb
    case (ALUSrcA)
      2'b00:   SrcA = PC;
      2'b01:   SrcA = OldPC;
      default: SrcA = A;
    endcase
  always_comb
    case (ALUSrcB)
      2'b00:   SrcB = WriteData;
      2'b01:   SrcB = ImmExt;
      default: SrcB = 32'd4;
    endcase
  alu #(32) u(.a(SrcA), .b(SrcB), .alucontrol(ALUControl), .result(ALUResult));
  assign Zero = ~|ALUResult;
endmodule
~~~
```

## Step 3: beq: the target is computed "just in case"

A `beq` needs two answers: are rs1 and rs2 equal (subtract, look at Zero), and where would it jump (PC + offset)? There is one ALU. Look at what it does in each cycle:

```text
 cycle 1  Fetch    PC + 4                 needed by every instruction
 cycle 2  Decode   free!                  the control doesn't know the instruction yet
 cycle 3  ...      rs1 - rs2              needs A and WriteData, caught at edge 2
```

The compare can't happen before cycle 3, because A and WriteData get the register values only at edge 2. If the target were computed after the compare, `beq` would need a fourth cycle. So the designers put the target in the only free slot, Decode, for *every* instruction. In the lecture's words: "We're always going to compute the destination as if it was a branch just in case." For a `lw` or an `or` the sum is thrown away. That costs nothing, because the ALU would otherwise sit idle.

One problem: the target is the address of the *branch* plus the offset, and by Decode the PC has already moved on (edge 1 made it PC + 4). That's what OldPC is for. For `beq x4, x4, L7` at 0x100C:

```text
 during Decode:   PC = 0x00001010 (already + 4)     OldPC = 0x0000100C
                  ImmExt = 0xFFFFFFF4 (-12, the B-type immediate)
                  ALUResult = OldPC + ImmExt = 0x0000100C - 12 = 0x00001000   -> ALUOut at edge 2
 with PC instead: 0x00001010 - 12 = 0x00001004, one instruction too far
```

```quiz
Decode computes OldPC + ImmExt into ALUOut before the control logic knows whether the word is a branch. Why is that a good design?

- [ ] Branches are the most common instruction, so it pays to prepare for them early. :: Branches are about one in eight instructions in the lecture's mix. The reason is the free ALU, not how common branches are.
- [ ] The control must see the target address to decide which state comes after Decode. :: The next state depends only on the opcode, never on the target.
- [x] The ALU is idle in Decode anyway, and doing it there saves `beq` a whole cycle.
- [ ] Every instruction needs PC + offset, so computing it once in Decode avoids doing it again. :: Only branches (and `jal`, Lesson 5) use it. For the others it's thrown away.

> The ALU has nothing to do in Decode, because the register values aren't in A and WriteData yet. Using that slot for the target means BEQ can compare and pick the target in the same cycle, so `beq` takes 3 cycles instead of 4. When the instruction isn't a branch, the wasted add costs nothing: no extra cycle, no extra hardware.
```

```code
title: The target, with the PC already moved
lang: sv
hint: Press Check. The starter adds the offset to the PC, which edge 1 already moved to the next instruction, so every target is 4 too far.
hint: Use OldPC, the address of the branch itself. The B-type offset is `{{20{Instr[31]}}, Instr[7], Instr[30:25], Instr[11:8], 1'b0}` ([Branches, jumps and lui](#/m5-enc-4)).
hint: `assign Target = OldPC + {{20{Instr[31]}}, Instr[7], Instr[30:25], Instr[11:8], 1'b0};`
Fix `beq_target`: what the ALU computes during Decode for a `beq`. The inputs are the values the registers hold during Decode.

~~~starter
module beq_target(input  logic [31:0] Instr, PC, OldPC,
                  output logic [31:0] Target);
  assign Target = PC + {{20{Instr[31]}}, Instr[7], Instr[30:25], Instr[11:8], 1'b0};
endmodule
~~~
~~~check
logic [31:0] Instr, PC, OldPC, Target;
beq_target dut(.Instr(Instr), .PC(PC), .OldPC(OldPC), .Target(Target));
initial begin
  Instr = 32'hFE420AE3; OldPC = 32'h0000100C; PC = 32'h00001010; #1
  `CHECK("FE420AE3 beq x4,x4,-12 at 0x100C", Target, 32'h00001000)
  Instr = 32'h02728863; OldPC = 32'h00000018; PC = 32'h0000001C; #1
  `CHECK("02728863 beq x5,x7,+48 at 0x18", Target, 32'h00000048)
  Instr = 32'h00020463; OldPC = 32'h00000020; PC = 32'h00000024; #1
  `CHECK("00020463 beq x4,x0,+8 at 0x20", Target, 32'h00000028)
  Instr = 32'h00210063; OldPC = 32'h00000050; PC = 32'h00000054; #1
  `CHECK("00210063 beq x2,x2,0 at 0x50 (loops on itself)", Target, 32'h00000050)
  $finish;
end
~~~
~~~solution
module beq_target(input  logic [31:0] Instr, PC, OldPC,
                  output logic [31:0] Target);
  assign Target = OldPC + {{20{Instr[31]}}, Instr[7], Instr[30:25], Instr[11:8], 1'b0};
endmodule
~~~
```

```quiz
Someone suggests dropping OldPC. In Decode the PC always holds this instruction's address + 4, so why not have the ALU compute PC − 4 + ImmExt? What is wrong with that?

- [ ] PC − 4 points to the wrong place after a taken branch, since the PC just jumped there. :: In Decode the PC always holds OldPC + 4, because Fetch loaded it with PC + 4 one edge earlier. The number would be right.
- [ ] Subtracting is slower than adding, so the Decode cycle would set a longer Tc. :: The ALU subtracts with the same adder (`a + ~b + 1`), so it takes the same time.
- [ ] The register file uses the PC during Decode, so the ALU can't read it then. :: The register file is addressed by the instruction's fields, not the PC. One register can feed many inputs.
- [x] It is two additions in one cycle, and there is only one ALU to do them.

> The number would be right, but PC − 4 + ImmExt is two operations, and the one ALU does one per cycle. Doing both in one cycle needs a second adder, the very hardware this design set out to remove. Doing them in two cycles makes `beq` take 4 cycles. OldPC costs only 32 flip-flops that load at the same edge as `Instr`.
```

## Step 4: BEQ: compare, and maybe load the PC

The third cycle of `beq`, called **BEQ**, sets ALUSrcA = 10 (A), ALUSrcB = 00 (WriteData) and ALUOp = 01, so the ALU subtracts: 14 − 14 = 0, and Zero = 1. At the same time **ResultSrc = 00** puts ALUOut, the target from Decode, on Result, which is the PC's input.

Whether the PC loads it depends on Zero. The FSM raises a signal **Branch** in this state, and one AND-OR gate makes the PC's enable:

~~~systemverilog
assign PCWrite = PCUpdate | (Branch & Zero);
~~~

PCUpdate is the FSM's "always write the PC" (Fetch). Branch & Zero is "write it only if equal". Zero goes straight into that gate, not into the FSM. If the registers differ, PCWrite = 0 and the PC keeps the PC + 4 it got at edge 1. Both outcomes are ready: the lecture says "both sides of the branch address are ready".

```text
 after edge   state     PC          OldPC       A    WriteData   ALUOut
 1            Fetch     0x00001010  0x0000100C  -    -           0x00001010
 2            Decode    0x00001010  0x0000100C  14   14          0x00001000   (the target)
 3            BEQ       0x00001000  0x0000100C  14   14          0x00000000   (14 - 14)
```

Look at cycle 3: ALUOut is *read* (its 0x1000 goes to the PC) and *written* (it catches 14 − 14 = 0) in the same cycle. There's no conflict. All cycle long ALUOut shows what it caught at edge 2, and at edge 3 the PC and ALUOut both load at the same instant.

```quiz
`beq x4, x5, +8` (0x00520463) is at 0x1000, with x4 = 14 and x5 = 6. What does the PC hold after edge 3, the end of the BEQ cycle? Type 8 hex digits.

= 0x00001004
= 00001004
hint: Is the branch taken? Compare x4 and x5.
hint: Not taken means PCWrite = 0 in BEQ. What did the PC get at edge 1?

> 14 − 6 = 8, so Zero = 0 and PCWrite = Branch & Zero = 0 in BEQ: the PC doesn't load. It keeps 0x1004, the PC + 4 it took at the end of Fetch. Nothing has to "undo" anything for a branch that isn't taken. (Taken, the PC would get 0x1000 + 8 = 0x00001008 from ALUOut.)
```

```code
title: The PC's write enable
lang: sv
hint: Press Check. The starter writes the PC only in Fetch (PCUpdate), so a taken branch never jumps.
hint: The PC loads when PCUpdate is 1, or when Branch is 1 and Zero is 1.
hint: `assign PCWrite = PCUpdate | (Branch & Zero);`
`pc_branch` is the PC register, which loads `Result` when `PCWrite` = 1. Fix `PCWrite`. The check runs a taken and a not-taken `beq`, playing the rest of the datapath.

~~~starter
module pc_branch(input  logic        clk, reset, PCUpdate, Branch, Zero,
                 input  logic [31:0] Result,
                 output logic [31:0] PC);
  logic PCWrite;
  assign PCWrite = PCUpdate;
  always_ff @(posedge clk)
    if (reset)        PC <= 32'h0000100C;
    else if (PCWrite) PC <= Result;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, PCUpdate, Branch, Zero; logic [31:0] Result, PC;
pc_branch dut(.clk(clk), .reset(reset), .PCUpdate(PCUpdate), .Branch(Branch), .Zero(Zero),
              .Result(Result), .PC(PC));
initial begin
  reset = 1; PCUpdate = 0; Branch = 0; Zero = 0; Result = 0;
  @(posedge clk); #1 reset = 0;
  // beq x4,x4,L7 at 0x100C: taken
  PCUpdate = 1; Result = 32'h00001010; Zero = 0;              // Fetch: Result = PC + 4
  @(posedge clk); #1 `CHECK("beq x4,x4,L7 after Fetch: PC", PC, 32'h00001010)
  PCUpdate = 0; Result = 32'h00001010; Zero = 0;              // Decode: Result = ALUOut (old)
  @(posedge clk); #1 `CHECK("beq x4,x4,L7 after Decode: PC holds", PC, 32'h00001010)
  Branch = 1; Result = 32'h00001000; Zero = 1;                // BEQ: 14 - 14, Result = target
  @(posedge clk); #1 `CHECK("beq x4,x4,L7 after BEQ (taken): PC = target", PC, 32'h00001000)
  // beq x4,x5,+8 at 0x1000: not taken
  Branch = 0; PCUpdate = 1; Result = 32'h00001004; Zero = 0;  // Fetch
  @(posedge clk); #1 `CHECK("beq x4,x5,+8 after Fetch: PC", PC, 32'h00001004)
  PCUpdate = 0; Result = 32'h00001008; Zero = 1;              // Decode: ResultSrc and Zero are junk here
  @(posedge clk); #1 `CHECK("beq x4,x5,+8 after Decode: PC holds (Branch=0) even though Zero=1", PC, 32'h00001004)
  Branch = 1; Result = 32'h00001008; Zero = 0;                // BEQ: 14 - 6
  @(posedge clk); #1 `CHECK("beq x4,x5,+8 after BEQ (not taken): PC keeps PC + 4", PC, 32'h00001004)
  $finish;
end
~~~
~~~solution
module pc_branch(input  logic        clk, reset, PCUpdate, Branch, Zero,
                 input  logic [31:0] Result,
                 output logic [31:0] PC);
  logic PCWrite;
  assign PCWrite = PCUpdate | (Branch & Zero);
  always_ff @(posedge clk)
    if (reset)        PC <= 32'h0000100C;
    else if (PCWrite) PC <= Result;
endmodule
~~~
```

## Step 5: Put it together

Cycle counts so far: `lw` 5, `sw` 4, R-type 4, `beq` 3.

Here is a slice that runs `or` and both kinds of `beq` through the real registers: the registers and muxes of [lw, cycle by cycle](#/m7-multi-2), the `alu`, and the two pieces from this lesson that make branches work.

```code
title: or, then a taken and a not-taken beq
lang: sv
hint: Press Check. The starter's Zero is stuck at 0 and its PCWrite ignores Branch, so no branch is ever taken.
hint: Zero is 1 when ALUResult is all zeros. PCWrite is PCUpdate, or Branch and Zero together.
hint: `assign Zero = ~|ALUResult;` and `assign PCWrite = PCUpdate | (Branch & Zero);`
In `rb_multi`, fix `Zero` and `PCWrite`. The `alu` and everything else are given. The check plays the control, memory, register file and extend unit, and runs `or x4, x5, x6` at 0x1008, `beq x4, x4, L7` (taken, to 0x1000), then `beq x4, x5, +8` at 0x1000 (not taken).

~~~starter
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule

module rb_multi(input  logic        clk, reset, AdrSrc, IRWrite, PCUpdate, Branch,
                input  logic [1:0]  ALUSrcA, ALUSrcB, ResultSrc,
                input  logic [2:0]  ALUControl,
                input  logic [31:0] ReadData, RD1, RD2, ImmExt,
                output logic [31:0] Adr, Result, PC, Instr, ALUOut);
  logic [31:0] OldPC, A, WriteData, Data, SrcA, SrcB, ALUResult;
  logic Zero, PCWrite;

  always_ff @(posedge clk)
    if (reset)        PC <= 32'h00001008;
    else if (PCWrite) PC <= Result;
  always_ff @(posedge clk)
    if (IRWrite) begin Instr <= ReadData; OldPC <= PC; end
  always_ff @(posedge clk) begin
    A <= RD1; WriteData <= RD2; ALUOut <= ALUResult; Data <= ReadData;
  end

  always_comb
    case (ALUSrcA) 2'b00: SrcA = PC; 2'b01: SrcA = OldPC; default: SrcA = A; endcase
  always_comb
    case (ALUSrcB) 2'b00: SrcB = WriteData; 2'b01: SrcB = ImmExt; default: SrcB = 32'd4; endcase
  alu #(32) u(.a(SrcA), .b(SrcB), .alucontrol(ALUControl), .result(ALUResult));
  always_comb
    case (ResultSrc) 2'b00: Result = ALUOut; 2'b01: Result = Data; default: Result = ALUResult; endcase
  assign Adr = AdrSrc ? Result : PC;

  assign Zero = 1'b0;                      // fix these two
  assign PCWrite = PCUpdate;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, AdrSrc, IRWrite, PCUpdate, Branch, RegWrite;
logic [1:0] ALUSrcA, ALUSrcB, ResultSrc; logic [2:0] ALUControl;
logic [31:0] ReadData, RD1, RD2, ImmExt, Adr, Result, PC, Instr, ALUOut;
logic [31:0] rf [31:0];
rb_multi dut(.clk(clk), .reset(reset), .AdrSrc(AdrSrc), .IRWrite(IRWrite), .PCUpdate(PCUpdate),
             .Branch(Branch), .ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc),
             .ALUControl(ALUControl), .ReadData(ReadData), .RD1(RD1), .RD2(RD2), .ImmExt(ImmExt),
             .Adr(Adr), .Result(Result), .PC(PC), .Instr(Instr), .ALUOut(ALUOut));
always_comb begin
  case (Adr)
    32'h00001000: ReadData = 32'h00520463;   // beq x4, x5, +8
    32'h00001008: ReadData = 32'h0062E233;   // or x4, x5, x6
    32'h0000100C: ReadData = 32'hFE420AE3;   // beq x4, x4, L7 (-12)
    default:      ReadData = 32'h0BADF00D;
  endcase
  RD1 = (Instr[19:15] == 0) ? 32'd0 : rf[Instr[19:15]];
  RD2 = (Instr[24:20] == 0) ? 32'd0 : rf[Instr[24:20]];
  ImmExt = {{20{Instr[31]}}, Instr[7], Instr[30:25], Instr[11:8], 1'b0};   // B-type (ImmSrc = 10)
end
always @(posedge clk) if (RegWrite && Instr[11:7] != 0) rf[Instr[11:7]] <= Result;
task automatic cyc(input logic as, irw, pcu, br, rw, input logic [1:0] sa, sb, rs, input logic [2:0] ac);
  AdrSrc = as; IRWrite = irw; PCUpdate = pcu; Branch = br; RegWrite = rw;
  ALUSrcA = sa; ALUSrcB = sb; ResultSrc = rs; ALUControl = ac;
  @(posedge clk); #1;
endtask
initial begin
  for (int i = 0; i < 32; i++) rf[i] = 32'h100 + i;
  rf[5] = 32'd6; rf[6] = 32'd10; rf[4] = 32'd99;
  reset = 1; cyc(0, 0, 0, 0, 0, 2'b00, 2'b00, 2'b00, 3'b000); reset = 0;
  // or x4, x5, x6 at 0x1008
  cyc(0, 1, 1, 0, 0, 2'b00, 2'b10, 2'b10, 3'b000);   // Fetch
  `CHECK("0062E233 or x4,x5,x6 after Fetch: PC", PC, 32'h0000100C)
  cyc(0, 0, 0, 0, 0, 2'b01, 2'b01, 2'b00, 3'b000);   // Decode
  cyc(0, 0, 0, 0, 0, 2'b10, 2'b00, 2'b00, 3'b011);   // ExecuteR, OR
  `CHECK("or x4,x5,x6 after ExecuteR: ALUOut = 6 | 10", ALUOut, 32'd14)
  cyc(0, 0, 0, 0, 1, 2'b00, 2'b00, 2'b00, 3'b000);   // ALUWB
  `CHECK("or x4,x5,x6 after ALUWB: x4", rf[4], 32'd14)
  // beq x4, x4, L7 at 0x100C
  cyc(0, 1, 1, 0, 0, 2'b00, 2'b10, 2'b10, 3'b000);   // Fetch
  `CHECK("FE420AE3 beq x4,x4,L7 after Fetch: PC", PC, 32'h00001010)
  cyc(0, 0, 0, 0, 0, 2'b01, 2'b01, 2'b00, 3'b000);   // Decode
  `CHECK("beq x4,x4,L7 after Decode: ALUOut = target", ALUOut, 32'h00001000)
  cyc(0, 0, 0, 1, 0, 2'b10, 2'b00, 2'b00, 3'b001);   // BEQ
  `CHECK("beq x4,x4,L7 after BEQ (14 = 14, taken): PC", PC, 32'h00001000)
  // beq x4, x5, +8 at 0x1000
  cyc(0, 1, 1, 0, 0, 2'b00, 2'b10, 2'b10, 3'b000);   // Fetch
  `CHECK("00520463 beq x4,x5,+8 after Fetch: PC", PC, 32'h00001004)
  cyc(0, 0, 0, 0, 0, 2'b01, 2'b01, 2'b00, 3'b000);   // Decode
  `CHECK("beq x4,x5,+8 after Decode: ALUOut = target", ALUOut, 32'h00001008)
  cyc(0, 0, 0, 1, 0, 2'b10, 2'b00, 2'b00, 3'b001);   // BEQ
  `CHECK("beq x4,x5,+8 after BEQ (14 vs 6, not taken): PC keeps PC + 4", PC, 32'h00001004)
  $finish;
end
~~~
~~~solution
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule

module rb_multi(input  logic        clk, reset, AdrSrc, IRWrite, PCUpdate, Branch,
                input  logic [1:0]  ALUSrcA, ALUSrcB, ResultSrc,
                input  logic [2:0]  ALUControl,
                input  logic [31:0] ReadData, RD1, RD2, ImmExt,
                output logic [31:0] Adr, Result, PC, Instr, ALUOut);
  logic [31:0] OldPC, A, WriteData, Data, SrcA, SrcB, ALUResult;
  logic Zero, PCWrite;

  always_ff @(posedge clk)
    if (reset)        PC <= 32'h00001008;
    else if (PCWrite) PC <= Result;
  always_ff @(posedge clk)
    if (IRWrite) begin Instr <= ReadData; OldPC <= PC; end
  always_ff @(posedge clk) begin
    A <= RD1; WriteData <= RD2; ALUOut <= ALUResult; Data <= ReadData;
  end

  always_comb
    case (ALUSrcA) 2'b00: SrcA = PC; 2'b01: SrcA = OldPC; default: SrcA = A; endcase
  always_comb
    case (ALUSrcB) 2'b00: SrcB = WriteData; 2'b01: SrcB = ImmExt; default: SrcB = 32'd4; endcase
  alu #(32) u(.a(SrcA), .b(SrcB), .alucontrol(ALUControl), .result(ALUResult));
  always_comb
    case (ResultSrc) 2'b00: Result = ALUOut; 2'b01: Result = Data; default: Result = ALUResult; endcase
  assign Adr = AdrSrc ? Result : PC;

  assign Zero = ~|ALUResult;
  assign PCWrite = PCUpdate | (Branch & Zero);
endmodule
~~~
```

The datapath is now complete for these four kinds of instruction. In every check so far, *you* (or the check) supplied the control signals for each cycle. The next lesson, [The control FSM](#/m7-multi-4), builds the circuit that does that.

## Recap

- `sw` takes 4 cycles: Fetch, Decode (WriteData ← rs2), MemAdr (ALUOut ← address), MemWrite (memory written at the edge that ends it).
- R-type takes 4: Fetch, Decode, ExecuteR (ALUOut ← A op WriteData), ALUWB (rd ← ALUOut through Result).
- `beq` takes 3: Fetch, Decode (ALUOut ← OldPC + ImmExt, the target, computed for every instruction because the ALU is free), BEQ (subtract; PC ← ALUOut if Zero).
- OldPC is needed because the PC already holds PC + 4 by Decode.
- PCWrite = PCUpdate | (Branch & Zero). A branch that isn't taken just leaves the PC + 4 from Fetch.
- A register can be read and written in the same cycle: during the cycle it shows the old value, and the new one arrives at the edge.
