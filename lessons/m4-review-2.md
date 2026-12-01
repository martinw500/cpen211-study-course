# Review: numbers, counters and memories

By the end of this lesson you can encode a fixed-point and a float value by hand, saturate and round a result, predict what a clocked counter and a small memory do, and wire a register file to an ALU so that `rd = rs1 op rs2` happens on a clock edge.

## Step 1: Fixed point and saturation

A fixed-point number is a plain integer with an agreed binary point ([Fixed-point numbers](#/m4-num-1)). In a Q3.5 byte, the top bit is the sign, the next 2 bits are the whole part and the low 5 bits are fractions of 1/32. So the stored byte is the value times 32, as an 8-bit two's complement number. Example: 1.25 x 32 = 40 = `00101000`. Negative values are the same count, negated: -1.25 is `11011000`.

```quiz
Write -3.15625 as a Q3.5 byte (3 bits with the sign, 5 fraction bits). Type it as two hex digits.

= 9B
hint: Multiply by 32 first. 3.15625 x 32 is a whole number.
hint: 3.15625 x 32 = 101. Now negate 101 as an 8-bit number: invert the bits and add 1.

> 3.15625 x 32 = 101 = `01100101`. Negating (invert, add 1) gives `10011011`, which is 9B. As a check, read it back: 9B is -101 as a signed byte, and -101 / 32 = -3.15625.
```

Saturation means that when the true answer does not fit, you output the closest value that does fit, instead of letting it wrap ([Fixed-point arithmetic and saturation](#/m4-num-2)). For a signed subtraction the adder works with `~b`, so overflow happens when `a` and `b` have **different** signs and the result's sign differs from `a`'s. Example in Q4.4: 6.0 - (-3.0) = 9.0 does not fit (the largest is 7.9375), so the answer is `7F`. And -5.0 - 4.0 = -9.0 is below -8, so the answer is `80`.

```code
title: A saturating Q4.4 subtractor
lang: sv
hint: Press Check. The failing rows are the ones where the true difference does not fit in a Q4.4 byte.
hint: Overflow needs `a` and `b` with different sign bits and a result whose sign bit differs from `a`'s. On overflow the answer is `8'h7F` when `a` is positive and `8'h80` when `a` is negative.
hint: `assign ovf = (a[7] ^ b[7]) & (a[7] ^ d[7]);` and `assign y = ovf ? (a[7] ? 8'h80 : 8'h7F) : d;`
Write `sat_sub_q44`: `y` = a - b in Q4.4, but 7.9375 (`8'h7F`) if the true difference is too big, and -8 (`8'h80`) if it is too small. The plain difference `d` is given.

~~~starter
module sat_sub_q44(input logic [7:0] a, b, output logic [7:0] y);
  logic [7:0] d;
  assign d = a - b;
  assign y = d;
endmodule
~~~
~~~check
logic [7:0] a, b, y, e;
int diff, errs = 0;
sat_sub_q44 dut(.a(a), .b(b), .y(y));
initial begin
  a = 8'h60; b = 8'hE8; #1 `CHECK("6.0 - (-1.5): fits", y, 8'h78)
  a = 8'h60; b = 8'hD0; #1 `CHECK("6.0 - (-3.0): too big", y, 8'h7F)
  a = 8'hB0; b = 8'h40; #1 `CHECK("-5.0 - 4.0: too small", y, 8'h80)
  a = 8'hB0; b = 8'hF0; #1 `CHECK("-5.0 - (-1.0): fits", y, 8'hC0)
  a = 8'h20; b = 8'h50; #1 `CHECK("2.0 - 5.0: fits, negative", y, 8'hD0)
  for (int i = 0; i < 65536; i++) begin
    {a, b} = i[15:0];
    diff = $signed(a) - $signed(b);
    if (diff > 127) e = 8'h7F;
    else if (diff < -128) e = 8'h80;
    else e = diff[7:0];
    #1 if (y !== e) errs = errs + 1;
  end
  `CHECK_TRUE("every pair of bytes", errs == 0, "y is wrong for some pair")
  $finish;
end
~~~
~~~solution
module sat_sub_q44(input logic [7:0] a, b, output logic [7:0] y);
  logic [7:0] d;
  logic ovf;
  assign d = a - b;
  assign ovf = (a[7] ^ b[7]) & (a[7] ^ d[7]);
  assign y = ovf ? (a[7] ? 8'h80 : 8'h7F) : d;
endmodule
~~~
```

## Step 2: Floats and rounding

A 32-bit float is `s | eeeeeeee | fffffff...`: a sign bit, an 8-bit exponent stored with a bias of 127, and 23 fraction bits that follow an implied leading 1 ([Floating point: sign, exponent, fraction](#/m4-num-3)). Example: 12.0 = 1.5 x 2^3. The exponent field is 3 + 127 = 130 = `10000010`, and the fraction is `.1` followed by zeros. The bits are `0 10000010 1000...0`, which is `0x41400000`.

```quiz
Write -0.1875 as a 32-bit float. Type the 8 hex digits.

= BE400000
hint: -0.1875 = -3/16. Write 0.1875 as 1.something x 2^k, with k negative.
hint: 0.1875 = 1.5 x 2^-3. The exponent field is -3 + 127 = 124 = `01111100`, the sign is 1 and the fraction is `.1`.

> 0.1875 = 1.5 x 2^-3. The sign bit is 1. The exponent field is 124 = `01111100`. The fraction `.1` is `1000...0`. The 32 bits are `1 01111100 10000000000000000000000`, regrouped as `1011 1110 0100 0000 ...`, which is BE400000.
```

When a result has more bits than fit, hardware rounds. The default is **round to nearest, ties to even**: below the halfway point goes down, above it goes up, and exactly halfway goes to whichever neighbour has an even last bit ([Zero, infinity, NaN, precision and rounding](#/m4-num-4)). Example, with whole numbers: 2.5 goes to 2 (even), 3.5 goes to 4 (even), 2.75 goes to 3. The tie is the case that needs care. In a U4.4 byte, the fraction is the low 4 bits, so "exactly halfway" is a fraction of `1000`.

```code
title: Round a U4.4 value to a whole number
lang: sv
hint: Press Check. The starter rounds every tie up. The failing rows are ties whose whole part is even.
hint: Add 1 when the fraction is above `1000`, or exactly `1000` and the whole part is odd (its lowest bit, `x[4]`, is 1).
hint: `assign inc = (x[3:0] > 4'b1000) | ((x[3:0] == 4'b1000) & x[4]);` then `assign r = {1'b0, x[7:4]} + inc;`
Write `round_ne`: `x` is U4.4 and `r` is `x` rounded to the nearest whole number, ties to even, as a 5-bit number (15.9375 rounds up to 16).

~~~starter
module round_ne(input logic [7:0] x, output logic [4:0] r);
  assign r = {1'b0, x[7:4]} + x[3];
endmodule
~~~
~~~check
logic [7:0] x;
logic [4:0] r;
round_ne dut(.x(x), .r(r));
initial begin
  x = 8'b0010_1000; #1 `CHECK("2.5 (tie, 2 is even)", r, 5'd2)
  x = 8'b0011_1000; #1 `CHECK("3.5 (tie, 3 is odd)", r, 5'd4)
  x = 8'b0000_1000; #1 `CHECK("0.5 (tie, 0 is even)", r, 5'd0)
  x = 8'b0111_0111; #1 `CHECK("7.4375 (below half)", r, 5'd7)
  x = 8'b0111_1001; #1 `CHECK("7.5625 (above half)", r, 5'd8)
  x = 8'b1111_1000; #1 `CHECK("15.5 (tie, 15 is odd)", r, 5'd16)
  x = 8'b1111_1111; #1 `CHECK("15.9375", r, 5'd16)
  $finish;
end
~~~
~~~solution
module round_ne(input logic [7:0] x, output logic [4:0] r);
  logic inc;
  assign inc = (x[3:0] > 4'b1000) | ((x[3:0] == 4'b1000) & x[4]);
  assign r = {1'b0, x[7:4]} + inc;
endmodule
~~~
```

## Step 3: Counters that load and stop

A counter is a register that adds to itself at each edge. Extra inputs decide whether it loads a new value or holds ([Counters and shift registers with a load](#/m4-seq-1)). The test order in the `if` chain is the priority order: reset first, then load, then counting. A counter that counts only on an enable pulse is a clock divider with no new clock ([Counters as clock dividers](#/m4-seq-2)).

```quiz
The clock is 50 MHz. An enable pulse arrives once every 25 clock cycles, and a 4-bit counter adds 1 only when the enable is 1. What is the frequency of the counter's top bit, `q[3]`?

- [x] 125 kHz
- [ ] 2 MHz :: That is the enable rate, 50 MHz / 25. It is how often the counter steps, not how often `q[3]` completes a cycle.
- [ ] 250 kHz :: `q[3]` is low for 8 steps and high for 8 steps, so one full cycle is 16 steps, not 8.
- [ ] 3.125 MHz :: This divides the 50 MHz clock by 16 and forgets the enable. The counter steps only once per 25 cycles.

> The counter steps at 50 MHz / 25 = 2 MHz. Bit 3 changes every 8 steps and so repeats every 16 steps: 2 MHz / 16 = 125 kHz.
```

Now a counter with both a load and an upper limit: it counts up while below `limit`, and holds once it reaches it.

```code
title: A counter with a load and a limit
lang: sv
hint: Press Check. The starter wraps around after 15 and never stops at `limit`.
hint: Keep the order reset, then load, then count. Count only while `q < limit`.
hint: `if (reset) q <= 0; else if (load) q <= d; else if (en & (q < limit)) q <= q + 1;`
Write `lcount`: at each rising edge, if `reset` is 1 then `q` becomes 0. Otherwise, if `load` is 1, `q` becomes `d`. Otherwise, if `en` is 1 and `q` is below `limit`, `q` goes up by 1. Otherwise it holds.

~~~starter
module lcount(input logic clk, reset, load, en, input logic [3:0] d, limit,
              output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset)     q <= 0;
    else if (load) q <= d;
    else if (en)   q <= q + 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, load, en;
logic [3:0] d, limit, q;
lcount dut(.clk(clk), .reset(reset), .load(load), .en(en), .d(d), .limit(limit), .q(q));
initial begin
  reset = 1; load = 0; en = 0; d = 4'd0; limit = 4'd4;
  @(posedge clk); #1 `CHECK("cycle 1, reset: q", q, 4'd0)
  reset = 0; en = 1;
  repeat (3) @(posedge clk); #1 `CHECK("cycle 4, counting: q", q, 4'd3)
  repeat (3) @(posedge clk); #1 `CHECK("cycle 7, limit 4: q holds at 4", q, 4'd4)
  en = 0;
  @(posedge clk); #1 `CHECK("cycle 8, en=0: q holds", q, 4'd4)
  load = 1; d = 4'd9; en = 1;
  @(posedge clk); #1 `CHECK("cycle 9, load d=9 above the limit: q", q, 4'd9)
  load = 0;
  @(posedge clk); #1 `CHECK("cycle 10, q=9 is not below limit 4: q holds", q, 4'd9)
  limit = 4'd15;
  repeat (6) @(posedge clk); #1 `CHECK("cycle 16, limit 15: q stops at 15", q, 4'd15)
  load = 1; d = 4'd2; reset = 1;
  @(posedge clk); #1 `CHECK("cycle 17, reset and load: reset wins", q, 4'd0)
  $finish;
end
~~~
~~~solution
module lcount(input logic clk, reset, load, en, input logic [3:0] d, limit,
              output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset)                  q <= 0;
    else if (load)              q <= d;
    else if (en & (q < limit))  q <= q + 1;
endmodule
~~~
```

## Step 4: Memories

A memory with 2^N words of M bits has N address bits and 2^N x M bits of storage ([Memory arrays: rows, columns and bit cells](#/m4-mem-1)). If you need 100 words, you still need 7 address bits, because 2^6 = 64 is too few, and 7 bits give 128 slots. In SystemVerilog a RAM writes at a clock edge when `we` is 1 and reads with plain wiring ([RAM and ROM in SystemVerilog](#/m4-mem-2)).

```quiz
A ROM must hold 3000 words of 16 bits. A designer builds the smallest array whose size is a power of 2 that holds them. How many address bits does it need, and how many bytes does the array contain?

- [ ] 11 address bits and 6000 bytes :: 11 bits name only 2^11 = 2048 words, which is fewer than 3000. And an array has a power-of-2 number of words, so the size is never exactly 3000 words.
- [x] 12 address bits and 8192 bytes
- [ ] 12 address bits and 6000 bytes :: 12 bits is right, but they name 4096 words, not 3000. All 4096 words exist in the array, whether or not they are filled.
- [ ] 3000 address bits, one per word :: Address bits are a binary number. Each extra bit doubles the number of words, so 12 bits are enough for 4096 words.

> 2^11 = 2048 is too small and 2^12 = 4096 is enough, so 12 address bits. The array holds 4096 words x 16 bits = 65536 bits = 8192 bytes.
```

Memory and a counter combine into a **ring buffer**: a small memory that remembers the last few values pushed into it. A pointer counts which word to write next, and it wraps around, so after 8 pushes the next one overwrites the oldest.

```code
title: A memory that keeps the last 8 values
lang: sv
hint: Press Check. The starter writes every value into word 0, because the write pointer never moves.
hint: When `push` is 1, write `din` at `ptr`, and also add 1 to `ptr`. A 3-bit `ptr` wraps from 7 to 0 by itself.
hint: `else if (push) begin mem[ptr] <= din; ptr <= ptr + 1; end`
Write `ring8`: on a rising edge, `reset` sets `ptr` to 0. Otherwise, if `push` is 1, `din` is written to word `ptr` and `ptr` goes up by 1. The read `rd` is word `ra`, with plain wiring. `reset` does not clear the memory.

~~~starter
module ring8(input logic clk, reset, push, input logic [3:0] din,
             input logic [2:0] ra, output logic [3:0] rd);
  logic [3:0] mem [7:0];
  logic [2:0] ptr;
  assign rd = mem[ra];
  always_ff @(posedge clk)
    if (reset) ptr <= 0;
    else if (push) mem[ptr] <= din;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, push;
logic [3:0] din, rd;
logic [2:0] ra;
ring8 dut(.clk(clk), .reset(reset), .push(push), .din(din), .ra(ra), .rd(rd));
initial begin
  reset = 1; push = 0; din = 4'd0; ra = 3'd0;
  @(posedge clk); #1
  reset = 0; push = 1;
  din = 4'd10; @(posedge clk); #1
  din = 4'd11; @(posedge clk); #1
  din = 4'd12; @(posedge clk); #1
  push = 0; din = 4'd7; @(posedge clk); #1
  ra = 3'd0; #1 `CHECK("word 0 holds the first value", rd, 4'd10)
  ra = 3'd1; #1 `CHECK("word 1 holds the second value", rd, 4'd11)
  ra = 3'd2; #1 `CHECK("word 2 holds the third value (push=0 later wrote nothing)", rd, 4'd12)
  push = 1;
  repeat (5) begin din = din + 4'd1; @(posedge clk); #1 ; end
  ra = 3'd7; #1 `CHECK("8 pushes done: word 7", rd, 4'd12)
  push = 1; din = 4'd1; @(posedge clk); #1
  push = 0;
  ra = 3'd0; #1 `CHECK("9th push wraps and overwrites word 0", rd, 4'd1)
  ra = 3'd1; #1 `CHECK("word 1 is still the 2nd value", rd, 4'd11)
  $finish;
end
~~~
~~~solution
module ring8(input logic clk, reset, push, input logic [3:0] din,
             input logic [2:0] ra, output logic [3:0] rd);
  logic [3:0] mem [7:0];
  logic [2:0] ptr;
  assign rd = mem[ra];
  always_ff @(posedge clk)
    if (reset) ptr <= 0;
    else if (push) begin
      mem[ptr] <= din;
      ptr <= ptr + 1;
    end
endmodule
~~~
```

## Step 5: Put it together: `rd = rs1 op rs2`

A register file with two read ports feeding an ALU, and the ALU's result going back into the register file at the clock edge, is the loop at the heart of every processor. Module 5 builds a CPU around exactly this loop. Here there is no instruction memory and no decoding: the check sets the register numbers and the ALU code directly, one "instruction" per clock cycle.

```text
         +-------------------------+
 rs1 --> asel   regbank     qa ----+--> a ->+-----+
 rs2 --> bsel               qb ----+--> b ->| alu |-- y --+
 rd  --> wsel                      |        +-----+       |
            din <------------ [mux: ld ? imm : y] <--------+
            wen = we         (written at the rising edge)
```

The `regbank` is the one from [Register files](#/m4-mem-3), with register 0 always reading as 0. The `alu` below is the review-1 ALU at 8 bits, with SLT at `101`. A small mux (`ld`) lets a constant `imm` be written into a register, so the check can put values in first. Your job is the wiring: both modules are given.

```code
title: A tiny datapath
lang: sv
hint: Press Check. The starter drives nothing, so every read is 0. Instantiate the `regbank` and the `alu`, and connect them as in the drawing.
hint: The ALU's inputs are the two read ports `qa` and `qb`. The register file's `din` is `ld ? imm : y`. `wsel` is `rd`, `asel` is `rs1`, `bsel` is `rs2`.
hint: `regbank #(.AW(3), .DW(8)) rf(.clk(clk), .wen(we), .wsel(rd), .din(din), .asel(rs1), .bsel(rs2), .qa(qa), .qb(qb));` `alu #(8) u(.a(qa), .b(qb), .alucontrol(op), .result(y));` `assign din = ld ? imm : y;`
Finish `dp8`. Each cycle with `we` = 1 writes register `rd` at the rising edge: the constant `imm` if `ld` is 1, otherwise the ALU result `y` of `qa op qb`. `qa`, `qb` and `y` always show the current reads.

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

module alu #(parameter N = 8)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule

module dp8(input logic clk, we, ld, input logic [7:0] imm,
           input logic [2:0] op, rd, rs1, rs2,
           output logic [7:0] qa, qb, y);
  assign qa = 8'd0;
  assign qb = 8'd0;
  assign y  = 8'd0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic we, ld;
logic [7:0] imm, qa, qb, y;
logic [2:0] op, rd, rs1, rs2;
dp8 dut(.clk(clk), .we(we), .ld(ld), .imm(imm), .op(op), .rd(rd),
        .rs1(rs1), .rs2(rs2), .qa(qa), .qb(qb), .y(y));
initial begin
  we = 1; ld = 1; op = 3'b000; rs1 = 0; rs2 = 0;
  rd = 3'd1; imm = 8'h2C; @(posedge clk); #1
  rd = 3'd2; imm = 8'h13; @(posedge clk); #1
  ld = 0; rd = 3'd3; rs1 = 3'd1; rs2 = 3'd2; op = 3'b000;
  #1 `CHECK("r3 = r1 + r2: y shows 2C + 13 before the edge", y, 8'h3F)
  @(posedge clk); #1
  rd = 3'd4; rs1 = 3'd2; rs2 = 3'd1; op = 3'b001; @(posedge clk); #1
  rd = 3'd5; rs1 = 3'd4; rs2 = 3'd3; op = 3'b101; @(posedge clk); #1
  we = 0; rs1 = 3'd3; rs2 = 3'd4; #1
  `CHECK("r3 = 2C + 13", qa, 8'h3F)
  `CHECK("r4 = r2 - r1 = 13 - 2C", qb, 8'hE7)
  rs1 = 3'd5; rs2 = 3'd1; #1
  `CHECK("r5 = r4 < r3 signed (-25 < 63)", qa, 8'h01)
  `CHECK("r1 still holds 2C", qb, 8'h2C)
  we = 1; rd = 3'd1; rs1 = 3'd1; rs2 = 3'd1; op = 3'b000; @(posedge clk); #1
  we = 0; #1 `CHECK("r1 = r1 + r1: 2C + 2C", qa, 8'h58)
  we = 1; ld = 1; rd = 3'd0; imm = 8'hFF; @(posedge clk); #1
  ld = 0; rd = 3'd6; rs1 = 3'd0; rs2 = 3'd2; op = 3'b000; @(posedge clk); #1
  we = 0; rs1 = 3'd6; #1 `CHECK("r0 stays 0 after a write of FF, so r6 = 0 + 13", qa, 8'h13)
  rs2 = 3'd0; #1 `CHECK("r0 reads as 0", qb, 8'h00)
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

module alu #(parameter N = 8)
  (input logic [N-1:0] a, b, input logic [2:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  logic v;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  assign v = ~alucontrol[1] & (a[N-1] ^ sum[N-1]) & ~(a[N-1] ^ b[N-1] ^ alucontrol[0]);
  always_comb
    case (alucontrol)
      3'b000:  result = sum;
      3'b001:  result = sum;
      3'b010:  result = a & b;
      3'b011:  result = a | b;
      3'b101:  result = {{(N-1){1'b0}}, sum[N-1] ^ v};
      default: result = 0;
    endcase
endmodule

module dp8(input logic clk, we, ld, input logic [7:0] imm,
           input logic [2:0] op, rd, rs1, rs2,
           output logic [7:0] qa, qb, y);
  logic [7:0] din;
  assign din = ld ? imm : y;
  regbank #(.AW(3), .DW(8)) rf(.clk(clk), .wen(we), .wsel(rd), .din(din),
                               .asel(rs1), .bsel(rs2), .qa(qa), .qb(qb));
  alu #(8) u(.a(qa), .b(qb), .alucontrol(op), .result(y));
endmodule
~~~
```

One cycle can read and write the same register, as in `r1 = r1 + r1` in the check above.

```quiz
In one clock cycle the datapath runs `r1 = r1 + r1` with r1 = 0x2C. Why does it give 0x58, and not something garbled by the register changing while the ALU is still reading it?

- [x] The write lands only at the rising edge. Until then both reads show 0x2C, so the ALU adds 0x2C + 0x2C, and r1 changes only after.
- [ ] The ALU is faster than the register, so it finishes before r1 is written. :: Speed is not what protects it. Even a slow ALU is safe, as long as it settles before the next edge ([Setup and hold](#/m3-time-1)).
- [ ] The register file blocks the read while a write is in progress. :: The reads are plain wiring and are never blocked. They simply keep showing the old value until the edge.
- [ ] The ALU would loop, adding again and again, until the next edge stops it. :: The ALU is combinational and has no memory of its own. It shows 0x58 for the inputs it sees, and r1 takes that value only once, at the edge.

> The register file stores its value at the clock edge, and reads are wires from the stored value. During the cycle both reads show 0x2C and the ALU computes 0x58. At the edge 0x58 is stored, and in the next cycle both reads show 0x58 (so `r1 + r1` would now give 0xB0). The same safety makes a counter `q <= q + 1` work.
```

## Recap

- A fixed-point value is the real value times 2^(fraction bits), stored as an integer. A float stores a sign, a biased exponent (127 for 32 bits) and a fraction with an implied leading 1.
- Saturation replaces a wrapped answer with the nearest value that fits. For a subtraction, overflow needs `a` and `b` of different signs. Ties-to-even rounds an exact halfway case to the neighbour with an even last bit.
- A counter's `if` chain is a priority list (reset, load, then count). A counter that steps on an enable pulse divides the clock without making a new clock.
- N address bits name 2^N words, so a memory is sized in powers of 2. A pointer counter plus a RAM makes a ring buffer.
- A register file, an ALU and a write-back at the clock edge give `rd = rs1 op rs2`, one per cycle. Reads show the old value until the edge, which is why `r1 = r1 + r1` is safe.
