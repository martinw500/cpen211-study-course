# Reading machine code, and addressing modes

```video
5xFu8_2u4UY | DDCA Ch6 - Part 18: Decoding Machine Language & Addressing Operands · Sarah Harris · 8 min
```

By the end of this lesson you can turn a hex word back into an assembly instruction, starting from its opcode, and you can name the four ways RISC-V instructions find their operands.

## Step 1: Read the opcode first

You have seen each format on its own. Now suppose someone hands you only a word, `0xFDA48393`. Where do the fields start? That depends on the format, and the format is told by the one field that sits in the same place in every format: `op`, bits 6:0.

The recipe:

1. Write the word in binary.
2. Read bits 6:0. The opcode says the format.
3. Cut the other fields for that format, and read `funct3` (and `funct7` if the format has one).
4. Look the fields up and write the assembly.

Worked example, `0xFDA48393`:

```text
 1111 1101 1010 0100 1000 0011 1001 0011
 bits 6:0   = 0010011        op 19: an I-type arithmetic instruction
 funct3     = 000            addi
 rd  (11:7) = 00111  = x7  = t2
 rs1 (19:15)= 01001  = x9  = s1
 imm (31:20)= 111111011010 = -38        (sign bit 1: two's complement)
 -> addi t2, s1, -38
```

Be careful with each hex digit. If the fourth digit were 5 (`0xFDA58393`), rs1 would be 01011 = x11 = `a1`, and the instruction would be `addi t2, a1, -38`. One digit changes a register.

The sign-extended immediate of an I-type word is also one instruction away in RISC-V: an arithmetic right shift by 20 slides bits 31:20 to the bottom and copies the sign bit upward ([logic and shifts](#/m5-rv-3)).

```code
title: The immediate of an I-type word
lang: riscv
hint: The immediate is bits 31:20. Shift right by 20 to bring it to the bottom.
hint: Use the arithmetic shift, so the sign bit fills the top and a negative immediate stays negative.
hint: `srai a0, a0, 20` and then `ret`.
The word arrives in `a0`. Write `getimm`: return the sign-extended 12-bit immediate in `a0`.

~~~starter
getimm:
  ret
~~~
~~~check
case: getimm(0xFDA48393) = -38
  li a0, 0xFDA48393
  call getimm
expect a0 = 0xFFFFFFDA
case: getimm(0x00138393) = 1
  li a0, 0x00138393
  call getimm
expect a0 = 1
case: getimm(0x01B01483) = 27
  li a0, 0x01B01483
  call getimm
expect a0 = 27
~~~
~~~solution
getimm:
  srai a0, a0, 20
  ret
~~~
```

```quiz
Why does the decoding recipe read bits 6:0 first, before any other field?

- [ ] Because the CPU executes instructions from the low bit upward. :: Execution order is by instruction address. The bit order inside a word does not matter that way.
- [x] Because `op` never moves, and it says which layout to use for the rest.
- [ ] Because the low bits are always the register numbers, so they come first. :: The registers sit higher up. The low bits hold the opcode, and `rd` starts at bit 7.
- [ ] Because `funct3` cannot be read until the immediate is known. :: `funct3` is at bits 14:12 in every format that has it. It does not depend on the immediate.

> Every other field moves between formats, so you cannot know where `rs2` is, or whether there is one, until you know the format. `op` never moves, so it comes first.
```

## Step 2: Opcode to format in code

A real decoder does step 2 of the recipe with a `case` ([case statements](#/m2-proc-2)). The opcodes you have seen:

```text
 op (binary)  decimal   format   instructions
 0110011      51        R        add, sub, and, or, ...
 0010011      19        I        addi, andi, ori, slli, srli, srai, ...
 0000011       3        I        lw, lh, lb, ...
 1100111     103        I        jalr
 0100011      35        S        sw, sh, sb
 1100011      99        B        beq, bne, blt, ...
 0110111      55        U        lui
 0010111      23        U        auipc
 1101111     111        J        jal
```

```code
title: Opcode to format
lang: sv
hint: Press Check. The starter says every word is R-type.
hint: One `case (instr[6:0])`. List the I-type opcodes together: `7'd19, 7'd3, 7'd103: kind = 3'd1;`
hint: R is `7'd51`: 0. I is 19, 3, 103: 1. S is 35: 2. B is 99: 3. U is 55 and 23: 4. J is 111: 5. Anything else is 7.
Write `optype`: `kind` is 0 for R, 1 for I, 2 for S, 3 for B, 4 for U, 5 for J, and 7 for an opcode not in the table.

~~~starter
module optype(input logic [31:0] instr, output logic [2:0] kind);
  assign kind = 3'd0;
endmodule
~~~
~~~check
logic [31:0] instr;
logic [2:0] kind;
optype dut(.instr(instr), .kind(kind));
initial begin
  instr = 32'h01498933; #1 `CHECK("add: R", kind, 3'd0)
  instr = 32'hFF230913; #1 `CHECK("addi: I", kind, 3'd1)
  instr = 32'hFFA9A383; #1 `CHECK("lw: I", kind, 3'd1)
  instr = 32'h000280E7; #1 `CHECK("jalr: I", kind, 3'd1)
  instr = 32'hFE79AD23; #1 `CHECK("sw: S", kind, 3'd2)
  instr = 32'hCB9C1263; #1 `CHECK("bne: B", kind, 3'd3)
  instr = 32'h8CDEFAB7; #1 `CHECK("lui: U", kind, 3'd4)
  instr = 32'h00010317; #1 `CHECK("auipc: U", kind, 3'd4)
  instr = 32'h7F8A60EF; #1 `CHECK("jal: J", kind, 3'd5)
  instr = 32'h00000000; #1 `CHECK("all zeros: unknown", kind, 3'd7)
  $finish;
end
~~~
~~~solution
module optype(input logic [31:0] instr, output logic [2:0] kind);
  always_comb
    case (instr[6:0])
      7'd51:                kind = 3'd0;
      7'd19, 7'd3, 7'd103:  kind = 3'd1;
      7'd35:                kind = 3'd2;
      7'd99:                kind = 3'd3;
      7'd55, 7'd23:         kind = 3'd4;
      7'd111:               kind = 3'd5;
      default:              kind = 3'd7;
    endcase
endmodule
~~~
```

```quiz
`addi`, `lw` and `jalr` are all I-type, with the same layout. Why do they still have three different opcodes (19, 3 and 103)?

- [ ] Because `funct3` already tells them apart, so the opcode is only a checksum. :: `addi` and `lb` both have `funct3 = 000`, so `funct3` alone does not separate them.
- [ ] Because each opcode picks a different register file inside the CPU. :: There is one register file. The opcode picks what the datapath does.
- [ ] Because the layouts differ slightly and the opcode says how they differ. :: The layout is identical, which is why one extend rule serves all three.
- [x] They share a layout, but the CPU treats them differently: add, load or jump.

> The format says where the fields are. The opcode says what to do with them: `addi` sends the ALU result to `rd`, `lw` uses the sum as a memory address, and `jalr` loads the PC. Same layout, different control signals.
```

## Step 3: Four ways to find an operand

Where does an instruction get the numbers it works on? The course names four ways, the **addressing modes**:

```text
 mode           where the operand is                          example
 register       in registers named by the word                add s2, s3, s4
 immediate      inside the word itself                        addi s0, s1, -12
 base           in memory at (register + constant)            lw s4, 72(s2)   sw t2, -25(t1)
 PC-relative    at (the PC + a constant)                      beq s0, t5, L1  jal ra, f   auipc
```

Base addressing is the form you used for arrays and the stack: the register holds a base address and the constant is the offset from it. In **PC-relative** addressing the base is the PC. That is why branch and jump words store a distance instead of an address ([branches](#/m5-enc-4)).

```code
title: Opcode to addressing mode
lang: sv
hint: Press Check. The starter says everything is register addressing.
hint: Register: op 51. Immediate: 19. Base: 3 and 35. PC-relative: 99 and 111.
hint: `7'd19: mode = 2'd1;` and `7'd3, 7'd35: mode = 2'd2;` and `7'd99, 7'd111: mode = 2'd3;`
Write `modeof`: `mode` is 0 register (op 51), 1 immediate (op 19), 2 base (loads and stores, op 3 and 35), 3 PC-relative (branches and `jal`, op 99 and 111). Any other opcode gives 0.

~~~starter
module modeof(input logic [31:0] instr, output logic [1:0] mode);
  assign mode = 2'd0;
endmodule
~~~
~~~check
logic [31:0] instr;
logic [1:0] mode;
modeof dut(.instr(instr), .mode(mode));
initial begin
  instr = 32'h01498933; #1 `CHECK("add: register", mode, 2'd0)
  instr = 32'hFF230913; #1 `CHECK("addi: immediate", mode, 2'd1)
  instr = 32'hFFA9A383; #1 `CHECK("lw: base", mode, 2'd2)
  instr = 32'hFE79AD23; #1 `CHECK("sw: base", mode, 2'd2)
  instr = 32'h01E40863; #1 `CHECK("beq: PC-relative", mode, 2'd3)
  instr = 32'h7F8A60EF; #1 `CHECK("jal: PC-relative", mode, 2'd3)
  $finish;
end
~~~
~~~solution
module modeof(input logic [31:0] instr, output logic [1:0] mode);
  always_comb
    case (instr[6:0])
      7'd19:          mode = 2'd1;
      7'd3, 7'd35:    mode = 2'd2;
      7'd99, 7'd111:  mode = 2'd3;
      default:        mode = 2'd0;
    endcase
endmodule
~~~
```

```quiz
In `sw t2, -25(t1)`, which addressing mode finds the place in memory that gets written?

- [ ] Immediate: the -25 is the value that gets stored in memory. :: The value stored comes from `t2`. The -25 is added to `t1` to make the address.
- [x] Base addressing: the address is `t1` plus the offset -25.
- [ ] PC-relative: the address is the PC plus -25. :: Only branches, `jal` and `auipc` add to the PC. A store adds to a register.
- [ ] Register addressing: `t1` and `t2` are both registers, so that is the mode. :: The registers are where the operands `t1` and `t2` come from, but the destination is a memory location, and its address is register plus constant.

> The address is the contents of `t1` plus -25. The value that gets stored is in `t2` (register addressing for that operand) and the offset is a constant in the word. The memory location itself is found by base addressing.
```

## Step 4: Decode a short function

Here are three words from compiled code for a small function (Lecture 17), checked with RARS. Follow the recipe and you get:

```text
 0xFF010113   op 0010011 (I), funct3 000 -> addi, rd = 2 (sp), rs1 = 2 (sp), imm = 0xFF0 = -16
              -> addi sp, sp, -16
 0x00A58533   op 0110011 (R), funct3 000, funct7 0 -> add, rd = 10 (a0), rs1 = 11 (a1), rs2 = 10 (a0)
              -> add a0, a1, a0
```

The third is yours. A store has `rs2` at 24:20 and the split immediate: `imm[11:5]` at 31:25 and `imm[4:0]` at 11:7.

```code
title: Is this word a store?
lang: riscv
hint: The opcode is all seven bits 6:0. Keep them with `andi` and 127 (binary 1111111). A branch's opcode differs from a store's only in bit 6.
hint: A store has op = 35. After `andi`, subtract 35 so a store gives 0, then turn "0" into 1 and everything else into 0 with `sltiu a0, a0, 1`.
hint: `andi a0, a0, 127`, `addi a0, a0, -35`, `sltiu a0, a0, 1`, `ret`.
The word arrives in `a0`. Write `isstore`: return 1 if it is a store (op = 35) and 0 otherwise.

~~~starter
isstore:
  ret
~~~
~~~check
case: isstore(sw ra,12(sp) = 0x00112623) = 1
  li a0, 0x00112623
  call isstore
expect a0 = 1
case: isstore(sw t2,-6(s3) = 0xFE79AD23) = 1
  li a0, 0xFE79AD23
  call isstore
expect a0 = 1
case: isstore(add a0,a1,a0 = 0x00A58533) = 0
  li a0, 0x00A58533
  call isstore
expect a0 = 0
case: isstore(addi sp,sp,-16 = 0xFF010113) = 0
  li a0, 0xFF010113
  call isstore
expect a0 = 0
case: isstore(bne s8,s9 = 0xCB9C1263) = 0 (op 99 = 1100011 ends in the same six bits as 35)
  li a0, 0xCB9C1263
  call isstore
expect a0 = 0
case: isstore(op 36, one above a store) = 0
  li a0, 0x24
  call isstore
expect a0 = 0
~~~
~~~solution
isstore:
  andi a0, a0, 127
  addi a0, a0, -35
  sltiu a0, a0, 1
  ret
~~~
```

```quiz
Decode `0x00112623`. Its op is 0100011 (store), funct3 = 010, rs2 = 00001, rs1 = 00010, imm[11:5] = 0000000, imm[4:0] = 01100. Type the assembly.

= sw ra, 12(sp)
= sw x1, 12(x2)
hint: funct3 = 010 is a word store. rs2 = x1 is the value, rs1 = x2 is the base.
hint: The offset is imm[11:5] followed by imm[4:0]: 0000000_01100 = 12. x1 is `ra` and x2 is `sp`.

> funct3 = 010 with op 35 is `sw`. The value register `rs2` = x1 = `ra`, and the base `rs1` = x2 = `sp`. Joining the offset pieces gives 0000000_01100 = 12. So it is `sw ra, 12(sp)`: save the return address on the stack, the first thing a function that makes calls does.
```

## Step 5: Put it together

Combine the pieces: given a word, if it is an `addi`, give `rd`, `rs1` and the sign-extended immediate, and otherwise say it is not.

```code
title: Disassemble an addi
lang: sv
hint: Press Check. The starter reports nothing.
hint: `valid` needs `instr[6:0] == 7'd19` and `instr[14:12] == 3'b000`. The immediate is `{{20{instr[31]}}, instr[31:20]}`.
hint: `assign rd = instr[11:7];` `assign rs1 = instr[19:15];` and `assign valid = (instr[6:0] == 7'd19) && (instr[14:12] == 3'b000);`
Write `disasm_addi`: `valid` is 1 only for an `addi` word. Then `rd`, `rs1` and `imm` (32 bits, sign-extended) are its fields.

~~~starter
module disasm_addi(input logic [31:0] instr,
                   output logic [4:0] rd, rs1,
                   output logic [31:0] imm,
                   output logic valid);
  assign rd = 5'd0;
  assign rs1 = 5'd0;
  assign imm = 32'd0;
  assign valid = 1'b0;
endmodule
~~~
~~~check
logic [31:0] instr;
logic [4:0] rd, rs1;
logic [31:0] imm;
logic valid;
disasm_addi dut(.instr(instr), .rd(rd), .rs1(rs1), .imm(imm), .valid(valid));
initial begin
  instr = 32'hFDA48393; #1  // addi t2, s1, -38
  `CHECK("addi t2,s1,-38: valid", valid, 1'b1)
  `CHECK("addi t2,s1,-38: rd", rd, 5'd7)
  `CHECK("addi t2,s1,-38: rs1", rs1, 5'd9)
  `CHECK("addi t2,s1,-38: imm", imm, 32'hFFFFFFDA)
  instr = 32'h00138393; #1  // addi t2, t2, 1
  `CHECK("addi t2,t2,1: valid", valid, 1'b1)
  `CHECK("addi t2,t2,1: rd", rd, 5'd7)
  `CHECK("addi t2,t2,1: rs1", rs1, 5'd7)
  `CHECK("addi t2,t2,1: imm", imm, 32'd1)
  instr = 32'h01498933; #1  // add s2, s3, s4
  `CHECK("add is not addi", valid, 1'b0)
  instr = 32'hFFA9A383; #1  // lw t2, -6(s3)
  `CHECK("lw is not addi", valid, 1'b0)
  instr = 32'h00C35293; #1  // srli t0, t1, 12 (op 19 but funct3 101)
  `CHECK("srli has op 19 but is not addi", valid, 1'b0)
  instr = 32'h00C31293; #1  // slli t0, t1, 12 (funct3 001)
  `CHECK("slli is not addi", valid, 1'b0)
  instr = 32'hFFF34293; #1  // xori t0, t1, -1 (funct3 100)
  `CHECK("xori is not addi", valid, 1'b0)
  instr = 32'h00000053; #1  // op 1010011, a floating-point op
  `CHECK("op 1010011 is not addi", valid, 1'b0)
  instr = 32'h01CA0993; #1  // addi s3, s4, 28
  `CHECK("addi s3,s4,28: rd", rd, 5'd19)
  `CHECK("addi s3,s4,28: rs1", rs1, 5'd20)
  `CHECK("addi s3,s4,28: imm", imm, 32'd28)
  instr = 32'h80028293; #1  // addi t0, t0, -2048
  `CHECK("addi -2048: imm", imm, 32'hFFFFF800)
  instr = 32'h7FF28293; #1  // addi t0, t0, 2047
  `CHECK("addi 2047: imm", imm, 32'h000007FF)
  $finish;
end
~~~
~~~solution
module disasm_addi(input logic [31:0] instr,
                   output logic [4:0] rd, rs1,
                   output logic [31:0] imm,
                   output logic valid);
  assign rd = instr[11:7];
  assign rs1 = instr[19:15];
  assign imm = {{20{instr[31]}}, instr[31:20]};
  assign valid = (instr[6:0] == 7'd19) && (instr[14:12] == 3'b000);
endmodule
~~~
```

```quiz
Decode `0x00138393` (it begins 0x001, so the immediate is 1; rs1 and rd are both 00111). Suppose `t2` holds 41 before it runs. What does `t2` hold afterwards? Type a number.

= 42
hint: Op 0010011 with funct3 000 is `addi`. rd = rs1 = x7 = t2.
hint: The instruction is `addi t2, t2, 1`.

> The word is `addi t2, t2, 1` (this is the one word in the L14 lecture slide that is correct). It reads t2, adds 1 and writes t2, so 41 becomes 42.
```

## Recap

- To decode a word, read bits 6:0 first. The opcode gives the format, the format gives the fields, and `funct3` (and `funct7`) name the instruction.
- One hex digit can change a register: `0xFDA48393` is `addi t2, s1, -38` and `0xFDA58393` is `addi t2, a1, -38`.
- Several opcodes can share one layout (I-type has three), because the opcode also steers the datapath.
- The four addressing modes: register, immediate, base (register + constant, as in `lw` and `sw`) and PC-relative (branches, `jal`, `auipc`).
