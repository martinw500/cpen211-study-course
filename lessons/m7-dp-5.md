# beq: choosing the next PC

```video
sVZmqLRkbVk | DDCA Ch7 - Part 3: RISC-V Single-Cycle Processor Datapath: Extending Instructions · Sarah Harris · 15 min
```

By the end of this lesson you can send `beq` through the single-cycle datapath: say how it decides whether the registers are equal, where it jumps to, and which circuit chooses between PC + 4 and the branch target. You will also build the PC's own logic.

The example is the last instruction of Lecture 19's (Nov 17) program. After the `or` of [R-type: two new muxes](#/m7-dp-4), x4 holds 14. The `beq` compares x4 with itself, so it is always taken, and it jumps back 12 bytes: an infinite loop.

```text
 instruction      beq x4, x4, L7         at PC = 0x0000100C      (L7 = 0x1000, 12 bytes back)
 before           x4 = 14
 after            PC = 0x00001000        no register and no memory word changes
```

## Step 1: Two questions: equal? and where to?

A branch has to answer two questions in one cycle.

**Equal?** The ALU subtracts: SrcA = RD1 = x4 = 14 and SrcB = RD2 = x4 = 14 (ALUSrc = 0, as in an R-type), with ALUControl = 001. The result is 0, so the flag `Zero` = `~|ALUResult` ([The flags N, Z, C and V](#/m4-alu-3)) is 1. Equal numbers subtract to 0. No new comparator is needed: the ALU and its Zero wire are already in the datapath.

**Where to?** The target address is PC + a signed offset. That needs a new adder, since the main ALU is busy subtracting. Its inputs are the PC and the branch offset (the next step), and its output is called PCTarget. For this `beq`: 0x100C + (−12) = 0x1000.

```text
 x4 - x4:   0000 0000 0000 0000 0000 0000 0000 1110   14
          - 0000 0000 0000 0000 0000 0000 0000 1110   14
          = 0000 0000 0000 0000 0000 0000 0000 0000   0, so Zero = 1
```

The code below is just the equality test, with the subtract spelled out.

```code
title: Equal means the difference is zero
lang: sv
hint: Press Check. The starter ANDs the two numbers, which is 0 only when they share no 1 bits.
hint: Subtract, then check that every bit of the difference is 0. `~|x` is 1 exactly when all bits of x are 0.
hint: `assign Zero = ~|(RD1 - RD2);`
Write `eqzero`: `Zero` is 1 when `RD1` and `RD2` are equal. Compute it from `RD1 - RD2`.

~~~starter
module eqzero(input  logic [31:0] RD1, RD2,
              output logic        Zero);
  assign Zero = ~|(RD1 & RD2);
endmodule
~~~
~~~check
logic [31:0] RD1, RD2; logic Zero;
eqzero dut(.RD1(RD1), .RD2(RD2), .Zero(Zero));
initial begin
  RD1 = 32'd14; RD2 = 32'd14; #1 `CHECK("14 vs 14", Zero, 1'b1)
  RD1 = 32'd14; RD2 = 32'd6;  #1 `CHECK("14 vs 6", Zero, 1'b0)
  RD1 = 32'd0;  RD2 = 32'd0;  #1 `CHECK("0 vs 0", Zero, 1'b1)
  RD1 = 32'd9;  RD2 = 32'd4;  #1 `CHECK("9 vs 4 (9 & 4 = 0 but not equal)", Zero, 1'b0)
  RD1 = 32'h80000000; RD2 = 32'h80000000; #1 `CHECK("0x80000000 vs itself", Zero, 1'b1)
  RD1 = 32'd1;  RD2 = 32'hFFFFFFFF; #1 `CHECK("1 vs -1", Zero, 1'b0)
  RD1 = 32'd0;  RD2 = 32'd5; #1 `CHECK("0 vs 5", Zero, 1'b0)
  $finish;
end
~~~
~~~solution
module eqzero(input  logic [31:0] RD1, RD2,
              output logic        Zero);
  assign Zero = ~|(RD1 - RD2);
endmodule
~~~
```

```quiz
A `beq x5, x6, L` runs with x5 = 9 and x6 = 4. What do ALUResult and Zero hold?

- [ ] ALUResult = 5 and Zero = 1, because the ALU has found a difference between them. :: Zero is 1 only when the result is exactly 0. A difference of 5 makes it 0.
- [ ] ALUResult = 0 and Zero = 1, because beq always compares the two registers for equality. :: beq asks whether they are equal, but the ALU only subtracts. 9 - 4 is not 0.
- [ ] ALUResult = 13 and Zero = 0, because the ALU adds the two values. :: For a branch the ALU is told to subtract (ALUControl = 001), not to add.
- [x] ALUResult = 5 and Zero = 0: 9 - 4 is not zero, so the registers differ.

> The ALU computes 9 - 4 = 5 and Zero = ~|5 = 0, which says "not equal". Equal registers would have given a result of 0 and Zero = 1.
```

## Step 2: The B-type offset

`beq` is **B-type**, and its word has two registers (rs1, rs2) and an offset, but no rd. The offset is a signed number of bytes, relative to the branch's own address. Branch targets are always even, because instructions are 2 or 4 bytes long, so bit 0 of the offset is never stored. That leaves a 13-bit offset whose pieces are scattered over the word. [Branches, jumps and lui](#/m5-enc-4) took it apart: imm[12] is bit 31, imm[10:5] are bits 30:25, imm[4:1] are bits 11:8, and imm[11] is bit 7.

```text
 bits    31       30:25      24:20  19:15  14:12  11:8      7        6:0
 field   imm[12]  imm[10:5]  rs2    rs1    f3     imm[4:1]  imm[11]  op = 99
```

The lecture called this scramble "really wacky": the pieces sit where they do so that most bits stay at the same positions as in the S-type word. You don't have to unscramble it by hand in the processor: it is row `10` of the `extend` unit you wrote in [Branches, jumps and lui](#/m5-enc-4). It copies bit 31 into every upper bit, joins the pieces in order and puts a 0 at the bottom. Try it on paper with `0x02728863`:

```text
 0x02728863 = 0000001 00111 00101 000 10000 1100011
 bits         31:25   24:20 19:15 14:12 11:7   6:0
 imm[12]    = bit 31 = 0
 imm[10:5]  = bits 30:25 = 000001
 imm[4:1]   = bits 11:8 = 1000
 imm[11]    = bit 7 = 0
 offset     = imm[12], imm[11], imm[10:5], imm[4:1], 0 = 0 0 000001 1000 0 = 0 0000 0011 0000 = 48
```

```quiz
Using the same method, what is the branch offset (in decimal bytes) of the word `0xFE420AE3`, the `beq x4, x4, L7` of the lecture's program? It is negative, so put a minus sign in front.

= -12
hint: The top bit (bit 31) is 1, so the offset is negative: imm[12] = 1, and imm[11] = bit 7.
hint: imm[10:5] = 111111, imm[4:1] = 1010 (bits 11:8 of 0x0AE3), imm[11] = 1. The offset is 1 1 111111 1010 0 = 1 1111 1111 0100 as 13 bits.

> The 13 bits 1 1111 1111 0100 are two's complement: flipping and adding 1 gives 0 0000 0000 1100 = 12, so the offset is −12. The PC's new value is 0x100C − 12 = 0x1000, the first instruction of the program.
```

```quiz
`lw` uses the I-type immediate and `sw` the S-type one, and ImmSrc could stay one bit. With `beq` the slides make ImmSrc two bits. Why?

- [ ] The B-type immediate is 13 bits wide, which needs more select wires than a 12-bit one. :: The width of a number doesn't change the number of formats. The mux picks one source whatever its width.
- [ ] A branch writes no register, so ImmSrc must carry extra information about the target. :: ImmSrc carries only the format choice. The target comes from the immediate value itself.
- [x] There are three formats now (I, S and B), and one bit can only choose between two.
- [ ] The first bit says whether the instruction branches, and the second says which format. :: Whether to branch comes from Branch and Zero. ImmSrc is only the immediate's format.

> A mux with n inputs needs enough select bits to count them. Two choices need one bit, three or four need two. The slides use `00` for I, `01` for S and `10` for B ([Branches, jumps and lui](#/m5-enc-4) uses the same codes and adds `11` for `jal`).
```

## Step 3: Taking the branch

The PC register can take one of two values at the next edge: PC + 4 (carry on) or PCTarget (jump). A 2-input mux on the PC's input picks one, and its select is a new control signal, **PCSrc**: `PCSrc = 0` gives PC + 4, `PCSrc = 1` gives PCTarget. The mux's output is called PCNext.

PCSrc must be 1 only for a branch that is taken, so it needs both facts. **Branch** is a control signal that is 1 for a `beq` (the control unit sets it from the opcode, Unit 2). `Zero` is the ALU's flag. Together: `PCSrc = Branch & Zero`.

Why not just use Zero? Because any instruction can produce a result of 0. `sub x1, x2, x2` makes Zero = 1, but must not jump. Branch = 0 blocks it. And why not just Branch? A `beq` whose registers differ has Branch = 1 and Zero = 0. It must fall through. Both are needed.

```text
 Branch  Zero   PCSrc   PCNext
   0      0       0     PC + 4          (an ordinary instruction)
   0      1       0     PC + 4          (a sub that happened to give 0)
   1      0       0     PC + 4          (beq, registers differ: not taken)
   1      1       1     PCTarget        (beq, registers equal: taken)
```

```code
title: When to take the branch
lang: sv
hint: Press Check. The starter looks only at Zero, so a `sub` that gives 0 would branch.
hint: Both Branch and Zero must be 1: use `&`.
hint: `assign PCSrc = Branch & Zero;`
Write `pcsrc`: `PCSrc` is 1 only when `Branch` and `Zero` are both 1.

~~~starter
module pcsrc(input logic Branch, Zero, output logic PCSrc);
  assign PCSrc = Zero;
endmodule
~~~
~~~check
logic Branch, Zero, PCSrc;
pcsrc dut(.Branch(Branch), .Zero(Zero), .PCSrc(PCSrc));
initial begin
  Branch = 0; Zero = 0; #1 `CHECK("Branch=0 Zero=0: ordinary instruction", PCSrc, 1'b0)
  Branch = 0; Zero = 1; #1 `CHECK("Branch=0 Zero=1: sub that gave 0 must not jump", PCSrc, 1'b0)
  Branch = 1; Zero = 0; #1 `CHECK("Branch=1 Zero=0: beq with different registers", PCSrc, 1'b0)
  Branch = 1; Zero = 1; #1 `CHECK("Branch=1 Zero=1: beq taken", PCSrc, 1'b1)
  $finish;
end
~~~
~~~solution
module pcsrc(input logic Branch, Zero, output logic PCSrc);
  assign PCSrc = Branch & Zero;
endmodule
~~~
```

Now the mux. The `pcsrc` module from the last block is given, so you write the part that uses it.

```code
title: Choosing PCNext
lang: sv
hint: Press Check. The starter always takes PC + 4.
hint: Get PCSrc from the given `pcsrc`, then pick PCTarget when it is 1 and PCPlus4 when it is 0.
hint: `pcsrc p(.Branch(Branch), .Zero(Zero), .PCSrc(PCSrc));` and `assign PCNext = PCSrc ? PCTarget : PCPlus4;`
Write `nextpc_sel`: from `Branch`, `Zero`, `PCPlus4` and `PCTarget`, produce `PCNext`.

~~~starter
module pcsrc(input logic Branch, Zero, output logic PCSrc);
  assign PCSrc = Branch & Zero;
endmodule

module nextpc_sel(input  logic        Branch, Zero,
                  input  logic [31:0] PCPlus4, PCTarget,
                  output logic [31:0] PCNext);
  assign PCNext = PCPlus4;
endmodule
~~~
~~~check
logic Branch, Zero; logic [31:0] PCPlus4, PCTarget, PCNext;
nextpc_sel dut(.Branch(Branch), .Zero(Zero), .PCPlus4(PCPlus4), .PCTarget(PCTarget), .PCNext(PCNext));
initial begin
  PCPlus4 = 32'h00001010; PCTarget = 32'h00001000;
  Branch = 0; Zero = 0; #1 `CHECK("Branch=0 Zero=0: PC + 4", PCNext, 32'h00001010)
  Branch = 0; Zero = 1; #1 `CHECK("Branch=0 Zero=1: PC + 4", PCNext, 32'h00001010)
  Branch = 1; Zero = 0; #1 `CHECK("Branch=1 Zero=0: not taken, PC + 4", PCNext, 32'h00001010)
  Branch = 1; Zero = 1; #1 `CHECK("Branch=1 Zero=1: taken, PCTarget", PCNext, 32'h00001000)
  PCPlus4 = 32'h0000101C; PCTarget = 32'h00000048;
  Branch = 1; Zero = 1; #1 `CHECK("taken, all 32 bits of PCTarget", PCNext, 32'h00000048)
  $finish;
end
~~~
~~~solution
module pcsrc(input logic Branch, Zero, output logic PCSrc);
  assign PCSrc = Branch & Zero;
endmodule

module nextpc_sel(input  logic        Branch, Zero,
                  input  logic [31:0] PCPlus4, PCTarget,
                  output logic [31:0] PCNext);
  logic PCSrc;
  pcsrc p(.Branch(Branch), .Zero(Zero), .PCSrc(PCSrc));
  assign PCNext = PCSrc ? PCTarget : PCPlus4;
endmodule
~~~
```

## Step 4: Both addresses are ready every cycle

Two adders sit next to the PC and both run every cycle, for every instruction: PCPlus4 = PC + 4 and PCTarget = PC + ImmExt. For an `or` or a `lw`, PCTarget is garbage that the mux ignores, just as the extend unit makes a garbage immediate for an R-type.

Example: at PC = 0x18 with an offset of +48, PCPlus4 = 0x1C and PCTarget = 0x18 + 48 = 0x48. For the lecture's `beq` at PC = 0x100C with offset −12: PCPlus4 = 0x1010 and PCTarget = 0x1000.

```code
title: The two adders next to the PC
lang: sv
hint: Press Check. The starter makes both outputs equal to PC.
hint: PCPlus4 is PC + 4. PCTarget is the PC plus the sign-extended offset, which arrives as ImmExt.
hint: `assign PCPlus4 = PC + 32'd4; assign PCTarget = PC + ImmExt;`
Write `pc_adders`: `PCPlus4` is PC + 4 and `PCTarget` is PC + `ImmExt`. `ImmExt` already holds the branch offset in bytes.

~~~starter
module pc_adders(input  logic [31:0] PC, ImmExt,
                 output logic [31:0] PCPlus4, PCTarget);
  assign PCPlus4 = PC;
  assign PCTarget = PC;
endmodule
~~~
~~~check
logic [31:0] PC, ImmExt, PCPlus4, PCTarget;
pc_adders dut(.PC(PC), .ImmExt(ImmExt), .PCPlus4(PCPlus4), .PCTarget(PCTarget));
initial begin
  PC = 32'h0000100C; ImmExt = 32'hFFFFFFF4; #1
  `CHECK("beq at 0x100C, offset -12: PCPlus4", PCPlus4, 32'h00001010)
  `CHECK("beq at 0x100C, offset -12: PCTarget", PCTarget, 32'h00001000)
  PC = 32'h00000018; ImmExt = 32'd48; #1
  `CHECK("beq at 0x18, offset +48: PCPlus4", PCPlus4, 32'h0000001C)
  `CHECK("beq at 0x18, offset +48: PCTarget", PCTarget, 32'h00000048)
  PC = 32'h00000048; ImmExt = 32'hFFFFFFF8; #1
  `CHECK("beq at 0x48, offset -8: PCTarget", PCTarget, 32'h00000040)
  PC = 32'hFFFFFFFC; ImmExt = 32'd8; #1
  `CHECK("PC = 0xFFFFFFFC: PCPlus4 wraps to 0", PCPlus4, 32'h00000000)
  `CHECK("PC = 0xFFFFFFFC, offset 8: PCTarget wraps to 4", PCTarget, 32'h00000004)
  $finish;
end
~~~
~~~solution
module pc_adders(input  logic [31:0] PC, ImmExt,
                 output logic [31:0] PCPlus4, PCTarget);
  assign PCPlus4 = PC + 32'd4;
  assign PCTarget = PC + ImmExt;
endmodule
~~~
```

```quiz
Why does the single-cycle datapath compute both PC + 4 and PCTarget in every cycle, and let a mux pick one, instead of computing only the one it needs?

- [x] The decision comes only after the ALU sets Zero, so both candidates are ready and the mux picks one.
- [ ] The two additions take turns on a single adder, one in each half of the clock cycle, to save circuit area. :: That is the multicycle idea (one unit reused in different cycles). A single-cycle processor has only one cycle for everything.
- [ ] A real processor computes only the needed one, and this diagram just draws both adders for clarity. :: Both adders exist as circuits and run every cycle. Hardware can't skip work: gates are always computing.
- [ ] The mux needs two live inputs, because a mux with one input unplugged outputs an unknown value. :: Any input can be driven by a constant. The real reason is that the choice depends on Zero, which comes late.

> At the start of the cycle only the PC and the instruction are known. Whether a `beq` jumps depends on Zero, which settles only after the register read and the ALU subtract. So the two adders run at the start, in parallel with everything else, and the late-arriving PCSrc just picks one of two finished answers.
```

## Step 5: Put it together: the PC logic

Here is the cycle of the taken `beq x4, x4, L7`, in time order:

```text
 time in the cycle   wire           value        from
 rising edge 1       PC             0x0000100C   the PC register loads
 + IMem delay        Instr          0xFE420AE3   instruction memory[PC]
 + RF read delay     RD1, RD2       14, 14       x4 on both ports (ALUSrc = 0)
   (at the same time) ImmExt        0xFFFFFFF4   B-type extend, ImmSrc = 10 (-12)
   (at the same time) PCPlus4       0x00001010   PC + 4
   (at the same time) PCTarget      0x00001000   PC + ImmExt
 + ALU delay         ALUResult      0            14 - 14, ALUControl = 001
                     Zero           1            ~|ALUResult
 + one AND gate      PCSrc          1            Branch (1) & Zero (1)
 + mux delay         PCNext         0x00001000   PCSrc = 1 picks PCTarget
 ... every wire holds steady until the clock rises ...
 rising edge 2       PC <- 0x00001000. RegWrite = 0 and MemWrite = 0, so nothing else changes.
```

The PC's corner of the datapath, every wire at its value just before edge 2:

```figure
circuit
The next-PC logic for beq x4, x5, L7, taken
pc = [PC] n
p4 = [+ 4] pc
t = [+ ImmExt / -12] pc
n = MUX2 p4 t "PCSrc = 1"
label pc "0x100C"
label p4 "0x1010"
label t "0x1000"
label n "PCNext = 0x1000"
step pc p4 t | Both adders run every cycle: PCPlus4 = 0x1010 and PCTarget = 0x100C - 12 = 0x1000.
step t n | PCSrc = Branch (1) & Zero (1) = 1, so the mux picks PCTarget.
step n pc | PCNext = 0x1000 waits at the PC. At edge 2 it goes in.
```

The control signals of `beq`: **ImmSrc = 10**, **ALUSrc = 0**, **ALUControl = 001**, **Branch = 1**, **RegWrite = 0**, **MemWrite = 0**. ResultSrc is a don't care, because nothing is written back.

```quiz
The same `beq x4, x5, L7` (offset −12) runs at PC 0x100C, but now x4 = 14 and x5 = 3. After the clock edge that ends this cycle, what does the PC hold? Type 8 hex digits.

= 0x00001010
= 00001010
= 0x1010
= 1010
hint: Is Zero 1 or 0 here? Then which address does PCSrc pick?
hint: 14 - 3 = 11, so Zero = 0, PCSrc = 0, and the PC takes PC + 4.

> The registers differ, so ALUResult = 11 and Zero = 0. PCSrc = Branch & Zero = 0, and the mux sends PC + 4 = 0x1010 to the PC. PCTarget (0x1000) was computed anyway, but nobody uses it.
```

The PC logic is the register, the two adders and the mux. Your last module wraps them together. Everything else (instruction memory, register file, ALU) sits outside and tells it only `PCSrc` and `ImmExt`.

```code
title: The PC and its next-address logic
lang: sv
hint: Press Check. The starter ignores PCSrc, so a taken branch never leaves the PC + 4 path.
hint: PCNext = PCSrc ? PCTarget : PCPlus4, and the register loads PCNext at each edge, with a synchronous reset to 0.
hint: `assign PCTarget = PC + ImmExt; assign PCNext = PCSrc ? PCTarget : PCPlus4;`
Finish `pclogic`: a 32-bit PC register (synchronous reset to 0), `PCPlus4` = PC + 4, `PCTarget` = PC + `ImmExt`, and `PCNext` chosen by `PCSrc`.

~~~starter
module pclogic(input  logic        clk, reset, PCSrc,
               input  logic [31:0] ImmExt,
               output logic [31:0] PC, PCPlus4, PCTarget);
  logic [31:0] PCNext;
  assign PCPlus4  = PC + 32'd4;
  assign PCTarget = PC;
  assign PCNext   = PCPlus4;
  always_ff @(posedge clk)
    if (reset) PC <= 32'h0;
    else       PC <= PCNext;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, PCSrc; logic [31:0] ImmExt, PC, PCPlus4, PCTarget;
pclogic dut(.clk(clk), .reset(reset), .PCSrc(PCSrc), .ImmExt(ImmExt),
            .PC(PC), .PCPlus4(PCPlus4), .PCTarget(PCTarget));
int i;
initial begin
  reset = 1; PCSrc = 0; ImmExt = 32'd48;
  @(posedge clk); #1
  `CHECK("reset at an edge: PC = 0", PC, 32'h0)
  reset = 0;
  for (i = 0; i < 6; i = i + 1) @(posedge clk);
  #1 `CHECK("six PC + 4 steps: PC = 0x18", PC, 32'h00000018)
  `CHECK("PCPlus4 = 0x1C", PCPlus4, 32'h0000001C)
  `CHECK("PCTarget = 0x18 + 48 = 0x48", PCTarget, 32'h00000048)
  PCSrc = 1; #1
  `CHECK("PCSrc rises mid-cycle: PC still 0x18", PC, 32'h00000018)
  @(posedge clk); #1
  `CHECK("beq +48 taken: PC = 0x48", PC, 32'h00000048)
  ImmExt = 32'hFFFFFFF8; #1
  `CHECK("PCTarget = 0x48 - 8 = 0x40", PCTarget, 32'h00000040)
  @(posedge clk); #1
  `CHECK("beq -8 taken: PC = 0x40", PC, 32'h00000040)
  PCSrc = 0; #1
  @(posedge clk); #1
  `CHECK("not taken: PC = 0x44", PC, 32'h00000044)
  reset = 1; #2
  `CHECK("reset raised mid-cycle: PC waits for the edge", PC, 32'h00000044)
  @(posedge clk); #1
  `CHECK("reset at the edge: PC = 0", PC, 32'h0)
  $finish;
end
~~~
~~~solution
module pclogic(input  logic        clk, reset, PCSrc,
               input  logic [31:0] ImmExt,
               output logic [31:0] PC, PCPlus4, PCTarget);
  logic [31:0] PCNext;
  assign PCPlus4  = PC + 32'd4;
  assign PCTarget = PC + ImmExt;
  assign PCNext   = PCSrc ? PCTarget : PCPlus4;
  always_ff @(posedge clk)
    if (reset) PC <= 32'h0;
    else       PC <= PCNext;
endmodule
~~~
```

That finishes the datapath for `lw`, `sw`, R-type and `beq`. Seven control signals still arrive from outside, set by hand in the checks: ImmSrc, ALUSrc, ALUControl, ResultSrc, RegWrite, MemWrite and Branch. [The main decoder](#/m7-ctrl-1) builds the circuit that makes them from the opcode.

## Recap

- `beq` answers two questions in one cycle: equal? (the ALU subtracts, and Zero = 1 means equal) and where to? (a second adder makes PCTarget = PC + offset).
- The B-type offset is scattered over the word (imm[12], imm[11], imm[10:5], imm[4:1] with a 0 added at the bottom) and is row `10` of `extend`. ImmSrc is two bits because there are three formats.
- PCSrc = Branch & Zero: Zero alone would branch after any instruction whose result is 0, Branch alone would branch even when the registers differ.
- PC + 4 and PCTarget are both computed in every cycle, because the choice is known only after the ALU sets Zero. The mux picks one at the end.
- At the next edge only the PC changes (to PCTarget when taken, else PC + 4). A `beq` writes no register and no memory.
