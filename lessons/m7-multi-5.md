# Adding I-type and jal to the FSM

```video
8EhVN192FRU | DDCA Ch7 - Part 11: Extending the RISC-V Multicycle Processor · Sarah Harris · 6 min
```

By the end of this lesson you can add the I-type ALU instructions and `jal` to the multicycle control FSM, trace `jal` cycle by cycle, and write the complete 11-state machine.

Lecture 20 skipped this part ("I'm not going to add the I type and I'm not going to add the jump and link"), but it's on the slides, in DDCA Examples 7.5 and 7.6, and Lab 11's processor runs both. The good news: neither needs any new datapath hardware. Both are new states in the FSM from [The control FSM](#/m7-multi-4), plus two new rows in the instruction decoder (I-type 00, `jal` 11, the same codes as `extend` in [Branches, jumps and lui](#/m5-enc-4)).

## Step 1: ExecuteI: ExecuteR with the immediate

`addi x7, x3, -9` (0xFF718393, from the Lab 11 test program) is R-type's twin: same ALU, same write-back, but the second operand is the immediate instead of rs2. DDCA Example 7.5 adds one state, **ExecuteI** (S8), that is ExecuteR with one signal changed:

```text
 S6 ExecuteR       S8 ExecuteI
 ALUSrcA = 10      ALUSrcA = 10       (A)
 ALUSrcB = 00      ALUSrcB = 01       (ImmExt instead of WriteData)
 ALUOp   = 10      ALUOp   = 10       (look at funct3: addi, andi, ori, slti)
```

After ExecuteI comes the same **ALUWB** state as R-type: ResultSrc = 00, RegWrite. So `addi` takes 4 cycles. With x3 = 12:

```text
 after edge   state      A     ImmExt (wires)   ALUOut        x7
 1            Fetch      -     -                0x0000000C    old
 2            Decode     12    0xFFFFFFF7 (-9)  -             old
 3            ExecuteI   12    0xFFFFFFF7       3 (12 + -9)   old
 4            ALUWB      12    0xFFFFFFF7       -             3
```

```quiz
Why does `addi` get its own state, ExecuteI, instead of ExecuteR choosing ALUSrcB from the opcode?

- [x] The FSM is a Moore machine: each state's outputs come from the state alone, not from op.
- [ ] ExecuteR is already full: a state can't drive more than three control signals at once. :: A state can drive any number of signals. The point is what the outputs may depend on.
- [ ] `addi` needs one more cycle than `add`, and a new state is how a cycle gets added. :: Both take 4 cycles. ExecuteI replaces ExecuteR on the path; it doesn't add a cycle.
- [ ] ALUWB writes a different register for an I-type, so it needs a different state before it. :: ALUWB is shared. rd is in bits 11:7 in both formats, so the write is the same.

> In this design every control signal depends only on the state (Moore), so "use the immediate" must be a state, not a decision inside ExecuteR. Making ALUSrcB depend on op inside ExecuteR would turn that output into a Mealy one. The cost of the Moore way is one more state. The datapath doesn't change at all, since the SrcB mux already has an ImmExt input.
```

ExecuteI sends ALUOp = 10, the same as ExecuteR, so the unchanged ALU decoder picks the operation from funct3. That is safe only because it checks the opcode too.

```quiz
In ExecuteI of `addi x7, x3, -9` (0xFF718393), the ALU decoder gets ALUOp = 10 and looks at the word. funct3 is 000, and bit 30 is 1 because the immediate is negative. What ALUControl does `alu_dec` give? Type the 3 bits.

= 000
hint: `alu_dec` subtracts only when funct7b5 (bit 30) *and* op5 (bit 5) are both 1.
hint: The I-type opcode is 0010011. What is its bit 5?

> `sub = Instr[30] & Instr[5]` = 1 & 0 = 0, so ALUControl = 000, an add: 12 + (−9) = 3, as in the table. A decoder that looked at bit 30 alone would subtract and write 12 − (−9) = 21 into x7. In an I-type word bit 30 belongs to the immediate, not to funct7, and op5 = 0 is how the decoder tells.
```

```code
title: Add ExecuteI
lang: sv
hint: Press Check. In the starter, `addi` (op 0010011) isn't in Decode's arrows, so it falls back to Fetch after 2 cycles and writes nothing.
hint: Three changes: an arrow from Decode to ExecuteI for op 0010011; ExecuteI goes to ALUWB (like ExecuteR); and ExecuteI's box: ALUSrcA = 10, ALUSrcB = 01, ALUOp = 10.
hint: `else if (op == 7'b0010011) nextstate = ExecuteI;` in Decode, `ExecuteR, ExecuteI: nextstate = ALUWB;`, and `ExecuteI: begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; ALUOp = 2'b10; end`
This is `mc_fsm` from the last lesson. Add the ExecuteI state: its arrow in, its arrow out, and its output box.

~~~starter
module mc_fsm(input  logic       clk, reset,
              input  logic [6:0] op,
              output logic       AdrSrc, IRWrite, PCUpdate, Branch, RegWrite, MemWrite,
              output logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ALUOp,
              output logic [3:0] snum);
  typedef enum logic [3:0] {Fetch, Decode, MemAdr, MemRead, MemWB, MemWr,
                            ExecuteR, ALUWB, ExecuteI, JAL, BEQ} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= Fetch;
    else       state <= nextstate;
  assign snum = state;

  always_comb begin
    nextstate = Fetch;
    case (state)
      Fetch:    nextstate = Decode;
      Decode:   if (op == 7'b0000011 || op == 7'b0100011) nextstate = MemAdr;
                else if (op == 7'b0110011)                 nextstate = ExecuteR;
                else if (op == 7'b1100011)                 nextstate = BEQ;
      MemAdr:   if (op == 7'b0000011) nextstate = MemRead;
                else                  nextstate = MemWr;
      MemRead:  nextstate = MemWB;
      ExecuteR: nextstate = ALUWB;
      default:  nextstate = Fetch;
    endcase
  end

  always_comb begin
    AdrSrc = 0; IRWrite = 0; PCUpdate = 0; Branch = 0; RegWrite = 0; MemWrite = 0;
    ALUSrcA = 2'b00; ALUSrcB = 2'b00; ResultSrc = 2'b00; ALUOp = 2'b00;
    case (state)
      Fetch:    begin AdrSrc = 0; IRWrite = 1; ALUSrcA = 2'b00; ALUSrcB = 2'b10;
                      ALUOp = 2'b00; ResultSrc = 2'b10; PCUpdate = 1; end
      Decode:   begin ALUSrcA = 2'b01; ALUSrcB = 2'b01; ALUOp = 2'b00; end
      MemAdr:   begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; ALUOp = 2'b00; end
      MemRead:  begin ResultSrc = 2'b00; AdrSrc = 1; end
      MemWB:    begin ResultSrc = 2'b01; RegWrite = 1; end
      MemWr:    begin ResultSrc = 2'b00; AdrSrc = 1; MemWrite = 1; end
      ExecuteR: begin ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUOp = 2'b10; end
      ALUWB:    begin ResultSrc = 2'b00; RegWrite = 1; end
      BEQ:      begin ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUOp = 2'b01;
                      ResultSrc = 2'b00; Branch = 1; end
      default: ;
    endcase
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, AdrSrc, IRWrite, PCUpdate, Branch, RegWrite, MemWrite;
logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ALUOp; logic [3:0] snum; logic [6:0] op;
int n;
mc_fsm dut(.clk(clk), .reset(reset), .op(op), .AdrSrc(AdrSrc), .IRWrite(IRWrite), .PCUpdate(PCUpdate),
           .Branch(Branch), .RegWrite(RegWrite), .MemWrite(MemWrite), .ALUSrcA(ALUSrcA),
           .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ALUOp(ALUOp), .snum(snum));
task automatic count(input logic [6:0] o, output int cycles);
  op = o; cycles = 0;
  do begin @(posedge clk); #1 cycles++; end while (snum != 4'd0 && cycles < 9);
endtask
initial begin
  reset = 1; op = 7'b0010011; @(posedge clk); #1 reset = 0;
  @(posedge clk); #1 @(posedge clk); #1
  `CHECK("addi FF718393: third state is S8 ExecuteI", snum, 4'd8)
  `CHECK("addi ExecuteI: ALUSrcA (A)", ALUSrcA, 2'b10)
  `CHECK("addi ExecuteI: ALUSrcB (ImmExt)", ALUSrcB, 2'b01)
  `CHECK("addi ExecuteI: ALUOp (look at funct3)", ALUOp, 2'b10)
  `CHECK("addi ExecuteI: RegWrite (not yet)", RegWrite, 1'b0)
  @(posedge clk); #1
  `CHECK("addi: fourth state is S7 ALUWB", snum, 4'd7)
  `CHECK("addi ALUWB: RegWrite", RegWrite, 1'b1)
  `CHECK("addi ALUWB: ResultSrc (ALUOut)", ResultSrc, 2'b00)
  @(posedge clk); #1 `CHECK("addi: back to S0 Fetch after 4 cycles", snum, 4'd0)
  count(7'b0010011, n); `CHECK("addi takes 4 cycles", n, 4)
  count(7'b0110011, n); `CHECK("R-type still takes 4 cycles", n, 4)
  count(7'b0000011, n); `CHECK("lw still takes 5 cycles", n, 5)
  count(7'b1100011, n); `CHECK("beq still takes 3 cycles", n, 3)
  $finish;
end
~~~
~~~solution
module mc_fsm(input  logic       clk, reset,
              input  logic [6:0] op,
              output logic       AdrSrc, IRWrite, PCUpdate, Branch, RegWrite, MemWrite,
              output logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ALUOp,
              output logic [3:0] snum);
  typedef enum logic [3:0] {Fetch, Decode, MemAdr, MemRead, MemWB, MemWr,
                            ExecuteR, ALUWB, ExecuteI, JAL, BEQ} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= Fetch;
    else       state <= nextstate;
  assign snum = state;

  always_comb begin
    nextstate = Fetch;
    case (state)
      Fetch:    nextstate = Decode;
      Decode:   if (op == 7'b0000011 || op == 7'b0100011) nextstate = MemAdr;
                else if (op == 7'b0110011)                 nextstate = ExecuteR;
                else if (op == 7'b0010011)                 nextstate = ExecuteI;
                else if (op == 7'b1100011)                 nextstate = BEQ;
      MemAdr:   if (op == 7'b0000011) nextstate = MemRead;
                else                  nextstate = MemWr;
      MemRead:  nextstate = MemWB;
      ExecuteR, ExecuteI: nextstate = ALUWB;
      default:  nextstate = Fetch;
    endcase
  end

  always_comb begin
    AdrSrc = 0; IRWrite = 0; PCUpdate = 0; Branch = 0; RegWrite = 0; MemWrite = 0;
    ALUSrcA = 2'b00; ALUSrcB = 2'b00; ResultSrc = 2'b00; ALUOp = 2'b00;
    case (state)
      Fetch:    begin AdrSrc = 0; IRWrite = 1; ALUSrcA = 2'b00; ALUSrcB = 2'b10;
                      ALUOp = 2'b00; ResultSrc = 2'b10; PCUpdate = 1; end
      Decode:   begin ALUSrcA = 2'b01; ALUSrcB = 2'b01; ALUOp = 2'b00; end
      MemAdr:   begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; ALUOp = 2'b00; end
      MemRead:  begin ResultSrc = 2'b00; AdrSrc = 1; end
      MemWB:    begin ResultSrc = 2'b01; RegWrite = 1; end
      MemWr:    begin ResultSrc = 2'b00; AdrSrc = 1; MemWrite = 1; end
      ExecuteR: begin ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUOp = 2'b10; end
      ExecuteI: begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; ALUOp = 2'b10; end
      ALUWB:    begin ResultSrc = 2'b00; RegWrite = 1; end
      BEQ:      begin ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUOp = 2'b01;
                      ResultSrc = 2'b00; Branch = 1; end
      default: ;
    endcase
  end
endmodule
~~~
```

## Step 2: jal: jump in one cycle, return address in the next

`jal x3, end` (0x008001EF) sits at 0x40 in the Lab 11 test program. It must do two things: put the target 0x40 + 8 = 0x48 in the PC, and put the return address 0x40 + 4 = 0x44 in x3 ([Calling a function and coming back](#/m5-fn-1)).

Decode already does half the work. With ImmSrc = 11 from the instruction decoder, ImmExt is the J-type offset, 8, and Decode's usual OldPC + ImmExt is exactly the jump target. DDCA Example 7.6 then adds one state, **JAL** (S9):

```text
 S9 JAL
 ResultSrc = 00, PCUpdate     Result = ALUOut = the target  ->  PC loads it at the edge
 ALUSrcA = 01, ALUSrcB = 10   ALUResult = OldPC + 4 = the return address  ->  ALUOut at the edge
 ALUOp = 00                   (add)
```

Then **ALUWB**, shared with R-type and I-type, writes ALUOut into rd. Cycle by cycle:

```text
 after edge   state     PC          OldPC       ALUOut        x3
 1            Fetch     0x00000044  0x00000040  0x00000044    old
 2            Decode    0x00000044  0x00000040  0x00000048    old    (target = OldPC + 8)
 3            JAL       0x00000048  0x00000040  0x00000044    old    (PC <- old ALUOut, ALUOut <- OldPC + 4)
 4            ALUWB     0x00000048  0x00000040  -             0x00000044
```

Edge 3 is the clever part. During JAL, ALUOut shows the target (caught at edge 2), and it flows through Result to the PC's input. At the same time the ALU computes OldPC + 4. At edge 3 the PC takes the target and ALUOut takes the return address, at the same instant. One register, read and rewritten in one cycle.

Notice which register makes the return address possible: OldPC, still holding 0x40 in cycle 3. That's two cycles after it was loaded. It holds because its enable is IRWrite, which is 0 after Fetch.

```code
title: jal through the registers
lang: sv
hint: Press Check. The return address comes out as 0x48 instead of 0x44: in JAL the ALU adds 4 to OldPC, and OldPC has changed since Fetch.
hint: The starter's OldPC loads the PC at every edge, so by cycle 3 it holds 0x44, not the address of the `jal`. It should load only when IRWrite = 1.
hint: Move `OldPC <= PC;` inside the `if (IRWrite)`: `if (IRWrite) begin Instr <= ReadData; OldPC <= PC; end`
`jal_slice` has the registers and muxes `jal` uses (PC, Instr, OldPC, ALUOut, the ALU as an adder). Fix the OldPC register. The check plays the control, the memory and the J-type extend unit, and runs `jal x3, end` at 0x40.

~~~starter
module jal_slice(input  logic        clk, reset, IRWrite, PCWrite,
                 input  logic [1:0]  ALUSrcA, ALUSrcB, ResultSrc,
                 input  logic [31:0] ReadData, ImmExt,
                 output logic [31:0] PC, OldPC, Instr, ALUOut, Result);
  logic [31:0] SrcA, SrcB, ALUResult;
  always_ff @(posedge clk)
    if (reset)        PC <= 32'h00000040;
    else if (PCWrite) PC <= Result;
  always_ff @(posedge clk) begin
    if (IRWrite) Instr <= ReadData;
    OldPC <= PC;
  end
  always_ff @(posedge clk)
    ALUOut <= ALUResult;

  always_comb
    case (ALUSrcA) 2'b00: SrcA = PC; 2'b01: SrcA = OldPC; default: SrcA = 32'd0; endcase
  always_comb
    case (ALUSrcB) 2'b01: SrcB = ImmExt; 2'b10: SrcB = 32'd4; default: SrcB = 32'd0; endcase
  assign ALUResult = SrcA + SrcB;
  always_comb
    case (ResultSrc) 2'b00: Result = ALUOut; default: Result = ALUResult; endcase
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, IRWrite, PCWrite; logic [1:0] ALUSrcA, ALUSrcB, ResultSrc;
logic [31:0] ReadData, ImmExt, PC, OldPC, Instr, ALUOut, Result;
jal_slice dut(.clk(clk), .reset(reset), .IRWrite(IRWrite), .PCWrite(PCWrite), .ALUSrcA(ALUSrcA),
              .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ReadData(ReadData), .ImmExt(ImmExt),
              .PC(PC), .OldPC(OldPC), .Instr(Instr), .ALUOut(ALUOut), .Result(Result));
always_comb begin
  case (PC)
    32'h40: ReadData = 32'h008001EF;   // jal x3, end
    32'h44: ReadData = 32'h00100113;   // addi x2, x0, 1 (skipped)
    32'h48: ReadData = 32'h00910133;   // end: add x2, x2, x9
    default: ReadData = 32'h0BADF00D;
  endcase
  ImmExt = {{12{Instr[31]}}, Instr[19:12], Instr[20], Instr[30:21], 1'b0};   // J-type (ImmSrc = 11)
end
initial begin
  reset = 1; IRWrite = 0; PCWrite = 0; ALUSrcA = 2'b00; ALUSrcB = 2'b00; ResultSrc = 2'b00;
  @(posedge clk); #1 reset = 0;
  IRWrite = 1; PCWrite = 1; ALUSrcA = 2'b00; ALUSrcB = 2'b10; ResultSrc = 2'b10;   // Fetch
  @(posedge clk); #1
  `CHECK("008001EF jal x3,end after Fetch: PC", PC, 32'h00000044)
  `CHECK("jal after Fetch: OldPC", OldPC, 32'h00000040)
  IRWrite = 0; PCWrite = 0; ALUSrcA = 2'b01; ALUSrcB = 2'b01; ResultSrc = 2'b00;  // Decode
  @(posedge clk); #1
  `CHECK("jal after Decode: ALUOut = OldPC + 8 = target", ALUOut, 32'h00000048)
  `CHECK("jal after Decode: OldPC still 0x40", OldPC, 32'h00000040)
  PCWrite = 1; ALUSrcA = 2'b01; ALUSrcB = 2'b10; ResultSrc = 2'b00;               // JAL
  #6 `CHECK("jal, late in JAL: Result (to the PC) = old ALUOut = target", Result, 32'h00000048)
  @(posedge clk); #1
  `CHECK("jal after JAL: PC = target", PC, 32'h00000048)
  `CHECK("jal after JAL: ALUOut = OldPC + 4 = return address", ALUOut, 32'h00000044)
  PCWrite = 0; ResultSrc = 2'b00; ALUSrcA = 2'b00; ALUSrcB = 2'b00;               // ALUWB
  #6 `CHECK("jal, late in ALUWB: Result (to x3) = return address", Result, 32'h00000044)
  `CHECK("jal, late in ALUWB: PC still the target", PC, 32'h00000048)
  $finish;
end
~~~
~~~solution
module jal_slice(input  logic        clk, reset, IRWrite, PCWrite,
                 input  logic [1:0]  ALUSrcA, ALUSrcB, ResultSrc,
                 input  logic [31:0] ReadData, ImmExt,
                 output logic [31:0] PC, OldPC, Instr, ALUOut, Result);
  logic [31:0] SrcA, SrcB, ALUResult;
  always_ff @(posedge clk)
    if (reset)        PC <= 32'h00000040;
    else if (PCWrite) PC <= Result;
  always_ff @(posedge clk)
    if (IRWrite) begin Instr <= ReadData; OldPC <= PC; end
  always_ff @(posedge clk)
    ALUOut <= ALUResult;

  always_comb
    case (ALUSrcA) 2'b00: SrcA = PC; 2'b01: SrcA = OldPC; default: SrcA = 32'd0; endcase
  always_comb
    case (ALUSrcB) 2'b01: SrcB = ImmExt; 2'b10: SrcB = 32'd4; default: SrcB = 32'd0; endcase
  assign ALUResult = SrcA + SrcB;
  always_comb
    case (ResultSrc) 2'b00: Result = ALUOut; default: Result = ALUResult; endcase
endmodule
~~~
```

## Step 3: The complete FSM

With ExecuteI and JAL, the machine has all 11 states of Ch7B slide 49 (Figure 7.45 in DDCA):

```figure
states
All 11 states. Pick an instruction and count the states until Fetch comes back.
Fetch*@1,0 : -> Decode
Decode@2,0 : lw or sw -> MemAdr; R-type -> ExecuteR; I-type -> ExecuteI; jal -> JAL; beq -> BEQ
MemAdr@0,1 : lw -> MemRead; sw -> MemWrite
ExecuteR@2,1 : -> ALUWB
ExecuteI@3,1 : -> ALUWB
JAL@4,1 : -> ALUWB
BEQ@1,1 : -> Fetch!
MemRead@0,2 : -> MemWB
MemWrite@1,2 : -> Fetch!
ALUWB@3,2 : -> Fetch!
MemWB@0,3 : -> Fetch!
note Fetch | (S0) AdrSrc = 0, IRWrite, ALUSrcA = 00, ALUSrcB = 10, ALUOp = 00, ResultSrc = 10, PCUpdate
note Decode | (S1) ALUSrcA = 01, ALUSrcB = 01, ALUOp = 00
note MemAdr | (S2) ALUSrcA = 10, ALUSrcB = 01, ALUOp = 00
note MemRead | (S3) ResultSrc = 00, AdrSrc = 1
note MemWB | (S4) ResultSrc = 01, RegWrite
note MemWrite | (S5) ResultSrc = 00, AdrSrc = 1, MemWrite
note ExecuteR | (S6) ALUSrcA = 10, ALUSrcB = 00, ALUOp = 10
note ALUWB | (S7) ResultSrc = 00, RegWrite
note ExecuteI | (S8) ALUSrcA = 10, ALUSrcB = 01, ALUOp = 10
note JAL | (S9) ALUSrcA = 01, ALUSrcB = 10, ALUOp = 00, ResultSrc = 00, PCUpdate
note BEQ | (S10) ALUSrcA = 10, ALUSrcB = 00, ALUOp = 01, ResultSrc = 00, Branch
```

| State | Signals it sets |
|---|---|
| S0 Fetch | AdrSrc = 0, IRWrite, ALUSrcA = 00, ALUSrcB = 10, ALUOp = 00, ResultSrc = 10, PCUpdate |
| S1 Decode | ALUSrcA = 01, ALUSrcB = 01, ALUOp = 00 |
| S2 MemAdr | ALUSrcA = 10, ALUSrcB = 01, ALUOp = 00 |
| S3 MemRead | ResultSrc = 00, AdrSrc = 1 |
| S4 MemWB | ResultSrc = 01, RegWrite |
| S5 MemWrite | ResultSrc = 00, AdrSrc = 1, MemWrite |
| S6 ExecuteR | ALUSrcA = 10, ALUSrcB = 00, ALUOp = 10 |
| S7 ALUWB | ResultSrc = 00, RegWrite |
| S8 ExecuteI | ALUSrcA = 10, ALUSrcB = 01, ALUOp = 10 |
| S9 JAL | ALUSrcA = 01, ALUSrcB = 10, ALUOp = 00, ResultSrc = 00, PCUpdate |
| S10 BEQ | ALUSrcA = 10, ALUSrcB = 00, ALUOp = 01, ResultSrc = 00, Branch |

Count the states on each path, Fetch included, for each instruction's cycles: `beq` 3; R-type, I-type, `sw` and `jal` 4; `lw` 5. An opcode the FSM doesn't know goes Fetch, Decode, Fetch: 2 cycles, doing nothing.

```quiz
In the complete FSM, which states raise RegWrite? Select all that apply.

- [x] S4 MemWB
- [x] S7 ALUWB
- [ ] S9 JAL :: JAL loads the PC and computes the return address. x3 is written one cycle later, in ALUWB.
- [ ] S1 Decode :: Decode reads registers but never writes one: it doesn't know the instruction yet.
- [ ] S6 ExecuteR :: ExecuteR's result is still in the ALU. It reaches ALUOut at the end of the state, and ALUWB writes it.
- [ ] S3 MemRead :: MemRead's word reaches Data at its last edge. MemWB writes it one cycle later.

> Only the two write-back states write the register file: MemWB (data from memory, through Data) and ALUWB (an ALU result, through ALUOut). Every value they write was caught in a register at the end of the state before, which is why writing back costs a cycle of its own. R-type, I-type and `jal` all share ALUWB.
```

```code
title: Cycles per instruction, from the FSM
lang: sv
hint: Press Check. The starter says 4 for everything.
hint: Count states on each path, Fetch included: beq 3; R-type, I-type, sw, jal 4; lw 5; anything else 2 (Fetch, Decode, back to Fetch).
hint: `case (op) 7'b0000011: n = 3'd5; 7'b1100011: n = 3'd3; 7'b0100011, 7'b0110011, 7'b0010011, 7'b1101111: n = 3'd4; default: n = 3'd2; endcase`
Write `cycles_of`: how many clock cycles the multicycle processor spends on an instruction with opcode `op`. (Lesson 6 uses these numbers to time whole programs.)

~~~starter
module cycles_of(input  logic [6:0] op,
                 output logic [2:0] n);
  assign n = 3'd4;
endmodule
~~~
~~~check
logic [6:0] op; logic [2:0] n;
cycles_of dut(.op(op), .n(n));
initial begin
  op = 7'b0000011; #1 `CHECK("lw (op 3)", n, 3'd5)
  op = 7'b0100011; #1 `CHECK("sw (op 35)", n, 3'd4)
  op = 7'b0110011; #1 `CHECK("R-type (op 51)", n, 3'd4)
  op = 7'b0010011; #1 `CHECK("I-type ALU (op 19)", n, 3'd4)
  op = 7'b1101111; #1 `CHECK("jal (op 111)", n, 3'd4)
  op = 7'b1100011; #1 `CHECK("beq (op 99)", n, 3'd3)
  op = 7'b0110111; #1 `CHECK("lui (op 55): not in this FSM, Fetch-Decode-Fetch", n, 3'd2)
  $finish;
end
~~~
~~~solution
module cycles_of(input  logic [6:0] op,
                 output logic [2:0] n);
  always_comb
    case (op)
      7'b0000011:                                     n = 3'd5;   // lw
      7'b1100011:                                     n = 3'd3;   // beq
      7'b0100011, 7'b0110011, 7'b0010011, 7'b1101111: n = 3'd4;   // sw, R, I, jal
      default:                                        n = 3'd2;   // unknown
    endcase
endmodule
~~~
```

## Step 4: Put it together

A tempting shortcut for `jal`: by the time the FSM reaches ALUWB, why not write the PC register straight into rd, since the PC "already holds PC + 4"?

```quiz
Why not write the return address into rd from the PC register during ALUWB, instead of computing OldPC + 4 in the JAL state?

- [ ] The PC can't be read during ALUWB, because a register can only be read in the cycle it was written. :: A register's output can be read in any cycle. The issue is what it holds then.
- [ ] Writing the PC into rd would also jump, because rd and the PC share the Result bus. :: The PC loads only when PCWrite = 1, and ALUWB has PCUpdate = 0.
- [x] In ALUWB the PC no longer holds PC + 4: it took the target 0x48 at the end of JAL.
- [ ] It would work, but it is slower, because the PC is farther from the register file. :: It wouldn't work. On paper the wire length doesn't matter here.

> The PC held 0x44 (PC + 4) only in cycles 2 and 3. At edge 3, the end of JAL, it loaded the target 0x48, so in ALUWB it would write 0x48 into x3, and `ret` would land on the wrong instruction. DDCA's margin note next to Example 7.6 points out you *could* use the PC before edge 3, but that needs a new input on the Result mux. Recomputing OldPC + 4 uses only hardware that already exists.
```

Now finish the FSM with the last state.

```code
title: The complete control FSM
lang: sv
hint: Press Check. In the starter `jal` (op 1101111) isn't in Decode's arrows, so it does nothing and takes 2 cycles.
hint: An arrow from Decode to JAL for op 1101111; JAL goes to ALUWB; and JAL's box: ALUSrcA = 01, ALUSrcB = 10, ALUOp = 00, ResultSrc = 00, PCUpdate.
hint: `else if (op == 7'b1101111) nextstate = JAL;`, `ExecuteR, ExecuteI, JAL: nextstate = ALUWB;`, and `JAL: begin ALUSrcA = 2'b01; ALUSrcB = 2'b10; ALUOp = 2'b00; ResultSrc = 2'b00; PCUpdate = 1; end`
This is your `mc_fsm` with ExecuteI. Add the JAL state. The check counts cycles for all six kinds of instruction and reads the JAL and ALUWB boxes.

~~~starter
module mc_fsm(input  logic       clk, reset,
              input  logic [6:0] op,
              output logic       AdrSrc, IRWrite, PCUpdate, Branch, RegWrite, MemWrite,
              output logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ALUOp,
              output logic [3:0] snum);
  typedef enum logic [3:0] {Fetch, Decode, MemAdr, MemRead, MemWB, MemWr,
                            ExecuteR, ALUWB, ExecuteI, JAL, BEQ} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= Fetch;
    else       state <= nextstate;
  assign snum = state;

  always_comb begin
    nextstate = Fetch;
    case (state)
      Fetch:    nextstate = Decode;
      Decode:   if (op == 7'b0000011 || op == 7'b0100011) nextstate = MemAdr;
                else if (op == 7'b0110011)                 nextstate = ExecuteR;
                else if (op == 7'b0010011)                 nextstate = ExecuteI;
                else if (op == 7'b1100011)                 nextstate = BEQ;
      MemAdr:   if (op == 7'b0000011) nextstate = MemRead;
                else                  nextstate = MemWr;
      MemRead:  nextstate = MemWB;
      ExecuteR, ExecuteI: nextstate = ALUWB;
      default:  nextstate = Fetch;
    endcase
  end

  always_comb begin
    AdrSrc = 0; IRWrite = 0; PCUpdate = 0; Branch = 0; RegWrite = 0; MemWrite = 0;
    ALUSrcA = 2'b00; ALUSrcB = 2'b00; ResultSrc = 2'b00; ALUOp = 2'b00;
    case (state)
      Fetch:    begin AdrSrc = 0; IRWrite = 1; ALUSrcA = 2'b00; ALUSrcB = 2'b10;
                      ALUOp = 2'b00; ResultSrc = 2'b10; PCUpdate = 1; end
      Decode:   begin ALUSrcA = 2'b01; ALUSrcB = 2'b01; ALUOp = 2'b00; end
      MemAdr:   begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; ALUOp = 2'b00; end
      MemRead:  begin ResultSrc = 2'b00; AdrSrc = 1; end
      MemWB:    begin ResultSrc = 2'b01; RegWrite = 1; end
      MemWr:    begin ResultSrc = 2'b00; AdrSrc = 1; MemWrite = 1; end
      ExecuteR: begin ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUOp = 2'b10; end
      ExecuteI: begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; ALUOp = 2'b10; end
      ALUWB:    begin ResultSrc = 2'b00; RegWrite = 1; end
      BEQ:      begin ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUOp = 2'b01;
                      ResultSrc = 2'b00; Branch = 1; end
      default: ;
    endcase
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, AdrSrc, IRWrite, PCUpdate, Branch, RegWrite, MemWrite;
logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ALUOp; logic [3:0] snum; logic [6:0] op;
int n;
mc_fsm dut(.clk(clk), .reset(reset), .op(op), .AdrSrc(AdrSrc), .IRWrite(IRWrite), .PCUpdate(PCUpdate),
           .Branch(Branch), .RegWrite(RegWrite), .MemWrite(MemWrite), .ALUSrcA(ALUSrcA),
           .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ALUOp(ALUOp), .snum(snum));
task automatic count(input logic [6:0] o, output int cycles);
  op = o; cycles = 0;
  do begin @(posedge clk); #1 cycles++; end while (snum != 4'd0 && cycles < 9);
endtask
initial begin
  reset = 1; op = 7'b1101111; @(posedge clk); #1 reset = 0;
  @(posedge clk); #1 @(posedge clk); #1
  `CHECK("jal 008001EF: third state is S9 JAL", snum, 4'd9)
  `CHECK("jal JAL: ResultSrc (ALUOut = target, to the PC)", ResultSrc, 2'b00)
  `CHECK("jal JAL: PCUpdate", PCUpdate, 1'b1)
  `CHECK("jal JAL: ALUSrcA (OldPC)", ALUSrcA, 2'b01)
  `CHECK("jal JAL: ALUSrcB (4)", ALUSrcB, 2'b10)
  `CHECK("jal JAL: ALUOp (add)", ALUOp, 2'b00)
  `CHECK("jal JAL: RegWrite (not yet)", RegWrite, 1'b0)
  @(posedge clk); #1
  `CHECK("jal: fourth state is S7 ALUWB", snum, 4'd7)
  `CHECK("jal ALUWB: RegWrite", RegWrite, 1'b1)
  `CHECK("jal ALUWB: PCUpdate (the PC must keep the target)", PCUpdate, 1'b0)
  @(posedge clk); #1
  count(7'b1101111, n); `CHECK("jal takes 4 cycles", n, 4)
  count(7'b0000011, n); `CHECK("lw takes 5 cycles", n, 5)
  count(7'b0100011, n); `CHECK("sw takes 4 cycles", n, 4)
  count(7'b0110011, n); `CHECK("R-type takes 4 cycles", n, 4)
  count(7'b0010011, n); `CHECK("I-type takes 4 cycles", n, 4)
  count(7'b1100011, n); `CHECK("beq takes 3 cycles", n, 3)
  count(7'b0110111, n); `CHECK("unknown opcode (lui) takes 2 cycles", n, 2)
  $finish;
end
~~~
~~~solution
module mc_fsm(input  logic       clk, reset,
              input  logic [6:0] op,
              output logic       AdrSrc, IRWrite, PCUpdate, Branch, RegWrite, MemWrite,
              output logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ALUOp,
              output logic [3:0] snum);
  typedef enum logic [3:0] {Fetch, Decode, MemAdr, MemRead, MemWB, MemWr,
                            ExecuteR, ALUWB, ExecuteI, JAL, BEQ} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= Fetch;
    else       state <= nextstate;
  assign snum = state;

  always_comb begin
    nextstate = Fetch;
    case (state)
      Fetch:    nextstate = Decode;
      Decode:   if (op == 7'b0000011 || op == 7'b0100011) nextstate = MemAdr;
                else if (op == 7'b0110011)                 nextstate = ExecuteR;
                else if (op == 7'b0010011)                 nextstate = ExecuteI;
                else if (op == 7'b1101111)                 nextstate = JAL;
                else if (op == 7'b1100011)                 nextstate = BEQ;
      MemAdr:   if (op == 7'b0000011) nextstate = MemRead;
                else                  nextstate = MemWr;
      MemRead:  nextstate = MemWB;
      ExecuteR, ExecuteI, JAL: nextstate = ALUWB;
      default:  nextstate = Fetch;
    endcase
  end

  always_comb begin
    AdrSrc = 0; IRWrite = 0; PCUpdate = 0; Branch = 0; RegWrite = 0; MemWrite = 0;
    ALUSrcA = 2'b00; ALUSrcB = 2'b00; ResultSrc = 2'b00; ALUOp = 2'b00;
    case (state)
      Fetch:    begin AdrSrc = 0; IRWrite = 1; ALUSrcA = 2'b00; ALUSrcB = 2'b10;
                      ALUOp = 2'b00; ResultSrc = 2'b10; PCUpdate = 1; end
      Decode:   begin ALUSrcA = 2'b01; ALUSrcB = 2'b01; ALUOp = 2'b00; end
      MemAdr:   begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; ALUOp = 2'b00; end
      MemRead:  begin ResultSrc = 2'b00; AdrSrc = 1; end
      MemWB:    begin ResultSrc = 2'b01; RegWrite = 1; end
      MemWr:    begin ResultSrc = 2'b00; AdrSrc = 1; MemWrite = 1; end
      ExecuteR: begin ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUOp = 2'b10; end
      ExecuteI: begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; ALUOp = 2'b10; end
      JAL:      begin ALUSrcA = 2'b01; ALUSrcB = 2'b10; ALUOp = 2'b00;
                      ResultSrc = 2'b00; PCUpdate = 1; end
      ALUWB:    begin ResultSrc = 2'b00; RegWrite = 1; end
      BEQ:      begin ALUSrcA = 2'b10; ALUSrcB = 2'b00; ALUOp = 2'b01;
                      ResultSrc = 2'b00; Branch = 1; end
      default: ;
    endcase
  end
endmodule
~~~
```

The next lesson, [Multicycle performance](#/m7-multi-6), asks whether all this was worth it: is the multicycle processor actually faster?

## Recap

- I-type ALU instructions get one new state, ExecuteI: ExecuteR with ALUSrcB = 01. They share ALUWB, so they take 4 cycles.
- `jal` gets one new state, JAL. Decode already put the target (OldPC + ImmExt, with ImmSrc = 11) in ALUOut. JAL sends it to the PC and computes OldPC + 4 into ALUOut at the same edge. ALUWB writes that into rd. 4 cycles.
- OldPC must hold the instruction's address until cycle 3 for `jal`, which is why it loads only when IRWrite = 1.
- Neither instruction needs new datapath hardware: only FSM states and two instruction-decoder rows.
- The complete FSM has 11 states. Cycles: `beq` 3; R-type, I-type, `sw`, `jal` 4; `lw` 5.
