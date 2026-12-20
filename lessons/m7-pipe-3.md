# Pipelined control: signals travel with the instruction

```video
UZdURUwQMmk | DDCA Ch7 - Part 13: Pipelined Processor · Sarah Harris · 11 min
```

By the end of this lesson you can explain that the pipelined processor uses the same control unit as the single-cycle one, in the Decode stage only, and that each control signal rides the pipeline registers with its instruction until the stage that uses it.

[Pipeline registers](#/m7-pipe-2) carried data and `Rd` down the pipeline. The control signals have the same problem. At any moment five instructions are in five stages, and each stage needs the control bits *of its own instruction*. In the lecture's words: "the values and the control go together through the garden hose."

## Step 1: The same decoder, in Decode only

The multicycle processor needed an FSM ([The control FSM](#/m7-multi-4)) because one instruction's control bits changed from cycle to cycle. The pipelined processor does the opposite. Each instruction is decoded once, in Decode, and its bits then move along with it. So it uses the same combinational control unit as the single-cycle processor ([The main decoder](#/m7-ctrl-1)). In the lecture: "this pipeline processor is closer to the single cycle processor than the state machine one, because it's the exact same control unit... No state machine. It depends only on the instruction."

The decoder must read the instruction that is **in Decode**, `InstrD`. It must not read the instruction that is being fetched this cycle, `InstrF`, which belongs to the next instruction. Here is the `main_dec` from the single-cycle lessons (given), and a Decode stage around it:

```text
 cycle 2:   InstrF = sw ...   (being fetched)
            InstrD = lw ...   (in the F|D register, being decoded)
            RegWriteD must be 1, MemWriteD must be 0   <- lw's bits, not sw's
```

```code
title: Decode the instruction that is in Decode
lang: sv
hint: Press Check. The starter feeds `main_dec` from `InstrF`, so the bits belong to the instruction being fetched, one behind where they should be.
hint: `InstrD` is the output of the F|D register. The decoder's `op` input is the low 7 bits of the instruction in Decode.
hint: `.op(InstrD[6:0])`
`ctl_d` registers the fetched instruction into `InstrD` and decodes it with the given `main_dec`. Connect the decoder to the right instruction.

~~~starter
module main_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, Branch, Jump,
                output logic [1:0] ImmSrc, ResultSrc, ALUOp);
  always_comb begin
    RegWrite = 0; MemWrite = 0; Branch = 0; Jump = 0;
    ImmSrc = 2'b00; ALUSrc = 0; ResultSrc = 2'b00; ALUOp = 2'b00;
    case (op)
      7'b0000011: begin RegWrite = 1; ImmSrc = 2'b00; ALUSrc = 1; ResultSrc = 2'b01; end // lw
      7'b0100011: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end                     // sw
      7'b0110011: begin RegWrite = 1; ALUOp = 2'b10; end                                  // R-type
      7'b1100011: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end                    // beq
      7'b0010011: begin RegWrite = 1; ALUSrc = 1; ALUOp = 2'b10; end                      // I-type ALU
      7'b1101111: begin RegWrite = 1; ImmSrc = 2'b11; ResultSrc = 2'b10; Jump = 1; end    // jal
      default: ;
    endcase
  end
endmodule

module ctl_d(input  logic        clk,
             input  logic [31:0] InstrF,
             output logic        RegWriteD, MemWriteD, ALUSrcD,
             output logic [1:0]  ResultSrcD);
  logic [31:0] InstrD;
  logic Branch, Jump;
  logic [1:0] ImmSrc, ALUOp;
  always_ff @(posedge clk) InstrD <= InstrF;
  main_dec md(.op(InstrF[6:0]), .RegWrite(RegWriteD), .ALUSrc(ALUSrcD), .MemWrite(MemWriteD),
              .Branch(Branch), .Jump(Jump), .ImmSrc(ImmSrc), .ResultSrc(ResultSrcD), .ALUOp(ALUOp));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [31:0] InstrF; logic RegWriteD, MemWriteD, ALUSrcD; logic [1:0] ResultSrcD;
ctl_d dut(.clk(clk), .InstrF(InstrF), .RegWriteD(RegWriteD), .MemWriteD(MemWriteD),
          .ALUSrcD(ALUSrcD), .ResultSrcD(ResultSrcD));
initial begin
  InstrF = 32'hFFC4A303;                                  // cycle 1: lw is being fetched
  @(posedge clk); #1 InstrF = 32'h0064A423;               // cycle 2: lw in Decode, sw being fetched
  #1 `CHECK("cycle 2: lw in D, RegWriteD", RegWriteD, 1'b1)
     `CHECK("cycle 2: lw in D, MemWriteD (sw is only being fetched)", MemWriteD, 1'b0)
     `CHECK("cycle 2: lw in D, ALUSrcD", ALUSrcD, 1'b1)
     `CHECK("cycle 2: lw in D, ResultSrcD", ResultSrcD, 2'b01)
  @(posedge clk); #1 InstrF = 32'h0062E233;               // cycle 3: sw in Decode, or being fetched
  #1 `CHECK("cycle 3: sw in D, RegWriteD", RegWriteD, 1'b0)
     `CHECK("cycle 3: sw in D, MemWriteD", MemWriteD, 1'b1)
     `CHECK("cycle 3: sw in D, ALUSrcD", ALUSrcD, 1'b1)
  @(posedge clk); #1 InstrF = 32'hFE420AE3;               // cycle 4: or in Decode, beq being fetched
  #1 `CHECK("cycle 4: or in D, RegWriteD", RegWriteD, 1'b1)
     `CHECK("cycle 4: or in D, MemWriteD", MemWriteD, 1'b0)
     `CHECK("cycle 4: or in D, ALUSrcD", ALUSrcD, 1'b0)
     `CHECK("cycle 4: or in D, ResultSrcD", ResultSrcD, 2'b00)
  @(posedge clk); #1
  #1 `CHECK("cycle 5: beq in D, RegWriteD", RegWriteD, 1'b0)
     `CHECK("cycle 5: beq in D, MemWriteD", MemWriteD, 1'b0)
  $finish;
end
~~~
~~~solution
module main_dec(input  logic [6:0] op,
                output logic       RegWrite, ALUSrc, MemWrite, Branch, Jump,
                output logic [1:0] ImmSrc, ResultSrc, ALUOp);
  always_comb begin
    RegWrite = 0; MemWrite = 0; Branch = 0; Jump = 0;
    ImmSrc = 2'b00; ALUSrc = 0; ResultSrc = 2'b00; ALUOp = 2'b00;
    case (op)
      7'b0000011: begin RegWrite = 1; ImmSrc = 2'b00; ALUSrc = 1; ResultSrc = 2'b01; end // lw
      7'b0100011: begin ImmSrc = 2'b01; ALUSrc = 1; MemWrite = 1; end                     // sw
      7'b0110011: begin RegWrite = 1; ALUOp = 2'b10; end                                  // R-type
      7'b1100011: begin ImmSrc = 2'b10; Branch = 1; ALUOp = 2'b01; end                    // beq
      7'b0010011: begin RegWrite = 1; ALUSrc = 1; ALUOp = 2'b10; end                      // I-type ALU
      7'b1101111: begin RegWrite = 1; ImmSrc = 2'b11; ResultSrc = 2'b10; Jump = 1; end    // jal
      default: ;
    endcase
  end
endmodule

module ctl_d(input  logic        clk,
             input  logic [31:0] InstrF,
             output logic        RegWriteD, MemWriteD, ALUSrcD,
             output logic [1:0]  ResultSrcD);
  logic [31:0] InstrD;
  logic Branch, Jump;
  logic [1:0] ImmSrc, ALUOp;
  always_ff @(posedge clk) InstrD <= InstrF;
  main_dec md(.op(InstrD[6:0]), .RegWrite(RegWriteD), .ALUSrc(ALUSrcD), .MemWrite(MemWriteD),
              .Branch(Branch), .Jump(Jump), .ImmSrc(ImmSrc), .ResultSrc(ResultSrcD), .ALUOp(ALUOp));
endmodule
~~~
```

```quiz
The pipelined processor could have reused the multicycle processor's control FSM, but it uses the single-cycle combinational decoder. Why can't the FSM work here?

- [x] An FSM's state says which step one instruction is on, but a cycle has five instructions on five steps.
- [ ] An FSM is too slow for a pipeline, because it needs a clock edge to produce each one of its outputs. :: A Moore FSM's outputs follow its state register, so speed isn't the problem.
- [ ] A pipeline has no state, so there is nothing in it for an FSM to keep track of at all, so it adds nothing. :: The pipeline is full of state: the pipeline registers hold five instructions at once.
- [ ] The opcode only becomes available in Writeback, which is far too late for an FSM to make any use of it. :: The opcode is available as soon as the instruction leaves the instruction memory. Decode reads it.

> An FSM has one current state, so it says which step *one* instruction is on. A pipeline has five instructions at five different steps at the same moment, each needing its own control bits. Decoding each instruction once, in Decode, and sending its bits along with it gives every stage the bits it needs.
```

## Step 2: Which signals go how far

A control signal is needed in one stage. After that, it is no longer needed. Figure 7.51 in the textbook draws each control signal as a wire that is registered once per stage until it reaches the stage that uses it, and then stops. "Drop off when used", says the slide.

```text
 signal             used by                      last stage   pipeline registers it crosses
 ImmSrc             the extend unit              D            0   (never leaves Decode)
 ALUSrc             the mux before the ALU       E            1   (D|E)
 ALUControl         the ALU                      E            1   (D|E)
 Branch, Jump       the PCSrc logic              E            1   (D|E)
 MemWrite           the data memory              M            2   (D|E, E|M)
 RegWrite           the register file write      W            3   (D|E, E|M, M|W)
 ResultSrc          the result mux               W            3   (D|E, E|M, M|W)
```

Names get the stage letter, as in the last lesson: ALUControlE is the ALUControl that the ALU in Execute uses. `RegWriteW` is the RegWrite that has travelled to Writeback. The decoder in D produces the `...D` version of each signal, and the first pipeline register that a signal crosses is D|E.

Start with the D|E register for the signals that Execute and later stages need. It also carries `Rd` (its first hop, as in the last lesson). Here the control signals in question are `RegWrite`, `MemWrite`, `ALUSrc` and the 3-bit `ALUControl`:

```code
title: The control part of the Decode-to-Execute register
lang: sv
hint: Press Check. The starter registers `RegWriteE` and `RdE` but passes `MemWriteE`, `ALUSrcE` and `ALUControlE` through as plain wires.
hint: Every output of the D|E register is a flip-flop that loads the matching `...D` input at the rising edge.
hint: `always_ff @(posedge clk) begin RegWriteE <= RegWriteD; MemWriteE <= MemWriteD; ALUSrcE <= ALUSrcD; ALUControlE <= ALUControlD; RdE <= RdD; end`
Write `de_ctl`: at each rising edge, each `...E` output loads the matching `...D` input. Between edges the outputs keep the old instruction's bits even though the decoder's outputs have moved on to the next instruction.

~~~starter
module de_ctl(input  logic       clk,
              input  logic       RegWriteD, MemWriteD, ALUSrcD,
              input  logic [2:0] ALUControlD,
              input  logic [4:0] RdD,
              output logic       RegWriteE, MemWriteE, ALUSrcE,
              output logic [2:0] ALUControlE,
              output logic [4:0] RdE);
  always_ff @(posedge clk) begin
    RegWriteE <= RegWriteD;
    RdE       <= RdD;
  end
  assign MemWriteE   = MemWriteD;
  assign ALUSrcE     = ALUSrcD;
  assign ALUControlE = ALUControlD;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic RegWriteD, MemWriteD, ALUSrcD, RegWriteE, MemWriteE, ALUSrcE;
logic [2:0] ALUControlD, ALUControlE; logic [4:0] RdD, RdE;
de_ctl dut(.clk(clk), .RegWriteD(RegWriteD), .MemWriteD(MemWriteD), .ALUSrcD(ALUSrcD),
           .ALUControlD(ALUControlD), .RdD(RdD), .RegWriteE(RegWriteE), .MemWriteE(MemWriteE),
           .ALUSrcE(ALUSrcE), .ALUControlE(ALUControlE), .RdE(RdE));
initial begin
  // cycle 1: lw x6, -4(x9) in Decode
  RegWriteD = 1; MemWriteD = 0; ALUSrcD = 1; ALUControlD = 3'b000; RdD = 5'd6;
  @(posedge clk); #1
  // cycle 2: sub x8, x5, x6 in Decode; lw now in Execute
  RegWriteD = 1; MemWriteD = 0; ALUSrcD = 0; ALUControlD = 3'b001; RdD = 5'd8;
  #1 `CHECK("cycle 2, lw in E: RegWriteE", RegWriteE, 1'b1)
     `CHECK("cycle 2, lw in E: MemWriteE", MemWriteE, 1'b0)
     `CHECK("cycle 2, lw in E: ALUSrcE", ALUSrcE, 1'b1)
     `CHECK("cycle 2, lw in E: ALUControlE = add", ALUControlE, 3'b000)
     `CHECK("cycle 2, lw in E: RdE = 6", RdE, 5'd6)
  #6 `CHECK("late in cycle 2, the decoder has moved on but E has not: ALUControlE", ALUControlE, 3'b000)
  @(posedge clk); #1
  // cycle 3: sw x8, 12(x9) in Decode; sub now in Execute
  RegWriteD = 0; MemWriteD = 1; ALUSrcD = 1; ALUControlD = 3'b000; RdD = 5'd12;
  #1 `CHECK("cycle 3, sub in E: RegWriteE = 1 (the sw in Decode has 0)", RegWriteE, 1'b1)
     `CHECK("cycle 3, sub in E: MemWriteE (the sw behind it is still in Decode)", MemWriteE, 1'b0)
     `CHECK("cycle 3, sub in E: ALUSrcE", ALUSrcE, 1'b0)
     `CHECK("cycle 3, sub in E: ALUControlE = subtract", ALUControlE, 3'b001)
     `CHECK("cycle 3, sub in E: RdE = 8", RdE, 5'd8)
  @(posedge clk); #1
  // cycle 4: sw now in Execute
  #1 `CHECK("cycle 4, sw in E: RegWriteE", RegWriteE, 1'b0)
     `CHECK("cycle 4, sw in E: MemWriteE", MemWriteE, 1'b1)
     `CHECK("cycle 4, sw in E: ALUSrcE", ALUSrcE, 1'b1)
  $finish;
end
~~~
~~~solution
module de_ctl(input  logic       clk,
              input  logic       RegWriteD, MemWriteD, ALUSrcD,
              input  logic [2:0] ALUControlD,
              input  logic [4:0] RdD,
              output logic       RegWriteE, MemWriteE, ALUSrcE,
              output logic [2:0] ALUControlE,
              output logic [4:0] RdE);
  always_ff @(posedge clk) begin
    RegWriteE   <= RegWriteD;
    MemWriteE   <= MemWriteD;
    ALUSrcE     <= ALUSrcD;
    ALUControlE <= ALUControlD;
    RdE         <= RdD;
  end
endmodule
~~~
```

```quiz
How many pipeline registers does `MemWrite` cross between the decoder in Decode and the data memory that uses it? Type a number.

= 2
hint: Which stage has the data memory? Count the registers between D and that stage.
hint: D to E is the D|E register. Then E to M is the E|M register.

> The data memory is in Memory, two stages after Decode. MemWrite crosses D|E and E|M, so `MemWriteD` becomes `MemWriteE` and then `MemWriteM`. It stops there: M|W doesn't carry it, because Writeback has no use for it. RegWrite and ResultSrc, which Writeback uses, cross all three.
```

## Step 3: Drop off when used: Execute to Writeback

Execute has now used `ALUSrc` and `ALUControl`, so the E|M register doesn't carry them. Only what a later stage still needs goes on: `MemWrite` (used in M), `RegWrite` (used in W) and `Rd`. After Memory, `MemWrite` is dropped as well, and M|W carries just `RegWrite` and `Rd` (plus the data, in the real datapath).

```figure
circuit
Each signal rides along until its stage has used it
a = REG RegWriteE {E|M}
b = REG a {M|W}
c = REG MemWriteE {E|M}
d = REG RdE {E|M}
e = REG d {M|W}
label a "RegWriteM"
label d "RdM"
label b ""
label c ""
label e ""
out b@RegWriteW c@MemWriteM e@RdW
```

`RegWriteW` is the register file's write enable, and `RdW` is its write address. `MemWriteM` is the data memory's write enable, and it is dropped there.

The point of carrying `RegWrite` all the way: the register file writes in Writeback, so *that* instruction's `RegWrite` must be the enable. Using any earlier copy would be a younger instruction's. `sw` is the clear case, because it has `RegWrite` = 0. If `RegWriteE` were used as the enable, then whenever a `sw` is in E the instruction in W would not be written, and whenever an `add` is in E the instruction in W (a `sw`) would be written into some register.

```code
title: Execute to Writeback: carrying the control bits
lang: sv
hint: Press Check. The starter has only one register between Execute and Writeback, so `RegWriteW` and `RdW` arrive one cycle early.
hint: Two registers: E|M (RegWriteM, MemWriteM, RdM) and M|W (RegWriteW, RdW). `MemWriteM` is used in Memory and dropped.
hint: `always_ff @(posedge clk) begin RegWriteM <= RegWriteE; MemWriteM <= MemWriteE; RdM <= RdE; RegWriteW <= RegWriteM; RdW <= RdM; end`
Write `emw_ctl`: the control bits of the instruction in Execute travel to Memory and then to Writeback. `MemWriteM` is the instruction's `MemWrite` while it is in Memory. `RegWriteW` and `RdW` are its `RegWrite` and `Rd` while it is in Writeback.

~~~starter
module emw_ctl(input  logic       clk,
               input  logic       RegWriteE, MemWriteE,
               input  logic [4:0] RdE,
               output logic       MemWriteM, RegWriteW,
               output logic [4:0] RdW);
  always_ff @(posedge clk) begin
    MemWriteM <= MemWriteE;
    RegWriteW <= RegWriteE;
    RdW       <= RdE;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic RegWriteE, MemWriteE, MemWriteM, RegWriteW; logic [4:0] RdE, RdW;
emw_ctl dut(.clk(clk), .RegWriteE(RegWriteE), .MemWriteE(MemWriteE), .RdE(RdE),
            .MemWriteM(MemWriteM), .RegWriteW(RegWriteW), .RdW(RdW));
initial begin
  // cycle 1: lw x6 in Execute
  RegWriteE = 1; MemWriteE = 0; RdE = 5'd6;
  @(posedge clk); #1
  // cycle 2: lw in Memory, sw x6, 8(x9) in Execute (its "rd" field holds immediate bits: 8)
  RegWriteE = 0; MemWriteE = 1; RdE = 5'd8;
  #1 `CHECK("cycle 2, lw in M: MemWriteM = 0", MemWriteM, 1'b0)
  @(posedge clk); #1
  // cycle 3: lw in Writeback, sw in Memory, or x4 in Execute
  RegWriteE = 1; MemWriteE = 0; RdE = 5'd4;
  #1 `CHECK("cycle 3, lw in W: RegWriteW = 1", RegWriteW, 1'b1)
     `CHECK("cycle 3, lw in W: RdW = 6", RdW, 5'd6)
     `CHECK("cycle 3, sw in M: MemWriteM = 1", MemWriteM, 1'b1)
  #6 `CHECK("late in cycle 3: RdW has not changed", RdW, 5'd6)
  @(posedge clk); #1
  // cycle 4: sw in Writeback, or in Memory
  RegWriteE = 0; MemWriteE = 0; RdE = 5'd0;
  #1 `CHECK("cycle 4, sw in W: RegWriteW = 0 (a store writes no register)", RegWriteW, 1'b0)
     `CHECK("cycle 4, sw in W: RdW = 8 (its immediate bits, not written)", RdW, 5'd8)
     `CHECK("cycle 4, or in M: MemWriteM = 0", MemWriteM, 1'b0)
  @(posedge clk); #1
  #1 `CHECK("cycle 5, or in W: RegWriteW = 1", RegWriteW, 1'b1)
     `CHECK("cycle 5, or in W: RdW = 4", RdW, 5'd4)
  $finish;
end
~~~
~~~solution
module emw_ctl(input  logic       clk,
               input  logic       RegWriteE, MemWriteE,
               input  logic [4:0] RdE,
               output logic       MemWriteM, RegWriteW,
               output logic [4:0] RdW);
  logic       RegWriteM;
  logic [4:0] RdM;
  always_ff @(posedge clk) begin
    RegWriteM <= RegWriteE;
    MemWriteM <= MemWriteE;
    RdM       <= RdE;
    RegWriteW <= RegWriteM;
    RdW       <= RdM;
  end
endmodule
~~~
```

```quiz
A register file is wired with its data and address from Writeback (`ResultW`, `RdW`), but its write enable from Execute (`RegWriteE`). `lw x6, ...` is in Writeback and `sw x6, 8(x9)` is in Execute. What happens at the edge that ends this cycle?

- [ ] x6 is written with the loaded data, because the data and the address both say that it should be written. :: The enable gates the whole write. With RegWriteE = 0 (the sw's value) the register file ignores `ResultW` and `RdW`.
- [ ] x8 is written, since the `sw` carries 8 in its rd field and it is the youngest one there, so it wins. :: The sw's field holds immediate bits, and the write address now is `RdW` of the lw, which is 6. Nothing is written anyway, because the enable is 0.
- [x] Nothing is written: `RegWriteE` is the `sw`'s 0, so the `lw`'s data is lost and x6 keeps its old value.
- [ ] The register file writes both instructions' results in the same cycle, one in each half of the clock period. :: One write port writes one value per edge, and the sw has no register result.

> The enable must belong to the instruction whose data and address are being written. `lw` is in Writeback, so only `RegWriteW`, which is the `lw`'s RegWrite carried through three registers, is correct. The sw behind it has RegWrite = 0, so that wiring loses the load. An `add` in that spot would be even worse: it would turn on a write for a store that has nothing to write.
```

## Step 4: Two instructions, cycle by cycle

Follow `lw x6, -4(x9)` (I1) and the `sub x7, x11, x12` right behind it (I2) through the control signals. From the single-cycle decoder: `lw` has ALUSrc = 1, ALUControl = 000 (add), MemWrite = 0, RegWrite = 1 and ResultSrc = 01. `sub` has ALUSrc = 0, ALUControl = 001 (subtract), MemWrite = 0, RegWrite = 1 and ResultSrc = 00. I1 is fetched in cycle 1 and I2 in cycle 2.

```text
 cycle   I1 is in   I2 is in    ALUSrcE  ALUControlE   MemWriteM   RegWriteW   ResultSrcW
   2      D          F           -        -             -           -           -
   3      E          D           1  lw    000 lw        -           -           -
   4      M          E           0  sub   001 sub       0  lw       -           -
   5      W          M           -        -             0  sub      1  lw       01  lw
   6      -          W           -        -             -           1  sub      00  sub
```

In each column, one instruction's bits are in each stage. In cycle 4, Execute works on `sub` (ALUSrcE = 0) while Memory handles `lw` (MemWriteM = 0, so it doesn't write memory). In cycle 5 Writeback finishes `lw` (RegWriteW = 1, ResultSrcW = 01, so the result mux picks ReadData) while the `sub`'s MemWrite passes through Memory.

Generalising: an instruction fetched in cycle k is in Writeback in cycle k + 4. Its destination register is written at the *end* of that cycle, if its RegWrite is 1.

```code
title: Which register is written at the end of cycle c?
lang: c
hint: Press Check. The starter returns the destination of the instruction fetched in cycle c.
hint: Instruction i (counting from 0) is fetched in cycle i + 1, so it is in Writeback in cycle i + 5. For cycle c, i = c - 5. Return its `rd` only if its `regw` is 1, and -1 if there is no such instruction or it writes nothing.
hint: `int i = c - 5; if (i < 0 || i >= n || !regw[i]) return -1; return rd[i];`
Write `wb_reg(rd, regw, n, c)`: a program has `n` instructions. `rd[i]` is the rd field of instruction i and `regw[i]` is its RegWrite (0 or 1). Instruction i is fetched in cycle i + 1. Return the register number written at the end of cycle c, or -1 if none.

~~~starter
int wb_reg(const int *rd, const int *regw, int n, int c) {
  int i = c - 1;
  if (i < 0 || i >= n) return -1;
  return rd[i];
}
~~~
~~~check
int rd[]   = {6, 7, 8, 8, 10, 12};     /* instruction 3 (index 2) is a sw: its "rd" field is immediate bits */
int regw[] = {1, 1, 0, 1, 1, 0};
CHECK("cycle 4: nothing in Writeback yet", -1, wb_reg(rd, regw, 6, 4));
CHECK("cycle 5: instruction 1 (lw x6) is in W", 6, wb_reg(rd, regw, 6, 5));
CHECK("cycle 6: instruction 2 writes x7", 7, wb_reg(rd, regw, 6, 6));
CHECK("cycle 7: instruction 3 is a sw: no write, whatever its rd field says", -1, wb_reg(rd, regw, 6, 7));
CHECK("cycle 8: instruction 4 writes x8", 8, wb_reg(rd, regw, 6, 8));
CHECK("cycle 9: instruction 5 writes x10", 10, wb_reg(rd, regw, 6, 9));
CHECK("cycle 10: instruction 6 is a store: no write", -1, wb_reg(rd, regw, 6, 10));
CHECK("cycle 11: the program has ended", -1, wb_reg(rd, regw, 6, 11));
CHECK("cycle 0: before the program", -1, wb_reg(rd, regw, 6, 0));
CHECK("only the first 4 instructions (n = 4), cycle 9: there is no instruction 5", -1, wb_reg(rd, regw, 4, 9));
~~~
~~~solution
int wb_reg(const int *rd, const int *regw, int n, int c) {
  int i = c - 5;
  if (i < 0 || i >= n || !regw[i]) return -1;
  return rd[i];
}
~~~
```

```quiz
A different pair: `sw x6, 8(x9)` (I1, fetched in cycle 1) followed by `or x4, x5, x6` (I2, fetched in cycle 2). Use the table's pattern: `sw` is in Memory in cycle 4 and in Writeback in cycle 5. What is `RegWriteW` in cycle 5? Type 0 or 1.

= 0
hint: Whose RegWrite is in Writeback in cycle 5? Four cycles after the fetch, the sw reaches W.
hint: A store writes memory, not a register.

> I1 (`sw`) reaches Writeback in cycle 5, carrying its own RegWrite, which is 0. The `or` behind it is in Memory in cycle 5, so its RegWrite = 1 is still travelling. It will be `RegWriteW` in cycle 6.
```

## Step 5: Put it together: the control chain from Decode to Writeback

Join the two pieces: `de_ctl` for Decode to Execute, and `emw_ctl` for Execute to Writeback. Together, an instruction's bits reach the register file's enable and address exactly three edges after Decode. The two modules and `regbank` are given. You write the `ctl_pipe` module that connects them: first `de_ctl`, then `emw_ctl` using its outputs, then the register file's write enable and address from the *Writeback* signals.

```code
title: The control chain, from Decode to the register file
lang: sv
hint: Press Check. The starter has no instances of the chain, so nothing ever reaches the register file.
hint: `de_ctl` takes the D-stage signals and gives the E-stage ones. `emw_ctl` takes `RegWriteE`, `MemWriteE`, `RdE` and gives `MemWriteM`, `RegWriteW`, `RdW`. The register file's `wen` and `wsel` come from `RegWriteW` and `RdW`.
hint: `de_ctl de(.clk(clk), .RegWriteD(RegWriteD), ..., .RdE(RdE)); emw_ctl em(.clk(clk), .RegWriteE(RegWriteE), .MemWriteE(MemWriteE), .RdE(RdE), .MemWriteM(MemWriteM), .RegWriteW(RegWriteW), .RdW(RdW));`
Write the body of `ctl_pipe`: one `de_ctl` instance and one `emw_ctl` instance, connected so that `ALUSrcE`, `ALUControlE` and `MemWriteM` appear at their own stages. The `regbank` is already wired to `RegWriteW`, `RdW` and `ResultW`.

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

module de_ctl(input  logic       clk,
              input  logic       RegWriteD, MemWriteD, ALUSrcD,
              input  logic [2:0] ALUControlD,
              input  logic [4:0] RdD,
              output logic       RegWriteE, MemWriteE, ALUSrcE,
              output logic [2:0] ALUControlE,
              output logic [4:0] RdE);
  always_ff @(posedge clk) begin
    RegWriteE   <= RegWriteD;
    MemWriteE   <= MemWriteD;
    ALUSrcE     <= ALUSrcD;
    ALUControlE <= ALUControlD;
    RdE         <= RdD;
  end
endmodule

module emw_ctl(input  logic       clk,
               input  logic       RegWriteE, MemWriteE,
               input  logic [4:0] RdE,
               output logic       MemWriteM, RegWriteW,
               output logic [4:0] RdW);
  logic       RegWriteM;
  logic [4:0] RdM;
  always_ff @(posedge clk) begin
    RegWriteM <= RegWriteE;
    MemWriteM <= MemWriteE;
    RdM       <= RdE;
    RegWriteW <= RegWriteM;
    RdW       <= RdM;
  end
endmodule

module ctl_pipe(input  logic        clk,
                input  logic        RegWriteD, MemWriteD, ALUSrcD,
                input  logic [2:0]  ALUControlD,
                input  logic [4:0]  RdD, asel,
                input  logic [31:0] ResultW,
                output logic        ALUSrcE, MemWriteM,
                output logic [2:0]  ALUControlE,
                output logic [31:0] qa);
  logic       RegWriteE, MemWriteE, RegWriteW;
  logic [4:0] RdE, RdW;
  logic [31:0] unused;
  // connect the chain here

  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(RegWriteW), .wsel(RdW), .din(ResultW),
                                .asel(asel), .bsel(5'd0), .qa(qa), .qb(unused));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic RegWriteD, MemWriteD, ALUSrcD, ALUSrcE, MemWriteM;
logic [2:0] ALUControlD, ALUControlE; logic [4:0] RdD, asel; logic [31:0] ResultW, qa;
ctl_pipe dut(.clk(clk), .RegWriteD(RegWriteD), .MemWriteD(MemWriteD), .ALUSrcD(ALUSrcD),
             .ALUControlD(ALUControlD), .RdD(RdD), .asel(asel), .ResultW(ResultW),
             .ALUSrcE(ALUSrcE), .MemWriteM(MemWriteM), .ALUControlE(ALUControlE), .qa(qa));
initial begin
  // cycle 1: nothing in Decode (all control bits 0)
  RegWriteD = 0; MemWriteD = 0; ALUSrcD = 0; ALUControlD = 3'b000; RdD = 5'd0; ResultW = 32'd0; asel = 5'd0;
  @(posedge clk); #1
  // cycle 2: I1 = lw x6, -4(x9) in Decode
  RegWriteD = 1; MemWriteD = 0; ALUSrcD = 1; ALUControlD = 3'b000; RdD = 5'd6;
  @(posedge clk); #1
  // cycle 3: I1 in E; I2 = sw x7, 8(x9) in Decode (its rd field is the immediate bits: 8)
  RegWriteD = 0; MemWriteD = 1; ALUSrcD = 1; ALUControlD = 3'b000; RdD = 5'd8;
  #1 `CHECK("cycle 3, lw in E: ALUSrcE", ALUSrcE, 1'b1)
     `CHECK("cycle 3, lw in E: ALUControlE = add", ALUControlE, 3'b000)
  @(posedge clk); #1
  // cycle 4: I1 in M, I2 in E; I3 = sub x7, x5, x6 in Decode
  RegWriteD = 1; MemWriteD = 0; ALUSrcD = 0; ALUControlD = 3'b001; RdD = 5'd7;
  #1 `CHECK("cycle 4, lw in M: MemWriteM = 0", MemWriteM, 1'b0)
     `CHECK("cycle 4, sw in E: ALUSrcE = 1 (the sub in Decode has 0)", ALUSrcE, 1'b1)
     `CHECK("cycle 4, sw in E: ALUControlE = add (the sub in Decode has subtract)", ALUControlE, 3'b000)
  @(posedge clk); #1
  // cycle 5: I1 (lw) in W with its loaded data; I2 (sw) in M; I3 (sub) in E; Decode empty
  RegWriteD = 0; MemWriteD = 0; ALUSrcD = 0; ALUControlD = 3'b000; RdD = 5'd0;
  ResultW = 32'd10;
  #1 `CHECK("cycle 5, sw in M: MemWriteM = 1", MemWriteM, 1'b1)
     `CHECK("cycle 5, sub in E: ALUControlE = subtract", ALUControlE, 3'b001)
     `CHECK("cycle 5, sub in E: ALUSrcE", ALUSrcE, 1'b0)
  @(posedge clk); #1
  // cycle 6: I2 (sw) in W: it must not write. I3 in M.
  ResultW = 32'h99;
  asel = 5'd6; #1 `CHECK("after cycle 5: x6 = 10, written by the lw", qa, 32'd10)
  @(posedge clk); #1
  // cycle 7: I3 (sub x7) in W with its result
  ResultW = 32'd48;
  asel = 5'd8; #1 `CHECK_TRUE("after cycle 6: x8 not written by the sw", qa !== 32'h99, "the sw's immediate bits were used as a register number")
  @(posedge clk); #1
  asel = 5'd7; #1 `CHECK("after cycle 7: x7 = 48, written by the sub", qa, 32'd48)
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

module de_ctl(input  logic       clk,
              input  logic       RegWriteD, MemWriteD, ALUSrcD,
              input  logic [2:0] ALUControlD,
              input  logic [4:0] RdD,
              output logic       RegWriteE, MemWriteE, ALUSrcE,
              output logic [2:0] ALUControlE,
              output logic [4:0] RdE);
  always_ff @(posedge clk) begin
    RegWriteE   <= RegWriteD;
    MemWriteE   <= MemWriteD;
    ALUSrcE     <= ALUSrcD;
    ALUControlE <= ALUControlD;
    RdE         <= RdD;
  end
endmodule

module emw_ctl(input  logic       clk,
               input  logic       RegWriteE, MemWriteE,
               input  logic [4:0] RdE,
               output logic       MemWriteM, RegWriteW,
               output logic [4:0] RdW);
  logic       RegWriteM;
  logic [4:0] RdM;
  always_ff @(posedge clk) begin
    RegWriteM <= RegWriteE;
    MemWriteM <= MemWriteE;
    RdM       <= RdE;
    RegWriteW <= RegWriteM;
    RdW       <= RdM;
  end
endmodule

module ctl_pipe(input  logic        clk,
                input  logic        RegWriteD, MemWriteD, ALUSrcD,
                input  logic [2:0]  ALUControlD,
                input  logic [4:0]  RdD, asel,
                input  logic [31:0] ResultW,
                output logic        ALUSrcE, MemWriteM,
                output logic [2:0]  ALUControlE,
                output logic [31:0] qa);
  logic       RegWriteE, MemWriteE, RegWriteW;
  logic [4:0] RdE, RdW;
  logic [31:0] unused;
  de_ctl de(.clk(clk), .RegWriteD(RegWriteD), .MemWriteD(MemWriteD), .ALUSrcD(ALUSrcD),
            .ALUControlD(ALUControlD), .RdD(RdD), .RegWriteE(RegWriteE), .MemWriteE(MemWriteE),
            .ALUSrcE(ALUSrcE), .ALUControlE(ALUControlE), .RdE(RdE));
  emw_ctl em(.clk(clk), .RegWriteE(RegWriteE), .MemWriteE(MemWriteE), .RdE(RdE),
             .MemWriteM(MemWriteM), .RegWriteW(RegWriteW), .RdW(RdW));
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(RegWriteW), .wsel(RdW), .din(ResultW),
                                .asel(asel), .bsel(5'd0), .qa(qa), .qb(unused));
endmodule
~~~
```

The next unit uses all of this. Pipelines can break when one instruction needs a result that the one ahead hasn't written yet. The first lesson of [Unit 5](#/m7-haz-1) shows how.

## Recap

- The pipelined processor uses the single-cycle combinational control unit, with no FSM, and only in Decode, reading `InstrD`. Every instruction is decoded once.
- Control signals travel down the pipeline registers with their instruction and are dropped after the stage that uses them: ALUSrc and ALUControl stop in E, MemWrite in M, RegWrite and ResultSrc in W. Their names get the stage letter.
- The register file's write enable and address must both come from Writeback (`RegWriteW`, `RdW`). Any earlier copy belongs to a younger instruction.
- A store's `RegWrite` = 0 is what stops its rd field (really immediate bits) from writing a register.
- An instruction decoded in cycle d has its bits in E in d + 1, M in d + 2 and W in d + 3. The write happens at the end of cycle d + 3.
