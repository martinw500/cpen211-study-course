# RAM and ROM in SystemVerilog

```video
H85sfjE2stU | DDCA Ch5 - Part 16: SystemVerilog Memories · Sarah Harris · 7 min
```

By the end of this lesson you can write a RAM that stores a word on a clock edge and reads it back, a ROM with fixed contents, and trace what a read returns right after a write.

## Step 1: Reading a memory declaration

[Memory arrays](#/m4-mem-1) ended with one line that declares a memory:

```systemverilog
logic [2:0] RAM [255:0];
```

Read it from the name outwards. `[255:0]` after the name means 256 words, and so 8 address bits. `[2:0]` before the name is the width of one word, 3 bits. So this memory holds 256 × 3 = 768 bits. The order is easy to swap by mistake, and the compiler will not warn you. With the numbers swapped you get a different memory, 3 words of 256 bits, and most addresses point at nothing.

To read one word, index the array with the address: `RAM[a]`. If `a` is bigger than the last word, the read gives `x`.

```code
title: Fix a swapped declaration
lang: sv
hint: Press Check. Addresses 8 to 15 read as `x`, because the memory has only 8 words.
hint: The starter says 16 bits wide and 8 words. You want 16 words that are 8 bits wide.
hint: `logic [7:0] sq [15:0];`
This module should hold the squares 0, 1, 4, 9, ... 225 in 16 words of 8 bits each. The declaration has the two sizes the wrong way round. Fix it.

~~~starter
module squares(input logic [3:0] a, output logic [7:0] rd);
  logic [15:0] sq [7:0];
  initial
    for (int i = 0; i < 16; i++)
      sq[i] = i * i;
  assign rd = sq[a];
endmodule
~~~
~~~check
logic [3:0] a;
logic [7:0] rd;
squares dut(.a(a), .rd(rd));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i[3:0]; #1
    `CHECK($sformatf("address %0d", i), rd, 8'(i * i))
  end
  $finish;
end
~~~
~~~solution
module squares(input logic [3:0] a, output logic [7:0] rd);
  logic [7:0] sq [15:0];
  initial
    for (int i = 0; i < 16; i++)
      sq[i] = i * i;
  assign rd = sq[a];
endmodule
~~~
```

```quiz
How many bits does `logic [2:0] RAM [255:0];` hold in total? Type the number.

= 768
hint: How many words are there? And how wide is each one?
hint: 256 words times 3 bits per word.

> There are 256 words (the `[255:0]` after the name) and each is 3 bits wide (the `[2:0]` before it), so 256 x 3 = 768 bits. The address needs 8 bits, because 2^8 = 256.
```

## Step 2: Writing on a clock edge

A **RAM** is a memory you can both read and write. The read is the plain `assign rd = RAM[a];` from last lesson: change `a` and `rd` follows at once, with no clock. The write is different. It must happen at one moment, so the memory stores one new word and nothing else. That is a register that loads on a rising edge, and you already know how to write that:

```systemverilog
always_ff @(posedge clk)
  if (we) RAM[a] <= wd;
```

`we` is the **write enable**, the same idea as the enable in [Enable and reset](#/m3-reg-3). `RAM[a]` is the one word at address `a`, so on an edge with `we = 1` only that word loads `wd`. Every other word keeps its value. The lecture slide for this module writes plain `always`; this course uses `always_ff` ([Flip-flops in SystemVerilog](#/m3-reg-1)).

Trace (rising edges at t = 5, 15, 25):

| time | we | a | wd | what happens |
|---|---|---|---|---|
| t = 1 | 1 | 7 | 101 | inputs set, nothing stored yet |
| t = 5 | 1 | 7 | 101 | edge: RAM[7] gets 101 |
| t = 6 | 0 | 7 | -- | rd = RAM[7] = 101  (read, no clock needed) |

```code
title: A 16 x 4 RAM
lang: sv
hint: Press Check. The starter reads the memory but never writes it.
hint: Add an `always_ff` block that runs at the rising edge of `clk` and stores `wd` when `we` is 1.
hint: `always_ff @(posedge clk) if (we) RAM[a] <= wd;`
Complete `ram16`: add the write. On a rising edge with `we = 1`, the word at address `a` becomes `wd`. The read is already there.

~~~starter
module ram16(input logic clk, we, input logic [3:0] a,
             input logic [3:0] wd, output logic [3:0] rd);
  logic [3:0] RAM [15:0];
  assign rd = RAM[a];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic we; logic [3:0] a, wd, rd;
ram16 dut(.clk(clk), .we(we), .a(a), .wd(wd), .rd(rd));
initial begin
  we = 1; a = 4'd7; wd = 4'd5;
  @(posedge clk); #1 `CHECK("edge 1: wrote 5 at address 7, read address 7", rd, 4'd5)
  a = 4'd2; wd = 4'd9;
  @(posedge clk); #1 `CHECK("edge 2: wrote 9 at address 2, read address 2", rd, 4'd9)
  a = 4'd7; wd = 4'd12; #1 `CHECK("we=1, wd=12 set, no edge yet: address 7 must still hold 5", rd, 4'd5)
  @(posedge clk); #1 `CHECK("edge 3: wrote 12 at address 7", rd, 4'd12)
  we = 0; a = 4'd2; wd = 4'd1;
  @(posedge clk); #1 `CHECK("edge 4: we=0, address 2 must keep 9", rd, 4'd9)
  a = 4'd7; #1 `CHECK("read address 7 later", rd, 4'd12)
  $finish;
end
~~~
~~~solution
module ram16(input logic clk, we, input logic [3:0] a,
             input logic [3:0] wd, output logic [3:0] rd);
  logic [3:0] RAM [15:0];
  always_ff @(posedge clk)
    if (we) RAM[a] <= wd;
  assign rd = RAM[a];
endmodule
~~~
```

Now make the size a parameter, as in [Parameterized modules](#/m2-hier-2): `N` address bits and `M` bits per word. The declaration uses them: the word width is `[M-1:0]` and the number of words is `[(1 << N) - 1:0]` (that is 2^N words, numbered 0 to 2^N − 1).

```code
title: A RAM of any size
lang: sv
hint: Press Check. The starter has the ports but no memory yet.
hint: Declare `logic [M-1:0] RAM [(1 << N) - 1:0];`, then add the read and the write.
hint: Add `always_ff @(posedge clk) if (we) RAM[a] <= wd;` and `assign rd = RAM[a];`.
Write `ram #(N, M)`: a RAM with N address bits and M bits per word, with the same write and read as before.

~~~starter
module ram #(parameter N = 4, M = 8)
            (input logic clk, we, input logic [N-1:0] a,
             input logic [M-1:0] wd, output logic [M-1:0] rd);
  assign rd = '0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic we1, we2;
logic [2:0] a1; logic [4:0] wd1, rd1;
logic [1:0] a2; logic [7:0] wd2, rd2;
ram #(.N(3), .M(5)) u1(.clk(clk), .we(we1), .a(a1), .wd(wd1), .rd(rd1));
ram #(.N(2), .M(8)) u2(.clk(clk), .we(we2), .a(a2), .wd(wd2), .rd(rd2));
initial begin
  we1 = 1; a1 = 3'd5; wd1 = 5'h1B;
  we2 = 1; a2 = 2'd3; wd2 = 8'hC3;
  @(posedge clk); #1
  a1 = 3'd1; wd1 = 5'h0F;
  a2 = 2'd0; wd2 = 8'h3C;
  @(posedge clk); #1
  we1 = 0; we2 = 0;
  a1 = 3'd5; a2 = 2'd3; wd1 = 5'h02; wd2 = 8'h01;
  @(posedge clk); #1
  `CHECK("N=3 M=5: address 5 (the edge with we=0 must not write)", rd1, 5'h1B)
  `CHECK("N=2 M=8: address 3 (the edge with we=0 must not write)", rd2, 8'hC3)
  a1 = 3'd1; a2 = 2'd0; #1
  `CHECK("N=3 M=5: address 1", rd1, 5'h0F)
  `CHECK("N=2 M=8: address 0", rd2, 8'h3C)
  $finish;
end
~~~
~~~solution
module ram #(parameter N = 4, M = 8)
            (input logic clk, we, input logic [N-1:0] a,
             input logic [M-1:0] wd, output logic [M-1:0] rd);
  logic [M-1:0] RAM [(1 << N) - 1:0];
  always_ff @(posedge clk)
    if (we) RAM[a] <= wd;
  assign rd = RAM[a];
endmodule
~~~
```

```quiz
In the RAM above, the rising edge is at t = 15. Just before it, `we = 1`, `a = 7`, `wd = 101`, and `RAM[7]` still holds 000. What does `rd` show at t = 14 and at t = 16?

- [ ] 101 at both times, because `we = 1` already stored the word. :: The word is stored only at the rising edge. Until t = 15 the memory still holds the old word.
- [x] 000 at t = 14 (the old word), and 101 at t = 16 (the new word).
- [ ] 000 at both times, because the new word only appears one whole cycle later. :: The read is plain wiring, so it follows the memory at once. After the edge at t = 15 the word is already there.
- [ ] `x` at t = 14, and 101 at t = 16, because a write erases the old word first. :: A write replaces the word. It never goes through an unknown state. At t = 14 the old word 000 is still stored.

> The write happens at the edge, t = 15. Before it, `rd = RAM[7]` still shows the old word, 000. After it, the same read shows 101. The read is combinational, so there is no extra cycle of delay.
```

## Step 3: What `we = 0` does, and what was never written

If `we` is 0 at the edge, the `if` does not run, so no word changes. That is the whole point of `we`: in most cycles the CPU only wants to read, and must not damage memory by writing.

A second fact is that a memory has no starting contents. In real hardware a RAM powers up holding random bits. The simulator is more honest: a word that was never written reads as `x`. So a check on a RAM should write a word before it reads it, and the one place where an unwritten word is read is to show the `x`.

```code
title: A write that must be ignored
lang: sv
hint: Press Check. The starter writes on every edge, even with `we = 0`.
hint: The write needs a condition. Only write when `we` is 1.
hint: `if (we) RAM[a] <= wd;`
Fix `ram8`. It must store `wd` only when `we` is 1. When `we` is 0, nothing may change.

~~~starter
module ram8(input logic clk, we, input logic [2:0] a,
            input logic [3:0] wd, output logic [3:0] rd);
  logic [3:0] RAM [7:0];
  always_ff @(posedge clk)
    RAM[a] <= wd;
  assign rd = RAM[a];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic we; logic [2:0] a; logic [3:0] wd, rd;
ram8 dut(.clk(clk), .we(we), .a(a), .wd(wd), .rd(rd));
initial begin
  we = 1; a = 3'd1; wd = 4'd6;
  @(posedge clk); #1 `CHECK("edge 1: write 6 at address 1", rd, 4'd6)
  we = 0; wd = 4'd9;
  @(posedge clk); #1 `CHECK("edge 2: we=0, address 1 must keep 6", rd, 4'd6)
  a = 3'd2; #1 `CHECK("address 2 was never written: x", rd, 4'bxxxx)
  @(posedge clk); #1 `CHECK("edge 3: we=0, address 2 must stay unwritten", rd, 4'bxxxx)
  $finish;
end
~~~
~~~solution
module ram8(input logic clk, we, input logic [2:0] a,
            input logic [3:0] wd, output logic [3:0] rd);
  logic [3:0] RAM [7:0];
  always_ff @(posedge clk)
    if (we) RAM[a] <= wd;
  assign rd = RAM[a];
endmodule
~~~
```

```quiz
A test starts the 8-word RAM `ram8`, sets `a = 4` and reads `rd` with no write first. The simulator shows `x`. What does that tell you?

- [x] Nothing is stored at address 4 yet, so its value is unknown.
- [ ] The RAM is broken, because a working memory shows 0 at power-up. :: No memory promises 0 at power-up. Real SRAM and DRAM start with unpredictable bits.
- [ ] The read port is wrong, because `RAM[a]` cannot read before a write. :: The read is fine. It shows what is stored, and nothing has been stored at address 4 yet.
- [ ] Address 4 is past the end of the memory, so it reads `x`. :: `ram8` has 8 words, addresses 0 to 7, so address 4 is inside it. Out of range would be 8 or more.

> The memory starts with no contents, so the simulator shows `x` ("unknown"). A real chip powers up with random bits. Either way, a design must write a word before it depends on reading it, and a check must too.
```

## Step 4: A ROM

A **ROM** (read-only memory) has only the read. Its contents are fixed, so there is no `we`, no write data and no clock. The module is a memory array that is filled once, plus the read:

```systemverilog
logic [3:0] ROM [7:0];
initial begin
  ROM[0] = 4'h0;  ROM[1] = 4'h1;  // ...
end
assign rd = ROM[a];
```

In a real project the contents sit in a text file with one hex number per line, and the line `$readmemh("fib.hex", ROM);` in the `initial` block loads them (Lecture 11 slide 53). The check on this page cannot read a file, so here the `initial` block lists the words.

```code
title: A Fibonacci ROM
lang: sv
hint: Press Check. The starter has the read, but the ROM holds nothing yet.
hint: Fill in an `initial` block. Word `i` holds the i-th Fibonacci number: 0, 1, 1, 2, 3, 5, 8, 13.
hint: `ROM[0] = 4'd0; ROM[1] = 4'd1; ROM[2] = 4'd1; ROM[3] = 4'd2; ROM[4] = 4'd3; ROM[5] = 4'd5; ROM[6] = 4'd8; ROM[7] = 4'd13;`
Write `fibrom`: an 8-word ROM with 4 bits per word. Its words, from address 0 to 7, are 0, 1, 1, 2, 3, 5, 8, 13. It has only an address input and a data output.

~~~starter
module fibrom(input logic [2:0] a, output logic [3:0] rd);
  logic [3:0] ROM [7:0];
  assign rd = ROM[a];
endmodule
~~~
~~~check
logic [2:0] a;
logic [3:0] rd;
fibrom dut(.a(a), .rd(rd));
initial begin
  a = 3'd0; #1 `CHECK("address 0", rd, 4'd0)
  a = 3'd1; #1 `CHECK("address 1", rd, 4'd1)
  a = 3'd2; #1 `CHECK("address 2", rd, 4'd1)
  a = 3'd3; #1 `CHECK("address 3", rd, 4'd2)
  a = 3'd4; #1 `CHECK("address 4", rd, 4'd3)
  a = 3'd5; #1 `CHECK("address 5", rd, 4'd5)
  a = 3'd6; #1 `CHECK("address 6", rd, 4'd8)
  a = 3'd7; #1 `CHECK("address 7", rd, 4'd13)
  $finish;
end
~~~
~~~solution
module fibrom(input logic [2:0] a, output logic [3:0] rd);
  logic [3:0] ROM [7:0];
  initial begin
    ROM[0] = 4'd0;  ROM[1] = 4'd1;  ROM[2] = 4'd1;  ROM[3] = 4'd2;
    ROM[4] = 4'd3;  ROM[5] = 4'd5;  ROM[6] = 4'd8;  ROM[7] = 4'd13;
  end
  assign rd = ROM[a];
endmodule
~~~
```

```quiz
A tiny computer must start running a program the moment its power is switched on. Where should that first program be stored?

- [ ] In a RAM, because the CPU can then rewrite the program whenever it likes. :: A RAM powers up with unknown bits and loses its contents when the power goes off, so the program would not be there at startup.
- [ ] In a RAM that is written by the CPU just before it runs. :: The CPU needs a program to run in order to write that RAM. Something must already be there at power-on.
- [x] In a ROM, whose words are fixed and so are already there at power-on.
- [ ] In a register, because registers are faster than any memory. :: A register is one word, and it also starts with unknown contents. A program needs many words that survive power-off.

> A ROM has its contents built in and keeps them with the power off. That is why 1970s and 80s microprocessors shipped the startup program in ROM. A RAM starts with random bits, and a program stored there would have to be loaded by something else first.
```

## Step 5: Put it together: separate read and write addresses

So far one address `a` served both the read and the write. Often a design wants to read one word while writing a different one in the same cycle. Give the memory two address inputs: `wa` for the write and `ra` for the read. The memory then has **one read port and one write port**. A **port** is an address plus the data that goes with it.

```systemverilog
always_ff @(posedge clk)
  if (we) RAM[wa] <= wd;     // the write port uses wa
assign rd = RAM[ra];         // the read port uses ra
```

The next lesson, [Register files](#/m4-mem-3), adds a second read port to the same idea.

```code
title: A RAM with a read port and a write port
lang: sv
hint: Press Check. The starter uses the write address for the read as well.
hint: The read should use its own address, `ra`.
hint: `assign rd = RAM[ra];` and `if (we) RAM[wa] <= wd;`
Fix `ram2p`: it should write at `wa` when `we` is 1, and read at `ra`. A read at one address must work in the same cycle as a write at another.

~~~starter
module ram2p #(parameter N = 3, M = 8)
              (input logic clk, we, input logic [N-1:0] wa, ra,
               input logic [M-1:0] wd, output logic [M-1:0] rd);
  logic [M-1:0] RAM [(1 << N) - 1:0];
  always_ff @(posedge clk)
    if (we) RAM[wa] <= wd;
  assign rd = RAM[wa];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic we; logic [2:0] wa, ra; logic [7:0] wd, rd;
ram2p dut(.clk(clk), .we(we), .wa(wa), .ra(ra), .wd(wd), .rd(rd));
initial begin
  we = 1; wa = 3'd1; wd = 8'h11; ra = 3'd1;
  @(posedge clk); #1 `CHECK("edge 1: wrote 11 at address 1, read address 1", rd, 8'h11)
  wa = 3'd6; wd = 8'h66;
  @(posedge clk); #1 `CHECK("edge 2: wrote 66 at address 6, still reading address 1", rd, 8'h11)
  we = 0; wd = 8'hEE;
  @(posedge clk); #1
  ra = 3'd6; #1 `CHECK("read address 6 (the edge with we=0 must not write EE)", rd, 8'h66)
  ra = 3'd1; #1 `CHECK("read address 1", rd, 8'h11)
  $finish;
end
~~~
~~~solution
module ram2p #(parameter N = 3, M = 8)
              (input logic clk, we, input logic [N-1:0] wa, ra,
               input logic [M-1:0] wd, output logic [M-1:0] rd);
  logic [M-1:0] RAM [(1 << N) - 1:0];
  always_ff @(posedge clk)
    if (we) RAM[wa] <= wd;
  assign rd = RAM[ra];
endmodule
~~~
```

```quiz
A CPU wants to read the word at address 3 (an input to an addition) while storing the previous result at address 9, in the same clock cycle. Why does the memory need two addresses for that?

- [ ] The read is slower than the write, so it needs its own address. :: Speed is not the reason. The read is only wiring, and it works as soon as its address is stable.
- [ ] Writing at address 9 would erase address 3 unless they are kept apart. :: A write changes only the word it addresses. Address 3 is untouched.
- [x] One address names one row, so a single `a` cannot be 3 and 9 at once.
- [ ] A write needs a clock and a read does not, so each needs a separate address. :: The clock is shared. The reason is that two different rows are used in the same cycle.

> With one address `a`, the read and the write would both go to the same row. Two addresses let the write port pick row 9 while the read port picks row 3 in the same cycle. This is what a CPU needs, and the register file in the next lesson takes it one step further.
```

## Recap

- `logic [2:0] RAM [255:0];` is 256 words of 3 bits: the word width is before the name, the number of words after it.
- A RAM reads with `assign rd = RAM[a];` (no clock) and writes with `always_ff @(posedge clk) if (we) RAM[a] <= wd;`. The word appears right after the edge.
- With `we = 0` nothing is stored. An address that was never written reads as `x` in simulation, and as random bits in a real chip.
- A ROM has only the read. Real projects load it with `$readmemh` from a file; here an `initial` block lists the words.
- One read port and one write port, each with its own address, let a design read one word and write another in the same cycle.
