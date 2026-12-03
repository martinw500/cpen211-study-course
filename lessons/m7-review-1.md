# Review: one instruction, two machines

By the end of this lesson you can follow one instruction through the single-cycle and the multicycle processor, say which control signals each one raises and when, count what each machine pays in cycles and picoseconds, and explain why the multicycle design never beat the single-cycle one here.

## Step 1: One instruction, one cycle or four

The single-cycle processor does a whole instruction in one clock period. Every wire of the datapath is used at once, and the control signals stay fixed until the edge ([lw through the datapath](#/m7-dp-2), [sw: a second immediate format and MemWrite](#/m7-dp-3)). The multicycle processor does one small step per cycle, and the registers between steps (`A`, `B`, `ALUOut`, `Data`) hold each step's result until the next ([Why break an instruction into steps?](#/m7-multi-1), [sw, R-type and beq on the multicycle datapath](#/m7-multi-3)).

Take `sw x6, 8(x5)`. In both machines the ALU adds rs1 and the immediate 8 to make the address, and the memory is written with rs2. What differs is *when*:

```text
 single-cycle (750 ps, 1 cycle)    ALUSrc = 1, ImmSrc = 01, MemWrite = 1, RegWrite = 0
                                   all of them from the first instant, written at the one edge
 multicycle (4 cycles)             Fetch   IRWrite = 1, PC + 4
                                   Decode  A <- x5, B <- x6
                                   MemAdr  ALUOut <- x5 + 8        (AdrSrc = 0: the memory still looks at the PC)
                                   MemWr   AdrSrc = 1, MemWrite = 1 (the memory looks at ALUOut; written at the edge)
```

```quiz
In the multicycle `sw`, the MemAdr state has the address in the ALU's output wire already. Why must `MemWrite` stay 0 there, and wait for MemWr?

- [ ] `ALUOut` is not loaded until the end of MemAdr, and a write raised during that cycle would store whatever old value `ALUOut` still holds. :: Backwards on timing: the write needs the *address* from `ALUOut`, but the problem is not that `ALUOut` is empty. In MemWr the address is there from the start of the cycle, and the write still waits for the edge.
- [x] During MemAdr, `AdrSrc` is 0, so the memory's address input is the PC. A write there would put `x6` over the instruction at the PC.
- [ ] The register file can only be read or the memory written in one cycle, never both in the same state. :: Nothing stops a state from reading registers and writing memory. MemWr itself writes the memory while `B` is already held.
- [ ] Writing needs two clock periods, so MemWrite must be raised one state early and held. :: A memory write takes one edge, the one at the end of MemWr. Raising it earlier only writes in the wrong place.

> The address mux (`AdrSrc`) decides what the memory sees. In MemAdr it is 0, so the address is the PC, and a write there would overwrite the instruction just fetched. MemWr switches `AdrSrc` to 1 so the memory sees `ALUOut`, and only then is `MemWrite` raised. In the single-cycle processor the same job needs no waiting, because there is only one address input and no sequence.
```

A fast way to check you have the multicycle picture: write a meter that watches the FSM's state and counts clock cycles and instructions. An instruction is finished in the state after which the FSM goes back to `Fetch`. The states are numbered as in the course's `mc_fsm`: Fetch 0, Decode 1, MemAdr 2, MemRead 3, MemWB 4, MemWr 5, ExecuteR 6, ALUWB 7, ExecuteI 8, JAL 9, BEQ 10. `JAL` goes on to `ALUWB`, so the last state of `jal` is `ALUWB`.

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

One detail is a trap in both: `sub` and `add` have the same funct3, and only bit 30 differs. But bit 30 is also a bit of the *immediate* of an I-type word, so the decoder must only trust it for an R-type.

```quiz
`RegWrite` is stuck at 0 in the multicycle processor (nothing ever writes the register file). Which describes `lw x5, 0(x6)`?

- [ ] It stays in `MemWB` forever, because the FSM waits for the register write to happen. :: The next state depends on the state and the opcode only. The FSM never reads a control output back.
- [ ] It takes only 4 cycles instead of 5, because without RegWrite the FSM notices and skips the `MemWB` state. :: A state is skipped only if the next-state logic skips it, and that logic does not look at RegWrite.
- [x] It takes its usual 5 cycles and moves on to the next instruction, but `x5` is never changed.
- [ ] It loads the data into `ALUOut` instead, since the value has to go somewhere. :: `ALUOut` is written every cycle from the ALU, and the data memory's output goes to the Data register. Neither is a register-file write.

> Control outputs are wires that *act* on the datapath. They are not read by the next-state logic, so a stuck output changes what the machine does, never when it moves on. Which instructions are broken is the same set as in the single-cycle processor: `lw`, R-type, I-type and `jal` (they write a register), while `sw` and `beq` still work.
```

The fix for the trap goes into the ALU decoder. The decoder gets the whole instruction word, so it can look at `instr[5]` too: for an R-type, bit 5 of the opcode field is 1, and for an I-type ALU instruction it is 0.

```code
title: The ALU decoder on four new words
lang: sv
hint: Press Check. The starter treats bit 30 alone as "subtract", so `addi x5, x6, -1`, whose immediate has bit 30 set, becomes a subtract.
hint: `sub` is when bit 30 is 1 **and** the opcode bit 5 is 1 (it is an R-type). ALUOp 10 reads funct3: 000 add or sub, 010 slt, 110 or, 111 and.
hint: `assign sub = instr[30] & instr[5];`
Write `alu_dec`, with ALUControl 000 add, 001 subtract, 010 and, 011 or, 101 slt. `ALUOp` 00 always means add and 01 always means subtract (a `beq`). `ALUOp` 10 looks at funct3.

~~~starter
module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30];
  always_comb
    case (ALUOp)
      2'b00: ALUControl = 3'b000;
      2'b01: ALUControl = 3'b001;
      default:
        case (instr[14:12])
          3'b000:  ALUControl = sub ? 3'b001 : 3'b000;
          3'b010:  ALUControl = 3'b101;
          3'b110:  ALUControl = 3'b011;
          3'b111:  ALUControl = 3'b010;
          default: ALUControl = 3'b000;
        endcase
    endcase
endmodule
~~~
~~~check
logic [31:0] instr = 0;
logic [1:0]  ALUOp = 0;
logic [2:0]  ALUControl;
alu_dec dut(.instr(instr), .ALUOp(ALUOp), .ALUControl(ALUControl));
initial begin
  instr = 32'h407302B3; ALUOp = 2'b10; #1 `CHECK("sub x5, x6, x7", ALUControl, 3'b001)
  instr = 32'hFFF30293; ALUOp = 2'b10; #1 `CHECK("addi x5, x6, -1 (bit 30 is in the immediate)", ALUControl, 3'b000)
  instr = 32'h007322B3; ALUOp = 2'b10; #1 `CHECK("slt x5, x6, x7", ALUControl, 3'b101)
  instr = 32'h00736293; ALUOp = 2'b10; #1 `CHECK("ori x5, x6, 7", ALUControl, 3'b011)
  instr = 32'h007372B3; ALUOp = 2'b10; #1 `CHECK("and x5, x6, x7", ALUControl, 3'b010)
  instr = 32'h00730293; ALUOp = 2'b10; #1 `CHECK("addi x5, x6, 7", ALUControl, 3'b000)
  instr = 32'h40730293; ALUOp = 2'b00; #1 `CHECK("ALUOp 00 adds whatever the bits say", ALUControl, 3'b000)
  instr = 32'h00730463; ALUOp = 2'b01; #1 `CHECK("beq: ALUOp 01 subtracts", ALUControl, 3'b001)
  $finish;
end
~~~
~~~solution
module alu_dec(input  logic [31:0] instr,
               input  logic [1:0]  ALUOp,
               output logic [2:0]  ALUControl);
  logic sub;
  assign sub = instr[30] & instr[5];
  always_comb
    case (ALUOp)
      2'b00: ALUControl = 3'b000;
      2'b01: ALUControl = 3'b001;
      default:
        case (instr[14:12])
          3'b000:  ALUControl = sub ? 3'b001 : 3'b000;
          3'b010:  ALUControl = 3'b101;
          3'b110:  ALUControl = 3'b011;
          3'b111:  ALUControl = 3'b010;
          default: ALUControl = 3'b000;
        endcase
    endcase
endmodule
~~~
```

## Step 3: The price of each design

Time = instructions × CPI × Tc ([How long does a program take?](#/m7-ctrl-5)). The single-cycle processor has CPI 1 and Tc = 750 ps, set by the `lw` path ([The single-cycle critical path](#/m7-ctrl-6)). The multicycle processor needs Tc ≥ tpcq + tdec + 2 tmux + max(tALU, tmem) + tsetup = 375 ps, but each instruction takes 3 to 5 cycles ([Multicycle performance](#/m7-multi-6)). A cycle is exactly half as long, so the multicycle processor would only win if its average CPI were under 2.

```quiz
Halve the memory delay (200 ps to 100 ps) and keep the other delays of the course table (tpcq 40, tdec 25, tmux 30, tALU 120, tsetup 50). What is the multicycle clock period now? Type a number in ps.

= 295
hint: The formula has max(tALU, tmem). Which is larger after the change?
hint: 40 + 25 + 2 x 30 + 120 + 50.

> With tmem = 100 the ALU (120) is the larger, so Tc = 40 + 25 + 60 + 120 + 50 = 295 ps. The single-cycle processor, which pays the memory twice, drops from 750 to 550. The multicycle one drops only from 375 to 295, because once the memory is no longer the slowest part, the ALU path sets the period.
```

A loop shows why the *dynamic* mix is what counts ([Multicycle performance](#/m7-multi-6)). This loop body runs `n` times, and `bne` is a branch that takes 3 cycles like `beq`:

```asm
loop: lw   t2, 0(t3)      # 5 cycles
      add  t4, t4, t2     # 4 cycles
      addi t3, t3, 4      # 4 cycles
      bne  t3, t5, loop   # 3 cycles
```

```code
title: Cycles of a loop on the multicycle machine
lang: riscv
hint: Press Check. The starter treats every instruction as 2 cycles, so it gives 8n.
hint: One pass is 5 + 4 + 4 + 3 = 16 cycles, and 16 is 2 to the power 4, so a left shift by 4 multiplies by 16.
hint: `slli a0, a0, 4` then `ret`.
Write `loop_cycles`: `a0` holds `n` (the number of passes), return the multicycle cycle count of those passes in `a0`.

~~~starter
loop_cycles:
  slli a0, a0, 3
  ret
~~~
~~~check
case: loop_cycles(0)
  li a0, 0
  call loop_cycles
expect a0 = 0
case: loop_cycles(1)
  li a0, 1
  call loop_cycles
expect a0 = 16
case: loop_cycles(10)
  li a0, 10
  call loop_cycles
expect a0 = 160
case: loop_cycles(1000)
  li a0, 1000
  call loop_cycles
expect a0 = 16000
~~~
~~~solution
loop_cycles:
  slli a0, a0, 4
  ret
~~~
```

Here is the whole comparison as one function. A program has `lw`, `sw`, `alu` (R-type and I-type), `beq` and `jal` instructions, in the counts given. Cycles per type are 5, 4, 4, 3, 4. Return how many picoseconds the multicycle processor takes *more* than the single-cycle one (a negative number would mean it wins).

```code
title: Which machine wins, and by how much
lang: c
hint: Press Check. The starter gives every instruction 2 cycles, so it is wrong for the lw and for jal.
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

- [ ] Its extra registers (`A`, `B`, `ALUOut`, `Data`) have a clock-to-Q delay that makes every cycle slower than 375 ps. :: That delay is already inside the 375 ps. And it would make Tc bigger, not change how many cycles an instruction takes.
- [x] Every instruction takes at least 3 cycles, so its average CPI is above 2, and the clock is only 2 times faster.
- [ ] The control FSM needs an extra cycle between instructions to decide what comes next. :: The FSM decides in Decode, which is one of the counted cycles. There is no extra gap between instructions.
- [ ] The multicycle processor can only run one instruction at a time, but the single-cycle one runs several at once. :: Neither one overlaps instructions. The single-cycle processor also runs one at a time, in its one long cycle.

> A time of CPI × Tc is 4.12 × 375 = 1545 ps per instruction against 1 × 750 = 750 ps. The clock would have to be more than 4.12 times faster to win, and splitting the work only made it 2 times faster, because the memory read in MemRead and Fetch is still one whole cycle's worth. The multicycle design is a step on the way to the pipeline, which keeps the short cycle and brings the CPI back to about 1.
```

## Recap

- One `sw`: one long cycle in the single-cycle processor; four short ones in the multicycle one. The memory is written only in MemWr, after `AdrSrc` has switched from the PC to `ALUOut`.
- The decoder is a table (opcode to signals) in one machine and a state machine in the other. Control outputs act on the datapath but are never read back by the next-state logic, so a stuck output never hangs an FSM.
- Both machines share the ALU decoder. The `sub` test must be `instr[30] & instr[5]`, because bit 30 of an I-type word is part of its immediate.
- Multicycle Tc is 375 ps because only one slow part fits in each cycle, so it takes max(ALU, memory), not their sum.
- At CPI 4.12 and half the period, the multicycle processor is slower than the single-cycle one. It needs a CPI under 2 to win, and no instruction takes fewer than 3 cycles.
