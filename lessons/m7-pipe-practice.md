# Course practice: pipelining

Questions from the textbook and Lecture 21, plus new ones, on everything in this unit: the five stages, latency and throughput, the pipeline diagram, the pipeline registers, and the control signals that travel with the instruction. Work the diagrams on paper first: one row per instruction, one column per cycle. Instruction k of a program with no waiting is fetched in cycle k and is in Writeback in cycle k + 4.

Two reminders from the unit. Every register that is read is read in Decode (the second half of the cycle). Every register that is written is written in Writeback (the first half of the cycle), by [the register file that writes on the falling edge](#/m7-pipe-2).

## From the course material

### DDCA Exercise 7.29: which registers are written and read in cycle 5

Exercise 7.28 asks: "The pipelined RISC-V processor is running the following code snippet. Which registers are being written and which are being read on the fifth cycle? Recall that the pipelined RISC-V processor has a Hazard Unit. You may assume a memory system that returns the result within one cycle." Exercise 7.29 says "Repeat Exercise 7.28 for the following RISC-V code snippet."

```asm
xor  s1, s2, s3     # s1 = s2 ^ s3
addi s0, s3, -4     # s0 = s3 - 4
lw   s3, 16(s7)     # s3 = memory[s7+16]
sw   s4, 20(s1)     # memory[s1+20] = s4
or   t2, s0, s1     # t2 = s0 | s1
```

The first instruction (`xor`) is fetched in cycle 1, so in cycle 5 the stages hold: `xor` in Writeback, `addi` in Memory, `lw` in Execute, `sw` in Decode and `or` in Fetch.

```quiz
From DDCA Exercise 7.29. Which register is being written in cycle 5? Type the register name.

= s1
hint: Writes happen in the Writeback stage. Which instruction is in W in cycle 5?
hint: The `xor` is in Writeback, and `xor s1, s2, s3` has destination s1.

> The only instruction in Writeback in cycle 5 is `xor s1, s2, s3`, so s1 is the register being written. The `addi` is in Memory and the `lw` in Execute: both write their registers later (cycles 6 and 7, if you extend the diagram).
```

```quiz
From DDCA Exercise 7.29. Which registers are being read in cycle 5? Select all that apply.

- [x] s1, the base address of the `sw`.
- [ ] s2 and s3, the two sources of the `xor`. :: The xor read s2 and s3 in cycle 2, when it was in Decode. In cycle 5 it is writing its result.
- [x] s4, the data the `sw` will store.
- [ ] s7, the base address of the `lw`. :: The lw read s7 in cycle 4, when it was in Decode. Now it is in Execute and already holds the value.
- [ ] s0 and s1, the two sources of the `or`. :: The or is only being fetched in cycle 5. It reads its registers in cycle 6.

> Registers are read only in Decode, so only the `sw` reads in cycle 5: its rs1 (s1) and its rs2 (s4). The textbook solution adds the point that matters: s1 is written (by `xor`, in the first half of the cycle) and read (by `sw`, in the second half) in the same cycle. That is exactly the case the falling-edge register file handles, and no hazard arises.
```

```quiz
From DDCA Exercise 7.29. In cycle 5, `xor` writes s1 and the `sw` reads s1, so the same register is written and read in one cycle. Why does the `sw` still get the new s1 without any extra hardware?

- [ ] A wire carries the `xor` result straight to the `sw`, so the register file is never read. :: This unit's pipeline has no such wire. The `sw` is in Decode and reads the register file like any other instruction.
- [ ] The `sw` reads s1 in the first half of the cycle, before the write in the second half of it. :: It is the other way round. The write is in the first half, and the read in the second.
- [ ] The register file ignores a read of a register that is being written in that same cycle. :: It doesn't ignore reads. A read always returns the stored value, and the early write makes that value the new one.
- [x] The register file writes in the first half, so the second-half `sw` read sees the new s1.

> The register file writes on the falling edge and the `sw` reads in the second half, so the read follows the write inside the same cycle. This is `regfile_neg` from [Pipeline registers](#/m7-pipe-2), and why the solution calls the code hazard-free.
```

### Lecture 21 (Nov 24): what if the next instruction needs the result?

During the lecture a student asked what happens if the next instruction depends on the outcome of the one before it (the recording garbles the question, so this is a paraphrase). The instructor answered with a load: the `lw` "is going to generate its result only after looking it up in memory", and if the next instruction wants that number, "You can't look into the future and bring it back to now." So, he said, "we're going to have to stall": pause the later instruction until the value exists.

```quiz
From Lecture 21 (Nov 24). A `lw x5, 0(x10)` is followed directly by `add x6, x5, x7`. When the `add` is in Decode and reads x5, in which stage is the `lw`, and has it produced its data?

- [x] In Execute, only working out the address. The data arrives two stages later, so the `add` waits.
- [ ] In Writeback, so that its data is ready in the register file and the `add` reads it straight away. :: The lw is one instruction ahead, so when the add is in D the lw is in E, not W.
- [ ] In Memory, so the data has just been read and is ready for the `add` to take it from there. :: The lw is in Memory when the add is in Execute, one cycle later.
- [ ] In Fetch, because the instruction behind it always starts before the one that is ahead of it does. :: The one ahead is always further along. The lw is one stage ahead of the add.

> The `add` is one instruction behind the `lw`, so it is one stage behind. With the `add` in Decode, the `lw` is in Execute: it has computed the address, and the data memory comes next. The data reaches the register file only in Writeback, two cycles after the `add` read it. The pipeline must either wait or pass the value along a shortcut. That problem is called a **hazard**. The next unit takes it apart: [Data hazards](#/m7-haz-1).
```

Lecture 21 also answered a question on overclocking. The clock period is chosen with a safety margin (the instructor's ballpark: about 20%) over the slowest path. Overclocking uses up that margin, and the chip may still seem to work.

## New practice

### A program with no waiting

Based on Figure 7.48's idea, with new registers. None of these five instructions uses a register that an earlier one writes, so nothing has to wait:

```text
 I1  lw  t0, 8(a0)
 I2  add t1, a1, a2
 I3  and t2, a3, a4
 I4  sub t3, a5, a6
 I5  sw  a7, 12(a0)
```

```quiz
In which cycle is `sub` (I4) in the Execute stage? Type the cycle number. (I1 is fetched in cycle 1.)

= 6
hint: I4 is fetched in cycle 4. Execute is the third stage: F, D, E.
hint: Fetch in cycle 4, Decode in cycle 5, Execute in cycle 6.

> I4 is fetched in cycle 4, decoded in cycle 5 and executed in cycle 6. In general an instruction fetched in cycle k is in Execute in cycle k + 2.
```

```quiz
On which cycle does the last instruction, `sw` (I5), leave the Writeback stage? Type the cycle number.

= 9
hint: I5 is fetched in cycle 5. It spends one cycle in each of five stages.
hint: Cycle 5 is Fetch. Writeback is four cycles later.

> The 5 instructions take stages + n - 1 = 5 + 5 - 1 = 9 cycles. I5 is fetched in cycle 5 and is in Writeback in cycle 9.
```

```quiz
How many of the five instructions are in the pipeline during cycle 8? Type a number.

= 2
hint: In cycle 8, instruction k is in the pipeline if it was fetched at most 4 cycles earlier and has been fetched already: k is between 4 and 8.
hint: Only I4 and I5 qualify: I4 is in Writeback, and I5 is in Memory.

> Instruction k is in stage 8 - k, which must be between 0 and 4. That gives k = 4 and k = 5: I4 (`sub`) is in Writeback and I5 (`sw`) is in Memory. The pipeline is draining: there is no I6 to fetch.
```

### Latency or throughput?

```quiz
A made-up processor has five parts whose delays add up to 750 ps, so its single-cycle version needs 750 ps per instruction. A designer pipelines it and balances the stages so that all five take 150 ps each. Compared with the single-cycle processor, what happens to the latency of one instruction and to the throughput?

- [ ] The latency is five times better, and the throughput stays the same as the single-cycle one. :: Latency is the time for one instruction. It is 5 × 150 = 750 ps, the same as before.
- [x] The latency stays 750 ps, and the throughput is five times better, one finishing per 150 ps.
- [ ] The latency is 150 ps, because each of the stages only takes 150 ps to do its part of the work. :: One instruction passes through all five stages one after the other, so its latency is 5 × 150 = 750 ps.
- [ ] Both get five times better, because the instruction is now five times shorter than it was. :: The instruction is not shorter. It is the same work cut into pieces that overlap, so only the rate improves.

> Latency = 5 stages × 150 ps = 750 ps, the same as the single-cycle time, since balanced stages add up to the same total. Throughput is one instruction per period: 1 / 150 ps against 1 / 750 ps, five times as many. This is the ideal 5× from Question 7.1, reached only when the stages are perfectly equal.
```

```code
title: Split the slowest stage
lang: c
hint: Press Check. The starter just halves the slowest stage and ignores the other stages.
hint: After the split, the period is the larger of (the second-slowest stage, which is unchanged) and (half of the slowest, rounded up). Two stages tied for slowest mean the second-slowest equals the slowest.
hint: Find the largest and second-largest of the five delays, then `return second > (largest + 1) / 2 ? second : (largest + 1) / 2;`
Write `split_period(f, d, e, m, w)`: the pipeline's period in ps after the single slowest stage is split into two halves (the longer half rounded up) giving a six-stage pipeline. If two stages tie for slowest, only one is split.

~~~starter
int split_period(int f, int d, int e, int m, int w) {
  int slowest = f;
  if (d > slowest) slowest = d;
  if (e > slowest) slowest = e;
  if (m > slowest) slowest = m;
  if (w > slowest) slowest = w;
  return (slowest + 1) / 2;
}
~~~
~~~check
CHECK("200,100,120,200,60: two stages tie at 200, so the period stays 200", 200, split_period(200, 100, 120, 200, 60));
CHECK("200,100,120,150,60: split a 200: now 150 is slowest", 150, split_period(200, 100, 120, 150, 60));
CHECK("300,50,70,60,80: split 300 into 150 and 150", 150, split_period(300, 50, 70, 60, 80));
CHECK("100 each: splitting one stage doesn't help", 100, split_period(100, 100, 100, 100, 100));
CHECK("201,100,100,100,100: the longer half of 201 is 101", 101, split_period(201, 100, 100, 100, 100));
CHECK("60,40,200,50,30: the slowest stage is not the first, so 100 and 100", 100, split_period(60, 40, 200, 50, 30));
~~~
~~~solution
int split_period(int f, int d, int e, int m, int w) {
  int v[5] = {f, d, e, m, w};
  int largest = 0, second = 0;
  for (int i = 0; i < 5; i++) {
    if (v[i] > largest) { second = largest; largest = v[i]; }
    else if (v[i] > second) second = v[i];
  }
  int half = (largest + 1) / 2;
  return second > half ? second : half;
}
~~~
```

### Results arrive late

A pipelined adder chain computes `y = ((a + b) + c) + d` with three adders and two pipeline registers between them. A new set of inputs can go in every cycle, and each result comes out two cycles after its inputs went in. The catch is the same as the destination register in the processor: `c` and `d` are needed in later stages, so they must travel down the pipeline with their own `a` and `b`.

```text
 cycle        1        2        3        4
 inputs     (1,2,3,4) (10,20,30,40) ...
 stage 1:   s1 = 1+2
 stage 2:            s2 = s1 + c1 = 3 + 3
 stage 3:                     y = s2 + d2 = 6 + 4 = 10        valid in cycle 3
```

```code
title: A pipelined adder chain
lang: sv
hint: Press Check. The starter adds the current `c` and `d` to values that belong to older inputs, so the answers mix inputs from different cycles.
hint: Registers: `s1` after the first add, `c1` (c delayed one cycle), `s2` after the second add, and `d1`, `d2` (d delayed two cycles). The output is `s2 + d2`.
hint: `always_ff @(posedge clk) begin s1 <= a + b; c1 <= c; s2 <= s1 + c1; d1 <= d; d2 <= d1; end` and `assign y = s2 + d2;`
Write `add3pipe`: each result `y` must equal `((a + b) + c) + d` for the inputs presented two cycles earlier. Delay `c` and `d` so they meet the partial sum at the right stage.

~~~starter
module add3pipe(input  logic       clk,
                input  logic [7:0] a, b, c, d,
                output logic [7:0] y);
  logic [7:0] s1, s2;
  always_ff @(posedge clk) begin
    s1 <= a + b;
    s2 <= s1 + c;
  end
  assign y = s2 + d;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic [7:0] a, b, c, d, y;
add3pipe dut(.clk(clk), .a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  a = 1;   b = 2;   c = 3;  d = 4;                    // inputs 0
  @(posedge clk); #1 a = 10; b = 20; c = 30; d = 40;  // inputs 1
  @(posedge clk); #1 a = 5;  b = 5;  c = 5;  d = 5;   // inputs 2
  #1 `CHECK("two cycles after inputs (1,2,3,4): y = 10", y, 8'd10)
  @(posedge clk); #1 a = 50; b = 20; c = 10; d = 5;   // inputs 3
  #1 `CHECK("two cycles after inputs (10,20,30,40): y = 100", y, 8'd100)
  @(posedge clk); #1 a = 0;  b = 0;  c = 0;  d = 1;   // inputs 4
  #1 `CHECK("two cycles after inputs (5,5,5,5): y = 20", y, 8'd20)
  @(posedge clk); #1 a = 0;  b = 0;  c = 0;  d = 0;
  #1 `CHECK("two cycles after inputs (50,20,10,5): y = 85", y, 8'd85)
  @(posedge clk); #1
  #1 `CHECK("two cycles after inputs (0,0,0,1): y = 1", y, 8'd1)
  $finish;
end
~~~
~~~solution
module add3pipe(input  logic       clk,
                input  logic [7:0] a, b, c, d,
                output logic [7:0] y);
  logic [7:0] s1, c1, s2, d1, d2;
  always_ff @(posedge clk) begin
    s1 <= a + b;
    c1 <= c;
    s2 <= s1 + c1;
    d1 <= d;
    d2 <= d1;
  end
  assign y = s2 + d2;
endmodule
~~~
```

```quiz
Why does `add3pipe` need two registers for `d` but only one for `c`?

- [ ] `d` is the last input, and the last input is always the one that is delayed the most. :: Position in the list doesn't matter. What matters is the stage where the input is used.
- [ ] Each register can hold only one value per cycle, so `d` needs a second register to keep up. :: A register holds one value per cycle, and a chain of two just adds one more cycle of delay. The count comes from where `d` is used.
- [x] `c` is added in stage 2 and `d` in stage 3, so `d` waits one cycle longer to meet its own inputs.
- [ ] An 8-bit sum can overflow, so the later input needs an extra register to catch the carry bit. :: Carries are part of the 8-bit sum in each stage. Registers here only delay.

> An input must be delayed until the stage that uses it, just as `Rd` is carried until Writeback and `RegWrite` until the register file. `a` and `b` are used at once; `c` is used one stage later (one register); `d` two stages later (two registers). If an input arrived too early it would be added to the partial sum of a different set of inputs.
```

## Recap

- Instruction k is in stage `c - k` in cycle c (0 = F to 4 = W). n instructions take `stages + n - 1` cycles when nothing waits.
- Registers are read in Decode and written in Writeback. The write in the first half of the cycle and the read in the second let one cycle serve both.
- Pipelining keeps latency (the sum of the stages, or worse) and improves throughput (one per period). Splitting a stage helps only if it is the only slowest one.
- Anything an instruction needs later (a register number, a control bit, an operand) must travel down the pipeline registers with it.
