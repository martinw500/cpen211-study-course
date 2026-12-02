# An instruction is a set of control bits

```video
FZGugFqdr60 | The Central Processing Unit (CPU): Crash Course Computer Science #7 · CrashCourse · 12 min
```

By the end of this lesson you can build the core of SimpleCPU (four registers looping through an ALU) and read one of its instructions as what it really is: a handful of switch settings that steer that loop for one clock cycle.

The CPU in the video also fetches its own instructions from memory. SimpleCPU starts without that: here *you* set the instruction on ten switches. [The program counter](#/m5-cpu-5) adds the automatic part at the end of this unit.

## Step 1: The loop: registers, ALU, and back

[Review: numbers, counters and memories](#/m4-review-2) ended with a loop: a register file's two read ports feed an ALU, and the ALU's result goes back into the register file at the clock edge. That loop is the heart of every processor. **SimpleCPU**, the CPU from Lecture 12 (Oct 20) that Lab 7 builds on the board, is that loop at its smallest: four registers of 8 bits and an ALU with four operations.

```text
             +----------------+   dataA (8)      +-------+
 selA (2) -->| register file  |----------------->| A     |
 selB (2) -->|  R0 R1 R2 R3   |   dataB (8)      |  ALU  |--+
 WE  ------->|  8 bits each   |----------------->| B     |  |
             |                |                  +-------+  |
             |   dataW <------+-----------------------------+
             +----------------+   (stored only at the rising edge)
```

What is physically on the wires: between clock edges, the flip-flops in R0-R3 hold still. `dataA` and `dataB` are wires from two of them. The ALU is gates, so its answer sits on `dataW` a moment after `dataA` and `dataB` settle. Nothing is stored until the rising edge. At the edge, one register's flip-flops copy `dataW`.

The ALU is the one from [The ALU: one box, four operations](#/m4-alu-2): every operation is computed all the time, and a mux picks one. SimpleCPU numbers its operations its own way, with a 2-bit **aluOp**. This is Lab 7's numbering, not Module 4's ALUControl, so don't mix the two:

```text
aluOp   result        a = 7, b = 3       a = 3, b = 7
 00     a + b         10 (0x0A)          10 (0x0A)
 01     a - b          4 (0x04)          -4 = 0xFC
 10     a * b         21 (0x15)          21 (0x15)
 11     a & b          3 (0x03)           3 (0x03)
```

Everything is 8 bits, so `3 - 7` wraps to `0xFC` (−4 in two's complement), and a product keeps only its low 8 bits ([Multiplication: shift and add](#/m4-shift-3) showed a full product needs 16).

```code
title: SimpleCPU's ALU
lang: sv
hint: Press Check. The starter always adds, so only the aluOp = 00 rows pass.
hint: Use `always_comb` with a `case (op)`: one line per aluOp value.
hint: `2'b00: y = a + b;  2'b01: y = a - b;  2'b10: y = a * b;  default: y = a & b;`
Write `alu8`: an 8-bit ALU with SimpleCPU's four operations, chosen by `op` (the aluOp field): `00` add, `01` subtract `a - b`, `10` multiply (low 8 bits), `11` bitwise AND.

~~~starter
module alu8(input logic [7:0] a, b, input logic [1:0] op,
            output logic [7:0] y);
  assign y = a + b;
endmodule
~~~
~~~check
logic [7:0] a, b, y;
logic [1:0] op;
alu8 dut(.a(a), .b(b), .op(op), .y(y));
initial begin
  a = 8'd7; b = 8'd3;
  op = 2'b00; #1 `CHECK("op=00 a=7 b=3: 7 + 3", y, 8'd10)
  op = 2'b01; #1 `CHECK("op=01 a=7 b=3: 7 - 3", y, 8'd4)
  op = 2'b10; #1 `CHECK("op=10 a=7 b=3: 7 * 3", y, 8'd21)
  op = 2'b11; #1 `CHECK("op=11 a=7 b=3: 7 & 3", y, 8'd3)
  a = 8'd3; b = 8'd7;
  op = 2'b01; #1 `CHECK("op=01 a=3 b=7: 3 - 7 wraps to FC", y, 8'hFC)
  a = 8'd20; b = 8'd13;
  op = 2'b10; #1 `CHECK("op=10 a=20 b=13: 260 keeps its low 8 bits, 04", y, 8'h04)
  a = 8'hF0; b = 8'h3C;
  op = 2'b11; #1 `CHECK("op=11 a=F0 b=3C: F0 & 3C", y, 8'h30)
  op = 2'b00; #1 `CHECK("op=00 a=F0 b=3C: F0 + 3C wraps", y, 8'h2C)
  $finish;
end
~~~
~~~solution
module alu8(input logic [7:0] a, b, input logic [1:0] op,
            output logic [7:0] y);
  always_comb
    case (op)
      2'b00:   y = a + b;
      2'b01:   y = a - b;
      2'b10:   y = a * b;
      default: y = a & b;
    endcase
endmodule
~~~
```

```quiz
R3 holds 5 and R2 holds 3. The switches are set so the ALU adds R3 and R2 and the result goes back into R3. Halfway between two clock edges, before the next rising edge, what does R3 hold?

- [ ] 8, because the ALU has already finished adding. :: The ALU has finished, and 8 is sitting on `dataW`. But a register only copies its input at the rising edge.
- [ ] 8 and then 11 and then 14, because the sum keeps feeding back. :: That would happen if R3 followed `dataW` like a wire. The flip-flops break the loop: R3 changes once per edge.
- [ ] Unknown, because the loop has no stable value until the edge. :: Every wire in the loop is stable: R3 = 5, so dataA = 5, dataB = 3, and dataW = 8. It just isn't stored yet.
- [x] 5. The 8 waits on `dataW` until the rising edge.

> Before the edge, R3 still holds 5. The ALU's 8 sits on `dataW`. At the rising edge, R3's flip-flops copy 8. Only then does `dataA` become 8 and the ALU show 11, which would be stored at the *next* edge. The flip-flops are what stop the loop from running away.
```

## Step 2: SimpleCPU's register file: port A reads and writes

Recall `regbank` from [Register files](#/m4-mem-3): two read ports (`asel` to `qa`, `bsel` to `qb`), one write port (`wsel`, `din`, `wen`), and register 0 always reading 0. SimpleCPU's register file differs in three ways:

1. Only four registers, R0-R3, of 8 bits each. A register number is 2 bits.
2. **There is no `wsel`.** The write goes to the register on read port A. In Lecture 12 (Oct 20) the instructor said "port A is going to be both the write port and a read port".
3. R0 is an ordinary register. There is no zero register.

Physically, the two `asel` wires go to two places: the read mux for `qa`, and the decoder ([Decoders](#/m2-block-3)) whose one-hot outputs are the four registers' enables. The same two wires pick what is read on port A and what is written.

What that costs: an add can name only two registers, so the destination must also be a source. "Add R3 and R2" can only mean R3 = R3 + R2, and the old R3 is lost. Trace it with R3 = 5, R2 = 3, `asel` = 3, `bsel` = 2, `wen` = 1:

```text
                  qa (R3)   qb (R2)   din (sum)   R3
before the edge      5         3          8        5
after the edge       8         3         11        8   (11 waits; no edge yet)
```

The `reset` below loads test values (R0 = 2, R1 = 7, R2 = 3, R3 = 5) so the checks have numbers to work with. That is for this lesson only. The real CPU resets its registers to 0, and [Programming SimpleCPU](#/m5-cpu-4) builds numbers from scratch.

```code
title: Port A is also the write port
lang: sv
hint: Press Check. Nothing is ever written, because the check doesn't connect `wsel`: SimpleCPU has no such wires.
hint: Delete the `wsel` port and write to `R[asel]`. Then make both reads plain reads, so R0 is an ordinary register.
hint: `else if (wen) R[asel] <= din;` and `assign qa = R[asel];` `assign qb = R[bsel];`
This is `regbank` cut to 4 registers of 8 bits, with the test-value reset added. Change it into SimpleCPU's `regfile4`: remove the `wsel` port, write `din` into the register on port A (`asel`) at the rising edge when `wen` is 1, and make R0 an ordinary register. Keep the reset as it is.

~~~starter
module regfile4(input logic clk, reset, wen, input logic [1:0] wsel, asel, bsel,
                input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] R [3:0];
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd2; R[1] <= 8'd7; R[2] <= 8'd3; R[3] <= 8'd5;
    end
    else if (wen) R[wsel] <= din;
  assign qa = (asel == 0) ? '0 : R[asel];
  assign qb = (bsel == 0) ? '0 : R[bsel];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, wen;
logic [1:0] asel, bsel;
logic [7:0] din, qa, qb;
regfile4 dut(.clk(clk), .reset(reset), .wen(wen), .asel(asel), .bsel(bsel),
             .din(din), .qa(qa), .qb(qb));
initial begin
  reset = 1; wen = 0; asel = 0; bsel = 0; din = 0;
  @(posedge clk); #1 reset = 0;
  asel = 2'd0; bsel = 2'd1; #1
  `CHECK("after reset, asel=0: qa is R0 = 2 (R0 is an ordinary register)", qa, 8'd2)
  `CHECK("after reset, bsel=1: qb is R1 = 7", qb, 8'd7)
  wen = 1; asel = 2'd3; bsel = 2'd2; din = 8'd8;
  @(posedge clk); #1
  wen = 0; #1
  `CHECK("wen=1 asel=3 bsel=2 din=8, after the edge: R3 on qa", qa, 8'd8)
  `CHECK("wen=1 asel=3 bsel=2 din=8, after the edge: R2 on qb unchanged", qb, 8'd3)
  wen = 1; asel = 2'd0; bsel = 2'd3; din = 8'h40;
  #2 `CHECK("wen=1 asel=0 din=40, before the edge: R0 still 2", qa, 8'd2)
  @(posedge clk); #1
  wen = 0; #1
  `CHECK("wen=1 asel=0 din=40, after the edge: R0 on qa", qa, 8'h40)
  `CHECK("wen=1 asel=0 din=40, after the edge: R3 on qb still 8", qb, 8'd8)
  din = 8'hEE; asel = 2'd1; bsel = 2'd1;
  @(posedge clk); #1
  `CHECK("wen=0 asel=1 din=EE: R1 still 7 on qa", qa, 8'd7)
  `CHECK("wen=0 asel=1 din=EE: R1 still 7 on qb", qb, 8'd7)
  bsel = 2'd0; #1
  `CHECK("bsel=0: qb is R0 = 40 (R0 is an ordinary register on port B too)", qb, 8'h40)
  $finish;
end
~~~
~~~solution
module regfile4(input logic clk, reset, wen, input logic [1:0] asel, bsel,
                input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] R [3:0];
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd2; R[1] <= 8'd7; R[2] <= 8'd3; R[3] <= 8'd5;
    end
    else if (wen) R[asel] <= din;
  assign qa = R[asel];
  assign qb = R[bsel];
endmodule
~~~
```

```quiz
Why can SimpleCPU not have an instruction `ADD R1, R2, R3` (R1 = R2 + R3)?

- [x] There is no third register number: writes go to port A's register.
- [ ] The ALU has only two inputs, and that instruction needs three. :: `R1 = R2 + R3` also feeds only two numbers into the ALU. The third register is where the answer goes, not an ALU input.
- [ ] Four registers are too few: R1, R2 and R3 would use three of them. :: Three of four registers is allowed. Nothing in the hardware forbids it, except where the write goes.
- [ ] Reading two registers and writing a third would take two clock cycles. :: [Register files](#/m4-mem-3) did exactly that in one cycle, with a separate `wsel`. SimpleCPU simply has no such wires.

> SimpleCPU's register file has two register numbers, `asel` and `bsel`, and the write goes to `asel`. So the destination is always the first source. RISC-V, from [RISC-V registers and your first instructions](#/m5-rv-1) on, has a third field for the destination and can write `add x1, x2, x3`.
```

## Step 3: The instruction word: wA, rA, rB, aluOp

The CPU does not "understand" the word ADD. It has wires: two for `selA`, two for `selB`, one for `WE`, two for aluOp. On the board, each wire comes from a switch. Setting the switches *is* giving an instruction. Lab 7 lays the ten switches `SW[9:0]` out like this:

```text
bit:     9     8  7    6  5    4  3     2      1  0
field:   wA     rA      rB     aluOp    imm     selR
wire:    WE    selA    selB    ALU op   (next lesson)
```

- **wA** (write A): 1 means "at the edge, write the result into register rA".
- **rA**, **rB**: the two register numbers. rA is the destination too.
- **aluOp**: which ALU operation, as in Step 1.

`imm` and `selR` come in the next lesson. Until then the result is always the ALU's, as if `selR` = `01`, and `imm` is unused.

Worked example from Lecture 12: `ADD r3, r2` means R3 = R3 + R2. So wA = 1, rA = 11 (3), rB = 10 (2), aluOp = 00. The full word is `1 11 10 00 x 01`, where `x` marks a bit that doesn't matter. With R2 = 3 and R3 = 5:

```text
instruction        wA rA rB aluOp imm selR    R0  R1  R2  R3
(before)                                       2   7   3   5
ADD r3, r2          1 11 10  00    x   01      2   7   3   8
MUL r0, r3          1 00 11  10    x   01     16   7   3   8
```

The second line, `MUL r0, r3`, is the instructor's next example: R0 = R0 × R3 = 2 × 8 = 16.

```code
title: Split the word into wires
lang: sv
hint: Press Check. The starter drives every field with 0.
hint: Each field is a part select of `instr`. wA is the top bit, 9. rA is the next two bits.
hint: `assign wA = instr[9]; assign rA = instr[8:7]; assign rB = instr[6:5]; assign aluOp = instr[4:3];`
Write `fields`: split the 10-bit instruction into the wires `wA`, `rA`, `rB` and `aluOp`, using the layout above.

~~~starter
module fields(input logic [9:0] instr,
              output logic wA, output logic [1:0] rA, rB, aluOp);
  assign wA = 1'b0;
  assign rA = 2'b00;
  assign rB = 2'b00;
  assign aluOp = 2'b00;
endmodule
~~~
~~~check
logic [9:0] instr;
logic wA;
logic [1:0] rA, rB, aluOp;
fields dut(.instr(instr), .wA(wA), .rA(rA), .rB(rB), .aluOp(aluOp));
initial begin
  instr = 10'b1_11_10_00_0_01; #1
  `CHECK("ADD r3, r2 = 1 11 10 00 0 01: wA", wA, 1'b1)
  `CHECK("ADD r3, r2 = 1 11 10 00 0 01: rA", rA, 2'd3)
  `CHECK("ADD r3, r2 = 1 11 10 00 0 01: rB", rB, 2'd2)
  `CHECK("ADD r3, r2 = 1 11 10 00 0 01: aluOp", aluOp, 2'b00)
  instr = 10'b1_00_11_10_1_01; #1
  `CHECK("MUL r0, r3 = 1 00 11 10 1 01: rA", rA, 2'd0)
  `CHECK("MUL r0, r3 = 1 00 11 10 1 01: rB", rB, 2'd3)
  `CHECK("MUL r0, r3 = 1 00 11 10 1 01: aluOp", aluOp, 2'b10)
  instr = 10'b0_10_01_11_0_01; #1
  `CHECK("0 10 01 11 0 01: wA", wA, 1'b0)
  `CHECK("0 10 01 11 0 01: rA", rA, 2'd2)
  `CHECK("0 10 01 11 0 01: rB", rB, 2'd1)
  `CHECK("0 10 01 11 0 01: aluOp", aluOp, 2'b11)
  $finish;
end
~~~
~~~solution
module fields(input logic [9:0] instr,
              output logic wA, output logic [1:0] rA, rB, aluOp);
  assign wA = instr[9];
  assign rA = instr[8:7];
  assign rB = instr[6:5];
  assign aluOp = instr[4:3];
endmodule
~~~
```

```quiz
Write the first seven bits (wA, rA, rB, aluOp) of `SUB r1, r0`, which means R1 = R1 − R0. Type 7 bits, no spaces needed.

= 1010001
= 1 01 00 01
hint: wA is 1, because R1 gets the result. rA is the destination R1.
hint: rA = 01, rB = 00, and subtract is aluOp 01.

> wA = 1 (write the result), rA = 01 (R1, the destination and first operand), rB = 00 (R0), aluOp = 01 (subtract). So `1 01 00 01`. The last three bits would be `x 01`: imm doesn't matter, and selR picks the ALU.
```

## Step 4: Put it together: the datapath

Now join the parts. The instruction's fields steer the register file and the ALU, and the ALU's result goes back into the register file. Each clock edge runs one instruction.

```text
 instr[8:7] (rA) ---> asel  regfile4  qa ---> dataA ---> a  alu8
 instr[6:5] (rB) ---> bsel            qb ---> dataB ---> b
 instr[9]   (wA) ---> wen                                op <--- instr[4:3]
                      din  <---------------- result <--- y
```

The register file is the one from Step 2 (with its test-value reset), and the ALU is the one from Step 1. Both are given. Your job is the wiring.

The check reads a register the way Lab 7's board does: it sets wA = 0 and puts the register's number in rA, then looks at `dataA`. No clock edge is needed, because a read is just wires.

```code
title: The datapath
lang: sv
hint: Press Check. The starter's outputs are all 0, so every register read fails.
hint: Instantiate `regfile4` and `alu8`. The ALU's inputs are the register file's two read ports; the ALU's output goes back to `din`.
hint: `regfile4 rf(.clk(clk), .reset(reset), .wen(instr[9]), .asel(instr[8:7]), .bsel(instr[6:5]), .din(result), .qa(dataA), .qb(dataB));` and `alu8 u(.a(dataA), .b(dataB), .op(instr[4:3]), .y(result));`
Finish `datapath`: wire `regfile4` and `alu8` together so the 10-bit `instr` runs one instruction per rising edge. Show the two reads on `dataA` and `dataB` and the ALU's output on `result`.

~~~starter
module regfile4(input logic clk, reset, wen, input logic [1:0] asel, bsel,
                input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] R [3:0];
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd2; R[1] <= 8'd7; R[2] <= 8'd3; R[3] <= 8'd5;
    end
    else if (wen) R[asel] <= din;
  assign qa = R[asel];
  assign qb = R[bsel];
endmodule

module alu8(input logic [7:0] a, b, input logic [1:0] op,
            output logic [7:0] y);
  always_comb
    case (op)
      2'b00:   y = a + b;
      2'b01:   y = a - b;
      2'b10:   y = a * b;
      default: y = a & b;
    endcase
endmodule

module datapath(input logic clk, reset, input logic [9:0] instr,
                output logic [7:0] dataA, dataB, result);
  assign dataA = 8'd0;
  assign dataB = 8'd0;
  assign result = 8'd0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [9:0] instr;
logic [7:0] dataA, dataB, result;
datapath dut(.clk(clk), .reset(reset), .instr(instr),
             .dataA(dataA), .dataB(dataB), .result(result));
initial begin
  reset = 1; instr = 10'b0_00_00_00_0_01;
  @(posedge clk); #1 reset = 0;
  instr = 10'b1_11_10_00_0_01; #1
  `CHECK("ADD r3, r2 before the edge: result shows 5 + 3", result, 8'd8)
  `CHECK("ADD r3, r2 before the edge: R3 still 5 on dataA", dataA, 8'd5)
  @(posedge clk); #1
  `CHECK("ADD r3, r2 after the edge: R3 on dataA", dataA, 8'd8)
  `CHECK("ADD r3, r2 after the edge: R2 on dataB unchanged", dataB, 8'd3)
  instr = 10'b1_00_11_10_0_01;
  @(posedge clk); #1
  instr = 10'b0_00_00_00_0_01; #1
  `CHECK("after MUL r0, r3: R0 = 2 * 8", dataA, 8'd16)
  instr = 10'b1_01_00_01_0_01;
  @(posedge clk); #1
  instr = 10'b0_01_00_00_0_01; #1
  `CHECK("after SUB r1, r0: R1 = 7 - 16 = F7", dataA, 8'hF7)
  instr = 10'b0_10_01_00_0_01; #1
  `CHECK("ADD r2, r1 with wA=0, before the edge: result shows 3 + F7", result, 8'hFA)
  @(posedge clk); #1
  `CHECK("ADD r2, r1 with wA=0, after the edge: R2 still 3", dataA, 8'd3)
  instr = 10'b1_11_11_00_0_01;
  @(posedge clk); #1
  instr = 10'b0_11_00_00_0_01; #1
  `CHECK("after ADD r3, r3: R3 = 8 + 8", dataA, 8'd16)
  $finish;
end
~~~
~~~solution
module regfile4(input logic clk, reset, wen, input logic [1:0] asel, bsel,
                input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] R [3:0];
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd2; R[1] <= 8'd7; R[2] <= 8'd3; R[3] <= 8'd5;
    end
    else if (wen) R[asel] <= din;
  assign qa = R[asel];
  assign qb = R[bsel];
endmodule

module alu8(input logic [7:0] a, b, input logic [1:0] op,
            output logic [7:0] y);
  always_comb
    case (op)
      2'b00:   y = a + b;
      2'b01:   y = a - b;
      2'b10:   y = a * b;
      default: y = a & b;
    endcase
endmodule

module datapath(input logic clk, reset, input logic [9:0] instr,
                output logic [7:0] dataA, dataB, result);
  regfile4 rf(.clk(clk), .reset(reset), .wen(instr[9]), .asel(instr[8:7]),
              .bsel(instr[6:5]), .din(result), .qa(dataA), .qb(dataB));
  alu8 u(.a(dataA), .b(dataB), .op(instr[4:3]), .y(result));
endmodule
~~~
```

```quiz
In this lesson's datapath, the switches hold `0 10 01 00 x 01` (an ADD of R2 and R1, but with wA = 0) and the clock ticks. R2 = 3 and R1 = 0xF7. What happens?

- [ ] Nothing at all: with wA = 0 the ALU is switched off. :: The ALU is gates and has no off switch. It computes 3 + F7 = FA the whole time, and the result simply isn't stored.
- [ ] R2 becomes 0xFA, because aluOp still says add. :: aluOp picks *what* the ALU computes. wA decides *whether* the result is stored, and here it says no.
- [x] The ALU shows 0xFA, but nothing stores it; R2 stays 3.
- [ ] R1 becomes 0xFA, because the write goes to rB when wA = 0. :: There is no write at all with wA = 0. The write port only ever goes to rA, and only when wA = 1.

> An instruction is only switch settings. aluOp = 00 makes the ALU add, and 0xFA really appears on `result`. But wA = 0 holds the register file's write enable low, so at the edge no flip-flop copies it. In [LOAD, STORE and the output register](#/m5-cpu-3), wA = 0 gets a second job: it sends the write to memory instead.
```

## Recap

- SimpleCPU is the register-file-and-ALU loop: two registers are read onto `dataA` and `dataB`, the ALU combines them, and at the rising edge the result is written back.
- Its register file has four 8-bit registers and no separate write address: the write goes to the register on port A, so rA is both a source and the destination (`ADD r3, r2` means R3 = R3 + R2).
- aluOp is Lab 7's own numbering: `00` +, `01` −, `10` ×, `11` &.
- An instruction is just the switch settings `wA rA rB aluOp imm selR`: wires that steer the datapath for one clock cycle. `ADD r3, r2` is `1 11 10 00 x 01`.
- wA = 1 lets the edge store the result in rA. With wA = 0 the ALU still computes, but nothing is written to a register.
