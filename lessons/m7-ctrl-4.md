# Running a program: riscvtest

```video
ouwuXl5AG-k | DDCA Ch7 - Part 6a: RISC-V Processor Test Program & Testbench · Sarah Harris · 8 min
```

By the end of this lesson you can follow a 21-instruction test program through the single-cycle processor, saying for each instruction which register changes and where the PC goes next, and use the program to find a bug in the control unit.

A processor that runs one instruction correctly may still be broken. So designers write a short program that uses every instruction in a way where a single mistake changes the answer. The textbook's test program, which Lab 11 also uses, is `riscvtest`. If every instruction works, it ends by writing the value 25 to address 100. This lesson traces it with the `control_unit` you built.

## Step 1: The program

Each line is: address, machine code, instruction. (From Lab 11, the textbook's `riscvtest.s`.)

```text
 addr  word       instruction                 meaning
 0x00  00500113   addi x2, x0, 5              x2 = 5
 0x04  00C00193   addi x3, x0, 12             x3 = 12
 0x08  FF718393   addi x7, x3, -9             x7 = 12 - 9 = 3
 0x0C  0023E233   or   x4, x7, x2             x4 = 3 | 5 = 7
 0x10  0041F2B3   and  x5, x3, x4             x5 = 12 & 7 = 4
 0x14  004282B3   add  x5, x5, x4             x5 = 4 + 7 = 11
 0x18  02728863   beq  x5, x7, end            shouldn't be taken
 0x1C  0041A233   slt  x4, x3, x4             x4 = (12 < 7) = 0
 0x20  00020463   beq  x4, x0, around         should be taken
 0x24  00000293   addi x5, x0, 0              shouldn't execute
 0x28  0023A233   slt  x4, x7, x2   (around)  x4 = (3 < 5) = 1
 0x2C  005203B3   add  x7, x4, x5             x7 = 1 + 11 = 12
 0x30  402383B3   sub  x7, x7, x2             x7 = 12 - 5 = 7
 0x34  0471AA23   sw   x7, 84(x3)             memory[96] = 7
 0x38  06002103   lw   x2, 96(x0)             x2 = memory[96] = 7
 0x3C  005104B3   add  x9, x2, x5             x9 = 7 + 11 = 18
 0x40  008001EF   jal  x3, end                x3 = 0x44, jump to 0x48
 0x44  00100113   addi x2, x0, 1              shouldn't execute
 0x48  00910133   add  x2, x2, x9   (end)     x2 = 7 + 18 = 25
 0x4C  0221A023   sw   x2, 0x20(x3)           memory[100] = 25
 0x50  00210063   beq  x2, x2, done  (done)   an endless loop
```

It uses only the 13 instructions the processor supports. Two instructions are traps. The `beq` at 0x18 must *not* jump, and the `beq` at 0x20 must jump over the `addi` at 0x24. If the processor got either wrong, x5 or x7 would end up different, and 25 would never be stored.

```quiz
The `beq x5, x7, end` at 0x18 should not be taken. What values do x5 and x7 hold there, and what is Zero?

- [ ] x5 = 11 and x7 = 11, so the subtraction gives 0 and Zero = 1. :: x7 is 12 - 9 = 3, not 11. Only x5 is 11.
- [x] x5 = 11 and x7 = 3, so 11 - 3 = 8, Zero = 0 and PCSrc = 0.
- [ ] x5 = 4 and x7 = 3, so 4 - 3 = 1, Zero = 0 and PCSrc = 1. :: x5 is 4 only after the `and`. The `add` at 0x14 makes it 11. And with Zero = 0, PCSrc is 0 for a `beq`.
- [ ] Zero doesn't matter here, because Branch = 0 for this `beq`. :: Branch = 1 for every `beq`. It is Zero that decides, and it is 0.

> The `add` at 0x14 left x5 = 11, and x7 = 3 from the `addi` at 0x08. The ALU subtracts them: 11 - 3 = 8, which isn't 0, so Zero = 0. Branch & Zero = 0, so PCSrc = 0 and the PC goes to PC + 4 = 0x1C.
```

## Step 2: The first six instructions

For each instruction the control unit makes the signals, the datapath computes `Result`, and at the edge one register is written. The table shows what changes:

```text
 PC     word       instruction        rd   Result   PCNext
 0x00   00500113   addi x2, x0, 5     x2     5      0x04
 0x04   00C00193   addi x3, x0, 12    x3    12      0x08
 0x08   FF718393   addi x7, x3, -9    x7     3      0x0C   (12 + (-9), ALUControl 000)
 0x0C   0023E233   or x4, x7, x2      x4     7      0x10   (3 | 5, ALUControl 011)
 0x10   0041F2B3   and x5, x3, x4     x5     4      0x14   (12 & 7 = 1100 & 0111, ALUControl 010)
 0x14   004282B3   add x5, x5, x4     x5    ...     0x18
```

One thing to be careful with is *which* register an instruction writes. The register file's write address is always bits 11:7 of the word, whatever the instruction is. For `addi`, `or` and `and` those bits really are rd. For a `sw` they are the low bits of the offset. Only RegWrite stops the write. The code below finds the register that is actually written: the rd field when RegWrite is 1, and 0 (meaning none) otherwise.

```code
title: Which register is written?
lang: sv
hint: Press Check. The starter always reports bits 11:7, so `sw` and `beq` seem to write a register.
hint: The `control_unit` is given. Connect its RegWrite output to a wire, and use it to choose between `instr[11:7]` and 0.
hint: `logic RegWrite;` in the instance `.RegWrite(RegWrite)`, then `assign idx = RegWrite ? instr[11:7] : 5'd0;`
Finish `wr_idx`. `idx` is the number of the register written at the clock edge, or 0 if no register is written. Zero is held at 0 here.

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

module wr_idx(input  logic [31:0] instr,
              input  logic        Zero,
              output logic [4:0]  idx);
  logic ALUSrc, MemWrite, PCSrc;
  logic [1:0] ImmSrc, ResultSrc;
  logic [2:0] ALUControl;
  control_unit cu(.instr(instr), .Zero(Zero), .RegWrite(), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
                  .PCSrc(PCSrc), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUControl(ALUControl));
  assign idx = instr[11:7];
endmodule
~~~
~~~check
logic [31:0] instr; logic Zero; logic [4:0] idx;
wr_idx dut(.instr(instr), .Zero(Zero), .idx(idx));
initial begin
  instr = 32'h00500113; Zero = 0; #1 `CHECK("00500113 addi x2, x0, 5: register written", idx, 5'd2)
  instr = 32'h00C00193; Zero = 0; #1 `CHECK("00C00193 addi x3, x0, 12: register written", idx, 5'd3)
  instr = 32'hFF718393; Zero = 0; #1 `CHECK("FF718393 addi x7, x3, -9: register written", idx, 5'd7)
  instr = 32'h0023E233; Zero = 0; #1 `CHECK("0023E233 or x4, x7, x2: register written", idx, 5'd4)
  instr = 32'h0041F2B3; Zero = 0; #1 `CHECK("0041F2B3 and x5, x3, x4: register written", idx, 5'd5)
  instr = 32'h004282B3; Zero = 0; #1 `CHECK("004282B3 add x5, x5, x4: register written", idx, 5'd5)
  instr = 32'h02728863; Zero = 0; #1 `CHECK("02728863 beq x5, x7, 48: register written", idx, 5'd0)
  instr = 32'h0041A233; Zero = 0; #1 `CHECK("0041A233 slt x4, x3, x4: register written", idx, 5'd4)
  instr = 32'h00020463; Zero = 0; #1 `CHECK("00020463 beq x4, x0, 8: register written", idx, 5'd0)
  instr = 32'h00000293; Zero = 0; #1 `CHECK("00000293 addi x5, x0, 0: register written", idx, 5'd5)
  instr = 32'h0023A233; Zero = 0; #1 `CHECK("0023A233 slt x4, x7, x2: register written", idx, 5'd4)
  instr = 32'h005203B3; Zero = 0; #1 `CHECK("005203B3 add x7, x4, x5: register written", idx, 5'd7)
  instr = 32'h402383B3; Zero = 0; #1 `CHECK("402383B3 sub x7, x7, x2: register written", idx, 5'd7)
  instr = 32'h0471AA23; Zero = 0; #1 `CHECK("0471AA23 sw x7, 84(x3): register written", idx, 5'd0)
  instr = 32'h06002103; Zero = 0; #1 `CHECK("06002103 lw x2, 96(x0): register written", idx, 5'd2)
  instr = 32'h005104B3; Zero = 0; #1 `CHECK("005104B3 add x9, x2, x5: register written", idx, 5'd9)
  instr = 32'h008001EF; Zero = 0; #1 `CHECK("008001EF jal x3, 8: register written", idx, 5'd3)
  instr = 32'h00100113; Zero = 0; #1 `CHECK("00100113 addi x2, x0, 1: register written", idx, 5'd2)
  instr = 32'h00910133; Zero = 0; #1 `CHECK("00910133 add x2, x2, x9: register written", idx, 5'd2)
  instr = 32'h0221A023; Zero = 0; #1 `CHECK("0221A023 sw x2, 0x20(x3): register written", idx, 5'd0)
  instr = 32'h00210063; Zero = 0; #1 `CHECK("00210063 beq x2, x2, 0: register written", idx, 5'd0)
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
  assign PCSrc = (Branch & Zero) | Jump;
endmodule

module wr_idx(input  logic [31:0] instr,
              input  logic        Zero,
              output logic [4:0]  idx);
  logic RegWrite, ALUSrc, MemWrite, PCSrc;
  logic [1:0] ImmSrc, ResultSrc;
  logic [2:0] ALUControl;
  control_unit cu(.instr(instr), .Zero(Zero), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
                  .PCSrc(PCSrc), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUControl(ALUControl));
  assign idx = RegWrite ? instr[11:7] : 5'd0;
endmodule
~~~
```

```quiz
After `add x5, x5, x4` at 0x14, x5 changes again. Using x5 = 4 and x4 = 7 from the table, what does x5 hold now? Type a number.

= 11
hint: add means x5 = x5 + x4.
hint: 4 + 7.

> `add x5, x5, x4` reads x5 = 4 and x4 = 7, adds them (ALUControl 000) and writes 11 back into x5 at the next edge. Reading and writing the same register in one instruction is fine, because the read happens before the edge and the write at it.
```

## Step 3: The branches

The `beq` at 0x18 reads x5 = 11 and x7 = 3. The ALU subtracts: ALUResult = 8, Zero = 0, so PCSrc = 0 and PCNext = 0x18 + 4 = 0x1C. It is not taken. The `slt` at 0x1C then gives x4 = (12 < 7) = 0.

The `beq x4, x0, around` at 0x20 reads x4 = 0 and x0 = 0. The subtraction gives 0, Zero = 1, Branch = 1, so PCSrc = 1. The offset is +8, so PCNext = PCTarget = 0x20 + 8 = 0x28. The `addi` at 0x24 is skipped.

```text
 PC     instruction            RD1  RD2  ALUResult  Zero  Branch  PCSrc  PCNext
 0x18   beq x5, x7, end        11    3       8       0      1       0     0x1C  (PC + 4)
 0x20   beq x4, x0, around      0    0       0       1      1       1     0x28  (PC + 8)
```

Now build the piece of the processor that decides this. `branch_unit` takes the word and the two register values, and has the `control_unit` and the `alu` from [Comparing with flags, and SLT](#/m4-alu-4) (both given). It must pick SrcB with ALUSrc, run the ALU with the ALUControl from the control unit, make Zero, and output PCSrc.

```code
title: A branch decided by the control unit
lang: sv
hint: Press Check. The starter never runs the ALU: ALUResult is 0 and Zero is 0.
hint: SrcB is `ImmExt` when ALUSrc is 1, else `RD2`. Use `alu #(32)` with `.a(RD1), .b(SrcB), .alucontrol(ALUControl)`. Zero is 1 when ALUResult is all zeros.
hint: `assign SrcB = ALUSrc ? ImmExt : RD2;` `alu #(32) u(.a(RD1), .b(SrcB), .alucontrol(ALUControl), .result(ALUResult));` `assign Zero = ~|ALUResult;`
Finish `branch_unit`. The `control_unit` needs Zero, and Zero comes from the ALU, whose control comes from the `control_unit`: that is not a loop, because ALUControl doesn't depend on Zero.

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

module branch_unit(input  logic [31:0] instr, RD1, RD2, ImmExt,
                   output logic [31:0] ALUResult,
                   output logic        Zero, PCSrc);
  logic RegWrite, ALUSrc, MemWrite;
  logic [1:0] ImmSrc, ResultSrc;
  logic [2:0] ALUControl;
  control_unit cu(.instr(instr), .Zero(Zero), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
                  .PCSrc(PCSrc), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUControl(ALUControl));
  assign ALUResult = 32'd0;
  assign Zero = 1'b0;
endmodule
~~~
~~~check
logic [31:0] instr, RD1, RD2, ImmExt, ALUResult; logic Zero, PCSrc;
branch_unit dut(.instr(instr), .RD1(RD1), .RD2(RD2), .ImmExt(ImmExt), .ALUResult(ALUResult), .Zero(Zero), .PCSrc(PCSrc));
initial begin
  instr = 32'h02728863; RD1 = 32'd11; RD2 = 32'd3; ImmExt = 32'h30; #1
  `CHECK("0x18 beq x5,x7: ALUResult = 11 - 3", ALUResult, 32'd8)
  `CHECK("0x18 beq x5,x7: Zero = 0", Zero, 1'b0)
  `CHECK("0x18 beq x5,x7: PCSrc = 0 (not taken)", PCSrc, 1'b0)
  instr = 32'h00020463; RD1 = 32'd0; RD2 = 32'd0; ImmExt = 32'd8; #1
  `CHECK("0x20 beq x4,x0: ALUResult = 0", ALUResult, 32'd0)
  `CHECK("0x20 beq x4,x0: Zero = 1", Zero, 1'b1)
  `CHECK("0x20 beq x4,x0: PCSrc = 1 (taken)", PCSrc, 1'b1)
  instr = 32'h402383B3; RD1 = 32'd12; RD2 = 32'd5; ImmExt = 32'hFFFFFFFF; #1
  `CHECK("0x30 sub x7,x7,x2: ALUResult = 12 - 5 (SrcB is RD2)", ALUResult, 32'd7)
  `CHECK("0x30 sub: PCSrc = 0", PCSrc, 1'b0)
  instr = 32'h402383B3; RD1 = 32'd5; RD2 = 32'd5; ImmExt = 32'd0; #1
  `CHECK("sub 5 - 5: Zero = 1", Zero, 1'b1)
  `CHECK("sub 5 - 5: PCSrc = 0 (Zero is 1 but Branch is 0)", PCSrc, 1'b0)
  instr = 32'hFF718393; RD1 = 32'd12; RD2 = 32'd999; ImmExt = 32'hFFFFFFF7; #1
  `CHECK("0x08 addi x7,x3,-9: ALUResult = 12 + (-9) (SrcB is ImmExt)", ALUResult, 32'd3)
  instr = 32'h008001EF; RD1 = 32'd0; RD2 = 32'd0; ImmExt = 32'd8; #1
  `CHECK("0x40 jal: PCSrc = 1", PCSrc, 1'b1)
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

module branch_unit(input  logic [31:0] instr, RD1, RD2, ImmExt,
                   output logic [31:0] ALUResult,
                   output logic        Zero, PCSrc);
  logic RegWrite, ALUSrc, MemWrite;
  logic [1:0] ImmSrc, ResultSrc;
  logic [2:0] ALUControl;
  logic [31:0] SrcB;
  control_unit cu(.instr(instr), .Zero(Zero), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
                  .PCSrc(PCSrc), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUControl(ALUControl));
  assign SrcB = ALUSrc ? ImmExt : RD2;
  alu #(32) u(.a(RD1), .b(SrcB), .alucontrol(ALUControl), .result(ALUResult));
  assign Zero = ~|ALUResult;
endmodule
~~~
```

```quiz
The `beq x4, x0, around` at 0x20 is taken and its offset is +8. What is PCNext? Type it in hex.

= 0x28
= 28
hint: A taken branch loads PCTarget = PC + ImmExt.
hint: 0x20 + 8, in hex.

> PCTarget = 0x20 + 8 = 0x28. The `addi` at 0x24 is skipped. If the branch were not taken the PC would go to 0x24 and set x5 = 0, which would break the final sum.
```

## Step 4: The store, the load and the jump

Now the memory part. `sw x7, 84(x3)` at 0x34: x3 = 12, so the address is 12 + 84 = 96, and it stores x7 = 7 there. MemWrite = 1 and RegWrite = 0. `lw x2, 96(x0)` at 0x38 reads address 96 and puts 7 in x2. `add x9, x2, x5` makes x9 = 7 + 11 = 18.

`jal x3, end` at 0x40: Jump = 1, PCSrc = 1, ImmSrc = 11, and the result mux picks PCPlus4, so x3 = 0x44. PCNext = 0x40 + 8 = 0x48. The `addi` at 0x44 is skipped. `add x2, x2, x9` gives x2 = 7 + 18 = 25. The last store, `sw x2, 0x20(x3)`, uses the new x3: 0x44 + 0x20 = 0x64 = 100. It stores 25 there.

So the program's final answer lands at address 100. The testbench that comes with the program (Lab 11 hands it out ready-made) watches every memory write: 25 at address 100 means success, and a write anywhere else means failure, except at address 96.

Look at what that last store depends on. Its base register is x3, and x3 was written by the `jal`. So the store's address is (link value) + 0x20. The link value has to be PC + 4. The code below makes that chain: the value `jal` writes, then the address of a store that uses it as its base. The store's offset is S-type, so you rebuild it from the word as in [I-type and S-type](#/m5-enc-3): `{{20{sw[31]}}, sw[31:25], sw[11:7]}`.

```code
title: The jump's link feeds the last store
lang: sv
hint: Press Check. The starter links the address of the `jal` itself and ignores the store's offset.
hint: `link` is the address of the next instruction, PC + 4. The store's address is `link` plus the sign-extended S-type offset (bits 31:25 and 11:7 of the store word).
hint: `assign link = PC + 32'd4;` and `assign addr = link + {{20{sw[31]}}, sw[31:25], sw[11:7]};`
Write `link_store`. `PC` is the address of a `jal`, and `sw` is a store word whose base register is the one that `jal` wrote. `link` is the value the `jal` writes into its rd, and `addr` is the address that store writes to.

~~~starter
module link_store(input  logic [31:0] PC, sw,
                  output logic [31:0] link, addr);
  assign link = PC;
  assign addr = link;
endmodule
~~~
~~~check
logic [31:0] PC, sw, link, addr;
link_store dut(.PC(PC), .sw(sw), .link(link), .addr(addr));
initial begin
  PC = 32'h40; sw = 32'h0221A023; #1
  `CHECK("jal at 0x40: link (x3) = 0x44", link, 32'h44)
  `CHECK("0221A023 sw x2, 0x20(x3): address 0x44 + 0x20 = 100 (with link = 0x40 it would be 96, the program's own store)", addr, 32'd100)
  PC = 32'h1000; sw = 32'h0221A023; #1
  `CHECK("jal at 0x1000: link = 0x1004", link, 32'h1004)
  `CHECK("sw x2, 0x20(x3) after it: address 0x1024", addr, 32'h1024)
  PC = 32'h200; sw = 32'hFE11AE23; #1
  `CHECK("jal at 0x200: link = 0x204", link, 32'h204)
  `CHECK("FE11AE23 sw x1, -4(x3): address 0x204 - 4 = 0x200", addr, 32'h200)
  $finish;
end
~~~
~~~solution
module link_store(input  logic [31:0] PC, sw,
                  output logic [31:0] link, addr);
  assign link = PC + 32'd4;                                   // what jal writes into rd
  assign addr = link + {{20{sw[31]}}, sw[31:25], sw[11:7]};   // S-type offset, sign-extended
endmodule
~~~
```

```quiz
The testbench's rule lets a write to address 96 pass without being called a failure. Why?

- [ ] The data memory has no row at address 96, so a write there is thrown away. :: Address 96 is row 24, well inside a 64-word memory. The write really happens.
- [ ] Address 96 is where the program's final answer, 25, is supposed to land. :: The answer goes to address 100. Address 96 holds the number 7.
- [ ] The processor writes the PC to address 96 every cycle, so the rule has to ignore it. :: The PC is a register, not a memory row. Only `sw` writes the data memory.
- [x] The program itself stores 7 at address 96 on purpose, so that write is expected.

> `sw x7, 84(x3)` stores at 12 + 84 = 96 and `lw x2, 96(x0)` reads it back: that tests both instructions. If the rule treated that write as a failure, a correct processor would be reported as broken.
```

## Step 5: Put it together: let the program find a bug

A program like this finds bugs, because every instruction is used where a mistake changes the result. Below, `alu_dec` has a bug that looks reasonable: it decides `sub` from bit 30 alone. The check runs the control unit on all 21 words of the program (131 checks, with Zero = 1 only where a branch is really taken). Press Check, read which word fails first, and fix it.

```code
title: Find the bug the program exposes
lang: sv
hint: Press Check. One case fails: the word at address 0x08, `addi x7, x3, -9`, gets ALUControl 001 instead of 000.
hint: That word has bit 30 = 1 only because -9 is negative. Subtract is for an R-type only, which is bit 5 of the opcode = 1.
hint: `assign sub = instr[30] & instr[5];`
Fix `alu_dec`. Only one line needs to change.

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
  assign sub = instr[30];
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
  instr = 32'h00500113; Zero = 0; #1 `CHECK("0x00 00500113 addi x2, x0, 5 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x00 00500113 addi x2, x0, 5 ImmSrc", ImmSrc, 2'b00)
                                     `CHECK("0x00 00500113 addi x2, x0, 5 ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0x00 00500113 addi x2, x0, 5 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x00 00500113 addi x2, x0, 5 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x00 00500113 addi x2, x0, 5 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x00 00500113 addi x2, x0, 5 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h00C00193; Zero = 0; #1 `CHECK("0x04 00C00193 addi x3, x0, 12 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x04 00C00193 addi x3, x0, 12 ImmSrc", ImmSrc, 2'b00)
                                     `CHECK("0x04 00C00193 addi x3, x0, 12 ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0x04 00C00193 addi x3, x0, 12 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x04 00C00193 addi x3, x0, 12 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x04 00C00193 addi x3, x0, 12 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x04 00C00193 addi x3, x0, 12 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'hFF718393; Zero = 0; #1 `CHECK("0x08 FF718393 addi x7, x3, -9 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x08 FF718393 addi x7, x3, -9 ImmSrc", ImmSrc, 2'b00)
                                     `CHECK("0x08 FF718393 addi x7, x3, -9 ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0x08 FF718393 addi x7, x3, -9 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x08 FF718393 addi x7, x3, -9 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x08 FF718393 addi x7, x3, -9 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x08 FF718393 addi x7, x3, -9 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h0023E233; Zero = 0; #1 `CHECK("0x0C 0023E233 or x4, x7, x2 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x0C 0023E233 or x4, x7, x2 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x0C 0023E233 or x4, x7, x2 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x0C 0023E233 or x4, x7, x2 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x0C 0023E233 or x4, x7, x2 ALUControl", ALUControl, 3'b011)
                                     `CHECK("0x0C 0023E233 or x4, x7, x2 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h0041F2B3; Zero = 0; #1 `CHECK("0x10 0041F2B3 and x5, x3, x4 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x10 0041F2B3 and x5, x3, x4 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x10 0041F2B3 and x5, x3, x4 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x10 0041F2B3 and x5, x3, x4 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x10 0041F2B3 and x5, x3, x4 ALUControl", ALUControl, 3'b010)
                                     `CHECK("0x10 0041F2B3 and x5, x3, x4 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h004282B3; Zero = 0; #1 `CHECK("0x14 004282B3 add x5, x5, x4 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x14 004282B3 add x5, x5, x4 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x14 004282B3 add x5, x5, x4 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x14 004282B3 add x5, x5, x4 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x14 004282B3 add x5, x5, x4 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x14 004282B3 add x5, x5, x4 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h02728863; Zero = 0; #1 `CHECK("0x18 02728863 beq x5, x7, 48 RegWrite", RegWrite, 1'b0)
                                     `CHECK("0x18 02728863 beq x5, x7, 48 ImmSrc", ImmSrc, 2'b10)
                                     `CHECK("0x18 02728863 beq x5, x7, 48 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x18 02728863 beq x5, x7, 48 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x18 02728863 beq x5, x7, 48 ALUControl", ALUControl, 3'b001)
                                     `CHECK("0x18 02728863 beq x5, x7, 48 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h0041A233; Zero = 0; #1 `CHECK("0x1C 0041A233 slt x4, x3, x4 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x1C 0041A233 slt x4, x3, x4 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x1C 0041A233 slt x4, x3, x4 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x1C 0041A233 slt x4, x3, x4 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x1C 0041A233 slt x4, x3, x4 ALUControl", ALUControl, 3'b101)
                                     `CHECK("0x1C 0041A233 slt x4, x3, x4 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h00020463; Zero = 1; #1 `CHECK("0x20 00020463 beq x4, x0, 8 RegWrite", RegWrite, 1'b0)
                                     `CHECK("0x20 00020463 beq x4, x0, 8 ImmSrc", ImmSrc, 2'b10)
                                     `CHECK("0x20 00020463 beq x4, x0, 8 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x20 00020463 beq x4, x0, 8 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x20 00020463 beq x4, x0, 8 ALUControl", ALUControl, 3'b001)
                                     `CHECK("0x20 00020463 beq x4, x0, 8 PCSrc (Zero=1)", PCSrc, 1'b1)
  instr = 32'h00000293; Zero = 0; #1 `CHECK("0x24 00000293 addi x5, x0, 0 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x24 00000293 addi x5, x0, 0 ImmSrc", ImmSrc, 2'b00)
                                     `CHECK("0x24 00000293 addi x5, x0, 0 ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0x24 00000293 addi x5, x0, 0 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x24 00000293 addi x5, x0, 0 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x24 00000293 addi x5, x0, 0 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x24 00000293 addi x5, x0, 0 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h0023A233; Zero = 0; #1 `CHECK("0x28 0023A233 slt x4, x7, x2 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x28 0023A233 slt x4, x7, x2 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x28 0023A233 slt x4, x7, x2 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x28 0023A233 slt x4, x7, x2 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x28 0023A233 slt x4, x7, x2 ALUControl", ALUControl, 3'b101)
                                     `CHECK("0x28 0023A233 slt x4, x7, x2 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h005203B3; Zero = 0; #1 `CHECK("0x2C 005203B3 add x7, x4, x5 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x2C 005203B3 add x7, x4, x5 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x2C 005203B3 add x7, x4, x5 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x2C 005203B3 add x7, x4, x5 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x2C 005203B3 add x7, x4, x5 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x2C 005203B3 add x7, x4, x5 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h402383B3; Zero = 0; #1 `CHECK("0x30 402383B3 sub x7, x7, x2 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x30 402383B3 sub x7, x7, x2 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x30 402383B3 sub x7, x7, x2 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x30 402383B3 sub x7, x7, x2 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x30 402383B3 sub x7, x7, x2 ALUControl", ALUControl, 3'b001)
                                     `CHECK("0x30 402383B3 sub x7, x7, x2 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h0471AA23; Zero = 0; #1 `CHECK("0x34 0471AA23 sw x7, 84(x3) RegWrite", RegWrite, 1'b0)
                                     `CHECK("0x34 0471AA23 sw x7, 84(x3) ImmSrc", ImmSrc, 2'b01)
                                     `CHECK("0x34 0471AA23 sw x7, 84(x3) ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0x34 0471AA23 sw x7, 84(x3) MemWrite", MemWrite, 1'b1)
                                     `CHECK("0x34 0471AA23 sw x7, 84(x3) ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x34 0471AA23 sw x7, 84(x3) PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h06002103; Zero = 0; #1 `CHECK("0x38 06002103 lw x2, 96(x0) RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x38 06002103 lw x2, 96(x0) ImmSrc", ImmSrc, 2'b00)
                                     `CHECK("0x38 06002103 lw x2, 96(x0) ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0x38 06002103 lw x2, 96(x0) MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x38 06002103 lw x2, 96(x0) ResultSrc", ResultSrc, 2'b01)
                                     `CHECK("0x38 06002103 lw x2, 96(x0) ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x38 06002103 lw x2, 96(x0) PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h005104B3; Zero = 0; #1 `CHECK("0x3C 005104B3 add x9, x2, x5 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x3C 005104B3 add x9, x2, x5 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x3C 005104B3 add x9, x2, x5 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x3C 005104B3 add x9, x2, x5 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x3C 005104B3 add x9, x2, x5 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x3C 005104B3 add x9, x2, x5 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h008001EF; Zero = 0; #1 `CHECK("0x40 008001EF jal x3, 8 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x40 008001EF jal x3, 8 ImmSrc", ImmSrc, 2'b11)
                                     `CHECK("0x40 008001EF jal x3, 8 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x40 008001EF jal x3, 8 ResultSrc", ResultSrc, 2'b10)
                                     `CHECK("0x40 008001EF jal x3, 8 PCSrc (Zero=0)", PCSrc, 1'b1)
  instr = 32'h00100113; Zero = 0; #1 `CHECK("0x44 00100113 addi x2, x0, 1 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x44 00100113 addi x2, x0, 1 ImmSrc", ImmSrc, 2'b00)
                                     `CHECK("0x44 00100113 addi x2, x0, 1 ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0x44 00100113 addi x2, x0, 1 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x44 00100113 addi x2, x0, 1 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x44 00100113 addi x2, x0, 1 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x44 00100113 addi x2, x0, 1 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h00910133; Zero = 0; #1 `CHECK("0x48 00910133 add x2, x2, x9 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0x48 00910133 add x2, x2, x9 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x48 00910133 add x2, x2, x9 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x48 00910133 add x2, x2, x9 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0x48 00910133 add x2, x2, x9 ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x48 00910133 add x2, x2, x9 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h0221A023; Zero = 0; #1 `CHECK("0x4C 0221A023 sw x2, 0x20(x3) RegWrite", RegWrite, 1'b0)
                                     `CHECK("0x4C 0221A023 sw x2, 0x20(x3) ImmSrc", ImmSrc, 2'b01)
                                     `CHECK("0x4C 0221A023 sw x2, 0x20(x3) ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0x4C 0221A023 sw x2, 0x20(x3) MemWrite", MemWrite, 1'b1)
                                     `CHECK("0x4C 0221A023 sw x2, 0x20(x3) ALUControl", ALUControl, 3'b000)
                                     `CHECK("0x4C 0221A023 sw x2, 0x20(x3) PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h00210063; Zero = 1; #1 `CHECK("0x50 00210063 beq x2, x2, 0 RegWrite", RegWrite, 1'b0)
                                     `CHECK("0x50 00210063 beq x2, x2, 0 ImmSrc", ImmSrc, 2'b10)
                                     `CHECK("0x50 00210063 beq x2, x2, 0 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0x50 00210063 beq x2, x2, 0 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0x50 00210063 beq x2, x2, 0 ALUControl", ALUControl, 3'b001)
                                     `CHECK("0x50 00210063 beq x2, x2, 0 PCSrc (Zero=1)", PCSrc, 1'b1)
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
  assign PCSrc = (Branch & Zero) | Jump;
endmodule

~~~
```

```quiz
With the bug, the `addi x7, x3, -9` at 0x08 becomes a subtract. What does x7 hold after it? Type a number.

= 21
hint: The ALU computes x3 - (-9).
hint: x3 = 12, and subtracting -9 adds 9.

> The ALU computes 12 - (-9) = 21 instead of 12 + (-9) = 3. Everything after that is wrong, and 25 is never stored. That is why a whole program is a good test: one bad control bit in one instruction ruins the final answer.
```

You can also run the program itself. RARS (the simulator behind the RISC-V checks) puts a program at an address of its own, and it rejects stores to the absolute addresses 96 and 100 that the original uses. So the three memory accesses move to a small array in `.data`: the array's first word plays address 96 and its second plays address 100. The starter is the program with its original memory lines. Fix them. RARS checks only registers, so after the last store load that word back with `lw x10, 4(x6)`, and end with an exit call instead of the endless loop.

```code
title: Run riscvtest in RARS
lang: riscv
mode: program
hint: Press Check. RARS stops at the first store: "address out of range".
hint: Put `la x6, scratch` before the first store, then use `0(x6)` for address 96 (`sw` and `lw`) and `4(x6)` for the last store. Then `lw x10, 4(x6)`, `li a7, 93` and `ecall`.
hint: Replace `sw x7, 84(x3)` with `la x6, scratch` and `sw x7, 0(x6)`, `lw x2, 96(x0)` with `lw x2, 0(x6)`, and `sw x2, 0x20(x3)` with `sw x2, 4(x6)`.
Make the test program run to its end in RARS. The check expects x2 = 25, x9 = 18, x7 = 7, and x10 = 25 (the word the last store wrote).

~~~starter
main:     addi x2, x0, 5
          addi x3, x0, 12
          addi x7, x3, -9
          or   x4, x7, x2
          and  x5, x3, x4
          add  x5, x5, x4
          beq  x5, x7, end
          slt  x4, x3, x4
          beq  x4, x0, around
          addi x5, x0, 0
around:   slt  x4, x7, x2
          add  x7, x4, x5
          sub  x7, x7, x2
          sw   x7, 84(x3)
          lw   x2, 96(x0)
          add  x9, x2, x5
          jal  x3, end
          addi x2, x0, 1
end:      add  x2, x2, x9
          sw   x2, 0x20(x3)
done:     beq  x2, x2, done

.data
scratch:  .word 0, 0
~~~
~~~check
expect x2 = 25
expect x9 = 18
expect x7 = 7
expect x10 = 25
expect exited = yes
~~~
~~~solution
main:     addi x2, x0, 5
          addi x3, x0, 12
          addi x7, x3, -9
          or   x4, x7, x2
          and  x5, x3, x4
          add  x5, x5, x4
          beq  x5, x7, end
          slt  x4, x3, x4
          beq  x4, x0, around
          addi x5, x0, 0
around:   slt  x4, x7, x2
          add  x7, x4, x5
          sub  x7, x7, x2
          la   x6, scratch
          sw   x7, 0(x6)
          lw   x2, 0(x6)
          add  x9, x2, x5
          jal  x3, end
          addi x2, x0, 1
end:      add  x2, x2, x9
          sw   x2, 4(x6)
          lw   x10, 4(x6)
          li   a7, 93
          ecall

.data
scratch:  .word 0, 0
~~~
```

## Recap

- `riscvtest` uses every supported instruction so that one wrong control bit changes the final answer. A correct processor writes 25 to address 100.
- Each instruction's signals come from the control unit alone: the register written is `rd` only when RegWrite = 1, and a branch is taken only when Branch and Zero are both 1.
- The `beq` at 0x18 is not taken (11 - 3 = 8) and the one at 0x20 is (0 - 0 = 0, PCNext = 0x28). `jal` writes 0x44 into x3 and jumps to 0x48.
- `jal` links PC + 4 = 0x44, and the last store uses it: 0x44 + 0x20 = 100. The testbench's rule ignores the program's own store to address 96 and calls any other write except 25 at 100 a failure.
- A subtract decoded from bit 30 alone turns `addi x7, x3, -9` into 12 - (-9) = 21. The program finds that, and `sub = instr[30] & instr[5]` fixes it.
- Next: how fast does a program run? [How long does a program take?](#/m7-ctrl-5)
