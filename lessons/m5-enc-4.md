# Branches, jumps and lui: B, J and U types

```video
r8fLbbkScg0 | DDCA Ch6 - Part 17: RISC-V Immediate Encodings · Sarah Harris · 4 min
```

By the end of this lesson you can work out a branch or jump offset from two addresses, build the B-type, J-type and U-type words (with their scrambled immediate bits), and finish the extend unit so it handles all four formats.

## Step 1: A branch stores a distance, not an address

A label like `L1` is an address, but a branch word does not hold one. It holds the **offset**: how many bytes to add to the PC. The CPU computes `PC = PC + offset` for a taken branch ([the PC loads a new value](#/m5-cpu-5)). That way the program works wherever it is loaded in memory.

```text
 address      instruction
 0x00000070   beq s0, t5, L1       offset = target - this address
 0x00000074   addi ...                      = 0x80 - 0x70 = 16
 0x00000078   addi ...
 0x0000007C   addi ...
 0x00000080   L1: ...
```

The offset is measured from the branch instruction itself. A backward branch has a negative offset: a `bne` at 0x30 that loops to 0x20 has offset -16.

Instructions start at even addresses, so every offset is even and its bit 0 is always 0. The word does not store that bit, so a 12-bit field covers a 13-bit range: -4096 to +4094 bytes, even numbers only. A jump stores a 20-bit field and reaches ±1 MB.

```code
title: Can this offset be a branch?
lang: sv
hint: Press Check. The starter says yes to everything.
hint: Two conditions: the offset is even (bit 0 is 0), and it is at least -4096 and at most 4094.
hint: `assign ok = (off[0] == 1'b0) && (off >= -4096) && (off <= 4094);`
Write `breach`: `ok` is 1 when `off` (a signed 32-bit byte offset) is something a B-type branch can store. The port is declared `logic signed`, so `>=` and `<=` compare it as a two's complement number, the way `$signed(...)` did in [shifts](#/m4-shift-1). A plain bus would compare as unsigned, and -4096 would look huge.

~~~starter
module breach(input logic signed [31:0] off, output logic ok);
  assign ok = 1'b1;
endmodule
~~~
~~~check
logic signed [31:0] off;
logic ok;
breach dut(.off(off), .ok(ok));
initial begin
  off = 16;     #1 `CHECK("16 is fine", ok, 1'b1)
  off = -2908;  #1 `CHECK("-2908 is fine", ok, 1'b1)
  off = 4094;   #1 `CHECK("4094 is the largest", ok, 1'b1)
  off = -4096;  #1 `CHECK("-4096 is the smallest", ok, 1'b1)
  off = 4096;   #1 `CHECK("4096 is too far forward", ok, 1'b0)
  off = -4098;  #1 `CHECK("-4098 is too far back", ok, 1'b0)
  off = 7;      #1 `CHECK("7 is odd", ok, 1'b0)
  $finish;
end
~~~
~~~solution
module breach(input logic signed [31:0] off, output logic ok);
  assign ok = (off[0] == 1'b0) && (off >= -4096) && (off <= 4094);
endmodule
~~~
```

```quiz
A B-type word stores 12 bits of offset, but a branch can reach -4096 to +4094 bytes, which is 13 bits of range. How?

- [ ] The CPU rounds every offset to a multiple of 4096 bytes. :: A branch can land on any instruction, not only on 4096-byte boundaries.
- [x] Offsets are even, so bit 0 is not stored; a 0 is put back.
- [ ] The sign is stored in a thirteenth hidden bit that the CPU adds. :: There is no hidden bit. All the stored bits are in the word.
- [ ] Branches only go forward, so the sign needs no bit at all. :: Loops need backward branches, and the sign bit is stored (it is bit 31 of the word).

> Instructions start at even addresses, so the distance between two of them is even and bit 0 is always 0. Not storing it costs nothing and doubles the reach: 12 stored bits plus the implied 0 give 13 bits, -4096 to +4094.
```

## Step 2: B-type: the immediate is scrambled

`beq`, `bne`, `blt`, `bge`, `bltu`, `bgeu` are **B-type** (`op = 1100011`). Like a store, a branch has two source registers and no `rd`, so the layout is the S-type with the offset pieces moved:

```text
 bit   31   30    25 24   20 19   15 14   12 11     8  7   6      0
      +----+--------+-------+-------+-------+--------+----+--------+
      |i12 | i10:5  |  rs2  |  rs1  | funct3| i4:1   |i11 |   op   |
      +----+--------+-------+-------+-------+--------+----+--------+
```

`i12` means "bit 12 of the offset", and so on. The pieces are `imm[12]`, `imm[10:5]`, then `imm[4:1]` and `imm[11]`. Bit 0 is dropped. Why this order? Bit 12 is the sign, so it stays at bit 31 for every format (the extension is then free). Most other bits stay where the S-type had them, and bit 11 moved to the lowest position to make room. The result looks scrambled, but each piece is wired by position.

Worked example, `beq s0, t5, L1` with offset 16: `imm = 0_0000_0001_0000` (13 bits: bit 12 = 0, bit 11 = 0, bits 10:5 = 000000, bits 4:1 = 1000), rs1 = 8, rs2 = 30, funct3 = 000.

```text
 i12 i10:5   rs2    rs1    f3  i4:1 i11  op
 0   000000  11110  01000  000 1000 0    1100011   = 0x01E40863
```

```code
title: A one-line assembler for B-type
lang: sv
hint: Press Check. The starter writes the offset bits in plain order.
hint: The order is `off[12]`, `off[10:5]`, rs2, rs1, funct3, `off[4:1]`, `off[11]`, then the opcode.
hint: `assign instr = {off[12], off[10:5], rs2, rs1, funct3, off[4:1], off[11], 7'b1100011};`
Write `bencode`: `off` is the 13-bit offset (bit 0 included but never stored).

~~~starter
module bencode(input logic [12:0] off,
               input logic [4:0] rs2, rs1,
               input logic [2:0] funct3,
               output logic [31:0] instr);
  assign instr = {off[12:5], rs2, rs1, funct3, off[4:0], 7'b1100011};
endmodule
~~~
~~~check
logic [12:0] off;
logic [4:0] rs2, rs1;
logic [2:0] funct3;
logic [31:0] instr;
bencode dut(.off(off), .rs2(rs2), .rs1(rs1), .funct3(funct3), .instr(instr));
initial begin
  off = 13'd16; rs1 = 5'd8; rs2 = 5'd30; funct3 = 3'b000; #1
  `CHECK("beq s0,t5,+16", instr, 32'h01E40863)
  off = 13'h14A4; rs1 = 5'd24; rs2 = 5'd25; funct3 = 3'b001; #1
  `CHECK("bne s8,s9,-2908", instr, 32'hCB9C1263)
  off = 13'h1FFC; rs1 = 5'd5; rs2 = 5'd0; funct3 = 3'b001; #1
  `CHECK("bne t0,zero,-4", instr, 32'hFE029EE3)
  off = 13'h1FE8; rs1 = 5'd6; rs2 = 5'd7; funct3 = 3'b100; #1
  `CHECK("blt t1,t2,-24", instr, 32'hFE7344E3)
  off = 13'h0800; rs1 = 5'd0; rs2 = 5'd0; funct3 = 3'b000; #1
  `CHECK("beq zero,zero,+2048", instr, 32'h000000E3)
  off = 13'h1000; rs1 = 5'd0; rs2 = 5'd0; funct3 = 3'b000; #1
  `CHECK("beq zero,zero,-4096", instr, 32'h80000063)
  $finish;
end
~~~
~~~solution
module bencode(input logic [12:0] off,
               input logic [4:0] rs2, rs1,
               input logic [2:0] funct3,
               output logic [31:0] instr);
  assign instr = {off[12], off[10:5], rs2, rs1, funct3, off[4:1], off[11], 7'b1100011};
endmodule
~~~
```

A short loop assembled with RARS:

```asm
loop: addi t0, t0, -1          # 0xFFF28293
      bne  t0, zero, loop      # 0xFE029EE3, offset -4
```

```quiz
Type the offset of the `bne t0, zero, loop` above in decimal: the number of bytes from the `bne` to `loop`.

= -4
hint: `loop` is the address of the `addi`. The `bne` is the next instruction.
hint: Instructions are 4 bytes long, and the target is one instruction earlier.

> The `addi` is at address A and the `bne` at A + 4, so `loop - bne = A - (A + 4) = -4`. In the word, -4 is `1_1111_1111_1100` (13 bits), which is why the top bit and the `imm[11]` bit are 1 and the word begins 0xFE.
```

## Step 3: U-type: `lui`

`lui rd, imm20` loads a 20-bit number into the **upper** 20 bits of `rd` and zeros the low 12 ([Constants](#/m5-rv-2)). **U-type** has the simplest layout: the 20-bit number goes in the top and nothing is scrambled.

```text
 bit   31                    12 11    7 6      0
      +------------------------+-------+--------+
      |        imm[31:12]      |  rd   |   op   |      op = 0110111 for lui
      +------------------------+-------+--------+
```

`lui s5, 0x8CDEF` (rd = 21) is `1000_1100_1101_1110_1111  10101  0110111` = 0x8CDEFAB7. The first five hex digits are the number you typed, the next digits come from `rd` and `op`.

```code
title: Encode lui
lang: sv
hint: Press Check. The starter drops the 20-bit number.
hint: `{imm20, rd, op}`: 20 + 5 + 7 = 32 bits.
hint: `assign instr = {imm20, rd, 7'b0110111};`
Write `uencode` for `lui`.

~~~starter
module uencode(input logic [19:0] imm20,
               input logic [4:0] rd,
               output logic [31:0] instr);
  assign instr = {12'b0, rd, 7'b0110111};
endmodule
~~~
~~~check
logic [19:0] imm20;
logic [4:0] rd;
logic [31:0] instr;
uencode dut(.imm20(imm20), .rd(rd), .instr(instr));
initial begin
  imm20 = 20'h8CDEF; rd = 5'd21; #1
  `CHECK("lui s5,0x8CDEF", instr, 32'h8CDEFAB7)
  imm20 = 20'h12345; rd = 5'd5; #1
  `CHECK("lui t0,0x12345", instr, 32'h123452B7)
  imm20 = 20'h00001; rd = 5'd10; #1
  `CHECK("lui a0,1", instr, 32'h00001537)
  $finish;
end
~~~
~~~solution
module uencode(input logic [19:0] imm20,
               input logic [4:0] rd,
               output logic [31:0] instr);
  assign instr = {imm20, rd, 7'b0110111};
endmodule
~~~
```

```quiz
`lui` takes a 20-bit number, but `addi` takes a 12-bit one. Why does `li t0, 0x12345678` need both?

- [x] `lui` sets bits 31:12, then `addi` adds in the low 12 bits.
- [ ] `lui` loads the low 20 bits, and `addi` loads the top 12 bits. :: `lui` loads the upper 20 bits. The low 12 bits are zero until the `addi`.
- [ ] `addi` is needed because `lui` cannot make a positive number by itself, only negative ones. :: `lui` can make any upper pattern. The limit is its 20-bit reach, not the sign.
- [ ] `lui` alone sets all 32 bits, but the assembler adds `addi` to be safe. :: `lui` sets only the upper 20 bits and fills the low 12 with zeros. Something else has to supply them.

> A word has 32 bits, and the opcode and `rd` already use 12 of them. So one word carries at most 20 bits of constant. `lui` takes the top 20, `addi` the low 12. (The correction for bit 11 is in [Constants](#/m5-rv-2).)
```

## Step 4: J-type: `jal`

`jal rd, label` has a destination register (the link) and a 21-bit offset (20 stored bits plus the dropped bit 0). **J-type** puts the offset in the top 20 bits (where `funct7`, `rs2`, `rs1` and `funct3` sit in an R-type), scrambled too, in its own order:

```text
 bit   31   30      21  20   19      12 11    7 6      0
      +----+----------+----+----------+-------+--------+
      |i20 | i10:1    |i11 | i19:12   |  rd   |   op   |      op = 1101111
      +----+----------+----+----------+-------+--------+
```

`imm[20]` is the sign bit at 31. Worked example, `jal ra, -48` (rd = 1): the offset is `1_1111_1111_1101_0000` in 21 bits, 0x1FFFD0. The pieces: i20 = 1, i10:1 = 1111101000, i11 = 1, i19:12 = 11111111. The word is 0xFD1FF0EF.

`j L` is `jal zero, L`, which is the same word with `rd = 0`. A `jalr` is an **I-type** instead: it has `rs1`, which J-type has no room for, so it takes the I layout with the 12-bit immediate.

```code
title: Encode jal
lang: sv
hint: Press Check. The starter writes the offset in plain order.
hint: The order is `off[20]`, `off[10:1]`, `off[11]`, `off[19:12]`, rd, opcode.
hint: `assign instr = {off[20], off[10:1], off[11], off[19:12], rd, 7'b1101111};`
Write `jencode`: `off` is the 21-bit offset.

~~~starter
module jencode(input logic [20:0] off,
               input logic [4:0] rd,
               output logic [31:0] instr);
  assign instr = {off[20:1], rd, 7'b1101111};
endmodule
~~~
~~~check
logic [20:0] off;
logic [4:0] rd;
logic [31:0] instr;
jencode dut(.off(off), .rd(rd), .instr(instr));
initial begin
  off = 21'h0A67F8; rd = 5'd1; #1
  `CHECK("jal ra,+0xA67F8", instr, 32'h7F8A60EF)
  off = 21'h1FFFD0; rd = 5'd1; #1
  `CHECK("jal ra,-48", instr, 32'hFD1FF0EF)
  off = 21'h1FFFFC; rd = 5'd0; #1
  `CHECK("j -4 (jal zero)", instr, 32'hFFDFF06F)
  off = 21'h000800; rd = 5'd1; #1
  `CHECK("jal ra,+0x800", instr, 32'h001000EF)
  off = 21'h1FF000; rd = 5'd1; #1
  `CHECK("jal ra,-0x1000", instr, 32'h800FF0EF)
  $finish;
end
~~~
~~~solution
module jencode(input logic [20:0] off,
               input logic [4:0] rd,
               output logic [31:0] instr);
  assign instr = {off[20], off[10:1], off[11], off[19:12], rd, 7'b1101111};
endmodule
~~~
```

```quiz
Why is `jalr rd, imm(rs1)` an I-type instruction and not J-type?

- [ ] Because J-type words hold the opcode in a different place from I-type. :: Every format has the opcode at bits 6:0.
- [ ] Because `jalr` can only jump short distances, so it needs a small field. :: It can reach any address: the target is a whole register plus 12 bits.
- [ ] Because it has no `rd`, like a store, so it fits the S-type layout. :: `jalr` writes the link into `rd`, as `jal` does.
- [x] Because it needs a field for `rs1`, and J-type has none to give it.

> `jal` has a 20-bit offset and fills the space where `rs1` would be. `jalr` jumps to `rs1 + imm`, so it must hold `rs1` and keeps only a 12-bit immediate: exactly the I-type layout.
```

## Step 5: Put it together: all four immediates

The extend unit from [the last lesson](#/m5-enc-3) has `00` for I and `01` for S. Add B and J. The textbook's Exercise 6.47 (c) and (d): "(c) Expand the sign-extension unit from part (b) to also sign-extend the 13-bit immediate found in B-type instructions. (d) Expand the sign-extension unit from part (c) to also sign-extend the 21-bit immediate found in J-type instructions."

```text
 immsrc   format   immext
 00       I        {{20{instr[31]}}, instr[31:20]}
 01       S        {{20{instr[31]}}, instr[31:25], instr[11:7]}
 10       B        {{20{instr[31]}}, instr[7], instr[30:25], instr[11:8], 1'b0}
 11       J        {{12{instr[31]}}, instr[19:12], instr[20], instr[30:21], 1'b0}
```

The final `1'b0` puts back the bit 0 that the word does not store. (In the textbook's part (c) solution B had code `11`. Part (d) moves it to `10` and gives `11` to J. We use the part (d) codes from the start.) This module is the one a single-cycle CPU uses, with `immsrc` driven by its control unit.

```code
title: The extend unit for all four formats
lang: sv
hint: Press Check. The B and J rows fail because they give 0.
hint: B has the scrambled order from step 2: bit 31 replicated, then `instr[7]`, `instr[30:25]`, `instr[11:8]` and a final 0.
hint: `2'b10: immext = {{20{instr[31]}}, instr[7], instr[30:25], instr[11:8], 1'b0};` and `2'b11: immext = {{12{instr[31]}}, instr[19:12], instr[20], instr[30:21], 1'b0};`
This is DDCA Exercise 6.47 (c)-(d). Finish `extend`. The I and S rows are already there.

~~~starter
module extend(input logic [31:7] instr,
              input logic [1:0] immsrc,
              output logic [31:0] immext);
  always_comb
    case (immsrc)
      2'b00:   immext = {{20{instr[31]}}, instr[31:20]};
      2'b01:   immext = {{20{instr[31]}}, instr[31:25], instr[11:7]};
      default: immext = 32'b0;
    endcase
endmodule
~~~
~~~check
logic [31:0] w;
logic [1:0] immsrc;
logic [31:0] immext;
extend dut(.instr(w[31:7]), .immsrc(immsrc), .immext(immext));
initial begin
  w = 32'hFF230913; immsrc = 2'b00; #1  // addi s2, t1, -14
  `CHECK("I: addi s2,t1,-14", immext, 32'hFFFFFFF2)
  w = 32'hFE79AD23; immsrc = 2'b01; #1  // sw t2, -6(s3)
  `CHECK("S: sw t2,-6(s3)", immext, 32'hFFFFFFFA)
  w = 32'h01E40863; immsrc = 2'b10; #1  // beq s0, t5, +16
  `CHECK("B: beq +16", immext, 32'h00000010)
  w = 32'hCB9C1263; immsrc = 2'b10; #1  // bne s8, s9, -2908
  `CHECK("B: bne -2908", immext, 32'hFFFFF4A4)
  w = 32'h7F8A60EF; immsrc = 2'b11; #1  // jal ra, +0xA67F8
  `CHECK("J: jal +0xA67F8", immext, 32'h000A67F8)
  w = 32'hFD1FF0EF; immsrc = 2'b11; #1  // jal ra, -48
  `CHECK("J: jal -48", immext, 32'hFFFFFFD0)
  w = 32'h80028293; immsrc = 2'b00; #1  // addi t0, t0, -2048
  `CHECK("I: addi -2048", immext, 32'hFFFFF800)
  w = 32'h7FF28293; immsrc = 2'b00; #1  // addi t0, t0, 2047
  `CHECK("I: addi 2047", immext, 32'h000007FF)
  w = 32'h80532023; immsrc = 2'b01; #1  // sw t0, -2048(t1)
  `CHECK("S: sw -2048", immext, 32'hFFFFF800)
  w = 32'h000000E3; immsrc = 2'b10; #1  // beq zero, zero, +2048
  `CHECK("B: beq +2048", immext, 32'h00000800)
  w = 32'h80000063; immsrc = 2'b10; #1  // beq zero, zero, -4096
  `CHECK("B: beq -4096", immext, 32'hFFFFF000)
  w = 32'h001000EF; immsrc = 2'b11; #1  // jal ra, +0x800
  `CHECK("J: jal +0x800", immext, 32'h00000800)
  w = 32'h800FF0EF; immsrc = 2'b11; #1  // jal ra, -0x1000
  `CHECK("J: jal -0x1000", immext, 32'hFFFFF000)
  $finish;
end
~~~
~~~solution
module extend(input logic [31:7] instr,
              input logic [1:0] immsrc,
              output logic [31:0] immext);
  always_comb
    case (immsrc)
      2'b00:   immext = {{20{instr[31]}}, instr[31:20]};
      2'b01:   immext = {{20{instr[31]}}, instr[31:25], instr[11:7]};
      2'b10:   immext = {{20{instr[31]}}, instr[7], instr[30:25], instr[11:8], 1'b0};
      2'b11:   immext = {{12{instr[31]}}, instr[19:12], instr[20], instr[30:21], 1'b0};
      default: immext = 32'b0;
    endcase
endmodule
~~~
```

```quiz
In `extend`, the B and J rows end with `1'b0`, but the I and S rows do not. Why?

- [ ] The 0 marks the instruction as a branch for the control unit to see, like a flag. :: The control unit uses `op`, not the extended value.
- [ ] The extra 0 pads the result so that it is exactly 32 bits wide, as the datapath expects. :: The widths already add up. The 0 is a real bit of the result: the lowest bit.
- [x] B and J offsets are always even, so the unit puts back the bit 0 that was dropped.
- [ ] B and J immediates are always positive, so a 0 is appended as a sign. :: Branches and jumps can go backward. The sign comes from the replicated `instr[31]`.

> I and S immediates are full numbers, and all 12 bits are in the word. A branch or jump offset has its bit 0 dropped (it is always 0), and `1'b0` restores it. That is why the same 12 stored bits reach a 13-bit range.
```

## Recap

- A branch or jump stores an offset: target address minus the address of the instruction itself. It is always even, so bit 0 is not stored.
- B-type: `i12 | i10:5 | rs2 | rs1 | funct3 | i4:1 | i11 | op`. J-type: `i20 | i10:1 | i11 | i19:12 | rd | op`. The sign bit is always bit 31.
- U-type (`lui`) is `imm[31:12] | rd | op` with nothing scrambled. `jalr` is I-type because it needs `rs1`.
- The extend unit: `immsrc` `00` I, `01` S, `10` B, `11` J, with `1'b0` added back for B and J.
