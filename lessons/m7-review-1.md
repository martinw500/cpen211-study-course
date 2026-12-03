# Review: one instruction, two machines

By the end of this lesson you can follow one instruction through the single-cycle and the multicycle processor, say which control signals each one raises and when, and count what each machine pays in cycles and picoseconds.

## Step 1: One instruction, one cycle or four

The single-cycle processor does a whole instruction in one clock period. Every wire of the datapath is used at once, and the control signals stay fixed until the edge ([lw through the datapath](#/m7-dp-2), [sw: a second immediate format and MemWrite](#/m7-dp-3)). The multicycle processor does one slow step per cycle, and its nonarchitectural registers (`Instr`, `OldPC`, `A`, `WriteData`, `ALUOut`, `Data`) carry each step's result into the next cycle ([Why break an instruction into steps?](#/m7-multi-1), [sw, R-type and beq on the multicycle datapath](#/m7-multi-3)).

Take `sw x6, 8(x5)`. In both machines the ALU adds rs1 and the immediate 8 to make the address, and the memory is written with rs2. What differs is *when*:

```text
 single-cycle (1 cycle of 750 ps)   ALUSrc = 1, ImmSrc = 01, MemWrite = 1, RegWrite = 0
                                    all fixed from the first instant; memory written at the one edge
 multicycle (4 cycles of 375 ps)    Fetch    IRWrite = 1, PC <- PC + 4
                                    Decode   A <- x5, WriteData <- x6
                                    MemAdr   the ALU adds x5 + 8; ALUOut catches it at the edge
                                    MemWr    ResultSrc = 00, AdrSrc = 1: the memory sees ALUOut;
                                             MemWrite = 1: memory written at the edge
```

(The slides call the last state MemWrite. The course's `mc_fsm` names it `MemWr`, because `MemWrite` is already the name of an output.)

```quiz
Someone wants `sw` to take 3 cycles. In MemAdr they set ResultSrc = 10 and AdrSrc = 1, so the fresh sum goes straight from the ALU through Result to the memory, and they raise MemWrite there. The store lands at the right address. What does the change cost?

- [x] One state now chains the ALU and the memory, so the clock period of every cycle must fit both.
- [ ] Nothing: `sw` drops to 3 cycles, the CPI falls a little, and every other instruction stays the same. :: Tc must fit the slowest path of any state. That state now chains the ALU and the memory, so every cycle of every instruction gets longer.
- [ ] The store writes the wrong data, because `WriteData` catches x6 only at the edge that ends MemAdr. :: `WriteData` caught x6 at edge 2, the end of Decode. It holds it all through MemAdr.
- [ ] The memory is still busy fetching the next instruction during MemAdr, so the write has to wait. :: The next instruction is fetched only after the `sw` ends. Nothing else uses the memory in MemAdr.

> The new MemAdr path runs A, the SrcA mux, the ALU, the Result mux, the Adr mux and then the memory, all in one cycle. That is the ALU and the memory back to back, the very sum the multicycle design split apart ([Multicycle performance](#/m7-multi-6)). Saving one cycle on `sw` would stretch Tc for every instruction. The real design waits instead: ALUOut catches the address at edge 3, and MemWr starts from that register.
```

A fast way to check you have the multicycle picture: write a meter that watches the FSM's state and counts clock cycles and instructions. An instruction is finished in the state after which the FSM goes back to `Fetch`. The states are numbered as on the course's `mc_fsm` output `snum`: Fetch 0, Decode 1, MemAdr 2, MemRead 3, MemWB 4, MemWr 5, ExecuteR 6, ALUWB 7, ExecuteI 8, JAL 9, BEQ 10. `JAL` goes on to `ALUWB`, so the last state of `jal` is `ALUWB`.

```code
title: A CPI meter on the FSM
lang: sv
hint: Press Check. The starter counts every cycle but only the R-type's last state, ALUWB, so a `lw` or a `beq` never counts as finished.
hint: Four states end an instruction: MemWB (4), MemWr (5), ALUWB (7) and BEQ (10). `Fetch` is not one of them, it starts the next instruction.
hint: `if (state == 4'd4 || state == 4'd5 || state == 4'd7 || state == 4'd10) instrs <= instrs + 1;`
Write `cpi_meter`: on each clock edge `cycles` goes up by 1, and `instrs` goes up by 1 when `state` is a last state. `reset` (synchronous) clears both.

~~~starter
module cpi_meter(input  logic       clk, reset,
                 input  logic [3:0] state,
                 output logic [7:0] cycles, instrs);
  always_ff @(posedge clk)
    if (reset) begin
      cycles <= 0;
      instrs <= 0;
    end else begin
      cycles <= cycles + 1;
      if (state == 4'd7) instrs <= instrs + 1;
    end
endmodule
~~~
~~~check
logic clk = 0, reset = 1;
logic [3:0] state = 0;
logic [7:0] cycles, instrs;
always #5 clk = ~clk;
cpi_meter dut(.clk(clk), .reset(reset), .state(state), .cycles(cycles), .instrs(instrs));
task automatic step(input [3:0] s);
  begin state = s; @(posedge clk); #1; end
endtask
initial begin
  @(posedge clk); #1;
  `CHECK("reset: cycles 0", cycles, 8'd0)
  `CHECK("reset: instrs 0", instrs, 8'd0)
  reset = 0;
  step(0); step(1); step(2); step(3);
  `CHECK("lw mid-way (4 cycles): not finished", instrs, 8'd0)
  step(4);
  `CHECK("lw: 5 cycles", cycles, 8'd5)
  `CHECK("lw: 1 instruction", instrs, 8'd1)
  step(0); step(1); step(10);
  `CHECK("beq: 8 cycles in all", cycles, 8'd8)
  `CHECK("beq (3 cycles): 2 instructions", instrs, 8'd2)
  step(0); step(1); step(2); step(5);
  `CHECK("sw: 12 cycles in all", cycles, 8'd12)
  `CHECK("sw: 3 instructions", instrs, 8'd3)
  step(0); step(1); step(6);
  `CHECK("R-type mid-way (ExecuteR): still 3", instrs, 8'd3)
  step(7);
  `CHECK("R-type: 16 cycles", cycles, 8'd16)
  `CHECK("R-type: 4 instructions", instrs, 8'd4)
  step(0); step(1); step(9); step(7);
  `CHECK("jal ends in ALUWB: 5 instructions", instrs, 8'd5)
  step(0); step(1);
  `CHECK("a started instruction is not counted", instrs, 8'd5)
  $finish;
end
~~~
~~~solution
module cpi_meter(input  logic       clk, reset,
                 input  logic [3:0] state,
                 output logic [7:0] cycles, instrs);
  always_ff @(posedge clk)
    if (reset) begin
      cycles <= 0;
      instrs <= 0;
    end else begin
      cycles <= cycles + 1;
      if (state == 4'd4 || state == 4'd5 || state == 4'd7 || state == 4'd10)
        instrs <= instrs + 1;
    end
endmodule
~~~
```

Its CPI on the run above: 20 cycles for 5 instructions is 4.

## Step 2: The control, one table or one machine

Both machines use the same *idea*: the opcode picks the signals. In the single-cycle processor `main_dec` is a table with one row per opcode, and every signal is a function of the opcode alone ([The main decoder](#/m7-ctrl-1)). In the multicycle processor the opcode is looked at once, in Decode, to choose a path, and the signals come from the state ([The control FSM](#/m7-multi-4)). The ALU decoder is shared: both machines hand it a 2-bit `ALUOp` (the single-cycle from `main_dec`, the multicycle from the state) and the instruction word ([The ALU decoder](#/m7-ctrl-2)).

```quiz
`RegWrite` is stuck at 0 in the multicycle processor (nothing ever writes the register file). Which describes `lw x5, 0(x6)`?

- [ ] It stays in `MemWB` forever, because the FSM waits for the register write to happen. :: The next state depends on the state and the opcode only. The FSM never reads a control output back.
- [ ] It takes only 4 cycles instead of 5, because without RegWrite the FSM notices and skips the `MemWB` state. :: A state is skipped only if the next-state logic skips it, and that logic does not look at RegWrite.
- [x] It takes its usual 5 cycles and moves on to the next instruction, but `x5` is never changed.
- [ ] It loads the data into `ALUOut` instead, since the value has to go somewhere. :: `ALUOut` is written every cycle from the ALU, and the data memory's output goes to the Data register. Neither is a register-file write.

> Control outputs are wires that *act* on the datapath. They are not read by the next-state logic, so a stuck output changes what the machine does, never when it moves on. Which instructions are broken is the same set as in the single-cycle processor: `lw`, R-type, I-type and `jal` (they write a register), while `sw` and `beq` still work.
```

The two control units share one more thing: Zero never goes into the decoder or the FSM, only into one gate after them. [Course practice: single-cycle control](#/m7-ctrl-practice) added `bne` to the single-cycle processor with one changed line, `PCSrc = (Branch & (Zero ^ instr[12])) | Jump`. `bne` has the same opcode as `beq` (99); only funct3 differs, and its low bit `instr[12]` is 0 for `beq` and 1 for `bne`.

Now add `bne` to the multicycle processor. Before you type, decide which parts have to change: the FSM's arrows, the instruction decoder (ImmSrc), the ALU decoder, or the PCWrite gate `PCWrite = PCUpdate | (Branch & Zero)` ([sw, R-type and beq on the multicycle datapath](#/m7-multi-3)).

```code
title: bne on the multicycle machine
lang: sv
hint: Press Check. The starter takes a `bne` when the registers are equal, the way a `beq` would, and stays put when they differ.
hint: The FSM already sends `bne` to the BEQ state, because it looks only at op. So only the gate changes: in BEQ, a `bne` should load the PC when Zero is 0. XOR Zero with `Instr[12]`.
hint: `assign PCWrite = PCUpdate | (Branch & (Zero ^ Instr[12]));`
`mc_fsm` is the complete 11-state FSM from [Adding I-type and jal to the FSM](#/m7-multi-5), given. In `mc_branch`, fix the PCWrite line so both `beq` and `bne` work. The check plays the datapath: it loads each word into `Instr` when Fetch ends, and plays Zero.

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

module mc_branch(input  logic        clk, reset, Zero,
                 input  logic [31:0] Instr,
                 output logic        PCWrite,
                 output logic [3:0]  snum);
  logic AdrSrc, IRWrite, PCUpdate, Branch, RegWrite, MemWrite;
  logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ALUOp;
  mc_fsm fsm(.clk(clk), .reset(reset), .op(Instr[6:0]), .AdrSrc(AdrSrc), .IRWrite(IRWrite),
             .PCUpdate(PCUpdate), .Branch(Branch), .RegWrite(RegWrite), .MemWrite(MemWrite),
             .ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ALUOp(ALUOp), .snum(snum));
  assign PCWrite = PCUpdate | (Branch & Zero);     // beq only: fix this line
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, Zero, PCWrite;
logic [3:0] snum;
logic [31:0] Instr;
mc_branch dut(.clk(clk), .reset(reset), .Zero(Zero), .Instr(Instr), .PCWrite(PCWrite), .snum(snum));
task automatic branch(input logic [31:0] w, input logic z, input logic taken, input string name);
  begin
    Zero = 0; #1 `CHECK({name, ": Fetch writes the PC (PC + 4)"}, PCWrite, 1'b1)
    @(posedge clk); #1 Instr = w; #1;
    Zero = 0; #1 `CHECK({name, ": Decode never writes the PC (Zero = 0)"}, PCWrite, 1'b0)
    Zero = 1; #1 `CHECK({name, ": Decode never writes the PC (Zero = 1)"}, PCWrite, 1'b0)
    @(posedge clk); #1 Zero = z; #1;
    `CHECK({name, ": third cycle is the BEQ state (10)"}, snum, 4'd10)
    `CHECK({name, ": PCWrite in BEQ"}, PCWrite, taken)
    @(posedge clk); #1;
    `CHECK({name, ": back in Fetch after 3 cycles"}, snum, 4'd0)
  end
endtask
initial begin
  Instr = 32'h0; Zero = 0; reset = 1; @(posedge clk); #1 reset = 0;
  branch(32'h00628463, 1'b1, 1'b1, "00628463 beq x5,x6,+8 with x5 = x6 (taken)");
  branch(32'h00628463, 1'b0, 1'b0, "00628463 beq x5,x6,+8 with x5 != x6 (not taken)");
  branch(32'h00629463, 1'b0, 1'b1, "00629463 bne x5,x6,+8 with x5 != x6 (taken)");
  branch(32'h00629463, 1'b1, 1'b0, "00629463 bne x5,x6,+8 with x5 = x6 (not taken)");
  branch(32'hFE6298E3, 1'b0, 1'b1, "FE6298E3 bne x5,x6,-16 with x5 != x6 (taken)");
  Zero = 0; #1 `CHECK("007362B3 or t0,t1,t2: Fetch writes the PC", PCWrite, 1'b1)
  @(posedge clk); #1 Instr = 32'h007362B3;
  @(posedge clk); #1 Zero = 0; #1
  `CHECK("007362B3 or t0,t1,t2: ExecuteR with Zero = 0 must not write the PC", PCWrite, 1'b0)
  Zero = 1; #1
  `CHECK("007362B3 or t0,t1,t2: ExecuteR with Zero = 1 must not write the PC", PCWrite, 1'b0)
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

module mc_branch(input  logic        clk, reset, Zero,
                 input  logic [31:0] Instr,
                 output logic        PCWrite,
                 output logic [3:0]  snum);
  logic AdrSrc, IRWrite, PCUpdate, Branch, RegWrite, MemWrite;
  logic [1:0] ALUSrcA, ALUSrcB, ResultSrc, ALUOp;
  mc_fsm fsm(.clk(clk), .reset(reset), .op(Instr[6:0]), .AdrSrc(AdrSrc), .IRWrite(IRWrite),
             .PCUpdate(PCUpdate), .Branch(Branch), .RegWrite(RegWrite), .MemWrite(MemWrite),
             .ALUSrcA(ALUSrcA), .ALUSrcB(ALUSrcB), .ResultSrc(ResultSrc), .ALUOp(ALUOp), .snum(snum));
  assign PCWrite = PCUpdate | (Branch & (Zero ^ Instr[12]));
endmodule
~~~
```

Only the gate changed. `bne` has `beq`'s opcode, so the FSM already sends it to BEQ (3 cycles), `imm_dec` already gives ImmSrc = 10, and BEQ already sends ALUOp = 01 (subtract). In both machines the new instruction is only a new way of reading Zero.

## Step 3: The price of each design

Time = instructions × CPI × Tc ([How long does a program take?](#/m7-ctrl-5)). The single-cycle processor has CPI 1 and Tc = 750 ps, set by the `lw` path ([The single-cycle critical path](#/m7-ctrl-6)). The multicycle processor needs Tc ≥ tpcq + tdec + 2 tmux + max(tALU, tmem) + tsetup = 375 ps, but each instruction takes 3 to 5 cycles ([Multicycle performance](#/m7-multi-6)). A cycle is exactly half as long, so the multicycle processor would only win if its average CPI were under 2.

```quiz
A different chip has a faster memory (150 ps instead of 200) and a slower ALU (160 ps instead of 120). The other delays stay as in the course table: tpcq 40, tdec 25, tmux 30, tsetup 50. What is the multicycle clock period? Type a number in ps.

= 335
hint: There are two candidate paths, one through the ALU and one through the memory. Each has tpcq + tdec + 2 tmux + tsetup plus its slow part.
hint: The formula takes max(tALU, tmem). Which is larger now? 40 + 25 + 2 x 30 + that + 50.

> The ALU path is 40 + 25 + 60 + 160 + 50 = 335 ps, and the memory path 40 + 25 + 60 + 150 + 50 = 325 ps, so Tc = 335 ps: on this chip the ALU sets the period. The single-cycle path pays the memory twice and the ALU once: 40 + 2(150) + 100 + 160 + 30 + 60 = 690 ps. The multicycle period is again only about half of that, so it still needs a CPI near 2 to break even.
```

Here is the whole comparison as one function. A program has `lw`, `sw`, `alu` (R-type and I-type), `beq` and `jal` instructions, in the counts given. Cycles per type are 5, 4, 4, 3, 4, and the periods are 375 ps and 750 ps, as in the course table. Return how many picoseconds the multicycle processor takes *more* than the single-cycle one (a negative number would mean it wins).

```code
title: Which machine wins, and by how much
lang: c
hint: Press Check. The starter gives every instruction 2 cycles, so the two times always cancel and it returns 0.
hint: Single-cycle time is `n * 750`, with n the sum of all counts. Multicycle time is `cycles * 375`, with 5 per lw, 4 per sw, alu and jal, 3 per beq.
hint: `int n = lw + sw + alu + beq + jal; int cycles = 5*lw + 4*(sw+alu+jal) + 3*beq; return cycles * 375 - n * 750;`
Write `long long mc_minus_sc_ps(int lw, int sw, int alu, int beq, int jal)`.

~~~starter
long long mc_minus_sc_ps(int lw, int sw, int alu, int beq, int jal) {
  int n = lw + sw + alu + beq + jal;
  return 2LL * n * 375 - (long long)n * 750;
}
~~~
~~~check
CHECK("2 lw, 1 sw, 3 alu, 1 beq: 29 cycles", 5625, mc_minus_sc_ps(2, 1, 3, 1, 0));
CHECK("no instructions", 0, mc_minus_sc_ps(0, 0, 0, 0, 0));
CHECK("one lw: 5 x 375 - 750", 1125, mc_minus_sc_ps(1, 0, 0, 0, 0));
CHECK("five beq: even the cheapest loses", 1875, mc_minus_sc_ps(0, 0, 0, 5, 0));
CHECK("ten ALU instructions", 7500, mc_minus_sc_ps(0, 0, 10, 0, 0));
CHECK("3 lw, 2 sw, 4 alu, 1 beq, 1 jal: 46 cycles", 9000, mc_minus_sc_ps(3, 2, 4, 1, 1));
~~~
~~~solution
long long mc_minus_sc_ps(int lw, int sw, int alu, int beq, int jal) {
  long long n = lw + sw + alu + beq + jal;
  long long cycles = 5LL * lw + 4LL * (sw + alu + jal) + 3LL * beq;
  return cycles * 375 - n * 750;
}
~~~
```

Look at the checks: no program has a negative answer. The cheapest instruction (`beq`) takes 3 cycles of 375 ps, which is already 1125 ps.

```quiz
Why does the multicycle processor, with a clock twice as fast, still lose to the single-cycle one on every program of this machine?

- [ ] Its extra registers (`A`, `WriteData`, `ALUOut`, `Data`) have a clock-to-Q delay that makes every cycle slower than 375 ps. :: That delay is already inside the 375 ps. And it would make Tc bigger, not change how many cycles an instruction takes.
- [x] Every instruction takes at least 3 cycles, so its average CPI is above 2, and the clock is only 2 times faster.
- [ ] The control FSM needs an extra cycle between instructions to decide what comes next. :: The FSM decides in Decode, which is one of the counted cycles. There is no extra gap between instructions.
- [ ] The multicycle processor can only run one instruction at a time, but the single-cycle one runs several at once. :: Neither one overlaps instructions. The single-cycle processor also runs one at a time, in its one long cycle.

> A time of CPI × Tc is 4.12 × 375 = 1545 ps per instruction against 1 × 750 = 750 ps. The clock would have to be more than 4.12 times faster to win, and splitting the work only made it 2 times faster, because the memory read in MemRead and Fetch is still one whole cycle's worth. The multicycle design is a step on the way to the pipeline, which keeps the short cycle and brings the CPI back to about 1.
```

## Step 4: Put it together: time a run from its words

A real run is a list of machine words: the ones the processor actually fetches, loop passes included (the dynamic trace). The multicycle FSM picks its path from each word's opcode, the low 7 bits ([Reading machine code, and addressing modes](#/m5-enc-5)): 3 for `lw`, 35 for `sw`, 51 for R-type, 19 for I-type, 99 for `beq` and `bne`, 111 for `jal`. The path length is the cycle count. So the words alone give both machines' times. One loop pass as a worked example:

```text
 word        opcode   instruction          multicycle cycles
 0x000E2383  3        lw   t2, 0(t3)       5
 0x007E8EB3  51       add  t4, t4, t2      4
 0x004E0E13  19       addi t3, t3, 4       4
 0xFFEE1AE3  99       bne  t3, t5, loop    3
                                           16 cycles x 375 ps = 6000 ps
 single-cycle: 4 instructions x 750 ps = 3000 ps         multicycle - single-cycle = 3000 ps
```

```code
title: Time a run from its machine words
lang: riscv
hint: Press Check. The starter counts every word as 4 cycles, so a `lw` (5) and a branch (3) come out wrong.
hint: The opcode is the low 7 bits: `andi t2, t2, 0x7F`. Opcode 3 (`lw`) takes 5 cycles, opcode 99 (a branch) takes 3, and every other word here takes 4.
hint: After `lw t2, 0(a0)`: `andi t2, t2, 0x7F` and `li t3, 4`, then `li t4, 3` / `bne t2, t4, notlw` / `li t3, 5` / `notlw:`, and the same pattern with 99 and 3.
Write `mc_extra_ps`. `a0` holds the address of `a1` instruction words in memory, each a `lw`, `sw`, R-type, I-type, `beq`, `bne` or `jal`. Return in `a0` how many picoseconds the multicycle processor takes more than the single-cycle one for that run: 375 × (its cycles) − 750 × (number of words). The loop and the final arithmetic are done. Fix the line that decides the cycles of one word.

~~~starter
mc_extra_ps:
  li   t0, 0              # total multicycle cycles
  mv   t1, a1             # words left
next:
  beq  t1, zero, done
  lw   t2, 0(a0)          # the next instruction word
  li   t3, 4              # its cycles: fix this
  add  t0, t0, t3
  addi a0, a0, 4
  addi t1, t1, -1
  j    next
done:
  li   t4, 375
  mul  t0, t0, t4         # multicycle time in ps
  li   t4, 750
  mul  t1, a1, t4         # single-cycle time in ps
  sub  a0, t0, t1
  ret
~~~
~~~check
case: no words: 0
  li a0, 0
  li a1, 0
  call mc_extra_ps
expect a0 = 0
case: one bne (3 cycles): 1125 - 750 = 375
  addi sp, sp, -16
  li t0, 0xFE6298E3
  sw t0, 0(sp)
  mv a0, sp
  li a1, 1
  call mc_extra_ps
  addi sp, sp, 16
expect a0 = 375
case: sw, jal (4 + 4 cycles): 3000 - 1500 = 1500
  addi sp, sp, -16
  li t0, 0x01D52023
  sw t0, 0(sp)
  li t0, 0x010000EF
  sw t0, 4(sp)
  mv a0, sp
  li a1, 2
  call mc_extra_ps
  addi sp, sp, 16
expect a0 = 1500
case: one loop pass lw, add, addi, bne (16 cycles): 6000 - 3000 = 3000
  addi sp, sp, -16
  li t0, 0x000E2383
  sw t0, 0(sp)
  li t0, 0x007E8EB3
  sw t0, 4(sp)
  li t0, 0x004E0E13
  sw t0, 8(sp)
  li t0, 0xFFEE1AE3
  sw t0, 12(sp)
  mv a0, sp
  li a1, 4
  call mc_extra_ps
  addi sp, sp, 16
expect a0 = 3000
case: lw, lw, or, beq (5 + 5 + 4 + 3 = 17 cycles): 6375 - 3000 = 3375
  addi sp, sp, -16
  li t0, 0x000E2383
  sw t0, 0(sp)
  sw t0, 4(sp)
  li t0, 0x007362B3
  sw t0, 8(sp)
  li t0, 0x00628463
  sw t0, 12(sp)
  mv a0, sp
  li a1, 4
  call mc_extra_ps
  addi sp, sp, 16
expect a0 = 3375
~~~
~~~solution
mc_extra_ps:
  li   t0, 0              # total multicycle cycles
  mv   t1, a1             # words left
next:
  beq  t1, zero, done
  lw   t2, 0(a0)          # the next instruction word
  andi t2, t2, 0x7F       # its opcode
  li   t3, 4              # sw, R-type, I-type, jal: 4 cycles
  li   t4, 3
  bne  t2, t4, notlw
  li   t3, 5              # lw: 5 cycles
notlw:
  li   t4, 99
  bne  t2, t4, notbr
  li   t3, 3              # beq, bne: 3 cycles
notbr:
  add  t0, t0, t3
  addi a0, a0, 4
  addi t1, t1, -1
  j    next
done:
  li   t4, 375
  mul  t0, t0, t4         # multicycle time in ps
  li   t4, 750
  mul  t1, a1, t4         # single-cycle time in ps
  sub  a0, t0, t1
  ret
~~~
```

Every answer is positive, for any run you could build: the cheapest word costs 3 × 375 = 1125 ps on the multicycle processor against 750 ps on the single-cycle one.

## Recap

- One `sw`: one long cycle in the single-cycle processor, four short ones in the multicycle one, with `A`, `WriteData` and `ALUOut` carrying values between them. Writing the memory already in MemAdr would put the ALU and the memory in one cycle and stretch every cycle.
- Control is a table from the opcode in one machine and a Moore FSM in the other. Control outputs act on the datapath but are never read by the next-state logic, so a stuck output breaks what an instruction does, never when the FSM moves on.
- `bne` has `beq`'s opcode, so in both machines only the gate that reads Zero changes: `Zero ^ instr[12]`.
- Multicycle Tc takes max(ALU, memory), not their sum: 375 ps with the course's delays, half of 750. So the multicycle processor wins only below CPI 2, and no instruction takes fewer than 3 cycles.
- A run's cost comes from its words: the opcode picks the FSM path, and the path length is the cycle count.
