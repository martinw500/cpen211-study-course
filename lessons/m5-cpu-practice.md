# Course practice: SimpleCPU

Questions from the course's own material (Lecture 12 and Lab 7), plus new ones, on everything in this unit: instruction words, MOV and constants, LOAD and STORE, programs as lists of words, and the program counter. Plan each program on paper first, with one row of registers per word. The code blocks use the one-module `simplecpu` from [Programming SimpleCPU](#/m5-cpu-4); its registers start at 0.

## From the course material

### Lecture 12: the display program

```quiz
From Lecture 12 (Oct 20), the slide "Example: program to drive HEX1 and HEX0":

~~~text
MOV R1, +1           // R1 = 1
ADD R1, R1           // R1 = R1 + R1 = 2
MOV R2, -1           // R2 = 255
STORE R1, [R2]       // Mem[255] = 2 = 0x02
~~~

Write the four 10-bit instruction words, in order, with 0 for every don't-care bit. Spaces don't matter.

= 1010000011 1010100001 1100000111 0011000000
hint: Field order: wA, rA, rB, aluOp, imm, selR. selR is 11 for a constant, 01 for the ALU.
hint: The STORE has wA = 0, rA = 01 (the data), rB = 10 (the address), and everything after that is don't-care.

> `MOV R1, +1` = `1 01 00 00 0 11` (constant +1). `ADD R1, R1` = `1 01 01 00 0 01` (ALU add). `MOV R2, -1` = `1 10 00 00 1 11` (imm = 1 for −1). `STORE R1, [R2]` = `0 01 10 00 0 00`: wA = 0 makes it a store, and since 255 has bit 7 set, the 2 goes to the display instead of memory.
```

### Lecture 12: Pascal's triangle

From Lecture 12 (Oct 20), slide "SimpleCPU Programming", the tricky exercise: "Write program to compute the sum of Pascal's triangle for N rows and output the result on the HEX display. For example, the first 6 rows are: (1) + (1 + 1) + (1 + 2 + 1) + (1 + 3 + 3 + 1) + (1 + 4 + 6 + 4 + 1 ) + (1 + 5 + 10 + 10 + 5 + 1)"

Here, do it for N = 4 rows. Adding up each row first helps: the rows sum to 1, 2, 4, 8, ...

```code
title: From Lecture 12: Pascal's triangle, 4 rows
lang: sv
hint: Press Check. The starter only makes the first row's 1.
hint: Rows sum to 1, 2, 4 and 8. Keep a running total in R0 and a doubling row sum in R1: double R1, add it to R0, three times.
hint: `MOV R0,+1`; `MOV R1,+1`; then three times `ADD R1,R1` `1_01_01_00_0_01` and `ADD R0,R1` `1_00_01_00_0_01`; then `MOV R2,-1` and `STORE R0,[R2]` `0_00_10_00_0_00`.
Fill `program_rom` so the display shows the sum of the first 4 rows of Pascal's triangle (1 + 2 + 4 + 8 = 15). The check runs all 16 steps.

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
      4'd0:    instr = 10'b1_00_00_00_0_11;   // MOV R0, +1    row 1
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
  for (int i = 0; i < 16; i++) begin
    step = i; @(posedge clk); #1;
  end
  `CHECK("display: sum of 4 rows of Pascal's triangle", outReg, 8'd15)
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
      4'd0:    instr = 10'b1_00_00_00_0_11;   // MOV R0, +1    total = 1
      4'd1:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd2:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    row 2 = 2
      4'd3:    instr = 10'b1_00_01_00_0_01;   // ADD R0, R1    total = 3
      4'd4:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    row 3 = 4
      4'd5:    instr = 10'b1_00_01_00_0_01;   // ADD R0, R1    total = 7
      4'd6:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1    row 4 = 8
      4'd7:    instr = 10'b1_00_01_00_0_01;   // ADD R0, R1    total = 15
      4'd8:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd9:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
```

Row k of Pascal's triangle sums to 2^(k−1), so N rows sum to 2^N − 1. A shorter program could compute 16 − 1 directly (a computer search finds 7 words is the minimum), but SimpleCPU has no loop, so for a bigger N the program grows with N either way.

### Lab 7: memory and reset

```quiz
From Lab 7 (step 10): "The memory should have 128 locations, so the address provided by rB will be a 7-bit value. It is not common for memory to be reset, it should not get re-initialized."

A program runs `STORE R1, [R3]` with R1 = 0x2A and R3 = 3. Then you press reset. What do R1 and Mem[3] hold right after the reset?

- [ ] R1 = 0x2A and Mem[3] = 0x2A: reset only restarts the program, it clears nothing. :: The registers do reset: Lab 7 says they should contain zeros after reset. Only the memory is left alone.
- [x] R1 = 0 and Mem[3] = 0x2A: reset clears the registers but not the memory.
- [ ] R1 = 0 and Mem[3] = 0: reset clears every flip-flop in the CPU, memory included. :: That is what the lab says *not* to do. The memory keeps what was stored in it.
- [ ] R1 = 0x2A and Mem[3] = 0: the STORE moved the value out of R1 into memory. :: A STORE copies. R1 kept 0x2A until the reset, and the reset is what cleared it.

> Reset clears the four registers (and here the output register), but memory is not re-initialized, so Mem[3] still holds 0x2A. At power-on, though, memory holds unknown values: a program must store into a word before it loads from it.
```

### Lab 7 warm-up, smaller

Based on Lab 7 warm-up step 13 ("Write a program for the SimpleCPU to initialize the registers ..."). This is a smaller version with different values: three registers instead of four, and the lab's own values are not used.

```code
title: Based on Lab 7: set three registers
lang: sv
hint: Press Check. The starter sets only R1.
hint: Build 2 in R1 by doubling. Keep a +1 in R0 to make 3, and double the 2 again for 4.
hint: `MOV R1,+1`; `ADD R1,R1` (2); `MOV R0,+1`; `MOV R2,R1` `1_10_01_00_0_10`; `ADD R2,R0` (3) `1_10_00_00_0_01`; `MOV R3,R1` `1_11_01_00_0_10`; `ADD R3,R3` (4) `1_11_11_00_0_01`.
Fill `program_rom` so that R1 = 2, R2 = 3 and R3 = 4 at the end, using only `MOV` (±1 or a register) and `ADD`: no SUB, MUL, AND, LOAD or STORE. R0 may hold anything. The check runs all 16 steps and also reads every word.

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
      4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1   R1 = 2
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
~~~check
int badwords;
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
  badwords = 0;
  for (int i = 0; i < 16; i++) begin
    step = i; #1;
    if (instr[9] == 1'b0 || instr[1:0] == 2'b00 || (instr[1:0] == 2'b01 && instr[4:3] != 2'b00))
      badwords = badwords + 1;
    @(posedge clk); #1;
  end
  `CHECK("words that are SUB, MUL, AND, LOAD or STORE", badwords, 0)
  `CHECK("R1", cpu.R[1], 8'd2)
  `CHECK("R2", cpu.R[2], 8'd3)
  `CHECK("R3", cpu.R[3], 8'd4)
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
      4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1   R1 = 2
      4'd2:    instr = 10'b1_00_00_00_0_11;   // MOV R0, +1
      4'd3:    instr = 10'b1_10_01_00_0_10;   // MOV R2, R1
      4'd4:    instr = 10'b1_10_00_00_0_01;   // ADD R2, R0   R2 = 3
      4'd5:    instr = 10'b1_11_01_00_0_10;   // MOV R3, R1
      4'd6:    instr = 10'b1_11_11_00_0_01;   // ADD R3, R3   R3 = 4
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
```

### Lab 7: the condition codes

```quiz
Lab 7's ALU shows six condition codes on the LEDs: C, B, V+, V−, N and Z. From Lab 7 (step 1): "The C and B conditions indicate a carry-out or borrow under addition or subtraction, respectively. Both of these flags are generated assuming the operands are unsigned."

The ALU subtracts 3 − 5 (unsigned 8-bit). What is Lab 7's B flag, and what would Module 4's C flag be for the same subtraction ([The flags N, Z, C and V](#/m4-alu-3))?

- [ ] B = 1 and C = 1: both flags mark the same event, a borrow. :: Module 4's C after a subtraction is the adder's carry out, which is 1 when there is *no* borrow. Here there is a borrow, so C = 0.
- [ ] B = 0 and C = 0: 3 − 5 = −2 fits in 8 bits, so nothing went wrong. :: As signed numbers it fits, so V is 0. But B and C treat the operands as unsigned, and 3 < 5 unsigned needs a borrow.
- [ ] B = 0 and C = 1: the subtraction made a carry out, so it can't have borrowed. :: Computing 3 + ~5 + 1 gives no carry out (C = 0), which is exactly the case that means "borrowed".
- [x] B = 1 and C = 0: after a subtraction, B is the opposite of C.

> 3 < 5 as unsigned numbers, so the subtraction borrows: B = 1. Module 4's ALU subtracts as 3 + ~5 + 1 and reports the adder's carry out, which is 0 when a borrow happened. So after a subtraction, Lab 7's B = ~C. The same bits, named for the event you care about.
```

## New questions

These are not official course questions.

### Decoding a word

```quiz
The switches hold `1 11 01 00 1 10`. What does this instruction do?

- [ ] `ADD R3, R1`, because aluOp = 00 means add. :: aluOp is ignored here: selR = 10 picks dataB, not the ALU. The ALU adds, but its answer never reaches R3.
- [ ] `MOV R3, -1`, because imm = 1 means −1. :: imm only matters when selR = 11. With selR = 10 the constant is ignored.
- [x] `MOV R3, R1`: selR = 10 copies dataB (R1) into rA (R3).
- [ ] `MOV R1, R3`, because the second register is where the value goes. :: rA (bits 8:7) is always the destination. rB is only read.

> wA = 1 (write), rA = 11 (R3), rB = 01 (R1), selR = 10 (dataB). So R3 = R1. The aluOp and imm bits are don't-care for a MOV, which is why junk there changes nothing.
```

### Find the bug

This program was meant to show 6, but the display shows 4:

```text
#  instruction       wA rA rB aluOp imm selR
0  MOV R1, +1         1 01 00  00    0   11
1  ADD R1, R1         1 01 01  00    0   01
2  MOV R0, R1         1 00 01  00    0   10
3  ADD R1, R1         1 01 01  00    0   01
4  ADD R1, R0         0 01 00  00    0   01
5  MOV R2, -1         1 10 00  00    1   11
6  STORE R1, [R2]     0 01 10  00    0   00
```

```quiz
Which word is wrong, and what does it really do?

- [x] Word 4: wA = 0 makes it `STORE R1, [R0]`, so Mem[2] = 4.
- [ ] Word 6: a STORE needs wA = 1 so that the display is written. :: wA = 1 would write a register. A STORE is wA = 0, so word 6 is right; that's why the display changes at all.
- [ ] Word 4: wA = 0 makes it do nothing, so R1 stays 4. :: R1 does stay 4, but wA = 0 never means "nothing". Word 4 is a STORE that writes memory.
- [ ] Word 2: a MOV must pick the ALU, selR = 01, to copy R1. :: selR = 10 passes dataB straight through, which is the copy. Word 2 is right.

> Word 4 should add R0 (2) to R1 (4), giving 6. With wA = 0 it becomes `STORE R1, [R0]`: R0 = 2 is a memory address below 128, so Mem[2] takes 4, and no register changes. Word 6 then shows R1 = 4.
```

```code
title: Fix the program
lang: sv
hint: Press Check. The program shows 4, as in the table.
hint: Only word 4 is wrong. It must write R1, so its wA bit must be 1.
hint: `4'd4: instr = 10'b1_01_00_00_0_01;   // ADD R1, R0`
Fix the program from the table so the display shows 6. Change as little as possible.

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
      4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1
      4'd2:    instr = 10'b1_00_01_00_0_10;   // MOV R0, R1
      4'd3:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1
      4'd4:    instr = 10'b0_01_00_00_0_01;   // ADD R1, R0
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
  for (int i = 0; i < 8; i++) begin
    step = i; @(posedge clk); #1;
  end
  `CHECK("display", outReg, 8'd6)
  `CHECK("R1", cpu.R[1], 8'd6)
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
      4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1
      4'd2:    instr = 10'b1_00_01_00_0_10;   // MOV R0, R1
      4'd3:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1
      4'd4:    instr = 10'b1_01_00_00_0_01;   // ADD R1, R0
      4'd5:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd6:    instr = 10'b0_01_10_00_0_00;   // STORE R1, [R2]
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule
~~~
```

### A jump to the wrong place

This computer (the PC with a load from [The program counter](#/m5-cpu-5)) should count down on the display: 254, 253, 252, ... forever. Instead it shows 254 and never changes.

```code
title: Count down forever
lang: sv
hint: Press Check. The display changes only once. Trace the loop: where does the jump send the PC, and what does that word do to R0?
hint: Jumping to word 0 runs `MOV R0, -1` again, which puts R0 back to 255 every time round. The loop should start at the SUB.
hint: In word 5, `target = 4'd3;`
Fix `program_rom` so the display counts down by 1 each time, forever, starting at 254 (0xFE). Change only the jump.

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

module pc4(input logic clk, reset, load, input logic [3:0] target,
           output logic [3:0] pc);
  always_ff @(posedge clk)
    if (reset)     pc <= 4'd0;
    else if (load) pc <= target;
    else           pc <= pc + 4'd1;
endmodule

module program_rom(input logic [3:0] addr, output logic jmp,
                   output logic [3:0] target, output logic [9:0] instr);
  always_comb begin
    jmp = 1'b0;
    target = 4'd0;
    case (addr)
      4'd0:    instr = 10'b1_00_00_00_1_11;   // MOV R0, -1    R0 = 255
      4'd1:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1    address FF
      4'd2:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd3:    instr = 10'b1_00_01_01_0_01;   // SUB R0, R1
      4'd4:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]
      4'd5:    begin                          // JMP
                 jmp = 1'b1; target = 4'd0;
                 instr = 10'b1_00_00_00_0_10; // MOV R0, R0 (does nothing)
               end
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
  end
endmodule

module computer(input logic clk, reset, output logic [7:0] outReg);
  logic [3:0] pc, target;
  logic jmp;
  logic [9:0] instr;
  logic [7:0] dataA;
  pc4 p(.clk(clk), .reset(reset), .load(jmp), .target(target), .pc(pc));
  program_rom rom(.addr(pc), .jmp(jmp), .target(target), .instr(instr));
  simplecpu cpu(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [7:0] outReg, last, first;
int changes, bad;
computer dut(.clk(clk), .reset(reset), .outReg(outReg));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  last = outReg; changes = 0; bad = 0; first = 8'h00;
  repeat (30) begin
    @(posedge clk); #1;
    if (outReg !== last) begin
      if (changes == 0) first = outReg;
      else if (outReg !== last - 8'd1) bad = bad + 1;
      changes = changes + 1; last = outReg;
    end
  end
  `CHECK("first value shown", first, 8'hFE)
  `CHECK("later changes that were not -1", bad, 0)
  `CHECK_TRUE("the display changed at least 8 times in 30 edges", changes >= 8, "the display stopped counting down: where does the jump go?")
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

module pc4(input logic clk, reset, load, input logic [3:0] target,
           output logic [3:0] pc);
  always_ff @(posedge clk)
    if (reset)     pc <= 4'd0;
    else if (load) pc <= target;
    else           pc <= pc + 4'd1;
endmodule

module program_rom(input logic [3:0] addr, output logic jmp,
                   output logic [3:0] target, output logic [9:0] instr);
  always_comb begin
    jmp = 1'b0;
    target = 4'd0;
    case (addr)
      4'd0:    instr = 10'b1_00_00_00_1_11;   // MOV R0, -1    R0 = 255
      4'd1:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1    address FF
      4'd2:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd3:    instr = 10'b1_00_01_01_0_01;   // SUB R0, R1    <- loop start
      4'd4:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]
      4'd5:    begin                          // JMP 3
                 jmp = 1'b1; target = 4'd3;
                 instr = 10'b1_00_00_00_0_10; // MOV R0, R0 (does nothing)
               end
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
  end
endmodule

module computer(input logic clk, reset, output logic [7:0] outReg);
  logic [3:0] pc, target;
  logic jmp;
  logic [9:0] instr;
  logic [7:0] dataA;
  pc4 p(.clk(clk), .reset(reset), .load(jmp), .target(target), .pc(pc));
  program_rom rom(.addr(pc), .jmp(jmp), .target(target), .instr(instr));
  simplecpu cpu(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
endmodule
~~~
```

The setup words (making the constants) belong *before* the loop, and the jump goes to the first word that should repeat. Jumping back too far re-runs the setup and undoes the loop's work.

## Recap

- An instruction word is `wA rA rB aluOp imm selR`. Fields that lead only to an unselected mux input are don't-care.
- wA = 0 always writes somewhere: memory below address 128, the display at 128 and up. It is never a do-nothing.
- Reset clears the registers, not the memory.
- Lab 7's B flag after a subtraction is the opposite of Module 4's C: a borrow means C = 0.
- A loop is setup words, then a body, then a jump back to the body's first word.
