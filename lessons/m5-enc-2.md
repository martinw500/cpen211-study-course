# R-type: one instruction, 32 bits

```video
jv3JZ94E0LM | DDCA Ch6 - Part 15: RISC-V Machine Instructions: R-Type · Sarah Harris · 7 min
```

By the end of this lesson you can split an R-type instruction word (like `add s2, s3, s4`) into its fields, build the word from the fields, and say which bits make it `add` and which make it `sub`.

## Step 1: A word is a row of fields

In [SimpleCPU](#/m5-cpu-5) the 10-bit word was `{wA, rA, rB, aluOp, imm, selR}`: the assembler joined fixed-size pieces side by side, and the hardware cut them apart again with bit slices. RISC-V does the same with 32 bits. An **R-type** instruction is one whose operands are all registers (`add`, `sub`, `and`, `or`, ...). Its 32 bits are always cut the same way:

```text
 bit   31      25 24   20 19   15 14   12 11    7 6      0
      +----------+-------+-------+-------+-------+--------+
      |  funct7  |  rs2  |  rs1  | funct3|  rd   |   op   |
      +----------+-------+-------+-------+-------+--------+
 width    7 bits   5 bits  5 bits  3 bits  5 bits  7 bits
```

`rd`, `rs1` and `rs2` are register **numbers**, 5 bits each because there are 32 registers ([RISC-V registers](#/m5-rv-1)). `op` (opcode) says what family the word belongs to; every R-type has `op = 0110011` (51). `funct3` and `funct7` ("function" bits) pick the exact operation inside the family. Each field is a bit slice, like the hex digit slices in [Hexadecimal](#/m1-num-3): `instr[11:7]` is `rd`.

Why fixed fields? One reason is simple hardware: `rs1` is always at bits 19:15 in every format that has it, so the register file's read address is wired straight to those bits before the CPU even knows what the instruction is.

Worked example. `add s2, s3, s4` is `add x18, x19, x20`, so rd = 18, rs1 = 19, rs2 = 20:

```text
 0000000 10100 10011 000 10010 0110011
 funct7  rs2=20 rs1=19 f3 rd=18 op=51     = 0x01498933
```

```code
title: Cut an R-type word into its fields
lang: sv
hint: Press Check. The starter gives every field 0.
hint: Use the bit ranges from the diagram: `instr[31:25]` is funct7, `instr[24:20]` is rs2, and so on.
hint: `assign rs1 = instr[19:15];` and `assign rs2 = instr[24:20];` and `assign funct7 = instr[31:25];`, the same shape for the rest.
Finish `rfields`: it cuts the 32-bit word into `op`, `rd`, `funct3`, `rs1`, `rs2` and `funct7`.

~~~starter
module rfields(input logic [31:0] instr,
               output logic [6:0] op, funct7,
               output logic [4:0] rd, rs1, rs2,
               output logic [2:0] funct3);
  assign op = 0;
  assign rd = 0;
  assign funct3 = 0;
  assign rs1 = 0;
  assign rs2 = 0;
  assign funct7 = 0;
endmodule
~~~
~~~check
logic [31:0] instr;
logic [6:0] op, funct7;
logic [4:0] rd, rs1, rs2;
logic [2:0] funct3;
rfields dut(.instr(instr), .op(op), .rd(rd), .funct3(funct3), .rs1(rs1), .rs2(rs2), .funct7(funct7));
initial begin
  instr = 32'h01498933; #1  // add s2, s3, s4
  `CHECK("add s2,s3,s4: op", op, 7'd51)
  `CHECK("add s2,s3,s4: rd", rd, 5'd18)
  `CHECK("add s2,s3,s4: funct3", funct3, 3'd0)
  `CHECK("add s2,s3,s4: rs1", rs1, 5'd19)
  `CHECK("add s2,s3,s4: rs2", rs2, 5'd20)
  `CHECK("add s2,s3,s4: funct7", funct7, 7'd0)
  instr = 32'h407302B3; #1  // sub t0, t1, t2
  `CHECK("sub t0,t1,t2: rd", rd, 5'd5)
  `CHECK("sub t0,t1,t2: rs1", rs1, 5'd6)
  `CHECK("sub t0,t1,t2: rs2", rs2, 5'd7)
  `CHECK("sub t0,t1,t2: funct7", funct7, 7'd32)
  instr = 32'h0124E433; #1  // or s0, s1, s2
  `CHECK("or s0,s1,s2: rd", rd, 5'd8)
  `CHECK("or s0,s1,s2: funct3", funct3, 3'd6)
  `CHECK("or s0,s1,s2: rs1", rs1, 5'd9)
  `CHECK("or s0,s1,s2: rs2", rs2, 5'd18)
  instr = 32'hCB9C1263; #1  // a bne word: the same cuts work on any word
  `CHECK("bne word: op", op, 7'd99)
  `CHECK("bne word: funct7", funct7, 7'h65)
  $finish;
end
~~~
~~~solution
module rfields(input logic [31:0] instr,
               output logic [6:0] op, funct7,
               output logic [4:0] rd, rs1, rs2,
               output logic [2:0] funct3);
  assign op = instr[6:0];
  assign rd = instr[11:7];
  assign funct3 = instr[14:12];
  assign rs1 = instr[19:15];
  assign rs2 = instr[24:20];
  assign funct7 = instr[31:25];
endmodule
~~~
```

```quiz
In `sub t0, t1, t2` (rd = 5, rs1 = 6, rs2 = 7), which register number sits in bits 24:20?

- [ ] 5, because the destination is written first in the assembly, so it comes first in the word. :: The text order and the bit order are different. `rd` sits at the low end, bits 11:7.
- [ ] 6, because the first source is the one that sits in the middle of the word. :: The first source, `rs1`, is at bits 19:15. Bits 24:20 are the next field up.
- [x] 7, because bits 24:20 hold `rs2`, the second source.
- [ ] 0, because bits 24:20 are unused in an R-type. :: Every bit of an R-type word belongs to a field. These five carry `rs2`.

> The assembly lists `rd, rs1, rs2`, but the word lists them from the top as `rs2`, `rs1` and then `rd`. Bits 24:20 are `rs2` = 7 (`00111`).
```

## Step 2: Assembling is concatenation

To go the other way, join the fields with `{ }`, with the leftmost field on the left ([Bytes, words and big powers of two](#/m1-num-4)). Here is `add s2, s3, s4` as one line:

```systemverilog
assign instr = {7'd0, 5'd20, 5'd19, 3'd0, 5'd18, 7'b0110011};
```

The seven pieces are 7 + 5 + 5 + 3 + 5 + 7 = 32 bits. The widths must add up to 32, or the pieces slide into the wrong places.

Now let the module take the fields as inputs, as an assembler would after looking up the register numbers.

```code
title: A one-line assembler for R-type
lang: sv
hint: Press Check. The starter puts rs1 and rs2 in the wrong order.
hint: From the top: funct7, rs2, rs1, funct3, rd, then the fixed opcode `7'b0110011`.
hint: `assign instr = {funct7, rs2, rs1, funct3, rd, 7'b0110011};`
Write `rencode`: it joins the fields into the R-type word. The opcode is always `0110011`.

~~~starter
module rencode(input logic [6:0] funct7,
               input logic [4:0] rs2, rs1, rd,
               input logic [2:0] funct3,
               output logic [31:0] instr);
  assign instr = {funct7, rs1, rs2, funct3, rd, 7'b0110011};
endmodule
~~~
~~~check
logic [6:0] funct7;
logic [4:0] rs2, rs1, rd;
logic [2:0] funct3;
logic [31:0] instr;
rencode dut(.funct7(funct7), .rs2(rs2), .rs1(rs1), .funct3(funct3), .rd(rd), .instr(instr));
initial begin
  funct7 = 7'd0; rs2 = 5'd20; rs1 = 5'd19; funct3 = 3'd0; rd = 5'd18; #1
  `CHECK("add s2,s3,s4", instr, 32'h01498933)
  funct7 = 7'd0; rs2 = 5'd7; rs1 = 5'd6; funct3 = 3'd0; rd = 5'd5; #1
  `CHECK("add t0,t1,t2", instr, 32'h007302B3)
  funct7 = 7'd32; rs2 = 5'd25; rs1 = 5'd24; funct3 = 3'd0; rd = 5'd23; #1
  `CHECK("sub s7,s8,s9", instr, 32'h419C0BB3)
  funct7 = 7'd0; rs2 = 5'd18; rs1 = 5'd9; funct3 = 3'd6; rd = 5'd8; #1
  `CHECK("or s0,s1,s2", instr, 32'h0124E433)
  $finish;
end
~~~
~~~solution
module rencode(input logic [6:0] funct7,
               input logic [4:0] rs2, rs1, rd,
               input logic [2:0] funct3,
               output logic [31:0] instr);
  assign instr = {funct7, rs2, rs1, funct3, rd, 7'b0110011};
endmodule
~~~
```

Do one by hand. `add t0, t1, t2` is `add x5, x6, x7`:

```text
 funct7   rs2    rs1    funct3  rd     op
 0000000  00111  00110  000     00101  0110011
 0000 0000 0111 0011 0000 0010 1011 0011    (regroup into 4-bit digits)
```

```quiz
Type the hex word for `add t0, t1, t2`, using the fields above. Eight hex digits, no `0x`.

= 007302B3
= 0x007302B3
hint: Regroup the 32 bits from the left in groups of four, as in the line above.
hint: The groups are 0000 0000 0111 0011 0000 0010 1011 0011.

> The groups 0000, 0000, 0111, 0011, 0000, 0010, 1011, 0011 are 0, 0, 7, 3, 0, 2, B, 3. That is 0x007302B3, the same word `rencode` gave. The assembler's whole job here is this join.
```

## Step 3: What makes `add` an `add`

`add` and `sub` have the same `op`, `funct3`, and register fields. They differ in exactly one bit of `funct7`: `sub` has `funct7 = 0100000` (32), `add` has `0000000`. Compare the two worked words:

```text
 add t0, t1, t2   0000000 00111 00110 000 00101 0110011   0x007302B3
 sub t0, t1, t2   0100000 00111 00110 000 00101 0110011   0x407302B3
```

The R-type operations you know all use `op = 51`:

```text
 name   funct3   funct7
 add    000      0000000   (0)
 sub    000      0100000   (32)
 and    111      0000000   (0)
 or     110      0000000   (0)
```

So the hardware tells `add` from `and` by `funct3`, and `add` from `sub` by `funct7`. (`op` is the same in all four.) The control unit in a CPU is mostly this table turned into a `case` ([case statements](#/m2-proc-2)).

```code
title: The operation table as a case
lang: sv
hint: Press Check. The starter gives funct3 = 0 and funct7 = 0 for every operation.
hint: `which = 1` is `sub`: funct7 = 7'b0100000. `which = 2` is `and`: funct3 = 3'b111. `which = 3` is `or`: funct3 = 3'b110.
hint: `2'd1: begin funct3 = 3'b000; funct7 = 7'b0100000; end` and the same shape for `2'd2` and `2'd3`.
`rfunct` takes a code `which` (0 add, 1 sub, 2 and, 3 or) and gives the `funct3` and `funct7` bits for it.

~~~starter
module rfunct(input logic [1:0] which,
              output logic [2:0] funct3,
              output logic [6:0] funct7);
  always_comb begin
    funct3 = 3'b000;
    funct7 = 7'b0000000;
  end
endmodule
~~~
~~~check
logic [1:0] which;
logic [2:0] funct3;
logic [6:0] funct7;
rfunct dut(.which(which), .funct3(funct3), .funct7(funct7));
initial begin
  which = 2'd0; #1
  `CHECK("add: funct3", funct3, 3'b000)
  `CHECK("add: funct7", funct7, 7'b0000000)
  which = 2'd1; #1
  `CHECK("sub: funct3", funct3, 3'b000)
  `CHECK("sub: funct7", funct7, 7'b0100000)
  which = 2'd2; #1
  `CHECK("and: funct3", funct3, 3'b111)
  `CHECK("and: funct7", funct7, 7'b0000000)
  which = 2'd3; #1
  `CHECK("or: funct3", funct3, 3'b110)
  `CHECK("or: funct7", funct7, 7'b0000000)
  $finish;
end
~~~
~~~solution
module rfunct(input logic [1:0] which,
              output logic [2:0] funct3,
              output logic [6:0] funct7);
  always_comb begin
    funct3 = 3'b000;
    funct7 = 7'b0000000;
    case (which)
      2'd1: funct7 = 7'b0100000;
      2'd2: funct3 = 3'b111;
      2'd3: funct3 = 3'b110;
      default: ;
    endcase
  end
endmodule
~~~
```

```quiz
Two R-type words have the same `op`, `rs1`, `rs2` and `rd`. One has `funct3 = 000` and `funct7 = 0100000`. The other has `funct3 = 000` and `funct7 = 0000000`. What are they?

- [ ] `sub` and `and`, because `funct3` picks the operation and `funct7` is padding. :: `and` has `funct3 = 111`. With `funct3 = 000` in both words, the difference is only in `funct7`.
- [x] `sub` and `add`: the only difference is bit 30 of the word.
- [ ] `add` and `sub`, but the one with the larger `funct7` is `add`. :: The larger `funct7` (32) is `sub`. `add` has 0.
- [ ] Both are `add`; `funct7` only matters for immediates. :: R-types have no immediate. `funct7` is a real part of the operation code.

> `add` and `sub` share `funct3 = 000`, and `funct7` is 0 for `add` and 32 for `sub`. That single bit (bit 30 of the word) is the only difference. The same bit appears again as the arithmetic-shift marker in [I-type](#/m5-enc-3).
```

## Step 4: Decoding, read from the top

Decoding is assembly in reverse. Write the word in binary, regroup it into the fields, then look up each one. The register numbers become names with the table from [RISC-V registers](#/m5-rv-1) (x28 to x31 are t3 to t6, x5 to x7 are t0 to t2).

Worked example, `0x41FE83B3`:

```text
 0x41FE83B3 = 0100 0001 1111 1110 1000 0011 1011 0011
 funct7 = 0100000   rs2 = 11111   rs1 = 11101   funct3 = 000   rd = 00111   op = 0110011
          (32)          (31)          (29)         (0)            (7)         (51)
 op 51, funct3 0, funct7 32 -> sub    rd = x7 = t2, rs1 = x29 = t4, rs2 = x31 = t6
 -> sub t2, t4, t6
```

The same thing as code on the RISC-V side: shifts and masks cut a field out of a word. Shift the field to the bottom, then keep its low bits with `andi` ([logic and shifts](#/m5-rv-3)).

```code
title: Cut out rs2 with a shift and a mask
lang: riscv
hint: `rs2` is at bits 24:20, so shift right by 20 to bring it to the bottom.
hint: After `srli`, the upper bits still hold funct7. Keep only the low five bits with `andi` and 31 (binary 11111). A mask with more ones lets a funct7 bit leak in.
hint: `srli a0, a0, 20`, then `andi a0, a0, 31`, then `ret`.
The word arrives in `a0`. Write `getrs2`: return the `rs2` field (bits 24:20) in `a0`.

~~~starter
getrs2:
  ret
~~~
~~~check
case: getrs2(sub t2,t4,t6 = 0x41FE83B3) = 31
  li a0, 0x41FE83B3
  call getrs2
expect a0 = 31
case: getrs2(add s2,s3,s4 = 0x01498933) = 20
  li a0, 0x01498933
  call getrs2
expect a0 = 20
case: getrs2(sub t0,t1,t2 = 0x407302B3) = 7
  li a0, 0x407302B3
  call getrs2
expect a0 = 7
case: getrs2(mul s0,s1,s2 = 0x03248433) = 18 (bit 25 is 1)
  li a0, 0x03248433
  call getrs2
expect a0 = 18
~~~
~~~solution
getrs2:
  srli a0, a0, 20
  andi a0, a0, 31
  ret
~~~
```

```quiz
Decode `0x0124E433` as an instruction. Its fields are funct7 = 0000000, rs2 = 10010, rs1 = 01001, funct3 = 110, rd = 01000. Type the assembly using register names, like `add t0, t1, t2`.

= or s0, s1, s2
= or x8, x9, x18
hint: With op 51, funct3 = 110 is `or`. Convert the three register numbers to decimal.
hint: rd = 8 is `s0`, rs1 = 9 is `s1`, and rs2 = 18 is `s2`.

> funct3 = 110 with funct7 = 0 is `or`. rd = 01000 = x8 = s0, rs1 = 01001 = x9 = s1, rs2 = 10010 = x18 = s2. The assembly order is rd, rs1, rs2, even though the bits go the other way round.
```

## Step 5: Put it together

Join the two halves. Given a word, say which of the four operations it is, or that it is not one of them. A word is one of the four when `op` is 51 and the pair (`funct3`, `funct7`) is in the table.

```code
title: Name the R-type operation
lang: sv
hint: Press Check. The starter says every word is `add` and valid.
hint: Check `instr[6:0] == 7'b0110011` first. Then `case ({instr[31:25], instr[14:12]})` on the ten bits (funct7, funct3).
hint: `{7'b0000000, 3'b000}` is add, `{7'b0100000, 3'b000}` is sub, `{7'b0000000, 3'b111}` is and, `{7'b0000000, 3'b110}` is or. Anything else is `valid = 0`.
Write `rdecode`: `which` is 0 add, 1 sub, 2 and, 3 or. `valid` is 1 only when the word is one of those four R-types.

~~~starter
module rdecode(input logic [31:0] instr,
               output logic [1:0] which,
               output logic valid);
  assign which = 2'd0;
  assign valid = 1'b1;
endmodule
~~~
~~~check
logic [31:0] instr;
logic [1:0] which;
logic valid;
rdecode dut(.instr(instr), .which(which), .valid(valid));
initial begin
  instr = 32'h01498933; #1  // add s2, s3, s4
  `CHECK("add: valid", valid, 1'b1)
  `CHECK("add: which", which, 2'd0)
  instr = 32'h407302B3; #1  // sub t0, t1, t2
  `CHECK("sub: valid", valid, 1'b1)
  `CHECK("sub: which", which, 2'd1)
  instr = 32'h007372B3; #1  // and t0, t1, t2
  `CHECK("and: valid", valid, 1'b1)
  `CHECK("and: which", which, 2'd2)
  instr = 32'h0124E433; #1  // or s0, s1, s2
  `CHECK("or: valid", valid, 1'b1)
  `CHECK("or: which", which, 2'd3)
  instr = 32'h03248433; #1  // mul s0, s1, s2 (op 51, funct7 = 1)
  `CHECK("mul: valid", valid, 1'b0)
  instr = 32'hFFA9A383; #1  // lw t2, -6(s3)
  `CHECK("lw: valid", valid, 1'b0)
  instr = 32'h00000073; #1  // ecall: op 1110011, not 0110011
  `CHECK("ecall: valid", valid, 1'b0)
  $finish;
end
~~~
~~~solution
module rdecode(input logic [31:0] instr,
               output logic [1:0] which,
               output logic valid);
  always_comb begin
    which = 2'd0;
    valid = 1'b0;
    if (instr[6:0] == 7'b0110011) begin
      case ({instr[31:25], instr[14:12]})
        {7'b0000000, 3'b000}: begin which = 2'd0; valid = 1'b1; end
        {7'b0100000, 3'b000}: begin which = 2'd1; valid = 1'b1; end
        {7'b0000000, 3'b111}: begin which = 2'd2; valid = 1'b1; end
        {7'b0000000, 3'b110}: begin which = 2'd3; valid = 1'b1; end
        default: valid = 1'b0;
      endcase
    end
  end
endmodule
~~~
```

```quiz
The word `0x03248433` has `op = 0110011` and `funct3 = 000`, like `add`. Its `funct7` is `0000001`. Why does `rdecode` call it invalid?

- [ ] Its `rd` field holds a register number that `add` is not allowed to write. :: Any register can be `rd`. The fields that name the operation are `op`, `funct3` and `funct7`.
- [ ] The word has more bits than an R-type is allowed to have, so it is rejected. :: Every R-type is 32 bits. Length is not the issue.
- [x] `funct7 = 0000001` is another operation, `mul`.
- [ ] Words with `funct3 = 000` are always `sub`. :: `add` also has `funct3 = 000`. Only `funct7` separates `add` from `sub`.

> `op = 51` only says "R-type". Together, `funct3` and `funct7` say which one. `funct7 = 1` with `funct3 = 0` is `mul`, which the course covers in [multiply and divide](#/m5-rv-4). A decoder that looked only at `op` and `funct3` would wrongly run it as `add`.
```

## Recap

- An R-type word is `funct7 | rs2 | rs1 | funct3 | rd | op` (7, 5, 5, 3, 5, 7 bits), and every field is a bit slice of the word.
- The assembler is a concatenation: `{funct7, rs2, rs1, funct3, rd, 7'b0110011}`. The assembly lists `rd` first, but `rd` sits at the low end of the word.
- `op` = 51 names the family. `funct3` and `funct7` pick the operation: `add` and `sub` differ only in `funct7` (0 or 32).
- To decode, write the word in binary, cut it into fields, and look each one up.
