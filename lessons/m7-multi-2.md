# lw, cycle by cycle

```video
sATaQNCC0-g | DDCA Ch7 - Part 7: Multicycle Processor: Datapath for lw · Sarah Harris · 9 min
```

By the end of this lesson you can run `lw` through the multicycle datapath in five cycles and say, for every edge, which register catches which value.

The example is the same load as in [lw through the datapath](#/m7-dp-2), now on the multicycle processor. The single-cycle version did it all in one period. This one takes five, and the registers from [Why break an instruction into steps?](#/m7-multi-1) carry the values from cycle to cycle.

```text
 instruction      lw x6, -4(x9)          at PC = 0x00001000
 before           x9 = 0x00002004        x6 = 3
                  memory: the word at byte address 0x2000 holds 10
 after 5 cycles   x6 = 10                PC = 0x00001004
```

The five cycles have names, which the next lessons turn into the states of the control FSM: **Fetch, Decode, MemAdr, MemRead, MemWB**. Here is the datapath they use, in three pieces. Boxes with a small triangle are registers. Everything else is combinational, apart from the memory and the register file, which store at the clock edge.

```figure
circuit
Memory side. The small triangle marks a register.
pc = REG "Result" {PC}
adr = MUX2 pc "Result" AdrSrc
mem = [memory] adr@A
ins = REG mem {Instr}
dat = REG mem {Data}
old = REG pc {OldPC}
label pc "PC"
label adr "Adr"
label mem "ReadData"
label ins ""
label dat ""
label old ""
out ins@Instr dat@Data old@OldPC
```

```figure
circuit
Register side
rf = [register / file] "rs1"@A1 "rs2"@A2 "rd"@A3 "Result"@WD3
a = REG rf.RD1 {A}
w = REG rf.RD2 {WriteData}
e = [extend] "Instr[31:7]"
label a ""
label w ""
out a@A w@WriteData e@ImmExt
```

```figure
circuit
ALU side
sa = [SrcA mux] "PC"@00 "OldPC"@01 "A"@10 ALUSrcA@sel
sb = [SrcB mux] "WriteData"@00 "ImmExt"@01 "4"@10 ALUSrcB@sel
alu = [ALU] sa@A sb@B
ao = REG alu {ALUOut}
res = [Result mux] ao@00 "Data"@01 alu@10 ResultSrc@sel
label sa "SrcA"
label sb "SrcB"
label alu "ALUResult"
label ao ""
out res@Result
```

- `Result` goes back to the PC's input (it loads when PCWrite = 1), to the register file's WD3, and to the Adr mux.
- `Instr` and `OldPC` load only when IRWrite = 1.

## Step 1: Fetch, and PC + 4 for free

Cycle 1 sets **AdrSrc = 0**, so the memory reads at the PC, and **IRWrite = 1**, so `Instr` and `OldPC` load at the end of the cycle. The ALU has nothing else to do yet, so it computes the next PC: **ALUSrcA = 00** (the PC), **ALUSrcB = 10** (the constant 4), ALUOp = 00 (add). **ResultSrc = 10** sends ALUResult to Result, which is the PC's input, and PCUpdate = 1 makes PCWrite = 1.

```text
 time in cycle 1     wire        value          from
 rising edge 0       PC          0x00001000     the PC register
 + mux delay         Adr         0x00001000     AdrSrc = 0 picks the PC
   (at the same time) SrcA       0x00001000     ALUSrcA = 00 picks the PC
   (at the same time) SrcB       0x00000004     ALUSrcB = 10 picks the constant 4
 + memory delay      ReadData    0xFFC4A303     memory[0x1000]
   (at the same time) ALUResult  0x00001004     + ALU delay: PC + 4
 + mux delay         Result      0x00001004     ResultSrc = 10, waiting at the PC's input
 ... every wire holds steady until the clock rises ...
 rising edge 1       Instr <- 0xFFC4A303, OldPC <- 0x00001000, PC <- 0x00001004, at the same instant
```

ALUOut and Data also load at edge 1, as they do at every edge, but nothing will use those copies.

Why is PC + 4 done here, at the very start? The ALU is free in Fetch, and edge 1 is the moment the instruction is safely inside `Instr`. After that the memory no longer needs the old PC, so the PC is free to move on.

```code
title: The SrcB mux
lang: sv
hint: Press Check. The starter is a 2-input mux, so in Fetch (ALUSrcB = 10) the ALU gets WriteData instead of 4.
hint: Three inputs: 00 WriteData, 01 ImmExt, 10 the constant `32'd4`. Use `always_comb` with a `case` and a `default`.
hint: `case (ALUSrcB) 2'b00: SrcB = WriteData; 2'b01: SrcB = ImmExt; default: SrcB = 32'd4; endcase`
Write `srcb_sel`, the mux in front of the ALU's second input.

~~~starter
module srcb_sel(input  logic [1:0]  ALUSrcB,
                input  logic [31:0] WriteData, ImmExt,
                output logic [31:0] SrcB);
  assign SrcB = ALUSrcB[0] ? ImmExt : WriteData;
endmodule
~~~
~~~check
logic [1:0] ALUSrcB; logic [31:0] WriteData, ImmExt, SrcB;
srcb_sel dut(.ALUSrcB(ALUSrcB), .WriteData(WriteData), .ImmExt(ImmExt), .SrcB(SrcB));
initial begin
  WriteData = 32'd10; ImmExt = 32'hFFFFFFFC;
  ALUSrcB = 2'b10; #1 `CHECK("Fetch (ALUSrcB=10): the constant 4", SrcB, 32'd4)
  ALUSrcB = 2'b01; #1 `CHECK("Decode/MemAdr (ALUSrcB=01): ImmExt = -4", SrcB, 32'hFFFFFFFC)
  ALUSrcB = 2'b00; #1 `CHECK("ALUSrcB=00: WriteData = 10", SrcB, 32'd10)
  WriteData = 32'h00000077; ImmExt = 32'd8;
  ALUSrcB = 2'b10; #1 `CHECK("Fetch again: 4, whatever WriteData holds", SrcB, 32'd4)
  ALUSrcB = 2'b01; #1 `CHECK("ALUSrcB=01: ImmExt = 8", SrcB, 32'd8)
  $finish;
end
~~~
~~~solution
module srcb_sel(input  logic [1:0]  ALUSrcB,
                input  logic [31:0] WriteData, ImmExt,
                output logic [31:0] SrcB);
  always_comb
    case (ALUSrcB)
      2'b00:   SrcB = WriteData;
      2'b01:   SrcB = ImmExt;
      default: SrcB = 32'd4;
    endcase
endmodule
~~~
```

```quiz
At edge 1 the PC changes to 0x1004. Does the PC still hold 0x1000 anywhere the rest of this `lw` can use it?

- [ ] No. The PC was the only copy, and the `lw` doesn't need its own address again. :: The copy exists: it is OldPC. And a branch will need its own address later (Lesson 3).
- [ ] Yes, in ALUOut, which caught the PC at edge 1 along with the instruction word. :: ALUOut caught ALUResult = 0x1004 at edge 1, not 0x1000.
- [x] Yes, in OldPC, which copied 0x1000 at edge 1, as `Instr` loaded.
- [ ] Yes, in the PC itself, which shows its new value only after the instruction ends. :: The PC changes at edge 1, the end of Fetch. From cycle 2 on it reads 0x1004.

> The PC moves on at the end of Fetch, so from cycle 2 it holds 0x1004, the next instruction's address. OldPC loaded the old value at the same edge, because every flip-flop samples what was on its input just before the edge. OldPC has IRWrite as its enable, so it keeps 0x1000 until the next Fetch.
```

## Step 2: Decode: the register file is read, A catches it at the end

Edge 1 put 0xFFC4A303 in `Instr`. From the start of cycle 2 its fields are steady, and all of this happens with no control signals at all, because it's just wiring:

```text
 Instr = 0xFFC4A303 = 111111111100  01001  010     00110  0000011
 bits                 31:20         19:15  14:12   11:7   6:0
 field                imm           rs1    funct3  rd     op
 value                -4            9      010     6      3 (a load)
```

- `Instr[19:15]` = 9 goes to A1, and a register-file delay later RD1 = x9 = 0x00002004.
- `Instr[24:20]` goes to A2 too. For a `lw` those bits are part of the immediate (11100 = 28), so RD2 is x28: a value nobody will use.
- `Instr[31:7]` goes to the extend unit ([Branches, jumps and lui](#/m5-enc-4)), giving ImmExt = 0xFFFFFFFC. (Its ImmSrc comes from the opcode, Lesson 4.)

RD1 is only wires. Register **A** copies it at edge 2, at the end of Decode. So during Decode, A still shows whatever it caught at edge 1, when `Instr` still held the previous instruction. The base address can't go into the ALU until cycle 3.

Meanwhile the ALU is free again, so Decode sets **ALUSrcA = 01** (OldPC) and **ALUSrcB = 01** (ImmExt) and adds them: 0x00001000 + 0xFFFFFFFC = 0x00000FFC. ALUOut catches that at edge 2. For a `lw` this number is useless. It is where a branch at this address would jump to, and [the next lesson](#/m7-multi-3) explains why the ALU computes it for every instruction.

```text
 after edge 2:   A = 0x00002004 (x9)    WriteData = x28 (unused)    ALUOut = 0x00000FFC (unused by lw)
```

```code
title: The SrcA mux
lang: sv
hint: Press Check. The starter has no OldPC input on the mux, so Decode (ALUSrcA = 01) adds the offset to the PC, which already moved to 0x1004.
hint: Three inputs: 00 PC, 01 OldPC, 10 A.
hint: `case (ALUSrcA) 2'b00: SrcA = PC; 2'b01: SrcA = OldPC; default: SrcA = A; endcase`
Write `srca_sel`, the mux in front of the ALU's first input.

~~~starter
module srca_sel(input  logic [1:0]  ALUSrcA,
                input  logic [31:0] PC, OldPC, A,
                output logic [31:0] SrcA);
  assign SrcA = ALUSrcA[1] ? A : PC;
endmodule
~~~
~~~check
logic [1:0] ALUSrcA; logic [31:0] PC, OldPC, A, SrcA;
srca_sel dut(.ALUSrcA(ALUSrcA), .PC(PC), .OldPC(OldPC), .A(A), .SrcA(SrcA));
initial begin
  PC = 32'h00001000; OldPC = 32'h00000FF8; A = 32'h00000123;
  ALUSrcA = 2'b00; #1 `CHECK("Fetch (ALUSrcA=00): PC = 0x1000", SrcA, 32'h00001000)
  PC = 32'h00001004; OldPC = 32'h00001000;
  ALUSrcA = 2'b01; #1 `CHECK("Decode (ALUSrcA=01): OldPC = 0x1000, not the PC (0x1004)", SrcA, 32'h00001000)
  A = 32'h00002004;
  ALUSrcA = 2'b10; #1 `CHECK("MemAdr (ALUSrcA=10): A = x9 = 0x2004", SrcA, 32'h00002004)
  ALUSrcA = 2'b00; #1 `CHECK("ALUSrcA=00: PC = 0x1004", SrcA, 32'h00001004)
  $finish;
end
~~~
~~~solution
module srca_sel(input  logic [1:0]  ALUSrcA,
                input  logic [31:0] PC, OldPC, A,
                output logic [31:0] SrcA);
  always_comb
    case (ALUSrcA)
      2'b00:   SrcA = PC;
      2'b01:   SrcA = OldPC;
      default: SrcA = A;
    endcase
endmodule
~~~
```

```quiz
Why not save a cycle by doing MemAdr's add during Decode, with ALUSrcA = 10 (A) and ALUSrcB = 01 (ImmExt)?

- [ ] In Decode the ALU is still busy adding PC + 4, so there is no free ALU for a second add. :: PC + 4 was done in Fetch, cycle 1. In Decode the ALU is free.
- [ ] ImmExt is not ready until MemAdr, because the extend unit needs a clock edge to work. :: The extend unit is combinational. ImmExt is ready early in Decode.
- [ ] It would work and save a cycle; the designers kept MemAdr only so the FSM looks tidy. :: It would add a stale value. A shows RD1's value only after the edge that ends Decode.
- [x] During Decode, A still shows what it caught at edge 1; x9 reaches A only at edge 2.

> RD1 = 0x2004 appears on wires during Decode, but A is a register: it shows the new value only after edge 2. An ALU that picks A during Decode adds whatever A caught at edge 1, a value read with the previous instruction's fields, so the address would be wrong. Why not wire RD1 straight into the ALU then? That would put a register-file read and an ALU add in one cycle. The whole point is one slow step per cycle, so the period stays short.
```

## Step 3: MemAdr: the address goes into ALUOut

Cycle 3 sets **ALUSrcA = 10** (A) and **ALUSrcB = 01** (ImmExt), with ALUOp = 00 (add):

```text
     0000 0000 0000 0000 0010 0000 0000 0100    0x00002004  (A = x9)
   + 1111 1111 1111 1111 1111 1111 1111 1100    0xFFFFFFFC  (ImmExt = -4)
   = 0000 0000 0000 0000 0010 0000 0000 0000    0x00002000  (carry out of bit 31 dropped)
```

ALUOut catches 0x00002000 at edge 3. Note what happened to ALUOut along the way:

```text
 after edge    1            2            3
 ALUOut        0x00001004   0x00000FFC   0x00002000
               (PC + 4)     (OldPC + imm) (A + imm: the address)
```

The same ALU did three different additions in three cycles, and ALUOut held each one for exactly one cycle. Mix up two columns of this table and you have the most common multicycle mistake: thinking ALUOut still holds PC + 4 later on. It doesn't, and it doesn't need to: the PC itself took PC + 4 at edge 1.

```quiz
At which edge does ALUOut first hold the load address 0x00002000? Type the edge number (edge 1 ends Fetch).

= 3
= edge 3
hint: Which cycle has A on SrcA? A only got x9 at the end of Decode.
hint: Fetch ends at edge 1 and Decode at edge 2. MemAdr computes A + ImmExt, and ALUOut catches it at the edge that ends MemAdr.

> MemAdr is cycle 3, the first cycle in which A holds x9. The ALU adds during cycle 3 and ALUOut catches the sum at edge 3. After edge 2, ALUOut holds 0x00000FFC (OldPC + ImmExt), not the address.
```

```code
title: The ALU's inputs, cycle by cycle
lang: sv
hint: Press Check. The starter swaps the 01 and 10 codes of the SrcA mux, so Decode adds the offset to A and MemAdr adds it to OldPC.
hint: SrcA: 00 PC, 01 OldPC, 10 A. SrcB: 00 WriteData, 01 ImmExt, 10 the constant 4. The ALU only adds here.
hint: Fix the SrcA case to `2'b00: SrcA = PC; 2'b01: SrcA = OldPC; default: SrcA = A;`
`lw_alu` puts both muxes in front of an adder. Fix it so `ALUResult` is right in every cycle of a `lw`. The check uses the values of `lw x6, -4(x9)`.

~~~starter
module lw_alu(input  logic [1:0]  ALUSrcA, ALUSrcB,
              input  logic [31:0] PC, OldPC, A, WriteData, ImmExt,
              output logic [31:0] ALUResult);
  logic [31:0] SrcA, SrcB;
  always_comb
    case (ALUSrcA)
      2'b00:   SrcA = PC;
      2'b01:   SrcA = A;
      default: SrcA = OldPC;
    endcase
  always_comb
    case (ALUSrcB)
      2'b00:   SrcB = WriteData;
      2'b01:   SrcB = ImmExt;
      default: SrcB = 32'd4;
    endcase
  assign ALUResult = SrcA + SrcB;
endmodule
~~~
~~~check
logic [1:0] ALUSrcA, ALUSrcB; logic [31:0] PC, OldPC, A, WriteData, ImmExt, ALUResult;
lw_alu dut(.ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .PC(PC), .OldPC(OldPC), .A(A),
           .WriteData(WriteData), .ImmExt(ImmExt), .ALUResult(ALUResult));
initial begin
  // cycle 1, Fetch: PC = 0x1000, A and OldPC hold leftovers
  PC = 32'h00001000; OldPC = 32'h00000FF8; A = 32'h00000123; WriteData = 32'h77; ImmExt = 32'hFFFFFFFC;
  ALUSrcA = 2'b00; ALUSrcB = 2'b10; #1 `CHECK("Fetch: PC + 4", ALUResult, 32'h00001004)
  // cycle 2, Decode: edge 1 moved the PC and filled OldPC; A is still a leftover
  PC = 32'h00001004; OldPC = 32'h00001000;
  ALUSrcA = 2'b01; ALUSrcB = 2'b01; #1 `CHECK("Decode: OldPC + ImmExt", ALUResult, 32'h00000FFC)
  // cycle 3, MemAdr: edge 2 put x9 into A
  A = 32'h00002004;
  ALUSrcA = 2'b10; ALUSrcB = 2'b01; #1 `CHECK("MemAdr: A + ImmExt = the load address", ALUResult, 32'h00002000)
  // another load: lw x5, 8(x2) at 0x1004, x2 = 0x3000
  PC = 32'h00001004; ALUSrcA = 2'b00; ALUSrcB = 2'b10; #1 `CHECK("lw x5,8(x2) Fetch: PC + 4", ALUResult, 32'h00001008)
  PC = 32'h00001008; OldPC = 32'h00001004; ImmExt = 32'd8;
  ALUSrcA = 2'b01; ALUSrcB = 2'b01; #1 `CHECK("lw x5,8(x2) Decode: OldPC + 8", ALUResult, 32'h0000100C)
  A = 32'h00003000;
  ALUSrcA = 2'b10; ALUSrcB = 2'b01; #1 `CHECK("lw x5,8(x2) MemAdr: x2 + 8", ALUResult, 32'h00003008)
  $finish;
end
~~~
~~~solution
module lw_alu(input  logic [1:0]  ALUSrcA, ALUSrcB,
              input  logic [31:0] PC, OldPC, A, WriteData, ImmExt,
              output logic [31:0] ALUResult);
  logic [31:0] SrcA, SrcB;
  always_comb
    case (ALUSrcA)
      2'b00:   SrcA = PC;
      2'b01:   SrcA = OldPC;
      default: SrcA = A;
    endcase
  always_comb
    case (ALUSrcB)
      2'b00:   SrcB = WriteData;
      2'b01:   SrcB = ImmExt;
      default: SrcB = 32'd4;
    endcase
  assign ALUResult = SrcA + SrcB;
endmodule
~~~
```

## Step 4: MemRead and MemWB: two more cycles through Result

**Cycle 4, MemRead.** The address is in ALUOut. It reaches the memory through two muxes: **ResultSrc = 00** puts ALUOut on Result, and **AdrSrc = 1** puts Result on Adr. (Why not wire ALUOut straight into the Adr mux? For these instructions that would work just as well. The course's slides route it through Result, so this unit does too.) The memory reads byte address 0x2000 (row 0x800, as in [lw through the datapath](#/m7-dp-2)), and ReadData = 10. The **Data** register catches 10 at edge 4.

At edge 4 ALUOut is overwritten too, with whatever the ALU happened to compute in cycle 4. That's fine. The address was needed only during cycle 4, and it was there.

**Cycle 5, MemWB.** **ResultSrc = 01** puts Data on Result. Result goes to the register file's WD3, `Instr[11:7]` = 6 goes to A3, and **RegWrite = 1**. At edge 5, x6 becomes 10. In this cycle AdrSrc = 0 again, so the memory shows memory[PC] = 0x0064A423. That's why the 10 had to be caught in Data: ReadData no longer shows it.

```text
 after edge   state     PC          Instr        OldPC       A           ALUOut      Data   x6
 1            Fetch     0x00001004  0xFFC4A303   0x00001000  -           0x00001004  -      3
 2            Decode    0x00001004  0xFFC4A303   0x00001000  0x00002004  0x00000FFC  -      3
 3            MemAdr    0x00001004  0xFFC4A303   0x00001000  0x00002004  0x00002000  -      3
 4            MemRead   0x00001004  0xFFC4A303   0x00001000  0x00002004  -           10     3
 5            MemWB     0x00001004  0xFFC4A303   0x00001000  0x00002004  -           -      10
 ( - : a value no later cycle uses)
```

```code
title: The Result and Adr muxes
lang: sv
hint: Press Check. The starter's Result mux has no ALUResult input, so in Fetch (ResultSrc = 10) the PC would get ALUOut instead of PC + 4.
hint: Result: 00 ALUOut, 01 Data, 10 ALUResult. Adr: AdrSrc = 0 picks the PC, 1 picks Result.
hint: `case (ResultSrc) 2'b00: Result = ALUOut; 2'b01: Result = Data; default: Result = ALUResult; endcase` and `assign Adr = AdrSrc ? Result : PC;`
Fix `res_adr`: the 3-input Result mux, and the memory's address mux behind it.

~~~starter
module res_adr(input  logic [1:0]  ResultSrc,
               input  logic        AdrSrc,
               input  logic [31:0] ALUOut, Data, ALUResult, PC,
               output logic [31:0] Result, Adr);
  assign Result = ResultSrc[0] ? Data : ALUOut;
  assign Adr = AdrSrc ? Result : PC;
endmodule
~~~
~~~check
logic [1:0] ResultSrc; logic AdrSrc; logic [31:0] ALUOut, Data, ALUResult, PC, Result, Adr;
res_adr dut(.ResultSrc(ResultSrc), .AdrSrc(AdrSrc), .ALUOut(ALUOut), .Data(Data),
            .ALUResult(ALUResult), .PC(PC), .Result(Result), .Adr(Adr));
initial begin
  // Fetch at 0x1000: ALUOut and Data are leftovers
  PC = 32'h00001000; ALUOut = 32'h00000040; Data = 32'h00000099; ALUResult = 32'h00001004;
  ResultSrc = 2'b10; AdrSrc = 0; #1
  `CHECK("Fetch: Result = ALUResult = PC + 4", Result, 32'h00001004)
  `CHECK("Fetch: Adr = PC", Adr, 32'h00001000)
  // MemRead: ALUOut holds the address
  PC = 32'h00001004; ALUOut = 32'h00002000; ALUResult = 32'h0000107B;
  ResultSrc = 2'b00; AdrSrc = 1; #1
  `CHECK("MemRead: Result = ALUOut", Result, 32'h00002000)
  `CHECK("MemRead: Adr = Result = 0x2000", Adr, 32'h00002000)
  // MemWB: Data holds 10
  Data = 32'd10; ALUOut = 32'h0000107B;
  ResultSrc = 2'b01; AdrSrc = 0; #1
  `CHECK("MemWB: Result = Data = 10, to the register file", Result, 32'd10)
  `CHECK("MemWB: Adr = PC again", Adr, 32'h00001004)
  $finish;
end
~~~
~~~solution
module res_adr(input  logic [1:0]  ResultSrc,
               input  logic        AdrSrc,
               input  logic [31:0] ALUOut, Data, ALUResult, PC,
               output logic [31:0] Result, Adr);
  always_comb
    case (ResultSrc)
      2'b00:   Result = ALUOut;
      2'b01:   Result = Data;
      default: Result = ALUResult;
    endcase
  assign Adr = AdrSrc ? Result : PC;
endmodule
~~~
```

```quiz
Someone suggests doing PC + 4 in MemWB, the last cycle, instead of in Fetch: ALUSrcA = 00, ALUSrcB = 10, PCWrite = 1 in MemWB. What goes wrong?

- [x] In MemWB, Result carries Data to the register file, so it can't also carry PC + 4.
- [ ] Nothing: PC + 4 only has to be ready by the next Fetch, and MemWB ends right before it. :: The timing works, but Result can carry one value per cycle, and MemWB needs it for Data.
- [ ] The ALU can't add 4 in MemWB, because the constant 4 reaches the SrcB mux only during Fetch. :: The constant 4 is wired to the mux all the time. ALUSrcB = 10 selects it in any cycle.
- [ ] `Instr` would load the next instruction too early, since IRWrite follows PCWrite. :: IRWrite is its own control signal. The problem is the shared Result bus.

> The PC loads from Result, and in MemWB Result is busy carrying Data (ResultSrc = 01) to the register file. One bus can carry one value per cycle. In Fetch nothing else needs the ALU or Result, so PC + 4 costs no extra cycle there. It also means every instruction gets PC + 4 the same way, including ones that end after 3 or 4 cycles.
```

## Step 5: Put it together

The five cycles, with what each one does:

```text
 cycle  state     control                                    at the edge that ends it
 1      Fetch     AdrSrc=0 IRWrite ALUSrcA=00 ALUSrcB=10      Instr <- memory[PC], OldPC <- PC,
                  ResultSrc=10 PCWrite                        PC <- PC + 4
 2      Decode    ALUSrcA=01 ALUSrcB=01                       A <- x[rs1], ALUOut <- OldPC + ImmExt
 3      MemAdr    ALUSrcA=10 ALUSrcB=01                       ALUOut <- A + ImmExt
 4      MemRead   ResultSrc=00 AdrSrc=1                       Data <- memory[ALUOut]
 5      MemWB     ResultSrc=01 RegWrite                       x[rd] <- Data
```

```quiz
A new load, `lw x5, 8(x2)` (0x00812283), sits at PC = 0x00001010. x2 = 0x00003000. What does ALUOut hold right after edge 2? Type it as 8 hex digits.

= 0x00001018
= 00001018
hint: Edge 2 ends Decode. What does the ALU add in Decode?
hint: Decode adds OldPC + ImmExt. OldPC = 0x1010 and ImmExt = 8.

> Decode computes OldPC + ImmExt = 0x1010 + 8 = 0x00001018, the branch-target sum, and ALUOut catches it at edge 2. The load address x2 + 8 = 0x00003008 goes into ALUOut one cycle later, at edge 3, because A gets x2 only at edge 2.
```

Now all the parts in one module. The registers from Lesson 1 and your muxes from Steps 1 to 4 are given. The four holding registers are written as plain wires, which is wrong. Make them real.

```code
title: lw in five cycles
lang: sv
hint: Press Check. With ALUOut as a wire, the address is lost in MemRead: the ALU computes something else and the memory reads the wrong word.
hint: A, WriteData, ALUOut and Data each copy their input (RD1, RD2, ALUResult, ReadData) at every rising edge, with no enable.
hint: `always_ff @(posedge clk) begin A <= RD1; WriteData <= RD2; ALUOut <= ALUResult; Data <= ReadData; end`
In `lw_multi`, replace the four `assign` lines with registers that load at every rising edge. The check plays the control (the signals of each cycle), the memory, the register file and the extend unit, and runs `lw x6, -4(x9)` and then `lw x5, 8(x2)`.

~~~starter
module lw_multi(input  logic        clk, reset, AdrSrc, IRWrite, PCWrite,
                input  logic [1:0]  ALUSrcA, ALUSrcB, ResultSrc,
                input  logic [31:0] ReadData, RD1, RD2, ImmExt,
                output logic [31:0] Adr, Result, PC, OldPC, Instr,
                output logic [31:0] A, WriteData, ALUOut, Data);
  logic [31:0] SrcA, SrcB, ALUResult;

  always_ff @(posedge clk)                 // Lesson 1: PC, Instr, OldPC
    if (reset)        PC <= 32'h00001000;  // this slice starts at the lecture's program
    else if (PCWrite) PC <= Result;
  always_ff @(posedge clk)
    if (IRWrite) begin Instr <= ReadData; OldPC <= PC; end

  always_comb                              // Steps 1-4: muxes, and an adder as the ALU
    case (ALUSrcA) 2'b00: SrcA = PC; 2'b01: SrcA = OldPC; default: SrcA = A; endcase
  always_comb
    case (ALUSrcB) 2'b00: SrcB = WriteData; 2'b01: SrcB = ImmExt; default: SrcB = 32'd4; endcase
  assign ALUResult = SrcA + SrcB;
  always_comb
    case (ResultSrc) 2'b00: Result = ALUOut; 2'b01: Result = Data; default: Result = ALUResult; endcase
  assign Adr = AdrSrc ? Result : PC;

  assign A = RD1;                          // fix these four
  assign WriteData = RD2;
  assign ALUOut = ALUResult;
  assign Data = ReadData;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, AdrSrc, IRWrite, PCWrite, RegWrite;
logic [1:0] ALUSrcA, ALUSrcB, ResultSrc;
logic [31:0] ReadData, RD1, RD2, ImmExt, Adr, Result, PC, OldPC, Instr, A, WriteData, ALUOut, Data;
logic [31:0] rf [31:0];
lw_multi dut(.clk(clk), .reset(reset), .AdrSrc(AdrSrc), .IRWrite(IRWrite), .PCWrite(PCWrite),
             .ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ReadData(ReadData),
             .RD1(RD1), .RD2(RD2), .ImmExt(ImmExt), .Adr(Adr), .Result(Result), .PC(PC),
             .OldPC(OldPC), .Instr(Instr), .A(A), .WriteData(WriteData), .ALUOut(ALUOut), .Data(Data));
always_comb begin                          // memory, register file reads, extend
  case (Adr)
    32'h00001000: ReadData = 32'hFFC4A303;   // lw x6, -4(x9)
    32'h00001004: ReadData = 32'h00812283;   // lw x5, 8(x2)
    32'h00002000: ReadData = 32'd10;
    32'h00003008: ReadData = 32'h00000055;
    default:      ReadData = 32'h0BADF00D;
  endcase
  RD1 = (Instr[19:15] == 0) ? 32'd0 : rf[Instr[19:15]];
  RD2 = (Instr[24:20] == 0) ? 32'd0 : rf[Instr[24:20]];
  ImmExt = {{20{Instr[31]}}, Instr[31:20]};
end
always @(posedge clk) if (RegWrite && Instr[11:7] != 0) rf[Instr[11:7]] <= Result;
task automatic cyc(input logic as, irw, pcw, rw, input logic [1:0] sa, sb, rs);
  AdrSrc = as; IRWrite = irw; PCWrite = pcw; RegWrite = rw; ALUSrcA = sa; ALUSrcB = sb; ResultSrc = rs;
  @(posedge clk); #1;
endtask
initial begin
  for (int i = 0; i < 32; i++) rf[i] = 32'h100 + i;
  rf[9] = 32'h00002004; rf[6] = 32'd3; rf[2] = 32'h00003000;
  reset = 1; cyc(0, 0, 0, 0, 2'b00, 2'b00, 2'b00); reset = 0;
  // lw x6, -4(x9)
  cyc(0, 1, 1, 0, 2'b00, 2'b10, 2'b10);                     // Fetch
  `CHECK("FFC4A303 lw x6,-4(x9), after edge 1 (Fetch): PC", PC, 32'h00001004)
  `CHECK("lw x6,-4(x9), after edge 1: Instr", Instr, 32'hFFC4A303)
  ALUSrcA = 2'b01; ALUSrcB = 2'b01; ResultSrc = 2'b00; IRWrite = 0; PCWrite = 0; #6  // Decode
  `CHECK_TRUE("lw x6,-4(x9), late in Decode: A", A !== 32'h00002004, "A must not show x9 yet: it catches RD1 at the edge that ends Decode")
  `CHECK_TRUE("lw x6,-4(x9), late in Decode: WriteData", WriteData !== 32'h0000011C, "WriteData must not show x28 yet: like A, it catches RD2 at the edge that ends Decode")
  @(posedge clk); #1
  `CHECK("lw x6,-4(x9), after edge 2 (Decode): A = x9", A, 32'h00002004)
  `CHECK("lw x6,-4(x9), after edge 2: WriteData = x28 (unused by lw)", WriteData, 32'h0000011C)
  `CHECK("lw x6,-4(x9), after edge 2: ALUOut = OldPC + imm", ALUOut, 32'h00000FFC)
  cyc(0, 0, 0, 0, 2'b10, 2'b01, 2'b00);                     // MemAdr
  `CHECK("lw x6,-4(x9), after edge 3 (MemAdr): ALUOut = address", ALUOut, 32'h00002000)
  AdrSrc = 1; ResultSrc = 2'b00; ALUSrcA = 2'b00; ALUSrcB = 2'b00; #1
  `CHECK("lw x6,-4(x9), during MemRead: Adr", Adr, 32'h00002000)
  #6 `CHECK("lw x6,-4(x9), late in MemRead: Adr still 0x2000", Adr, 32'h00002000)
  @(posedge clk); #1
  `CHECK("lw x6,-4(x9), after edge 4 (MemRead): Data", Data, 32'd10)
  ResultSrc = 2'b01; AdrSrc = 0; RegWrite = 1; #6
  `CHECK("lw x6,-4(x9), late in MemWB: Result = Data", Result, 32'd10)
  @(posedge clk); #1 RegWrite = 0;
  `CHECK("lw x6,-4(x9), after edge 5 (MemWB): x6", rf[6], 32'd10)
  `CHECK("lw x6,-4(x9), after edge 5: PC", PC, 32'h00001004)
  // lw x5, 8(x2)
  cyc(0, 1, 1, 0, 2'b00, 2'b10, 2'b10);
  `CHECK("00812283 lw x5,8(x2), after its Fetch: PC", PC, 32'h00001008)
  `CHECK("lw x5,8(x2), after its Fetch: OldPC", OldPC, 32'h00001004)
  ALUSrcA = 2'b01; ALUSrcB = 2'b01; ResultSrc = 2'b00; IRWrite = 0; PCWrite = 0; #6
  `CHECK("lw x5,8(x2), late in its Decode: A still holds x9 (x2 arrives at the edge)", A, 32'h00002004)
  @(posedge clk); #1
  `CHECK("lw x5,8(x2), after its Decode: A = x2", A, 32'h00003000)
  `CHECK("lw x5,8(x2), after its Decode: ALUOut = OldPC + 8", ALUOut, 32'h0000100C)
  cyc(0, 0, 0, 0, 2'b10, 2'b01, 2'b00);
  `CHECK("lw x5,8(x2), after its MemAdr: ALUOut", ALUOut, 32'h00003008)
  cyc(1, 0, 0, 0, 2'b00, 2'b00, 2'b00);
  `CHECK("lw x5,8(x2), after its MemRead: Data", Data, 32'h00000055)
  cyc(0, 0, 0, 1, 2'b00, 2'b00, 2'b01);
  `CHECK("lw x5,8(x2), after its MemWB: x5", rf[5], 32'h00000055)
  `CHECK("lw x5,8(x2), after its MemWB: x6 unchanged", rf[6], 32'd10)
  $finish;
end
~~~
~~~solution
module lw_multi(input  logic        clk, reset, AdrSrc, IRWrite, PCWrite,
                input  logic [1:0]  ALUSrcA, ALUSrcB, ResultSrc,
                input  logic [31:0] ReadData, RD1, RD2, ImmExt,
                output logic [31:0] Adr, Result, PC, OldPC, Instr,
                output logic [31:0] A, WriteData, ALUOut, Data);
  logic [31:0] SrcA, SrcB, ALUResult;

  always_ff @(posedge clk)                 // Lesson 1: PC, Instr, OldPC
    if (reset)        PC <= 32'h00001000;  // this slice starts at the lecture's program
    else if (PCWrite) PC <= Result;
  always_ff @(posedge clk)
    if (IRWrite) begin Instr <= ReadData; OldPC <= PC; end

  always_comb                              // Steps 1-4: muxes, and an adder as the ALU
    case (ALUSrcA) 2'b00: SrcA = PC; 2'b01: SrcA = OldPC; default: SrcA = A; endcase
  always_comb
    case (ALUSrcB) 2'b00: SrcB = WriteData; 2'b01: SrcB = ImmExt; default: SrcB = 32'd4; endcase
  assign ALUResult = SrcA + SrcB;
  always_comb
    case (ResultSrc) 2'b00: Result = ALUOut; 2'b01: Result = Data; default: Result = ALUResult; endcase
  assign Adr = AdrSrc ? Result : PC;

  always_ff @(posedge clk) begin           // the four holding registers
    A         <= RD1;
    WriteData <= RD2;
    ALUOut    <= ALUResult;
    Data      <= ReadData;
  end
endmodule
~~~
```

The next lesson, [sw, R-type and beq on the multicycle datapath](#/m7-multi-3), sends the other instructions through the same registers, and shows why Decode computed that "useless" OldPC + ImmExt.

## Recap

- `lw` takes five cycles: Fetch, Decode, MemAdr, MemRead, MemWB.
- Fetch also computes PC + 4 with the idle ALU (ALUSrcA = 00, ALUSrcB = 10, ResultSrc = 10) and writes it into the PC at edge 1. OldPC keeps the old PC.
- The register file is read during Decode, and A catches the value at the edge that ends Decode. So the address add happens in MemAdr, a cycle later.
- ALUOut holds a different sum after each edge: PC + 4, then OldPC + ImmExt, then the address. It never "remembers" an older one.
- The address reaches the memory through Result (ResultSrc = 00) and the Adr mux (AdrSrc = 1). Data catches the word, and MemWB writes it to rd through Result (ResultSrc = 01).
