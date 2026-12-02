# Course practice: machine code

Questions from the course's own material, plus new ones, on everything in this unit: pseudoinstructions, the six instruction formats, reading hex words, and addresses. Before Test 4 the instructor wrote on Piazza (@343): "There will be NO MACHINE LANGUAGE TRANSLATION questions on the test." So treat the typed hex answers as lab-skill drill. They are a good way to make the formats stick. Take your time and use the hints.

## Official questions

```quiz
From DDCA Exercise 6.25 (a) and (b): "Repeat Exercise 6.24 for the instructions in Exercise 6.23." Exercise 6.24 asks "(a) Which instructions from Exercise 6.22 use an immediate field in their machine code format? (b) What is the instruction type (I-, S-, B-, U-, or J-type) for the instructions from part (a)?" Select every instruction of Exercise 6.23 that uses an immediate field.

- [ ] `add s7, s8, s9` :: All three operands are registers. An R-type word has `funct7` and `rs2` where an immediate would be.
- [x] `srai t0, t1, 0xC`
- [x] `ori s3, s1, -1348`
- [x] `lw s4, 0x5C(t3)`

> `srai` has a 5-bit shift amount, `ori` has a 12-bit immediate and `lw` has a 12-bit offset. That answers (a). For (b), all three are I-type. Only `add` is R-type, with no immediate. (Exercise 6.23 writes `ori s3, s1, 0xABC`; [I-type and S-type](#/m5-enc-3) explains why it becomes -1348.)
```

```quiz
From DDCA Exercise 6.22 (not on the course's problem-set list; extra drill): "Convert the following RISC-V assembly code into machine language. Write the instructions in hexadecimal." The line here is `sw s9, 16(t4)`. Registers: s9 = x25, t4 = x29. Type the eight hex digits, no `0x`.

= 019EA823
= 0x019EA823
hint: A store is S-type: imm[11:5] | rs2 | rs1 | funct3 | imm[4:0] | op. Here rs2 = 25, rs1 = 29, funct3 = 010, op = 0100011.
hint: The offset 16 is 0000000_10000, so imm[11:5] = 0000000 and imm[4:0] = 10000.

> The bits are 0000000 11001 11101 010 10000 0100011, which regroup as 0000 0001 1001 1110 1010 1000 0010 0011 = 0x019EA823. The value register (s9) is rs2 and the base (t4) is rs1.
```

```quiz
From DDCA Exercise 6.22 (extra drill), same wording: "Convert the following RISC-V assembly code into machine language. Write the instructions in hexadecimal." The line here is `addi s3, s4, 28`. Registers: s3 = x19, s4 = x20. Type the eight hex digits.

= 01CA0993
= 0x01CA0993
hint: I-type: imm[11:0] | rs1 | funct3 | rd | op. Here imm = 28 = 000000011100, rs1 = 20, funct3 = 000, rd = 19, op = 0010011.
hint: 000000011100 10100 000 10011 0010011.

> 000000011100 10100 000 10011 0010011 regroups as 0000 0001 1100 1010 0000 1001 1001 0011 = 0x01CA0993.
```

```quiz
From DDCA Exercise 6.45, part (c) of Exercise 6.44: "Convert all instructions into machine code." (Part (c) is not on the course's problem-set list, and the official solution prints it under a second "(d)".) Here, just one line of the program in [The stored program](#/m5-enc-6): `sw s4, -300(gp)` (gp = x3, s4 = x20). Type the eight hex digits. Note that -300 as a 12-bit number is 0xED4.

= ED41AA23
= 0xED41AA23
hint: imm[11:5] = 1110110 and imm[4:0] = 10100. rs2 = 20, rs1 = 3, funct3 = 010.
hint: 1110110 10100 00011 010 10100 0100011.

> -300 is 4096 - 300 = 3796 = 0xED4 = `1110_1101_0100`. So imm[11:5] = 1110110 and imm[4:0] = 10100. The word is 1110110 10100 00011 010 10100 0100011 = 0xED41AA23, which matches the textbook solution.
```

```quiz
From Lecture 15 (Oct 29), the `beq` encoding example: `beq s0, t5, L1` sits at address 0x70 and L1 is at 0x80. Type the eight hex digits of the word.

= 01E40863
= 0x01E40863
hint: The offset is 0x80 - 0x70 = 16. Bits 4:1 of the offset are 1000, and the other offset bits are 0.
hint: 0 000000 11110 01000 000 1000 0 1100011.

> rs1 = s0 = 8, rs2 = t5 = 30, funct3 = 000. The offset 16 stores as i4:1 = 1000 and the rest 0, so the word is 0 000000 11110 01000 000 1000 0 1100011 = 0x01E40863.
```

```quiz
From Lecture 15 (Oct 29), the `jal` encoding example: `jal ra, func1` where the offset to `func1` is 0xA67F8. Type the eight hex digits of the word.

= 7F8A60EF
= 0x7F8A60EF
hint: The 21-bit offset is 0_1010_0110_0111_1111_1000. J-type: i20 | i10:1 | i11 | i19:12 | rd | op, with rd = ra = 1.
hint: i20 = 0, i10:1 = 1111111100, i11 = 0, i19:12 = 10100110, rd = 00001, op = 1101111.

> The pieces 0 1111111100 0 10100110 00001 1101111 regroup as 0111 1111 1000 1010 0110 0000 1110 1111 = 0x7F8A60EF.
```

```quiz
From Lecture 15 (Oct 29), the decoding example `0x41FE83B3`. What is the register name in the `rs2` field? Type it.

= t6
= x31
hint: rs2 is bits 24:20. Write the word in binary: 0100 0001 1111 1110 ...
hint: Bits 24:20 are 11111 = 31. Registers x28 to x31 are t3 to t6.

> Bits 24:20 are 11111 = x31 = t6. The whole instruction is `sub t2, t4, t6`.
```

## New questions

```quiz
Someone wants branches to be able to land on any byte, not only on even addresses. What happens to a B-type word?

- [ ] The opcode field gets one bit shorter to make room for the offset. :: The opcode stays 7 bits. The offset is what needs more room.
- [ ] Nothing. The word already stores all 13 bits of the offset in it. :: Bit 0 is not stored. The word relies on it being 0.
- [ ] Branches become faster because the CPU does less arithmetic on them. :: Nothing in the speed changes. The only change is how many offset bits must be kept.
- [x] It needs bit 0 stored too, so the reach halves to about ±2 KB.

> Dropping bit 0 is free only because every instruction starts at an even address. If targets could be odd, bit 0 would carry information and must be stored. With 12 stored bits that means a range of 12 bits instead of 13, so ±2 KB.
```

```quiz
Encode `sw a0, 8(sp)` (a0 = x10, sp = x2). Type the eight hex digits.

= 00A12423
= 0x00A12423
hint: S-type: imm[11:5] = 0000000, rs2 = 10, rs1 = 2, funct3 = 010, imm[4:0] = 01000, op = 0100011.
hint: 0000000 01010 00010 010 01000 0100011.

> The bits regroup as 0000 0000 1010 0001 0010 0100 0010 0011 = 0x00A12423. The value `a0` is `rs2` (01010) and the base `sp` is `rs1` (00010).
```

```quiz
The word `0x00000013` appears in compiled code. Its op is 0010011, funct3 = 000, and rd, rs1 and the immediate are all 0. What is it?

- [ ] `lw zero, 0(zero)`, a load whose result is thrown away. :: A load has op 0000011. This word has op 0010011.
- [ ] `add zero, zero, zero`, an add whose result is thrown away. :: The op field of an R-type is 0110011. This word has op 0010011, an I-type.
- [x] `addi zero, zero, 0`, which the assembler calls `nop`.
- [ ] An empty word that the CPU skips over without running it. :: The CPU never skips words. Every word it reaches is decoded and run.

> op 0010011 with funct3 000 is `addi`. With rd = rs1 = zero and an immediate of 0, it adds 0 to zero and writes into `zero`, which ignores the write. So `nop` is a real, harmless instruction.
```

```code
title: Which formats have an rd?
lang: sv
hint: Press Check. The starter outputs `rd` for every word.
hint: S-type and B-type words have no `rd`: bits 11:7 hold part of the immediate. R, I, U and J do have one.
hint: `case (instr[6:0])` with `7'd35, 7'd99: rd = 5'd0;` (S and B) and `default: rd = instr[11:7];`
Write `rdonly`: output the `rd` field (bits 11:7), but 0 for S-type (op 35) and B-type (op 99) words, which have no `rd`.

~~~starter
module rdonly(input logic [31:0] instr, output logic [4:0] rd);
  assign rd = instr[11:7];
endmodule
~~~
~~~check
logic [31:0] instr;
logic [4:0] rd;
rdonly dut(.instr(instr), .rd(rd));
initial begin
  instr = 32'h01498933; #1 `CHECK("add s2,s3,s4 (R)", rd, 5'd18)
  instr = 32'hFFA9A383; #1 `CHECK("lw t2,-6(s3) (I)", rd, 5'd7)
  instr = 32'h8CDEFAB7; #1 `CHECK("lui s5 (U)", rd, 5'd21)
  instr = 32'h7F8A60EF; #1 `CHECK("jal ra (J)", rd, 5'd1)
  instr = 32'hFE79AD23; #1 `CHECK("sw t2,-6(s3) (S: imm bits at 11:7)", rd, 5'd0)
  instr = 32'hCB9C1263; #1 `CHECK("bne (B: imm bits at 11:7)", rd, 5'd0)
  instr = 32'h005320A3; #1 `CHECK("sw t0,1(t1) (S: imm bit 0 is bit 7)", rd, 5'd0)
  $finish;
end
~~~
~~~solution
module rdonly(input logic [31:0] instr, output logic [4:0] rd);
  always_comb
    case (instr[6:0])
      7'd35, 7'd99: rd = 5'd0;
      default:      rd = instr[11:7];
    endcase
endmodule
~~~
```

```code
title: The funct3 field with shifts
lang: riscv
hint: `funct3` is bits 14:12. Shift right by 12 to bring it to the bottom.
hint: After the shift keep only the low three bits: `andi` with 7.
hint: `srli a0, a0, 12`, `andi a0, a0, 7`, `ret`.
The word arrives in `a0`. Write `getf3`: return `funct3` (bits 14:12) in `a0`.

~~~starter
getf3:
  ret
~~~
~~~check
case: getf3(sw t2,-6(s3) = 0xFE79AD23) = 2
  li a0, 0xFE79AD23
  call getf3
expect a0 = 2
case: getf3(slli t0,t1,12 = 0x00C31293) = 1
  li a0, 0x00C31293
  call getf3
expect a0 = 1
case: getf3(beq s0,t5,16 = 0x01E40863) = 0
  li a0, 0x01E40863
  call getf3
expect a0 = 0
case: getf3(srai t0,t1,12 = 0x40C35293) = 5
  li a0, 0x40C35293
  call getf3
expect a0 = 5
~~~
~~~solution
getf3:
  srli a0, a0, 12
  andi a0, a0, 7
  ret
~~~
```

```quiz
A program is loaded at 0x00400000. A `jal` at 0x00400020 calls a function at 0x00400100. The whole program is then loaded at 0x00800000 instead. What changes in the `jal` word?

- [ ] The offset field grows, because the function is at a bigger address. :: The `jal` and its target both moved by the same amount, so the distance did not change.
- [ ] The opcode changes to `auipc` plus `jalr`, since the address needs more bits. :: The pair is for targets farther than the `jal` reach. A 0xE0-byte distance is tiny.
- [ ] The `rd` field changes to the new `ra`, because the address changed. :: `rd` names a register, not an address. It is `ra` in both cases.
- [x] Nothing: the offset is 0xE0 either way, so the same word works in both.

> The word holds target minus own address. When the program moves as a block, both ends move by the same amount, so the offset (0xE0) stays the same. That is why programs can be loaded anywhere without rewriting their jumps.
```

## Recap

- Immediates are at 31:20 (I), split (S and B), at 31:12 (U) or scrambled in 31:12 (J). `op` is always at 6:0, and `rd` is at 11:7 in R, I, U and J.
- Branches and jumps store a PC-relative offset with bit 0 dropped, so programs can be loaded at any address.
- `nop` is `addi zero, zero, 0`, and the other nicknames expand the same way.
