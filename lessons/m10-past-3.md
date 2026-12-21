# Past exam questions: the processor

Real questions from Harvey Mudd's E85 finals and one from Berkeley's EECS 151, about the single-cycle and pipelined processors. They ask you to read and change a processor, which is what Lecture 20 said to expect here.

## Step 1: A program in the pipeline

From the E85 final, Spring 2020: "Consider the 5-stage pipelined RISC-V processor with hazard unit from Chapter 7 running the following program. The first addi instruction is issued on cycle 1." ("Issued" means fetched.)

```asm
      addi t0, zero, 42
      addi t1, zero, 12
      and  t2, t0, t1
      lw   t4, 0(t1)
      add  t5, t4, t4
      beq  zero, zero, else
if:   or   t3, t0, t1
      sub  t3, t3, t0
      beq  zero, zero, done
else: sw   t2, 0(t1)
done:
```

Draw the pipeline diagram first. The processor forwards, stalls one cycle when a `lw` is used by the next instruction, and decides branches in Execute.

```quiz
"On which cycle is t2 written? What value is written to t2?" Type the cycle, then the value in decimal, with a space between them.

= 7 8
hint: The `and` is fetched in cycle 3. Nothing before it makes it wait, because both operands are forwarded.
hint: 42 = 101010 and 12 = 001100. Which bits are 1 in both?

> Fetched in 3, so Decode 4, Execute 5, Memory 6, Writeback 7. 101010 AND 001100 = 001000 = 8.
```

```quiz
"On which cycle is t5 written?" And "On which cycle is MemWrite asserted?" Type both, with a space between them.

= 10 13
hint: The `add t5` needs `t4` from the `lw` right before it, so it loses one cycle.
hint: The `beq` is in Execute in cycle 9, so the `sw` is fetched in cycle 10. MemWrite is 1 while the `sw` is in Memory.

> `add t5`: Fetch 5, Decode 6 and 7 (the stall), Execute 8, Memory 9, Writeback 10. The `beq` waits behind it: Fetch 6 and 7, Decode 8, Execute 9. It is taken, so the two instructions fetched after it are flushed and the `sw` is fetched in 10: Decode 11, Execute 12, Memory 13 ([flushing](#/m7-haz-4)).
```

The whole pipeline diagram (F = Fetch, D = Decode, E = Execute, M = Memory, W = Writeback, ✗ = flushed):

| instruction | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `addi t0, zero, 42` | F | D | E | M | W | | | | | | | | | |
| `addi t1, zero, 12` | | F | D | E | M | W | | | | | | | | |
| `and t2, t0, t1` | | | F | D | E | M | W | | | | | | | |
| `lw t4, 0(t1)` | | | | F | D | E | M | W | | | | | | |
| `add t5, t4, t4` | | | | | F | D | D | E | M | W | | | | |
| `beq zero, zero, else` | | | | | | F | F | D | E | M | W | | | |
| `or t3, t0, t1` | | | | | | | | F | D ✗ | | | | | |
| `sub t3, t3, t0` | | | | | | | | | F ✗ | | | | | |
| `sw t2, 0(t1)` | | | | | | | | | | F | D | E | M | W |

## Step 2: A second one, faster

From the E85 final, Spring 2023. The first instruction is fetched on cycle 1.

```asm
      ori  t0, zero, 4
      lw   s0, 8(t0)
      beq  s0, s0, else
      lw   s0, 12(t0)
else: and  s1, s0, t0
```

| memory address | 0 | 4 | 8 | 12 | 16 |
|---|---|---|---|---|---|
| initial contents | 42 | 69 | 47 | 28 | 32 |

```quiz
"What value is written to s1? On which cycle is s1 written?" Type both, with a space between them.

= 4 11
hint: The first `lw` reads address 4 + 8 = 12. The branch compares s0 with itself.
hint: The `beq` needs s0 from the `lw` right before it, so it stalls one cycle and is in Execute in cycle 6. The `and` at the target is fetched in cycle 7.

> s0 = memory[12] = 28 = 11100, and 11100 AND 00100 = 4. The `beq` goes F3, D4, D5, E6, so the `and` goes F7, D8, E9, M10, W11. The second `lw` is flushed, so s0 stays 28. The `and` had also been fetched once before the branch decided, and that copy is flushed too.
```

```quiz
"What is ALUResultM on cycle 5?" Type the value in decimal.

= 12
hint: The M at the end means: the ALU result of whichever instruction is in Memory during that cycle.
hint: In cycle 5 the first `lw` is in Memory. What did the ALU compute for it?

> The `lw` is fetched in cycle 2, so it is in Memory in cycle 5. Its ALU result is the address 4 + 8 = 12, not the 28 that is being loaded.
```

## Step 3: Adding lbu

From the E85 final, Spring 2023: "Consider modifying the single-cycle RISC-V processor to support the lbu (load byte unsigned) instruction. ... lbu has op = 3 and funct3 = 4. ... Recall that our memory reads out a 32-bit word on RD from the address specified by A[31:2]."

```quiz
What is the least new hardware that makes `lbu` work?

- [ ] A byte-wide data memory beside the word memory, with a mux to choose between them. :: The wanted byte is already in the 32-bit word that the memory reads out.
- [x] A block after RD that picks one byte using A[1:0] and zero-extends it.
- [ ] A new immediate format, so that the offset can name one byte instead of one word. :: `lbu` is I-type like `lw`, and that offset already counts bytes.
- [ ] A second ALU that works out which byte is wanted while the first finds the word address. :: The one address has both answers: A[31:2] picks the word and A[1:0] picks the byte.

> The datapath for `lw` already does nearly everything: read rs1, add the offset, read memory, write rd. Only the last part changes: choose 8 of the 32 bits and fill the upper 24 with zeros.
```

The exam defines that block, a Sub-Word Read (SWR) block: "Byte indicates one of the four bytes within the word, specified by Adr[1:0] with byte 00 being Word[7:0] and byte 11 being Word[31:24]. Similarly, Halfword is one of the two 16-bit halfwords within the word, specified by Adr[1]."

| Ctrl | operation | ReadData |
|---|---|---|
| 000 | lb | SignExt(Byte) |
| 001 | lh | SignExt(Halfword) |
| 010 | lw | RD[31:0] |
| 100 | lbu | ZeroExt(Byte) |
| 101 | lhu | ZeroExt(Halfword) |

```quiz
"Complete the following table to show the ReadData output in hexadecimal, assuming RD[31:0] = 0xAB0042CD." The first row is given: Ctrl 000 with Adr 11 gives FFFFFFAB. Type ReadData for Ctrl 001 with Adr 00, then for Ctrl 100 with Adr 00, then for Ctrl 101 with Adr 10. Use 8 hex digits each, with spaces between them.

= 000042CD 000000CD 0000AB00
hint: Split the word: byte 3 = AB, byte 2 = 00, byte 1 = 42, byte 0 = CD.
hint: Sign extension copies the top bit. 0x42CD starts with a 0 bit, so its upper half becomes 0000.

> `lh` at 00: 42CD starts with 0, so it extends to 000042CD. `lbu` at 00: CD with zeros above. `lhu` at 10: the upper half is AB00, with zeros above. With `lh` that last one would have been FFFFAB00.
```

```code
title: From the E85 final, Spring 2023: the SWR block
lang: sv
hint: Do it in two stages. First pick the byte with Adr and the halfword with Adr[1]. Then extend according to Ctrl.
hint: `b = RD[8*Adr +: 8]` means 8 bits starting at bit 8·Adr. A `case (Adr)` with four rows works just as well.
hint: Sign-extend a byte with `{{24{b[7]}}, b}` and zero-extend it with `{24'b0, b}`. A halfword needs 16 copies.
The exam asks for a circuit. Write it as a module: purely combinational. For any Ctrl that isn't in the table, give 0.

~~~starter
module swr(input  logic [31:0] RD,
           input  logic [1:0]  Adr,
           input  logic [2:0]  Ctrl,
           output logic [31:0] ReadData);
  assign ReadData = RD;
endmodule
~~~
~~~check
logic [31:0] RD, ReadData;
logic [1:0] Adr;
logic [2:0] Ctrl;
swr dut(.RD(RD), .Adr(Adr), .Ctrl(Ctrl), .ReadData(ReadData));
initial begin
  RD = 32'hAB0042CD;
  Ctrl = 3'b000; Adr = 2'b11; #1 `CHECK("lb, Adr 11 (the exam's example)", ReadData, 32'hFFFFFFAB)
  Ctrl = 3'b000; Adr = 2'b01; #1 `CHECK("lb, Adr 01", ReadData, 32'h00000042)
  Ctrl = 3'b000; Adr = 2'b00; #1 `CHECK("lb, Adr 00", ReadData, 32'hFFFFFFCD)
  Ctrl = 3'b001; Adr = 2'b00; #1 `CHECK("lh, Adr 00", ReadData, 32'h000042CD)
  Ctrl = 3'b001; Adr = 2'b10; #1 `CHECK("lh, Adr 10", ReadData, 32'hFFFFAB00)
  Ctrl = 3'b010; Adr = 2'b00; #1 `CHECK("lw, Adr 00", ReadData, 32'hAB0042CD)
  Ctrl = 3'b100; Adr = 2'b00; #1 `CHECK("lbu, Adr 00", ReadData, 32'h000000CD)
  Ctrl = 3'b100; Adr = 2'b11; #1 `CHECK("lbu, Adr 11", ReadData, 32'h000000AB)
  Ctrl = 3'b101; Adr = 2'b10; #1 `CHECK("lhu, Adr 10", ReadData, 32'h0000AB00)
  RD = 32'h12F48056;
  Ctrl = 3'b100; Adr = 2'b10; #1 `CHECK("lbu, another word, Adr 10", ReadData, 32'h000000F4)
  Ctrl = 3'b000; Adr = 2'b10; #1 `CHECK("lb, another word, Adr 10", ReadData, 32'hFFFFFFF4)
  Ctrl = 3'b101; Adr = 2'b00; #1 `CHECK("lhu, another word, Adr 00", ReadData, 32'h00008056)
  Ctrl = 3'b111; #1 `CHECK("Ctrl 111 isn't in the table", ReadData, 32'h0)
  $finish;
end
~~~
~~~solution
module swr(input  logic [31:0] RD,
           input  logic [1:0]  Adr,
           input  logic [2:0]  Ctrl,
           output logic [31:0] ReadData);
  logic [7:0]  b;
  logic [15:0] h;

  assign b = RD[8*Adr +: 8];
  assign h = Adr[1] ? RD[31:16] : RD[15:0];

  always_comb
    case (Ctrl)
      3'b000:  ReadData = {{24{b[7]}}, b};
      3'b001:  ReadData = {{16{h[15]}}, h};
      3'b010:  ReadData = RD;
      3'b100:  ReadData = {24'b0, b};
      3'b101:  ReadData = {16'b0, h};
      default: ReadData = 32'b0;
    endcase
endmodule
~~~
```

```quiz
From the same exam: "Convert lbu to machine language." The instruction is `lbu x2, 96(x0)`. It is I-type: imm[11:0], rs1, funct3, rd, op, with op = 3 and funct3 = 4. Type it as 8 hex digits, without 0x.

= 06004103
= 0x06004103
hint: 96 = 0x060, so the top 12 bits are 0000 0110 0000.
hint: Then rs1 = 00000, funct3 = 100, rd = 00010, op = 0000011.

> 000001100000 00000 100 00010 0000011, regrouped in fours: 0000 0110 0000 0000 0100 0001 0000 0011 = 0x06004103. `lw x2, 96(x0)` is 0x06002103: only funct3 differs.
```

```quiz
The test program for `lbu` ends like this. Before it, mem[96] = 0xFFFFFFF9, x5 = 11 and x3 = 0x44. "Predict what value should be written to memory address 100". Type it in decimal.

~~~asm
lbu  x2, 96(x0)
add  x9, x2, x5
jal  x3, end
addi x2, x0, 1        # skipped by the jump
end:
add  x2, x2, x9
sw   x2, 0x20(x3)     # mem[100]
~~~

= 509
= 0x1FD
hint: `lbu` loads only the lowest byte, 0xF9, with zeros above it. That is a positive number.
hint: x2 = 249, x9 = 249 + 11 = 260, and then x2 = 249 + 260.

> 0xF9 = 249, because `lbu` does not copy the sign. x9 = 260 and x2 = 509 = 0x1FD. With `lw` the same program would have used −7.
```

## Step 4: Unsigned comparison for branches

From the E85 final, Spring 2023: the exam asks for a dedicated branch comparator for `bltu`: "It produces an output LTU if SrcA < SrcB when interpreted as unsigned inputs."

```quiz
The ALU's adder already computes A − B as A + ~B + 1. Which of its signals tells you that A < B as *unsigned* numbers?

- [ ] The sign bit of the result is 1. :: Take A = 0xFFFFFFFF and B = 1. The result 0xFFFFFFFE has sign bit 1, but A is the bigger one.
- [ ] The overflow flag V is 1. :: V is about signed results that don't fit. It says nothing about unsigned size.
- [ ] The result is not zero. :: That only says A and B are different, not which one is smaller.
- [x] The carry out is 0.

> A + ~B + 1 equals A − B + 2³². If A ≥ B the sum reaches 2³² and carries out. If A < B it falls short and there is no carry. So LTU = NOT Cout. Signed less-than needs N XOR V instead ([the flags](#/m4-alu-3)).
```

## Step 5: A broken processor

Based on Problem 3 of Berkeley's EECS 151 final, Fall 2020. In a single-cycle processor, a control signal `PCSel` picks the next PC: 0 means PC + 4, and 1 means the ALU's output, which is the target address for a taken branch. During manufacturing **the two mux inputs were swapped**: PCSel = 0 now selects the ALU's output, and PCSel = 1 selects PC + 4. Everything else works, and registers are still written correctly.

```asm
0x00   li   x10, 4
0x04   addi x11, x10, 16
0x08   beq  x10, x0, 8
0x0C   sw   x11, 40(x10)
0x10   li   x12, 32
0x14   blt  x10, x11, 8
0x18   addi x11, x10, 4
```

```quiz
The PC starts at 0x00. Type the next three values of the PC, in the form `0x04 0x08 0x0C`.

= 0x04 0x14 0x18
= 0x4 0x14 0x18
hint: `li x10, 4` isn't a branch, so PCSel = 0. The broken mux passes the ALU's output. What did the ALU compute?
hint: At 0x04 the ALU computes 4 + 16 = 20. Write that in hex. The instruction found there is a branch. Is it taken?

> `li` computes 4, so the PC goes to 0x04, which looks normal by luck. `addi` computes 20 = 0x14, so the PC jumps to 0x14. There `blt` compares 4 < 20 and is taken, so PCSel = 1, which now selects PC + 4 = 0x18. Ordinary instructions jump to their own results, and taken branches fall through.
```

```quiz
One statement from the same exam: "If the critical path is located in the memory access stage, adding one more stage to form a 5-stage pipeline (F, D, X, M, W) can help increase the clock speed." There, the extra stage comes from splitting Decode + Execute into two. Is the statement true?

- [ ] True. More stages always means a shorter clock period. :: Only if the *slowest* stage gets shorter. Splitting another stage leaves the limit where it was.
- [ ] True. Splitting Decode + Execute gives the memory stage more time. :: Every stage gets the same time: one clock period. Memory still needs as much as before.
- [x] False. The memory stage still sets the clock period.
- [ ] False. Adding a stage makes every instruction wait longer for memory. :: The memory takes the same time as before. The point is that the period can't go below it.

> The clock period must fit the slowest stage. If memory is the slowest, splitting a different stage doesn't change the period. It only adds flip-flop overhead and more hazards.
```

## Recap

- Pipeline questions: draw the diagram, add the one-cycle `lw` stall and the two flushed instructions after a taken branch, then read the answers off it.
- A signal name ending in E, M or W belongs to the instruction in that stage during that cycle.
- "Add an instruction" questions: follow the closest existing instruction (`lw` for `lbu`) and change only what differs.
- "It's broken" questions: work out what each instruction now does, one at a time, and don't assume the program still runs in order.
