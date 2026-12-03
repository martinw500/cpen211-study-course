# Architecture, microarchitecture and the state

```video
lrN-uBKooRY | DDCA Ch7 - Part 1: Microarchitecture Introduction · Sarah Harris · 7 min
```

By the end of this lesson you can say what is fixed by an instruction set and what each chip designer is free to choose, name the three things that make up a RISC-V processor's state, and sort its wires into datapath and control.

## Step 1: One contract, many machines

Lecture 19 (Nov 17) draws a sandwich. Programs are on top. Logic gates are at the bottom. In the middle sit two layers:

```text
 application programs, C
 -------------------------------------------------
 architecture            what a programmer sees: the instructions, the 32 registers,
 (the ISA)               how memory behaves. RISC-V is one. The contract.
 -------------------------------------------------
 microarchitecture       how one chip builds that contract out of registers,
                         adders, muxes and memories. Many choices.
 -------------------------------------------------
 logic gates, transistors
```

The **architecture** is the contract: after `add x5, x6, x7`, x5 holds the sum, and the PC moves on. It doesn't say how. The **microarchitecture** is one way to keep the promise with real circuits.

A tiny example of the split. The contract below says "output the input plus 4", the job of the circuit that steps a program counter. The first circuit uses an adder. Write a second one that keeps the same contract with no `+ 4`: add 1 to the upper 30 bits, and keep the low 2 bits. Programs can't tell them apart, and they are two microarchitectures of the same architecture.

```code
title: Two circuits, one contract
lang: sv
hint: Press Check. The starter just copies `a`, so it breaks the contract (a + 4).
hint: Adding 4 to a number changes bit 2 and everything above it, never bits 1:0. So add 1 to `a[31:2]` and put `a[1:0]` back below it.
hint: `assign y = {a[31:2] + 30'd1, a[1:0]};`
`plus4_a` is given. Write `plus4_b` so it gives the same output as `plus4_a` for every input, without writing `+ 32'd4`.

~~~starter
module plus4_a(input logic [31:0] a, output logic [31:0] y);
  assign y = a + 32'd4;
endmodule

module plus4_b(input logic [31:0] a, output logic [31:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [31:0] a, ya, yb;
plus4_a da(.a(a), .y(ya));
plus4_b db(.a(a), .y(yb));
initial begin
  a = 32'h00001000; #1 `CHECK("a=0x1000: b gives 0x1004", yb, 32'h00001004)
  a = 32'h00000000; #1 `CHECK("a=0: b gives 4", yb, 32'h00000004)
  a = 32'h00000003; #1 `CHECK("a=3: b gives 7 (low bits kept)", yb, 32'h00000007)
  a = 32'h0FFFFFFC; #1 `CHECK("a=0x0FFFFFFC: the carry runs up to bit 28", yb, 32'h10000000)
  a = 32'hFFFFFFFC; #1 `CHECK("a=0xFFFFFFFC: wraps to 0", yb, 32'h00000000)
  a = 32'h12345678; #1 `CHECK_TRUE("same output as plus4_a", yb === ya, "plus4_b and plus4_a differ")
  $finish;
end
~~~
~~~solution
module plus4_a(input logic [31:0] a, output logic [31:0] y);
  assign y = a + 32'd4;
endmodule

module plus4_b(input logic [31:0] a, output logic [31:0] y);
  assign y = {a[31:2] + 30'd1, a[1:0]};
endmodule
~~~
```

```quiz
A program compiled for RISC-V runs correctly on a single-cycle chip and on a pipelined chip. Why can the same machine code run on both?

- [ ] The pipelined chip contains a single-cycle processor inside, and it switches to that mode when it meets an older program. :: There is no such mode. The pipelined chip is a different circuit that follows the same contract.
- [x] Both chips follow the same architecture: the same instructions, registers and memory rules.
- [ ] The compiler turns the program into different machine code for each chip at the moment it is loaded into memory. :: Machine code is made once. The same bits are loaded into either chip.
- [ ] The two chips are built from exactly the same circuits, and only the speed of their clocks differs between them. :: Their circuits are different: a pipelined chip has extra registers between steps. Only the contract is shared.

> The architecture is the contract. Any microarchitecture that keeps it can run any RISC-V program. The three designs in this module (single-cycle, multicycle, pipelined) differ in speed and cost, but a program gives the same results on all three.
```

## Step 2: The bridge from SimpleCPU

You have met a processor already. In [An instruction is a set of control bits](#/m5-cpu-1), SimpleCPU's instruction was ten switch settings `wA rA rB aluOp imm selR`, and each switch wire went straight to one part: `wA` to the register file's write enable, `aluOp` to the ALU's mux. In [The program counter](#/m5-cpu-5), a PC and a ROM fed those wires with no person at the switches. Decoding was "just wires", because the word *was* the control bits.

A RISC-V word is not like that. It is a compressed code: a 7-bit `op`, then `funct3`, `funct7`, and fields for registers and a constant. Nothing in it says "write the register file". Some circuit must work that out from `op`. That circuit is the **control unit**, and it is new in this module. The loop of registers, ALU and memories is the same loop you built for SimpleCPU, only bigger.

Here is the difference in hardware. In SimpleCPU, "write a register?" is one switch wire, `sw[9]`. In RISC-V the same question has no wire of its own: the answer depends on which instruction the opcode names. `lw`, the arithmetic instructions and `jal` write a destination register rd. `sw` and the branches have no rd and must write nothing.

```code
title: One question, two machines
lang: sv
hint: Press Check. The starter says every RISC-V word writes a register, so the `sw` and `beq` words fail.
hint: Look only at `instr[6:0]`. From the opcode table in [Reading machine code](#/m5-enc-5): lw is 3, I-type arithmetic 19, R-type 51, jal 111, sw 35, branches 99. Which of them have an rd?
hint: `case (instr[6:0]) 7'd3, 7'd19, 7'd51, 7'd111: RegWrite = 1; default: RegWrite = 0; endcase` inside `always_comb`.
`wA` is SimpleCPU's answer, already done: one wire. Write `RegWrite`, the RISC-V answer: 1 when the 32-bit word `instr` writes a destination register, 0 when it doesn't.

~~~starter
module writes_reg(input  logic [9:0]  sw,
                  input  logic [31:0] instr,
                  output logic        wA, RegWrite);
  assign wA = sw[9];          // SimpleCPU: the bit is in the word
  assign RegWrite = 1'b1;
endmodule
~~~
~~~check
logic [9:0] sw; logic [31:0] instr; logic wA, RegWrite;
writes_reg dut(.sw(sw), .instr(instr), .wA(wA), .RegWrite(RegWrite));
initial begin
  sw = 10'b1_10_01_00_0_10; instr = 32'hFFC4A303; #1
  `CHECK("SimpleCPU MOV R2,R1: wA", wA, 1'b1)
  `CHECK("FFC4A303 lw x6,-4(x9) writes x6", RegWrite, 1'b1)
  instr = 32'h0064A423; #1 `CHECK("0064A423 sw x6,8(x9) writes no register", RegWrite, 1'b0)
  instr = 32'h0062E233; #1 `CHECK("0062E233 or x4,x5,x6 writes x4", RegWrite, 1'b1)
  instr = 32'hFE420AE3; #1 `CHECK("FE420AE3 beq x4,x4,-12 writes no register", RegWrite, 1'b0)
  instr = 32'hFF718393; #1 `CHECK("FF718393 addi x7,x3,-9 writes x7", RegWrite, 1'b1)
  instr = 32'h008000EF; #1 `CHECK("008000EF jal x1,8 writes x1 (the return address)", RegWrite, 1'b1)
  sw = 10'b0_01_11_00_0_00; instr = 32'h00729463; #1
  `CHECK("SimpleCPU STORE R1,[R3]: wA", wA, 1'b0)
  `CHECK("00729463 bne x5,x7,8 writes no register", RegWrite, 1'b0)
  $finish;
end
~~~
~~~solution
module writes_reg(input  logic [9:0]  sw,
                  input  logic [31:0] instr,
                  output logic        wA, RegWrite);
  assign wA = sw[9];          // SimpleCPU: the bit is in the word
  always_comb                 // RISC-V: gates work it out from the opcode
    case (instr[6:0])
      7'd3, 7'd19, 7'd51, 7'd111: RegWrite = 1;   // lw, I-type, R-type, jal
      default:                    RegWrite = 0;   // sw, branches
    endcase
endmodule
~~~
```

```quiz
In SimpleCPU, who decided that the result mux should pass the ALU's answer? In a RISC-V processor, who decides?

- [ ] The person at the switches in both cases, because somebody always has to choose the mux setting by hand. :: The switches stand in for the instruction memory. A RISC-V processor takes every word from memory and has no person in the loop.
- [ ] The ALU in both cases: it signals the mux as soon as its answer is ready on the output wires. :: The ALU only computes. A mux input is chosen by a control wire that exists before the ALU answers.
- [ ] The program counter in both cases: it picks the setting at the same moment it picks the next address. :: The PC only holds an address. It has no say over what the other parts do.
- [x] In SimpleCPU, the `selR` bits, set by the person; in RISC-V, a control unit using `op`.

> SimpleCPU's `selR` was two bits of the instruction word, so choosing the setting was the same as writing the program. A RISC-V word has no `selR` bit. The control unit is a circuit that looks at `op` (and sometimes `funct3` and `funct7`) and produces the mux selects and write enables. Unit 2 builds it.
```

## Step 3: Architectural state

A processor's **architectural state** is everything that the contract says exists between instructions. Stop the machine between two instructions, copy this state, and you could carry on the program on another chip. For this RISC-V subset there are three parts:

```text
 PC                   32 flip-flops: the address of the next instruction
 register file        x1..x31, 32 bits each (x0 is the constant 0, it has no storage)
 memory               instruction memory (here read-only) and data memory (read or write)
```

All of it is clocked. The PC, the registers and the data memory change only at the **rising edge** of the clock, as in [Flip-flops in SystemVerilog](#/m3-reg-1) (the lecture's slide labels each of them "written on rising edge of clk"). Between edges they hold still, and the combinational logic in between settles.

The PC is nothing more than a 32-bit register. Here it is without the adder: it loads `d` at the rising edge, clears when `reset` is 1 at an edge, and holds its value at all other times.

```code
title: A register that changes only at the edge
lang: sv
hint: Press Check. The starter is just a wire, so `q` follows `d` all the time.
hint: Use `always_ff @(posedge clk)`, with `if (reset) q <= 0; else q <= d;` inside.
hint: `always_ff @(posedge clk) if (reset) q <= 32'd0; else q <= d;`
Write `statereg`: a 32-bit register `q` with synchronous reset to 0 that loads `d` at the rising edge of `clk`. Don't use `negedge`.

~~~starter
module statereg(input  logic clk, reset,
                input  logic [31:0] d,
                output logic [31:0] q);
  assign q = d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset; logic [31:0] d, q;
statereg dut(.clk(clk), .reset(reset), .d(d), .q(q));
initial begin
  reset = 1; d = 32'h00001000;
  @(posedge clk); #1
  `CHECK("reset at an edge clears q", q, 32'h0)
  reset = 0;
  @(posedge clk); #1 d = 32'h00001004;
  `CHECK("edge: q loads the old d, 0x1000", q, 32'h00001000)
  #6 `CHECK("after the falling edge, d is already 0x1004 but q holds 0x1000", q, 32'h00001000)
  @(posedge clk); #1
  `CHECK("next edge: q loads 0x1004", q, 32'h00001004)
  reset = 1; d = 32'h00001008;
  #2 `CHECK("reset raised mid-cycle must wait for the edge", q, 32'h00001004)
  @(posedge clk); #1
  `CHECK("reset at the edge clears q", q, 32'h0)
  $finish;
end
~~~
~~~solution
module statereg(input  logic clk, reset,
                input  logic [31:0] d,
                output logic [31:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 32'd0;
    else       q <= d;
endmodule
~~~
```

```quiz
How many flip-flops does the RISC-V register file need to store its values? Count only the registers that really store something, and type the number.

= 992
hint: There are 32 registers of 32 bits. Is every one of them a real register?
hint: x0 is always 0, so it needs no flip-flops. That leaves 31 registers of 32 bits.

> 31 × 32 = 992. The lecture counts 1024 minus 32. The `regbank` in [Register files](#/m4-mem-3) has 1024 bits because it keeps a row for register 0: that row can be written but is never read, because the read port forces 0. A real processor can leave those 32 flip-flops out.
```

## Step 4: Datapath and control

The lecture splits every processor into two parts.

The **datapath** is the values: the wires, registers and units that carry 32-bit numbers. PC, the register file's outputs, the ALU's inputs and outputs, memory data. Wires here are 32 bits wide.

The **control** is the steering: a few wires, one to three bits each, that carry no data. They are the selects of muxes, the write enables and the ALU's operation code. `MemWrite` is one wire. `ALUControl` is three. One control bit can steer 32 data bits at once.

```text
 32-bit wires  (datapath)         1-3 bit wires  (control)
 PC, Instr, ImmExt                RegWrite, MemWrite
 SrcA, SrcB, ALUResult            ALUSrc, ImmSrc
 ReadData, WriteData, Result      ALUControl[2:0]
```

The tell is what a wire does. If it carries a number the program works with, it's datapath. If it tells a part what to do with the number, it's control. The lecture's other rule: control signals are computed from the instruction by the control unit, while the datapath follows what they say.

```code
title: One control wire, 32 data wires
lang: sv
hint: Press Check. The starter ignores `s` and always passes `a`.
hint: A mux: when `s` is 1 the output is `b`, otherwise `a`. All 32 bits move together.
hint: `assign y = s ? b : a;`
Write `steer`: `y` is the 32-bit bus `b` when the control bit `s` is 1, and the bus `a` when `s` is 0.

~~~starter
module steer(input logic s, input logic [31:0] a, b, output logic [31:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic s; logic [31:0] a, b, y;
steer dut(.s(s), .a(a), .b(b), .y(y));
initial begin
  a = 32'h2004_0000; b = 32'hFFFF_FFFC;
  s = 0; #1 `CHECK("s=0 passes a", y, 32'h2004_0000)
  s = 1; #1 `CHECK("s=1 passes b (all 32 bits)", y, 32'hFFFF_FFFC)
  a = 32'hAAAA_5555; b = 32'h0000_0001;
  s = 1; #1 `CHECK("s=1, b=1: upper bits must be 0", y, 32'h0000_0001)
  s = 0; #1 `CHECK("s=0, a=AAAA5555", y, 32'hAAAA_5555)
  $finish;
end
~~~
~~~solution
module steer(input logic s, input logic [31:0] a, b, output logic [31:0] y);
  assign y = s ? b : a;
endmodule
~~~
```

```quiz
Which of these wires are control signals, not datapath? Select all.

- [x] ALUControl: three bits that say which operation the ALU performs.
- [ ] ReadData: the 32-bit word that comes out of the data memory. :: It is a value the program uses, so it is datapath.
- [x] MemWrite: one bit that decides whether memory is written at the edge.
- [ ] PC: the address of the instruction being run. :: It is 32 bits of the program's own state, so it is datapath, even though it steers which instruction runs.

> Control wires carry instructions to the parts ("add", "write memory"); datapath wires carry the numbers. `ALUControl` and `MemWrite` tell parts what to do. `ReadData` and `PC` are values. The PC is a good test: it decides which instruction comes next, but it is a number held in a register, so it is datapath.
```

## Step 5: Put it together: a tiny control unit

SimpleCPU's control bits came straight from the switches. Suppose its words were compressed the RISC-V way. Then it would need a small control unit: a **decoder** that takes a short **opcode**, a code for the operation, and produces the SimpleCPU control bits. There are four operations, so the opcode has two bits:

```text
 opcode  operation      wA   aluOp   selR
  00     ADD rA, rB     1    00      01     the ALU's answer (add)
  01     SUB rA, rB     1    01      01     the ALU's answer (subtract)
  10     MOV rA, rB     1    xx      10     dataB passes straight through
  11     STORE rA,[rB]  0    xx      xx     writes memory, no register
```

The aluOp numbering is SimpleCPU's own (Lab 7's): 00 adds and 01 subtracts. It has nothing to do with the 3-bit `ALUControl` of the RISC-V datapath. An `x` is a **don't care**, as in [More instructions from one mux](#/m5-cpu-2): a bit that no part will use. The check below tests only the bits that matter for each row.

```code
title: A decoder for SimpleCPU
lang: sv
hint: Press Check. The starter drives every output with 0.
hint: Use `always_comb`: set every output to a default first, then a `case (op)` with one row per opcode. STORE needs wA = 0, so the default can stay.
hint: `2'b00: begin wA = 1; aluOp = 2'b00; selR = 2'b01; end`  and for MOV `wA = 1; selR = 2'b10;`
Write `simpledec`: from the 2-bit `op`, set `wA`, `aluOp` and `selR` as in the table. Where the table says `xx` you may output anything.

~~~starter
module simpledec(input  logic [1:0] op,
                 output logic       wA,
                 output logic [1:0] aluOp, selR);
  assign wA = 1'b0;
  assign aluOp = 2'b00;
  assign selR = 2'b00;
endmodule
~~~
~~~check
logic [1:0] op, aluOp, selR; logic wA;
simpledec dut(.op(op), .wA(wA), .aluOp(aluOp), .selR(selR));
initial begin
  op = 2'b00; #1
  `CHECK("ADD: wA", wA, 1'b1)
  `CHECK("ADD: aluOp = 00", aluOp, 2'b00)
  `CHECK("ADD: selR = 01 (ALU)", selR, 2'b01)
  op = 2'b01; #1
  `CHECK("SUB: wA", wA, 1'b1)
  `CHECK("SUB: aluOp = 01", aluOp, 2'b01)
  `CHECK("SUB: selR = 01 (ALU)", selR, 2'b01)
  op = 2'b10; #1
  `CHECK("MOV: wA", wA, 1'b1)
  `CHECK("MOV: selR = 10 (dataB)", selR, 2'b10)
  op = 2'b11; #1
  `CHECK("STORE: wA = 0", wA, 1'b0)
  $finish;
end
~~~
~~~solution
module simpledec(input  logic [1:0] op,
                 output logic       wA,
                 output logic [1:0] aluOp, selR);
  always_comb begin
    wA = 0; aluOp = 2'b00; selR = 2'b00;      // STORE and unknown: no register write
    case (op)
      2'b00: begin wA = 1; aluOp = 2'b00; selR = 2'b01; end   // ADD
      2'b01: begin wA = 1; aluOp = 2'b01; selR = 2'b01; end   // SUB
      2'b10: begin wA = 1; selR = 2'b10; end                  // MOV: aluOp is a don't care
      default: ;                                              // STORE: wA = 0
    endcase
  end
endmodule
~~~
```

```quiz
In your `simpledec`, STORE gives aluOp = 00 and selR = 00. Suppose another designer outputs aluOp = 11 and selR = 11 for STORE instead. Does a STORE still work?

- [ ] No, because the ALU would compute a different answer, and that answer would then be stored into a register. :: The ALU's answer is only stored when wA = 1. A STORE has wA = 0.
- [ ] No, because selR = 11 would put a constant on the memory's address wires and send the store elsewhere. :: The address comes from dataB, not from the result mux.
- [x] Yes, because wA = 0 means no register is written, so the mux and ALU settings are never used.
- [ ] Yes, but only if aluOp and selR agree with each other, because the two fields are checked together. :: They are independent. With wA = 0 neither setting reaches anything.

> With wA = 0 the register file doesn't write, so whatever the result mux outputs goes nowhere. aluOp and selR are don't cares for STORE, which is why the table shows `xx`. wA is not: setting it to 1 would overwrite a register with garbage. Your decoder gets those few bits right and leaves the rest free.
```

The next lesson, [lw through the datapath](#/m7-dp-2), takes one RISC-V instruction through a single-cycle processor, wire by wire.

## Recap

- The architecture is the contract (instructions, registers, memory). A microarchitecture is one circuit that keeps it. Single-cycle, multicycle and pipelined are three of them.
- SimpleCPU's switches were control bits that went straight to the parts. In RISC-V the word is a compressed code, so a control unit has to turn `op` into those bits.
- Architectural state is the PC, registers x1 to x31 (31 × 32 = 992 flip-flops) and memory. It changes only at the rising edge.
- Datapath wires carry 32-bit values. Control wires are 1 to 3 bits and steer. One control bit can steer a whole 32-bit bus.
- A decoder turns a short code into control bits, and the bits that cannot matter are don't cares.
