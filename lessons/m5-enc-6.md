# The stored program: a whole program in memory

```video
_v7-QM9A6aU | DDCA Ch6 - Part 19: Compiling, Assembling, and Loading Programs · Sarah Harris · 13 min
```

By the end of this lesson you can place a program's instructions at addresses in memory, say which part of memory holds what, and explain how a label turns into the number inside a jump.

## Step 1: A program is numbers in memory

In [SimpleCPU](#/m5-cpu-5) a ROM held the program, and a PC counted through it. A real computer does the same thing with its main memory: the **stored-program** idea is that instructions are ordinary words in memory, stored next to data, and the CPU runs whatever the PC points at. There is no separate "program" box.

Since RISC-V memory is addressed in bytes and each instruction is 4 bytes, the PC goes up by 4 per instruction. Here is a small function loaded at address 0x830:

```text
 address   word         means
 0x830     0xFF010113   addi sp, sp, -16
 0x834     0x00112623   sw   ra, 12(sp)
 0x838     0x00A58533   add  a0, a1, a0
 0x83C     0x00C12083   lw   ra, 12(sp)
 0x840     0x00008067   jr   ra
       PC ---> (0x830 at the start; +4 at each clock edge)
```

The words in memory carry no label that says "instruction". A word is an instruction only because the PC points at it. If the PC pointed at 0xFF010113 in the middle of a table of numbers, the CPU would try to run those numbers as an `addi`.

Now build the fetch half: a PC that starts at 0x830 and a ROM that gives the word at that address. The PC register is given. In the ROM, `pc` is a byte address, so the five words sit at 0x830, 0x834, ... and each `case` item is one of those addresses.

```code
title: Fetch from a stored program
lang: sv
hint: Press Check. The ROM gives 0 for every address.
hint: Use `case (pc)` with the addresses as 32-bit hex numbers: `32'h830`, `32'h834`, and so on.
hint: `32'h830: instr = 32'hFF010113;` then the other four lines, and `default: instr = 32'h0;`
Write the ROM in `fetcher`: it must output the five words above at the addresses shown. The PC (reset to 0x830, then +4 each edge) is done for you.

~~~starter
module fetcher(input logic clk, reset,
               output logic [31:0] pc, instr);
  always_ff @(posedge clk)
    if (reset) pc <= 32'h830;
    else       pc <= pc + 4;

  always_comb
    instr = 32'h0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset = 1;
logic [31:0] pc, instr;
fetcher dut(.clk(clk), .reset(reset), .pc(pc), .instr(instr));
initial begin
  @(posedge clk); #1 reset = 0;
  `CHECK("start: pc", pc, 32'h830)
  `CHECK("start: word", instr, 32'hFF010113)
  @(posedge clk); #1
  `CHECK("edge 2: pc", pc, 32'h834)
  `CHECK("edge 2: word", instr, 32'h00112623)
  @(posedge clk); #1
  `CHECK("edge 3: word", instr, 32'h00A58533)
  @(posedge clk); #1
  `CHECK("edge 4: word", instr, 32'h00C12083)
  @(posedge clk); #1
  `CHECK("edge 5: pc", pc, 32'h840)
  `CHECK("edge 5: word", instr, 32'h00008067)
  $finish;
end
~~~
~~~solution
module fetcher(input logic clk, reset,
               output logic [31:0] pc, instr);
  always_ff @(posedge clk)
    if (reset) pc <= 32'h830;
    else       pc <= pc + 4;

  always_comb
    case (pc)
      32'h830: instr = 32'hFF010113;
      32'h834: instr = 32'h00112623;
      32'h838: instr = 32'h00A58533;
      32'h83C: instr = 32'h00C12083;
      32'h840: instr = 32'h00008067;
      default: instr = 32'h0;
    endcase
endmodule
~~~
```

```quiz
Memory holds the word 0x00A58533 at address 0x838. What makes it an `add` instruction rather than the number 10,847,539?

- [ ] Instructions are stored in a different kind of memory from numbers. :: In this design both live in the same memory, which is the point of a stored program. Only the way each word is used differs.
- [ ] The word has a special marker bit that says it is an instruction. :: No bit marks it. Every 32-bit pattern is a possible number.
- [x] Nothing in the word. It runs as an instruction only when the PC points at it.
- [ ] The assembler records at the start of the program which words are instructions. :: The assembler sorts them into text and data areas, but the CPU never looks at that record while running.

> The CPU treats a word by how it reaches it: through the PC, the word goes to the decoder and is run. Through a `lw`, it goes into a register as a number. The same bits can be either. Programs that load other programs, and bugs that run data as code, both depend on this.
```

## Step 2: Where things sit: the memory map

A program has more than instructions. A running program uses four regions of memory, kept apart so they do not overwrite each other:

```text
 0xFFFFFFFC  +--------------------------------+
             | operating system and I/O       |
 0x80000000  +--------------------------------+
 0x7FFFFFF0  | stack: grows toward lower      |  <- sp starts here
             |   addresses                    |
             |            ...                 |
             | heap: grows toward higher      |
             |   addresses                    |
             +--------------------------------+
             | global data                    |  gp = 0x00013188 points into it
 0x00010000  +--------------------------------+
             | text: the instructions         |
 0x00008534  |   (first instruction)          |  <- PC starts here
             +--------------------------------+
```

The **text** region holds instructions. **Global data** holds variables that live for the whole program; the register `gp` points into it. The **stack** holds a function's saved registers and local values, and grows down. The **heap** holds memory a program asks for while running, and grows up. Because the stack and heap start far apart and grow toward each other, both have room.

These numbers come from the textbook's answer to Exercise 6.45 (Step 4). Other maps pick other numbers: the lecture slide puts the text at 0x00008000 and the global data at 0x10000000, and RARS puts the text at 0x00400000 and the data at 0x10010000. That is why your programs use labels such as `la t0, mydata` and never type an absolute address.

```code
title: Is this address in the text segment?
lang: sv
hint: Press Check. The starter says every address is a hit.
hint: In the segment means at or above `base`, and strictly below `base + size`. The first byte after the segment is not part of it.
hint: `assign hit = (addr >= base) && (addr < base + size);`
Write `intext`: `hit` is 1 when the byte address `addr` is within the segment that starts at `base` and is `size` bytes long.

~~~starter
module intext(input logic [31:0] addr, base, size, output logic hit);
  assign hit = 1'b1;
endmodule
~~~
~~~check
logic [31:0] addr, base, size;
logic hit;
intext dut(.addr(addr), .base(base), .size(size), .hit(hit));
initial begin
  base = 32'h8534; size = 32'd72;
  addr = 32'h8534; #1 `CHECK("first byte 0x8534", hit, 1'b1)
  addr = 32'h8578; #1 `CHECK("last instruction 0x8578", hit, 1'b1)
  addr = 32'h857B; #1 `CHECK("last byte 0x857B", hit, 1'b1)
  addr = 32'h857C; #1 `CHECK("one past the end 0x857C", hit, 1'b0)
  addr = 32'h8533; #1 `CHECK("one before 0x8533", hit, 1'b0)
  addr = 32'h1305C; #1 `CHECK("global g at 0x1305C", hit, 1'b0)
  $finish;
end
~~~
~~~solution
module intext(input logic [31:0] addr, base, size, output logic hit);
  assign hit = (addr >= base) && (addr < base + size);
endmodule
~~~
```

```quiz
RARS loads a program's text at 0x00400000. The textbook example loads its text at 0x8534. A `beq` in that program has the same machine word in both places. Why does it still work?

- [ ] RARS secretly rewrites the word to fit its own addresses when it loads it. :: The word is not rewritten. It is the same bits in both.
- [ ] The CPU ignores the branch field and uses a lookup table instead. :: The CPU adds the stored offset to the PC. No table is involved.
- [ ] Branch words hold the label's absolute address, which both machines share. :: The addresses differ (0x00400000 versus 0x8534). The word holds no absolute address at all.
- [x] A branch stores target minus branch, a distance that is the same anywhere.

> If the whole text moves by some amount, both the branch and its target move by the same amount, so the difference stays put. This is the reason branches and `jal` use PC-relative offsets ([branches](#/m5-enc-4)). Loading a program at a new address needs no fixing of its jumps.
```

## Step 3: From a label to a number: assembler, linker, loader

You write a program in C or assembly with names: labels, functions and variables. The CPU only knows numbers. Three programs turn one into the other:

```text
 C source --compiler--> assembly --assembler--> object file --linker--> executable --loader--> memory
                                                 (words + a        (final addresses)    (PC set)
                                                  symbol table)
```

- The **compiler** turns C into assembly. (Module 6 covers C.)
- The **assembler** turns each assembly line into its word. It also keeps a **symbol table**: a list of names and the addresses they have been given, like `main` at 0x8534. A jump to a label it can already place becomes a number right away.
- The **linker** joins the object files and the library code into one **executable**, settles the final addresses, and fills in the jumps the assembler could not place yet.
- The **loader** is part of the operating system. It copies the text and data into memory, sets `sp` and `gp`, and sets the PC to the start. Then the program runs.

The label `loop` in your source does not exist in the running program. It was turned into a distance, such as the -4 in `bne t0, zero, loop`. The symbol table is a record for the tools. The debugger `gdb` reads it, which is how it can print `main` instead of 0x8534.

A label is also a way to measure code at run time. `la` gives the address of a label, so subtracting two of them gives the number of bytes between them.

```code
title: How many bytes is this code?
lang: riscv
hint: `la` puts a label's address in a register. You need two labels.
hint: Load `blk_start` and `blk_end` addresses into two registers, and subtract the first from the second.
hint: `la t0, blk_start`, `la t1, blk_end`, `sub a0, t1, t0`, `ret`.
The code below has three lines between `blk_start` and `blk_end`, but one of them is a `li` of a big number. Write `sizeof` so it returns the number of bytes between the two labels in `a0`.

~~~starter
sizeof:
  ret

blk_start:
  addi t0, zero, 1
  li t1, 0x12345678
  add t2, t0, t1
blk_end:
  nop
~~~
~~~check
case: sizeof() = 16
  li a0, 0
  call sizeof
expect a0 = 16
case: sizeof() ignores a1
  li a0, 0
  li a1, 77
  call sizeof
expect a0 = 16
expect a1 = 77
~~~
~~~solution
sizeof:
  la t0, blk_start
  la t1, blk_end
  sub a0, t1, t0
  ret

blk_start:
  addi t0, zero, 1
  li t1, 0x12345678
  add t2, t0, t1
blk_end:
  nop
~~~
```

```quiz
During a run of the program, does the CPU read the symbol table to find where `main` or a loop label is?

- [ ] No. The symbol table is the memory map of the stack and the heap. :: The table lists names and addresses of code and data symbols. The stack and heap have no names in it.
- [ ] Yes, each jump looks its label up in the table before it runs. :: That would be a slow lookup on every jump. The jump words already hold plain numbers.
- [ ] Yes, but only for jumps to functions and not for the loops inside them. :: Neither uses the table. Both are plain offsets in the instruction word.
- [x] No. Every label became a number in an instruction. Tools use it.

> The assembler and linker replace every label with an offset or an address, so the running program needs no names. The symbol table stays in the file for the linker and the debugger. That is also why the example above is 16 bytes: three lines became four real instructions, because the big `li` is `lui` plus `addi`.
```

## Step 4: Addresses in a real exercise: DDCA Exercise 6.45

From DDCA Exercise 6.45: "Repeat Exercise 6.44 for the following RISC-V code. Assume that the instructions are placed starting at memory address 0x8534 and that global variables g and h are at memory addresses 0x1305C and 0x13060." The parts of Exercise 6.44 used here: "(a) First, show the instruction address next to each assembly instruction." "(d) How big (how many bytes) are the data and text segments?" "(e) Sketch a memory map showing where data and instructions are stored, similar to Figure 6.34. Be sure to label the values of PC and gp at the beginning of the program." (Figure 6.34 is a map like the one in Step 2.)

```asm
main:      addi sp, sp, -8
           sw   ra, 4(sp)
           sw   s4, 0(sp)
           addi s4, zero, 15
           sw   s4, -300(gp)     # g = 15
           addi a1, zero, 27     # arg1 = 27
           sw   a1, -296(gp)     # h = 27
           lw   a0, -300(gp)     # arg0 = g = 15
           jal  greater
           lw   s4, 0(sp)
           lw   ra, 4(sp)
           addi sp, sp, 8
           jr   ra
greater:   blt  a1, a0, isGreater
           addi a0, zero, 0
           jr   ra
isGreater: addi a0, zero, 1
           jr   ra
```

Part (a): each instruction is 4 bytes, so the addresses go 0x8534, 0x8538, 0x853C, and so on. `main` has 13 instructions, so `greater` is at 0x8534 + 13 × 4 = 0x8568. Part (e): the memory map has `PC = 0x8534` at the first instruction of `main` and `gp = 0x13188` in the global data, with `g` at 0x1305C (gp − 300) and `h` at 0x13060 (gp − 296).

```quiz
From DDCA Exercise 6.45 (d): the program has 18 instructions. How many bytes is the text segment? Type a number.

= 72
hint: Each instruction is one 32-bit word.
hint: 18 × 4.

> Each instruction is 4 bytes, and the text segment holds only instructions: 18 × 4 = 72 bytes. The data segment holds `g` and `h`, two 4-byte words, which is 8 bytes.
```

```code
title: The address of a label
lang: sv
hint: Press Check. The starter always gives the start address.
hint: Every instruction before the label adds 4 bytes.
hint: `assign addr = start + 4 * n;`
Write `labeladdr`: `n` is the number of instructions before a label, and `start` is the address of the first instruction. Output the label's address. (For `greater`, n = 13 and for `isGreater` n = 16.)

~~~starter
module labeladdr(input logic [31:0] start, input logic [7:0] n,
                 output logic [31:0] addr);
  assign addr = start;
endmodule
~~~
~~~check
logic [31:0] start, addr;
logic [7:0] n;
labeladdr dut(.start(start), .n(n), .addr(addr));
initial begin
  start = 32'h8534; n = 8'd0;  #1 `CHECK("main", addr, 32'h8534)
  start = 32'h8534; n = 8'd13; #1 `CHECK("greater", addr, 32'h8568)
  start = 32'h8534; n = 8'd16; #1 `CHECK("isGreater", addr, 32'h8574)
  start = 32'h00400000; n = 8'd5; #1 `CHECK("RARS start, n=5", addr, 32'h00400014)
  $finish;
end
~~~
~~~solution
module labeladdr(input logic [31:0] start, input logic [7:0] n,
                 output logic [31:0] addr);
  assign addr = start + 4 * n;
endmodule
~~~
```

## Step 5: Put it together: the linker fills in a jump

When the assembler or linker meets `jal greater` at 0x8554, the symbol table says `greater` is at 0x8568. It subtracts, 0x8568 − 0x8554 = 0x14, and writes that into the J-type word ([jump encoding](#/m5-enc-4)). Build that step: from the address of the `jal`, the target and `rd`, make the word.

```code
title: A tiny linker step
lang: sv
hint: Press Check. The starter writes no offset.
hint: First `off = target - pc`. Then join `{off[20], off[10:1], off[11], off[19:12], rd, 7'b1101111}`.
hint: `logic [31:0] off; assign off = target - pc;` and `assign instr = {off[20], off[10:1], off[11], off[19:12], rd, 7'b1101111};`
Write `linkjal`: from the `jal`'s address `pc`, the label's address `target` and `rd`, output the `jal` word.

~~~starter
module linkjal(input logic [31:0] pc, target,
               input logic [4:0] rd,
               output logic [31:0] instr);
  assign instr = {25'b0, 7'b1101111};
endmodule
~~~
~~~check
logic [31:0] pc, target, instr;
logic [4:0] rd;
linkjal dut(.pc(pc), .target(target), .rd(rd), .instr(instr));
initial begin
  pc = 32'h8554; target = 32'h8568; rd = 5'd1; #1
  `CHECK("jal greater (+0x14)", instr, 32'h014000EF)
  pc = 32'h8000; target = 32'h7FD0; rd = 5'd1; #1
  `CHECK("jal ra, -48", instr, 32'hFD1FF0EF)
  pc = 32'h100; target = 32'hFC; rd = 5'd0; #1
  `CHECK("j back one instruction", instr, 32'hFFDFF06F)
  pc = 32'h1000; target = 32'hA77F8; rd = 5'd1; #1
  `CHECK("jal ra, +0xA67F8", instr, 32'h7F8A60EF)
  pc = 32'h0; target = 32'h800; rd = 5'd1; #1
  `CHECK("jal ra, +0x800", instr, 32'h001000EF)
  pc = 32'h1000; target = 32'h0; rd = 5'd1; #1
  `CHECK("jal ra, -0x1000", instr, 32'h800FF0EF)
  $finish;
end
~~~
~~~solution
module linkjal(input logic [31:0] pc, target,
               input logic [4:0] rd,
               output logic [31:0] instr);
  logic [31:0] off;
  assign off = target - pc;
  assign instr = {off[20], off[10:1], off[11], off[19:12], rd, 7'b1101111};
endmodule
~~~
```

Here is a six-instruction program, assembled with RARS and placed (for this exercise) from address 0x1000:

```text
 0x1000        addi t0, zero, 5
 0x1004  loop: addi t0, t0, -1
 0x1008        bne  t0, zero, loop
 0x100C        beq  a0, zero, out       word 0x00050463
 0x1010        addi a0, a0, 1
 0x1014  out:  ret
```

```quiz
Based on this program: what offset does the assembler put into the `beq a0, zero, out` word? Type the number in decimal.

= 8
hint: The offset is the address of `out` minus the address of the `beq`.
hint: `out` is at 0x1014 and the `beq` is at 0x100C.

> 0x1014 − 0x100C = 8, so the branch skips the one `addi` between them. In the word 0x00050463, bits 11:8 hold 0100, which is 8 shifted right by one (bit 0 is not stored). The text is 6 × 4 = 24 bytes.
```

## Recap

- A program is numbers in memory, and a word is an instruction only because the PC points at it. The PC steps by 4 because each instruction is 4 bytes.
- The memory map: text (instructions), global data (`gp`), heap (grows up), stack (grows down), and the operating system and I/O above 0x80000000. Other machines, such as RARS, use other addresses, so programs use labels.
- The assembler, linker and loader turn labels into numbers: a jump stores target address minus its own address. The symbol table is for tools, not for the running program.
- Addresses come from counting: each instruction is 4 bytes, so a label is `start + 4 × (instructions before it)`.
