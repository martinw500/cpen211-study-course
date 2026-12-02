# The program counter: fetch, decode, execute

```video
g_1HyxBzjl0 | Program counter design · Ben Eater · 9 min
```

By the end of this lesson you can replace the person at the switches with a program counter and an instruction memory, name the cycle it runs (fetch, decode, execute), and make a program loop by letting the program counter load a new address.

Ben Eater's computer in the video is a different design from SimpleCPU, but its program counter does the same job.

## Step 1: The program goes into a memory

In [the last lesson](#/m5-cpu-4) you were the instruction memory: you held the list of words and fed one in per clock edge. The instructor's next question in Lecture 12 (Oct 20) was "how does the machine do it?" The answer is two parts you already know:

```text
          +---------+      +----------------+      +-----------+
 clk ---->| counter |-PC-->| instruction    |-10-->| SimpleCPU |
 reset -->|  (+1)   |      | memory (ROM)   | bits | (the same |
          +---------+      +----------------+      |  wires)   |
                                                   +-----------+
```

- The **instruction memory** holds the program: word 0, word 1, word 2, ... Its 10-bit output drives exactly the wires the switches drove.
- The **program counter** (**PC**) is a counter whose value is the address of the word being run. It starts at 0 on reset and adds 1 at every edge, so the next word comes out.

This is the **stored-program** idea. The program is just bits in a memory. The Chapter 6 slides (Lecture 17) put it this way: "To run a new program: No rewiring required. Simply store new program in memory." The same hardware runs any program; only the memory's contents change.

The block below is a complete small computer: a PC, a ROM, and the SimpleCPU from [Programming SimpleCPU](#/m5-cpu-4). Its ROM holds the Lecture 12 program that shows 2. Nobody feeds it words any more: the check only gives it clock edges.

```code
title: New program, same hardware
lang: sv
hint: Press Check. The ROM still holds the program that shows 2.
hint: Change only `program_rom`. One more `ADD R1, R1` before the address is made turns 2 into 4.
hint: Words: `MOV R1,+1` `1_01_00_00_0_11`; `ADD R1,R1` `1_01_01_00_0_01` (twice); `MOV R2,-1` `1_10_00_00_1_11`; `STORE R1,[R2]` `0_01_10_00_0_00`.
Change only `program_rom` so this computer shows 4 on the display. Leave `computer` and `simplecpu` as they are. The check resets it and gives it 10 clock edges.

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

module program_rom(input logic [3:0] addr, output logic [9:0] instr);
  always_comb
    case (addr)
      4'd0:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1
      4'd2:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd3:    instr = 10'b0_01_10_00_0_00;   // STORE R1, [R2]
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule

module computer(input logic clk, reset, output logic [7:0] outReg);
  logic [3:0] pc;
  logic [9:0] instr;
  logic [7:0] dataA;
  always_ff @(posedge clk)
    if (reset) pc <= 4'd0;
    else       pc <= pc + 4'd1;
  program_rom rom(.addr(pc), .instr(instr));
  simplecpu cpu(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [7:0] outReg;
computer dut(.clk(clk), .reset(reset), .outReg(outReg));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("right after reset: PC", dut.pc, 4'd0)
  repeat (10) @(posedge clk);
  #1 `CHECK("after 10 edges: display", outReg, 8'd4)
  `CHECK("after 10 edges: PC counted by itself", dut.pc, 4'd10)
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

module program_rom(input logic [3:0] addr, output logic [9:0] instr);
  always_comb
    case (addr)
      4'd0:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd1:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1   2
      4'd2:    instr = 10'b1_01_01_00_0_01;   // ADD R1, R1   4
      4'd3:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd4:    instr = 10'b0_01_10_00_0_00;   // STORE R1, [R2]
      default: instr = 10'b1_00_00_00_0_10;   // MOV R0, R0 (does nothing)
    endcase
endmodule

module computer(input logic clk, reset, output logic [7:0] outReg);
  logic [3:0] pc;
  logic [9:0] instr;
  logic [7:0] dataA;
  always_ff @(posedge clk)
    if (reset) pc <= 4'd0;
    else       pc <= pc + 4'd1;
  program_rom rom(.addr(pc), .instr(instr));
  simplecpu cpu(.clk(clk), .reset(reset), .instr(instr), .dataA(dataA), .outReg(outReg));
endmodule
~~~
```

```quiz
The computer above runs one program. You now want it to run a different program. What has to change in the hardware?

- [ ] The CPU's wiring, so its decoder recognises the new instructions. :: The CPU has no list of programs it knows. It reacts to whatever 10 bits arrive, the same way for every program.
- [ ] The program counter, so it counts through the new program's addresses. :: The PC just counts 0, 1, 2, ... whatever is stored at those addresses. It doesn't know or care what the words mean.
- [x] Nothing: only the instruction memory's contents change.
- [ ] A new CPU per program, because each program needs its own control bits. :: The control bits *are* the program, and they live in the memory. That is the whole point of a stored program.

> The program is data in a memory. The PC supplies addresses, the memory supplies words, and the CPU obeys the bits. Changing the program means changing the memory's contents and nothing else: "No rewiring required".
```

## Step 2: The PC is a counter with a load

The PC is a counter you know. [Counters and shift registers with a load](#/m4-seq-1) built one that added 4 "like a program counter". SimpleCPU's PC adds 1, because each instruction is one word in its ROM. RISC-V's adds 4, because its addresses count bytes and an instruction is 4 bytes ([Memory is a numbered list of bytes](#/m5-mem-1) explains).

Counting only runs the words in order: straight-line code. To change the order, the PC must sometimes take a new value instead of PC + 1. That is a **load**, and the instruction that asks for it is a **jump**: `JMP 2` means "the next word is word 2". The Lecture 12 slides store the new address as extra bits in each instruction-memory word, next to the CPU's 10 bits:

```text
ROM word:   jmp | target (4 bits) | instr (10 bits for SimpleCPU)
             0      ----             any instruction      next PC = PC + 1
             1      0010             MOV R0, R0          next PC = 2
```

This is a simplified version of the slides' picture. The slides add 7 bits to each word (17 bits in all): 4 for the new address, and 3 that pick *when* to load (never, always, or when a chosen flag is 1). Here one `jmp` bit stands for "always". The jump word's 10 CPU bits still go to the CPU and still run, so a jump word should hold a do-nothing instruction such as `MOV R0, R0`.

A **conditional branch** loads the PC only *sometimes*: when a flag such as Z (zero) or N (negative) from the ALU is 1. That is how a program makes a decision without you. SimpleCPU's flags aren't wired to its PC in this course, so this unit stops at the plain jump. RISC-V's branches arrive in [Labels and branches: if](#/m5-br-1).

```code
title: A PC with a load
lang: sv
hint: Press Check. The starter only counts; it never loads.
hint: Add a branch between reset and the count: if `load` is 1, `pc` gets `target`.
hint: `if (reset) pc <= 4'd0; else if (load) pc <= target; else pc <= pc + 4'd1;`
Write `pc4`: a 4-bit program counter. At each rising edge: `reset` = 1 gives 0; otherwise `load` = 1 gives `target`; otherwise it adds 1 (15 + 1 wraps to 0).

~~~starter
module pc4(input logic clk, reset, load, input logic [3:0] target,
           output logic [3:0] pc);
  always_ff @(posedge clk)
    if (reset) pc <= 4'd0;
    else       pc <= pc + 4'd1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, load;
logic [3:0] target, pc;
pc4 dut(.clk(clk), .reset(reset), .load(load), .target(target), .pc(pc));
initial begin
  reset = 1; load = 0; target = 4'd9;
  @(posedge clk); #1 `CHECK("reset: pc", pc, 4'd0)
  reset = 0;
  @(posedge clk); #1 `CHECK("load=0: pc counts to 1", pc, 4'd1)
  @(posedge clk); #1 `CHECK("load=0: pc counts to 2", pc, 4'd2)
  load = 1;
  @(posedge clk); #1 `CHECK("load=1 target=9: pc", pc, 4'd9)
  load = 0;
  @(posedge clk); #1 `CHECK("load=0: pc counts on from 9", pc, 4'd10)
  load = 1; target = 4'd15;
  @(posedge clk); #1 `CHECK("load=1 target=15: pc", pc, 4'd15)
  load = 0;
  @(posedge clk); #1 `CHECK("load=0 at 15: pc wraps to 0", pc, 4'd0)
  load = 1; target = 4'd6; #2 reset = 1;
  @(posedge clk); #1 `CHECK("reset=1 load=1: reset wins", pc, 4'd0)
  $finish;
end
~~~
~~~solution
module pc4(input logic clk, reset, load, input logic [3:0] target,
           output logic [3:0] pc);
  always_ff @(posedge clk)
    if (reset)     pc <= 4'd0;
    else if (load) pc <= target;
    else           pc <= pc + 4'd1;
endmodule
~~~
```

```quiz
A program's ROM has `jmp` = 1 and `target` = 2 in word 5, and `jmp` = 0 everywhere else. Starting from reset (PC = 0), type the first eight PC values, starting with that 0, with no spaces.

= 01234523
= 0 1 2 3 4 5 2 3
hint: The PC counts 0, 1, 2, ... until it reaches the word with `jmp` = 1.
hint: While word 5 is being run, `load` is 1, so the next edge gives `target` = 2 instead of 6.

> The PC counts 0, 1, 2, 3, 4, 5. While word 5 is on the ROM's output, its `jmp` bit drives `load` = 1, so the next edge loads 2 instead of counting to 6. Then 3, and on round the loop: 2, 3, 4, 5, 2, ... Words 2 to 5 repeat forever.
```

## Step 3: Fetch, decode, execute

Every clock cycle, the computer does the same three things. They have names:

- **Fetch**: the PC's value goes to the instruction memory's address, and the word at that address comes out. (A ROM read: just wires and gates, no clock.)
- **Decode**: the word splits into control signals. In SimpleCPU this is free: `instr[9]` *is* the write enable, `instr[8:7]` *is* selA, and so on.
- **Execute**: the datapath works out the result (register reads, ALU, result mux, memory read), and at the rising edge it is stored. At the **same** edge the PC loads PC + 1 (or a jump target), so the next fetch begins.

A trace of the Lecture 12 program, with the edge at the end of each cycle:

```text
cycle  PC   fetch (word)       decode              execute, stored at the edge
  1    0    1 01 00 00 0 11    write R1, mux = 11  R1 = +1        PC = 1
  2    1    1 01 01 00 0 01    write R1, ALU add   R1 = 1 + 1     PC = 2
  3    2    1 10 00 00 1 11    write R2, mux = 11  R2 = -1 = FF   PC = 3
  4    3    0 01 10 00 0 00    wA = 0: a store     outReg = 2     PC = 4
```

```quiz
Which list gives what happens in one clock cycle, in order?

- [ ] Decode the word, fetch its operands from memory, execute at the edge, then add 1 to the PC. :: Decoding needs a word to decode, so the fetch of the instruction comes first. And the PC changes at the same edge as the store, not after it.
- [x] Fetch the word at the PC, decode it, compute; at the edge, store the result and move the PC.
- [ ] Add 1 to the PC, fetch the word at the new PC, decode it, then execute it at that same edge. :: The PC changes only at the edge. During the cycle it holds the address of the word being run now.
- [ ] Fetch the word at the PC, execute it in the datapath, then decode the result at the edge. :: The control signals must exist before the datapath can do anything. Decoding comes before executing.

> Fetch reads the word at the current PC. Decode turns its bits into control signals. Execute lets the datapath settle, and the rising edge stores the result. The same edge moves the PC on, so the next cycle fetches the next word. Two registers change at that one edge: the destination (or memory) and the PC.
```

## Step 4: From bits to text: the assembler

The 10-bit words are **machine language** (or **machine code**): the bits the hardware runs. People write **assembly language** instead: one line of text per instruction, such as `ADD R3, R2`. An **assembler** is a program that translates each line into its word, one for one. The same text always gives the same bits, and the bits can be translated back.

The instructor in Lecture 12: "No one ever looks at the machine language directly unless you're really crazy." The assembler only translates. It does not run your program. The CPU runs the bits later.

RISC-V works the same way, with 32-bit words instead of 10-bit ones: `add s2, s3, s4` assembles to `0x01498933`. The rest of this module writes RISC-V assembly, and [What the assembler really emits](#/m5-enc-1) looks at the words it becomes.

An assembler for SimpleCPU's ALU instructions is barely more than a concatenation, `{a, b}`, which joins buses side by side with `a` on the left ([Bytes, words and big powers of two](#/m1-num-4)):

```systemverilog
// "MOV rA, +1" -> its word
assign w = {1'b1, ra, 2'b00, 2'b00, 1'b0, 2'b11};
```

```code
title: A one-line assembler
lang: sv
hint: Press Check. The starter puts rB where rA belongs.
hint: The order of the fields is wA, rA, rB, aluOp, imm, selR. For an ALU instruction wA = 1, imm doesn't matter (use 0) and selR = 01.
hint: `assign w = {1'b1, ra, rb, op, 1'b0, 2'b01};`
Write `asm_alu`: given an ALU operation `op` (aluOp: 00 add, 01 sub, 10 mul, 11 and) and two register numbers `ra` and `rb`, output the 10-bit word for `OP Rra, Rrb`. Use 0 for the don't-care imm bit.

~~~starter
module asm_alu(input logic [1:0] op, ra, rb, output logic [9:0] w);
  assign w = {1'b1, rb, ra, op, 1'b0, 2'b01};
endmodule
~~~
~~~check
logic [1:0] op, ra, rb;
logic [9:0] w;
asm_alu dut(.op(op), .ra(ra), .rb(rb), .w(w));
initial begin
  op = 2'b00; ra = 2'd3; rb = 2'd2; #1 `CHECK("ADD R3, R2", w, 10'b1_11_10_00_0_01)
  op = 2'b10; ra = 2'd0; rb = 2'd3; #1 `CHECK("MUL R0, R3", w, 10'b1_00_11_10_0_01)
  op = 2'b01; ra = 2'd1; rb = 2'd0; #1 `CHECK("SUB R1, R0", w, 10'b1_01_00_01_0_01)
  op = 2'b11; ra = 2'd2; rb = 2'd2; #1 `CHECK("AND R2, R2", w, 10'b1_10_10_11_0_01)
  $finish;
end
~~~
~~~solution
module asm_alu(input logic [1:0] op, ra, rb, output logic [9:0] w);
  assign w = {1'b1, ra, rb, op, 1'b0, 2'b01};
endmodule
~~~
```

```quiz
You assemble a program and the assembler prints no errors. What do you know?

- [ ] The program works, because the assembler checked it while running it. :: The assembler never runs the program. It only turns each line into bits.
- [x] Each line became a valid word; the program may still be wrong.
- [ ] The program has already run once, and its results are saved for later. :: Running happens on the CPU, after the words are loaded into the instruction memory.
- [ ] The program can't loop forever, because the assembler checks every loop. :: Translation is line by line. A loop that never ends assembles just as happily as a correct one.

> An assembler is a translator: text in, bits out, one line per word. It catches typing mistakes such as a misspelled instruction, but it has no idea whether your program computes the right thing. You find that out by running it, on the CPU or in a simulator.
```

## Step 5: Put it together: a program that loops

Now the program can repeat itself. The `computer` below has the `pc4` from Step 2, and its ROM gives each word a `jmp` bit and a `target`. A jump word's own 10 CPU bits still run; here they are `MOV R0, R0`, so the jump word does nothing else.

The goal: the display counts 1, 2, 3, ... for as long as the clock runs. In [the last lesson](#/m5-cpu-4) every number cost two more words. With a jump, two words and a jump repeat forever.

```code
title: Count forever
lang: sv
hint: Press Check. The starter shows 1 and then runs off the end of the program, so the PC goes past word 7.
hint: Set up R2 = FF and R1 = +1 once. Then the loop: `ADD R0, R1`, `STORE R0, [R2]`, and a jump word back to the ADD.
hint: Word 4: `begin jmp = 1'b1; target = 4'd2; instr = 10'b1_00_00_00_0_10; end`, with the ADD at word 2 and the STORE at word 3.
Fill `program_rom` so the display shows 1, 2, 3, ... going up by 1 each time, forever. Only the ADD, the STORE and the jump should repeat; the setup words run once. The program must stay within words 0 to 7. Registers start at 0. The check runs 40 clock edges and watches the display and the PC.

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
    jmp = 1'b0;                                       // most words: PC + 1
    target = 4'd0;
    case (addr)
      4'd0:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd1:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd2:    instr = 10'b1_00_01_00_0_01;   // ADD R0, R1
      4'd3:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]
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
logic [7:0] outReg, last;
logic [3:0] maxpc;
int changes, bad;
computer dut(.clk(clk), .reset(reset), .outReg(outReg));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  last = outReg; maxpc = 0; changes = 0; bad = 0;
  repeat (40) begin
    @(posedge clk); #1;
    if (dut.pc > maxpc) maxpc = dut.pc;
    if (outReg !== last) begin
      if (outReg !== last + 8'd1) bad = bad + 1;
      changes = changes + 1; last = outReg;
    end
  end
  `CHECK("display changes that were not +1", bad, 0)
  `CHECK_TRUE("the display changed at least 10 times in 40 edges", changes >= 10, "the display changed fewer than 10 times: is there a jump, and does it go back to the ADD rather than to a setup word?")
  `CHECK_TRUE("the PC stayed within words 0-7", maxpc <= 7, "the PC went past word 7: the program ran off its end instead of jumping back")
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
    jmp = 1'b0;                                       // most words: PC + 1
    target = 4'd0;
    case (addr)
      4'd0:    instr = 10'b1_10_00_00_1_11;   // MOV R2, -1
      4'd1:    instr = 10'b1_01_00_00_0_11;   // MOV R1, +1
      4'd2:    instr = 10'b1_00_01_00_0_01;   // ADD R0, R1      <- loop start
      4'd3:    instr = 10'b0_00_10_00_0_00;   // STORE R0, [R2]
      4'd4:    begin                          // JMP 2
                 jmp = 1'b1; target = 4'd2;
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

Count how this ran: two setup words, then three words per number. In 40 edges the display reaches 13. The person at the switches is gone. From here on the course uses a real instruction set, RISC-V, where the same ideas are bigger: 32 registers, 32-bit words, and branches that test values.

## Recap

- A stored-program computer keeps its program as words in an instruction memory. A new program means new memory contents, not new wiring.
- The program counter holds the address of the word being run. It resets to 0 and adds 1 per edge (SimpleCPU) or 4 (RISC-V, whose addresses count bytes).
- Each cycle: **fetch** the word at the PC, **decode** it into control signals (in SimpleCPU, just wires), **execute** it; the edge stores the result and moves the PC.
- A jump is the PC loading a new address instead of PC + 1. A conditional branch loads it only when a flag says so. That is how a computer repeats and decides by itself.
- Assembly language is the text form of machine code. The assembler translates it line for line; it never runs the program.
