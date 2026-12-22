# The whole course on one page

This module reviews all of CPEN 211 briefly. This first lesson shows how the seven modules stack on top of each other. The next seven lessons each go over one module's core ideas in a few minutes, with links back to the full lessons whenever something feels shaky.

## Step 1: The ladder

The whole course is one ladder. Each rung is built only out of the rung below it.

```text
C code            count = count + 1;                 Module 6
assembly          lw / addi / sw                     Module 5
machine code      0x00178793                         Module 5
processor         datapath + control unit            Module 7
building blocks   ALU, register file, memory         Module 4
clocked logic     flip-flops, registers, FSMs        Module 3
combinational     gates, muxes, decoders             Module 2
gates             NAND, NOR, NOT                     Module 1
transistors       switches on a wire                 Module 1
```

- **Module 1:** a bit is a voltage on a wire. Transistors are switches, and a few of them make a gate.
- **Module 2:** gates make combinational logic: outputs that depend only on the inputs right now (muxes, decoders, anything from a truth table).
- **Module 3:** a loop through a flip-flop remembers. Registers sample at the clock edge, and an FSM is a register plus logic that picks the next state.
- **Module 4:** the parts a computer needs: adders, an ALU with flags, shifters, number formats, counters and memories.
- **Module 5:** put an ALU, a register file and memory together, and let a stored list of instructions steer them. That is a computer, and assembly is how you write its list.
- **Module 6:** C is a thin layer over that assembly. Devices are just addresses, and interrupts let a device stop the program.
- **Module 7:** how the processor itself is built from Module 4's parts, and three ways to make it fast.

```quiz
The course's first CPU, SimpleCPU, has no memory for its program: for every instruction, a person sets ten switches on the board and presses a key to clock it. Which rung of the ladder did the course add so the computer runs a program by itself?

- [ ] A faster ALU, so that each instruction finished before the key could be pressed again. :: The ALU's speed was never the problem. The CPU still had no way to get the next instruction without the person at the switches.
- [x] An instruction memory for the program, and a program counter that fetches the next word.
- [ ] A bigger register file, so the whole program could be held in registers at the same time. :: Registers hold data, not the program. A program needs its own memory and a counter that walks through it.
- [ ] A control FSM that waits for the key, so each instruction took several clock cycles to run. :: Waiting for a key still needs a person to feed in the instruction. The fix is storing the program and fetching it.

> In SimpleCPU, the person at the switches is the instruction memory and the fetch ([The program counter: fetch, decode, execute](#/m5-cpu-5)). A stored-program computer keeps its words in memory and uses the PC as the address: each edge moves the PC on, and the next word appears by itself. A branch is just the PC loading a different address.
```

## Step 2: One line of C, all the way down

Follow `count = count + 1;` (with `count` a global `int`) down the whole ladder.

1. **C to assembly** ([Compiled loops and pointers](#/m6-asm-1)): `count` lives in memory, so the compiler loads it, adds, and stores it back.
   ```asm
   la   a4, count      # a4 = address of count
   lw   a5, 0(a4)      # a5 = count
   addi a5, a5, 1      # a5 = a5 + 1
   sw   a5, 0(a4)      # count = a5
   ```
2. **Assembly to machine code** ([I-type and S-type](#/m5-enc-3)): `addi a5, a5, 1` is I-type: imm = 1, rs1 = 15, funct3 = 000, rd = 15, op = 0010011. Put together, that is the word `0x00178793`.
3. **The control unit** ([The main decoder](#/m7-ctrl-1)) reads op = 0010011 and sets RegWrite = 1, ALUSrc = 1 (use the immediate), ImmSrc = 00 (I-type), MemWrite = 0, ResultSrc = 00 (write the ALU's answer). The ALU decoder sees funct3 = 000 and picks add.
4. **The datapath** ([R-type: two new muxes](#/m7-dp-4)): the register file puts a5 on RD1, the extend unit makes 1, the ALU adds them, and the answer waits at the register file's write port.
5. **The adder** ([Full adders and the ripple-carry adder](#/m4-add-1)) is 32 full adders in a row. Each one is an XOR for the sum and a majority gate for the carry.
6. **The gates** ([CMOS NAND and NOR](#/m1-cmos-3)) are pMOS transistors pulling up and nMOS transistors pulling down.
7. **The clock edge** ([Flip-flops in SystemVerilog](#/m3-reg-1)): nothing is stored until the next rising edge. Then a5 and the PC change together, and the next instruction starts.

```quiz
In that trace, the `addi` computes the new value of `count`, but `count` in memory does not change yet. Why not?

- [ ] The ALU's answer only exists for a moment and is lost unless the `sw` catches it in time. :: The answer is kept: the edge that ends the `addi` writes it into `a5`, and the `sw` reads it from there later.
- [ ] Memory writes are delayed until the program ends, so they happen all at once at the very end. :: Each `sw` writes memory at the edge that ends its own cycle. Nothing is saved up for later.
- [x] An `addi` only ever writes a register. Memory changes only when a store instruction like `sw` runs.
- [ ] The `addi` writes memory too, but the new value is hidden until the next `lw` reads it back. :: An `addi` has MemWrite = 0. It cannot touch memory at all.

> RISC-V is a load/store machine ([Memory is a numbered list of bytes](#/m5-mem-1)): arithmetic works only on registers, and the only ways to and from memory are loads and stores. So `count = count + 1` is three instructions: load, add, store. This matters later, when an interrupt lands between the load and the store ([Sharing data with an interrupt](#/m6-irq-6)).
```

## Step 3: Three ideas that come back everywhere

**1. Bits mean nothing by themselves.** `1111 0000` is 240 unsigned, −16 in two's complement, part of an instruction, or a character. The circuit or program that reads the bits decides ([Sign/magnitude: the obvious way](#/m1-sign-1)). That is why there are two kinds of compare (`blt` and `bltu`), two byte loads (`lb` and `lbu`), and two right shifts (`sra` and `srl`).

**2. Combinational logic settles; registers sample at the edge.** Between edges the logic may glitch and wobble. A register looks only at the rising edge, so the logic just has to settle in time ([Synchronous design](#/m3-reg-2)). This one rule gives the setup constraint, the clock speed, the single-cycle processor's 750 ps period, and the pipeline.

**3. Control bits steer data with muxes and decoders.** A mux picks which value goes on; a decoder picks which one thing is switched on. SimpleCPU's switches, the RISC-V control unit, address decoding for devices, and an interrupt handler reading `mcause` are all the same idea: a small code chooses where a big value goes.

```quiz
`t0` holds `0xFFFFFFFF` and `t1` holds `1`. `blt t0, t1, L` branches, but `bltu t0, t1, L` does not. What explains it?

- [ ] One of the two branches has a hardware bug: the same bits must always give the same comparison. :: There is no bug. The same bits really are a different number under each rule.
- [ ] `bltu` ignores the top bit of each register, so it compares `0x7FFFFFFF` with 1 and finds it larger. :: Unsigned comparisons use all 32 bits. The top bit is just worth +2^31 instead of −2^31.
- [ ] `blt` compares the registers as text characters, and `bltu` compares them as plain binary numbers. :: Neither instruction knows about characters. Both compare the bits as numbers, using different rules.
- [x] `blt` reads both as signed, so −1 < 1; `bltu` reads them as unsigned, where −1 is huge.

> The register holds 32 wires, nothing more. The instruction you choose decides the reading ([Less than: signed and unsigned comparisons](#/m5-br-2)). In hardware, signed less-than is N XOR V from a subtraction, and unsigned less-than is "no carry out" ([Comparing with flags, and SLT](#/m4-alu-4)).
```

```quiz
Which pair below is *not* an example of the third idea, a small code steering a big value?

- [ ] The ALUSrc bit choosing whether the ALU's second input is a register or the immediate. :: That is exactly the idea: one control bit drives a 32-bit 2:1 mux.
- [ ] Address bits choosing whether a store goes to RAM or to the LED register on the board. :: That is the idea too: an address decoder turns on one device's write enable.
- [x] Two's complement, which makes the top bit of a 4-bit number weigh −8, rather than +8.
- [ ] The `selR` switches in SimpleCPU choosing what value is written into the register rA. :: SimpleCPU's result mux is the first place the course does this.

> Two's complement is about what bits *mean* (idea 1), not about steering. The other three are all a mux or a decoder controlled by a few bits: ALUSrc ([R-type: two new muxes](#/m7-dp-4)), address decoding ([Memory-mapped I/O](#/m6-io-1)) and SimpleCPU's result mux ([More instructions from one mux](#/m5-cpu-2)).
```

## Recap

- The course is a ladder: transistors, gates, combinational logic, registers and FSMs, building blocks, a processor, machine code, assembly, C.
- One C line becomes a few instructions; each instruction is a word; the control unit turns the word into mux selects and write enables; the edge stores the result.
- Three ideas repeat: bits mean what the reader decides; logic settles and registers sample at the edge; control bits steer data with muxes and decoders.
- Next: [Module 1 in brief](#/m9-rev-1).
