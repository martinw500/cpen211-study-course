# Module 7 in brief: microarchitecture

The core ideas of Module 7 in a few minutes: the single-cycle datapath and its control, how long a program takes, the multicycle processor, pipelining, and hazards. Each step links to the full lessons.

## Step 1: The single-cycle datapath

- The **architecture** is the contract (instructions, registers, memory). A **microarchitecture** is one circuit that keeps it ([Architecture, microarchitecture and the state](#/m7-dp-1)).
- A single-cycle processor runs one whole instruction per clock period: the PC gives an address, the instruction memory gives the word, the register file and ALU compute, and the next edge stores the result and the new PC.
- `lw`: read rs1, sign-extend the offset, add in the ALU, read data memory, write to rd ([lw through the datapath](#/m7-dp-2)). `sw` adds MemWrite and the S-type immediate ([sw](#/m7-dp-3)).
- Muxes let instructions share the datapath: **ALUSrc** picks a register or the immediate; **ResultSrc** picks the ALU or memory ([R-type: two new muxes](#/m7-dp-4)).
- `beq` subtracts (Zero = 1 means equal) while a second adder computes PC + offset. **PCSrc = Branch AND Zero** picks the next PC ([beq: choosing the next PC](#/m7-dp-5)).

```quiz
Why is the next-PC select `PCSrc = Branch & Zero`, and not just `Zero`?

- [ ] `Zero` is only valid during a `beq`, and for other instructions it reads `x`, so it has to be masked off. :: The ALU always produces a real Zero. The problem is that it is often legitimately 1.
- [x] Any instruction whose ALU result is 0 sets Zero, such as `sub t0, t1, t1`. Without Branch, it would jump.
- [ ] `Branch` adds a cycle of delay, so that the PC doesn't change until the `beq` has had time to finish. :: It's an AND gate, not a delay. Everything happens in the one cycle.
- [ ] `Zero` alone would make `beq` jump when the registers *differ*, so `Branch` flips it the right way round. :: Zero = 1 means equal, which is when `beq` should jump. Branch doesn't flip anything.

> Zero says "the ALU's result is 0"; Branch says "this instruction is a branch". Only both together mean "take the branch". Branch alone would jump even when the registers differ ([beq: choosing the next PC](#/m7-dp-5)).
```

## Step 2: Single-cycle control and speed

- The **control unit** is combinational. The **main decoder** turns the opcode into mux selects and write enables, plus a 2-bit ALUOp; the **ALU decoder** turns ALUOp and funct3 into ALUControl ([The main decoder](#/m7-ctrl-1), [The ALU decoder](#/m7-ctrl-2)).
- Subtract is `funct7b5 AND op5`: in an I-type, bit 30 is part of the immediate, so it can't mean subtract on its own.
- `addi` is just a new row of the table; `jal` adds Jump and writes PC + 4 to rd ([Adding addi and jal](#/m7-ctrl-3)). `riscvtest` checks it all: a correct processor writes 25 to address 100 ([Running a program](#/m7-ctrl-4)).
- **Execution time = instructions × CPI × Tc** ([How long does a program take?](#/m7-ctrl-5)). Single-cycle has CPI = 1, but Tc must fit the slowest instruction, `lw`: 750 ps with the course's delays ([The single-cycle critical path](#/m7-ctrl-6)).

```quiz
Processor A runs at 4 GHz with an average CPI of 2.5. Processor B runs at 2.5 GHz with a CPI of 1.2. Both run the same program. Which is faster?

- [ ] A, because 4 GHz is a higher clock frequency, and the frequency is what decides how fast a program runs. :: Frequency is one of three factors. A also needs more cycles per instruction.
- [ ] They tie, because the faster clock of A and the lower CPI of B cancel out exactly for the same program. :: Work it out per instruction: they don't cancel. 0.625 ns is not 0.48 ns.
- [ ] A, because its CPI is higher, so each instruction does more work and the program needs fewer instructions. :: Same program, same instructions. CPI is cycles per instruction, so higher is worse.
- [x] B: each instruction takes 1.2 / 2.5 GHz = 0.48 ns, against A's 2.5 / 4 GHz = 0.625 ns.

> Time per instruction = CPI × Tc = CPI / f. A: 2.5 × 0.25 ns = 0.625 ns. B: 1.2 × 0.4 ns = 0.48 ns. The instruction count is the same, so B wins by about 30% ([How long does a program take?](#/m7-ctrl-5)).
```

## Step 3: The multicycle processor

- The single-cycle machine gives every instruction the `lw` time, and needs two memories and three adders. The **multicycle** processor breaks each instruction into short steps, one slow part per step, and reuses one memory and one ALU ([Why break an instruction into steps?](#/m7-multi-1)).
- Registers between steps (Instr, A, ALUOut, Data, OldPC) hold values from one cycle to the next. `lw` takes 5 cycles ([lw, cycle by cycle](#/m7-multi-2)); `sw` and R-type 4, `beq` 3 ([sw, R-type and beq](#/m7-multi-3)).
- A **control FSM** (Moore) gives each cycle's signals; every instruction starts Fetch, Decode, then branches on the opcode ([The control FSM](#/m7-multi-4), [Adding I-type and jal](#/m7-multi-5)).
- Tc drops to 375 ps, but the average CPI is about 4.12, so a big program is *slower* than single-cycle (155 s against 75 s). The win is cheaper hardware ([Multicycle performance](#/m7-multi-6)).

```quiz
The multicycle clock period (375 ps) is half the single-cycle one (750 ps). Why is the multicycle processor still slower on a typical program?

- [x] An average instruction takes about 4.12 cycles, and 4.12 × 375 ps ≈ 1545 ps, about twice the single-cycle 750 ps.
- [ ] Its control FSM adds an extra cycle of delay to every single instruction, on top of all the real work steps. :: The FSM's states *are* the steps. There is no extra cycle on top of them.
- [ ] It runs more instructions for the same program, because each one is split into several smaller instructions. :: The instructions are the same. Each one just takes several clock cycles.
- [ ] Its single shared memory is slower than the two memories of the single-cycle machine, so it waits longer. :: The memory delay is the same. The cost is the number of cycles per instruction.

> Shorter cycles help only if CPI × Tc goes down. The steps aren't equal (each cycle must fit the slowest step, the memory read), and each cycle pays register overhead, so CPI × Tc rises from 750 ps to about 1545 ps ([Multicycle performance](#/m7-multi-6)).
```

## Step 4: Pipelining

- **Pipelining** overlaps instructions: five stages (Fetch, Decode, Execute, Memory, Writeback), each busy with a different instruction every cycle ([Overlapping instructions](#/m7-pipe-1)).
- Latency gets a little worse, but **throughput** (instructions finished per second) gets much better. Tc is the slowest stage. n instructions take 5 + n − 1 cycles when nothing waits.
- **Pipeline registers** between stages hold each instruction's values. Every signal carries a stage letter: `RdE`, `ALUResultM`, `ResultW` ([Pipeline registers](#/m7-pipe-2)).
- Control signals are decoded once, in Decode, and **travel with their instruction**. The register file write uses `RegWriteW` and `RdW`, from Writeback ([Pipelined control](#/m7-pipe-3)).

```quiz
In the pipelined processor, why must the register file's write address be `RdW` and not `RdD`?

- [ ] `RdD` isn't known until the end of the cycle, so the register file can't use it in time to write. :: `RdD` is known early: it's just bits of the instruction in Decode. It's the wrong instruction's rd.
- [ ] They're the same value: rd doesn't change as an instruction moves, so either copy gives the same address. :: rd travels with its instruction, but `RdD` belongs to a *different*, younger instruction now in Decode.
- [x] In any cycle, Decode holds a younger instruction than Writeback. The result being written belongs to the Writeback one, so its rd must come along with it.
- [ ] The register file is only allowed to read during Decode, so writes have to use a signal from a later stage. :: The register file is written and read in the same cycle (write first half, read second). That's a separate rule.

> Each stage holds a different instruction. A result arriving at Writeback was fetched four cycles ago; the instruction in Decode now is three instructions younger. Using `RdD` would write the right value into the wrong register ([Pipeline registers](#/m7-pipe-2)).
```

## Step 5: Pipeline hazards

- A **data hazard**: an instruction reads a register in Decode before an earlier one has written it in Writeback ([Data hazards](#/m7-haz-1)).
- **Forwarding** sends a result from the Memory or Writeback stage straight back to the ALU inputs, so most hazards cost nothing ([Forwarding](#/m7-haz-2)).
- A `lw` has its data only at the end of Memory, so the next instruction can't get it in time: **stall** one cycle (a bubble) ([The lw stall](#/m7-haz-3)).
- A branch is decided in Execute. The pipeline guesses "not taken" and keeps fetching; a taken branch **flushes** the two wrong instructions, costing 2 cycles ([Control hazards: flushing](#/m7-haz-4)). **Branch prediction** guesses better ([Branch prediction](#/m7-haz-5)).
- Real pipelined CPI is about 1.23, and Tc is 350 ps: 43 s for the program that took 75 s single-cycle ([Pipelined performance](#/m7-haz-6)).

```quiz
Why can forwarding fix `add s1, ...` followed by `sub s2, s1, ...`, but not `lw s1, 0(s0)` followed by `sub s2, s1, ...`?

- [ ] Forwarding only works for R-type instructions, because `lw` results go through memory and can't be forwarded. :: A `lw` result is forwarded too: from Writeback, one cycle after the stall.
- [ ] The `lw` writes `s1` later in the pipeline than the `add` does, in a stage after Writeback. :: Both write in Writeback. The difference is when the value first *exists*.
- [ ] The `sub` reads `s1` earlier after a `lw` than after an `add`, because loads take their operand sooner. :: The `sub` needs `s1` at the start of Execute in both cases. The `lw`'s value just isn't ready yet.
- [x] The `add` result exists at the end of Execute, in time for the `sub`'s Execute. The `lw` value only exists at the end of Memory, one cycle too late.

> Forwarding can't go back in time. An ALU result is ready one stage earlier than a loaded value, so the very next instruction can use it. After a `lw`, the dependent instruction stalls one cycle, then gets the value forwarded from Writeback ([The lw stall](#/m7-haz-3)).
```

## Recap

- Single-cycle: one instruction per clock; muxes (ALUSrc, ResultSrc, PCSrc) share the datapath; Tc = the `lw` path, 750 ps.
- The control unit decodes the opcode into selects and enables; PCSrc = (Branch & Zero) | Jump.
- Time = instructions × CPI × Tc. Frequency alone proves nothing.
- Multicycle: 3 to 5 short cycles per instruction, one memory, slower overall but cheaper.
- Pipelined: five stages overlapped; signals travel with their instruction; Tc = slowest stage.
- Forwarding fixes most data hazards; a used-next `lw` stalls 1; a taken branch flushes 2.
- That's the whole course. Back to [The whole course on one page](#/m9-big-1).
