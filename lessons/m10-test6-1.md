# Crash 7½: Test 6 step by step (branch prediction, an LED register, a new instruction)

This lesson takes the three questions from Test 6 (Dec 4) and teaches each one from the start: what the hardware is for, what is on the wires, and how to draw the change. After each one come practice questions of the same kind, some in the Canvas style (pick the answer) and some to write on paper. By the end you can explain why branch prediction matters in one processor and not another, add a memory-mapped register to the single-cycle datapath, and add a new instruction to the multicycle processor's datapath and FSM.

## Step 1: One recipe for every "add hardware" question

**What it's for.** Questions like "add LEDR" or "add BEQI" look different, but they all ask the same thing: a new value has to get somewhere it can't reach yet. Think of adding a new tap to a house. You find a pipe that already carries the water, tap into it, put a valve on the new branch, and decide who turns the valve.

In a processor:

- The **datapath** is the pipes: the wires, registers, muxes, ALU and memories that values travel through.
- A **mux** (multiplexer) is a valve that picks one of several inputs. Its **select** signal picks which input.
- A **register** stores a value. A register with an **enable** (en) loads a new value at a clock edge only when en = 1. When en = 0 it keeps what it has.
- The **control unit** turns the valves: it sets every mux select and enable for each instruction.

Ask these four questions, in this order, and write the answers down before you draw anything:

1. **What new value** has to appear, and **where must it end up?**
2. **Which existing wire already carries it** (or the pieces of it)?
3. **What new part is needed?** If a wire would now have two possible sources, add a mux. If something must remember a value, add a register. If something depends on a condition ("only when the address is 8"), add gates or a comparator.
4. **What control signal drives each new part**, and what value does it take for each instruction (or each FSM state)?

Then draw only the new parts onto the given picture, label every new wire, and name every new control signal. The rest of the lesson uses this recipe three times.

## Step 2: The full answers, drawn on the test's own pictures

Here are the answers to all three questions first. Each drawing is the test's own diagram: press **Next** and the answer is added one part at a time, in blue, in the order you'd draw it on paper. The steps after this one explain each answer slowly.

**Question 1, a full-marks answer** (about 40 words each):

- **(a)** "The pipeline fetches a new instruction every cycle, but a branch is only resolved in Execute. Two instructions are already in the pipeline by then. If they're the wrong path they are flushed, wasting 2 cycles. Branches are common (~20%), so predicting correctly saves many cycles."
- **(b)** "Not important. A multicycle CPU finishes the branch (compares and updates the PC in its last state) before fetching the next instruction. Nothing is fetched early, so there is nothing to guess and no cycles to throw away."

**Question 2: LEDR in the single-cycle CPU.** Press Next to draw the answer:

```figure
t6ledr
The test's diagram. Press Next to add each part of the answer.
```

How to draw it on paper, in this order:

1. Find the three wires you need, and put a **dot** on each where you tap it: **ALUResult** (the address), **MemWrite** (1 only for a store) and **WriteData** (the data being stored).
2. From ALUResult, draw a box **"= 1000 ?"** (label the wire ALUResult[3:0]).
3. Draw an **AND gate**: one input from that box, one from MemWrite. Label its output **en**.
4. Draw a **register** box named **LEDR** with a clock triangle. Its **D** comes from WriteData[0], its **EN** from en, and its **CLK** from the CPU clock.
5. Draw its output going off the page, labelled "to the LED". Don't connect it to anything else.
6. Write one line under the drawing: "LEDR loads WriteData[0] at the clock edge when MemWrite = 1 and the address = 8; data memory is written as before."

**Question 3 (a): BEQI's change to the multicycle datapath.** Press Next. The first step is the whole datapath answer; the rest follow `beqi t0, -3, +16` through it to show it works:

```figure
t6multi
The test's multicycle datapath. Press Next.
```

**Question 3 (b): the FSM.** The test's FSM with the new state **S11: BEQI** added (S10 BEQ is the one the test hid):

```figure
states
The test's FSM with the answer added. Pick beqi at Decode, then step to BEQI to read its signals.
Fetch*@0,0 : -> Decode
Decode@1,0 : lw or sw -> MemAdr; R-type -> ExecuteR; beqi -> BEQI; beq -> BEQ
MemAdr@0,1 : lw -> MemRead; sw -> MemWrite
ExecuteR@1,1 : -> ALUWB
BEQI@2,1 : -> Fetch!
BEQ@3,1 : -> Fetch!
MemRead@0,2 : -> MemWB
MemWrite@1,2 : -> Fetch!
ALUWB@2,2 : -> Fetch!
MemWB@0,3 : -> Fetch!
note Fetch | (S0) AdrSrc = 0, IRWrite, ALUSrcA = 00, ALUSrcB = 10, ALUOp = 00, ResultSrc = 10, PCUpdate
note Decode | (S1) ALUSrcA = 01, ALUSrcB = 01, ALUOp = 00, ImmSrc = B type. Goes to BEQI when op = 1101011
note MemAdr | (S2) ALUSrcA = 10, ALUSrcB = 01, ALUOp = 00
note MemRead | (S3) ResultSrc = 00, AdrSrc = 1
note MemWB | (S4) ResultSrc = 01, RegWrite
note MemWrite | (S5) ResultSrc = 00, AdrSrc = 1, MemWrite
note ExecuteR | (S6) ALUSrcA = 10, ALUSrcB = 00, ALUOp = 10
note ALUWB | (S7) ResultSrc = 00, RegWrite
note BEQ | (S10) hidden on the test
note BEQI | (S11, new) ALUSrcA = 10, ALUSrcB = 01, ImmSrc = immB type, ALUControl = subtract, ResultSrc = 00, Branch
```

How to draw it on paper, in this order:

1. **Datapath:** inside or next to the **Extend** box write "+ immB type: {27 copies of Instr[24], Instr[24:20]}". Next to the ImmSrc label write "**ImmSrc is now 3 bits**". Nothing else on the datapath changes. Say so in one line: "ImmExt already reaches the ALU through ALUSrcB = 01, and Zero and Branch already control PCWrite."
2. **FSM:** draw a new circle **S11: BEQI** next to S10.
3. Draw an arrow from **S1 Decode** to it, labelled **op = 1101011 (beqi)**.
4. Write the signals inside the circle, as words where the question asks: **ALUSrcA = 10, ALUSrcB = 01, ImmSrc = immB type, ALUControl = subtract, ResultSrc = 00, Branch**.
5. Draw an arrow from S11 back to **S0 Fetch**.
6. Add to S1 Decode: **ImmSrc = B type** (so the branch target is still worked out from the offset).

**What went wrong on the test, and why.** The handwritten S10 BEQI had ALUSrcB = 00 and ALUOp = 10:

- ALUSrcB = 00 picks WriteData, which holds rs2's value. BEQI has no rs2: its second operand is immB, which arrives through ImmExt, input 01.
- ALUOp = 10 means "work out the operation from funct3", as an R-type does. A compare must **subtract**, so it is ALUControl = subtract (ALUOp = 01).
- The second state after it isn't needed. BEQI ends in one state, like BEQ, because the PC is loaded in the same cycle as the compare.

## Step 3: Branch prediction, and why it depends on the processor (Test 6, Question 1)

The question, as it was on the test:

> 1. [6 marks] Answer the two sub-questions below (use up to ~40 words for each response).
> (a) Why is branch prediction important in a pipelined CPU (as discussed in class)?
> (b) Is branch prediction important in a multi-cycle CPU (not discussed in class)? Why or why not?

**What a branch is for, on the wires.** A branch such as `beq t0, t1, L` is an "if": it compares two registers and then sets the PC either to the next instruction (PC + 4) or to the label L. The **PC** (program counter) is the register that holds the address of the instruction being fetched. The processor cannot know which address comes next until the comparison is done.

**The pipeline fetches before it knows.** A **pipelined** CPU works like a car wash with five bays: a new instruction enters every cycle, and each one moves one stage per cycle (Fetch, Decode, Execute, Memory, Writeback). The `beq` compares in Execute, its third stage. By then the pipeline has already fetched the next two instructions behind it. If the branch is taken, those two were the wrong ones. They are thrown away (**flushed**), and 2 cycles are wasted.

Pick "Branch taken" in the picture and step to cycle 4:

```figure
pipeline
A taken beq in the pipeline. Pick "Branch taken", then press Next.
```

About one instruction in five is a branch, so losing 2 cycles on many of them makes the whole program much slower. **Branch prediction** means guessing the outcome (for example "a loop's branch usually goes back") and fetching from the guessed address. When the guess is right, no cycles are lost.

**The multicycle CPU waits.** The **multicycle** CPU runs one instruction at a time, in several short steps (states), and fetches the next instruction only after the current one has finished. Here is `beq` at address 0x100, taken to 0x140:

| cycle | state | what happens |
|---|---|---|
| 1 | Fetch | reads the `beq` from 0x100. The PC becomes 0x104 |
| 2 | Decode | reads t0 and t1, and works out the target 0x100 + 0x40 = 0x140 |
| 3 | BEQ | subtracts. Equal, so Zero = 1 and the PC becomes 0x140 at the end of the cycle |
| 4 | Fetch | reads the next instruction from 0x140, already the right one |

No instruction is ever fetched before the branch is decided, so there is nothing to guess and nothing to throw away.

Before you look at the options below, write your own ~40-word answers to (a) and (b) on paper.

```quiz
Which answer to part (a) would earn full marks?

- [ ] Without prediction the pipeline must stop fetching for a whole cycle after every single instruction, in case that instruction turns out to be a branch. :: Only branches cause this, and the pipeline does not stop after every instruction. The cost comes when a branch is taken and the instructions already fetched behind it are wrong.
- [x] A branch is decided in Execute, after two more instructions were fetched. A wrong path means flushing them, 2 lost cycles. Prediction makes most guesses right.
- [ ] Prediction lets the pipeline run both sides of the branch at the same time, then keep the results of whichever side turns out to be the correct one. :: That is a different idea, and not what this pipeline does. It fetches one path only: the predicted one.
- [ ] Without prediction the ALU would have to compare the two registers twice, once in Decode and once more in Execute, which costs a cycle per branch. :: The ALU compares once, in Execute. The loss is the two wrong instructions fetched before that comparison.

> Model answer (a): "The pipeline fetches a new instruction every cycle, but a branch is only resolved in Execute. Two instructions are already in the pipeline by then. If they're the wrong path they are flushed, wasting 2 cycles. Branches are common (~20%), so predicting correctly saves many cycles."
```

```quiz
Which answer to part (b) would earn full marks?

- [ ] Yes. It matters even more, because the multicycle CPU follows several branch paths at once and needs to know which one to keep. :: The multicycle CPU runs one instruction at a time, one path only. Nothing is run "at once".
- [ ] Yes. Each instruction takes 3 to 5 cycles, so a wrong guess there costs even more cycles than a wrong guess in the pipeline does. :: It never guesses at all. A wrong guess is only possible if the next instruction is fetched before the branch is decided.
- [x] No. The next fetch happens only after the branch's last state, when the PC already holds the right address. Nothing is fetched early or wasted.
- [ ] No. A multicycle CPU has no real branch instructions, since it runs every instruction through the same fixed order of states. :: It runs `beq`: the BEQ state compares, and Branch AND Zero loads the target into the PC.

> Model answer (b): "Not important. A multicycle CPU finishes the branch (compares and updates the PC in its last state) before fetching the next instruction. Nothing is fetched early, so there is nothing to guess and no cycles to throw away."
```

## Step 4: Adding an output register at an address (Test 6, Question 2)

The question, as it was on the test:

> 2. [6 marks] Draw the required datapath and control logic to add a 1-bit output register named LEDR in a single-cycle CPU. A "sw" with data memory address 0x8 (4-bit address is for simplicity) should write both Data Memory and LEDR.

**What LEDR is for.** LEDR is a light on the board. A program turns it on by storing to an address, just like the C line `*LEDR = 1;` from the devices lessons. This is called **memory-mapped I/O**: a device sits at an address, and ordinary `sw` and `lw` instructions talk to it. The light must stay on after the `sw` has finished, like a light switch you flip and leave. Something that has to **remember** a value is a **register**.

**What is on the wires during a `sw`.** In the single-cycle datapath, `sw t1, 8(x0)` uses three wires that you will tap:

- **ALUResult**: the ALU adds the base register and the offset, so this wire carries the **address**, here 0 + 8 = 8. It goes to the data memory's address input A.
- **WriteData**: the value of `t1` (register file output RD2). It goes to the data memory's WD input. This is the **data** being stored.
- **MemWrite**: the control signal that is 1 only during a store. It goes to the memory's write enable WE.

Here is the part of the single-cycle datapath that a store uses (from the ALU on), during `sw t1, 8(x0)` with t1 = 1, and the new LEDR parts drawn on the right. Press Next to see the store first, then each new part light up:

```figure
circuit
The single-cycle datapath with LEDR added. Press Next.
alu = [ALU / add] "rs1: x0 = 0"@A "offset = 8"@B
dm = [data / memory] alu@A WriteData@WD MemWrite@WE
hit = [address / = 1000 ?] alu
en = AND MemWrite hit {enable}
d = MUX2 q WriteData en {keep or load}
q = REG d {LEDR}
label WriteData "WriteData: t1 = 1"
label alu "ALUResult = 8"
label hit "1"
label en "1"
out q@LEDR_light
step alu | <b>The ALU makes the address</b> for <code>sw t1, 8(x0)</code>: 0 + 8 = 8. This wire is ALUResult, and it goes to the data memory's address input A.
step alu WriteData dm | <b>The store, as before.</b> t1's value travels on WriteData to the memory's WD. MemWrite = 1, so at the clock edge memory word 8 becomes 1. Everything up to here was already in the datapath.
step hit | <b>New part 1: the address decoder.</b> Tap the ALUResult wire. The box answers "is the address 1000?": yes, so hit = 1.
step en | <b>New part 2: the enable.</b> AND hit with MemWrite, so only a store to 8 counts. Here both are 1, so en = 1.
step WriteData d q | <b>New part 3: the register.</b> Tap WriteData (bit 0). With en = 1 the mux passes it in, so at the clock edge LEDR becomes 1.
step q | <b>The output</b> leaves the datapath and drives the light. It does not go back into the Result mux: nothing reads it.
```

Now the recipe:

1. **New value:** bit 0 of the stored data must end up in a 1-bit register named LEDR, whose output goes out to the light.
2. **Existing wires:** the data is WriteData (take bit 0), the address is ALUResult, and "this is a store" is MemWrite.
3. **New parts:** a 1-bit register with an enable, and logic that says "address is 8": the 4 address bits must be 1000, so it is an AND gate with bits 2, 1 and 0 inverted. That gate is an **address decoder**: it answers "is this my address?".
4. **Control:** the register's enable = MemWrite AND (address is 8). No new control signal from the control unit is needed. The data memory is not changed, because the question says the store writes both.

Click the inputs: try a store to 8, then turn MemWrite off and press the clock again.

```figure
circuit
The new LEDR hardware. The mux and register together are "a register with an enable".
in MemWrite=1 a3=1 a2 a1 a0 wd0=1
hit = AND a3 ~a2 ~a1 ~a0 {address is 1000}
en = AND MemWrite hit {store to 8}
d = MUX2 q wd0 en {keep or load}
q = REG d {LEDR}
label a3 "ALUResult[3]"
label a2 "ALUResult[2]"
label a1 "ALUResult[1]"
label a0 "ALUResult[0]"
label wd0 "WriteData[0]"
out q@LEDR_light
```

The mux in front of the register is what an enable is, physically: when en = 0 the mux feeds the register its own output, so a clock edge loads the same value again and nothing changes. When en = 1 the mux feeds it WriteData[0].

**A trace with real values.** Say t1 = 1 and LEDR starts at 0:

| instruction | ALUResult | MemWrite | address is 8? | en | after the clock edge |
|---|---|---|---|---|---|
| `sw t1, 8(x0)` | 8 = 1000 | 1 | 1 | 1 | LEDR = 1, and memory word 8 = 1 |
| `lw t2, 8(x0)` | 8 = 1000 | 0 | 1 | 0 | LEDR stays 1 |
| `sw x0, 12(x0)` | 12 = 1100 | 1 | 0 | 0 | LEDR stays 1, memory word 12 = 0 |
| `addi t3, x0, 8` | 8 = 1000 | 0 | 1 | 0 | LEDR stays 1 |
| `sw x0, 8(x0)` | 8 = 1000 | 1 | 1 | 1 | LEDR = 0 |

**How to draw it on the test's picture.** Find the wire from the ALU's output to the data memory's A input, and tap it (a dot where your new wire leaves it) into your "= 1000" AND gate. Tap the WriteData wire going into the memory's WD for bit 0. Bring MemWrite from the top of the picture. Draw the register with a clock input (CLK, like the PC's) and its enable, and send its output off the edge of the page labelled LEDR. It does **not** go into the Result mux: no instruction reads it back, it only drives the light.

```quiz
Why must the enable be MemWrite AND (address is 8), and not just "address is 8"?

- [ ] Without MemWrite the register would load at every clock edge, even when no instruction is running. :: The address check already stops most loads. The problem is the instructions that also put 8 on ALUResult.
- [ ] MemWrite is what connects the register to the clock, so without it the register would never change. :: The clock goes to the register directly. MemWrite only decides whether this edge loads.
- [x] Other instructions put numbers on ALUResult too. An `lw` from 8 or an `addi` giving 8 would change LEDR.
- [ ] The data memory needs to see the address first, and MemWrite delays the register until the memory is done. :: Both load at the same clock edge. AND gates don't delay anything on purpose.

> ALUResult is the ALU's answer for *every* instruction. For a store it happens to be an address, but an `add` or `addi` whose answer is 8, or an `lw` from address 8, puts the same 1000 on that wire. Only MemWrite says "this is a store", so both conditions are needed. The trace table shows the `lw` and the `addi` leaving LEDR alone because MemWrite = 0.
```

```quiz
Which wire must the LEDR register's data input come from?

- [ ] ReadData, bit 0, because it carries the value that the data memory stores at address 8. :: ReadData is what the memory gives back on a load. During a store it shows the old contents, not the new value.
- [x] WriteData, bit 0, because it carries the register value that the `sw` is storing.
- [ ] Result, bit 0, because it carries the final value of every instruction to the register file. :: During a `sw` nothing is written back, and Result carries ALUResult or ReadData, not the stored value.
- [ ] ALUResult, bit 0, because it carries the address 0x8 that tells the register to load. :: ALUResult is the address. It decides *whether* LEDR loads (through the AND gate), not *what* it loads.

> A `sw rs2, offset(rs1)` stores the value of rs2. That value leaves the register file on RD2 and travels on the WriteData wire to the memory's WD input. Tap the same wire.
```

```quiz
A student drew this for Question 2. What is wrong with it?

~~~figure
circuit
A student's LEDR answer
alu = [ALU] "SrcA"@A "SrcB"@B
dm = [data / memory] alu@A "WriteData"@WD "MemWrite"@WE
hit = [address / = 1000 ?] alu
d = MUX2 q "WriteData[0]" hit {keep or load}
q = REG d {LEDR}
r = [Result / mux] alu dm q
label r "Result"
~~~

- [ ] The register should be fed by ReadData instead of WriteData, so that the light always shows what the memory holds. :: WriteData is right: during a store it carries the value being stored. ReadData is for loads.
- [x] The enable is only "address is 1000", so an `lw` from 8 loads it too, and LEDR feeds the Result mux instead of the light.
- [ ] The address decoder should tap the instruction memory's output, because the address 8 is written inside the `sw` instruction. :: The instruction holds only the offset. The real address is base + offset, which the ALU makes on ALUResult.
- [ ] A register can't be added to a single-cycle CPU, so LEDR must be a mux that picks WriteData during stores. :: A single-cycle CPU already has registers (the PC, the register file). A mux can't remember after the store ends.

> Two mistakes: the enable needs MemWrite AND (address is 1000), and LEDR's output goes off the page to the light, not into the Result mux. Compare with the picture above.
```

**Now write it in SystemVerilog.** `always_ff @(posedge clk)` runs at each rising clock edge. An `if` inside it gives the enable: when the condition is false, LEDR is not assigned, so it keeps its value. `ALUResult[3:0] == 4'b1000` compares the low 4 bits with 1000, and `&&` is "and" for conditions.

```code
title: The LEDR register
lang: sv
hint: Press Check. The starter loads LEDR on every store, whatever the address.
hint: The condition needs both parts: `MemWrite && ALUResult[3:0] == 4'b1000`.
hint: `if (MemWrite && ALUResult[3:0] == 4'b1000) LEDR <= WriteData[0];`
Write `ledr_reg`: at each rising edge of `clk`, LEDR takes `WriteData[0]` when the instruction is a store (`MemWrite` = 1) to address 8 (`ALUResult[3:0]` = 1000). Otherwise it keeps its value.

~~~starter
module ledr_reg(input  logic       clk, MemWrite,
                input  logic [3:0] ALUResult,
                input  logic [31:0] WriteData,
                output logic       LEDR);
  always_ff @(posedge clk)
    if (MemWrite) LEDR <= WriteData[0];
endmodule
~~~
~~~check
logic clk = 0, MemWrite; logic [3:0] ALUResult; logic [31:0] WriteData; logic LEDR;
ledr_reg dut(.clk(clk), .MemWrite(MemWrite), .ALUResult(ALUResult), .WriteData(WriteData), .LEDR(LEDR));
task edge_(); #1 clk = 1; #1 clk = 0; endtask
initial begin
  MemWrite = 1; ALUResult = 4'b1000; WriteData = 1; edge_(); `CHECK("sw 1 to address 8: LEDR = 1", LEDR, 1'b1)
  MemWrite = 1; ALUResult = 4'b1100; WriteData = 0; edge_(); `CHECK("sw 0 to address 12: LEDR keeps 1", LEDR, 1'b1)
  MemWrite = 0; ALUResult = 4'b1000; WriteData = 0; edge_(); `CHECK("lw from address 8: LEDR keeps 1", LEDR, 1'b1)
  MemWrite = 1; ALUResult = 4'b1000; WriteData = 32'h6; edge_(); `CHECK("sw 6 to address 8: LEDR = bit 0 of 6 = 0", LEDR, 1'b0)
  MemWrite = 1; ALUResult = 4'b0000; WriteData = 1; edge_(); `CHECK("sw 1 to address 0: LEDR keeps 0", LEDR, 1'b0)
  $finish;
end
~~~
~~~solution
module ledr_reg(input  logic       clk, MemWrite,
                input  logic [3:0] ALUResult,
                input  logic [31:0] WriteData,
                output logic       LEDR);
  always_ff @(posedge clk)
    if (MemWrite && ALUResult[3:0] == 4'b1000) LEDR <= WriteData[0];
endmodule
~~~
```

## Step 5: More address questions of the same kind

The test could easily change one detail. Each change is one more step of the recipe.

**Change 1: the store goes to LEDR only, not to memory.** Now the data memory must *not* be written when the address is 8. Its write enable was MemWrite. It becomes MemWrite AND NOT (address is 8), so you add an AND gate with an inverted input in front of the memory's WE:

```figure
circuit
Change 1: the memory's write enable now skips address 8
in MemWrite=1 hit=1
en = AND MemWrite hit {LEDR enable}
we = AND MemWrite ~hit {memory WE}
label hit "address is 8"
out en@LEDR_en we@memory_WE
```

```quiz
In Change 1, a program runs `sw t1, 8(x0)` with t1 = 1 and then `lw t2, 8(x0)`. What does t2 get?

- [ ] 1, because the store wrote 1 into LEDR and the load reads back the value stored at address 8. :: The load reads the data memory, and the store never wrote it. LEDR has no path back into the datapath.
- [x] Whatever memory word 8 held before. The store went only to LEDR, so memory was never written.
- [ ] 0. The memory's write enable was off during the store, so the data memory cleared word 8 to zero. :: A memory with WE = 0 keeps its old contents. Turning off a write doesn't erase anything.
- [ ] Nothing: the `lw` stops with an error because address 8 now belongs to a device and not to memory. :: The hardware has no such check. The load reads memory word 8 like any other.

> To make `lw` from 8 read the light back, you'd need a mux in front of Result that picks LEDR when the address is 8: exactly the input-device hardware in the next change.
```

**Change 2: an input at an address.** Now a 1-bit switch SW should be readable with `lw` from address 0xC (1100). The switch holds its own value (you flip it by hand), so no register is needed. Instead, a load must get SW instead of the memory's ReadData. "A wire with two possible sources" means a **mux**: put a mux on the ReadData wire, select = (address is 1100). Zero-extend SW to 32 bits, so the loaded word is 0 or 1.

```figure
circuit
Change 2: a load from 0xC reads the switch. Click the address bits and SW.
in a3=1 a2=1 a1 a0 SW=1 ReadData
hc = AND a3 a2 ~a1 ~a0 {address is 1100}
rd = MUX2 ReadData SW hc {to the Result mux}
label a3 "ALUResult[3]"
label a2 "ALUResult[2]"
label a1 "ALUResult[1]"
label a0 "ALUResult[0]"
out rd@ReadData_new
```

```quiz
Why does the switch input need a mux but no register, while LEDR needs a register but no mux?

- [x] The switch holds its own value, and a load must pick it over memory. LEDR must remember, and nothing reads it.
- [ ] The switch changes too fast to be stored safely in a register, while LEDR changes slowly enough to be clocked. :: Speed isn't the reason. A register is needed when the hardware must remember a value, and the switch remembers itself.
- [ ] Every input device in the datapath goes through a mux, and every output device in the datapath goes through a register. :: That isn't a rule. Each part is there for a reason: a mux for two sources, a register for remembering.
- [ ] A `lw` only reads values through muxes, while a `sw` only writes values into registers. :: `lw` writes the register file too. Ask what the new value needs: a choice of source (mux) or memory (register).

> Use the recipe's question 3. Two sources for one wire (the memory's ReadData or SW) means a mux. A value that must survive after the instruction ends (LEDR) means a register. The light needs no mux because nothing reads it back.
```

## Step 6: Adding a new instruction to the multicycle CPU (Test 6, Question 3)

The question, as it was on the test:

> 3. [6 marks] RISC-V International wants to add a new instruction, BEQI, for branch equals immediate.
> (a) making minimal but essential additions or changes to the datapath, and
> (b) making minimal but essential additions or changes to the FSM.
> Generally, BEQI is similar to the existing instruction BEQ: it also branches to address PC+Offset if its two operands are equal. However, their two operands differ as follows:
> • BEQ compares two values (the 32-bit values stored in registers rs1 and rs2).
> • BEQI compares one value (the 32-bit value stored in register rs1) to immB, a 5-bit immediate to be sign-extended to 32 bits. The immB value is in the same position as the bits normally used for rs2.
> The value of op or opcode[6:0] for BEQ is 1100011. For BEQI, assume it is 1101011.
>
> In FSM, use a word (not binary pattern) to describe any needed control signal value for ALUControl or ImmSrc.

**The multicycle CPU, in one paragraph.** It has one memory for instructions and data, one ALU, and registers between the steps that hold each step's answer for the next: **Instr** (the instruction), **A** (rs1's value), **WriteData** (rs2's value), **ALUOut** (the ALU's last answer), **OldPC** (this instruction's address). An **FSM** (finite state machine) is the control unit: each state is one clock cycle and sets the muxes and enables for that cycle. The muxes in front of the ALU are:

| mux | 00 | 01 | 10 |
|---|---|---|---|
| ALUSrcA picks SrcA | PC | OldPC | A (rs1's value) |
| ALUSrcB picks SrcB | WriteData (rs2's value) | ImmExt (the extended immediate) | the constant 4 |
| ResultSrc picks Result | ALUOut | Data (from memory) | ALUResult |

**ALUOp** tells the ALU what to do: 00 add, 01 subtract, 10 look at funct3. **ImmSrc** tells the **extend unit** which bits of the instruction form the immediate (I, S, B or J type) and sign-extends them to 32 bits; the result is **ImmExt**.

**How BEQ already works.** BEQ takes 3 states, and BEQI will copy it:

```figure
states
The FSM with BEQ. Press the buttons to walk through the states and read their signals.
Fetch*@0,0 : -> Decode
Decode@1,0 : lw or sw -> MemAdr; R-type -> ExecuteR; beq -> BEQ
MemAdr@0,1 : lw -> MemRead; sw -> MemWrite
ExecuteR@2,1 : -> ALUWB
BEQ@1,1 : -> Fetch!
MemRead@0,2 : -> MemWB
MemWrite@1,2 : -> Fetch!
ALUWB@2,2 : -> Fetch!
MemWB@0,3 : -> Fetch!
note Fetch | (S0) AdrSrc = 0, IRWrite, ALUSrcA = 00, ALUSrcB = 10, ALUOp = 00, ResultSrc = 10, PCUpdate
note Decode | (S1) ALUSrcA = 01, ALUSrcB = 01, ALUOp = 00
note MemAdr | (S2) ALUSrcA = 10, ALUSrcB = 01, ALUOp = 00
note MemRead | (S3) ResultSrc = 00, AdrSrc = 1
note MemWB | (S4) ResultSrc = 01, RegWrite
note MemWrite | (S5) ResultSrc = 00, AdrSrc = 1, MemWrite
note ExecuteR | (S6) ALUSrcA = 10, ALUSrcB = 00, ALUOp = 10
note ALUWB | (S7) ResultSrc = 00, RegWrite
note BEQ | (S10) ALUSrcA = 10, ALUSrcB = 00, ALUOp = 01, ResultSrc = 00, Branch
```

- **Fetch:** read the instruction into Instr; the ALU adds PC + 4 and the PC takes it.
- **Decode:** read rs1 and rs2 into A and WriteData. Meanwhile the ALU adds OldPC + ImmExt, with ImmSrc = B type, which is the **branch target**, and ALUOut catches it. (Decode does this for every instruction, just in case it's a branch.)
- **BEQ:** the ALU subtracts A − WriteData (ALUSrcA = 10, ALUSrcB = 00, ALUOp = 01). If they are equal the answer is 0, so **Zero** = 1. **Branch** = 1 means "load the PC if Zero = 1": the control logic computes PCWrite = PCUpdate OR (Branch AND Zero). ResultSrc = 00 puts ALUOut (the target) on Result, which goes to the PC.

**Now the recipe for BEQI.**

1. **New value:** the ALU's second input must be immB, sign-extended to 32 bits, instead of rs2's value.
2. **Existing wire:** immB sits in Instr bits 24 to 20 (where rs2 normally is). Instr already goes to the extend unit, and ImmExt already reaches the ALU through ALUSrcB = 01.
3. **New part:** the extend unit has no "take bits 24 to 20" type yet. Add a fifth immediate type, call it **immB type**: ImmExt = bit 24 copied 27 times, then bits 24 to 20. ImmSrc has 2 bits and all four codes are used (I, S, B, J), so ImmSrc grows to 3 bits.
4. **Control:** here is the catch. Decode must still use **ImmSrc = B type**, to compute the branch target from the offset bits. The new state must use **ImmSrc = immB type**, to get the number to compare. So for BEQI, ImmSrc changes from one state to the next, and the FSM must set it in each state (that's why the test says to write ImmSrc in the FSM as a word). The new state copies BEQ but picks ImmExt instead of WriteData:

```figure
states
The FSM with BEQI added. Pick beqi at Decode and step to BEQI to read its signals.
Fetch*@0,0 : -> Decode
Decode@1,0 : lw or sw -> MemAdr; R-type -> ExecuteR; beq -> BEQ; beqi -> BEQI
MemAdr@0,1 : lw -> MemRead; sw -> MemWrite
ExecuteR@2,1 : -> ALUWB
BEQ@1,1 : -> Fetch!
BEQI@3,1 : -> Fetch!
MemRead@0,2 : -> MemWB
MemWrite@1,2 : -> Fetch!
ALUWB@2,2 : -> Fetch!
MemWB@0,3 : -> Fetch!
note Fetch | (S0) AdrSrc = 0, IRWrite, ALUSrcA = 00, ALUSrcB = 10, ALUOp = 00, ResultSrc = 10, PCUpdate
note Decode | (S1) ALUSrcA = 01, ALUSrcB = 01, ALUOp = 00, ImmSrc = B type. Goes to BEQI when op = 1101011
note MemAdr | (S2) ALUSrcA = 10, ALUSrcB = 01, ALUOp = 00
note MemRead | (S3) ResultSrc = 00, AdrSrc = 1
note MemWB | (S4) ResultSrc = 01, RegWrite
note MemWrite | (S5) ResultSrc = 00, AdrSrc = 1, MemWrite
note ExecuteR | (S6) ALUSrcA = 10, ALUSrcB = 00, ALUOp = 10
note ALUWB | (S7) ResultSrc = 00, RegWrite
note BEQ | (S10) ALUSrcA = 10, ALUSrcB = 00, ALUOp = 01, ResultSrc = 00, Branch
note BEQI | (S11, new) ALUSrcA = 10, ALUSrcB = 01, ImmSrc = immB type, ALUControl = subtract (ALUOp = 01), ResultSrc = 00, Branch
```

Here are the parts of the multicycle datapath that BEQI uses, with the new immediate type in the extend unit. Step through Decode and the new BEQI state for `beqi t0, -3, +16` at address 0x100, with t0 = −3:

```figure
circuit
The multicycle datapath for BEQI. Press Next.
ir = REG "from memory" {Instr}
rf = [register / file] ir@A1
a = REG rf.RD1 {A}
ex = [extend / I S B J + immB] ir ImmSrc@ImmSrc
sa = MUX4 "PC" "OldPC = 0x100" a "unused" ALUSrcA1 ALUSrcA0
sb = MUX4 "WriteData" ex "4" "unused" ALUSrcB1 ALUSrcB0
alu = [ALU / add or sub] sa@A sb@B
ao = REG alu {ALUOut}
z = [Zero / = 0 ?] alu
pw = AND "Branch" z {PCWrite}
label a "A = -3"
label ao "target"
step ir rf a | <b>Decode, part 1.</b> rs1 = t0 is read from the register file. At the end of Decode, register A holds −3.
step ex sa sb alu ao | <b>Decode, part 2.</b> ImmSrc = B type, so ImmExt = the offset 16. ALUSrcA = 01 (OldPC = 0x100) and ALUSrcB = 01 (ImmExt): 0x100 + 16 = 0x110, caught by ALUOut. That is the branch target.
step ex | <b>BEQI, the new part.</b> ImmSrc = immB type: the extend unit takes Instr bits 24 to 20 (11101) and sign-extends them to −3.
step a sa sb alu | <b>BEQI, compare.</b> ALUSrcA = 10 picks A (−3), ALUSrcB = 01 picks ImmExt (−3), and the ALU subtracts: −3 − (−3) = 0.
step z pw | <b>BEQI, decide.</b> The answer is 0, so Zero = 1. Branch = 1 in this state, so PCWrite = 1.
step ao | <b>The jump.</b> ResultSrc = 00 sends ALUOut (0x110) to the PC, which loads it at the clock edge. The next Fetch reads from 0x110.
```

So the full answer is:

- **(a) Datapath:** the extend unit gets a new immediate type, immB: sign-extend Instr[24:20] to 32 bits. ImmSrc widens from 2 to 3 bits to name it. Nothing else changes: ImmExt already reaches the ALU, and the branch logic (PCWrite = PCUpdate OR (Branch AND Zero)) already does the "load the PC if equal".
- **(b) FSM:** a new arrow from Decode on op = 1101011 to a new state **S11 BEQI**: ALUSrcA = 10 (rs1), ALUSrcB = 01 (ImmExt), ImmSrc = immB type, ALUControl = subtract, ResultSrc = 00 (the target in ALUOut), Branch. Then back to Fetch. Decode sets ImmSrc = B type, so the target is right.

**A trace with real values.** `beqi t0, -3, +16` sits at address 0x100, and t0 holds −3.

| cycle | state | what happens |
|---|---|---|
| 1 | Fetch | Instr = the `beqi`. PC = 0x104, OldPC = 0x100 |
| 2 | Decode | A = t0 = −3. ImmSrc = B type, so ImmExt = 16, and ALUOut = 0x100 + 16 = 0x110 |
| 3 | BEQI | ImmSrc = immB type: bits 24 to 20 are 11101, sign-extended to −3. ALU: −3 − (−3) = 0, Zero = 1, Branch = 1, so the PC takes ALUOut = 0x110 |
| 4 | Fetch | fetches from 0x110 |

If t0 held 5, the ALU would give 5 − (−3) = 8, Zero = 0, and the PC would keep 0x104 from Fetch.

**Another correct design.** ALUSrcB has only three inputs (00, 01, 10), so its fourth input, 11, is free. You could add a small sign-extender just for Instr[24:20] on input 11, and set ALUSrcB = 11 in BEQI. That leaves ImmSrc alone. Both designs work. Say which one you chose, and draw it.

```quiz
A student added this state for BEQI. In it, what does the ALU compare rs1 with?

~~~figure
states
A student's BEQI state
Fetch* : -> Decode
Decode : beqi -> BEQI
BEQI : -> Fetch
note BEQI | ALUSrcA = 10, ALUSrcB = 10, ALUOp = 10
~~~

- [ ] rs2's value, because 10 picks the WriteData register that holds rs2. :: WriteData is input 00. Check the ALUSrcB row of the table.
- [ ] immB, because 10 picks the immediate that the extend unit makes. :: ImmExt is input 01.
- [x] The constant 4, because 10 picks the input Fetch uses for PC + 4.
- [ ] The branch target, because 10 picks the ALUOut register that holds it. :: ALUOut never goes back into SrcB. It goes to Result.

> So `beqi` would branch only when rs1 = 4. The ALUSrcB codes are 00 WriteData, 01 ImmExt, 10 the constant 4. BEQI needs ImmExt, so 01. The state has a second mistake: ALUOp = 10 means "look at funct3", like an R-type, but a compare must subtract, so ALUOp = 01. It also needs ResultSrc = 00 and Branch, or the PC never gets the target.
```

```quiz
Why can't the instruction decoder give ImmSrc from the opcode alone for BEQI, as it does for BEQ?

- [x] BEQI needs two immediates: the B-type offset in Decode, and immB in the new state.
- [ ] The opcode 1101011 is not in the decoder's table, and new opcodes can never be added to that table. :: Rows can be added to a table. The problem is that one row can only give one ImmSrc for all states.
- [ ] ImmSrc must change in the same cycle as Branch, and only the FSM can produce signals that fast. :: Speed isn't the issue. A combinational decoder from op is just as fast.
- [ ] The extend unit only works while the FSM is in Decode, so the new state must turn it on again. :: The extend unit is combinational: it works in every cycle, on whatever ImmSrc says.

> BEQ has one immediate (the offset), so its ImmSrc is B type in every state, and a table from op is enough. BEQI has the offset *and* immB, in different bit positions, used in different cycles. A signal that changes from cycle to cycle for the same instruction must come from the FSM (or from op and the state together).
```

```quiz
How many clock cycles does `beqi` take on this multicycle CPU?

= 3

hint: Count the states it visits before the next Fetch.

> Fetch, Decode, BEQI: 3 cycles, the same as BEQ.
```

## Step 7: Practice of the same kind

**Textbook Exercise 7.13 (d), official.** "Modify the multicycle RISC-V processor to implement one of the following instructions. See Appendix B for a definition of the instructions. Name any new control signals. Mark up copies of Figure 7.27 for changes to the datapath and Figure 7.45 for changes to the controller FSM. Describe any other changes that are required. (d) bne"

`bne` has the same opcode as `beq` (1100011), so it already gets the BEQ state: subtract, Branch = 1. funct3 tells them apart: 000 for `beq`, 001 for `bne`, so funct3 bit 0 is 1 only for `bne`. Write your answer on paper first, then check it.

```quiz
What is the smallest change that makes `bne` work?

- [ ] A new state BNE after Decode, with BEQ's signals but ALUOp = 10 (look at funct3), so the ALU tests "not equal". :: The ALU has no "not equal" operation, and ALUOp = 10 would just look at funct3. The subtraction already says equal or not, through Zero.
- [x] The branch logic: PCWrite = PCUpdate OR (Branch AND (Zero XOR funct3[0])), so `bne` branches when Zero = 0.
- [ ] A new mux on the PC that picks PC + 4 when Zero = 1 and the target when Zero = 0, chosen by a new BNE signal. :: The PC already gets the target from ALUOut. Only the decision to load it needs flipping.
- [ ] The ALU decoder: for `bne` it should add instead of subtract, so Zero = 1 when the registers differ. :: Adding two different numbers can still give anything, including 0. Subtracting is how you test equality.

> The official solution: "To implement, we simply need to change the control unit to branch when Zero is 0 and bne is the instruction or when Zero is 1 and beq is the instruction. This is easily achieved with Zero XOR func30." No new state and no datapath change.
```

**New question, same shape as Question 2.** A single-cycle CPU gets a 4-bit output register HEX at address 0x4 (4-bit addresses again). A `sw` to 0x4 writes HEX and memory.

```quiz
Which hardware is needed?

- [ ] A 4-bit register loaded from ReadData[3:0], enabled by MemWrite AND (ALUResult = 0100). :: ReadData is what memory gives back on a load. The stored value is on WriteData.
- [ ] A 4-bit register loaded from WriteData[3:0], enabled by (ALUResult = 0100) alone. :: An `lw` from 4 or an `addi` giving 4 would then change HEX.
- [x] A 4-bit register fed by WriteData[3:0], enabled by MemWrite AND (ALUResult = 0100).
- [ ] A 4-bit mux in front of the Result mux, picking WriteData[3:0] when ALUResult = 0100. :: An output must remember its value after the store, which needs a register. A mux only chooses, for one cycle.

> The same three parts as LEDR, 4 bits wide: an address decoder for 0100 (AND with bits 3, 1 and 0 inverted), an AND with MemWrite for the enable, and a 4-bit register fed by WriteData[3:0].
```

**New question, same shape as Question 3.** Add `bnei` (branch if rs1 is *not* equal to immB) to the multicycle CPU that already has BEQI. It has its own opcode and is laid out like `beqi`. Write the datapath change and the FSM change, then compare with the explanation below.

```quiz
Which answer is complete and minimal?

- [ ] Datapath: a second extend unit just for immB. FSM: a new state BNEI with the same signals as BEQI, ALUSrcB = 01 and Branch. :: The extend unit from BEQI already makes immB, and Branch alone would branch when they are *equal*.
- [x] Datapath: none beyond BEQI's. FSM: a BNEI state like BEQI but with a new signal BranchNE, and PCWrite ORs in BranchNE AND NOT Zero.
- [ ] Datapath: none beyond BEQI's. FSM: the BEQI state with ALUControl = add instead of subtract, so Zero means not equal. :: rs1 + immB = 0 only says rs1 = −immB. Equality needs a subtraction.
- [ ] Datapath: a NOT gate on the Zero wire, right after the ALU. FSM: Decode sends `bnei` to the existing BEQI state too. :: Inverting Zero for everyone breaks `beq` and `beqi`. The NOT must apply only for `bnei`.

> BNEI compares exactly like BEQI (same operands, same subtraction) and only flips the decision. A new control signal BranchNE, set only in the BNEI state, gives PCWrite = PCUpdate OR (Branch AND Zero) OR (BranchNE AND NOT Zero). As with `bne` in Exercise 7.13, this could also be done with an XOR on funct3 if `bnei` had a funct3 field that differs from `beqi`'s.
```

**Explain it.** On paper, in about 40 words: why does `beqi` still take 3 cycles, the same as `beq`, even though its second operand comes from the instruction and not from a register?

```quiz
Pick the answer closest to yours.

- [ ] Because the register file still reads rs2 in Decode, and BEQI has to wait for that read even though it ignores the value. :: The read does happen, but nothing waits on it. The cycle count comes from the states the FSM visits.
- [x] Because the compare needs its own cycle after Decode, as A holds rs1 only from Decode's end. Fetch, Decode, compare: 3.
- [ ] Because the extend unit needs a whole clock cycle to make immB, so BEQI saves no time over reading a register. :: The extend unit is combinational and works within any cycle. The comparison waits for A, not for ImmExt.
- [ ] Because every instruction on the multicycle CPU takes exactly 3 cycles, whatever it does and whichever states it uses. :: lw takes 5, sw and R-type 4, beq 3. The count depends on the states each instruction visits.

> Model answer: "rs1 is caught in register A at the end of Decode, and the ALU is busy computing the branch target during Decode. So the compare needs its own state after Decode. Fetch + Decode + BEQI = 3 cycles, like BEQ."
```

## Recap

- For any "add hardware" question: what new value, which existing wire carries it, what new part (mux for two sources, register to remember, gates for a condition), and which control signal drives it.
- Branch prediction matters in the pipeline because it fetches two more instructions before a branch is decided. The multicycle CPU fetches only after the branch finishes, so it has nothing to predict.
- A memory-mapped output register: data from WriteData, enable = MemWrite AND (address decoder). An input device: a mux on ReadData, select = its address decoder.
- A new multicycle instruction: reuse the existing states as a pattern, add only the datapath piece that's missing (here a new immediate type), and write a new state whose signals you can justify one by one.
