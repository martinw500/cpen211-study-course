# R-type: two new muxes

```video
sVZmqLRkbVk | DDCA Ch7 - Part 3: RISC-V Single-Cycle Processor Datapath: Extending Instructions · Sarah Harris · 15 min
```

By the end of this lesson you can send `or x4, x5, x6` through the single-cycle datapath, explain why it needs two new muxes (ALUSrc and ResultSrc), and decide which control signals of an instruction are don't cares and which must be exact.

The example is the third instruction of Lecture 19's (Nov 17) program. `x6` holds 10 because the `lw` of [lw through the datapath](#/m7-dp-2) loaded it. The lecture reads x5 = 6 and x6 = 10 and gets 14. It didn't give x4's old value, so this lesson uses 3:

```text
 instruction      or x4, x5, x6          at PC = 0x00001008
 before           x5 = 6   x6 = 10   x4 = 3
 after            x4 = 14              PC = 0x0000100C
```

## Step 1: Two registers in, one register out

An **R-type** instruction does arithmetic on two registers and puts the answer in a third. The word of `or x4, x5, x6` is 0x0062E233:

```text
 Instr = 0x0062E233 = 0000000  00110  00101  110    00100  0110011
 bits                 31:25    24:20  19:15  14:12  11:7   6:0
 field                funct7   rs2    rs1    funct3 rd     op = 51
 value                0        6      5      110    4      R-type
```

rs1 (bits 19:15) and rd (bits 11:7) are where they were in `lw`. rs2 (bits 24:20) is where `sw` kept it. Both read ports are used now: A1 = 5 gives RD1 = x5 = 6, and A2 = 6 gives RD2 = x6 = 10. The ALU gets SrcA = 6 and SrcB = 10, and computes in binary:

```text
   0110   6
 | 1010   10        (bit by bit: 1 if either input has a 1)
 = 1110   14
```

The ALUControl code for `or` is 011, from [Comparing with flags, and SLT](#/m4-alu-4). Where it comes from is Unit 2's job, so for now the check sets it by hand. 14 goes back to the register file's write port, with A3 = rd = 4. The data memory is not used.

Two things differ from `lw`. The ALU's second input is a register (RD2), not the immediate. The value written back is the ALU's answer, not memory data. Steps 2 and 3 fix one each.

```code
title: The three register fields of an R-type
lang: sv
hint: Press Check. The starter takes the destination from the rs2 bits.
hint: rd is in bits 11:7 in every format that has one, rs1 in 19:15, rs2 in 24:20.
hint: `assign A3 = Instr[11:7];`
Write `rtregs`: `A1` is rs1, `A2` is rs2 and `A3` is rd.

~~~starter
module rtregs(input  logic [31:0] Instr,
              output logic [4:0]  A1, A2, A3);
  assign A1 = Instr[19:15];
  assign A2 = Instr[24:20];
  assign A3 = Instr[24:20];
endmodule
~~~
~~~check
logic [31:0] Instr; logic [4:0] A1, A2, A3;
rtregs dut(.Instr(Instr), .A1(A1), .A2(A2), .A3(A3));
initial begin
  Instr = 32'h0062E233; #1
  `CHECK("0062E233 or x4,x5,x6: A1 = 5", A1, 5'd5)
  `CHECK("0062E233 or x4,x5,x6: A2 = 6", A2, 5'd6)
  `CHECK("0062E233 or x4,x5,x6: A3 = 4", A3, 5'd4)
  Instr = 32'h009403B3; #1
  `CHECK("009403B3 add x7,x8,x9: A1 = 8", A1, 5'd8)
  `CHECK("009403B3 add x7,x8,x9: A2 = 9", A2, 5'd9)
  `CHECK("009403B3 add x7,x8,x9: A3 = 7", A3, 5'd7)
  Instr = 32'h40C58533; #1
  `CHECK("40C58533 sub x10,x11,x12: A1 = 11", A1, 5'd11)
  `CHECK("40C58533 sub x10,x11,x12: A2 = 12", A2, 5'd12)
  `CHECK("40C58533 sub x10,x11,x12: A3 = 10", A3, 5'd10)
  $finish;
end
~~~
~~~solution
module rtregs(input  logic [31:0] Instr,
              output logic [4:0]  A1, A2, A3);
  assign A1 = Instr[19:15];
  assign A2 = Instr[24:20];
  assign A3 = Instr[11:7];
endmodule
~~~
```

```quiz
In the datapath for `or x4, x5, x6`, one wire carries a value that nothing uses. Which one?

- [x] ImmExt: an R-type word has no immediate, so that wire's value goes nowhere.
- [ ] RD2, because `or` can get everything it needs from rs1 and from the opcode alone. :: `or` computes x5 | x6, so it needs both registers. RD2 is x6, its second operand.
- [ ] ALUResult, because the register file gets its data straight from the memory. :: The result of `or` is the ALU's answer. It's the value that gets written back to x4.
- [ ] RD1, because the ALU only needs the second register and the immediate field. :: RD1 is x5, the first operand of `or`.

> The `extend` unit still produces something from bits 31:7, because it is just wires and gates that never turn off. But the word of an R-type has no constant in it, so that number is garbage, and `or` must not use it. That is why `ImmSrc` can be any value for an R-type (Step 4).
```

## Step 2: ALUSrc: a mux for the ALU's second input

In `lw` and `sw`, the extend unit's output was wired straight into the ALU's SrcB. Now SrcB must sometimes be RD2. Why not wire both to SrcB? Two outputs tied to one wire would fight, as in the short of [The transistor is a switch](#/m1-cmos-1): one drives 1 and the other drives 0, and the wire ends up somewhere in between. A wire needs one driver, so a **mux** ([Multiplexers](#/m2-block-1)) picks which source drives it. Its select is the new control signal **ALUSrc**:

```text
              +-----+
 RD2 -------> | 0   |
              | mux |----> SrcB ----> ALU
 ImmExt ----> | 1   |
              +-----+
                 ^ ALUSrc
```

`ALUSrc = 0` selects RD2 (R-type, `or`). `ALUSrc = 1` selects ImmExt (`lw`, `sw`). RD2 also keeps its other job as `WriteData`, because one wire can feed many inputs.

Trace: for `or x4, x5, x6`, ALUSrc = 0, so SrcB = RD2 = 10. For `lw x6, -4(x9)`, ALUSrc = 1, so SrcB = ImmExt = 0xFFFFFFFC.

```code
title: The ALU's second input
lang: sv
hint: Press Check. The starter always passes RD2, so the loads and stores fail.
hint: A 2-way mux: ALUSrc = 1 picks ImmExt, ALUSrc = 0 picks RD2.
hint: `assign SrcB = ALUSrc ? ImmExt : RD2;`
Write `pick_srcb`: `SrcB` is `ImmExt` when `ALUSrc` is 1, and `RD2` when `ALUSrc` is 0.

~~~starter
module pick_srcb(input  logic        ALUSrc,
                 input  logic [31:0] RD2, ImmExt,
                 output logic [31:0] SrcB);
  assign SrcB = RD2;
endmodule
~~~
~~~check
logic ALUSrc; logic [31:0] RD2, ImmExt, SrcB;
pick_srcb dut(.ALUSrc(ALUSrc), .RD2(RD2), .ImmExt(ImmExt), .SrcB(SrcB));
initial begin
  RD2 = 32'd10; ImmExt = 32'hFFFFFFFC;
  ALUSrc = 0; #1 `CHECK("or x4,x5,x6 (ALUSrc=0): SrcB = RD2 = 10", SrcB, 32'd10)
  ALUSrc = 1; #1 `CHECK("lw x6,-4(x9) (ALUSrc=1): SrcB = ImmExt = -4", SrcB, 32'hFFFFFFFC)
  RD2 = 32'hCAFE0001; ImmExt = 32'h00000008;
  ALUSrc = 1; #1 `CHECK("sw x6,8(x9) (ALUSrc=1): SrcB = 8", SrcB, 32'h00000008)
  ALUSrc = 0; #1 `CHECK("ALUSrc=0: all 32 bits of RD2", SrcB, 32'hCAFE0001)
  $finish;
end
~~~
~~~solution
module pick_srcb(input  logic        ALUSrc,
                 input  logic [31:0] RD2, ImmExt,
                 output logic [31:0] SrcB);
  assign SrcB = ALUSrc ? ImmExt : RD2;
endmodule
~~~
```

```quiz
Give ALUSrc for `lw`, `sw` and `or`, in that order, as three digits. For example, 000 would mean all three pick RD2.

= 110
hint: Which of the three instructions has an immediate in its word?
hint: `lw` and `sw` both add an offset, so both use the immediate. `or` uses two registers.

> `lw x6, -4(x9)` adds an offset: ALUSrc = 1. `sw x6, 8(x9)` adds an offset too: ALUSrc = 1. `or` uses its two registers: ALUSrc = 0. So 110.
```

## Step 3: ResultSrc: a mux for the value written back

The same problem appears at the register file's write data input `din` (WD3). For `lw` it came from memory (ReadData). For `or` it must be the ALU's answer. A mux again, with a new select **ResultSrc**:

```text
              +-----+
 ALUResult -> | 0   |
              | mux |----> Result ----> register file din (WD3)
 ReadData --> | 1   |
              +-----+
                 ^ ResultSrc
```

`ResultSrc = 0` picks ALUResult (R-type). `ResultSrc = 1` picks ReadData (`lw`). This is the slides' one-bit version, before `jal` needs a third input. The wire is now called `Result`. (If you rewatch Lecture 19, the instructor once says "the result source should be one" for the `or` while summing up. That is a slip: the slide and his own "zero for the ALU" a minute earlier both give 0.)

Trace `or x4, x5, x6`: ALUResult = 14, ResultSrc = 0, so Result = 14 and x4 gets 14 at the edge. Trace `lw x6, -4(x9)`: ALUResult = 0x2000 (an address), ReadData = 10, ResultSrc = 1, so Result = 10.

```code
title: What gets written back
lang: sv
hint: Press Check. The starter always writes the ALU's answer, so a load would store its address instead of its data.
hint: ResultSrc = 1 picks ReadData, ResultSrc = 0 picks ALUResult.
hint: `assign Result = ResultSrc ? ReadData : ALUResult;`
Write `pick_result`: `Result` is `ReadData` when `ResultSrc` is 1, and `ALUResult` when `ResultSrc` is 0.

~~~starter
module pick_result(input  logic        ResultSrc,
                   input  logic [31:0] ALUResult, ReadData,
                   output logic [31:0] Result);
  assign Result = ALUResult;
endmodule
~~~
~~~check
logic ResultSrc; logic [31:0] ALUResult, ReadData, Result;
pick_result dut(.ResultSrc(ResultSrc), .ALUResult(ALUResult), .ReadData(ReadData), .Result(Result));
initial begin
  ALUResult = 32'd14; ReadData = 32'hFFFF0000;
  ResultSrc = 0; #1 `CHECK("or x4,x5,x6 (ResultSrc=0): Result = ALUResult = 14", Result, 32'd14)
  ALUResult = 32'h00002000; ReadData = 32'd10;
  ResultSrc = 1; #1 `CHECK("lw x6,-4(x9) (ResultSrc=1): Result = ReadData = 10", Result, 32'd10)
  ResultSrc = 0; #1 `CHECK("ResultSrc=0 with ALUResult=0x2000", Result, 32'h00002000)
  ALUResult = 32'h12345678; ReadData = 32'h9ABCDEF0;
  ResultSrc = 1; #1 `CHECK("ResultSrc=1: all 32 bits of ReadData", Result, 32'h9ABCDEF0)
  $finish;
end
~~~
~~~solution
module pick_result(input  logic        ResultSrc,
                   input  logic [31:0] ALUResult, ReadData,
                   output logic [31:0] Result);
  assign Result = ResultSrc ? ReadData : ALUResult;
endmodule
~~~
```

```quiz
What are ResultSrc for `lw`, `sw` and `or`, and why is the one for `sw` shown as X (any value)?

- [ ] lw 1, sw 1, or 0: a store also touches memory, so it takes the value memory gives. :: A store reads no memory data. It sends WriteData to memory, and nothing is written back.
- [ ] lw 1, sw 0, or 0: a store has no data to write back, so it must pick the zero input. :: Neither mux input is "zero". Both inputs always carry a value, so a store must pick one or the other, and which doesn't matter.
- [x] lw 1, or 0, and sw either: its RegWrite = 0, so Result never reaches a register.
- [ ] lw 1, or 0, and sw 1, because a store has to leave the register file's input untouched. :: Choosing 1 doesn't leave the input untouched. The register file's din still gets a value. Only RegWrite = 0 stops the write.

> Result only matters when RegWrite = 1. A store has RegWrite = 0, so both mux inputs are equally harmless, and the table shows X. The lecture's wording for the choice was "I will leave that as a free choice later".
```

## Step 4: Don't cares

An **X** in the control table is a **don't care**: a signal whose value cannot change what the instruction does ([Don't cares](#/m2-kmap-3)). ResultSrc for `sw` is one. ImmSrc for `or` is another: ImmExt only reaches the SrcB mux's input 1, and ALUSrc = 0 doesn't select it.

This is the rule from [More instructions from one mux](#/m5-cpu-2): a don't-care bit can only reach an input that nothing selects. Not every unused-looking signal qualifies. `MemWrite` for `or` is **not** a don't care. The memory gets its write enable from MemWrite, and WriteData is RD2 (always there) and the address is ALUResult = 14. A MemWrite = 1 would store 10 at address 14, which is silent corruption. The same holds for RegWrite, and for SimpleCPU's STORE, which needed `wA = 0` ([LOAD, STORE and the output register](#/m5-cpu-3)). A write enable acts at the clock edge and is never a don't care.

Here are the signals of `or x4, x5, x6`: **RegWrite = 1**, **MemWrite = 0**, **ALUSrc = 0**, **ResultSrc = 0**, **ALUControl = 011**, ImmSrc = X. The code below sets them. The check ignores ImmSrc.

```code
title: The control signals of an or
lang: sv
hint: Press Check. The starter sets the signals of a `lw`.
hint: `or` writes a register (RegWrite 1) and not memory (MemWrite 0). Its SrcB is a register and its result comes from the ALU. The ALU's code for or is 011.
hint: `RegWrite = 1; MemWrite = 0; ALUSrc = 0; ResultSrc = 0; ALUControl = 3'b011;`
Write `or_signals` with fixed outputs for the instruction `or`. Set `ImmSrc` to anything.

~~~starter
module or_signals(output logic       RegWrite, MemWrite, ALUSrc, ResultSrc, ImmSrc,
                  output logic [2:0] ALUControl);
  assign RegWrite = 1'b1;
  assign MemWrite = 1'b0;
  assign ALUSrc = 1'b1;
  assign ResultSrc = 1'b1;
  assign ImmSrc = 1'b0;
  assign ALUControl = 3'b000;
endmodule
~~~
~~~check
logic RegWrite, MemWrite, ALUSrc, ResultSrc, ImmSrc; logic [2:0] ALUControl;
or_signals dut(.RegWrite(RegWrite), .MemWrite(MemWrite), .ALUSrc(ALUSrc),
               .ResultSrc(ResultSrc), .ImmSrc(ImmSrc), .ALUControl(ALUControl));
initial begin
  #1
  `CHECK("or: RegWrite = 1 (x4 is written)", RegWrite, 1'b1)
  `CHECK("or: MemWrite = 0 (never a don't care)", MemWrite, 1'b0)
  `CHECK("or: ALUSrc = 0 (SrcB is RD2)", ALUSrc, 1'b0)
  `CHECK("or: ResultSrc = 0 (write the ALU's answer)", ResultSrc, 1'b0)
  `CHECK("or: ALUControl = 011", ALUControl, 3'b011)
  $finish;
end
~~~
~~~solution
module or_signals(output logic       RegWrite, MemWrite, ALUSrc, ResultSrc, ImmSrc,
                  output logic [2:0] ALUControl);
  assign RegWrite = 1'b1;
  assign MemWrite = 1'b0;
  assign ALUSrc = 1'b0;
  assign ResultSrc = 1'b0;
  assign ImmSrc = 1'b0;       // a don't care for an R-type: any value works
  assign ALUControl = 3'b011;
endmodule
~~~
```

```quiz
Which control signal can take any value for `or x4, x5, x6` without changing the result?

- [ ] RegWrite, because the ALU computes the answer whether or not that answer is written. :: With RegWrite = 0, x4 would never receive 14, and the instruction would do nothing.
- [x] ImmSrc, because ImmExt reaches only the SrcB input that ALUSrc = 0 doesn't select.
- [ ] MemWrite, because an R-type instruction never needs the data memory's address for anything. :: MemWrite = 1 would store RD2 into memory at address ALUResult at the edge. A write enable is never a don't care.
- [ ] ALUSrc, because RD2 and ImmExt are both on hand to the ALU at the same moment. :: ALUSrc decides which of them reaches the ALU. If it picked the garbage immediate, the answer would be wrong.

> A signal is a don't care only if its value can never reach anything that matters. ImmSrc changes ImmExt, which feeds only the mux input that is not selected. MemWrite, RegWrite and ALUSrc each change what is written or what the ALU computes.
```

## Step 5: Put it together: the execute and write-back slice

Here is the datapath of `or x4, x5, x6` with every wire at its value, just before edge 2:

```text
                                  Instr = 0x0062E233
     RD1 = x5 = 6 -------------------------------------> SrcA = 6 ---+
                                                                       v
     RD2 = x6 = 10 --+--> mux ALUSrc=0 --> SrcB = 10 ----------->  ALU or 011 --> ALUResult = 14
                     |      ^                                                        |
                     |   ImmExt (garbage, unused)                                    +--> mux ResultSrc=0 --> Result = 14
                     +--> WriteData = 10 (data memory MemWrite = 0, nothing stored)  |       ReadData (unused)
                                                                                     v
                                          register file: A3 = 4, din = 14, RegWrite = 1  --> at edge 2: x4 <- 14
 PCPlus4 = 0x0000100C waiting at the PC register: at edge 2, PC <- 0x100C
```

Now one slice with the SrcB mux, the ALU, the Zero flag and the result mux. The ALU is the `alu` from [Comparing with flags, and SLT](#/m4-alu-4), given as finished code with the same 3-bit codes (`000` add, `001` subtract, `010` AND, `011` OR). It has no Zero output: you add it with `~|ALUResult`, as in [The flags N, Z, C and V](#/m4-alu-3).

```quiz
`sub x10, x11, x11` runs with both operands equal, so ALUControl = 001 and ALUResult = 0. What does the Zero flag of the slice below output, and what is `Zero` for `or x1, x2, x3` when x2 = 6 and x3 = 10?

- [ ] Zero = 1 for the `sub`, and also 1 for the `or`, because both results are small. :: Zero says only that the result is exactly 0. 14 is not 0.
- [ ] Zero = 0 for the `sub`, and 0 for the `or`, because Zero only matters for branches. :: The Zero wire is always computed. A `sub` that gives 0 makes it 1, even though only branches look at it.
- [x] Zero = 1 for the `sub` (the result is 0) and 0 for the `or` (6 | 10 = 14, not 0).
- [ ] Zero = 0 for the `sub`, and 1 for the `or`, because Zero is 1 when the inputs differ. :: Zero looks at the result, not the inputs. Equal inputs to a subtract give a result of 0, so Zero = 1.

> Zero = ~|ALUResult is 1 exactly when every bit of the result is 0. Two equal numbers subtract to 0, so a subtract is how a processor tests equality. `beq` uses exactly that (next lesson).
```

```code
title: The execute and write-back slice
lang: sv
hint: Press Check. The starter drives every output with 0.
hint: Pick SrcB with ALUSrc, run `alu #(32)` on SrcA = RD1 and SrcB, make Zero with `~|ALUResult`, and pick Result with ResultSrc.
hint: `assign SrcB = ALUSrc ? ImmExt : RD2;` then `alu #(32) u(.a(RD1), .b(SrcB), .alucontrol(ALUControl), .result(ALUResult));` then `assign Zero = ~|ALUResult;` and `assign Result = ResultSrc ? ReadData : ALUResult;`
Finish `exec_stage`. The `alu` is given. Its outputs are `ALUResult`, `Zero` and `Result`.

~~~starter
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule

module exec_stage(input  logic [31:0] RD1, RD2, ImmExt, ReadData,
                  input  logic        ALUSrc, ResultSrc,
                  input  logic [2:0]  ALUControl,
                  output logic [31:0] ALUResult, Result,
                  output logic        Zero);
  assign ALUResult = 32'd0;
  assign Result = 32'd0;
  assign Zero = 1'b0;
endmodule
~~~
~~~check
logic [31:0] RD1, RD2, ImmExt, ReadData, ALUResult, Result;
logic ALUSrc, ResultSrc, Zero; logic [2:0] ALUControl;
exec_stage dut(.RD1(RD1), .RD2(RD2), .ImmExt(ImmExt), .ReadData(ReadData),
               .ALUSrc(ALUSrc), .ResultSrc(ResultSrc), .ALUControl(ALUControl),
               .ALUResult(ALUResult), .Result(Result), .Zero(Zero));
initial begin
  // lw x6,-4(x9): address 0x2004 + (-4), the data comes back from memory
  RD1 = 32'h00002004; RD2 = 32'd99; ImmExt = 32'hFFFFFFFC; ReadData = 32'd10;
  ALUSrc = 1; ALUControl = 3'b000; ResultSrc = 1; #1
  `CHECK("lw x6,-4(x9): ALUResult = 0x2000", ALUResult, 32'h00002000)
  `CHECK("lw x6,-4(x9): Result = ReadData = 10", Result, 32'd10)
  `CHECK("lw x6,-4(x9): Zero = 0", Zero, 1'b0)
  // sw x6,8(x9): the address, RD2 is the data (not used here)
  RD1 = 32'h00002004; RD2 = 32'd10; ImmExt = 32'd8; ReadData = 32'd0;
  ALUSrc = 1; ALUControl = 3'b000; ResultSrc = 0; #1
  `CHECK("sw x6,8(x9): ALUResult = 0x200C", ALUResult, 32'h0000200C)
  // or x4,x5,x6: 6 | 10
  RD1 = 32'd6; RD2 = 32'd10; ImmExt = 32'hFFFFFFFF; ReadData = 32'hAAAAAAAA;
  ALUSrc = 0; ALUControl = 3'b011; ResultSrc = 0; #1
  `CHECK("or x4,x5,x6: ALUResult = 14", ALUResult, 32'd14)
  `CHECK("or x4,x5,x6: Result = 14", Result, 32'd14)
  `CHECK("or x4,x5,x6: Zero = 0", Zero, 1'b0)
  // sub with equal operands: Zero = 1
  RD1 = 32'd14; RD2 = 32'd14; ImmExt = 32'd5; ReadData = 32'd0;
  ALUSrc = 0; ALUControl = 3'b001; ResultSrc = 0; #1
  `CHECK("sub 14 - 14: ALUResult = 0", ALUResult, 32'd0)
  `CHECK("sub 14 - 14: Zero = 1", Zero, 1'b1)
  RD1 = 32'h00002004; RD2 = 32'd0; ImmExt = 32'hFFFFFFFC; ReadData = 32'd0;
  ALUSrc = 1; ALUControl = 3'b000; ResultSrc = 1; #1
  `CHECK("lw of a 0 word: Zero looks at ALUResult (0x2000), not Result", Zero, 1'b0)
  RD1 = 32'd14; RD2 = 32'd14; ReadData = 32'd5;
  ALUSrc = 0; ALUControl = 3'b001; ResultSrc = 1; #1
  `CHECK("sub 14 - 14 with ResultSrc = 1: Zero = 1 even though Result = 5", Zero, 1'b1)
  RD1 = 32'd14; RD2 = 32'd6; ResultSrc = 0; #1
  `CHECK("sub 14 - 6: ALUResult = 8", ALUResult, 32'd8)
  `CHECK("sub 14 - 6: Zero = 0", Zero, 1'b0)
  $finish;
end
~~~
~~~solution
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule

module exec_stage(input  logic [31:0] RD1, RD2, ImmExt, ReadData,
                  input  logic        ALUSrc, ResultSrc,
                  input  logic [2:0]  ALUControl,
                  output logic [31:0] ALUResult, Result,
                  output logic        Zero);
  logic [31:0] SrcB;
  assign SrcB = ALUSrc ? ImmExt : RD2;
  alu #(32) u(.a(RD1), .b(SrcB), .alucontrol(ALUControl), .result(ALUResult));
  assign Zero = ~|ALUResult;
  assign Result = ResultSrc ? ReadData : ALUResult;
endmodule
~~~
```

The next lesson, [beq: choosing the next PC](#/m7-dp-5), uses this Zero flag, and adds the last piece: the PC choosing between PC + 4 and a branch target.

## Recap

- An R-type reads rs1 and rs2 and writes rd, with the ALU in between. The immediate is not used.
- ALUSrc picks the ALU's second input: 0 for RD2 (R-type), 1 for ImmExt (`lw`, `sw`). A wire can't have two drivers, so a mux is needed.
- ResultSrc picks what is written back: 0 for ALUResult (R-type), 1 for ReadData (`lw`) in the one-bit version.
- A don't care is a signal that can't reach anything that matters (ImmSrc for `or`, ResultSrc for `sw`). Write enables are never don't cares, because they act at the clock edge.
- `or x4, x5, x6` has RegWrite = 1, MemWrite = 0, ALUSrc = 0, ResultSrc = 0, ALUControl = 011. It computes 6 | 10 = 14.
