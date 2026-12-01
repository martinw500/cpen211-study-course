# Memory arrays: rows, columns and bit cells

```video
r787m_IaR1I | SRAM vs DRAM: How SRAM Works? How DRAM Works? · ALL ABOUT ELECTRONICS · 14 min
```

By the end of this lesson you can describe a memory as a grid of words, say how an address picks one row, explain what physically stores a bit in DRAM and in SRAM, and write a small memory array in SystemVerilog.

## Step 1: Depth, width and size

A flip-flop holds one bit ([The D flip-flop](#/m3-mem-3)). A **memory array** holds many bits in a grid. Each **row** is one **word**, and each **column** is one bit of the word. You give the memory an **address** (a binary number), and it gives you the word stored in that row.

Two numbers describe the grid:

- **Depth** is the number of rows (words). With N address bits there are 2^N rows, because N bits can name 2^N different rows.
- **Width** is the number of columns, M bits per word.

The **size** is depth × width = 2^N × M bits. The slide in Lecture 11 (Oct 15) uses 2^2 × 3: two address bits, four words, three bits per word.

```text
Address | Data (3 bits)
  11    |  0 1 0
  10    |  1 0 0     <- the word stored at address 10 is 100
  01    |  1 1 0
  00    |  0 1 1
        |  width = 3
depth = 4 rows,  size = 4 x 3 = 12 bits
```

Address `10` is a *name* for a row, like a house number. It is not stored in the grid. Only the three data bits per row are stored.

SystemVerilog can do the multiplication for you. `1 << N` is 2^N, because shifting a 1 left N places gives 2^N ([Decoders](#/m2-block-3) used `<<` the same way).

```code
title: Depth and size from N and M
lang: sv
hint: Press Check. The starter outputs 0 for both.
hint: The number of words is 2^N, which is `1 << N`. The size is the number of words times M.
hint: `assign words = 1 << N;` and `assign bits = (1 << N) * M;`
Write `memsize`: for N address bits and M bits per word, `words` is the number of rows and `bits` is the total number of bits stored.

~~~starter
module memsize #(parameter N = 2, M = 3)
               (output logic [31:0] words, bits);
  assign words = 0;
  assign bits = 0;
endmodule
~~~
~~~check
logic [31:0] w1, b1, w2, b2, w3, b3;
memsize #(.N(2), .M(3))   u1(.words(w1), .bits(b1));
memsize #(.N(4), .M(8))   u2(.words(w2), .bits(b2));
memsize #(.N(10), .M(32)) u3(.words(w3), .bits(b3));
initial begin
  #1;
  `CHECK("N=2 M=3: words", w1, 32'd4)
  `CHECK("N=2 M=3: bits", b1, 32'd12)
  `CHECK("N=4 M=8: words", w2, 32'd16)
  `CHECK("N=4 M=8: bits", b2, 32'd128)
  `CHECK("N=10 M=32: words", w3, 32'd1024)
  `CHECK("N=10 M=32: bits", b3, 32'd32768)
  $finish;
end
~~~
~~~solution
module memsize #(parameter N = 2, M = 3)
               (output logic [31:0] words, bits);
  assign words = 1 << N;
  assign bits = (1 << N) * M;
endmodule
~~~
```

```quiz
A memory has 10 address bits and 16 columns (16 bits per word). How many bits does it store in total? Type the number.

= 16384
hint: The number of rows is 2^10 = 1024.
hint: Multiply the number of rows by the width: 1024 x 16.

> 10 address bits name 2^10 = 1024 rows. Each row holds 16 bits, so the memory stores 1024 x 16 = 16,384 bits. Doubling the number of address bits would square the rows, not double them. Adding one address bit doubles the rows.
```

## Step 2: Wordlines and bitlines

How does an address pick one row? With a decoder you have already met. An N-bit address goes into an N:2^N decoder ([Decoders](#/m2-block-3)), whose outputs are one-hot: exactly one is 1. Each output runs along one row as a wire called a **wordline**. Only one wordline is HIGH at a time, and it is like an enable for its row: "this row is being read".

Each column has a wire too, the **bitline**. It goes to the data output. A **bit cell** sits at every crossing of a wordline and a bitline. When its wordline is HIGH, the cell puts its bit on the bitline. When its wordline is LOW, the cell is cut off from the bitline (the slides write this as Z, "floating"). One simple way to build this, used in ROMs: each bitline is weakly pulled HIGH, like a spring holding a door shut. A cell holding 0 has a transistor that pulls the bitline LOW when its wordline is HIGH. A cell holding 1 has no transistor, so the bitline stays HIGH.

Trace address `01` in the 4 × 3 array above:

```text
a = 01  ->  decoder  ->  wordline 1 HIGH, wordlines 0, 2, 3 LOW
row 1 holds 110  ->  bitline 2 = 1, bitline 1 = 1, bitline 0 = 0  ->  rd = 110
```

Written as logic: a bitline is 1 when the HIGH wordline belongs to a row that holds a 1 in that column. Because exactly one wordline is HIGH, each output bit is an OR of wordlines, one for each row with a 1 in that column. Take the middle column of the array above. Rows 3, 1 and 0 hold a 1 there, so the middle bit is `wl[3] | wl[1] | wl[0]`.

```code
title: Reading a row from wordlines
lang: sv
hint: Press Check. The starter drives `rd` with 0.
hint: Column by column, find the rows that hold a 1. Bit 2 is 1 in rows 2 and 1. Bit 1 is 1 in rows 3, 1 and 0. Bit 0 is 1 only in row 0.
hint: `assign rd = {wl[2] | wl[1], wl[3] | wl[1] | wl[0], wl[0]};`
Write `readpath`, the array from the slide: the word at address 11 is 010, at 10 is 100, at 01 is 110, at 00 is 011. The decoder is given: it makes the one-hot wordlines `wl`. Drive `rd` by ORing wordlines.

~~~starter
module readpath(input logic [1:0] a, output logic [2:0] rd);
  logic [3:0] wl;                  // wl[i] is 1 when a == i
  assign wl = 4'b0001 << a;
  assign rd = 3'b000;
endmodule
~~~
~~~check
logic [1:0] a;
logic [2:0] rd;
readpath dut(.a(a), .rd(rd));
initial begin
  a = 2'b11; #1 `CHECK("address 11", rd, 3'b010)
  a = 2'b10; #1 `CHECK("address 10", rd, 3'b100)
  a = 2'b01; #1 `CHECK("address 01", rd, 3'b110)
  a = 2'b00; #1 `CHECK("address 00", rd, 3'b011)
  $finish;
end
~~~
~~~solution
module readpath(input logic [1:0] a, output logic [2:0] rd);
  logic [3:0] wl;                  // wl[i] is 1 when a == i
  assign wl = 4'b0001 << a;
  assign rd = {wl[2] | wl[1], wl[3] | wl[1] | wl[0], wl[0]};
endmodule
~~~
```

```quiz
A faulty decoder drives wordlines 1 and 2 HIGH at the same time. Row 1 holds 110 and row 2 holds 001. In the circuit above (bitlines pulled HIGH, a 0 cell pulls its bitline LOW), what does the data output show?

- [ ] 110, because the lower address wins and its row is read. :: Nothing in the array picks a winner. Both rows act on the bitlines at once.
- [ ] 111, because each HIGH row adds its 1s to the bitlines. :: A 1 cell does nothing: it has no transistor. Only 0 cells act, by pulling their bitline LOW.
- [ ] 001, because the higher address wins and its row is read. :: There is no priority in the array either. Both rows act on the bitlines at once.
- [x] 000, because each column has a 0 in one of the two rows.

> A bitline goes LOW if any row whose wordline is HIGH has a 0 in that column. Row 1 has a 0 in bit 0, and row 2 has 0s in bits 2 and 1, so all three bitlines go LOW: 000. That is a word nobody stored. This is why the decoder must be one-hot, with only one wordline HIGH at a time. The OR formula in the code above assumes exactly that.
```

## Step 3: What stores a bit: DRAM and SRAM

The grid does not care what the bit cell is. Two kinds of cell are used in RAM (random access memory, memory you can both read and write).

**DRAM** (dynamic RAM) stores a bit as charge in a tiny **capacitor**, a "bucket" that holds electrons, with one transistor as the door to the bitline. A full bucket is 1, an empty one is 0. Buckets leak, so after a few milliseconds a 1 fades to a 0. So the chip must **refresh** every row: read it and write it back, every few milliseconds. Reading also drains the bucket, so every read must be followed by a write-back.

**SRAM** (static RAM) stores a bit in two cross-coupled inverters: the same loop as the SR latch in [A loop that remembers](#/m3-mem-1). The loop holds its value for as long as there is power, so it needs no refresh. But it takes about six transistors per bit, while DRAM needs one.

The instructor's numbers, from Lecture 11 (Oct 15): SRAM is faster but expensive, so it sits inside the processor in small amounts. DRAM is outside the chip, slower, and roughly 1/20 of the cost per bit.

Here is a model of one DRAM cell. The charge is 0 to 3. A write sets it to 3 (a 1) or 0. Each clock edge leaks one unit. The cell reads as 1 while the charge is at least 2.

```code
title: A leaky DRAM bit and its refresh
lang: sv
hint: Press Check. After a write, the starter never leaks, so the cell reads 1 forever.
hint: Add two branches after the write: refresh (read `q`, write it back as 3 or 0) and leak (lower a nonzero charge by 1).
hint: `else if (refresh) charge <= q ? 2'd3 : 2'd0;` then `else if (charge != 0) charge <= charge - 2'd1;`
Complete `dram_bit`. A write (`we`) loads the charge. If `refresh` is 1 on an edge, rewrite the bit that `q` shows. Otherwise the charge leaks by one each edge until it reaches 0.

~~~starter
module dram_bit(input logic clk, we, d, refresh, output logic q);
  logic [1:0] charge;
  assign q = (charge >= 2'd2);
  always_ff @(posedge clk)
    if (we) charge <= d ? 2'd3 : 2'd0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic we, d, refresh, q;
dram_bit dut(.clk(clk), .we(we), .d(d), .refresh(refresh), .q(q));
initial begin
  we = 1; d = 1; refresh = 0;
  @(posedge clk); #1 `CHECK("edge 1: write 1", q, 1'b1)
  we = 0;
  @(posedge clk); #1 `CHECK("edge 2: charge 2, still a 1", q, 1'b1)
  @(posedge clk); #1 `CHECK("edge 3: charge 1, leaked to a 0", q, 1'b0)
  we = 1; d = 1;
  @(posedge clk); #1 `CHECK("edge 4: write 1 again", q, 1'b1)
  we = 0;
  @(posedge clk); #1 `CHECK("edge 5: charge 2", q, 1'b1)
  refresh = 1;
  @(posedge clk); #1 `CHECK("edge 6: refreshed back to 3", q, 1'b1)
  refresh = 0;
  @(posedge clk); #1 `CHECK("edge 7: charge 2 after the refresh", q, 1'b1)
  @(posedge clk); #1 `CHECK("edge 8: charge 1, leaked again", q, 1'b0)
  @(posedge clk); #1 `CHECK("edge 9: charge 0, empty", q, 1'b0)
  @(posedge clk); #1 `CHECK("edge 10: an empty bucket stays at 0 (no wrap to 3)", q, 1'b0)
  we = 1; d = 0;
  @(posedge clk); #1 `CHECK("edge 11: write 0", q, 1'b0)
  we = 0; refresh = 1;
  @(posedge clk); #1 `CHECK("edge 12: refreshing a 0 keeps a 0", q, 1'b0)
  $finish;
end
~~~
~~~solution
module dram_bit(input logic clk, we, d, refresh, output logic q);
  logic [1:0] charge;
  assign q = (charge >= 2'd2);
  always_ff @(posedge clk)
    if (we) charge <= d ? 2'd3 : 2'd0;
    else if (refresh) charge <= q ? 2'd3 : 2'd0;
    else if (charge != 0) charge <= charge - 2'd1;
endmodule
~~~
```

```quiz
Why is DRAM cheaper per bit than SRAM, yet slower?

- [x] Its cell is one transistor and a capacitor; reads drain it and it needs refresh.
- [ ] Its cell is a loop of two inverters, and the loop is slow to settle after a read. :: That is SRAM's cell. DRAM's cell is a capacitor with one transistor.
- [ ] It never needs refreshing, so each read must wait for the capacitor to leak first. :: DRAM leaks, so it does need refreshing. SRAM is the one that holds its value on its own.
- [ ] Its cells are larger and slower to build, but it holds more per chip. :: A DRAM cell is much smaller than an SRAM cell, which is exactly why it is cheaper and denser.

> A DRAM cell is one transistor and one capacitor, so many more fit on a chip and the cost per bit is low. The price is time: a read drains the capacitor and has to be followed by a write-back, and every row must be refreshed every few milliseconds. SRAM's six-transistor loop holds its value on its own and answers faster, but takes more space.
```

## Step 4: Volatile or not, and why "random access"

Memory is **volatile** if it loses its contents when the power goes off. DRAM and SRAM are both volatile: the capacitor drains and the inverter loop stops. Memory that keeps its contents without power is **non-volatile**. **ROM** (read-only memory) is non-volatile. So is **Flash**, which is what a USB stick or SSD uses; it is slow to write. Old ROMs were written once at the factory, which is why the lecture says ROM was used to ship software that "would boot up and start doing something right away".

The "random" in RAM does not mean the data is unpredictable. It means any word is as easy to reach as any other. Give the address 1000 or the address 3 and the access takes the same time. The opposite is a tape recorder, where reaching the last song means winding past all the others.

```quiz
You unplug a board for a minute and plug it back in. Which memory still holds what it had?

- [ ] The SRAM, because its loop of inverters holds the bit. :: The loop holds a bit only while there is power. Without power, both inverters stop, and the bit is gone.
- [x] The Flash, because its bits stay stored with the power off.
- [ ] The DRAM, because its capacitors keep their charge for a minute. :: The charge leaks away within milliseconds even with power on, so it is gone after a minute without it.
- [ ] All three, since memory is lost only when it is written. :: Contents are lost when power is lost, whether or not anything is written.

> DRAM and SRAM are volatile: they keep a bit only with power. Flash is non-volatile. That is why a computer keeps its files on an SSD (Flash), and loads the working copy into DRAM and SRAM while it runs.
```

```quiz
Why is RAM called "random access" memory?

- [ ] The values it holds are random until they are written. :: That is true of an unwritten RAM, but it is not the reason for the name. The name is about how you reach a word.
- [ ] The bits in each word are shuffled at random to save power. :: Words are stored exactly as written. Nothing is shuffled.
- [ ] The decoder picks a random row; the address is a hint. :: The decoder picks exactly the row the address names. The address is not a hint.
- [x] Any address takes the same time to reach as any other one.

> "Random" means "in any order". Reading address 3 and then address 1000 takes the same time as reading address 3 and then 4, because the decoder goes straight to the row. A tape has to wind past everything in between.
```

## Step 5: Put it together: arrays in SystemVerilog

SystemVerilog describes a memory array with two sizes in the declaration. The word width goes **before** the name, in the usual `[msb:lsb]` form. The number of words goes **after** the name:

```systemverilog
logic [2:0] mem [3:0];     // 4 words ([3:0] after the name), each 3 bits wide
```

You write one word as `mem[2] = 3'b100;` and read one with `mem[a]`, where `a` is the address. Reading is plain wiring: `assign rd = mem[a];`. A memory has no starting contents, so something must fill it. In a simulation, an `initial` block can set each word once at time 0.

```code
title: A 4-word, 3-bit memory array
lang: sv
hint: Press Check. The starter reads a memory but never stores anything in it.
hint: Add four lines in the `initial` block, one per word. For example `mem[0] = 3'b101;`.
hint: Words 0 to 3 are 101, 011, 111, 000. Then `assign rd = mem[a];` reads them.
Write `mem4x3`. Fill `mem` in an `initial` block with these words: address 0 holds 101, address 1 holds 011, address 2 holds 111 and address 3 holds 000. Then read the word at `a` with `assign`.

~~~starter
module mem4x3(input logic [1:0] a, output logic [2:0] rd);
  logic [2:0] mem [3:0];
  assign rd = 3'b000;
endmodule
~~~
~~~check
logic [1:0] a;
logic [2:0] rd;
mem4x3 dut(.a(a), .rd(rd));
initial begin
  a = 2'd0; #1 `CHECK("address 0", rd, 3'b101)
  a = 2'd1; #1 `CHECK("address 1", rd, 3'b011)
  a = 2'd2; #1 `CHECK("address 2", rd, 3'b111)
  a = 2'd3; #1 `CHECK("address 3", rd, 3'b000)
  a = 2'd1; #1 `CHECK("address 1 again (reading does not erase)", rd, 3'b011)
  $finish;
end
~~~
~~~solution
module mem4x3(input logic [1:0] a, output logic [2:0] rd);
  logic [2:0] mem [3:0];
  initial begin
    mem[0] = 3'b101;
    mem[1] = 3'b011;
    mem[2] = 3'b111;
    mem[3] = 3'b000;
  end
  assign rd = mem[a];
endmodule
~~~
```

For a bigger array, writing every word by hand is tedious. A `for` loop in the `initial` block ([Test vectors](#/m2-hier-4) used `for` in a testbench) fills them in one go:

```systemverilog
initial
  for (int i = 0; i < 8; i++)
    mem[i] = i;          // word i holds the number i
```

```code
title: Fill an array with a loop
lang: sv
hint: Press Check. The starter declares the array with the wrong shape and fills nothing.
hint: Eight words that are 6 bits wide: the width `[5:0]` goes before the name, the count `[7:0]` after it.
hint: `logic [5:0] mem [7:0];` and `initial for (int i = 0; i < 8; i++) mem[i] = i * 3;`
Write `triples`: a memory of 8 words, each 6 bits wide, where word i holds `3 * i` (0, 3, 6, ... 21). Fill it with a `for` loop and read it with `assign rd = mem[a];`.

~~~starter
module triples(input logic [2:0] a, output logic [5:0] rd);
  logic [7:0] mem [5:0];
  assign rd = mem[a];
endmodule
~~~
~~~check
logic [2:0] a;
logic [5:0] rd;
triples dut(.a(a), .rd(rd));
initial begin
  for (int i = 0; i < 8; i++) begin
    a = i[2:0]; #1
    `CHECK($sformatf("address %0d", i), rd, 6'(3 * i))
  end
  $finish;
end
~~~
~~~solution
module triples(input logic [2:0] a, output logic [5:0] rd);
  logic [5:0] mem [7:0];
  initial
    for (int i = 0; i < 8; i++)
      mem[i] = i * 3;
  assign rd = mem[a];
endmodule
~~~
```

## Recap

- A memory array has 2^N rows (the depth, one word each) and M columns (the width). Its size is 2^N × M bits.
- An address goes through a decoder. The one HIGH wordline connects its row's bit cells to the bitlines, and the bitlines are the data output.
- DRAM stores a bit as charge on a leaky capacitor (small and cheap, but it must be refreshed and a read drains it). SRAM stores a bit in a loop of inverters (fast, but about six transistors per bit).
- RAM is volatile and loses its contents without power. ROM and Flash are non-volatile. "Random access" means any word is as quick to reach as any other.
- In SystemVerilog: `logic [2:0] mem [3:0];` is 4 words of 3 bits, filled in an `initial` block and read with `assign rd = mem[a];`.
