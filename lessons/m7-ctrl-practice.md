# Course practice: single-cycle control

This lesson collects practice for Unit 2 in four groups: textbook exercises (DDCA Exercises 7.1, 7.3, 7.5 and 7.9), one question from Lecture 19, small pieces in the spirit of Lab 11, and new questions. You need [The main decoder](#/m7-ctrl-1), [The ALU decoder](#/m7-ctrl-2) and [Adding addi and jal](#/m7-ctrl-3). The performance lessons have their own official practice inside them (Exercises 7.7 and 7.8).

## From the textbook: DDCA Exercise 7.1

Exercise 7.1 reads: "Suppose that one of the following control signals in the single-cycle RISC-V processor has a stuck-at-0 fault, meaning that the signal is always 0 regardless of its intended value. What instructions would malfunction? Why? Use the extended version of the single-cycle processor shown in Figures 7.15 and 7.16." That is the processor with `addi` and `jal`. Part (d), MemWrite, is in [Course practice: the single-cycle datapath](#/m7-dp-practice). The other nine parts follow. For each one, think about the instruction's row in the main decoder first: a stuck signal only hurts the instructions that need a 1 there.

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
From DDCA Exercise 7.1 (b): **ALUOp1** stuck at 0. What instructions would malfunction? Tick every one.

- [ ] `lw` (load word, I-type) :: `lw` has ALUOp = 00, so bit 1 is already 0.
- [ ] `sw` (store word, S-type) :: `sw` has ALUOp = 00 already.
- [ ] `add` (the plain R-type add) :: ALUOp 10 becomes 00, and 00 means add, which is what `add` wants anyway.
- [x] `sub`, `and`, `or` or `slt` (R-type)
- [ ] `beq` (branch if equal, B-type) :: `beq` has ALUOp = 01, so bit 1 is already 0.
- [ ] `addi` (add immediate, I-type) :: `addi` wants an add. ALUOp 00 gives add too. (`slti`, `andi` and `ori` would break.)
- [ ] `jal` (jump and link, J-type) :: `jal` doesn't use the ALU result.

> ALUOp = 10 turns into 00, so the ALU decoder always says add. Only the R-type instructions that are not `add` break. The book says "R-type instructions except add". The same happens to `slti`, `andi` and `ori`, which also use ALUOp = 10.
```

```quiz
From DDCA Exercise 7.1 (c): **ALUOp0** stuck at 0. What instructions would malfunction? Tick every one.

- [ ] `lw` (load word, I-type) :: `lw` has ALUOp = 00 already.
- [ ] `sw` (store word, S-type) :: `sw` has ALUOp = 00 already.
- [ ] `add` (the plain R-type add) :: R-type has ALUOp = 10, so bit 0 is already 0.
- [ ] `sub`, `and`, `or` or `slt` (R-type) :: R-type has ALUOp = 10, so bit 0 is already 0.
- [x] `beq` (branch if equal, B-type)
- [ ] `addi` (add immediate, I-type) :: `addi` has ALUOp = 10, so bit 0 is already 0.
- [ ] `jal` (jump and link, J-type) :: `jal` doesn't use the ALU result.

> Only `beq` has a 1 in ALUOp0 (01). Stuck at 0, it becomes 00, so the ALU adds the registers instead of subtracting them, and Zero is wrong. The book: "The ALU would incorrectly add the registers rather than subtracting them before checking the Zero flag."
```

```quiz
From DDCA Exercise 7.1 (e): **ImmSrc1** stuck at 0. What instructions would malfunction? Tick every one.

- [ ] `lw` (load word, I-type) :: `lw` has ImmSrc = 00, so bit 1 is already 0.
- [ ] `sw` (store word, S-type) :: `sw` has ImmSrc = 01, so bit 1 is already 0.
- [ ] `add` (the plain R-type add) :: R-type has no immediate, so ImmSrc is a don't care.
- [ ] `sub`, `and`, `or` or `slt` (R-type) :: R-type has no immediate, so ImmSrc is a don't care.
- [x] `beq` (branch if equal, B-type)
- [ ] `addi` (add immediate, I-type) :: `addi` has ImmSrc = 00 already.
- [x] `jal` (jump and link, J-type)

> `beq` (10) becomes 00 and reads the I-type immediate. `jal` (11) becomes 01 and reads the S-type one. Both get wrong offsets. The book: "beq and jal: The incorrect immediates (offsets) are selected."
```

```quiz
From DDCA Exercise 7.1 (f): **ImmSrc0** stuck at 0. What instructions would malfunction? Tick every one.

- [ ] `lw` (load word, I-type) :: `lw` has ImmSrc = 00 already.
- [x] `sw` (store word, S-type)
- [ ] `add` (the plain R-type add) :: R-type has no immediate, so ImmSrc is a don't care.
- [ ] `sub`, `and`, `or` or `slt` (R-type) :: R-type has no immediate, so ImmSrc is a don't care.
- [ ] `beq` (branch if equal, B-type) :: `beq` has ImmSrc = 10, so bit 0 is already 0.
- [ ] `addi` (add immediate, I-type) :: `addi` has ImmSrc = 00 already.
- [x] `jal` (jump and link, J-type)

> `sw` (01) becomes 00 and reads the I-type immediate. `jal` (11) becomes 10 and reads the B-type one. The book: "sw and jal: The incorrect immediates are selected."
```

```quiz
From DDCA Exercise 7.1 (g): **ResultSrc1** stuck at 0. What instructions would malfunction? Tick every one.

- [ ] `lw` (load word, I-type) :: `lw` has ResultSrc = 01, so bit 1 is already 0.
- [ ] `sw` (store word, S-type) :: `sw` writes no register, so ResultSrc is a don't care.
- [ ] `add` (the plain R-type add) :: R-type has ResultSrc = 00 already.
- [ ] `sub`, `and`, `or` or `slt` (R-type) :: R-type has ResultSrc = 00 already.
- [ ] `beq` (branch if equal, B-type) :: `beq` writes no register, so ResultSrc is a don't care.
- [ ] `addi` (add immediate, I-type) :: `addi` has ResultSrc = 00 already.
- [x] `jal` (jump and link, J-type)

> Only `jal` has ResultSrc = 10. Stuck at 0 it becomes 00, so the register file receives ALUResult instead of PC + 4. The book: "ALUResult will be selected instead of PCPlus4 as the result to write to the Register File."
```

```quiz
From DDCA Exercise 7.1 (h): **ResultSrc0** stuck at 0. What instructions would malfunction? Tick every one.

- [x] `lw` (load word, I-type)
- [ ] `sw` (store word, S-type) :: `sw` writes no register, so ResultSrc is a don't care.
- [ ] `add` (the plain R-type add) :: R-type has ResultSrc = 00 already.
- [ ] `sub`, `and`, `or` or `slt` (R-type) :: R-type has ResultSrc = 00 already.
- [ ] `beq` (branch if equal, B-type) :: `beq` writes no register, so ResultSrc is a don't care.
- [ ] `addi` (add immediate, I-type) :: `addi` has ResultSrc = 00 already.
- [ ] `jal` (jump and link, J-type) :: `jal` has ResultSrc = 10, so bit 0 is already 0.

> Only `lw` has ResultSrc = 01. Stuck at 0 it becomes 00, so ALUResult (the address) is written to the register instead of ReadData. The book says the same.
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

## From the textbook: DDCA Exercise 7.3

Exercise 7.3 reads: "Modify the single-cycle RISC-V processor to implement one of the following instructions. See Appendix B for a definition of the instructions. Mark up a copy of Figure 7.15 to indicate the changes to the datapath. Name any new control signals. Mark up a copy of Tables 7.3 and 7.6 to show the changes to the ALU Decoder and Main Decoder. Also, mark up any changes to the ALU, ALU Decoder, and Main Decoder diagrams (see Figure 7.16) as needed. Describe any other changes that are required." The choices are (a) xor, (b) sll, (c) srl and (d) bne. You can't mark up figures here, so (a) and (d) are code and (b) and (c) ask which parts change.

(a) `xor` is an R-type instruction: op = 51 and funct3 = 100, so the main decoder already handles it. The ALU needs a new operation, an XOR of A and B, as a new input to its result mux, with the code ALUControl = 100 (the same codes as before, plus this one). The datapath doesn't change. Only the ALU decoder needs a new row.

```code
title: Exercise 7.3(a): xor
lang: sv
hint: Press Check. The starter has no row for funct3 = 100, so `xor` falls into the default and gets add.
hint: Add a row to the funct3 `case`: funct3 100 gives ALUControl 100.
hint: `3'b100:  ALUControl = 3'b100;   // xor`
Add `xor` to `alu_dec`. The check also runs the earlier R-type words, so nothing else may change.

~~~starter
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

~~~
~~~check
logic [31:0] instr; logic [1:0] ALUOp; logic [2:0] ALUControl;
alu_dec dut(.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl));
initial begin
  instr = 32'h0062C233; ALUOp = 2'b10; #1 `CHECK("0062C233 xor x4,x5,x6: ALUControl = 100", ALUControl, 3'b100)
  instr = 32'h00C5C533; ALUOp = 2'b10; #1 `CHECK("00C5C533 xor x10,x11,x12: ALUControl = 100", ALUControl, 3'b100)
  instr = 32'h00500113; ALUOp = 2'b10; #1 `CHECK("00500113 addi x2, x0, 5 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'h00C00193; ALUOp = 2'b10; #1 `CHECK("00C00193 addi x3, x0, 12 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'hFF718393; ALUOp = 2'b10; #1 `CHECK("FF718393 addi x7, x3, -9 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'h0023E233; ALUOp = 2'b10; #1 `CHECK("0023E233 or x4, x7, x2 (ALUOp 10): ALUControl", ALUControl, 3'b011)
  instr = 32'h0041F2B3; ALUOp = 2'b10; #1 `CHECK("0041F2B3 and x5, x3, x4 (ALUOp 10): ALUControl", ALUControl, 3'b010)
  instr = 32'h004282B3; ALUOp = 2'b10; #1 `CHECK("004282B3 add x5, x5, x4 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'h02728863; ALUOp = 2'b01; #1 `CHECK("02728863 beq x5, x7, 48 (ALUOp 01): ALUControl", ALUControl, 3'b001)
  instr = 32'h0041A233; ALUOp = 2'b10; #1 `CHECK("0041A233 slt x4, x3, x4 (ALUOp 10): ALUControl", ALUControl, 3'b101)
  instr = 32'h00020463; ALUOp = 2'b01; #1 `CHECK("00020463 beq x4, x0, 8 (ALUOp 01): ALUControl", ALUControl, 3'b001)
  instr = 32'h00000293; ALUOp = 2'b10; #1 `CHECK("00000293 addi x5, x0, 0 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'h0023A233; ALUOp = 2'b10; #1 `CHECK("0023A233 slt x4, x7, x2 (ALUOp 10): ALUControl", ALUControl, 3'b101)
  instr = 32'h005203B3; ALUOp = 2'b10; #1 `CHECK("005203B3 add x7, x4, x5 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'h402383B3; ALUOp = 2'b10; #1 `CHECK("402383B3 sub x7, x7, x2 (ALUOp 10): ALUControl", ALUControl, 3'b001)
  instr = 32'h0471AA23; ALUOp = 2'b00; #1 `CHECK("0471AA23 sw x7, 84(x3) (ALUOp 00): ALUControl", ALUControl, 3'b000)
  instr = 32'h06002103; ALUOp = 2'b00; #1 `CHECK("06002103 lw x2, 96(x0) (ALUOp 00): ALUControl", ALUControl, 3'b000)
  instr = 32'h005104B3; ALUOp = 2'b10; #1 `CHECK("005104B3 add x9, x2, x5 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'h00100113; ALUOp = 2'b10; #1 `CHECK("00100113 addi x2, x0, 1 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'h00910133; ALUOp = 2'b10; #1 `CHECK("00910133 add x2, x2, x9 (ALUOp 10): ALUControl", ALUControl, 3'b000)
  instr = 32'h0221A023; ALUOp = 2'b00; #1 `CHECK("0221A023 sw x2, 0x20(x3) (ALUOp 00): ALUControl", ALUControl, 3'b000)
  instr = 32'h00210063; ALUOp = 2'b01; #1 `CHECK("00210063 beq x2, x2, 0 (ALUOp 01): ALUControl", ALUControl, 3'b001)
  $finish;
end
~~~
~~~solution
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
          3'b100:  ALUControl = 3'b100;   // xor
          default: ALUControl = 3'b000;
        endcase
    endcase
endmodule

~~~
```

```quiz
From DDCA Exercise 7.3 (b): add `sll`, a shift left. `sll rd, rs1, rs2` is an R-type instruction with funct3 = 001 that shifts rs1 left by the low 5 bits of rs2. Which description of the change is right?

- [ ] The main decoder gets a new row for `sll`, because it needs different mux settings from the other R-type instructions. :: `sll` has the same op (51) and the same mux settings as `add`. It needs no new row.
- [x] The ALU gets a shifter and a new ALUControl code, and the ALU decoder gets a funct3 = 001 row. The rest stays.
- [ ] The register file needs a third read port, which supplies the shift amount to the ALU separately. :: The shift amount is the low five bits of rs2, which already arrives on the second read port.
- [ ] Only the ALU decoder changes, because the ALU can already shift and just needs to be told to. :: None of the five ALU operations shifts. The ALU needs a new part.

> `sll` fits the R-type pattern: same op, same registers, same write-back. What is new is an operation. So the ALU grows a shifter (an extra input on its result mux, with a new ALUControl code) and the ALU decoder maps funct3 = 001 to it. Nothing about the datapath wiring or the main decoder changes.
```

```quiz
From DDCA Exercise 7.3 (c): add `srl`, a shift right (R-type, funct3 = 101; note sll's funct3 is 001). Tick every part that has to change.

- [x] The ALU needs a right shifter and a new ALUControl code.
- [x] The ALU decoder needs a row for funct3 = 101.
- [ ] The main decoder needs a new row, because a right shift is a new kind of instruction. :: `srl` is an R-type (op = 51), and the R-type row already sets every datapath signal it needs.
- [ ] The result mux needs a fourth input for the shifted value. :: The shifter sits inside the ALU. The ALU's output goes to the same ALUResult input as always.
- [ ] ImmSrc needs a new code, because the shift amount is a constant. :: `srl` takes its amount from rs2, not from an immediate. (Only the immediate forms, `srli`, use a constant.)

> The only new thing is the operation. It goes into the ALU (a shifter and a code) and the ALU decoder (a row). The main decoder, the datapath muxes and the immediate logic are untouched.
```

(d) `bne rs1, rs2, offset` branches when the registers are *different*. It is a B-type instruction like `beq`, with funct3 = 001 instead of 000. The main decoder reads only `op`, so `bne` already gets the `beq` row (ImmSrc = 10, Branch = 1, ALUOp = 01) and the ALU subtracts. What has to change is how Zero is used. For `beq` a branch is taken when Zero = 1. For `bne` it is taken when Zero = 0. funct3's lowest bit, `instr[12]`, tells them apart (0 for `beq`, 1 for `bne`), so the new equation is: `PCSrc = (Branch & (Zero ^ instr[12])) | Jump`.

```code
title: Exercise 7.3(d): bne
lang: sv
hint: Press Check. With the starter `bne` never branches when the registers differ.
hint: A `beq` is taken when Zero is 1, a `bne` when Zero is 0. XOR Zero with `instr[12]` to flip the meaning for `bne`.
hint: `assign PCSrc = (Branch & (Zero ^ instr[12])) | Jump;`
Change one line of `control_unit` so that it also runs `bne`. `main_dec` and `alu_dec` are given and don't change.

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

## From the textbook: DDCA Exercise 7.9

Exercise 7.9 asks to "modify the HDL code for the single-cycle RISC-V processor ... to handle one of the new instructions from Exercise 7.3." Here is a version for this course's control unit, in the spirit of Exercise 7.9 (Based on DDCA Exercise 7.9): give `control_unit` both `xor` and `bne`. The check uses fresh words: `xor x10, x11, x12` (0x00C5C533), `bne x10, x11, 16` (0x00B51863) and `beq x10, x11, 16` (0x00B50863).

```code
title: Based on Exercise 7.9: xor and bne together
lang: sv
hint: Press Check. The unmodified unit gets `xor` wrong and takes `bne` the wrong way round.
hint: Two edits: a funct3 = 100 row in `alu_dec`, and a different PCSrc line in `control_unit`.
hint: `3'b100: ALUControl = 3'b100;` in `alu_dec`, and `assign PCSrc = (Branch & (Zero ^ instr[12])) | Jump;`
Edit the modules so that `control_unit` runs `xor` and `bne` as well as everything it ran before.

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
  instr = 32'h00C5C533; Zero = 0; #1
  `CHECK("00C5C533 xor x10,x11,x12: ALUControl = 100", ALUControl, 3'b100)
  `CHECK("00C5C533 xor: RegWrite", RegWrite, 1'b1)
  `CHECK("00C5C533 xor: ALUSrc", ALUSrc, 1'b0)
  `CHECK("00C5C533 xor: PCSrc", PCSrc, 1'b0)
  instr = 32'h00B51863; Zero = 0; #1
  `CHECK("00B51863 bne x10,x11,16, registers differ: PCSrc", PCSrc, 1'b1)
  `CHECK("00B51863 bne: ALUControl = subtract", ALUControl, 3'b001)
  `CHECK("00B51863 bne: ImmSrc = 10", ImmSrc, 2'b10)
  `CHECK("00B51863 bne: RegWrite", RegWrite, 1'b0)
  instr = 32'h00B51863; Zero = 1; #1 `CHECK("00B51863 bne, registers equal: PCSrc", PCSrc, 1'b0)
  instr = 32'h00B50863; Zero = 1; #1 `CHECK("00B50863 beq x10,x11,16, registers equal: PCSrc", PCSrc, 1'b1)
  instr = 32'h00B50863; Zero = 0; #1 `CHECK("00B50863 beq, registers differ: PCSrc", PCSrc, 1'b0)
  instr = 32'h402383B3; Zero = 0; #1 `CHECK("402383B3 sub x7,x7,x2: ALUControl", ALUControl, 3'b001)
  instr = 32'hFF718393; Zero = 0; #1 `CHECK("FF718393 addi x7,x3,-9: ALUControl", ALUControl, 3'b000)
  instr = 32'h0041A233; Zero = 0; #1 `CHECK("0041A233 slt x4,x3,x4: ALUControl", ALUControl, 3'b101)
  instr = 32'h008001EF; Zero = 1; #1 `CHECK("008001EF jal: PCSrc", PCSrc, 1'b1)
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
          3'b100:  ALUControl = 3'b100;   // xor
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
  assign PCSrc = (Branch & (Zero ^ instr[12])) | Jump;
endmodule

~~~
```

## From the textbook: DDCA Exercise 7.5

Exercise 7.5 extends the instruction set with `lwpostinc`: "`lwpostinc rd, imm(rs)` is equivalent to the following two instructions: `lw rd, 0(rs)` and `addi rs, rs, imm`." It asks you to do what Exercise 7.3 asks for it. Try it in your own words first (what changes in the datapath, and what new control is needed?), then pick every point that belongs in a good answer.

```quiz
From DDCA Exercise 7.5 (`lwpostinc rd, imm(rs)`): explain what has to change in the single-cycle processor. Pick every point that belongs in a good answer.

- [x] The register file needs a second write port, because one instruction writes both rd (the loaded value) and rs (rs + imm).
- [x] The address sent to the data memory is rs itself, not rs + imm. The ALU's second input needs a 0 for this (or the address is taken straight from RD1), and a separate adder makes rs + imm for the second write.
- [x] A new control signal (or a wider main-decoder table) must say "also write rs with the incremented address", and the main decoder needs a row for the new instruction.
- [ ] The data memory needs a second write port, since the instruction updates two things. :: The instruction only reads memory. Its second update goes to a register.
- [ ] The PC needs a second adder, because the instruction moves forward twice. :: The PC moves once, to PC + 4. The second update is to the register rs.
- [ ] Nothing in the main decoder changes, because `lw` already does the memory part. :: The new op code needs its own row, and two extra signals (the second write and the new ALUSrc setting) have to come from somewhere.

> Model answer: this single instruction does two register writes in one cycle. The register file therefore needs a second write port (the textbook's register file has only one). The load address is rs + 0, so ALUSrc needs a way to pick the constant 0 (or the address bypasses the adder), and a second adder computes rs + imm to be written back into rs. A new control signal turns on the second write, and the main decoder gets a new row. Real processors often avoid this by splitting such an instruction into two simple internal steps, called micro-operations, which [Review: the pipeline and beyond](#/m7-review-2) comes back to.
```

## From Lecture 19

```quiz
From Lecture 19 (Nov 17): counting the control unit's wires, the lecturer says "You want to do a 12 input K-map? No. Map. No. Yes. Awesome exam question." The split design has a main decoder with 7 inputs (the 7 opcode bits) and an ALU decoder with 7 inputs (ALUOp, funct3, op5 and funct7b5). If each decoder is written as one truth table with 2^inputs rows, how many rows do the two tables have in total? Type a number.

= 256
hint: Each table has 2^7 rows.
hint: 128 + 128.

> 2^7 = 128 rows for each decoder, 256 in total. One 12-input table would need 2^12 = 4096 rows for each of its ten outputs. Splitting works because each output depends on only a few of the twelve inputs, and the main decoder's ALUOp output carries just what the ALU decoder needs to know about the opcode.
```

## From Lab 11 (small pieces)

Lab 11's processor can run only 13 instructions: `add`, `sub`, `and`, `or`, `slt`, `addi`, `andi`, `ori`, `slti`, `beq`, `lw`, `sw` and `jal`. A program for it has to avoid everything else. These four questions are about that.

```code
title: A big constant, by doubling
lang: riscv
hint: Press Check. The starter returns the small constant.
hint: Doubling a number shifts it left by one bit. You need to shift 0x123 left by 20 bits, so double it 20 times.
hint: `add a0, a0, a0` twenty times (write it out or use a short loop with a counter).
Write `big`: with only `addi` and `add` (no `lui` and no shifts, which the CPU lacks), return 0x12300000 in `a0`.

~~~starter
big:
  addi a0, zero, 0x123
  ret
~~~
~~~check
case: big()
  call big
expect a0 = 0x12300000
~~~
~~~solution
big:
  addi a0, zero, 0x123
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  add  a0, a0, a0
  ret
~~~
```

```quiz
Here is a short program. (The assembler's real forms: `mv` is `addi rd, rs, 0` on the course servers, `j` is `jal x0`, `ret` is `jalr x0, 0(ra)`, `li` with a big number is `lui` plus `addi`, and `la` is `auipc` plus `addi`.) Which lines can't the Lab 11 CPU run? Tick every one.

~~~asm
        li   t0, 0x12345678
        la   t1, table
        lw   t2, 0(t1)
        mv   t3, t2
        slli t4, t3, 2
        bge  t3, t0, done
        addi t3, t3, 1
        j    main
done:   ret
~~~

- [x] `li t0, 0x12345678`
- [x] `la t1, table`
- [x] `slli t4, t3, 2`
- [x] `bge t3, t0, done`
- [x] `ret`
- [ ] `lw t2, 0(t1)` :: `lw` is one of the 13 instructions.
- [ ] `mv t3, t2` :: `mv` is `addi t3, t2, 0` (RARS writes it as `add t3, x0, t2`). Both `addi` and `add` are supported.
- [ ] `j main` :: `j` is `jal x0, main`, and `jal` is supported.
- [ ] `addi t3, t3, 1` :: `addi` is supported.

> `li` with a big value needs `lui`, and `la` needs `auipc`: neither is in the list. `slli` is a shift, which the CPU lacks. `bge` is a different branch (funct3 = 101): only `beq` is supported. `ret` is `jalr`, which is not supported either. The others expand to supported instructions.
```

```quiz
Lab 11 says a data location "must small enough to fit into a positive immediate field (< 0x800) and small enough to fit the dram module (< 0x100)". Why are there two limits, and why are they those numbers?

- [ ] The immediate is 12 bits, so its largest value is 0xFFF, and the memory is 256 bits big, so the limit is 0x100. :: The immediate is a signed number: bit 11 is the sign, so only values below 0x800 are positive. And the memory has 256 bytes, not bits.
- [ ] The first limit protects the instruction memory from stray stores, and the second one protects the register file. :: Both limits are about the address of a data word: the first about the offset in `lw`/`sw`, the second about the memory.
- [ ] Both limits come from the 32-bit width of the PC, which is also why both of them are powers of two. :: The PC isn't involved. The limits come from the instruction's immediate field and the size of the memory.
- [x] The `lw` offset is 12-bit signed, so 0x800 and up would read as negative; and the data memory is 0x100 bytes, so 0x100 or more is past its end.

> `lw t0, 0x80(zero)` puts 0x80 in the 12-bit immediate: fine, and below 0x100, so the word exists. 0x800 would be read as -2048, and 0x100 or more is outside the 256 bytes of the data memory. The smaller limit wins: addresses must be below 0x100.
```

```code
title: The larger of two numbers
lang: riscv
hint: Press Check. The starter returns a0 unchanged.
hint: `slt t0, a0, a1` makes t0 = 1 when a0 < a1. If t0 is 0, keep a0. Otherwise copy a1 into a0.
hint: `slt t0, a0, a1` / `beq t0, zero, keep` / `add a0, a1, zero` / `keep:` / `ret`
Write `max2` using only instructions the Lab 11 CPU can run (`ret` is only there so the check can call it): return the larger of the two signed numbers `a0` and `a1` in `a0`.

~~~starter
max2:
  ret
~~~
~~~check
case: max2(3, 7)
  li a0, 3
  li a1, 7
  call max2
expect a0 = 7
case: max2(7, 3)
  li a0, 7
  li a1, 3
  call max2
expect a0 = 7
case: max2(-2, -5)
  li a0, -2
  li a1, -5
  call max2
expect a0 = -2
case: max2(4, 4)
  li a0, 4
  li a1, 4
  call max2
expect a0 = 4
~~~
~~~solution
max2:
  slt  t0, a0, a1
  beq  t0, zero, keep
  add  a0, a1, zero
keep:
  ret
~~~
```

## New questions

```quiz
Fill in the control signals for `slti x5, x6, 7` (word 0x00732293), in the order RegWrite, ImmSrc, ALUSrc, MemWrite, ResultSrc, Branch, ALUOp, Jump, ALUControl. Use bits, and spaces don't matter.

= 1 00 1 0 00 0 10 0 101
hint: `slti` is an I-type ALU instruction, so use the `addi` row of the main decoder.
hint: The ALU decoder sees ALUOp = 10 and funct3 = 010, which is the set-less-than code.

> The main decoder gives the I-type ALU row: 1 00 1 0 00 0 10 0. The ALU decoder sees ALUOp = 10 and funct3 = 010 and picks 101 (set-less-than). Nothing in the datapath is special for `slti`: it is `addi` with a different ALUControl.
```

Two questions in the spirit of Exercise 7.2, which repeats 7.1 with a stuck-at-1 fault (Based on DDCA Exercise 7.2; the book has no solution for it, so reason from the table):

```quiz
Based on DDCA Exercise 7.2 (a): RegWrite is stuck at 1. Which instructions now do something wrong? Tick every one.

- [x] `sw`: the register file also writes, to the register named by the offset's low bits.
- [x] `beq`: the register file writes the register named by bits 11:7, which hold part of the offset.
- [ ] `lw` :: `lw` already has RegWrite = 1.
- [ ] `add` :: R-type already has RegWrite = 1.
- [ ] `jal` :: `jal` already has RegWrite = 1 (it writes the return address).

> RegWrite is already 1 for `lw`, R-type, `addi` and `jal`. It is 0 only for `sw` and `beq`, and those two have no rd. Their bits 11:7 are offset bits, so the register file would overwrite whatever register those bits happen to name with the value on its data input.
```

```quiz
Based on DDCA Exercise 7.2 (c): ALUOp0 is stuck at 1. (Assume the ALU decoder treats ALUOp = 11 like 10, as `alu_dec` does.) Which instructions now do something wrong? Tick every one.

- [x] `lw`: ALUOp becomes 01, so the ALU subtracts and the address is rs1 minus the offset.
- [x] `sw`: ALUOp becomes 01, so the store goes to the wrong address.
- [ ] `beq` :: `beq` already has ALUOp = 01.
- [ ] `add` :: R-type has ALUOp = 10, and 11 is read the same way, so funct3 still decides.
- [ ] `jal` :: `jal` doesn't use the ALU result.

> `lw` and `sw` have ALUOp = 00, which means add. With bit 0 forced to 1 it reads 01, which means subtract. The address becomes rs1 - offset. With offset 0 nothing would show, which is why a test program uses non-zero offsets.
```

```quiz
The critical path of a `beq` runs: PC clock-to-Q, instruction memory, register file read, ALU, the AND-OR gate that makes PCSrc, the PCNext mux, and the setup time of the PC. With tpcq = 40, tmem = 200, tRFread = 100, tALU = 120, tAND-OR = 20, tmux = 30 and tsetup = 50 (all in ps), how long is that path? Type a number.

= 560
hint: Add the seven terms. There is only one memory read.
hint: 40 + 200 + 100 + 120 + 20 + 30 + 50.

> 40 + 200 + 100 + 120 + 20 + 30 + 50 = 560 ps. That is shorter than the `lw` path (750 ps), which has a second memory read and ends in a longer setup. Because one clock serves every instruction, the `lw` still sets the period.
```

## Recap

- A stuck control wire only hurts the instructions that need a 1 (or a 0) there: read the main decoder's table row by row. Write enables RegWrite and MemWrite matter for every instruction that is not supposed to write.
- New instructions mostly add a row, an ALU operation or a Zero rule: `xor` is an ALU operation plus an ALU decoder row, `bne` is `PCSrc = (Branch & (Zero ^ instr[12])) | Jump`, and `sll`/`srl` are an ALU shifter plus a row.
- Lab 11's CPU runs only 13 instructions. `li`/`la` with big values, shifts, `bge` and `ret` need others, and a data offset must be below 0x800 (12-bit signed) and inside the memory (below 0x100).
- Splitting the control unit turns one 12-input table into two 7-input tables and a gate.
