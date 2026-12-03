# Why break an instruction into steps?

```video
wXo5eyeJZcU | Single Cycle, Multi Cycle, and Pipelining · Tahia Tabassum · 8 min
```

By the end of this lesson you can say why a **multicycle** processor splits each instruction into several short clock cycles, and build the registers that carry a value from one of those cycles to the next.

The single-cycle processor from Units 1 and 2 finishes every instruction in one clock period. That period has to fit the slowest instruction, `lw`: 750 ps with the delays from [The single-cycle critical path](#/m7-ctrl-6). The multicycle processor in this unit runs the *same* RISC-V instructions on a different circuit. It has the same architecture and a different microarchitecture ([Architecture, microarchitecture and the state](#/m7-dp-1)).

## Step 1: What the single-cycle design wastes

Lecture 20 (Nov 19) lists three costs of doing everything in one cycle:

- **Every instruction gets 750 ps.** An `add` never uses the data memory, so its path is shorter, but the clock can't change speed for each instruction. In the lecture's words, some instructions "might be able to run faster, but they're not allowed to".
- **Two memories.** One cycle must read the instruction *and* read or write data. A memory has one set of address wires, so it can look up only one address at a time. The single-cycle design therefore has an instruction memory and a separate data memory.
- **Three adders.** The ALU, the PC + 4 adder and the PCTarget adder all work in the same cycle, so each needs its own circuit.

The multicycle idea: take several short cycles per instruction and do one slow thing in each. Then one memory is enough (the instruction in one cycle, the data in a later one), and one ALU can do all three additions in different cycles.

One memory means one set of address wires with two possible sources: the PC when fetching, and the data address during a load or store. Two sources on one input means a mux. Its select is the control signal **AdrSrc**: 0 picks the PC, 1 picks the bus the slides call **Result**, which carries the data address during a load (the next lesson shows how it gets there).

```text
              AdrSrc
                 |
 PC ------->|0\  |
            |  |-+---> Adr ---> one memory, holding instructions and data
 Result --->|1/
```

```code
title: One memory, two addresses
lang: sv
hint: Press Check. The starter always sends the PC, as in the single-cycle design, so a load can never reach its data.
hint: A 2-input mux: `AdrSrc` = 0 picks `PC`, `AdrSrc` = 1 picks `Result`.
hint: `assign Adr = AdrSrc ? Result : PC;`
Write `adr_sel`: the memory's address `Adr` is the PC when `AdrSrc` = 0 and `Result` when `AdrSrc` = 1.

~~~starter
module adr_sel(input  logic        AdrSrc,
               input  logic [31:0] PC, Result,
               output logic [31:0] Adr);
  assign Adr = PC;
endmodule
~~~
~~~check
logic AdrSrc; logic [31:0] PC, Result, Adr;
adr_sel dut(.AdrSrc(AdrSrc), .PC(PC), .Result(Result), .Adr(Adr));
initial begin
  PC = 32'h00001000; Result = 32'h00002000;
  AdrSrc = 0; #1 `CHECK("fetch: AdrSrc=0, PC=0x1000", Adr, 32'h00001000)
  AdrSrc = 1; #1 `CHECK("load data: AdrSrc=1, Result=0x2000", Adr, 32'h00002000)
  PC = 32'h00000044; Result = 32'h00000060;
  AdrSrc = 1; #1 `CHECK("store data: AdrSrc=1, Result=0x60", Adr, 32'h00000060)
  AdrSrc = 0; #1 `CHECK("fetch: AdrSrc=0, PC=0x44", Adr, 32'h00000044)
  $finish;
end
~~~
~~~solution
module adr_sel(input  logic        AdrSrc,
               input  logic [31:0] PC, Result,
               output logic [31:0] Adr);
  assign Adr = AdrSrc ? Result : PC;
endmodule
~~~
```

```quiz
Lecture 20's slide 7 replaces the two memories with one "single unified memory", calling that "more realistic". What is unrealistic about separate instruction and data memories?

- [ ] A computer can't read two memories in the same clock cycle. :: It can. Each memory has its own address wires, and the single-cycle design reads both in one cycle.
- [x] Real machines keep a program and its data in one memory, and load programs as data.
- [ ] The instruction memory would need its own write port for every `sw`. :: A `sw` writes the data memory. The instruction memory is never the target of a store here.
- [ ] Two separate memories make the `lw` path longer, so the clock period must be slower. :: Each memory is on the path once either way. The objection is about where programs live, not delay.

> A stored-program computer keeps instructions and data in the same memory ([The stored program](#/m5-enc-6)). That is how a program gets there at all: something writes its words into memory as data, and then the PC points at them. A chip with a read-only instruction memory can't do that. The multicycle design uses one memory and takes turns: fetch in one cycle, load or store in a later one.
```

## Step 2: The hope: short cycles, fewer of them for simple instructions

Split `lw` into its slow parts and give each part its own cycle: read the instruction from memory, read the register file, add in the ALU, read the data from memory, write the register file. Now the clock only has to fit *one* of those parts, not all five in a row, so the period is much shorter.

Simple instructions need fewer steps. This unit's design takes 3 cycles for `beq`, 4 for `add`, `addi`, `sw` and `jal`, and 5 for `lw` (Lesson 4 shows where those numbers come from). The lecture put the hope like this, guessing three cycles for an add before the design was finished: "the add running faster in three clock cycles at the high speed, instead of in one clock of the slowest speed".

An instruction's time is now its number of cycles times the period. Worked example with a period of 180 ps:

```text
 beq    3 cycles x 180 ps = 540 ps    faster than 750
 add    4 cycles x 180 ps = 720 ps    faster than 750
 lw     5 cycles x 180 ps = 900 ps    SLOWER than 750
```

A short period alone proves nothing. What matters is cycles × period, compared with the single-cycle 750 ps.

```quiz
The period is 140 ps. How long does a 5-cycle `lw` take, in ps? Type a number.

= 700
= 700 ps
hint: Time = cycles × period.
hint: 5 × 140.

> 5 × 140 ps = 700 ps, which beats the single-cycle 750 ps. With 150 ps, `lw` would take exactly 750 ps and gain nothing, and anything longer makes `lw` slower than before.
```

```code
title: Does this instruction get faster?
lang: c
hint: Press Check. The starter only compares the period with 750 ps. A 200 ps clock looks fast, but 4 cycles of it is 800 ps.
hint: The instruction takes `cycles * tc_ps` picoseconds. It wins only if that is *less than* 750.
hint: `return cycles * tc_ps < 750;`
Write `beats_single(cycles, tc_ps)`: return 1 if an instruction that takes `cycles` cycles of `tc_ps` picoseconds finishes sooner than the single-cycle processor's 750 ps, else 0.

~~~starter
int beats_single(int cycles, int tc_ps) {
  return tc_ps < 750;
}
~~~
~~~check
CHECK("add: 4 cycles at 180 ps = 720 ps", 1, beats_single(4, 180));
CHECK("lw: 5 cycles at 180 ps = 900 ps", 0, beats_single(5, 180));
CHECK("lw: 5 cycles at 150 ps = 750 ps (a tie is not faster)", 0, beats_single(5, 150));
CHECK("beq: 3 cycles at 240 ps = 720 ps", 1, beats_single(3, 240));
CHECK("add: 4 cycles at 200 ps = 800 ps", 0, beats_single(4, 200));
CHECK("lw: 5 cycles at 140 ps = 700 ps", 1, beats_single(5, 140));
~~~
~~~solution
int beats_single(int cycles, int tc_ps) {
  return cycles * tc_ps < 750;
}
~~~
```

## Step 3: A value made in one cycle is gone in the next

Here is the catch. Picture the ALU's output: 32 wires driven by gates. They always show the result for the inputs the ALU has *right now*. Suppose cycle 3 adds a base register and an offset and gets the address 0x00002000. In cycle 4 the muxes in front of the ALU pick other inputs for another job, and an ALU delay later the 32 wires show something else. Nothing stored 0x00002000. It's gone, and cycle 4 needed it to read memory.

The fix is a register at the ALU's output, called **ALUOut**. At the edge that ends cycle 3 it copies the address, and it shows that copy all through cycle 4. This is [Synchronous design](#/m3-reg-2) again: a register on a path makes the value arrive one cycle later.

```text
 cycle        ALUResult (the ALU's wires)     ALUOut (a register)
 3 MemAdr     0x00002000                      leftover from cycle 2
                                   edge 3: ALUOut <- 0x00002000
 4 MemRead    0x0000107B (other inputs now)   0x00002000   <- the memory uses this
                                   edge 4: ALUOut <- 0x0000107B
 5 MemWB      ...                             0x0000107B   (fine: nobody needs the address now)
```

ALUOut loads at *every* edge, so it holds each value for exactly one cycle. The multicycle datapath has six registers like it, each catching one value for a later cycle:

```text
 register     catches                          at the end of
 Instr        the instruction word             Fetch
 OldPC        the PC of this instruction       Fetch
 A            rs1's value from the register file   Decode
 WriteData    rs2's value from the register file   Decode
 ALUOut       the ALU's result                 every cycle
 Data         the word read from memory        every cycle
```

These are **nonarchitectural** registers. No instruction can name them, and a program can't tell they exist. The architectural state is still only the PC, the 32 registers and memory.

```code
title: Catch the ALU's result
lang: sv
hint: Press Check. The starter is a wire: when the ALU's output changes in the next cycle, `ALUOut` changes with it.
hint: ALUOut must copy `ALUResult` only at the rising edge, and do it at every edge. No enable.
hint: `always_ff @(posedge clk) ALUOut <= ALUResult;`
Make `ALUOut` a 32-bit register that copies `ALUResult` at every rising edge. The check plays the ALU: it changes `ALUResult` at the start of each cycle.

~~~starter
module catch_reg(input  logic        clk,
                 input  logic [31:0] ALUResult,
                 output logic [31:0] ALUOut);
  assign ALUOut = ALUResult;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [31:0] ALUResult, ALUOut;
catch_reg dut(.clk(clk), .ALUResult(ALUResult), .ALUOut(ALUOut));
initial begin
  ALUResult = 32'h00000FFC;                         // cycle 2
  @(posedge clk); #1 ALUResult = 32'h00002000;      // cycle 3: the address
  #6 `CHECK("late in cycle 3: ALUOut still holds cycle 2's 0xFFC", ALUOut, 32'h00000FFC)
  @(posedge clk); #1 ALUResult = 32'h0000107B;      // cycle 4: the ALU moves on
  `CHECK("cycle 4, just after edge 3: ALUOut = 0x2000", ALUOut, 32'h00002000)
  #6 `CHECK("late in cycle 4: ALUOut still 0x2000, not the ALU's new 0x107B", ALUOut, 32'h00002000)
  @(posedge clk); #1
  `CHECK("cycle 5: edge 4 replaced it with 0x107B", ALUOut, 32'h0000107B)
  $finish;
end
~~~
~~~solution
module catch_reg(input  logic        clk,
                 input  logic [31:0] ALUResult,
                 output logic [31:0] ALUOut);
  always_ff @(posedge clk)
    ALUOut <= ALUResult;
endmodule
~~~
```

```quiz
In cycle 3 the ALU computes the load address 0x00002000. During cycle 4 the memory needs that address. Where is it during cycle 4?

- [ ] Still on the ALU's output wires, since nothing has told the ALU to change. :: The muxes in front of the ALU pick new inputs in cycle 4, so its output wires change too.
- [ ] In the PC, which takes the ALU's result at the end of every cycle. :: The PC loads only when PCWrite is 1. It holds the address of the instruction.
- [x] In ALUOut, which copied it at the edge between cycle 3 and cycle 4.
- [ ] In register A, which keeps the result of the last add for the next cycle. :: A holds rs1's value from the register file, not an ALU result.

> Combinational logic has no memory: the ALU's wires show f(current inputs) and nothing else. The address survives only because ALUOut copied it at the edge that ended cycle 3. ALUOut then holds it for exactly one cycle, cycle 4, which is when the memory reads it.
```

## Step 4: The instruction register needs an enable

ALUOut only has to keep a value for one cycle, so it loads at every edge. The instruction is different: every cycle of the instruction needs its fields (rs1 for the register file, rd for the write, op for the control), so `Instr` must hold the word for up to five cycles.

But the memory's output keeps changing. Follow `lw x6, -4(x9)` at PC 0x1000. After the first edge the PC has moved to 0x1004, so the memory shows the *next* instruction. In cycle 4 it shows the loaded data.

```text
 cycle      memory address       ReadData                IRWrite   Instr after the edge
 1 Fetch    PC     = 0x1000      0xFFC4A303 (the lw)     1         0xFFC4A303
 2 Decode   PC     = 0x1004      0x0064A423 (next one)   0         0xFFC4A303 (holds)
 3 MemAdr   PC     = 0x1004      0x0064A423              0         0xFFC4A303 (holds)
 4 MemRead  ALUOut = 0x2000      10 (the data)           0         0xFFC4A303 (holds)
 5 MemWB    PC     = 0x1004      0x0064A423              0         0xFFC4A303 (holds)
```

So `Instr` is a register with an enable, the `flopen` idea from [Enable and reset](#/m3-reg-3), here written inline. The control signal is **IRWrite**, which is 1 only in Fetch:

~~~systemverilog
always_ff @(posedge clk)
  if (IRWrite) Instr <= ReadData;
~~~

Without the enable, edge 2 would load 0x0064A423 and the processor would be decoding the `sw` while still halfway through the `lw`.

```code
title: The instruction register
lang: sv
hint: Press Check. The starter loads at every edge, so after cycle 2 it holds the next instruction instead of the lw.
hint: Load only when `IRWrite` is 1. Otherwise keep the old value (an `if` with no `else` keeps it).
hint: `always_ff @(posedge clk) if (IRWrite) Instr <= ReadData;`
Fix `irreg` so `Instr` loads `ReadData` only at an edge where `IRWrite` = 1. The check plays the memory through the five cycles of the `lw` in the table.

~~~starter
module irreg(input  logic        clk, IRWrite,
             input  logic [31:0] ReadData,
             output logic [31:0] Instr);
  always_ff @(posedge clk)
    Instr <= ReadData;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic IRWrite; logic [31:0] ReadData, Instr;
irreg dut(.clk(clk), .IRWrite(IRWrite), .ReadData(ReadData), .Instr(Instr));
initial begin
  IRWrite = 1; ReadData = 32'hFFC4A303;                  // cycle 1 Fetch
  @(posedge clk); #1 IRWrite = 0; ReadData = 32'h0064A423; // cycle 2 Decode
  `CHECK("after edge 1 (Fetch): Instr = FFC4A303 lw x6,-4(x9)", Instr, 32'hFFC4A303)
  @(posedge clk); #1
  `CHECK("after edge 2: Instr holds the lw (memory shows the next word)", Instr, 32'hFFC4A303)
  @(posedge clk); #1 ReadData = 32'd10;                  // cycle 4 MemRead
  `CHECK("after edge 3: Instr holds the lw", Instr, 32'hFFC4A303)
  @(posedge clk); #1 ReadData = 32'h0064A423;            // cycle 5 MemWB
  `CHECK("after edge 4: Instr holds the lw (memory showed the data, 10)", Instr, 32'hFFC4A303)
  #6 `CHECK("late in cycle 5: Instr still the lw", Instr, 32'hFFC4A303)
  @(posedge clk); #1 IRWrite = 1;                        // cycle 6: next Fetch
  `CHECK("after edge 5: Instr still the lw", Instr, 32'hFFC4A303)
  @(posedge clk); #1
  `CHECK("after edge 6 (Fetch again): Instr = 0064A423 sw x6,8(x9)", Instr, 32'h0064A423)
  $finish;
end
~~~
~~~solution
module irreg(input  logic        clk, IRWrite,
             input  logic [31:0] ReadData,
             output logic [31:0] Instr);
  always_ff @(posedge clk)
    if (IRWrite) Instr <= ReadData;
endmodule
~~~
```

```quiz
Why does `Instr` get an enable while ALUOut loads at every edge?

- [ ] An enable makes a register faster, and the instruction is needed sooner than the ALU's result is. :: An enable adds a mux in front of the flip-flops. It is about *when* the register loads, not speed.
- [x] `Instr` must keep one word for the whole instruction; ALUOut's value is used only in the next cycle.
- [ ] ALUOut is the ALU's own output, and the ALU can't drive an enable input. :: Any signal can drive an enable, and the control unit is what drives IRWrite anyway.
- [ ] The memory sends the instruction only once, so `Instr` must wait for it with the enable off. :: The memory shows *some* word every cycle. The enable is there to ignore the later ones.

> A register without an enable holds a value for one cycle. That is enough for ALUOut: each result is used in the very next cycle, if at all. The instruction word is needed in every cycle of the instruction, while the memory's output moves on to other words. So `Instr` loads only in Fetch, when IRWrite = 1, and holds until the next Fetch.
```

## Step 5: Put it together

One more register loads at the same edge as `Instr`. During Fetch the ALU also computes PC + 4, and at the edge that ends Fetch the PC takes it. So from cycle 2 on, the PC no longer holds the address of the instruction being run. Lesson 3 shows that a branch needs that address later, so a register **OldPC** copies the PC at the same edge, with the same enable.

Does `OldPC` get the old PC or the new one, when both change at the same edge? The old one. At a rising edge every flip-flop copies the value its input had *just before* the edge. The PC's new value appears on its output a clock-to-Q delay later, too late for this edge. The same is true of `Instr`: it gets the word at 0x1000, not at 0x1004.

```text
                  before edge 1     after edge 1
 PC               0x00000000        0x00000004   (PCWrite = 1, PCNext = PC + 4)
 OldPC            leftover          0x00000000   (IRWrite = 1, copies PC)
 Instr            leftover          0x00500113   (IRWrite = 1, copies memory[0])
```

The PC loads when **PCWrite** is 1. In Fetch that is always true. A taken branch will also set it in a later cycle, with IRWrite = 0.

```code
title: The registers of Fetch
lang: sv
hint: Press Check. The starter's OldPC copies `PCNext`, the *new* PC, and loads at every edge.
hint: Three registers: `PC` loads `PCNext` when `PCWrite` (and resets to 0); `Instr` loads `ReadData` and `OldPC` loads `PC`, both when `IRWrite`.
hint: `if (reset) PC <= 32'h0; else if (PCWrite) PC <= PCNext;` and `if (IRWrite) begin Instr <= ReadData; OldPC <= PC; end`
Finish `fetchregs`. The PC part is done. Fix the `Instr`/`OldPC` part: both load at an edge where `IRWrite` = 1, `Instr` from `ReadData` and `OldPC` from the PC as it was before that edge. The check plays the memory (the first words of a test program from address 0) and the ALU (`PCNext` = PC + 4).

~~~starter
module fetchregs(input  logic        clk, reset, IRWrite, PCWrite,
                 input  logic [31:0] ReadData, PCNext,
                 output logic [31:0] PC, OldPC, Instr);
  always_ff @(posedge clk)
    if (reset)        PC <= 32'h0;
    else if (PCWrite) PC <= PCNext;

  always_ff @(posedge clk) begin
    if (IRWrite) Instr <= ReadData;
    OldPC <= PCNext;
  end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, IRWrite, PCWrite;
logic [31:0] ReadData, PCNext, PC, OldPC, Instr;
fetchregs dut(.clk(clk), .reset(reset), .IRWrite(IRWrite), .PCWrite(PCWrite),
              .ReadData(ReadData), .PCNext(PCNext), .PC(PC), .OldPC(OldPC), .Instr(Instr));
always_comb begin            // the memory and the ALU's PC + 4
  case (PC)
    32'h0: ReadData = 32'h00500113;   // addi x2, x0, 5
    32'h4: ReadData = 32'h00C00193;   // addi x3, x0, 12
    32'h8: ReadData = 32'hFF718393;   // addi x7, x3, -9
    default: ReadData = 32'hDEADBEEF;
  endcase
  PCNext = PC + 32'd4;
end
initial begin
  reset = 1; IRWrite = 0; PCWrite = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: PC", PC, 32'h0)
  IRWrite = 1; PCWrite = 1;                                  // cycle 1: Fetch
  @(posedge clk); #1 IRWrite = 0; PCWrite = 0;
  `CHECK("after edge 1 (Fetch): PC = 0 + 4", PC, 32'h4)
  `CHECK("after edge 1 (Fetch): OldPC = the PC before the edge", OldPC, 32'h0)
  `CHECK("after edge 1 (Fetch): Instr = memory[0] = 00500113", Instr, 32'h00500113)
  repeat (3) @(posedge clk); #1                              // cycles 2-4, enables 0
  `CHECK("after edges 2-4: PC holds", PC, 32'h4)
  `CHECK("after edges 2-4: OldPC holds 0", OldPC, 32'h0)
  `CHECK("after edges 2-4: Instr holds (memory shows memory[4])", Instr, 32'h00500113)
  IRWrite = 1; PCWrite = 1;                                  // cycle 5: Fetch
  @(posedge clk); #1 IRWrite = 0; PCWrite = 0;
  `CHECK("after the next Fetch: PC = 8", PC, 32'h8)
  `CHECK("after the next Fetch: OldPC = 4", OldPC, 32'h4)
  `CHECK("after the next Fetch: Instr = 00C00193", Instr, 32'h00C00193)
  PCWrite = 1;                                               // a cycle with PCWrite only
  @(posedge clk); #1 PCWrite = 0;
  `CHECK("PCWrite=1, IRWrite=0: PC moves to 12", PC, 32'hC)
  `CHECK("PCWrite=1, IRWrite=0: OldPC holds 4", OldPC, 32'h4)
  `CHECK("PCWrite=1, IRWrite=0: Instr holds", Instr, 32'h00C00193)
  $finish;
end
~~~
~~~solution
module fetchregs(input  logic        clk, reset, IRWrite, PCWrite,
                 input  logic [31:0] ReadData, PCNext,
                 output logic [31:0] PC, OldPC, Instr);
  always_ff @(posedge clk)
    if (reset)        PC <= 32'h0;
    else if (PCWrite) PC <= PCNext;

  always_ff @(posedge clk)
    if (IRWrite) begin
      Instr <= ReadData;
      OldPC <= PC;
    end
endmodule
~~~
```

```quiz
At edge 1 the PC changes from 0x0 to 0x4, and at the same edge `Instr` loads the memory's output, which is addressed by the PC. Which word does `Instr` get?

- [ ] The word at 0x4, because the PC is already 0x4 when `Instr` loads. :: The PC's new value appears only a clock-to-Q delay after the edge, after `Instr` has sampled.
- [ ] Either word, depending on which register is closer to the clock. :: In a synchronous design every flip-flop samples its input as it was just before the edge, so it doesn't depend on wiring.
- [ ] Neither: the memory output changes during the edge, so `Instr` gets a mix of both. :: The memory output was steady for the whole cycle before the edge. It changes only after the PC changes.
- [x] The word at 0x0, the value that was on its input just before the edge.

> All the flip-flops sample at the same instant, each taking the value that was steady on its input just before the edge. That value was memory[0x0], because the PC was 0x0 for the whole cycle. The new PC comes out a clock-to-Q delay later, and only then does the memory start showing memory[0x4]. The same rule gives `OldPC` = 0x0.
```

The next lesson, [lw, cycle by cycle](#/m7-multi-2), runs a whole `lw` through these registers with real values.

## Recap

- The single-cycle processor gives every instruction the `lw` time (750 ps), needs two memories and has three adders. The multicycle processor takes several short cycles per instruction, one slow step each.
- An instruction now takes cycles × period. It is faster than single-cycle only if that product is under 750 ps; a short period alone proves nothing.
- One shared memory needs an address mux: AdrSrc = 0 picks the PC, 1 picks Result.
- A value made in one cycle disappears unless a register catches it at the edge. ALUOut, Data, A and WriteData load at every edge and keep a value for one cycle. `Instr` and `OldPC` load only when IRWrite = 1.
- These registers are nonarchitectural: no instruction can name them.
