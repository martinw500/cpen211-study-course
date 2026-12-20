# sw: a second immediate format and MemWrite

```video
sVZmqLRkbVk | DDCA Ch7 - Part 3: RISC-V Single-Cycle Processor Datapath: Extending Instructions · Sarah Harris · 15 min
```

By the end of this lesson you can send `sw x6, 8(x9)` through the datapath of [lw through the datapath](#/m7-dp-2): say which wires change, build the store address from the S-type immediate, and set the write enables so memory is written and no register is.

The example is the second instruction of Lecture 19's (Nov 17) program, run right after the `lw`. The lecture didn't give the old memory value, so this lesson uses 7:

```text
 instruction      sw x6, 8(x9)           at PC = 0x00001004
 before           x9 = 0x00002004        x6 = 10
                  data memory: the word at byte address 0x200C holds 7
 after            the word at 0x200C holds 10     PC = 0x00001008
                  every register unchanged
```

## Step 1: A store reads two registers

`lw` read one register (rs1, the base address) and left the second read port unused. `sw` needs both. rs1 gives the address base, as before. rs2 holds the data to store, and it goes to a new wire, `WriteData`, which runs to the data input of the data memory.

```figure
circuit
sw reads two registers: x9 for the address, x6 for the data
rf = [register / file] "Instr[19:15] = 9"@A1 "Instr[24:20] = 6"@A2
label rf.RD1 "0x2004"
label rf.RD2 "10"
out rf.RD1@ALU_SrcA rf.RD2@WriteData
```

A2 and RD2 are the register file's second read port: `bsel` and `qb` in this course's `regbank` from [Register files](#/m4-mem-3). Reading x6 is harmless for any word: like `lw`'s unused read, it just changes no state.

The control signals change too. `lw` needed RegWrite = 1, MemWrite = 0 and ALUControl = 000. A store still adds a base and an offset, so ALUControl stays 000. But it writes memory, not a register: MemWrite = 1 and RegWrite = 0.

```code
title: The two registers a store reads
lang: sv
hint: Press Check. The starter takes A2 from bits 11:7, so `sw x6, 8(x9)` reads register 8 instead of 6.
hint: rs2 sits in bits 24:20 in the same place for every format that has one.
hint: `assign A2 = Instr[24:20];`
Write `stregs`: `A1` is rs1, `A2` is rs2 and `WriteData` is the value `RD2` that the register file returns for rs2.

~~~starter
module stregs(input  logic [31:0] Instr, RD2,
              output logic [4:0]  A1, A2,
              output logic [31:0] WriteData);
  assign A1 = Instr[19:15];
  assign A2 = Instr[11:7];
  assign WriteData = RD2;
endmodule
~~~
~~~check
logic [31:0] Instr, RD2, WriteData; logic [4:0] A1, A2;
stregs dut(.Instr(Instr), .RD2(RD2), .A1(A1), .A2(A2), .WriteData(WriteData));
initial begin
  Instr = 32'h0064A423; RD2 = 32'd10; #1
  `CHECK("0064A423 sw x6,8(x9): A1 = 9", A1, 5'd9)
  `CHECK("0064A423 sw x6,8(x9): A2 = 6 (not 8, the offset bits)", A2, 5'd6)
  `CHECK("0064A423 sw x6,8(x9): WriteData = x6 = 10", WriteData, 32'd10)
  Instr = 32'h0471AA23; RD2 = 32'd7; #1
  `CHECK("0471AA23 sw x7,84(x3): A1 = 3", A1, 5'd3)
  `CHECK("0471AA23 sw x7,84(x3): A2 = 7", A2, 5'd7)
  `CHECK("0471AA23 sw x7,84(x3): WriteData", WriteData, 32'd7)
  Instr = 32'hFE512623; RD2 = 32'hDEADBEEF; #1
  `CHECK("FE512623 sw x5,-20(x2): A1 = 2", A1, 5'd2)
  `CHECK("FE512623 sw x5,-20(x2): A2 = 5", A2, 5'd5)
  `CHECK("FE512623 sw x5,-20(x2): WriteData", WriteData, 32'hDEADBEEF)
  $finish;
end
~~~
~~~solution
module stregs(input  logic [31:0] Instr, RD2,
              output logic [4:0]  A1, A2,
              output logic [31:0] WriteData);
  assign A1 = Instr[19:15];
  assign A2 = Instr[24:20];
  assign WriteData = RD2;
endmodule
~~~
```

```quiz
Compared with `lw x6, -4(x9)`, which of the three control signals RegWrite, MemWrite and ALUControl must change for `sw x6, 8(x9)`?

- [x] RegWrite goes from 1 to 0 and MemWrite from 0 to 1. ALUControl stays 000.
- [ ] ALUControl only: a store needs a different ALU operation because it writes. :: The ALU still adds the base register and the offset. It has no idea whether the address is for a read or a write.
- [ ] MemWrite only: RegWrite can stay 1, because the data memory still receives a register's value. :: RegWrite = 1 would also write a register at the edge, which a store must not do (Step 4).
- [ ] All three, because a store is the opposite of a load in every way. :: The address is computed exactly as in a load, with an add, so ALUControl stays 000.

> A load and a store compute the same address with the same add. What differs is where the data goes. `lw` writes the register file (RegWrite = 1) and leaves memory alone (MemWrite = 0). `sw` writes memory (MemWrite = 1) and leaves the registers alone (RegWrite = 0).
```

## Step 2: The immediate moves

`lw` is I-type: its 12-bit offset sits in one block, bits 31:20. `sw` has the same 12-bit offset, but bits 24:20 are now rs2. A store has no destination register, so the fields named `rd` in `lw` are free. The low five offset bits move into 11:7, where `rd` would be, so rs1, rs2 and rd stay at fixed places in every format ([Reading machine code](#/m5-enc-5)). The two layouts are in [I-type and S-type](#/m5-enc-3):

```text
 lw x6, -4(x9)    I-type
   bits   31:20        19:15  14:12  11:7  6:0
   field  imm[11:0]    rs1    f3     rd    op

 sw x6, 8(x9)     S-type
   bits   31:25        24:20  19:15  14:12  11:7       6:0
   field  imm[11:5]    rs2    rs1    f3     imm[4:0]   op
```

Read the offset out of `Instr = 0x0064A423`, bit by bit:

```text
 Instr = 0000000    00110  01001  010    01000     0100011
 bits    31:25      24:20  19:15  14:12  11:7      6:0
 field   imm[11:5]  rs2    rs1    f3     imm[4:0]  op = 35 (store)
 imm    = imm[11:5] then imm[4:0] = 0000000 01000 = 8
```

The same word read as an I-type would give `Instr[31:20]` = 0x006 = 6. That's wrong: 6 is rs2's register number glued to the upper bits. So the same 32 bits give a different number depending on the format, and something must say which. [I-type and S-type](#/m5-enc-3) showed this with the word 0xFE79AD23: read as I-type it gave −25 instead of the true −6.

```quiz
In `sw x6, 8(x9)` = 0x0064A423, which bits hold the low five bits of the offset 8 (that is 01000)?

~~~text
 bits    31:25     24:20   19:15   14:12   11:7      6:0
 Instr   0000000   00110   01001   010     01000     0100011
~~~

- [ ] Bits 24:20, where `lw` keeps them, which here read 00110. :: In a store those bits are rs2 (x6 = 00110). That is exactly why the low offset bits had to move.
- [ ] Bits 19:15, the block next to the opcode side of the word, which read 01001. :: Those bits are rs1 (x9 = 01001), the base register, in every format.
- [x] Bits 11:7, in the place where `rd` sits in a `lw`, which read 01000.
- [ ] Bits 14:12, because that is the only block left over, which reads 010. :: Those are funct3 = 010 (a word). They sit in the same place in lw and sw.

> In an S-type word, imm[4:0] sits in bits 11:7. They read 01000 = 8, and imm[11:5] (bits 31:25) is 0000000, so the offset is 8. A store has no `rd`, so the five bits that `rd` would use are free to hold part of the number.
```

Now build the new address in one small slice: the store's address is rs1's value plus the S-type offset, written inline with its two pieces.

```code
title: The store address
lang: sv
hint: Press Check. The starter adds the I-type offset, so `sw x6, 8(x9)` goes to 0x200A, not 0x200C.
hint: Use the S-type bits for the offset: `{{20{Instr[31]}}, Instr[31:25], Instr[11:7]}`.
hint: `assign Addr = RD1 + {{20{Instr[31]}}, Instr[31:25], Instr[11:7]};`
Write `swaddr`: `Addr` is the byte address a store writes, `RD1` plus the sign-extended S-type offset of `Instr`.

~~~starter
module swaddr(input  logic [31:0] Instr, RD1,
              output logic [31:0] Addr);
  assign Addr = RD1 + {{20{Instr[31]}}, Instr[31:20]};
endmodule
~~~
~~~check
logic [31:0] Instr, RD1, Addr;
swaddr dut(.Instr(Instr), .RD1(RD1), .Addr(Addr));
initial begin
  Instr = 32'h0064A423; RD1 = 32'h00002004; #1
  `CHECK("0064A423 sw x6,8(x9), x9=0x2004: address", Addr, 32'h0000200C)
  Instr = 32'hFE64AC23; RD1 = 32'h00002004; #1
  `CHECK("FE64AC23 sw x6,-8(x9), x9=0x2004: address", Addr, 32'h00001FFC)
  Instr = 32'hFE512623; RD1 = 32'h00003000; #1
  `CHECK("FE512623 sw x5,-20(x2), x2=0x3000: address", Addr, 32'h00002FEC)
  Instr = 32'h7E90AFA3; RD1 = 32'h00000000; #1
  `CHECK("7E90AFA3 sw x9,2047(x1), x1=0: address", Addr, 32'h000007FF)
  $finish;
end
~~~
~~~solution
module swaddr(input  logic [31:0] Instr, RD1,
              output logic [31:0] Addr);
  assign Addr = RD1 + {{20{Instr[31]}}, Instr[31:25], Instr[11:7]};
endmodule
~~~
```

## Step 3: ImmSrc: a control signal for the extend unit

The datapath now has two immediate wirings, one for loads and one for stores. A mux picks between them. Its select is a new control signal, **ImmSrc** ("immediate source"). In the slides' first version it is one bit: `ImmSrc = 0` is the I-type (loads), `ImmSrc = 1` is the S-type (stores).

```text
 ImmSrc   ImmExt                                           used by
   0      {{20{Instr[31]}}, Instr[31:20]}                  lw
   1      {{20{Instr[31]}}, Instr[31:25], Instr[11:7]}     sw
```

This mux is the `extend` unit you built in [I-type and S-type](#/m5-enc-3). Why can't `extend` look at the word and decide for itself? It is given only bits 31:7 and has no `op`. The bits themselves don't say which format they are in: 0x0064A423 read both ways is a perfectly good number. Only the opcode says it. So some circuit that reads the opcode must set `ImmSrc`. That circuit is the control unit, built in Unit 2. For now the check drives it by hand.

```quiz
The extend unit gets `Instr[31:7]` and `ImmSrc`. Someone suggests removing `ImmSrc` and letting the extend unit look at its own input bits to find out whether the word is a load or a store. Why can't it?

- [ ] The extend unit is too slow to look at its own input bits and still finish before the ALU needs the result. :: Speed isn't the problem. The bits could be inspected in a gate or two, but they don't contain the answer.
- [x] The bits form a valid number in both formats. Only the opcode, which the unit never sees, tells them apart.
- [ ] The two formats put their sign bit in different places, so the unit would not know where to copy the sign from. :: The sign bit is Instr[31] in every format. That is exactly why sign extension is easy.
- [ ] Loads and stores use different registers, so the extend unit would have to read the register file first. :: The immediate has nothing to do with which registers are read.

> The same 25 bits mean one number for a load and another for a store. Nothing in them says which. The opcode does, and it is not part of the extend unit's input. So the control unit reads the opcode and drives ImmSrc.
```

Here is `extend` from [Branches, jumps and lui](#/m5-enc-4), given as finished code. Its select `immsrc` is already two bits wide (`00` I, `01` S, and `10`, `11` for formats still to come), so the slides' one-bit ImmSrc is its low bit for now: connect `{1'b0, ImmSrc}`.

```code
title: ImmSrc steers the extend unit
lang: sv
hint: Press Check. The starter never uses `extend`, so ImmExt is 0 and every address is just RD1.
hint: Make an instance of `extend`: its `instr` input takes `Instr[31:7]`, its `immsrc` takes `{1'b0, ImmSrc}`, and its `immext` output drives `ImmExt`.
hint: `extend ext(.instr(Instr[31:7]), .immsrc({1'b0, ImmSrc}), .immext(ImmExt));`
Finish `ldstimm`: replace the `assign ImmExt` line with an instance of the given `extend`, steered by the control input `ImmSrc` (0 for a load, 1 for a store). `Addr` is already `RD1 + ImmExt`.

~~~starter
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

module ldstimm(input  logic [31:0] Instr, RD1,
               input  logic        ImmSrc,
               output logic [31:0] ImmExt, Addr);
  assign ImmExt = 32'd0;
  assign Addr = RD1 + ImmExt;
endmodule
~~~
~~~check
logic [31:0] Instr, RD1, ImmExt, Addr; logic ImmSrc;
ldstimm dut(.Instr(Instr), .RD1(RD1), .ImmSrc(ImmSrc), .ImmExt(ImmExt), .Addr(Addr));
initial begin
  Instr = 32'hFFC4A303; RD1 = 32'h00002004; ImmSrc = 0; #1
  `CHECK("FFC4A303 lw x6,-4(x9), ImmSrc=0: ImmExt = -4", ImmExt, 32'hFFFFFFFC)
  `CHECK("FFC4A303 lw x6,-4(x9), ImmSrc=0: Addr", Addr, 32'h00002000)
  Instr = 32'h0064A423; ImmSrc = 1; #1
  `CHECK("0064A423 sw x6,8(x9), ImmSrc=1: ImmExt = 8", ImmExt, 32'd8)
  `CHECK("0064A423 sw x6,8(x9), ImmSrc=1: Addr", Addr, 32'h0000200C)
  Instr = 32'hFE64AC23; ImmSrc = 1; #1
  `CHECK("FE64AC23 sw x6,-8(x9), ImmSrc=1: Addr", Addr, 32'h00001FFC)
  Instr = 32'h0064A423; ImmSrc = 0; #1
  `CHECK("sw word with the wrong ImmSrc = 0: ImmExt = 6 (rs2 glued on)", ImmExt, 32'd6)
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

module ldstimm(input  logic [31:0] Instr, RD1,
               input  logic        ImmSrc,
               output logic [31:0] ImmExt, Addr);
  extend ext(.instr(Instr[31:7]), .immsrc({1'b0, ImmSrc}), .immext(ImmExt));
  assign Addr = RD1 + ImmExt;
endmodule
~~~
```

## Step 4: MemWrite and RegWrite

Two **write enables** decide what the edge changes. **RegWrite** is the register file's WE3. **MemWrite** is the data memory's WE: when it is 1, the memory stores `WriteData` at address `Addr` at the rising edge, and when it is 0 the memory is only read.

A store needs RegWrite = 0, and the reason is in its own word. Bits 11:7 are where `rd` sits in other formats, and the register file's write address (A3) is wired to bits 11:7 once, for every instruction ([lw through the datapath](#/m7-dp-2)). In a store those bits are part of the number. Leave RegWrite at 1, and the register file would treat the offset's low bits as a register number and overwrite that register with whatever sits on its data input. SimpleCPU solved this the same way: [LOAD, STORE and the output register](#/m5-cpu-3) gave STORE `wA = 0`.

```quiz
`sw x6, 8(x9)` is run by a processor whose RegWrite is stuck at 1. Which register is overwritten with garbage? Type the register number.

= 8
= x8
hint: The register file's write address A3 is always Instr[11:7].
hint: In this store, bits 11:7 read 01000.

> A3 is wired to Instr[11:7] = 01000 = 8, the low bits of the offset. With RegWrite = 1, the register file writes x8 at the edge. A store must have RegWrite = 0, so the register file ignores the address on A3.
```

Here is a first piece of the control unit: a two-row preview. From the opcode (3 for `lw`, 35 for `sw`) it gives the two write enables. For any other opcode it writes nothing, which is the safe default.

```code
title: Write enables for lw and sw
lang: sv
hint: Press Check. The starter never writes anything.
hint: Set both outputs to 0 first, then `case (op)`: lw (3) sets RegWrite, sw (35) sets MemWrite.
hint: `7'd3: RegWrite = 1;` and `7'd35: MemWrite = 1;`
Write `wenables`: for `op` = 3 (`lw`), RegWrite = 1 and MemWrite = 0. For `op` = 35 (`sw`), RegWrite = 0 and MemWrite = 1. For anything else, both are 0.

~~~starter
module wenables(input  logic [6:0] op,
                output logic       RegWrite, MemWrite);
  assign RegWrite = 1'b0;
  assign MemWrite = 1'b0;
endmodule
~~~
~~~check
logic [6:0] op; logic RegWrite, MemWrite;
wenables dut(.op(op), .RegWrite(RegWrite), .MemWrite(MemWrite));
initial begin
  op = 7'd3; #1
  `CHECK("op=3 (lw): RegWrite", RegWrite, 1'b1)
  `CHECK("op=3 (lw): MemWrite", MemWrite, 1'b0)
  op = 7'd35; #1
  `CHECK("op=35 (sw): RegWrite", RegWrite, 1'b0)
  `CHECK("op=35 (sw): MemWrite", MemWrite, 1'b1)
  op = 7'd99; #1
  `CHECK("op=99 (beq, not added yet): RegWrite", RegWrite, 1'b0)
  `CHECK("op=99 (beq, not added yet): MemWrite", MemWrite, 1'b0)
  op = 7'd0; #1
  `CHECK("op=0 (no instruction): RegWrite", RegWrite, 1'b0)
  `CHECK("op=0 (no instruction): MemWrite", MemWrite, 1'b0)
  op = 7'd127; #1
  `CHECK("op=127: MemWrite", MemWrite, 1'b0)
  $finish;
end
~~~
~~~solution
module wenables(input  logic [6:0] op,
                output logic       RegWrite, MemWrite);
  always_comb begin
    RegWrite = 0; MemWrite = 0;
    case (op)
      7'd3:    RegWrite = 1;   // lw
      7'd35:   MemWrite = 1;   // sw
      default: ;               // anything else writes nothing
    endcase
  end
endmodule
~~~
```

## Step 5: Put it together: the whole store

Here is the whole cycle of `sw x6, 8(x9)` in time order, to compare with the table for `lw` in [lw through the datapath](#/m7-dp-2):

```text
 time in the cycle   wire           value        from
 rising edge 1       PC             0x00001004   the PC register loads (the lw's edge)
 + IMem delay        Instr          0x0064A423   instruction memory[PC]
 + RF read delay     RD1 (SrcA)     0x00002004   x9, picked by Instr[19:15] = 9
   (at the same time) RD2           10           x6, picked by Instr[24:20] = 6, it is WriteData
   (at the same time) ImmExt (SrcB) 0x00000008   S-type extend, ImmSrc = 1
   (at the same time) PCPlus4       0x00001008   PC + 4, waiting at the PC's D input
 + ALU delay         ALUResult      0x0000200C   0x2004 + 8, ALUControl = 000
                     address, data  0x200C, 10   waiting at the data memory (row 0x803), MemWrite = 1
                                                 the register file has RegWrite = 0
 ... every wire holds steady until the clock rises ...
 rising edge 2       word 0x200C <- 10 and PC <- 0x00001008, at the same instant
```

And the datapath with every wire at its value, just before edge 2:

```figure
circuit
The whole sw datapath for sw x6, 8(x9). Press Next to follow the values.
pc = [PC] p4
p4 = [+ 4] pc
im = [instr / memory] pc@A
rf = [register / file] im@A1 im@A2
ex = [extend] im
alu = [ALU / add] rf.RD1@A ex@B
dm = [data / memory] alu@A rf.RD2@WD
label pc "0x1004"
label p4 "0x1008"
label im "Instr"
label rf.RD1 "0x2004"
label rf.RD2 "10"
label ex "8"
label alu "0x200C"
step pc im | <b>Fetch.</b> PC = 0x1004, and Instr = 0x0064A423.
step im rf rf.RD1 rf.RD2 ex | <b>Read two registers.</b> A1 = 9 gives x9 = 0x2004. A2 = 6 gives x6 = 10. ImmSrc = 1, so ImmExt = 8.
step alu | <b>Add.</b> ALUControl = 000: 0x2004 + 8 = 0x200C.
step alu rf.RD2 dm | <b>Store.</b> MemWrite = 1, so at edge 2 the word at 0x200C becomes 10. RegWrite = 0: no register changes.
step p4 pc | <b>Meanwhile,</b> PC + 4 = 0x1008 waits at the PC. At edge 2 the PC becomes 0x1008.
```

Until edge 2 the memory still holds 7. A store, like every instruction here, changes state only at the edge that ends its cycle. The control signals of `sw`: **ImmSrc = 1**, **RegWrite = 0**, **MemWrite = 1**, **ALUControl = 000**.

Your last module puts the whole lesson in one slice. It works out this lesson's three control signals from the opcode, steers `extend` with ImmSrc, and makes the address and the data for memory. The register file and the memories stay outside, and the check plays them by giving `RD1` and `RD2`.

```code
title: One slice for lw and sw
lang: sv
hint: Press Check. The starter drives every output with 0.
hint: Set RegWrite, MemWrite and ImmSrc to 0 first, then `case (Instr[6:0])`: lw (3) sets RegWrite; sw (35) sets MemWrite and ImmSrc. Then the `extend` instance from the last block, `Addr = RD1 + ImmExt` and `WriteData = RD2`.
hint: `7'd35: begin MemWrite = 1; ImmSrc = 1; end` and `extend ext(.instr(Instr[31:7]), .immsrc({1'b0, ImmSrc}), .immext(ImmExt));`
Write `ldstslice`. From the opcode: a `lw` (3) has RegWrite = 1, MemWrite = 0, ImmSrc = 0; a `sw` (35) has RegWrite = 0, MemWrite = 1, ImmSrc = 1; any other word writes nothing. `ImmExt` comes from the given `extend`, `Addr` is `RD1 + ImmExt`, and `WriteData` is `RD2`.

~~~starter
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

module ldstslice(input  logic [31:0] Instr, RD1, RD2,
                 output logic        RegWrite, MemWrite, ImmSrc,
                 output logic [31:0] ImmExt, Addr, WriteData);
  assign RegWrite = 1'b0;
  assign MemWrite = 1'b0;
  assign ImmSrc = 1'b0;
  assign ImmExt = 32'd0;
  assign Addr = 32'd0;
  assign WriteData = 32'd0;
endmodule
~~~
~~~check
logic [31:0] Instr, RD1, RD2, ImmExt, Addr, WriteData; logic RegWrite, MemWrite, ImmSrc;
ldstslice dut(.Instr(Instr), .RD1(RD1), .RD2(RD2), .RegWrite(RegWrite), .MemWrite(MemWrite),
              .ImmSrc(ImmSrc), .ImmExt(ImmExt), .Addr(Addr), .WriteData(WriteData));
initial begin
  Instr = 32'hFFC4A303; RD1 = 32'h00002004; RD2 = 32'd99; #1
  `CHECK("FFC4A303 lw x6,-4(x9): RegWrite", RegWrite, 1'b1)
  `CHECK("FFC4A303 lw x6,-4(x9): MemWrite", MemWrite, 1'b0)
  `CHECK("FFC4A303 lw x6,-4(x9): ImmSrc = 0", ImmSrc, 1'b0)
  `CHECK("FFC4A303 lw x6,-4(x9): Addr", Addr, 32'h00002000)
  Instr = 32'h0064A423; RD1 = 32'h00002004; RD2 = 32'd10; #1
  `CHECK("0064A423 sw x6,8(x9): RegWrite", RegWrite, 1'b0)
  `CHECK("0064A423 sw x6,8(x9): MemWrite", MemWrite, 1'b1)
  `CHECK("0064A423 sw x6,8(x9): ImmSrc = 1", ImmSrc, 1'b1)
  `CHECK("0064A423 sw x6,8(x9): ImmExt = 8", ImmExt, 32'd8)
  `CHECK("0064A423 sw x6,8(x9): Addr", Addr, 32'h0000200C)
  `CHECK("0064A423 sw x6,8(x9): WriteData = x6 = 10", WriteData, 32'd10)
  Instr = 32'h0471AA23; RD1 = 32'd12; RD2 = 32'd7; #1
  `CHECK("0471AA23 sw x7,84(x3), x3=12: Addr = 96", Addr, 32'd96)
  Instr = 32'hFE64AC23; RD1 = 32'h00002004; RD2 = 32'd10; #1
  `CHECK("FE64AC23 sw x6,-8(x9): Addr", Addr, 32'h00001FFC)
  Instr = 32'h0142A903; RD1 = 32'h10000FF0; RD2 = 32'd0; #1
  `CHECK("0142A903 lw x18,20(x5): Addr", Addr, 32'h10001004)
  Instr = 32'hFE420AE3; RD1 = 32'd14; RD2 = 32'd14; #1
  `CHECK("FE420AE3 beq (not added yet): RegWrite", RegWrite, 1'b0)
  `CHECK("FE420AE3 beq (not added yet): MemWrite", MemWrite, 1'b0)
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

module ldstslice(input  logic [31:0] Instr, RD1, RD2,
                 output logic        RegWrite, MemWrite, ImmSrc,
                 output logic [31:0] ImmExt, Addr, WriteData);
  always_comb begin
    RegWrite = 0; MemWrite = 0; ImmSrc = 0;            // anything else writes nothing
    case (Instr[6:0])
      7'd3:    RegWrite = 1;                           // lw: I-type offset
      7'd35:   begin MemWrite = 1; ImmSrc = 1; end     // sw: S-type offset
      default: ;
    endcase
  end
  extend ext(.instr(Instr[31:7]), .immsrc({1'b0, ImmSrc}), .immext(ImmExt));
  assign Addr = RD1 + ImmExt;
  assign WriteData = RD2;
endmodule
~~~
```

The next lesson, [R-type: two new muxes](#/m7-dp-4), adds instructions that read two registers and use no immediate at all.

## Recap

- A store reads two registers: rs1 (`Instr[19:15]`) for the address and rs2 (`Instr[24:20]`) for the data, which goes to `WriteData`.
- An S-type word keeps the offset in two pieces, imm[11:5] in bits 31:25 and imm[4:0] in bits 11:7, so rs1, rs2 and rd stay at fixed places.
- ImmSrc is a control signal that chooses the immediate format. The extend unit can't tell the format from the bits, so the control unit sets ImmSrc from the opcode.
- `sw` needs RegWrite = 0 (bits 11:7 are part of the offset, not a register number) and MemWrite = 1. `lw` is the opposite. The address add, ALUControl = 000, is the same.
- Memory is written at the rising edge that ends the cycle, together with the PC.
