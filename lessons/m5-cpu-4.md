# Programming SimpleCPU: you are the instruction memory

```video
zltgXvg6r3k | Instructions & Programs: Crash Course Computer Science #8 · CrashCourse · 11 min
```

By the end of this lesson you can plan a short SimpleCPU program on paper (one row of switch settings and one row of register values per clock cycle), write it as a list of 10-bit words in a ROM, and run it on the CPU you built.

## Step 1: A program is a list of switch settings

SimpleCPU has no memory for instructions. On the board in Lab 7, you set the ten switches, press the clock key once, set the next ten, press again. The lab handout puts it like this (step 6): "The switch settings you choose for each clock cycle are equivalent to one 'machine language' instruction given to the computer." A **program** is the list of those settings, in order. **Machine language** is that list as bits.

So *you* are the instruction memory: you hold the list and feed one word per clock. The instructor in Lecture 12 (Oct 20): "you're going to use a piece of paper and you're going to write out a list of instructions ... and you're going to be the machine."

Plan on paper first, one row per clock, with the register values *after* that row's edge. Lab 7's worksheet has the columns `wA | rA | rB | aluOp | Imm | selR`. Worked example, starting from reset (all registers 0), making R1 = 2 and R2 = 4:

| # | instruction | wA | rA | rB | aluOp | imm | selR | R0 | R1 | R2 | R3 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | MOV R1, +1 | 1 | 01 | 00 | 00 | 0 | 11 | 0 | 1 | 0 | 0 |
| 1 | ADD R1, R1 | 1 | 01 | 01 | 00 | 0 | 01 | 0 | 2 | 0 | 0 |
| 2 | MOV R2, R1 | 1 | 10 | 01 | 00 | 0 | 10 | 0 | 2 | 2 | 0 |
| 3 | ADD R2, R2 | 1 | 10 | 10 | 00 | 0 | 01 | 0 | 2 | 4 | 0 |

Don't-care bits are written as 0 here, which is what you would actually set the switches to.

```quiz
In the table above, rows 2 and 3 are swapped by mistake: `ADD R2, R2` runs before `MOV R2, R1`. What does R2 hold at the end?

- [ ] 4, because the same two instructions ran. :: Order matters. Each instruction works on the registers as the *previous* edge left them.
- [x] 2: ADD R2, R2 doubles 0, then MOV copies 2.
- [ ] 0, because ADD R2, R2 clears it and MOV can't undo that. :: MOV R2, R1 overwrites R2 completely with R1's value, 2. The earlier 0 doesn't matter.
- [ ] 8, because ADD doubles the 4 that MOV will put there. :: An instruction can only see values already stored. When ADD runs, R2 is still 0.

> Every edge stores one result, and the next instruction reads the registers as they are now. With the rows swapped, `ADD R2, R2` runs on R2 = 0 and gives 0, then `MOV R2, R1` copies R1 = 2. R2 ends at 2.
```

```quiz
Write the 10 bits for row 3, `ADD R2, R2`. Type 0 for every don't-care bit.

= 1101000001
= 1 10 10 00 0 01
hint: rA and rB are both R2.
hint: wA = 1, rA = 10, rB = 10, aluOp = 00 (add), imm = 0, selR = 01 (ALU).

> wA = 1, rA = 10 (R2), rB = 10 (R2 again: both ports may read the same register), aluOp = 00 (add), imm = 0 (don't care), selR = 01 (the ALU). So `1 10 10 00 0 01`.
```

## Step 2: The list goes in a ROM

On this page, the list goes into a **ROM** ([RAM and ROM in SystemVerilog](#/m4-mem-2)): word number `step` holds the instruction for that clock cycle. A ROM can also be written as a `case` on the address ([case statements and inferred latches](#/m2-proc-2)), one line per word, with a `default` for every unused address:

```systemverilog
always_comb
  case (step)
    4'd0:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
    4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1
    default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
  endcase
```

The `default` is the do-nothing instruction from [LOAD, STORE and the output register](#/m5-cpu-3), `MOV R0, R0`. A default with wA = 0 would be a STORE, and would scribble on memory.

The check plays your part on the board: it resets the CPU, then sets `step` = 0, 1, 2, ... and gives one clock edge for each. The CPU is the one from the last lesson, squeezed into one module and given in the editor: `R` is `regfile4`'s array, the two `case` blocks are `alu8` and `resultmux`, and the `always_ff` does both `regfile4`'s write (wA = 1) and `datamem`'s write (wA = 0).

```code
title: R2 = 3 and R3 = 6
lang: sv
hint: Press Check. The starter only does `MOV R2, +1`.
hint: Keep a +1 in another register, say R0, and add it to R2 twice. Then copy R2 into R3 and double it.
hint: `MOV R2,+1` `1_10_00_00_0_11`; `MOV R0,+1` `1_00_00_00_0_11`; `ADD R2,R0` `1_10_00_00_0_01` (twice); `MOV R3,R2` `1_11_10_00_0_10`; `ADD R3,R3` `1_11_11_00_0_01`.
Fill `program_rom` so that, starting from all-zero registers, the program ends with R2 = 3 and R3 = 6. The check runs steps 0 to 7 (8 words at most).

~~~starter
// SimpleCPU from the last lesson, squeezed into one module. Don't change it.
module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] R [3:0];          // R0-R3
  logic [7:0] mem [127:0];      // data memory
  logic [7:0] dataB, aluY, result;
  assign dataA = R[instr[8:7]];
  assign dataB = R[instr[6:5]];
  always_comb
    case (instr[4:3])           // aluOp
      2'b00:   aluY = dataA + dataB;
      2'b01:   aluY = dataA - dataB;
      2'b10:   aluY = dataA * dataB;
      default: aluY = dataA & dataB;
    endcase
  always_comb
    case (instr[1:0])           // selR
      2'b00:   result = mem[dataB[6:0]];
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = instr[2] ? 8'hFF : 8'h01;
    endcase
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0; outReg <= 8'd0;
    end
    else if (instr[9])  R[instr[8:7]] <= result;   // wA = 1: write rA
    else if (dataB[7])  outReg <= dataA;           // STORE to 128 and up
    else                mem[dataB[6:0]] <= dataA;  // STORE below 128
endmodule

module program_rom(input logic [3:0] step, output logic [9:0] instr);
  always_comb
    case (step)
      4'd0:    instr = 10'b1_10_00_00_0_11;   // MOV R2, +1
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] step;
logic [9:0] instr;
logic [7:0] dataA, outReg;
program_rom rom(.step(step), .instr(instr));
simplecpu cpu(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
initial begin
  reset = 1; step = 4'd0;
  @(posedge clk); #1 reset = 0;
  for (int i = 0; i < 8; i++) begin
    step = i; @(posedge clk); #1;
  end
  `CHECK("after steps 0-7: R2", cpu.R[2], 8'd3)
  `CHECK("after steps 0-7: R3", cpu.R[3], 8'd6)
  $finish;
end
~~~
~~~solution
// SimpleCPU from the last lesson, squeezed into one module. Don't change it.
module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] R [3:0];          // R0-R3
  logic [7:0] mem [127:0];      // data memory
  logic [7:0] dataB, aluY, result;
  assign dataA = R[instr[8:7]];
  assign dataB = R[instr[6:5]];
  always_comb
    case (instr[4:3])           // aluOp
      2'b00:   aluY = dataA + dataB;
      2'b01:   aluY = dataA - dataB;
      2'b10:   aluY = dataA * dataB;
      default: aluY = dataA & dataB;
    endcase
  always_comb
    case (instr[1:0])           // selR
      2'b00:   result = mem[dataB[6:0]];
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = instr[2] ? 8'hFF : 8'h01;
    endcase
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0; outReg <= 8'd0;
    end
    else if (instr[9])  R[instr[8:7]] <= result;   // wA = 1: write rA
    else if (dataB[7])  outReg <= dataA;           // STORE to 128 and up
    else                mem[dataB[6:0]] <= dataA;  // STORE below 128
endmodule

module program_rom(input logic [3:0] step, output logic [9:0] instr);
  always_comb
    case (step)
      4'd0:    instr = 10'b1_10_00_00_0_11;   // MOV R2, +1
      4'd1:    instr = 10'b1_00_00_00_0_11;   // MOV R0, +1
      4'd2:    instr = 10'b1_10_00_00_0_01;   // ADD R2, R0   R2 = 2
      4'd3:    instr = 10'b1_10_00_00_0_01;   // ADD R2, R0   R2 = 3
      4'd4:    instr = 10'b1_11_10_00_0_10;   // MOV R3, R2
      4'd5:    instr = 10'b1_11_11_00_0_01;   // ADD R3, R3   R3 = 6
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
```

The check reads registers with `cpu.R[2]`: a dot goes inside an instance to a signal declared there.

## Step 3: Showing a result: MUL and STORE

To show a result, end with the output pattern from Lecture 12: `MOV Rx, -1` to make the address 0xFF, then `STORE`. Plan the registers so the one holding the address doesn't get overwritten.

Worked example: show 2 × 2 = 4 using MUL. R0 holds the value, R3 the address:

| # | instruction | R0 | R3 | display |  |
|---|---|---|---|---|---|
| 0 | MOV R0, +1 | 1 | 0 | 00 |  |
| 1 | ADD R0, R0 | 2 | 0 | 00 |  |
| 2 | MUL R0, R0 | 4 | 0 | 00 | 4 = 2 x 2 |
| 3 | MOV R3, -1 | 4 | FF | 00 | the address |
| 4 | STORE R0, [R3] | 4 | FF | 04 | FF has bit 7 set: the display |

```quiz
Write the 10 bits of `MUL R1, R2` (R1 = R1 × R2). Type 0 for every don't-care bit.

= 1011010001
= 1 01 10 10 0 01
hint: Multiply is aluOp 10, and the result comes from the ALU.
hint: wA = 1, rA = 01, rB = 10, aluOp = 10, imm = 0, selR = 01.

> wA = 1 (write R1), rA = 01 (R1, also the first operand), rB = 10 (R2), aluOp = 10 (multiply), imm = 0 (don't care), selR = 01 (ALU). So `1 01 10 10 0 01`.
```

```code
title: Show 3 × 7
lang: sv
hint: Press Check. The starter stops before any STORE, so the display stays 00.
hint: Keep a +1 in R0. Build 3 in R1 (double, then add the +1), copy it to R2 and make 7 (double, add the +1). MUL them, then `MOV R3, -1` and `STORE` the product to `[R3]`.
hint: `MOV R0,+1`; `MOV R1,+1`; `ADD R1,R1`; `ADD R1,R0` (3); `MOV R2,R1`; `ADD R2,R2`; `ADD R2,R0` (7); `MUL R1,R2` `1_01_10_10_0_01`; `MOV R3,-1` `1_11_00_00_1_11`; `STORE R1,[R3]` `0_01_11_00_0_00`.
Fill `program_rom` so the display (`outReg`) ends showing 3 × 7 = 21 (0x15), using MUL. Registers start at 0. The check runs steps 0 to 9 (10 words at most).

~~~starter
// SimpleCPU from the last lesson, squeezed into one module. Don't change it.
module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] R [3:0];          // R0-R3
  logic [7:0] mem [127:0];      // data memory
  logic [7:0] dataB, aluY, result;
  assign dataA = R[instr[8:7]];
  assign dataB = R[instr[6:5]];
  always_comb
    case (instr[4:3])           // aluOp
      2'b00:   aluY = dataA + dataB;
      2'b01:   aluY = dataA - dataB;
      2'b10:   aluY = dataA * dataB;
      default: aluY = dataA & dataB;
    endcase
  always_comb
    case (instr[1:0])           // selR
      2'b00:   result = mem[dataB[6:0]];
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = instr[2] ? 8'hFF : 8'h01;
    endcase
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0; outReg <= 8'd0;
    end
    else if (instr[9])  R[instr[8:7]] <= result;   // wA = 1: write rA
    else if (dataB[7])  outReg <= dataA;           // STORE to 128 and up
    else                mem[dataB[6:0]] <= dataA;  // STORE below 128
endmodule

module program_rom(input logic [3:0] step, output logic [9:0] instr);
  always_comb
    case (step)
      4'd0:    instr = 10'b1_00_00_00_0_11;   // MOV R0, +1
      4'd1:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] step;
logic [9:0] instr;
logic [7:0] dataA, outReg;
program_rom rom(.step(step), .instr(instr));
simplecpu cpu(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
initial begin
  reset = 1; step = 4'd0;
  @(posedge clk); #1 reset = 0;
  for (int i = 0; i < 10; i++) begin
    step = i; @(posedge clk); #1;
  end
  `CHECK("after steps 0-9: display shows 3 x 7 = 21", outReg, 8'd21)
  $finish;
end
~~~
~~~solution
// SimpleCPU from the last lesson, squeezed into one module. Don't change it.
module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] R [3:0];          // R0-R3
  logic [7:0] mem [127:0];      // data memory
  logic [7:0] dataB, aluY, result;
  assign dataA = R[instr[8:7]];
  assign dataB = R[instr[6:5]];
  always_comb
    case (instr[4:3])           // aluOp
      2'b00:   aluY = dataA + dataB;
      2'b01:   aluY = dataA - dataB;
      2'b10:   aluY = dataA * dataB;
      default: aluY = dataA & dataB;
    endcase
  always_comb
    case (instr[1:0])           // selR
      2'b00:   result = mem[dataB[6:0]];
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = instr[2] ? 8'hFF : 8'h01;
    endcase
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0; outReg <= 8'd0;
    end
    else if (instr[9])  R[instr[8:7]] <= result;   // wA = 1: write rA
    else if (dataB[7])  outReg <= dataA;           // STORE to 128 and up
    else                mem[dataB[6:0]] <= dataA;  // STORE below 128
endmodule

module program_rom(input logic [3:0] step, output logic [9:0] instr);
  always_comb
    case (step)
      4'd0:    instr = 10'b1_00_00_00_0_11;   // MOV R0, +1    R0 = 1
      4'd1:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd2:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    R1 = 2
      4'd3:    instr = 10'b1_01_00_00_0_01;   // ADD R1, R0    R1 = 3
      4'd4:    instr = 10'b1_10_01_00_0_10;   // MOV R2, R1    R2 = 3
      4'd5:    instr = 10'b1_10_10_00_0_01;   // ADD R2, R2    R2 = 6
      4'd6:    instr = 10'b1_10_00_00_0_01;   // ADD R2, R0    R2 = 7
      4'd7:    instr = 10'b1_01_10_10_0_01;   // MUL R1, R2    R1 = 21
      4'd8:    instr = 10'b1_11_00_00_1_11;   // MOV R3, -1    R3 = FF
      4'd9:    instr = 10'b0_01_11_00_0_00;   // STORE R1, [R3]
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
```

## Step 4: Why there are no loops yet

Every word is chosen by you, in advance, in order. SimpleCPU itself never decides anything. In Lecture 12 the instructor said: "It just runs one instruction after the other that you give it. It's not making any decisions. You are." On the board you *could* look at the flag LEDs and pick a different next word, but that decision happens in your head, not in the CPU.

So repeating something means writing it out again. To make the display count, every number costs an ADD and a STORE:

```text
MOV R2, -1        address FF
MOV R0, +1        the count
STORE R0, [R2]    display 1
MOV R1, +1        a +1 to add
ADD R0, R1        then STORE R0, [R2]: display 2
ADD R0, R1        then STORE R0, [R2]: display 3, and so on
```

```code
title: Count 1, 2, 3, 4 on the display
lang: sv
hint: Press Check. The starter shows 1 and stops.
hint: After the first STORE, repeat the pair `ADD R0, R1` and `STORE R0, [R2]` three times. R1 must hold +1 first.
hint: Words 3 to 9: `MOV R1,+1` `1_01_00_00_0_11`, then three times `ADD R0,R1` `1_00_01_00_0_01` and `STORE R0,[R2]` `0_00_10_00_0_00`.
Fill `program_rom` so the display shows 1, then 2, then 3, then 4, and nothing else, in at most 16 words. The check records every change of `outReg`.

~~~starter
// SimpleCPU from the last lesson, squeezed into one module. Don't change it.
module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] R [3:0];          // R0-R3
  logic [7:0] mem [127:0];      // data memory
  logic [7:0] dataB, aluY, result;
  assign dataA = R[instr[8:7]];
  assign dataB = R[instr[6:5]];
  always_comb
    case (instr[4:3])           // aluOp
      2'b00:   aluY = dataA + dataB;
      2'b01:   aluY = dataA - dataB;
      2'b10:   aluY = dataA * dataB;
      default: aluY = dataA & dataB;
    endcase
  always_comb
    case (instr[1:0])           // selR
      2'b00:   result = mem[dataB[6:0]];
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = instr[2] ? 8'hFF : 8'h01;
    endcase
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0; outReg <= 8'd0;
    end
    else if (instr[9])  R[instr[8:7]] <= result;   // wA = 1: write rA
    else if (dataB[7])  outReg <= dataA;           // STORE to 128 and up
    else                mem[dataB[6:0]] <= dataA;  // STORE below 128
endmodule

module program_rom(input logic [3:0] step, output logic [9:0] instr);
  always_comb
    case (step)
      4'd0:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd1:    instr = 10'b1_00_00_00_0_11;   // MOV R0, +1
      4'd2:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]   display 1
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
~~~check
logic [7:0] seen [0:3];
logic [7:0] last;
int n;
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] step;
logic [9:0] instr;
logic [7:0] dataA, outReg;
program_rom rom(.step(step), .instr(instr));
simplecpu cpu(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
initial begin
  reset = 1; step = 4'd0;
  @(posedge clk); #1 reset = 0;
  n = 0; last = outReg;
  for (int i = 0; i < 16; i++) begin
    step = i; @(posedge clk); #1;
    if (outReg !== last) begin
      if (n < 4) seen[n] = outReg;
      n = n + 1; last = outReg;
    end
  end
  `CHECK("how many times the display changed", n, 4)
  `CHECK("first value shown", seen[0], 8'd1)
  `CHECK("second value shown", seen[1], 8'd2)
  `CHECK("third value shown", seen[2], 8'd3)
  `CHECK("fourth value shown", seen[3], 8'd4)
  $finish;
end
~~~
~~~solution
// SimpleCPU from the last lesson, squeezed into one module. Don't change it.
module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] R [3:0];          // R0-R3
  logic [7:0] mem [127:0];      // data memory
  logic [7:0] dataB, aluY, result;
  assign dataA = R[instr[8:7]];
  assign dataB = R[instr[6:5]];
  always_comb
    case (instr[4:3])           // aluOp
      2'b00:   aluY = dataA + dataB;
      2'b01:   aluY = dataA - dataB;
      2'b10:   aluY = dataA * dataB;
      default: aluY = dataA & dataB;
    endcase
  always_comb
    case (instr[1:0])           // selR
      2'b00:   result = mem[dataB[6:0]];
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = instr[2] ? 8'hFF : 8'h01;
    endcase
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0; outReg <= 8'd0;
    end
    else if (instr[9])  R[instr[8:7]] <= result;   // wA = 1: write rA
    else if (dataB[7])  outReg <= dataA;           // STORE to 128 and up
    else                mem[dataB[6:0]] <= dataA;  // STORE below 128
endmodule

module program_rom(input logic [3:0] step, output logic [9:0] instr);
  always_comb
    case (step)
      4'd0:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd1:    instr = 10'b1_00_00_00_0_11;   // MOV R0, +1
      4'd2:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]   display 1
      4'd3:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd4:    instr = 10'b1_00_01_00_0_01;   // ADD R0, R1
      4'd5:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]   display 2
      4'd6:    instr = 10'b1_00_01_00_0_01;   // ADD R0, R1
      4'd7:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]   display 3
      4'd8:    instr = 10'b1_00_01_00_0_01;   // ADD R0, R1
      4'd9:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]   display 4
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
```

```quiz
You want SimpleCPU, as built so far, to count from 1 to 100 on the display. Roughly how many words does the program need?

- [x] About 200: an ADD and a STORE for each number.
- [ ] About 4: the ADD and the STORE, plus a word that goes back to the ADD. :: No SimpleCPU instruction can change which word comes next. That needs a program counter that can load a new value: next lesson.
- [ ] About 100: one word that adds and stores in the same cycle. :: An ADD needs wA = 1 to write a register; a STORE needs wA = 0. One word can't do both.
- [ ] It can't be done, since numbers above 8 can't be built from ±1. :: Adding +1 again and again reaches any 8-bit value. It just takes many words.

> Nothing in SimpleCPU can send it back to an earlier word: the next word is whatever you (or the check) feed it. So every repetition is written out: 100 numbers × (ADD + STORE), about 200 words. A loop needs the hardware to choose its own next word, which [The program counter](#/m5-cpu-5) adds.
```

## Step 5: Put it together: 16 in six words

Plan on paper first: which register holds the value, which holds the address, and in what order. Every word counts.

```code
title: Show 16 in six words
lang: sv
hint: Press Check. The starter is correct but takes seven words, so its STORE (word 6) never runs.
hint: Doubling from 1 reaches 16 in four ADDs. A MUL can square a register: 4 × 4 = 16.
hint: `MOV R1,+1`; `ADD R1,R1` (2); `ADD R1,R1` (4); `MUL R1,R1` `1_01_01_10_0_01` (16); `MOV R2,-1`; `STORE R1,[R2]`.
Fill `program_rom` so the display shows 16 (0x10). The check runs only steps 0 to 5, so the program must fit in six words. Registers start at 0. (A computer search over every possible program confirms six is the minimum.)

~~~starter
// SimpleCPU from the last lesson, squeezed into one module. Don't change it.
module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] R [3:0];          // R0-R3
  logic [7:0] mem [127:0];      // data memory
  logic [7:0] dataB, aluY, result;
  assign dataA = R[instr[8:7]];
  assign dataB = R[instr[6:5]];
  always_comb
    case (instr[4:3])           // aluOp
      2'b00:   aluY = dataA + dataB;
      2'b01:   aluY = dataA - dataB;
      2'b10:   aluY = dataA * dataB;
      default: aluY = dataA & dataB;
    endcase
  always_comb
    case (instr[1:0])           // selR
      2'b00:   result = mem[dataB[6:0]];
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = instr[2] ? 8'hFF : 8'h01;
    endcase
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0; outReg <= 8'd0;
    end
    else if (instr[9])  R[instr[8:7]] <= result;   // wA = 1: write rA
    else if (dataB[7])  outReg <= dataA;           // STORE to 128 and up
    else                mem[dataB[6:0]] <= dataA;  // STORE below 128
endmodule

module program_rom(input logic [3:0] step, output logic [9:0] instr);
  always_comb
    case (step)
      4'd0:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    2
      4'd2:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    4
      4'd3:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    8
      4'd4:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    16
      4'd5:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd6:    instr = 10'b0_01_10_00_0_00;   // STORE R1, [R2]
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] step;
logic [9:0] instr;
logic [7:0] dataA, outReg;
program_rom rom(.step(step), .instr(instr));
simplecpu cpu(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
initial begin
  reset = 1; step = 4'd0;
  @(posedge clk); #1 reset = 0;
  for (int i = 0; i < 6; i++) begin
    step = i; @(posedge clk); #1;
  end
  `CHECK("after steps 0-5 only: display", outReg, 8'h10)
  $finish;
end
~~~
~~~solution
// SimpleCPU from the last lesson, squeezed into one module. Don't change it.
module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] R [3:0];          // R0-R3
  logic [7:0] mem [127:0];      // data memory
  logic [7:0] dataB, aluY, result;
  assign dataA = R[instr[8:7]];
  assign dataB = R[instr[6:5]];
  always_comb
    case (instr[4:3])           // aluOp
      2'b00:   aluY = dataA + dataB;
      2'b01:   aluY = dataA - dataB;
      2'b10:   aluY = dataA * dataB;
      default: aluY = dataA & dataB;
    endcase
  always_comb
    case (instr[1:0])           // selR
      2'b00:   result = mem[dataB[6:0]];
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = instr[2] ? 8'hFF : 8'h01;
    endcase
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0; outReg <= 8'd0;
    end
    else if (instr[9])  R[instr[8:7]] <= result;   // wA = 1: write rA
    else if (dataB[7])  outReg <= dataA;           // STORE to 128 and up
    else                mem[dataB[6:0]] <= dataA;  // STORE below 128
endmodule

module program_rom(input logic [3:0] step, output logic [9:0] instr);
  always_comb
    case (step)
      4'd0:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    2
      4'd2:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    4
      4'd3:    instr = 10'b1_01_01_10_0_01;   // MUL R1, R1    16
      4'd4:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd5:    instr = 10'b0_01_10_00_0_00;   // STORE R1, [R2]
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
```

## Recap

- A SimpleCPU program is a list of 10-bit words, one per clock cycle. Without an instruction memory, you are the one who holds the list and feeds it in.
- Plan on paper: one row per word, with the switch fields and the registers *after* that edge. Each word sees the registers as the previous edge left them, so order matters.
- A ROM written as `case (step)` holds the list; its `default` should be a real do-nothing word like `MOV R0, R0`, never a word with wA = 0.
- To show a result: put 0xFF in a register with `MOV Rx, -1`, then `STORE` the value to `[Rx]`.
- SimpleCPU makes no decisions, so it has no loops: repeating something means writing the words out again.
