# LOAD, STORE and the output register

By the end of this lesson you can add a 128-byte data memory and an output register to SimpleCPU, explain `LOAD rA, [rB]` and `STORE rA, [rB]` as "the address comes from rB", and trace the Lecture 12 program that puts a 2 on the display.

## Step 1: LOAD: rB's value is an address

Four registers fill up fast. SimpleCPU adds a **data memory**: 128 bytes, a RAM like the one in [RAM and ROM in SystemVerilog](#/m4-mem-2). A memory needs an address, and the address comes from **dataB**, the value read from register rB. 128 words need 7 address bits, so the memory uses `dataB[6:0]`.

```text
                     +-----------------+
  dataB[6:0] ------->| addr            |
                     |   Mem (128 x 8) |
                     |           rdata |----> result mux input 00
                     +-----------------+
```

The memory's read data is the result mux's input `00`, which [the last lesson](#/m5-cpu-2) tied to 0. With selR = `00` and wA = 1, the value from memory is written into rA at the edge. That is the instruction **LOAD**:

`LOAD rA, [rB]` means rA = Mem[rB]. The square brackets mean "use the *value in* rB as an address", not rB itself.

Why must the address come from rB? Because rA is the register being written. In Lecture 12 (Oct 20) the instructor put it this way: "we want to write it to a different register because we don't want to destroy that address. We might use it again."

Example: R3 = 10 and Mem[10] = 0x2A. `LOAD R0, [R3]` = `1 00 11 xx x 00`: dataB = 10 goes to the memory's address, 0x2A comes out, the mux passes it, and at the edge R0 = 0x2A. R3 still holds 10.

```quiz
R2 holds 5, and Mem[5] holds 9. After `LOAD R1, [R2]`, what are R1 and R2?

- [ ] R1 = 5 and R2 = 5. :: That would be `MOV R1, R2`. The brackets mean R2's value is used as an address, and the memory's word at that address is loaded.
- [ ] R1 = 9 and R2 = 9. :: Only rA is written. R2 just supplies the address, and the instructor's point was that it survives for reuse.
- [ ] R1 = 5 and R2 = 9. :: The roles are the other way round. rA (R1) is the destination; rB (R2) holds the address.
- [x] R1 = 9 and R2 = 5.

> R2's value, 5, goes to the memory as an address. Mem[5] = 9 comes out on the read data, through mux input `00`, and is written into R1 at the edge. R2 is only read, so it still holds 5.
```

```quiz
Write the 10 bits of `LOAD R0, [R3]`. Type 0 for every don't-care bit.

= 1000110000
= 1 00 11 00 0 00
hint: wA = 1 (R0 is written). rA = 00, rB = 11. Which mux input carries memory data?
hint: aluOp and imm don't matter, and selR = 00.

> wA = 1 (write), rA = 00 (R0 is the destination), rB = 11 (R3 holds the address), aluOp = 00 and imm = 0 (don't care), selR = 00 (memory). So `1 00 11 00 0 00`.
```

## Step 2: STORE, and the output register

To put a value *into* memory, SimpleCPU reuses the same wires. The address still comes from dataB (rB). The data to write comes from **dataA** (rA). And the write enable comes from wA, inverted: when wA = 0, no register is written, and memory is written instead. One switch decides "write a register, or write memory".

`STORE rA, [rB]` means Mem[rB] = rA. It is the one instruction where rA is *not* a destination: both rA and rB are sources, and the destination is memory. Its word is `0 rA rB xx x xx`: with wA = 0, the result mux's output goes nowhere, so aluOp, imm and selR are all don't-care.

Next, the **output register** (Lab 7 calls it OutReg): eight more flip-flops, wired to two digits of the HEX display. A program writes a number there to show it, and the display holds it until the next write. It is written by a STORE too. The address has 8 bits, but memory uses only the low 7. Bit 7 picks the target:

```text
             wA   dataB[7]   what the edge writes
 LOAD/ADD..   1      -        register rA
 STORE        0      0        Mem[dataB[6:0]]
 STORE        0      1        the output register
```

Two AND gates do it: memory's enable is `~wA & ~dataB[7]`, the output register's is `~wA & dataB[7]`. Choosing a device by its address is called **address decoding**. Every address from 128 to 255 reaches the same output register (the instructor called this **aliasing**). [Module 6](#/m6-io-1) shows that real computers reach their devices the same way.

```code
title: Who gets written?
lang: sv
hint: Press Check. The starter writes memory for every STORE and never the output register.
hint: Memory needs wA = 0 *and* address bit 7 = 0. The output register needs wA = 0 and bit 7 = 1.
hint: `assign memWE = ~wA & ~a7;` and `assign outWE = ~wA & a7;`
Write `wdecode`: from `wA` and the address's top bit `a7`, make the three write enables: `regWE` (register rA), `memWE` (memory) and `outWE` (output register). Exactly one is 1 at a time.

~~~starter
module wdecode(input logic wA, a7, output logic regWE, memWE, outWE);
  assign regWE = wA;
  assign memWE = ~wA;
  assign outWE = 1'b0;
endmodule
~~~
~~~check
logic wA, a7, regWE, memWE, outWE;
wdecode dut(.wA(wA), .a7(a7), .regWE(regWE), .memWE(memWE), .outWE(outWE));
initial begin
  wA = 1; a7 = 0; #1
  `CHECK("wA=1 a7=0: regWE", regWE, 1'b1)
  `CHECK("wA=1 a7=0: memWE", memWE, 1'b0)
  `CHECK("wA=1 a7=0: outWE", outWE, 1'b0)
  wA = 1; a7 = 1; #1
  `CHECK("wA=1 a7=1 (a LOAD from 0x80 or up still writes rA): memWE", memWE, 1'b0)
  `CHECK("wA=1 a7=1: outWE", outWE, 1'b0)
  wA = 0; a7 = 0; #1
  `CHECK("wA=0 a7=0 (STORE below 128): regWE", regWE, 1'b0)
  `CHECK("wA=0 a7=0: memWE", memWE, 1'b1)
  `CHECK("wA=0 a7=0: outWE", outWE, 1'b0)
  wA = 0; a7 = 1; #1
  `CHECK("wA=0 a7=1 (STORE to 128 or up): memWE", memWE, 1'b0)
  `CHECK("wA=0 a7=1: outWE", outWE, 1'b1)
  $finish;
end
~~~
~~~solution
module wdecode(input logic wA, a7, output logic regWE, memWE, outWE);
  assign regWE = wA;
  assign memWE = ~wA & ~a7;
  assign outWE = ~wA & a7;
endmodule
~~~
```

```quiz
R1 = 0x42, R2 = 0x85, and Mem[5] = 0x10. After `STORE R1, [R2]`, what has changed?

- [x] The output register becomes 0x42, and nothing else changes.
- [ ] Mem[5] becomes 0x42, because memory only looks at the low 7 bits of 0x85. :: Memory looks at the low 7 bits for *which* word, but its write enable also needs bit 7 = 0. Here bit 7 is 1, so memory isn't written.
- [ ] R1 becomes 0x10, because the STORE swaps the register and the memory word. :: A STORE has wA = 0, so no register is written at all. It only copies R1 out.
- [ ] Mem[0x85] becomes 0x42, because the address is 0x85. :: The memory has only 128 words, 0 to 0x7F. There is no word 0x85: bit 7 = 1 means the output register.

> 0x85 = 1000 0101 has bit 7 = 1, so `outWE` = 1 and `memWE` = 0. The output register takes dataA = R1 = 0x42 at the edge, and the display shows 42. Mem[5] keeps 0x10, and with wA = 0 no register changes.
```

## Step 3: Memory and the output register in SystemVerilog

The memory write is the RAM write you know, `if (we) mem[a] <= wd;`. New here: the address comes from `dataB`, and bit 7 steers the write to memory or to the output register. Both live in one `always_ff`:

```systemverilog
always_ff @(posedge clk)
  if (we)
    if (addr[7]) outReg <= wdata;          // 128 and up: the display
    else         mem[addr[6:0]] <= wdata;  // below 128: memory
```

The read is a plain `assign` of `mem[addr[6:0]]`. The output register resets to 0 so the display starts blank. The memory does **not** reset: Lab 7 says it should not be re-initialized, and real memories aren't.

```code
title: Data memory and output register
lang: sv
hint: Press Check. The starter writes memory even when bit 7 is 1, so the output register never changes and Mem[5] is overwritten.
hint: Inside `else if (we)`, test `addr[7]`: 1 writes `outReg`, 0 writes `mem[addr[6:0]]`.
hint: `else if (we) begin if (addr[7]) outReg <= wdata; else mem[addr[6:0]] <= wdata; end`
Finish `datamem`: on a rising edge with `we` = 1, write `wdata` to the output register if `addr[7]` = 1, otherwise to `mem[addr[6:0]]`. `rdata` always reads `mem[addr[6:0]]`. `reset` clears only the output register.

~~~starter
module datamem(input logic clk, reset, we, input logic [7:0] addr, wdata,
               output logic [7:0] rdata, outReg);
  logic [7:0] mem [127:0];
  always_ff @(posedge clk)
    if (reset) outReg <= 8'h00;
    else if (we) mem[addr[6:0]] <= wdata;
  assign rdata = mem[addr[6:0]];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, we;
logic [7:0] addr, wdata, rdata, outReg;
datamem dut(.clk(clk), .reset(reset), .we(we), .addr(addr), .wdata(wdata),
            .rdata(rdata), .outReg(outReg));
initial begin
  reset = 1; we = 0; addr = 0; wdata = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: outReg", outReg, 8'h00)
  we = 1; addr = 8'h05; wdata = 8'h33;
  @(posedge clk); #1
  we = 0; #1 `CHECK("wrote 33 to address 05: read 05", rdata, 8'h33)
  we = 1; addr = 8'h85; wdata = 8'h99;
  @(posedge clk); #1
  we = 0; #1
  `CHECK("wrote 99 to address 85: outReg", outReg, 8'h99)
  addr = 8'h05; #1
  `CHECK("wrote 99 to address 85: Mem[5] still 33", rdata, 8'h33)
  we = 1; addr = 8'h7F; wdata = 8'h44;
  @(posedge clk); #1
  we = 0; #1
  `CHECK("wrote 44 to address 7F: read 7F", rdata, 8'h44)
  `CHECK("wrote 44 to address 7F: outReg still 99", outReg, 8'h99)
  addr = 8'hFF; wdata = 8'h11;
  @(posedge clk); #1
  `CHECK("we=0 at address FF: outReg still 99", outReg, 8'h99)
  #2 reset = 1;
  @(posedge clk); #1 reset = 0; addr = 8'h05; #1
  `CHECK("after a second reset: outReg back to 00", outReg, 8'h00)
  `CHECK("after a second reset: Mem[5] still 33 (memory is not reset)", rdata, 8'h33)
  $finish;
end
~~~
~~~solution
module datamem(input logic clk, reset, we, input logic [7:0] addr, wdata,
               output logic [7:0] rdata, outReg);
  logic [7:0] mem [127:0];
  always_ff @(posedge clk)
    if (reset) outReg <= 8'h00;
    else if (we) begin
      if (addr[7]) outReg <= wdata;
      else         mem[addr[6:0]] <= wdata;
    end
  assign rdata = mem[addr[6:0]];
endmodule
~~~
```

## Step 4: A program that writes the display

Lecture 12's example program shows 2 on the display. Every register starts at 0. Trace it one edge at a time:

```text
instruction       word               R1   R2   outReg   what the edge does
(after reset)                         0    0     00
MOV R1, +1        1 01 xx xx 0 11     1    0     00     R1 = +1
ADD R1, R1        1 01 01 00 x 01     2    0     00     R1 = 1 + 1
MOV R2, -1        1 10 xx xx 1 11     2   FF     00     R2 = -1 = 0xFF
STORE R1, [R2]    0 01 10 xx x xx     2   FF     02     dataB = FF, bit 7 = 1: outReg = R1
```

Why `MOV R2, -1`? The STORE needs an address with bit 7 set, and 0xFF is the only such number one instruction can make. `MOV R2, +1` would give address 1, and the 2 would go into Mem[1], invisible.

The next block runs your words on a model of SimpleCPU in the check, from all-zero registers and a blank display.

```code
title: Show 0xFF in two words
lang: sv
hint: Press Check. The starter stores R1, which is still 0, so the display shows 00.
hint: After `MOV R2, -1`, R2 holds 0xFF. That is an address with bit 7 set *and* the value you want to show.
hint: `w1 = 10'b0_10_10_00_0_00;` is `STORE R2, [R2]`: R2 is both the data and the address.
Write two instruction words that make the display show 0xFF. `w0` runs first.

~~~starter
module show_ff(output logic [9:0] w0, w1);
  assign w0 = 10'b1_10_00_00_1_11;   // MOV R2, -1
  assign w1 = 10'b0_01_10_00_0_00;   // STORE R1, [R2]
endmodule
~~~
~~~check
logic [9:0] w0, w1, w;
logic [7:0] R [3:0];
logic [7:0] M [127:0];
logic [7:0] a, b, y, res, outReg;
show_ff dut(.w0(w0), .w1(w1));
initial begin
  #1;
  for (int i = 0; i < 4; i++) R[i] = 8'd0;
  outReg = 8'h00;
  for (int k = 0; k < 2; k++) begin
    w = (k == 0) ? w0 : w1;
    a = R[w[8:7]]; b = R[w[6:5]];
    case (w[4:3])
      2'b00: y = a + b;  2'b01: y = a - b;  2'b10: y = a * b;  default: y = a & b;
    endcase
    case (w[1:0])
      2'b00: res = M[b[6:0]];  2'b01: res = y;  2'b10: res = b;  default: res = w[2] ? 8'hFF : 8'h01;
    endcase
    if (w[9]) R[w[8:7]] = res;
    else if (b[7]) outReg = a;
    else M[b[6:0]] = a;
  end
  `CHECK("display (outReg) after your two words", outReg, 8'hFF)
  $finish;
end
~~~
~~~solution
module show_ff(output logic [9:0] w0, w1);
  assign w0 = 10'b1_10_00_00_1_11;   // MOV R2, -1
  assign w1 = 10'b0_10_10_00_0_00;   // STORE R2, [R2]
endmodule
~~~
```

```quiz
From Lab 7 (step 12): "Another useful instruction is called NOP, for no operation. This type of instruction is sometimes to waste time (create a time delay). Does the SimpleCPU design provide for a NOP instruction? If so, how? If not, how would you modify its design?"

- [ ] Yes: any word with wA = 0, since then no register is written. :: With wA = 0 the edge always writes *something*: memory or the output register, at the address in rB. That is a STORE.
- [ ] No: every instruction writes somewhere, so a new switch must turn all writes off. :: Writing a register with the value it already holds changes nothing. That needs no new hardware.
- [x] Yes: `MOV R0, R0` writes R0 with the value it already holds.
- [ ] Yes: `ADD R0, R0`, because adding a register to itself leaves it as it was. :: Only if R0 happens to be 0. With R0 = 3, `ADD R0, R0` makes 6.

> In this design every edge writes something: a register when wA = 1, memory or the output register when wA = 0. So a NOP must be a write that changes nothing. `MOV R0, R0` (`1 00 00 xx x 10`) copies R0 into itself, and so does any `MOV rA, rA`. `AND R0, R0` works too, since R0 & R0 = R0. Lab 7 asks this as a question, so in the lab you would also explain your answer to the TA.
```

## Step 5: Put it together: the whole SimpleCPU

Join everything: register file, ALU, result mux, data memory and output register. The new wiring is the memory's: its address is `dataB`, its write data is `dataA`, its write enable is `~wA`, and its read data feeds mux input `00`.

```text
            +--> dataA ---> alu8 ---> aluY ---------+
 regfile4 --+                                        v
            +--> dataB ---------------------> resultmux --> result --> regfile4 din
                   |                                 ^ mdata
                   +--> addr  datamem  rdata --------+
          dataA -------> wdata          outReg ---> display
          ~wA ---------> we
```

`datamem` already contains the address decoding from Step 2 (its `addr[7]` test), and `regfile4` writes only when wA = 1.

```code
title: SimpleCPU
lang: sv
hint: Press Check. The starter has no memory, so the STORE never reaches the display and the LOAD gives 0.
hint: Add a `datamem` instance with `we = ~instr[9]`, `addr = dataB`, `wdata = dataA`, and feed its `rdata` to the mux's `mdata`.
hint: `datamem dm(.clk(clk), .reset(reset), .we(~instr[9]), .addr(dataB), .wdata(dataA), .rdata(mdata), .outReg(outReg));` and change the mux's `.mdata(8'h00)` to `.mdata(mdata)`.
Finish `simplecpu` (10-bit `instr`, outputs `dataA` and `outReg`) by adding the data memory and output register. The other modules are given and correct.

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

module datamem(input logic clk, reset, we, input logic [7:0] addr, wdata,
               output logic [7:0] rdata, outReg);
  logic [7:0] mem [127:0];
  always_ff @(posedge clk)
    if (reset) outReg <= 8'h00;
    else if (we) begin
      if (addr[7]) outReg <= wdata;
      else         mem[addr[6:0]] <= wdata;
    end
  assign rdata = mem[addr[6:0]];
endmodule

module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] dataB, aluY, result;
  regfile4 rf(.clk(clk), .reset(reset), .wen(instr[9]), .asel(instr[8:7]),
              .bsel(instr[6:5]), .din(result), .qa(dataA), .qb(dataB));
  alu8 u(.a(dataA), .b(dataB), .op(instr[4:3]), .y(aluY));
  resultmux m(.selR(instr[1:0]), .imm(instr[2]), .mdata(8'h00),
              .aluY(aluY), .dataB(dataB), .result(result));
  assign outReg = 8'h00;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [9:0] instr;
logic [7:0] dataA, outReg;
simplecpu dut(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
initial begin
  reset = 1; instr = 10'b1_00_00_00_0_10;
  @(posedge clk); #1 reset = 0;
  instr = 10'b1_01_00_00_0_11; @(posedge clk); #1   // MOV R1, +1
  instr = 10'b1_01_01_00_0_01; @(posedge clk); #1   // ADD R1, R1
  instr = 10'b1_10_00_00_1_11; @(posedge clk); #1   // MOV R2, -1
  `CHECK("before the STORE: display", outReg, 8'h00)
  instr = 10'b0_01_10_00_0_00; @(posedge clk); #1   // STORE R1, [R2]
  `CHECK("Lecture 12 program, after STORE R1, [R2]: display", outReg, 8'h02)
  instr = 10'b1_01_01_00_0_10; #1                    // MOV R1, R1 (look at R1)
  `CHECK("after the STORE: R1 still 2", dataA, 8'h02)
  instr = 10'b1_11_00_00_0_11; @(posedge clk); #1   // MOV R3, +1
  instr = 10'b0_01_11_00_0_00; @(posedge clk); #1   // STORE R1, [R3]
  `CHECK("after STORE R1, [R3] (address 1): display still 02", outReg, 8'h02)
  instr = 10'b1_01_01_00_0_01; @(posedge clk); #1   // ADD R1, R1
  instr = 10'b0_01_10_00_0_00; @(posedge clk); #1   // STORE R1, [R2]
  `CHECK("after ADD R1, R1 and STORE R1, [R2]: display", outReg, 8'h04)
  instr = 10'b1_00_11_00_0_00; @(posedge clk); #1   // LOAD R0, [R3]
  instr = 10'b1_00_00_00_0_10; #1                    // MOV R0, R0 (look at R0)
  `CHECK("after LOAD R0, [R3]: R0 = Mem[1]", dataA, 8'h02)
  instr = 10'b1_11_10_00_0_01; @(posedge clk); #1   // ADD R3, R2 (reads FF on dataB, but wA = 1)
  `CHECK("after ADD R3, R2 (wA=1, dataB=FF): display still 04", outReg, 8'h04)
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

module datamem(input logic clk, reset, we, input logic [7:0] addr, wdata,
               output logic [7:0] rdata, outReg);
  logic [7:0] mem [127:0];
  always_ff @(posedge clk)
    if (reset) outReg <= 8'h00;
    else if (we) begin
      if (addr[7]) outReg <= wdata;
      else         mem[addr[6:0]] <= wdata;
    end
  assign rdata = mem[addr[6:0]];
endmodule

module simplecpu(input logic clk, reset, input logic [9:0] instr,
                 output logic [7:0] dataA, outReg);
  logic [7:0] dataB, aluY, result, mdata;
  regfile4 rf(.clk(clk), .reset(reset), .wen(instr[9]), .asel(instr[8:7]),
              .bsel(instr[6:5]), .din(result), .qa(dataA), .qb(dataB));
  alu8 u(.a(dataA), .b(dataB), .op(instr[4:3]), .y(aluY));
  resultmux m(.selR(instr[1:0]), .imm(instr[2]), .mdata(mdata),
              .aluY(aluY), .dataB(dataB), .result(result));
  datamem dm(.clk(clk), .reset(reset), .we(~instr[9]), .addr(dataB),
             .wdata(dataA), .rdata(mdata), .outReg(outReg));
endmodule
~~~
```

To look at a register, the check now sets `MOV Rk, Rk` and reads `dataA`. It can no longer use wA = 0 as in the earlier lessons: that would be a STORE.

## Recap

- `LOAD rA, [rB]`: rB's value is the address, the memory word comes through mux input `00`, and rA is written. rB survives, so the address can be reused.
- `STORE rA, [rB]`: wA = 0, so no register is written. Memory (or the output register) takes rA at the address in rB. It is the one instruction where rA is a source only.
- Address bit 7 picks the target of a STORE: below 128 the memory, 128 and up the output register shown on the display. Choosing a device by address is address decoding.
- In SimpleCPU every edge writes something, so a NOP is a write that changes nothing, such as `MOV R0, R0`.
- The memory is not reset; registers and the output register are.
