# Adding addi and jal

```video
z6qxMFgNEM4 | DDCA Ch7 - Part 5: RISC-V Single-Cycle Processor: Adding Instructions · Sarah Harris · 10 min
```

By the end of this lesson you can add `addi` to the main decoder with one new row, add `jal` with a new ImmSrc, a 3-input result mux and a Jump signal, and wire the whole control unit.

The control unit so far runs `lw`, `sw`, R-type and `beq`. Lab 11's processor also runs `addi` and `jal`. Lecture 19 skipped both ("I think it would help you to go through and look at this part on your own"), so here they are, one at a time.

## Step 1: addi is one new row

`addi x7, x3, -9` is like an R-type instruction, except its second input is a constant. Every mux and wire it needs already exists. It reads rs1, so the register file's A1 is already wired. The constant comes from `extend`'s I-type row, ImmSrc = 00, as for `lw`. ALUSrc = 1 sends it to the ALU. The ALU result goes straight to the register file (ResultSrc = 0), with RegWrite = 1. And ALUOp = 10 lets the [ALU decoder](#/m7-ctrl-2) pick the operation from funct3, so the same row works for `addi`, `slti`, `andi` and `ori`.

| op | instr | RegWrite | ImmSrc | ALUSrc | MemWrite | ResultSrc | Branch | ALUOp |
|---|---|---|---|---|---|---|---|---|
| 19 | addi | 1 | 00 | 1 | 0 | 0 | 0 | 10 |

Notice that nothing in the datapath changes. Only a row is added to the decoder's table.

```code
title: Add the addi row
lang: sv
hint: Press Check. The starter has four rows, so op 19 is an unknown word and writes nothing.
hint: addi: RegWrite = 1, ALUSrc = 1, ALUOp = 2'b10. ImmSrc stays 00 and ResultSrc stays 0, which are the defaults.
hint: `7'd19: begin RegWrite = 1; ALUSrc = 1; ALUOp = 2'b10; end`
Add the `addi` row (op 19) to `main_dec`.

~~~starter
module main_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, ResultSrc, Branch,
                output logic [1:0] ImmSrc, ALUOp);
  always_comb begin
    RegWrite = 0; MemWrite = 0; Branch = 0;
    ALUSrc = 0; ResultSrc = 0; ImmSrc = 2'b00; ALUOp = 2'b00;
    case (op)
      7'd3:  begin RegWrite = 1; ALUSrc = 1; ResultSrc = 1; end            // lw
      7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end           // sw
      7'd51: begin RegWrite = 1; ALUOp = 2'b10; end                        // R-type
      7'd99: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end          // beq
      default: ;
    endcase
  end
endmodule
~~~
~~~check
logic [6:0] op; logic RegWrite, ALUSrc, MemWrite, ResultSrc, Branch; logic [1:0] ImmSrc, ALUOp;
main_dec dut(.op(op), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
             .ResultSrc(ResultSrc), .Branch(Branch), .ImmSrc(ImmSrc), .ALUOp(ALUOp));
initial begin
  op = 32'h00000013; #1 `CHECK("op 19 addi: RegWrite", RegWrite, 1'b1)
                        `CHECK("op 19 addi: ImmSrc", ImmSrc, 2'b00)
                        `CHECK("op 19 addi: ALUSrc", ALUSrc, 1'b1)
                        `CHECK("op 19 addi: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 19 addi: ResultSrc", ResultSrc, 2'b00)
                        `CHECK("op 19 addi: Branch", Branch, 1'b0)
                        `CHECK("op 19 addi: ALUOp", ALUOp, 2'b10)
  op = 32'h00000003; #1 `CHECK("op 3 lw: RegWrite", RegWrite, 1'b1)
                        `CHECK("op 3 lw: ImmSrc", ImmSrc, 2'b00)
                        `CHECK("op 3 lw: ALUSrc", ALUSrc, 1'b1)
                        `CHECK("op 3 lw: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 3 lw: ResultSrc", ResultSrc, 2'b01)
                        `CHECK("op 3 lw: Branch", Branch, 1'b0)
                        `CHECK("op 3 lw: ALUOp", ALUOp, 2'b00)
  op = 32'h00000023; #1 `CHECK("op 35 sw: RegWrite", RegWrite, 1'b0)
                        `CHECK("op 35 sw: ImmSrc", ImmSrc, 2'b01)
                        `CHECK("op 35 sw: ALUSrc", ALUSrc, 1'b1)
                        `CHECK("op 35 sw: MemWrite", MemWrite, 1'b1)
                        `CHECK("op 35 sw: Branch", Branch, 1'b0)
                        `CHECK("op 35 sw: ALUOp", ALUOp, 2'b00)
  op = 32'h00000033; #1 `CHECK("op 51 R-type: RegWrite", RegWrite, 1'b1)
                        `CHECK("op 51 R-type: ALUSrc", ALUSrc, 1'b0)
                        `CHECK("op 51 R-type: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 51 R-type: ResultSrc", ResultSrc, 2'b00)
                        `CHECK("op 51 R-type: Branch", Branch, 1'b0)
                        `CHECK("op 51 R-type: ALUOp", ALUOp, 2'b10)
  op = 32'h00000063; #1 `CHECK("op 99 beq: RegWrite", RegWrite, 1'b0)
                        `CHECK("op 99 beq: ImmSrc", ImmSrc, 2'b10)
                        `CHECK("op 99 beq: ALUSrc", ALUSrc, 1'b0)
                        `CHECK("op 99 beq: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 99 beq: Branch", Branch, 1'b1)
                        `CHECK("op 99 beq: ALUOp", ALUOp, 2'b01)
  $finish;
end
~~~
~~~solution
module main_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, ResultSrc, Branch,
                output logic [1:0] ImmSrc, ALUOp);
  always_comb begin
    RegWrite = 0; MemWrite = 0; Branch = 0;
    ALUSrc = 0; ResultSrc = 0; ImmSrc = 2'b00; ALUOp = 2'b00;
    case (op)
      7'd3:  begin RegWrite = 1; ALUSrc = 1; ResultSrc = 1; end            // lw
      7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end           // sw
      7'd51: begin RegWrite = 1; ALUOp = 2'b10; end                        // R-type
      7'd99: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end          // beq
      7'd19: begin RegWrite = 1; ALUSrc = 1; ALUOp = 2'b10; end            // I-type ALU
      default: ;
    endcase
  end
endmodule
~~~
```

```quiz
Adding `addi` needed a new row in the main decoder and no change at all to the datapath. Why?

- [ ] The ALU decoder already treats every instruction with funct3 = 000 as an `addi`, so it also routes the constant. :: The ALU decoder only chooses the operation. It cannot make the ALU's second input the constant.
- [x] Every mux setting it needs already exists: an immediate as SrcB and the ALU answer written back.
- [ ] `addi` is stored as an R-type word, so the datapath reads it exactly the way it reads an `add`. :: An `addi` word has a 12-bit immediate where an R-type has rs2 and funct7. It is a different format.
- [ ] The extend unit is turned off for `addi`, because the constant is already 32 bits wide. :: The constant is 12 bits. `extend`'s I-type row sign-extends it, as for `lw`.

> The datapath was built from muxes and write enables. `addi` just uses a setting the `lw` and R-type rows already needed: SrcB = ImmExt (from `lw`) and Result = ALUResult (from R-type). New behaviour from old wires means a new row, not a new circuit.
```

## Step 2: jal needs three things

`jal x3, end` at address 0x40 means: jump to `end` (0x48, eight bytes further), and put the return address in x3. It is like `beq` in one way: the PC changes. But it differs in three ways.

First, the jump is always taken, so PCSrc must be 1 whatever Zero says. A new control signal, **Jump**, will force it. Second, the offset has a different format, the J-type, so ImmSrc = **11**, the last row of `extend` from [Branches, jumps and lui](#/m5-enc-4). The existing PCTarget adder (PC + ImmExt) then gives 0x40 + 8 = 0x48. Third, `jal` writes PC + 4 into rd. That value is a third thing the register file might receive, besides ALUResult and ReadData. So the result mux needs three inputs, and ResultSrc grows from one bit to two:

| ResultSrc | Result |  |
|---|---|---|
| 00 | ALUResult | (R-type, addi) |
| 01 | ReadData | (lw) |
| 10 | PCPlus4 | (jal: 0x40 + 4 = 0x44, written to x3) |

Why PC + 4 and not the PC? That is what [Calling a function and coming back](#/m5-fn-1) showed: `ra` holds the address of the instruction after the call, so `ret` lands on the next line. The `lw` row changes from ResultSrc = 1 to 01, the same value in two bits.

```code
title: A result mux with three inputs
lang: sv
hint: Press Check. The starter has only two inputs: it can't give PCPlus4.
hint: Use a `case (ResultSrc)`: 2'b00 gives ALUResult, 2'b01 gives ReadData, 2'b10 gives PCPlus4.
hint: `2'b10: Result = PCPlus4;` and a `default` that gives ALUResult.
Write `pick_result3`. The value 2'b11 is never used, so it is a don't care: give any value (the solution gives `ALUResult`).

~~~starter
module pick_result3(input  logic [1:0]  ResultSrc,
                    input  logic [31:0] ALUResult, ReadData, PCPlus4,
                    output logic [31:0] Result);
  assign Result = ResultSrc[0] ? ReadData : ALUResult;
endmodule
~~~
~~~check
logic [1:0] ResultSrc; logic [31:0] ALUResult, ReadData, PCPlus4, Result;
pick_result3 dut(.ResultSrc(ResultSrc), .ALUResult(ALUResult), .ReadData(ReadData),
                 .PCPlus4(PCPlus4), .Result(Result));
initial begin
  ALUResult = 32'h0000000E; ReadData = 32'd10; PCPlus4 = 32'h00000044;
  ResultSrc = 2'b00; #1 `CHECK("00: ALUResult (or x4,x5,x6 gives 14)", Result, 32'h0000000E)
  ResultSrc = 2'b01; #1 `CHECK("01: ReadData (lw gives 10)", Result, 32'd10)
  ResultSrc = 2'b10; #1 `CHECK("10: PCPlus4 (jal x3,end at 0x40 writes 0x44)", Result, 32'h00000044)
  ALUResult = 32'h00000003; ReadData = 32'h00002000; PCPlus4 = 32'h0000104C;
  ResultSrc = 2'b10; #1 `CHECK("10: PCPlus4 = 0x104C", Result, 32'h0000104C)
  ResultSrc = 2'b01; #1 `CHECK("01: ReadData = 0x2000", Result, 32'h00002000)
  ResultSrc = 2'b00; #1 `CHECK("00: ALUResult = 3", Result, 32'd3)
  $finish;
end
~~~
~~~solution
module pick_result3(input  logic [1:0]  ResultSrc,
                    input  logic [31:0] ALUResult, ReadData, PCPlus4,
                    output logic [31:0] Result);
  always_comb
    case (ResultSrc)
      2'b00:   Result = ALUResult;
      2'b01:   Result = ReadData;
      2'b10:   Result = PCPlus4;
      default: Result = ALUResult;   // 11 is never used
    endcase
endmodule
~~~
```

```quiz
`jal x3, end` at PC = 0x40 jumps to 0x48. What does it write into x3?

- [ ] 0x40, the address of the `jal` itself, so a return can repeat the call. :: A return to the `jal` would call the function again, forever.
- [ ] 0x48, the jump target, so x3 records where the function starts. :: The target is already in the PC. A return needs the way back, not the way there.
- [ ] Nothing: `jal` only changes the PC, and the link register is set by the assembler. :: `jal` writes rd itself, that is how `ra` gets set. It has RegWrite = 1.
- [x] 0x44, the address of the next instruction, so `ret` lands just after the call.

> The result mux gets PCPlus4 = 0x40 + 4 = 0x44 from the adder that already makes PC + 4 every cycle. `ret` (`jalr x0, 0(ra)`) later loads that value back into the PC.
```

## Step 3: Jump, and the whole table

Taking the jump is simple. PCSrc used to be `Branch & Zero`. Now it is 1 for a taken branch **or** for any `jal`: `PCSrc = (Branch & Zero) | Jump`. Here is the full main decoder table with `addi` and `jal`:

```text
 op   instr    RegWrite ImmSrc ALUSrc MemWrite ResultSrc Branch ALUOp Jump
  3   lw          1       00      1       0       01        0     00    0
 35   sw          0       01      1       1       XX        0     00    0
 51   R-type      1       XX      0       0       00        0     10    0
 99   beq         0       10      0       0       XX        1     01    0
 19   addi        1       00      1       0       00        0     10    0
111   jal         1       11      X       0       10        0     XX    1
```

For `jal`, ALUSrc and ALUOp are X: the ALU result is unused, since the PC target comes from its own adder. Jump = 1 is the only way the PC is told to jump.

```quiz
With `jal` in the processor, which equation is right for PCSrc?

- [x] `(Branch & Zero) | Jump`
- [ ] `Branch & (Zero | Jump)` :: With Branch = 0 for a `jal`, this is 0 and the jump never happens.
- [ ] `Branch | Zero | Jump` :: Zero is 1 after any instruction whose result is 0, such as `sub x1, x2, x2`. That would take a jump it shouldn't.
- [ ] `Branch & Zero` :: This is the old equation. A `jal` has Branch = 0, so it would never jump.

> A taken branch needs both Branch and Zero. A `jal` is always taken, so Jump alone is enough. OR-ing the two cases gives PCSrc = 1 for a taken branch or any `jal`, and 0 otherwise.
```

```quiz
Type the `jal` row in the order RegWrite, ImmSrc, ALUSrc, MemWrite, ResultSrc, Branch, ALUOp, Jump, as bits, with `x` for a don't care (one `x` per wire bit). Spaces don't matter.

= 1 11 x 0 10 0 xx 1
= 1 11 0 0 10 0 00 1
hint: RegWrite = 1 (rd gets PC + 4), ImmSrc = 11 (J-type), MemWrite = 0.
hint: ResultSrc = 10 picks PCPlus4, Branch = 0 and Jump = 1. ALUSrc and ALUOp are X.

> `jal` writes a register (1), uses the J-type immediate (11), writes no memory (0), takes PCPlus4 as the result (10), is not a branch (0) and always jumps (Jump = 1). The ALU is not needed, so ALUSrc and ALUOp are X.
```

## Step 4: The six-row main decoder

Now the whole decoder. The `lw` row writes ResultSrc as two bits, and there is a new output `Jump`. The starter already has the five rows with the new widths. Add the `jal` row.

```code
title: The main decoder with jal
lang: sv
hint: Press Check. The starter has no `jal` row, so op 111 does nothing and `jal` fails.
hint: jal (op 111): RegWrite = 1, ImmSrc = 2'b11, ResultSrc = 2'b10, Jump = 1. ALUSrc and ALUOp can stay at their defaults.
hint: `7'd111: begin RegWrite = 1; ImmSrc = 2'b11; ResultSrc = 2'b10; Jump = 1; end`
Add the `jal` row to `main_dec`. The check tests only the signals that aren't X.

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
      default: ;
    endcase
  end
endmodule
~~~
~~~check
logic [6:0] op; logic RegWrite, ALUSrc, MemWrite, Branch, Jump; logic [1:0] ImmSrc, ResultSrc, ALUOp;
main_dec dut(.op(op), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite), .Branch(Branch),
             .Jump(Jump), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUOp(ALUOp));
initial begin
  op = 32'h00000003; #1 `CHECK("op 3 lw: RegWrite", RegWrite, 1'b1)
                        `CHECK("op 3 lw: ImmSrc", ImmSrc, 2'b00)
                        `CHECK("op 3 lw: ALUSrc", ALUSrc, 1'b1)
                        `CHECK("op 3 lw: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 3 lw: ResultSrc", ResultSrc, 2'b01)
                        `CHECK("op 3 lw: Branch", Branch, 1'b0)
                        `CHECK("op 3 lw: ALUOp", ALUOp, 2'b00)
                        `CHECK("op 3 lw: Jump", Jump, 1'b0)
  op = 32'h00000023; #1 `CHECK("op 35 sw: RegWrite", RegWrite, 1'b0)
                        `CHECK("op 35 sw: ImmSrc", ImmSrc, 2'b01)
                        `CHECK("op 35 sw: ALUSrc", ALUSrc, 1'b1)
                        `CHECK("op 35 sw: MemWrite", MemWrite, 1'b1)
                        `CHECK("op 35 sw: Branch", Branch, 1'b0)
                        `CHECK("op 35 sw: ALUOp", ALUOp, 2'b00)
                        `CHECK("op 35 sw: Jump", Jump, 1'b0)
  op = 32'h00000033; #1 `CHECK("op 51 R-type: RegWrite", RegWrite, 1'b1)
                        `CHECK("op 51 R-type: ALUSrc", ALUSrc, 1'b0)
                        `CHECK("op 51 R-type: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 51 R-type: ResultSrc", ResultSrc, 2'b00)
                        `CHECK("op 51 R-type: Branch", Branch, 1'b0)
                        `CHECK("op 51 R-type: ALUOp", ALUOp, 2'b10)
                        `CHECK("op 51 R-type: Jump", Jump, 1'b0)
  op = 32'h00000063; #1 `CHECK("op 99 beq: RegWrite", RegWrite, 1'b0)
                        `CHECK("op 99 beq: ImmSrc", ImmSrc, 2'b10)
                        `CHECK("op 99 beq: ALUSrc", ALUSrc, 1'b0)
                        `CHECK("op 99 beq: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 99 beq: Branch", Branch, 1'b1)
                        `CHECK("op 99 beq: ALUOp", ALUOp, 2'b01)
                        `CHECK("op 99 beq: Jump", Jump, 1'b0)
  op = 32'h00000013; #1 `CHECK("op 19 addi: RegWrite", RegWrite, 1'b1)
                        `CHECK("op 19 addi: ImmSrc", ImmSrc, 2'b00)
                        `CHECK("op 19 addi: ALUSrc", ALUSrc, 1'b1)
                        `CHECK("op 19 addi: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 19 addi: ResultSrc", ResultSrc, 2'b00)
                        `CHECK("op 19 addi: Branch", Branch, 1'b0)
                        `CHECK("op 19 addi: ALUOp", ALUOp, 2'b10)
                        `CHECK("op 19 addi: Jump", Jump, 1'b0)
  op = 32'h0000006F; #1 `CHECK("op 111 jal: RegWrite", RegWrite, 1'b1)
                        `CHECK("op 111 jal: ImmSrc", ImmSrc, 2'b11)
                        `CHECK("op 111 jal: MemWrite", MemWrite, 1'b0)
                        `CHECK("op 111 jal: ResultSrc", ResultSrc, 2'b10)
                        `CHECK("op 111 jal: Branch", Branch, 1'b0)
                        `CHECK("op 111 jal: Jump", Jump, 1'b1)
  op = 7'd0; #1 `CHECK("op 0: RegWrite", RegWrite, 1'b0)  `CHECK("op 0: MemWrite", MemWrite, 1'b0)  `CHECK("op 0: Jump", Jump, 1'b0)
  op = 7'd127; #1 `CHECK("op 127: RegWrite", RegWrite, 1'b0)  `CHECK("op 127: Branch", Branch, 1'b0)  `CHECK("op 127: Jump", Jump, 1'b0)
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
~~~
```

## Step 5: Put it together: the control unit

The last piece joins everything: `main_dec`, `alu_dec`, and the gates for PCSrc. `control_unit` takes the whole word and `Zero`, and drives every control wire of the datapath. Both decoders are given. The starter uses `main_dec` but sets ALUControl to 0 and forgets the jump. Finish it.

```code
title: The control unit
lang: sv
hint: Press Check. ALUControl is stuck at 000, and PCSrc ignores Jump.
hint: Connect `alu_dec` with `.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl)`. Then PCSrc is a taken branch OR a jump.
hint: `alu_dec ad(.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl));` and `assign PCSrc = (Branch & Zero) | Jump;`
Finish `control_unit`. The check runs a short list of words from a real test program, including `addi x7, x3, -9`, a `sub`, a `jal` and a `beq` with Zero both ways.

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
  assign ALUControl = 3'b000;
  assign PCSrc = Branch & Zero;
endmodule
~~~
~~~check
logic [31:0] instr; logic Zero, RegWrite, ALUSrc, MemWrite, PCSrc; logic [1:0] ImmSrc, ResultSrc; logic [2:0] ALUControl;
control_unit dut(.instr(instr), .Zero(Zero), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
                 .PCSrc(PCSrc), .ImmSrc(ImmSrc), .ResultSrc(ResultSrc), .ALUControl(ALUControl));
initial begin
  instr = 32'hFF718393; Zero = 0; #1 `CHECK("FF718393 addi x7,x3,-9 RegWrite", RegWrite, 1'b1)
                                     `CHECK("FF718393 addi x7,x3,-9 ImmSrc", ImmSrc, 2'b00)
                                     `CHECK("FF718393 addi x7,x3,-9 ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("FF718393 addi x7,x3,-9 MemWrite", MemWrite, 1'b0)
                                     `CHECK("FF718393 addi x7,x3,-9 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("FF718393 addi x7,x3,-9 ALUControl", ALUControl, 3'b000)
                                     `CHECK("FF718393 addi x7,x3,-9 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h402383B3; Zero = 0; #1 `CHECK("402383B3 sub x7,x7,x2 RegWrite", RegWrite, 1'b1)
                                     `CHECK("402383B3 sub x7,x7,x2 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("402383B3 sub x7,x7,x2 MemWrite", MemWrite, 1'b0)
                                     `CHECK("402383B3 sub x7,x7,x2 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("402383B3 sub x7,x7,x2 ALUControl", ALUControl, 3'b001)
                                     `CHECK("402383B3 sub x7,x7,x2 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h0041A233; Zero = 0; #1 `CHECK("0041A233 slt x4,x3,x4 RegWrite", RegWrite, 1'b1)
                                     `CHECK("0041A233 slt x4,x3,x4 ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("0041A233 slt x4,x3,x4 MemWrite", MemWrite, 1'b0)
                                     `CHECK("0041A233 slt x4,x3,x4 ResultSrc", ResultSrc, 2'b00)
                                     `CHECK("0041A233 slt x4,x3,x4 ALUControl", ALUControl, 3'b101)
                                     `CHECK("0041A233 slt x4,x3,x4 PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h06002103; Zero = 0; #1 `CHECK("06002103 lw x2,96(x0) RegWrite", RegWrite, 1'b1)
                                     `CHECK("06002103 lw x2,96(x0) ImmSrc", ImmSrc, 2'b00)
                                     `CHECK("06002103 lw x2,96(x0) ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("06002103 lw x2,96(x0) MemWrite", MemWrite, 1'b0)
                                     `CHECK("06002103 lw x2,96(x0) ResultSrc", ResultSrc, 2'b01)
                                     `CHECK("06002103 lw x2,96(x0) ALUControl", ALUControl, 3'b000)
                                     `CHECK("06002103 lw x2,96(x0) PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h0471AA23; Zero = 0; #1 `CHECK("0471AA23 sw x7,84(x3) RegWrite", RegWrite, 1'b0)
                                     `CHECK("0471AA23 sw x7,84(x3) ImmSrc", ImmSrc, 2'b01)
                                     `CHECK("0471AA23 sw x7,84(x3) ALUSrc", ALUSrc, 1'b1)
                                     `CHECK("0471AA23 sw x7,84(x3) MemWrite", MemWrite, 1'b1)
                                     `CHECK("0471AA23 sw x7,84(x3) ALUControl", ALUControl, 3'b000)
                                     `CHECK("0471AA23 sw x7,84(x3) PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h008001EF; Zero = 0; #1 `CHECK("008001EF jal x3,end RegWrite", RegWrite, 1'b1)
                                     `CHECK("008001EF jal x3,end ImmSrc", ImmSrc, 2'b11)
                                     `CHECK("008001EF jal x3,end MemWrite", MemWrite, 1'b0)
                                     `CHECK("008001EF jal x3,end ResultSrc", ResultSrc, 2'b10)
                                     `CHECK("008001EF jal x3,end PCSrc (Zero=0)", PCSrc, 1'b1)
  instr = 32'h008001EF; Zero = 1; #1 `CHECK("008001EF jal x3,end RegWrite", RegWrite, 1'b1)
                                     `CHECK("008001EF jal x3,end ImmSrc", ImmSrc, 2'b11)
                                     `CHECK("008001EF jal x3,end MemWrite", MemWrite, 1'b0)
                                     `CHECK("008001EF jal x3,end ResultSrc", ResultSrc, 2'b10)
                                     `CHECK("008001EF jal x3,end PCSrc (Zero=1)", PCSrc, 1'b1)
  instr = 32'h02728863; Zero = 0; #1 `CHECK("02728863 beq x5,x7,end RegWrite", RegWrite, 1'b0)
                                     `CHECK("02728863 beq x5,x7,end ImmSrc", ImmSrc, 2'b10)
                                     `CHECK("02728863 beq x5,x7,end ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("02728863 beq x5,x7,end MemWrite", MemWrite, 1'b0)
                                     `CHECK("02728863 beq x5,x7,end ALUControl", ALUControl, 3'b001)
                                     `CHECK("02728863 beq x5,x7,end PCSrc (Zero=0)", PCSrc, 1'b0)
  instr = 32'h00020463; Zero = 1; #1 `CHECK("00020463 beq x4,x0,around RegWrite", RegWrite, 1'b0)
                                     `CHECK("00020463 beq x4,x0,around ImmSrc", ImmSrc, 2'b10)
                                     `CHECK("00020463 beq x4,x0,around ALUSrc", ALUSrc, 1'b0)
                                     `CHECK("00020463 beq x4,x0,around MemWrite", MemWrite, 1'b0)
                                     `CHECK("00020463 beq x4,x0,around ALUControl", ALUControl, 3'b001)
                                     `CHECK("00020463 beq x4,x0,around PCSrc (Zero=1)", PCSrc, 1'b1)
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

## Recap

- `addi` is one new row: ALUSrc = 1, ImmSrc = 00, ALUOp = 10. No datapath change, because every mux setting already exists.
- `jal` needs three things: Jump = 1 (always change the PC), ImmSrc = 11 (the J-type immediate), and PC + 4 written into rd.
- ResultSrc grows to two bits (00 ALUResult, 01 ReadData, 10 PCPlus4), so `lw`'s row changes from 1 to 01.
- PCSrc = (Branch & Zero) | Jump: a taken branch or any `jal`.
- `control_unit` is `main_dec`, `alu_dec` and that gate. Next it runs a whole program: [Running a program](#/m7-ctrl-4).
