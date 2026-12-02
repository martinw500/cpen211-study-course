# I-type and S-type: constants inside the word

```video
pmcEnoUvH4c | Learn RISC-V RV32I Instruction Set Formats in less than 7 mins · Maven Silicon · 7 min
```

By the end of this lesson you can encode I-type instructions (`addi`, loads, shifts by a constant) and S-type instructions (stores), including negative immediates, and you can write the unit that rebuilds a 32-bit immediate from the word.

## Step 1: I-type: the 12-bit immediate takes the rs2 and funct7 space

An R-type word has no room for a constant ([R-type](#/m5-enc-2)). An **I-type** word (immediate) spends the top 12 bits on one: it takes the space that `funct7` and `rs2` had.

```text
 bit   31          20 19   15 14   12 11    7 6      0
      +--------------+-------+-------+-------+--------+
      |   imm[11:0]  |  rs1  | funct3|  rd   |   op   |
      +--------------+-------+-------+-------+--------+
 width     12 bits     5 bits  3 bits  5 bits  7 bits
```

`rs1`, `funct3`, `rd` and `op` sit exactly where they sat in the R-type. I-type covers `addi` and the other `...i` instructions (`op = 0010011`), the loads (`lw`, `lh`, `lb`; `op = 0000011`) and `jalr` (`op = 1100111`). In a load, the immediate is the offset in `lw rd, imm(rs1)`.

A negative immediate is the 12-bit two's complement number ([Two's complement](#/m1-sign-2)). For `-14`: 14 is `0000_0000_1110`, flip and add 1 gives `1111_1111_0010`, which is 0xFF2. Worked example, `addi s2, t1, -14` (rd = 18, rs1 = 6, funct3 = 000):

```text
 imm           rs1    f3   rd     op
 111111110010  00110  000  10010  0010011
 1111 1111 0010 0011 0000 1001 0001 0011   (regroup into 4-bit digits) = 0xFF230913
```

```code
title: A one-line assembler for I-type
lang: sv
hint: Press Check. The starter leaves the immediate out.
hint: From the top: the 12-bit immediate, rs1, funct3, rd, then the 7-bit opcode.
hint: `assign instr = {imm, rs1, funct3, rd, op};`
Write `iencode`: it joins the fields into an I-type word. The caller supplies `op` (so the same module does `addi` and loads).

~~~starter
module iencode(input logic [11:0] imm,
               input logic [4:0] rs1, rd,
               input logic [2:0] funct3,
               input logic [6:0] op,
               output logic [31:0] instr);
  assign instr = {rs1, funct3, rd, op};
endmodule
~~~
~~~check
logic [11:0] imm;
logic [4:0] rs1, rd;
logic [2:0] funct3;
logic [6:0] op;
logic [31:0] instr;
iencode dut(.imm(imm), .rs1(rs1), .rd(rd), .funct3(funct3), .op(op), .instr(instr));
initial begin
  imm = 12'd12; rs1 = 5'd9; funct3 = 3'b000; rd = 5'd8; op = 7'b0010011; #1
  `CHECK("addi s0,s1,12", instr, 32'h00C48413)
  imm = 12'hFF2; rs1 = 5'd6; funct3 = 3'b000; rd = 5'd18; op = 7'b0010011; #1
  `CHECK("addi s2,t1,-14", instr, 32'hFF230913)
  imm = 12'hFFA; rs1 = 5'd19; funct3 = 3'b010; rd = 5'd7; op = 7'b0000011; #1
  `CHECK("lw t2,-6(s3)", instr, 32'hFFA9A383)
  imm = 12'd27; rs1 = 5'd0; funct3 = 3'b001; rd = 5'd9; op = 7'b0000011; #1
  `CHECK("lh s1,27(zero)", instr, 32'h01B01483)
  $finish;
end
~~~
~~~solution
module iencode(input logic [11:0] imm,
               input logic [4:0] rs1, rd,
               input logic [2:0] funct3,
               input logic [6:0] op,
               output logic [31:0] instr);
  assign instr = {imm, rs1, funct3, rd, op};
endmodule
~~~
```

```quiz
Encode `lb s4, 0x1F(s4)` by hand: imm = 0x01F, rs1 = s4 = x20, funct3 = 000, rd = s4 = x20, op = 0000011. Type the hex word, eight digits, no `0x`.

= 01FA0A03
= 0x01FA0A03
hint: The bits are 000000011111 10100 000 10100 0000011.
hint: Regroup into 4-bit digits from the left: 0000 0001 1111 1010 0000 1010 0000 0011.

> The 32 bits regroup as 0000, 0001, 1111, 1010, 0000, 1010, 0000, 0011, which is 0x01FA0A03. A load's offset is just the immediate field, and `rs1` is the base register in the brackets.
```

## Step 2: Shifts by a constant reuse the funct7 space

`slli`, `srli` and `srai` are I-type too, but a shift amount is 0 to 31, which needs only 5 bits. So the upper 7 bits of the immediate field are free, and they act as a `funct7` that picks the shift kind. The 5-bit amount sits in the low part of the field, exactly where `rs2` would be.

```text
 bit   31      25 24      20 19   15 14   12 11    7 6      0
      +----------+----------+-------+-------+-------+--------+
 srli |0000000   | shamt    |  rs1  | 101   |  rd   |0010011 |
 srai |0100000   | shamt    |  rs1  | 101   |  rd   |0010011 |
      +----------+----------+-------+-------+-------+--------+
```

`srli` and `srai` differ only in bit 30 (the same bit that separates `add` from `sub`). Worked example, `srai t0, t1, 0xC` (rd = 5, rs1 = 6, shamt = 12) is `0100000 01100 00110 101 00101 0010011` = 0x40C35293. With bit 30 zero it is `srli t0, t1, 12` = 0x00C35293.

```code
title: Encode a right shift by a constant
lang: sv
hint: Press Check. The starter ignores `arith`, so `srai` comes out as `srli`.
hint: The top seven bits are `7'b0100000` when `arith` is 1, and `7'b0000000` otherwise.
hint: `assign instr = {arith ? 7'b0100000 : 7'b0000000, shamt, rs1, 3'b101, rd, 7'b0010011};`
Write `shiftr_enc`: `arith = 1` makes `srai`, `arith = 0` makes `srli`. The amount `shamt` is 5 bits.

~~~starter
module shiftr_enc(input logic arith,
                  input logic [4:0] shamt, rs1, rd,
                  output logic [31:0] instr);
  assign instr = {7'b0000000, shamt, rs1, 3'b101, rd, 7'b0010011};
endmodule
~~~
~~~check
logic arith;
logic [4:0] shamt, rs1, rd;
logic [31:0] instr;
shiftr_enc dut(.arith(arith), .shamt(shamt), .rs1(rs1), .rd(rd), .instr(instr));
initial begin
  arith = 1; shamt = 5'd12; rs1 = 5'd6; rd = 5'd5; #1
  `CHECK("srai t0,t1,12", instr, 32'h40C35293)
  arith = 0; shamt = 5'd12; rs1 = 5'd6; rd = 5'd5; #1
  `CHECK("srli t0,t1,12", instr, 32'h00C35293)
  arith = 0; shamt = 5'd14; rs1 = 5'd9; rd = 5'd19; #1
  `CHECK("srli s3,s1,14", instr, 32'h00E4D993)
  $finish;
end
~~~
~~~solution
module shiftr_enc(input logic arith,
                  input logic [4:0] shamt, rs1, rd,
                  output logic [31:0] instr);
  assign instr = {arith ? 7'b0100000 : 7'b0000000, shamt, rs1, 3'b101, rd, 7'b0010011};
endmodule
~~~
```

```quiz
Why can the shift instructions hide their `srai` marker inside the immediate field?

- [x] Only 5 of the 12 bits are needed, so 7 can name the shift kind.
- [ ] Because a negative shift amount would need bit 30 to hold its sign. :: Shift amounts are 0 to 31 only. Bit 30 marks arithmetic versus logical.
- [ ] Because shifts have no `rs1`, so there is spare room in the word. :: Shifts do read `rs1`. The register sits in bits 19:15 as in every I-type.
- [ ] Because the assembler rewrites `srai` into two other instructions. :: `srai` is one real instruction with its own word.

> The amount 0 to 31 fits in 5 bits (bits 24:20). Bits 31:25 are free, and bit 30 is 1 for `srai` and 0 for `srli`. The shift amount is not sign-extended at all.
```

## Step 3: S-type: a store splits its immediate

A store has no `rd`. It writes memory instead of a register, and it needs three things: a base register `rs1`, a value register `rs2`, and an offset. In `sw t2, -6(s3)`, `rs2` is `t2` (the value), `rs1` is `s3` (the base) and the immediate is -6. The **S-type** layout:

```text
 bit   31      25 24   20 19   15 14   12 11      7 6      0
      +----------+-------+-------+-------+---------+--------+
      | imm[11:5]|  rs2  |  rs1  | funct3| imm[4:0]|   op   |
      +----------+-------+-------+-------+---------+--------+
 width    7 bits   5 bits  5 bits  3 bits   5 bits   7 bits      op = 0100011
```

The 12-bit offset is cut in two. Its top seven bits go where `funct7` sat, and its low five go where `rd` sat. Why not keep it in one piece? Because `rs2` and `rs1` must stay at bits 24:20 and 19:15 in every format that has them, so the register file can read them before the CPU decodes anything. A store has no `rd`, so the five bits at 11:7 are free for the low part of the offset.

Worked example, `sw t2, -6(s3)`: imm = -6 = `1111_1111_1010`, so imm[11:5] = `1111111` and imm[4:0] = `11010`; rs2 = 7, rs1 = 19, funct3 = 010.

```text
 1111111 00111 10011 010 11010 0100011 = 0xFE79AD23
```

```code
title: A one-line assembler for S-type
lang: sv
hint: Press Check. The starter keeps the whole offset in one piece at the top.
hint: Top seven bits: `imm[11:5]`. Bits 11:7: `imm[4:0]`.
hint: `assign instr = {imm[11:5], rs2, rs1, funct3, imm[4:0], 7'b0100011};`
Write `sencode`: it builds the S-type word from the 12-bit offset, `rs2`, `rs1` and `funct3`.

~~~starter
module sencode(input logic [11:0] imm,
               input logic [4:0] rs2, rs1,
               input logic [2:0] funct3,
               output logic [31:0] instr);
  assign instr = {imm[11:5], rs1, rs2, funct3, imm[4:0], 7'b0100011};
endmodule
~~~
~~~check
logic [11:0] imm;
logic [4:0] rs2, rs1;
logic [2:0] funct3;
logic [31:0] instr;
sencode dut(.imm(imm), .rs2(rs2), .rs1(rs1), .funct3(funct3), .instr(instr));
initial begin
  imm = 12'hFFA; rs2 = 5'd7; rs1 = 5'd19; funct3 = 3'b010; #1
  `CHECK("sw t2,-6(s3)", instr, 32'hFE79AD23)
  imm = 12'd23; rs2 = 5'd20; rs1 = 5'd5; funct3 = 3'b001; #1
  `CHECK("sh s4,23(t0)", instr, 32'h01429BA3)
  imm = 12'h02D; rs2 = 5'd30; rs1 = 5'd0; funct3 = 3'b000; #1
  `CHECK("sb t5,0x2D(zero)", instr, 32'h03E006A3)
  imm = 12'd16; rs2 = 5'd25; rs1 = 5'd29; funct3 = 3'b010; #1
  `CHECK("sw s9,16(t4)", instr, 32'h019EA823)
  $finish;
end
~~~
~~~solution
module sencode(input logic [11:0] imm,
               input logic [4:0] rs2, rs1,
               input logic [2:0] funct3,
               output logic [31:0] instr);
  assign instr = {imm[11:5], rs2, rs1, funct3, imm[4:0], 7'b0100011};
endmodule
~~~
```

```quiz
`sw t2, 12(s3)` and `lw t2, 12(s3)` both use t2, s3 and the offset 12. In the S-type word for `sw`, where does the 12 go?

- [ ] In bits 11:7, because a store has no `rd` and those bits are free. :: Only the low five bits (imm[4:0]) go there. Twelve bits do not fit in five.
- [ ] It is not stored at all: the offset of a store is always 0. :: `sw t2, 12(s3)` stores to s3 + 12. The offset is real.
- [x] `0000000_01100`: imm[11:5] at 31:25, imm[4:0] at 11:7.
- [ ] All twelve bits in 31:20, as in the load, with nothing split. :: That is the I-type layout. A store reuses the `rd` bits for the low five bits of the offset, so the offset is split.

> 12 is `000000001100`. The top seven bits (0000000) go to bits 31:25 and the low five bits (01100) go to bits 11:7. `rs2` and `rs1` keep their usual places.
```

## Step 4: Immediates are signed: DDCA Exercise 6.25

Exercise 6.25 asks about the immediates in the four instructions of Exercise 6.23. Here are the three exercises in their own words.

From DDCA Exercise 6.23: "Repeat Exercise 6.22 for the following RISC-V assembly code:" (Exercise 6.22 says "Convert the following RISC-V assembly code into machine language. Write the instructions in hexadecimal.")

```asm
add  s7, s8, s9
srai t0, t1, 0xC
ori  s3, s1, 0xABC
lw   s4, 0x5C(t3)
```

From DDCA Exercise 6.24: "Consider all instructions with an immediate field. (a) Which instructions from Exercise 6.22 use an immediate field in their machine code format? (b) What is the instruction type (I-, S-, B-, U-, or J-type) for the instructions from part (a)? (c) Write out the 5- to 21-bit immediates of each instruction from part (a) in hexadecimal. If the number is extended, also write them as 32-bit extended immediates. Otherwise, indicate that they are not extended."

From DDCA Exercise 6.25: "Repeat Exercise 6.24 for the instructions in Exercise 6.23."

The words (checked with RARS) are `0x019C0BB3`, `0x40C35293`, `0xABC4E993` and `0x05CE2A03`. Parts (a) and (b) wait for you in the [Course practice](#/m5-enc-practice) lesson. Here is part (c) for `ori`, which has a catch.

One catch. RARS rejects `ori s3, s1, 0xABC` ("too large to fit into a sign-extended immediate"). 0xABC is `1010_1011_1100`, which has bit 11 set, so as a 12-bit signed number it is -1348. The official solution writes `ori s3, s1, -1348`. The word is the same either way, but the immediate is sign-extended to 32 bits before it is ORed.

```quiz
From DDCA Exercise 6.25 (c), for `ori s3, s1, -1348`: the 12-bit immediate is 0xABC. Write the 32-bit sign-extended immediate in hex, eight digits.

= FFFFFABC
= 0xFFFFFABC
hint: Bit 11 of 0xABC is 1, since A = 1010.
hint: Copy that bit into the upper 20 bits, which gives 20 ones = five F digits, then ABC after one more F.

> 0xABC = `1010_1011_1100` has bit 11 = 1, so the upper 20 bits are filled with ones: 0xFFFFF then ABC gives 0xFFFFFABC. `lw s4, 0x5C(t3)` has bit 11 = 0, so its extension is 0x0000005C, and `srai`'s 5-bit amount is not extended.
```

```code
title: The ORI that sets more than 12 bits
lang: riscv
hint: Press Check. The starter does not assemble because 0xABC is too large for a signed 12-bit immediate.
hint: Write the same 12 bits as a negative number: 0xABC - 4096 = -1348.
hint: `ori a0, a0, -1348` and then `ret`.
Write `setlow`: it ORs the 12-bit pattern 0xABC into `a0` and returns it. Notice what the sign extension does to the upper bits.

~~~starter
setlow:
  ori a0, a0, 0xABC
  ret
~~~
~~~check
case: setlow(0) = 0xFFFFFABC
  li a0, 0
  call setlow
expect a0 = 0xFFFFFABC
case: setlow(5) = 0xFFFFFABD
  li a0, 5
  call setlow
expect a0 = 0xFFFFFABD
case: setlow(0x12340000) = 0xFFFFFABC
  li a0, 0x12340000
  call setlow
expect a0 = 0xFFFFFABC
~~~
~~~solution
setlow:
  ori a0, a0, -1348
  ret
~~~
```

## Step 5: Put it together: the extend unit

A CPU needs the immediate as a 32-bit number to add it. The **extend unit** rebuilds it from the word. Its input is the upper bits `instr[31:7]` (the part that can hold an immediate), and a control `immsrc` says which format to read:

```text
 immsrc   format   immext
 00       I        {{20{instr[31]}}, instr[31:20]}
 01       S        {{20{instr[31]}}, instr[31:25], instr[11:7]}
```

Replication `{20{instr[31]}}` copies bit 31 twenty times ([Sign extension and zero extension](#/m1-sign-5)). The sign bit is at bit 31 in both formats, so the extension needs no decoding. (The textbook's Exercise 6.47 builds this unit step by step. Its part (b) uses a 1-bit control. We use 2 bits from the start because the next lesson adds two more formats, with codes `10` for B and `11` for J.)

From DDCA Exercise 6.47: "Consider sign-extension of the immediates in RISC-V instructions. Design a sign-extension unit for RISC-V immediates using the steps below. Minimize the amount of hardware needed. (a) Sketch the schematic for a sign-extension unit that sign-extends the 12-bit immediate in I-type instructions. The circuit's input is the upper 12 bits of the instruction, Instr31:20, which encodes the 12-bit signed immediate. The output is a 32-bit sign-extended immediate, ImmExt31:0. (b) Expand the sign-extension unit from part (a) to also sign-extend the 12-bit immediate found in S-type instructions. Modify the inputs as needed, and reuse hardware when possible." Here you write it in SystemVerilog instead of sketching it.

```code
title: The extend unit for I and S
lang: sv
hint: Press Check. The starter always gives zero.
hint: Use `case (immsrc)`. `2'b00` replicates `instr[31]` twenty times and appends `instr[31:20]`.
hint: `2'b00: immext = {{20{instr[31]}}, instr[31:20]};` and `2'b01: immext = {{20{instr[31]}}, instr[31:25], instr[11:7]};`, with `default: immext = 32'b0;`.
This is DDCA Exercise 6.47 (a)-(b). Write `extend` for `immsrc = 00` (I) and `01` (S). Any other code gives 0 for now.

~~~starter
module extend(input logic [31:7] instr,
              input logic [1:0] immsrc,
              output logic [31:0] immext);
  always_comb
    immext = 32'b0;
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
  w = 32'h05CE2A03; immsrc = 2'b00; #1  // lw s4, 0x5C(t3)
  `CHECK("I: lw s4,0x5C(t3)", immext, 32'h0000005C)
  w = 32'hFE79AD23; immsrc = 2'b01; #1  // sw t2, -6(s3)
  `CHECK("S: sw t2,-6(s3)", immext, 32'hFFFFFFFA)
  w = 32'h019EA823; immsrc = 2'b01; #1  // sw s9, 16(t4)
  `CHECK("S: sw s9,16(t4)", immext, 32'h00000010)
  w = 32'h80028293; immsrc = 2'b00; #1  // addi t0, t0, -2048
  `CHECK("I: addi -2048", immext, 32'hFFFFF800)
  w = 32'h7FF28293; immsrc = 2'b00; #1  // addi t0, t0, 2047
  `CHECK("I: addi 2047", immext, 32'h000007FF)
  w = 32'h80532023; immsrc = 2'b01; #1  // sw t0, -2048(t1)
  `CHECK("S: sw -2048", immext, 32'hFFFFF800)
  w = 32'h7E532FA3; immsrc = 2'b01; #1  // sw t0, 2047(t1)
  `CHECK("S: sw 2047", immext, 32'h000007FF)
  w = 32'hFE79AD23; immsrc = 2'b10; #1
  `CHECK("immsrc 10 not built yet: 0", immext, 32'h00000000)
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
      default: immext = 32'b0;
    endcase
endmodule
~~~
```

```quiz
The S-type `sw t2, -6(s3)` word is 0xFE79AD23. If `extend` wrongly used the I-type rule (`instr[31:20]`) on it with `immsrc = 00`, what would `immext` be?

- [ ] 0xFE79AD23, because the unit would pass the whole word through unchanged. :: The unit slices out 12 bits and extends them. It never passes the whole word through.
- [ ] -6, since both formats have their sign bit at bit 31. :: The sign bit is the same, but the low five bits differ. The I rule would read bits 24:20, which hold `rs2`, not the offset.
- [ ] 0, because the I rule only works on words that are loads, not stores. :: `extend` does not know which instruction it is. It just slices whatever bits it is told to.
- [x] 0xFFFFFFE7: the low five bits would be `rs2` (7), not the offset.

> Bits 31:20 of 0xFE79AD23 are `1111_1110_0111`. That is `imm[11:5] = 1111111` followed by `rs2 = 00111`. Sign-extended it is 0xFFFFFFE7 (-25), not -6. The wrong format picks up `rs2` as part of the number. That is why `immsrc` has to match the instruction's format.
```

## Recap

- I-type: `imm[11:0] | rs1 | funct3 | rd | op`. The immediate is a 12-bit two's complement number, and the sign bit is always bit 31.
- Shifts by a constant are I-type with a 5-bit shift amount and a `funct7`-like marker in the top bits (bit 30 = 1 for `srai`).
- S-type splits the offset: `imm[11:5]` at the top, `imm[4:0]` in the `rd` position, so `rs1` and `rs2` never move. A store has no `rd`.
- Immediates are sign-extended, so `ori a0, a0, -1348` sets the upper 20 bits too. The extend unit is a `case` over `immsrc`: `00` I, `01` S, so far.
