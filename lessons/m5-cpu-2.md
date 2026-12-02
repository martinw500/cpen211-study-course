# More instructions from one mux: MOV and constants

By the end of this lesson you can add SimpleCPU's result mux, explain how one mux input that skips the ALU makes two new instructions (`MOV rA, rB` and `MOV rA, ±1`), say which instruction bits are "don't care" and why, and build small numbers out of +1 and −1.

## Step 1: The result mux, and MOV rA, rB

In [An instruction is a set of control bits](#/m5-cpu-1), the ALU's output always went back into the register file. SimpleCPU puts a 4-input mux ([Multiplexers](#/m2-block-1)) in that path, the **result mux**. The instruction's last two bits, **selR**, pick what gets written:

```text
                      +--------+
 memory data   ---> 00|        |
 ALU output    ---> 01| result |---> result ---> dataW (back to register rA)
 dataB         ---> 10|  mux   |
 constant +1/-1 --> 11|        |
                      +--------+
                          ^ selR
```

Input `01` is the ALU, as before. Input `00` is memory, which arrives in [LOAD, STORE and the output register](#/m5-cpu-3). Look at input `10`: it is `dataB`, the value read from register rB, **straight from the register file**, skipping the ALU. Pick it, and rA gets a copy of rB. That *is* a new instruction:

`MOV rA, rB` means rA = rB. In the Lecture 12 (Oct 20) example, `MOV r2, r1` is `1 10 01 xx x 10`:

```text
wA = 1    write the result into rA
rA = 10   R2, the destination
rB = 01   R1, read onto dataB
aluOp xx  the ALU still computes something, but the mux ignores it
imm   x   only used by input 11
selR = 10 the mux passes dataB through
```

An `x` is a **don't-care** bit: the switch can be 0 or 1 and the instruction does exactly the same thing. The ALU is not switched off for a MOV. It is gates, so it computes R2 + R1 or R2 × R1 or whatever aluOp says, all the time. That answer reaches the mux and stops there. No new hardware was needed. The instructor: "now I have two new instructions by using that result mux in a clever way".

```code
title: The result mux
lang: sv
hint: Press Check. The starter always passes the ALU output, so selR = 00 and 10 fail.
hint: Use `always_comb` with `case (selR)`: one line per input. For now `11` gives 0; the next block fixes it.
hint: `2'b00: result = mdata;  2'b01: result = aluY;  2'b10: result = dataB;  default: result = 8'h00;`
Write `resultmux`: `selR` = `00` passes `mdata` (memory data), `01` passes `aluY` (the ALU), `10` passes `dataB`. For `11`, output 0 for now.

~~~starter
module resultmux(input logic [1:0] selR, input logic [7:0] mdata, aluY, dataB,
                 output logic [7:0] result);
  assign result = aluY;
endmodule
~~~
~~~check
logic [1:0] selR;
logic [7:0] mdata, aluY, dataB, result;
resultmux dut(.selR(selR), .mdata(mdata), .aluY(aluY), .dataB(dataB), .result(result));
initial begin
  mdata = 8'h5A; aluY = 8'h0C; dataB = 8'h77;
  selR = 2'b01; #1 `CHECK("selR=01: the ALU's 0C", result, 8'h0C)
  selR = 2'b10; #1 `CHECK("selR=10: dataB's 77 (MOV rA, rB)", result, 8'h77)
  selR = 2'b00; #1 `CHECK("selR=00: memory data 5A", result, 8'h5A)
  aluY = 8'hE3; dataB = 8'h01; mdata = 8'h90;
  selR = 2'b10; #1 `CHECK("selR=10 with dataB=01: 01", result, 8'h01)
  selR = 2'b01; #1 `CHECK("selR=01 with aluY=E3: E3", result, 8'hE3)
  selR = 2'b00; #1 `CHECK("selR=00 with mdata=90: 90", result, 8'h90)
  $finish;
end
~~~
~~~solution
module resultmux(input logic [1:0] selR, input logic [7:0] mdata, aluY, dataB,
                 output logic [7:0] result);
  always_comb
    case (selR)
      2'b00:   result = mdata;
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = 8'h00;
    endcase
endmodule
~~~
```

```quiz
For `MOV r2, r1` (`1 10 01 xx x 10`), which bits are don't-care, and why?

- [ ] Only imm, because a MOV never uses a constant; aluOp must be 00 so the ALU passes the value. :: The ALU's answer never reaches the register: selR = 10 picks dataB instead. So aluOp can be anything, and the ALU never needs to "pass" a value.
- [ ] wA and imm, because a MOV only reads the registers and the ALU. :: wA must be 1. Without it, the edge would not write R2, and nothing would be copied.
- [x] aluOp and imm: the mux takes dataB, so the ALU's answer and the constant are never used.
- [ ] rB, aluOp and imm, because a MOV ignores everything except the destination. :: rB names the source. Without it the mux would pass whichever register happens to be on dataB.

> The mux passes only its input `10`, dataB. Every other input is computed and thrown away: the ALU output (so aluOp doesn't matter) and the constant (so imm doesn't matter). wA, rA, rB and selR all change what is written or where, so they must be set.
```

## Step 2: Constants: MOV rA, +1 and MOV rA, −1

The mux's last input, `11`, is a constant chosen by the one-bit field **imm**: `imm` = 0 gives +1, `imm` = 1 gives −1. That makes the instruction `MOV rA, IMM` (IMM is +1 or −1). The Lecture 12 example `MOV r1, +1` is `1 01 xx xx 0 11`: write R1 (wA = 1, rA = 01), rB and aluOp don't matter, imm = 0 for +1, selR = 11.

In 8 bits, −1 is `1111 1111` = 0xFF ([Two's complement: the top bit is negative](#/m1-sign-2)). Read as unsigned, that is 255, the biggest 8-bit number. Lecture 12 uses exactly that: `MOV R2, -1` to make the address 255.

```text
imm   constant   bits
 0       +1      0000 0001  (0x01)
 1       -1      1111 1111  (0xFF)
```

Why only +1 and −1? One switch has two settings, so it can pick between two constants. A field of 8 switches could give any constant, but Lab 7 has only 10 switches for the whole instruction. Every other number has to be *computed* from these two.

```code
title: Add the constant input
lang: sv
hint: Press Check. Input `11` still gives 0.
hint: Input `11` is `+1` when `imm` is 0 and `-1` (8'hFF) when `imm` is 1. A `? :` does it.
hint: `default: result = imm ? 8'hFF : 8'h01;`
Extend `resultmux`: add the 1-bit input `imm`. When `selR` = `11`, `result` is 0x01 if `imm` = 0 and 0xFF if `imm` = 1. The other three inputs work as before.

~~~starter
module resultmux(input logic [1:0] selR, input logic imm,
                 input logic [7:0] mdata, aluY, dataB,
                 output logic [7:0] result);
  always_comb
    case (selR)
      2'b00:   result = mdata;
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = 8'h00;
    endcase
endmodule
~~~
~~~check
logic [1:0] selR;
logic imm;
logic [7:0] mdata, aluY, dataB, result;
resultmux dut(.selR(selR), .imm(imm), .mdata(mdata), .aluY(aluY), .dataB(dataB), .result(result));
initial begin
  mdata = 8'h5A; aluY = 8'h0C; dataB = 8'h77;
  selR = 2'b11; imm = 1'b0; #1 `CHECK("selR=11 imm=0: +1", result, 8'h01)
  selR = 2'b11; imm = 1'b1; #1 `CHECK("selR=11 imm=1: -1 = FF", result, 8'hFF)
  selR = 2'b10; imm = 1'b1; #1 `CHECK("selR=10 imm=1: dataB 77 (imm doesn't matter)", result, 8'h77)
  selR = 2'b01; imm = 1'b0; #1 `CHECK("selR=01 imm=0: ALU 0C", result, 8'h0C)
  selR = 2'b00; imm = 1'b1; #1 `CHECK("selR=00 imm=1: memory 5A", result, 8'h5A)
  $finish;
end
~~~
~~~solution
module resultmux(input logic [1:0] selR, input logic imm,
                 input logic [7:0] mdata, aluY, dataB,
                 output logic [7:0] result);
  always_comb
    case (selR)
      2'b00:   result = mdata;
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = imm ? 8'hFF : 8'h01;
    endcase
endmodule
~~~
```

```quiz
Write the 10 bits of `MOV r3, -1` (R3 = 0xFF). Type 0 for every don't-care bit.

= 1110000111
= 1 11 00 00 1 11
hint: Order: wA, rA, rB, aluOp, imm, selR. Which two fields does this MOV not use?
hint: wA = 1, rA = 11, rB and aluOp don't matter (00), imm = 1 for -1, selR = 11.

> wA = 1 (write), rA = 11 (R3), rB = 00 and aluOp = 00 (don't care: the mux ignores dataB and the ALU), imm = 1 (−1), selR = 11 (the constant). So `1 11 00 00 1 11`.
```

## Step 3: Building numbers from +1 and −1

After reset every register is 0, and the only constants are ±1. Any other number is built with the ALU. The trick from Lecture 12 is doubling: add a register to itself.

```text
instruction     R0  R1  R2  R3
(after reset)    0   0   0   0
MOV R1, +1       0   1   0   0
ADD R1, R1       0   2   0   0
ADD R1, R1       0   4   0   0
```

Odd numbers need a +1 kept in a *second* register, because `ADD rA, rB` adds two registers. And −1 is useful too: `ADD R1, R3` with R3 = 0xFF subtracts 1 (0x04 + 0xFF = 0x103, which keeps its low 8 bits, 0x03).

```quiz
Every register starts at 0. What is the smallest number of SimpleCPU instructions that ends with R0 = 3? (MOV ±1, MOV rA rB, ADD, SUB, MUL and AND are all allowed.)

- [x] 4: `MOV R0, +1`, `MOV R1, +1`, then `ADD R0, R1` twice.
- [ ] 2, for example `MOV R0, +1` and then something that triples it. :: There is no tripling instruction. With one +1 in hand, ADD R0, R0 can only double it to 2.
- [ ] 3: `MOV R0, +1`, `ADD R0, R0` to make 2, then one more add. :: After those two, R0 = 2 and no other register holds a 1 to add. `ADD R0, R0` would give 4.
- [ ] 5, because every odd number costs one extra MOV and one extra ADD. :: One extra register holding +1 is enough, and it can be reused. Four instructions do it.

> Each MOV makes only ±1, and each ALU instruction combines two registers. A computer search over every possible program (every SimpleCPU instruction, every register choice) shows that after two instructions R0 can only be 0, ±1 or ±2, and after three only 0, ±1, ±2 or ±4. Never 3. Four is enough: keep a +1 in R1 and add it twice.
```

The next block runs your words on a small model of SimpleCPU inside the check, starting from all-zero registers. Write each word as a 10-bit literal, for example `10'b1_01_00_00_0_11` for `MOV R1, +1`. The underscores are only for reading.

```code
title: Make 3 in four instructions
lang: sv
hint: Press Check. The starter's four words are all `MOV R0, +1`, so R0 ends at 1.
hint: Keep a +1 in R1 and add it to R0 twice. Write each word as wA, rA, rB, aluOp, imm, selR.
hint: `MOV R0, +1` = `10'b1_00_00_00_0_11`, `MOV R1, +1` = `10'b1_01_00_00_0_11`, `ADD R0, R1` = `10'b1_00_01_00_0_01` (twice).
Write the four instruction words `w0` to `w3` (run in that order) so that R0 = 3 at the end. Registers start at 0.

~~~starter
module make3(output logic [9:0] w0, w1, w2, w3);
  assign w0 = 10'b1_00_00_00_0_11;   // MOV R0, +1
  assign w1 = 10'b1_00_00_00_0_11;   // MOV R0, +1
  assign w2 = 10'b1_00_00_00_0_11;   // MOV R0, +1
  assign w3 = 10'b1_00_00_00_0_11;   // MOV R0, +1
endmodule
~~~
~~~check
logic [9:0] w0, w1, w2, w3, w;
logic [7:0] R [3:0];
logic [7:0] a, b, y, res;
make3 dut(.w0(w0), .w1(w1), .w2(w2), .w3(w3));
initial begin
  #1;
  for (int i = 0; i < 4; i++) R[i] = 8'd0;
  for (int k = 0; k < 4; k++) begin
    w = (k == 0) ? w0 : (k == 1) ? w1 : (k == 2) ? w2 : w3;
    a = R[w[8:7]]; b = R[w[6:5]];
    case (w[4:3])
      2'b00: y = a + b;  2'b01: y = a - b;  2'b10: y = a * b;  default: y = a & b;
    endcase
    case (w[1:0])
      2'b00: res = 8'h00;  2'b01: res = y;  2'b10: res = b;  default: res = w[2] ? 8'hFF : 8'h01;
    endcase
    if (w[9]) R[w[8:7]] = res;
  end
  `CHECK("R0 after your four words", R[0], 8'd3)
  $finish;
end
~~~
~~~solution
module make3(output logic [9:0] w0, w1, w2, w3);
  assign w0 = 10'b1_00_00_00_0_11;   // MOV R0, +1
  assign w1 = 10'b1_01_00_00_0_11;   // MOV R1, +1
  assign w2 = 10'b1_00_01_00_0_01;   // ADD R0, R1
  assign w3 = 10'b1_00_01_00_0_01;   // ADD R0, R1
endmodule
~~~
```

## Step 4: Put it together: the datapath with the result mux

Insert the mux between the ALU and the register file's write port. Its inputs: memory data (no memory yet, so tie `mdata` to 0), the ALU output, `dataB`, and the constant. Its select comes from the instruction: `selR` = `instr[1:0]`, `imm` = `instr[2]`.

```text
 regfile4 qb ---> dataB ---------------------------+
 regfile4 qa ---> dataA ---> alu8 ---> aluY ----+  |
                                                v  v
                         8'h00 (mdata) --> resultmux --> result --> regfile4 din
                         instr[2] (imm) --->  ^   ^
                                      instr[1:0] (selR)
```

From here on `regfile4` resets every register to 0, as the real SimpleCPU does. The starter's `datapath` is the one from the last lesson, which sends the ALU straight back.

```code
title: The datapath with MOV
lang: sv
hint: Press Check. The MOV instructions write the ALU's answer instead of dataB or the constant.
hint: Add a `resultmux` instance and a wire `aluY` for the ALU's output. The mux output, `result`, drives the register file's `din`.
hint: `alu8 u(.a(dataA), .b(dataB), .op(instr[4:3]), .y(aluY));` and `resultmux m(.selR(instr[1:0]), .imm(instr[2]), .mdata(8'h00), .aluY(aluY), .dataB(dataB), .result(result));`
Change `datapath` so the result mux picks what is written: `selR` from `instr[1:0]`, `imm` from `instr[2]`, `mdata` tied to 0. `result` is the mux's output.

~~~starter
module regfile4(input logic clk, reset, wen, input logic [1:0] asel, bsel,
                input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] R [3:0];
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0;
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

module resultmux(input logic [1:0] selR, input logic imm,
                 input logic [7:0] mdata, aluY, dataB,
                 output logic [7:0] result);
  always_comb
    case (selR)
      2'b00:   result = mdata;
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = imm ? 8'hFF : 8'h01;
    endcase
endmodule

module datapath(input logic clk, reset, input logic [9:0] instr,
                output logic [7:0] dataA, dataB, result);
  regfile4 rf(.clk(clk), .reset(reset), .wen(instr[9]), .asel(instr[8:7]),
              .bsel(instr[6:5]), .din(result), .qa(dataA), .qb(dataB));
  alu8 u(.a(dataA), .b(dataB), .op(instr[4:3]), .y(result));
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
  instr = 10'b1_01_00_00_0_11; @(posedge clk); #1   // MOV R1, +1
  instr = 10'b0_01_00_00_0_01; #1
  `CHECK("after MOV R1, +1: R1", dataA, 8'd1)
  instr = 10'b1_01_01_00_0_01; @(posedge clk); #1   // ADD R1, R1
  instr = 10'b1_10_01_00_0_10; #1                    // MOV R2, R1
  `CHECK("MOV R2, R1 before the edge: result is dataB = R1 = 2", result, 8'd2)
  @(posedge clk); #1
  instr = 10'b0_10_00_00_0_01; #1
  `CHECK("after ADD R1, R1 and MOV R2, R1: R2", dataA, 8'd2)
  instr = 10'b1_11_00_00_1_11; @(posedge clk); #1   // MOV R3, -1
  instr = 10'b0_11_00_00_0_01; #1
  `CHECK("after MOV R3, -1: R3", dataA, 8'hFF)
  instr = 10'b1_01_11_01_0_01; @(posedge clk); #1   // SUB R1, R3
  instr = 10'b0_01_00_00_0_01; #1
  `CHECK("after SUB R1, R3: R1 = 2 - (-1)", dataA, 8'd3)
  instr = 10'b1_10_11_00_1_10; @(posedge clk); #1   // MOV R2, R3 (aluOp, imm don't care)
  instr = 10'b0_10_00_00_0_01; #1
  `CHECK("after MOV R2, R3 with junk in aluOp and imm: R2", dataA, 8'hFF)
  instr = 10'b0_10_01_00_0_01; @(posedge clk); #1   // ADD R2, R1 with wA = 0
  instr = 10'b0_10_00_00_0_01; #1
  `CHECK("ADD R2, R1 with wA=0: R2 still FF", dataA, 8'hFF)
  $finish;
end
~~~
~~~solution
module regfile4(input logic clk, reset, wen, input logic [1:0] asel, bsel,
                input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] R [3:0];
  always_ff @(posedge clk)
    if (reset) begin
      R[0] <= 8'd0; R[1] <= 8'd0; R[2] <= 8'd0; R[3] <= 8'd0;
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

module resultmux(input logic [1:0] selR, input logic imm,
                 input logic [7:0] mdata, aluY, dataB,
                 output logic [7:0] result);
  always_comb
    case (selR)
      2'b00:   result = mdata;
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = imm ? 8'hFF : 8'h01;
    endcase
endmodule

module datapath(input logic clk, reset, input logic [9:0] instr,
                output logic [7:0] dataA, dataB, result);
  logic [7:0] aluY;
  regfile4 rf(.clk(clk), .reset(reset), .wen(instr[9]), .asel(instr[8:7]),
              .bsel(instr[6:5]), .din(result), .qa(dataA), .qb(dataB));
  alu8 u(.a(dataA), .b(dataB), .op(instr[4:3]), .y(aluY));
  resultmux m(.selR(instr[1:0]), .imm(instr[2]), .mdata(8'h00),
              .aluY(aluY), .dataB(dataB), .result(result));
endmodule
~~~
```

```quiz
Why not leave the mux out and do `MOV R2, R1` with the ALU instead, as `SUB R2, R2` (making 0) followed by `ADD R2, R1`?

- [ ] It would give the wrong answer, because SUB R2, R2 leaves a borrow behind. :: SimpleCPU's ALU has no carry or borrow input, so R2 − R2 is exactly 0, and 0 + R1 = R1. The answer is right.
- [x] It works, but takes two cycles; the mux path takes one and costs a few gates.
- [ ] The ALU cannot take the same register on both inputs at once. :: It can: port A and port B may read the same register. `ADD R1, R1` in Step 3 does exactly that.
- [ ] It works and is just as fast, so the mux input is only there for readability. :: It takes two instructions, so two clock cycles, instead of one. And the constant input could not be replaced at all.

> SUB R2, R2 then ADD R2, R1 really does copy R1. But it takes two clock cycles. One extra mux input, a handful of gates, makes it a one-cycle instruction. The constant input is even more needed: with every register at 0, no ALU operation can ever make anything but 0.
```

## Recap

- The result mux, steered by selR, picks what is written into rA: `00` memory, `01` the ALU, `10` dataB, `11` a constant.
- `MOV rA, rB` is selR = `10`: dataB goes straight to the write port, and the ALU's answer is ignored, so aluOp is don't-care.
- `MOV rA, IMM` is selR = `11`: imm = 0 gives +1 (0x01), imm = 1 gives −1 (0xFF, which is also 255 unsigned).
- A don't-care bit (`x`) changes nothing: the wires it drives lead only to a mux input that isn't picked.
- Every other number is built from ±1 with the ALU: doubling with `ADD R1, R1`, and odd numbers with a +1 kept in another register. 3 takes four instructions.
