# The control FSM

```video
YUJhNTpunqI | DDCA Ch7 - Part 9: RISC-V Multicycle Processor Control: lw · Sarah Harris · 10 min
rSodrnsYXQ8 | DDCA Ch7 - Part 10: RISC-V Multicycle Processor Control: Other Instructions · Sarah Harris · 7 min
```

By the end of this lesson you can write the multicycle processor's control as a Moore FSM whose states are the cycles from the last two lessons, and whose outputs are the control signals for each cycle.

In every check of [lw, cycle by cycle](#/m7-multi-2) and [sw, R-type and beq](#/m7-multi-3), the check supplied the control signals cycle by cycle. In the single-cycle processor a combinational decoder did that job ([The main decoder](#/m7-ctrl-1)): the signals depended only on the instruction. Now they depend on the instruction *and* on which cycle of it we're in. Something that knows "which cycle" is a state machine.

## Step 1: Three parts of the control

This is the split from [FSMs that drive registers and counters](#/m3-hdl-4), at 32 bits: a controller FSM decides *when*, and the datapath's registers and muxes do *what*. The control unit has three parts (Ch7B slide 19):

```text
                 +--------------+  AdrSrc, IRWrite, RegWrite, MemWrite,
 op = Instr[6:0]>|   main FSM   |  ALUSrcA, ALUSrcB, ResultSrc, PCUpdate, Branch
                 |  (11 states  |-----------------------------------------> datapath
                 |  by Lesson 5)|  ALUOp --+
                 +--------------+          |       +-------------+
                                           +------>| ALU decoder |---> ALUControl
 Instr[14:12], Instr[30], Instr[5] --------------->| (unchanged) |
                                                   +-------------+
                 +-------------+
 op ------------>| instruction |--------------------------------------> ImmSrc
                 |   decoder   |
                 +-------------+
 PCWrite = PCUpdate | (Branch & Zero)      (one gate, Lesson 3)
```

- The **ALU decoder** is the very same `alu_dec` as in the single-cycle processor ([The ALU decoder](#/m7-ctrl-2)). The FSM drives its ALUOp: 00 add, 01 subtract, 10 "look at funct3".
- The **instruction decoder** gives ImmSrc for the extend unit. ImmSrc depends only on the opcode, not on the cycle: the immediate of a `sw` is in S format in every cycle. So it's a small combinational table, and it doesn't need to be part of the FSM (slide 20):

```text
 op         instruction   ImmSrc
 0000011    lw            00  (I)
 0100011    sw            01  (S)
 0110011    R-type        xx  (no immediate)
 1100011    beq           10  (B)
```

```quiz
Why is ImmSrc made by a separate combinational decoder instead of being an output of the FSM like ALUSrcA?

- [x] ImmSrc depends only on the opcode, which is fixed for the whole instruction.
- [ ] The FSM has run out of output bits, so ImmSrc had to go somewhere else. :: An FSM can have as many outputs as needed. Nothing ran out.
- [ ] ImmSrc must be ready in Fetch, before the FSM has a state to work from. :: ImmExt is first used in Decode. And the FSM is in its Fetch state during Fetch.
- [ ] The extend unit is clocked, so its select can't come from combinational FSM outputs. :: The extend unit is combinational, and the FSM's outputs are combinational too.

> A Moore FSM's outputs depend on the state, which says *which cycle* we are in. ImmSrc doesn't change from cycle to cycle: the immediate's format is fixed by the opcode. A small table from op is enough. Putting it in the FSM would mean repeating the same per-opcode choice in every state.
```

```code
title: The instruction decoder
lang: sv
hint: Press Check. The starter always picks the I format, so a `sw` gets its offset from the wrong bits.
hint: A `case` on `op`: lw (0000011) 00, sw (0100011) 01, beq (1100011) 10. R-type has no immediate, so the `default` can give anything.
hint: `case (op) 7'b0000011: ImmSrc = 2'b00; 7'b0100011: ImmSrc = 2'b01; 7'b1100011: ImmSrc = 2'b10; default: ImmSrc = 2'b00; endcase`
Write `imm_dec`, the table above. The check tests only the three rows that have an immediate.

~~~starter
module imm_dec(input  logic [6:0] op,
               output logic [1:0] ImmSrc);
  assign ImmSrc = 2'b00;
endmodule
~~~
~~~check
logic [6:0] op; logic [1:0] ImmSrc;
imm_dec dut(.op(op), .ImmSrc(ImmSrc));
initial begin
  op = 7'b0000011; #1 `CHECK("lw (op 3): I format", ImmSrc, 2'b00)
  op = 7'b0100011; #1 `CHECK("sw (op 35): S format", ImmSrc, 2'b01)
  op = 7'b1100011; #1 `CHECK("beq (op 99): B format", ImmSrc, 2'b10)
  op = 7'b0000011; #1 `CHECK("lw again: I format", ImmSrc, 2'b00)
  $finish;
end
~~~
~~~solution
module imm_dec(input  logic [6:0] op,
               output logic [1:0] ImmSrc);
  always_comb
    case (op)
      7'b0000011: ImmSrc = 2'b00;   // lw: I
      7'b0100011: ImmSrc = 2'b01;   // sw: S
      7'b1100011: ImmSrc = 2'b10;   // beq: B
      default:    ImmSrc = 2'b00;   // R-type: no immediate, don't care
    endcase
endmodule
~~~
```

## Step 2: Outputs from the state alone, and the declutter rule

Each cycle from the last two lessons becomes a state, and each state's box lists that cycle's control signals. That is a **Moore** machine ([Moore and Mealy machines](#/m3-fsm-4)): the outputs depend only on the state. Here is the `lw` path, slides 22 to 30:

```text
 reset --> S0 Fetch          S1 Decode        S2 MemAdr        S3 MemRead       S4 MemWB
           AdrSrc = 0   -->  ALUSrcA = 01 --> ALUSrcA = 10 --> ResultSrc = 00   ResultSrc = 01
           IRWrite           ALUSrcB = 01     ALUSrcB = 01     AdrSrc = 1  -->  RegWrite
           ALUSrcA = 00      ALUOp = 00       ALUOp = 00                         |
           ALUSrcB = 10                                                          |
           ALUOp = 00                                                            |
           ResultSrc = 10                                                        |
           PCUpdate     <--------------------------------------------------------+
```

The boxes would be huge if every signal were written in every state, so the slides use a rule (slide 21):

- **Write enables** (RegWrite, MemWrite, IRWrite, PCUpdate, Branch) are 0 in any state that doesn't list them. They must be: a stray 1 writes something.
- **Every other signal** not listed is a **don't care**. A mux select that isn't listed picks something nobody uses.

In SystemVerilog that rule is the "defaults first" habit from [always_comb and if](#/m2-proc-1): set every output to 0 at the top, then each state changes only what its box lists. The defaults also stop a latch ([case statements and inferred latches](#/m2-proc-2)). A 0 is a fine value for a don't care.

```quiz
MemRead's box lists no ALUSrcA or ALUSrcB, so the ALU adds whatever the default selects pick, and ALUOut catches that junk at edge 4. Why doesn't that break the `lw`?

- [ ] It would break it, so the hardware keeps ALUOut's old value whenever ALUSrcA isn't listed. :: ALUOut has no enable. It loads at every edge, junk included.
- [ ] The default ALUSrcA = 00 picks the PC, and PC + WriteData happens to equal the address. :: It doesn't. It's a meaningless sum, and that's fine.
- [x] The address was needed only during cycle 4, and it was in ALUOut for all of cycle 4.
- [ ] MemRead lasts two cycles, so the junk is replaced before the memory reads the address. :: MemRead is one cycle, like every state.

> ALUOut caught the address at edge 3, so it shows it for all of cycle 4, which is exactly when the memory reads it (through Result and Adr). By edge 4 the memory's word is in Data, and the address is never needed again. So overwriting ALUOut at edge 4 harms nothing. That's what "don't care" means: no later cycle reads the value.
```

```code
title: The lw states
lang: sv
hint: Press Check. The starter does PC + 4 in MemWB, at the end of the instruction, and leaves out three states.
hint: Copy each box: Fetch: IRWrite, ALUSrcB = 10, ResultSrc = 10, PCUpdate (AdrSrc and ALUSrcA are 0 by default). Decode: ALUSrcA = 01, ALUSrcB = 01. MemAdr: ALUSrcA = 10, ALUSrcB = 01. MemRead: AdrSrc = 1. MemWB: ResultSrc = 01, RegWrite.
hint: `Fetch: begin IRWrite = 1; ALUSrcB = 2'b10; ResultSrc = 2'b10; PCUpdate = 1; end` ... `MemWB: begin ResultSrc = 2'b01; RegWrite = 1; end`
`lw_ring` is an FSM that only runs loads: five states in a ring. The state register and the arrows are done. Write the output block: defaults first, then one line per state from the boxes above. The check reads the outputs in every cycle, twice around (only the signals each box cares about).

~~~starter
module lw_ring(input  logic       clk, reset,
               output logic       AdrSrc, IRWrite, PCUpdate, RegWrite,
               output logic [1:0] ALUSrcA, ALUSrcB, ResultSrc);
  typedef enum logic [2:0] {Fetch, Decode, MemAdr, MemRead, MemWB} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= Fetch;
    else       state <= nextstate;

  always_comb
    case (state)
      Fetch:   nextstate = Decode;
      Decode:  nextstate = MemAdr;
      MemAdr:  nextstate = MemRead;
      MemRead: nextstate = MemWB;
      default: nextstate = Fetch;
    endcase

  always_comb begin
    AdrSrc = 0; IRWrite = 0; PCUpdate = 0; RegWrite = 0;      // write enables (and AdrSrc)
    ALUSrcA = 2'b00; ALUSrcB = 2'b00; ResultSrc = 2'b00;      // don't cares
    case (state)
      Fetch:   begin IRWrite = 1; end
      MemWB:   begin ResultSrc = 2'b01; RegWrite = 1;
                     ALUSrcB = 2'b10; PCUpdate = 1; end         // PC + 4 at the end?
      default: ;
    endcase
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, AdrSrc, IRWrite, PCUpdate, RegWrite; logic [1:0] ALUSrcA, ALUSrcB, ResultSrc;
lw_ring dut(.clk(clk), .reset(reset), .AdrSrc(AdrSrc), .IRWrite(IRWrite), .PCUpdate(PCUpdate),
            .RegWrite(RegWrite), .ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc));
initial begin
  reset = 1; @(posedge clk); #1 reset = 0;
  for (int k = 1; k <= 2; k++) begin
    `CHECK($sformatf("lw %0d, Fetch: AdrSrc", k), AdrSrc, 1'b0)
    `CHECK($sformatf("lw %0d, Fetch: IRWrite", k), IRWrite, 1'b1)
    `CHECK($sformatf("lw %0d, Fetch: ALUSrcA (PC)", k), ALUSrcA, 2'b00)
    `CHECK($sformatf("lw %0d, Fetch: ALUSrcB (4)", k), ALUSrcB, 2'b10)
    `CHECK($sformatf("lw %0d, Fetch: ResultSrc (ALUResult)", k), ResultSrc, 2'b10)
    `CHECK($sformatf("lw %0d, Fetch: PCUpdate", k), PCUpdate, 1'b1)
    `CHECK($sformatf("lw %0d, Fetch: RegWrite", k), RegWrite, 1'b0)
    @(posedge clk); #1
    `CHECK($sformatf("lw %0d, Decode: ALUSrcA (OldPC)", k), ALUSrcA, 2'b01)
    `CHECK($sformatf("lw %0d, Decode: ALUSrcB (ImmExt)", k), ALUSrcB, 2'b01)
    `CHECK($sformatf("lw %0d, Decode: IRWrite", k), IRWrite, 1'b0)
    `CHECK($sformatf("lw %0d, Decode: PCUpdate", k), PCUpdate, 1'b0)
    `CHECK($sformatf("lw %0d, Decode: RegWrite", k), RegWrite, 1'b0)
    @(posedge clk); #1
    `CHECK($sformatf("lw %0d, MemAdr: ALUSrcA (A)", k), ALUSrcA, 2'b10)
    `CHECK($sformatf("lw %0d, MemAdr: ALUSrcB (ImmExt)", k), ALUSrcB, 2'b01)
    `CHECK($sformatf("lw %0d, MemAdr: IRWrite, PCUpdate, RegWrite", k), {IRWrite, PCUpdate, RegWrite}, 3'b000)
    @(posedge clk); #1
    `CHECK($sformatf("lw %0d, MemRead: AdrSrc (Result)", k), AdrSrc, 1'b1)
    `CHECK($sformatf("lw %0d, MemRead: ResultSrc (ALUOut)", k), ResultSrc, 2'b00)
    `CHECK($sformatf("lw %0d, MemRead: IRWrite, PCUpdate, RegWrite (too early)", k), {IRWrite, PCUpdate, RegWrite}, 3'b000)
    @(posedge clk); #1
    `CHECK($sformatf("lw %0d, MemWB: ResultSrc (Data)", k), ResultSrc, 2'b01)
    `CHECK($sformatf("lw %0d, MemWB: RegWrite", k), RegWrite, 1'b1)
    `CHECK($sformatf("lw %0d, MemWB: IRWrite, PCUpdate", k), {IRWrite, PCUpdate}, 2'b00)
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module lw_ring(input  logic       clk, reset,
               output logic       AdrSrc, IRWrite, PCUpdate, RegWrite,
               output logic [1:0] ALUSrcA, ALUSrcB, ResultSrc);
  typedef enum logic [2:0] {Fetch, Decode, MemAdr, MemRead, MemWB} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= Fetch;
    else       state <= nextstate;

  always_comb
    case (state)
      Fetch:   nextstate = Decode;
      Decode:  nextstate = MemAdr;
      MemAdr:  nextstate = MemRead;
      MemRead: nextstate = MemWB;
      default: nextstate = Fetch;
    endcase

  always_comb begin
    AdrSrc = 0; IRWrite = 0; PCUpdate = 0; RegWrite = 0;      // write enables (and AdrSrc)
    ALUSrcA = 2'b00; ALUSrcB = 2'b00; ResultSrc = 2'b00;      // don't cares
    case (state)
      Fetch:   begin AdrSrc = 0; IRWrite = 1; ALUSrcA = 2'b00; ALUSrcB = 2'b10;
                     ResultSrc = 2'b10; PCUpdate = 1; end
      Decode:  begin ALUSrcA = 2'b01; ALUSrcB = 2'b01; end
      MemAdr:  begin ALUSrcA = 2'b10; ALUSrcB = 2'b01; end
      MemRead: begin ResultSrc = 2'b00; AdrSrc = 1; end
      MemWB:   begin ResultSrc = 2'b01; RegWrite = 1; end
      default: ;
    endcase
  end
endmodule
~~~
```

## Step 3: Branching out of Decode

The other instructions leave the `lw` path after Decode (slides 32 to 42). The FSM picks the arrow from the opcode:

```text
                          S1 Decode
     op = lw or sw  /      | op = R-type      \  op = beq
                   v       v                   v
           S2 MemAdr       S6 ExecuteR         S10 BEQ
           ALUSrcA = 10    ALUSrcA = 10        ALUSrcA = 10
           ALUSrcB = 01    ALUSrcB = 00        ALUSrcB = 00
           ALUOp = 00      ALUOp = 10          ALUOp = 01
      lw /     \ sw             |              ResultSrc = 00
        v       v               v              Branch
 S3 MemRead   S5 MemWrite     S7 ALUWB              |
 ResultSrc=00 ResultSrc = 00  ResultSrc = 00        |
 AdrSrc = 1   AdrSrc = 1      RegWrite              |
     |        MemWrite          |                   |
     v          |               |                   |
 S4 MemWB       |               |                   |
 ResultSrc = 01 |               |                   |
 RegWrite       |               |                   |
     |          v               v                   v
     +------------------------------------------> S0 Fetch
```

Why does every instruction pass through Decode before the paths split? During Fetch, `Instr` still holds the *previous* instruction. The new word loads only at edge 1, the end of Fetch. So the first cycle in which the FSM can see the new opcode is Decode, and the arrow out of Decode is the first place it can choose. That's also why Decode's work (read registers, compute OldPC + ImmExt) is the same for every instruction.

Count the states on each path and you get the cycle counts from the last lessons: `lw` 5, `sw` 4, R-type 4, `beq` 3.

```quiz
Why do the arrows that pick an instruction's path leave Decode, and not Fetch?

- [ ] Fetch is busy computing PC + 4, so the FSM has no time left to look at the opcode. :: The next-state logic is separate from the ALU. The problem is what `op` holds during Fetch.
- [ ] The opcode comes out of the register file, and the register file is read in Decode. :: The opcode is part of the instruction word itself, `Instr[6:0]`.
- [ ] A Moore machine may have only one arrow leaving the state that reset goes to. :: Any state may have several arrows. The question is when the opcode is there to choose with.
- [x] During Fetch, `Instr` still holds the last word; the new opcode arrives at edge 1.

> The FSM picks its next state from `op = Instr[6:0]`. All through Fetch, `Instr` still shows the previous instruction, because the new word loads only at the edge that ends Fetch. So an arrow out of Fetch would choose using the *old* opcode. Decode is the first cycle with the right opcode on `op`, so the paths split there. Every state is one cycle, so each path's length is that instruction's cycle count.
```

The code is the three-block FSM from [The three-block FSM](#/m3-hdl-1): a state register, a next-state block and an output block, with a `typedef enum` naming the states. The whole FSM for these four kinds of instruction is below. The state named MemWrite on the slides is called `MemWr` here, because `MemWrite` is already an output's name. The states are listed in the slides' order, so their numbers match S0 to S10; the output `snum` shows the number, for the checks. S8 and S9 (ExecuteI and JAL) are listed but unused until the next lesson.

The next-state block starts with `nextstate = Fetch;`: every state that isn't given an arrow goes back to Fetch. That covers the four last states, and an unknown opcode in Decode, which just moves on to the next instruction.

```code
title: The next-state logic
lang: sv
hint: Press Check. The starter sends every instruction from Decode to MemAdr, and every MemAdr to MemRead.
hint: Decode: lw (0000011) or sw (0100011) to MemAdr, R-type (0110011) to ExecuteR, beq (1100011) to BEQ. MemAdr: lw to MemRead, otherwise MemWr. MemRead to MemWB, ExecuteR to ALUWB. Use `if`/`else` (iverilog rejects `?:` between enum names).
hint: `Decode: if (op == 7'b0000011 || op == 7'b0100011) nextstate = MemAdr; else if (op == 7'b0110011) nextstate = ExecuteR; else if (op == 7'b1100011) nextstate = BEQ;` and `MemAdr: if (op == 7'b0000011) nextstate = MemRead; else nextstate = MemWr;`
`mc_fsm` has the state register and the output block (every box from the diagram). Write the next-state block. The check counts the cycles each instruction takes, from one Fetch to the next, and follows the states.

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
  assign snum = state;                       // S0 .. S10, as on the slides

  always_comb begin                          // next state
    nextstate = Fetch;
    case (state)
      Fetch:   nextstate = Decode;
      Decode:  nextstate = MemAdr;
      MemAdr:  nextstate = MemRead;
      MemRead: nextstate = MemWB;
      default: nextstate = Fetch;
    endcase
  end

  always_comb begin                          // outputs: one box per state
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
task automatic count(input logic [6:0] o, output int cycles);   // from Fetch to the next Fetch
  op = o; cycles = 0;
  do begin @(posedge clk); #1 cycles++; end while (snum != 4'd0 && cycles < 9);
endtask
initial begin
  reset = 1; op = 7'b0000011; @(posedge clk); #1 reset = 0;
  `CHECK("after reset: S0 Fetch", snum, 4'd0)
  count(7'b0000011, n); `CHECK("lw takes 5 cycles", n, 5)
  count(7'b0100011, n); `CHECK("sw takes 4 cycles", n, 4)
  count(7'b0110011, n); `CHECK("R-type takes 4 cycles", n, 4)
  count(7'b1100011, n); `CHECK("beq takes 3 cycles", n, 3)
  op = 7'b0100011; @(posedge clk); #1 `CHECK("sw: S1 Decode", snum, 4'd1)
  @(posedge clk); #1 `CHECK("sw: S2 MemAdr", snum, 4'd2)
  @(posedge clk); #1 `CHECK("sw: S5 MemWrite", snum, 4'd5)
  `CHECK("sw, MemWrite state: MemWrite", MemWrite, 1'b1)
  @(posedge clk); #1 op = 7'b1100011; @(posedge clk); #1 `CHECK("beq: S1 Decode", snum, 4'd1)
  @(posedge clk); #1 `CHECK("beq: S10 BEQ", snum, 4'd10)
  `CHECK("beq, BEQ state: Branch", Branch, 1'b1)
  @(posedge clk); #1 op = 7'b0110011; @(posedge clk); #1 @(posedge clk); #1
  `CHECK("R-type: S6 ExecuteR", snum, 4'd6)
  @(posedge clk); #1 `CHECK("R-type: S7 ALUWB", snum, 4'd7)
  @(posedge clk); #1 op = 7'b0000000; @(posedge clk); #1 @(posedge clk); #1
  `CHECK("unknown opcode: Decode goes back to S0 Fetch", snum, 4'd0)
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
  assign snum = state;                       // S0 .. S10, as on the slides

  always_comb begin                          // next state
    nextstate = Fetch;
    case (state)
      Fetch:    nextstate = Decode;
      Decode:   if (op == 7'b0000011 || op == 7'b0100011) nextstate = MemAdr;   // lw, sw
                else if (op == 7'b0110011)                 nextstate = ExecuteR; // R-type
                else if (op == 7'b1100011)                 nextstate = BEQ;      // beq
      MemAdr:   if (op == 7'b0000011) nextstate = MemRead;
                else                  nextstate = MemWr;
      MemRead:  nextstate = MemWB;
      ExecuteR: nextstate = ALUWB;
      default:  nextstate = Fetch;           // MemWB, MemWr, ALUWB, BEQ
    endcase
  end

  always_comb begin                          // outputs: one box per state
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
```

## Step 4: Put it together

The whole control unit: the FSM, the ALU decoder (the single-cycle `alu_dec`), the instruction decoder, and the PCWrite gate. It takes the instruction word and Zero, and gives every control signal the datapath needs, cycle by cycle.

Trace `beq x4, x4, L7` (0xFE420AE3) through it, with Zero coming back from the ALU:

```text
 cycle  state    ALUOp  ALUControl  ImmSrc  Branch  PCUpdate  Zero        PCWrite
 1      Fetch    00     000 (add)   (old)   0       1         -           1   PC <- PC + 4
 2      Decode   00     000 (add)   10      0       0         -           0   ALUOut <- target
 3      BEQ      01     001 (sub)   10      1       0         1 (equal)   1   PC <- target
```

In Decode Zero might be 1 by accident (whatever the ALU's sum is), but Branch is 0 there, so PCWrite stays 0. Zero only matters in the one state where Branch = 1.

```quiz
`sub x7, x7, x2` (0x402383B3) is in its ExecuteR cycle. What ALUControl does the control unit give? Type the 3 bits.

= 001
hint: ExecuteR sets ALUOp = 10, so the ALU decoder looks at funct3, op5 and funct7b5.
hint: funct3 = 000 and both bit 30 (funct7b5) and bit 5 (op5) are 1 for an R-type `sub`.

> ExecuteR sends ALUOp = 10, so `alu_dec` looks at the word: funct3 = 000, and Instr[30] = 1 with Instr[5] = 1, so it is an R-type subtract: ALUControl = 001. In Fetch and Decode of the same instruction the FSM sends ALUOp = 00, and the same decoder gives 000 (add). One decoder, different answers in different cycles, because the FSM changes its input.
```

```code
title: The multicycle control unit
lang: sv
hint: Press Check. The starter ties the ALU decoder's ALUOp to 00, so ExecuteR never ORs or subtracts, and PCWrite ignores Branch and Zero.
hint: Connect `alu_dec`'s `ALUOp` to the FSM's `ALUOp` wire. PCWrite is PCUpdate, or Branch and Zero.
hint: `.ALUOp(ALUOp)` in the `alu_dec` instance, and `assign PCWrite = PCUpdate | (Branch & Zero);`
`mc_control` connects the three parts. `alu_dec`, `imm_dec` and `mc_fsm` are given (yours from Step 3, the ALU decoder from the single-cycle unit). Fix the two marked lines. The check feeds the words of `or`, `sub`, `sw`, a taken and a not-taken `beq`, and `lw`, loading each new word when Fetch ends, and plays Zero.

~~~starter
module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30] & instr[5];      // funct7b5 & op5: R-type sub only
  always_comb
    case (ALUOp)
      2'b00: ALUControl = 3'b000;         // add (lw, sw)
      2'b01: ALUControl = 3'b001;         // subtract (beq)
      default:
        case (instr[14:12])               // funct3
          3'b000:  ALUControl = sub ? 3'b001 : 3'b000;
          3'b010:  ALUControl = 3'b101;   // slt, slti
          3'b110:  ALUControl = 3'b011;   // or, ori
          3'b111:  ALUControl = 3'b010;   // and, andi
          default: ALUControl = 3'b000;
        endcase
    endcase
endmodule

module imm_dec(input  logic [6:0] op,
               output logic [1:0] ImmSrc);
  always_comb
    case (op)
      7'b0000011: ImmSrc = 2'b00;   // lw: I
      7'b0100011: ImmSrc = 2'b01;   // sw: S
      7'b1100011: ImmSrc = 2'b10;   // beq: B
      default:    ImmSrc = 2'b00;   // R-type: no immediate, don't care
    endcase
endmodule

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

module mc_control(input  logic        clk, reset, Zero,
                  input  logic [31:0] Instr,
                  output logic        AdrSrc, IRWrite, PCWrite, RegWrite, MemWrite,
                  output logic [1:0]  ALUSrcA, ALUSrcB, ResultSrc, ImmSrc,
                  output logic [2:0]  ALUControl,
                  output logic [3:0]  snum);
  logic PCUpdate, Branch;
  logic [1:0] ALUOp;
  mc_fsm  fsm(.clk(clk), .reset(reset), .op(Instr[6:0]), .AdrSrc(AdrSrc), .IRWrite(IRWrite),
              .PCUpdate(PCUpdate), .Branch(Branch), .RegWrite(RegWrite), .MemWrite(MemWrite),
              .ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ALUOp(ALUOp), .snum(snum));
  alu_dec ad(.instr(Instr), .ALUOp(2'b00), .ALUControl(ALUControl));     // fix: ALUOp
  imm_dec id(.op(Instr[6:0]), .ImmSrc(ImmSrc));
  assign PCWrite = PCUpdate;                                              // fix: PCWrite
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, Zero, AdrSrc, IRWrite, PCWrite, RegWrite, MemWrite;
logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ImmSrc; logic [2:0] ALUControl; logic [3:0] snum;
logic [31:0] Instr;
mc_control dut(.clk(clk), .reset(reset), .Zero(Zero), .Instr(Instr), .AdrSrc(AdrSrc), .IRWrite(IRWrite),
               .PCWrite(PCWrite), .RegWrite(RegWrite), .MemWrite(MemWrite), .ALUSrcA(ALUSrcA),
               .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ImmSrc(ImmSrc), .ALUControl(ALUControl), .snum(snum));
task automatic fetch(input logic [31:0] w, input string name);   // Fetch: the datapath loads w at the edge
  Zero = 0; #1
  `CHECK({name, " Fetch: IRWrite"}, IRWrite, 1'b1)
  `CHECK({name, " Fetch: PCWrite (PC + 4)"}, PCWrite, 1'b1)
  `CHECK({name, " Fetch: ALUControl (add)"}, ALUControl, 3'b000)
  @(posedge clk); #1 Instr = w; #1;
endtask
initial begin
  Instr = 32'h0; Zero = 0; reset = 1; @(posedge clk); #1 reset = 0;
  fetch(32'h0062E233, "0062E233 or x4,x5,x6");
  Zero = 1; #1 `CHECK("or Decode: PCWrite stays 0 even if Zero=1", PCWrite, 1'b0)
  `CHECK("or Decode: ALUControl (add, for OldPC + ImmExt)", ALUControl, 3'b000)
  @(posedge clk); #1 Zero = 0;
  `CHECK("or ExecuteR: ALUControl (OR)", ALUControl, 3'b011)
  `CHECK("or ExecuteR: ALUSrcB (WriteData)", ALUSrcB, 2'b00)
  @(posedge clk); #1 `CHECK("or ALUWB: RegWrite", RegWrite, 1'b1)
  @(posedge clk);
  fetch(32'h402383B3, "402383B3 sub x7,x7,x2");
  @(posedge clk); #1 `CHECK("sub ExecuteR: ALUControl (subtract)", ALUControl, 3'b001)
  @(posedge clk); @(posedge clk);
  fetch(32'h0064A423, "0064A423 sw x6,8(x9)");
  `CHECK("sw Decode: ImmSrc (S)", ImmSrc, 2'b01)
  @(posedge clk); #1 `CHECK("sw MemAdr: ALUControl (add)", ALUControl, 3'b000)
  @(posedge clk); #1 `CHECK("sw MemWrite: MemWrite", MemWrite, 1'b1)
  `CHECK("sw MemWrite: PCWrite", PCWrite, 1'b0)
  @(posedge clk);
  fetch(32'hFE420AE3, "FE420AE3 beq x4,x4,L7");
  `CHECK("beq Decode: ImmSrc (B)", ImmSrc, 2'b10)
  `CHECK("beq Decode: PCWrite", PCWrite, 1'b0)
  @(posedge clk); #1 Zero = 1; #1
  `CHECK("beq BEQ: ALUControl (subtract)", ALUControl, 3'b001)
  `CHECK("beq BEQ, Zero=1 (taken): PCWrite", PCWrite, 1'b1)
  @(posedge clk);
  fetch(32'h00520463, "00520463 beq x4,x5,+8");
  @(posedge clk); #1 Zero = 0; #1
  `CHECK("beq BEQ, Zero=0 (not taken): PCWrite", PCWrite, 1'b0)
  @(posedge clk);
  fetch(32'hFFC4A303, "FFC4A303 lw x6,-4(x9)");
  `CHECK("lw Decode: ImmSrc (I)", ImmSrc, 2'b00)
  @(posedge clk); @(posedge clk); #1
  `CHECK("lw MemRead: AdrSrc", AdrSrc, 1'b1)
  `CHECK("lw MemRead: RegWrite (not yet)", RegWrite, 1'b0)
  @(posedge clk); #1 `CHECK("lw MemWB: RegWrite", RegWrite, 1'b1)
  `CHECK("lw MemWB: ResultSrc (Data)", ResultSrc, 2'b01)
  @(posedge clk); #1 `CHECK("after lw: back in S0 Fetch", snum, 4'd0)
  $finish;
end
~~~
~~~solution
module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30] & instr[5];      // funct7b5 & op5: R-type sub only
  always_comb
    case (ALUOp)
      2'b00: ALUControl = 3'b000;         // add (lw, sw)
      2'b01: ALUControl = 3'b001;         // subtract (beq)
      default:
        case (instr[14:12])               // funct3
          3'b000:  ALUControl = sub ? 3'b001 : 3'b000;
          3'b010:  ALUControl = 3'b101;   // slt, slti
          3'b110:  ALUControl = 3'b011;   // or, ori
          3'b111:  ALUControl = 3'b010;   // and, andi
          default: ALUControl = 3'b000;
        endcase
    endcase
endmodule

module imm_dec(input  logic [6:0] op,
               output logic [1:0] ImmSrc);
  always_comb
    case (op)
      7'b0000011: ImmSrc = 2'b00;   // lw: I
      7'b0100011: ImmSrc = 2'b01;   // sw: S
      7'b1100011: ImmSrc = 2'b10;   // beq: B
      default:    ImmSrc = 2'b00;   // R-type: no immediate, don't care
    endcase
endmodule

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

module mc_control(input  logic        clk, reset, Zero,
                  input  logic [31:0] Instr,
                  output logic        AdrSrc, IRWrite, PCWrite, RegWrite, MemWrite,
                  output logic [1:0]  ALUSrcA, ALUSrcB, ResultSrc, ImmSrc,
                  output logic [2:0]  ALUControl,
                  output logic [3:0]  snum);
  logic PCUpdate, Branch;
  logic [1:0] ALUOp;
  mc_fsm  fsm(.clk(clk), .reset(reset), .op(Instr[6:0]), .AdrSrc(AdrSrc), .IRWrite(IRWrite),
              .PCUpdate(PCUpdate), .Branch(Branch), .RegWrite(RegWrite), .MemWrite(MemWrite),
              .ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ALUOp(ALUOp), .snum(snum));
  alu_dec ad(.instr(Instr), .ALUOp(ALUOp), .ALUControl(ALUControl));
  imm_dec id(.op(Instr[6:0]), .ImmSrc(ImmSrc));
  assign PCWrite = PCUpdate | (Branch & Zero);
endmodule
~~~
```

The control unit is built for `lw`, `sw`, R-type and `beq`. The next lesson, [Adding I-type and jal to the FSM](#/m7-multi-5), fills in the two unused states.

## Recap

- The multicycle control is a main FSM (when), plus the unchanged ALU decoder and a small instruction decoder for ImmSrc (what), plus the gate PCWrite = PCUpdate | (Branch & Zero).
- It is a Moore machine: each state is one cycle, and its box lists that cycle's control signals.
- Declutter rule: write enables not listed are 0; other signals not listed are don't cares. In code: every output gets a default of 0 first.
- Every instruction goes Fetch, Decode, then branches on the opcode, because the new opcode reaches `Instr` only at the end of Fetch.
- An instruction's cycle count is the number of states on its path: `lw` 5, `sw` 4, R-type 4, `beq` 3.
