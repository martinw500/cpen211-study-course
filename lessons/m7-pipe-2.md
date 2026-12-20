# Pipeline registers

```video
UZdURUwQMmk | DDCA Ch7 - Part 13: Pipelined Processor · Sarah Harris · 11 min
```

By the end of this lesson you can cut the single-cycle datapath into five stages with pipeline registers, name each signal by its stage, and fix the two timing bugs that the pipelined datapath has until you do: the destination register must travel with its instruction, and the register file writes on the falling edge.

[Overlapping instructions](#/m7-pipe-1) showed *why* five instructions can be in flight. This lesson builds the hardware that holds them apart. A **pipeline register** is a bank of flip-flops that sits between two stages. At each rising edge it copies everything the stage before it produced, and it holds those values steady for the whole next cycle while the stage after it works on them.

## Step 1: Four registers cut the datapath

The pipelined processor is the single-cycle circuit with four banks of flip-flops added:

```figure
circuit
Four new registers cut the datapath into five stages. Press Next to follow one instruction.
pc = [PC]
im = [instr / mem] pc
fd = REG im {F|D}
rf = [regs] fd r
de = REG rf {D|E}
alu = [ALU] de
em = REG alu {E|M}
dm = [data / mem] em
mw = REG dm {M|W}
r = [mux] mw
label pc ""
label fd ""
label de ""
label em ""
label mw ""
label r ""
step pc im | <b>Fetch.</b> The PC picks the instruction. It stops at the F|D register.
step fd rf | <b>Decode.</b> Read the registers, extend the immediate, make the control signals.
step de alu | <b>Execute.</b> The ALU works.
step em dm | <b>Memory.</b> Read or write the data memory.
step mw r rf | <b>Writeback.</b> The result mux picks, and the register file stores the value.
```

This is [Synchronous design](#/m3-reg-2) at work: registers are barriers, and every register on a path adds one cycle. A value needs one edge to cross each barrier, so from the instruction memory to the register file takes four extra edges. The clock period now only has to fit the slowest *stage*, not the whole path.

There is no register after Writeback. The PC is the register before Fetch, and the register file is the register after Writeback: it stores the result and keeps it. The lecture: "the register file itself is the pipeline register."

Here are the first three instructions of Lecture 19's program, one fetch per cycle. The `F|D` register (its output is `InstrD`) always holds the instruction one fetch behind:

```text
 cycle   PCF          InstrF (memory output)               InstrD (the F|D register)
   1     0x00001000   0xFFC4A303  lw x6, -4(x9)            (nothing fetched before it)
   2     0x00001004   0x0064A423  sw x6, 8(x9)             0xFFC4A303  (loaded at the edge before cycle 2)
   3     0x00001008   0x0062E233  or x4, x5, x6            0x0064A423
```

The suffix says where a signal lives: PCF is the PC in Fetch, InstrD is the instruction in Decode, and so on. The same instruction gets a different name in each stage. Decode needs three things from Fetch: the instruction, its PC (for the branch target), and PC + 4 (which `jal` writes into rd, as in [Adding addi and jal](#/m7-ctrl-3)).

```code
title: The Fetch-to-Decode register
lang: sv
hint: Press Check. The starter registers `InstrD` but passes the other two through as plain wires, so they change in the middle of the cycle.
hint: All three outputs must be flip-flops that load at the rising edge. Put all three assignments in the `always_ff`.
hint: `always_ff @(posedge clk) begin InstrD <= InstrF; PCD <= PCF; PCPlus4D <= PCPlus4F; end`
Write `fd_reg`: at each rising edge, `InstrD`, `PCD` and `PCPlus4D` load `InstrF`, `PCF` and `PCPlus4F`. Between edges they must not change.

~~~starter
module fd_reg(input  logic        clk,
              input  logic [31:0] InstrF, PCF, PCPlus4F,
              output logic [31:0] InstrD, PCD, PCPlus4D);
  always_ff @(posedge clk)
    InstrD <= InstrF;
  assign PCD = PCF;
  assign PCPlus4D = PCPlus4F;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [31:0] InstrF, PCF, PCPlus4F, InstrD, PCD, PCPlus4D;
fd_reg dut(.clk(clk), .InstrF(InstrF), .PCF(PCF), .PCPlus4F(PCPlus4F),
           .InstrD(InstrD), .PCD(PCD), .PCPlus4D(PCPlus4D));
initial begin
  InstrF = 32'hFFC4A303; PCF = 32'h1000; PCPlus4F = 32'h1004;
  @(posedge clk); #1
  InstrF = 32'h0064A423; PCF = 32'h1004; PCPlus4F = 32'h1008;
  #1 `CHECK("cycle 2: InstrD = the lw fetched in cycle 1", InstrD, 32'hFFC4A303)
     `CHECK("cycle 2: PCD = 0x1000", PCD, 32'h1000)
     `CHECK("cycle 2: PCPlus4D = 0x1004", PCPlus4D, 32'h1004)
  #6 `CHECK("late in cycle 2, InstrF has changed but no edge yet: InstrD", InstrD, 32'hFFC4A303)
     `CHECK("late in cycle 2: PCD", PCD, 32'h1000)
     `CHECK("late in cycle 2: PCPlus4D", PCPlus4D, 32'h1004)
  @(posedge clk); #1
  InstrF = 32'h0062E233; PCF = 32'h1008; PCPlus4F = 32'h100C;
  #1 `CHECK("cycle 3: InstrD = the sw fetched in cycle 2", InstrD, 32'h0064A423)
     `CHECK("cycle 3: PCD = 0x1004", PCD, 32'h1004)
     `CHECK("cycle 3: PCPlus4D = 0x1008", PCPlus4D, 32'h1008)
  $finish;
end
~~~
~~~solution
module fd_reg(input  logic        clk,
              input  logic [31:0] InstrF, PCF, PCPlus4F,
              output logic [31:0] InstrD, PCD, PCPlus4D);
  always_ff @(posedge clk) begin
    InstrD   <= InstrF;
    PCD      <= PCF;
    PCPlus4D <= PCPlus4F;
  end
endmodule
~~~
```

```quiz
There are pipeline registers between the stages but none after Writeback. Why is none needed there?

- [ ] Writeback has no logic in it, so there is no delay in that stage that a register could ever cut. :: Registers separate stages so the clock can be fast. Writeback's path (result mux, then the register file's setup time) still needs a barrier before it.
- [ ] The next instruction needs the result immediately, so it can't afford to wait a whole cycle inside a register. :: The result does wait: the register file loads it at the edge. A later instruction reads it from there.
- [ ] The PC does the job of the last pipeline register, holding the value for the following cycle. :: The PC is the register before Fetch. It holds the address of the next instruction and has nothing to do with results.
- [x] The register file already stores the value at the edge and keeps it, so it is the register after W.

> Every other stage hands its results to the next stage through a bank of flip-flops. After Writeback the result goes into the destination register, which is a flip-flop too, so a bank of copies would only hold the same value twice.
```

## Step 2: One instruction, a different name in each stage

Every signal that an instruction needs later has to be copied forward through each pipeline register. The stage letter changes at each copy. The destination register is the clearest example. Its number is in `Instr[11:7]`, and it is needed in Writeback, three stages after Decode. So `RdD` goes into `RdE`, then `RdM`, then `RdW`.

Here is a short run of independent instructions. Each row shows which register number every stage holds in the cycle:

```text
 I1  lw  x6,  -4(x9)         fetched in cycle 1
 I2  add x7,  x11, x12       fetched in cycle 2
 I3  or  x4,  x13, x14       fetched in cycle 3
 I4  sub x8,  x15, x16       fetched in cycle 4
 I5  and x10, x17, x18       fetched in cycle 5

 cycle   in D        in E        in M        in W
         RdD         RdE         RdM         RdW
   4     I3: 4       I2: 7       I1: 6       (nothing yet)
```

Within one cycle the four names hold four *different* instructions' numbers. The names mark whose rd it is, which is the instruction currently in that stage.

```code
title: Carry rd down the pipeline
lang: sv
hint: Press Check. The starter makes `RdE`, `RdM` and `RdW` copies of `RdD` straight away, with no registers.
hint: Three registers in a chain. At each edge `RdE` loads `RdD`, `RdM` loads `RdE` and `RdW` loads `RdM`.
hint: `always_ff @(posedge clk) begin RdE <= RdD; RdM <= RdE; RdW <= RdM; end`
Write `rd_chain`: at each rising edge `RdE` takes the old `RdD`, `RdM` takes the old `RdE`, and `RdW` takes the old `RdM`.

~~~starter
module rd_chain(input  logic       clk,
                input  logic [4:0] RdD,
                output logic [4:0] RdE, RdM, RdW);
  assign RdE = RdD;
  assign RdM = RdD;
  assign RdW = RdD;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [4:0] RdD, RdE, RdM, RdW;
rd_chain dut(.clk(clk), .RdD(RdD), .RdE(RdE), .RdM(RdM), .RdW(RdW));
initial begin
  RdD = 5'd6;                           // I1 (rd 6) is in Decode
  @(posedge clk); #1 RdD = 5'd7;
  `CHECK("one edge after: RdE = 6 (I1)", RdE, 5'd6)
  @(posedge clk); #1 RdD = 5'd4;
  `CHECK("two edges after: RdE = 7, RdM = 6", {RdE, RdM}, {5'd7, 5'd6})
  @(posedge clk); #1 RdD = 5'd8;
  `CHECK("three edges after: RdE = 4, RdM = 7, RdW = 6", {RdE, RdM, RdW}, {5'd4, 5'd7, 5'd6})
  @(posedge clk); #1 RdD = 5'd10;
  `CHECK("four edges after: RdW = 7, RdM = 4, RdE = 8", {RdE, RdM, RdW}, {5'd8, 5'd4, 5'd7})
  #6 `CHECK("late in the cycle RdD has changed, the chain has not", {RdE, RdM, RdW}, {5'd8, 5'd4, 5'd7})
  $finish;
end
~~~
~~~solution
module rd_chain(input  logic       clk,
                input  logic [4:0] RdD,
                output logic [4:0] RdE, RdM, RdW);
  always_ff @(posedge clk) begin
    RdE <= RdD;
    RdM <= RdE;
    RdW <= RdM;
  end
endmodule
~~~
```

```quiz
Use the table's program. Cycle 5 is the next row: every instruction moves one stage on, I1 reaches W, and I5 is fetched. In cycle 5, what number is `RdE`? Type the register number in decimal.

= 4
hint: Which instruction is in the Execute stage in cycle 5? I1 was in Memory in cycle 4, so it is in Writeback now. The one that was in D in cycle 4 has moved to E.
hint: In cycle 4, I3 (`or x4, ...`) was in D.

> In cycle 5 the stages hold I1 in W, I2 in M, I3 in E, I4 in D and I5 in F. `RdE` is the rd of the instruction in E, which is I3, `or x4, x13, x14`: RdE = 4. At the same moment `RdD` = 8 (I4's `sub x8`), `RdM` = 7 and `RdW` = 6.
```

## Step 3: Bug one: the write must use RdW

Look at where the register file's write address comes from. In the single-cycle processor it was `Instr[11:7]`, the instruction's own rd, since everything happened in one cycle. A first attempt at a pipeline connects `RdD`, the same wire, to the write address. That is wrong, and the lecture shows why: "we can't write the result yet because the adder is a clock cycle away... what about Rd? We can't use it right now."

Trace the program from the last step. The result of I1's `lw` (the loaded value 10) is ready in Writeback, in cycle 5. In that cycle `RdD` holds I4's rd, which is 8.

```text
 cycle 5:   in W: I1  lw x6   ResultW = 10      RdW = 6
            in D: I4  sub x8                    RdD = 8

 write address = RdD:  x8 <- 10     WRONG: sub's destination gets lw's data, and x6 is never written
 write address = RdW:  x6 <- 10     right: rd travelled with its instruction
```

The fix: the write *data* `ResultW` and the write *address* `RdW` come from the same stage, so they belong to the same instruction. In the code below the control signal that says "write now" (`RegWriteW`) is driven from outside. The next lesson shows it travelling down the pipeline too.

```code
title: Write to the right register
lang: sv
hint: Press Check. The starter writes to `RdD`, the destination of whichever instruction is in Decode.
hint: The data arriving at `din` is `ResultW`, from the Writeback stage. The address must come from the same stage.
hint: `.wsel(RdW)`
`wb_path` holds the rd chain from the last step and the course's `regbank #(5, 32)` from [Register files](#/m4-mem-3) (given). Its ports in the slide's names: `wen` = WE3, `wsel` = A3, `din` = WD3, `asel` = A1, `qa` = RD1. Fix the write address so that `ResultW` goes to the register of the instruction that is in Writeback. The check runs the program above and reads registers back with `asel`.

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

module rd_chain(input  logic       clk,
                input  logic [4:0] RdD,
                output logic [4:0] RdE, RdM, RdW);
  always_ff @(posedge clk) begin
    RdE <= RdD;
    RdM <= RdE;
    RdW <= RdM;
  end
endmodule

module wb_path(input  logic        clk, RegWriteW,
               input  logic [4:0]  RdD, asel,
               input  logic [31:0] ResultW,
               output logic [31:0] qa);
  logic [4:0] RdE, RdM, RdW;
  logic [31:0] unused;
  rd_chain ch(.clk(clk), .RdD(RdD), .RdE(RdE), .RdM(RdM), .RdW(RdW));
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(RegWriteW), .wsel(RdD), .din(ResultW),
                                .asel(asel), .bsel(5'd0), .qa(qa), .qb(unused));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic RegWriteW; logic [4:0] RdD, asel; logic [31:0] ResultW, qa;
wb_path dut(.clk(clk), .RegWriteW(RegWriteW), .RdD(RdD), .asel(asel), .ResultW(ResultW), .qa(qa));
initial begin
  RegWriteW = 0; ResultW = 32'd0; asel = 5'd0; RdD = 5'd0;     // cycle 1: I1 is being fetched
  @(posedge clk); #1 RdD = 5'd6;                                // cycle 2: I1 lw x6 in D
  @(posedge clk); #1 RdD = 5'd7;                                // cycle 3: I2 add x7 in D
  @(posedge clk); #1 RdD = 5'd4;                                // cycle 4: I3 or x4 in D
  @(posedge clk); #1 RdD = 5'd8; RegWriteW = 1; ResultW = 32'd10;   // cycle 5: I4 sub x8 in D, I1 in W
  @(posedge clk); #1 RdD = 5'd10; ResultW = 32'd48;             // cycle 6: I5 in D, I2 add x7 in W
  asel = 5'd6; #1 `CHECK("after cycle 5: x6 = 10, the lw result", qa, 32'd10)
  asel = 5'd8; #1 `CHECK_TRUE("after cycle 5: x8 (the sub in Decode) was not written with 10", qa !== 32'd10, "x8 was written with I1's result")
  @(posedge clk); #1 RdD = 5'd0; ResultW = 32'h99;              // cycle 7: I3 or x4 in W, with RegWriteW = 0 below
  RegWriteW = 0;
  asel = 5'd7; #1 `CHECK("after cycle 6: x7 = 48, the add result", qa, 32'd48)
  @(posedge clk); #1
  asel = 5'd4; #1 `CHECK_TRUE("after cycle 7 with RegWriteW = 0: x4 not written", qa !== 32'h99, "x4 was written although RegWriteW = 0")
  asel = 5'd10; #1 `CHECK_TRUE("x10 (I5, in Decode in cycle 6) is not written by anyone yet", qa !== 32'd48, "x10 got the add result")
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

module rd_chain(input  logic       clk,
                input  logic [4:0] RdD,
                output logic [4:0] RdE, RdM, RdW);
  always_ff @(posedge clk) begin
    RdE <= RdD;
    RdM <= RdE;
    RdW <= RdM;
  end
endmodule

module wb_path(input  logic        clk, RegWriteW,
               input  logic [4:0]  RdD, asel,
               input  logic [31:0] ResultW,
               output logic [31:0] qa);
  logic [4:0] RdE, RdM, RdW;
  logic [31:0] unused;
  rd_chain ch(.clk(clk), .RdD(RdD), .RdE(RdE), .RdM(RdM), .RdW(RdW));
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(RegWriteW), .wsel(RdW), .din(ResultW),
                                .asel(asel), .bsel(5'd0), .qa(qa), .qb(unused));
endmodule
~~~
```

```quiz
The design writes to `RdD`. In the program above, which register number would receive `I2`'s `add` result (48) in cycle 6, when I2 is in Writeback? Type the register number in decimal.

= 10
hint: In cycle 6, which instruction is in Decode? I2 was fetched in cycle 2, so I5 (fetched in cycle 5) is one stage behind I4.
hint: I2 is in W in cycle 6. I3 is in M, I4 in E, I5 in D. What is I5's rd?

> In cycle 6 the stages hold I2 in W, I3 in M, I4 in E, I5 in D and I6 in F. The buggy design uses RdD, which is I5's rd: `and x10`. It writes 48 into x10 and never writes x7. With `RdW` = 7 the result goes to the register it was meant for.
```

## Step 4: Bug two: the register file writes in the first half

One more mismatch remains. Suppose an instruction in Decode reads a register that the instruction in Writeback is writing in the *same cycle*. For example `lw x6` is in W in cycle 5, and the instruction in D reads x6. With the register file you know from [Register files](#/m4-mem-3), a write happens at the rising edge, and a read in the same cycle "sees the old value until the edge". The reader would get x6's old value (3), and the instruction would go on with stale data.

The textbook's fix is a trick: write in the *first half* of the cycle and read in the *second half*. It is done by clocking the register file's write on the **falling** edge, which is in the middle of the cycle:

```text
 time in cycle 5       what happens
 rising edge           the M|W register loads: RdW = 6, ResultW = 10
 first half            x6 still holds 3
 falling edge          x6 <- 10  (RegWriteW = 1, address RdW)
 second half           the instruction in D reads x6 and sees 10
 next rising edge      the D|E register keeps that 10
```

This is the one exception to the rule from [Flip-flops in SystemVerilog](#/m3-reg-1): "never `negedge`". Lecture 21 says it plainly: "I don't like that solution, but that's one way of making the register file work that way." The instructor calls it "not a good trick in general, but it happens to work here". Everywhere else in this course, every flip-flop uses the rising edge. The module below is named `regfile_neg` so that nobody mistakes it for the normal one.

```code
title: A register file that writes on the falling edge
lang: sv
hint: Press Check. The starter writes on the rising edge, so a read in the second half of the cycle still shows the old value. It also reads register 0 from storage.
hint: Change the clock edge of the write to `negedge clk`. Register 0 must read 0 whatever was written to it: `a1 != 0` selects the stored value.
hint: `always_ff @(negedge clk)` and `assign rd1 = (a1 != 0) ? rf[a1] : 32'b0;`
Write `regfile_neg`: 32 registers of 32 bits, one read port (`a1` to `rd1`) and one write port (`we3`, `a3`, `wd3`). The write happens at the falling edge. Register 0 always reads 0.

~~~starter
module regfile_neg(input  logic        clk, we3,
                   input  logic [4:0]  a1, a3,
                   input  logic [31:0] wd3,
                   output logic [31:0] rd1);
  logic [31:0] rf[31:0];
  always_ff @(posedge clk)
    if (we3) rf[a3] <= wd3;
  assign rd1 = rf[a1];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;       // rising edges at 5, 15, 25, ...; falling edges at 10, 20, 30, ...
logic we3; logic [4:0] a1, a3; logic [31:0] wd3, rd1;
regfile_neg dut(.clk(clk), .we3(we3), .a1(a1), .a3(a3), .wd3(wd3), .rd1(rd1));
initial begin
  we3 = 0; a1 = 5'd24; a3 = 5'd24; wd3 = 32'd0;
  @(posedge clk); #1 we3 = 1; wd3 = 32'd7;               // cycle A: write 7 to x24
  @(posedge clk); #1 wd3 = 32'd42;                       // cycle B: write 42 to x24, and read x24 in the same cycle
  #1 `CHECK("cycle B, first half: x24 still holds the old value 7", rd1, 32'd7)
  #2 `CHECK("cycle B, just before the falling edge: still 7", rd1, 32'd7)
  #2 `CHECK("cycle B, second half: the same-cycle read already sees 42", rd1, 32'd42)
  @(posedge clk); #1 we3 = 0; wd3 = 32'd99;              // cycle C: we3 = 0
  #6 `CHECK("cycle C: we3 = 0, x24 stays 42", rd1, 32'd42)
  @(posedge clk); #1 we3 = 1; a3 = 5'd0; a1 = 5'd0; wd3 = 32'hFFFF;   // cycle D: try to write x0
  #6 `CHECK("cycle D: x0 always reads 0", rd1, 32'd0)
  $finish;
end
~~~
~~~solution
module regfile_neg(input  logic        clk, we3,
                   input  logic [4:0]  a1, a3,
                   input  logic [31:0] wd3,
                   output logic [31:0] rd1);
  logic [31:0] rf[31:0];
  always_ff @(negedge clk)      // write in the first half of the cycle
    if (we3) rf[a3] <= wd3;
  assign rd1 = (a1 != 0) ? rf[a1] : 32'b0;
endmodule
~~~
```

```quiz
The course rule says every flip-flop uses the rising edge. In a pipelined processor with an ordinary rising-edge register file (the one from Register files), `lw x6` is in W in cycle 5 while the instruction in D reads x6 (old value 3, new value 10). What does the reader get, and what does it show?

- [x] 3, the old value: the write only happens at the edge that ends cycle 5, and the trick moves it earlier.
- [ ] 10, because the lw's data is already waiting at the register file's input in that same cycle of the pipeline. :: Data waiting at an input is not stored. The ordinary register file stores it only at the rising edge that ends cycle 5.
- [ ] 10, because a read of a register in the same cycle as its write always sees the newest value. :: That is true only for the falling-edge version. An ordinary register file shows the old value until the edge.
- [ ] Unknown, because reading and writing one register in the same cycle is a race between the two. :: With a rising-edge register the result is well defined: the old value, until the edge.

> This is the same fact as in [Register files](#/m4-mem-3): a register shows its old value until the edge. The pipeline makes it matter, because a write and a read of the same register can fall into the same cycle. Writing in the first half and reading in the second makes the read see the new value, at the price of a design where each of the write and the read has only half a clock period to finish.
```

```quiz
`regfile_neg` fixes the reader that falls in the same cycle as the write. What does it cost, which is why the course rule is "never `negedge`" everywhere else?

- [ ] It needs two copies of every register, one for each half of the cycle, which doubles the storage. :: There is still one set of 32 registers. Only the edge that writes them moves.
- [ ] Register 0 can no longer be read as 0, because a falling-edge write can reach that register. :: The `a1 != 0` rule still holds. Edge choice has nothing to do with it.
- [ ] Every other flip-flop in the processor must also change to the falling edge to stay in step. :: The PC and the pipeline registers keep the rising edge. Only this one register file writes mid-cycle.
- [x] The write has half a cycle to get ResultW to the register file, and the read gets the other half.

> In an ordinary rising-edge design, every path gets one whole period between one edge and the next. Here ResultW has to travel from the rising edge to the falling edge, which is half a period, and the read has half a period more to reach the D|E register's input. Timing gets tighter, and mixing two clock edges makes the design harder to reason about. That is why the course allows it only here.
```

## Step 5: Put it together: a pipeline register with stall and flush

The plain pipeline register from Step 1 always loads. Real pipelines need two more behaviours, previewed here and used in the next unit:

- **Stall**: hold the instruction where it is for a cycle. The register ignores its input and keeps its value, which is an enable input as in [Enable and reset](#/m3-reg-3).
- **Flush**: throw the instruction away. The register loads zero instead. An instruction word of all zeros has opcode 0000000, which matches no row of `main_dec`, so all its write enables are 0: it writes nothing.

The general register is `flopenrc`, with `reset`, `en` (enable) and `clear`. The order of the checks is the same as in that lesson: reset first, then the enable, and only then the choice between loading and clearing. Write it with `else if`, because a second plain `if` could undo the reset, as in [Counters and shift registers with a load](#/m4-seq-1).

A clear takes effect at the next rising edge and **only when `en` is 1**. With `en` = 0 the register holds, even if `clear` = 1. This is how the textbook's `flopenrc` behaves. In the next unit the register is never told to stall and flush in the same cycle, so this order never changes what the processor does, but the register must still have one exact rule.

```text
 edge   reset en clear   d      q after
  1      1    1   0     0xAB    0x00     reset wins
  2      0    1   0     0xAB    0xAB     loads d
  3      0    0   0     0xCD    0xAB     en = 0: holds (a stall)
  4      0    0   1     0xCD    0xAB     en = 0: still holds, the clear is ignored
  5      0    1   1     0xCD    0x00     en = 1, clear = 1: flushed
  6      0    1   0     0xCD    0xCD     loads d again
```

```code
title: One register with load, hold and clear
lang: sv
hint: Press Check. The starter ignores `en` and `clear`, so it always loads `d`.
hint: Priority order: `if (reset) ... else if (en) begin if (clear) ... else ... end`. The clear sits inside the enable, so `en` = 0 holds even when `clear` = 1.
hint: `if (reset) q <= 0; else if (en) if (clear) q <= 0; else q <= d;`
Write `flopenrc`: at each rising edge, `q` becomes 0 if `reset`; otherwise, if `en`, it becomes 0 if `clear` and `d` if not; otherwise (`en` = 0) it holds, whatever `clear` is.

~~~starter
module flopenrc #(parameter WIDTH = 8)
                 (input  logic clk, reset, en, clear,
                  input  logic [WIDTH-1:0] d,
                  output logic [WIDTH-1:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, en, clear; logic [7:0] d, q;
flopenrc dut(.clk(clk), .reset(reset), .en(en), .clear(clear), .d(d), .q(q));
initial begin
  reset = 1; en = 1; clear = 0; d = 8'hAB;
  @(posedge clk); #1 `CHECK("reset with en = 1 and d = 0xAB: q = 0", q, 8'h00)
  reset = 0;
  @(posedge clk); #1 `CHECK("load: q = 0xAB", q, 8'hAB)
  en = 0; d = 8'hCD;
  @(posedge clk); #1 `CHECK("en = 0: holds 0xAB", q, 8'hAB)
  clear = 1;
  @(posedge clk); #1 `CHECK("en = 0 and clear = 1: holds 0xAB (a clear needs en = 1)", q, 8'hAB)
  en = 1;
  @(posedge clk); #1 `CHECK("clear = 1: q = 0", q, 8'h00)
  clear = 0;
  @(posedge clk); #1 `CHECK("load again: q = 0xCD", q, 8'hCD)
  #6 d = 8'hEE;
  #1 `CHECK("d changes between edges: q does not", q, 8'hCD)
  reset = 1; en = 0;
  @(posedge clk); #1 `CHECK("reset with en = 0: q = 0", q, 8'h00)
  $finish;
end
~~~
~~~solution
module flopenrc #(parameter WIDTH = 8)
                 (input  logic clk, reset, en, clear,
                  input  logic [WIDTH-1:0] d,
                  output logic [WIDTH-1:0] q);
  always_ff @(posedge clk)
    if (reset)      q <= 0;
    else if (en)
      if (clear)    q <= 0;
      else          q <= d;
endmodule
~~~
```

Now use it. The Fetch-to-Decode register from Step 1 becomes three `flopenrc` banks, 32 bits wide, with `en` = not `StallD` and `clear` = `FlushD`. (`StallD` and `FlushD` are the names the next unit's hazard logic will drive.) `flopenrc` is given below, and you wire up the stage. Write `#(32)` after the module name, because the default width is 8.

```code
title: The Decode register with stall and flush
lang: sv
hint: Press Check. The starter loads `InstrD` on every edge, ignores `StallD` and `FlushD`, and passes the PC values through as plain wires.
hint: Three instances of `flopenrc #(32)`. Each gets `.en(~StallD)` and `.clear(FlushD)`.
hint: `flopenrc #(32) ireg(.clk(clk), .reset(reset), .en(~StallD), .clear(FlushD), .d(InstrF), .q(InstrD));` then the same for `PCF`/`PCD` and `PCPlus4F`/`PCPlus4D`.
Write `fd_stage`: `InstrD`, `PCD` and `PCPlus4D` are registers that load `InstrF`, `PCF` and `PCPlus4F`, hold while `StallD` is 1, and clear when `FlushD` is 1.

~~~starter
module flopenrc #(parameter WIDTH = 8)
                 (input  logic clk, reset, en, clear,
                  input  logic [WIDTH-1:0] d,
                  output logic [WIDTH-1:0] q);
  always_ff @(posedge clk)
    if (reset)      q <= 0;
    else if (en)
      if (clear)    q <= 0;
      else          q <= d;
endmodule

module fd_stage(input  logic        clk, reset, StallD, FlushD,
                input  logic [31:0] InstrF, PCF, PCPlus4F,
                output logic [31:0] InstrD, PCD, PCPlus4D);
  flopenrc ireg(.clk(clk), .reset(reset), .en(1'b1), .clear(1'b0), .d(InstrF), .q(InstrD));
  assign PCD = PCF;
  assign PCPlus4D = PCPlus4F;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, StallD, FlushD;
logic [31:0] InstrF, PCF, PCPlus4F, InstrD, PCD, PCPlus4D;
fd_stage dut(.clk(clk), .reset(reset), .StallD(StallD), .FlushD(FlushD),
             .InstrF(InstrF), .PCF(PCF), .PCPlus4F(PCPlus4F),
             .InstrD(InstrD), .PCD(PCD), .PCPlus4D(PCPlus4D));
initial begin
  reset = 1; StallD = 0; FlushD = 0;
  InstrF = 32'hFFC4A303; PCF = 32'h00001000; PCPlus4F = 32'h00001004;
  @(posedge clk); #1 `CHECK("reset: InstrD = 0", InstrD, 32'h0)
  reset = 0;
  @(posedge clk); #1 `CHECK("normal: InstrD = lw", InstrD, 32'hFFC4A303)
     `CHECK("normal: PCD = 0x1000", PCD, 32'h00001000)
     `CHECK("normal: PCPlus4D = 0x1004", PCPlus4D, 32'h00001004)
  InstrF = 32'h0064A423; PCF = 32'h00001004; PCPlus4F = 32'h00001008;
  StallD = 1;
  @(posedge clk); #1 `CHECK("stall: InstrD holds the lw", InstrD, 32'hFFC4A303)
     `CHECK("stall: PCD holds 0x1000", PCD, 32'h00001000)
     `CHECK("stall: PCPlus4D holds 0x1004", PCPlus4D, 32'h00001004)
  StallD = 0;
  @(posedge clk); #1 `CHECK("stall released: InstrD = sw", InstrD, 32'h0064A423)
     `CHECK("stall released: PCD = 0x1004", PCD, 32'h00001004)
  InstrF = 32'h0062E233; PCF = 32'h00001008; PCPlus4F = 32'h0000100C;
  FlushD = 1;
  @(posedge clk); #1 `CHECK("flush: InstrD = 0", InstrD, 32'h0)
     `CHECK("flush: PCD = 0", PCD, 32'h0)
     `CHECK("flush: PCPlus4D = 0", PCPlus4D, 32'h0)
  FlushD = 0;
  @(posedge clk); #1 `CHECK("after the flush: InstrD = or", InstrD, 32'h0062E233)
     `CHECK("after the flush: PCPlus4D = 0x100C", PCPlus4D, 32'h0000100C)
  $finish;
end
~~~
~~~solution
module flopenrc #(parameter WIDTH = 8)
                 (input  logic clk, reset, en, clear,
                  input  logic [WIDTH-1:0] d,
                  output logic [WIDTH-1:0] q);
  always_ff @(posedge clk)
    if (reset)      q <= 0;
    else if (en)
      if (clear)    q <= 0;
      else          q <= d;
endmodule

module fd_stage(input  logic        clk, reset, StallD, FlushD,
                input  logic [31:0] InstrF, PCF, PCPlus4F,
                output logic [31:0] InstrD, PCD, PCPlus4D);
  flopenrc #(32) ireg(.clk(clk), .reset(reset), .en(~StallD), .clear(FlushD), .d(InstrF),    .q(InstrD));
  flopenrc #(32) pcreg(.clk(clk), .reset(reset), .en(~StallD), .clear(FlushD), .d(PCF),      .q(PCD));
  flopenrc #(32) p4reg(.clk(clk), .reset(reset), .en(~StallD), .clear(FlushD), .d(PCPlus4F), .q(PCPlus4D));
endmodule
~~~
```

```quiz
A `flopenrc` has reset = 0, and holds q = 0x37. On three edges in a row it sees (en, clear, d) = (1, 0, 0x50), then (0, 1, 0x60), then (1, 1, 0x70). What is q after the third edge? Type it in hex with two digits.

= 00
= 0x00
hint: Take the edges one at a time. A clear only counts when `en` is 1.
hint: Edge 1 loads 0x50. Edge 2 has en = 0, so it holds 0x50. Edge 3 has en = 1 and clear = 1.

> Edge 1: en = 1, clear = 0, so q <= d = 0x50. Edge 2: en = 0, so q holds 0x50 and the clear is ignored. Edge 3: en = 1 and clear = 1, so q <= 0. Final q = 0x00. The order matters: the enable gates everything below it, including the clear.
```

The next lesson, [Pipelined control: signals travel with the instruction](#/m7-pipe-3), sends the control signals down the same registers.

## Recap

- A pipeline register copies a stage's outputs at the rising edge and holds them for the next stage. Four of them (F|D, D|E, E|M, M|W) cut the single-cycle datapath into five stages. The register file is the register after Writeback.
- Names carry the stage letter: PCF, InstrD, RdE, ALUResultM, ResultW. The same instruction has a different name in every stage, and within one cycle each stage holds a different instruction.
- Bug one: the write address must come from Writeback (`RdW`), not from the instruction now in Decode (`RdD`). Rd travels down the pipeline with its instruction.
- Bug two: a read can fall in the same cycle as the write to the same register. `regfile_neg` writes in the first half (falling edge) so the read in the second half sees the new value. It is the one exception to "never `negedge`", and the instructor says "I don't like that solution".
- `flopenrc` is the general pipeline register: reset first, then enable (stall holds), then clear (flush) or load. A clear counts only when `en` is 1.
