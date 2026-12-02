# lw through the datapath

```video
AoBkibslRBM | DDCA Ch7 - Part 2: RISC-V Single-Cycle Processor Datapath: lw · Sarah Harris · 7 min
```

By the end of this lesson you can follow `lw x6, -4(x9)` through a single-cycle processor wire by wire, give the real value on every wire, and say what changes at the clock edge that ends it.

A **datapath** is the part of a processor that carries the 32-bit values: the PC, the two memories, the register file, the ALU and the wires between them. A **single-cycle** processor runs each instruction in exactly one clock period. The rising edge at the start gives a new PC. Everything after that is combinational logic settling. The rising edge at the end stores the result. This lesson builds only the parts that `lw` needs. The next lessons add the other instructions.

The example is the one traced in Lecture 19 (Nov 17). The lecture didn't give x6's old value, so this lesson uses 3:

```text
 instruction      lw x6, -4(x9)          at PC = 0x00001000
 before           x9 = 0x00002004        x6 = 3
                  data memory: the word at byte address 0x2000 holds 10
 after            x6 = 10                PC = 0x00001004
```

## Step 1: Fetch: the PC picks a word

The PC is a 32-bit register: 32 flip-flops ([The program counter](#/m5-cpu-5)). Since the last rising edge, their outputs have held 0x00001000. Those 32 wires run straight into the address input of the **instruction memory**. Here it is read-only, and reading it needs no clock. It works like the ROM in `fetcher` from [The stored program](#/m5-enc-6): a short delay after the address arrives, the word stored there appears on the output. The slides call that 32-bit bus `Instr`.

```text
               +----------------------+
 PC ---------->| A  instruction    RD |------> Instr = 0xFFC4A303
 0x00001000    |    memory            |
               +----------------------+
```

Next the word is split into fields, as in [I-type and S-type](#/m5-enc-3). `lw` is I-type:

```text
 Instr = 0xFFC4A303
       = 111111111100  01001  010     00110  0000011
 bits    31:20         19:15  14:12   11:7   6:0
 field   imm           rs1    funct3  rd     op
 value   0xFFC = -4    9      010     6      3 (a load)
```

Splitting the word costs no gates. Each field is just a bundle of the 32 wires leaving the memory, routed somewhere else. The 5 rs1 wires run to the register file's read address. The 12 imm wires run to the extend unit. The 5 rd wires run to the register file's write address.

The only real logic is working out *what* the word is. As in [Reading machine code](#/m5-enc-5), that starts at the opcode. In the lecture's words, the lowest seven bits say "it's a load", and then funct3 says "it's word size". All loads (`lb`, `lh`, `lw`) share op = 3. funct3 = 010 means a whole word.

```quiz
The PC now holds another address, and the instruction memory puts out 0x0142A903, another `lw`. Which register will it write? Type the register number in decimal.

= 18
= x18
hint: The destination rd is bits 11:7. Write the last three hex digits, 903, in binary.
hint: 0x903 = 1001 0000 0011. Bits 11:8 are the hex digit 9 = 1001, and bit 7 is the top bit of the next digit 0.

> Bits 11:8 are 1001 and bit 7 is 0, so rd = 10010 = 18. The same method gives rs1 (bits 19:15) = 00101 = 5 and imm = 0x014 = 20. The word is `lw x18, 20(x5)`. A common slip is to read the hex digit 9 as the register number. The fields don't line up with hex digits, so always go through binary.
```

The control unit (Unit 2) does this kind of recognising for every instruction. Here is a first small piece of it.

```code
title: Is this word a lw?
lang: sv
hint: Press Check. The starter looks only at the opcode, so `lb x6, -4(x9)` (op 3, funct3 000) is taken for a `lw`.
hint: A `lw` needs op = 0000011 *and* funct3 = 010. op is `Instr[6:0]`, and funct3 is `Instr[14:12]`.
hint: `assign islw = (Instr[6:0] == 7'b0000011) & (Instr[14:12] == 3'b010);`
Write `lwcheck`: `islw` is 1 when `Instr` is a `lw`, and 0 for anything else, including the other loads.

~~~starter
module lwcheck(input logic [31:0] Instr, output logic islw);
  assign islw = (Instr[6:0] == 7'b0000011);
endmodule
~~~
~~~check
logic [31:0] Instr;
logic islw;
lwcheck dut(.Instr(Instr), .islw(islw));
initial begin
  Instr = 32'hFFC4A303; #1 `CHECK("FFC4A303 lw x6,-4(x9)", islw, 1'b1)
  Instr = 32'h0142A903; #1 `CHECK("0142A903 lw x18,20(x5)", islw, 1'b1)
  Instr = 32'hFFC48303; #1 `CHECK("FFC48303 lb x6,-4(x9) (op 3, funct3 000)", islw, 1'b0)
  Instr = 32'hFFC4A313; #1 `CHECK("FFC4A313 slti x6,x9,-4 (funct3 010, op 19)", islw, 1'b0)
  Instr = 32'h0064A423; #1 `CHECK("0064A423 sw x6,8(x9)", islw, 1'b0)
  Instr = 32'h0062E233; #1 `CHECK("0062E233 or x4,x5,x6", islw, 1'b0)
  $finish;
end
~~~
~~~solution
module lwcheck(input logic [31:0] Instr, output logic islw);
  assign islw = (Instr[6:0] == 7'b0000011) & (Instr[14:12] == 3'b010);
endmodule
~~~
```

## Step 2: Read rs1 from the register file

The register file is the `regbank` from [Register files](#/m4-mem-3), set to 32 registers of 32 bits: `regbank #(.AW(5), .DW(32))`. The slides use other names for its ports. In this course's module they are: A1 = `asel`, RD1 = `qa`, A2 = `bsel`, RD2 = `qb`, A3 = `wsel`, WD3 = `din`, WE3 = `wen`.

The five wires `Instr[19:15]` carry 01001 into `asel`. Inside, `asel` drives a read mux that picks one of the 32 registers. Register 9's flip-flops hold 0x00002004, so `qa` (RD1) shows 0x00002004 a short delay later. No clock edge is involved: a read is combinational, just wires and a mux.

```text
 Instr[19:15] = 01001 ----> asel (A1) +---------------+
                                      | register file |
                                      | x9=0x00002004 |---> qa (RD1) = 0x00002004
                                      +---------------+
```

`lw` doesn't use the second read port (A2, RD2). Whatever it reads goes nowhere, and reading never changes a register, so that does no harm.

rs1 is wired to A1 once, for good. In the lecture's words: "rd is always in that position and Rs1 is always in that position. So it gives us some certainty that once we wire this up, that's always going to be the right location for those bits."

In the code below, the write port comes in from outside for now. The check uses it to put values into registers, the way earlier instructions would have. Step 5 connects it properly.

```code
title: Read the base register
lang: sv
hint: Press Check. With x9 = 0x2004 and x6 = 3, `lw x6,-4(x9)` reads 3, so the starter is reading the rd field.
hint: The base register is rs1, in bits 19:15. Connect those bits to `asel`.
hint: `.asel(Instr[19:15])`
`lwread` holds the register file. Connect its read port A so that `RD1` is the value of the instruction's base register rs1. The `regbank` from Register files is given, and you don't change it.

~~~starter
module regbank #(parameter AW = 3, DW = 8)
                (input logic clk, wen, input logic [AW-1:0] wsel, asel, bsel,
                 input logic [DW-1:0] din, output logic [DW-1:0] qa, qb);
  logic [DW-1:0] r [(1 << AW) - 1:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = (asel == 0) ? '0 : r[asel];
  assign qb = (bsel == 0) ? '0 : r[bsel];
endmodule

module lwread(input  logic        clk, WE3,
              input  logic [4:0]  A3,
              input  logic [31:0] WD3, Instr,
              output logic [31:0] RD1);
  logic [31:0] unused;
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(WE3), .wsel(A3), .din(WD3),
                                .asel(Instr[11:7]), .bsel(5'd0),
                                .qa(RD1), .qb(unused));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic WE3; logic [4:0] A3; logic [31:0] WD3, Instr, RD1;
lwread dut(.clk(clk), .WE3(WE3), .A3(A3), .WD3(WD3), .Instr(Instr), .RD1(RD1));
initial begin
  Instr = 32'h0;
  WE3 = 1; A3 = 5'd9; WD3 = 32'h00002004;
  @(posedge clk); #1 A3 = 5'd6; WD3 = 32'd3;
  @(posedge clk); #1 A3 = 5'd2; WD3 = 32'h10000000;
  @(posedge clk); #1 WE3 = 0;
  Instr = 32'hFFC4A303; #1 `CHECK("FFC4A303 lw x6,-4(x9): RD1 = x9 = 0x2004", RD1, 32'h00002004)
  Instr = 32'h01012283; #1 `CHECK("01012283 lw x5,16(x2): RD1 = x2 = 0x10000000", RD1, 32'h10000000)
  Instr = 32'h00432303; #1 `CHECK("00432303 lw x6,4(x6): RD1 = x6 = 3", RD1, 32'd3)
  Instr = 32'h00802383; #1 `CHECK("00802383 lw x7,8(x0): RD1 = x0 = 0", RD1, 32'd0)
  $finish;
end
~~~
~~~solution
module regbank #(parameter AW = 3, DW = 8)
                (input logic clk, wen, input logic [AW-1:0] wsel, asel, bsel,
                 input logic [DW-1:0] din, output logic [DW-1:0] qa, qb);
  logic [DW-1:0] r [(1 << AW) - 1:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = (asel == 0) ? '0 : r[asel];
  assign qb = (bsel == 0) ? '0 : r[bsel];
endmodule

module lwread(input  logic        clk, WE3,
              input  logic [4:0]  A3,
              input  logic [31:0] WD3, Instr,
              output logic [31:0] RD1);
  logic [31:0] unused;
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(WE3), .wsel(A3), .din(WD3),
                                .asel(Instr[19:15]), .bsel(5'd0),
                                .qa(RD1), .qb(unused));
endmodule
~~~
```

```quiz
The register file starts reading the register named by bits 19:15 as soon as the word leaves the instruction memory, before any logic has decided whether the word is a `lw`. Why is that safe?

- [ ] The control unit holds the register file's read port off until it has checked the opcode. :: A read port has no enable. It always shows the register its address names.
- [ ] Bits 19:15 hold zero in every format that has no rs1, so those formats read x0. :: Formats without rs1 put other bits there. `jal`, for example, keeps immediate bits in 19:15.
- [x] Every format with an rs1 keeps it in bits 19:15, and an unused read changes nothing.
- [ ] Each format has its own wires to A1, and a mux picks the right ones once the opcode is known. :: There is no such mux. A fixed position means one set of wires is enough for every format.

> RISC-V keeps rs1 (and rs2 and rd) in the same bits in every format that has them. So `Instr[19:15]` can be wired to A1 once, with no mux and no waiting for the opcode. If the word turns out to have no rs1 (a `jal`), the register file still reads some register, and that value simply goes unused. Reading is harmless. Only writing needs a control signal.
```

## Step 3: Extend the immediate

At the same time as the register read, the 12 wires `Instr[31:20]` = 1111 1111 1100 go to the **extend unit**. That is the `extend` you wrote in [I-type and S-type](#/m5-enc-3) and finished in [Branches, jumps and lui](#/m5-enc-4). A load uses its I-type row: `{{20{Instr[31]}}, Instr[31:20]}`. Bit 31 is 1, so twenty copies of 1 go on top.

```text
 Instr[31:20] = 1111 1111 1100 (0xFFC)
                     |
               +-----------+
               |  extend   |   (I-type row)
               +-----------+
                     |
 ImmExt = 1111 1111 1111 1111 1111   1111 1111 1100   = 0xFFFFFFFC = -4
          20 copies of Instr[31]     Instr[31:20]
```

Why copy the sign bit? A student asked this in Lecture 19. The answer: the 12-bit field is a signed number, and copying its top bit makes a 32-bit number with the *same value*. Zeros on top would turn -4 into 0x00000FFC = 4092. The sign is always in bit 31 of the word, so the extend unit always knows where to take it from.

`lw` needs only this one row, so the code below writes it as one line instead of using the whole four-row unit.

```quiz
The instruction memory puts out 0xF9C42283 (`lw x5, -100(x8)`). What is ImmExt? Type it as 8 hex digits.

= 0xFFFFFF9C
= FFFFFF9C
hint: The immediate is the top three hex digits, 0xF9C. Is its top bit 1 or 0?
hint: The top bit of 0xF9C is 1, so the 20 bits above it are all 1s: five hex F's in front of F9C.

> Bits 31:20 are 0xF9C = 1111 1001 1100. Bit 31 is 1, so extend puts twenty 1s on top: 0xFFFFF + F9C = 0xFFFFFF9C. That is -100, the same value the 12 bits held. Zeros on top would give 0x00000F9C = 3996.
```

```code
title: The load immediate
lang: sv
hint: Press Check. The negative offsets fail: zeros on top turn -4 into 0x00000FFC.
hint: The 20 upper bits must be copies of `Instr[31]`. Replication `{20{Instr[31]}}` makes them.
hint: `assign ImmExt = {{20{Instr[31]}}, Instr[31:20]};`
Fix `lwimm` so that `ImmExt` is a load's 12-bit offset sign-extended to 32 bits.

~~~starter
module lwimm(input logic [31:0] Instr, output logic [31:0] ImmExt);
  assign ImmExt = {20'b0, Instr[31:20]};
endmodule
~~~
~~~check
logic [31:0] Instr, ImmExt;
lwimm dut(.Instr(Instr), .ImmExt(ImmExt));
initial begin
  Instr = 32'hFFC4A303; #1 `CHECK("FFC4A303 lw x6,-4(x9): ImmExt = -4", ImmExt, 32'hFFFFFFFC)
  Instr = 32'h0142A903; #1 `CHECK("0142A903 lw x18,20(x5): ImmExt = 20", ImmExt, 32'h00000014)
  Instr = 32'hF9C42283; #1 `CHECK("F9C42283 lw x5,-100(x8): ImmExt = -100", ImmExt, 32'hFFFFFF9C)
  Instr = 32'h8001A083; #1 `CHECK("8001A083 lw x1,-2048(x3): ImmExt = -2048", ImmExt, 32'hFFFFF800)
  Instr = 32'h7FF1A083; #1 `CHECK("7FF1A083 lw x1,2047(x3): ImmExt = 2047", ImmExt, 32'h000007FF)
  $finish;
end
~~~
~~~solution
module lwimm(input logic [31:0] Instr, output logic [31:0] ImmExt);
  assign ImmExt = {{20{Instr[31]}}, Instr[31:20]};
endmodule
~~~
```

## Step 4: Add, then read the data memory

The ALU now gets SrcA = RD1 = 0x00002004 and SrcB = ImmExt = 0xFFFFFFFC. Its 3-bit input ALUControl is 000, which means add, the same codes as `alu` in [Comparing with flags, and SLT](#/m4-alu-4). This is the first **control signal** in the trace: a few wires that carry no data and only tell a part what to do. The lecture: "Everything else so far has been data path. This is the first control signal we're seeing."

```text
     0000 0000 0000 0000 0010 0000 0000 0100    0x00002004  (x9)
   + 1111 1111 1111 1111 1111 1111 1111 1100    0xFFFFFFFC  (-4)
   = 0000 0000 0000 0000 0010 0000 0000 0000    0x00002000  (carry out of bit 31 dropped)
```

ALUResult = 0x00002000 goes to the address input of the **data memory**. MemWrite = 0, because a load must leave memory unchanged. The word at byte address 0x2000 is 10, so ReadData = 10.

One step inside the memory is new. A RAM like `ram` in [RAM and ROM in SystemVerilog](#/m4-mem-2) has one row per 32-bit word, and its address counts rows. A `lw` address counts *bytes*: word n starts at byte 4n ([Memory is a numbered list of bytes](#/m5-mem-1)). So the row number is the byte address divided by 4, which means dropping the two lowest wires:

```text
 ALUResult        = 0x00002000 = 0000 0000 0000 0000 0010 0000 0000 00|00
                                                                       ^^ byte inside the word
 row = ALUResult[31:2]         =   00 0000 0000 0000 0000 1000 0000 0000  = 0x800
 row 0x800 holds 10   -->   ReadData = 10
```

No gates are involved here either. Wires 31 to 2 go to the RAM's row address, and wires 1 and 0 go nowhere. For a `lw` those two bits should be 00. An address whose low two bits are 00 is **aligned**. With an unaligned address such as 0x2002, this memory would quietly read row 0x800 anyway, so a design that cares can raise a flag.

```quiz
x10 holds 0x10000FD8. The instruction is `lw x5, 0x30(x10)`. What byte address does the ALU send to the data memory? Type it in hex.

= 0x10001008
= 10001008
hint: ALUResult = RD1 + ImmExt, and the offset 0x30 is positive.
hint: 0xFD8 + 0x30 = 0x1008, which carries into the next digit.

> 0x10000FD8 + 0x30 = 0x10001008. The memory then drops the low two bits and reads row 0x10001008 / 4 = 0x4000402. Those two bits are 00, so the address is aligned.
```

```code
title: From byte address to word row
lang: sv
hint: Press Check. The starter uses the byte address as the row, so 0x2000 goes to row 0x2000 instead of 0x800.
hint: Dividing by 4 drops the two lowest bits: the row is bits 31:2. `aligned` is 1 when bits 1:0 are both 0.
hint: `assign row = addr[31:2];` and `assign aligned = (addr[1:0] == 2'b00);`
Write `wordidx`: `row` is the RAM row of the byte address `addr` (30 bits), and `aligned` is 1 when `addr` is a multiple of 4.

~~~starter
module wordidx(input logic [31:0] addr, output logic [29:0] row, output logic aligned);
  assign row = addr;
  assign aligned = 1'b1;
endmodule
~~~
~~~check
logic [31:0] addr; logic [29:0] row; logic aligned;
wordidx dut(.addr(addr), .row(row), .aligned(aligned));
initial begin
  addr = 32'h00002000; #1 `CHECK("addr 0x2000: row", row, 30'h800)
                          `CHECK("addr 0x2000: aligned", aligned, 1'b1)
  addr = 32'h00002004; #1 `CHECK("addr 0x2004: row", row, 30'h801)
  addr = 32'h0000200C; #1 `CHECK("addr 0x200C: row", row, 30'h803)
  addr = 32'h10001008; #1 `CHECK("addr 0x10001008: row", row, 30'h4000402)
  addr = 32'hFFFFFFFC; #1 `CHECK("addr 0xFFFFFFFC: row", row, 30'h3FFFFFFF)
  addr = 32'h00002002; #1 `CHECK("addr 0x2002: row (same word as 0x2000)", row, 30'h800)
                          `CHECK("addr 0x2002: aligned", aligned, 1'b0)
  addr = 32'h00002001; #1 `CHECK("addr 0x2001: aligned", aligned, 1'b0)
  addr = 32'h00000000; #1 `CHECK("addr 0x0: row", row, 30'h0)
                          `CHECK("addr 0x0: aligned", aligned, 1'b1)
  $finish;
end
~~~
~~~solution
module wordidx(input logic [31:0] addr, output logic [29:0] row, output logic aligned);
  assign row = addr[31:2];
  assign aligned = (addr[1:0] == 2'b00);
endmodule
~~~
```

```quiz
Someone connects the data memory's row address to `ALUResult[29:0]`, the byte address without the shift. What does `lw x6, -4(x9)` (ALUResult = 0x2000) load?

- [ ] Row 0x800 and the 10, because the RAM drops the two byte bits by itself. :: A RAM uses whatever number reaches its row input. It can't know that the number counts bytes.
- [x] Row 0x2000: the word at byte address 0x8000, so some other value.
- [ ] An error, because the RAM sees that 0x2000 is a byte address and stops. :: A RAM has no way to check. Any number on its address wires picks some row.
- [ ] Row 0x2000, which is the same word, because 0x2000 names one place in memory. :: As a byte address it does, but as a row number it means word 0x2000, four times further along.

> Row number r holds the word that starts at byte 4r. Unshifted, 0x2000 picks row 0x2000, which is byte address 0x8000, and x6 gets whatever is stored there. Nothing complains, so the program just gets wrong data. The right row is 0x2000 / 4 = 0x800.
```

## Step 5: Write back, and the edge that ends the cycle

ReadData = 10 travels back to the register file's `din` (WD3). The five wires `Instr[11:7]` = 00110 go to `wsel` (A3). The control signal RegWrite = 1 goes to `wen` (WE3). Meanwhile a separate adder computes PCPlus4 = 0x00001000 + 4 = 0x00001004, and that waits at the PC register's D input.

Here is the whole cycle in time order. Each row starts once the row above it has settled:

```text
 time in the cycle   wire          value          from
 rising edge 1       PC            0x00001000     the PC register loads
 + IMem delay        Instr         0xFFC4A303     instruction memory[PC]
 + RF read delay     RD1 (SrcA)    0x00002004     x9, picked by Instr[19:15] = 9
   (at the same time) ImmExt (SrcB) 0xFFFFFFFC   extend(Instr[31:20] = 0xFFC)
   (at the same time) PCPlus4      0x00001004     PC + 4, waiting at the PC's D input
 + ALU delay         ALUResult     0x00002000     0x2004 + (-4), ALUControl = 000
 + DMem read delay   ReadData      10             data memory row 0x800, MemWrite = 0
                     din, wsel     10, 6          waiting at the register file, wen = 1
 ... every wire holds steady until the clock rises ...
 rising edge 2       x6 <- 10 and PC <- 0x00001004, at the same instant
```

Until edge 2 nothing is stored. x6 still holds 3, even though 10 has been waiting at `din` for most of the cycle. As [Register files](#/m4-mem-3) showed, a register shows its old value until the edge. At edge 2 the register file and the PC both take their new values. Right after it, PC = 0x00001004 reaches the instruction memory, out comes the next word (0x0064A423, `sw x6, 8(x9)` in the lecture's program), and the next cycle has begun. The lecture: "Remember this is all one clock cycle... Everything else has been combinational logic since then."

So `lw` needs three control signals: **RegWrite = 1**, **MemWrite = 0** and **ALUControl = 000**. Now the write port gets its real wires.

```code
title: Write the loaded word back
lang: sv
hint: Press Check. The starter has the write port tied off, so no register is ever written and the first read already fails.
hint: The write address is rd, in bits 11:7. The data is `ReadData`. The enable is `RegWrite`.
hint: `.wen(RegWrite), .wsel(Instr[11:7]), .din(ReadData)`
`lwregs` is `lwread` with the write port connected for a `lw`. Connect `wen`, `wsel` and `din`. The check plays the data memory: it drives `ReadData` and runs a few loads in a row.

~~~starter
module regbank #(parameter AW = 3, DW = 8)
                (input logic clk, wen, input logic [AW-1:0] wsel, asel, bsel,
                 input logic [DW-1:0] din, output logic [DW-1:0] qa, qb);
  logic [DW-1:0] r [(1 << AW) - 1:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = (asel == 0) ? '0 : r[asel];
  assign qb = (bsel == 0) ? '0 : r[bsel];
endmodule

module lwregs(input  logic        clk, RegWrite,
              input  logic [31:0] Instr, ReadData,
              output logic [31:0] RD1);
  logic [31:0] unused;
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(1'b0), .wsel(5'd0), .din(32'd0),
                                .asel(Instr[19:15]), .bsel(5'd0),
                                .qa(RD1), .qb(unused));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic RegWrite; logic [31:0] Instr, ReadData, RD1;
lwregs dut(.clk(clk), .RegWrite(RegWrite), .Instr(Instr), .ReadData(ReadData), .RD1(RD1));
initial begin
  RegWrite = 1;
  Instr = 32'h00002483; ReadData = 32'h00002004;   // lw x9, 0(x0): x9 = 0x2004
  @(posedge clk); #1
  Instr = 32'h00002303; ReadData = 32'd3;          // lw x6, 0(x0): x6 = 3
  @(posedge clk); #1
  Instr = 32'hFFC4A303; ReadData = 32'd10;         // lw x6, -4(x9), memory gives 10
  #1 `CHECK("FFC4A303 lw x6,-4(x9) during its cycle: RD1 = x9", RD1, 32'h00002004)
  @(posedge clk); #1
  Instr = 32'h00432303; ReadData = 32'h99;         // lw x6, 4(x6), memory gives 0x99
  #6 `CHECK("next cycle, 00432303 lw x6,4(x6): RD1 = x6, written 10 by the last lw", RD1, 32'd10)
  #2 `CHECK("same cycle, just before the edge: x6 still 10 (0x99 waits at din)", RD1, 32'd10)
  @(posedge clk); #1
  `CHECK("after the edge: x6 = 0x99", RD1, 32'h99)
  RegWrite = 0; ReadData = 32'h55;
  @(posedge clk); #1
  `CHECK("RegWrite = 0 at this edge: x6 must stay 0x99", RD1, 32'h99)
  $finish;
end
~~~
~~~solution
module regbank #(parameter AW = 3, DW = 8)
                (input logic clk, wen, input logic [AW-1:0] wsel, asel, bsel,
                 input logic [DW-1:0] din, output logic [DW-1:0] qa, qb);
  logic [DW-1:0] r [(1 << AW) - 1:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = (asel == 0) ? '0 : r[asel];
  assign qb = (bsel == 0) ? '0 : r[bsel];
endmodule

module lwregs(input  logic        clk, RegWrite,
              input  logic [31:0] Instr, ReadData,
              output logic [31:0] RD1);
  logic [31:0] unused;
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(RegWrite), .wsel(Instr[11:7]), .din(ReadData),
                                .asel(Instr[19:15]), .bsel(5'd0),
                                .qa(RD1), .qb(unused));
endmodule
~~~
```

```quiz
Halfway through the cycle of `lw x6, -4(x9)`, ReadData = 10 has already reached `din` and PCPlus4 = 0x1004 is at the PC's D input. What do x6 and the PC hold at that moment?

- [x] x6 = 3 and PC = 0x1000, because both change only at the next rising edge.
- [ ] x6 = 10 and PC = 0x1004, because both values have arrived at their inputs. :: Arriving at an input isn't the same as being stored. Registers store only at a rising edge.
- [ ] x6 = 10 and PC = 0x1000, because the register file writes as soon as data comes. :: The register file writes only at the rising edge when `wen` = 1. Until then `din` just waits.
- [ ] x6 = 3 and PC = 0x1004, because the PC moves on once the word has been fetched. :: The PC must hold 0x1000 all cycle, or Instr would change in the middle of the lw.

> Both are registers, so both keep their old values until the edge that ends the cycle: x6 = 3 and PC = 0x1000. At that edge x6 takes 10 and the PC takes 0x1004 together. The PC has to hold still. If it moved early, Instr would change, and with it every wire that depends on Instr, before the lw had finished.
```

## Step 6: Put it together

Here is the whole `lw` datapath with every wire at its value for `lw x6, -4(x9)`, just before edge 2:

```text
                           Instr = 0xFFC4A303
 +------+   +-----------+     |
 |  PC  |-->| instr mem |-----+-------------------------+
 +------+   +-----------+     |                         |
 0x1000  \                    | [19:15] = 9             | [31:20] = 0xFFC
    |     \             asel  v                         v
    |      \           +---------------+          +----------+
    |       \          | register file |          |  extend  |
    |        \  wsel=6 |               | qa       +----------+
    |         \ ------>| x9 = 0x2004   |-----+          | ImmExt = 0xFFFFFFFC
    |   [11:7] |  din  |               | RD1 |          |
    |          | +---->|      wen = 1  |     v          v
    |          | |     +---------------+  SrcA=0x2004  SrcB=0xFFFFFFFC
    v          | |                          +--------------+
 +-----+       | |                          | ALU  add 000 |
 | +4  |       | |                          +--------------+
 +-----+       | |                                 | ALUResult = 0x2000
    |          | |                                 v
 PCPlus4       | |   ReadData = 10        +--------------------+
 = 0x1004      | +------------------------| data mem  row 0x800|
 (to PC's D)   |                          | MemWrite = 0       |
               +- (the rd wires)          +--------------------+
```

Your last module computes every wire in that picture that is *not* stored. That covers what happens between the edges for any `lw`, not only this one. The register file and the memories stay outside it, and the check plays them by giving `RD1` directly.

```code
title: Every lw wire between the edges
lang: sv
hint: Press Check. The starter drives every output with 0.
hint: A1 and A3 are fields of Instr. ImmExt is the I-type sign extension. ALUResult is RD1 + ImmExt. WordRow is ALUResult without its low two bits. PCPlus4 is PC + 4.
hint: `assign A1 = Instr[19:15]; assign A3 = Instr[11:7]; assign ImmExt = {{20{Instr[31]}}, Instr[31:20]}; assign ALUResult = RD1 + ImmExt; assign WordRow = ALUResult[31:2]; assign PCPlus4 = PC + 32'd4;`
Write `lwpath`. From the PC, the fetched `Instr` and the value `RD1` that the register file returns, compute: the register addresses `A1` (rs1) and `A3` (rd), `ImmExt`, the byte address `ALUResult`, the data memory row `WordRow`, and `PCPlus4`.

~~~starter
module lwpath(input  logic [31:0] PC, Instr, RD1,
              output logic [4:0]  A1, A3,
              output logic [31:0] ImmExt, ALUResult, PCPlus4,
              output logic [29:0] WordRow);
  assign A1 = 5'd0;
  assign A3 = 5'd0;
  assign ImmExt = 32'd0;
  assign ALUResult = 32'd0;
  assign WordRow = 30'd0;
  assign PCPlus4 = 32'd0;
endmodule
~~~
~~~check
logic [31:0] PC, Instr, RD1, ImmExt, ALUResult, PCPlus4;
logic [4:0] A1, A3;
logic [29:0] WordRow;
lwpath dut(.PC(PC), .Instr(Instr), .RD1(RD1), .A1(A1), .A3(A3), .ImmExt(ImmExt),
           .ALUResult(ALUResult), .PCPlus4(PCPlus4), .WordRow(WordRow));
initial begin
  PC = 32'h00001000; Instr = 32'hFFC4A303; RD1 = 32'h00002004; #1
  `CHECK("Lecture 19 lw x6,-4(x9): A1", A1, 5'd9)
  `CHECK("Lecture 19 lw x6,-4(x9): A3", A3, 5'd6)
  `CHECK("Lecture 19 lw x6,-4(x9): ImmExt", ImmExt, 32'hFFFFFFFC)
  `CHECK("Lecture 19 lw x6,-4(x9): ALUResult", ALUResult, 32'h00002000)
  `CHECK("Lecture 19 lw x6,-4(x9): WordRow", WordRow, 30'h800)
  `CHECK("Lecture 19 lw x6,-4(x9): PCPlus4", PCPlus4, 32'h00001004)
  PC = 32'h00000040; Instr = 32'h0142A903; RD1 = 32'h10000FF0; #1
  `CHECK("lw x18,20(x5), x5=0x10000FF0: A1", A1, 5'd5)
  `CHECK("lw x18,20(x5): A3", A3, 5'd18)
  `CHECK("lw x18,20(x5): ALUResult", ALUResult, 32'h10001004)
  `CHECK("lw x18,20(x5): WordRow", WordRow, 30'h4000401)
  `CHECK("lw x18,20(x5) at PC 0x40: PCPlus4", PCPlus4, 32'h00000044)
  PC = 32'h00001FFC; Instr = 32'hF9C42283; RD1 = 32'h00003064; #1
  `CHECK("lw x5,-100(x8), x8=0x3064: A1", A1, 5'd8)
  `CHECK("lw x5,-100(x8): A3", A3, 5'd5)
  `CHECK("lw x5,-100(x8): ImmExt", ImmExt, 32'hFFFFFF9C)
  `CHECK("lw x5,-100(x8): ALUResult", ALUResult, 32'h00003000)
  `CHECK("lw x5,-100(x8): WordRow", WordRow, 30'hC00)
  `CHECK("lw x5,-100(x8) at PC 0x1FFC: PCPlus4", PCPlus4, 32'h00002000)
  $finish;
end
~~~
~~~solution
module lwpath(input  logic [31:0] PC, Instr, RD1,
              output logic [4:0]  A1, A3,
              output logic [31:0] ImmExt, ALUResult, PCPlus4,
              output logic [29:0] WordRow);
  assign A1 = Instr[19:15];
  assign A3 = Instr[11:7];
  assign ImmExt = {{20{Instr[31]}}, Instr[31:20]};
  assign ALUResult = RD1 + ImmExt;
  assign WordRow = ALUResult[31:2];
  assign PCPlus4 = PC + 32'd4;
endmodule
~~~
```

The next lesson, [sw: a second immediate format and MemWrite](#/m7-dp-3), sends a store through the same parts and finds what has to change.

## Recap

- A single-cycle processor does one instruction per clock period. The rising edge gives a new PC, the combinational logic settles, and the next rising edge stores the result.
- `lw` takes six steps: fetch Instr at the PC, read rs1 (`Instr[19:15]` to A1), sign-extend `Instr[31:20]`, add them in the ALU (ALUControl = 000), read the data memory, and write ReadData to rd (`Instr[11:7]` to A3) with RegWrite = 1. Next to all that, PC + 4 is computed.
- Splitting the word into fields is only wiring. Fixed field positions let rs1 and rd be wired to the register file once, for every format.
- The data memory's rows count words, and `lw` addresses count bytes, so the row is `ALUResult[31:2]`. The two dropped bits should be 00 (aligned).
- Nothing is stored until the edge that ends the cycle. Then the destination register and the PC change at the same instant.
