# The main decoder

```video
EZb1_VF-yMg | DDCA Ch7 - Part 4: RISC-V Single-Cycle Processor: Control · Sarah Harris · 15 min
```

By the end of this lesson you can read one row of the main decoder's table as "which mux, which write enable", and write `main_dec`, the circuit that turns an opcode into the control signals for `lw`, `sw`, R-type and `beq`.

In Unit 1 the datapath got its control wires from outside: the checks set RegWrite, ALUSrc and the rest by hand. A real processor has to set them itself, from the instruction word, in the same cycle. The circuit that does it is the **control unit**. It has no flip-flops. It is pure gates: the 32 wires from the instruction memory come in, a short delay later the control wires settle, and the datapath's muxes and write enables switch to match. Its inputs are only the bits that say *what the instruction is*: `op` (bits 6:0), `funct3` (14:12), `funct7b5` (bit 30), and `Zero` from the ALU.

## Step 1: Split one big table into small ones

Count the wires. The control unit reads 7 + 3 + 1 + 1 = 12 bits (op, funct3, bit 30, Zero) and drives 10 wires: RegWrite, MemWrite, ALUSrc, ResultSrc, ImmSrc (2), ALUControl (3) and PCSrc. As a truth table, each output would need 2^12 = 4096 rows. Lecture 19 jokes about it: a 12-input K-map ([Minimizing with K-maps](#/m2-kmap-2) stopped at 4 inputs, for good reason).

The table is mostly empty of ideas, though. Which wires depend on which inputs? The datapath muxes and write enables depend only on `op`. Only the ALU's operation needs funct3 and bit 30. Taking a branch needs `Zero`. So the course splits the control unit into three pieces:

```text
                        +-----------+--> RegWrite, ImmSrc[1:0], ALUSrc, MemWrite, ResultSrc
 op = instr[6:0] ------>| main_dec  |--> Branch ------------------------+
                        |           |--> ALUOp[1:0] --+                (AND)--> PCSrc
                        +-----------+                 v                 ^
 funct3, bit 30, op5 -----------------------------> alu_dec --> ALUControl[2:0]
                                                                        Zero ---+
```

This lesson builds `main_dec`: 7 input bits, so a 128-row table. The next lesson builds `alu_dec`. The last piece is one AND gate, `PCSrc = Branch & Zero`, which you already wrote in [beq: choosing the next PC](#/m7-dp-5).

The first job of `main_dec` is to recognise the instruction. That is a decoder, as in [The decoder](#/m2-block-3): 7 wires in, and one line goes high for the matching opcode. The opcodes are the ones from [Reading machine code, and addressing modes](#/m5-enc-5): `lw` 3, `sw` 35, R-type 51, `beq` 99. Here is `lw`:

```text
 op = 0000011 (3)  -->  is_lw = 1,  is_sw = 0,  is_r = 0,  is_beq = 0
 op = 0110011 (51) -->  is_lw = 0,  is_sw = 0,  is_r = 1,  is_beq = 0
 op = 0000000 (0)  -->  all four 0 (not an instruction we know)
```

```code
title: Recognise the instruction
lang: sv
hint: Press Check. The starter only recognises `lw`; the other three lines are tied to 0.
hint: Each line is a comparison of `op` with the opcode: 35 for `sw`, 51 for R-type, 99 for `beq`.
hint: `assign is_sw = (op == 7'd35);` and the same shape for `7'd51` and `7'd99`.
Write `instr_kind`. Each output is 1 only when `op` is that instruction's opcode. For any other opcode, all four are 0.

~~~starter
module instr_kind(input  logic [6:0] op,
                  output logic       is_lw, is_sw, is_r, is_beq);
  assign is_lw  = (op == 7'd3);
  assign is_sw  = 1'b0;
  assign is_r   = 1'b0;
  assign is_beq = 1'b0;
endmodule
~~~
~~~check
logic [6:0] op; logic is_lw, is_sw, is_r, is_beq;
instr_kind dut(.op(op), .is_lw(is_lw), .is_sw(is_sw), .is_r(is_r), .is_beq(is_beq));
initial begin
  op = 7'd3;   #1 `CHECK("op 3 (lw): is_lw", is_lw, 1'b1)  `CHECK("op 3 (lw): the others are 0", {is_sw, is_r, is_beq}, 3'b000)
  op = 7'd35;  #1 `CHECK("op 35 (sw): is_sw", is_sw, 1'b1)  `CHECK("op 35 (sw): the others are 0", {is_lw, is_r, is_beq}, 3'b000)
  op = 7'd51;  #1 `CHECK("op 51 (R-type): is_r", is_r, 1'b1)  `CHECK("op 51 (R-type): the others are 0", {is_lw, is_sw, is_beq}, 3'b000)
  op = 7'd99;  #1 `CHECK("op 99 (beq): is_beq", is_beq, 1'b1)  `CHECK("op 99 (beq): the others are 0", {is_lw, is_sw, is_r}, 3'b000)
  op = 7'd19;  #1 `CHECK("op 19 (addi, not known yet): all 0", {is_lw, is_sw, is_r, is_beq}, 4'b0000)
  op = 7'd0;   #1 `CHECK("op 0: all 0", {is_lw, is_sw, is_r, is_beq}, 4'b0000)
  op = 7'd127; #1 `CHECK("op 127: all 0", {is_lw, is_sw, is_r, is_beq}, 4'b0000)
  $finish;
end
~~~
~~~solution
module instr_kind(input  logic [6:0] op,
                  output logic       is_lw, is_sw, is_r, is_beq);
  assign is_lw  = (op == 7'd3);
  assign is_sw  = (op == 7'd35);
  assign is_r   = (op == 7'd51);
  assign is_beq = (op == 7'd99);
endmodule
~~~
```

```quiz
The control unit could be one table with 12 inputs. Why does the course split it into `main_dec`, `alu_dec` and an AND gate instead?

- [ ] A single table can't be built from gates, so one level of logic has to feed another. :: Any truth table can be built from gates, even a huge one. The reason is size, not possibility.
- [x] Most outputs depend on only a few inputs, so small tables replace one with 4096 rows per output.
- [ ] funct3 and funct7 arrive from the instruction memory later than `op`, so they need their own circuit. :: All 32 bits leave the instruction memory at the same moment. Speed isn't the reason.
- [ ] A truth table is allowed only one output, so the ten outputs need ten separate circuits. :: A table can have many output columns. Splitting is about which inputs matter, not how many outputs there are.

> The datapath's muxes and write enables depend only on `op`, the ALU's operation depends on ALUOp, funct3 and two more bits, and PCSrc is just Branch AND Zero. Each small piece has 7 or fewer inputs (128 rows at most), instead of 4096 rows for each of ten outputs.
```

## Step 2: Read the table row by row

The main decoder's table has one row per instruction. Each column is a wire. Every 1 or 0 in it is a setting you already met in Unit 1. Here is the table for the four instructions. An **X** is a don't care, as in [Don't cares](#/m2-kmap-3):

```text
 op   instr    RegWrite ImmSrc ALUSrc MemWrite ResultSrc Branch ALUOp
  3   lw          1       00      1       0        1        0     00
 35   sw          0       01      1       1        X        0     00
 51   R-type      1       XX      0       0        0        0     10
 99   beq         0       10      0       0        X        1     01
```

Read the `lw` row as wires. RegWrite = 1: the register file writes at the edge. ImmSrc = 00: `extend` uses its I-type row. ALUSrc = 1: SrcB is the immediate, so the ALU adds rs1 and the offset. MemWrite = 0: the data memory is only read. ResultSrc = 1: the value written back is ReadData. Branch = 0: the PC just steps. **ALUOp** is new. It is not for the ALU itself. It is a 2-bit message to `alu_dec` saying what kind of instruction this is: 00 means "add" (`lw`, `sw`: the address), 01 means "subtract" (`beq`: compare) and 10 means "look at funct3" (R-type). The next lesson reads it.

Each output wire is an OR of the decoder lines. RegWrite is 1 for `lw` and for R-type, so `RegWrite = is_lw | is_r`. ALUSrc is 1 for `lw` and `sw`, so `ALUSrc = is_lw | is_sw`. For a 2-bit column, each bit is its own OR: ImmSrc is 01 for `sw`, so its low bit is `is_sw`.

```code
title: Turn the columns into OR gates
lang: sv
hint: Press Check. The starter wires only RegWrite and ties the rest to 0, so `sw` fails.
hint: For each wire, list the instructions with a 1 in its column. ResultSrc is 1 only for `lw` (the X rows can be 0). ImmSrc[1] is 1 only for `beq`. ALUOp[1] is 1 only for R-type, ALUOp[0] only for `beq`.
hint: `assign ALUSrc = is_lw | is_sw;` `assign MemWrite = is_sw;` `assign ResultSrc = is_lw;` `assign Branch = is_beq;` `assign ImmSrc = {is_beq, is_sw};` `assign ALUOp = {is_r, is_beq};`
Finish `or_planes`. The four `is_` lines come from the decoder (the check drives them). Write every output so the four rows above hold. Where the table has an X, you may choose any value.

~~~starter
module or_planes(input  logic       is_lw, is_sw, is_r, is_beq,
                 output logic       RegWrite, ALUSrc, MemWrite, ResultSrc, Branch,
                 output logic [1:0] ImmSrc, ALUOp);
  assign RegWrite  = is_lw | is_r;
  assign ALUSrc    = 1'b0;
  assign MemWrite  = 1'b0;
  assign ResultSrc = 1'b0;
  assign Branch    = 1'b0;
  assign ImmSrc    = 2'b00;
  assign ALUOp     = 2'b00;
endmodule
~~~
~~~check
logic is_lw, is_sw, is_r, is_beq, RegWrite, ALUSrc, MemWrite, ResultSrc, Branch;
logic [1:0] ImmSrc, ALUOp;
or_planes dut(.is_lw(is_lw), .is_sw(is_sw), .is_r(is_r), .is_beq(is_beq), .RegWrite(RegWrite),
              .ALUSrc(ALUSrc), .MemWrite(MemWrite), .ResultSrc(ResultSrc), .Branch(Branch),
              .ImmSrc(ImmSrc), .ALUOp(ALUOp));
initial begin
  {is_lw, is_sw, is_r, is_beq} = 4'b1000; #1 `CHECK("lw: RegWrite", RegWrite, 1'b1)
                                             `CHECK("lw: ImmSrc", ImmSrc, 2'b00)
                                             `CHECK("lw: ALUSrc", ALUSrc, 1'b1)
                                             `CHECK("lw: MemWrite", MemWrite, 1'b0)
                                             `CHECK("lw: ResultSrc", ResultSrc, 2'b01)
                                             `CHECK("lw: Branch", Branch, 1'b0)
                                             `CHECK("lw: ALUOp", ALUOp, 2'b00)
  {is_lw, is_sw, is_r, is_beq} = 4'b0100; #1 `CHECK("sw: RegWrite", RegWrite, 1'b0)
                                             `CHECK("sw: ImmSrc", ImmSrc, 2'b01)
                                             `CHECK("sw: ALUSrc", ALUSrc, 1'b1)
                                             `CHECK("sw: MemWrite", MemWrite, 1'b1)
                                             `CHECK("sw: Branch", Branch, 1'b0)
                                             `CHECK("sw: ALUOp", ALUOp, 2'b00)
  {is_lw, is_sw, is_r, is_beq} = 4'b0010; #1 `CHECK("R-type: RegWrite", RegWrite, 1'b1)
                                             `CHECK("R-type: ALUSrc", ALUSrc, 1'b0)
                                             `CHECK("R-type: MemWrite", MemWrite, 1'b0)
                                             `CHECK("R-type: ResultSrc", ResultSrc, 2'b00)
                                             `CHECK("R-type: Branch", Branch, 1'b0)
                                             `CHECK("R-type: ALUOp", ALUOp, 2'b10)
  {is_lw, is_sw, is_r, is_beq} = 4'b0001; #1 `CHECK("beq: RegWrite", RegWrite, 1'b0)
                                             `CHECK("beq: ImmSrc", ImmSrc, 2'b10)
                                             `CHECK("beq: ALUSrc", ALUSrc, 1'b0)
                                             `CHECK("beq: MemWrite", MemWrite, 1'b0)
                                             `CHECK("beq: Branch", Branch, 1'b1)
                                             `CHECK("beq: ALUOp", ALUOp, 2'b01)
  {is_lw, is_sw, is_r, is_beq} = 4'b0000; #1 `CHECK("no instruction: RegWrite", RegWrite, 1'b0)
                                           `CHECK("no instruction: MemWrite", MemWrite, 1'b0)
                                           `CHECK("no instruction: Branch", Branch, 1'b0)
  $finish;
end
~~~
~~~solution
module or_planes(input  logic       is_lw, is_sw, is_r, is_beq,
                 output logic       RegWrite, ALUSrc, MemWrite, ResultSrc, Branch,
                 output logic [1:0] ImmSrc, ALUOp);
  assign RegWrite  = is_lw | is_r;
  assign ALUSrc    = is_lw | is_sw;
  assign MemWrite  = is_sw;
  assign ResultSrc = is_lw;       // X for sw and beq: choose 0 where it costs nothing
  assign Branch    = is_beq;
  assign ImmSrc    = {is_beq, is_sw};   // 00 lw, 01 sw, 10 beq; R-type's XX comes out 00
  assign ALUOp     = {is_r, is_beq};    // 00 lw/sw, 10 R-type, 01 beq
endmodule
~~~
```

```quiz
The `sw` row has ALUSrc = 1. Why?

- [ ] A store must pass rs2 through the ALU on its way to the data memory. :: rs2 reaches the memory's data input directly, as WriteData. The ALU isn't on that path.
- [ ] ALUSrc = 1 is what turns on the data memory's write. :: That is MemWrite's job. ALUSrc only picks the ALU's second input.
- [ ] The register file has only one read port, so the second input must come from the immediate. :: The register file has two read ports, and a `sw` needs rs2 on the second one as the data to store.
- [x] The ALU must add rs1 and the offset to make the address, so SrcB has to be ImmExt, not rs2.

> `sw x6, 8(x9)` stores rs2 (x6) at address x9 + 8. The ALU makes that address. With ALUSrc = 0 it would add x9 and x6 and store at the wrong place, while the 8 is ignored.
```

## Step 3: The same table as a case

`or_planes` shows what the logic is. It is not how people write it. In SystemVerilog you write the table's rows directly, the way [always_comb and if](#/m2-proc-1) and [case statements and inferred latches](#/m2-proc-2) taught: **defaults first**, then a `case` on `op` where each instruction sets only its own signals.

```text
 always_comb begin
   RegWrite = 0; MemWrite = 0;                // defaults: nothing is written
   ALUSrc = 0; ResultSrc = 0; ImmSrc = 2'b00;
   case (op)
     7'd3: begin RegWrite = 1; ALUSrc = 1; ResultSrc = 1; end   // lw
     ...
```

The defaults do two jobs. They stop a latch, because every signal now has a value on every path through the block. And they say what a word we don't know does. The table lists only four opcodes, so what should `op = 0` do? Real hardware does see unknown words: an instruction memory that has not been loaded yet returns 0x00000000. For the write enables the safe answer is "write nothing". For the don't-care wires, the default is simply any value.

```code
title: Two rows as defaults and a case
lang: sv
hint: Press Check. With no case rows, `lw` and `sw` get only the defaults.
hint: `7'd3` is `lw`: RegWrite, ALUSrc and ResultSrc are 1. `7'd35` is `sw`: ImmSrc is 01, ALUSrc and MemWrite are 1.
hint: `7'd3: begin RegWrite = 1; ALUSrc = 1; ResultSrc = 1; end` then `7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end`
Write the two rows of `lwsw_dec` inside the `case`. The defaults are already there. Unknown opcodes must write nothing.

~~~starter
module lwsw_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, ResultSrc,
                output logic [1:0] ImmSrc);
  always_comb begin
    RegWrite = 0; MemWrite = 0;
    ALUSrc = 0; ResultSrc = 0; ImmSrc = 2'b00;
    case (op)
      default: ;
    endcase
  end
endmodule
~~~
~~~check
logic [6:0] op; logic RegWrite, ALUSrc, MemWrite, ResultSrc; logic [1:0] ImmSrc;
lwsw_dec dut(.op(op), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
             .ResultSrc(ResultSrc), .ImmSrc(ImmSrc));
initial begin
  op = 7'd3; #1
  `CHECK("lw: RegWrite", RegWrite, 1'b1)   `CHECK("lw: ImmSrc", ImmSrc, 2'b00)  `CHECK("lw: ALUSrc", ALUSrc, 1'b1)
  `CHECK("lw: MemWrite", MemWrite, 1'b0)   `CHECK("lw: ResultSrc", ResultSrc, 1'b1)
  op = 7'd35; #1
  `CHECK("sw: RegWrite", RegWrite, 1'b0)   `CHECK("sw: ImmSrc", ImmSrc, 2'b01)  `CHECK("sw: ALUSrc", ALUSrc, 1'b1)
  `CHECK("sw: MemWrite", MemWrite, 1'b1)
  op = 7'd0; #1
  `CHECK("op 0 (an empty instruction memory): RegWrite", RegWrite, 1'b0)
  `CHECK("op 0: MemWrite", MemWrite, 1'b0)
  op = 7'd51; #1
  `CHECK("op 51 (not in this two-row decoder): RegWrite", RegWrite, 1'b0)
  `CHECK("op 51: MemWrite", MemWrite, 1'b0)
  $finish;
end
~~~
~~~solution
module lwsw_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, ResultSrc,
                output logic [1:0] ImmSrc);
  always_comb begin
    RegWrite = 0; MemWrite = 0;
    ALUSrc = 0; ResultSrc = 0; ImmSrc = 2'b00;
    case (op)
      7'd3:  begin RegWrite = 1; ALUSrc = 1; ResultSrc = 1; end   // lw
      7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end  // sw
      default: ;
    endcase
  end
endmodule
~~~
```

```quiz
The instruction memory hasn't been loaded yet, so the processor reads 0x00000000. Its opcode, 0, is in none of the table's rows. What should `main_dec` do with RegWrite and MemWrite?

- [x] Set both to 0, so an unknown word changes no register and no memory.
- [ ] Give any value, because the table says X for other opcodes, and X means don't care. :: The table's X marks outputs that can't matter for a known instruction. A write enable on a garbage word writes real data.
- [ ] Set RegWrite = 1, because writing x0 is harmless, and keep MemWrite = 0. :: This works only for the word 0, whose rd is x0. A different unknown word has some other rd, and that register gets overwritten.
- [ ] Set both to 1, so the processor notices when it runs a bad word. :: Nothing is checking. Both would simply write garbage into a register and into memory.

> A write enable acts at the clock edge, so a wrong 1 destroys real data. Setting the defaults of RegWrite, MemWrite (and Branch) to 0 means an unknown word is a no-op that moves on to the next instruction.
```

## Step 4: All four rows

Add the other two rows. R-type: RegWrite = 1, ALUSrc = 0, ALUOp = 10 (the ALU decoder will look at funct3). `beq`: ImmSrc = 10, Branch = 1, ALUOp = 01 (subtract). Don't-care wires keep their default. R-type's ImmSrc is X, so the default 00 is fine. `sw` and `beq` have ResultSrc = X, so the default 0 is fine too.

Why can an X be filled in freely, but MemWrite can't? An X wire must only reach something that is not selected or not used. R-type's ImmSrc changes ImmExt, but ALUSrc = 0 doesn't pick ImmExt. A write enable reaches memory or the register file directly, so it is never an X ([Don't cares](#/m2-kmap-3) said the same: a check tests only the care rows).

```code
title: The main decoder
lang: sv
hint: Press Check. The `lw` and `sw` rows are there. R-type and `beq` still get only the defaults.
hint: R-type (op 51): RegWrite = 1 and ALUOp = 2'b10. `beq` (op 99): ImmSrc = 2'b10, Branch = 1 and ALUOp = 2'b01.
hint: `7'd51: begin RegWrite = 1; ALUOp = 2'b10; end` and `7'd99: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end`
Add the R-type and `beq` rows to `main_dec`. The check only tests the signals that are not X.

~~~starter
module main_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, ResultSrc, Branch,
                output logic [1:0] ImmSrc, ALUOp);
  always_comb begin
    RegWrite = 0; MemWrite = 0; Branch = 0;
    ALUSrc = 0; ResultSrc = 0; ImmSrc = 2'b00; ALUOp = 2'b00;
    case (op)
      7'd3:  begin RegWrite = 1; ALUSrc = 1; ResultSrc = 1; end   // lw
      7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end  // sw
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
  op = 7'd0; #1 `CHECK("op 0: RegWrite", RegWrite, 1'b0)  `CHECK("op 0: MemWrite", MemWrite, 1'b0)  `CHECK("op 0: Branch", Branch, 1'b0)
  op = 7'd127; #1 `CHECK("op 127: RegWrite", RegWrite, 1'b0)  `CHECK("op 127: MemWrite", MemWrite, 1'b0)  `CHECK("op 127: Branch", Branch, 1'b0)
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
      default: ;
    endcase
  end
endmodule
~~~
```

```quiz
A teammate writes `ResultSrc = 1` in the `sw` row, where the table has an X. What happens to `sw x6, 8(x9)`?

- [ ] It breaks, because ResultSrc = 1 makes the data memory write ReadData back into itself. :: ResultSrc only picks what goes to the register file's data input. The memory's write is MemWrite.
- [ ] It breaks, because ResultSrc = 1 also turns RegWrite on. :: Each control wire is separate. RegWrite is set by its own column.
- [x] It still works: ResultSrc only picks what goes to the register file, and `sw` writes no register.
- [ ] It breaks, because the decoder must give exactly the table's values or the processor is not valid. :: An X means any value works. Only the care entries have to match.

> A don't care is a wire that reaches nothing that matters for that instruction. If the teammate had written `MemWrite = 1` in the `lw` row, it would break: a `lw` would store a register into memory. Write enables are never X.
```

## Step 5: Put it together: from a word to the control wires

The processor gets a whole 32-bit word, not just `op`. The control unit is `main_dec` fed with `word[6:0]`, plus the AND gate for PCSrc. Below, `main_dec` is given. Write `ctrl_v1`: the wiring and the gate. The check feeds the four words of Lecture 19's example program (PC 0x1000: `lw x6, -4(x9)`, `sw x6, 8(x9)`, `or x4, x5, x6` and `beq x4, x4, L7`), with different Zero values.

```code
title: From a word to the control wires
lang: sv
hint: Press Check. The starter reads the wrong bits of the word, and PCSrc is just Zero.
hint: `op` is the lowest seven bits of the word, `word[6:0]`. PCSrc needs both facts: the instruction is a branch and Zero is 1.
hint: `.op(word[6:0])` and `assign PCSrc = Branch & Zero;`
Finish `ctrl_v1`. `main_dec` (from the last step) is given.

~~~starter
module main_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, ResultSrc, Branch,
                output logic [1:0] ImmSrc, ALUOp);
  always_comb begin
    RegWrite = 0; MemWrite = 0; Branch = 0;
    ALUSrc = 0; ResultSrc = 0; ImmSrc = 2'b00; ALUOp = 2'b00;
    case (op)
      7'd3:  begin RegWrite = 1; ALUSrc = 1; ResultSrc = 1; end
      7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end
      7'd51: begin RegWrite = 1; ALUOp = 2'b10; end
      7'd99: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end
      default: ;
    endcase
  end
endmodule

module ctrl_v1(input  logic [31:0] word,
               input  logic        Zero,
               output logic        RegWrite, ALUSrc, MemWrite, ResultSrc, PCSrc,
               output logic [1:0]  ImmSrc, ALUOp);
  logic Branch;
  main_dec md(.op(word[31:25]), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
              .ResultSrc(ResultSrc), .Branch(Branch), .ImmSrc(ImmSrc), .ALUOp(ALUOp));
  assign PCSrc = Zero;
endmodule
~~~
~~~check
logic [31:0] word; logic Zero, RegWrite, ALUSrc, MemWrite, ResultSrc, PCSrc; logic [1:0] ImmSrc, ALUOp;
ctrl_v1 dut(.word(word), .Zero(Zero), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
            .ResultSrc(ResultSrc), .PCSrc(PCSrc), .ImmSrc(ImmSrc), .ALUOp(ALUOp));
initial begin
  word = 32'hFFC4A303; Zero = 0; #1 `CHECK("FFC4A303 lw x6,-4(x9) RegWrite", RegWrite, 1'b1)
                                    `CHECK("FFC4A303 lw x6,-4(x9) ImmSrc", ImmSrc, 2'b00)
                                    `CHECK("FFC4A303 lw x6,-4(x9) ALUSrc", ALUSrc, 1'b1)
                                    `CHECK("FFC4A303 lw x6,-4(x9) MemWrite", MemWrite, 1'b0)
                                    `CHECK("FFC4A303 lw x6,-4(x9) ResultSrc", ResultSrc, 2'b01)
                                    `CHECK("FFC4A303 lw x6,-4(x9) ALUOp", ALUOp, 2'b00)
                                    `CHECK("FFC4A303 lw x6,-4(x9) PCSrc (Zero=0)", PCSrc, 1'b0)
  word = 32'hFFC4A303; Zero = 1; #1 `CHECK("FFC4A303 lw x6,-4(x9) RegWrite", RegWrite, 1'b1)
                                    `CHECK("FFC4A303 lw x6,-4(x9) ImmSrc", ImmSrc, 2'b00)
                                    `CHECK("FFC4A303 lw x6,-4(x9) ALUSrc", ALUSrc, 1'b1)
                                    `CHECK("FFC4A303 lw x6,-4(x9) MemWrite", MemWrite, 1'b0)
                                    `CHECK("FFC4A303 lw x6,-4(x9) ResultSrc", ResultSrc, 2'b01)
                                    `CHECK("FFC4A303 lw x6,-4(x9) ALUOp", ALUOp, 2'b00)
                                    `CHECK("FFC4A303 lw x6,-4(x9) PCSrc (Zero=1)", PCSrc, 1'b0)
  word = 32'h0064A423; Zero = 0; #1 `CHECK("0064A423 sw x6,8(x9) RegWrite", RegWrite, 1'b0)
                                    `CHECK("0064A423 sw x6,8(x9) ImmSrc", ImmSrc, 2'b01)
                                    `CHECK("0064A423 sw x6,8(x9) ALUSrc", ALUSrc, 1'b1)
                                    `CHECK("0064A423 sw x6,8(x9) MemWrite", MemWrite, 1'b1)
                                    `CHECK("0064A423 sw x6,8(x9) ALUOp", ALUOp, 2'b00)
                                    `CHECK("0064A423 sw x6,8(x9) PCSrc (Zero=0)", PCSrc, 1'b0)
  word = 32'h0062E233; Zero = 0; #1 `CHECK("0062E233 or x4,x5,x6 RegWrite", RegWrite, 1'b1)
                                    `CHECK("0062E233 or x4,x5,x6 ALUSrc", ALUSrc, 1'b0)
                                    `CHECK("0062E233 or x4,x5,x6 MemWrite", MemWrite, 1'b0)
                                    `CHECK("0062E233 or x4,x5,x6 ResultSrc", ResultSrc, 2'b00)
                                    `CHECK("0062E233 or x4,x5,x6 ALUOp", ALUOp, 2'b10)
                                    `CHECK("0062E233 or x4,x5,x6 PCSrc (Zero=0)", PCSrc, 1'b0)
  word = 32'h0062E233; Zero = 1; #1 `CHECK("0062E233 or x4,x5,x6 RegWrite", RegWrite, 1'b1)
                                    `CHECK("0062E233 or x4,x5,x6 ALUSrc", ALUSrc, 1'b0)
                                    `CHECK("0062E233 or x4,x5,x6 MemWrite", MemWrite, 1'b0)
                                    `CHECK("0062E233 or x4,x5,x6 ResultSrc", ResultSrc, 2'b00)
                                    `CHECK("0062E233 or x4,x5,x6 ALUOp", ALUOp, 2'b10)
                                    `CHECK("0062E233 or x4,x5,x6 PCSrc (Zero=1)", PCSrc, 1'b0)
  word = 32'hFE420AE3; Zero = 1; #1 `CHECK("FE420AE3 beq x4,x4,L7 RegWrite", RegWrite, 1'b0)
                                    `CHECK("FE420AE3 beq x4,x4,L7 ImmSrc", ImmSrc, 2'b10)
                                    `CHECK("FE420AE3 beq x4,x4,L7 ALUSrc", ALUSrc, 1'b0)
                                    `CHECK("FE420AE3 beq x4,x4,L7 MemWrite", MemWrite, 1'b0)
                                    `CHECK("FE420AE3 beq x4,x4,L7 ALUOp", ALUOp, 2'b01)
                                    `CHECK("FE420AE3 beq x4,x4,L7 PCSrc (Zero=1)", PCSrc, 1'b1)
  word = 32'hFE420AE3; Zero = 0; #1 `CHECK("FE420AE3 beq x4,x4,L7 RegWrite", RegWrite, 1'b0)
                                    `CHECK("FE420AE3 beq x4,x4,L7 ImmSrc", ImmSrc, 2'b10)
                                    `CHECK("FE420AE3 beq x4,x4,L7 ALUSrc", ALUSrc, 1'b0)
                                    `CHECK("FE420AE3 beq x4,x4,L7 MemWrite", MemWrite, 1'b0)
                                    `CHECK("FE420AE3 beq x4,x4,L7 ALUOp", ALUOp, 2'b01)
                                    `CHECK("FE420AE3 beq x4,x4,L7 PCSrc (Zero=0)", PCSrc, 1'b0)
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
      7'd3:  begin RegWrite = 1; ALUSrc = 1; ResultSrc = 1; end
      7'd35: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end
      7'd51: begin RegWrite = 1; ALUOp = 2'b10; end
      7'd99: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end
      default: ;
    endcase
  end
endmodule

module ctrl_v1(input  logic [31:0] word,
               input  logic        Zero,
               output logic        RegWrite, ALUSrc, MemWrite, ResultSrc, PCSrc,
               output logic [1:0]  ImmSrc, ALUOp);
  logic Branch;
  main_dec md(.op(word[6:0]), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
              .ResultSrc(ResultSrc), .Branch(Branch), .ImmSrc(ImmSrc), .ALUOp(ALUOp));
  assign PCSrc = Branch & Zero;
endmodule
~~~
```

```quiz
The starter above fed `main_dec` with `word[31:25]` instead of `word[6:0]`. For `lw x6, -4(x9)` (0xFFC4A303), what happens?

- [ ] It still works, because the opcode is stored twice, once at each end of the word. :: The opcode is only in bits 6:0. Bits 31:25 of a `lw` are the top of its offset.
- [ ] `main_dec` sees op = 3 anyway, because only the low bits of a 7-bit port are used. :: The port takes exactly the seven wires it is given. Here those are bits 31:25, not 6:0.
- [x] `main_dec` sees op = 127, an unknown opcode, so it gives its defaults and the `lw` writes nothing.
- [ ] `main_dec` sees op = 127 and treats it as an R-type, since it has the most 1s. :: A `case` matches exact values only. 127 is in no row, so the defaults are used.

> 0xFFC4A303 starts with 1111 1111, so bits 31:25 are 1111111 = 127. That is the top of the offset -4, not an opcode. 127 matches no row, so the defaults hold: RegWrite = 0, MemWrite = 0. The `lw` silently does nothing, and x6 never gets its 10. The defaults kept it safe, but the program is still wrong.
```

## Recap

- The control unit is combinational. Twelve input bits would mean 4096 rows per output, so it is split: `main_dec` (op), `alu_dec` (ALUOp, funct3, op5, funct7b5) and one AND gate for PCSrc.
- Each row of the main decoder's table is a set of mux selects and write enables, and ALUOp is a 2-bit message to the ALU decoder (00 add, 01 subtract, 10 look at funct3).
- Each output wire is an OR of the instructions that need a 1. In SystemVerilog you write it as defaults first, then a `case` on `op`.
- An X is a wire that reaches nothing that matters. Write enables are never X, and the default for an unknown opcode is to write nothing.
- The next lesson builds the other half: the [ALU decoder](#/m7-ctrl-2).
