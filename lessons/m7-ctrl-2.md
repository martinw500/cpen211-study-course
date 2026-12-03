# The ALU decoder

```video
EZb1_VF-yMg | DDCA Ch7 - Part 4: RISC-V Single-Cycle Processor: Control · Sarah Harris · 15 min
```

By the end of this lesson you can turn ALUOp, funct3 and two more bits into the ALU's 3-bit ALUControl, and say why telling `sub` apart from `add` takes two bits of the word, not one.

The [main decoder](#/m7-ctrl-1) gave the ALU only a rough message, ALUOp. The ALU itself needs an exact one: ALUControl, the 3-bit code from [Comparing with flags, and SLT](#/m4-alu-4): `000` add, `001` subtract, `010` AND, `011` OR, `101` set-less-than. The circuit in between is the **ALU decoder**. This lesson also uses the video's second half (the ALU decoder part).

## Step 1: Why a second decoder

Which ALU operation does each instruction need? A `lw` and a `sw` always add, to make an address. A `beq` always subtracts, to compare. Those two follow from `op` alone, and `main_dec` can say them as ALUOp = 00 and 01. An R-type instruction is different: `add`, `sub`, `and`, `or` and `slt` all have op = 51, and only funct3 (bits 14:12) and bit 30 tell them apart. So the main decoder sends ALUOp = 10, meaning "look at funct3", and the ALU decoder does the looking.

```text
 ALUOp = 00  ->  add        (lw, sw: address = rs1 + offset)
 ALUOp = 01  ->  subtract   (beq: Zero = 1 when rs1 - rs2 = 0)
 ALUOp = 10  ->  decide from funct3 (and bit 30), next step
```

The ALU decoder is wired once, for every instruction: funct3 is always bits 14:12 of the word, and it always arrives. A `lw` has funct3 = 010, the same pattern `slt` uses. That is fine, because for a `lw` ALUOp = 00, and the decoder ignores funct3 then. Start with the two easy rows.

```code
title: The add and subtract rows
lang: sv
hint: Press Check. The starter always gives add.
hint: ALUOp 00 means add (ALUControl 000) and 01 means subtract (001). Anything else is decided later, so give 000 for now.
hint: `case (ALUOp)` with `2'b00: ALUControl = 3'b000;` `2'b01: ALUControl = 3'b001;` and a `default:` line.
Write `addsub_dec`. For ALUOp = 00 it gives 000 and for ALUOp = 01 it gives 001. For ALUOp = 10 the funct3 isn't looked at yet: give 000.

~~~starter
module addsub_dec(input  logic [1:0] ALUOp,
                  output logic [2:0] ALUControl);
  always_comb
    ALUControl = 3'b000;
endmodule
~~~
~~~check
logic [1:0] ALUOp; logic [2:0] ALUControl;
addsub_dec dut(.ALUOp(ALUOp), .ALUControl(ALUControl));
initial begin
  ALUOp = 2'b00; #1 `CHECK("ALUOp 00 (lw, sw): add", ALUControl, 3'b000)
  ALUOp = 2'b01; #1 `CHECK("ALUOp 01 (beq): subtract", ALUControl, 3'b001)
  ALUOp = 2'b10; #1 `CHECK("ALUOp 10 (R-type, not decided yet): add for now", ALUControl, 3'b000)
  $finish;
end
~~~
~~~solution
module addsub_dec(input  logic [1:0] ALUOp,
                  output logic [2:0] ALUControl);
  always_comb
    case (ALUOp)
      2'b00:   ALUControl = 3'b000;   // add
      2'b01:   ALUControl = 3'b001;   // subtract
      default: ALUControl = 3'b000;   // 10: decided from funct3 in the next step
    endcase
endmodule
~~~
```

```quiz
A `lw` word has funct3 = 010. The same bits mean `slt` in an R-type instruction. Why doesn't a `lw` make the ALU do a set-less-than?

- [ ] The ALU decoder only reads funct3 when op = 51. :: The ALU decoder never sees `op`. It gets ALUOp, funct3, and two other bits.
- [x] A `lw` has ALUOp = 00, which makes the decoder choose add and ignore funct3.
- [ ] For a `lw`, funct3 isn't wired to the ALU decoder at all. :: Bits 14:12 are wired to it for every instruction. Nothing switches them off.
- [ ] The ALU has no set-less-than operation until an R-type instruction asks for it. :: The ALU always has every operation. ALUControl alone picks which result comes out.

> The decoder is combinational and fixed. Whether funct3 matters is decided by ALUOp from the main decoder. For `lw` and `sw`, ALUOp = 00 means "add" whatever funct3 holds (funct3 = 010 there just means "word").
```

## Step 2: Read funct3 for R-type

With ALUOp = 10, funct3 picks the operation. The table (Table 7.3 in the book, with `add` and `sub` sharing a row for now):

```text
 funct3   instruction    ALUControl
  000     add            000  add
  010     slt            101  set less than
  110     or             011  or
  111     and            010  and
```

Take `slt x4, x3, x4`, the word 0x0041A233. Its funct3 is bits 14:12. In binary the word is 0000 0000 0100 0001 1010 0010 0011 0011, and bits 14:12 are 010. The table gives ALUControl = 101. The ALU then subtracts and reports the sign, which is what [Comparing with flags, and SLT](#/m4-alu-4) built.

```code
title: funct3 to ALUControl
lang: sv
hint: Press Check. The starter always gives add.
hint: Use a `case (funct3)`. 3'b010 is slt (101), 3'b110 is or (011), 3'b111 is and (010). Add a `default` that gives 000.
hint: `3'b010: ALUControl = 3'b101;` `3'b110: ALUControl = 3'b011;` `3'b111: ALUControl = 3'b010;` `default: ALUControl = 3'b000;`
Write `rtype_dec`: the ALUControl for an R-type, from funct3 alone. Treat funct3 = 000 as add for now. Any funct3 we don't support (such as 100, xor) must still give a clean value, not x.

~~~starter
module rtype_dec(input  logic [2:0] funct3,
                 output logic [2:0] ALUControl);
  always_comb
    ALUControl = 3'b000;
endmodule
~~~
~~~check
logic [2:0] funct3, ALUControl;
rtype_dec dut(.funct3(funct3), .ALUControl(ALUControl));
initial begin
  funct3 = 3'b100; #1 `CHECK_TRUE("funct3 100 (xor, not supported): the output is not x", ^ALUControl !== 1'bx, "the output has an x in it: a case without a default leaves a latch")
  funct3 = 3'b000; #1 `CHECK("funct3 000 (add): ALUControl", ALUControl, 3'b000)
  funct3 = 3'b010; #1 `CHECK("funct3 010 (slt): ALUControl", ALUControl, 3'b101)
  funct3 = 3'b110; #1 `CHECK("funct3 110 (or): ALUControl", ALUControl, 3'b011)
  funct3 = 3'b111; #1 `CHECK("funct3 111 (and): ALUControl", ALUControl, 3'b010)
  $finish;
end
~~~
~~~solution
module rtype_dec(input  logic [2:0] funct3,
                 output logic [2:0] ALUControl);
  always_comb
    case (funct3)
      3'b000:  ALUControl = 3'b000;   // add (sub is added in the next step)
      3'b010:  ALUControl = 3'b101;   // slt
      3'b110:  ALUControl = 3'b011;   // or
      3'b111:  ALUControl = 3'b010;   // and
      default: ALUControl = 3'b000;
    endcase
endmodule
~~~
```

```quiz
`slt x4, x3, x4` has ALUOp = 10 and funct3 = 010. Using the table, what is ALUControl? Type the 3 bits.

= 101
hint: Find funct3 = 010 in the table.
hint: slt is the one row that doesn't use 000, 001, 010 or 011.

> funct3 = 010 is `slt`, and the ALU's set-less-than code is 101. (A student reading funct3 = 010 as the AND code 010 would confuse funct3 with ALUControl: they are different codes that only look alike.)
```

## Step 3: The `sub` trap

`add` and `sub` have the same op (51) and the same funct3 (000). They differ in funct7, and in fact in a single bit: bit 30 is 1 for `sub` and 0 for `add` ([R-type: one instruction, 32 bits](#/m5-enc-2)). So the decoder could say: funct3 = 000 and bit 30 = 1 means subtract. Call bit 30 `funct7b5` (bit 5 of funct7).

That rule breaks on `addi`. An I-type has no funct7: bits 31:20 are the immediate. Look at `addi x7, x3, -9`, the word 0xFF718393:

```text
 0xFF718393 = 1111 1111 0111 0001 1000 0011 1001 0011
              ^^                          bit 31 = 1, bit 30 = 1
 imm[11:0] = 1111 1111 0111 = -9 (the 12-bit number, bits 31:20)
 funct3 = 000, op = 0010011 (19)
```

Bit 30 is 1 only because -9 is negative: it is just a high bit of the number. A decoder that tests bit 30 alone sees funct3 = 000 and bit 30 = 1, and makes the ALU subtract. Then x7 = 12 - (-9) = 21 instead of 12 + (-9) = 3. The fix is to also check that the instruction is an R-type. The opcodes differ in bit 5: R-type 0110011 has bit 5 = 1 (**op5** = 1), and I-type 0010011 has op5 = 0. So `sub = funct7b5 & op5`, and the decoder works from `instr[5]` and `instr[30]`.

```code
title: Is it a subtract?
lang: sv
hint: Press Check. The starter looks at bit 30 alone, so `addi x7, x3, -9` is called a subtract.
hint: A subtract is an R-type, so bit 5 (op5) must be 1 as well as bit 30.
hint: `assign sub = instr[30] & instr[5];`
Write `is_sub`: `sub` is 1 only for a `sub` instruction, not for `add`, not for an `addi` with a negative number. (It is only used when funct3 is 000.)

~~~starter
module is_sub(input logic [31:0] instr, output logic sub);
  assign sub = instr[30];
endmodule
~~~
~~~check
logic [31:0] instr; logic sub;
is_sub dut(.instr(instr), .sub(sub));
initial begin
  instr = 32'h402383B3; #1 `CHECK("402383B3 sub x7,x7,x2", sub, 1'b1)
  instr = 32'h005203B3; #1 `CHECK("005203B3 add x7,x4,x5", sub, 1'b0)
  instr = 32'hFF718393; #1 `CHECK("FF718393 addi x7,x3,-9 (bit 30 is set!)", sub, 1'b0)
  instr = 32'h00500113; #1 `CHECK("00500113 addi x2,x0,5", sub, 1'b0)
  instr = 32'h00C00193; #1 `CHECK("00C00193 addi x3,x0,12", sub, 1'b0)
  instr = 32'h40000093; #1 `CHECK("40000093 addi x1,x0,1024 (bit 30 set)", sub, 1'b0)
  instr = 32'h0023E233; #1 `CHECK("0023E233 or x4,x7,x2", sub, 1'b0)
  $finish;
end
~~~
~~~solution
module is_sub(input logic [31:0] instr, output logic sub);
  assign sub = instr[30] & instr[5];   // funct7b5 & op5
endmodule
~~~
```

```quiz
In `addi x7, x3, -9` (0xFF718393), bit 30 is 1. What does that bit mean in this instruction?

- [ ] It is part of funct7, and the `1` says the ALU should subtract the immediate. :: An I-type has no funct7. Bits 31:20 are all immediate.
- [ ] It marks the instruction as an I-type, so the ALU decoder can tell it from an R-type. :: I-type is told apart by op, not by bit 30. Bit 30 changes with the number.
- [ ] It is always 1 for `addi`, because the immediate is added by the subtract circuit. :: `addi 5` has bit 30 = 0. The bit follows the number, not the opcode.
- [x] It is a top bit of the 12-bit immediate, and it is 1 because -9 is negative.

> In an R-type, bit 30 is a real opcode bit (the `sub` flag). In an I-type, the same wire carries a bit of the number. Only the opcode knows which, and that is why `sub = funct7b5 & op5`.
```

## Step 4: The ALU decoder

Now put the three pieces together: ALUOp picks the add/subtract rows or "look at funct3", funct3 picks the R-type row, and for funct3 = 000 `sub` picks add or subtract. `alu_dec` takes the whole word `instr`, so it slices funct3 (`instr[14:12]`) and finds the two bits itself. The starter has the first two rows and always adds for ALUOp = 10.

```code
title: The ALU decoder
lang: sv
hint: Press Check. The starter adds for every R-type: `slt`, `or`, `and` and `sub` all come out as add.
hint: In the `default` branch (ALUOp = 10), use a `case (instr[14:12])`. For 000, choose 001 when `sub` is 1, else 000. Then the 010, 110 and 111 rows from step 2.
hint: `3'b000: ALUControl = sub ? 3'b001 : 3'b000;` plus `3'b010: ALUControl = 3'b101;` `3'b110: ALUControl = 3'b011;` `3'b111: ALUControl = 3'b010;` and a `default`.
Finish `alu_dec`. Test words come from a real program, including `addi x7, x3, -9` and `sub x7, x7, x2`.

~~~starter
module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30] & instr[5];
  always_comb
    case (ALUOp)
      2'b00:   ALUControl = 3'b000;
      2'b01:   ALUControl = 3'b001;
      default: ALUControl = 3'b000;
    endcase
endmodule
~~~
~~~check
logic [31:0] instr; logic [1:0] ALUOp; logic [2:0] ALUControl;
alu_dec dut(.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl));
initial begin
  instr = 32'h0062C233; ALUOp = 2'b10; #1 `CHECK_TRUE("0062C233 xor x4,x5,x6 (not supported): the output is not x", ^ALUControl !== 1'bx, "the output has an x in it: add a default")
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
  assign sub = instr[30] & instr[5];      // funct7b5 & op5: R-type sub only
  always_comb
    case (ALUOp)
      2'b00:   ALUControl = 3'b000;       // add (lw, sw)
      2'b01:   ALUControl = 3'b001;       // subtract (beq)
      default:                            // 10: look at funct3
        case (instr[14:12])
          3'b000:  ALUControl = sub ? 3'b001 : 3'b000;
          3'b010:  ALUControl = 3'b101;   // slt, slti
          3'b110:  ALUControl = 3'b011;   // or
          3'b111:  ALUControl = 3'b010;   // and
          default: ALUControl = 3'b000;
        endcase
    endcase
endmodule
~~~
```

```quiz
`addi x7, x3, -9` (0xFF718393) has ALUOp = 10 (I-type ALU instructions share the R-type's ALUOp), funct3 = 000, bit 30 = 1 and bit 5 = 0. What is ALUControl? Type the 3 bits.

= 000
hint: `sub` is bit 30 AND bit 5.
hint: Bit 5 is 0, so `sub` = 0, and funct3 = 000 picks add.

> `sub` = 1 & 0 = 0, so the 000 row gives add: x3 + (-9) = 3. Without the op5 test the ALU would subtract and compute 12 + 9 = 21.
```

## Step 5: Put it together: the signals for `and x5, x6, x7`

Lecture 19 (Nov 17) works one example through both decoders: `and x5, x6, x7`. The word is 0x007372B3: op = 51, funct3 = 111, bit 30 = 0. Row by row, the main decoder gives the R-type row, and the ALU decoder turns ALUOp = 10 and funct3 = 111 into 010.

```quiz
Fill in the control signals for `and x5, x6, x7`. Type them in the order RegWrite, ImmSrc, ALUSrc, MemWrite, ResultSrc, Branch, ALUOp, ALUControl, as bits, with `xx` for any don't care. Spaces don't matter.

= 1 xx 0 0 0 0 10 010
= 1 00 0 0 0 0 10 010
hint: Use the R-type row of the main decoder: 1 XX 0 0 0 0 10.
hint: The ALU decoder gets ALUOp = 10 and funct3 = 111, which is and: 010.

> RegWrite = 1 (x5 is written), ImmSrc = XX (R-type has no immediate), ALUSrc = 0 (SrcB is rs2), MemWrite = 0, ResultSrc = 0 (the ALU's answer is written), Branch = 0, ALUOp = 10 and ALUControl = 010 (AND). The checker also accepts 00 for ImmSrc, the value `main_dec`'s default gives.
```

Now wire both decoders together. `main_dec` and `alu_dec` are given. Write `decode2`, which connects them: the main decoder's ALUOp output feeds the ALU decoder.

```code
title: Both decoders, wired together
lang: sv
hint: Press Check. The starter feeds ALUOp = 10 to the ALU decoder every time, so `lw` and `beq` break.
hint: Declare `logic [1:0] ALUOp;` and connect it to `main_dec`'s `.ALUOp` output and to `alu_dec`'s `.ALUOp` input. `main_dec` reads `instr[6:0]`.
hint: `main_dec md(.op(instr[6:0]), ..., .ALUOp(ALUOp));` and `alu_dec ad(.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl));`
Finish `decode2`: the main decoder and ALU decoder together (no PCSrc yet). The check runs every R-type word from the test program, plus a `lw`, a `sw` and a `beq`.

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

module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30] & instr[5];
  always_comb
    case (ALUOp)
      2'b00:   ALUControl = 3'b000;
      2'b01:   ALUControl = 3'b001;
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

module decode2(input  logic [31:0] instr,
               output logic        RegWrite, ALUSrc, MemWrite, ResultSrc, Branch,
               output logic [1:0]  ImmSrc,
               output logic [2:0]  ALUControl);
  logic [1:0] ALUOp;
  main_dec md(.op(instr[6:0]), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
              .ResultSrc(ResultSrc), .Branch(Branch), .ImmSrc(ImmSrc), .ALUOp());
  alu_dec ad(.instr(instr), .ALUOp(2'b10), .ALUControl(ALUControl));
endmodule
~~~
~~~check
logic [31:0] instr; logic RegWrite, ALUSrc, MemWrite, ResultSrc, Branch; logic [1:0] ImmSrc; logic [2:0] ALUControl;
decode2 dut(.instr(instr), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite), .ResultSrc(ResultSrc),
            .Branch(Branch), .ImmSrc(ImmSrc), .ALUControl(ALUControl));
initial begin
  instr = 32'h007372B3; #1 `CHECK("007372B3 and x5,x6,x7 RegWrite", RegWrite, 1'b1)
                           `CHECK("007372B3 and x5,x6,x7 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("007372B3 and x5,x6,x7 MemWrite", MemWrite, 1'b0)
                           `CHECK("007372B3 and x5,x6,x7 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("007372B3 and x5,x6,x7 Branch", Branch, 1'b0)
                           `CHECK("007372B3 and x5,x6,x7 ALUControl", ALUControl, 3'b010)
  instr = 32'h0023E233; #1 `CHECK("0023E233 or x4, x7, x2 RegWrite", RegWrite, 1'b1)
                           `CHECK("0023E233 or x4, x7, x2 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("0023E233 or x4, x7, x2 MemWrite", MemWrite, 1'b0)
                           `CHECK("0023E233 or x4, x7, x2 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("0023E233 or x4, x7, x2 Branch", Branch, 1'b0)
                           `CHECK("0023E233 or x4, x7, x2 ALUControl", ALUControl, 3'b011)
  instr = 32'h0041F2B3; #1 `CHECK("0041F2B3 and x5, x3, x4 RegWrite", RegWrite, 1'b1)
                           `CHECK("0041F2B3 and x5, x3, x4 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("0041F2B3 and x5, x3, x4 MemWrite", MemWrite, 1'b0)
                           `CHECK("0041F2B3 and x5, x3, x4 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("0041F2B3 and x5, x3, x4 Branch", Branch, 1'b0)
                           `CHECK("0041F2B3 and x5, x3, x4 ALUControl", ALUControl, 3'b010)
  instr = 32'h004282B3; #1 `CHECK("004282B3 add x5, x5, x4 RegWrite", RegWrite, 1'b1)
                           `CHECK("004282B3 add x5, x5, x4 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("004282B3 add x5, x5, x4 MemWrite", MemWrite, 1'b0)
                           `CHECK("004282B3 add x5, x5, x4 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("004282B3 add x5, x5, x4 Branch", Branch, 1'b0)
                           `CHECK("004282B3 add x5, x5, x4 ALUControl", ALUControl, 3'b000)
  instr = 32'h0041A233; #1 `CHECK("0041A233 slt x4, x3, x4 RegWrite", RegWrite, 1'b1)
                           `CHECK("0041A233 slt x4, x3, x4 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("0041A233 slt x4, x3, x4 MemWrite", MemWrite, 1'b0)
                           `CHECK("0041A233 slt x4, x3, x4 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("0041A233 slt x4, x3, x4 Branch", Branch, 1'b0)
                           `CHECK("0041A233 slt x4, x3, x4 ALUControl", ALUControl, 3'b101)
  instr = 32'h0023A233; #1 `CHECK("0023A233 slt x4, x7, x2 RegWrite", RegWrite, 1'b1)
                           `CHECK("0023A233 slt x4, x7, x2 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("0023A233 slt x4, x7, x2 MemWrite", MemWrite, 1'b0)
                           `CHECK("0023A233 slt x4, x7, x2 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("0023A233 slt x4, x7, x2 Branch", Branch, 1'b0)
                           `CHECK("0023A233 slt x4, x7, x2 ALUControl", ALUControl, 3'b101)
  instr = 32'h005203B3; #1 `CHECK("005203B3 add x7, x4, x5 RegWrite", RegWrite, 1'b1)
                           `CHECK("005203B3 add x7, x4, x5 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("005203B3 add x7, x4, x5 MemWrite", MemWrite, 1'b0)
                           `CHECK("005203B3 add x7, x4, x5 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("005203B3 add x7, x4, x5 Branch", Branch, 1'b0)
                           `CHECK("005203B3 add x7, x4, x5 ALUControl", ALUControl, 3'b000)
  instr = 32'h402383B3; #1 `CHECK("402383B3 sub x7, x7, x2 RegWrite", RegWrite, 1'b1)
                           `CHECK("402383B3 sub x7, x7, x2 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("402383B3 sub x7, x7, x2 MemWrite", MemWrite, 1'b0)
                           `CHECK("402383B3 sub x7, x7, x2 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("402383B3 sub x7, x7, x2 Branch", Branch, 1'b0)
                           `CHECK("402383B3 sub x7, x7, x2 ALUControl", ALUControl, 3'b001)
  instr = 32'h005104B3; #1 `CHECK("005104B3 add x9, x2, x5 RegWrite", RegWrite, 1'b1)
                           `CHECK("005104B3 add x9, x2, x5 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("005104B3 add x9, x2, x5 MemWrite", MemWrite, 1'b0)
                           `CHECK("005104B3 add x9, x2, x5 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("005104B3 add x9, x2, x5 Branch", Branch, 1'b0)
                           `CHECK("005104B3 add x9, x2, x5 ALUControl", ALUControl, 3'b000)
  instr = 32'h00910133; #1 `CHECK("00910133 add x2, x2, x9 RegWrite", RegWrite, 1'b1)
                           `CHECK("00910133 add x2, x2, x9 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("00910133 add x2, x2, x9 MemWrite", MemWrite, 1'b0)
                           `CHECK("00910133 add x2, x2, x9 ResultSrc", ResultSrc, 2'b00)
                           `CHECK("00910133 add x2, x2, x9 Branch", Branch, 1'b0)
                           `CHECK("00910133 add x2, x2, x9 ALUControl", ALUControl, 3'b000)
  instr = 32'h06002103; #1 `CHECK("06002103 lw x2,96(x0) RegWrite", RegWrite, 1'b1)
                           `CHECK("06002103 lw x2,96(x0) ImmSrc", ImmSrc, 2'b00)
                           `CHECK("06002103 lw x2,96(x0) ALUSrc", ALUSrc, 1'b1)
                           `CHECK("06002103 lw x2,96(x0) MemWrite", MemWrite, 1'b0)
                           `CHECK("06002103 lw x2,96(x0) ResultSrc", ResultSrc, 2'b01)
                           `CHECK("06002103 lw x2,96(x0) Branch", Branch, 1'b0)
                           `CHECK("06002103 lw x2,96(x0) ALUControl", ALUControl, 3'b000)
  instr = 32'h0471AA23; #1 `CHECK("0471AA23 sw x7,84(x3) RegWrite", RegWrite, 1'b0)
                           `CHECK("0471AA23 sw x7,84(x3) ImmSrc", ImmSrc, 2'b01)
                           `CHECK("0471AA23 sw x7,84(x3) ALUSrc", ALUSrc, 1'b1)
                           `CHECK("0471AA23 sw x7,84(x3) MemWrite", MemWrite, 1'b1)
                           `CHECK("0471AA23 sw x7,84(x3) Branch", Branch, 1'b0)
                           `CHECK("0471AA23 sw x7,84(x3) ALUControl", ALUControl, 3'b000)
  instr = 32'h00020463; #1 `CHECK("00020463 beq x4,x0,8 RegWrite", RegWrite, 1'b0)
                           `CHECK("00020463 beq x4,x0,8 ImmSrc", ImmSrc, 2'b10)
                           `CHECK("00020463 beq x4,x0,8 ALUSrc", ALUSrc, 1'b0)
                           `CHECK("00020463 beq x4,x0,8 MemWrite", MemWrite, 1'b0)
                           `CHECK("00020463 beq x4,x0,8 Branch", Branch, 1'b1)
                           `CHECK("00020463 beq x4,x0,8 ALUControl", ALUControl, 3'b001)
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

module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30] & instr[5];
  always_comb
    case (ALUOp)
      2'b00:   ALUControl = 3'b000;
      2'b01:   ALUControl = 3'b001;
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

module decode2(input  logic [31:0] instr,
               output logic        RegWrite, ALUSrc, MemWrite, ResultSrc, Branch,
               output logic [1:0]  ImmSrc,
               output logic [2:0]  ALUControl);
  logic [1:0] ALUOp;
  main_dec md(.op(instr[6:0]), .RegWrite(RegWrite), .ALUSrc(ALUSrc), .MemWrite(MemWrite),
              .ResultSrc(ResultSrc), .Branch(Branch), .ImmSrc(ImmSrc), .ALUOp(ALUOp));
  alu_dec ad(.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl));
endmodule
~~~
```

## Recap

- ALUOp is the main decoder's rough message: 00 add (`lw`, `sw`), 01 subtract (`beq`), 10 look at funct3. The ALU decoder turns it, funct3 and two more bits into ALUControl.
- funct3 is always wired to the ALU decoder, so ALUOp is what makes a `lw` ignore it.
- For funct3 = 000, add and subtract differ in bit 30, but in an I-type that bit is part of the number. So `sub = funct7b5 & op5`: both bits 30 and 5.
- `addi x7, x3, -9` is the word where a one-bit test fails: it would compute 12 + 9 = 21 instead of 3.
- `alu_dec` takes the whole word and slices `instr[14:12]`, `instr[30]` and `instr[5]` itself, and `decode2` wires it behind `main_dec`. The next lesson adds `addi` and `jal`: [Adding addi and jal](#/m7-ctrl-3).
