# Course practice: the single-cycle datapath

Questions from Lecture 19 and the textbook, plus new ones, on everything in this unit: what a microarchitecture is, the `lw`, `sw`, R-type and `beq` paths, the control signals they need, and the PC's next-address logic. Work the traces on paper first: write the value on every wire, in time order. The unit's instructions are `lw`, `sw`, `or` (and the other R-types) and `beq`; `addi` and `jal` come in [Adding addi and jal](#/m7-ctrl-3).

## From the course material

### Lecture 19: the example program

The program on slides 11-12 of Lecture 19 (Nov 17) starts at PC = 0x1000. It is run with x9 = 0x2004, the word at byte address 0x2000 holding 10, and x5 = 6:

| PC | word | instruction |  |
|---|---|---|---|
| 0x1000 | 0xFFC4A303 | lw  x6, -4(x9) |  |
| 0x1004 | 0x0064A423 | sw  x6, 8(x9) |  |
| 0x1008 | 0x0062E233 | or  x4, x5, x6 |  |
| 0x100C | 0xFE420AE3 | beq x4, x4, L7 | (L7 is the lw at 0x1000) |

```quiz
From Lecture 19 (Nov 17), the example program above. Look only at the low seven bits (the opcode) of each of the four words, in program order. Type the four opcodes in decimal, separated by spaces.

= 3 35 51 99
hint: The low seven bits of a hex word are its last two hex digits, with the top bit of the second-to-last digit dropped. 0xA303 ends in 0x03.
hint: 0x03 = 3, 0x23 = 0100011 = 35, 0x33 = 51, and the beq word ends in 0xE3 whose low seven bits are 1100011.

> `lw` is 3 (0000011), `sw` is 35 (0100011), R-type is 51 (0110011) and `beq` is 99 (1100011). The lecture says the low two bits are 11 in all 32-bit instructions, and the control unit uses the remaining five bits to tell the instruction types apart.
```

```quiz
From Lecture 19 (Nov 17), the same program with the lecture's values. After the `or` instruction runs, what does x4 hold? Type a decimal number.

= 14
hint: `or` reads x5 and x6. x5 = 6, and x6 was loaded by the first instruction.
hint: x6 got the word at 0x2000, which holds 10 (the address is 0x2004 + (-4)). Now compute 6 | 10 in binary: 0110 | 1010.

> The `lw` put 10 in x6, and the `sw` left every register alone. Then `or` computes 0110 | 1010 = 1110 = 14.
```

```quiz
From Lecture 19 (Nov 17), the same program. The `sw x6, 8(x9)` stores x6 into memory. At which byte address does the word 10 end up? Type it in hex, 8 digits.

= 0x0000200C
= 0x200C
= 0000200C
= 200C
hint: The address is x9 plus the offset 8, and x9 = 0x2004.
hint: 0x2004 + 8 = 0x200C. The memory itself uses row 0x200C / 4 = 0x803.

> The ALU adds x9 = 0x2004 and the S-type offset 8, giving 0x200C. The data memory's row is the byte address without its low two bits: 0x803.
```

```quiz
From Lecture 19 (Nov 17), the same program. After the `beq x4, x4, L7` at PC 0x100C runs, what is the PC? Type it in hex, 8 digits.

= 0x00001000
= 0x1000
= 00001000
= 1000
hint: x4 - x4 = 0, so Zero = 1, and Branch = 1.
hint: PCTarget = PC + offset = 0x100C + (-12).

> Branch = 1 and Zero = 1, so PCSrc = 1 and the mux picks PCTarget = 0x100C − 12 = 0x1000. The program is an infinite loop.
```

### Lecture 19: why is the opcode built like that?

A student asked whether the instruction formats (R, I, S, B) are each deliberately a separate type. (The question itself is garbled in the auto-generated transcript; the answer is clear.) The instructor replied that the two lowest bits of every 32-bit RISC-V instruction are `11`, and that they are *not* `11` for the shorter 16-bit instructions some RISC-V chips also run. The other five opcode bits give 32 possible values, which RISC-V calls **major opcode blocks**: one whole block for loads, one for stores, others for integer arithmetic, floating point and so on, and four (custom-0 to custom-3) left free for your own instructions.

```quiz
Based on the instructor's answer in Lecture 19 (Nov 17). A word arrives whose two lowest bits are `01`. What does that tell the decoder?

- [x] It is a 16-bit instruction, not one of the 32-bit ones this course's processor runs.
- [ ] It is a load or a store, because those two blocks sit at the bottom of the matrix. :: Loads (op 3) and stores (op 35) both end in 11 like every 32-bit word. The block is chosen by the five bits above.
- [ ] It is one of the four custom blocks, which use the low two bits to mark themselves. :: The custom blocks are four values of the upper five bits. Their low two bits are 11 too.
- [ ] Nothing yet: the decoder must read funct3 before it can tell anything about the word. :: The low two bits alone already say the length. funct3 only picks among instructions inside a block.

> Every 32-bit RISC-V instruction ends in 11, so 00, 01 and 10 mark the 16-bit (compressed) instructions. Only once the low bits say "32-bit" do the next five bits pick one of the 32 major blocks, and only then do funct3 and funct7 pick the exact instruction.
```

### Lecture 19: the extend unit

```quiz
Based on Lecture 19 (Nov 17), where a student asked "for the extend?" and the instructor answered that it "converts it to a 32 bit number the same value." A `lw` has the 12-bit immediate 0x800 (the smallest value a 12-bit signed number can hold). What 32-bit value does the extend unit give? Type 8 hex digits.

= 0xFFFFF800
= FFFFF800
hint: Is the top bit of 0x800 = 1000 0000 0000 a 1 or a 0?
hint: The top bit is 1, so the extend unit puts twenty 1s above the 12 bits.

> 0x800 as a 12-bit signed number is −2048. Copying the sign bit twenty times gives 0xFFFFF800, which as a 32-bit number is also −2048, "the same value". Padding with zeros would give 0x00000800 = +2048.
```

### DDCA Exercise 7.1: a stuck signal

```quiz
From DDCA Exercise 7.1 (d): "Suppose that one of the following control signals in the single-cycle RISC-V processor has a stuck-at-0 fault, meaning that the signal is always 0 regardless of its intended value. What instructions would malfunction? Why? ... (d) MemWrite". The textbook's processor also has `addi` and `jal`, which never touch the data memory, so only the four instructions of this unit matter here. Which of them would malfunction?

- [ ] lw :: A `lw` has MemWrite = 0 already. Forcing it to 0 changes nothing.
- [x] sw
- [ ] or :: An R-type has MemWrite = 0 already.
- [ ] beq :: A `beq` has MemWrite = 0 already.

> Only `sw` needs MemWrite = 1. With the signal stuck at 0, the data memory never stores WriteData, so the store silently does nothing. The official solution says the same: "WE will not enable the Data Memory to write."
```

## New questions

### Fill in the wires

Here is a `lw` to trace on paper, in the style of the lecture. Values: PC = 0x2000, `lw x5, 12(x7)` is the word 0x00C3A283, x7 = 0x3000, the word at byte address 0x300C holds 42, and x5 currently holds 1.

```quiz
Which register numbers go to A1 (the register file's first read address) and A3 (its write address) for 0x00C3A283? Type the two numbers in decimal, A1 first, with a space between.

= 7 5
hint: rs1 is bits 19:15 and rd is bits 11:7.
hint: 0x00C3A283 = 0000 0000 1100 0011 1010 0010 1000 0011. Bits 19:15 are 00111 and bits 11:7 are 00101.

> A1 = rs1 = 00111 = 7 and A3 = rd = 00101 = 5. The immediate is 12 (bits 31:20 = 0x00C), which fits `lw x5, 12(x7)`.
```

```quiz
What byte address does the ALU send to the data memory? Type it in hex, 8 digits.

= 0x0000300C
= 0x300C
= 0000300C
= 300C
hint: The address is RD1 (x7 = 0x3000) plus ImmExt (12 = 0xC).
hint: 0x3000 + 0xC = 0x300C.

> 0x00003000 + 0x0000000C = 0x0000300C, and the memory's row is 0x300C / 4 = 0xC03. The word there is 42.
```

```quiz
After the clock edge that ends this instruction, what does x5 hold? Type a decimal number.

= 42
hint: x5 is the destination of a load.
hint: A load writes the memory word it read, not the address, and not x5's old value (1).

> RegWrite = 1 and ResultSrc = 1, so Result = ReadData = 42 goes to x5 at the edge. Until the edge, x5 still held 1.
```

### Which signals do two instructions share?

```quiz
`sw` and `beq` both change no register. Select every statement that is true for BOTH `sw x6, 8(x9)` and `beq x4, x5, L`.

- [x] RegWrite = 0, because neither of them writes a register.
- [x] Both read two registers: rs1 and rs2.
- [x] ResultSrc is a don't care, because nothing is written back to a register.
- [ ] ALUSrc = 1, because both use an immediate in their word. :: `sw` uses its immediate as the ALU's second input (ALUSrc = 1), but `beq` compares two registers (ALUSrc = 0). Its immediate goes to the PCTarget adder instead.
- [ ] The ALU subtracts, because both need to compare two values. :: Only `beq` compares. `sw` adds a base and an offset (ALUControl = 000).

> Both have RegWrite = 0, both read rs1 and rs2 (`sw`: the base and the data, `beq`: the two values to compare), and neither needs ResultSrc. They differ in MemWrite (1 for `sw`), ALUSrc (1 for `sw`), ALUControl (000 for `sw`, 001 for `beq`), ImmSrc and Branch.
```

```code
title: Two rows of the control table: sw and beq
lang: sv
hint: Press Check. The starter drives everything with 0.
hint: `sw`: ImmSrc = 01, ALUSrc = 1, ALUControl = 000, MemWrite = 1, RegWrite = 0, Branch = 0. `beq`: ImmSrc = 10, ALUSrc = 0, ALUControl = 001, MemWrite = 0, RegWrite = 0, Branch = 1.
hint: Use `always_comb` with an `if (isbeq)` ... `else` ... that sets all the signals in each branch. ResultSrc can be anything.
Write `sw_beq_signals`: the control signals for a `sw` when `isbeq` = 0 and for a `beq` when `isbeq` = 1. Set `ResultSrc` to anything.

~~~starter
module sw_beq_signals(input  logic       isbeq,
                      output logic       RegWrite, MemWrite, ALUSrc, Branch, ResultSrc,
                      output logic [1:0] ImmSrc,
                      output logic [2:0] ALUControl);
  assign RegWrite = 1'b0;
  assign MemWrite = 1'b0;
  assign ALUSrc = 1'b0;
  assign Branch = 1'b0;
  assign ResultSrc = 1'b0;
  assign ImmSrc = 2'b00;
  assign ALUControl = 3'b000;
endmodule
~~~
~~~check
logic isbeq, RegWrite, MemWrite, ALUSrc, Branch, ResultSrc;
logic [1:0] ImmSrc; logic [2:0] ALUControl;
sw_beq_signals dut(.isbeq(isbeq), .RegWrite(RegWrite), .MemWrite(MemWrite), .ALUSrc(ALUSrc),
                   .Branch(Branch), .ResultSrc(ResultSrc), .ImmSrc(ImmSrc), .ALUControl(ALUControl));
initial begin
  isbeq = 0; #1
  `CHECK("sw: RegWrite = 0", RegWrite, 1'b0)
  `CHECK("sw: MemWrite = 1", MemWrite, 1'b1)
  `CHECK("sw: ALUSrc = 1", ALUSrc, 1'b1)
  `CHECK("sw: Branch = 0", Branch, 1'b0)
  `CHECK("sw: ImmSrc = 01", ImmSrc, 2'b01)
  `CHECK("sw: ALUControl = 000 (add)", ALUControl, 3'b000)
  isbeq = 1; #1
  `CHECK("beq: RegWrite = 0", RegWrite, 1'b0)
  `CHECK("beq: MemWrite = 0", MemWrite, 1'b0)
  `CHECK("beq: ALUSrc = 0", ALUSrc, 1'b0)
  `CHECK("beq: Branch = 1", Branch, 1'b1)
  `CHECK("beq: ImmSrc = 10", ImmSrc, 2'b10)
  `CHECK("beq: ALUControl = 001 (subtract)", ALUControl, 3'b001)
  $finish;
end
~~~
~~~solution
module sw_beq_signals(input  logic       isbeq,
                      output logic       RegWrite, MemWrite, ALUSrc, Branch, ResultSrc,
                      output logic [1:0] ImmSrc,
                      output logic [2:0] ALUControl);
  always_comb begin
    RegWrite = 0; ResultSrc = 0;          // neither writes a register; ResultSrc is a don't care
    if (isbeq) begin
      MemWrite = 0; ALUSrc = 0; Branch = 1; ImmSrc = 2'b10; ALUControl = 3'b001;
    end else begin
      MemWrite = 1; ALUSrc = 1; Branch = 0; ImmSrc = 2'b01; ALUControl = 3'b000;
    end
  end
endmodule
~~~
```

### A stuck ALUSrc

```quiz
Based on DDCA Exercise 7.2 (j), which repeats Exercise 7.1 "assuming that the signal has a stuck-at-1 fault" for ALUSrc. Here only the four instructions of this unit: `lw`, `sw`, `or` (an R-type) and `beq`. ALUSrc is stuck at 1, so the ALU's second input is always ImmExt. Which instructions still work correctly? Select all.

- [x] lw
- [x] sw
- [ ] or :: `or x4, x5, x6` needs x6 (RD2) as its second operand. With ALUSrc stuck at 1 the ALU or-s x5 with a meaningless immediate.
- [ ] beq :: `beq` subtracts RD2 from RD1. With ALUSrc stuck at 1 it subtracts the immediate (the branch offset) instead, so it compares with the wrong number.

> `lw` and `sw` already have ALUSrc = 1, since they add an offset, so a stuck-at-1 signal does them no harm. `or` and `beq` need ALUSrc = 0 to read the second register.
```

### The write-back slice

The register file takes a write enable, a write address and data. The write enable (RegWrite) is what protects registers from instructions that don't write one. Check this with a store whose offset bits name a real register, and the ResultSrc don't care set to `x`.

The `regbank` from [Register files](#/m4-mem-3) is given. Write the mux and connect the write port. The check lets `x` reach ResultSrc when RegWrite = 0.

```code
title: The write-back slice
lang: sv
hint: Press Check. The starter writes every cycle and always uses the ALU result, so a load writes its address.
hint: The write data is `ReadData` when `ResultSrc` is 1 and `ALUResult` when it is 0. The write enable must be `RegWrite`, and the write address is `A3`.
hint: `assign Result = ResultSrc ? ReadData : ALUResult;` and `.wen(RegWrite), .wsel(A3), .din(Result)`
Finish `writeback`: pick `Result` with `ResultSrc`, and write it to register `A3` at the rising edge when `RegWrite` is 1. `RD1` shows the register named by `A1`.

~~~starter
module regbank #(parameter AW = 3, DW = 8)
                (input logic clk, wen, input logic [AW-1:0] wsel, asel, bsel,
                 input logic [DW-1:0] din, output logic [DW-1:0] qa, qb);
  logic [DW-1:0] r [(1 << AW) - 1:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = (asel == 0) ? '0 : r[asel];
  assign qb = (bsel == 0) ? '0 : r[bsel];
endmodule

module writeback(input  logic        clk, RegWrite, ResultSrc,
                 input  logic [4:0]  A1, A3,
                 input  logic [31:0] ALUResult, ReadData,
                 output logic [31:0] RD1);
  logic [31:0] Result, unused;
  assign Result = ALUResult;
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(1'b1), .wsel(A3), .din(Result),
                                .asel(A1), .bsel(5'd0), .qa(RD1), .qb(unused));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic RegWrite, ResultSrc; logic [4:0] A1, A3; logic [31:0] ALUResult, ReadData, RD1;
writeback dut(.clk(clk), .RegWrite(RegWrite), .ResultSrc(ResultSrc), .A1(A1), .A3(A3),
              .ALUResult(ALUResult), .ReadData(ReadData), .RD1(RD1));
initial begin
  // lw x6, -4(x9): the address 0x2000 is on ALUResult, the data 10 on ReadData
  A1 = 5'd0; RegWrite = 1; ResultSrc = 1; A3 = 5'd6; ALUResult = 32'h2000; ReadData = 32'd10;
  @(posedge clk); #1 A1 = 5'd6; #1
  `CHECK("lw x6: x6 = ReadData = 10", RD1, 32'd10)
  // or x4, x5, x6: result 14
  A1 = 5'd0; RegWrite = 1; ResultSrc = 0; A3 = 5'd4; ALUResult = 32'd14; ReadData = 32'h99;
  @(posedge clk); #1 A1 = 5'd4; #1
  `CHECK("or x4: x4 = ALUResult = 14", RD1, 32'd14)
  // sw x6, 8(x9): bits 11:7 read 8, RegWrite = 0, ResultSrc is x
  A1 = 5'd0; RegWrite = 1; ResultSrc = 0; A3 = 5'd8; ALUResult = 32'd5; ReadData = 32'd0;
  @(posedge clk); #1
  RegWrite = 0; ResultSrc = 1'bx; A3 = 5'd8; ALUResult = 32'h200C; ReadData = 32'hFFFF;
  @(posedge clk); #1 A1 = 5'd8; #1
  `CHECK("sw: RegWrite = 0 keeps x8 = 5", RD1, 32'd5)
  // beq: RegWrite = 0 with the offset bits naming x6
  A1 = 5'd0; RegWrite = 0; ResultSrc = 1'bx; A3 = 5'd6; ALUResult = 32'd0; ReadData = 32'hABCD;
  @(posedge clk); #1 A1 = 5'd6; #1
  `CHECK("beq: RegWrite = 0 keeps x6 = 10", RD1, 32'd10)
  // writing x0 changes nothing
  A1 = 5'd0; RegWrite = 1; ResultSrc = 0; A3 = 5'd0; ALUResult = 32'h55; ReadData = 32'd0;
  @(posedge clk); #2
  `CHECK("x0 always reads 0", RD1, 32'd0)
  $finish;
end
~~~
~~~solution
module regbank #(parameter AW = 3, DW = 8)
                (input logic clk, wen, input logic [AW-1:0] wsel, asel, bsel,
                 input logic [DW-1:0] din, output logic [DW-1:0] qa, qb);
  logic [DW-1:0] r [(1 << AW) - 1:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = (asel == 0) ? '0 : r[asel];
  assign qb = (bsel == 0) ? '0 : r[bsel];
endmodule

module writeback(input  logic        clk, RegWrite, ResultSrc,
                 input  logic [4:0]  A1, A3,
                 input  logic [31:0] ALUResult, ReadData,
                 output logic [31:0] RD1);
  logic [31:0] Result, unused;
  assign Result = ResultSrc ? ReadData : ALUResult;
  regbank #(.AW(5), .DW(32)) rf(.clk(clk), .wen(RegWrite), .wsel(A3), .din(Result),
                                .asel(A1), .bsel(5'd0), .qa(RD1), .qb(unused));
endmodule
~~~
```

## Recap

- The program of Lecture 19 runs through four paths: `lw` reads memory and writes x6, `sw` writes memory only, `or` writes the ALU's answer, and `beq` changes only the PC.
- Control signals come in two kinds: write enables (RegWrite, MemWrite) and Branch, which must be exact, and don't cares that can't reach anything (ResultSrc for `sw` and `beq`).
- A stuck-at fault in one signal breaks exactly the instructions that need it to be the other value.
- A write enable protects state: an instruction that doesn't write a register must have RegWrite = 0, whatever its other bits spell.
